<?php

namespace App\Controller;

use App\Notification\Notifications;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Console de l'équipe Alvéo (super admin), pas des dirigeants d'asso.
 * La RLS cache les structures : on les parcourt une par une en posant leur contexte,
 * comme la commande app:structure:demandes.
 */
class AdminController
{
    private const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    /** Statut visé vers statuts de départ autorisés. */
    private const TRANSITIONS = [
        'active' => ['en_attente', 'suspendue'],
        'refusee' => ['en_attente'],
        'suspendue' => ['active'],
    ];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteUtilisateur $utilisateur,
        private readonly Notifications $notifications,
    ) {
    }

    #[Route('/admin/tableau', name: 'admin_tableau', methods: ['GET'])]
    public function tableau(): JsonResponse
    {
        $this->exigerSuperAdmin();

        $structures = [];
        foreach ($this->connexion->fetchFirstColumn('SELECT toutes_les_structures()') as $id) {
            $this->poserStructure((string) $id);
            $ligne = $this->connexion->fetchAssociative(
                "SELECT s.id, s.nom, s.type, s.identifiant_officiel, s.statut, s.cree_le,
                        (SELECT count(*) FROM membre m WHERE m.structure_id = s.id AND m.statut = 'actif') AS membres,
                        (SELECT count(*) FROM evenement e WHERE e.structure_id = s.id AND e.debut >= now()) AS evenements_a_venir,
                        (SELECT u.email FROM membre m JOIN role r ON r.id = m.role_id JOIN utilisateur u ON u.id = m.utilisateur_id
                          WHERE m.structure_id = s.id AND r.code = 'dirigeant' ORDER BY m.rejoint_le LIMIT 1) AS dirigeant_email,
                        (SELECT trim(concat(u.prenom, ' ', u.nom)) FROM membre m JOIN role r ON r.id = m.role_id JOIN utilisateur u ON u.id = m.utilisateur_id
                          WHERE m.structure_id = s.id AND r.code = 'dirigeant' ORDER BY m.rejoint_le LIMIT 1) AS dirigeant_nom
                   FROM structure s WHERE s.id = :id",
                ['id' => $id],
            );
            if ($ligne !== false) {
                $structures[] = $ligne;
            }
        }
        $this->poserStructure('');
        usort($structures, fn (array $a, array $b) => strcmp((string) $b['cree_le'], (string) $a['cree_le']));

        $compter = fn (string $statut) => count(array_filter($structures, fn (array $s) => $s['statut'] === $statut));
        $stats = [
            'structures_actives' => $compter('active'),
            'demandes_en_attente' => $compter('en_attente'),
            'structures_suspendues' => $compter('suspendue'),
            'utilisateurs' => (int) $this->connexion->fetchOne('SELECT count(*) FROM utilisateur WHERE supprime_le IS NULL'),
            'nouveaux_utilisateurs_30j' => (int) $this->connexion->fetchOne(
                "SELECT count(*) FROM utilisateur WHERE supprime_le IS NULL AND cree_le >= now() - interval '30 days'",
            ),
            'membres_actifs' => array_sum(array_map(fn (array $s) => (int) $s['membres'], $structures)),
            'evenements_a_venir' => array_sum(array_map(fn (array $s) => (int) $s['evenements_a_venir'], $structures)),
        ];

        return new JsonResponse(['stats' => $stats, 'structures' => $structures]);
    }

    /** Accepter ou refuser une demande, suspendre ou rouvrir une asso. */
    #[Route('/admin/structures/{id}', name: 'admin_structure_statut', methods: ['PATCH'])]
    public function changerStatut(string $id, Request $requete): JsonResponse
    {
        $this->exigerSuperAdmin();
        if (!preg_match(self::UUID, $id)) {
            throw new BadRequestHttpException('id invalide.');
        }
        $corps = json_decode($requete->getContent(), true) ?? [];
        $statut = $corps['statut'] ?? null;
        if (!is_string($statut) || !isset(self::TRANSITIONS[$statut])) {
            throw new BadRequestHttpException('statut invalide (active, refusee ou suspendue).');
        }

        $this->poserStructure($id);
        $avant = $this->connexion->fetchOne('SELECT statut FROM structure WHERE id = :id', ['id' => $id]);
        if (!is_string($avant) || !in_array($avant, self::TRANSITIONS[$statut], true)) {
            throw new ConflictHttpException('Ce changement n\'est pas possible depuis le statut actuel.');
        }

        $this->connexion->executeStatement('UPDATE structure SET statut = :statut WHERE id = :id', ['statut' => $statut, 'id' => $id]);
        // Première ouverture : on active les modules disponibles, comme la commande.
        if ($statut === 'active' && $avant === 'en_attente') {
            $this->connexion->executeStatement(
                'INSERT INTO structure_module (structure_id, module_id, actif)
                 SELECT :id, id, true FROM module WHERE disponible
                 ON CONFLICT (structure_id, module_id) DO NOTHING',
                ['id' => $id],
            );
        }
        [$titre, $texte] = match (true) {
            $statut === 'active' && $avant === 'en_attente' => ['Votre association est ouverte', 'Vous pouvez inviter vos bénévoles.'],
            $statut === 'active' => ['Votre association est rouverte', 'Tout le monde y a de nouveau accès.'],
            $statut === 'refusee' => ['Demande d\'ouverture refusée', 'Écrivez-nous pour en savoir plus.'],
            default => ['Votre association est suspendue', 'Écrivez-nous pour en savoir plus.'],
        };
        $this->notifications->envoyer($this->notifications->destinataires($id, ['dirigeant']), $id, $titre, $texte, '/');
        $this->poserStructure('');

        return new JsonResponse(['id' => $id, 'statut' => $statut]);
    }

    private function exigerSuperAdmin(): void
    {
        $ok = $this->connexion->fetchOne(
            'SELECT est_super_admin FROM utilisateur WHERE id = :id AND supprime_le IS NULL',
            ['id' => $this->utilisateur->id()],
        );
        if ($ok !== true && $ok !== 't' && $ok !== 1 && $ok !== '1') {
            throw new AccessDeniedHttpException('Réservé à l\'équipe Alvéo.');
        }
    }

    /** Valable jusqu'à la fin de la transaction ouverte par AuthentificationListener. */
    private function poserStructure(string $id): void
    {
        $this->connexion->executeStatement("SELECT set_config('app.structure_id', :id, true)", ['id' => $id]);
    }
}
