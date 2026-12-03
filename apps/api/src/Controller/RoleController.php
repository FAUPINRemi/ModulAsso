<?php

namespace App\Controller;

use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/** Catalogue global des rôles (table role, sans structure_id, hors RLS). */
class RoleController
{
    public function __construct(private readonly Connection $connexion)
    {
    }

    #[Route('/roles', name: 'roles_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        return new JsonResponse(
            $this->connexion->fetchAllAssociative('SELECT id, code, libelle FROM role ORDER BY libelle'),
        );
    }
}
