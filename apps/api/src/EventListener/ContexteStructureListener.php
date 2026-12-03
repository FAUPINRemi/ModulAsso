<?php

namespace App\EventListener;

use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Lit l'en-tête X-Structure, vérifie que l'utilisateur authentifié (posé par
 * AuthentificationListener, qui s'exécute avant) est bien membre de cette structure
 * (policy "mes_adhesions" sur la table membre), puis pose SET LOCAL app.structure_id
 * pour que les autres policies RLS (structure_courante()) filtrent correctement.
 */
#[AsEventListener(event: KernelEvents::REQUEST, method: 'surRequete', priority: 7)]
#[AsEventListener(event: KernelEvents::EXCEPTION, method: 'surException', priority: -100)]
#[AsEventListener(event: KernelEvents::TERMINATE, method: 'surTerminaison')]
class ContexteStructureListener
{
    private const EN_TETE = 'X-Structure';
    private const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    private bool $transactionOuverte = false;

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $contexteUtilisateur,
    ) {
    }

    public function surRequete(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $id = $event->getRequest()->headers->get(self::EN_TETE);
        if ($id === null) {
            return;
        }

        if (!preg_match(self::UUID, $id)) {
            throw new BadRequestHttpException(sprintf('En-tête %s invalide.', self::EN_TETE));
        }

        $utilisateurId = $this->contexteUtilisateur->id();
        $estMembre = $utilisateurId !== null && $this->connexion->fetchOne(
            'SELECT 1 FROM membre WHERE utilisateur_id = :utilisateur AND structure_id = :structure',
            ['utilisateur' => $utilisateurId, 'structure' => $id],
        );
        if (!$estMembre) {
            throw new AccessDeniedHttpException('Vous n\'êtes pas membre de cette structure.');
        }

        $this->connexion->beginTransaction();
        $this->transactionOuverte = true;
        $this->connexion->executeStatement(sprintf("SET LOCAL app.structure_id = '%s'", $id));
        $this->contexte->definir($id);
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
