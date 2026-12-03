<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /roles en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : catalogue global, accessible à tout utilisateur
 * authentifié, refusé sans jeton.
 */
class RoleControllerTest extends WebTestCase
{
    public function testRefuseSansJeton(): void
    {
        $client = static::createClient();
        $client->request('GET', '/roles');

        $this->assertResponseStatusCodeSame(401);
    }

    public function testListeLesRolesPourUnUtilisateurAuthentifie(): void
    {
        $client = static::createClient();
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => 'test@alveo.local',
            'mot_de_passe' => 'Secret123!',
        ]));
        $jeton = json_decode($client->getResponse()->getContent(), true)['access_token'];

        $client->request('GET', '/roles', server: ['HTTP_AUTHORIZATION' => 'Bearer ' . $jeton]);

        $this->assertResponseIsSuccessful();
        $roles = json_decode($client->getResponse()->getContent(), true);
        $this->assertNotEmpty($roles);
    }
}
