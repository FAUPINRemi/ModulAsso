<?php

namespace App\Tests\Integration;

use App\EventListener\ContexteStructureListener;
use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\HttpKernelInterface;

/**
 * Teste le SET LOCAL app.structure_id sur un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock).
 */
class ContexteStructureListenerTest extends KernelTestCase
{
    private const STRUCTURE = '00000000-0000-0000-0000-00000000a001';

    public function testPoseLeContextePostgres(): void
    {
        self::bootKernel();
        $container = self::getContainer();
        $listener = $container->get(ContexteStructureListener::class);
        $connexion = $container->get(Connection::class);

        $requete = Request::create('/');
        $requete->headers->set('X-Structure', self::STRUCTURE);
        $listener->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));

        $this->assertSame(
            self::STRUCTURE,
            $connexion->fetchOne("SELECT current_setting('app.structure_id', true)"),
        );

        $listener->surTerminaison(new TerminateEvent(self::$kernel, $requete, new Response()));
    }

    public function testEnTeteInvalideRefuse(): void
    {
        self::bootKernel();
        $listener = self::getContainer()->get(ContexteStructureListener::class);
        $requete = Request::create('/');
        $requete->headers->set('X-Structure', 'pas-un-uuid');

        $this->expectException(BadRequestHttpException::class);
        $listener->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));
    }

    public function testSansEnTeteNeFaitRien(): void
    {
        self::bootKernel();
        $container = self::getContainer();
        $listener = $container->get(ContexteStructureListener::class);
        $connexion = $container->get(Connection::class);

        $listener->surRequete(new RequestEvent(self::$kernel, Request::create('/'), HttpKernelInterface::MAIN_REQUEST));

        $this->assertFalse($connexion->isTransactionActive());
    }
}
