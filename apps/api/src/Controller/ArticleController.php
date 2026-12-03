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

/** Articles de stock et leurs lots (quantité, péremption). */
#[RequiresModule('stock')]
class ArticleController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/articles', name: 'articles_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $articles = $this->connexion->fetchAllAssociative(
            'SELECT a.id, a.nom, a.unite, a.seuil_alerte, COALESCE(SUM(l.quantite), 0) AS quantite
               FROM article a LEFT JOIN lot l ON l.article_id = a.id
              WHERE a.structure_id = :structure
              GROUP BY a.id
              ORDER BY a.nom',
            ['structure' => $this->structureIdOuErreur()],
        );

        return new JsonResponse($articles);
    }

    #[Route('/articles', name: 'articles_creer', methods: ['POST'])]
    #[RequiresRole('dirigeant')]
    public function creer(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $nom = $corps['nom'] ?? null;
        $unite = $corps['unite'] ?? null;
        if (!is_string($nom) || $nom === '' || !is_string($unite) || $unite === '') {
            throw new BadRequestHttpException('nom et unite requis.');
        }

        $id = $this->connexion->fetchOne(
            'INSERT INTO article (structure_id, nom, unite, seuil_alerte) VALUES (:structure, :nom, :unite, :seuil_alerte) RETURNING id',
            [
                'structure' => $this->structureIdOuErreur(),
                'nom' => $nom,
                'unite' => $unite,
                'seuil_alerte' => $corps['seuil_alerte'] ?? null,
            ],
        );

        return new JsonResponse(['id' => $id], 201);
    }

    #[Route('/articles/{id}', name: 'articles_supprimer', methods: ['DELETE'])]
    #[RequiresRole('dirigeant')]
    public function supprimer(string $id): Response
    {
        $structureId = $this->structureIdOuErreur();
        $this->articleOuErreur($id, $structureId);

        $aDuStock = $this->connexion->fetchOne('SELECT 1 FROM lot WHERE article_id = :article', ['article' => $id]);
        if ($aDuStock) {
            throw new BadRequestHttpException('Cet article a encore du stock, impossible de le supprimer.');
        }

        $this->connexion->executeStatement(
            'DELETE FROM article WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );

        return new Response(status: 204);
    }

    #[Route('/articles/{id}/lots', name: 'articles_lots_liste', methods: ['GET'])]
    public function lots(string $id): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->articleOuErreur($id, $structureId);

        $lots = $this->connexion->fetchAllAssociative(
            'SELECT id, quantite, date_peremption FROM lot WHERE article_id = :article ORDER BY date_peremption NULLS LAST',
            ['article' => $id],
        );

        return new JsonResponse($lots);
    }

    #[Route('/articles/{id}/lots', name: 'articles_lots_ajouter', methods: ['POST'])]
    #[RequiresRole('dirigeant')]
    public function ajouterLot(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->articleOuErreur($id, $structureId);

        $corps = json_decode($requete->getContent(), true) ?? [];
        $quantite = $corps['quantite'] ?? null;
        if (!is_numeric($quantite) || $quantite < 0) {
            throw new BadRequestHttpException('quantite (positive) requise.');
        }

        $lotId = $this->connexion->fetchOne(
            'INSERT INTO lot (structure_id, article_id, quantite, date_peremption)
             VALUES (:structure, :article, :quantite, :date_peremption) RETURNING id',
            [
                'structure' => $structureId,
                'article' => $id,
                'quantite' => $quantite,
                'date_peremption' => $corps['date_peremption'] ?? null,
            ],
        );

        $this->connexion->executeStatement(
            'INSERT INTO mouvement_stock (structure_id, lot_id, quantite, motif, membre_id)
             VALUES (:structure, :lot, :quantite, \'entree\', :membre)',
            ['structure' => $structureId, 'lot' => $lotId, 'quantite' => $quantite, 'membre' => $this->membreIdOuErreur($structureId)],
        );

        return new JsonResponse(['id' => $lotId], 201);
    }

    private function articleOuErreur(string $id, string $structureId): void
    {
        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM article WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );
        if (!$existe) {
            throw new NotFoundHttpException('Article introuvable.');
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
