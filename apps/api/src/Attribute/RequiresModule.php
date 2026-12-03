<?php

namespace App\Attribute;

/**
 * Pose sur un contrôleur ou une méthode : la route répond 403 si le module n'est pas
 * actif pour la structure courante (table structure_module).
 */
#[\Attribute(\Attribute::TARGET_CLASS | \Attribute::TARGET_METHOD)]
class RequiresModule
{
    public function __construct(
        public readonly string $code,
    ) {
    }
}
