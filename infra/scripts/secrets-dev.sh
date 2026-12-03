#!/bin/sh
set -eu

dossier="$(dirname "$0")/../secrets"
chmod 700 "$dossier"

for nom in db_superuser_password db_owner_password db_app_password db_stats_password rabbitmq_password app_secret; do
  fichier="$dossier/$nom"
  [ -e "$fichier" ] && continue
  head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$fichier"
  chmod 644 "$fichier"
  echo "créé : $nom"
done

# Google et Apple : fichiers vides = connexion dÃ©sactivÃ©e. Y coller le secret du client Google
# et la clÃ© .p8 d'Apple pour l'activer.
for nom in google_client_secret apple_private_key; do
  fichier="$dossier/$nom"
  [ -e "$fichier" ] && continue
  : > "$fichier"
  chmod 644 "$fichier"
  echo "crÃ©Ã© (vide) : $nom"
done
