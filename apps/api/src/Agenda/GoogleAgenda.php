<?php

namespace App\Agenda;

use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Appels à Google pour la liaison Google Agenda (OAuth 2, scope calendar.events seulement) :
 * autorisation, échange du code, renouvellement du jeton d'accès et écriture des événements.
 * Même client OAuth que la connexion Google (secrets dans l'API, jamais dans Next.js).
 */
class GoogleAgenda
{
    private const AUTORISATION = 'https://accounts.google.com/o/oauth2/v2/auth';
    private const JETON = 'https://oauth2.googleapis.com/token';
    private const REVOCATION = 'https://oauth2.googleapis.com/revoke';
    private const EVENEMENTS = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    private const SCOPE = 'https://www.googleapis.com/auth/calendar.events';

    public function __construct(
        private readonly HttpClientInterface $http,
        private readonly ?string $googleClientId,
        private readonly ?string $googleClientSecret,
    ) {
    }

    public function disponible(): bool
    {
        return (bool) $this->googleClientId && (bool) $this->googleClientSecret;
    }

    /** $indice : identifiant Google (sub) du compte déjà lié à la connexion, pour le proposer d'office. */
    public function urlAutorisation(string $redirectUri, string $state, string $codeChallenge, ?string $indice): string
    {
        $this->exigerDisponible();
        $parametres = [
            'response_type' => 'code',
            'client_id' => $this->googleClientId,
            'redirect_uri' => $redirectUri,
            'scope' => self::SCOPE,
            'state' => $state,
            'access_type' => 'offline',
            // consent : Google ne renvoie un jeton de rafraîchissement qu'après un accord explicite.
            'prompt' => $indice === null ? 'consent select_account' : 'consent',
            'code_challenge' => $codeChallenge,
            'code_challenge_method' => 'S256',
        ];
        if ($indice !== null) {
            $parametres['login_hint'] = $indice;
        }

        return self::AUTORISATION.'?'.http_build_query($parametres);
    }

    /** Échange le code contre le jeton de rafraîchissement (à chiffrer avant de le garder). */
    public function jetonRafraichissement(string $code, string $redirectUri, string $codeVerifier): string
    {
        $this->exigerDisponible();
        $reponse = $this->http->request('POST', self::JETON, ['timeout' => 10, 'body' => [
            'grant_type' => 'authorization_code',
            'code' => $code,
            'redirect_uri' => $redirectUri,
            'client_id' => $this->googleClientId,
            'client_secret' => $this->googleClientSecret,
            'code_verifier' => $codeVerifier,
        ]]);
        $donnees = $reponse->toArray(false);
        if ($reponse->getStatusCode() !== 200 || !is_string($donnees['refresh_token'] ?? null)
            || !str_contains((string) ($donnees['scope'] ?? ''), self::SCOPE)) {
            throw new BadRequestHttpException('Google n\'a pas donné l\'accès à l\'agenda.');
        }

        return $donnees['refresh_token'];
    }

    /** null si Google a retiré l'accès (compte délié depuis Google) : la liaison est à oublier. */
    public function jetonAcces(string $jetonRafraichissement): ?string
    {
        $reponse = $this->http->request('POST', self::JETON, ['timeout' => 10, 'body' => [
            'grant_type' => 'refresh_token',
            'refresh_token' => $jetonRafraichissement,
            'client_id' => $this->googleClientId,
            'client_secret' => $this->googleClientSecret,
        ]]);
        $donnees = $reponse->toArray(false);
        if ($reponse->getStatusCode() === 400 && ($donnees['error'] ?? null) === 'invalid_grant') {
            return null;
        }
        if ($reponse->getStatusCode() !== 200 || !is_string($donnees['access_token'] ?? null)) {
            throw new \RuntimeException('Google Agenda : renouvellement du jeton impossible.');
        }

        return $donnees['access_token'];
    }

    public function revoquer(string $jetonRafraichissement): void
    {
        try {
            $this->http->request('POST', self::REVOCATION, ['timeout' => 5, 'body' => ['token' => $jetonRafraichissement]])->getStatusCode();
        } catch (\Throwable) {
            // Délier reste fait côté Alvéo même si Google ne répond pas.
        }
    }

    /** @param array<string, mixed> $evenement corps Google (summary, start, end...) */
    public function creer(string $jetonAcces, array $evenement): string
    {
        $donnees = $this->appeler('POST', self::EVENEMENTS, $jetonAcces, $evenement);

        return (string) $donnees['id'];
    }

    /** @param array<string, mixed> $evenement */
    public function modifier(string $jetonAcces, string $googleId, array $evenement): bool
    {
        return $this->appeler('PATCH', self::EVENEMENTS.'/'.rawurlencode($googleId), $jetonAcces, $evenement) !== null;
    }

    public function supprimer(string $jetonAcces, string $googleId): void
    {
        $this->appeler('DELETE', self::EVENEMENTS.'/'.rawurlencode($googleId), $jetonAcces);
    }

    /**
     * @param array<string, mixed>|null $corps
     *
     * @return array<string, mixed>|null null si l'événement n'existe plus chez Google (supprimé à la main)
     */
    private function appeler(string $methode, string $url, string $jetonAcces, ?array $corps = null): ?array
    {
        $options = ['timeout' => 10, 'headers' => ['Authorization' => 'Bearer '.$jetonAcces]];
        if ($corps !== null) {
            $options['json'] = $corps;
        }
        $reponse = $this->http->request($methode, $url, $options);
        $statut = $reponse->getStatusCode();
        if ($statut === 404 || $statut === 410) {
            return null;
        }
        if ($statut >= 300) {
            throw new \RuntimeException(sprintf('Google Agenda : réponse %d.', $statut));
        }

        return $statut === 204 ? [] : $reponse->toArray(false);
    }

    private function exigerDisponible(): void
    {
        if (!$this->disponible()) {
            throw new ServiceUnavailableHttpException(null, 'Google Agenda non configuré.');
        }
    }
}
