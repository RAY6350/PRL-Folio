#!/usr/bin/env bash
# Remet la base (et, si l'archive est donnée, les fichiers téléversés) dans l'état d'une sauvegarde de sauvegarder.sh.
# Usage : ./restaurer.sh /opt/prl-folio/sauvegardes/base-<date>.sql.gz [/opt/prl-folio/sauvegardes/fichiers-<date>.tar.gz]
# L'état actuel est d'abord sauvegardé ; l'API est arrêtée pendant la restauration puis relancée (le site public reste en ligne).
# N'arrête que le conteneur prl-folio-api-1 : aucun autre conteneur du serveur n'est touché.
set -euo pipefail

dump="${1:-}"
archive="${2:-}"
if [[ ! -f "$dump" || ( -n "$archive" && ! -f "$archive" ) ]]; then
  echo "Usage : $0 <base-….sql.gz> [fichiers-….tar.gz]  (fichiers existants)" >&2
  exit 1
fi
gzip -t "$dump"
[[ -z "$archive" ]] || gzip -t "$archive"

echo "REMPLACEMENT de la base${archive:+ et des fichiers} du portfolio par : $dump $archive"
read -r -p "Taper OUI pour continuer : " reponse
[[ "$reponse" == "OUI" ]] || { echo "Abandon."; exit 1; }

"$(dirname "$0")/sauvegarder.sh"

docker stop prl-folio-api-1
# Quoi qu'il arrive, l'API est relancée en sortant.
trap 'docker start prl-folio-api-1 >/dev/null && echo "API relancée."' EXIT

# Une seule transaction : en cas d'erreur, la base reste telle qu'avant.
gunzip -c "$dump" | docker exec -i prl-folio-db-1 psql -q -U prl_folio -d prl_folio -v ON_ERROR_STOP=1 --single-transaction
echo "Base restaurée."

if [[ -n "$archive" ]]; then
  # Vide le volume puis extrait l'archive ; les fichiers reprennent le propriétaire du dossier (l'utilisateur de l'API).
  docker run --rm -i -v prl-folio_fichiers:/f postgres:17-alpine \
    sh -c 'find /f -mindepth 1 -delete && tar -xzf - -C /f && chown -R "$(stat -c %u:%g /f)" /f' < "$archive"
  echo "Fichiers restaurés."
fi
