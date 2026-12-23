-- Localisation approximative des visites (ville et réseau), déduite de l'adresse au moment de la visite. L'adresse
-- elle-même n'est toujours pas conservée.
alter table visiteur_jour add column ville text, add column reseau text;
