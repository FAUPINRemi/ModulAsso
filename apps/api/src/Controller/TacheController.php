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

/** Tâches à faire, éventuellement liées à un événement et assignées à un membre. */
#[RequiresModule('planning')]
class TacheController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/taches', name: 'taches_liste', methods: ['GET'])]
    public function liste(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $conditions = ['t.structure_id = :structure'];
        $parametres = ['structure' => $structureId];

        if (($evenementId = $requete->query->get('evenement_id')) !== null) {
            $conditions[] = 't.evenement_id = :evenement';
            $parametres['evenement'] = $evenementId;
        }

        $taches = $this->connexion->fetchAllAssociative(
            sprintf(
                'SELECT t.id, t.titre, t.description, t.echeance_le, t.evenement_id, t.faite_le,
                        t.membre_id, u.nom, u.prenom, (m.utilisateur_id IS NOT DISTINCT FROM utilisateur_courant() AND m.id IS NOT NULL) AS a_moi
                   FROM tache t
                   LEFT JOIN membre m ON m.id = t.membre_id
                   LEFT JOIN utilisateur u ON u.id = m.utilisateur_id
                  WHERE %s
                  ORDER BY t.echeance_le NULLS LAST, t.cree_le',
                implode(' AND ', $conditions),
            ),
            $parametres,
        );

        return new JsonResponse($taches);
    }

    #[Route('/taches', name: 'taches_creer', methods: ['POST'])]
    public function creer(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];
        if (!is_string($corps['titre'] ?? null) || $corps['titre'] === '') {
            throw new BadRequestHttpException('titre requis.');
        }

        $id = $this->connexion->fetchOne(
            'INSERT INTO tache (structure_id, evenement_id, titre, description, echeance_le, membre_id, cree_par)
             VALUES (:structure, :evenement_id, :titre, :description, :echeance_le, :membre_id, :cree_par) RETURNING id',
            [
                'structure' => $structureId,
                'evenement_id' => $corps['evenement_id'] ?? null,
                'titre' => $corps['titre'],
                'description' => $corps['description'] ?? null,
                'echeance_le' => $corps['echeance_le'] ?? null,
                'membre_id' => $corps['membre_id'] ?? null,
                'cree_par' => $this->membreIdOuErreur($structureId),
            ],
        );

        return new JsonResponse(['id' => $id], 201);
    }

    #[Route('/taches/{id}', name: 'taches_modifier', methods: ['PATCH'])]
    public function modifier(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];

        $champs = [];
        $parametres = ['id' => $id, 'structure' => $structureId];
        foreach (['titre', 'description', 'echeance_le', 'membre_id', 'evenement_id'] as $champ) {
            if (array_key_exists($champ, $corps)) {
                $champs[] = sprintf('%s = :%s', $champ, $champ);
                $parametres[$champ] = $corps[$champ];
            }
        }
        if ($champs === []) {
            throw new BadRequestHttpException('Aucun champ à modifier.');
        }

        $lignes = $this->connexion->executeStatement(
            sprintf('UPDATE tache SET %s WHERE id = :id AND structure_id = :structure', implode(', ', $champs)),
            $parametres,
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Tâche introuvable.');
        }

        return new JsonResponse(['statut' => 'ok']);
    }

    #[Route('/taches/{id}/faite', name: 'taches_faite', methods: ['PUT'])]
    public function basculerFaite(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];
        $faite = $corps['faite'] ?? null;
        if (!is_bool($faite)) {
            throw new BadRequestHttpException('faite (booléen) requis.');
        }

        $lignes = $this->connexion->executeStatement(
            // Booléen en texte : pdo_pgsql envoie un false PHP comme '' (voir ModuleController).
            'UPDATE tache SET faite_le = CASE WHEN CAST(:faite AS boolean) THEN now() ELSE NULL END
              WHERE id = :id AND structure_id = :structure',
            ['faite' => $faite ? 'true' : 'false', 'id' => $id, 'structure' => $structureId],
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Tâche introuvable.');
        }

        return new JsonResponse(['faite' => $faite]);
    }

    #[Route('/taches/{id}', name: 'taches_supprimer', methods: ['DELETE'])]
    #[RequiresRole('dirigeant')]
    public function supprimer(string $id): Response
    {
        $lignes = $this->connexion->executeStatement(
            'DELETE FROM tache WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $this->structureIdOuErreur()],
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Tâche introuvable.');
        }

        return new Response(status: 204);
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
