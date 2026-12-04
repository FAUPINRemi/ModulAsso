#!/bin/sh
# Teste l'authentification (jetons, révocation), ContexteStructureListener (appartenance
# à une structure), RequiresModuleListener, RequiresRoleListener et les contrôleurs
# Structure/Membre/Role sur un vrai PostgreSQL (pas de mock, pas de SQLite). À lancer
# tant qu'il n'y a pas de Dockerfile pour
# apps/api : on utilise un conteneur PHP jetable attaché au réseau "interne" de l'infra
# (lui-même sans accès internet), donc on doit d'abord connecter un réseau pontable
# pour installer pdo_pgsql.
#
# Usage : depuis la racine du dépôt, avec docker démarré :
#   sh apps/api/tests-acces.sh
set -eu

racine="$(cd "$(dirname "$0")/../.." && pwd)"
compose="docker compose -f $racine/infra/compose.yml -f $racine/infra/compose.dev.yml"
owner_pw="$(cat "$racine/infra/secrets/db_owner_password")"
conteneur=modulasso-tests-acces

nettoyer() {
  docker rm -f "$conteneur" >/dev/null 2>&1 || true
  $compose down -v >/dev/null 2>&1 || true
}
trap nettoyer EXIT

echo "démarrage de la base de test..."
$compose up -d --wait db >/dev/null

echo "préparation du conteneur de test (PHP 8.4 + pdo_pgsql)..."
# MSYS_NO_PATHCONV : sans ça, Git Bash convertit aussi le côté conteneur ("/app") des
# options -v/-w, ce qui casse le montage (vu une fois : chemin hôte et conteneur fusionnés
# en un seul chemin Windows invalide).
MSYS_NO_PATHCONV=1 docker run --rm -d --name "$conteneur" --network modulasso_interne \
  -v "$racine/apps/api:/app" \
  -v "$racine/infra/secrets:/run/secrets:ro" \
  -w /app php:8.4-cli-bookworm sleep 1800 >/dev/null
docker network connect bridge "$conteneur"
docker exec "$conteneur" sh -c \
  "apt-get update -qq >/dev/null 2>&1 && apt-get install -y -qq libpq-dev >/dev/null 2>&1 && docker-php-ext-install -j4 pdo_pgsql >/dev/null 2>&1"

exec_app() {
  MSYS_NO_PATHCONV=1 docker exec -e DATABASE_HOST=db -e DATABASE_PORT=5432 -e DATABASE_NAME=modulasso -e DATABASE_USER=modulasso_app \
    -e DATABASE_PASSWORD_FILE=/run/secrets/db_app_password -e APP_SECRET_FILE=/run/secrets/app_secret -e APP_ENV=test \
    "$conteneur" "$@"
}
exec_owner() {
  MSYS_NO_PATHCONV=1 docker exec -e DATABASE_HOST=db -e DATABASE_PORT=5432 -e DATABASE_NAME=modulasso -e DATABASE_USER=modulasso_owner \
    -e DATABASE_PASSWORD_FILE=/run/secrets/db_owner_password -e APP_SECRET_FILE=/run/secrets/app_secret -e APP_ENV=test \
    "$conteneur" "$@"
}

echo "migration du schéma..."
exec_owner rm -rf var/cache
exec_owner php bin/console doctrine:migrations:migrate --no-interaction >/dev/null

echo "fixtures (utilisateurs, rôles, module, trois structures)..."
docker exec -e PGPASSWORD="$owner_pw" "$conteneur" sh -c \
  "apt-get install -y -qq postgresql-client >/dev/null 2>&1"
# Mot de passe "Secret123!" (bcrypt) pour les trois utilisateurs. c1 (dirigeant) est membre de
# a001 (module actif) et b001 (module inactif), mais pas de c001 : sert à tester le refus "pas
# membre". c2 (bénévole, pas de droit de modification) est membre de a001 uniquement : sert à
# tester le refus "droit insuffisant" sur /membres et /structure. c3 n'est membre de rien :
# dédié au test de suppression RGPD (un utilisateur qu'aucun autre test ne réutilise après).
docker exec -i -e PGPASSWORD="$owner_pw" "$conteneur" psql -q -h db -U modulasso_owner -d modulasso -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO utilisateur (id, email, mot_de_passe_hash) VALUES
  ('00000000-0000-0000-0000-0000000000c1', 'test@alveo.local',
   '$2y$12$MkBq2oYOK.Re16cINEuSXebfbxAYKFWST3GTTCZOs6G2PEP4iFkti'),
  ('00000000-0000-0000-0000-0000000000c2', 'benevole@alveo.local',
   '$2y$12$MkBq2oYOK.Re16cINEuSXebfbxAYKFWST3GTTCZOs6G2PEP4iFkti'),
  ('00000000-0000-0000-0000-0000000000c3', 'a-supprimer@alveo.local',
   '$2y$12$MkBq2oYOK.Re16cINEuSXebfbxAYKFWST3GTTCZOs6G2PEP4iFkti');
-- role et module viennent déjà du catalogue (14_catalogue.sql), avec leurs propres id :
-- on les retrouve par code plutôt que d'en réinsérer (collision sur la contrainte "code").
INSERT INTO structure (id, nom, type, statut) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'Structure module actif', 'association', 'active'),
  ('00000000-0000-0000-0000-00000000b001', 'Structure module inactif', 'association', 'active'),
  ('00000000-0000-0000-0000-00000000c001', 'Structure sans adhesion', 'association', 'active');
-- planning actif sur a001 et b001 (deux structures actives pour tester l'isolation entre
-- elles) ; messagerie reste actif seulement sur a001, inactif sur b001.
INSERT INTO structure_module (structure_id, module_id, actif)
  SELECT '00000000-0000-0000-0000-00000000a001'::uuid, id, true FROM module WHERE code = 'messagerie'
  UNION ALL SELECT '00000000-0000-0000-0000-00000000b001'::uuid, id, false FROM module WHERE code = 'messagerie'
  UNION ALL SELECT '00000000-0000-0000-0000-00000000a001'::uuid, id, true FROM module WHERE code = 'planning'
  UNION ALL SELECT '00000000-0000-0000-0000-00000000b001'::uuid, id, true FROM module WHERE code = 'planning'
  UNION ALL SELECT '00000000-0000-0000-0000-00000000a001'::uuid, id, true FROM module WHERE code = 'stock'
  UNION ALL SELECT '00000000-0000-0000-0000-00000000b001'::uuid, id, true FROM module WHERE code = 'stock';
INSERT INTO membre (id, structure_id, utilisateur_id, role_id)
  SELECT '00000000-0000-0000-0000-0000000000d1'::uuid, '00000000-0000-0000-0000-00000000a001'::uuid,
         '00000000-0000-0000-0000-0000000000c1'::uuid, id FROM role WHERE code = 'dirigeant'
  UNION ALL SELECT '00000000-0000-0000-0000-0000000000d2'::uuid, '00000000-0000-0000-0000-00000000b001'::uuid,
         '00000000-0000-0000-0000-0000000000c1'::uuid, id FROM role WHERE code = 'dirigeant'
  UNION ALL SELECT '00000000-0000-0000-0000-0000000000d3'::uuid, '00000000-0000-0000-0000-00000000a001'::uuid,
         '00000000-0000-0000-0000-0000000000c2'::uuid, id FROM role WHERE code = 'benevole';
SQL

echo "exécution des tests..."
exec_app rm -rf var/cache
exec_app php bin/phpunit tests/Integration --exclude-group owner

echo "exécution des tests qui ont besoin de modulasso_owner (journal)..."
exec_owner rm -rf var/cache
exec_owner php bin/phpunit --group owner
