-- Nouveau positionnement affiché. Sans effet si le titre a été changé depuis l'administration.
update profil
set titre = 'Ingénieur Infrastructure & Systèmes',
    en = jsonb_set(en, '{titre}', '"IT Infrastructure & Systems Engineer"')
where titre in ('Administrateur Systèmes et Réseaux — Orientation DevOps',
                'Administrateur Systèmes et Réseaux — orientation DevOps');
