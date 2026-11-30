import { Projet } from './types';

export const PROJETS: Projet[] = [
  {
    slug: 'aga',
    nom: 'AGA',
    type: 'production',
    resume: 'Plateforme de gestion d\'auto-école en production, que je déploie et exploite sur mon VPS.',
    contexte:
      'AGA est une plateforme d\'auto-école en ligne sur aga-plus.com. Elle tourne sur un VPS Contabo partagé avec '
      + 'd\'autres sites : chaque mise à jour doit se faire sans les couper.',
    realisations: [
      'Application web : front Angular, API Spring Boot, base PostgreSQL 16.',
      'Mise en production sur aga-plus.com, en HTTPS.',
    ],
    exploitation: [
      'J\'ai isolé l\'application dans sa propre pile Docker Compose (agaplus-prod) : base de données, API et front servi par nginx.',
      'Aucun port publié : le trafic passe par le nginx reverse proxy déjà en place sur le VPS, via un réseau Docker interne.',
      'Certificats Let\'s Encrypt (certbot) renouvelés automatiquement.',
      'Sauvegarde de la base avant chaque mise à jour et chaque nuit, avec une copie chiffrée hors du serveur (rclone).',
      'Scripts de restauration de la base.',
      'Flux Git dev → main pour séparer le développement de la production.',
      'Journaux Docker plafonnés et limites mémoire, pour ne pas gêner les autres sites du serveur.',
    ],
    stack: ['Angular', 'Spring Boot', 'PostgreSQL 16', 'Docker Compose', 'nginx', 'Let\'s Encrypt', 'rclone'],
    architecture: {
      etapes: [
        'Visiteur (HTTPS)',
        'nginx de scout-card (TLS, reverse proxy)',
        'pile Docker agaplus-prod : web nginx → API Spring Boot → PostgreSQL',
      ],
      note: 'sauvegarde nocturne + copie chiffrée hors serveur (rclone)',
    },
    lien: 'https://aga-plus.com',
    captures: [
      {
        src: '/images/projets/aga/1.webp',
        alt: 'Page d\'accueil d\'AGA : menu Accueil, Formations, Services, Véhicules, À propos et Contact ; titre '
          + '« Prenez le volant. Nous vous accompagnons. » sur la photo d\'une personne en apprentissage au volant, '
          + 'boutons « Découvrir nos formations » et « Rejoindre AGA ».',
        largeur: 1440,
        hauteur: 900,
      },
    ],
  },
  {
    slug: 'ansg',
    nom: 'MyANSG',
    type: 'production',
    resume: 'Plateforme de l\'Association Nationale des Scouts de Guinée, conteneurisée et testée à chaque push.',
    contexte: 'MyANSG est la plateforme en ligne de l\'Association Nationale des Scouts de Guinée, sur ansg-conakry.com.',
    realisations: [
      'Application web : front Angular, API Spring Boot, base PostgreSQL 17.',
      'Connexion avec un compte Google.',
      'Envoi d\'emails transactionnels.',
    ],
    exploitation: [
      'Pile Docker Compose : PostgreSQL, backend et frontend.',
      'nginx en reverse proxy avec TLS, et script de renouvellement du certificat (renew-cert.sh).',
      'Intégration continue GitHub Actions : tests et build à chaque push et à chaque pull request.',
    ],
    stack: ['Angular', 'Spring Boot', 'PostgreSQL 17', 'Docker Compose', 'nginx', 'GitHub Actions'],
    architecture: {
      etapes: ['Visiteur (HTTPS)', 'nginx + TLS', 'frontend Angular → backend Spring Boot → PostgreSQL 17'],
    },
    lien: 'https://ansg-conakry.com',
    captures: [
      {
        src: '/images/projets/ansg/1.webp',
        alt: 'Page d\'accueil de MyANSG : titre « Vivez l\'aventure scoute avec ANSG », inscription annuelle et paiement '
          + 'via Orange Money, boutons « Inscription annuelle » et « Créer un compte », sur une photo de l\'Assemblée Générale Élective.',
        largeur: 1440,
        hauteur: 900,
      },
    ],
  },
  {
    slug: 'gestion-rh',
    nom: 'Gestion RH',
    type: 'production',
    resume: 'SIRH interne : personnel, contrats, présence, paie et bulletins.',
    contexte:
      'Gestion RH est un SIRH interne développé pour Leadernet Service (LNS). Il n\'est pas publié en ligne.',
    realisations: [
      'Gestion du personnel et des contrats (CDI, CDD).',
      'Suivi de la présence.',
      'Paie et édition des bulletins.',
      'Scripts Python pour générer les contrats et importer les données.',
    ],
    exploitation: [],
    stack: ['Angular 22', 'Spring Boot', 'Python'],
    lien: null,
    captures: [],
  },
  {
    slug: 'lab-active-directory',
    nom: 'Lab Active Directory',
    type: 'lab',
    resume: 'Domaine Active Directory complet sous VMware : GPO, DNS et DHCP sur Windows Server 2022.',
    contexte: 'Lab personnel pour pratiquer l\'administration d\'un domaine Windows de bout en bout.',
    realisations: [
      'Domaine Active Directory complet sur Windows Server 2022, virtualisé sous VMware.',
      'Stratégies de groupe (GPO).',
      'Services DNS et DHCP.',
    ],
    exploitation: [],
    stack: ['Windows Server 2022', 'Active Directory', 'GPO', 'DNS', 'DHCP', 'VMware'],
    lien: null,
    captures: [],
  },
  {
    slug: 'lab-supervision-linux',
    nom: 'Lab supervision Linux',
    type: 'lab',
    resume: 'Serveurs Ubuntu supervisés avec Zabbix, LibreNMS et Monitoror.',
    contexte: 'Lab personnel pour installer des serveurs Linux et mettre en place leur supervision.',
    realisations: [
      'Installation et configuration de serveurs Ubuntu Server.',
      'Supervision avec Zabbix et LibreNMS.',
      'Écran de supervision avec Monitoror.',
    ],
    exploitation: [],
    stack: ['Ubuntu Server', 'Zabbix', 'LibreNMS', 'Monitoror'],
    lien: null,
    captures: [],
  },
  {
    slug: 'lab-mikrotik-cisco',
    nom: 'Labs MikroTik et Cisco',
    type: 'lab',
    resume: 'Topologies MikroTik RouterOS v7 et Cisco IOS sur EVE-NG, GNS3 et Packet Tracer.',
    contexte: 'Préparation des certifications MikroTik MTCNA et MTCRE, et pratique du routage et de la commutation.',
    realisations: [
      'MikroTik RouterOS v7 : bridge, VLAN filtering, OSPF, BGP, firewall, NAT.',
      'Cisco IOS : VLAN, routage inter-VLAN, STP, OSPF, NAT.',
      'Topologies montées sur EVE-NG, GNS3 et Packet Tracer.',
    ],
    exploitation: [],
    stack: ['MikroTik RouterOS v7', 'Cisco IOS', 'EVE-NG', 'GNS3', 'Packet Tracer'],
    lien: null,
    captures: [],
  },
];

export function trouverProjet(slug: string): Projet | undefined {
  return PROJETS.find(p => p.slug === slug);
}
