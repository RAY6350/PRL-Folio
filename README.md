# PRL-Folio

Portfolio de Pepe Raymond Lamah, administrateur systèmes et réseaux orienté DevOps : un site statique en français, pré-rendu, servi par nginx dans un conteneur Docker sur un VPS.

**Stack** : Angular 22 (pré-rendu statique), Tailwind CSS 4, Vitest ; image Docker nginx ; GitHub Actions (tests, image sur GHCR, déploiement).

## Lancer en local
```bash
cd Front/prl-folio && npm ci && npm start
```
Puis ouvrir http://localhost:4200.

## Tests et build
```bash
cd Front/prl-folio
npx ng test --watch=false
npx ng build
```

## Déploiement
Voir [deploiement/LISEZ-MOI-DEPLOIEMENT.md](deploiement/LISEZ-MOI-DEPLOIEMENT.md).
