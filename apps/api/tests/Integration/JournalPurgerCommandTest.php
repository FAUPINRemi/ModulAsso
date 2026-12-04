<?php

namespace App\Tests\Integration;

use Doctrine\DBAL\Connection;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Tester\CommandTester;

/**
 * Teste app:journal:purger contre un vrai PostgreSQL, avec modulasso_owner (seul rôle
 * qui a le droit de supprimer dans journal, voir 10_rls.sql) : exécuté par tests-acces.sh
 * via exec_owner, pas exec_app comme les tests de contrôleurs.
 */
#[Group('owner')]
class JournalPurgerCommandTest extends KernelTestCase
{
    private const STRUCTURE_A = '00000000-0000-0000-0000-00000000a001';

    public function testSupprimeSeulementLesEntreesAnciennes(): void
    {
        self::bootKernel();
        $connexion = self::getContainer()->get(Connection::class);

        $ancien = $this->inserer($connexion, '13 months');
        $recent = $this->inserer($connexion, '1 month');

        try {
            $tester = new CommandTester((new Application(self::$kernel))->find('app:journal:purger'));
            $tester->execute(['--mois' => '12']);

            $tester->assertCommandIsSuccessful();
            $this->assertNull($this->lire($connexion, $ancien));
            $this->assertNotNull($this->lire($connexion, $recent));
        } finally {
            $connexion->executeStatement('DELETE FROM journal WHERE id = :id', ['id' => $recent]);
        }
    }

    private function inserer(Connection $connexion, string $anciennete): string
    {
        return (string) $connexion->fetchOne(
            "INSERT INTO journal (structure_id, type_cible, action, cree_le)
             VALUES (:structure_id, 'test', 'purge', now() - :anciennete::interval)
             RETURNING id",
            ['structure_id' => self::STRUCTURE_A, 'anciennete' => $anciennete],
        );
    }

    private function lire(Connection $connexion, string $id): ?string
    {
        $trouve = $connexion->fetchOne('SELECT id FROM journal WHERE id = :id', ['id' => $id]);

        return $trouve === false ? null : (string) $trouve;
    }
}
