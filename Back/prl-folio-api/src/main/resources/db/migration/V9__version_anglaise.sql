-- Version anglaise : traductions en JSON à côté du français (null = tout en français), et un CV anglais.
alter table profil add column en jsonb, add column cv_en_id uuid references fichier (id);
alter table domaine add column en jsonb;
alter table projet add column en jsonb;
alter table etape_parcours add column en jsonb;
