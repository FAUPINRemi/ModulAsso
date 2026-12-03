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

class MembreController
{
    private const STATUTS = ['actif', 'suspendu', 'parti'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
    ) {
    }

    #[Route('/membres', name: 'membres_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $membres = $this->connexion->fetchAllAssociative(
            'SELECT m.id, m.statut, m.rejoint_le, r.code AS role_code, r.libelle AS role_libelle,
                    u.id AS utilisateur_id, u.nom, u.prenom, u.email, u.photo_url
               FROM membre m
               JOIN role r ON r.id = m.role_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE m.structure_id = :structure
              ORDER BY u.nom, u.prenom',
            ['structure' => $this->structureIdOuErreur()],
        );

        return new JsonResponse($membres);
    }

    #[Route('/membres/{id}', name: 'membres_modifier', methods: ['PATCH'])]
    #[RequiresRole('dirigeant')]
    public function modifier(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];

        $champs = [];
        $parametres = ['id' => $id, 'structure' => $structureId];

        if (isset($corps['role_id'])) {
            if (!is_string($corps['role_id'])
                || !$this->connexion->fetchOne('SELECT 1 FROM role WHERE id = :id', ['id' => $corps['role_id']])
            ) {
                throw new BadRequestHttpException('role_id invalide.');
            }
            $champs[] = 'role_id = :role_id';
            $parametres['role_id'] = $corps['role_id'];
        }

        if (isset($corps['statut'])) {
            if (!in_array($corps['statut'], self::STATUTS, true)) {
                throw new BadRequestHttpException('statut invalide.');
            }
            $champs[] = 'statut = :statut';
            $parametres['statut'] = $corps['statut'];
        }

        if ($champs === []) {
            throw new BadRequestHttpException('role_id ou statut requis.');
        }

        $lignes = $this->connexion->executeStatement(
            sprintf('UPDATE membre SET %s WHERE id = :id AND structure_id = :structure', implode(', ', $champs)),
            $parametres,
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Membre introuvable.');
        }

        return new JsonResponse(['statut' => 'ok']);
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
