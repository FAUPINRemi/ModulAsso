<?php

namespace App\Securite;

/**
 * Chiffrement symétrique (libsodium secretbox) des données sensibles gardées en base.
 * Clé dérivée du secret de l'application (Docker secret app_secret), avec un contexte propre :
 * changer de contexte ou de secret rend les anciennes valeurs illisibles.
 */
class Chiffrement
{
    private const CONTEXTE = 'alveo:chiffrement:v1';

    private readonly string $cle;

    public function __construct(string $secret)
    {
        $this->cle = sodium_crypto_generichash(self::CONTEXTE.':'.$secret, '', SODIUM_CRYPTO_SECRETBOX_KEYBYTES);
    }

    public function chiffrer(string $clair): string
    {
        $nonce = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);

        return sodium_bin2base64($nonce.sodium_crypto_secretbox($clair, $nonce, $this->cle), SODIUM_BASE64_VARIANT_ORIGINAL);
    }

    /** null si la valeur a été altérée ou chiffrée avec une autre clé. */
    public function dechiffrer(string $chiffre): ?string
    {
        try {
            $brut = sodium_base642bin($chiffre, SODIUM_BASE64_VARIANT_ORIGINAL);
        } catch (\SodiumException) {
            return null;
        }
        if (strlen($brut) <= SODIUM_CRYPTO_SECRETBOX_NONCEBYTES) {
            return null;
        }
        $clair = sodium_crypto_secretbox_open(
            substr($brut, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES),
            substr($brut, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES),
            $this->cle,
        );

        return $clair === false ? null : $clair;
    }
}
