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

    /**
     * Liste figée : un fichier schema/*.sql ajouté plus tard appartient à une
     * nouvelle migration (il ne doit jamais rejoindre cette liste après coup,
     * sinon il serait exécuté deux fois sur une base neuve).
     *
     * @return string[]
     */
    private function fichiers(): array
    {
        return array_map(
            fn (string $nom) => __DIR__ . '/schema/' . $nom,
            [
                '01_fonctions.sql',
                '02_comptes_catalogue.sql',
                '03_structures_equipes.sql',
                '04_evenements_groupes.sql',
                '05_planning_echeances_notifications.sql',
                '06_stock_materiel.sql',
                '07_tableau_de_bord_import.sql',
                '08_journal.sql',
                '09_messagerie.sql',
                '10_rls.sql',
                '11_acces_hors_structure.sql',
            ],
        );
    }
}
