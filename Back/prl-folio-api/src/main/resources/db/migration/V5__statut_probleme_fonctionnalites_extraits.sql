-- Projets : statut (en ligne / en développement / interne), problème traité, fonctionnalités principales,
-- et extraits de configuration (labs). Textes tirés du code réel des applications ; modifiables dans l'admin.
alter table projet
    add column statut   text check (statut in ('en-ligne', 'en-developpement', 'interne')),
    add column probleme text;

create table projet_fonctionnalite (
    projet_id bigint not null references projet (id) on delete cascade,
    ordre     int    not null,
    texte     text   not null,
    primary key (projet_id, ordre)
);

create table projet_extrait (
    projet_id bigint not null references projet (id) on delete cascade,
    ordre     int    not null,
    titre     text   not null check (titre <> ''),
    code      text   not null check (code <> ''),
    primary key (projet_id, ordre)
);

update projet set statut = 'en-ligne' where slug in ('aga', 'ansg');
update projet set statut = 'interne' where slug = 'gestion-rh';

update projet set probleme = 'Une auto-école doit suivre au même endroit ses candidats (cours, séances, examens), ses véhicules, sa caisse et son personnel.'
    where slug = 'aga';
update projet set probleme = 'L''association devait gérer les adhésions de ses membres en ligne : inscription, validation, cotisation et carte de membre.'
    where slug = 'ansg';
update projet set probleme = 'Centraliser la gestion du personnel de LNS : dossiers, contrats, présences, congés et paie.'
    where slug = 'gestion-rh';

insert into projet_fonctionnalite (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p join (values
    ('aga', 0, 'Suivi des candidats au permis : cours théoriques et pratiques, séances, présences, examens et résultats.'),
    ('aga', 1, 'Questions de code de la route (QCM) avec images.'),
    ('aga', 2, 'Espace candidat en ligne.'),
    ('aga', 3, 'Flotte : véhicules, relevés kilométriques, location et vente.'),
    ('aga', 4, 'Caisse : paiements, dépenses et clôture de caisse.'),
    ('aga', 5, 'Personnel : employés, moniteurs, formateurs, congés et paie.'),
    ('aga', 6, 'Rappels WhatsApp et relances.'),
    ('aga', 7, 'Site vitrine avec galerie photos et vidéos.'),
    ('aga', 8, 'Journal d''audit et sauvegardes.'),
    ('ansg', 0, 'Inscription des membres en ligne, validée par l''administration.'),
    ('ansg', 1, 'Paiement de la cotisation par Orange Money.'),
    ('ansg', 2, 'Carte de membre en PDF avec QR code, vérifiable en ligne.'),
    ('ansg', 3, 'Notifications et export des inscriptions.'),
    ('ansg', 4, 'Connexion avec un compte Google.'),
    ('gestion-rh', 0, 'Dossiers du personnel et organisation.'),
    ('gestion-rh', 1, 'Contrats (CDI, CDD) et documents.'),
    ('gestion-rh', 2, 'Présences et congés.'),
    ('gestion-rh', 3, 'Paie, bulletins et avances sur salaire.'),
    ('gestion-rh', 4, 'Recrutement, formation et sanctions.'),
    ('gestion-rh', 5, 'Rapports, exports et import de données.'),
    ('gestion-rh', 6, 'Journal d''audit.')
) as f (slug, ordre, texte) on p.slug = f.slug;

update projet_realisation set texte = 'Suivi de la présence et des congés.'
    where texte = 'Suivi de la présence.' and projet_id = (select id from projet where slug = 'gestion-rh');
