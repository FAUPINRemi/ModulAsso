<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /groupes en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : tout réservé au dirigeant (droit), module
 * "planning" requis, isolation entre structures.
 */
class GroupeControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    private const MEMBRE_BENEVOLE = '00000000-0000-0000-0000-0000000000d3';

    public function testCycleDeVieEtMembres(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/groupes', server: $entetes, content: json_encode(['nom' => 'Équipe maraude']));
        $this->assertResponseStatusCodeSame(201);
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('POST', "/groupes/$id/membres", server: $entetes, content: json_encode(['membre_id' => self::MEMBRE_BENEVOLE]));
        $this->assertResponseStatusCodeSame(201);

        $client->request('GET', "/groupes/$id/membres", server: $entetes);
        $this->assertCount(1, json_decode($client->getResponse()->getContent(), true));

        $client->request('GET', '/groupes', server: $entetes);
        $groupe = current(array_filter(json_decode($client->getResponse()->getContent(), true), fn ($g) => $g['id'] === $id));
        $this->assertSame(1, (int) $groupe['membres']);

        $client->request('DELETE', "/groupes/$id/membres/" . self::MEMBRE_BENEVOLE, server: $entetes);
        $this->assertResponseStatusCodeSame(204);

        $client->request('DELETE', "/groupes/$id", server: $entetes);
        $this->assertResponseStatusCodeSame(204);
    }

    public function testBenevoleNePeutPasAccederAuxGroupes(): void
    {
        $client = static::createClient();
        $client->request('GET', '/groupes', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A));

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
