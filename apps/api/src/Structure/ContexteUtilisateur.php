<?php

namespace App\Structure;

/**
 * Utilisateur authentifié de la requête HTTP en cours. Posé par AuthentificationListener
 * une fois le jeton d'accès vérifié et SET LOCAL app.utilisateur_id exécuté.
 */
class ContexteUtilisateur
{
    private ?string $id = null;

    public function definir(string $id): void
    {
        $this->id = $id;
    }

    public function id(): ?string
    {
        return $this->id;
    }
}
