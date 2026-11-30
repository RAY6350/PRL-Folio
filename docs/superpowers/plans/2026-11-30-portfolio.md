# PRL-Folio — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un portfolio statique pour recruteurs (« Administrateur Systèmes et Réseaux — orientation DevOps »), conteneurisé et déployé par CI/CD sur le VPS de Pepe.

**Architecture:** Angular 22 pré-rendu en HTML statique (`@angular/ssr`, `outputMode: 'static'`). Tout le contenu vit dans des constantes TypeScript typées sous `src/app/data/`. L'image Docker (nginx:alpine) sert `dist/prl-folio/browser`. Sur le VPS, le conteneur rejoint le réseau `scout-card_internal` et le nginx de scout-card lui transmet le trafic, comme pour AGA.

**Tech Stack:** Angular 22, Tailwind 4, Vitest (via `ng test`), `@angular/ssr`, Docker, nginx 1.27-alpine, GitHub Actions, GHCR.

**Spec:** `docs/superpowers/specs/2026-11-30-portfolio-design.md`

## Global Constraints

- Racine git : `PRL-Folio/` (contient `Front/`, `Back/`, `docs/`). L'appli est dans `Front/prl-folio/` : toutes les commandes npm/ng s'y lancent.
- Conventions de `Front/prl-folio/AGENTS.md` : standalone sans `standalone: true`, pas de `changeDetection` explicite, `input()`, signals, `computed()`, liaisons `class`/`style` (pas `ngClass`/`ngStyle`), `NgOptimizedImage` pour les images statiques, contrôle de flux natif (`@if`, `@for`).
- AXE sans erreur, WCAG AA (contraste, focus visible, navigation clavier). Lighthouse ≥ 90 dans les 4 catégories.
- Français seulement ; `<html lang="fr">`.
- **Aucun numéro de téléphone** dans le site (ni `+224`, ni `626`). Contact public : email `raymondlamah@gmail.com` + LinkedIn.
- Dépôt **public** : aucun secret, aucune IP de VPS, aucun chemin serveur réel en dur. Tout passe par les secrets/variables GitHub.
- Gestion RH : jamais de lien en ligne ; captures uniquement avec données fictives.
- Pas de backend, pas de formulaire, pas de CMS, pas de barres de compétences en pourcentage.
- Une seule dépendance d'exécution ajoutée : `@angular/ssr`. Une seule de dev : `axe-core` (Task 7).
- Docker n'est pas installé sur le PC de Pepe : l'image est vérifiée par la CI (Task 9), pas en local.

## Review Focus

1. **Fuite du téléphone** : le numéro du CV ne doit apparaître dans aucune page pré-rendue → test en Task 4 et vérification `grep` du dossier `dist` en Task 7.
2. **Slug inconnu** (`/projets/nimporte-quoi`) : le visiteur voit une page « Page introuvable » avec un lien vers l'accueil, pas une page blanche → test en Task 5, `error_page` nginx en Task 8.
3. **Projet sans lien en ligne** (Gestion RH, labs) : aucun bouton « Voir le site » vide ou cassé → test en Task 4 et Task 5.
4. **Déploiement qui touche les autres sites** : le déploiement ne doit agir que sur le projet compose `prl-folio` (jamais `down`, jamais `scout-card-*`, jamais `agaplus-*`) → vérification en Task 9.
5. **Écran de téléphone (375 px)** : pas de défilement horizontal, boutons du hero lisibles et cliquables → vérification navigateur en Task 7.

---

### Task 1: Socle — git, nettoyage, pré-rendu statique

**Files:**
- Create: `PRL-Folio/.gitignore` (`node_modules/`, `dist/`, `.angular/`, `Thumbs.db`)
- Modify: `Front/prl-folio/src/index.html` (lang `fr`, titre, description)
- Modify: `Front/prl-folio/src/app/app.ts`, `app.html`, `app.spec.ts`
- Modify (via `ng add`): `angular.json`, `package.json`, `src/main.server.ts`, `src/app/app.config.server.ts`, `src/app/app.routes.server.ts`
- Delete: `Front/prl-folio/src/server.ts` (créé par `ng add`, inutile en statique), `Front/prl-folio/src/app/app.css`

**Interfaces:**
- Produces: `App` (racine) qui rend `<app-entete />`, `<main id="contenu">` avec `<router-outlet />`, `<app-pied />` (les composants d'en-tête et de pied arrivent en Task 3 ; ici `<main>` + `<router-outlet />` seulement). `routes: Routes` dans `app.routes.ts`, `serverRoutes: ServerRoute[]` dans `app.routes.server.ts`.

- [ ] **Step 1:** À la racine `PRL-Folio/` : `git init -b main`, créer `.gitignore`. Dans `Front/prl-folio/` : `npm install`.
- [ ] **Step 2:** `npx ng add @angular/ssr --skip-confirmation`. Puis dans `angular.json` > build > options : `"outputMode": "static"`, supprimer l'option `"ssr"` qui pointe vers `server.ts` ; supprimer `src/server.ts`. Dans `app.routes.server.ts` : `{ path: '**', renderMode: RenderMode.Prerender }`.
- [ ] **Step 3: Écrire le test qui échoue** dans `app.spec.ts` (remplace les deux tests du gabarit)

```ts
it('rend une zone principale ciblable par le lien d\'évitement', async () => {
  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  const main = (fixture.nativeElement as HTMLElement).querySelector('main#contenu');
  expect(main).not.toBeNull();
});
```

- [ ] **Step 4:** `npx ng test --watch=false` → FAIL (pas de `main#contenu`).
- [ ] **Step 5:** Remplacer tout `app.html` par `<main id="contenu"><router-outlet /></main>` ; retirer `title` et `styleUrl` de `app.ts`, supprimer `app.css`. `index.html` : `lang="fr"`, `<title>Pepe Raymond Lamah — Administrateur Systèmes et Réseaux</title>`, `<meta name="description" content="Administrateur Systèmes et Réseaux orienté DevOps : réseau FAI (MikroTik, Ubiquiti), Linux, Windows Server, Docker et sites en production.">`.
- [ ] **Step 6:** `npx ng test --watch=false` → PASS. `npx ng build` → succès et `dist/prl-folio/browser/index.html` existe.
- [ ] **Step 7: Commit** — `git add -A && git commit -m "chore: socle Angular pré-rendu statique"`

---

### Task 2: Modèle de données et contenu

**Files:**
- Create: `Front/prl-folio/src/app/data/types.ts`, `profil.ts`, `domaines.ts`, `projets.ts`, `parcours.ts`
- Test: `Front/prl-folio/src/app/data/donnees.spec.ts`

**Interfaces:**
- Produces (dans `types.ts`) :

```ts
export interface Profil { nom: string; titre: string; accroche: string; ville: string; email: string; linkedin: string; cv: string; photo: Image; }
export interface Image { src: string; alt: string; largeur: number; hauteur: number; }
export type IdDomaine = 'reseau' | 'systemes' | 'devops-web';
export interface Domaine { id: IdDomaine; titre: string; resume: string; competences: string[]; preuves: string[]; } // preuves = slugs de projets
export interface Projet {
  slug: string; nom: string; type: 'production' | 'lab'; resume: string;
  contexte: string; realisations: string[]; exploitation: string[]; stack: string[];
  lien: string | null; captures: Image[];
}
export interface EtapeParcours { categorie: 'experience' | 'formation' | 'certification'; titre: string; organisation: string; lieu: string; periode: string; points: string[]; }
```

- Produces (constantes) : `PROFIL: Profil` (`profil.ts`), `DOMAINES: Domaine[]` (`domaines.ts`), `PROJETS: Projet[]` et `trouverProjet(slug: string): Projet | undefined` (`projets.ts`), `PARCOURS: EtapeParcours[]` (`parcours.ts`).

- [ ] **Step 1: Écrire les tests qui échouent** dans `donnees.spec.ts`

```ts
it('les slugs de projets sont uniques et en kebab-case', () => {
  const slugs = PROJETS.map(p => p.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  slugs.forEach(s => expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
});
it('chaque projet en production a au moins une capture avec un texte alternatif', () => {
  PROJETS.filter(p => p.type === 'production').forEach(p => {
    expect(p.captures.length).toBeGreaterThan(0);
    p.captures.forEach(c => expect(c.alt.trim()).not.toBe(''));
  });
});
it('les liens en ligne sont en https et Gestion RH n\'en a pas', () => {
  PROJETS.filter(p => p.lien).forEach(p => expect(p.lien).toMatch(/^https:\/\//));
  expect(trouverProjet('gestion-rh')?.lien).toBeNull();
});
it('chaque preuve d\'un domaine pointe vers un projet existant', () => {
  DOMAINES.flatMap(d => d.preuves).forEach(s => expect(trouverProjet(s)).toBeDefined());
});
it('aucun numéro de téléphone dans les données', () => {
  const tout = JSON.stringify({ PROFIL, DOMAINES, PROJETS, PARCOURS });
  expect(tout).not.toMatch(/\+224|626\s?33/);
});
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL (modules absents).
- [ ] **Step 3:** Écrire `types.ts` puis les constantes, contenu repris de la spec §5 :
  - `PROFIL` : nom `Pepe Raymond Lamah`, titre `Administrateur Systèmes et Réseaux — orientation DevOps`, ville `Conakry, Guinée`, email `raymondlamah@gmail.com`, linkedin `https://www.linkedin.com/in/raymond-lamah` (**à faire confirmer par Pepe** : le CV coupe l'adresse sur deux lignes), cv `/cv-pepe-raymond-lamah.pdf`, photo `/images/pepe-raymond-lamah.webp` 480×480.
  - `DOMAINES` : 3 entrées `reseau`, `systemes`, `devops-web`, compétences de la spec §5. Preuves : `reseau` → `lab-mikrotik-cisco` ; `systemes` → `lab-active-directory`, `lab-supervision-linux` ; `devops-web` → `aga`, `ansg`, `gestion-rh`.
  - `PROJETS` dans cet ordre : `aga` (lien `https://aga-plus.com`), `ansg` (nom `MyANSG`, lien `https://ansg-conakry.com`), `gestion-rh` (lien `null`), puis labs `lab-active-directory`, `lab-supervision-linux`, `lab-mikrotik-cisco` (type `lab`, lien `null`, captures `[]` permises). Le champ `exploitation` reprend la colonne « Volet DevOps » de la spec. Captures : chemins `/images/projets/<slug>/<n>.webp` (les fichiers arrivent en Task 6).
  - `PARCOURS` : expériences, formations, certifications de la spec §5, plus récent en premier dans chaque catégorie.
- [ ] **Step 4:** `npx ng test --watch=false` → PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: données du portfolio"` (ajouter les nouveaux fichiers).

---

### Task 3: Direction visuelle, en-tête et pied — ⚠️ point d'arrêt : validation de Pepe

**Files:**
- Modify: `Front/prl-folio/src/styles.css` (bloc `@theme` Tailwind : couleurs, polices, focus visible global, `prefers-reduced-motion`)
- Create: `Front/prl-folio/src/app/mise-en-page/entete.ts`, `pied.ts` (gabarits en ligne)
- Modify: `Front/prl-folio/src/app/app.ts`, `app.html`
- Test: `Front/prl-folio/src/app/mise-en-page/entete.spec.ts`

**Interfaces:**
- Consumes: `PROFIL` (Task 2).
- Produces: `Entete` (sélecteur `app-entete`) : lien d'évitement « Aller au contenu » → `#contenu`, nom, ancres `#domaines`, `#projets`, `#parcours`, `#contact` (en `routerLink="/"` + `fragment`), bouton « CV » (`href=PROFIL.cv`, attribut `download`). `Pied` (`app-pied`) : email, LinkedIn, année. Polices auto-hébergées (fichiers `woff2` dans `public/polices/`), pas de Google Fonts.

- [ ] **Step 1: Écrire les tests qui échouent** dans `entete.spec.ts`

```ts
it('le premier lien est le lien d\'évitement vers #contenu', ...  // premier <a> : href se termine par '#contenu'
it('le bouton CV télécharge le PDF', ...  // a[download] avec href === PROFIL.cv
it('propose les 4 ancres de navigation', ...  // fragments domaines, projets, parcours, contact
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL.
- [ ] **Step 3:** Utiliser le skill `frontend-design:frontend-design` pour fixer la direction visuelle (sobre, technique, crédible pour un recruteur ; pas de dégradé « template »). Implémenter `@theme`, `Entete`, `Pied`, les brancher dans `app.html` autour de `<main id="contenu">`.
- [ ] **Step 4:** `npx ng test --watch=false` → PASS.
- [ ] **Step 5: Point d'arrêt.** Lancer `npx ng serve`, montrer à Pepe l'en-tête, le pied et une section d'accueil factice dans le navigateur intégré, en clair et à 375 px. **Ne pas continuer sans son accord sur l'apparence.** Reporter ses retours.
- [ ] **Step 6: Commit** — `git commit -am "feat: direction visuelle, en-tête et pied"`

---

### Task 4: Page d'accueil

**Files:**
- Create: `Front/prl-folio/src/app/accueil/accueil.ts` (page) et, dans le même dossier, `hero.ts`, `domaines.ts`, `carte-projet.ts`, `parcours.ts`, `ce-site.ts`, `contact.ts`
- Modify: `Front/prl-folio/src/app/app.routes.ts` (`{ path: '', loadComponent: () => import('./accueil/accueil').then(m => m.Accueil), title: 'Pepe Raymond Lamah — Administrateur Systèmes et Réseaux' }`)
- Test: `Front/prl-folio/src/app/accueil/accueil.spec.ts`

**Interfaces:**
- Consumes: `PROFIL`, `DOMAINES`, `PROJETS`, `PARCOURS` (Task 2).
- Produces: `CarteProjet` (`app-carte-projet`, `projet = input.required<Projet>()`) réutilisée en Task 5 ; sections avec `id` `domaines`, `projets`, `parcours`, `ce-site`, `contact`.

- [ ] **Step 1: Écrire les tests qui échouent** dans `accueil.spec.ts` (rendu de `Accueil` via `TestBed` + `provideRouter([])`)

```ts
it('le h1 est le nom et le titre de poste est visible', ...  // h1 contient 'Pepe Raymond Lamah' ; texte contient 'orientation DevOps'
it('le hero propose CV, email et LinkedIn', ...  // a[download][href=PROFIL.cv], a[href='mailto:raymondlamah@gmail.com'], a[href=PROFIL.linkedin]
it('affiche une carte par projet, chacune vers /projets/<slug>', ...  // 6 cartes ; href '/projets/aga' etc.
it('Gestion RH et les labs n\'ont pas de lien « Voir le site »', ...  // dans la carte gestion-rh : aucun a[href^='https://']
it('le texte rendu ne contient aucun numéro de téléphone', ...  // textContent + innerHTML ne matchent pas /\+224|626\s?33/
it('les liens externes s\'ouvrent dans un nouvel onglet en sécurité', ...  // tout a[target=_blank] a rel contenant 'noopener'
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL.
- [ ] **Step 3:** Implémenter les sections dans l'ordre de la spec §6. Hero : photo (`NgOptimizedImage`, `priority`), h1 nom, titre, accroche, 3 boutons. Domaines : 3 cartes, « voir la preuve » → `/projets/<slug>`. Projets : production d'abord, puis labs. Parcours : frise en `<ol>` par catégorie. Ce site : schéma SVG en ligne `git push → GitHub Actions → GHCR → VPS (nginx → conteneur prl-folio)` avec `<title>` accessible. Contact : email + LinkedIn + CV.
- [ ] **Step 4:** `npx ng test --watch=false` → PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: page d'accueil"`

---

### Task 5: Pages projet et page introuvable

**Files:**
- Create: `Front/prl-folio/src/app/projet/page-projet.ts`, `Front/prl-folio/src/app/introuvable/introuvable.ts`
- Modify: `app.routes.ts`, `app.routes.server.ts`, `app.config.ts` (`withComponentInputBinding()`)
- Test: `Front/prl-folio/src/app/projet/page-projet.spec.ts`

**Interfaces:**
- Consumes: `trouverProjet`, `PROJETS` (Task 2).
- Produces: routes `projets/:slug` (lazy `PageProjet`, `slug = input.required<string>()`, `projet = computed(() => trouverProjet(this.slug()))`), `introuvable` (lazy `Introuvable`), `**` → `Introuvable`. Dans `app.routes.server.ts` : `{ path: 'projets/:slug', renderMode: RenderMode.Prerender, getPrerenderParams: async () => PROJETS.map(p => ({ slug: p.slug })) }`, puis `{ path: 'introuvable', renderMode: RenderMode.Prerender }`, `{ path: '', renderMode: RenderMode.Prerender }`, `{ path: '**', renderMode: RenderMode.Client }`.

- [ ] **Step 1: Écrire les tests qui échouent** (`fixture.componentRef.setInput('slug', ...)`)

```ts
it('affiche le projet AGA avec son lien en ligne', ...  // h1 'AGA' ; a[href='https://aga-plus.com'] ; section « Déploiement et exploitation » non vide
it('Gestion RH : pas de lien en ligne, mention « application interne »', ...
it('slug inconnu : message « Page introuvable » et lien vers l\'accueil', ...  // setInput('slug','nimporte-quoi') → texte 'Page introuvable', a[href='/']
it('chaque capture a un texte alternatif', ...
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL.
- [ ] **Step 3:** Implémenter `PageProjet` : fil d'Ariane, h1, résumé, lien en ligne si présent, « Contexte », « Ce que j'ai fait » (`realisations`), « Déploiement et exploitation » (`exploitation`, masquée si vide), stack, galerie de captures. Si `projet()` est `undefined`, rendre le même contenu que `Introuvable`. Titre d'onglet via `Title` : `<nom> — Pepe Raymond Lamah`.
- [ ] **Step 4:** `npx ng test --watch=false` → PASS. `npx ng build` → `dist/prl-folio/browser/projets/aga/index.html` et `dist/prl-folio/browser/introuvable/index.html` existent.
- [ ] **Step 5: Commit** — `git commit -am "feat: pages projet et page introuvable"`

---

### Task 6: Médias — photo, CV, captures

**Files:**
- Create: `Front/prl-folio/public/cv-pepe-raymond-lamah.pdf` (copie du CV de Pepe, fourni hors dépôt)
- Create: `Front/prl-folio/public/images/pepe-raymond-lamah.webp` (photo recadrée 480×480 ; extraite du CV si Pepe n'en fournit pas d'autre)
- Create: `Front/prl-folio/public/images/projets/aga/*.webp`, `.../ansg/*.webp`, `.../gestion-rh/*.webp`
- Modify: `src/app/data/projets.ts` (dimensions réelles et `alt` des captures)
- Test: `Front/prl-folio/src/app/data/medias.spec.ts`

**Interfaces:**
- Consumes: `PROFIL`, `PROJETS` (Task 2).

- [ ] **Step 1: Écrire le test qui échoue** dans `medias.spec.ts` (Vitest tourne sous Node : `node:fs` est disponible)

```ts
it('chaque fichier référencé existe dans public/', () => {
  const chemins = [PROFIL.cv, PROFIL.photo.src, ...PROJETS.flatMap(p => p.captures.map(c => c.src))];
  chemins.forEach(c => expect(existsSync(join('public', c))).toBe(true));
});
```

- [ ] **Step 2:** `npx ng test --watch=false` → FAIL.
- [ ] **Step 3:** Captures AGA et MyANSG : pages publiques seulement (accueil, présentation), prises dans le navigateur intégré à 1440×900, converties en WebP. Ne jamais se connecter à un compte. Captures Gestion RH : **demander à Pepe** de les fournir, faites avec les données fictives de `donnees-test-techniciens-reseau.py`.
- [ ] **Step 4: Contrôle des données réelles.** Montrer chaque capture Gestion RH à Pepe et vérifier avec lui : aucun nom réel, salaire réel ou IBAN. Pas de commit sans son accord.
- [ ] **Step 5:** `npx ng test --watch=false` → PASS.
- [ ] **Step 6: Commit** — `git add Front/prl-folio/public Front/prl-folio/src && git commit -m "feat: photo, CV et captures"`

---

### Task 7: Accessibilité, téléphone mobile, performance

**Files:**
- Modify: `Front/prl-folio/package.json` (devDependency `axe-core`)
- Modify: composants concernés selon les résultats

- [ ] **Step 1:** `npm i -D axe-core`. `npx ng build`, puis servir `dist/prl-folio/browser` (`npx http-server dist/prl-folio/browser -p 4300` ou équivalent) et ouvrir dans le navigateur intégré.
- [ ] **Step 2:** Sur `/`, `/projets/aga`, `/projets/gestion-rh`, `/introuvable` : injecter `node_modules/axe-core/axe.min.js` et lancer `await axe.run()`. Attendu : `violations.length === 0`. Corriger sinon.
- [ ] **Step 3:** Vue 375×812 (preset `mobile`) : `document.documentElement.scrollWidth <= 375` sur chaque page ; boutons du hero visibles sans chevauchement (capture). Puis remettre le preset `desktop`.
- [ ] **Step 4:** Navigation au clavier seul : Tab depuis le haut → le lien d'évitement apparaît, focus toujours visible, tous les liens atteignables.
- [ ] **Step 5:** Vérifier l'absence du téléphone dans tout le site construit : `grep -rE "\+224|626 ?33" dist/prl-folio/browser` → aucune sortie.
- [ ] **Step 6:** `npx ng test --watch=false` et `npx ng build` → succès (budgets respectés).
- [ ] **Step 7: Commit** — `git commit -am "fix: accessibilité et affichage mobile"`

---

### Task 8: Conteneur et fichiers de déploiement

**Files:**
- Create: `Front/prl-folio/Dockerfile`, `Front/prl-folio/.dockerignore`, `Front/prl-folio/nginx/site.conf`
- Create: `deploiement/docker-compose.yml`, `deploiement/scout-nginx-portfolio.conf.exemple`, `deploiement/mettre-a-jour.sh`, `deploiement/LISEZ-MOI-DEPLOIEMENT.md` (à la racine `PRL-Folio/`)

**Interfaces:**
- Produces: image `ghcr.io/<proprietaire>/prl-folio:<sha>` et `:latest` ; service compose `web`, projet compose `prl-folio`, alias réseau `prl-folio-web` sur le réseau externe `scout-card_internal`. `mettre-a-jour.sh <tag>` : `docker compose -p prl-folio pull && docker compose -p prl-folio up -d`.

- [ ] **Step 1:** `Dockerfile` multi-étapes : `node:22-alpine` (`npm ci`, `npx ng build`) → `nginx:1.27-alpine`, copie de `dist/prl-folio/browser` vers `/usr/share/nginx/html` et de `nginx/site.conf` vers `/etc/nginx/conf.d/default.conf`. `.dockerignore` : `node_modules`, `dist`, `.angular`.
- [ ] **Step 2:** `nginx/site.conf` : `listen 80` ; `try_files $uri $uri/index.html =404` ; `error_page 404 /introuvable/index.html` ; cache 1 an `immutable` pour `*.js|*.css|*.woff2|*.webp`, `no-cache` pour `*.html` ; en-têtes `X-Content-Type-Options nosniff`, `Referrer-Policy strict-origin-when-cross-origin`, `X-Frame-Options DENY` ; `server_tokens off`.
- [ ] **Step 3:** `deploiement/docker-compose.yml` sur le modèle de `Auto-AGA/deploiement/docker-compose.yml` : un service `web`, `image: ${IMAGE}`, `restart: unless-stopped`, `mem_limit: 64m`, journaux plafonnés (`max-size: "10m"`, `max-file: "3"`), aucun `ports:`, réseau `scout` externe `name: scout-card_internal` avec alias `prl-folio-web`.
- [ ] **Step 4:** `scout-nginx-portfolio.conf.exemple` : copie de la structure de `scout-nginx-aga-plus.conf.exemple` (bloc 80 d'abord, blocs 443 après le certificat) avec `DOMAINE_PORTFOLIO` en clair à remplacer et `set $cible http://prl-folio-web;`.
- [ ] **Step 5:** `LISEZ-MOI-DEPLOIEMENT.md` : mêmes règles de prudence que celui d'AGA (sauvegarder `default.conf`, `nginx -t`, `nginx -s reload`, ne jamais arrêter `scout-card-*` ni `agaplus-*`, attention au `git status` de scout-card), étapes DNS → bloc 80 → certbot → blocs 443 → premier lancement, et la liste des secrets GitHub de la Task 9. Écrire l'adresse IP comme `<IP du VPS>`, jamais en clair.
- [ ] **Step 6:** Vérifier qu'aucun secret ni IP n'est versionné : `git grep -nE "BEGIN OPENSSH|password\s*=" -- .` → aucune sortie ; `git grep -nE "\b[0-9]{1,3}(\.[0-9]{1,3}){3}\b" -- .` → aucune adresse IP de VPS (seuls des numéros de version ou des adresses d'exemple).
- [ ] **Step 7: Commit** — `git add -A && git commit -m "feat: image Docker et fichiers de déploiement"`

---

### Task 9: CI/CD GitHub Actions

**Files:**
- Create: `PRL-Folio/.github/workflows/ci.yml`, `PRL-Folio/.github/workflows/deploiement.yml`

**Interfaces:**
- Consumes: `Dockerfile`, `deploiement/mettre-a-jour.sh` (Task 8).
- Secrets GitHub : `VPS_HOTE`, `VPS_UTILISATEUR`, `VPS_CLE_SSH`, `VPS_EMPREINTE_HOTE` (ligne `known_hosts`). Variable GitHub : `DEPLOIEMENT_ACTIF` (`true` pour activer).

- [ ] **Step 1:** `ci.yml` : sur `pull_request` et `push` vers toutes branches ; `defaults.run.working-directory: Front/prl-folio` ; `actions/setup-node@v4` node 22 avec cache npm (`cache-dependency-path: Front/prl-folio/package-lock.json`) ; `npm ci`, `npx ng test --watch=false`, `npx ng build` ; puis `docker build Front/prl-folio` (sans push) pour valider l'image.
- [ ] **Step 2:** `deploiement.yml` : sur `push` vers `main` et `workflow_dispatch`, `permissions: { contents: read, packages: write }`. Job `image` : connexion GHCR avec `GITHUB_TOKEN`, `docker/build-push-action` vers `ghcr.io/${{ github.repository_owner }}/prl-folio` tags `${{ github.sha }}` et `latest`. Job `vps` (`needs: image`, `if: vars.DEPLOIEMENT_ACTIF == 'true'`) : écrire la clé et `known_hosts` depuis les secrets (jamais `StrictHostKeyChecking=no`), puis `ssh` → `cd /opt/prl-folio/deploiement && IMAGE=ghcr.io/...:${{ github.sha }} ./mettre-a-jour.sh`.
- [ ] **Step 3: Vérifier le périmètre (Review Focus 4)** : `grep -nE "compose (down|rm)|scout-card-|agaplus" .github/workflows/*.yml deploiement/*.sh` → aucune sortie, et chaque commande `docker compose` contient `-p prl-folio`.
- [ ] **Step 4: Commit** — `git add .github && git commit -m "ci: tests, image et déploiement"`

---

### Task 10: Publication — ⚠️ actions de Pepe

Rien ici n'est fait sans l'accord explicite de Pepe à chaque étape (action publique ou sur son serveur).

- [ ] **Step 1:** Avec l'accord de Pepe : créer le dépôt **public** `prl-folio` sur son compte GitHub, `git remote add origin …`, `git push -u origin main`. Vérifier que `ci.yml` et le job `image` passent au vert.
- [ ] **Step 2:** Quand Pepe a choisi et acheté le domaine : remplacer `DOMAINE_PORTFOLIO` dans le guide, ajouter `og:url`/`og:image` absolus dans `index.html` si souhaité.
- [ ] **Step 3:** Pepe (ou Claude avec son accord, par SSH) suit `deploiement/LISEZ-MOI-DEPLOIEMENT.md` sur le VPS ; Pepe renseigne les secrets GitHub et passe `DEPLOIEMENT_ACTIF` à `true`.
- [ ] **Step 4:** Ouvrir le domaine en HTTPS, vérifier `/`, `/projets/aga`, `/nimporte-quoi` (→ page introuvable), et que https://aga-plus.com et https://ansg-conakry.com répondent toujours.
- [ ] **Step 5:** Lancer PageSpeed Insights (https://pagespeed.web.dev) sur `/` et `/projets/aga`, mobile et ordinateur : les 4 scores ≥ 90. Corriger sinon (nouvelle PR, redéploiement automatique).
