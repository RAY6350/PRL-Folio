# Déploiement du portfolio sur le VPS (à côté de scout-card et d'AGA)

Un seul environnement, la production, sur le même VPS que scout-card et AGA mais isolé d'eux :

| | Adresse | Branche git | Pile Docker |
|---|---|---|---|
| Production | https://DOMAINE_PORTFOLIO | `main` | `prl-folio` (un seul conteneur, `prl-folio-web-1`) |

À chaque fusion dans `main`, GitHub Actions lance les tests, construit l'image, la pousse sur GHCR (`ghcr.io/<proprietaire>/prl-folio:<sha>` et `:latest`), puis se connecte au VPS, où sa clé ne peut lancer que `deployer-depuis-ci.sh` (qui vérifie la référence de l'image puis lance `mettre-a-jour.sh`).
Le nginx de scout-card (ports 80/443) reçoit le trafic HTTPS et le transmet en HTTP au conteneur du portfolio ; rien d'autre ne change chez scout-card.

Dans ce guide, remplacer :
- `DOMAINE_PORTFOLIO` par le nom de domaine du portfolio ;
- `<IP du VPS>` par l'adresse du serveur (elle ne s'écrit jamais dans le dépôt, qui est public) ;
- `<proprietaire>` par le propriétaire du dépôt GitHub **en minuscules** (GHCR refuse les majuscules dans le nom d'une image) ;
- `<utilisateur de déploiement>` par l'utilisateur du VPS qui lance les mises à jour (voir l'étape 6 : de préférence un utilisateur dédié) ;
- `<dossier de scout-card>` par le dossier où scout-card est installé sur le VPS (celui qui contient `nginx/default.conf`). Pour la suite : `SCOUT=<dossier de scout-card>`.

**Règles de prudence sur ce serveur**
- Ne jamais redémarrer le serveur ni arrêter les conteneurs `scout-card-*` ou `agaplus-*` sans prévenir leurs utilisateurs.
- Toujours passer `-p prl-folio` aux commandes `docker compose` du portfolio, et ne jamais faire de `docker compose down` : on remplace le conteneur avec `up -d`, rien d'autre.
- Avant toute modification du nginx de scout-card : sauvegarde du fichier, puis `nginx -t`, puis `nginx -s reload` (le rechargement ne coupe personne).
- Ne jamais mettre un mot de passe, une clé, un jeton ou l'adresse du serveur dans git.

## 1. DNS (chez le fournisseur du domaine)
Enregistrements A vers `<IP du VPS>` (« DNS only », sans proxy) : `DOMAINE_PORTFOLIO` et `www.DOMAINE_PORTFOLIO`.
Contrôle : `getent hosts DOMAINE_PORTFOLIO www.DOMAINE_PORTFOLIO`

## 2. Récupérer les fichiers de déploiement sur le VPS
Le dépôt est public : pas besoin de clé pour le cloner. `/opt` appartient à root : on clone avec `sudo`, puis on donne le dossier à l'utilisateur de déploiement, pour qu'il puisse faire `git pull` lui-même (étape 7).
```bash
sudo git clone <URL du dépôt> /opt/prl-folio
sudo chown -R <utilisateur de déploiement>: /opt/prl-folio
ls -l /opt/prl-folio/deploiement
```
`deployer-depuis-ci.sh` et `mettre-a-jour.sh` doivent apparaître exécutables (`-rwxr-xr-x`) : git garde ce droit.
Le VPS n'a besoin que du dossier `deploiement/` : le site lui-même arrive tout construit dans l'image.

## 3. Route HTTP et certificat
1. Préparer le fichier avec le vrai domaine :
```bash
sed 's/DOMAINE_PORTFOLIO/mon-domaine.com/g' /opt/prl-folio/deploiement/scout-nginx-portfolio.conf.exemple > /tmp/portfolio.conf
```
2. Sauvegarder : `cp "$SCOUT/nginx/default.conf" "$SCOUT/nginx/default.conf.avant-portfolio"`
3. Ajouter à la fin de `default.conf` le **bloc 80** seulement (avec `>>`, sans éditeur qui remplace le fichier : le fichier est monté dans le conteneur) :
```bash
awk '/^# ---- Blocs 443/{exit} {print}' /tmp/portfolio.conf >> "$SCOUT/nginx/default.conf"
```
4. `docker exec scout-card-nginx-1 nginx -t` puis `docker exec scout-card-nginx-1 nginx -s reload`
5. Les deux noms DOIVENT déjà répondre vers le VPS (`getent hosts DOMAINE_PORTFOLIO www.DOMAINE_PORTFOLIO`), sinon Let's Encrypt refuse et bloque temporairement après plusieurs échecs. Obtenir le certificat avec le service certbot de scout-card (il crée un certificat séparé `DOMAINE_PORTFOLIO`, sans toucher à ceux de scout-card et d'AGA) :
```bash
cd "$SCOUT"
docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d DOMAINE_PORTFOLIO -d www.DOMAINE_PORTFOLIO --email <ton e-mail> --agree-tos --no-eff-email
```
Le renouvellement est automatique : le `renew-cert.sh` de scout-card (cron du lundi) renouvelle tous les certificats de ce volume, le nôtre compris.
6. Ajouter les **blocs 443**, puis de nouveau `nginx -t` et `nginx -s reload` :
```bash
awk '/^# ---- Blocs 443/{p=1} p' /tmp/portfolio.conf >> "$SCOUT/nginx/default.conf"
docker exec scout-card-nginx-1 nginx -t && docker exec scout-card-nginx-1 nginx -s reload
```
Tant que le conteneur du portfolio n'est pas lancé, le site répond « 502 » : c'est normal, et scout-card n'est pas gêné (le nom `prl-folio-web` n'est résolu qu'à la visite).

## 4. Accès du VPS à l'image sur GHCR
L'image est poussée sur GHCR par la CI. Une image GHCR est **privée** au départ ; deux possibilités :
- **La rendre publique** (le plus simple, le code est déjà public) : sur GitHub, profil > Packages > `prl-folio` > Package settings > Change visibility > Public. Plus aucune connexion n'est nécessaire sur le VPS. Attention : GitHub ne permet pas de remettre un paquet public en privé.
- **La garder privée** : créer sur GitHub un jeton (Settings > Developer settings > Personal access tokens > Tokens (classic)) avec **uniquement** le droit `read:packages`, puis sur le VPS, une seule fois :
```bash
docker login ghcr.io -u <utilisateur GitHub> --password-stdin
```
coller le jeton puis Ctrl+D. Docker le garde dans `~/.docker/config.json` de l'utilisateur qui lance le déploiement. Le jeton ne s'écrit jamais dans git ni dans les secrets GitHub (la CI n'en a pas besoin pour le VPS).

## 5. Premier lancement
Il faut qu'une image existe : pousser une première fois sur `main` (ou lancer à la main le workflow de déploiement) et attendre la fin du job qui construit l'image.
En tant que `<utilisateur de déploiement>`, et `<proprietaire>` en minuscules :
```bash
cd /opt/prl-folio/deploiement
IMAGE=ghcr.io/<proprietaire>/prl-folio:latest ./mettre-a-jour.sh
```
Ouvrir https://DOMAINE_PORTFOLIO, puis une adresse inconnue (ex. https://DOMAINE_PORTFOLIO/projets/nimporte-quoi) : la page « introuvable » doit s'afficher.

## 6. Déploiement automatique depuis GitHub Actions
Sur GitHub : dépôt > Settings > Secrets and variables > Actions.

**Secrets** (onglet *Secrets*) :

| Nom | Contenu |
|---|---|
| `VPS_HOTE` | L'adresse du serveur, `<IP du VPS>` (ou un nom qui pointe dessus). |
| `VPS_UTILISATEUR` | L'utilisateur SSH qui lance le déploiement (`<utilisateur de déploiement>`). Il doit pouvoir utiliser Docker (groupe `docker`) et, si l'image est privée, avoir fait le `docker login` de l'étape 4. |
| `VPS_CLE_SSH` | La clé **privée** d'une paire réservée au déploiement (voir ci-dessous). |
| `VPS_EMPREINTE_HOTE` | La ligne `known_hosts` du serveur, pour que la CI vérifie qu'elle parle bien au VPS (jamais `StrictHostKeyChecking=no`). |

**Variable** (onglet *Variables*) : `DEPLOIEMENT_ACTIF` = `true`. Sans elle (ou avec une autre valeur), la CI construit et pousse l'image mais ne touche pas au VPS : ne la mettre qu'une fois les étapes 1 à 5 terminées **et** la clé limitée ci-dessous en place. Seule la branche `main` publie l'image et déploie (un lancement manuel depuis une autre branche ne fait que les tests).

Créer la paire de clés (sur le PC, une seule fois) :
```bash
ssh-keygen -t ed25519 -C "deploiement prl-folio" -N "" -f prl-folio-deploiement
```
- **Utilisateur dédié recommandé** : le VPS est partagé avec scout-card et AGA. Créer un utilisateur réservé au portfolio (ex. `sudo adduser --disabled-password prl-deploiement`, puis `sudo usermod -aG docker prl-deploiement`) plutôt que d'utiliser un compte personnel ou root. Le groupe `docker` reste un droit fort : d'où la clé limitée ci-dessous.
- **Clé limitée à une seule commande** : ajouter à la fin de `~/.ssh/authorized_keys` de cet utilisateur une ligne qui commence par les options, suivies du contenu de `prl-folio-deploiement.pub` :
```
restrict,command="/opt/prl-folio/deploiement/deployer-depuis-ci.sh" ssh-ed25519 AAAA… deploiement prl-folio
```
  Avec cette ligne, la clé ne peut ni ouvrir de shell, ni rediriger de port : quoi que la connexion demande, le VPS lance `deployer-depuis-ci.sh`, qui n'accepte qu'une référence `ghcr.io/<proprietaire>/prl-folio:<sha de 40 caractères>` (sinon refus) et la passe à `mettre-a-jour.sh`. Faire ceci **avant** de mettre `DEPLOIEMENT_ACTIF` à `true`.
  Test depuis le PC : `ssh -i prl-folio-deploiement <utilisateur de déploiement>@<IP du VPS> ls` doit répondre « Refusé : … ».
- Copier tout le contenu de `prl-folio-deploiement` (la clé privée) dans le secret `VPS_CLE_SSH`, puis supprimer ce fichier du PC. Il ne doit jamais entrer dans le dépôt.

Obtenir la ligne `known_hosts`, en interrogeant le serveur avec **exactement** la valeur mise dans `VPS_HOTE` (la même IP, ou le même nom) : ssh compare ce nom à celui de la ligne, et refuse la connexion s'ils diffèrent.
```bash
ssh-keyscan -t ed25519 <valeur de VPS_HOTE>
```
Vérifier qu'elle correspond bien au serveur : son empreinte (`ssh-keyscan -t ed25519 <valeur de VPS_HOTE> | ssh-keygen -lf -`) doit être la même que celle affichée sur le VPS par `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`. Copier la ligne entière dans `VPS_EMPREINTE_HOTE`.

## Attention : le fichier `default.conf` de scout-card est suivi par git chez eux
Après notre ajout, `git status` dans le dossier de scout-card montre ce fichier modifié. Avant de lancer le `update.sh` de scout-card (qui peut faire un `git pull`), vérifier `git status` : si le fichier est signalé, le garder avec `git stash` puis `git stash pop`, ou refaire notre ajout (étape 3).

## 7. Mises à jour courantes
- Fusionner dans `main` : la CI teste, construit l'image et la met en ligne toute seule.
- Commandes à la main : en tant que `<utilisateur de déploiement>`, avec `<proprietaire>` en minuscules.
- À la main (ou si la CI ne peut pas joindre le VPS) : `cd /opt/prl-folio/deploiement && IMAGE=ghcr.io/<proprietaire>/prl-folio:<sha> ./mettre-a-jour.sh`
- Retour arrière : la même commande avec le sha d'une version précédente (liste des images : GitHub > Packages > `prl-folio`).
- Si `docker-compose.yml`, `mettre-a-jour.sh` ou `deployer-depuis-ci.sh` changent dans le dépôt : `git -C /opt/prl-folio pull` (en tant que `<utilisateur de déploiement>`, propriétaire du dossier) avant la mise à jour.
- État et journaux : `docker ps --filter name=prl-folio-web` et `docker logs --tail 50 prl-folio-web-1` (les commandes `docker compose` du portfolio demandent la variable `IMAGE` : passer plutôt par `mettre-a-jour.sh`).
