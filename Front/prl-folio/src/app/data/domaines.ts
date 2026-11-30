import { Domaine } from './types';

export const DOMAINES: Domaine[] = [
  {
    id: 'reseau',
    titre: 'Réseau & Télécom',
    resume: "J'exploite au quotidien le réseau d'un fournisseur d'accès à Internet, bâti sur MikroTik avec des liaisons radio Ubiquiti, et je monte mes propres labs de routage et de commutation.",
    competences: [
      'MikroTik RouterOS v7 : bridge, VLAN filtering, routage statique, OSPF, BGP, firewall, NAT',
      'Cisco IOS : VLAN, routage inter-VLAN, STP, OSPF, NAT',
      'Ubiquiti',
      'Wireshark',
      'EVE-NG, GNS3, Packet Tracer',
      'Supervision : LibreNMS, Zabbix, Monitoror, Nagios',
    ],
    preuves: ['lab-mikrotik-cisco'],
  },
  {
    id: 'systemes',
    titre: 'Systèmes',
    resume: 'Dans mes labs VMware, j\'installe et j\'administre Windows Server et Ubuntu. En production, j\'exploite le VPS Linux qui héberge mes sites.',
    competences: [
      'Windows Server : Active Directory, GPO, DNS, DHCP',
      'Ubuntu Server',
      'VMware',
    ],
    preuves: ['aga', 'lab-active-directory', 'lab-supervision-linux'],
  },
  {
    id: 'devops-web',
    titre: 'DevOps & Web',
    resume: 'Je développe des applications web ; celles qui sont en ligne, je les conteneurise, les déploie et les exploite sur mon propre VPS.',
    competences: [
      'Docker, Docker Compose',
      'nginx en reverse proxy, TLS',
      'Sauvegardes et restaurations scriptées',
      'Git (flux dev → main), GitHub Actions',
      'Python',
      'Angular, Spring Boot, PostgreSQL',
    ],
    preuves: ['aga', 'ansg', 'gestion-rh'],
  },
];
