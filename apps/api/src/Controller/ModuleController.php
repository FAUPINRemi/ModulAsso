<?php

namespace App\Controller;

use App\Attribute\RequiresRole;
use App\Structure\ContexteStructure;
use App\Structure\ContexteUtilisateur;
use Doctrine\DBAL\Connection;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/** Catalogue des modules et leur activation pour la structure courante. */
class ModuleController
{
    public function __construct(
        private readonly Connection $connexion,
        private readonly ContexteStructure $contexte,
        private readonly ContexteUtilisateur $utilisateur,
    ) {
    }

    #[Route('/modules', name: 'modules_liste', methods: ['GET'])]
    public function liste(): JsonResponse
    {
        $modules = $this->connexion->fetchAllAssociative(
            'SELECT m.code, m.nom, COALESCE(sm.actif, false) AS actif
               FROM module m
               LEFT JOIN structure_module sm ON sm.module_id = m.id AND sm.structure_id = :structure
              ORDER BY m.nom',
            ['structure' => $this->structureIdOuErreur()],
        );

        return new JsonResponse($modules);
    }

    #[Route('/modules/{code}', name: 'modules_basculer', methods: ['PATCH'])]
    #[RequiresRole('dirigeant')]
    public function basculer(string $code, Request $requete): JsonResponse
    {
        $structureId = $this->structureIdOuErreur();
        $corps = json_decode($requete->getContent(), true) ?? [];
        $actif = $corps['actif'] ?? null;
        if (!is_bool($actif)) {
            throw new BadRequestHttpException('actif (booléen) requis.');
        }

        $moduleId = $this->connexion->fetchOne('SELECT id FROM module WHERE code = :code', ['code' => $code]);
        if (!is_string($moduleId)) {
            throw new NotFoundHttpException('Module introuvable.');
        }

        $membreId = $this->membreIdOuErreur($structureId);
        // :actif et :membre sont répétés dans la clause ON CONFLICT : pdo_pgsql (natif) ne
        // réutilise pas un paramètre nommé plusieurs fois dans une même requête, d'où les
        // doublons -insere/-maj. "actif" est passé en texte 'true'/'false' : lié tel quel,
        // un booléen PHP false devient '' pour pdo_pgsql (invalid input syntax for type boolean).
        $actifTexte = $actif ? 'true' : 'false';
        $parametres = [
            'structure' => $structureId, 'module' => $moduleId,
            'actif_insere' => $actifTexte, 'actif_maj' => $actifTexte,
            'membre_insere' => $membreId, 'membre_maj' => $membreId,
        ];

        if ($actif) {
            $this->connexion->executeStatement(
                'INSERT INTO structure_module (structure_id, module_id, actif, active_par)
                 VALUES (:structure, :module, :actif_insere, :membre_insere)
                 ON CONFLICT (structure_id, module_id) DO UPDATE
                   SET actif = :actif_maj, active_par = :membre_maj, active_le = now(), desactive_le = NULL',
                $parametres,
            );
        } else {
            $this->connexion->executeStatement(
                'INSERT INTO structure_module (structure_id, module_id, actif, active_par, desactive_le)
                 VALUES (:structure, :module, :actif_insere, :membre_insere, now())
                 ON CONFLICT (structure_id, module_id) DO UPDATE
                   SET actif = :actif_maj, active_par = :membre_maj, desactive_le = now()',
                $parametres,
            );
        }

        return new JsonResponse(['code' => $code, 'actif' => $actif]);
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
