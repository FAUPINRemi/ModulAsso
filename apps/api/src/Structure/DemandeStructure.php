<?php

namespace App\Structure;

use Doctrine\DBAL\Connection;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * "Créer mon association" : la structure naît "en_attente" et son créateur en devient dirigeant.
 * Elle s'ouvre quand un super admin l'accepte (console admin, ou en attendant la commande
 * app:structure:demandes). Une personne sans compte en obtient un dans la même transaction.
 */
class DemandeStructure
{
    public const TYPES = ['association', 'club', 'collectif', 'autre'];

    public function __construct(
        private readonly Connection $connexion,
    ) {
    }

    /**
     * @param array{nom: string, type: string, identifiant_officiel: ?string} $structure
     * @param array{nom_complet: string, email: string, mot_de_passe: string}|null $nouveauCompte null si déjà connecté
     *
     * @return array{structure_id: string, utilisateur_id: string}
     */
    public function creer(?string $utilisateurId, array $structure, ?array $nouveauCompte): array
    {
        return $this->connexion->transactional(function () use ($utilisateurId, $structure, $nouveauCompte): array {
            $utilisateurId ??= $this->creerCompte((array) $nouveauCompte);

            // L'id est connu avant l'insertion : la RLS de "membre" exige app.structure_id.
            $structureId = (string) $this->connexion->fetchOne('SELECT gen_random_uuid()');
            $this->connexion->executeStatement("SELECT set_config('app.structure_id', :id, true)", ['id' => $structureId]);

            $this->connexion->executeStatement(
                'INSERT INTO structure (id, nom, type, identifiant_officiel) VALUES (:id, :nom, :type, :rna)',
                ['id' => $structureId, 'nom' => $structure['nom'], 'type' => $structure['type'], 'rna' => $structure['identifiant_officiel']],
            );
            $this->connexion->executeStatement(
                "INSERT INTO membre (structure_id, utilisateur_id, role_id)
                 SELECT :structure, :utilisateur, id FROM role WHERE code = 'dirigeant'",
                ['structure' => $structureId, 'utilisateur' => $utilisateurId],
            );

            return ['structure_id' => $structureId, 'utilisateur_id' => $utilisateurId];
        });
    }

    /** @param array{nom_complet?: string, email?: string, mot_de_passe?: string} $compte */
    private function creerCompte(array $compte): string
    {
        $email = (string) ($compte['email'] ?? '');
        $existe = $this->connexion->fetchOne('SELECT 1 FROM utilisateur WHERE lower(email) = lower(:email)', ['email' => $email]);
        if ($existe) {
            throw new ConflictHttpException('Un compte existe déjà avec cet e-mail. Connectez-vous puis créez votre association.');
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
