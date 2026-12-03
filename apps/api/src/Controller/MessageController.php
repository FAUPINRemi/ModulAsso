<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Messages d'une conversation. Réservés à ses participants. */
#[RequiresModule('messagerie')]
class MessageController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/conversations/{id}/messages', name: 'messages_liste', methods: ['GET'])]
    public function liste(string $id): JsonResponse
    {
        $this->participantOuErreur($id, $this->structureIdOuErreur());

        $messages = $this->connexion->fetchAllAssociative(
            'SELECT msg.id, msg.contenu, msg.membre_id, u.nom, u.prenom, msg.cree_le
               FROM message msg
               JOIN membre m ON m.id = msg.membre_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE msg.conversation_id = :conversation AND msg.supprime_le IS NULL
              ORDER BY msg.cree_le ASC
              LIMIT 200',
            ['conversation' => $id],
        );

        return new JsonResponse($messages);
    }

    #[Route('/conversations/{id}/messages', name: 'messages_creer', methods: ['POST'])]
    public function creer(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->participantOuErreur($id, $structureId);

        $corps = json_decode($requete->getContent(), true) ?? [];
        $contenu = $corps['contenu'] ?? null;
        if (!is_string($contenu) || trim($contenu) === '') {
            throw new BadRequestHttpException('contenu requis.');
        }

        $message = $this->connexion->fetchAssociative(
            'INSERT INTO message (structure_id, conversation_id, membre_id, contenu)
             VALUES (:structure, :conversation, :membre, :contenu) RETURNING id, cree_le',
            ['structure' => $structureId, 'conversation' => $id, 'membre' => $membreId, 'contenu' => $contenu],
        );

        return new JsonResponse($message, 201);
    }

    /** Vérifie que l'utilisateur fait partie de cette conversation et renvoie son id de membre. */
    private function participantOuErreur(string $conversationId, string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            'SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur',
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new BadRequestHttpException('Vous n\'êtes pas membre de cette structure.');
        }

        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM conversation WHERE id = :id AND structure_id = :structure',
            ['id' => $conversationId, 'structure' => $structureId],
        );
        if (!$existe) {
            throw new NotFoundHttpException('Conversation introuvable.');
        }

        $participant = $this->connexion->fetchOne(
            'SELECT 1 FROM conversation_participant WHERE conversation_id = :conversation AND membre_id = :membre',
            ['conversation' => $conversationId, 'membre' => $membreId],
        );
        if (!$participant) {
            throw new AccessDeniedHttpException('Vous ne participez pas à cette conversation.');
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
