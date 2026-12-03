<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /auth/* en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : connexion, rafraîchissement avec rotation
 * et révocation, déconnexion.
 */
class AuthControllerTest extends WebTestCase
{
    private const EMAIL = 'test@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';

    public function testConnexionAvecMauvaisMotDePasseRefusee(): void
    {
        $client = static::createClient();
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => self::EMAIL,
            'mot_de_passe' => 'faux',
        ]));

        $this->assertResponseStatusCodeSame(401);
    }

    public function testConnexionPuisRafraichissementPuisDeconnexion(): void
    {
        $client = static::createClient();
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => self::EMAIL,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]));
        $this->assertResponseIsSuccessful();
        $jetons = json_decode($client->getResponse()->getContent(), true);
        $this->assertArrayHasKey('access_token', $jetons);
        $refreshInitial = $jetons['refresh_token'];

        // Rafraîchissement : nouveaux jetons, l'ancien refresh devient inutilisable.
        $client->request('POST', '/auth/rafraichissement', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'refresh_token' => $refreshInitial,
        ]));
        $this->assertResponseIsSuccessful();
        $nouveauxJetons = json_decode($client->getResponse()->getContent(), true);
        $this->assertNotSame($refreshInitial, $nouveauxJetons['refresh_token']);

        $client->request('POST', '/auth/rafraichissement', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'refresh_token' => $refreshInitial,
        ]));
        $this->assertResponseStatusCodeSame(401);

        // Déconnexion : le refresh courant devient lui aussi inutilisable.
        $client->request('POST', '/auth/deconnexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'refresh_token' => $nouveauxJetons['refresh_token'],
        ]));
        $this->assertResponseStatusCodeSame(204);

        $client->request('POST', '/auth/rafraichissement', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'refresh_token' => $nouveauxJetons['refresh_token'],
        ]));
        $this->assertResponseStatusCodeSame(401);
    }
}
