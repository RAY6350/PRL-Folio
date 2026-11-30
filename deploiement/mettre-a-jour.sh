#!/usr/bin/env bash
# Met le portfolio en ligne dans la version demandée (le sha du commit, construit et poussé par la CI) :
# sauvegarde la base et les fichiers si la base tourne, télécharge les deux images, remplace les conteneurs
# et attend qu'ils soient en bonne santé.
# Usage (depuis n'importe où) : ./mettre-a-jour.sh <sha de 40 caractères>
# Retour arrière : relancer avec le sha d'une version précédente.
# N'agit que sur le projet compose « prl-folio » : jamais de `down`, aucun autre site du serveur n'est touché.
set -euo pipefail

sha="${1:-}"
if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Usage : $0 <sha du commit, 40 caractères hexadécimaux en minuscules>" >&2
  exit 1
fi

cd "$(dirname "$0")"

# Lecture d'une seule ligne de .env, sans l'exécuter (pas de `source`).
proprietaire="$(grep -E '^GHCR_PROPRIETAIRE=' .env | tail -n 1 | cut -d= -f2-)" || true
if [[ ! "$proprietaire" =~ ^[a-z0-9-]+$ ]]; then
  echo "GHCR_PROPRIETAIRE absent ou invalide dans $(pwd)/.env (minuscules, chiffres et tirets)." >&2
  exit 1
fi

export IMAGE_WEB="ghcr.io/$proprietaire/prl-folio-web:$sha"
export IMAGE_API="ghcr.io/$proprietaire/prl-folio-api:$sha"
echo "== Images : $IMAGE_WEB et $IMAGE_API =="

if [[ "$(docker inspect -f '{{.State.Running}}' prl-folio-db 2>/dev/null)" == "true" ]]; then
  ./sauvegarder.sh
fi

docker compose -p prl-folio pull
# --wait : attend que les trois conteneurs soient « healthy » (sinon échec, et le job de la CI échoue aussi).
# --remove-orphans : retire les anciens conteneurs du SEUL projet prl-folio qui n'ont plus de service
# (ex. « prl-folio-web-1 » de la v1, qui répondrait encore au nom prl-folio-web sur le réseau de scout-card).
if ! docker compose -p prl-folio up -d --wait --wait-timeout 180 --remove-orphans; then
  docker compose -p prl-folio ps
  echo "== Échec : dernières lignes du journal de l'API ==" >&2
  docker logs --tail 50 prl-folio-api >&2 || true
  exit 1
fi
docker compose -p prl-folio ps
