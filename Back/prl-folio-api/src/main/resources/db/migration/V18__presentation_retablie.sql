-- La présentation d'origine est conservée : annule V17 (sans effet si le texte a été modifié depuis l'administration).
update profil
set accroche = 'Administrateur Systèmes et Réseaux, spécialisé dans l''exploitation d''infrastructures télécoms, l''administration Linux et Windows Server et la supervision réseau. Je développe également mes compétences en automatisation, conteneurisation et déploiement d''applications dans une démarche DevOps.'
where id = 1 and accroche like 'J''administre au quotidien le réseau%';

update profil
set en = jsonb_set(en, '{accroche}', to_jsonb('Systems and Network Administrator specializing in telecom infrastructure operations, Linux and Windows Server administration, and network monitoring. I am also building my skills in automation, containerization and application deployment with a DevOps approach.'::text))
where id = 1 and en ->> 'accroche' like 'I run the network of an Internet service provider%';
