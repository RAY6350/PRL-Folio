#!/usr/bin/env bash
# Seule commande que la clé de déploiement de la CI peut lancer sur le VPS (authorized_keys : restrict,command="…").
# La CI envoie uniquement la référence de l'image ; ssh la place dans SSH_ORIGINAL_COMMAND.
# Tout ce qui n'est pas exactement ghcr.io/<proprietaire>/prl-folio:<sha de 40 caractères> est refusé.
set -euo pipefail

motif='^ghcr\.io/[a-z0-9-]+/prl-folio:[0-9a-f]{40}$'
if [[ ! "${SSH_ORIGINAL_COMMAND:-}" =~ $motif ]]; then
  echo "Refusé : attendu ghcr.io/<proprietaire>/prl-folio:<sha>, reçu « ${SSH_ORIGINAL_COMMAND:-} »." >&2
  exit 1
fi

IMAGE="$SSH_ORIGINAL_COMMAND" exec /opt/prl-folio/deploiement/mettre-a-jour.sh
