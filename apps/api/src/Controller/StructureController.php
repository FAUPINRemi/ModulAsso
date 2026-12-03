<?php

namespace App\Controller;

use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

class StructureController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
    ) {
    }

    #[Route('/structure', name: 'structure_courante', methods: ['GET'])]
    public function courante(): JsonResponse
    {
        $structure = $this->connexion->fetchAssociative(
            'SELECT id, nom, type, statut FROM structure WHERE id = :id',
            ['id' => $this->structureIdOuErreur()],
        );
        if ($structure === false) {
            throw new NotFoundHttpException('Structure introuvable.');
        }

        return new JsonResponse($structure);
    }

    #[Route('/structure', name: 'structure_modifier', methods: ['PATCH'])]
    #[RequiresRole('dirigeant')]
    public function modifier(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $nom = $corps['nom'] ?? null;
        if (!is_string($nom) || trim($nom) === '') {
            throw new BadRequestHttpException('nom requis.');
        }

        $this->connexion->executeStatement(
            'UPDATE structure SET nom = :nom WHERE id = :id',
            ['nom' => $nom, 'id' => $this->structureIdOuErreur()],
        );

        return $this->courante();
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
