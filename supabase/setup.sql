-- =====================================================================
-- POCOPESCAS · configuración de Supabase
-- Ejecuta este script en: Supabase → SQL Editor → New query → pega todo → Run
-- Se puede ejecutar varias veces sin problema.
-- =====================================================================

-- 1) Datos: un documento JSON por usuario (sesiones, capturas, spots, equipo…)
create table if not exists public.pocopescas_users (
  username   text primary key,
  user_id    uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  name       text not null,
  avatar     text,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.pocopescas_users enable row level security;

-- Los proyectos nuevos de Supabase no conceden permisos automáticos a las tablas
-- creadas por SQL: se los damos a los usuarios con sesión (las políticas de abajo
-- siguen limitando QUÉ filas puede ver o tocar cada uno).
grant select, insert, update, delete on public.pocopescas_users to authenticated;

drop policy if exists "pp_read"   on public.pocopescas_users;
drop policy if exists "pp_insert" on public.pocopescas_users;
drop policy if exists "pp_update" on public.pocopescas_users;
drop policy if exists "pp_delete" on public.pocopescas_users;

-- Cualquier usuario con sesión puede VER los datos de la comunidad
create policy "pp_read" on public.pocopescas_users
  for select to authenticated using (true);

-- Solo puedes CREAR tu propia fila, con el nombre de usuario de tu cuenta
create policy "pp_insert" on public.pocopescas_users
  for insert to authenticated
  with check (user_id = auth.uid() and username = (auth.jwt() -> 'user_metadata' ->> 'username'));

-- Solo puedes MODIFICAR / BORRAR tu propia fila
create policy "pp_update" on public.pocopescas_users
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "pp_delete" on public.pocopescas_users
  for delete to authenticated using (user_id = auth.uid());

-- 2) ¿Está cogido un nombre de usuario? (para el formulario de registro;
--    devuelve solo true/false, nunca datos de otras cuentas)
create or replace function public.pocopescas_username_taken(p_username text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from auth.users where lower(raw_user_meta_data ->> 'username') = lower(p_username))
      or exists (select 1 from public.pocopescas_users where lower(username) = lower(p_username));
$$;
grant execute on function public.pocopescas_username_taken(text) to anon, authenticated;

-- 3) Fotos: bucket "photos" (lectura pública por URL; máx. 5 MB; solo imágenes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880;

drop policy if exists "pp_photos_read"   on storage.objects;
drop policy if exists "pp_photos_insert" on storage.objects;
drop policy if exists "pp_photos_update" on storage.objects;
drop policy if exists "pp_photos_delete" on storage.objects;

-- Listar (necesario para reintentar subidas): usuarios con sesión.
create policy "pp_photos_read" on storage.objects
  for select to authenticated using (bucket_id = 'photos');
-- Subir: cualquier usuario con sesión. Modificar/borrar: solo quien la subió.
create policy "pp_photos_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos');
create policy "pp_photos_update" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and owner = auth.uid());
create policy "pp_photos_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and owner = auth.uid());
