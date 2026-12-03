<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Groupes de membres, éventuellement rattachés à un événement. */
#[RequiresModule('planning')]
#[RequiresRole('dirigeant')]
class GroupeController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/groupes', name: 'groupes_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $groupes = $this->connexion->fetchAllAssociative(
            'SELECT g.id, g.nom, g.description,
                    (SELECT e.titre FROM groupe_evenement ge JOIN evenement e ON e.id = ge.evenement_id
                      WHERE ge.groupe_id = g.id LIMIT 1) AS evenement_titre,
                    (SELECT count(*) FROM groupe_membre gm WHERE gm.groupe_id = g.id) AS membres
               FROM groupe g
              WHERE g.structure_id = :structure
              ORDER BY g.nom',
            ['structure' => $structureId],
        );

        return new JsonResponse($groupes);
    }

    #[Route('/groupes', name: 'groupes_creer', methods: ['POST'])]
    public function creer(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];
        $nom = $corps['nom'] ?? null;
        if (!is_string($nom) || $nom === '') {
            throw new BadRequestHttpException('nom requis.');
        }

        $membreId = $this->membreIdOuErreur($structureId);
        $id = $this->connexion->fetchOne(
            'INSERT INTO groupe (structure_id, nom, description, cree_par) VALUES (:structure, :nom, :description, :cree_par) RETURNING id',
            ['structure' => $structureId, 'nom' => $nom, 'description' => $corps['description'] ?? null, 'cree_par' => $membreId],
        );

        if (isset($corps['evenement_id'])) {
            $this->connexion->executeStatement(
                'INSERT INTO groupe_evenement (structure_id, groupe_id, evenement_id) VALUES (:structure, :groupe, :evenement)',
                ['structure' => $structureId, 'groupe' => $id, 'evenement' => $corps['evenement_id']],
            );
        }

        return new JsonResponse(['id' => $id], 201);
    }

    #[Route('/groupes/{id}', name: 'groupes_supprimer', methods: ['DELETE'])]
    public function supprimer(string $id): Response
    {
        $lignes = $this->connexion->executeStatement(
            'DELETE FROM groupe WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $this->structureIdOuErreur()],
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Groupe introuvable.');
        }

        return new Response(status: 204);
    }

    #[Route('/groupes/{id}/membres', name: 'groupes_membres_liste', methods: ['GET'])]
    public function membres(string $id): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->groupeOuErreur($id, $structureId);

        $membres = $this->connexion->fetchAllAssociative(
            'SELECT gm.membre_id, u.nom, u.prenom
               FROM groupe_membre gm
               JOIN membre m ON m.id = gm.membre_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE gm.groupe_id = :groupe
              ORDER BY u.nom, u.prenom',
            ['groupe' => $id],
        );

        return new JsonResponse($membres);
    }

    #[Route('/groupes/{id}/membres', name: 'groupes_membres_ajouter', methods: ['POST'])]
    public function ajouterMembre(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->groupeOuErreur($id, $structureId);
        $corps = json_decode($requete->getContent(), true) ?? [];
        $membreId = $corps['membre_id'] ?? null;
        if (!is_string($membreId)) {
            throw new BadRequestHttpException('membre_id requis.');
        }

        $this->connexion->executeStatement(
            'INSERT INTO groupe_membre (structure_id, groupe_id, membre_id) VALUES (:structure, :groupe, :membre)
             ON CONFLICT DO NOTHING',
            ['structure' => $structureId, 'groupe' => $id, 'membre' => $membreId],
        );

        return new JsonResponse(['statut' => 'ok'], 201);
    }

    #[Route('/groupes/{id}/membres/{membreId}', name: 'groupes_membres_retirer', methods: ['DELETE'])]
    public function retirerMembre(string $id, string $membreId): Response
    {
        $structureId = $this->structureIdOuErreur();
        $this->groupeOuErreur($id, $structureId);

        $this->connexion->executeStatement(
            'DELETE FROM groupe_membre WHERE groupe_id = :groupe AND membre_id = :membre',
            ['groupe' => $id, 'membre' => $membreId],
        );

        return new Response(status: 204);
    }

    private function groupeOuErreur(string $id, string $structureId): void
    {
        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM groupe WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );
        if (!$existe) {
            throw new NotFoundHttpException('Groupe introuvable.');
        }
    }

    private function membreIdOuErreur(string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            'SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur',
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new BadRequestHttpException('Vous n\'êtes pas membre de cette structure.');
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
