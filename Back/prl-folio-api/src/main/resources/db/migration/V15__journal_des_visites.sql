-- « Dernières visites » dans l'administration : par visiteur et par jour, l'heure d'arrivée, la provenance, l'appareil,
-- et l'ordre des pages lues et des gestes. Toujours sans IP ni cookie (empreinte du jour). Les lignes d'avant cette
-- migration restent sans heure et ne figurent pas au journal.
alter table visiteur_jour add column debut timestamptz, add column source text, add column appareil text;
alter table vue_visiteur add column quand timestamptz;
