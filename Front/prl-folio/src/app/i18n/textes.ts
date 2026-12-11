import { computed, inject } from '@angular/core';
import { StatutCompetence, StatutProjet } from '../data/types';
import { LangueCourante } from './langue';

type Mode = 'auto' | 'manuel';
export interface EtapeCi { titre: string; detail: string; mode: Mode; code?: string; }

/** Textes de l'interface publique (le contenu, lui, vient de l'API). L'administration reste en français. */
const FR = {
  lang: 'fr',
  ogLocale: 'fr_FR',
  chemins: { accueil: '/', projets: '/projets', cv: '/cv', cvDevops: '/cv/devops' },
  titreAccueil: 'Pepe Raymond Lamah — Administrateur Systèmes et Réseaux',
  descriptionAccueil:
    'Administrateur Systèmes et Réseaux orienté DevOps : réseau FAI (cœur MikroTik, liaisons radio Ubiquiti), '
    + 'Linux, Windows Server, Docker et sites en production.',
  nouvelOnglet: ' (nouvel onglet)',
  pdf: ' au format PDF',
  /** Ajouté au lien du CV quand il n'existe pas dans la langue de la page. */
  cvAutreLangue: '',
  autreLangue: { code: 'EN', libelle: 'Read in English', lang: 'en' },
  entete: {
    allerAuContenu: 'Aller au contenu',
    navigation: 'Navigation principale',
    liens: { domaines: 'Domaines', projets: 'Projets', parcours: 'Parcours', contact: 'Contact' },
    themeNuit: 'Thème nuit',
    menu: 'Menu',
  },
  hero: {
    telechargerCv: 'Télécharger le CV',
    cvEnLigne: 'CV en ligne',
    contacter: 'Me contacter',
    specialites: 'Spécialités',
    reperesTitre: 'Repères',
    // Calculés sur les projets du site : rien d'écrit à la main.
    reperes: {
      enLigne: (n: number): string => (n > 1 ? 'applications en production' : 'application en production'),
      interne: (n: number): string => (n > 1 ? 'applications internes' : 'application interne'),
      labs: (n: number): string => (n > 1 ? 'laboratoires techniques' : 'laboratoire technique'),
    },
  },
  domaines: {
    titre: 'Compétences',
    legende: 'Légende des statuts',
    voirPreuve: 'Voir la preuve : ',
    statuts: { production: 'En production', lab: 'En laboratoire', apprentissage: 'En apprentissage' } as Record<StatutCompetence, string>,
  },
  projets: {
    titre: 'Projets',
    professionnels: 'Projets professionnels',
    labs: 'Laboratoires techniques',
    statuts: {
      'en-ligne': 'En production',
      'en-developpement': 'En développement',
      interne: 'Projet interne',
      lab: 'Laboratoire',
    } as Record<StatutProjet | 'lab', string>,
    misEnPlace: 'Mis en place',
    contribution: 'Ma contribution',
    technologies: 'Technologies',
    details: 'Détails',
    voirSite: 'Voir le site',
  },
  parcours: {
    titre: 'Parcours',
    groupes: { experience: 'Expériences', formation: 'Formations', 'formation-complementaire': 'Formations complémentaires' },
  },
  ceSite: {
    titre: 'Architecture & pipeline CI/CD',
    enBref:
      "En bref : je modifie le site sur mon PC et je l'envoie sur GitHub. Tout le reste — tests, construction, "
      + "mise en ligne et sauvegardes — se fait automatiquement, sans que j'aie à me connecter au serveur.",
    intro:
      'Ce site tourne sur mon VPS, dans des conteneurs Docker : un front Angular (rendu serveur sous Node), une API '
      + 'Spring Boot et une base PostgreSQL. Voici ce qui se passe à chaque mise à jour.',
    legende: 'Légende',
    auto: 'Automatisé',
    manuel: 'Manuel',
    operations: 'Opérations manuelles',
    uneFois: 'Faites une seule fois, à la main :',
    etapes: [
      { titre: 'Git push', detail: 'Je pousse sur la branche principale.', mode: 'manuel', code: 'git push origin main' },
      { titre: 'GitHub Actions', detail: 'Lancé à chaque push sur main.', mode: 'auto' },
      { titre: "Tests du front et de l'API", detail: 'Vitest (Angular) et JUnit (Spring Boot). Un test en échec arrête tout.', mode: 'auto' },
      { titre: 'Images Docker', detail: "Deux images : le front Node (rendu serveur) et l'API Spring Boot.", mode: 'auto' },
      { titre: 'GitHub Container Registry', detail: 'Publication des deux images, étiquetées par commit.', mode: 'auto' },
      { titre: 'Récupération sur le VPS', detail: 'Connexion SSH avec une clé limitée à une seule commande.', mode: 'auto', code: 'docker compose pull' },
      { titre: 'Déploiement Docker Compose', detail: "Seuls les conteneurs du portfolio sont remplacés. Si l'API ne démarre pas, le déploiement échoue.", mode: 'auto', code: 'docker compose up -d --wait' },
      { titre: 'En service', detail: 'nginx (TLS) → front Node → API Spring Boot → PostgreSQL.', mode: 'auto' },
      { titre: 'Sauvegardes de la base', detail: 'Avant chaque mise à jour et chaque nuit ; restauration par script.', mode: 'auto' },
    ] as EtapeCi[],
    manuelles: [
      'Préparer le VPS : utilisateur de déploiement, DNS, certificat TLS.',
      'Activer le déploiement automatique (variable GitHub).',
      'Restaurer une sauvegarde, si besoin, avec le script prévu.',
    ],
    schema: {
      titre: "Chaîne complète : de mon PC à GitHub, GitHub Actions et GHCR, puis le VPS : nginx, le front, l'API, PostgreSQL et les sauvegardes.",
      description:
        "Je pousse le code de mon PC vers GitHub. GitHub Actions teste le front et l'API et construit deux images, publiées sur GHCR. "
        + "Le VPS les récupère par docker compose pull. Sur le VPS, nginx (TLS) transmet les pages au front Node (rendu serveur) et "
        + "/api à l'API Spring Boot ; le front interroge aussi l'API, qui utilise PostgreSQL. La base est sauvegardée avant chaque "
        + 'mise à jour et chaque nuit, et se restaure par script.',
      monPc: 'Mon PC',
      depot: 'dépôt',
      rendu: 'rendu serveur',
      base: 'base de données',
      sauvegardes: 'Sauvegardes',
      restauration: '+ restauration',
    },
  },
  contact: {
    titre: 'Contact',
    base: (ville: string) => `Je suis basé à ${ville}. Pour un poste ou une mission, écrivez-moi.`,
    email: 'Email',
    reseau: 'Réseau professionnel',
    linkedin: 'Profil LinkedIn',
    cv: 'Curriculum vitae',
    telechargerCv: 'Télécharger le CV (PDF)',
  },
  formulaire: {
    titre: 'Envoyer un message',
    nom: 'Nom (obligatoire)',
    email: 'Email (obligatoire)',
    entreprise: 'Entreprise (facultatif)',
    message: 'Message (obligatoire)',
    aideMessage: 'Entre 20 et 3000 caractères.',
    piege: 'Site web (laisser vide)',
    envoi: 'Envoi en cours…',
    envoyer: 'Envoyer le message',
    succes: 'Merci, votre message est bien arrivé. Je vous réponds rapidement.',
    trop: 'Trop de messages envoyés. Réessayez dans une heure, ou écrivez-moi directement par email.',
    erreur: "L'envoi n'a pas fonctionné. Écrivez-moi directement par email.",
    invalide: 'Valeur invalide.',
    erreurs: {
      nom: 'Indiquez votre nom.',
      email: 'Indiquez votre adresse email.',
      emailInvalide: 'Adresse email invalide.',
      message: 'Écrivez votre message.',
      longueurMessage: 'Entre 20 et 3000 caractères.',
      max: (n: number) => `${n} caractères au maximum.`,
    },
  },
  pied: {
    administration: 'Administration',
    explorer: 'Explorer',
    cvTitre: 'CV',
    cvPdf: 'CV au format PDF',
    contact: 'Contact',
    cvEnLigne: 'CV en ligne',
    mesure: "Les visites sont comptées sans cookie et sans conserver l'adresse IP.",
  },
  cv: {
    onglet: 'Pepe Raymond Lamah — CV',
    description: 'Curriculum vitae, généré à partir du contenu du site : toujours à jour.',
    retour: 'Retour au site',
    enregistrer: 'Enregistrer en PDF',
    note: "Ce CV est généré à partir du contenu du site : il est toujours à jour. Pour l'enregistrer, choisissez « Enregistrer en PDF » dans la fenêtre d'impression.",
    contact: 'Contact',
    langues: 'Langues',
    // Repris du CV PDF de Pepe.
    languesListe: [
      { nom: 'Français', niveau: 'courant' },
      { nom: 'Anglais', niveau: 'technique' },
    ],
    legende: 'Statut des compétences :',
    enLigne: 'en ligne',
    choix: 'Version du CV',
    /** Deux présentations du même contenu : seuls l'ordre, le titre et le résumé changent. */
    orientations: {
      reseau: {
        libelle: 'CV Réseaux',
        titre: 'Administrateur Systèmes et Réseaux',
        resume:
          "Exploitation et supervision du réseau d'un fournisseur d'accès Internet : cœur MikroTik RouterOS v7, liaisons radio "
          + 'Ubiquiti, VLAN, routage statique et OSPF, supervision avec LibreNMS, Zabbix et Monitoror. Laboratoires Cisco, '
          + 'MikroTik et Active Directory pour compléter la pratique.',
      },
      devops: {
        libelle: 'CV DevOps',
        titre: '',
        resume:
          'Administrateur Systèmes et Réseaux orienté DevOps : je conteneurise, déploie et exploite mes applications sur mon '
          + 'propre VPS (Docker Compose, nginx et TLS, GitHub Actions, sauvegardes et restaurations scriptées), en plus de mon '
          + "travail d'exploitation réseau.",
      },
    },
  },
  projet: {
    filAriane: "Fil d'Ariane",
    autresProjets: 'Autres projets',
    precedent: 'Projet précédent',
    suivant: 'Projet suivant',
    contactTexte: 'Une question sur ce projet, ou un besoin similaire ?',
    contactLien: 'Me contacter',
    accueil: 'Accueil',
    labo: 'Laboratoire technique',
    professionnel: 'Projet professionnel',
    objectif: 'Objectif : ',
    interneCaptures: 'Application interne, non publiée : captures réalisées avec des données fictives.',
    interne: 'Application interne, non publiée.',
    environnement: 'Environnement',
    contexte: 'Contexte',
    probleme: 'Problème traité',
    fonctionnalites: 'Fonctionnalités principales',
    labRealisations: 'Mis en place',
    realisations: "Ce que j'ai fait",
    extraits: 'Extraits de configuration',
    exploitation: 'Déploiement et exploitation',
    architecture: 'Architecture de déploiement',
    captures: "Captures d'écran",
    schema: (etapes: string[], note?: string) =>
      `Architecture de déploiement : ${etapes.join(', puis ')}.` + (note ? ` À part : ${note}.` : ''),
  },
  introuvable: {
    onglet: 'Page introuvable — Pepe Raymond Lamah',
    titre: 'Page introuvable',
    texte: 'Cette adresse ne correspond à aucune page du site. Elle a peut-être changé ou été mal saisie.',
    retour: "Retour à l'accueil",
  },
  indisponible: {
    onglet: 'Site indisponible — Pepe Raymond Lamah',
    titre: 'Site indisponible',
    texte: 'Le site est momentanément indisponible. Réessayez dans quelques minutes.',
  },
};

export type Textes = typeof FR;

const EN: Textes = {
  lang: 'en',
  ogLocale: 'en_US',
  chemins: { accueil: '/en', projets: '/en/projects', cv: '/en/cv', cvDevops: '/en/cv/devops' },
  titreAccueil: 'Pepe Raymond Lamah — Systems and Network Administrator',
  descriptionAccueil:
    'Systems and Network Administrator with a DevOps focus: ISP network (MikroTik core, Ubiquiti radio links), '
    + 'Linux, Windows Server, Docker and sites in production.',
  nouvelOnglet: ' (new tab)',
  pdf: ' (PDF)',
  cvAutreLangue: ' (in French)',
  autreLangue: { code: 'FR', libelle: 'Lire en français', lang: 'fr' },
  entete: {
    allerAuContenu: 'Skip to content',
    navigation: 'Main navigation',
    liens: { domaines: 'Skills', projets: 'Projects', parcours: 'Background', contact: 'Contact' },
    themeNuit: 'Dark theme',
    menu: 'Menu',
  },
  hero: {
    telechargerCv: 'Download CV',
    cvEnLigne: 'Online résumé',
    contacter: 'Contact me',
    specialites: 'Specialties',
    reperesTitre: 'At a glance',
    reperes: {
      enLigne: (n: number): string => (n > 1 ? 'applications in production' : 'application in production'),
      interne: (n: number): string => (n > 1 ? 'internal applications' : 'internal application'),
      labs: (n: number): string => (n > 1 ? 'technical labs' : 'technical lab'),
    },
  },
  domaines: {
    titre: 'Skills',
    legende: 'Status legend',
    voirPreuve: 'See it in practice: ',
    statuts: { production: 'In production', lab: 'In a lab', apprentissage: 'Learning' },
  },
  projets: {
    titre: 'Projects',
    professionnels: 'Professional projects',
    labs: 'Technical labs',
    statuts: { 'en-ligne': 'In production', 'en-developpement': 'In development', interne: 'Internal project', lab: 'Lab' },
    misEnPlace: 'Built',
    contribution: 'My contribution',
    technologies: 'Technologies',
    details: 'Details',
    voirSite: 'Visit the site',
  },
  parcours: {
    titre: 'Background',
    groupes: { experience: 'Experience', formation: 'Education', 'formation-complementaire': 'Additional training' },
  },
  ceSite: {
    titre: 'Architecture & CI/CD pipeline',
    enBref:
      'In short: I edit the site on my PC and push it to GitHub. Everything else — tests, build, release and '
      + 'backups — happens automatically, without me having to log in to the server.',
    intro:
      'This site runs on my VPS, in Docker containers: an Angular front end (server-side rendering on Node), a Spring '
      + 'Boot API and a PostgreSQL database. Here is what happens on every update.',
    legende: 'Legend',
    auto: 'Automated',
    manuel: 'Manual',
    operations: 'Manual operations',
    uneFois: 'Done once, by hand:',
    etapes: [
      { titre: 'Git push', detail: 'I push to the main branch.', mode: 'manuel', code: 'git push origin main' },
      { titre: 'GitHub Actions', detail: 'Triggered on every push to main.', mode: 'auto' },
      { titre: 'Front-end and API tests', detail: 'Vitest (Angular) and JUnit (Spring Boot). One failing test stops everything.', mode: 'auto' },
      { titre: 'Docker images', detail: 'Two images: the Node front end (server-side rendering) and the Spring Boot API.', mode: 'auto' },
      { titre: 'GitHub Container Registry', detail: 'Both images are published, tagged by commit.', mode: 'auto' },
      { titre: 'Pull on the VPS', detail: 'SSH connection with a key restricted to a single command.', mode: 'auto', code: 'docker compose pull' },
      { titre: 'Docker Compose deployment', detail: 'Only the portfolio containers are replaced. If the API does not start, the deployment fails.', mode: 'auto', code: 'docker compose up -d --wait' },
      { titre: 'In service', detail: 'nginx (TLS) → Node front end → Spring Boot API → PostgreSQL.', mode: 'auto' },
      { titre: 'Database backups', detail: 'Before every update and every night; restore by script.', mode: 'auto' },
    ],
    manuelles: [
      'Prepare the VPS: deployment user, DNS, TLS certificate.',
      'Enable automatic deployment (GitHub variable).',
      'Restore a backup, if needed, with the provided script.',
    ],
    schema: {
      titre: 'Full chain: from my PC to GitHub, GitHub Actions and GHCR, then the VPS: nginx, the front end, the API, PostgreSQL and backups.',
      description:
        'I push the code from my PC to GitHub. GitHub Actions tests the front end and the API and builds two images, published on GHCR. '
        + 'The VPS pulls them with docker compose pull. On the VPS, nginx (TLS) passes pages to the Node front end (server-side '
        + 'rendering) and /api to the Spring Boot API; the front end also queries the API, which uses PostgreSQL. The database is '
        + 'backed up before every update and every night, and is restored by script.',
      monPc: 'My PC',
      depot: 'repository',
      rendu: 'server rendering',
      base: 'database',
      sauvegardes: 'Backups',
      restauration: '+ restore',
    },
  },
  contact: {
    titre: 'Contact',
    base: (ville: string) => `I am based in ${ville}. For a job or an assignment, get in touch.`,
    email: 'Email',
    reseau: 'Professional network',
    linkedin: 'LinkedIn profile',
    cv: 'Curriculum vitae',
    telechargerCv: 'Download CV (PDF)',
  },
  formulaire: {
    titre: 'Send a message',
    nom: 'Name (required)',
    email: 'Email (required)',
    entreprise: 'Company (optional)',
    message: 'Message (required)',
    aideMessage: 'Between 20 and 3,000 characters.',
    piege: 'Website (leave empty)',
    envoi: 'Sending…',
    envoyer: 'Send message',
    succes: 'Thank you, your message has arrived. I will get back to you soon.',
    trop: 'Too many messages sent. Try again in an hour, or email me directly.',
    erreur: 'Sending failed. Please email me directly.',
    invalide: 'Invalid value.',
    erreurs: {
      nom: 'Enter your name.',
      email: 'Enter your email address.',
      emailInvalide: 'Invalid email address.',
      message: 'Write your message.',
      longueurMessage: 'Between 20 and 3,000 characters.',
      max: (n: number) => `${n} characters maximum.`,
    },
  },
  pied: {
    administration: 'Admin',
    explorer: 'Explore',
    cvTitre: 'Résumé',
    cvPdf: 'Résumé (PDF)',
    contact: 'Contact',
    cvEnLigne: 'Online résumé',
    mesure: 'Visits are counted without cookies and without keeping IP addresses.',
  },
  cv: {
    onglet: 'Pepe Raymond Lamah — Résumé',
    description: 'Résumé generated from the site content: always up to date.',
    retour: 'Back to the site',
    enregistrer: 'Save as PDF',
    note: 'This résumé is generated from the site content, so it is always up to date. To save it, choose "Save as PDF" in the print dialog.',
    contact: 'Contact',
    langues: 'Languages',
    languesListe: [
      { nom: 'French', niveau: 'fluent' },
      { nom: 'English', niveau: 'technical' },
    ],
    legende: 'Skill status:',
    enLigne: 'online',
    choix: 'Résumé version',
    orientations: {
      reseau: {
        libelle: 'Networking résumé',
        titre: 'Systems and Network Administrator',
        resume:
          "Operation and monitoring of an Internet service provider's network: MikroTik RouterOS v7 core, Ubiquiti radio links, "
          + 'VLAN, static routing and OSPF, monitoring with LibreNMS, Zabbix and Monitoror. Cisco, MikroTik and Active '
          + 'Directory labs to complete hands-on practice.',
      },
      devops: {
        libelle: 'DevOps résumé',
        titre: '',
        resume:
          'Systems and Network Administrator with a DevOps focus: I containerize, deploy and run my own applications on my own '
          + 'VPS (Docker Compose, nginx and TLS, GitHub Actions, scripted backups and restores), alongside my network '
          + 'operations work.',
      },
    },
  },
  projet: {
    filAriane: 'Breadcrumb',
    autresProjets: 'More projects',
    precedent: 'Previous project',
    suivant: 'Next project',
    contactTexte: 'A question about this project, or a similar need?',
    contactLien: 'Get in touch',
    accueil: 'Home',
    labo: 'Technical lab',
    professionnel: 'Professional project',
    objectif: 'Goal: ',
    interneCaptures: 'Internal application, not published: screenshots taken with fictitious data.',
    interne: 'Internal application, not published.',
    environnement: 'Environment',
    contexte: 'Context',
    probleme: 'Problem solved',
    fonctionnalites: 'Main features',
    labRealisations: 'Built',
    realisations: 'What I did',
    extraits: 'Configuration excerpts',
    exploitation: 'Deployment and operations',
    architecture: 'Deployment architecture',
    captures: 'Screenshots',
    schema: (etapes: string[], note?: string) =>
      `Deployment architecture: ${etapes.join(', then ')}.` + (note ? ` Separately: ${note}.` : ''),
  },
  introuvable: {
    onglet: 'Page not found — Pepe Raymond Lamah',
    titre: 'Page not found',
    texte: 'This address does not match any page on the site. It may have changed or been mistyped.',
    retour: 'Back to home',
  },
  indisponible: {
    onglet: 'Site unavailable — Pepe Raymond Lamah',
    titre: 'Site unavailable',
    texte: 'The site is temporarily unavailable. Please try again in a few minutes.',
  },
};

/** Textes de la langue de la page, à appeler dans un contexte d'injection. */
export function textes() {
  const langue = inject(LangueCourante).actuelle;
  return computed(() => (langue() === 'en' ? EN : FR));
}
