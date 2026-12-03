<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /modules en HTTP réel contre un vrai PostgreSQL (fixtures posées par
 * tests-acces.sh, jamais de mock) : lecture ouverte à tout membre, activation réservée
 * au dirigeant, isolation entre structures (chacune garde ses propres activations).
 */
class ModuleControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    private const STRUCTURE_B = '00000000-0000-0000-0000-00000000b001';

    public function testListeOuverteATousLesMembres(): void
    {
        $client = static::createClient();
        $client->request('GET', '/modules', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A));

        $this->assertResponseIsSuccessful();
        $modules = json_decode($client->getResponse()->getContent(), true);
        $this->assertNotEmpty($modules);
        $this->assertTrue($this->trouverActif($modules, 'planning'));
    }

    public function testDirigeantPeutActiverEtDesactiver(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('PATCH', '/modules/messagerie', server: $entetes, content: json_encode(['actif' => false]));
        $this->assertResponseIsSuccessful();
        $client->request('GET', '/modules', server: $entetes);
        $this->assertFalse($this->trouverActif(json_decode($client->getResponse()->getContent(), true), 'messagerie'));

        $client->request('PATCH', '/modules/messagerie', server: $entetes, content: json_encode(['actif' => true]));
        $this->assertResponseIsSuccessful();
        $client->request('GET', '/modules', server: $entetes);
        $this->assertTrue($this->trouverActif(json_decode($client->getResponse()->getContent(), true), 'messagerie'));
    }

    public function testBenevoleNePeutPasActiver(): void
    {
        $client = static::createClient();
        $client->request('PATCH', '/modules/stock', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode([
            'actif' => false,
        ]));

        $this->assertResponseStatusCodeSame(403);
    }

    public function testIsolationEntreStructures(): void
    {
        $client = static::createClient();
        $entetesA = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('PATCH', '/modules/stock', server: $entetesA, content: json_encode(['actif' => false]));
        $client->request('GET', '/modules', server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_B));

        try {
            // b001 garde son propre état pour "stock" (actif), non affecté par le changement sur a001.
            $this->assertTrue($this->trouverActif(json_decode($client->getResponse()->getContent(), true), 'stock'));
        } finally {
            // D'autres tests (ArticleControllerTest, MouvementStockControllerTest...) partagent
            // ces fixtures dans la même exécution : on remet "stock" actif sur a001.
            $client->request('PATCH', '/modules/stock', server: $entetesA, content: json_encode(['actif' => true]));
        }
    }

    /** @param array<int, array<string, mixed>> $modules */
    private function trouverActif(array $modules, string $code): bool
    {
        foreach ($modules as $m) {
            if ($m['code'] === $code) {
                return (bool) $m['actif'];
            }
        }

        throw new \RuntimeException("Module \"$code\" introuvable dans la liste.");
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
