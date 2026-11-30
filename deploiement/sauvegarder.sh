#!/usr/bin/env bash
# Sauvegarde la base (pg_dump compressé) et les fichiers téléversés (archive du volume prl-folio_fichiers)
# dans /opt/prl-folio/sauvegardes, puis supprime ce qui a plus de 14 jours.
# Lancé par mettre-a-jour.sh avant chaque mise à jour, et chaque nuit par cron (voir le guide).
# Lecture seule sur les conteneurs : rien n'est arrêté.
set -euo pipefail
umask 077   # les sauvegardes contiennent les messages reçus et le compte admin : lisibles par leur seul propriétaire

dossier=/opt/prl-folio/sauvegardes
mkdir -p "$dossier"
horodatage="$(date +%Y-%m-%d_%H%M%S)"
base="$dossier/base-$horodatage.sql.gz"
fichiers="$dossier/fichiers-$horodatage.tar.gz"
# Écriture dans des .tmp renommés à la fin : une sauvegarde ratée ne laisse jamais un fichier tronqué d'apparence valide.
trap 'rm -f "$base.tmp" "$fichiers.tmp"' EXIT

# --clean --if-exists : le fichier recrée tout à la restauration (voir restaurer.sh).
docker exec prl-folio-db-1 pg_dump -U prl_folio -d prl_folio --clean --if-exists | gzip > "$base.tmp"
# Image postgres déjà présente sur le serveur : pas de téléchargement pour lire le volume.
docker run --rm -v prl-folio_fichiers:/f:ro postgres:17-alpine tar -czf - -C /f . > "$fichiers.tmp"
mv "$base.tmp" "$base"
mv "$fichiers.tmp" "$fichiers"

find "$dossier" -maxdepth 1 -type f \( -name 'base-*.sql.gz' -o -name 'fichiers-*.tar.gz' \) -mtime +13 -delete
echo "Sauvegarde : $base et $fichiers"
