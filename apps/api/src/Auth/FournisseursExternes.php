<?php

namespace App\Auth;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT as FirebaseJwt;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Connexion Google et Apple (OpenID Connect, flux "code d'autorisation").
 * Next.js redirige le navigateur vers le fournisseur puis reçoit le code. L'API échange ce code
 * contre un id_token, vérifie sa signature (clés publiques du fournisseur), l'audience, l'émetteur
 * et le nonce. Les secrets des fournisseurs restent dans l'API (Docker secrets), jamais dans Next.js.
 * Un fournisseur sans identifiant configuré est simplement désactivé.
 */
class FournisseursExternes
{
    private const GOOGLE = [
        'autorisation' => 'https://accounts.google.com/o/oauth2/v2/auth',
        'jeton' => 'https://oauth2.googleapis.com/token',
        'cles' => 'https://www.googleapis.com/oauth2/v3/certs',
        'emetteurs' => ['https://accounts.google.com', 'accounts.google.com'],
    ];
    private const APPLE = [
        'autorisation' => 'https://appleid.apple.com/auth/authorize',
        'jeton' => 'https://appleid.apple.com/auth/token',
        'cles' => 'https://appleid.apple.com/auth/keys',
        'emetteurs' => ['https://appleid.apple.com'],
    ];

    public function __construct(
        private readonly HttpClientInterface $http,
        private readonly ?string $googleClientId,
        private readonly ?string $googleClientSecret,
        private readonly ?string $appleClientId,
        private readonly ?string $appleTeamId,
        private readonly ?string $appleKeyId,
        private readonly ?string $applePrivateKey,
    ) {
    }

    /** @return string[] fournisseurs configurés, pour afficher ou non les boutons */
    public function actifs(): array
    {
        return array_values(array_filter(['google', 'apple'], fn (string $f) => $this->estActif($f)));
    }

    public function estActif(string $fournisseur): bool
    {
        return match ($fournisseur) {
            'google' => $this->googleClientId && $this->googleClientSecret,
            'apple' => $this->appleClientId && $this->appleTeamId && $this->appleKeyId && $this->applePrivateKey,
            default => false,
        };
    }

    /** URL vers laquelle Next.js redirige le navigateur. */
    public function urlAutorisation(string $fournisseur, string $redirectUri, string $state, string $nonce, ?string $codeChallenge): string
    {
        $this->exigerActif($fournisseur);
        $parametres = [
            'response_type' => 'code',
            'client_id' => $this->clientId($fournisseur),
            'redirect_uri' => $redirectUri,
            'state' => $state,
            'nonce' => $nonce,
        ];

        if ($fournisseur === 'google') {
            $parametres += ['scope' => 'openid email profile', 'prompt' => 'select_account'];
            if ($codeChallenge !== null) {
                $parametres += ['code_challenge' => $codeChallenge, 'code_challenge_method' => 'S256'];
            }
        } else {
            // Apple exige form_post dès qu'on demande l'e-mail ou le nom.
            $parametres += ['scope' => 'name email', 'response_mode' => 'form_post'];
        }

        return $this->config($fournisseur)['autorisation'] . '?' . http_build_query($parametres);
    }

    /**
     * Échange le code puis vérifie l'id_token.
     *
     * @return array{identifiant: string, email: string, email_verifie: bool, prenom: ?string, nom: ?string}
     */
    public function identite(string $fournisseur, string $code, string $redirectUri, string $nonce, ?string $codeVerifier): array
    {
        $this->exigerActif($fournisseur);
        $config = $this->config($fournisseur);

        $formulaire = [
            'grant_type' => 'authorization_code',
            'code' => $code,
            'redirect_uri' => $redirectUri,
            'client_id' => $this->clientId($fournisseur),
            'client_secret' => $fournisseur === 'google' ? $this->googleClientSecret : $this->secretApple(),
        ];
        if ($codeVerifier !== null) {
            $formulaire['code_verifier'] = $codeVerifier;
        }

        $reponse = $this->http->request('POST', $config['jeton'], ['body' => $formulaire, 'timeout' => 10]);
        $donnees = $reponse->toArray(false);
        if ($reponse->getStatusCode() !== 200 || !is_string($donnees['id_token'] ?? null)) {
            throw new UnauthorizedHttpException('Bearer', 'Code refusé par le fournisseur.');
        }

        $cles = JWK::parseKeySet($this->http->request('GET', $config['cles'], ['timeout' => 10])->toArray(), 'RS256');
        FirebaseJwt::$leeway = 60;
        try {
            $jeton = (array) FirebaseJwt::decode($donnees['id_token'], $cles);
        } catch (\Throwable) {
            throw new UnauthorizedHttpException('Bearer', 'Identité du fournisseur invalide.');
        }

        $audience = (array) ($jeton['aud'] ?? []);
        if (!in_array($this->clientId($fournisseur), $audience, true)
            || !in_array($jeton['iss'] ?? null, $config['emetteurs'], true)
            || !hash_equals($nonce, (string) ($jeton['nonce'] ?? ''))
            || !is_string($jeton['sub'] ?? null)
            || !is_string($jeton['email'] ?? null)
        ) {
            throw new UnauthorizedHttpException('Bearer', 'Identité du fournisseur invalide.');
        }

        // Apple renvoie parfois "true" en texte.
        $verifie = in_array($jeton['email_verified'] ?? false, [true, 'true'], true);

        // Google met le nom dans le jeton (scope "profile"). Apple ne l'envoie qu'au formulaire du premier retour.
        return [
            'identifiant' => $jeton['sub'],
            'email' => $jeton['email'],
            'email_verifie' => $verifie,
            'prenom' => is_string($jeton['given_name'] ?? null) ? $jeton['given_name'] : null,
            'nom' => is_string($jeton['family_name'] ?? null) ? $jeton['family_name'] : null,
        ];
    }

    /** Apple n'a pas de secret fixe : un JWT ES256 signé avec la clé .p8, valable 5 minutes. */
    private function secretApple(): string
    {
        $maintenant = time();

        return FirebaseJwt::encode([
            'iss' => $this->appleTeamId,
            'iat' => $maintenant,
            'exp' => $maintenant + 300,
            'aud' => 'https://appleid.apple.com',
            'sub' => $this->appleClientId,
        ], (string) $this->applePrivateKey, 'ES256', $this->appleKeyId);
    }

    private function exigerActif(string $fournisseur): void
    {
        if (!$this->estActif($fournisseur)) {
            throw new ServiceUnavailableHttpException(null, sprintf('Connexion %s non configurée.', ucfirst($fournisseur)));
        }
    }

    private function clientId(string $fournisseur): string
    {
        return (string) ($fournisseur === 'google' ? $this->googleClientId : $this->appleClientId);
    }

    /** @return array{autorisation: string, jeton: string, cles: string, emetteurs: string[]} */
    private function config(string $fournisseur): array
    {
        return $fournisseur === 'google' ? self::GOOGLE : self::APPLE;
    }
}
