-- Mesure plus proche de la réalité :
--  - vue_visiteur : ce qu'un visiteur (empreinte du jour) a déjà compté, pour qu'un rechargement, un retour sur la même
--    page ou un deuxième clic ne comptent pas une seconde fois le même jour ;
--  - mesure_jour : dimension « action » (clic sur l'e-mail, sur LinkedIn, « Voir le site », « Enregistrer en PDF »).
create table vue_visiteur (
    jour      date not null,
    empreinte text not null,
    cle       text not null,
    primary key (jour, empreinte, cle)
);

alter table mesure_jour drop constraint mesure_jour_dimension_check;
alter table mesure_jour add constraint mesure_jour_dimension_check check (dimension in ('source', 'appareil', 'action'));
