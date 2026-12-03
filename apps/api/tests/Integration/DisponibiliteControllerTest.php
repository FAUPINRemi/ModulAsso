<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /disponibilites en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : chacun gère ses propres dispos, la vue d'équipe est
 * réservée au dirigeant (droit), module "planning" requis.
 */
class DisponibiliteControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testDefinirEtLireSesDisponibilites(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);

        $client->request('PUT', '/disponibilites/2027-02-01', server: $entetes, content: json_encode(['statut' => 'dispo']));
        $this->assertResponseIsSuccessful();

        $client->request('GET', '/disponibilites/moi?du=2027-02-01&au=2027-02-01', server: $entetes);
        $this->assertResponseIsSuccessful();
        $lignes = json_decode($client->getResponse()->getContent(), true);
        $this->assertCount(1, $lignes);
        $this->assertSame('dispo', $lignes[0]['statut']);
    }

    public function testRemplaceLeStatutDuMemeJour(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);

        $client->request('PUT', '/disponibilites/2027-02-02', server: $entetes, content: json_encode(['statut' => 'dispo']));
        $client->request('PUT', '/disponibilites/2027-02-02', server: $entetes, content: json_encode(['statut' => 'non']));

        $client->request('GET', '/disponibilites/moi?du=2027-02-02&au=2027-02-02', server: $entetes);
        $lignes = json_decode($client->getResponse()->getContent(), true);
        $this->assertCount(1, $lignes);
        $this->assertSame('non', $lignes[0]['statut']);
    }

    public function testJourInvalideRefuse(): void
    {
        $client = static::createClient();
        $client->request('PUT', '/disponibilites/pas-une-date', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode([
            'statut' => 'dispo',
        ]));

        $this->assertResponseStatusCodeSame(400);
    }

    public function testVueEquipeReserveeAuDirigeant(): void
    {
        $client = static::createClient();
        $client->request('GET', '/disponibilites?du=2027-01-01&au=2027-12-31', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A));

        $this->assertResponseStatusCodeSame(403);
    }

    public function testDirigeantVoitLaDisponibiliteDeLequipe(): void
    {
        $client = static::createClient();
        $client->request('PUT', '/disponibilites/2027-02-03', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode([
            'statut' => 'peut_etre',
        ]));

        $client->request('GET', '/disponibilites?du=2027-02-03&au=2027-02-03', server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A));

        $this->assertResponseIsSuccessful();
        $lignes = json_decode($client->getResponse()->getContent(), true);
        $this->assertSame('peut_etre', $lignes[0]['statut']);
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
