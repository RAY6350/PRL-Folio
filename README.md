# PRL-Folio

Portfolio de Pepe Raymond Lamah, administrateur systèmes et réseaux orienté DevOps : un site en français rendu côté serveur, avec une administration pour modifier le contenu, en conteneurs Docker sur un VPS.

**Stack** : Angular 22 (rendu serveur Node), Tailwind CSS 4, Vitest ; API Spring Boot 4 (Java 21) ; PostgreSQL ; GitHub Actions (tests, deux images sur GHCR, déploiement).

## Lancer en local

**1. PostgreSQL** (une fois), en superutilisateur (`psql -U postgres`) :
```sql
CREATE ROLE prl_folio LOGIN PASSWORD 'prl_folio';
CREATE DATABASE prl_folio;
ALTER DATABASE prl_folio OWNER TO prl_folio;
```

**2. API** (`Back/prl-folio-api`, profil `dev`, port 8080), avec le compte admin créé au premier démarrage :
```bash
cd Back/prl-folio-api
export ADMIN_EMAIL=vous@example.com ADMIN_PASSWORD='au moins 12 caractères'
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```
Ou depuis Eclipse : lancer l'application avec le profil `dev` et ces deux variables d'environnement.

- Le port 8080 doit être libre ; sinon changer `server.port` et la cible de `Front/prl-folio/proxy.conf.json`.
- Sous Windows, si Tomcat refuse de démarrer, ajouter `-Djdk.net.unixdomain.tmpdir=C:/temp` (dossier existant, chemin court) aux arguments de la JVM.

**3. Front** :
```bash
cd Front/prl-folio && npm ci && npm start
```
Puis ouvrir http://localhost:4200 (`/api` est transmis à l'API) ; l'administration est sur http://localhost:4200/admin.

## Tests et build
```bash
cd Front/prl-folio && npx ng test --watch=false && npx ng build
cd Back/prl-folio-api && ./mvnw verify
```

## Déploiement
Voir [deploiement/LISEZ-MOI-DEPLOIEMENT.md](deploiement/LISEZ-MOI-DEPLOIEMENT.md).
