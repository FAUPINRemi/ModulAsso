<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /moi en HTTP réel contre un vrai PostgreSQL (fixtures posées par tests-acces.sh,
 * jamais de mock) : accès réservé au titulaire du jeton (pas de paramètre d'id, donc pas
 * d'isolation à tester par id, mais refus sans jeton), export RGPD, et suppression RGPD
 * qui referme l'accès immédiatement (pas seulement à l'expiration du jeton).
 */
class UtilisateurControllerTest extends WebTestCase
{
    private const EMAIL = 'benevole@alveo.local';
    private const EMAIL_A_SUPPRIMER = 'a-supprimer@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';

    public function testRefuseSansJeton(): void
    {
        $client = static::createClient();
        $client->request('GET', '/moi');

        $this->assertResponseStatusCodeSame(401);
    }

    public function testLitEtModifieSonProfil(): void
    {
        $client = static::createClient();
        $jeton = $this->connecter($client, self::EMAIL);

        $client->request('GET', '/moi', server: ['HTTP_AUTHORIZATION' => 'Bearer ' . $jeton]);
        $this->assertResponseIsSuccessful();
        $this->assertSame(self::EMAIL, json_decode($client->getResponse()->getContent(), true)['email']);

        $client->request('PATCH', '/moi', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_AUTHORIZATION' => 'Bearer ' . $jeton,
        ], content: json_encode(['prenom' => 'Ben']));
        $this->assertResponseIsSuccessful();
        $this->assertSame('Ben', json_decode($client->getResponse()->getContent(), true)['prenom']);
    }

    public function testChangementMotDePasseRefuseSiAncienIncorrect(): void
    {
        $client = static::createClient();
        $jeton = $this->connecter($client, self::EMAIL);

        $client->request('PATCH', '/moi/mot-de-passe', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_AUTHORIZATION' => 'Bearer ' . $jeton,
        ], content: json_encode(['ancien_mot_de_passe' => 'faux', 'nouveau_mot_de_passe' => 'NouveauMdp123!']));

        $this->assertResponseStatusCodeSame(401);
    }

    public function testExportRgpd(): void
    {
        $client = static::createClient();
        $jeton = $this->connecter($client, self::EMAIL);

        $client->request('GET', '/moi/export', server: ['HTTP_AUTHORIZATION' => 'Bearer ' . $jeton]);

        $this->assertResponseIsSuccessful();
        $export = json_decode($client->getResponse()->getContent(), true);
        $this->assertArrayHasKey('utilisateur', $export);
        $this->assertArrayHasKey('adhesions', $export);
    }

    public function testSuppressionRgpdReferementAccesImmediatement(): void
    {
        $client = static::createClient();
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => self::EMAIL_A_SUPPRIMER,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]));
        $jetons = json_decode($client->getResponse()->getContent(), true);
        $jeton = $jetons['access_token'];

        $client->request('DELETE', '/moi', server: ['HTTP_AUTHORIZATION' => 'Bearer ' . $jeton]);
        $this->assertResponseStatusCodeSame(204);

        // Le jeton d'accès déjà émis ne doit plus fonctionner, sans attendre son expiration.
        $client->request('GET', '/moi', server: ['HTTP_AUTHORIZATION' => 'Bearer ' . $jeton]);
        $this->assertResponseStatusCodeSame(401);

        // Le refresh token non plus.
        $client->request('POST', '/auth/rafraichissement', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'refresh_token' => $jetons['refresh_token'],
        ]));
        $this->assertResponseStatusCodeSame(401);

        // Et la reconnexion par mot de passe échoue (compte anonymisé).
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => self::EMAIL_A_SUPPRIMER,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]));
        $this->assertResponseStatusCodeSame(401);
    }

    private function connecter(KernelBrowser $client, string $email): string
    {
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => $email,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]));

        return json_decode($client->getResponse()->getContent(), true)['access_token'];
    }
}
