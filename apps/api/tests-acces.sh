#!/bin/sh
# Teste ContexteStructureListener et RequiresModuleListener sur un vrai PostgreSQL
# (pas de mock, pas de SQLite). À lancer tant qu'il n'y a pas de Dockerfile pour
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
docker run --rm -d --name "$conteneur" --network modulasso_interne \
  -v "$racine/apps/api:/app" \
  -v "$racine/infra/secrets:/run/secrets:ro" \
  -w /app php:8.4-cli-bookworm sleep 1800 >/dev/null
docker network connect bridge "$conteneur"
docker exec "$conteneur" sh -c \
  "apt-get update -qq >/dev/null 2>&1 && apt-get install -y -qq libpq-dev >/dev/null 2>&1 && docker-php-ext-install -j4 pdo_pgsql >/dev/null 2>&1"

exec_app() {
  docker exec -e DATABASE_HOST=db -e DATABASE_PORT=5432 -e DATABASE_NAME=modulasso -e DATABASE_USER=modulasso_app \
    -e DATABASE_PASSWORD_FILE=/run/secrets/db_app_password -e APP_SECRET_FILE=/run/secrets/app_secret -e APP_ENV=test \
    "$conteneur" "$@"
}
exec_owner() {
  docker exec -e DATABASE_HOST=db -e DATABASE_PORT=5432 -e DATABASE_NAME=modulasso -e DATABASE_USER=modulasso_owner \
    -e DATABASE_PASSWORD_FILE=/run/secrets/db_owner_password -e APP_SECRET_FILE=/run/secrets/app_secret -e APP_ENV=test \
    "$conteneur" "$@"
}

echo "migration du schéma..."
exec_owner rm -rf var/cache
exec_owner php bin/console doctrine:migrations:migrate --no-interaction >/dev/null

echo "fixtures (rôle, module, deux structures)..."
docker exec -e PGPASSWORD="$owner_pw" "$conteneur" sh -c \
  "apt-get install -y -qq postgresql-client >/dev/null 2>&1"
docker exec -i -e PGPASSWORD="$owner_pw" "$conteneur" psql -q -h db -U modulasso_owner -d modulasso -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO role (id, code, libelle) VALUES ('00000000-0000-0000-0000-000000000001', 'dirigeant', 'Dirigeant');
INSERT INTO module (id, code, nom, version) VALUES ('00000000-0000-0000-0000-0000000000a1', 'messagerie', 'Messagerie', '1.0');
INSERT INTO structure (id, nom, type, statut) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'Structure module actif', 'association', 'active'),
  ('00000000-0000-0000-0000-00000000b001', 'Structure module inactif', 'association', 'active');
INSERT INTO structure_module (structure_id, module_id, actif) VALUES
  ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-0000000000a1', true),
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-0000000000a1', false);
SQL

echo "exécution des tests..."
exec_app rm -rf var/cache
exec_app php bin/phpunit tests/Integration
