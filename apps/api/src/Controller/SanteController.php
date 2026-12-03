<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

class SanteController
{
    #[Route('/health', name: 'sante', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        return new JsonResponse(['statut' => 'ok']);
    }
}
