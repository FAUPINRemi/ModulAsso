<?php

namespace App\Command;

use Doctrine\DBAL\Connection;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * Purge nocturne du journal (décision du 2 déc. 2026 : conservé 12 mois).
 * Le journal n'autorise que l'ajout pour modulasso_app (10_rls.sql) : cette commande doit
 * tourner avec modulasso_owner, comme le service "migrations" de infra/compose.yml.
 *   php bin/console app:journal:purger
 *   php bin/console app:journal:purger --mois=6
 */
#[AsCommand(name: 'app:journal:purger', description: 'Supprime les entrées du journal plus anciennes que N mois (12 par défaut).')]
class JournalPurgerCommand extends Command
{
    public function __construct(
        private readonly Connection $connexion,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('mois', null, InputOption::VALUE_REQUIRED, 'Ancienneté en mois au-delà de laquelle une entrée est supprimée.', '12');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $mois = (int) $input->getOption('mois');
        if ($mois < 1) {
            $io->error('L\'option --mois doit être un entier positif.');

            return Command::INVALID;
        }

        $supprimees = $this->connexion->executeStatement(
            "DELETE FROM journal WHERE cree_le < now() - (:mois || ' months')::interval",
            ['mois' => $mois],
        );

        $io->success(sprintf('%d entrée(s) du journal supprimée(s) (plus de %d mois).', $supprimees, $mois));

        return Command::SUCCESS;
    }
}
