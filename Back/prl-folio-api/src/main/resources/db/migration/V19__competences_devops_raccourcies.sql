-- Liste DevOps plus courte : plus de « déploiement automatisé » (pas en place) ni de développement applicatif.
-- Sans effet si la liste a été modifiée depuis l'administration.
do $$
begin
    if (select array_agg(texte order by ordre) from competence where domaine_id = 'devops-web') = array[
        'Docker et Docker Compose',
        'Dockerfiles et images Docker',
        'nginx : reverse proxy, TLS (Let''s Encrypt)',
        'Git (flux dev → main)',
        'GitHub Actions : tests et build à chaque push',
        'Déploiement automatisé : GitHub Actions → GHCR → VPS',
        'Sauvegardes et restaurations scriptées',
        'Python (scripts)',
        'Angular, Spring Boot, PostgreSQL'
    ] then
        delete from competence where domaine_id = 'devops-web';
        insert into competence (domaine_id, ordre, texte, statut) values
            ('devops-web', 0, 'Docker et Docker Compose', 'production'),
            ('devops-web', 1, 'nginx : reverse proxy, HTTPS (Let''s Encrypt)', 'production'),
            ('devops-web', 2, 'GitHub Actions : tests, build et publication des images (GHCR)', 'production'),
            ('devops-web', 3, 'Mise en production sur VPS en une commande', 'production'),
            ('devops-web', 4, 'Sauvegardes et restaurations scriptées', 'production'),
            ('devops-web', 5, 'Git', 'production'),
            ('devops-web', 6, 'Python (scripts)', 'production');
        update domaine set en = jsonb_set(en, '{competences}', '[
            "Docker and Docker Compose",
            "nginx: reverse proxy, HTTPS (Let''s Encrypt)",
            "GitHub Actions: tests, build and image publishing (GHCR)",
            "One-command release to the VPS",
            "Scripted backups and restores",
            "Git",
            "Python (scripts)"
        ]'::jsonb)
        where id = 'devops-web' and en is not null;
    end if;
end $$;
