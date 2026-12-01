-- MyANSG : « 500 » n'était qu'un exemple (les membres sont plus nombreux) : pas de chiffre.
update projet set probleme = 'Les cartes de membre des scouts étaient montées une par une dans Canva ou Photoshop : '
        || 'pour des centaines de membres, autant de cartes à refaire à la main. '
        || 'Avec MyANSG, une fois l''inscription validée par les responsables, la carte est générée à partir des données du formulaire.'
    where slug = 'ansg';
