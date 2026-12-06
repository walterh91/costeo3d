-- Migración: de "cada usuario ve lo suyo" a "base compartida".
-- Pegar en Supabase → SQL Editor → Run (una sola vez).

-- 1) Si dos usuarios ya habían cargado datos, conserva solo los del que más cargó
--    (evita duplicados de impresoras y ajustes).
delete from public.items
where user_id <> (
  select user_id from public.items group by user_id order by count(*) desc limit 1
);

-- 2) La clave pasa a ser (kind, id): ya no depende del usuario.
alter table public.items drop constraint if exists items_pkey;
alter table public.items add primary key (kind, id);
alter table public.items alter column user_id drop not null;

-- 3) Todos los usuarios logueados ven y editan todo.
drop policy if exists "own items" on public.items;
drop policy if exists "shared items" on public.items;
create policy "shared items" on public.items
  for all to authenticated
  using (true)
  with check (true);
