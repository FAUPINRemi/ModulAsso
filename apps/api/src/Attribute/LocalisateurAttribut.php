<?php

namespace App\Attribute;

use Symfony\Component\HttpKernel\Event\ControllerEvent;

/** Trouve un attribut posé sur la méthode du contrôleur, ou sa classe à défaut. */
final class LocalisateurAttribut
{
    /**
     * @template T of object
     * @param class-string<T> $classe
     * @return T|null
     */
    public static function trouver(ControllerEvent $event, string $classe): ?object
    {
        $controleur = $event->getController();
        if (is_array($controleur)) {
            [$objet, $methode] = $controleur;
            $reflexion = new \ReflectionMethod($objet, $methode);
        } else {
            $reflexion = new \ReflectionMethod($controleur, '__invoke');
        }

        $attributs = $reflexion->getAttributes($classe);
        if ($attributs === []) {
            $attributs = $reflexion->getDeclaringClass()->getAttributes($classe);
        }

        return $attributs === [] ? null : $attributs[0]->newInstance();
    }
}
