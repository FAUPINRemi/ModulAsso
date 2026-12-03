<?php

namespace App\Tests\Fixtures;

use App\Attribute\RequiresModule;

/**
 * Cible de réflexion pour RequiresModuleListenerTest : n'est pas câblé comme route,
 * seule la lecture de l'attribut #[RequiresModule] par le listener nous intéresse.
 */
#[RequiresModule('messagerie')]
class ControleurAvecModuleFixture
{
    public function __invoke(): void
    {
    }
}
