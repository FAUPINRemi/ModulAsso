<?php

namespace App\Command;

use Doctrine\DBAL\Connection;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

/**
 * En attendant la console admin (feature/admin) : lister, accepter ou refuser les demandes d'asso.
 *   php bin/console app:structure:demandes
 *   php bin/console app:structure:demandes <id> --accepter
 *   php bin/console app:structure:demandes <id> --refuser
 * Accepter ouvre la structure et active les modules disponibles.
 */
#[AsCommand(name: 'app:structure:demandes', description: 'Liste, accepte ou refuse les demandes de création d\'association.')]
class StructureDemandesCommand extends Command
{
    public function __construct(
        private readonly Connection $connexion,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this
            ->addArgument('id', InputArgument::OPTIONAL, 'Identifiant de la structure')
            ->addOption('accepter', null, InputOption::VALUE_NONE)
            ->addOption('refuser', null, InputOption::VALUE_NONE);
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $id = $input->getArgument('id');

        if ($id === null) {
            $io->table(['id', 'nom', 'type', 'RNA', 'créée le'], $this->enAttente());

            return Command::SUCCESS;
        }

        $statut = match (true) {
            $input->getOption('accepter') => 'active',
            $input->getOption('refuser') => 'refusee',
            default => null,
        };
        if ($statut === null) {
            $io->error('Préciser --accepter ou --refuser.');

            return Command::INVALID;
        }

        $modifiee = $this->connexion->transactional(function () use ($id, $statut): int {
            $this->connexion->executeStatement("SELECT set_config('app.structure_id', :id, true)", ['id' => $id]);
            $n = $this->connexion->executeStatement(
                "UPDATE structure SET statut = :statut WHERE id = :id AND statut = 'en_attente'",
                ['statut' => $statut, 'id' => $id],
            );
            if ($n === 1 && $statut === 'active') {
                $this->connexion->executeStatement(
                    'INSERT INTO structure_module (structure_id, module_id, actif)
                     SELECT :id, id, true FROM module WHERE disponible
                     ON CONFLICT (structure_id, module_id) DO NOTHING',
                    ['id' => $id],
                );
            }

            return $n;
        });

        if ($modifiee !== 1) {
            $io->error('Aucune demande en attente avec cet identifiant.');

            return Command::FAILURE;
        }
        $io->success($statut === 'active' ? 'Association acceptée, modules disponibles activés.' : 'Demande refusée.');

        return Command::SUCCESS;
    }

    /** La RLS cache les structures : on les parcourt une par une avec leur contexte. */
    private function enAttente(): array
    {
        $lignes = [];
        foreach ($this->connexion->fetchFirstColumn('SELECT toutes_les_structures()') as $id) {
            $ligne = $this->connexion->transactional(function () use ($id) {
                $this->connexion->executeStatement("SELECT set_config('app.structure_id', :id, true)", ['id' => $id]);

                return $this->connexion->fetchAssociative(
                    "SELECT id, nom, type, coalesce(identifiant_officiel, '') AS rna, to_char(cree_le, 'DD/MM/YYYY HH24:MI') AS cree_le
                       FROM structure WHERE id = :id AND statut = 'en_attente'",
                    ['id' => $id],
                );
            });
            if ($ligne !== false) {
                $lignes[] = $ligne;
            }
        }

        return $lignes;
    }
}
