<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /articles et /articles/{id}/lots en HTTP réel contre un vrai PostgreSQL
 * (fixtures posées par tests-acces.sh, jamais de mock) : lecture ouverte aux membres,
 * création/suppression/ajout de lot réservés au dirigeant, module "stock" requis,
 * isolation entre structures.
 */
class ArticleControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    private const STRUCTURE_B = '00000000-0000-0000-0000-00000000b001';

    public function testListeOuverteATousLesMembres(): void
    {
        $client = static::createClient();
        $client->request('GET', '/articles', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A));

        $this->assertResponseIsSuccessful();
    }

    public function testCycleDeVieComplet(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/articles', server: $entetes, content: json_encode(['nom' => 'Riz', 'unite' => 'kg']));
        $this->assertResponseStatusCodeSame(201);
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('POST', "/articles/$id/lots", server: $entetes, content: json_encode(['quantite' => 50]));
        $this->assertResponseStatusCodeSame(201);

        $client->request('GET', '/articles', server: $entetes);
        $article = $this->trouver(json_decode($client->getResponse()->getContent(), true), $id);
        $this->assertSame('50.000', $article['quantite']);
    }

    public function testSuppressionRefuseeSiStockRestant(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/articles', server: $entetes, content: json_encode(['nom' => 'Couvertures', 'unite' => 'u']));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];
        $client->request('POST', "/articles/$id/lots", server: $entetes, content: json_encode(['quantite' => 5]));

        $client->request('DELETE', "/articles/$id", server: $entetes);
        $this->assertResponseStatusCodeSame(400);
    }

    public function testSuppressionSansStock(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/articles', server: $entetes, content: json_encode(['nom' => 'Bâches', 'unite' => 'u']));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('DELETE', "/articles/$id", server: $entetes);
        $this->assertResponseStatusCodeSame(204);
    }

    public function testPlusEtMoinsOuvertsAuxMembres(): void
    {
        $client = static::createClient();
        $dirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/articles', server: $dirigeant, content: json_encode(['nom' => 'Litière', 'unite' => 'sacs', 'seuil_alerte' => 1]));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $benevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('POST', "/articles/$id/ajuster", server: $benevole, content: json_encode(['sens' => 'moins']));
        $this->assertResponseStatusCodeSame(400);

        $client->request('POST', "/articles/$id/ajuster", server: $benevole, content: json_encode(['sens' => 'plus']));
        $client->request('POST', "/articles/$id/ajuster", server: $benevole, content: json_encode(['sens' => 'plus']));
        $this->assertEquals(2, json_decode($client->getResponse()->getContent(), true)['quantite']);

        $client->request('POST', "/articles/$id/ajuster", server: $benevole, content: json_encode(['sens' => 'moins']));
        $this->assertResponseIsSuccessful();
        $this->assertEquals(1, json_decode($client->getResponse()->getContent(), true)['quantite']);

        $client->request('POST', "/articles/$id/ajuster", server: $benevole, content: json_encode(['sens' => 'beaucoup']));
        $this->assertResponseStatusCodeSame(400);
    }

    public function testBenevoleNePeutPasCreer(): void
    {
        $client = static::createClient();
        $client->request('POST', '/articles', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode([
            'nom' => 'Riz', 'unite' => 'kg',
        ]));

        $this->assertResponseStatusCodeSame(403);
    }

    public function testIsolationEntreStructures(): void
    {
        $client = static::createClient();
        $entetesA = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/articles', server: $entetesA, content: json_encode(['nom' => 'Pâtes', 'unite' => 'kg']));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $entetesB = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_B);
        $client->request('GET', "/articles/$id/lots", server: $entetesB);

        $this->assertResponseStatusCodeSame(404);
    }

    /** @param array<int, array<string, mixed>> $articles */
    private function trouver(array $articles, string $id): array
    {
        foreach ($articles as $a) {
            if ($a['id'] === $id) {
                return $a;
            }
        }

        throw new \RuntimeException('Article introuvable dans la liste.');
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
