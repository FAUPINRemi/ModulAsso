<?php

namespace App\Auth;

use Doctrine\DBAL\Connection;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Retrouve ou crée le compte lié à une identité Google ou Apple.
 * 1. Identité déjà liée : on renvoie son compte.
 * 2. Sinon, un compte existe avec cet e-mail : on le lie, seulement si le fournisseur a vérifié l'e-mail
 *    (sinon n'importe qui pourrait prendre le compte d'un autre en déclarant son e-mail).
 * 3. Sinon on crée le compte, sans mot de passe. Il rejoint une asso par invitation ou par une demande.
 */
class CompteExterne
{
    public function __construct(
        private readonly Connection $connexion,
    ) {
    }

    /** @param array{identifiant: string, email: string, email_verifie: bool, prenom?: ?string, nom?: ?string} $identite */
    public function utilisateurPour(string $fournisseur, array $identite, ?string $prenom, ?string $nom): string
    {
        return $this->connexion->transactional(function () use ($fournisseur, $identite, $prenom, $nom): string {
            $lie = $this->connexion->fetchOne(
                'SELECT u.id FROM connexion_externe ce JOIN utilisateur u ON u.id = ce.utilisateur_id
                  WHERE ce.fournisseur = :fournisseur AND ce.identifiant_fournisseur = :identifiant AND u.supprime_le IS NULL',
                ['fournisseur' => $fournisseur, 'identifiant' => $identite['identifiant']],
            );
            if ($lie !== false) {
                $this->completerNom($lie, $prenom, $nom);

                return $lie;
            }

            $existant = $this->connexion->fetchOne(
                'SELECT id FROM utilisateur WHERE lower(email) = lower(:email) AND supprime_le IS NULL',
                ['email' => $identite['email']],
            );
            if ($existant !== false && !$identite['email_verifie']) {
                throw new ConflictHttpException('Un compte existe déjà avec cet e-mail. Connectez-vous avec votre mot de passe.');
            }

            $utilisateurId = $existant !== false ? $existant : $this->connexion->fetchOne(
                'INSERT INTO utilisateur (email, email_verifie_le, prenom, nom)
                 VALUES (:email, CASE WHEN CAST(:verifie AS boolean) THEN now() END, :prenom, :nom) RETURNING id',
                [
                    'email' => $identite['email'],
                    'verifie' => $identite['email_verifie'] ? 'true' : 'false',
                    'prenom' => $this->court($prenom),
                    'nom' => $this->court($nom),
                ],
            );

            if ($existant !== false) {
                $this->completerNom($existant, $prenom, $nom);
            }

            $this->connexion->executeStatement(
                'INSERT INTO connexion_externe (utilisateur_id, fournisseur, identifiant_fournisseur)
                 VALUES (:utilisateur, :fournisseur, :identifiant)',
                ['utilisateur' => $utilisateurId, 'fournisseur' => $fournisseur, 'identifiant' => $identite['identifiant']],
            );

            return $utilisateurId;
        });
    }

    /** Remplit le prénom et le nom seulement s'ils sont vides : on n'écrase jamais ce que la personne a saisi. */
    private function completerNom(string $utilisateurId, ?string $prenom, ?string $nom): void
    {
        $this->connexion->executeStatement(
            'UPDATE utilisateur SET prenom = COALESCE(prenom, :prenom), nom = COALESCE(nom, :nom)
              WHERE id = :id AND (prenom IS NULL OR nom IS NULL)',
            ['id' => $utilisateurId, 'prenom' => $this->court($prenom), 'nom' => $this->court($nom)],
        );
    }

    private function court(?string $texte): ?string
    {
        $texte = $texte !== null ? trim($texte) : '';

        return $texte === '' ? null : mb_substr($texte, 0, 100);
    }
}
