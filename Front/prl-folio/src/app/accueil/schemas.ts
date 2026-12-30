import { Diagramme } from './schema';

// Schémas simplifiés, tirés du contenu vérifié du site (compétences, projets, labs) : ni adresses, ni noms de
// machines, ni mesures.
export type Langue = 'fr' | 'en';

export function reseau(langue: Langue): Diagramme {
  const fr = langue === 'fr';
  return {
    largeur: 360, hauteur: 326,
    titre: fr ? "Réseau d'un fournisseur d'accès Internet" : 'Internet service provider network',
    noeuds: [
      { id: 'internet', x: 12, y: 8, l: 196, nom: 'Internet' },
      { id: 'coeur', x: 12, y: 74, l: 196, nom: fr ? 'Cœur MikroTik' : 'MikroTik core', details: ['RouterOS v7', 'VLAN · OSPF'] },
      { id: 'radio', x: 12, y: 178, l: 196, nom: fr ? 'Faisceaux hertziens' : 'Microwave links', details: [fr ? 'Ubiquiti · point à point' : 'Ubiquiti · point-to-point'] },
      { id: 'clients', x: 12, y: 265, l: 196, nom: fr ? 'Clients du FAI' : 'ISP customers', details: [fr ? 'CPE radio' : 'wireless CPE'] },
      { id: 'supervision', x: 232, y: 113, l: 116, nom: 'Supervision', details: ['LibreNMS', 'Zabbix', 'Monitoror'], pointille: true },
    ],
    liens: [
      { de: 'internet', a: 'coeur' }, { de: 'coeur', a: 'radio' }, { de: 'radio', a: 'clients' },
      { de: 'supervision', a: 'coeur', pointille: true }, { de: 'supervision', a: 'radio', pointille: true },
    ],
  };
}

export function hebergement(langue: Langue): Diagramme {
  const fr = langue === 'fr';
  return {
    largeur: 360, hauteur: 322,
    titre: fr ? 'Hébergement de mes applications sur un VPS' : 'Hosting my applications on a VPS',
    noeuds: [
      { id: 'visiteurs', x: 12, y: 8, l: 196, nom: fr ? 'Visiteurs' : 'Visitors', details: ['HTTPS'] },
      { id: 'nginx', x: 12, y: 85, l: 196, nom: 'nginx', details: ['reverse proxy', "Let's Encrypt"] },
      { id: 'docker', x: 12, y: 184, l: 196, nom: 'Docker Compose', details: ['AGA · MyANSG · portfolio'] },
      { id: 'base', x: 12, y: 265, l: 196, nom: 'PostgreSQL' },
      { id: 'ci', x: 232, y: 184, l: 116, nom: 'CI/CD', details: ['GitHub Actions'], pointille: true },
      { id: 'sauvegardes', x: 232, y: 256, l: 116, nom: fr ? 'Sauvegardes' : 'Backups', details: [fr ? 'scriptées' : 'scripted'], pointille: true },
    ],
    liens: [
      { de: 'visiteurs', a: 'nginx' }, { de: 'nginx', a: 'docker' }, { de: 'docker', a: 'base' },
      { de: 'ci', a: 'docker', pointille: true }, { de: 'sauvegardes', a: 'base', pointille: true },
    ],
  };
}

/** Schéma de principe d'un lab, par identifiant de projet ; rien pour un lab ajouté plus tard. */
export function lab(slug: string, langue: Langue): Diagramme | undefined {
  const fr = langue === 'fr';
  switch (slug) {
    case 'lab-active-directory':
      return {
        largeur: 360, hauteur: 206,
        titre: fr ? 'Domaine Active Directory sous VMware' : 'Active Directory domain on VMware',
        noeuds: [
          { id: 'dc', x: 60, y: 14, l: 240, nom: fr ? 'Contrôleur de domaine' : 'Domain controller', details: ['Windows Server 2022', 'AD DS · DNS · DHCP'] },
          { id: 'postes', x: 60, y: 136, l: 240, nom: fr ? 'Postes du domaine' : 'Domain computers', details: [fr ? 'stratégies de groupe (GPO)' : 'group policies (GPO)'] },
        ],
        liens: [{ de: 'dc', a: 'postes' }],
      };
    case 'lab-supervision-linux':
      return {
        largeur: 360, hauteur: 206,
        titre: fr ? 'Supervision de serveurs Ubuntu' : 'Monitoring Ubuntu servers',
        noeuds: [
          { id: 'serveurs', x: 90, y: 8, l: 180, nom: fr ? 'Serveurs Ubuntu' : 'Ubuntu servers' },
          { id: 'zabbix', x: 14, y: 76, l: 150, nom: 'Zabbix' },
          { id: 'librenms', x: 196, y: 76, l: 150, nom: 'LibreNMS' },
          { id: 'ecran', x: 90, y: 144, l: 180, nom: 'Monitoror', details: [fr ? 'écran de supervision' : 'wall dashboard'] },
        ],
        liens: [
          { de: 'serveurs', a: 'zabbix' }, { de: 'serveurs', a: 'librenms' },
          { de: 'zabbix', a: 'ecran' }, { de: 'librenms', a: 'ecran' },
        ],
      };
    case 'lab-mikrotik-cisco':
      return {
        largeur: 360, hauteur: 206,
        titre: fr ? 'Topologies de routage et de commutation' : 'Routing and switching topologies',
        noeuds: [
          { id: 'emulateurs', x: 50, y: 18, l: 260, nom: 'EVE-NG · GNS3', details: ['Packet Tracer'] },
          { id: 'mikrotik', x: 10, y: 116, l: 166, nom: 'MikroTik v7', details: ['OSPF · BGP', 'VLAN · firewall · NAT'] },
          { id: 'cisco', x: 184, y: 116, l: 166, nom: 'Cisco IOS', details: ['OSPF · STP', 'VLAN · NAT'] },
        ],
        liens: [{ de: 'emulateurs', a: 'mikrotik' }, { de: 'emulateurs', a: 'cisco' }],
      };
    default:
      return undefined;
  }
}
