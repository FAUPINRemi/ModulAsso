<?php

namespace App\EventListener;

use App\Auth\Jwt;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Vérifie le jeton d'accès (Authorization: Bearer ...) et pose SET LOCAL app.utilisateur_id,
 * pour que la policy "mes_adhesions" (table membre) et la vérification d'appartenance dans
 * ContexteStructureListener fonctionnent. S'exécute avant lui (priorité plus haute).
 */
#[AsEventListener(event: KernelEvents::REQUEST, method: 'surRequete', priority: 8)]
#[AsEventListener(event: KernelEvents::EXCEPTION, method: 'surException', priority: -100)]
#[AsEventListener(event: KernelEvents::TERMINATE, method: 'surTerminaison')]
class AuthentificationListener
{
    /** Routes accessibles sans jeton. */
    private const ROUTES_PUBLIQUES = [
        'sante', 'auth_connexion', 'auth_rafraichissement', 'auth_deconnexion',
        'auth_externe_liste', 'auth_externe_autorisation', 'auth_externe_connexion',
        'demande_structure_creer', 'invitations_apercu', 'invitations_accepter',
    ];
    private const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    private bool $transactionOuverte = false;

    public function __construct(
        private readonly Jwt $jwt,
        private readonly Connection $connexion,
        private readonly ContexteUtilisateur $contexte,
    ) {
    }

    public function surRequete(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $requete = $event->getRequest();
        if (in_array($requete->attributes->get('_route'), self::ROUTES_PUBLIQUES, true)) {
            return;
        }

        $enTete = $requete->headers->get('Authorization', '');
        if (!str_starts_with($enTete, 'Bearer ')) {
            throw new UnauthorizedHttpException('Bearer', 'Authentification requise.');
        }

        $donnees = $this->jwt->verifier(substr($enTete, 7), 'acces');
        if ($donnees === null || !preg_match(self::UUID, $donnees['sub'])) {
            throw new UnauthorizedHttpException('Bearer', 'Jeton invalide ou expiré.');
        }

        // Un compte supprimé (RGPD) perd l'accès dès cette requête, sans attendre
        // l'expiration du jeton d'accès (jusqu'à 15 min sinon).
        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM utilisateur WHERE id = :id AND supprime_le IS NULL',
            ['id' => $donnees['sub']],
        );
        if (!$existe) {
            throw new UnauthorizedHttpException('Bearer', 'Compte supprimé.');
        }

        $this->connexion->beginTransaction();
        $this->transactionOuverte = true;
        $this->connexion->executeStatement(sprintf(
            "SET LOCAL app.utilisateur_id = '%s'",
            $donnees['sub'],
        ));
        $this->contexte->definir($donnees['sub']);
    }

    public function surException(ExceptionEvent $event): void
    {
        if ($this->transactionOuverte) {
            $this->connexion->rollBack();
            $this->transactionOuverte = false;
        }
    }

    public function surTerminaison(TerminateEvent $event): void
    {
        if ($this->transactionOuverte) {
            $this->connexion->commit();
            $this->transactionOuverte = false;
        }
    }
}
