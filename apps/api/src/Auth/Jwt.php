<?php

namespace App\Auth;

use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT as FirebaseJwt;
use Firebase\JWT\Key;
use Firebase\JWT\SignatureInvalidException;

/**
 * Émission/vérification des jetons HS256. "type" distingue un accès (15 min)
 * d'un rafraîchissement (30 jours) : un accès ne doit jamais servir à se rafraîchir.
 */
class Jwt
{
    private const ALGORITHME = 'HS256';
    public const DUREE_ACCES = 900;
    public const DUREE_RAFRAICHISSEMENT = 30 * 24 * 3600;

    public function __construct(
        private readonly string $secret,
    ) {
    }

    public function emettre(string $utilisateurId, string $type, int $dureeSecondes): string
    {
        $maintenant = time();

        return FirebaseJwt::encode([
            'sub' => $utilisateurId,
            'type' => $type,
            'jti' => self::uuidV4(),
            'iat' => $maintenant,
            'exp' => $maintenant + $dureeSecondes,
        ], $this->secret, self::ALGORITHME);
    }

    /**
     * @return array{sub: string, type: string, jti: string, exp: int}|null null si invalide/expiré.
     */
    public function verifier(string $jeton, string $typeAttendu): ?array
    {
        try {
            $donnees = (array) FirebaseJwt::decode($jeton, new Key($this->secret, self::ALGORITHME));
        } catch (ExpiredException|SignatureInvalidException|\UnexpectedValueException) {
            return null;
        }

        if (($donnees['type'] ?? null) !== $typeAttendu) {
            return null;
        }

        /** @var array{sub: string, type: string, jti: string, exp: int} */
        return $donnees;
    }

    private static function uuidV4(): string
    {
        $octets = random_bytes(16);
        $octets[6] = chr((ord($octets[6]) & 0x0f) | 0x40);
        $octets[8] = chr((ord($octets[8]) & 0x3f) | 0x80);
        $hex = bin2hex($octets);

        return sprintf(
            '%s-%s-%s-%s-%s',
            substr($hex, 0, 8),
            substr($hex, 8, 4),
            substr($hex, 12, 4),
            substr($hex, 16, 4),
            substr($hex, 20, 12),
        );
    }
}
