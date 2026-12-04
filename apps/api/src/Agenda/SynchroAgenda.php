<?php

namespace App\Agenda;

use App\Message\SynchroAgendaGoogle;
use Doctrine\DBAL\Connection;
use Symfony\Component\Messenger\MessageBusInterface;

/**
 * Prépare les écritures Google Agenda après un changement d'événement. Les messages partent dans
 * la file "interne" (table PostgreSQL), dans la même transaction que le changement : rien n'est envoyé
 * si la requête échoue. À appeler dans le contexte de la structure (RLS posée).
 */
class SynchroAgenda
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly MessageBusInterface $bus,
    ) {
    }

    /** Inscription : l'événement entre dans l'agenda. Désistement ou absence : il en sort. */
    public function apresParticipation(string $structureId, string $evenementId, string $utilisateurId, string $statut): void
    {
        if (in_array($statut, ['inscrit', 'present'], true)) {
            if ($this->estRelie($utilisateurId)) {
                $this->envoyer(SynchroAgendaGoogle::AJOUTER, $structureId, $evenementId, $utilisateurId);
            }

            return;
        }
        foreach ($this->liens($evenementId, $utilisateurId) as $lien) {
            $this->envoyer(SynchroAgendaGoogle::RETIRER, $structureId, $evenementId, $lien['utilisateur_id']);
        }
    }

    public function apresModification(string $structureId, string $evenementId): void
    {
        foreach ($this->liens($evenementId) as $lien) {
            $this->envoyer(SynchroAgendaGoogle::METTRE_A_JOUR, $structureId, $evenementId, $lien['utilisateur_id']);
        }
    }

    /** Avant le DELETE : la suppression en cascade effacera les liens, on garde donc les ids Google. */
    public function avantSuppression(string $structureId, string $evenementId): void
    {
        foreach ($this->liens($evenementId) as $lien) {
            $this->envoyer(SynchroAgendaGoogle::RETIRER, $structureId, $evenementId, $lien['utilisateur_id'], $lien['google_id']);
        }
    }

    /** Juste après la liaison : les événements à venir où la personne est inscrite, dans la structure courante. */
    public function apresLiaison(string $structureId, string $utilisateurId): void
    {
        $evenements = $this->connexion->fetchFirstColumn(
            "SELECT e.id FROM evenement e
               JOIN participation p ON p.evenement_id = e.id AND p.statut IN ('inscrit', 'present')
               JOIN membre m ON m.id = p.membre_id AND m.utilisateur_id = :utilisateur
              WHERE e.structure_id = :structure AND e.fin > now()",
            ['structure' => $structureId, 'utilisateur' => $utilisateurId],
        );
        foreach ($evenements as $evenementId) {
            $this->envoyer(SynchroAgendaGoogle::AJOUTER, $structureId, (string) $evenementId, $utilisateurId);
        }
    }

    private function estRelie(string $utilisateurId): bool
    {
        return (bool) $this->connexion->fetchOne('SELECT 1 FROM agenda_google WHERE utilisateur_id = :id', ['id' => $utilisateurId]);
    }

    /** @return list<array{utilisateur_id: string, google_id: string}> */
    private function liens(string $evenementId, ?string $utilisateurId = null): array
    {
        $sql = 'SELECT utilisateur_id, google_id FROM evenement_agenda_google WHERE evenement_id = :evenement';
        $parametres = ['evenement' => $evenementId];
        if ($utilisateurId !== null) {
            $sql .= ' AND utilisateur_id = :utilisateur';
            $parametres['utilisateur'] = $utilisateurId;
        }

        /** @var list<array{utilisateur_id: string, google_id: string}> */
        return $this->connexion->fetchAllAssociative($sql, $parametres);
    }

    private function envoyer(string $action, string $structureId, string $evenementId, string $utilisateurId, ?string $googleId = null): void
    {
        $this->bus->dispatch(new SynchroAgendaGoogle($action, $structureId, $evenementId, (string) $utilisateurId, $googleId));
    }
}
