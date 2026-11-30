# PRL-Folio dynamique — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Faire du portfolio v1 (statique) une application dynamique : API Spring Boot + PostgreSQL, front Angular en rendu serveur (SSR), espace admin, formulaire de contact, statistiques et CV suivi.

**Architecture:** `Back/prl-folio-api` (Spring Boot 4, Java 21, PostgreSQL 17, Flyway) expose `/api/public/**` (lecture), `/api/contact`, `/api/stats/vue`, `/api/cv`, `/api/fichiers/**` et `/api/admin/**` (session). `Front/prl-folio` passe en `outputMode: 'server'` : le serveur Node rend les pages publiques avec les données de l'API (réseau Docker interne), `/admin` est rendu côté client. Trois conteneurs dans le projet compose `prl-folio`, derrière le nginx de scout-card qui route `/api/` vers l'API et le reste vers le front.

**Tech Stack:** Angular 22 (SSR, Signal Forms, `httpResource`), Tailwind 4, Vitest ; Spring Boot 4.1 (webmvc, data-jpa, validation, security, flyway, actuator), Java 21, PostgreSQL 17, `io.zonky.test:embedded-postgres` pour les tests ; Docker, GitHub Actions, GHCR.

**Spec:** `docs/superpowers/specs/2026-11-30-portfolio-dynamique-design.md` (s'appuie sur `docs/superpowers/specs/2026-11-30-portfolio-design.md`, v1).

## Global Constraints

- Tout ce que la v1 garantit reste vrai : apparence validée, AXE sans erreur + WCAG AA, contenu honnête, conventions de `Front/prl-folio/AGENTS.md`, français uniquement, `<html lang="fr">`.
- **Aucun numéro de téléphone** dans une page ni dans une réponse d'API (`+224`, `626 33`). Le CV PDF est celui que Pepe téléverse.
- Dépôt **public** : aucun secret, aucune IP, aucun chemin serveur réel. Secrets seulement dans `deploiement/.env` (VPS) et secrets GitHub.
- Backend : `Back/prl-folio-api`, paquet racine `gn.prl.folio`, Spring Boot 4.1.x, Java 21, Maven Wrapper (`./mvnw`). Localement : `JAVA_HOME="C:/Program Files/Eclipse Adoptium/jdk-21.0.12.8-hotspot"` (Docker n'est pas installé sur le PC ; les tests utilisent embedded-postgres, pas Testcontainers).
- Nouvelles dépendances autorisées : celles du Tech Stack ci-dessus côté back ; côté front **aucune** nouvelle dépendance d'exécution hors `@angular/ssr`/`express` (déjà amenés par `ng add`).
- Un seul administrateur, créé depuis `ADMIN_EMAIL` / `ADMIN_PASSWORD` s'il n'existe pas. Mot de passe en BCrypt.
- Session admin : cookie **HttpOnly, Secure, SameSite=Strict** ; CSRF actif sur `/api/admin/**` (cookie `XSRF-TOKEN`, en-tête `X-XSRF-TOKEN`) ; 5 échecs de connexion → blocage 15 min par IP.
- Statistiques : **aucun cookie, aucune IP stockée**. L'IP sert seulement à limiter (contact, connexion), en mémoire.
- Pas d'email en v2 : ni Brevo, ni `BREVO_API_KEY`, ni `NOTIFICATION_EMAIL`.
- Téléversements : images WebP/PNG/JPEG stockées telles quelles, PDF pour le CV, **5 Mo max**, type vérifié par les premiers octets (jamais l'extension), **SVG refusé**.
- VPS partagé : aucun `ports:`, journaux plafonnés (10m × 3), `mem_limit` web 256m / api 512m / db 256m, base sur le réseau interne seulement, toujours `-p prl-folio`, jamais `down`.

## Review Focus

1. **L'API ne répond pas pendant un rendu SSR** : la page publique répond 503 avec un message sobre en moins de 6 s, jamais une page vide ni une requête qui pend → test en Task 8.
2. **Projet dépublié** : absent des listes, des « preuves » des domaines et de `/api/public/projets/{slug}` (404) ; sa page publique répond 404 → tests en Task 2 et Task 9.
3. **Fichier piégé** (`.webp` qui contient du HTML, un SVG, un PDF qui n'en est pas un, > 5 Mo) : refusé avec 400/413 et rien n'est écrit sur le disque → tests en Task 6.
4. **Formulaire de contact abusé** (rafale, champ piège rempli, envoi en < 3 s, texte de 10 000 caractères, HTML dans le message) : refusé ou limité ; le message est affiché échappé dans l'admin → tests en Task 4 et Task 12.
5. **Admin sans session ou sans jeton CSRF** : toute requête `/api/admin/**` répond 401 (sans session) ou 403 (mutation sans CSRF) → tests en Task 5.

---

## Partie A — API (`Back/prl-folio-api`)

### Task 1: Socle de l'API

**Files:**
- Create: `Back/prl-folio-api/` (`pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/wrapper/`), `src/main/java/gn/prl/folio/PrlFolioApi.java`, `src/main/resources/application.properties`, `src/main/resources/application-dev.properties`, `src/main/resources/db/migration/V1__schema.sql`, `Back/prl-folio-api/Dockerfile`, `Back/prl-folio-api/.dockerignore`
- Test: `src/test/java/gn/prl/folio/SocleTest.java`, `src/test/resources/application-test.properties`
- Modify: `.gitignore` racine (`Back/**/target/`)

**Interfaces:**
- Produces: schéma V1 (tables `profil`, `domaine`, `competence`, `preuve`, `projet`, `projet_realisation`, `projet_exploitation`, `projet_stack`, `projet_architecture`, `capture`, `etape_parcours`, `etape_point`, `fichier`, `message`, `vue_jour`, `telechargement_cv_jour`, `admin`) conforme au §6 de la spec ; colonnes `ordre int` sur toutes les listes ordonnées ; `projet.slug` unique ; `projet.publie boolean default true`. Variables d'environnement lues : `SPRING_DATASOURCE_URL/USERNAME/PASSWORD`, `FICHIERS_DIR`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COOKIE_SECURE` (défaut `true`). Port 8080. Profil `test` = embedded-postgres.

- [ ] **Step 1:** Générer le projet (Spring Initializr ou à la main) : Spring Boot 4.1.x, Java 21, dépendances `spring-boot-starter-webmvc`, `-data-jpa`, `-validation`, `-security`, `-flyway` + `flyway-database-postgresql`, `-actuator`, `postgresql` ; test : `spring-boot-starter-test`, `spring-security-test`, `io.zonky.test:embedded-postgres` + `io.zonky.test:embedded-database-spring-test`. `spring.jpa.hibernate.ddl-auto=validate`, `spring.jpa.open-in-view=false`, actuator n'expose que `health`.
- [ ] **Step 2: Test qui échoue** — `SocleTest` (`@SpringBootTest(webEnvironment=RANDOM_PORT)`, `@AutoConfigureEmbeddedDatabase`) :

```java
@Test void santeRepondUp() { /* GET /actuator/health → 200, body contient "UP" */ }
@Test void flywayAAppliqueV1() { /* select count(*) from flyway_schema_history where version='1' → 1 */ }
@Test void lesAutresPointsActuatorSontFermes() { /* GET /actuator/env → 401 ou 404 */ }
```

- [ ] **Step 3:** `./mvnw -q test` → FAIL, puis écrire `V1__schema.sql` et la config ; `./mvnw -q test` → PASS.
- [ ] **Step 4:** `Dockerfile` multi-étapes : `eclipse-temurin:21-jdk-alpine` (`./mvnw -q -DskipTests package`) → `eclipse-temurin:21-jre-alpine`, utilisateur non-root, `JAVA_OPTS="-XX:MaxRAMPercentage=75"`, `EXPOSE 8080`, `HEALTHCHECK` via `wget -qO- localhost:8080/actuator/health`.
- [ ] **Step 5: Commit** — `git commit -m "feat(api): socle Spring Boot, schéma et santé"`

---

### Task 2: Contenu public en lecture et reprise du contenu v1

**Files:**
- Create: `src/main/resources/db/migration/V2__contenu_v1.sql`, paquet `gn.prl.folio.contenu` (entités JPA, dépôts, `ContenuPublicController`, DTO `ProfilDto`, `ImageDto`, `DomaineDto`, `ProjetDto`, `ArchitectureDto`, `EtapeParcoursDto`)
- Test: `src/test/java/gn/prl/folio/contenu/ContenuPublicTest.java`

**Interfaces:**
- Produces (JSON identique aux types de `Front/prl-folio/src/app/data/types.ts`, pour ne rien changer au front) :
  - `GET /api/public/profil` → `{nom,titre,accroche,ville,email,linkedin,cv:"/api/cv",photo:{src,alt,largeur,hauteur}}`
  - `GET /api/public/domaines` → `[{id,titre,resume,competences[],preuves[]}]` (preuves = slugs **publiés** seulement)
  - `GET /api/public/projets` → `[Projet]` publiés, triés par `ordre`
  - `GET /api/public/projets/{slug}` → `Projet` ou **404** (inconnu ou non publié)
  - `GET /api/public/parcours` → `[{categorie,titre,organisation,lieu,periode,points[]}]` triés par catégorie (`experience`, `formation`, `formation-complementaire`) puis `ordre`
  - `Image.src` = `/api/fichiers/{id}` ; `Projet.architecture` = `{etapes[],note?}` ou absent.
- Les ids des fichiers de la reprise sont des UUID fixes, réutilisés en Task 3.

- [ ] **Step 1: Tests qui échouent** dans `ContenuPublicTest` :

```java
@Test void profilReprisDeLaV1() { /* nom == "Pepe Raymond Lamah", linkedin == "https://www.linkedin.com/in/raymond-lamah", cv == "/api/cv" */ }
@Test void sixProjetsDansLOrdreV1() { /* slugs == [aga, ansg, gestion-rh, lab-active-directory, lab-supervision-linux, lab-mikrotik-cisco] */ }
@Test void projetInconnuOuDepublie404() { /* slug inconnu → 404 ; après update projet set publie=false where slug='ansg' → 404 et absent de la liste */ }
@Test void preuvesSansProjetDepublie() { /* dépublier 'aga' → 'aga' absent de toutes les preuves */ }
@Test void aucunTelephoneDansLesReponses() { /* corps concaténés des 5 GET ne matchent pas /\+224|626\s?33/ */ }
@Test void mikrotikEnFormationComplementaireAvecPreparation() { /* l'étape MTCNA a categorie "formation-complementaire" et titre contient "préparation" */ }
```

- [ ] **Step 2:** `./mvnw -q test` → FAIL.
- [ ] **Step 3:** Écrire `V2__contenu_v1.sql` en transcrivant **mot pour mot** `Front/prl-folio/src/app/data/profil.ts`, `domaines.ts`, `projets.ts`, `parcours.ts` (lignes `fichier` pour la photo, le CV et les captures AGA/ANSG avec des UUID fixes, `chemin` = `amorce/<nom>`). Écrire entités, dépôts (requêtes triées par `ordre`, `publie = true`), DTO et contrôleur ; `/api/public/**` en `permitAll`.
- [ ] **Step 4:** `./mvnw -q test` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(api): contenu public et reprise de la v1"`

---

### Task 3: Fichiers et CV suivi

**Files:**
- Create: paquet `gn.prl.folio.fichiers` (`Fichier` entité, `FichierRepository`, `StockageFichiers`, `FichiersController`, `AmorceFichiers` ApplicationRunner), `src/main/resources/amorce/` (copie de `Front/prl-folio/public/cv-pepe-raymond-lamah.pdf`, `images/pepe-raymond-lamah.webp`, `images/projets/aga/1.webp`, `images/projets/ansg/1.webp`, sous les noms référencés par V2)
- Test: `src/test/java/gn/prl/folio/fichiers/FichiersTest.java`

**Interfaces:**
- Produces: `StockageFichiers.lire(UUID id): Optional<FichierLu>` (record `FichierLu(Path chemin, String typeMime, long taille)`), `StockageFichiers.enregistrer(byte[] contenu, String nomOrigine, String typeMime): Fichier` (utilisé en Task 6) ; `GET /api/fichiers/{id}` (image, `Cache-Control: public, max-age=604800`) ; `GET /api/cv` → PDF du profil, `Content-Disposition: attachment; filename="cv-pepe-raymond-lamah.pdf"`, `Cache-Control: no-cache`, incrémente `telechargement_cv_jour` du jour (UPSERT `on conflict do update`).
- `AmorceFichiers` : au démarrage, copie chaque ressource `amorce/*` vers `FICHIERS_DIR` si absente (jamais d'écrasement).

- [ ] **Step 1: Tests qui échouent** :

```java
@Test void photoServieAvecCache() { /* GET photo.src du profil → 200, Content-Type image/webp, Cache-Control contient max-age=604800 */ }
@Test void cvTelechargeEtCompte() { /* 2 × GET /api/cv → 200 application/pdf, attachment ; compteur du jour == 2 */ }
@Test void fichierInconnu404() { /* GET /api/fichiers/<uuid aléatoire> → 404 */ }
@Test void cheminHorsDossierImpossible() { /* une ligne fichier avec chemin "../x" → GET 404, jamais de lecture hors FICHIERS_DIR */ }
```

- [ ] **Step 2:** `./mvnw -q test` → FAIL ; implémenter (résoudre le chemin puis vérifier `normalize().startsWith(FICHIERS_DIR)`) ; `./mvnw -q test` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(api): fichiers servis et CV compté"`

---

### Task 4: Formulaire de contact et statistiques de visites

**Files:**
- Create: paquets `gn.prl.folio.contact` (`Message` entité, `MessageRepository`, `ContactController`, `DemandeContact` record validé, `LimiteurParIp`) et `gn.prl.folio.stats` (`StatsController`, dépôts `vue_jour`, `telechargement_cv_jour`)
- Test: `src/test/java/gn/prl/folio/contact/ContactTest.java`, `src/test/java/gn/prl/folio/stats/StatsTest.java`

**Interfaces:**
- Produces:
  - `POST /api/contact` corps `{nom, email, entreprise?, message, siteWeb, ouvertDepuisMs}` → **201** si accepté ; **400** si invalide (`nom` 1–100, `email` valide ≤ 200, `entreprise` ≤ 150, `message` 20–3000) ; **202 sans enregistrement** si `siteWeb` non vide ou `ouvertDepuisMs < 3000` (le robot ne sait pas qu'il est filtré) ; **429** au-delà de 5 messages / heure / IP.
  - `POST /api/stats/vue` corps `{chemin}` → **204** ; n'incrémente `vue_jour(date, chemin)` que si `chemin` vaut `/` ou `/projets/<slug publié>` et si le User-Agent ne contient pas `bot|crawl|spider|slurp|preview` (insensible à la casse).
  - `LimiteurParIp.autoriser(String ip, String usage, int max, Duration fenetre): boolean` (réutilisé en Task 5). IP = première valeur de `X-Forwarded-For`, sinon adresse distante.
- CSRF désactivé pour `/api/public/**`, `/api/contact`, `/api/stats/**`, `/api/cv`, `/api/fichiers/**`.

- [ ] **Step 1: Tests qui échouent** (`ContactTest`) :

```java
@Test void messageValideEnregistreNonLu() { /* 201 ; 1 ligne message, lu=false, aucune colonne d'IP dans la table */ }
@Test void champPiegeOuTropRapideIgnoreSansErreur() { /* siteWeb="x" → 202, 0 ligne ; ouvertDepuisMs=500 → 202, 0 ligne */ }
@Test void messageTropLongRefuse() { /* message de 3001 caractères → 400 */ }
@Test void sixiemeMessageDeLHeure429() { /* 5 × 201 puis 429 pour la même IP ; autre IP → 201 */ }
@Test void htmlStockeTelQuel() { /* message "<script>…" → stocké brut (l'échappement est fait à l'affichage, Task 12) */ }
```

`StatsTest` :

```java
@Test void vueCompteeParJourEtChemin() { /* 2 × POST {chemin:"/"} → vue_jour("/") == 2 */ }
@Test void cheminInconnuOuDepublieIgnore() { /* "/admin", "/projets/inconnu", "/xyz" → 204, aucun compteur */ }
@Test void robotIgnore() { /* User-Agent "Googlebot" → 204, aucun compteur */ }
```

- [ ] **Step 2:** `./mvnw -q test` → FAIL ; implémenter (`LimiteurParIp` : `ConcurrentHashMap` de fenêtres glissantes — commentaire `ponytail:` mémoire seulement, remis à zéro au redémarrage) ; `./mvnw -q test` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(api): formulaire de contact et statistiques"`

---

### Task 5: Authentification admin

**Files:**
- Create: paquet `gn.prl.folio.admin` (`Admin` entité, `AdminRepository`, `AmorceAdmin` ApplicationRunner, `SecuriteConfig`, `ConnexionController`)
- Test: `src/test/java/gn/prl/folio/admin/ConnexionTest.java`

**Interfaces:**
- Produces:
  - `POST /api/admin/connexion` `{email, motDePasse}` → **204** + cookie de session ; **401** si faux ; **429** après 5 échecs / 15 min / IP (via `LimiteurParIp`, usage `connexion`).
  - `POST /api/admin/deconnexion` → 204, session invalidée.
  - `GET /api/admin/moi` → `{email}` ou **401**.
  - Session Spring (pas de JWT) : `server.servlet.session.cookie.http-only=true`, `same-site=strict`, `secure=${COOKIE_SECURE:true}`, durée 8 h.
  - CSRF : `CookieCsrfTokenRepository.withHttpOnlyFalse()` + gestionnaire SPA (jeton lu depuis l'en-tête `X-XSRF-TOKEN`, documentation Spring Security « Single-Page Applications »). `GET /api/admin/moi` pose le cookie `XSRF-TOKEN`.
  - Toute autre route `/api/admin/**` exige une session ; sans session → 401 JSON (jamais de redirection HTML).
  - `AmorceAdmin` : crée l'admin depuis `ADMIN_EMAIL`/`ADMIN_PASSWORD` si la table est vide ; refuse de démarrer si `ADMIN_PASSWORD` fait moins de 12 caractères.

- [ ] **Step 1: Tests qui échouent** :

```java
@Test void connexionPuisMoi() { /* 204 + cookie ; GET moi → {email} */ }
@Test void mauvaisMotDePasse401() { }
@Test void sixiemeEchec429() { /* 5 × 401 puis 429, même avec le bon mot de passe */ }
@Test void adminSansSession401() { /* GET /api/admin/moi sans cookie → 401, Content-Type JSON */ }
@Test void mutationSansCsrf403() { /* connecté, POST /api/admin/deconnexion sans X-XSRF-TOKEN → 403 */ }
@Test void cookieDeSessionSecurise() { /* Set-Cookie contient HttpOnly, SameSite=Strict, Secure (COOKIE_SECURE=true) */ }
@Test void motDePasseCourtRefuseAuDemarrage() { /* ApplicationContext échoue avec ADMIN_PASSWORD="court" */ }
```

- [ ] **Step 2:** `./mvnw -q test` → FAIL ; implémenter ; `./mvnw -q test` → PASS (les tests des Tasks 1–4 restent verts : routes publiques sans session).
- [ ] **Step 3: Commit** — `git commit -m "feat(api): connexion admin, session et CSRF"`

---

### Task 6: API d'administration

**Files:**
- Create: `gn.prl.folio.admin.contenu` (`AdminProfilController`, `AdminDomainesController`, `AdminProjetsController`, `AdminParcoursController`), `gn.prl.folio.admin.fichiers` (`AdminFichiersController`, `DetectionType`), `gn.prl.folio.admin.messages` (`AdminMessagesController`), `gn.prl.folio.admin.stats` (`AdminStatsController`)
- Test: un fichier de test par contrôleur sous `src/test/java/gn/prl/folio/admin/`

**Interfaces (toutes sous session + CSRF pour les mutations) :**
- `GET/PUT /api/admin/profil` — `{nom,titre,accroche,ville,email,linkedin,photoId}` ; refuse (400) tout champ contenant un numéro de téléphone (`/\+?\d[\d\s.-]{7,}\d/`).
- `GET/PUT /api/admin/domaines/{id}` — `{titre,resume,competences[],preuves[]}` (preuves = slugs existants, sinon 400).
- `GET /api/admin/projets` (tous, publiés ou non, avec `id`, `ordre`, `publie`) ; `POST /api/admin/projets` ; `PUT/DELETE /api/admin/projets/{id}` ; `PUT /api/admin/projets/ordre` `[id…]` ; corps projet = `Projet` du front + `publie` + `captures:[{fichierId,alt,ordre}]` ; slug kebab-case unique (409 si pris) ; une capture sans `alt` → 400.
- `GET/POST /api/admin/parcours`, `PUT/DELETE /api/admin/parcours/{id}`.
- `POST /api/admin/fichiers` (multipart `fichier`, champ `usage` = `image` | `cv`) → `{id, src, largeur, hauteur}` ; `PUT /api/admin/cv` `{fichierId}` remplace le CV du profil.
- `DetectionType.detecter(byte[] debut): Optional<String>` → `image/webp` (`RIFF....WEBP`), `image/png` (`89 50 4E 47`), `image/jpeg` (`FF D8 FF`), `application/pdf` (`%PDF-`) ; rien d'autre. Dimensions : `ImageIO` pour PNG/JPEG, lecture de l'en-tête pour WebP (`VP8 `, `VP8L`, `VP8X`).
- `GET /api/admin/messages?nonLus=` ; `PUT /api/admin/messages/{id}/lu` `{lu}` ; `DELETE /api/admin/messages/{id}`.
- `GET /api/admin/stats?jours=30` → `{vuesParJour:[{date,total}], vuesParPage:[{chemin,total}], cvParJour:[{date,total}], messagesNonLus}` (1 ≤ jours ≤ 365).

- [ ] **Step 1: Tests qui échouent** (extraits obligatoires) :

```java
@Test void htmlDeguiseEnWebpRefuse() { /* "<html>" envoyé comme photo.webp → 400, aucun fichier écrit dans FICHIERS_DIR */ }
@Test void svgRefuse() { /* "<svg …>" → 400 */ }
@Test void fichierDePlusDe5Mo413() { /* 5 Mo + 1 octet → 413 */ }
@Test void webpAccepteAvecDimensions() { /* WebP 1440×900 valide → 201, largeur 1440, hauteur 900 */ }
@Test void cvNonPdfRefuse() { /* usage=cv avec un PNG → 400 */ }
@Test void depublierCacheDuPublic() { /* PUT publie=false → GET /api/public/projets/{slug} 404 */ }
@Test void captureSansAlt400() { }
@Test void slugEnDouble409() { }
@Test void telephoneDansLeProfil400() { /* accroche contenant "+224 626 33 51 34" → 400 */ }
@Test void statsDuTableauDeBord() { /* après 3 vues de "/" et 1 CV : totaux exacts, messagesNonLus juste */ }
@Test void toutExigeUneSession() { /* chaque route ci-dessus sans session → 401 */ }
```

- [ ] **Step 2:** `./mvnw -q test` → FAIL ; implémenter (`spring.servlet.multipart.max-file-size=5MB`, réponse 413 propre) ; `./mvnw -q test` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(api): administration du contenu, fichiers, messages et stats"`

---

## Partie B — Front (`Front/prl-folio`)

### Task 7: Passage au rendu serveur

**Files:**
- Modify: `angular.json` (`outputMode: "server"`, `ssr.entry: "src/server.ts"`), `src/app/app.routes.server.ts`, `src/app/app.config.ts`, `src/app/app.config.server.ts`, `package.json` (script `serve:ssr`)
- Create: `src/server.ts` (Express de `@angular/ssr/node`), `src/app/api/api-base.interceptor.ts`, `proxy.conf.json` (`/api` → `http://localhost:8080`), `Front/prl-folio/Dockerfile` (remplace le nginx), supprimer `Front/prl-folio/nginx/`
- Test: `src/app/api/api-base.interceptor.spec.ts`

**Interfaces:**
- Produces: `apiBaseInterceptor` — côté serveur seulement (`isPlatformServer`), réécrit toute URL commençant par `/api/` en `${process.env.API_INTERNE_URL ?? 'http://localhost:8080'}/api/…` et applique un délai max de **5 s** (`timeout(5000)`) ; côté navigateur, ne change rien. `provideHttpClient(withFetch(), withInterceptors([apiBaseInterceptor]), withXsrfConfiguration({cookieName:'XSRF-TOKEN', headerName:'X-XSRF-TOKEN'}))`, `provideClientHydration(withHttpTransferCacheOptions({}))`.
- `serverRoutes` : `''` et `projets/:slug` en `RenderMode.Server` ; `admin/**` en `RenderMode.Client` ; `**` en `RenderMode.Server`.
- Image front : `node:22.23-alpine`, utilisateur `node`, `ENV PORT=4000`, `CMD ["node","dist/prl-folio/server/server.mjs"]`, `HEALTHCHECK` sur `http://localhost:4000/`.

- [ ] **Step 1: Test qui échoue** (`api-base.interceptor.spec.ts`) :

```ts
it('réécrit /api/... vers API_INTERNE_URL côté serveur', ...)   // PLATFORM_ID 'server' : '/api/public/profil' → 'http://api:8080/api/public/profil'
it('ne touche pas aux URL côté navigateur', ...)                  // PLATFORM_ID 'browser' : URL inchangée
it('abandonne après 5 s côté serveur', ...)                       // fakeTimers : erreur TimeoutError après 5000 ms
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; `ng add @angular/ssr` n'est pas à relancer (déjà présent) : créer `server.ts` à partir du modèle Angular 22, l'intercepteur, la config ; → PASS.
- [ ] **Step 3:** `npx ng build` → `dist/prl-folio/server/server.mjs` existe ; les tests existants restent verts (les pages lisent encore les fichiers TS à ce stade).
- [ ] **Step 4: Commit** — `git commit -m "feat(front): rendu serveur et appel interne de l'API"`

---

### Task 8: Pages publiques alimentées par l'API

**Files:**
- Create: `src/app/api/contenu.ts` (fonctions `httpResource`), `src/app/erreur/indisponible.ts`
- Modify: `src/app/accueil/*.ts`, `src/app/projet/page-projet.ts`, `src/app/mise-en-page/entete.ts`, `pied.ts`, `src/app/introuvable/introuvable.ts`, tous les `*.spec.ts` concernés (passer à `HttpTestingController`)
- Delete: `src/app/data/profil.ts`, `domaines.ts`, `projets.ts`, `parcours.ts`, `donnees.spec.ts`, `medias.spec.ts`, `public/images/`, `public/cv-pepe-raymond-lamah.pdf` (les tests de données vivent désormais dans l'API, Task 2). Garder `src/app/data/types.ts`.

**Interfaces:**
- Consumes: routes de la Task 2 ; `Profil.cv` vaut `/api/cv`, `Image.src` vaut `/api/fichiers/{id}`.
- Produces (`src/app/api/contenu.ts`) : `profilResource()`, `domainesResource()`, `projetsResource()`, `projetResource(slug: () => string)`, `parcoursResource()` — chacune `HttpResourceRef<T | undefined>`.
- Statut HTTP : page projet inconnue → `RESPONSE_INIT` `status: 404` ; API en erreur (≠ 404) ou délai dépassé → composant `Indisponible` (« Le site est momentanément indisponible. Réessayez dans quelques minutes. ») et `status: 503`.
- `NgOptimizedImage` : garder `ngSrc` avec les URL relatives `/api/fichiers/...` (même origine, pas de loader).
- Aperçus de partage : chaque page publique pose `og:title`, `og:description` et, s'il y a une image, `og:image` **absolue**, construite côté serveur à partir de l'origine de la requête (jeton `REQUEST` de `@angular/core` : `x-forwarded-proto` + en-tête `host`) — le domaine n'a donc pas besoin d'être connu d'avance.

- [ ] **Step 1: Tests qui échouent** (extraits) :

```ts
it('accueil : h1 = nom reçu de /api/public/profil', ...)
it('accueil : une carte par projet reçu, production puis labs', ...)
it('page projet : slug inconnu → contenu Introuvable et statut 404', ...)      // req.flush(null, {status: 404})
it('page projet : API en erreur 500 → Indisponible et statut 503', ...)
it('bouton CV : href = /api/cv', ...)
it('page projet AGA : og:image absolue https://exemple.test/api/fichiers/<id> quand la requête vient de exemple.test', ...)
it('aucun numéro de téléphone dans le rendu', ...)                             // garde-fou de la v1 conservé
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; adapter les composants (même gabarit qu'en v1 : seule la source change) ; → PASS.
- [ ] **Step 3:** `npx ng build` → succès, budgets tenus.
- [ ] **Step 4: Commit** — `git commit -m "feat(front): contenu public servi par l'API"`

---

### Task 9: Formulaire de contact, CV et mesure des vues

**Files:**
- Create: `src/app/accueil/formulaire-contact.ts`, `src/app/api/mesure-vues.ts`
- Modify: `src/app/accueil/contact.ts`, `src/app/app.ts`
- Test: `src/app/accueil/formulaire-contact.spec.ts`, `src/app/api/mesure-vues.spec.ts`

**Interfaces:**
- Consumes: `POST /api/contact`, `POST /api/stats/vue` (Task 4).
- Produces: `FormulaireContact` (Signal Forms `@angular/forms/signals`) — champs Nom, Email, Entreprise (facultatif), Message ; champ piège `siteWeb` hors écran (`aria-hidden`, `tabindex="-1"`, `autocomplete="off"`) ; `ouvertDepuisMs` = temps depuis l'affichage. États : envoi en cours (bouton désactivé), succès (« Merci, votre message est bien arrivé. Je vous réponds rapidement. » dans `aria-live="polite"`), erreur 429 (« Trop de messages envoyés. Réessayez dans une heure, ou écrivez-moi directement par email. »), autre erreur (« L'envoi n'a pas fonctionné. Écrivez-moi directement par email. »). Erreurs de champ liées par `aria-describedby`. Email et LinkedIn restent affichés à côté.
- `mesurerLesVues()` : appelé dans `App` ; dans le navigateur seulement, à chaque `NavigationEnd` dont l'URL ne commence pas par `/admin`, `navigator.sendBeacon('/api/stats/vue', Blob JSON {chemin})` (chemin sans fragment ni paramètres).

- [ ] **Step 1: Tests qui échouent** :

```ts
it('message trop court : erreur liée au champ, aucun envoi', ...)
it('envoi valide : POST /api/contact avec siteWeb vide et ouvertDepuisMs, puis message de succès', ...)
it('429 : message « Trop de messages envoyés… »', ...)
it('le champ piège n\'est pas atteignable au clavier', ...)
it('mesure : /projets/aga#x → sendBeacon avec {chemin:"/projets/aga"}', ...)
it('mesure : rien sous /admin ni côté serveur', ...)
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; implémenter ; → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(front): formulaire de contact et mesure des vues"`

---

### Task 10: Espace admin — connexion, garde et tableau de bord

**Files:**
- Create: `src/app/admin/admin.routes.ts`, `connexion.ts`, `garde-admin.ts`, `cadre-admin.ts` (navigation admin + déconnexion), `tableau-de-bord.ts`, `src/app/api/admin.ts` (service `AdminApi`)
- Modify: `src/app/app.routes.ts` (`{ path: 'admin', loadChildren: () => import('./admin/admin.routes') }`) ; `noindex` posé par `CadreAdmin` et `Connexion`
- Test: `src/app/admin/connexion.spec.ts`, `garde-admin.spec.ts`, `tableau-de-bord.spec.ts`

**Interfaces:**
- Consumes: Task 5 et `GET /api/admin/stats` (Task 6).
- Produces: `AdminApi` (`@Service`) avec `moi()`, `connexion(email, motDePasse)`, `deconnexion()`, `stats(jours)`, et en Tasks 11–12 les méthodes CRUD (mêmes noms que les routes : `profil()`, `enregistrerProfil(p)`, `projets()`, `creerProjet(p)`, `enregistrerProjet(id,p)`, `supprimerProjet(id)`, `ordonnerProjets(ids)`, `domaines()`, `enregistrerDomaine(id,d)`, `parcours()`, `creerEtape(e)`, `enregistrerEtape(id,e)`, `supprimerEtape(id)`, `televerser(fichier, usage)`, `remplacerCv(fichierId)`, `messages(nonLus?)`, `marquerLu(id,lu)`, `supprimerMessage(id)`).
- Routes : `/admin/connexion` ; sous `gardeAdmin` : `/admin` (tableau de bord), `/admin/profil`, `/admin/domaines`, `/admin/projets`, `/admin/projets/:id`, `/admin/parcours`, `/admin/messages`, `/admin/fichiers`.
- Tableau de bord : vues 30 j (total + barres par jour en SVG accessible **et** tableau de données équivalent), vues par page, téléchargements du CV, messages non lus (lien vers `/admin/messages`).

- [ ] **Step 1: Tests qui échouent** :

```ts
it('garde : 401 sur /api/admin/moi → redirection /admin/connexion', ...)
it('connexion réussie → /admin ; 401 → « Email ou mot de passe incorrect. »', ...)
it('connexion 429 → « Trop de tentatives. Réessayez dans 15 minutes. »', ...)
it('tableau de bord : totaux affichés et tableau de données présent', ...)
it('pages admin en noindex', ...)
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; implémenter (même système visuel, sobre) ; → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(admin): connexion, garde et tableau de bord"`

---

### Task 11: Espace admin — éditeurs de contenu

**Files:**
- Create: `src/app/admin/profil-admin.ts`, `domaines-admin.ts`, `projets-admin.ts` (liste, ordre, publier), `projet-admin.ts` (édition : listes réalisations/exploitation/stack/architecture, captures), `parcours-admin.ts`, `src/app/admin/champ-liste.ts` (éditeur de liste ordonnée réutilisable)
- Test: un `*.spec.ts` par éditeur

**Interfaces:**
- Consumes: `AdminApi` (Task 10), routes Task 6.
- Produces: `ChampListe` — `valeurs = model<string[]>()`, boutons Ajouter / Monter / Descendre / Supprimer, chaque bouton avec un nom accessible incluant la valeur (« Monter « Docker » »).
- Formulaires en Signal Forms ; enregistrement explicite (bouton « Enregistrer »), message de confirmation en `aria-live` ; erreurs API (400/409) affichées près du champ concerné.
- Captures : téléversement (`<input type="file" accept="image/webp,image/png,image/jpeg">`), texte alternatif **obligatoire** avant enregistrement, aperçu.

- [ ] **Step 1: Tests qui échouent** (extraits) :

```ts
it('ChampListe : monter un élément change l\'ordre et garde le focus sur le bouton', ...)
it('projet : enregistrement → PUT /api/admin/projets/:id avec les listes dans l\'ordre', ...)
it('projet : capture sans texte alternatif → enregistrement bloqué, message lié au champ', ...)
it('projet : 409 slug pris → erreur affichée sous le champ slug', ...)
it('projets : décocher « Publié » → PUT avec publie=false', ...)
it('profil : 400 téléphone → message « Le profil public ne doit pas contenir de numéro de téléphone. »', ...)
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; implémenter ; → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(admin): éditeurs de contenu"`

---

### Task 12: Espace admin — messages et fichiers

**Files:**
- Create: `src/app/admin/messages-admin.ts`, `fichiers-admin.ts`
- Test: `messages-admin.spec.ts`, `fichiers-admin.spec.ts`

**Interfaces:**
- Consumes: `AdminApi` (Task 10).
- Messages : liste (non lus d'abord, date, nom, entreprise), lecture (texte affiché **par interpolation Angular**, jamais `innerHTML`), « Marquer comme lu / non lu », « Répondre » = lien `mailto:` vers l'email du visiteur, « Supprimer » avec confirmation.
- Fichiers : remplacer le CV (PDF seulement), remplacer la photo (alt obligatoire) ; affichage du nombre de téléchargements du CV des 30 derniers jours.

- [ ] **Step 1: Tests qui échouent** :

```ts
it('un message contenant <script> est affiché comme texte', ...)    // textContent contient "<script>", aucun élément script créé
it('Répondre : mailto vers l\'email du visiteur', ...)
it('Supprimer demande confirmation puis DELETE', ...)
it('remplacer le CV : refuse un fichier non PDF avant envoi', ...)
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; implémenter ; → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(admin): messages et fichiers"`

---

## Partie C — Déploiement

### Task 13: Pile Docker, sauvegardes et guide

**Files:**
- Modify: `deploiement/docker-compose.yml` (services `web`, `api`, `db`), `deploiement/mettre-a-jour.sh`, `deploiement/deployer-depuis-ci.sh`, `deploiement/scout-nginx-portfolio.conf.exemple`, `deploiement/LISEZ-MOI-DEPLOIEMENT.md`
- Create: `deploiement/env.exemple`, `deploiement/sauvegarder.sh`, `deploiement/restaurer.sh`

**Interfaces:**
- Compose : `db` = `postgres:17-alpine`, volume `db-data`, réseau `interne` seulement, healthcheck `pg_isready` ; `api` = `${IMAGE_API}`, `FICHIERS_DIR=/data/fichiers` (volume `fichiers`), réseaux `interne` + `scout` (alias `prl-folio-api`), `depends_on: db: service_healthy` ; `web` = `${IMAGE_WEB}`, `API_INTERNE_URL=http://api:8080`, réseau `interne` + `scout` (alias `prl-folio-web`). Limites : web 256m, api 512m, db 256m ; journaux 10m × 3.
- `env.exemple` : `GHCR_PROPRIETAIRE=`, `DB_PASSWORD=`, `ADMIN_EMAIL=`, `ADMIN_PASSWORD=`, `SITE_URL=` (sans valeurs).
- `deployer-depuis-ci.sh` : n'accepte plus que `^[0-9a-f]{40}$` (le SHA) dans `SSH_ORIGINAL_COMMAND`, puis `exec mettre-a-jour.sh <sha>`.
- `mettre-a-jour.sh <sha>` : lit `GHCR_PROPRIETAIRE` dans `.env`, exporte `IMAGE_WEB=ghcr.io/<p>/prl-folio-web:<sha>` et `IMAGE_API=ghcr.io/<p>/prl-folio-api:<sha>`, lance `sauvegarder.sh` si la base tourne, puis `pull` et `up -d` (toujours `-p prl-folio`).
- `sauvegarder.sh` : `pg_dump | gzip` + `tar` du volume `fichiers` dans `/opt/prl-folio/sauvegardes/`, garde 14 jours ; `restaurer.sh <dump.sql.gz> [archive-fichiers.tar.gz]`.
- nginx de scout-card : `location /api/ { set $api http://prl-folio-api:8080; proxy_pass $api; … client_max_body_size 6m; }` et `location / { set $web http://prl-folio-web:4000; proxy_pass $web; }` (résolution à la demande, `X-Forwarded-For $remote_addr`, `X-Forwarded-Proto $scheme`).
- Guide réécrit pour 3 conteneurs ; **création de l'utilisateur de déploiement en tout premier** (corrige le défaut de la v1) ; sauvegarde de nuit en cron ; aucune IP, `<IP du VPS>`.

- [ ] **Step 1:** Écrire les fichiers. Vérifier : `bash -n` sur les 4 scripts ; le motif de `deployer-depuis-ci.sh` accepte un SHA de 40 caractères et refuse `abc`, `<sha>;ls`, une image complète ; `python -c "import yaml; yaml.safe_load(open('deploiement/docker-compose.yml'))"`.
- [ ] **Step 2:** `grep -nE "compose (down|rm)|scout-card-|agaplus" deploiement/*.sh` → aucune sortie ; chaque `docker compose` contient `-p prl-folio`.
- [ ] **Step 3: Commit** — `git commit -m "feat(deploiement): pile web + api + base, sauvegardes et guide"`

---

### Task 14: CI/CD à deux images et « Ce site » à jour

**Files:**
- Modify: `.github/workflows/ci.yml`, `.github/workflows/deploiement.yml`, `src/app/accueil/ce-site.ts`, `README.md`
- Test: `src/app/accueil/accueil.spec.ts` (section « Ce site »)

**Interfaces:**
- `ci.yml` (push main, pull_request, workflow_call) : job `front` (inchangé + `docker build` de l'image Node et `docker run` qui vérifie que `node dist/prl-folio/server/server.mjs` démarre et répond sur `/` avec `API_INTERNE_URL` absent → 503) ; job `api` (`actions/setup-java@v4` Temurin 21 + cache Maven, `./mvnw -B verify`, `docker build`).
- `deploiement.yml` : `image` construit et pousse `prl-folio-web` et `prl-folio-api` (tags `<sha>` et `latest`) ; `vps` envoie **seulement le SHA** par ssh. Gardes, permissions, timeouts et concurrence de la v1 conservés.
- « Ce site » : texte et schéma SVG décrivent la nouvelle chaîne (push → tests front + API → 2 images GHCR → VPS : nginx (TLS) → front Node (SSR) / API Spring Boot → PostgreSQL ; sauvegarde avant chaque mise à jour).

- [ ] **Step 1: Test qui échoue** : `it('Ce site décrit le rendu serveur, l\'API et PostgreSQL', ...)` (texte contient « Spring Boot » et « PostgreSQL », `<title>` du SVG mis à jour).
- [ ] **Step 2:** `npx ng test --watch=false` → FAIL ; mettre à jour `ce-site.ts` ; → PASS. Mettre à jour `README.md` (lancer l'API en local avec le profil `dev` et PostgreSQL local, puis `npm start` avec le proxy).
- [ ] **Step 3:** Workflows : YAML valide (`python -c "import yaml,sys;[yaml.safe_load(open(f)) for f in sys.argv[1:]]" .github/workflows/*.yml`) ; aucune `docker compose` dans les workflows.
- [ ] **Step 4: Commit** — `git commit -m "ci: deux images, tests de l'API ; Ce site à jour"`

---

### Task 15: Contrôles de bout en bout (contrôleur)

Pas de nouveau code sauf corrections.

- [ ] **Step 1:** PostgreSQL local (celui de Pepe) : base `prlfolio`, API lancée avec le profil `dev` ; `npm start` (SSR + proxy).
- [ ] **Step 2:** Navigateur intégré : accueil et `/projets/aga` identiques à la v1 ; `/projets/inconnu` → 404 ; formulaire de contact → message visible dans l'admin ; connexion admin, modification d'un projet visible immédiatement sur le site public ; dépublier → 404.
- [ ] **Step 3:** axe-core (servi en même origine comme en v1) sur `/`, `/projets/aga`, `/introuvable`, `/admin/connexion`, `/admin`, `/admin/projets/<id>` en clair et sombre → 0 violation ; 375 px sans débordement ; clavier sur le formulaire de contact et l'admin.
- [ ] **Step 4:** API arrêtée → `/` répond 503 avec la page « indisponible » en moins de 6 s.
- [ ] **Step 5:** `grep -rE "\+224|626 ?33"` sur les réponses HTML et JSON enregistrées → aucune sortie.
