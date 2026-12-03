<?php

namespace App\Notification;

use App\TempsReel\Diffuseur;
use Doctrine\DBAL\ArrayParameterType;
use Doctrine\DBAL\Connection;

/**
 * Notifications dans l'app (canal "app") : enregistrées en base, puis poussées en temps réel.
 * À appeler dans le contexte de la structure (app.structure_id posé) : la RLS l'exige.
 */
class Notifications
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly Diffuseur $diffuseur,
    ) {
    }

    /** @param list<string> $utilisateurIds */
    public function envoyer(array $utilisateurIds, string $structureId, string $titre, string $contenu, ?string $lien = null): void
    {
        foreach (array_unique($utilisateurIds) as $utilisateurId) {
            $notification = $this->connexion->fetchAssociative(
                "INSERT INTO notification (structure_id, utilisateur_id, titre, contenu, lien, canal, envoyee_le)
                 VALUES (:structure, :utilisateur, :titre, :contenu, :lien, 'app', now())
                 RETURNING id, titre, contenu, lien, cree_le",
                [
                    'structure' => $structureId, 'utilisateur' => $utilisateurId,
                    'titre' => mb_substr($titre, 0, 150), 'contenu' => $contenu, 'lien' => $lien,
                ],
            );
            if ($notification !== false) {
                $this->diffuseur->diffuser('notification', [$utilisateurId], $notification + ['structure_id' => $structureId, 'lue_le' => null]);
            }
        }
    }

    /**
     * Utilisateurs actifs d'une structure, filtrés par rôle si besoin, sauf ceux à exclure.
     *
     * @param list<string> $roles
     * @param list<string> $sauf ids d'utilisateur
     *
     * @return list<string>
     */
    public function destinataires(string $structureId, array $roles = [], array $sauf = []): array
    {
        $sql = "SELECT m.utilisateur_id FROM membre m JOIN role r ON r.id = m.role_id
                 WHERE m.structure_id = :structure AND m.statut = 'actif'";
        $ids = $roles === []
            ? $this->connexion->fetchFirstColumn($sql, ['structure' => $structureId])
            : $this->connexion->fetchFirstColumn(
                $sql.' AND r.code IN (:roles)',
                ['structure' => $structureId, 'roles' => $roles],
                ['roles' => ArrayParameterType::STRING],
            );

        return array_values(array_diff(array_map('strval', $ids), $sauf));
    }
}
