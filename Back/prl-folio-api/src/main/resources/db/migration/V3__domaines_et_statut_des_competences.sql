-- Refonte visuelle : un 4e domaine « Supervision & Observabilité », des intitulés plus précis,
-- et un statut par compétence (pratiquée en production, en laboratoire, ou en cours d'apprentissage).
-- Statuts initiaux proposés d'après le CV : à vérifier et ajuster par Pepe dans l'admin.

alter table domaine drop constraint domaine_id_check;
alter table domaine add constraint domaine_id_check
    check (id in ('reseau', 'systemes', 'devops-web', 'supervision'));

alter table competence add column statut text not null default 'production'
    check (statut in ('production', 'lab', 'apprentissage'));

update domaine set titre = 'Réseaux & Télécom' where id = 'reseau';
update domaine set titre = 'Systèmes & Virtualisation' where id = 'systemes';
update domaine set titre = 'DevOps & CI/CD' where id = 'devops-web';

-- La supervision quitte la carte Réseau (dernière ligne, l'ordre reste continu) pour sa propre carte.
delete from competence where domaine_id = 'reseau' and texte = 'Supervision : LibreNMS, Zabbix, Monitoror, Nagios';

update competence set statut = 'lab' where domaine_id = 'reseau' and texte in (
    'Cisco IOS : VLAN, routage inter-VLAN, STP, OSPF, NAT', 'Wireshark', 'EVE-NG, GNS3, Packet Tracer');
update competence set statut = 'lab' where domaine_id = 'systemes' and texte in (
    'Windows Server : Active Directory, GPO, DNS, DHCP', 'VMware');

insert into domaine (id, titre, resume, ordre) values ('supervision', 'Supervision & Observabilité',
    'Je supervise au quotidien le réseau d''un fournisseur d''accès à Internet et j''ai suivi la performance des services réseau chez Orange Guinée.',
    4);
insert into competence (domaine_id, ordre, texte, statut) values
    ('supervision', 0, 'LibreNMS', 'production'),
    ('supervision', 1, 'Zabbix', 'production'),
    ('supervision', 2, 'Monitoror', 'production'),
    ('supervision', 3, 'Nagios', 'production'),
    ('supervision', 4, 'Kaaptivate', 'production'),
    ('supervision', 5, 'Supervision de serveurs Ubuntu', 'lab');
insert into preuve (domaine_id, ordre, projet_id) values
    ('supervision', 0, (select id from projet where slug = 'lab-supervision-linux'));
