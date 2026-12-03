<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use App\TempsReel\Diffuseur;
use Doctrine\DBAL\ArrayParameterType;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Conversations (maquettes M-Messages et B-Messagerie) : libres, d'équipe, de groupe ou d'événement. */
#[RequiresModule('messagerie')]
class ConversationController
{
    private const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

    /** Nom affiché : le nom donné, sinon celui du groupe ou de l'événement. */
    private const NOM = "COALESCE(c.nom, g.nom, e.titre, 'Conversation')";

    /** Messages non lus d'une conversation c pour le participant cp. */
    private const NON_LUS = '(SELECT count(*) FROM message n
          WHERE n.conversation_id = c.id AND n.supprime_le IS NULL AND n.membre_id <> cp.membre_id
            AND (cp.lu_jusqua_message_id IS NULL
                 OR n.cree_le > (SELECT l.cree_le FROM message l WHERE l.id = cp.lu_jusqua_message_id)))';

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
        private readonly Diffuseur $diffuseur,
    ) {
    }

    #[Route('/conversations', name: 'conversations_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $membreId = $this->membreIdOuErreur($this->structureIdOuErreur());

        $conversations = $this->connexion->fetchAllAssociative(
            'SELECT c.id, c.type, '.self::NOM.' AS nom, c.evenement_id, e.debut AS evenement_debut,
                    d.contenu AS dernier_message, d.cree_le AS dernier_message_le,
                    du.prenom AS dernier_auteur, (d.membre_id = cp.membre_id) AS dernier_de_moi,
                    '.self::NON_LUS.' AS non_lus,
                    (SELECT count(*) FROM conversation_participant p WHERE p.conversation_id = c.id) AS participants
               FROM conversation c
               JOIN conversation_participant cp ON cp.conversation_id = c.id AND cp.membre_id = :membre
               LEFT JOIN groupe g ON g.id = c.groupe_id
               LEFT JOIN evenement e ON e.id = c.evenement_id
               LEFT JOIN LATERAL (SELECT m.contenu, m.cree_le, m.membre_id FROM message m
                                   WHERE m.conversation_id = c.id AND m.supprime_le IS NULL
                                   ORDER BY m.cree_le DESC LIMIT 1) d ON true
               LEFT JOIN membre dm ON dm.id = d.membre_id
               LEFT JOIN utilisateur du ON du.id = dm.utilisateur_id
              WHERE c.archivee_le IS NULL
              ORDER BY COALESCE(d.cree_le, c.cree_le) DESC',
            ['membre' => $membreId],
        );

        return new JsonResponse($conversations);
    }

    /** Total des messages non lus : pastille de la barre du bas et de la colonne. */
    #[Route('/conversations/non-lus', name: 'conversations_non_lus', methods: ['GET'], priority: 10)]
    public function nonLus(): JsonResponse
    {
        $membreId = $this->membreIdOuErreur($this->structureIdOuErreur());
        $total = $this->connexion->fetchOne(
            'SELECT COALESCE(sum('.self::NON_LUS.'), 0)
               FROM conversation c
               JOIN conversation_participant cp ON cp.conversation_id = c.id AND cp.membre_id = :membre
              WHERE c.archivee_le IS NULL',
            ['membre' => $membreId],
        );

        return new JsonResponse(['non_lus' => (int) $total]);
    }

    #[Route('/conversations/{id}', name: 'conversations_lire', methods: ['GET'], requirements: ['id' => self::UUID])]
    public function lire(string $id): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->membreIdOuErreur($structureId);

        $conversation = $this->connexion->fetchAssociative(
            'SELECT c.id, c.type, '.self::NOM.' AS nom, c.evenement_id, e.debut AS evenement_debut
               FROM conversation c
               JOIN conversation_participant cp ON cp.conversation_id = c.id AND cp.membre_id = :membre
               LEFT JOIN groupe g ON g.id = c.groupe_id
               LEFT JOIN evenement e ON e.id = c.evenement_id
              WHERE c.id = :id AND c.structure_id = :structure',
            ['id' => $id, 'membre' => $membreId, 'structure' => $structureId],
        );
        if ($conversation === false) {
            throw new NotFoundHttpException('Conversation introuvable.');
        }

        $conversation['participants'] = $this->connexion->fetchAllAssociative(
            'SELECT m.id AS membre_id, u.prenom, u.nom, r.code AS role_code
               FROM conversation_participant p
               JOIN membre m ON m.id = p.membre_id
               JOIN role r ON r.id = m.role_id
               JOIN utilisateur u ON u.id = m.utilisateur_id
              WHERE p.conversation_id = :id
              ORDER BY u.prenom, u.nom',
            ['id' => $id],
        );
        // Le fil en direct reconnaît ses propres messages par cet id.
        $conversation['mon_membre_id'] = $membreId;

        return new JsonResponse($conversation);
    }

    /** Corps : {nom, participant_ids: [...]} ou {nom, toute_asso: true}. */
    #[Route('/conversations', name: 'conversations_creer', methods: ['POST'])]
    public function creer(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->membreIdOuErreur($structureId);
        $corps = json_decode($requete->getContent(), true) ?? [];

        $nom = is_string($corps['nom'] ?? null) ? trim($corps['nom']) : '';
        if (mb_strlen($nom) < 2 || mb_strlen($nom) > 150) {
            throw new BadRequestHttpException('nom : entre 2 et 150 caractères.');
        }

        if (($corps['toute_asso'] ?? false) === true) {
            $participants = $this->connexion->fetchFirstColumn(
                "SELECT id FROM membre WHERE structure_id = :structure AND statut = 'actif'",
                ['structure' => $structureId],
            );
        } else {
            $ids = $corps['participant_ids'] ?? null;
            if (!is_array($ids) || $ids === [] || count(array_filter($ids, fn ($i) => !is_string($i) || !preg_match('/^'.self::UUID.'$/', $i))) > 0) {
                throw new BadRequestHttpException('participant_ids : liste de membres requise.');
            }
            $participants = $this->connexion->fetchFirstColumn(
                "SELECT id FROM membre WHERE structure_id = :structure AND statut = 'actif' AND id IN (:ids)",
                ['structure' => $structureId, 'ids' => array_values($ids)],
                ['ids' => ArrayParameterType::STRING],
            );
        }

        $id = (string) $this->connexion->fetchOne(
            "INSERT INTO conversation (structure_id, type, nom, cree_par) VALUES (:structure, 'libre', :nom, :cree_par) RETURNING id",
            ['structure' => $structureId, 'nom' => $nom, 'cree_par' => $membreId],
        );
        foreach (array_unique([...array_map('strval', $participants), $membreId]) as $participantId) {
            $this->ajouterParticipant($structureId, $id, $participantId);
        }
        $this->prevenirParticipants($id);

        return new JsonResponse(['id' => $id], 201);
    }

    /** Ouvrir la conversation d'un événement : créée au premier appel, et l'on y entre. */
    #[Route('/evenements/{id}/conversation', name: 'evenements_conversation', methods: ['POST'], requirements: ['id' => self::UUID])]
    public function deLEvenement(string $id): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->membreIdOuErreur($structureId);

        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM evenement WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $structureId],
        );
        if (!$existe) {
            throw new NotFoundHttpException('Événement introuvable.');
        }

        $conversationId = $this->connexion->fetchOne(
            'SELECT id FROM conversation WHERE evenement_id = :id AND structure_id = :structure ORDER BY cree_le LIMIT 1',
            ['id' => $id, 'structure' => $structureId],
        );
        if (!is_string($conversationId)) {
            $conversationId = (string) $this->connexion->fetchOne(
                "INSERT INTO conversation (structure_id, type, evenement_id, cree_par)
                 VALUES (:structure, 'evenement', :evenement, :membre) RETURNING id",
                ['structure' => $structureId, 'evenement' => $id, 'membre' => $membreId],
            );
        }
        $this->ajouterParticipant($structureId, $conversationId, $membreId);

        return new JsonResponse(['id' => $conversationId]);
    }

    private function ajouterParticipant(string $structureId, string $conversationId, string $membreId): void
    {
        $this->connexion->executeStatement(
            'INSERT INTO conversation_participant (structure_id, conversation_id, membre_id)
             VALUES (:structure, :conversation, :membre) ON CONFLICT DO NOTHING',
            ['structure' => $structureId, 'conversation' => $conversationId, 'membre' => $membreId],
        );
    }

    /** Les autres participants voient la nouvelle conversation apparaître sans recharger. */
    private function prevenirParticipants(string $conversationId): void
    {
        $utilisateurs = $this->connexion->fetchFirstColumn(
            'SELECT m.utilisateur_id FROM conversation_participant p JOIN membre m ON m.id = p.membre_id
              WHERE p.conversation_id = :id',
            ['id' => $conversationId],
        );
        $this->diffuseur->diffuser('conversation', array_map('strval', $utilisateurs), ['conversation_id' => $conversationId]);
    }

    private function membreIdOuErreur(string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            "SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur AND statut = 'actif'",
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new AccessDeniedHttpException('Vous n\'êtes pas membre actif de cette structure.');
        }

        return $membreId;
    }

    private function structureIdOuErreur(): string
    {
        return $this->contexte->id() ?? throw new BadRequestHttpException('En-tête X-Structure requis.');
    }
}
