-- Costeo 3D: tabla única para todos los datos de la app.
-- Pegar en Supabase → SQL Editor → Run (la última línea falla si se corre dos veces: es normal).

create table if not exists public.items (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  kind       text not null,          -- piece | order | expense | quote | printer | settings
  id         text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

alter table public.items enable row level security;

-- Permiso de acceso para usuarios logueados (las reglas de abajo limitan a cada uno a sus filas)
grant select, insert, update, delete on public.items to authenticated;

drop policy if exists "own items" on public.items;
create policy "own items" on public.items
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Cambios en vivo entre dispositivos (correr una sola vez; si dice que ya existe, ignorar)
alter publication supabase_realtime add table public.items;
