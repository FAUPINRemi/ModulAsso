<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /conversations en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : création d'une conversation libre, participants
 * ajoutés automatiquement, module "messagerie" requis.
 */
class ConversationControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    // Membre "d3" de la fixture : le bénévole (c2), déjà membre de a001.
    private const MEMBRE_BENEVOLE_A = '00000000-0000-0000-0000-0000000000d3';

    public function testCreationEtListe(): void
    {
        $client = static::createClient();
        $entetesDirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/conversations', server: $entetesDirigeant, content: json_encode([
            'nom' => 'Organisation événement', 'participant_ids' => [self::MEMBRE_BENEVOLE_A],
        ]));
        $this->assertResponseStatusCodeSame(201);

        $client->request('GET', '/conversations', server: $entetesDirigeant);
        $this->assertResponseIsSuccessful();
        $this->assertNotEmpty(json_decode($client->getResponse()->getContent(), true));

        $entetesBenevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('GET', '/conversations', server: $entetesBenevole);
        $this->assertNotEmpty(json_decode($client->getResponse()->getContent(), true));
    }

    public function testParticipantIdsRequis(): void
    {
        $client = static::createClient();
        $client->request('POST', '/conversations', server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A), content: json_encode([
            'nom' => 'Sans participants',
        ]));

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
