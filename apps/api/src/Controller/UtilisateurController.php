<?php

namespace App\Controller;

use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Profil de l'utilisateur authentifié, et droits RGPD (export, suppression). */
class UtilisateurController
{
    private const CHAMPS_MODIFIABLES = ['nom', 'prenom', 'telephone', 'photo_url'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteUtilisateur $contexte,
    ) {
    }

    #[Route('/moi', name: 'moi_lire', methods: ['GET'])]
    public function lire(): JsonResponse
    {
        return new JsonResponse($this->profil());
    }

    #[Route('/moi', name: 'moi_modifier', methods: ['PATCH'])]
    public function modifier(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $champs = [];
        $parametres = ['id' => $this->contexte->id()];

        foreach (self::CHAMPS_MODIFIABLES as $champ) {
            if (!array_key_exists($champ, $corps)) {
                continue;
            }
            if ($corps[$champ] !== null && !is_string($corps[$champ])) {
                throw new BadRequestHttpException(sprintf('%s invalide.', $champ));
            }
            $champs[] = sprintf('%s = :%s', $champ, $champ);
            $parametres[$champ] = $corps[$champ];
        }
        if ($champs === []) {
            throw new BadRequestHttpException('Aucun champ à modifier.');
        }

        $this->connexion->executeStatement(
            sprintf('UPDATE utilisateur SET %s WHERE id = :id', implode(', ', $champs)),
            $parametres,
        );

        return new JsonResponse($this->profil());
    }

    #[Route('/moi/mot-de-passe', name: 'moi_mot_de_passe', methods: ['PATCH'])]
    public function changerMotDePasse(Request $requete): Response
    {
        $corps = json_decode($requete->getContent(), true) ?? [];
        $ancien = $corps['ancien_mot_de_passe'] ?? null;
        $nouveau = $corps['nouveau_mot_de_passe'] ?? null;
        if (!is_string($ancien) || !is_string($nouveau) || strlen($nouveau) < 8) {
            throw new BadRequestHttpException('ancien_mot_de_passe et nouveau_mot_de_passe (8 caractères minimum) requis.');
        }

        $hashActuel = $this->connexion->fetchOne(
            'SELECT mot_de_passe_hash FROM utilisateur WHERE id = :id',
            ['id' => $this->contexte->id()],
        );
        if (!is_string($hashActuel) || !password_verify($ancien, $hashActuel)) {
            throw new UnauthorizedHttpException('Bearer', 'Mot de passe actuel incorrect.');
        }

        $this->connexion->executeStatement(
            'UPDATE utilisateur SET mot_de_passe_hash = :hash WHERE id = :id',
            ['hash' => password_hash($nouveau, PASSWORD_BCRYPT), 'id' => $this->contexte->id()],
        );

        return new Response(status: 204);
    }

    #[Route('/moi/export', name: 'moi_export', methods: ['GET'])]
    public function exporter(): JsonResponse
    {
        $adhesions = $this->connexion->fetchAllAssociative(
            'SELECT m.structure_id, s.nom AS structure_nom, r.code AS role_code, m.statut, m.rejoint_le
               FROM membre m
               JOIN structure s ON s.id = m.structure_id
               JOIN role r ON r.id = m.role_id
              WHERE m.utilisateur_id = :id',
            ['id' => $this->contexte->id()],
        );

        return new JsonResponse(['utilisateur' => $this->profil(), 'adhesions' => $adhesions]);
    }

    #[Route('/moi', name: 'moi_supprimer', methods: ['DELETE'])]
    public function supprimer(): Response
    {
        // RGPD : anonymisation, pas de purge physique (clés étrangères depuis membre,
        // journal...). AuthentificationListener et AuthController#rafraichissement
        // referment l'accès dès ce commit (supprime_le vérifié à chaque requête).
        $this->connexion->executeStatement(
            "UPDATE utilisateur
                SET nom = NULL, prenom = NULL, telephone = NULL, photo_url = NULL,
                    email = id || '@supprime.alveo.local', mot_de_passe_hash = NULL, supprime_le = now()
              WHERE id = :id",
            ['id' => $this->contexte->id()],
        );

        return new Response(status: 204);
    }

    /** @return array<string, mixed> */
    private function profil(): array
    {
        $utilisateur = $this->connexion->fetchAssociative(
            'SELECT id, email, nom, prenom, telephone, photo_url, email_verifie_le, cree_le, est_super_admin
               FROM utilisateur WHERE id = :id',
            ['id' => $this->contexte->id()],
        );
        if ($utilisateur === false) {
            throw new NotFoundHttpException('Utilisateur introuvable.');
        }

        return $utilisateur;
    }
}
