# Déploiement du portfolio sur le VPS (à côté de scout-card et d'AGA)

Un seul environnement, la production, sur le même VPS que scout-card et AGA mais isolé d'eux :

| | Adresse | Branche git | Pile Docker (projet `prl-folio`) |
|---|---|---|---|
| Production | https://DOMAINE_PORTFOLIO | `main` | `prl-folio-web` (front Node, rendu serveur), `prl-folio-api` (API Spring Boot), `prl-folio-db` (PostgreSQL 17) |

À chaque fusion dans `main`, GitHub Actions lance les tests, construit les deux images, les pousse sur GHCR (`ghcr.io/<proprietaire>/prl-folio-web` et `ghcr.io/<proprietaire>/prl-folio-api`, tags `<sha>` et `latest`), puis se connecte au VPS, où sa clé ne peut lancer que `deployer-depuis-ci.sh` : il vérifie que la CI n'a envoyé qu'un sha de commit, puis lance `mettre-a-jour.sh <sha>` (sauvegarde, téléchargement des images, remplacement des conteneurs, attente de leur bonne santé : si l'un d'eux ne démarre pas en 3 minutes, le déploiement échoue).

Le nginx de scout-card (ports 80/443) reçoit le trafic HTTPS : `/api/…` part vers l'API, tout le reste vers le front. La base n'est joignable que depuis l'API (réseau `interne`, sans accès à Internet). Aucun conteneur du portfolio n'ouvre de port sur le serveur.

Dans ce guide, remplacer :
- `DOMAINE_PORTFOLIO` par l'adresse du portfolio (un nom, ou une IP : voir l'étape 2) ;
- `<IP du VPS>` par l'adresse du serveur (elle ne s'écrit jamais dans le dépôt, qui est public) ;
- `<proprietaire>` par le propriétaire du dépôt GitHub **en minuscules** (GHCR refuse les majuscules dans le nom d'une image) ;
- `<ton compte>` par ton compte personnel sur le VPS (celui qui a `sudo`) ;
- `<dossier de scout-card>` par le dossier où scout-card est installé sur le VPS (celui qui contient `nginx/default.conf`). Pour la suite : `SCOUT=<dossier de scout-card>`.

L'utilisateur de déploiement s'appelle `prl-deploiement` (créé à l'étape 1). Toutes les commandes du portfolio se lancent **en tant que cet utilisateur** : depuis `<ton compte>`, `sudo -iu prl-deploiement`.

**Règles de prudence sur ce serveur**
- Ne jamais redémarrer le serveur ni arrêter les conteneurs `scout-card-*` ou `agaplus-*` sans prévenir leurs utilisateurs.
- Toujours passer `-p prl-folio` aux commandes `docker compose` du portfolio, et ne jamais faire de `docker compose down` (ni `rm`) : on remplace les conteneurs avec `up -d` (via `mettre-a-jour.sh`), rien d'autre. Un `down -v` effacerait la base et les fichiers.
- Avant toute modification du nginx de scout-card : sauvegarde du fichier, puis `nginx -t`, puis `nginx -s reload` (le rechargement ne coupe personne).
- Ne jamais mettre un mot de passe, une clé, un jeton ou l'adresse du serveur dans git. Les secrets du VPS vivent dans `/opt/prl-folio/deploiement/.env` (droits 600), ceux de la CI dans les secrets GitHub.

## 1. Utilisateur de déploiement (en tout premier)
Le VPS est partagé avec scout-card et AGA : le portfolio a son propre utilisateur, ni root ni un compte personnel. Il est créé avant tout le reste, puisque les étapes suivantes lui donnent le dossier, le `.env` et la clé de la CI.
```bash
sudo adduser --disabled-password --gecos "" prl-deploiement
sudo usermod -aG docker prl-deploiement
```
Pas de mot de passe : on y entre seulement par `sudo -iu prl-deploiement` depuis `<ton compte>`, et la CI seulement avec sa clé limitée (étape 10). Le groupe `docker` reste un droit fort : d'où cette clé limitée à une seule commande.

## 2. Adresse du site
Le site a besoin d'une **adresse**, qui est la valeur de `DOMAINE_PORTFOLIO` (étape 4) : sans `https://` ni `www`. Trois possibilités :
- **Un nom de domaine à toi** : chez le fournisseur du domaine, un enregistrement A vers `<IP du VPS>` (« DNS only », sans proxy). Contrôle : `getent hosts DOMAINE_PORTFOLIO`.
- **Le nom fourni par l'hébergeur** (gratuit, rien à configurer), par ex. Contabo : `vmi<numéro>.contaboserver.net` (le nom qui s'affiche dans l'invite du serveur, `root@vmi…`). Contrôle : `getent hosts vmi<numéro>.contaboserver.net` doit donner l'IP du VPS. Limites : le nom est lié à ce serveur, et le certificat est compté par Let's Encrypt pour tout `contaboserver.net` (plafond hebdomadaire partagé avec les autres clients : si la demande est refusée, réessayer quelques jours plus tard).
- **L'adresse IP seule** (sans nom) : Let's Encrypt délivre des certificats gratuits pour une adresse IP (depuis janvier 2026), mais de **6 jours seulement** : ils se renouvellent donc tous les jours, automatiquement, et exigent certbot **5.4 ou plus** (`docker run --rm certbot/certbot:latest --version`). Le cookie de l'administration exige HTTPS : il n'y a pas de variante « HTTP seul ».

## 3. Récupérer les fichiers de déploiement sur le VPS
Le dépôt est public : pas besoin de clé pour le cloner. `/opt` appartient à root : on clone avec `sudo`, puis on donne le dossier à `prl-deploiement`, pour qu'il puisse faire `git pull` et écrire ses sauvegardes lui-même.
```bash
sudo git clone <URL du dépôt> /opt/prl-folio
sudo chown -R prl-deploiement: /opt/prl-folio
ls -l /opt/prl-folio/deploiement
```
`deployer-depuis-ci.sh`, `mettre-a-jour.sh`, `sauvegarder.sh` et `restaurer.sh` doivent apparaître exécutables (`-rwxr-xr-x`) : git garde ce droit.
Le VPS n'a besoin que du dossier `deploiement/` : le site et l'API arrivent tout construits dans les images.

## 4. Fichier `.env` (secrets du VPS)
En tant que `prl-deploiement` :
```bash
cd /opt/prl-folio/deploiement
cp env.exemple .env && chmod 600 .env
nano .env
```
Remplir chaque ligne (explications dans le fichier ; `DOMAINE_PORTFOLIO` : l'adresse de l'étape 2). Mots de passe : `openssl rand -hex 24` (pas de `$`, que docker compose interpréterait). `DB_PASSWORD` est fixé à la création de la base : le garder. `ADMIN_EMAIL` / `ADMIN_PASSWORD` servent à créer l'administrateur au premier démarrage de l'API.
`.env` est ignoré par git : un `git pull` ne le touche pas.

## 5. Route HTTP et certificat (nom ou IP)
Le fichier `scout-nginx-portfolio.conf.exemple` ajoute au nginx de scout-card :
- `/api/admin/fichiers` → API, avec des envois jusqu'à 6 Mo (images et CV : 5 Mo max côté API) ; partout ailleurs, 1 Mo ;
- `/api/` → API (`prl-folio-api:8080`), tout le reste → front (`prl-folio-web:4000`) ;
- la compression gzip (le serveur Node ne compresse pas) ;
- les en-têtes `Host`, `X-Forwarded-Proto` et `X-Forwarded-For`. **`X-Forwarded-For` est remplacé par l'adresse réelle du visiteur, jamais complété** : l'API lit sa première valeur pour bloquer la connexion admin après 5 échecs et pour limiter le formulaire de contact. Si nginx ajoutait à ce qu'envoie le client (`$proxy_add_x_forwarded_for`), un visiteur pourrait choisir cette valeur : contourner les limites, ou faire bloquer l'administrateur. Ne pas modifier cette ligne.

Le certificat est obtenu par `certificat.sh` (en tant que `prl-deploiement`, depuis `/opt/prl-folio/deploiement`). Il le range dans un dossier à part (`portfolio`) du volume certbot de scout-card : le `renew-cert.sh` de scout-card (cron du lundi) ne le voit pas et ne peut pas le gêner, et inversement. Remplacer `<adresse>` par la valeur de `DOMAINE_PORTFOLIO`.

1. Préparer le fichier avec la vraie adresse. **Pour une adresse IP seulement**, ajouter la deuxième ligne (`default_server`, expliqué dans le fichier) :
```bash
sed 's/ADRESSE/<adresse>/g' /opt/prl-folio/deploiement/scout-nginx-portfolio.conf.exemple > /tmp/portfolio.conf
# IP seulement :
sed -i 's/listen 443 ssl;/listen 443 ssl default_server;/' /tmp/portfolio.conf
```
2. Sauvegarder le fichier de scout-card : `cp "$SCOUT/nginx/default.conf" "$SCOUT/nginx/default.conf.avant-portfolio"`
3. Ajouter à la fin le **bloc 80** seulement (avec `>>`, sans éditeur qui remplace le fichier : le fichier est monté dans le conteneur), puis tester et recharger. **Une seule fois** : relancée, la commande dupliquerait le bloc (pour recommencer proprement, repartir de la sauvegarde avec `cp`) :
```bash
{ echo; awk '/^# ---- Bloc 443/{exit} {print}' /tmp/portfolio.conf; } >> "$SCOUT/nginx/default.conf"
docker exec scout-card-nginx-1 nginx -t && docker exec scout-card-nginx-1 nginx -s reload
```
4. Les noms DOIVENT déjà répondre vers le VPS (étape 2), sinon Let's Encrypt refuse (et bloque temporairement après plusieurs échecs). Essai sur l'environnement de test de Let's Encrypt (rien n'est enregistré), puis le vrai certificat :
```bash
/opt/prl-folio/deploiement/certificat.sh --dry-run
/opt/prl-folio/deploiement/certificat.sh
```
5. Ajouter le **bloc 443**, puis tester et recharger :
```bash
{ echo; awk '/^# ---- Bloc 443/{p=1} p' /tmp/portfolio.conf; } >> "$SCOUT/nginx/default.conf"
docker exec scout-card-nginx-1 nginx -t && docker exec scout-card-nginx-1 nginx -s reload
```
6. Renouvellement automatique, **deux fois par jour** (un certificat sur IP ne dure que 6 jours ; pour un nom, certbot ne fait rien tant qu'il reste plus de 30 jours) : en tant que `prl-deploiement`, `crontab -e`, puis ajouter :
```
17 4,16 * * * /opt/prl-folio/deploiement/certificat.sh >> "$HOME/certificat.log" 2>&1
```
Contrôle : `tail "$HOME/certificat.log"` doit finir par « certificat de l'adresse … vérifié ». Si les renouvellements échouent plus longtemps que la durée du certificat, le navigateur affichera une alerte de certificat expiré : vérifier ce journal.

Tant que les conteneurs du portfolio ne sont pas lancés, le site répond « 502 » : c'est normal, et scout-card n'est pas gêné (les noms `prl-folio-web` et `prl-folio-api` ne sont résolus qu'à la visite).

**Changer d'adresse plus tard** (IP vers nom, ou autre nom) : mettre la nouvelle valeur dans `DOMAINE_PORTFOLIO` du `.env`, repartir de la sauvegarde (`cp "$SCOUT/nginx/default.conf.avant-portfolio" "$SCOUT/nginx/default.conf"`) pour refaire les points 1 à 5 avec la nouvelle adresse, puis relancer `mettre-a-jour.sh <sha>` pour que le front accepte le nouvel hôte.

## 6. Accès du VPS aux images sur GHCR
Les images `prl-folio-web` et `prl-folio-api` sont poussées sur GHCR par la CI. Une image GHCR est **privée** au départ ; deux possibilités :
- **Les rendre publiques** (le plus simple, le code est déjà public ; aucun secret n'est dans les images) : sur GitHub, profil > Packages > `prl-folio-web` (puis `prl-folio-api`) > Package settings > Change visibility > Public. Plus aucune connexion n'est nécessaire sur le VPS. Attention : GitHub ne permet pas de remettre un paquet public en privé.
- **Les garder privées** : créer sur GitHub un jeton (Settings > Developer settings > Personal access tokens > Tokens (classic)) avec **uniquement** le droit `read:packages`, puis sur le VPS, une seule fois, **en tant que `prl-deploiement`** :
```bash
docker login ghcr.io -u <utilisateur GitHub> --password-stdin
```
coller le jeton puis Ctrl+D. Docker le garde dans `~/.docker/config.json` de `prl-deploiement`. Le jeton ne s'écrit jamais dans git ni dans les secrets GitHub (la CI n'en a pas besoin pour le VPS).

## 7. Premier lancement
Il faut que les images existent : pousser une première fois sur `main` (ou lancer à la main le workflow de déploiement) et attendre la fin du job qui construit les images. Le sha à déployer est celui de ce commit (GitHub > Packages > `prl-folio-web`, ou `git -C /opt/prl-folio rev-parse origin/main` après un `git -C /opt/prl-folio pull`).
**Avant**, vérifier qu'aucun conteneur du réseau de scout-card ne porte déjà un nom ou un alias `prl-folio-…` (le nginx de scout-card joint nos conteneurs par ces noms : un homonyme recevrait une partie des visites) :
```bash
for c in $(docker network inspect scout-card_internal -f '{{range .Containers}}{{.Name}} {{end}}'); do
  docker inspect -f '{{.Name}} {{range .NetworkSettings.Networks}}{{.Aliases}}{{end}}' "$c"
done | grep -i prl-folio
```
Aucune ligne attendue (lors d'un passage depuis la v1, seul `prl-folio-web-1` peut apparaître : `mettre-a-jour.sh` le retire). Toute autre ligne : ne pas lancer, et chercher à qui appartient ce conteneur.

Puis, en tant que `prl-deploiement` :
```bash
/opt/prl-folio/deploiement/mettre-a-jour.sh <sha de 40 caractères>
```
Au premier lancement, la base est créée (le script ne fait pas de sauvegarde : il n'y a encore rien à sauvegarder), l'API crée ses tables puis l'administrateur, et le front démarre. Le script attend que les trois conteneurs soient `healthy` (l'API met jusqu'à une minute) ; au-delà de 3 minutes, il s'arrête en erreur et affiche la fin du journal de l'API.
Contrôles :
- https://DOMAINE_PORTFOLIO s'affiche, ainsi qu'une adresse inconnue (ex. https://DOMAINE_PORTFOLIO/projets/nimporte-quoi) : la page « introuvable ».
- https://DOMAINE_PORTFOLIO/admin : connexion avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`, puis téléversement d'une image (vérifie la limite de 6 Mo du nginx et l'écriture dans le volume des fichiers).
- Le partage d'une page (aperçu og:image) donne une adresse en `https://`.

## 8. Sauvegardes
`sauvegarder.sh` écrit dans `/opt/prl-folio/sauvegardes/` (lisible par `prl-deploiement` seul) :
- `base-<date>.sql.gz` : la base entière (`pg_dump`) ;
- `fichiers-<date>.tar.gz` : les images et le CV téléversés (volume `prl-folio_fichiers`).
Il supprime ce qui a plus de 14 jours, et il est lancé automatiquement avant chaque mise à jour. Il n'arrête rien.

**Sauvegarde de nuit** : en tant que `prl-deploiement`, `crontab -e`, puis ajouter la ligne :
```
30 3 * * * /opt/prl-folio/deploiement/sauvegarder.sh >> "$HOME/sauvegardes-prl-folio.log" 2>&1
```
Contrôle le lendemain : `ls -l /opt/prl-folio/sauvegardes` et `tail "$HOME/sauvegardes-prl-folio.log"`.

Ces sauvegardes sont sur le même serveur : elles ne protègent pas d'une perte du VPS. De temps en temps, en copier une sur le PC. Sur le VPS (`<ton compte>`) :
```bash
sudo tar -czf ~/sauvegardes-prl-folio.tar.gz -C /opt/prl-folio sauvegardes && sudo chown "$USER": ~/sauvegardes-prl-folio.tar.gz
```
puis depuis le PC : `scp <ton compte>@<IP du VPS>:sauvegardes-prl-folio.tar.gz .`, et sur le VPS `rm ~/sauvegardes-prl-folio.tar.gz`. Elles contiennent les messages reçus et le compte admin : à garder en lieu sûr.

## 9. Restauration
En tant que `prl-deploiement`, choisir la sauvegarde (`ls -l /opt/prl-folio/sauvegardes`), puis :
```bash
/opt/prl-folio/deploiement/restaurer.sh /opt/prl-folio/sauvegardes/base-<date>.sql.gz /opt/prl-folio/sauvegardes/fichiers-<date>.tar.gz
```
L'archive des fichiers est facultative (sans elle, seule la base est remise). Le script demande de taper `OUI`, sauvegarde d'abord l'état actuel, arrête l'API (le site public reste affiché, l'admin et le formulaire de contact sont indisponibles quelques secondes), remet la base en une seule transaction (en cas d'erreur, rien n'est changé), vide puis remplit le volume des fichiers, et relance l'API.
Prendre une base et une archive **de la même date** : sinon des images citées par la base peuvent manquer.
Restaurer sur un VPS neuf : étapes 1 à 7, puis copier les deux fichiers dans `/opt/prl-folio/sauvegardes/` et lancer `restaurer.sh`.

## 10. Déploiement automatique depuis GitHub Actions
Sur GitHub : dépôt > Settings > Secrets and variables > Actions.

**Secrets** (onglet *Secrets*) :

| Nom | Contenu |
|---|---|
| `VPS_HOTE` | L'adresse du serveur, `<IP du VPS>` (ou un nom qui pointe dessus). |
| `VPS_UTILISATEUR` | `prl-deploiement`. Il doit être dans le groupe `docker` (étape 1) et, si les images sont privées, avoir fait le `docker login` de l'étape 6. |
| `VPS_CLE_SSH` | La clé **privée** d'une paire réservée au déploiement (voir ci-dessous). |
| `VPS_EMPREINTE_HOTE` | La ligne `known_hosts` du serveur, pour que la CI vérifie qu'elle parle bien au VPS (jamais `StrictHostKeyChecking=no`). |

**Variable** (onglet *Variables*) : `DEPLOIEMENT_ACTIF` = `true`. Sans elle (ou avec une autre valeur), la CI construit et pousse les images mais ne touche pas au VPS : ne la mettre qu'une fois les étapes 1 à 7 terminées **et** la clé limitée ci-dessous en place. Seule la branche `main` publie les images et déploie (un lancement manuel depuis une autre branche ne fait que les tests).

Créer la paire de clés (sur le PC, une seule fois) :
```bash
ssh-keygen -t ed25519 -C "deploiement prl-folio" -N "" -f prl-folio-deploiement
```
**Clé limitée à une seule commande** : sur le VPS, donner à `prl-deploiement` une ligne `authorized_keys` qui commence par les options, suivies du contenu de `prl-folio-deploiement.pub` :
```bash
sudo install -d -m 700 -o prl-deploiement -g prl-deploiement /home/prl-deploiement/.ssh
echo 'restrict,command="/opt/prl-folio/deploiement/deployer-depuis-ci.sh" ssh-ed25519 AAAA… deploiement prl-folio' \
  | sudo tee -a /home/prl-deploiement/.ssh/authorized_keys
sudo chown prl-deploiement: /home/prl-deploiement/.ssh/authorized_keys && sudo chmod 600 /home/prl-deploiement/.ssh/authorized_keys
```
Avec cette ligne, la clé ne peut ni ouvrir de shell, ni rediriger de port : quoi que la connexion demande, le VPS lance `deployer-depuis-ci.sh`, qui n'accepte qu'un sha de commit (40 caractères hexadécimaux en minuscules, sinon refus) et le passe à `mettre-a-jour.sh`. Faire ceci **avant** de mettre `DEPLOIEMENT_ACTIF` à `true`.
Test depuis le PC : `ssh -i prl-folio-deploiement prl-deploiement@<IP du VPS> ls` doit répondre « Refusé : … ».
Copier tout le contenu de `prl-folio-deploiement` (la clé privée) dans le secret `VPS_CLE_SSH`, puis supprimer ce fichier du PC. Il ne doit jamais entrer dans le dépôt.

Obtenir la ligne `known_hosts`, en interrogeant le serveur avec **exactement** la valeur mise dans `VPS_HOTE` (la même IP, ou le même nom) : ssh compare ce nom à celui de la ligne, et refuse la connexion s'ils diffèrent.
```bash
ssh-keyscan -t ed25519 <valeur de VPS_HOTE>
```
Vérifier qu'elle correspond bien au serveur : son empreinte (`ssh-keyscan -t ed25519 <valeur de VPS_HOTE> | ssh-keygen -lf -`) doit être la même que celle affichée sur le VPS par `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`. Copier la ligne entière dans `VPS_EMPREINTE_HOTE`.

## Attention : le fichier `default.conf` de scout-card est suivi par git chez eux
Après notre ajout, `git status` dans le dossier de scout-card montre ce fichier modifié. Avant de lancer le `update.sh` de scout-card (qui peut faire un `git pull`), vérifier `git status` : si le fichier est signalé, le garder avec `git stash` puis `git stash pop`, ou refaire notre ajout (étape 5).

## Passage depuis la v1 (un seul conteneur nginx)
Si la v1 tourne déjà (`prl-folio-web-1` servant les pages statiques) :
0. **Avant de fusionner cette version dans `main`** alors que `DEPLOIEMENT_ACTIF` vaut `true` : soit faire d'abord `git -C /opt/prl-folio pull` sur le VPS (nouveau `deployer-depuis-ci.sh`, qui attend le sha seul), soit mettre `DEPLOIEMENT_ACTIF` à `false` le temps du passage. Sinon le premier déploiement est refusé (sans dégât : rien n'est touché sur le VPS), et il faudra le relancer à la main.
1. Étapes 1, 3 et 4 si ce n'est pas déjà fait (utilisateur, propriétaire du dossier, `.env`), puis `git -C /opt/prl-folio pull`.
2. Dans `default.conf` de scout-card (après sauvegarde) : remplacer le dernier bloc `server { listen 443 ssl; server_name DOMAINE_PORTFOLIO; … }` par celui de `/tmp/portfolio.conf` (étape 5, point 1). Les blocs 80 et `www` ne changent pas. Puis `nginx -t` et `nginx -s reload`. Le site répond « 502 » jusqu'au point 3.
3. Contrôle du réseau puis `mettre-a-jour.sh <sha>` (étape 7) : il retire l'ancien `prl-folio-web-1` (conteneur orphelin du projet `prl-folio`), lance le front Node et crée l'API et la base.
4. Remettre `DEPLOIEMENT_ACTIF` à `true` si on l'avait coupé. La ligne `authorized_keys` de la clé ne change pas.

## 11. Mises à jour courantes
- Code à 6 chiffres sur la connexion admin (Microsoft Authenticator) : `bash /opt/prl-folio/deploiement/activer-2fa.sh`, puis relancer la mise à jour. Téléphone perdu : supprimer la ligne `ADMIN_TOTP_SECRET` de `.env` et relancer la mise à jour.
- Fusionner dans `main` : la CI teste, construit les images et les met en ligne toute seule (avec une sauvegarde juste avant).
- À la main (ou si la CI ne peut pas joindre le VPS), en tant que `prl-deploiement` : `/opt/prl-folio/deploiement/mettre-a-jour.sh <sha>`
- Retour arrière : la même commande avec le sha d'une version précédente (liste des images : GitHub > Packages > `prl-folio-web`). Si la nouvelle version avait modifié le schéma de la base, restaurer aussi la sauvegarde prise juste avant la mise à jour (étape 9).
- Si un fichier de `deploiement/` change dans le dépôt : `git -C /opt/prl-folio pull` (en tant que `prl-deploiement`, propriétaire du dossier) avant la mise à jour.
- État et journaux : `docker ps --filter name=prl-folio-`, puis `docker logs --tail 50 prl-folio-web` (ou `prl-folio-api`, `prl-folio-db`). Les commandes `docker compose` du portfolio demandent les variables `IMAGE_WEB` / `IMAGE_API` : passer plutôt par `mettre-a-jour.sh` et `docker ps` / `docker logs`.
