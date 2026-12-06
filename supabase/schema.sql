-- Costeo 3D: tabla única compartida por todos los usuarios logueados.
-- Instalación nueva: pegar en Supabase → SQL Editor → Run.
-- (Si ya existía una versión anterior, usar supabase/migrate-shared.sql)

create table if not exists public.items (
  kind       text not null,          -- piece | order | expense | quote | printer | settings
  id         text not null,
  data       jsonb not null,
  user_id    uuid default auth.uid() references auth.users on delete set null, -- quién lo creó
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);

alter table public.items enable row level security;
grant select, insert, update, delete on public.items to authenticated;

drop policy if exists "shared items" on public.items;
create policy "shared items" on public.items
  for all to authenticated
  using (true)
  with check (true);

-- Cambios en vivo entre dispositivos (correr una sola vez; si dice que ya existe, ignorar)
alter publication supabase_realtime add table public.items;
