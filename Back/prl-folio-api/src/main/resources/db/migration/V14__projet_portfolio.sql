-- Ce portfolio ajouté aux projets (faits tirés du dépôt : docker-compose, workflows, deploiement/). La mise à jour du
-- serveur est lancée à la main : le déploiement automatique n'est pas activé. Modifiable ensuite dans l'admin.
update projet set ordre = ordre + 1 where ordre >= 4;

insert into projet (slug, nom, type, statut, resume, probleme, contexte, lien, architecture_note, ordre) values (
    'prl-folio', 'PRL Folio', 'production', 'en-ligne',
    'Ce site : portfolio en français et en anglais avec administration, en conteneurs Docker sur un VPS.',
    'Présenter mon parcours et mes projets avec un site que je peux mettre à jour moi-même.',
    'Portfolio personnel, développé puis mis en ligne sur un VPS qui héberge aussi d''autres applications, sans les perturber.',
    null, 'Sauvegarde de la base chaque nuit ; certificat HTTPS renouvelé automatiquement.', 4);

insert into projet_fonctionnalite (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p, (values
    (0, 'Site en français et en anglais, avec un CV en ligne en deux versions (Réseaux et DevOps).'),
    (1, 'Administration pour modifier les contenus, changer le CV et lire les messages.'),
    (2, 'Formulaire de contact.'),
    (3, 'Mesure d''audience sans cookie.')
) as f (ordre, texte) where p.slug = 'prl-folio';

insert into projet_realisation (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p, (values
    (0, 'Conteneurisation avec Docker Compose : site, API et base de données.'),
    (1, 'Tests et construction des images par GitHub Actions à chaque envoi du code.'),
    (2, 'Publication en HTTPS derrière un nginx partagé avec d''autres sites.')
) as f (ordre, texte) where p.slug = 'prl-folio';

insert into projet_exploitation (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p, (values
    (0, 'Mise à jour lancée à la main sur le serveur, avec une seule commande.'),
    (1, 'Sauvegarde chaque nuit et avant chaque mise à jour, restauration par script.'),
    (2, 'Certificat HTTPS renouvelé automatiquement.')
) as f (ordre, texte) where p.slug = 'prl-folio';

insert into projet_stack (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p, (values
    (0, 'Angular 22'), (1, 'Spring Boot'), (2, 'PostgreSQL'), (3, 'Docker Compose'), (4, 'GitHub Actions'), (5, 'nginx')
) as f (ordre, texte) where p.slug = 'prl-folio';

insert into projet_architecture (projet_id, ordre, texte)
select p.id, f.ordre, f.texte from projet p, (values
    (0, 'git push sur GitHub (à la main)'),
    (1, 'GitHub Actions : tests puis images Docker (automatique)'),
    (2, 'VPS : commande update-portfolio (à la main)'),
    (3, 'nginx (HTTPS), partagé avec d''autres sites'),
    (4, 'Docker Compose : site Angular → API Spring Boot → PostgreSQL')
) as f (ordre, texte) where p.slug = 'prl-folio';

insert into preuve (domaine_id, ordre, projet_id)
select 'devops-web', (select coalesce(max(ordre), -1) + 1 from preuve where domaine_id = 'devops-web'), id
from projet where slug = 'prl-folio';

update projet set en = '{"nom": "PRL Folio",
  "resume": "This site: a portfolio in French and English with an admin area, running in Docker containers on a VPS.",
  "probleme": "Present my background and projects with a site I can update myself.",
  "contexte": "Personal portfolio, built and then put online on a VPS that also hosts other applications, without disturbing them.",
  "fonctionnalites": ["Site in French and English, with an online résumé in two versions (Networks and DevOps).",
    "Admin area to edit the content, replace the CV and read messages.", "Contact form.", "Visit counting without cookies."],
  "realisations": ["Containerised with Docker Compose: site, API and database.",
    "Tests and image builds run by GitHub Actions on every push.", "Served over HTTPS behind an nginx shared with other sites."],
  "exploitation": ["Updates started by hand on the server, with a single command.",
    "Backup every night and before every update, restored by script.", "HTTPS certificate renewed automatically."],
  "architecture": ["git push to GitHub (by hand)", "GitHub Actions: tests, then Docker images (automatic)",
    "VPS: update-portfolio command (by hand)", "nginx (HTTPS), shared with other sites",
    "Docker Compose: Angular site → Spring Boot API → PostgreSQL"],
  "architectureNote": "Database backup every night; HTTPS certificate renewed automatically.",
  "extraits": [], "captures": []}'::jsonb
where slug = 'prl-folio';
