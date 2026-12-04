<?php

namespace App\Message;

/**
 * Ajouter, mettre à jour ou retirer un événement Alvéo dans le Google Agenda d'une personne.
 * Traité par le worker (file "interne") : l'appel à Google ne ralentit jamais la requête.
 * $googleId n'est fourni que pour retirer un événement déjà supprimé dans Alvéo.
 */
final class SynchroAgendaGoogle
{
    public const AJOUTER = 'ajouter';
    public const METTRE_A_JOUR = 'maj';
    public const RETIRER = 'retirer';

    public function __construct(
        public readonly string $action,
        public readonly string $structureId,
        public readonly string $evenementId,
        public readonly string $utilisateurId,
        public readonly ?string $googleId = null,
    ) {
    }
}
