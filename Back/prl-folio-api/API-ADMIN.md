# API d'administration

Toutes les routes `/api/admin/**` exigent la session admin (cookie `JSESSIONID`, obtenu par
`POST /api/admin/connexion`). Sans session : **401** `{"erreur":"Authentification requise."}`.

Les mutations (POST, PUT, DELETE) exigent aussi le jeton CSRF : renvoyer la valeur du cookie `XSRF-TOKEN`
dans l'en-tête `X-XSRF-TOKEN` (fait par défaut par `HttpClient` d'Angular, pour les URL relatives). Le cookie est posé par toute
réponse `/api/admin/**`, par exemple `GET /api/admin/moi` juste après la connexion.
Sans jeton : **403** `{"erreur":"Accès refusé."}`.

## Conventions

- JSON en UTF-8, champs en français, dates ISO 8601 (`"2026-11-30"`, `"2026-11-30T10:00:00Z"`).
- **400** erreur de saisie : `{"erreurs": {"<champ>": "<message en français>"}}`. Pour un élément de liste, le
  champ est indexé : `"competences[1]"`, `"captures[0].alt"`. Plusieurs champs peuvent être en erreur à la fois
  (validation de forme) ; les contrôles métier (téléphone, preuve inconnue…) renvoient un seul champ.
- **409** slug déjà pris : `{"erreurs": {"slug": "Ce slug est déjà utilisé."}}`.
- **413** fichier de plus de 5 Mo : `{"erreurs": {"fichier": "Le fichier dépasse 5 Mo."}}`.
- **404** ressource inconnue (corps d'erreur standard de Spring Boot).
- Les listes (`competences`, `realisations`…) sont obligatoires : envoyer `[]` plutôt que `null`. Les textes sont
  enregistrés sans espaces de début et de fin.

## Version anglaise (`en`)

Profil, domaines, projets et étapes du parcours portent un objet `en` (ou `null`) : leur traduction, servie par
l'API publique avec `?lang=en` (`/api/public/profil?lang=en`, etc.). Tout y est facultatif : un texte vide ou une liste
vide retombe sur le français.

- Profil : `{ "titre", "accroche", "ville", "photoAlt" }` (même refus des numéros de téléphone, sur `en.titre`, etc.).
- Domaine : `{ "titre", "resume", "competences": ["…"] }`.
- Projet : `{ "nom", "resume", "probleme", "contexte", "fonctionnalites", "realisations", "exploitation",
  "architecture", "architectureNote", "extraits", "captures" }`.
- Étape : `{ "titre", "organisation", "lieu", "periode", "points" }`.

Listes **alignées** (`competences`, `extraits` = titres, `captures` = textes alternatifs) : l'élément i traduit
l'élément i du français, qui garde le reste (statut, code, image). Les autres listes remplacent la liste française.

À l'envoi : `en` **absent ou `null` = traduction inchangée** ; un objet tout vide l'efface. L'API rogne les textes,
remplace les vides par `null` et retire les vides en fin de liste alignée.

## Session

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| POST | `/api/admin/connexion` | `{email, motDePasse, code}` | 204 + cookie de session ; 401 ; 429 après 5 échecs (15 min). `code` : 6 chiffres (TOTP), exigé si `ADMIN_TOTP_SECRET` est défini |
| GET | `/api/admin/moi` | | `{email}` (pose aussi le cookie `XSRF-TOKEN`) |
| POST | `/api/admin/deconnexion` | | 204 |

## Profil

`GET /api/admin/profil` → 200

```json
{ "nom": "…", "titre": "…", "accroche": "…", "ville": "…", "email": "…", "linkedin": "https://…",
  "photoId": "00000000-0000-4000-8000-000000000001" }
```

`PUT /api/admin/profil` — même corps → 200 avec le profil enregistré.

- Tous les champs sont obligatoires ; `email` valide ; `linkedin` commence par `https://`.
- `photoId` obligatoire : identifiant d'une **image** téléversée (`POST /api/admin/fichiers`, `usage=image`),
  sinon 400 sur `photoId`. Le texte alternatif de la photo n'est pas modifiable ici (il reste celui de la v1).
- Aucun champ ne doit contenir de numéro de téléphone (`\+?\d[\d\s.-]{7,}\d`) : 400
  `{"erreurs":{"accroche":"Le profil public ne doit pas contenir de numéro de téléphone."}}`.
- L'ancienne photo, si plus rien ne l'utilise, est supprimée (base et disque).

## Domaines

`GET /api/admin/domaines` → 200, les 3 domaines dans l'ordre du site :

```json
[ { "id": "reseau", "titre": "…", "resume": "…", "competences": [{ "texte": "…", "statut": "production" }], "preuves": ["aga", "lab-mikrotik-cisco"] } ]
```

`preuves` : slugs des projets, **publiés ou non** (le site public masque les non publiés).

`GET /api/admin/domaines/{id}` → 200, un domaine (même forme) ; 404 si `id` n'est pas
`reseau`, `systemes` ou `devops-web`.

`PUT /api/admin/domaines/{id}` — corps `{titre, resume, competences[], preuves[]}` (`id` du corps ignoré) → 200
(4 domaines fixes : `reseau`, `systemes`, `devops-web`, `supervision`. Chaque compétence est `{texte, statut}`,
`statut` ∈ `production` | `lab` | `apprentissage` ; erreurs indexées `competences[1].texte`, `competences[2].statut`.)
avec le domaine enregistré. `preuves` dans l'ordre voulu ; slug inconnu ou en double → 400 sur `preuves`.

## Projets

Forme renvoyée (`ProjetAdmin`) :

```json
{
  "id": 1, "ordre": 1, "publie": true,
  "slug": "aga", "nom": "AGA", "type": "production", "statut": "en-ligne",
  "resume": "…", "probleme": "…", "contexte": "…", "fonctionnalites": ["…"],
  "realisations": ["…"], "exploitation": ["…"], "stack": ["Angular"],
  "lien": "https://aga-plus.com",
  "architecture": { "etapes": ["…"], "note": "…" },
  "captures": [ { "fichierId": "…", "alt": "…", "ordre": 0, "src": "/api/fichiers/…", "largeur": 1440, "hauteur": 900 } ]
}
```

`architecture` vaut `null` sans étapes ; `note` est absente si vide ; `lien`, `statut` et `probleme` peuvent être `null`.
`extraits` : `[{ "titre": "…", "code": "…" }]` (extraits de configuration des labs, affichés en blocs de code).

Corps envoyé (`ProjetSaisi`) : le `Projet` du front + `publie`, et des captures qui désignent des fichiers :

```json
{
  "slug": "lab-reseau", "nom": "…", "type": "lab", "statut": null, "resume": "…", "probleme": null, "contexte": "…",
  "fonctionnalites": [], "realisations": [], "exploitation": [], "stack": [],
  "extraits": [ { "titre": "Pare-feu", "code": "/ip firewall filter print" } ], "lien": null,
  "architecture": { "etapes": ["…"], "note": "…" },
  "publie": true,
  "captures": [ { "fichierId": "…", "alt": "Texte alternatif", "ordre": 0 } ]
}
```

- `slug` : minuscules, chiffres et tirets (`lab-reseau`) ; unique, sinon **409**.
- `statut` : `en-ligne`, `en-developpement`, `interne` ou `null`. `probleme` : texte ou `null` (vide = `null`).
- `fonctionnalites` et `extraits` : facultatifs (absents = listes vides) ; chaque extrait a un `titre` et un `code`
  non vides (sinon 400 sur `extraits[i].titre` / `extraits[i].code`).
- `type` : `production` ou `lab`. `lien` : `null` ou une adresse `http(s)://`. `architecture` : `null` possible.
- Chaque capture : `fichierId` d'une image téléversée (sinon 400 sur `captures`) et `alt` non vide (sinon 400
  sur `captures[i].alt`). Les captures sont rangées selon `ordre`, puis renumérotées 0, 1, 2…

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| GET | `/api/admin/projets` | | 200, `[ProjetAdmin]` : tous, publiés ou non, par `ordre` |
| POST | `/api/admin/projets` | `ProjetSaisi` | 201, `ProjetAdmin` (ajouté en dernier) |
| PUT | `/api/admin/projets/{id}` | `ProjetSaisi` | 200, `ProjetAdmin` ; 404 |
| DELETE | `/api/admin/projets/{id}` | | 204 ; 404 |
| PUT | `/api/admin/projets/ordre` | `[id, id, …]` | 204 ; 400 sur `ordre` si la liste ne contient pas chaque projet une fois |

- `publie: false` retire le projet du site public (404 sur sa page, absent des listes et des preuves).
- Supprimer un projet le retire des preuves des domaines (renumérotées sans trou), supprime ses captures, et les
  fichiers que plus rien n'utilise (base et disque). Retirer une capture par PUT fait de même pour son fichier.

## Parcours

Forme renvoyée (`EtapeAdmin`) :

```json
{ "id": 3, "categorie": "formation", "titre": "…", "organisation": "…", "lieu": "…", "periode": "…",
  "points": ["…"], "ordre": 1 }
```

Corps envoyé : même forme sans `id` ; `categorie` ∈ `experience`, `formation`, `formation-complementaire`.
`ordre` (rang dans la catégorie) est facultatif : à la création, l'étape va en fin de catégorie ; à la
modification, il reste inchangé.

| Méthode | Route | Réponse |
|---|---|---|
| GET | `/api/admin/parcours` | 200, toutes les étapes dans l'ordre du site |
| POST | `/api/admin/parcours` | 201, `EtapeAdmin` |
| PUT | `/api/admin/parcours/{id}` | 200, `EtapeAdmin` ; 404 |
| DELETE | `/api/admin/parcours/{id}` | 204 ; 404 |

## Fichiers et CV

`POST /api/admin/fichiers` — `multipart/form-data` avec la part `fichier` et le champ `usage` (`image` ou `cv`)
→ 201 :

```json
{ "id": "…", "src": "/api/fichiers/…", "largeur": 1440, "hauteur": 900 }
```

- Type détecté par les premiers octets (jamais le nom ni le Content-Type) : `usage=image` → WebP, PNG ou JPEG ;
  `usage=cv` → PDF. SVG, HTML, GIF et le reste → 400 sur `fichier`. Image dont l'en-tête est illisible → 400.
- Pour un PDF, `src`, `largeur` et `hauteur` valent `null` (le CV n'est servi que par `/api/cv`).
- Plus de 5 Mo → 413. Usage absent ou autre → 400 sur `usage`. Rien n'est écrit en cas de refus.
- Un fichier téléversé sert ensuite par son `id` : `photoId` du profil, `fichierId` d'une capture ou du CV.

`POST /api/admin/fichiers/photo-origine` (sans corps) → 201 `{id, src, largeur: 480, hauteur: 480}` : recrée la
photo d'origine (celle du CV) comme nouveau fichier. Le profil n'est pas modifié : envoyer ensuite `photoId` dans
`PUT /api/admin/profil`.

`PUT /api/admin/cv` — `{"fichierId": "…"}` (un PDF téléversé, sinon 400 sur `fichierId`) → 204. L'ancien CV,
s'il n'est plus utilisé, est supprimé.

CV anglais : `PUT /api/admin/cv` avec `{ "fichierId": "…", "langue": "en" }` (sans `langue` : CV français). Servi par
`GET /api/cv/en` (404 s'il n'y en a pas) et compté avec le français ; `GET /api/public/profil?lang=en` renvoie alors
`"cv": "/api/cv/en", "cvLangue": "en"`, sinon `"cv": "/api/cv", "cvLangue": "fr"`.

## Messages

`GET /api/admin/messages` (`?nonLus=true` : seulement les non lus) → 200, du plus récent au plus ancien :

```json
[ { "id": 12, "nom": "…", "email": "…", "entreprise": null, "texte": "…", "recuLe": "2026-11-30T10:00:00Z", "lu": false } ]
```

`texte` est brut : l'afficher comme du texte (interpolation Angular), jamais en `innerHTML`.

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| PUT | `/api/admin/messages/{id}/lu` | `{"lu": true}` | 204 ; 400 si `lu` manque ; 404 |
| DELETE | `/api/admin/messages/{id}` | | 204 ; 404 |

## Statistiques

`GET /api/admin/stats?jours=30` (défaut 30, de 1 à 365 sinon 400 sur `jours`) : les `jours` derniers jours,
aujourd'hui compris (fuseau Africa/Conakry) → 200 :

```json
{
  "vuesParJour": [ { "date": "2026-11-30", "total": 4 } ],
  "vuesParPage": [ { "chemin": "/", "total": 3 }, { "chemin": "/projets/aga", "total": 1 } ],
  "cvParJour":   [ { "date": "2026-11-30", "total": 1 } ],
  "messagesNonLus": 2,
  "sources":   [ { "valeur": "ref:linkedin", "total": 6 }, { "valeur": "google.com", "total": 3 }, { "valeur": "direct", "total": 2 } ],
  "appareils": [ { "valeur": "mobile", "total": 8 }, { "valeur": "ordinateur", "total": 3 } ],
  "visiteursParJour": [ { "date": "2026-11-30", "total": 2 } ]
}
```

- **Mesure d'audience** (`POST /api/stats/vue`, publique, toujours 204) : une page vue `{ "chemin", "entree"?, "ref"?,
  "referent"? }` ou un signe d'intérêt `{ "action" }` (`courriel`, `linkedin`, `site`, `pdf`). Une même page ou une même
  action compte **une fois par visiteur et par jour** (un rechargement ne recompte pas). La provenance (`ref` = lien de
  suivi `/?ref=linkedin`, `[a-z0-9_-]{1,40}`, sinon `referent` = nom du site d'origine, sinon « direct ») et l'appareil
  sont notés à la première arrivée du jour (`entree: true`). Au plus 100 provenances différentes par jour (les suivantes
  sous « autres »). Robots ignorés. Côté site : une page n'est envoyée qu'après 5 s à l'écran, et le navigateur du
  propriétaire (connecté à l'administration) n'envoie rien.
- `actions` : `[ { "valeur": "courriel", "total": 2 } ]`, nombre de visiteurs (par jour) ayant fait chaque action.
- `DELETE /api/admin/stats` (204) : remise à zéro des vues, visiteurs, provenances, actions et téléchargements du CV.
  Les messages ne sont pas touchés.
- `visiteursParJour` : visiteurs différents chaque jour, comptés avec une empreinte (hachage de l'IP et du navigateur,
  sel aléatoire gardé en mémoire pour la journée). Ni cookie, ni IP conservée ; un visiteur qui revient un autre jour
  compte à nouveau, et un redémarrage de l'API peut compter deux fois le même visiteur dans la journée.

Chaque visite du journal porte aussi `ville` et `reseau` (approximatifs, `null` si inconnus), tirés des bases DB-IP
« lite » placées dans l'image (`app.geo-dir`). Le CV téléchargé compte une fois par personne et par jour, sans les robots
ni l'administrateur connecté.

- Les jours sans vue (ou sans téléchargement) sont **absents** de `vuesParJour` / `cvParJour` : le front complète
  par 0 pour dessiner les barres. Listes par date croissante.
- `vuesParPage` : du plus vu au moins vu. `messagesNonLus` : tous les messages non lus, sans limite de date.
