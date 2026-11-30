import { Profil } from './types';

export const PROFIL: Profil = {
  nom: 'Pepe Raymond Lamah',
  titre: 'Administrateur Systèmes et Réseaux — orientation DevOps',
  accroche:
    'J\'administre le réseau d\'un fournisseur d\'accès à Internet (cœur de réseau 100 % MikroTik, liaisons radio Ubiquiti), je gère des serveurs Linux '
    + 'et je déploie mes sites en production sur mon propre VPS.',
  ville: 'Conakry, Guinée',
  email: 'raymondlamah@gmail.com',
  linkedin: 'https://www.linkedin.com/in/raymond-lamah', // à faire confirmer par Pepe (adresse coupée sur deux lignes dans le CV)
  cv: '/cv-pepe-raymond-lamah.pdf',
  photo: { src: '/images/pepe-raymond-lamah.webp', alt: 'Portrait de Pepe Raymond Lamah', largeur: 480, hauteur: 480 },
};
