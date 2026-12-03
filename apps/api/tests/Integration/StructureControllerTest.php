<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /structure en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : lecture ouverte aux membres, modification réservée
 * au dirigeant (droit), et refus sans en-tête X-Structure.
 */
class StructureControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testLectureAutoriseeAToutMembre(): void
    {
        $client = static::createClient();
        $client->request('GET', '/structure', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A));

        $this->assertResponseIsSuccessful();
    }

    public function testDirigeantPeutModifier(): void
    {
        $client = static::createClient();
        $client->request(
            'PATCH',
            '/structure',
            server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A),
            content: json_encode(['nom' => 'Nouveau nom']),
        );

        $this->assertResponseIsSuccessful();
    }

    public function testBenevoleNePeutPasModifier(): void
    {
        $client = static::createClient();
        $client->request(
            'PATCH',
            '/structure',
            server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A),
            content: json_encode(['nom' => 'Nouveau nom']),
        );

        $this->assertResponseStatusCodeSame(403);
    }

    public function testSansEnTeteStructureRefuse(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        unset($entetes['HTTP_X_STRUCTURE']);

        $client->request('GET', '/structure', server: $entetes);

        $this->assertResponseStatusCodeSame(400);
    }

    /** @return array<string, string> */
    private function enTetes(KernelBrowser $client, string $email, string $structureId): array
    {
        $client->request('POST', '/auth/connexion', server: ['CONTENT_TYPE' => 'application/json'], content: json_encode([
            'email' => $email,
            'mot_de_passe' => self::MOT_DE_PASSE,
        ]));
        $jeton = json_decode($client->getResponse()->getContent(), true)['access_token'];

        return [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_AUTHORIZATION' => 'Bearer ' . $jeton,
            'HTTP_X_STRUCTURE' => $structureId,
        ];
    }
}
