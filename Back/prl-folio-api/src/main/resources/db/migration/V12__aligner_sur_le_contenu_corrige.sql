-- Aligne la base sur le contenu corrigé par Pepe dans son administration locale. Chaque ligne cible un titre ou un
-- nom précis et fixe la valeur voulue : sans effet là où le contenu est déjà ainsi.

-- Parcours : Orange Guinée est une expérience (pas une formation), dans l'ordre d'affichage voulu.
update etape_parcours set categorie = 'experience', ordre = 2
    where titre = 'Monitoring des services et du réseau';

-- Période dans une même année : l'année n'est écrite qu'une fois (français, puis anglais).
update etape_parcours set periode = 'Juil. – sept. 2024' where titre = 'Monitoring des services et du réseau';
update etape_parcours set periode = 'Fév. – sept. 2023' where titre = 'Stage de mémoire de fin d''études';
update etape_parcours set periode = 'Fév. – juin 2020' where titre = 'Stage de projet de fin d''études';
update etape_parcours set en = jsonb_set(coalesce(en, '{}'::jsonb), '{periode}', '"Jul. – Sep. 2024"')
    where titre = 'Monitoring des services et du réseau';
update etape_parcours set en = jsonb_set(coalesce(en, '{}'::jsonb), '{periode}', '"Feb. – Sep. 2023"')
    where titre = 'Stage de mémoire de fin d''études';
update etape_parcours set en = jsonb_set(coalesce(en, '{}'::jsonb), '{periode}', '"Feb. – Jun. 2020"')
    where titre = 'Stage de projet de fin d''études';
update etape_parcours set ordre = 1 where titre = 'Administrateur Réseau';
update etape_parcours set ordre = 3 where titre = 'Stage de mémoire de fin d''études';
update etape_parcours set ordre = 4 where titre = 'Stage de projet de fin d''études';
update etape_parcours set ordre = 5 where titre = 'Mastère Systèmes de Télécommunications et Réseaux';
update etape_parcours set ordre = 6 where titre = 'Licence fondamentale en Sciences Informatiques';

-- Projet : « Labs MikroTik et Cisco », adresse /projets/lab-mikrotik-cisco (et sa traduction anglaise).
update projet set slug = 'lab-mikrotik-cisco', nom = 'Labs MikroTik et Cisco' where slug = 'lab-mikrotik';
update projet set en = '{"nom": "MikroTik and Cisco Labs", "resume": "MikroTik RouterOS v7 and Cisco IOS topologies on EVE-NG, GNS3 and Packet Tracer.", "contexte": "Preparing for the MikroTik MTCNA and MTCRE certifications, and practicing routing and switching.", "realisations": ["MikroTik RouterOS v7: bridge, VLAN filtering, OSPF, BGP, firewall, NAT.", "Cisco IOS: VLAN, inter-VLAN routing, STP, OSPF, NAT.", "Topologies built on EVE-NG, GNS3 and Packet Tracer."]}'::jsonb
    where slug = 'lab-mikrotik-cisco';

-- Compétences de supervision : la liste complète (avec Nagios et Kaaptivate), dans l'ordre voulu.
delete from competence where domaine_id = 'supervision';
insert into competence (domaine_id, ordre, texte, statut) values
    ('supervision', 0, 'LibreNMS', 'production'),
    ('supervision', 1, 'Zabbix', 'production'),
    ('supervision', 2, 'Monitoror', 'production'),
    ('supervision', 3, 'Nagios', 'production'),
    ('supervision', 4, 'Kaaptivate', 'production'),
    ('supervision', 5, 'Suivi des alertes et des performances', 'production'),
    ('supervision', 6, 'Supervision de serveurs Ubuntu', 'lab');
update domaine set en = jsonb_set(coalesce(en, '{}'::jsonb), '{competences}',
    '["LibreNMS", "Zabbix", "Monitoror", "Nagios", "Kaaptivate", "Alert and performance monitoring", "Ubuntu server monitoring"]'::jsonb)
    where id = 'supervision';
