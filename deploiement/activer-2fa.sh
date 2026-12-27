#!/usr/bin/env bash
# Active le code à 6 chiffres (Microsoft Authenticator) sur la connexion admin : ajoute une clé secrète à .env
# et l'affiche, pour la saisir dans l'application. Lancer ensuite update-portfolio.
# Téléphone perdu : supprimer la ligne ADMIN_TOTP_SECRET de .env, puis relancer update-portfolio.
set -euo pipefail

cd "$(dirname "$0")"

if grep -q '^ADMIN_TOTP_SECRET=.' .env; then
  echo "Déjà activé. Pour changer de clé : supprimer la ligne ADMIN_TOTP_SECRET de $(pwd)/.env, puis relancer." >&2
  exit 1
fi

cle="$(head -c 20 /dev/urandom | base32)"
printf '\nADMIN_TOTP_SECRET=%s\n' "$cle" >> .env

echo
echo "Dans Microsoft Authenticator : + > Autre compte > saisir le code manuellement."
echo "  Nom du compte : Portfolio"
echo "  Clé secrète   : $cle"
echo
echo "Ne partage pas cette clé. Ensuite : update-portfolio"
