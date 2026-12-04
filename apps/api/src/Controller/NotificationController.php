<?php

namespace App\Controller;

use App\Structure\ContexteStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Mes notifications (maquette M-Notifications). La RLS (policies destinataire_*) ne laisse
 * voir et marquer que les siennes. Avec X-Structure, on garde celles de l'asso courante.
 */
class NotificationController
{
    private const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
    ) {
    }

    #[Route('/notifications', name: 'notifications_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        [$filtre, $parametres] = $this->filtre();

        return new JsonResponse($this->connexion->fetchAllAssociative(
            "SELECT id, titre, contenu, lien, lue_le, cree_le FROM notification
              WHERE utilisateur_id = utilisateur_courant() AND canal = 'app' $filtre
              ORDER BY cree_le DESC LIMIT 60",
            $parametres,
        ));
    }

    #[Route('/notifications/compte', name: 'notifications_compte', methods: ['GET'])]
    public function compte(): JsonResponse
    {
        [$filtre, $parametres] = $this->filtre();

        return new JsonResponse(['non_lues' => (int) $this->connexion->fetchOne(
            "SELECT count(*) FROM notification
              WHERE utilisateur_id = utilisateur_courant() AND canal = 'app' AND lue_le IS NULL $filtre",
            $parametres,
        )]);
    }

    /** Corps {"id": "..."} pour une seule, ou vide pour tout marquer comme lu. */
    #[Route('/notifications/lues', name: 'notifications_lire', methods: ['POST'])]
    public function lire(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        [$filtre, $parametres] = $this->filtre();

        if (isset($corps['id'])) {
            if (!is_string($corps['id']) || !preg_match(self::UUID, $corps['id'])) {
                throw new BadRequestHttpException('id invalide.');
            }
            $filtre .= ' AND id = :id';
            $parametres['id'] = $corps['id'];
        }

        $n = $this->connexion->executeStatement(
            "UPDATE notification SET lue_le = now()
              WHERE utilisateur_id = utilisateur_courant() AND lue_le IS NULL $filtre",
            $parametres,
        );

        return new JsonResponse(['marquees' => $n]);
    }

    /** @return array{0: string, 1: array<string, string>} */
    private function filtre(): array
    {
        $structure = $this->contexte->id();

        return $structure === null
            ? ['', []]
            : [' AND (structure_id = :structure OR structure_id IS NULL)', ['structure' => $structure]];
    }
}
