-- Reprise mot pour mot du contenu de la v1 (Front/prl-folio/src/app/data/*.ts).
-- Les fichiers (UUID fixes) sont copiés depuis les ressources amorce/ au démarrage (Task 3).

insert into fichier (id, nom_origine, type_mime, taille, chemin, largeur, hauteur) values
    ('00000000-0000-4000-8000-000000000001', 'pepe-raymond-lamah.webp', 'image/webp', 26060, 'amorce/pepe-raymond-lamah.webp', 480, 480),
    ('00000000-0000-4000-8000-000000000002', 'cv-pepe-raymond-lamah.pdf', 'application/pdf', 998105, 'amorce/cv-pepe-raymond-lamah.pdf', null, null),
    ('00000000-0000-4000-8000-000000000003', 'aga-1.webp', 'image/webp', 59330, 'amorce/aga-1.webp', 1440, 900),
    ('00000000-0000-4000-8000-000000000004', 'ansg-1.webp', 'image/webp', 81534, 'amorce/ansg-1.webp', 1440, 900);

insert into profil (nom, titre, accroche, ville, email, linkedin, photo_id, photo_alt, cv_id) values (
    'Pepe Raymond Lamah',
    'Administrateur Systèmes et Réseaux — orientation DevOps',
    'Administrateur Systèmes et Réseaux, spécialisé dans l''exploitation d''infrastructures télécoms, l''administration Linux et Windows Server et la supervision réseau. Je développe également mes compétences en automatisation, conteneurisation et déploiement d''applications dans une démarche DevOps.',
    'Conakry, Guinée',
    'raymondlamah@gmail.com',
    'https://www.linkedin.com/in/raymond-lamah',
    '00000000-0000-4000-8000-000000000001', 'Portrait de Pepe Raymond Lamah', '00000000-0000-4000-8000-000000000002');

insert into domaine (id, titre, resume, ordre) values ('reseau', 'Réseau & Télécom', 'J''exploite au quotidien le réseau d''un fournisseur d''accès à Internet, bâti sur MikroTik avec des liaisons radio Ubiquiti, et je monte mes propres labs de routage et de commutation.', 1);
insert into competence (domaine_id, ordre, texte) values
    ('reseau', 0, 'MikroTik RouterOS v7 : bridge, VLAN filtering, routage statique, OSPF, BGP, firewall, NAT'),
    ('reseau', 1, 'Cisco IOS : VLAN, routage inter-VLAN, STP, OSPF, NAT'),
    ('reseau', 2, 'Ubiquiti'),
    ('reseau', 3, 'Wireshark'),
    ('reseau', 4, 'EVE-NG, GNS3, Packet Tracer'),
    ('reseau', 5, 'Supervision : LibreNMS, Zabbix, Monitoror, Nagios');

insert into domaine (id, titre, resume, ordre) values ('systemes', 'Systèmes', 'Dans mes labs VMware, j''installe et j''administre Windows Server et Ubuntu. En production, j''exploite le VPS Linux qui héberge mes sites.', 2);
insert into competence (domaine_id, ordre, texte) values
    ('systemes', 0, 'Windows Server : Active Directory, GPO, DNS, DHCP'),
    ('systemes', 1, 'Ubuntu Server'),
    ('systemes', 2, 'VMware');

insert into domaine (id, titre, resume, ordre) values ('devops-web', 'DevOps & Web', 'Je développe des applications web ; celles qui sont en ligne, je les conteneurise, les déploie et les exploite sur mon propre VPS.', 3);
insert into competence (domaine_id, ordre, texte) values
    ('devops-web', 0, 'Docker, Docker Compose'),
    ('devops-web', 1, 'nginx en reverse proxy, TLS'),
    ('devops-web', 2, 'Sauvegardes et restaurations scriptées'),
    ('devops-web', 3, 'Git (flux dev → main), GitHub Actions'),
    ('devops-web', 4, 'Python'),
    ('devops-web', 5, 'Angular, Spring Boot, PostgreSQL');

insert into projet (slug, nom, type, resume, contexte, lien, architecture_note, ordre) values (
    'aga', 'AGA', 'production',
    'Plateforme de gestion d''auto-école en production, que je déploie et exploite sur mon VPS.',
    'AGA est une plateforme d''auto-école en ligne sur aga-plus.com. Elle tourne sur un VPS Contabo partagé avec d''autres sites : chaque mise à jour doit se faire sans les couper.',
    'https://aga-plus.com', 'sauvegarde nocturne + copie chiffrée hors serveur (rclone)', 1);
insert into projet_realisation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'aga'), 0, 'Application web : front Angular, API Spring Boot, base PostgreSQL 16.'),
    ((select id from projet where slug = 'aga'), 1, 'Mise en production sur aga-plus.com, en HTTPS.');
insert into projet_exploitation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'aga'), 0, 'J''ai isolé l''application dans sa propre pile Docker Compose (agaplus-prod) : base de données, API et front servi par nginx.'),
    ((select id from projet where slug = 'aga'), 1, 'Aucun port publié : le trafic passe par le nginx reverse proxy déjà en place sur le VPS, via un réseau Docker interne.'),
    ((select id from projet where slug = 'aga'), 2, 'Certificats Let''s Encrypt (certbot) renouvelés automatiquement.'),
    ((select id from projet where slug = 'aga'), 3, 'Sauvegarde de la base avant chaque mise à jour et chaque nuit, avec une copie chiffrée hors du serveur (rclone).'),
    ((select id from projet where slug = 'aga'), 4, 'Scripts de restauration de la base.'),
    ((select id from projet where slug = 'aga'), 5, 'Flux Git dev → main pour séparer le développement de la production.'),
    ((select id from projet where slug = 'aga'), 6, 'Journaux Docker plafonnés et limites mémoire, pour ne pas gêner les autres sites du serveur.');
insert into projet_stack (projet_id, ordre, texte) values
    ((select id from projet where slug = 'aga'), 0, 'Angular'),
    ((select id from projet where slug = 'aga'), 1, 'Spring Boot'),
    ((select id from projet where slug = 'aga'), 2, 'PostgreSQL 16'),
    ((select id from projet where slug = 'aga'), 3, 'Docker Compose'),
    ((select id from projet where slug = 'aga'), 4, 'nginx'),
    ((select id from projet where slug = 'aga'), 5, 'Let''s Encrypt'),
    ((select id from projet where slug = 'aga'), 6, 'rclone');
insert into projet_architecture (projet_id, ordre, texte) values
    ((select id from projet where slug = 'aga'), 0, 'Visiteur (HTTPS)'),
    ((select id from projet where slug = 'aga'), 1, 'nginx de scout-card (TLS, reverse proxy)'),
    ((select id from projet where slug = 'aga'), 2, 'pile Docker agaplus-prod : web nginx → API Spring Boot → PostgreSQL');
insert into capture (projet_id, ordre, fichier_id, alt) values ((select id from projet where slug = 'aga'), 0, '00000000-0000-4000-8000-000000000003',
    'Page d''accueil d''AGA : menu Accueil, Formations, Services, Véhicules, À propos et Contact ; titre « Prenez le volant. Nous vous accompagnons. » sur la photo d''une personne en apprentissage au volant, boutons « Découvrir nos formations » et « Rejoindre AGA ».');

insert into projet (slug, nom, type, resume, contexte, lien, architecture_note, ordre) values (
    'ansg', 'MyANSG', 'production',
    'Plateforme de l''Association Nationale des Scouts de Guinée, conteneurisée et testée à chaque push.',
    'MyANSG est la plateforme en ligne de l''Association Nationale des Scouts de Guinée, sur ansg-conakry.com.',
    'https://ansg-conakry.com', null, 2);
insert into projet_realisation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'ansg'), 0, 'Application web : front Angular, API Spring Boot, base PostgreSQL 17.'),
    ((select id from projet where slug = 'ansg'), 1, 'Connexion avec un compte Google.'),
    ((select id from projet where slug = 'ansg'), 2, 'Envoi d''emails transactionnels.');
insert into projet_exploitation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'ansg'), 0, 'Pile Docker Compose : PostgreSQL, backend et frontend.'),
    ((select id from projet where slug = 'ansg'), 1, 'nginx en reverse proxy avec TLS, et script de renouvellement du certificat (renew-cert.sh).'),
    ((select id from projet where slug = 'ansg'), 2, 'Intégration continue GitHub Actions : tests et build à chaque push et à chaque pull request.');
insert into projet_stack (projet_id, ordre, texte) values
    ((select id from projet where slug = 'ansg'), 0, 'Angular'),
    ((select id from projet where slug = 'ansg'), 1, 'Spring Boot'),
    ((select id from projet where slug = 'ansg'), 2, 'PostgreSQL 17'),
    ((select id from projet where slug = 'ansg'), 3, 'Docker Compose'),
    ((select id from projet where slug = 'ansg'), 4, 'nginx'),
    ((select id from projet where slug = 'ansg'), 5, 'GitHub Actions');
insert into projet_architecture (projet_id, ordre, texte) values
    ((select id from projet where slug = 'ansg'), 0, 'Visiteur (HTTPS)'),
    ((select id from projet where slug = 'ansg'), 1, 'nginx + TLS'),
    ((select id from projet where slug = 'ansg'), 2, 'frontend Angular → backend Spring Boot → PostgreSQL 17');
insert into capture (projet_id, ordre, fichier_id, alt) values ((select id from projet where slug = 'ansg'), 0, '00000000-0000-4000-8000-000000000004',
    'Page d''accueil de MyANSG : titre « Vivez l''aventure scoute avec ANSG », inscription annuelle et paiement via Orange Money, boutons « Inscription annuelle » et « Créer un compte », sur une photo de l''Assemblée Générale Élective.');

insert into projet (slug, nom, type, resume, contexte, lien, architecture_note, ordre) values (
    'gestion-rh', 'Gestion RH', 'production',
    'SIRH interne : personnel, contrats, présence, paie et bulletins.',
    'Gestion RH est un SIRH interne développé pour Leadernet Service (LNS). Il n''est pas publié en ligne.',
    null, null, 3);
insert into projet_realisation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'gestion-rh'), 0, 'Gestion du personnel et des contrats (CDI, CDD).'),
    ((select id from projet where slug = 'gestion-rh'), 1, 'Suivi de la présence.'),
    ((select id from projet where slug = 'gestion-rh'), 2, 'Paie et édition des bulletins.'),
    ((select id from projet where slug = 'gestion-rh'), 3, 'Scripts Python pour générer les contrats et importer les données.');
insert into projet_stack (projet_id, ordre, texte) values
    ((select id from projet where slug = 'gestion-rh'), 0, 'Angular 22'),
    ((select id from projet where slug = 'gestion-rh'), 1, 'Spring Boot'),
    ((select id from projet where slug = 'gestion-rh'), 2, 'Python');

insert into projet (slug, nom, type, resume, contexte, lien, architecture_note, ordre) values (
    'lab-active-directory', 'Lab Active Directory', 'lab',
    'Domaine Active Directory complet sous VMware : GPO, DNS et DHCP sur Windows Server 2022.',
    'Lab personnel pour pratiquer l''administration d''un domaine Windows de bout en bout.',
    null, null, 4);
insert into projet_realisation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'lab-active-directory'), 0, 'Domaine Active Directory complet sur Windows Server 2022, virtualisé sous VMware.'),
    ((select id from projet where slug = 'lab-active-directory'), 1, 'Stratégies de groupe (GPO).'),
    ((select id from projet where slug = 'lab-active-directory'), 2, 'Services DNS et DHCP.');
insert into projet_stack (projet_id, ordre, texte) values
    ((select id from projet where slug = 'lab-active-directory'), 0, 'Windows Server 2022'),
    ((select id from projet where slug = 'lab-active-directory'), 1, 'Active Directory'),
    ((select id from projet where slug = 'lab-active-directory'), 2, 'GPO'),
    ((select id from projet where slug = 'lab-active-directory'), 3, 'DNS'),
    ((select id from projet where slug = 'lab-active-directory'), 4, 'DHCP'),
    ((select id from projet where slug = 'lab-active-directory'), 5, 'VMware');

insert into projet (slug, nom, type, resume, contexte, lien, architecture_note, ordre) values (
    'lab-supervision-linux', 'Lab supervision Linux', 'lab',
    'Serveurs Ubuntu supervisés avec Zabbix, LibreNMS et Monitoror.',
    'Lab personnel pour installer des serveurs Linux et mettre en place leur supervision.',
    null, null, 5);
insert into projet_realisation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'lab-supervision-linux'), 0, 'Installation et configuration de serveurs Ubuntu Server.'),
    ((select id from projet where slug = 'lab-supervision-linux'), 1, 'Supervision avec Zabbix et LibreNMS.'),
    ((select id from projet where slug = 'lab-supervision-linux'), 2, 'Écran de supervision avec Monitoror.');
insert into projet_stack (projet_id, ordre, texte) values
    ((select id from projet where slug = 'lab-supervision-linux'), 0, 'Ubuntu Server'),
    ((select id from projet where slug = 'lab-supervision-linux'), 1, 'Zabbix'),
    ((select id from projet where slug = 'lab-supervision-linux'), 2, 'LibreNMS'),
    ((select id from projet where slug = 'lab-supervision-linux'), 3, 'Monitoror');

insert into projet (slug, nom, type, resume, contexte, lien, architecture_note, ordre) values (
    'lab-mikrotik-cisco', 'Labs MikroTik et Cisco', 'lab',
    'Topologies MikroTik RouterOS v7 et Cisco IOS sur EVE-NG, GNS3 et Packet Tracer.',
    'Préparation des certifications MikroTik MTCNA et MTCRE, et pratique du routage et de la commutation.',
    null, null, 6);
insert into projet_realisation (projet_id, ordre, texte) values
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 0, 'MikroTik RouterOS v7 : bridge, VLAN filtering, OSPF, BGP, firewall, NAT.'),
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 1, 'Cisco IOS : VLAN, routage inter-VLAN, STP, OSPF, NAT.'),
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 2, 'Topologies montées sur EVE-NG, GNS3 et Packet Tracer.');
insert into projet_stack (projet_id, ordre, texte) values
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 0, 'MikroTik RouterOS v7'),
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 1, 'Cisco IOS'),
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 2, 'EVE-NG'),
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 3, 'GNS3'),
    ((select id from projet where slug = 'lab-mikrotik-cisco'), 4, 'Packet Tracer');

insert into preuve (domaine_id, ordre, projet_id) values
    ('reseau', 0, (select id from projet where slug = 'lab-mikrotik-cisco'));
insert into preuve (domaine_id, ordre, projet_id) values
    ('systemes', 0, (select id from projet where slug = 'aga')),
    ('systemes', 1, (select id from projet where slug = 'lab-active-directory')),
    ('systemes', 2, (select id from projet where slug = 'lab-supervision-linux'));
insert into preuve (domaine_id, ordre, projet_id) values
    ('devops-web', 0, (select id from projet where slug = 'aga')),
    ('devops-web', 1, (select id from projet where slug = 'ansg')),
    ('devops-web', 2, (select id from projet where slug = 'gestion-rh'));

with e as (insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('experience', 'Administrateur Réseau', 'Leadernet Service', 'Conakry, Guinée', 'Depuis juil. 2025', 1) returning id)
insert into etape_point (etape_id, ordre, texte) select e.id, p.ordre, p.texte from e, (values
    (0, 'Exploitation et supervision du réseau d''un fournisseur d''accès Internet (FAI).'),
    (1, 'Configuration et maintenance du cœur de réseau MikroTik (RouterOS v7) et des liaisons radio Ubiquiti.'),
    (2, 'Gestion des VLAN, de l''adressage IP et du routage (statique, OSPF).'),
    (3, 'Supervision proactive avec LibreNMS, Zabbix et Monitoror.')) as p (ordre, texte);
with e as (insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('experience', 'Monitoring des services et du réseau', 'Orange Guinée', 'Sonfonia, Conakry', 'Juil. 2024 – sept. 2024', 2) returning id)
insert into etape_point (etape_id, ordre, texte) select e.id, p.ordre, p.texte from e, (values
    (0, 'Supervision des services réseau.'),
    (1, 'Suivi de performance avec Nagios et Kaaptivate.'),
    (2, 'Analyse des alertes et remontée des incidents.')) as p (ordre, texte);
with e as (insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('experience', 'Stage de mémoire de fin d''études', 'Chaaben Group Technology', 'El Ghazela, Tunisie', 'Fév. 2023 – sept. 2023', 3) returning id)
insert into etape_point (etape_id, ordre, texte) select e.id, p.ordre, p.texte from e, (values
    (0, 'Plateforme de gestion de cryptomonnaies basée sur une blockchain (Proof of Work) — Python, MongoDB, Node.js.')) as p (ordre, texte);
with e as (insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('experience', 'Stage de projet de fin d''études', 'Unité de recherche URAPOP', 'Tunis, Tunisie', 'Fév. 2020 – juin 2020', 4) returning id)
insert into etape_point (etape_id, ordre, texte) select e.id, p.ordre, p.texte from e, (values
    (0, 'Environnement d''analyse et de correction des vulnérabilités des applications web — Angular, Node.js, Python.')) as p (ordre, texte);
insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('formation', 'Mastère Systèmes de Télécommunications et Réseaux', 'Faculté des Sciences de Tunis', 'Tunis, Tunisie', 'Avr. 2024', 5);
insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('formation', 'Licence fondamentale en Sciences Informatiques', 'Faculté des Sciences de Tunis', 'Tunis, Tunisie', 'Juil. 2020', 6);
insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('formation-complementaire', 'Formation MikroTik MTCNA et MTCRE (préparation)', 'Alphorm', 'En ligne', 'Nov. 2025 – janv. 2026', 7);
insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('formation-complementaire', 'Windows Server 2022', 'LinkedIn Learning', 'En ligne', 'Fév. 2025', 8);
insert into etape_parcours (categorie, titre, organisation, lieu, periode, ordre) values
    ('formation-complementaire', 'Dépannage de réseaux', 'LinkedIn Learning', 'En ligne', 'Janv. 2025', 9);
