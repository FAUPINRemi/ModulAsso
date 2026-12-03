<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\Migrations\Exception\IrreversibleMigration;

final class Version20261203000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Authentification : jetons de rafraîchissement révoqués.';
    }

    public function up(Schema $schema): void
    {
        $this->connection->executeStatement(file_get_contents(__DIR__ . '/schema/12_auth.sql'));
    }

    public function down(Schema $schema): void
    {
        throw new IrreversibleMigration('Cette migration ne se défait pas.');
    }
}
