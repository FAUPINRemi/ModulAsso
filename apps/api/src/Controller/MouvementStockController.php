<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Entrées, sorties, pertes et inventaires sur un lot de stock. Ouvert à tout membre. */
#[RequiresModule('stock')]
class MouvementStockController
{
    private const MOTIFS = ['entree', 'sortie', 'perte', 'inventaire'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/lots/{id}/mouvements', name: 'mouvements_liste', methods: ['GET'])]
    public function liste(string $id): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->lotOuErreur($id, $structureId);

        $mouvements = $this->connexion->fetchAllAssociative(
            'SELECT id, quantite, motif, membre_id, cree_le FROM mouvement_stock WHERE lot_id = :lot ORDER BY cree_le DESC',
            ['lot' => $id],
        );

        return new JsonResponse($mouvements);
    }

    #[Route('/lots/{id}/mouvements', name: 'mouvements_creer', methods: ['POST'])]
    public function creer(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->lotOuErreur($id, $structureId);

        $corps = json_decode($requete->getContent(), true) ?? [];
        $quantite = $corps['quantite'] ?? null;
        $motif = $corps['motif'] ?? null;
        if (!is_numeric($quantite) || $quantite == 0) {
            throw new BadRequestHttpException('quantite (non nulle) requise.');
        }
        if (!in_array($motif, self::MOTIFS, true)) {
            throw new BadRequestHttpException('motif invalide.');
        }

        $nouvelleQuantite = $this->connexion->fetchOne(
            'UPDATE lot SET quantite = quantite + :delta WHERE id = :id AND quantite + :delta_verif >= 0 RETURNING quantite',
            ['delta' => $quantite, 'delta_verif' => $quantite, 'id' => $id],
        );
        if ($nouvelleQuantite === false) {
            throw new BadRequestHttpException('Quantité insuffisante dans ce lot.');
        }

        $this->connexion->executeStatement(
            'INSERT INTO mouvement_stock (structure_id, lot_id, quantite, motif, membre_id)
             VALUES (:structure, :lot, :quantite, :motif, :membre)',
            [
                'structure' => $structureId,
                'lot' => $id,
                'quantite' => $quantite,
                'motif' => $motif,
                'membre' => $this->membreIdOuErreur($structureId),
            ],
        );

        return new JsonResponse(['quantite' => $nouvelleQuantite], 201);
    }

    private function lotOuErreur(string $id, string $structureId): void
    {
        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM lot WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );
        if (!$existe) {
            throw new NotFoundHttpException('Lot introuvable.');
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
