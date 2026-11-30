# PRL-Folio — Conception du portfolio

Date : 2026-11-30
Auteur : Pepe Raymond Lamah (décisions) / Claude (rédaction, choix marqués « mon choix »)

## 1. Intention

Un vrai portfolio pour décrocher un poste d'**Administrateur Systèmes et Réseaux orienté DevOps**.
Lecteur : un **recruteur** qui survole vite. En moins d'une minute il doit comprendre le profil
(réseau, systèmes, web, DevOps) et pouvoir **contacter** Pepe ou **télécharger le CV**.

Le portfolio est lui-même une preuve DevOps : conteneurisé, déployé par CI/CD sur le VPS
de Pepe, à côté des sites qu'il exploite déjà.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Intitulé visible en premier : « Administrateur Systèmes et Réseaux — orientation DevOps ».
- Le réseau pèse autant que le web et le DevOps (pas « un passé » avant le DevOps).
- Montrer les 3 sites réels comme preuves web **et** DevOps : AGA, ANSG, Gestion RH.
- Contact en un clic (email, LinkedIn) + CV PDF téléchargeable, visibles dès l'arrivée.
- Mise en ligne automatique à chaque push sur `main`.

**Non-objectifs (v1)**
- Pas de backend : `Back/` reste vide. Pas de formulaire de contact, pas de CMS, pas de blog.
- Pas de version anglaise (mon choix : public francophone d'abord ; l'anglais s'ajoute plus tard).
- Pas de code source public des sites clients.

**Anti-objectifs (échec même si « ça marche »)**
- Une donnée réelle de LNS visible (salaire, coordonnées bancaires, nom d'employé) dans une capture.
- Couper ou casser AGA / ANSG sur le VPS partagé pendant un déploiement.
- Un secret (clé SSH, mot de passe) dans git.
- Un look « template générique » ou des barres de compétences en pourcentage.

## 3. Contraintes

- Angular 22 + Tailwind 4 + Vitest, projet existant `Front/prl-folio`. Conventions de `Front/prl-folio/AGENTS.md`
  (standalone, signals, `input()`, OnPush par défaut, `NgOptimizedImage`, AXE + WCAG AA).
- VPS Contabo (IP gardée hors du dépôt) déjà partagé : le nginx de scout-card (ports 80/443) fait reverse proxy
  pour ANSG et AGA. Règles de `Auto-AGA/deploiement/LISEZ-MOI-DEPLOIEMENT.md` : sauvegarder la conf nginx,
  `nginx -t`, puis `nginx -s reload` ; ne jamais arrêter les conteneurs `scout-card-*`.
- Liens en ligne et captures autorisés ; code des sites non public.
- Gestion RH : captures uniquement avec données fictives (le projet a déjà `donnees-test-techniciens-reseau.py`).

## 4. Approches envisagées

| | Approche | Pour | Contre |
|---|---|---|---|
| **A (retenue)** | Angular statique pré-rendu, Docker + nginx sur le VPS, CI/CD GitHub Actions | Simple, rapide, rien à sécuriser côté serveur ; le déploiement devient une preuve DevOps | Pas de formulaire de contact (email/LinkedIn suffisent) |
| B | Angular + API Spring Boot dans `Back/` (formulaire, admin) | Montre du Java | Le recruteur ne voit pas le back ; BDD, anti-spam, maintenance |
| C | Hébergement Vercel/Netlify + formulaire tiers | Mise en ligne la plus rapide | Perd l'argument « je déploie et j'exploite mes serveurs » |

Pepe a choisi **A**.

## 5. Contenu (source : CV réseau + projets dans `DEV PRL`)

**Identité** : Pepe Raymond Lamah, Conakry. Email, LinkedIn `linkedin.com/in/raymond-lamah`, photo du CV.

**Trois domaines** (mon choix de regroupement, le titre parle de « systèmes et réseaux ») :
1. **Réseau & Télécom** — MikroTik RouterOS v7 (bridge, VLAN filtering, statique, OSPF, BGP, firewall, NAT),
   Cisco IOS (VLAN, inter-VLAN, STP, OSPF, NAT), Ubiquiti, Wireshark, EVE-NG, GNS3, Packet Tracer,
   supervision LibreNMS / Zabbix / Monitoror / Nagios.
2. **Systèmes** — Windows Server (AD, GPO, DNS/DHCP), Ubuntu Server, VMware.
3. **DevOps & Web** — Docker / Docker Compose, nginx reverse proxy, TLS, sauvegardes/restaurations scriptées,
   Git (flux `dev` → `main`), GitHub Actions, Python ; Angular, Spring Boot, PostgreSQL.

**Projets en production** — chaque fiche a deux volets : *l'application* et *le déploiement / l'exploitation*.

| Projet | Quoi | Lien | Volet DevOps |
|---|---|---|---|
| AGA | Plateforme d'auto-école (Angular + Spring Boot) | https://aga-plus.com | Docker Compose isolé (`agaplus-prod`), derrière le nginx partagé, sauvegarde auto avant mise à jour, scripts de restauration, flux `dev`→`main` |
| MyANSG | Plateforme de l'Association Nationale des Scouts de Guinée (Angular + Spring Boot + PostgreSQL) | https://ansg-conakry.com | Compose postgres/backend/frontend, nginx + TLS (`renew-cert.sh`), CI GitHub Actions (tests + build) |
| Gestion RH (LNS) | SIRH : personnel, contrats, présence, paie / bulletins (Angular 22 + Spring Boot) | aucun (interne) | Captures fictives seulement |

**Labs** : domaine Active Directory complet + GPO (VMware) ; serveurs Ubuntu + supervision (Zabbix, LibreNMS, Monitoror) ;
labs MikroTik / Cisco (EVE-NG, GNS3).

**Expérience** : Administrateur Réseau, Leadernet Service (FAI), depuis juil. 2025 ;
Monitoring services et réseau, Orange Guinée, juil.–sept. 2024 ;
stages 2023 (Chaaben Group, blockchain PoW) et 2020 (URAPOP, analyse de vulnérabilités web).

**Formation** : Mastère Systèmes de Télécommunications et Réseaux (FST Tunis, 2024) ; Licence Informatique (FST, 2020) ;
MikroTik MTCNA + MTCRE (2025–2026) ; Windows Server 2022, Dépannage réseaux (LinkedIn Learning, 2025).

## 6. Structure du site (mon choix, à valider sur maquette)

Page d'accueil, une seule page longue, ordre pensé pour le survol :

```
[Nav]  Pepe R. Lamah        Domaines  Projets  Parcours  Contact   [CV ⬇]
──────────────────────────────────────────────────────────────────────────
[Hero]  photo · « Administrateur Systèmes et Réseaux — orientation DevOps »
        une phrase : FAI, MikroTik/Ubiquiti, Linux, sites en prod sur mon VPS
        [Télécharger le CV]  [M'écrire]  [LinkedIn]
[Domaines]   3 cartes : Réseau & Télécom | Systèmes | DevOps & Web
             chaque carte : compétences clés + « voir la preuve » → projet/lab
[Projets]    AGA | MyANSG | Gestion RH  (capture, 1 phrase, stack, lien)
             + Labs (AD/GPO, supervision Linux, labs MikroTik/Cisco)
[Parcours]   frise : expériences + formations + certifications
[Ce site]    schéma : git push → GitHub Actions → image → VPS (nginx → conteneur)
[Contact]    email, LinkedIn, CV
```

Pages de détail pré-rendues : `/projets/aga`, `/projets/ansg`, `/projets/gestion-rh` —
contexte, ce que j'ai fait, stack, galerie de captures, schéma d'architecture de déploiement, lien en ligne.

## 7. Comment c'est construit (décidé)

- **Front** : Angular 22 en sortie **statique pré-rendue** (`@angular/ssr`, `outputMode: 'static'`) pour un
  chargement instantané et de bons aperçus de lien (LinkedIn). Routes paresseuses pour les fiches projet.
- **Contenu** : constantes TypeScript typées dans `src/app/data/` (profil, compétences, projets, parcours).
  Pas de CMS : modifier un fichier + push = mise à jour.
- **Fichiers** : CV dans `public/cv-pepe-raymond-lamah.pdf`, captures dans `public/images/projets/<slug>/`.
- **Conteneur** : Dockerfile multi-étapes (build Node → `nginx:alpine` qui sert `dist/.../browser`).
- **Hébergement** : un conteneur `prl-folio` sur le VPS, joint au même principe qu'AGA : le nginx de scout-card
  ajoute un `server` pour le domaine du portfolio et transmet au conteneur. Certificat TLS par le même mécanisme
  que les autres sites.
- **CI/CD (GitHub Actions)** :
  - sur PR et push : `npm ci`, tests, build ;
  - sur `main` : construire l'image, la pousser sur GHCR, puis SSH sur le VPS → `docker compose pull && up -d`
    du seul service `prl-folio`. Clé SSH et hôte en secrets GitHub, jamais dans git.
- **Qualité** : AXE sans erreur, WCAG AA (contraste, focus visible, navigation clavier), Lighthouse ≥ 90.
- **Tests** : un test Vitest qui vérifie que chaque projet a un slug unique, une capture et une description ;
  le build pré-rendu sert de test des routes.

## 8. Laissé au développeur

- Direction visuelle exacte (couleurs, typo, animations sobres), à valider sur une maquette avant de tout construire.
- Découpage précis des composants, textes de détail des fiches (à relire par Pepe).
- Schémas d'architecture (SVG inline).

## 9. Décisions de Pepe (relecture)

- **Domaine** : pas encore décidé. On construit et on prépare le pipeline avec un nom provisoire
  (`DOMAINE_PORTFOLIO` en variable) ; l'étape de mise en ligne attend le domaine.
- **Téléphone** : **non affiché** sur le site. Contact public = email + LinkedIn ; le numéro reste dans le CV PDF.
- **Dépôt du portfolio** : **public** sur GitHub (Dockerfile et workflow visibles comme preuve DevOps).
  Conséquence : aucun secret, IP de VPS ou chemin serveur en dur dans le dépôt ; tout passe par les secrets GitHub.

## 10. Mes choix (à vérifier en lisant)

- Français seulement en v1.
- Regroupement en 3 domaines : Réseau & Télécom / Systèmes / DevOps & Web.
- Page d'accueil unique + une page par projet.
- Pré-rendu statique via `@angular/ssr` (seule dépendance ajoutée).
- Captures d'AGA et MyANSG prises par Claude sur les sites en ligne ; captures Gestion RH fournies par Pepe
  (appli lancée avec les données fictives).
- La photo vient du CV, sauf si Pepe fournit une meilleure image.
