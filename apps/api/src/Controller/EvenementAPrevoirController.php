<?php

namespace App\Controller;

use App\Attribute\RequiresModule;
use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * « À prévoir » d'un événement (maquette M-Evenement) : matériel ou document à apporter.
 * L'encadrant ajoute et retire. Chaque membre peut dire qu'il s'en occupe et cocher que c'est fait.
 */
#[RequiresModule('planning')]
class EvenementAPrevoirController
{
    private const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
    private const TYPES = ['materiel', 'document'];

    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    /** Valide un élément {type, libelle, quantite?} : aussi utilisé à la création de l'événement. */
    public static function validerElement(mixed $element): void
    {
        if (!is_array($element) || !in_array($element['type'] ?? null, self::TYPES, true)) {
            throw new BadRequestHttpException('a_prevoir : type "materiel" ou "document" requis.');
        }
        $libelle = is_string($element['libelle'] ?? null) ? trim($element['libelle']) : '';
        if ($libelle === '' || mb_strlen($libelle) > 150) {
            throw new BadRequestHttpException('a_prevoir : libelle entre 1 et 150 caractères.');
        }
        $quantite = $element['quantite'] ?? null;
        if ($quantite !== null && (!is_int($quantite) || $quantite < 1 || $quantite > 999)) {
            throw new BadRequestHttpException('a_prevoir : quantite entre 1 et 999, ou null.');
        }
    }

    #[Route('/evenements/{id}/a-prevoir', name: 'evenements_a_prevoir_ajouter', methods: ['POST'], requirements: ['id' => self::UUID])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function ajouter(string $id, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->evenementOuErreur($id, $structureId);
        $corps = json_decode($requete->getContent(), true) ?? [];
        self::validerElement($corps);

        $element = $this->connexion->fetchAssociative(
            'INSERT INTO evenement_a_prevoir (structure_id, evenement_id, type, libelle, quantite)
             VALUES (:structure, :evenement, :type, :libelle, :quantite)
             RETURNING id, type, libelle, quantite, fait, membre_id',
            [
                'structure' => $structureId, 'evenement' => $id, 'type' => $corps['type'],
                'libelle' => trim($corps['libelle']), 'quantite' => $corps['quantite'] ?? null,
            ],
        );

        return new JsonResponse($element, 201);
    }

    /** Corps : {fait?: bool, je_m_en_occupe?: bool}. */
    #[Route('/evenements/{id}/a-prevoir/{elementId}', name: 'evenements_a_prevoir_modifier', methods: ['PATCH'], requirements: ['id' => self::UUID, 'elementId' => self::UUID])]
    public function modifier(string $id, string $elementId, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $this->elementOuErreur($id, $elementId, $structureId);
        $corps = json_decode($requete->getContent(), true) ?? [];

        $champs = [];
        $parametres = ['id' => $elementId, 'structure' => $structureId];
        if (array_key_exists('fait', $corps)) {
            if (!is_bool($corps['fait'])) {
                throw new BadRequestHttpException('fait : booléen attendu.');
            }
            $champs[] = 'fait = :fait';
            $parametres['fait'] = $corps['fait'] ? 'true' : 'false';
        }
        if (array_key_exists('je_m_en_occupe', $corps)) {
            if (!is_bool($corps['je_m_en_occupe'])) {
                throw new BadRequestHttpException('je_m_en_occupe : booléen attendu.');
            }
            $parametres['membre'] = $this->membreIdOuErreur($structureId);
            // Se retirer ne libère que ce que l'on avait pris soi-même.
            $champs[] = $corps['je_m_en_occupe']
                ? 'membre_id = :membre'
                : 'membre_id = CASE WHEN membre_id = :membre THEN NULL ELSE membre_id END';
        }
        if ($champs === []) {
            throw new BadRequestHttpException('Aucun champ à modifier.');
        }

        $element = $this->connexion->fetchAssociative(
            sprintf('UPDATE evenement_a_prevoir SET %s WHERE id = :id AND structure_id = :structure
                     RETURNING id, type, libelle, quantite, fait, membre_id', implode(', ', $champs)),
            $parametres,
        );

        return new JsonResponse($element);
    }

    #[Route('/evenements/{id}/a-prevoir/{elementId}', name: 'evenements_a_prevoir_supprimer', methods: ['DELETE'], requirements: ['id' => self::UUID, 'elementId' => self::UUID])]
    #[RequiresRole('dirigeant', 'responsable')]
    public function supprimer(string $id, string $elementId): Response
    {
        $structureId = $this->structureIdOuErreur();
        $this->elementOuErreur($id, $elementId, $structureId);
        $this->connexion->executeStatement(
            'DELETE FROM evenement_a_prevoir WHERE id = :id AND structure_id = :structure',
            ['id' => $elementId, 'structure' => $structureId],
        );

        return new Response(status: 204);
    }

    private function evenementOuErreur(string $id, string $structureId): void
    {
        if (!$this->connexion->fetchOne('SELECT 1 FROM evenement WHERE id = :id AND structure_id = :structure', ['id' => $id, 'structure' => $structureId])) {
            throw new NotFoundHttpException('Événement introuvable.');
        }
    }

    private function elementOuErreur(string $evenementId, string $elementId, string $structureId): void
    {
        $existe = $this->connexion->fetchOne(
            'SELECT 1 FROM evenement_a_prevoir WHERE id = :id AND evenement_id = :evenement AND structure_id = :structure',
            ['id' => $elementId, 'evenement' => $evenementId, 'structure' => $structureId],
        );
        if (!$existe) {
            throw new NotFoundHttpException('Élément introuvable.');
        }
    }

    private function membreIdOuErreur(string $structureId): string
    {
        $membreId = $this->connexion->fetchOne(
            'SELECT id FROM membre WHERE structure_id = :structure AND utilisateur_id = :utilisateur',
            ['structure' => $structureId, 'utilisateur' => $this->utilisateur->id()],
        );
        if (!is_string($membreId)) {
            throw new NotFoundHttpException('Vous n\'êtes pas membre de cette structure.');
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
