<?php

namespace App\Auth;

use Doctrine\DBAL\Connection;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/** Crée un compte e-mail et mot de passe : "Créer mon asso" et "Rejoindre par invitation". */
class CreationCompte
{
    public function __construct(
        private readonly Connection $connexion,
    ) {
    }

    /**
     * Lit et valide nom_complet, email et mot_de_passe dans un corps JSON.
     *
     * @param array<string, mixed> $corps
     *
     * @return array{nom_complet: string, email: string, mot_de_passe: string}
     */
    public static function lire(array $corps): array
    {
        $nom = is_string($corps['nom_complet'] ?? null) ? trim($corps['nom_complet']) : '';
        if (mb_strlen($nom) < 2 || mb_strlen($nom) > 200) {
            throw new BadRequestHttpException('nom_complet : entre 2 et 200 caractères.');
        }
        $email = filter_var($corps['email'] ?? null, FILTER_VALIDATE_EMAIL);
        if (!is_string($email)) {
            throw new BadRequestHttpException('email invalide.');
        }
        $motDePasse = is_string($corps['mot_de_passe'] ?? null) ? $corps['mot_de_passe'] : '';
        if (mb_strlen($motDePasse) < 10 || mb_strlen($motDePasse) > 200) {
            throw new BadRequestHttpException('mot_de_passe : entre 10 et 200 caractères.');
        }

        return ['nom_complet' => $nom, 'email' => $email, 'mot_de_passe' => $motDePasse];
    }

    /** @param array{nom_complet?: string, email?: string, mot_de_passe?: string} $compte */
    public function creer(array $compte, string $messageConflit): string
    {
        $email = (string) ($compte['email'] ?? '');
        $existe = $this->connexion->fetchOne('SELECT 1 FROM utilisateur WHERE lower(email) = lower(:email)', ['email' => $email]);
        if ($existe) {
            throw new ConflictHttpException($messageConflit);
        }

        // "Prénom et nom" en un seul champ (maquette) : le premier mot est le prénom.
        $morceaux = preg_split('/\s+/', trim((string) ($compte['nom_complet'] ?? '')), 2) ?: [];

        return (string) $this->connexion->fetchOne(
            'INSERT INTO utilisateur (email, mot_de_passe_hash, prenom, nom) VALUES (:email, :hash, :prenom, :nom) RETURNING id',
            [
                'email' => $email,
                'hash' => password_hash((string) ($compte['mot_de_passe'] ?? ''), PASSWORD_BCRYPT),
                'prenom' => mb_substr($morceaux[0] ?? '', 0, 100) ?: null,
                'nom' => mb_substr($morceaux[1] ?? '', 0, 100) ?: null,
            ],
        );
    }
}
