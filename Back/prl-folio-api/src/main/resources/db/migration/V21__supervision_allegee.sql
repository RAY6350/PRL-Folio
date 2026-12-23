-- Retire de la carte Supervision cinq compétences. Les positions restent continues (liste ordonnée) et la version
-- anglaise garde les mêmes lignes que la française.
create temporary table restantes on commit drop as
select row_number() over (order by ordre) - 1 as ordre, texte, statut
from competence
where domaine_id = 'supervision'
  and texte not in ('Grafana', 'Prometheus', 'Nagios', 'Kaaptivate', 'Supervision de serveurs Ubuntu');

update domaine set en = jsonb_set(en, '{competences}', (
    select coalesce(jsonb_agg(e.valeur order by e.rang), '[]'::jsonb)
    from jsonb_array_elements(en -> 'competences') with ordinality as e (valeur, rang)
    where not exists (
        select 1 from competence c
        where c.domaine_id = 'supervision' and c.ordre = e.rang - 1
          and c.texte in ('Grafana', 'Prometheus', 'Nagios', 'Kaaptivate', 'Supervision de serveurs Ubuntu'))))
where id = 'supervision' and jsonb_typeof(en -> 'competences') = 'array';

delete from competence where domaine_id = 'supervision';

insert into competence (domaine_id, ordre, texte, statut)
select 'supervision', ordre, texte, statut from restantes;
