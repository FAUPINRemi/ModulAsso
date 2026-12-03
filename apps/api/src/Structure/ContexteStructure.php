<?php

namespace App\Structure;

/**
 * Structure courante de la requête HTTP en cours. Posée par ContexteStructureListener
 * une fois le SET LOCAL app.structure_id exécuté ; lue par les contrôleurs/services
 * qui ont besoin de l'id sans refaire une requête SQL.
 */
class ContexteStructure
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
