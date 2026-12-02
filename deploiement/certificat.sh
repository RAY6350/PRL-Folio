#!/bin/sh
# Certificat HTTPS (Let's Encrypt) du portfolio, pour un NOM (nom de domaine, ou nom fourni par l'hébergeur)
# ou pour une ADRESSE IP (sans nom). Lit l'adresse dans DOMAINE_PORTFOLIO (deploiement/.env).
#
# Obtient le certificat la première fois, puis le renouvelle ; à lancer deux fois par jour (voir le guide).
# Certbot ne renouvelle que quand c'est le moment, sinon il ne fait rien :
#   - nom : certificat de 90 jours, renouvelé quand il lui reste moins de 30 jours ;
#   - IP  : certificat de ~6 jours (obligatoirement « shortlived »), renouvelé en cours de route.
#
# Tout est rangé dans un dossier à part (portfolio) du volume certbot de scout-card : le « certbot renew »
# hebdomadaire de scout-card ne le voit pas et ne peut pas le casser, et inversement.
#
# Usage :  ./certificat.sh            obtient (première fois) ou renouvelle, puis recharge nginx
#          ./certificat.sh --dry-run  essai sur l'environnement de test de Let's Encrypt : rien n'est enregistré
#
# Nécessite le bloc nginx « 80 » en place (scout-nginx-portfolio.conf.exemple) : Let's Encrypt vérifie l'adresse en
# visitant http://<adresse>/.well-known/acme-challenge/. Lit aussi ADMIN_EMAIL (contact Let's Encrypt).
set -eu
cd "$(dirname "$0")"

ADRESSE=$(sed -n 's/^DOMAINE_PORTFOLIO=//p' .env)
EMAIL=$(sed -n 's/^ADMIN_EMAIL=//p' .env)
case "$ADRESSE" in
  ''|*[!0-9A-Za-z.-]*) echo "DOMAINE_PORTFOLIO doit contenir un nom ou une adresse IP (lettres, chiffres, points, tirets) dans .env" >&2; exit 1 ;;
esac
[ -n "$EMAIL" ] || { echo "ADMIN_EMAIL manque dans .env" >&2; exit 1; }

# Valeurs validées ci-dessus (aucun espace ni caractère spécial) : pas de guillemets autour, voulu.
case "$ADRESSE" in
  *[!0-9.]*) IDENTITE="-d $ADRESSE"; PROFIL="" ;;
  *)         IDENTITE="--ip-address $ADRESSE"; PROFIL="--preferred-profile shortlived" ;;
esac

NGINX=scout-card-nginx-1
CONF=/etc/letsencrypt/portfolio
VOLUME_CONF=scout-card_certbot-conf
VOLUME_WWW=scout-card_certbot-www
IMAGE=certbot/certbot:latest

certbot() {
  docker run --rm -v "$VOLUME_CONF":/etc/letsencrypt -v "$VOLUME_WWW":/var/www/certbot "$IMAGE" "$@" \
    --config-dir "$CONF" --work-dir "$CONF/work" --logs-dir "$CONF/logs" --non-interactive
}

demander() {
  # shellcheck disable=SC2086
  certbot certonly --webroot -w /var/www/certbot $IDENTITE $PROFIL --email "$EMAIL" --agree-tos --no-eff-email "$@"
}

if [ "${1:-}" = "--dry-run" ]; then
  demander --dry-run
  echo "Essai réussi : Let's Encrypt a bien vérifié l'adresse $ADRESSE (rien n'a été enregistré)."
  exit 0
fi

# Le certificat existe-t-il déjà ? (lecture seule du volume)
if docker run --rm -v "$VOLUME_CONF":/c:ro --entrypoint test "$IMAGE" -d "/c/portfolio/live/$ADRESSE"; then
  certbot renew
else
  demander
fi

# Rechargement « doux » : personne n'est déconnecté. Sans effet tant que le bloc 443 n'est pas ajouté.
docker exec "$NGINX" nginx -s reload
echo "$(date '+%Y-%m-%d %H:%M') certificat de l'adresse $ADRESSE vérifié"
