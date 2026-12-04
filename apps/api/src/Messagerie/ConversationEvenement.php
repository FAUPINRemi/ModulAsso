<?php

namespace App\Messagerie;

use App\TempsReel\Diffuseur;
use Doctrine\DBAL\Connection;

/**
 * Conversation d'un événement : une seule par événement (index conversation_une_par_evenement).
 * Elle naît avec l'événement et chaque inscrit y entre : elle apparaît dans sa liste de conversations
 * sans passer par le bouton de la fiche. À appeler dans le contexte de la structure (RLS).
 */
class ConversationEvenement
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly Diffuseur $diffuseur,
    ) {
    }

    public function messagerieActive(string $structureId): bool
    {
        $actif = $this->connexion->fetchOne(
            "SELECT sm.actif FROM structure_module sm JOIN module m ON m.id = sm.module_id
              WHERE sm.structure_id = :structure AND m.code = 'messagerie'",
            ['structure' => $structureId],
        );

        return $actif === true || $actif === 't';
    }

    /** Renvoie l'id de la conversation, créée si besoin, après y avoir ajouté le membre. */
    public function rejoindre(string $structureId, string $evenementId, string $membreId): string
    {
        $conversationId = $this->connexion->fetchOne(
            'SELECT id FROM conversation WHERE evenement_id = :id AND structure_id = :structure',
            ['id' => $evenementId, 'structure' => $structureId],
        );
        if (!is_string($conversationId)) {
            $conversationId = (string) $this->connexion->fetchOne(
                "INSERT INTO conversation (structure_id, type, evenement_id, cree_par)
                 VALUES (:structure, 'evenement', :evenement, :membre)
                 ON CONFLICT (structure_id, evenement_id) WHERE type = 'evenement'
                 DO UPDATE SET evenement_id = EXCLUDED.evenement_id
                 RETURNING id",
                ['structure' => $structureId, 'evenement' => $evenementId, 'membre' => $membreId],
            );
        }

        $ajoute = $this->connexion->executeStatement(
            'INSERT INTO conversation_participant (structure_id, conversation_id, membre_id)
             VALUES (:structure, :conversation, :membre) ON CONFLICT DO NOTHING',
            ['structure' => $structureId, 'conversation' => $conversationId, 'membre' => $membreId],
        );
        if ($ajoute > 0) {
            $utilisateur = $this->connexion->fetchOne('SELECT utilisateur_id FROM membre WHERE id = :id', ['id' => $membreId]);
            if (is_string($utilisateur)) {
                $this->diffuseur->diffuser('conversation', [$utilisateur], ['conversation_id' => $conversationId]);
            }
        }

        return $conversationId;
    }
}
