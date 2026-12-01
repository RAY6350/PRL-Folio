-- Compétences détaillées (liste de la mission d'audit), avec un statut honnête pour chacune :
-- production = pratiqué en exploitation réelle ; lab = en laboratoire ; apprentissage = en cours.
-- Pas de GitLab (non pratiqué). Modifiables ensuite dans l'admin.
delete from competence where domaine_id in ('reseau', 'systemes', 'devops-web', 'supervision');

insert into competence (domaine_id, ordre, texte, statut) values
    ('reseau', 0, 'MikroTik RouterOS v7 : bridge, VLAN, routage statique, OSPF, BGP', 'production'),
    ('reseau', 1, 'Firewall et NAT (MikroTik)', 'production'),
    ('reseau', 2, 'Ubiquiti : liaisons radio FH', 'production'),
    ('reseau', 3, 'Cisco IOS : VLAN, routage inter-VLAN, STP, OSPF, NAT', 'lab'),
    ('reseau', 4, 'Wireshark', 'lab'),
    ('reseau', 5, 'EVE-NG, GNS3, Packet Tracer', 'lab'),

    ('systemes', 0, 'Ubuntu Server : administration Linux, services', 'production'),
    ('systemes', 1, 'Windows Server 2022 : Active Directory, GPO', 'lab'),
    ('systemes', 2, 'DNS et DHCP', 'lab'),
    ('systemes', 3, 'VMware : virtualisation des labs', 'lab'),

    ('devops-web', 0, 'Docker et Docker Compose', 'production'),
    ('devops-web', 1, 'Dockerfiles et images Docker', 'production'),
    ('devops-web', 2, 'nginx : reverse proxy, TLS (Let''s Encrypt)', 'production'),
    ('devops-web', 3, 'Git (flux dev → main)', 'production'),
    ('devops-web', 4, 'GitHub Actions : tests et build à chaque push', 'production'),
    ('devops-web', 5, 'Déploiement automatisé : GitHub Actions → GHCR → VPS', 'apprentissage'),
    ('devops-web', 6, 'Sauvegardes et restaurations scriptées', 'production'),
    ('devops-web', 7, 'Python (scripts)', 'production'),
    ('devops-web', 8, 'Angular, Spring Boot, PostgreSQL', 'production'),

    ('supervision', 0, 'LibreNMS', 'production'),
    ('supervision', 1, 'Zabbix', 'production'),
    ('supervision', 2, 'Monitoror', 'production'),
    ('supervision', 3, 'Nagios', 'production'),
    ('supervision', 4, 'Kaaptivate', 'production'),
    ('supervision', 5, 'Suivi des alertes et des performances', 'production'),
    ('supervision', 6, 'Supervision de serveurs Ubuntu', 'lab');
