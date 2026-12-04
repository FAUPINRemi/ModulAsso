<?php

namespace App\TempsReel;

use App\Structure\ContexteStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Après chaque écriture réussie dans une structure (événement, dispo, tâche, stock, groupe, membre...),
 * prévient ses membres actifs par l'événement temps réel "maj" : leurs écrans ouverts se rafraîchissent.
 * La messagerie et les notifications ont leurs propres événements (message, conversation, notification).
 * S'exécute pendant la transaction (RLS posée) ; Diffuseur publie après le commit.
 */
#[AsEventListener(event: KernelEvents::RESPONSE, method: 'surReponse', priority: -10)]
class ChangementsListener
{
    /** Premier segment de la route => domaine envoyé au navigateur. */
    public const DOMAINES = [
        'evenements' => 'evenements',
        'disponibilites' => 'disponibilites',
        'taches' => 'taches',
        'groupes' => 'groupes',
        'articles' => 'stock',
        'lots' => 'stock',
        'lieux' => 'lieux',
        'membres' => 'membres',
        'invitations' => 'membres',
        'modules' => 'modules',
        'structure' => 'structure',
    ];

    private const ECRITURES = ['POST', 'PUT', 'PATCH', 'DELETE'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly Diffuseur $diffuseur,
    ) {
    }

    public static function domaine(string $methode, string $chemin): ?string
    {
        if (!in_array($methode, self::ECRITURES, true)) {
            return null;
        }
        $segments = explode('/', trim($chemin, '/'));
        // Ouvrir la conversation d'un événement : déjà annoncé par l'événement "conversation".
        if (($segments[0] ?? '') === 'evenements' && ($segments[2] ?? '') === 'conversation') {
            return null;
        }

        return self::DOMAINES[$segments[0] ?? ''] ?? null;
    }

    public function surReponse(ResponseEvent $event): void
    {
        $structureId = $this->contexte->id();
        $requete = $event->getRequest();
        if (!$event->isMainRequest() || $structureId === null || !$event->getResponse()->isSuccessful()) {
            return;
        }
        $domaine = self::domaine($requete->getMethod(), $requete->getPathInfo());
        if ($domaine === null) {
            return;
        }

        try {
            $utilisateurs = $this->connexion->fetchFirstColumn(
                "SELECT utilisateur_id FROM membre WHERE structure_id = :structure AND statut = 'actif'",
                ['structure' => $structureId],
            );
        } catch (\Throwable) {
            return; // Le temps réel est un confort : il ne casse jamais la réponse.
        }
        $this->diffuseur->diffuser('maj', array_map('strval', $utilisateurs), ['structure_id' => $structureId, 'domaine' => $domaine]);
    }
}
