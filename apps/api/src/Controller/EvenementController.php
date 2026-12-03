<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Attribute\RequiresRole;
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
                'SELECT e.id, e.titre, e.description, e.debut, e.fin, e.lieu_id, l.nom AS lieu_nom,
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
            'INSERT INTO evenement (structure_id, titre, description, debut, fin, lieu_id, cree_par)
             VALUES (:structure, :titre, :description, :debut, :fin, :lieu_id, :cree_par) RETURNING id',
            [
                'structure' => $structureId,
                'titre' => $corps['titre'],
                'description' => $corps['description'] ?? null,
                'debut' => $corps['debut'],
                'fin' => $corps['fin'],
                'lieu_id' => $corps['lieu_id'] ?? null,
                'cree_par' => $membreId,
            ],
        );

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

        $champs = [];
        $parametres = ['id' => $id, 'structure' => $structureId];
        foreach (['titre', 'description', 'debut', 'fin', 'lieu_id'] as $champ) {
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

        return new JsonResponse($this->trouverOuErreur($id));
    }

    #[Route('/evenements/{id}', name: 'evenements_supprimer', methods: ['DELETE'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function supprimer(string $id): Response
    {
        $structureId = $this->structureIdOuErreur();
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
    }

    /** @return array<string, mixed> */
    private function trouverOuErreur(string $id): array
    {
        $evenement = $this->connexion->fetchAssociative(
            'SELECT e.id, e.titre, e.description, e.debut, e.fin, e.lieu_id, l.nom AS lieu_nom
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
