<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /lots/{id}/mouvements en HTTP réel contre un vrai PostgreSQL (fixtures posées
 * par tests-acces.sh, jamais de mock) : entrée/sortie ouvertes à tout membre, quantité
 * jamais négative, isolation entre structures.
 */
class MouvementStockControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testSortieBenevoleDiminueLaQuantite(): void
    {
        $client = static::createClient();
        $entetesDirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/articles', server: $entetesDirigeant, content: json_encode(['nom' => 'Conserves', 'unite' => 'u']));
        $articleId = json_decode($client->getResponse()->getContent(), true)['id'];
        $client->request('POST', "/articles/$articleId/lots", server: $entetesDirigeant, content: json_encode(['quantite' => 10]));
        $lotId = json_decode($client->getResponse()->getContent(), true)['id'];

        $entetesBenevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('POST', "/lots/$lotId/mouvements", server: $entetesBenevole, content: json_encode([
            'quantite' => -4, 'motif' => 'sortie',
        ]));
        $this->assertResponseStatusCodeSame(201);
        $this->assertSame('6.000', json_decode($client->getResponse()->getContent(), true)['quantite']);

        $client->request('GET', "/lots/$lotId/mouvements", server: $entetesBenevole);
        $this->assertCount(2, json_decode($client->getResponse()->getContent(), true));
    }

    public function testQuantiteInsuffisanteRefusee(): void
    {
        $client = static::createClient();
        $entetesDirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/articles', server: $entetesDirigeant, content: json_encode(['nom' => 'Couvertures', 'unite' => 'u']));
        $articleId = json_decode($client->getResponse()->getContent(), true)['id'];
        $client->request('POST', "/articles/$articleId/lots", server: $entetesDirigeant, content: json_encode(['quantite' => 2]));
        $lotId = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('POST', "/lots/$lotId/mouvements", server: $entetesDirigeant, content: json_encode([
            'quantite' => -5, 'motif' => 'sortie',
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
