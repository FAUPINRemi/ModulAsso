<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\Migrations\Exception\IrreversibleMigration;

final class Version20261203140000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Catalogue : rôles et modules.';
    }

    public function up(Schema $schema): void
    {
        $this->connection->executeStatement(file_get_contents(__DIR__ . '/schema/14_catalogue.sql'));
    }

    public function down(Schema $schema): void
    {
        throw new IrreversibleMigration('Cette migration ne se défait pas.');
    }
}
