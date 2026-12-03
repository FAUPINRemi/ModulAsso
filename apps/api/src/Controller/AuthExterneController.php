<?php

namespace App\Controller;

use App\Auth\CompteExterne;
use App\Auth\FournisseursExternes;
use App\Auth\Jwt;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Connexion avec Google ou Apple. Routes publiques, appelées par Next.js seulement
 * (le navigateur ne parle jamais à l'API). Même réponse que /auth/connexion.
 */
class AuthExterneController
{
    public function __construct(
        private readonly FournisseursExternes $fournisseurs,
        private readonly CompteExterne $comptes,
        private readonly Jwt $jwt,
    ) {
    }

    #[Route('/auth/externe', name: 'auth_externe_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        return new JsonResponse(['fournisseurs' => $this->fournisseurs->actifs()]);
    }

    #[Route('/auth/externe/{fournisseur}/autorisation', name: 'auth_externe_autorisation', methods: ['POST'], requirements: ['fournisseur' => 'google|apple'])]
    public function autorisation(string $fournisseur, Request $requete): JsonResponse
    {
        $corps = $this->corps($requete, ['redirect_uri', 'state', 'nonce']);

        return new JsonResponse(['url' => $this->fournisseurs->urlAutorisation(
            $fournisseur,
            $corps['redirect_uri'],
            $corps['state'],
            $corps['nonce'],
            $this->texte($corps, 'code_challenge'),
        )]);
    }

    #[Route('/auth/externe/{fournisseur}', name: 'auth_externe_connexion', methods: ['POST'], requirements: ['fournisseur' => 'google|apple'])]
    public function connexion(string $fournisseur, Request $requete): JsonResponse
    {
        $corps = $this->corps($requete, ['code', 'redirect_uri', 'nonce']);

        $identite = $this->fournisseurs->identite(
            $fournisseur,
            $corps['code'],
            $corps['redirect_uri'],
            $corps['nonce'],
            $this->texte($corps, 'code_verifier'),
        );
        $utilisateurId = $this->comptes->utilisateurPour(
            $fournisseur,
            $identite,
            $this->texte($corps, 'prenom') ?? $identite['prenom'],
            $this->texte($corps, 'nom') ?? $identite['nom'],
        );

        return new JsonResponse([
            'access_token' => $this->jwt->emettre($utilisateurId, 'acces', Jwt::DUREE_ACCES),
            'refresh_token' => $this->jwt->emettre($utilisateurId, 'rafraichissement', Jwt::DUREE_RAFRAICHISSEMENT),
            'expires_in' => Jwt::DUREE_ACCES,
        ]);
    }

    /**
     * @param string[] $requis
     *
     * @return array<string, mixed>
     */
    private function corps(Request $requete, array $requis): array
    {
        $corps = json_decode($requete->getContent(), true);
        if (!is_array($corps)) {
            throw new BadRequestHttpException('Corps JSON attendu.');
        }
        foreach ($requis as $champ) {
            if (!is_string($corps[$champ] ?? null) || $corps[$champ] === '' || strlen($corps[$champ]) > 2048) {
                throw new BadRequestHttpException(sprintf('%s requis.', $champ));
            }
        }

        return $corps;
    }

    /** @param array<string, mixed> $corps */
    private function texte(array $corps, string $champ): ?string
    {
        $valeur = $corps[$champ] ?? null;

        return is_string($valeur) && $valeur !== '' && strlen($valeur) <= 2048 ? $valeur : null;
    }
}
