-- Período de exibição de cada coleção/campanha (datas "de" e "até", inclusive), gerenciado no /admin.
-- Rodar no SQL Editor do Supabase. Pode rodar mais de uma vez.
-- Fora do período (ou com a coleção desativada) a página mostra "Campanha encerrada" / "Em breve".
-- Datas em branco = sem limite.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'catalog_collections' and column_name = 'ends_on'
  ) then
    alter table public.catalog_collections add column starts_on date, add column ends_on date;
    -- Valores que estavam fixos no código das páginas.
    update public.catalog_collections set ends_on = '2026-12-12' where slug = 'catalogo';
    update public.catalog_collections set ends_on = '2026-12-30' where slug = 'liquida';
    update public.catalog_collections set ends_on = '2026-11-28' where slug = 'black';
  end if;
end $$;
