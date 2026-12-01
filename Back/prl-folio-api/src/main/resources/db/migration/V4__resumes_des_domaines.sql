-- Résumés plus concrets pour deux domaines (validés par Pepe). Modifiables ensuite dans l'admin.
update domaine set resume = 'Windows Server et Ubuntu en lab sous VMware ; en production, j''administre le VPS Linux qui héberge mes sites.'
    where id = 'systemes';
update domaine set resume = 'Docker, nginx et GitHub Actions pour déployer et faire tourner AGA, MyANSG et ce portfolio sur mon VPS.'
    where id = 'devops-web';
