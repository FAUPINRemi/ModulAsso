<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\Migrations\Exception\IrreversibleMigration;

/**
 * Schéma initial (49 tables, RLS). Le SQL brut vit dans migrations/schema/*.sql,
 * relu et validé via apps/api/migrations/test-isolation.sh sur un vrai PostgreSQL ;
 * cette migration ne fait qu'exécuter ces fichiers dans l'ordre pour doctrine:migrations:migrate.
 */
final class Version20261202000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Schéma initial : tables, contraintes et row-level security.';
    }

    public function up(Schema $schema): void
    {
        foreach ($this->fichiers() as $fichier) {
            $this->connection->executeStatement(file_get_contents($fichier));
        }
    }

    public function down(Schema $schema): void
    {
        throw new IrreversibleMigration('Le schéma initial ne se défait pas.');
    }

    /** @return string[] */
    private function fichiers(): array
    {
        $fichiers = glob(__DIR__ . '/schema/*.sql');
        sort($fichiers);

        return $fichiers;
    }
}
