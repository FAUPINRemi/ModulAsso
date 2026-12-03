<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /lieux en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : lecture ouverte aux membres, création réservée au
 * dirigeant (droit), module "planning" requis.
 */
class LieuControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testDirigeantPeutCreerEtLister(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/lieux', server: $entetes, content: json_encode(['nom' => 'Local associatif']));
        $this->assertResponseStatusCodeSame(201);

        $client->request('GET', '/lieux', server: $entetes);
        $this->assertResponseIsSuccessful();
        $noms = array_column(json_decode($client->getResponse()->getContent(), true), 'nom');
        $this->assertContains('Local associatif', $noms);
    }

    public function testBenevoleNePeutPasCreer(): void
    {
        $client = static::createClient();
        $client->request('POST', '/lieux', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode([
            'nom' => 'Local associatif',
        ]));

        $this->assertResponseStatusCodeSame(403);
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
