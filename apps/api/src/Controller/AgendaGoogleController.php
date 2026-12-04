<?php

namespace App\Controller;

use App\Agenda\GoogleAgenda;
use App\Agenda\SynchroAgenda;
use App\Securite\Chiffrement;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Liaison facultative avec Google Agenda, pour la personne connectée. Appelée par Next.js seulement :
 * il garde state et vérificateur PKCE dans un cookie httpOnly et renvoie le code reçu de Google.
 * Compte créé avec Google : ce compte est proposé d'office. Sinon, la personne choisit un compte Google.
 */
class AgendaGoogleController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteUtilisateur $utilisateur,
        private readonly ContexteStructure $contexte,
        private readonly GoogleAgenda $google,
        private readonly Chiffrement $chiffrement,
        private readonly SynchroAgenda $synchro,
    ) {
    }

    #[Route('/moi/agenda-google', name: 'agenda_google_etat', methods: ['GET'])]
    public function etat(): JsonResponse
    {
        $utilisateurId = $this->utilisateurIdOuErreur();

        return new JsonResponse([
            'disponible' => $this->google->disponible(),
            'relie' => (bool) $this->connexion->fetchOne('SELECT 1 FROM agenda_google WHERE utilisateur_id = :id', ['id' => $utilisateurId]),
        ]);
    }

    /** Corps : {redirect_uri, state, code_challenge}. Renvoie l'adresse Google où envoyer le navigateur. */
    #[Route('/moi/agenda-google/autorisation', name: 'agenda_google_autorisation', methods: ['POST'])]
    public function autorisation(Request $requete): JsonResponse
    {
        $utilisateurId = $this->utilisateurIdOuErreur();
        $corps = $this->corps($requete, ['redirect_uri', 'state', 'code_challenge']);
        $indice = $this->connexion->fetchOne(
            "SELECT identifiant_fournisseur FROM connexion_externe WHERE utilisateur_id = :id AND fournisseur = 'google'",
            ['id' => $utilisateurId],
        );

        return new JsonResponse(['url' => $this->google->urlAutorisation(
            $corps['redirect_uri'],
            $corps['state'],
            $corps['code_challenge'],
            is_string($indice) ? $indice : null,
        )]);
    }

    /** Corps : {code, redirect_uri, code_verifier}. Garde le jeton chiffré puis ajoute les événements à venir. */
    #[Route('/moi/agenda-google', name: 'agenda_google_relier', methods: ['POST'])]
    public function relier(Request $requete): Response
    {
        $utilisateurId = $this->utilisateurIdOuErreur();
        $corps = $this->corps($requete, ['code', 'redirect_uri', 'code_verifier']);
        $jeton = $this->google->jetonRafraichissement($corps['code'], $corps['redirect_uri'], $corps['code_verifier']);

        $this->connexion->executeStatement(
            'INSERT INTO agenda_google (utilisateur_id, jeton_chiffre) VALUES (:id, :jeton)
             ON CONFLICT (utilisateur_id) DO UPDATE SET jeton_chiffre = EXCLUDED.jeton_chiffre, cree_le = now()',
            ['id' => $utilisateurId, 'jeton' => $this->chiffrement->chiffrer($jeton)],
        );
        if (($structureId = $this->contexte->id()) !== null) {
            $this->synchro->apresLiaison($structureId, $utilisateurId);
        }

        return new Response(status: 204);
    }

    /** Délier : Google oublie l'accès, Alvéo le jeton. Les événements déjà ajoutés restent dans l'agenda Google. */
    #[Route('/moi/agenda-google', name: 'agenda_google_delier', methods: ['DELETE'])]
    public function delier(): Response
    {
        $utilisateurId = $this->utilisateurIdOuErreur();
        $chiffre = $this->connexion->fetchOne(
            'DELETE FROM agenda_google WHERE utilisateur_id = :id RETURNING jeton_chiffre',
            ['id' => $utilisateurId],
        );
        $jeton = is_string($chiffre) ? $this->chiffrement->dechiffrer($chiffre) : null;
        if ($jeton !== null) {
            $this->google->revoquer($jeton);
        }
        if ($this->contexte->id() !== null) {
            $this->connexion->executeStatement('DELETE FROM evenement_agenda_google WHERE utilisateur_id = :id', ['id' => $utilisateurId]);
        }

        return new Response(status: 204);
    }

    private function utilisateurIdOuErreur(): string
    {
        $id = $this->utilisateur->id();
        if ($id === null) {
            throw new UnauthorizedHttpException('Bearer', 'Connexion requise.');
        }

        return $id;
    }

    /**
     * @param string[] $requis
     *
     * @return array<string, string>
     */
    private function corps(Request $requete, array $requis): array
    {
        $corps = json_decode($requete->getContent(), true);
        foreach ($requis as $champ) {
            if (!is_array($corps) || !is_string($corps[$champ] ?? null) || $corps[$champ] === '' || strlen($corps[$champ]) > 2048) {
                throw new BadRequestHttpException(sprintf('%s requis.', $champ));
            }
        }

        /** @var array<string, string> $corps */
        return $corps;
    }
}
