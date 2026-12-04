<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Agenda\SynchroAgenda;
use App\Attribute\RequiresRole;
use App\Messagerie\ConversationEvenement;
use App\Notification\Notifications;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

#[RequiresModule('planning')]
class EvenementController
{
    private const STATUTS_PARTICIPATION = ['inscrit', 'desiste', 'present', 'absent'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
        private readonly Notifications $notifications,
        private readonly ConversationEvenement $conversationEvenement,
        private readonly SynchroAgenda $synchroAgenda,
    ) {
    }

    #[Route('/evenements', name: 'evenements_liste', methods: ['GET'])]
    public function liste(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $conditions = ['e.structure_id = :structure'];
        $parametres = ['structure' => $structureId];

        if (($du = $requete->query->get('du')) !== null) {
            $conditions[] = 'e.debut >= :du';
            $parametres['du'] = $du;
        }
        if (($au = $requete->query->get('au')) !== null) {
            $conditions[] = 'e.debut <= :au';
            $parametres['au'] = $au;
        }

        $evenements = $this->connexion->fetchAllAssociative(
            sprintf(
                'SELECT e.id, e.titre, e.description, e.debut, e.fin, e.lieu_id, l.nom AS lieu_nom, e.nb_personnes,
                        (SELECT count(*) FROM participation p WHERE p.evenement_id = e.id AND p.statut != \'desiste\') AS inscrits,
                        (SELECT p.statut FROM participation p JOIN membre mb ON mb.id = p.membre_id
                          WHERE p.evenement_id = e.id AND mb.utilisateur_id = utilisateur_courant()) AS ma_participation
                   FROM evenement e
                   LEFT JOIN lieu l ON l.id = e.lieu_id
                  WHERE %s
                  ORDER BY e.debut',
                implode(' AND ', $conditions),
            ),
            $parametres,
        );

        return new JsonResponse($evenements);
    }

    #[Route('/evenements/{id}', name: 'evenements_lire', methods: ['GET'])]
    public function lire(string $id): JsonResponse
    {
        $evenement = $this->trouverOuErreur($id);
        $evenement['participants'] = $this->connexion->fetchAllAssociative(
            'SELECT p.membre_id, p.statut, u.nom, u.prenom
               FROM participation p
               JOIN membre m ON m.id = p.membre_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE p.evenement_id = :id
              ORDER BY u.nom, u.prenom',
            ['id' => $id],
        );
        $evenement['ma_participation'] = $this->connexion->fetchOne(
            'SELECT p.statut FROM participation p JOIN membre mb ON mb.id = p.membre_id
              WHERE p.evenement_id = :id AND mb.utilisateur_id = utilisateur_courant()',
            ['id' => $id],
        ) ?: null;
        $evenement['a_prevoir'] = $this->connexion->fetchAllAssociative(
            'SELECT a.id, a.type, a.libelle, a.quantite, a.fait, a.membre_id, u.prenom AS membre_prenom, u.nom AS membre_nom
               FROM evenement_a_prevoir a
               LEFT JOIN membre m ON m.id = a.membre_id
               LEFT JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE a.evenement_id = :id
              ORDER BY a.cree_le',
            ['id' => $id],
        );
        // Membres qui ont dit oui ou peut-être pour ce jour-là et ne sont pas encore inscrits.
        $evenement['disponibles_non_inscrits'] = (int) $this->connexion->fetchOne(
            "SELECT count(*) FROM disponibilite d
               JOIN membre m ON m.id = d.membre_id AND m.statut = 'actif'
              WHERE d.structure_id = :structure
                AND d.jour = (:debut::timestamptz AT TIME ZONE 'Europe/Paris')::date
                AND d.statut IN ('dispo', 'peut_etre')
                AND NOT EXISTS (SELECT 1 FROM participation p WHERE p.evenement_id = :id
                                 AND p.membre_id = d.membre_id AND p.statut IN ('inscrit', 'present'))",
            ['structure' => $this->structureIdOuErreur(), 'debut' => $evenement['debut'], 'id' => $id],
        );
        $evenement['mon_membre_id'] = $this->membreIdOuErreur($this->structureIdOuErreur());
        $evenement['conversation_id'] = $this->connexion->fetchOne(
            "SELECT id FROM conversation WHERE evenement_id = :id AND type = 'evenement'",
            ['id' => $id],
        ) ?: null;

        return new JsonResponse($evenement);
    }

    #[Route('/evenements', name: 'evenements_creer', methods: ['POST'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function creer(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];
        $this->validerCorps($corps);

        $membreId = $this->membreIdOuErreur($structureId);
        $id = $this->connexion->fetchOne(
            'INSERT INTO evenement (structure_id, titre, description, debut, fin, lieu_id, nb_personnes, cree_par)
             VALUES (:structure, :titre, :description, :debut, :fin, :lieu_id, :nb_personnes, :cree_par) RETURNING id',
            [
                'structure' => $structureId,
                'titre' => $corps['titre'],
                'description' => $corps['description'] ?? null,
                'debut' => $corps['debut'],
                'fin' => $corps['fin'],
                'lieu_id' => $corps['lieu_id'] ?? null,
                'nb_personnes' => $corps['nb_personnes'] ?? null,
                'cree_par' => $membreId,
            ],
        );
        foreach ($corps['a_prevoir'] ?? [] as $element) {
            $this->connexion->executeStatement(
                'INSERT INTO evenement_a_prevoir (structure_id, evenement_id, type, libelle, quantite)
                 VALUES (:structure, :evenement, :type, :libelle, :quantite)',
                [
                    'structure' => $structureId, 'evenement' => $id, 'type' => $element['type'],
                    'libelle' => trim($element['libelle']), 'quantite' => $element['quantite'] ?? null,
                ],
            );
        }
        // La conversation de l'événement existe dès sa création : l'organisateur la voit dans sa messagerie.
        if ($this->conversationEvenement->messagerieActive($structureId)) {
            $this->conversationEvenement->rejoindre($structureId, (string) $id, $membreId);
        }

        $debut = (new \DateTimeImmutable($corps['debut']))->setTimezone(new \DateTimeZone('Europe/Paris'));
        $this->notifications->envoyer(
            $this->notifications->destinataires($structureId, [], [(string) $this->utilisateur->id()]),
            $structureId,
            'Nouvel événement : '.$corps['titre'],
            sprintf('Le %s à %s. Dites si vous venez.', $debut->format('d/m'), $debut->format('H\hi')),
            '/agenda/'.$id,
        );

        return new JsonResponse(['id' => $id], 201);
    }

    #[Route('/evenements/{id}', name: 'evenements_modifier', methods: ['PATCH'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function modifier(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->trouverOuErreur($id);
        $corps = json_decode($requete->getContent(), true) ?? [];

        if (array_key_exists('nb_personnes', $corps)) {
            $this->validerNbPersonnes($corps['nb_personnes']);
        }
        $champs = [];
        $parametres = ['id' => $id, 'structure' => $structureId];
        foreach (['titre', 'description', 'debut', 'fin', 'lieu_id', 'nb_personnes'] as $champ) {
            if (array_key_exists($champ, $corps)) {
                $champs[] = sprintf('%s = :%s', $champ, $champ);
                $parametres[$champ] = $corps[$champ];
            }
        }
        if ($champs === []) {
            throw new BadRequestHttpException('Aucun champ à modifier.');
        }

        $this->connexion->executeStatement(
            sprintf('UPDATE evenement SET %s WHERE id = :id AND structure_id = :structure', implode(', ', $champs)),
            $parametres,
        );
        if (array_intersect(['titre', 'description', 'debut', 'fin', 'lieu_id'], array_keys($corps)) !== []) {
            $this->synchroAgenda->apresModification($structureId, $id);
        }

        return new JsonResponse($this->trouverOuErreur($id));
    }

    #[Route('/evenements/{id}', name: 'evenements_supprimer', methods: ['DELETE'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function supprimer(string $id): Response
    {
        $structureId = $this->structureIdOuErreur();
        $this->synchroAgenda->avantSuppression($structureId, $id);
        $lignes = $this->connexion->executeStatement(
            'DELETE FROM evenement WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Événement introuvable.');
        }

        return new Response(status: 204);
    }

    #[Route('/evenements/{id}/participation', name: 'evenements_participer', methods: ['PUT'])]
    public function participer(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->trouverOuErreur($id);
        $corps = json_decode($requete->getContent(), true) ?? [];
        $statut = $corps['statut'] ?? null;
        if (!in_array($statut, self::STATUTS_PARTICIPATION, true)) {
            throw new BadRequestHttpException('statut invalide.');
        }

        $membreId = $this->membreIdOuErreur($structureId);
        $this->connexion->executeStatement(
            'INSERT INTO participation (structure_id, evenement_id, membre_id, statut)
             VALUES (:structure, :evenement, :membre, :statut)
             ON CONFLICT (evenement_id, membre_id) DO UPDATE SET statut = EXCLUDED.statut',
            ['structure' => $structureId, 'evenement' => $id, 'membre' => $membreId, 'statut' => $statut],
        );
        $this->synchroAgenda->apresParticipation($structureId, $id, (string) $this->utilisateur->id(), $statut);
        // Un inscrit entre dans la conversation de l'événement : elle apparaît dans sa messagerie.
        if ($statut === 'inscrit' && $this->conversationEvenement->messagerieActive($structureId)) {
            $this->conversationEvenement->rejoindre($structureId, $id, $membreId);
        }

        return new JsonResponse(['statut' => $statut]);
    }

    /** @param array<string, mixed> $corps */
    private function validerCorps(array $corps): void
    {
        if (!is_string($corps['titre'] ?? null) || $corps['titre'] === '') {
            throw new BadRequestHttpException('titre requis.');
        }
        if (!is_string($corps['debut'] ?? null) || !is_string($corps['fin'] ?? null)) {
            throw new BadRequestHttpException('debut et fin requis.');
        }
        try {
            $debut = new \DateTimeImmutable($corps['debut']);
            $fin = new \DateTimeImmutable($corps['fin']);
        } catch (\Exception) {
            throw new BadRequestHttpException('debut ou fin : date invalide.');
        }
        if ($fin <= $debut) {
            throw new BadRequestHttpException('La fin doit être après le début.');
        }
        if (isset($corps['lieu_id']) && (!is_string($corps['lieu_id'])
            || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $corps['lieu_id']))) {
            throw new BadRequestHttpException('lieu_id invalide.');
        }
        if (isset($corps['lieu_id']) && !$this->connexion->fetchOne(
            'SELECT 1 FROM lieu WHERE id = :id AND structure_id = :structure',
            ['id' => $corps['lieu_id'], 'structure' => $this->structureIdOuErreur()],
        )) {
            throw new BadRequestHttpException('lieu_id invalide.');
        }
        $this->validerNbPersonnes($corps['nb_personnes'] ?? null);
        $aPrevoir = $corps['a_prevoir'] ?? [];
        if (!is_array($aPrevoir) || !array_is_list($aPrevoir) || count($aPrevoir) > 30) {
            throw new BadRequestHttpException('a_prevoir : liste de 30 éléments au plus.');
        }
        foreach ($aPrevoir as $element) {
            EvenementAPrevoirController::validerElement($element);
        }
    }

    private function validerNbPersonnes(mixed $nombre): void
    {
        if ($nombre !== null && (!is_int($nombre) || $nombre < 1 || $nombre > 999)) {
            throw new BadRequestHttpException('nb_personnes : entier entre 1 et 999, ou null.');
        }
    }

    /** @return array<string, mixed> */
    private function trouverOuErreur(string $id): array
    {
        $evenement = $this->connexion->fetchAssociative(
            'SELECT e.id, e.titre, e.description, e.debut, e.fin, e.lieu_id, l.nom AS lieu_nom, e.nb_personnes
               FROM evenement e
               LEFT JOIN lieu l ON l.id = e.lieu_id
              WHERE e.id = :id AND e.structure_id = :structure',
            ['id' => $id, 'structure' => $this->structureIdOuErreur()],
        );
        if ($evenement === false) {
            throw new NotFoundHttpException('Événement introuvable.');
        }

        return $evenement;
    }

    private function membreIdOuErreur(string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            'SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur',
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new NotFoundHttpException('Vous n\'êtes pas membre de cette structure.');
        }

        return $membreId;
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
