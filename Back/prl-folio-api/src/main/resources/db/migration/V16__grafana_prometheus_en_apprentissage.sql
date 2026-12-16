-- Grafana et Prometheus : en cours d'apprentissage, dans le domaine Supervision (sauf s'ils ont déjà été ajoutés dans
-- l'admin). La liste anglaise est alignée sur la française : on y ajoute les mêmes, à la fin.
with nouveaux as (
    select t.texte, t.rang from (values ('Grafana', 1), ('Prometheus', 2)) as t (texte, rang)
    where exists (select 1 from domaine where id = 'supervision')
      and not exists (select 1 from competence c where c.domaine_id = 'supervision' and c.texte = t.texte)
), ajoutes as (
    insert into competence (domaine_id, ordre, texte, statut)
    select 'supervision',
           (select coalesce(max(ordre), -1) from competence where domaine_id = 'supervision') + row_number() over (order by rang),
           texte, 'apprentissage'
    from nouveaux
    returning ordre, texte
)
update domaine set en = jsonb_set(en, '{competences}',
    (en -> 'competences') || (select jsonb_agg(texte order by ordre) from ajoutes))
where id = 'supervision' and jsonb_typeof(en -> 'competences') = 'array' and exists (select 1 from ajoutes);
