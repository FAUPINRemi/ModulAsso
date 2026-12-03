<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Conversations libres entre membres (les conversations d'équipe/groupe/événement se créent avec eux). */
#[RequiresModule('messagerie')]
class ConversationController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/conversations', name: 'conversations_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $membreId = $this->membreIdOuErreur($this->structureIdOuErreur());

        $conversations = $this->connexion->fetchAllAssociative(
            'SELECT c.id, c.type, c.nom,
                    (SELECT m.contenu FROM message m WHERE m.conversation_id = c.id AND m.supprime_le IS NULL
                      ORDER BY m.cree_le DESC LIMIT 1) AS dernier_message,
                    (SELECT m.cree_le FROM message m WHERE m.conversation_id = c.id AND m.supprime_le IS NULL
                      ORDER BY m.cree_le DESC LIMIT 1) AS dernier_message_le
               FROM conversation c
               JOIN conversation_participant cp ON cp.conversation_id = c.id
              WHERE cp.membre_id = :membre
              ORDER BY dernier_message_le DESC NULLS LAST',
            ['membre' => $membreId],
        );

        return new JsonResponse($conversations);
    }

    #[Route('/conversations', name: 'conversations_creer', methods: ['POST'])]
    public function creer(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->membreIdOuErreur($structureId);

        $corps = json_decode($requete->getContent(), true) ?? [];
        $participants = $corps['participant_ids'] ?? null;
        if (!is_array($participants)) {
            throw new BadRequestHttpException('participant_ids requis.');
        }

        $id = $this->connexion->fetchOne(
            "INSERT INTO conversation (structure_id, type, nom, cree_par) VALUES (:structure, 'libre', :nom, :cree_par) RETURNING id",
            ['structure' => $structureId, 'nom' => $corps['nom'] ?? null, 'cree_par' => $membreId],
        );

        foreach ([...$participants, $membreId] as $participantId) {
            $this->connexion->executeStatement(
                'INSERT INTO conversation_participant (structure_id, conversation_id, membre_id)
                 VALUES (:structure, :conversation, :membre) ON CONFLICT DO NOTHING',
                ['structure' => $structureId, 'conversation' => $id, 'membre' => $participantId],
            );
        }

        return new JsonResponse(['id' => $id], 201);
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
