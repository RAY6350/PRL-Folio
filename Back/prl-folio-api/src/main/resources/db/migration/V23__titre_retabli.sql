-- Retour au titre précédent (V22 annulée). Sans effet si le titre a été changé depuis l'administration.
update profil
set titre = 'Administrateur Systèmes et Réseaux — Orientation DevOps',
    en = jsonb_set(en, '{titre}', '"Systems and Network Administrator — DevOps focus"')
where titre = 'Ingénieur Infrastructure & Systèmes';
