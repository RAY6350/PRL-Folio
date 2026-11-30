# PRL-Folio dynamique — Conception

Date : 2026-11-30
Auteur : Pepe Raymond Lamah (décisions) / Claude (rédaction, choix marqués « mon choix »)
S'appuie sur : `docs/superpowers/specs/2026-11-30-portfolio-design.md` (v1 statique, livrée sur `main`).

## 1. Intention

Le portfolio v1 est un site statique : le contenu est écrit dans des fichiers TypeScript et le contact passe par
email/LinkedIn. Pepe veut un portfolio **dynamique** pour :

1. **Gérer son contenu lui-même** depuis un espace admin (projets, parcours, compétences, captures, CV), sans toucher au code.
2. **Recevoir des messages** de recruteurs par un formulaire de contact.
3. **Voir les visites** (statistiques) et **combien de fois son CV est téléchargé**.

Le lecteur public reste le même : un recruteur qui survole vite (voir v1 §1). Tout ce que la v1 garantit pour lui
(contenu honnête, accessibilité AXE/WCAG AA, rapidité, bons aperçus LinkedIn, aucun numéro de téléphone dans les pages)
reste exigé. En bonus, l'application (plusieurs conteneurs, base de données, sauvegardes) devient une preuve DevOps
plus complète.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Site public identique à la v1 en apparence et en contenu, mais alimenté par une API.
- Espace admin réservé à Pepe : CRUD projets (y compris captures et schéma d'architecture), parcours, domaines/compétences,
  profil (accroche, liens), remplacement du CV PDF.
- Formulaire de contact : message enregistré ; liste et lecture des messages dans l'admin (email de notification plus tard, §9).
- Statistiques : vues par page et par jour, téléchargements du CV par jour, visibles dans l'admin.
- Une modification dans l'admin est visible sur le site public immédiatement (au rechargement).

**Non-objectifs**
- Pas de comptes visiteurs, pas de multi-utilisateurs : un seul administrateur.
- Pas de blog, pas de version anglaise (v1 inchangée sur ce point).
- Pas de statistiques détaillées par visiteur (parcours individuel, géolocalisation, appareil).
- Pas d'outil d'analyse tiers (Google Analytics, etc.).

**Anti-objectifs (échec même si « ça marche »)**
- Perdre ce que la v1 apporte au recruteur : page vide puis remplie, aperçus LinkedIn cassés, accessibilité en recul, lenteur.
- Un formulaire de contact qui devient une source de spam ou un relais d'emails pour des tiers.
- Un espace admin forçable (mot de passe faible accepté, pas de limitation des tentatives, session volée par XSS).
- Des données personnelles de visiteurs stockées (adresse IP, empreinte, cookie de suivi).
- Gêner AGA ou MyANSG sur le VPS partagé (mémoire, nginx, réseau, sauvegardes).
- Un secret, une IP ou un chemin serveur réel dans le dépôt public.

## 3. Contraintes

- Tout ce qui existe sur `main` (v1) : Angular 22 + Tailwind 4 + Vitest, conventions de `Front/prl-folio/AGENTS.md`,
  apparence validée par Pepe, guide de déploiement et règles de prudence du VPS partagé, CI/CD GitHub Actions
  (tests avant déploiement, `main` seulement, clé SSH limitée par `deployer-depuis-ci.sh`).
- Backend dans `Back/` : **Spring Boot 4.x, Java 21, PostgreSQL**, comme MyANSG (pile que Pepe exploite déjà).
- VPS Contabo partagé : nouveaux conteneurs sans port publié, sur le réseau `scout-card_internal` derrière le nginx de
  scout-card, limites mémoire et journaux plafonnés (comme AGA : 512m base, 1g API, 128m web).
- Dépôt public : secrets uniquement dans un `.env` sur le VPS et dans les secrets GitHub.
- Le numéro de téléphone n'apparaît dans aucune page ni réponse d'API. Le CV PDF est ce que Pepe téléverse
  (il peut désormais le remplacer par une version sans numéro depuis l'admin).

## 4. Approches envisagées

| | Approche | Pour | Contre |
|---|---|---|---|
| **A (retenue)** | Angular **SSR** (serveur Node) + API Spring Boot + PostgreSQL | Contenu toujours à jour ; pages complètes pour recruteurs, Google et LinkedIn ; projet DevOps plus riche | 3 conteneurs au lieu d'un nginx : plus de mémoire sur le VPS partagé |
| B | Site pré-rendu reconstruit après chaque modification admin | Site public reste statique et ultra-rapide | 3–5 min de délai ; l'API doit piloter GitHub Actions ; fragile |
| C | Front qui charge les données en JavaScript (CSR) | Le plus simple | Page vide puis remplie ; aperçus LinkedIn et référencement dégradés |

Pepe a choisi **A**.

## 5. Architecture

```
Visiteur ──HTTPS──▶ nginx de scout-card (TLS) ──▶ prl-folio-web (Node, Angular SSR)
                                              │        │  rend les pages publiques avec les données de l'API
                                              │        ▼
                                              └─/api─▶ prl-folio-api (Spring Boot) ──▶ prl-folio-db (PostgreSQL)
                                                          │
                                                          └─ volume « fichiers » (captures, photo, CV)
```

- **prl-folio-web** : Angular 22 en `outputMode: 'server'` (Express de `@angular/ssr`). Pages publiques rendues côté
  serveur à chaque requête ; l'espace `/admin` en rendu client (`RenderMode.Client`) — mon choix : rien à indexer,
  et évite de rendre côté serveur des écrans qui dépendent de la session.
  Le serveur SSR appelle l'API par le réseau Docker interne (`http://prl-folio-api:8080`) ; le navigateur l'appelle en
  same-origin via `/api` (le nginx de scout-card route `/api/` vers l'API, le reste vers le front) — mon choix :
  pas de CORS, cookie de session same-site.
- **prl-folio-api** : Spring Boot (web, data-jpa, validation, security, actuator pour le healthcheck), Flyway pour le schéma.
- **prl-folio-db** : PostgreSQL 17, volume dédié.
- Un seul projet compose `prl-folio` (web, api, db), mêmes règles qu'aujourd'hui (`-p prl-folio`, jamais `down`,
  `mettre-a-jour.sh` + `deployer-depuis-ci.sh`).

## 6. Modèle de données (mon choix, à affiner par le développeur)

Reprend les types de la v1 (`src/app/data/types.ts`) :

- `profil` (une ligne) : nom, titre, accroche, ville, email public, linkedin, photo (référence fichier), cv (référence fichier).
- `domaine` : id (`reseau` | `systemes` | `devops-web`), titre, résumé, ordre ; `competence` (texte, ordre) ; `preuve` (lien domaine → projet).
- `projet` : slug unique, nom, type (`production` | `lab`), résumé, contexte, lien (nullable), ordre, publié (bool) ;
  listes ordonnées `realisation`, `exploitation`, `stack`, `architecture` (étapes du schéma) ; `capture` (fichier, alt, largeur, hauteur, ordre).
- `etape_parcours` : catégorie (`experience` | `formation` | `formation-complementaire`), titre, organisation, lieu, période, ordre ; `point` (texte, ordre).
- `fichier` : id, nom d'origine, type MIME, taille, chemin sur le volume, date.
- `message` : nom, email, entreprise (optionnel), texte, date, lu (bool). Pas d'IP stockée.
- `vue_jour` : (date, chemin) → compteur. `telechargement_cv_jour` : date → compteur.
- `admin` : un seul compte (email, hash BCrypt du mot de passe), créé au démarrage depuis les variables
  `ADMIN_EMAIL` / `ADMIN_PASSWORD` s'il n'existe pas (comme AGA).

**Reprise du contenu v1** : une migration Flyway insère le contenu actuel de `profil.ts`, `domaines.ts`, `projets.ts`,
`parcours.ts`, et les fichiers actuels (photo, captures AGA/ANSG, CV) sont copiés dans le volume au premier démarrage.
Ensuite, les fichiers de données TypeScript du front sont supprimés : l'API devient la seule source.

## 7. Comportements

### 7.1 Site public
- Mêmes pages, mêmes routes, même apparence que la v1 (`/`, `/projets/:slug`, page introuvable).
- Seuls les projets `publié = true` apparaissent ; un slug inconnu ou non publié → page introuvable avec **statut HTTP 404**
  (le SSR le permet, contrairement à la v1).
- Méta description et aperçus par page comme en v1 ; ajout de `og:title`, `og:description`, `og:image` quand le domaine est connu.
- Si l'API ne répond pas, le front affiche une page d'erreur sobre (statut 503) plutôt qu'une page à moitié vide — mon choix.

### 7.2 Formulaire de contact (section Contact de l'accueil)
- Champs : nom (requis), email (requis, validé), entreprise (optionnel), message (requis, 20–3000 caractères).
- Email et LinkedIn restent affichés à côté du formulaire.
- Anti-spam sans service tiers ni CAPTCHA (mon choix) : champ piège invisible, temps minimal de remplissage,
  limite par adresse IP en mémoire (ex. 5 messages / heure) — l'IP sert à limiter, jamais stockée.
- À l'enregistrement : le message est stocké et apparaît comme « non lu » dans l'admin. Aucun email n'est envoyé
  en v2 (décision de Pepe, voir §9) ; aucun email n'est jamais envoyé au visiteur.
- Accessibilité : labels visibles, erreurs liées aux champs (`aria-describedby`), message de succès annoncé (`aria-live`).
- Formulaire en Signal Forms (`@angular/forms/signals`), conformément à AGENTS.md.

### 7.3 Statistiques et CV
- Vues : à chaque navigation sur une page publique, le navigateur envoie un petit `POST /api/stats/vue` (chemin seulement).
  Pas de cookie, pas d'IP stockée, robots connus ignorés (user-agent). Le rendu SSR seul ne compte pas.
- CV : le bouton « Télécharger le CV » pointe vers `/api/cv` qui compte le téléchargement du jour puis renvoie le PDF actuel.
- Admin : tableau de bord avec vues des 30 derniers jours (total et par page), téléchargements du CV, nombre de messages non lus.
  Graphique simple accessible (avec tableau de données équivalent) — mon choix.

### 7.4 Espace admin (`/admin`)
- Connexion email + mot de passe ; session par **cookie httpOnly, Secure, SameSite=Strict** (jeton JWT ou session Spring,
  au choix du développeur) ; protection CSRF ; limitation des tentatives (ex. 5 échecs → blocage 15 min).
- Écrans : tableau de bord, profil, domaines et compétences, projets (liste ordonnable, édition, publier/dépublier,
  captures avec texte alternatif obligatoire, étapes d'architecture), parcours, messages (lu / non lu / supprimer),
  fichiers (remplacer le CV, la photo).
- Téléversement : images WebP, PNG ou JPEG stockées telles quelles (dimensions lues à l'envoi pour `largeur`/`hauteur`) ;
  PDF pour le CV ; taille max 5 Mo ; type vérifié par le contenu, pas par l'extension.
- `/admin` est en `noindex`, absent du menu public.
- Le texte alternatif est obligatoire pour chaque capture (l'API refuse sans).

## 8. Déploiement et exploitation

- Compose `prl-folio` : `web` (Node SSR, ~256m), `api` (Spring Boot, ~512m), `db` (PostgreSQL 17, ~256m), volumes `db-data`
  et `fichiers`, réseau interne + `scout-card_internal` pour `web` et `api` seulement (la base n'est jamais sur le réseau partagé).
- Le bloc nginx de scout-card : `location /api/` → `prl-folio-api`, `location /` → `prl-folio-web` (résolution à la demande
  comme aujourd'hui), `client_max_body_size 6m`.
- Secrets dans `deploiement/.env` sur le VPS (jamais commité) : `DB_PASSWORD`, `JWT_SECRET` (si JWT), `ADMIN_EMAIL`,
  `ADMIN_PASSWORD`, `SITE_URL`. Un `env.exemple` sans valeurs est versionné.
- Sauvegardes comme AGA : `pg_dump` avant chaque mise à jour et chaque nuit, archive du volume `fichiers`, script de
  restauration ; copie hors serveur chiffrée optionnelle (rclone).
- CI/CD : deux images (`prl-folio-web`, `prl-folio-api`) construites et poussées sur GHCR ; tests front (Vitest) et back
  (JUnit + Testcontainers ou H2 — au choix du développeur) avant déploiement ; `deployer-depuis-ci.sh` accepte le SHA
  et déploie les deux images.
- La section « Ce site » et son schéma sont mis à jour pour décrire la nouvelle architecture (honnêtement).

## 9. État actuel et décisions de Pepe

- **La v1 n'est pas en ligne** : pas de dépôt GitHub, domaine non choisi, VPS non configuré pour le portfolio.
  → Pas de bascule à gérer : la v2 remplace la v1 avant toute mise en ligne ; le guide de déploiement est réécrit pour
  la pile à 3 conteneurs. Les URL absolues (`og:image`, liens dans l'email) utilisent une variable `SITE_URL`
  renseignée quand le domaine sera choisi.
- **Fonctions retenues par Pepe** : espace admin, formulaire de contact, statistiques de visites, téléchargements du CV suivis.
- **Approche retenue par Pepe** : A (SSR + API + PostgreSQL).
- **Mémoire du VPS** : plus de 2 Go libres (réponse de Pepe) → on garde les limites du §8.
- **Emails** : **pas d'email pour l'instant**. Les messages du formulaire sont enregistrés et visibles dans l'admin
  (compteur « non lus » sur le tableau de bord). L'envoi Brevo n'est pas construit en v2 ; il sera ajouté quand le
  domaine sera choisi. → Retirer de la v2 : l'appel Brevo, `BREVO_API_KEY`, `NOTIFICATION_EMAIL`.

**Mes choix (à vérifier par Pepe en lisant)** : admin en rendu client ; anti-spam sans CAPTCHA (champ piège, temps
minimal, limite par IP en mémoire) ; page d'erreur 503 si l'API ne répond pas ; statistiques sans cookie ni IP ;
images téléversées **stockées telles quelles** (WebP, PNG ou JPEG, 5 Mo max, dimensions lues à l'envoi) — pas de
conversion côté serveur, ce qui évite une bibliothèque native dans l'image Java ; modèle de données du §6.

## 10. Laissé au développeur

- Découpage des composants admin, style des écrans admin (même système visuel, sobre).
- JWT ou session Spring, H2 ou Testcontainers pour les tests, structure des paquets Java.
- Détails de pagination, tri, messages d'erreur.
