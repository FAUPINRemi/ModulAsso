<?php

namespace App\Controller;

use App\Attribute\RequiresRole;
use App\Auth\CreationCompte;
use App\Auth\Jwt;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use App\Structure\Invitations;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Inviter des bénévoles (dirigeant, responsable) et rejoindre une asso par lien (public). */
class InvitationController
{
    private const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';
    private const ROLES = ['benevole', 'responsable', 'dirigeant'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
        private readonly Invitations $invitations,
        private readonly Jwt $jwt,
    ) {
    }

    #[Route('/invitations', name: 'invitations_liste', methods: ['GET'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function liste(): JsonResponse
    {
        $invitations = $this->connexion->fetchAllAssociative(
            'SELECT i.id, i.email, i.expire_le, i.cree_le, r.code AS role_code, r.libelle AS role_libelle
               FROM invitation i JOIN role r ON r.id = i.role_id
              WHERE i.structure_id = :structure AND i.expire_le > now()
              ORDER BY i.cree_le DESC',
            ['structure' => $this->structureId()],
        );

        return new JsonResponse($invitations);
    }

    #[Route('/invitations', name: 'invitations_creer', methods: ['POST'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function creer(Request $requete): JsonResponse
    {
        $structureId = $this->structureId();
        $corps = json_decode($requete->getContent(), true) ?? [];

        $role = $corps['role_code'] ?? 'benevole';
        if (!in_array($role, self::ROLES, true)) {
            throw new BadRequestHttpException('role_code invalide.');
        }
        [$membreId, $monRole] = $this->moi($structureId);
        // Un responsable n'invite que des bénévoles.
        if ($monRole !== 'dirigeant' && $role !== 'benevole') {
            throw new AccessDeniedHttpException('Seul le dirigeant peut inviter un responsable ou un dirigeant.');
        }

        $email = null;
        if (is_string($corps['email'] ?? null) && trim($corps['email']) !== '') {
            $email = filter_var(trim($corps['email']), FILTER_VALIDATE_EMAIL) ?: throw new BadRequestHttpException('email invalide.');
        }

        return new JsonResponse($this->invitations->creer($structureId, $membreId, $role, $email), 201);
    }

    #[Route('/invitations/{id}', name: 'invitations_supprimer', methods: ['DELETE'], requirements: ['id' => '[0-9a-fA-F-]{36}'])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function supprimer(string $id): Response
    {
        $lignes = $this->connexion->executeStatement(
            'DELETE FROM invitation WHERE id = :id AND structure_id = :structure',
            ['id' => $id, 'structure' => $this->structureId()],
        );
        if ($lignes === 0) {
            throw new NotFoundHttpException('Invitation introuvable.');
        }

        return new Response(status: 204);
    }

    /** Public : nom de l'asso et rôle proposé, avant d'accepter. */
    #[Route('/invitations/apercu', name: 'invitations_apercu', methods: ['GET'], priority: 10)]
    public function apercu(Request $requete): JsonResponse
    {
        return new JsonResponse($this->invitations->apercu(
            $this->uuid($requete->query->get('structure')),
            (string) $requete->query->get('jeton', ''),
        ));
    }

    /** Public : connecté, on garde le compte. Sinon on en crée un et on renvoie ses jetons. */
    #[Route('/invitations/accepter', name: 'invitations_accepter', methods: ['POST'], priority: 10)]
    public function accepter(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true);
        if (!is_array($corps)) {
            throw new BadRequestHttpException('Corps JSON attendu.');
        }

        $utilisateurId = $this->utilisateurDuJeton($requete);
        $nouveauCompte = $utilisateurId === null ? CreationCompte::lire($corps) : null;
        $resultat = $this->invitations->accepter(
            $this->uuid($corps['structure_id'] ?? null),
            is_string($corps['jeton'] ?? null) ? $corps['jeton'] : '',
            $utilisateurId,
            $nouveauCompte,
        );

        $reponse = ['structure_id' => $resultat['structure_id']];
        if ($nouveauCompte !== null) {
            $reponse += [
                'access_token' => $this->jwt->emettre($resultat['utilisateur_id'], 'acces', Jwt::DUREE_ACCES),
                'refresh_token' => $this->jwt->emettre($resultat['utilisateur_id'], 'rafraichissement', Jwt::DUREE_RAFRAICHISSEMENT),
                'expires_in' => Jwt::DUREE_ACCES,
            ];
        }

        return new JsonResponse($reponse, 201);
    }

    /** @return array{0: string, 1: string} id de membre et code de rôle de la personne connectée */
    private function moi(string $structureId): array
    {
        $ligne = $this->connexion->fetchAssociative(
            'SELECT m.id, r.code FROM membre m JOIN role r ON r.id = m.role_id
              WHERE m.structure_id = :structure AND m.utilisateur_id = :utilisateur',
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if ($ligne === false) {
            throw new AccessDeniedHttpException('Vous n\'êtes pas membre de cette structure.');
        }

        return [(string) $ligne['id'], (string) $ligne['code']];
    }

    private function utilisateurDuJeton(Request $requete): ?string
    {
        $enTete = (string) $requete->headers->get('Authorization', '');
        if (!str_starts_with($enTete, 'Bearer ')) {
            return null;
        }
        $donnees = $this->jwt->verifier(substr($enTete, 7), 'acces');
        $existe = $donnees !== null && preg_match(self::UUID, (string) $donnees['sub']) && $this->connexion->fetchOne(
            'SELECT 1 FROM utilisateur WHERE id = :id AND supprime_le IS NULL',
            ['id' => $donnees['sub']],
        );
        if (!$existe) {
            throw new UnauthorizedHttpException('Bearer', 'Jeton invalide ou expiré.');
        }

        return (string) $donnees['sub'];
    }

    private function uuid(mixed $valeur): string
    {
        if (!is_string($valeur) || !preg_match(self::UUID, $valeur)) {
            throw new NotFoundHttpException('Invitation introuvable ou expirée.');
        }

        return $valeur;
    }

    private function structureId(): string
    {
        return $this->contexte->id() ?? throw new BadRequestHttpException('En-tête X-Structure requis.');
    }
}
