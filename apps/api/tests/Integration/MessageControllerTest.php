<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /conversations/{id}/messages en HTTP réel contre un vrai PostgreSQL (fixtures
 * posées par tests-acces.sh, jamais de mock) : seuls les participants lisent et écrivent,
 * module "messagerie" requis.
 */
class MessageControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testCycleDeVieComplet(): void
    {
        $client = static::createClient();
        $entetesDirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/conversations', server: $entetesDirigeant, content: json_encode([
            'nom' => 'Discussion', 'participant_ids' => [],
        ]));
        $conversationId = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('POST', "/conversations/$conversationId/messages", server: $entetesDirigeant, content: json_encode([
            'contenu' => 'Bonjour tout le monde',
        ]));
        $this->assertResponseStatusCodeSame(201);

        $client->request('GET', "/conversations/$conversationId/messages", server: $entetesDirigeant);
        $this->assertResponseIsSuccessful();
        $messages = json_decode($client->getResponse()->getContent(), true);
        $this->assertCount(1, $messages);
        $this->assertSame('Bonjour tout le monde', $messages[0]['contenu']);
    }

    public function testContenuVideRefuse(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/conversations', server: $entetes, content: json_encode(['nom' => 'Vide', 'participant_ids' => []]));
        $conversationId = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('POST', "/conversations/$conversationId/messages", server: $entetes, content: json_encode(['contenu' => '   ']));

        $this->assertResponseStatusCodeSame(400);
    }

    public function testNonParticipantRefuse(): void
    {
        $client = static::createClient();
        $entetesDirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/conversations', server: $entetesDirigeant, content: json_encode([
            'nom' => 'Prive', 'participant_ids' => [],
        ]));
        $conversationId = json_decode($client->getResponse()->getContent(), true)['id'];

        $entetesBenevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('GET', "/conversations/$conversationId/messages", server: $entetesBenevole);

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
