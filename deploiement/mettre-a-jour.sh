#!/usr/bin/env bash
# Met le portfolio en ligne dans la version demandée : télécharge l'image, puis remplace le seul conteneur du portfolio.
# Usage (depuis /opt/prl-folio/deploiement) :
#   IMAGE=ghcr.io/<proprietaire>/prl-folio:<sha> ./mettre-a-jour.sh
#   ou : ./mettre-a-jour.sh ghcr.io/<proprietaire>/prl-folio:<sha>
# Retour arrière : relancer avec le sha d'une version précédente.
# N'agit que sur le projet compose « prl-folio » : jamais d'arrêt global, aucun autre site du serveur n'est touché.
set -euo pipefail

export IMAGE="${1:-${IMAGE:-}}"
[[ -n "$IMAGE" ]] || { echo "Usage : IMAGE=ghcr.io/<proprietaire>/prl-folio:<sha> $0  (ou l'image en argument)"; exit 1; }

cd "$(dirname "$0")"

echo "== Image : $IMAGE =="
docker compose -p prl-folio pull
docker compose -p prl-folio up -d
docker compose -p prl-folio ps
