<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use App\TempsReel\Diffuseur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Messages d'une conversation. Chaque nouveau message part en temps réel aux participants. */
#[RequiresModule('messagerie')]
class MessageController
{
    private const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
    private const LONGUEUR_MAX = 4000;

    private const CHAMPS = 'msg.id, msg.conversation_id, msg.contenu, msg.membre_id, msg.cree_le,
                            u.prenom, u.nom, r.code AS role_code';

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
        private readonly Diffuseur $diffuseur,
    ) {
    }

    /** Les 200 derniers messages, du plus ancien au plus récent. Ouvrir la conversation la marque comme lue. */
    #[Route('/conversations/{id}/messages', name: 'messages_liste', methods: ['GET'], requirements: ['id' => self::UUID])]
    public function liste(string $id): JsonResponse
    {
        $membreId = $this->participantOuErreur($id, $this->structureIdOuErreur());

        $messages = $this->connexion->fetchAllAssociative(
            'SELECT * FROM (
               SELECT '.self::CHAMPS.', (msg.membre_id = :moi) AS est_moi
                 FROM message msg
                 JOIN membre m ON m.id = msg.membre_id
                 JOIN role r ON r.id = m.role_id
                 JOIN utilisateur u ON u.id = m.utilisateur_id
                WHERE msg.conversation_id = :conversation AND msg.supprime_le IS NULL
                ORDER BY msg.cree_le DESC
                LIMIT 200) derniers
             ORDER BY cree_le ASC',
            ['conversation' => $id, 'moi' => $membreId],
        );
        $this->marquerLu($id, $membreId);

        return new JsonResponse($messages);
    }

    #[Route('/conversations/{id}/messages', name: 'messages_creer', methods: ['POST'], requirements: ['id' => self::UUID])]
    public function creer(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->participantOuErreur($id, $structureId);

        $corps = json_decode($requete->getContent(), true) ?? [];
        $contenu = is_string($corps['contenu'] ?? null) ? trim($corps['contenu']) : '';
        if ($contenu === '' || mb_strlen($contenu) > self::LONGUEUR_MAX) {
            throw new BadRequestHttpException(sprintf('contenu : entre 1 et %d caractères.', self::LONGUEUR_MAX));
        }

        $nouveauId = (string) $this->connexion->fetchOne(
            'INSERT INTO message (structure_id, conversation_id, membre_id, contenu)
             VALUES (:structure, :conversation, :membre, :contenu) RETURNING id',
            ['structure' => $structureId, 'conversation' => $id, 'membre' => $membreId, 'contenu' => $contenu],
        );
        $this->marquerLu($id, $membreId);

        $message = $this->connexion->fetchAssociative(
            'SELECT '.self::CHAMPS.'
               FROM message msg
               JOIN membre m ON m.id = msg.membre_id
               JOIN role r ON r.id = m.role_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE msg.id = :id',
            ['id' => $nouveauId],
        );

        $destinataires = $this->connexion->fetchFirstColumn(
            'SELECT m.utilisateur_id FROM conversation_participant p JOIN membre m ON m.id = p.membre_id
              WHERE p.conversation_id = :conversation',
            ['conversation' => $id],
        );
        $this->diffuseur->diffuser('message', array_map('strval', $destinataires), ['conversation_id' => $id, 'message' => $message]);

        return new JsonResponse($message + ['est_moi' => true], 201);
    }

    /** Marque la conversation comme lue jusqu'au dernier message (message reçu en direct). */
    #[Route('/conversations/{id}/lu', name: 'messages_lu', methods: ['POST'], requirements: ['id' => self::UUID])]
    public function lu(string $id): JsonResponse
    {
        $this->marquerLu($id, $this->participantOuErreur($id, $this->structureIdOuErreur()));

        return new JsonResponse(['statut' => 'ok']);
    }

    private function marquerLu(string $conversationId, string $membreId): void
    {
        $this->connexion->executeStatement(
            'UPDATE conversation_participant
                SET lu_jusqua_message_id = (SELECT id FROM message WHERE conversation_id = :c1 AND supprime_le IS NULL
                                             ORDER BY cree_le DESC LIMIT 1)
              WHERE conversation_id = :c2 AND membre_id = :membre',
            ['c1' => $conversationId, 'c2' => $conversationId, 'membre' => $membreId],
        );
    }

    /** Vérifie que l'utilisateur fait partie de cette conversation et renvoie son id de membre. */
    private function participantOuErreur(string $conversationId, string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            "SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur AND statut = 'actif'",
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new AccessDeniedHttpException('Vous n\'êtes pas membre actif de cette structure.');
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
        return $this->contexte->id() ?? throw new BadRequestHttpException('En-tête X-Structure requis.');
    }
}
