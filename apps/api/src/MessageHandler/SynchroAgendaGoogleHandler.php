<?php

namespace App\MessageHandler;

use App\Agenda\GoogleAgenda;
use App\Message\SynchroAgendaGoogle;
use App\Securite\Chiffrement;
use Doctrine\DBAL\Connection;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/**
 * Écrit dans Google Agenda pour le worker. Pose lui-même la RLS (structure et utilisateur) dans sa transaction.
 * Rejouable : un événement déjà ajouté est mis à jour, un événement déjà retiré est ignoré.
 */
#[AsMessageHandler]
class SynchroAgendaGoogleHandler
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly GoogleAgenda $google,
        private readonly Chiffrement $chiffrement,
    ) {
    }

    public function __invoke(SynchroAgendaGoogle $message): void
    {
        $this->connexion->transactional(function () use ($message): void {
            $this->connexion->executeStatement(
                "SELECT set_config('app.structure_id', :structure, true), set_config('app.utilisateur_id', :utilisateur, true)",
                ['structure' => $message->structureId, 'utilisateur' => $message->utilisateurId],
            );

            $jetonAcces = $this->jetonAcces($message->utilisateurId);
            if ($jetonAcces === null) {
                return; // Pas (ou plus) relié à Google Agenda.
            }

            $googleId = $message->googleId ?? $this->connexion->fetchOne(
                'SELECT google_id FROM evenement_agenda_google WHERE evenement_id = :evenement AND utilisateur_id = :utilisateur',
                ['evenement' => $message->evenementId, 'utilisateur' => $message->utilisateurId],
            );
            $googleId = is_string($googleId) ? $googleId : null;

            if ($message->action === SynchroAgendaGoogle::RETIRER) {
                if ($googleId !== null) {
                    $this->google->supprimer($jetonAcces, $googleId);
                }
                $this->oublier($message);

                return;
            }

            $corps = $this->corpsGoogle($message->evenementId);
            if ($corps === null) {
                return; // Événement supprimé entre-temps.
            }
            if ($googleId !== null && $this->google->modifier($jetonAcces, $googleId, $corps)) {
                return;
            }
            if ($message->action === SynchroAgendaGoogle::METTRE_A_JOUR && $googleId === null) {
                return;
            }
            // Pas encore dans Google, ou supprimé à la main chez Google : on le (re)crée.
            $this->connexion->executeStatement(
                'INSERT INTO evenement_agenda_google (structure_id, evenement_id, utilisateur_id, google_id)
                 VALUES (:structure, :evenement, :utilisateur, :google)
                 ON CONFLICT (evenement_id, utilisateur_id) DO UPDATE SET google_id = EXCLUDED.google_id',
                [
                    'structure' => $message->structureId, 'evenement' => $message->evenementId,
                    'utilisateur' => $message->utilisateurId, 'google' => $this->google->creer($jetonAcces, $corps),
                ],
            );
        });
    }

    private function jetonAcces(string $utilisateurId): ?string
    {
        $chiffre = $this->connexion->fetchOne('SELECT jeton_chiffre FROM agenda_google WHERE utilisateur_id = :id', ['id' => $utilisateurId]);
        $jeton = is_string($chiffre) ? $this->chiffrement->dechiffrer($chiffre) : null;
        $acces = $jeton === null ? null : $this->google->jetonAcces($jeton);
        if ($acces === null && $chiffre !== false) {
            // Accès retiré chez Google ou jeton illisible : la liaison est oubliée, l'écran proposera de relier.
            $this->connexion->executeStatement('DELETE FROM agenda_google WHERE utilisateur_id = :id', ['id' => $utilisateurId]);
        }

        return $acces;
    }

    private function oublier(SynchroAgendaGoogle $message): void
    {
        $this->connexion->executeStatement(
            'DELETE FROM evenement_agenda_google WHERE evenement_id = :evenement AND utilisateur_id = :utilisateur',
            ['evenement' => $message->evenementId, 'utilisateur' => $message->utilisateurId],
        );
    }

    /** @return array<string, mixed>|null */
    private function corpsGoogle(string $evenementId): ?array
    {
        $e = $this->connexion->fetchAssociative(
            'SELECT e.titre, e.description, e.debut, e.fin, l.nom AS lieu_nom, l.adresse AS lieu_adresse, s.nom AS structure_nom
               FROM evenement e
               JOIN structure s ON s.id = e.structure_id
               LEFT JOIN lieu l ON l.id = e.lieu_id
              WHERE e.id = :id',
            ['id' => $evenementId],
        );
        if ($e === false) {
            return null;
        }
        $iso = static fn (string $t): string => (new \DateTimeImmutable($t))->format(\DateTimeInterface::RFC3339);

        return array_filter([
            'summary' => $e['titre'].' · '.$e['structure_nom'],
            'description' => $e['description'],
            'location' => implode(', ', array_filter([$e['lieu_nom'], $e['lieu_adresse']])) ?: null,
            'start' => ['dateTime' => $iso($e['debut']), 'timeZone' => 'Europe/Paris'],
            'end' => ['dateTime' => $iso($e['fin']), 'timeZone' => 'Europe/Paris'],
            'source' => null,
        ], static fn ($v) => $v !== null);
    }
}
