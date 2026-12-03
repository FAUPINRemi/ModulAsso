<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

#[RequiresModule('planning')]
class LieuController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
    ) {
    }

    #[Route('/lieux', name: 'lieux_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $lieux = $this->connexion->fetchAllAssociative(
            'SELECT id, nom, adresse, capacite FROM lieu WHERE structure_id = :structure ORDER BY nom',
            ['structure' => $this->structureIdOuErreur()],
        );

        return new JsonResponse($lieux);
    }

    #[Route('/lieux', name: 'lieux_creer', methods: ['POST'])]
    #[RequiresRole('dirigeant')]
    public function creer(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $nom = $corps['nom'] ?? null;
        if (!is_string($nom) || $nom === '') {
            throw new BadRequestHttpException('nom requis.');
        }

        $id = $this->connexion->fetchOne(
            'INSERT INTO lieu (structure_id, nom, adresse, capacite) VALUES (:structure, :nom, :adresse, :capacite) RETURNING id',
            [
                'structure' => $this->structureIdOuErreur(),
                'nom' => $nom,
                'adresse' => $corps['adresse'] ?? null,
                'capacite' => $corps['capacite'] ?? null,
            ],
        );

        return new JsonResponse(['id' => $id], 201);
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
