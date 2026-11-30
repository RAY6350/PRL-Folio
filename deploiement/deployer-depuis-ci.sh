#!/usr/bin/env bash
# Seule commande que la clé de déploiement de la CI peut lancer sur le VPS (authorized_keys : restrict,command="…").
# La CI envoie uniquement le sha du commit ; ssh le place dans SSH_ORIGINAL_COMMAND.
# Tout ce qui n'est pas exactement 40 caractères hexadécimaux en minuscules est refusé.
set -euo pipefail

motif='^[0-9a-f]{40}$'
if [[ ! "${SSH_ORIGINAL_COMMAND:-}" =~ $motif ]]; then
  echo "Refusé : attendu le sha du commit (40 caractères hexadécimaux), reçu « ${SSH_ORIGINAL_COMMAND:-} »." >&2
  exit 1
fi

exec /opt/prl-folio/deploiement/mettre-a-jour.sh "$SSH_ORIGINAL_COMMAND"
