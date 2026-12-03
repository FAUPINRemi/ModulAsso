<?php

namespace App\Tests\Integration;

use App\Auth\Jwt;
use App\EventListener\AuthentificationListener;
use App\EventListener\ContexteStructureListener;
use App\EventListener\RequiresModuleListener;
use App\Tests\Fixtures\ControleurAvecModuleFixture;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ControllerEvent;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\HttpKernelInterface;

/**
 * Teste #[RequiresModule] sur un vrai PostgreSQL (fixtures posées par tests-acces.sh,
 * jamais de mock). La structure_module elle-même est sous RLS : on doit donc s'authentifier
 * et passer par ContexteStructureListener (vrai SET LOCAL) avant RequiresModuleListener,
 * comme en production, sinon la requête de ce dernier ne voit aucune ligne.
 */
class RequiresModuleListenerTest extends KernelTestCase
{
    private const UTILISATEUR = '00000000-0000-0000-0000-0000000000c1';
    private const STRUCTURE_MODULE_ACTIF = '00000000-0000-0000-0000-00000000a001';
    private const STRUCTURE_MODULE_INACTIF = '00000000-0000-0000-0000-00000000b001';

    public function testSansStructureRefuse(): void
    {
        self::bootKernel();
        $listener = self::getContainer()->get(RequiresModuleListener::class);

        $this->expectException(AccessDeniedHttpException::class);
        $listener->surControleur($this->evenement());
    }

    public function testModuleInactifRefuse(): void
    {
        $this->poserContexte(self::STRUCTURE_MODULE_INACTIF);
        $listener = self::getContainer()->get(RequiresModuleListener::class);

        $this->expectException(AccessDeniedHttpException::class);
        $listener->surControleur($this->evenement());
    }

    public function testModuleActifAutorise(): void
    {
        $this->poserContexte(self::STRUCTURE_MODULE_ACTIF);
        $listener = self::getContainer()->get(RequiresModuleListener::class);

        $listener->surControleur($this->evenement());
        $this->addToAssertionCount(1); // pas d'exception levée = accès autorisé
    }

    private function poserContexte(string $structureId): void
    {
        self::bootKernel();
        $container = self::getContainer();
        $jeton = $container->get(Jwt::class)->emettre(self::UTILISATEUR, 'acces', Jwt::DUREE_ACCES);

        $requete = Request::create('/');
        $requete->headers->set('Authorization', 'Bearer ' . $jeton);
        $requete->attributes->set('_route', 'quelconque');
        $container->get(AuthentificationListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));

        $requete->headers->set('X-Structure', $structureId);
        $container->get(ContexteStructureListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));
    }

    private function evenement(): ControllerEvent
    {
        return new ControllerEvent(
            self::$kernel,
            new ControleurAvecModuleFixture(),
            Request::create('/'),
            HttpKernelInterface::MAIN_REQUEST,
        );
    }

    protected function tearDown(): void
    {
        $container = self::getContainer();
        $container->get(AuthentificationListener::class)
            ->surTerminaison(new TerminateEvent(self::$kernel, Request::create('/'), new Response()));
        $container->get(ContexteStructureListener::class)
            ->surTerminaison(new TerminateEvent(self::$kernel, Request::create('/'), new Response()));

        parent::tearDown();
    }
}
