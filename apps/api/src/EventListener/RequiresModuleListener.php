<?php

namespace App\EventListener;

use App\Attribute\RequiresModule;
use App\Structure\ContexteStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ControllerEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * 403 si le contrôleur porte #[RequiresModule('code')] et que ce module n'est pas
 * actif pour la structure courante. S'exécute après ContexteStructureListener (SET LOCAL déjà posé).
 */
#[AsEventListener(event: KernelEvents::CONTROLLER, method: 'surControleur', priority: 0)]
class RequiresModuleListener
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
    ) {
    }

    public function surControleur(ControllerEvent $event): void
    {
        $controleur = $event->getController();
        if (is_array($controleur)) {
            [$objet, $methode] = $controleur;
            $reflexion = new \ReflectionMethod($objet, $methode);
        } else {
            $reflexion = new \ReflectionMethod($controleur, '__invoke');
        }

        $attributs = $reflexion->getAttributes(RequiresModule::class);
        if ($attributs === []) {
            $attributs = $reflexion->getDeclaringClass()->getAttributes(RequiresModule::class);
        }
        if ($attributs === []) {
            return;
        }

        /** @var RequiresModule $exigence */
        $exigence = $attributs[0]->newInstance();

        $structureId = $this->contexte->id();
        if ($structureId === null) {
            throw new AccessDeniedHttpException('En-tête X-Structure requis pour cette route.');
        }

        $actif = $this->connexion->fetchOne(
            'SELECT sm.actif FROM structure_module sm JOIN module m ON m.id = sm.module_id
             WHERE sm.structure_id = :structure AND m.code = :code',
            ['structure' => $structureId, 'code' => $exigence->code],
        );

        if ($actif !== true && $actif !== 't') {
            throw new AccessDeniedHttpException(sprintf('Module "%s" inactif pour cette structure.', $exigence->code));
        }
    }
}
