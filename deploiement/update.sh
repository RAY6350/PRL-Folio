#!/usr/bin/env bash
# Met le portfolio à jour avec la DERNIÈRE version de la branche main, sans numéro à taper :
# récupère les fichiers du dépôt (git pull), puis lance mettre-a-jour.sh avec le sha du dernier commit.
# Usage (en tant que prl-deploiement) : /opt/prl-folio/deploiement/update.sh
#
# À lancer quand le workflow « Déploiement » du dernier commit est terminé et vert sur GitHub (onglet Actions) :
# c'est lui qui construit les images. Si elles n'existent pas encore, le téléchargement échoue et RIEN n'est
# remplacé (mettre-a-jour.sh s'arrête avant de toucher aux conteneurs) : on peut simplement réessayer plus tard.
set -euo pipefail

cd "$(dirname "$0")/.."
git pull --ff-only
sha="$(git rev-parse HEAD)"
echo "== Dernière version : $sha =="
exec deploiement/mettre-a-jour.sh "$sha"
