<?php

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Teste /evenements et /evenements/{id}/participation en HTTP réel contre un vrai
 * PostgreSQL (fixtures posées par tests-acces.sh, jamais de mock) : lecture ouverte aux
 * membres, création/modification/suppression réservées au dirigeant (droit), module
 * "planning" requis, isolation entre structures, et participation en libre-service.
 */
class EvenementControllerTest extends WebTestCase
{
    private const DIRIGEANT_EMAIL = 'test@alveo.local';
    private const BENEVOLE_EMAIL = 'benevole@alveo.local';
    private const MOT_DE_PASSE = 'Secret123!';
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';
    private const STRUCTURE_B = '00000000-0000-0000-0000-00000000b001';

    public function testListeOuverteATousLesMembres(): void
    {
        $client = static::createClient();
        $client->request('GET', '/evenements', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A));

        $this->assertResponseIsSuccessful();
    }

    public function testCycleDeVieComplet(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/evenements', server: $entetes, content: json_encode([
            'titre' => 'Maraude',
            'debut' => '2027-01-10T18:00:00+00:00',
            'fin' => '2027-01-10T20:00:00+00:00',
        ]));
        $this->assertResponseStatusCodeSame(201);
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('PATCH', "/evenements/$id", server: $entetes, content: json_encode(['titre' => 'Maraude du nord']));
        $this->assertResponseIsSuccessful();
        $this->assertSame('Maraude du nord', json_decode($client->getResponse()->getContent(), true)['titre']);

        $client->request('GET', "/evenements/$id", server: $entetes);
        $this->assertResponseIsSuccessful();

        $client->request('DELETE', "/evenements/$id", server: $entetes);
        $this->assertResponseStatusCodeSame(204);

        $client->request('GET', "/evenements/$id", server: $entetes);
        $this->assertResponseStatusCodeSame(404);
    }

    public function testBenevoleNePeutPasCreer(): void
    {
        $client = static::createClient();
        $client->request('POST', '/evenements', server: $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A), content: json_encode([
            'titre' => 'Maraude',
            'debut' => '2027-01-10T18:00:00+00:00',
            'fin' => '2027-01-10T20:00:00+00:00',
        ]));

        $this->assertResponseStatusCodeSame(403);
    }

    public function testIsolationEntreStructures(): void
    {
        $client = static::createClient();
        $entetesA = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);

        $client->request('POST', '/evenements', server: $entetesA, content: json_encode([
            'titre' => 'Permanence',
            'debut' => '2027-01-11T18:00:00+00:00',
            'fin' => '2027-01-11T20:00:00+00:00',
        ]));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $entetesB = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_B);
        $client->request('GET', "/evenements/$id", server: $entetesB);

        $this->assertResponseStatusCodeSame(404);
    }

    public function testParticiperChangeLeStatut(): void
    {
        $client = static::createClient();
        $entetesDirigeant = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/evenements', server: $entetesDirigeant, content: json_encode([
            'titre' => 'Distribution',
            'debut' => '2027-01-12T18:00:00+00:00',
            'fin' => '2027-01-12T20:00:00+00:00',
        ]));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $entetesBenevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('PUT', "/evenements/$id/participation", server: $entetesBenevole, content: json_encode(['statut' => 'inscrit']));
        $this->assertResponseIsSuccessful();

        $client->request('GET', "/evenements/$id", server: $entetesDirigeant);
        $participants = json_decode($client->getResponse()->getContent(), true)['participants'];
        $this->assertCount(1, $participants);
        $this->assertSame('inscrit', $participants[0]['statut']);
    }

    public function testNombreDePersonnesEtAPrevoirALaCreation(): void
    {
        $client = static::createClient();
        $entetes = $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A);
        $client->request('POST', '/evenements', server: $entetes, content: json_encode([
            'titre' => 'Collecte',
            'debut' => '2027-01-13T09:00:00+00:00',
            'fin' => '2027-01-13T12:00:00+00:00',
            'nb_personnes' => 6,
            'a_prevoir' => [['type' => 'materiel', 'libelle' => 'Gilets', 'quantite' => 6], ['type' => 'document', 'libelle' => 'Attestation']],
        ]));
        $this->assertResponseStatusCodeSame(201);
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $client->request('GET', "/evenements/$id", server: $entetes);
        $evenement = json_decode($client->getResponse()->getContent(), true);
        $this->assertSame(6, $evenement['nb_personnes']);
        $this->assertCount(2, $evenement['a_prevoir']);
        // La conversation naît avec l'événement (messagerie active dans la structure A).
        $this->assertNotNull($evenement['conversation_id']);

        $client->request('PATCH', "/evenements/$id", server: $entetes, content: json_encode(['nb_personnes' => null]));
        $this->assertResponseIsSuccessful();
        $this->assertNull(json_decode($client->getResponse()->getContent(), true)['nb_personnes']);
    }

    public function testNombreDePersonnesInvalideRefuse(): void
    {
        $client = static::createClient();
        $client->request('POST', '/evenements', server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A), content: json_encode([
            'titre' => 'Collecte',
            'debut' => '2027-01-13T09:00:00+00:00',
            'fin' => '2027-01-13T12:00:00+00:00',
            'nb_personnes' => 0,
        ]));

        $this->assertResponseStatusCodeSame(400);
    }

    public function testInscritVoitLaConversationDansSaListe(): void
    {
        $client = static::createClient();
        $client->request('POST', '/evenements', server: $this->enTetes($client, self::DIRIGEANT_EMAIL, self::STRUCTURE_A), content: json_encode([
            'titre' => 'Maraude du soir',
            'debut' => '2027-01-14T18:00:00+00:00',
            'fin' => '2027-01-14T20:00:00+00:00',
        ]));
        $id = json_decode($client->getResponse()->getContent(), true)['id'];

        $entetesBenevole = $this->enTetes($client, self::BENEVOLE_EMAIL, self::STRUCTURE_A);
        $client->request('PUT', "/evenements/$id/participation", server: $entetesBenevole, content: json_encode(['statut' => 'inscrit']));
        $client->request('GET', '/conversations', server: $entetesBenevole);

        $evenements = array_column(json_decode($client->getResponse()->getContent(), true), 'evenement_id');
        $this->assertContains($id, $evenements);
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
