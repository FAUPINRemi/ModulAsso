<?php

namespace App\Controller;

use App\Auth\Jwt;
use App\Structure\ContexteUtilisateur;
use App\Structure\DemandeStructure;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;

class DemandeStructureController
{
    public function __construct(
        private readonly DemandeStructure $demandes,
        private readonly Connection $connexion,
        private readonly ContexteUtilisateur $contexte,
        private readonly Jwt $jwt,
    ) {
    }

    /**
     * Publique : une personne sans compte peut demander. Connectée (jeton présent), on utilise son compte.
     * Un compte créé ici reçoit ses jetons, comme après /auth/connexion.
     */
    #[Route('/demandes-structure', name: 'demande_structure_creer', methods: ['POST'])]
    public function creer(Request $requete): JsonResponse
    {
        $corps = json_decode($requete->getContent(), true);
        if (!is_array($corps)) {
            throw new BadRequestHttpException('Corps JSON attendu.');
        }

        $structure = [
            'nom' => $this->texte($corps, 'nom', 2, 150),
            'type' => in_array($corps['type'] ?? null, DemandeStructure::TYPES, true) ? $corps['type'] : throw new BadRequestHttpException('type invalide.'),
            'identifiant_officiel' => $this->rna($corps['identifiant_officiel'] ?? null),
        ];

        $utilisateurId = $this->utilisateurDuJeton($requete);
        $nouveauCompte = $utilisateurId === null ? [
            'nom_complet' => $this->texte($corps, 'nom_complet', 2, 200),
            'email' => filter_var($corps['email'] ?? null, FILTER_VALIDATE_EMAIL) ?: throw new BadRequestHttpException('email invalide.'),
            'mot_de_passe' => $this->texte($corps, 'mot_de_passe', 10, 200),
        ] : null;

        $resultat = $this->demandes->creer($utilisateurId, $structure, $nouveauCompte);

        $reponse = ['structure_id' => $resultat['structure_id'], 'statut' => 'en_attente'];
        if ($nouveauCompte !== null) {
            $reponse += [
                'access_token' => $this->jwt->emettre($resultat['utilisateur_id'], 'acces', Jwt::DUREE_ACCES),
                'refresh_token' => $this->jwt->emettre($resultat['utilisateur_id'], 'rafraichissement', Jwt::DUREE_RAFRAICHISSEMENT),
                'expires_in' => Jwt::DUREE_ACCES,
            ];
        }

        return new JsonResponse($reponse, 201);
    }

    /** Mes associations, actives ou en attente, avec mon rôle : écrans Choisir et Aucune asso. */
    #[Route('/moi/structures', name: 'moi_structures', methods: ['GET'])]
    public function mesStructures(): JsonResponse
    {
        $structures = $this->connexion->fetchAllAssociative(
            "SELECT s.id, s.nom, s.type, s.statut AS statut_structure, r.code AS role_code, m.statut AS statut_membre
               FROM membre m
               JOIN structure s ON s.id = m.structure_id
               JOIN role r ON r.id = m.role_id
              WHERE m.utilisateur_id = :id AND m.statut <> 'parti'
              ORDER BY s.nom",
            ['id' => $this->contexte->id()],
        );

        return new JsonResponse(['structures' => $structures]);
    }

    private function utilisateurDuJeton(Request $requete): ?string
    {
        $enTete = (string) $requete->headers->get('Authorization', '');
        if (!str_starts_with($enTete, 'Bearer ')) {
            return null;
        }
        $donnees = $this->jwt->verifier(substr($enTete, 7), 'acces');
        $existe = $donnees !== null && $this->connexion->fetchOne(
            'SELECT 1 FROM utilisateur WHERE id = :id AND supprime_le IS NULL',
            ['id' => $donnees['sub']],
        );
        if (!$existe) {
            throw new UnauthorizedHttpException('Bearer', 'Jeton invalide ou expiré.');
        }

        return $donnees['sub'];
    }

    /** @param array<string, mixed> $corps */
    private function texte(array $corps, string $champ, int $min, int $max): string
    {
        $valeur = is_string($corps[$champ] ?? null) ? trim($corps[$champ]) : '';
        if (mb_strlen($valeur) < $min || mb_strlen($valeur) > $max) {
            throw new BadRequestHttpException(sprintf('%s : entre %d et %d caractères.', $champ, $min, $max));
        }

        return $valeur;
    }

    /** Numéro RNA facultatif : W suivi de 9 chiffres. */
    private function rna(mixed $valeur): ?string
    {
        $valeur = is_string($valeur) ? strtoupper(trim($valeur)) : '';
        if ($valeur === '') {
            return null;
        }
        if (!preg_match('/^W\d{9}$/', $valeur)) {
            throw new BadRequestHttpException('Numéro RNA invalide (W suivi de 9 chiffres).');
        }

        return $valeur;
    }
}
