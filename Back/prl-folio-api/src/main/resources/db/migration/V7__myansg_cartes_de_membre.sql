-- MyANSG : le vrai problème résolu, expliqué par Pepe : les cartes de membre étaient montées une à une.
update projet set
    resume = 'Plateforme de l''Association Nationale des Scouts de Guinée : de l''inscription validée à la carte de membre générée automatiquement.',
    probleme = 'Les cartes de membre des scouts étaient montées une par une dans Canva ou Photoshop : pour 500 membres, 500 cartes à refaire à la main. '
        || 'Avec MyANSG, une fois l''inscription validée par les responsables, la carte est générée à partir des données du formulaire.'
    where slug = 'ansg';

delete from projet_fonctionnalite where projet_id = (select id from projet where slug = 'ansg');
insert into projet_fonctionnalite (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p join (values
    (0, 'Inscription des membres en ligne, validée par les responsables.'),
    (1, 'Carte de membre générée automatiquement à partir du formulaire : photo, matricule et QR code, en PDF.'),
    (2, 'Authenticité vérifiable : le QR code de la carte ouvre une page « Carte valide » avec la photo, le matricule et la saison, pour comparer avec la personne qui la présente.'),
    (3, 'Paiement de la cotisation par Orange Money.'),
    (4, 'Notifications et export des inscriptions.'),
    (5, 'Connexion avec un compte Google.')
) as f (ordre, texte) on p.slug = 'ansg';
