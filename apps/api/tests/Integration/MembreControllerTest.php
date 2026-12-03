<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /membres et /structure en HTTP réel contre un vrai PostgreSQL (fixtures posées
 * par tests-acces.sh, jamais de mock) : droit (dirigeant seul modifie), module n'entre
 * pas en jeu ici (pas de #[RequiresModule]), isolation entre structures.
 */
class MembreControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    private const MEMBRE_BENEVOLE = '00000000-0000-0000-0000-0000000000d3';
    private const MEMBRE_AUTRE_STRUCTURE = '00000000-0000-0000-0000-0000000000d2';

    public function testListeDesMembresDeLaStructureCourante(): void
    {
        $client = static::createClient();
        $client->request('GET', '/membres', server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A));

        $this->assertResponseIsSuccessful();
        $membres = json_decode($client->getResponse()->getContent(), true);
        $this->assertCount(2, $membres); // c1 (dirigeant) et c2 (bénévole), pas d2 (autre structure)
    }

    public function testDirigeantPeutModifierUnMembre(): void
    {
        $client = static::createClient();
        $client->request(
            'PATCH',
            '/membres/' . self::MEMBRE_BENEVOLE,
            server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A),
            content: json_encode(['statut' => 'suspendu']),
        );

        $this->assertResponseIsSuccessful();
    }

    public function testBenevoleNePeutPasModifierUnMembre(): void
    {
        $client = static::createClient();
        $client->request(
            'PATCH',
            '/membres/' . self::MEMBRE_BENEVOLE,
            server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A),
            content: json_encode(['statut' => 'suspendu']),
        );

        $this->assertResponseStatusCodeSame(403);
    }

    public function testMembreDuneAutreStructureInvisible(): void
    {
        $client = static::createClient();
        $client->request(
            'PATCH',
            '/membres/' . self::MEMBRE_AUTRE_STRUCTURE,
            server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A),
            content: json_encode(['statut' => 'suspendu']),
        );

        $this->assertResponseStatusCodeSame(404);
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
