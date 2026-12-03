#!/bin/sh
# Preuve qu'une structure ne lit rien d'une autre, sur un vrai PostgreSQL (pas de mock).
# À lancer tant que le squelette Symfony n'existe pas (apps/api/migrations/schema/*.sql seul).
# Usage : depuis la racine du dépôt, avec le compose de dev déjà lancé (db + rabbitmq) :
#   sh apps/api/migrations/test-isolation.sh
set -eu

racine="$(cd "$(dirname "$0")/../../.." && pwd)"
compose="docker compose -f $racine/infra/compose.yml -f $racine/infra/compose.dev.yml"
owner_pw="$(cat "$racine/infra/secrets/db_owner_password")"
app_pw="$(cat "$racine/infra/secrets/db_app_password")"

echo "démarrage de la base de test..."
$compose up -d --wait db >/dev/null

nettoyer() {
  $compose down -v >/dev/null 2>&1 || true
}
trap nettoyer EXIT

cat "$racine"/apps/api/migrations/schema/*.sql \
  | $compose exec -T -e PGPASSWORD="$owner_pw" db \
    psql -q -U modulasso_owner -d modulasso --single-transaction -v ON_ERROR_STOP=1

$compose exec -T -e PGPASSWORD="$owner_pw" db psql -q -U modulasso_owner -d modulasso -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO role (id, code, libelle) VALUES ('00000000-0000-0000-0000-000000000001', 'dirigeant', 'Dirigeant');
INSERT INTO utilisateur (id, email) VALUES
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');
INSERT INTO structure (id, nom, type, statut) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'Structure A', 'association', 'active'),
  ('00000000-0000-0000-0000-00000000b001', 'Structure B', 'association', 'active');
INSERT INTO membre (id, structure_id, utilisateur_id, role_id) VALUES
  ('00000000-0000-0000-0000-00000000a002', '00000000-0000-0000-0000-00000000a001',
   '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-00000000b002', '00000000-0000-0000-0000-00000000b001',
   '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000001');
SQL

sortie=$($compose exec -T -e PGPASSWORD="$app_pw" db psql -At -U modulasso_app -d modulasso -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SET LOCAL app.structure_id = '00000000-0000-0000-0000-00000000a001';
SELECT 'A' || count(*) FROM membre WHERE id = '00000000-0000-0000-0000-00000000b002';
SELECT 'A_voit_la_sienne' || count(*) FROM membre WHERE id = '00000000-0000-0000-0000-00000000a002';
ROLLBACK;
BEGIN;
SET LOCAL app.structure_id = '00000000-0000-0000-0000-00000000b001';
SELECT 'B' || count(*) FROM membre WHERE id = '00000000-0000-0000-0000-00000000a002';
ROLLBACK;
BEGIN;
SELECT 'sans_contexte' || count(*) FROM membre;
ROLLBACK;
SQL
)

echo "$sortie"

echo "$sortie" | grep -qx 'A0' || { echo "ÉCHEC : la structure A voit une ligne de la structure B"; exit 1; }
echo "$sortie" | grep -qx 'A_voit_la_sienne1' || { echo "ÉCHEC : la structure A ne voit pas son propre membre"; exit 1; }
echo "$sortie" | grep -qx 'B0' || { echo "ÉCHEC : la structure B voit une ligne de la structure A"; exit 1; }
echo "$sortie" | grep -qx 'sans_contexte0' || { echo "ÉCHEC : sans contexte de structure, une ligne est visible"; exit 1; }

echo "OK : isolation entre structures vérifiée sur un vrai PostgreSQL"
