<?php

namespace App\Controller;

use App\Attribute\RequiresRole;
use App\Notification\Notifications;
use App\Structure\ContexteStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

class MembreController
{
    private const STATUTS = ['actif', 'suspendu', 'parti'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly Notifications $notifications,
    ) {
    }

    #[Route('/membres', name: 'membres_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $membres = $this->connexion->fetchAllAssociative(
            'SELECT m.id, m.statut, m.rejoint_le, r.code AS role_code, r.libelle AS role_libelle,
                    u.id AS utilisateur_id, u.nom, u.prenom, u.email, u.photo_url
               FROM membre m
               JOIN role r ON r.id = m.role_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE m.structure_id = :structure
              ORDER BY u.nom, u.prenom',
            ['structure' => $this->structureIdOuErreur()],
        );

        return new JsonResponse($membres);
    }

    /** Fiche bénévole : identité, rôle, équipes et événements à venir où il est inscrit. */
    #[Route('/membres/{id}', name: 'membres_lire', methods: ['GET'], requirements: ['id' => '[0-9a-fA-F-]{36}'])]
    public function lire(string $id): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membre = $this->connexion->fetchAssociative(
            'SELECT m.id, m.statut, m.rejoint_le, r.id AS role_id, r.code AS role_code, r.libelle AS role_libelle,
                    u.id AS utilisateur_id, u.nom, u.prenom, u.email, u.telephone, u.photo_url,
                    (u.id = utilisateur_courant()) AS est_moi
               FROM membre m
               JOIN role r ON r.id = m.role_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE m.id = :id AND m.structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );
        if ($membre === false) {
            throw new NotFoundHttpException('Membre introuvable.');
        }

        $membre['groupes'] = $this->connexion->fetchAllAssociative(
            'SELECT g.id, g.nom FROM groupe_membre gm JOIN groupe g ON g.id = gm.groupe_id
              WHERE gm.membre_id = :id AND gm.structure_id = :structure ORDER BY g.nom',
            ['id' => $id, 'structure' => $structureId],
        );
        $membre['evenements'] = $this->connexion->fetchAllAssociative(
            "SELECT e.id, e.titre, e.debut, e.fin FROM participation p JOIN evenement e ON e.id = p.evenement_id
              WHERE p.membre_id = :id AND p.structure_id = :structure AND p.statut = 'inscrit' AND e.debut >= now()
              ORDER BY e.debut LIMIT 5",
            ['id' => $id, 'structure' => $structureId],
        );

        return new JsonResponse($membre);
    }

    #[Route('/membres/{id}', name: 'membres_modifier', methods: ['PATCH'])]
    #[RequiresRole('dirigeant')]
    public function modifier(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];

        // Le dirigeant ne peut pas se retirer ses propres droits : l'asso resterait sans dirigeant.
        $estMoi = $this->connexion->fetchOne(
            'SELECT 1 FROM membre WHERE id = :id AND structure_id = :structure AND utilisateur_id = utilisateur_courant()',
            ['id' => $id, 'structure' => $structureId],
        );
        if ($estMoi) {
            throw new BadRequestHttpException('Vous ne pouvez pas modifier votre propre rôle ou statut.');
        }

        $champs = [];
        $parametres = ['id' => $id, 'structure' => $structureId];

        if (isset($corps['role_id'])) {
            if (!is_string($corps['role_id'])
                || !$this->connexion->fetchOne('SELECT 1 FROM role WHERE id = :id', ['id' => $corps['role_id']])
            ) {
                throw new BadRequestHttpException('role_id invalide.');
            }
            $champs[] = 'role_id = :role_id';
            $parametres['role_id'] = $corps['role_id'];
        }

        if (isset($corps['statut'])) {
            if (!in_array($corps['statut'], self::STATUTS, true)) {
                throw new BadRequestHttpException('statut invalide.');
            }
            $champs[] = 'statut = :statut';
            $parametres['statut'] = $corps['statut'];
        }

        if ($champs === []) {
            throw new BadRequestHttpException('role_id ou statut requis.');
        }

        $lignes = $this->connexion->executeStatement(
            sprintf('UPDATE membre SET %s WHERE id = :id AND structure_id = :structure', implode(', ', $champs)),
            $parametres,
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Membre introuvable.');
        }

        if (isset($corps['role_id'])) {
            $cible = $this->connexion->fetchAssociative(
                'SELECT m.utilisateur_id, r.libelle FROM membre m JOIN role r ON r.id = m.role_id WHERE m.id = :id',
                ['id' => $id],
            );
            if ($cible !== false) {
                $this->notifications->envoyer(
                    [(string) $cible['utilisateur_id']],
                    $structureId,
                    'Votre rôle a changé',
                    'Vous êtes maintenant '.mb_strtolower((string) $cible['libelle']).'.',
                    '/profil',
                );
            }
        }

        return new JsonResponse(['statut' => 'ok']);
    }

    private function structureIdOuErreur(): string
    {
        $id = $this->contexte->id();
        if ($id === null) {
            throw new BadRequestHttpException('En-tête X-Structure requis.');
        }

        return $id;
    }
}
