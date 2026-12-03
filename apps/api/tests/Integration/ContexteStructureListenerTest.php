<?php

namespace App\Tests\Integration;

use App\Auth\Jwt;
use App\EventListener\AuthentificationListener;
use App\EventListener\ContexteStructureListener;
use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\HttpKernelInterface;

/**
 * Teste le SET LOCAL app.structure_id et la vérification d'appartenance sur un vrai
 * PostgreSQL (fixtures posées par tests-acces.sh, jamais de mock). Comme en production,
 * on doit d'abord authentifier (AuthentificationListener) pour que utilisateur_courant()
 * fonctionne : c'est lui que la policy "mes_adhesions" utilise.
 */
class ContexteStructureListenerTest extends KernelTestCase
{
    private const UTILISATEUR = '00000000-0000-0000-0000-0000000000c1';
    private const STRUCTURE_MEMBRE = '00000000-0000-0000-0000-00000000a001';
    private const STRUCTURE_PAS_MEMBRE = '00000000-0000-0000-0000-00000000c001';

    public function testPoseLeContextePostgresPourUneStructureDontOnEstMembre(): void
    {
        $requete = $this->authentifier();
        $requete->headers->set('X-Structure', self::STRUCTURE_MEMBRE);

        $container = self::getContainer();
        $connexion = $container->get(Connection::class);
        $container->get(ContexteStructureListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));

        $this->assertSame(
            self::STRUCTURE_MEMBRE,
            $connexion->fetchOne("SELECT current_setting('app.structure_id', true)"),
        );
    }

    public function testStructureDontOnNEstPasMembreRefusee(): void
    {
        $requete = $this->authentifier();
        $requete->headers->set('X-Structure', self::STRUCTURE_PAS_MEMBRE);

        $this->expectException(AccessDeniedHttpException::class);
        self::getContainer()->get(ContexteStructureListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));
    }

    public function testEnTeteInvalideRefuse(): void
    {
        $requete = $this->authentifier();
        $requete->headers->set('X-Structure', 'pas-un-uuid');

        $this->expectException(BadRequestHttpException::class);
        self::getContainer()->get(ContexteStructureListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));
    }

    public function testSansEnTeteNeFaitRien(): void
    {
        $requete = $this->authentifier();
        $container = self::getContainer();
        $connexion = $container->get(Connection::class);
        // Une transaction est déjà active ici : celle ouverte par AuthentificationListener
        // pour SET LOCAL app.utilisateur_id. On vérifie que ContexteStructureListener n'en
        // ouvre pas une seconde (nesting level inchangé) et ne pose pas de structure.
        $niveauAvant = $connexion->getTransactionNestingLevel();

        $container->get(ContexteStructureListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));

        $this->assertSame($niveauAvant, $connexion->getTransactionNestingLevel());
        $this->assertFalse((bool) $connexion->fetchOne("SELECT current_setting('app.structure_id', true)"));
    }

    /** Authentifie via un vrai jeton d'accès (AuthentificationListener), comme en production. */
    private function authentifier(): Request
    {
        self::bootKernel();
        $container = self::getContainer();
        $jeton = $container->get(Jwt::class)->emettre(self::UTILISATEUR, 'acces', Jwt::DUREE_ACCES);

        $requete = Request::create('/');
        $requete->headers->set('Authorization', 'Bearer ' . $jeton);
        $requete->attributes->set('_route', 'quelconque');

        $container->get(AuthentificationListener::class)
            ->surRequete(new RequestEvent(self::$kernel, $requete, HttpKernelInterface::MAIN_REQUEST));

        return $requete;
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
