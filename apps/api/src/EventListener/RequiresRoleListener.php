<?php

namespace App\EventListener;

use App\Attribute\LocalisateurAttribut;
use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ControllerEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * 403 si le contrôleur porte #[RequiresRole(...)] et que le rôle de l'utilisateur dans
 * la structure courante n'en fait pas partie. S'exécute après ContexteStructureListener
 * (SET LOCAL déjà posé).
 */
#[AsEventListener(event: KernelEvents::CONTROLLER, method: 'surControleur', priority: 0)]
class RequiresRoleListener
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexteStructure,
        private readonly ContexteUtilisateur $contexteUtilisateur,
    ) {
    }

    public function surControleur(ControllerEvent $event): void
    {
        $exigence = LocalisateurAttribut::trouver($event, RequiresRole::class);
        if ($exigence === null) {
            return;
        }

        $structureId = $this->contexteStructure->id();
        if ($structureId === null) {
            throw new BadRequestHttpException('En-tête X-Structure requis pour cette route.');
        }

        $code = $this->connexion->fetchOne(
            "SELECT r.code FROM membre m JOIN role r ON r.id = m.role_id
             WHERE m.structure_id = :structure AND m.utilisateur_id = :utilisateur AND m.statut = 'actif'",
            ['structure' => $structureId, 'utilisateur' => $this->contexteUtilisateur->id()],
        );

        if ($code === false || !in_array($code, $exigence->codes, true)) {
            throw new AccessDeniedHttpException('Rôle insuffisant pour cette action.');
        }
    }
}
