#!/bin/sh
# Certificat HTTPS (Let's Encrypt) pour l'ADRESSE IP du portfolio, sans nom de domaine.
# Un certificat sur IP ne dure qu'environ 6 jours : ce script l'obtient la première fois, puis le renouvelle ;
# à lancer deux fois par jour (voir le guide). Certbot ne renouvelle que quand c'est le moment, sinon il ne fait rien.
#
# Tout est rangé dans un dossier à part (portfolio-ip) du volume certbot de scout-card : le « certbot renew »
# hebdomadaire de scout-card ne le voit pas et ne peut pas le casser, et inversement.
#
# Usage :  ./certificat-ip.sh            obtient (première fois) ou renouvelle, puis recharge nginx
#          ./certificat-ip.sh --dry-run  essai sur l'environnement de test de Let's Encrypt : rien n'est enregistré
#
# Lit DOMAINE_PORTFOLIO (l'IP) et ADMIN_EMAIL dans deploiement/.env. Nécessite le bloc nginx « 80 » en place
# (scout-nginx-portfolio-ip.conf.exemple) : Let's Encrypt vérifie l'IP en visitant http://<IP>/.well-known/acme-challenge/.
set -eu
cd "$(dirname "$0")"

IP=$(sed -n 's/^DOMAINE_PORTFOLIO=//p' .env)
EMAIL=$(sed -n 's/^ADMIN_EMAIL=//p' .env)
case "$IP" in
  ''|*[!0-9.]*) echo "DOMAINE_PORTFOLIO doit contenir l'adresse IP (chiffres et points) dans .env" >&2; exit 1 ;;
esac
[ -n "$EMAIL" ] || { echo "ADMIN_EMAIL manque dans .env" >&2; exit 1; }

NGINX=scout-card-nginx-1
CONF=/etc/letsencrypt/portfolio-ip
VOLUME_CONF=scout-card_certbot-conf
VOLUME_WWW=scout-card_certbot-www
IMAGE=certbot/certbot:latest

certbot() {
  docker run --rm -v "$VOLUME_CONF":/etc/letsencrypt -v "$VOLUME_WWW":/var/www/certbot "$IMAGE" "$@" \
    --config-dir "$CONF" --work-dir "$CONF/work" --logs-dir "$CONF/logs" --non-interactive
}

demander() {
  certbot certonly --webroot -w /var/www/certbot --ip-address "$IP" --preferred-profile shortlived \
    --email "$EMAIL" --agree-tos --no-eff-email "$@"
}

if [ "${1:-}" = "--dry-run" ]; then
  demander --dry-run
  echo "Essai réussi : Let's Encrypt a bien vérifié l'adresse $IP (rien n'a été enregistré)."
  exit 0
fi

# Le certificat existe-t-il déjà ? (lecture seule du volume)
if docker run --rm -v "$VOLUME_CONF":/c:ro --entrypoint test "$IMAGE" -d "/c/portfolio-ip/live/$IP"; then
  certbot renew
else
  demander
fi

# Rechargement « doux » : personne n'est déconnecté. Sans effet tant que le bloc 443 n'est pas ajouté.
docker exec "$NGINX" nginx -s reload
echo "$(date '+%Y-%m-%d %H:%M') certificat de l'adresse $IP vérifié"
