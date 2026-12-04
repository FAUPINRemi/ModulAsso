<?php

namespace App\Structure;

use App\Auth\CreationCompte;
use App\Notification\Notifications;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Invitations à rejoindre une asso. Seul le hash du jeton est gardé : le lien n'est montré
 * qu'une fois, à la création. Le lien porte l'id de l'asso, car la RLS de "invitation"
 * exige app.structure_id avant toute lecture.
 */
class Invitations
{
    public const DUREE_JOURS = 7;

    public function __construct(
        private readonly Connection $connexion,
        private readonly CreationCompte $comptes,
        private readonly Notifications $notifications,
    ) {
    }

    /** @return array{id: string, jeton: string, expire_le: string} */
    public function creer(string $structureId, string $membreId, string $roleCode, ?string $email): array
    {
        $jeton = bin2hex(random_bytes(32));
        $ligne = $this->connexion->fetchAssociative(
            "INSERT INTO invitation (structure_id, role_id, email, token_hash, expire_le, cree_par)
             SELECT :structure, r.id, :email, :hash, now() + make_interval(days => :jours), :membre
               FROM role r WHERE r.code = :role
             RETURNING id, expire_le",
            [
                'structure' => $structureId, 'email' => $email, 'hash' => hash('sha256', $jeton),
                'jours' => self::DUREE_JOURS, 'membre' => $membreId, 'role' => $roleCode,
            ],
        );
        if ($ligne === false) {
            throw new NotFoundHttpException('Rôle introuvable.');
        }

        return ['id' => (string) $ligne['id'], 'jeton' => $jeton, 'expire_le' => (string) $ligne['expire_le']];
    }

    /** Ce que voit la personne invitée avant d'accepter. Public. */
    public function apercu(string $structureId, string $jeton): array
    {
        return $this->connexion->transactional(function () use ($structureId, $jeton): array {
            $invitation = $this->trouver($structureId, $jeton);

            return [
                'structure_nom' => $invitation['structure_nom'],
                'role_code' => $invitation['role_code'],
                'role_libelle' => $invitation['role_libelle'],
                'email' => $invitation['email'],
                'expire_le' => $invitation['expire_le'],
            ];
        });
    }

    /**
     * Accepte l'invitation : avec le compte connecté, ou en créant un compte dans la même transaction.
     *
     * @param array{nom_complet: string, email: string, mot_de_passe: string}|null $nouveauCompte
     *
     * @return array{utilisateur_id: string, structure_id: string}
     */
    public function accepter(string $structureId, string $jeton, ?string $utilisateurId, ?array $nouveauCompte): array
    {
        return $this->connexion->transactional(function () use ($structureId, $jeton, $utilisateurId, $nouveauCompte): array {
            $invitation = $this->trouver($structureId, $jeton);
            $emailInvite = $invitation['email'];

            if ($utilisateurId === null) {
                $compte = (array) $nouveauCompte;
                if ($emailInvite !== null && strcasecmp($emailInvite, (string) $compte['email']) !== 0) {
                    throw new AccessDeniedHttpException('Cette invitation est réservée à une autre adresse e-mail.');
                }
                $utilisateurId = $this->comptes->creer($compte, 'Un compte existe déjà avec cet e-mail. Connectez-vous puis rouvrez le lien.');
            } elseif ($emailInvite !== null) {
                $email = (string) $this->connexion->fetchOne('SELECT email FROM utilisateur WHERE id = :id', ['id' => $utilisateurId]);
                if (strcasecmp($emailInvite, $email) !== 0) {
                    throw new AccessDeniedHttpException('Cette invitation est réservée à une autre adresse e-mail.');
                }
            }

            $statut = $this->connexion->fetchOne(
                'SELECT statut FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur',
                ['structure' => $structureId, 'utilisateur' => $utilisateurId],
            );
            if ($statut === 'actif' || $statut === 'suspendu') {
                throw new ConflictHttpException('Vous faites déjà partie de cette association.');
            }

            if ($statut === 'parti') {
                $this->connexion->executeStatement(
                    "UPDATE membre SET statut = 'actif', role_id = :role, rejoint_le = now()
                      WHERE structure_id = :structure AND utilisateur_id = :utilisateur",
                    ['role' => $invitation['role_id'], 'structure' => $structureId, 'utilisateur' => $utilisateurId],
                );
            } else {
                $this->connexion->executeStatement(
                    'INSERT INTO membre (structure_id, utilisateur_id, role_id) VALUES (:structure, :utilisateur, :role)',
                    ['structure' => $structureId, 'utilisateur' => $utilisateurId, 'role' => $invitation['role_id']],
                );
            }

            // Un lien sert une seule fois.
            $this->connexion->executeStatement('DELETE FROM invitation WHERE id = :id', ['id' => $invitation['id']]);

            $arrivant = $this->connexion->fetchAssociative(
                'SELECT m.id, u.prenom, u.nom, u.email FROM membre m JOIN utilisateur u ON u.id = m.utilisateur_id
                  WHERE m.structure_id = :structure AND m.utilisateur_id = :utilisateur',
                ['structure' => $structureId, 'utilisateur' => $utilisateurId],
            );
            if ($arrivant !== false) {
                $nom = trim($arrivant['prenom'].' '.$arrivant['nom']) ?: (string) $arrivant['email'];
                $this->notifications->envoyer(
                    $this->notifications->destinataires($structureId, ['dirigeant', 'responsable'], [$utilisateurId]),
                    $structureId,
                    $nom.' a rejoint l\'asso',
                    'Invitation acceptée, rôle '.mb_strtolower((string) $invitation['role_libelle']).'.',
                    '/benevoles/'.$arrivant['id'],
                );
            }

            return ['utilisateur_id' => $utilisateurId, 'structure_id' => $structureId];
        });
    }

    /** @return array<string, mixed> */
    private function trouver(string $structureId, string $jeton): array
    {
        if (!preg_match('/^[0-9a-f]{64}$/', $jeton)) {
            throw new NotFoundHttpException('Invitation introuvable ou expirée.');
        }
        $this->connexion->executeStatement("SELECT set_config('app.structure_id', :id, true)", ['id' => $structureId]);

        $invitation = $this->connexion->fetchAssociative(
            "SELECT i.id, i.email, i.role_id, i.expire_le, r.code AS role_code, r.libelle AS role_libelle, s.nom AS structure_nom
               FROM invitation i
               JOIN role r ON r.id = i.role_id
               JOIN structure s ON s.id = i.structure_id
              WHERE i.structure_id = :structure AND i.token_hash = :hash AND i.expire_le > now()
                AND s.statut = 'active'",
            ['structure' => $structureId, 'hash' => hash('sha256', $jeton)],
        );
        if ($invitation === false) {
            throw new NotFoundHttpException('Invitation introuvable ou expirée.');
        }

        return $invitation;
    }
}
