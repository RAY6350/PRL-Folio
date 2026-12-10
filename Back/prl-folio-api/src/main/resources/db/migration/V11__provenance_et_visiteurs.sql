-- Mesure d'audience sans cookie ni donnée personnelle :
--  - mesure_jour : par jour, la provenance des visites (« source » : lien ?ref=, site référent ou « direct »)
--    et le type d'appareil (« appareil » : mobile ou ordinateur) ;
--  - visiteur_jour : une empreinte par visiteur et par jour, pour compter les visiteurs différents. L'empreinte est un
--    hachage de l'IP et du navigateur avec un sel aléatoire gardé en mémoire seulement pour la journée : une fois le
--    sel oublié (minuit, ou redémarrage), l'empreinte ne permet plus de retrouver ni l'IP ni la personne.
create table mesure_jour (
    jour      date not null,
    dimension text not null check (dimension in ('source', 'appareil')),
    valeur    text not null,
    total     int  not null default 0,
    primary key (jour, dimension, valeur)
);

create table visiteur_jour (
    jour      date not null,
    empreinte text not null,
    primary key (jour, empreinte)
);
