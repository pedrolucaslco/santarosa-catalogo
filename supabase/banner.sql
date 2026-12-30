-- Banner de cada coleção (título, descrição, cor de fundo ou imagem), editado no /admin.
-- Rodar no SQL Editor do Supabase. Pode rodar mais de uma vez.
-- Tudo em branco = a página continua com o banner padrão.
alter table public.catalog_collections
  add column if not exists banner_title       text,
  add column if not exists banner_description text,
  add column if not exists banner_color       text,
  add column if not exists banner_image_path  text;
