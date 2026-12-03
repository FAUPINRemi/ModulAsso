<?php

namespace App\Attribute;

/**
 * Pose sur un contrôleur ou une méthode : la route répond 403 si le rôle de
 * l'utilisateur dans la structure courante n'est pas l'un des codes donnés.
 */
#[\Attribute(\Attribute::TARGET_CLASS | \Attribute::TARGET_METHOD)]
class RequiresRole
{
    /** @var string[] */
    public readonly array $codes;

    public function __construct(string ...$codes)
    {
        $this->codes = $codes;
    }
}
