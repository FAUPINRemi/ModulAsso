<?php

namespace App\Controller;

use App\Auth\Jwt;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Émet et renouvelle les jetons. Next.js seul appelle ces routes et pose le jeton
 * d'accès en cookie httpOnly côté navigateur (règle d'archi n°4) : l'API ne connaît
 * que du JSON, jamais de cookie.
 */
class AuthController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly Jwt $jwt,
    ) {
    }

    #[Route('/auth/connexion', name: 'auth_connexion', methods: ['POST'])]
    public function connexion(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $email = $corps['email'] ?? null;
        $motDePasse = $corps['mot_de_passe'] ?? null;
        if (!is_string($email) || !is_string($motDePasse)) {
            throw new BadRequestHttpException('email et mot_de_passe requis.');
        }

        $utilisateur = $this->connexion->fetchAssociative(
            'SELECT id, mot_de_passe_hash FROM utilisateur WHERE lower(email) = lower(:email) AND supprime_le IS NULL',
            ['email' => $email],
        );

        if ($utilisateur === false
            || $utilisateur['mot_de_passe_hash'] === null
            || !password_verify($motDePasse, $utilisateur['mot_de_passe_hash'])
        ) {
            throw new UnauthorizedHttpException('Bearer', 'Identifiants invalides.');
        }

        return $this->reponseJetons($utilisateur['id']);
    }

    #[Route('/auth/rafraichissement', name: 'auth_rafraichissement', methods: ['POST'])]
    public function rafraichissement(Request $requete): JsonResponse
    {
        $donnees = $this->jetonRafraichissementValide($requete);
        $this->revoquer($donnees['jti'], $donnees['exp']);

        return $this->reponseJetons($donnees['sub']);
    }

    #[Route('/auth/deconnexion', name: 'auth_deconnexion', methods: ['POST'])]
    public function deconnexion(Request $requete): Response
    {
        $donnees = $this->jetonRafraichissementValide($requete);
        $this->revoquer($donnees['jti'], $donnees['exp']);

        return new Response(status: 204);
    }

    /** @return array{sub: string, type: string, jti: string, exp: int} */
    private function jetonRafraichissementValide(Request $requete): array
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $jeton = $corps['refresh_token'] ?? null;
        if (!is_string($jeton)) {
            throw new BadRequestHttpException('refresh_token requis.');
        }

        $donnees = $this->jwt->verifier($jeton, 'rafraichissement');
        if ($donnees === null) {
            throw new UnauthorizedHttpException('Bearer', 'Jeton de rafraîchissement invalide ou expiré.');
        }

        $revoque = $this->connexion->fetchOne(
            'SELECT 1 FROM jeton_revoque WHERE jti = :jti',
            ['jti' => $donnees['jti']],
        );
        if ($revoque) {
            throw new UnauthorizedHttpException('Bearer', 'Jeton de rafraîchissement révoqué.');
        }

        // Un compte supprimé (RGPD) ne doit plus pouvoir prolonger sa session via un
        // refresh token émis avant la suppression.
        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM utilisateur WHERE id = :id AND supprime_le IS NULL',
            ['id' => $donnees['sub']],
        );
        if (!$existe) {
            throw new UnauthorizedHttpException('Bearer', 'Compte supprimé.');
        }

        return $donnees;
    }

    private function revoquer(string $jti, int $expirationUnix): void
    {
        $this->connexion->executeStatement(
            'INSERT INTO jeton_revoque (jti, expire_le) VALUES (:jti, to_timestamp(:expire)) ON CONFLICT DO NOTHING',
            ['jti' => $jti, 'expire' => $expirationUnix],
        );
    }

    private function reponseJetons(string $utilisateurId): JsonResponse
    {
        return new JsonResponse([
            'access_token' => $this->jwt->emettre($utilisateurId, 'acces', Jwt::DUREE_ACCES),
            'refresh_token' => $this->jwt->emettre($utilisateurId, 'rafraichissement', Jwt::DUREE_RAFRAICHISSEMENT),
            'expires_in' => Jwt::DUREE_ACCES,
        ]);
    }
}
