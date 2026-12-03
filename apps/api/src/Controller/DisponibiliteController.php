<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Disponibilités des membres, jour par jour, pour composer les événements. */
#[RequiresModule('planning')]
class DisponibiliteController
{
    private const STATUTS = ['dispo', 'peut_etre', 'non'];
    private const JOUR = '/^\d{4}-\d{2}-\d{2}$/';

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/disponibilites/moi', name: 'disponibilites_moi', methods: ['GET'])]
    public function mesDisponibilites(Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->membreIdOuErreur($structureId);
        [$conditions, $parametres] = $this->periode($requete, 'jour');
        $conditions[] = 'membre_id = :membre';
        $parametres['membre'] = $membreId;

        $lignes = $this->connexion->fetchAllAssociative(
            sprintf('SELECT jour, statut, heure_debut, heure_fin FROM disponibilite WHERE %s ORDER BY jour', implode(' AND ', $conditions)),
            $parametres,
        );

        return new JsonResponse($lignes);
    }

    #[Route('/disponibilites', name: 'disponibilites_equipe', methods: ['GET'])]
    #[RequiresRole('dirigeant')]
    public function disponibilitesEquipe(Request $requete): JsonResponse
    {
        [$conditions, $parametres] = $this->periode($requete, 'd.jour');
        $conditions[] = 'd.structure_id = :structure';
        $parametres['structure'] = $this->structureIdOuErreur();

        $lignes = $this->connexion->fetchAllAssociative(
            sprintf(
                'SELECT d.membre_id, d.jour, d.statut, d.heure_debut, d.heure_fin
                   FROM disponibilite d WHERE %s ORDER BY d.jour, d.membre_id',
                implode(' AND ', $conditions),
            ),
            $parametres,
        );

        return new JsonResponse($lignes);
    }

    /**
     * @return array{0: string[], 1: array<string, mixed>} conditions SQL et paramètres pour
     *     filtrer $colonne sur l'intervalle optionnel ?du=...&au=... de la requête.
     */
    private function periode(Request $requete, string $colonne): array
    {
        $conditions = [];
        $parametres = [];
        if (($du = $requete->query->get('du')) !== null) {
            $conditions[] = sprintf('%s >= :du', $colonne);
            $parametres['du'] = $du;
        }
        if (($au = $requete->query->get('au')) !== null) {
            $conditions[] = sprintf('%s <= :au', $colonne);
            $parametres['au'] = $au;
        }

        return [$conditions, $parametres];
    }

    #[Route('/disponibilites/{jour}', name: 'disponibilites_definir', methods: ['PUT'])]
    public function definir(string $jour, Request $requete): JsonResponse
    {
        if (!preg_match(self::JOUR, $jour)) {
            throw new BadRequestHttpException('jour invalide (AAAA-MM-JJ attendu).');
        }
        $structureId = $this->structureIdOuErreur();
        $membreId = $this->membreIdOuErreur($structureId);

        $corps = json_decode($requete->getContent(), true) ?? [];
        $statut = $corps['statut'] ?? null;
        if (!in_array($statut, self::STATUTS, true)) {
            throw new BadRequestHttpException('statut invalide.');
        }
        $heureDebut = $corps['heure_debut'] ?? null;
        $heureFin = $corps['heure_fin'] ?? null;
        if (($heureDebut === null) !== ($heureFin === null)) {
            throw new BadRequestHttpException('heure_debut et heure_fin vont ensemble.');
        }

        $this->connexion->executeStatement(
            'INSERT INTO disponibilite (structure_id, membre_id, jour, statut, heure_debut, heure_fin)
             VALUES (:structure, :membre, :jour, :statut, :heure_debut, :heure_fin)
             ON CONFLICT (membre_id, jour) DO UPDATE
               SET statut = EXCLUDED.statut, heure_debut = EXCLUDED.heure_debut, heure_fin = EXCLUDED.heure_fin',
            [
                'structure' => $structureId,
                'membre' => $membreId,
                'jour' => $jour,
                'statut' => $statut,
                'heure_debut' => $heureDebut,
                'heure_fin' => $heureFin,
            ],
        );

        return new JsonResponse(['jour' => $jour, 'statut' => $statut]);
    }

    private function membreIdOuErreur(string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            'SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur',
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new BadRequestHttpException('Vous n\'êtes pas membre de cette structure.');
        }

        return $membreId;
    }

    private function structureIdOuErreur(): string
    {
        $id = $this->contexte->id();
        if ($id === null) {
            throw new BadRequestHttpException('En-tête X-Structure requis.');
        }

        return $id;
    }
}
