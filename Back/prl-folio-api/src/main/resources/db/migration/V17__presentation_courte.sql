-- Présentation d'accueil courte et concrète. Sans effet si le texte a été modifié depuis l'administration.
update profil
set accroche = 'J''administre au quotidien le réseau d''un fournisseur d''accès Internet (MikroTik, liaisons radio). Je déploie aussi mes applications avec Docker et GitHub Actions.'
where id = 1 and accroche like 'Administrateur Systèmes et Réseaux, spécialisé dans l''exploitation%';

update profil
set en = jsonb_set(en, '{accroche}', to_jsonb('I run the network of an Internet service provider day to day (MikroTik, radio links). I also deploy my own applications with Docker and GitHub Actions.'::text))
where id = 1 and en ->> 'accroche' like 'Systems and Network Administrator specializing%';
