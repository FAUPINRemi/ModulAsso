<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;
use Doctrine\Migrations\Exception\IrreversibleMigration;

final class Version20261203120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Messenger : table de la file interne (transport Doctrine).';
    }

    public function up(Schema $schema): void
    {
        $this->connection->executeStatement(file_get_contents(__DIR__ . '/schema/13_messenger.sql'));
    }

    public function down(Schema $schema): void
    {
        throw new IrreversibleMigration('Cette migration ne se défait pas.');
    }
}
