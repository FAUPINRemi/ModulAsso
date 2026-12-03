<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /taches en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : création/modification/bascule ouvertes à tout
 * membre, suppression réservée au dirigeant (droit), module "planning" requis.
 */
class TacheControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testCycleDeVieComplet(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/taches', server: $entetes, content: json_encode(['titre' => 'Confirmer la salle']));
        $this->assertResponseStatusCodeSame(201);
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('PATCH', "/taches/$id", server: $entetes, content: json_encode(['description' => 'avant vendredi']));
        $this->assertResponseIsSuccessful();

        $client->request('PUT', "/taches/$id/faite", server: $entetes, content: json_encode(['faite' => true]));
        $this->assertResponseIsSuccessful();

        $client->request('GET', '/taches', server: $entetes);
        $tache = current(array_filter(json_decode($client->getResponse()->getContent(), true), fn ($t) => $t['id'] === $id));
        $this->assertNotNull($tache['faite_le']);
    }

    public function testBenevoleNePeutPasSupprimer(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/taches', server: $entetes, content: json_encode(['titre' => 'Prévenir la mairie']));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('DELETE', "/taches/$id", server: $entetes);

        $this->assertResponseStatusCodeSame(403);
    }

    public function testDirigeantPeutSupprimer(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/taches', server: $entetes, content: json_encode(['titre' => 'Charger le camion']));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('DELETE', "/taches/$id", server: $entetes);

        $this->assertResponseStatusCodeSame(204);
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
