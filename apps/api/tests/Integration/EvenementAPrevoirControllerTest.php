<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /evenements/{id}/a-prevoir sur un vrai PostgreSQL (fixtures de tests-acces.sh) :
 * ajout et retrait réservés à l'encadrant, prise en charge ouverte aux membres, isolation entre structures.
 */
class EvenementAPrevoirControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    private const STRUCTURE_B = '00000000-0000-0000-0000-00000000b001';

    public function testEncadrantAjouteBenevolePrendEtCoche(): void
    {
        $client = static::createClient();
        $dirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $id = $this->creerEvenement($client, $dirigeant);

        $client->request('POST', "/evenements/$id/a-prevoir", server: $dirigeant, content: json_encode(['type' => 'materiel', 'libelle' => 'Trappes', 'quantite' => 2]));
        $this->assertResponseStatusCodeSame(201);
        $elementId = json_decode($client->getResponse()->getContent(), true)['id'];

        $benevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('PATCH', "/evenements/$id/a-prevoir/$elementId", server: $benevole, content: json_encode(['je_m_en_occupe' => true, 'fait' => true]));
        $this->assertResponseIsSuccessful();
        $element = json_decode($client->getResponse()->getContent(), true);
        $this->assertTrue($element['fait']);
        $this->assertSame('00000000-0000-0000-0000-0000000000d3', $element['membre_id']);

        $client->request('DELETE', "/evenements/$id/a-prevoir/$elementId", server: $benevole);
        $this->assertResponseStatusCodeSame(403);
        $client->request('DELETE', "/evenements/$id/a-prevoir/$elementId", server: $dirigeant);
        $this->assertResponseStatusCodeSame(204);
    }

    public function testBenevoleNePeutPasAjouter(): void
    {
        $client = static::createClient();
        $id = $this->creerEvenement($client, $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A));
        $client->request('POST', "/evenements/$id/a-prevoir", server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode(['type' => 'document', 'libelle' => 'Liste']));

        $this->assertResponseStatusCodeSame(403);
    }

    public function testTypeInvalideRefuse(): void
    {
        $client = static::createClient();
        $dirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $id = $this->creerEvenement($client, $dirigeant);
        $client->request('POST', "/evenements/$id/a-prevoir", server: $dirigeant, content: json_encode(['type' => 'nourriture', 'libelle' => 'Pain']));

        $this->assertResponseStatusCodeSame(400);
    }

    public function testIsolationEntreStructures(): void
    {
        $client = static::createClient();
        $id = $this->creerEvenement($client, $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A));
        $client->request('POST', "/evenements/$id/a-prevoir", server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_B), content: json_encode(['type' => 'document', 'libelle' => 'Liste']));

        $this->assertResponseStatusCodeSame(404);
    }

    /** @param array<string, string> $entetes */
    private function creerEvenement(KernelBrowser $client, array $entetes): string
    {
        $client->request('POST', '/evenements', server: $entetes, content: json_encode([
            'titre' => 'Capture',
            'debut' => '2027-02-01T09:00:00+00:00',
            'fin' => '2027-02-01T12:00:00+00:00',
        ]));

        return json_decode($client->getResponse()->getContent(), true)['id'];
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
