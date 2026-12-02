-- =====================================================================
-- POCOPESCAS · panel de administración y analíticas
-- Ejecuta este script en Supabase → SQL Editor DESPUÉS de setup.sql.
-- El administrador es la cuenta mhaskimr@gmail.com (sección 7).
-- Se puede ejecutar varias veces sin problema.
-- =====================================================================

-- 1) Administradores (solo se gestionan desde aquí, nunca desde la web)
create table if not exists public.pocopescas_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.pocopescas_admins enable row level security; -- sin políticas: nadie la lee directamente

create or replace function public.pocopescas_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from pocopescas_admins where user_id = auth.uid());
$$;
grant execute on function public.pocopescas_is_admin() to anon, authenticated;

-- 2) Usuarios bloqueados
create table if not exists public.pocopescas_blocked (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  reason     text,
  created_at timestamptz not null default now()
);
alter table public.pocopescas_blocked enable row level security;

create or replace function public.pocopescas_is_blocked(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from pocopescas_blocked where user_id = p_user);
$$;
grant execute on function public.pocopescas_is_blocked(uuid) to authenticated;

-- 3) Políticas de datos con admin y bloqueos
drop policy if exists "pp_read"   on public.pocopescas_users;
drop policy if exists "pp_insert" on public.pocopescas_users;
drop policy if exists "pp_update" on public.pocopescas_users;
drop policy if exists "pp_delete" on public.pocopescas_users;

-- Ver: lo tuyo, todo si eres admin, y lo de los demás salvo usuarios bloqueados
create policy "pp_read" on public.pocopescas_users for select to authenticated
  using (user_id = auth.uid() or public.pocopescas_is_admin() or not public.pocopescas_is_blocked(user_id));
-- Crear: solo tu fila, con tu usuario, y si no estás bloqueado
create policy "pp_insert" on public.pocopescas_users for insert to authenticated
  with check (user_id = auth.uid() and username = (auth.jwt() -> 'user_metadata' ->> 'username')
              and not public.pocopescas_is_blocked(auth.uid()));
-- Modificar: tu fila si no estás bloqueado, o cualquiera si eres admin (moderación)
create policy "pp_update" on public.pocopescas_users for update to authenticated
  using ((user_id = auth.uid() and not public.pocopescas_is_blocked(auth.uid())) or public.pocopescas_is_admin())
  with check ((user_id = auth.uid() and not public.pocopescas_is_blocked(auth.uid())) or public.pocopescas_is_admin());
create policy "pp_delete" on public.pocopescas_users for delete to authenticated
  using (user_id = auth.uid() or public.pocopescas_is_admin());

-- Fotos: los bloqueados no suben; el admin puede borrar cualquiera
drop policy if exists "pp_photos_insert"       on storage.objects;
drop policy if exists "pp_photos_admin_delete" on storage.objects;
create policy "pp_photos_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and not public.pocopescas_is_blocked(auth.uid()));
create policy "pp_photos_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.pocopescas_is_admin());

-- 4) Funciones de administración (todas comprueban que eres admin)
create or replace function public.pocopescas_admin_users()
returns table (
  user_id uuid, email text, username text, name text, avatar text,
  created_at timestamptz, last_sign_in_at timestamptz, confirmed boolean, blocked boolean,
  sessions int, catches int, data_updated_at timestamptz, is_admin boolean
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not pocopescas_is_admin() then raise exception 'Solo administradores'; end if;
  return query
  select u.id, u.email::text,
         coalesce(p.username, u.raw_user_meta_data ->> 'username'),
         coalesce(p.name, u.raw_user_meta_data ->> 'name'),
         coalesce(p.avatar, u.raw_user_meta_data ->> 'avatar'),
         u.created_at, u.last_sign_in_at, u.email_confirmed_at is not null,
         pocopescas_is_blocked(u.id),
         coalesce(jsonb_array_length(p.data -> 'sessions'), 0),
         coalesce((select sum(coalesce((c ->> 'count')::int, 1))
                   from jsonb_array_elements(p.data -> 'sessions') s,
                        jsonb_array_elements(coalesce(s -> 'catches', '[]'::jsonb)) c), 0)::int,
         p.updated_at,
         exists (select 1 from pocopescas_admins a where a.user_id = u.id)
  from auth.users u
  left join pocopescas_users p on p.user_id = u.id
  order by u.created_at desc;
end $$;

create or replace function public.pocopescas_admin_set_blocked(p_user uuid, p_blocked boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not pocopescas_is_admin() then raise exception 'Solo administradores'; end if;
  if p_user = auth.uid() then raise exception 'No puedes bloquearte a ti mismo'; end if;
  if p_blocked then
    insert into pocopescas_blocked (user_id, reason) values (p_user, p_reason)
    on conflict (user_id) do update set reason = excluded.reason;
  else
    delete from pocopescas_blocked where user_id = p_user;
  end if;
end $$;

-- Elimina la cuenta y sus datos (las fotos las borra antes la web con la API de Storage)
create or replace function public.pocopescas_admin_delete_user(p_user uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not pocopescas_is_admin() then raise exception 'Solo administradores'; end if;
  if p_user = auth.uid() then raise exception 'No puedes eliminar tu propia cuenta desde el panel'; end if;
  delete from public.pocopescas_users where user_id = p_user;
  delete from auth.users where id = p_user;
end $$;

revoke all on function public.pocopescas_admin_users() from public, anon;
revoke all on function public.pocopescas_admin_set_blocked(uuid, boolean, text) from public, anon;
revoke all on function public.pocopescas_admin_delete_user(uuid) from public, anon;
grant execute on function public.pocopescas_admin_users() to authenticated;
grant execute on function public.pocopescas_admin_set_blocked(uuid, boolean, text) to authenticated;
grant execute on function public.pocopescas_admin_delete_user(uuid) to authenticated;

-- 5) Anuncios para todos los usuarios
create table if not exists public.pocopescas_announcements (
  id         bigint generated always as identity primary key,
  message    text not null check (char_length(message) between 1 and 500),
  level      text not null default 'info' check (level in ('info', 'aviso', 'evento')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.pocopescas_announcements enable row level security;
grant select on public.pocopescas_announcements to anon, authenticated;
grant insert, update, delete on public.pocopescas_announcements to authenticated;
drop policy if exists "pp_ann_read"  on public.pocopescas_announcements;
drop policy if exists "pp_ann_admin" on public.pocopescas_announcements;
create policy "pp_ann_read"  on public.pocopescas_announcements for select to anon, authenticated using (active or public.pocopescas_is_admin());
create policy "pp_ann_admin" on public.pocopescas_announcements for all to authenticated
  using (public.pocopescas_is_admin()) with check (public.pocopescas_is_admin());

-- 6) Analíticas de visitas (sin cookies ni IPs; el país lo da la red de Supabase)
create table if not exists public.pocopescas_visits (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id text,
  path       text,
  referrer   text,
  user_agent text,
  kind       text,   -- humano | humano-ia | ia | buscador | bot | automatizado
  agent      text,   -- p. ej. "ChatGPT", "Googlebot"…
  device     text,
  browser    text,
  os         text,
  lang       text,
  tz         text,
  screen     text,
  country    text,
  username   text
);
create index if not exists pocopescas_visits_created_idx on public.pocopescas_visits (created_at desc);
alter table public.pocopescas_visits enable row level security;
grant select, delete on public.pocopescas_visits to authenticated;
drop policy if exists "pp_visits_admin" on public.pocopescas_visits;
create policy "pp_visits_admin" on public.pocopescas_visits for select to authenticated using (public.pocopescas_is_admin());
drop policy if exists "pp_visits_admin_del" on public.pocopescas_visits;
create policy "pp_visits_admin_del" on public.pocopescas_visits for delete to authenticated using (public.pocopescas_is_admin());

-- Registro de una visita (lo llama la web). Recorta campos, toma el user-agent real
-- de la petición, el usuario solo si hay sesión válida, y borra visitas de más de 180 días.
create or replace function public.pocopescas_track(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
begin
  insert into pocopescas_visits (session_id, path, referrer, user_agent, kind, agent, device, browser, os, lang, tz, screen, country, username)
  values (
    left(p ->> 'session_id', 64), left(p ->> 'path', 200), left(p ->> 'referrer', 300),
    left(coalesce(h ->> 'user-agent', p ->> 'user_agent'), 400),
    left(p ->> 'kind', 20), left(p ->> 'agent', 60), left(p ->> 'device', 20), left(p ->> 'browser', 40),
    left(p ->> 'os', 40), left(p ->> 'lang', 20), left(p ->> 'tz', 60), left(p ->> 'screen', 20),
    left(h ->> 'cf-ipcountry', 4),
    left(auth.jwt() -> 'user_metadata' ->> 'username', 40)
  );
  if random() < 0.01 then
    delete from pocopescas_visits where created_at < now() - interval '180 days';
  end if;
end $$;
revoke all on function public.pocopescas_track(jsonb) from public;
grant execute on function public.pocopescas_track(jsonb) to anon, authenticated;

-- 7) Cuenta de administrador (única)
insert into public.pocopescas_admins (user_id)
select id from auth.users where lower(email) = 'mhaskimr@gmail.com'
on conflict do nothing;

-- Comprobación: debe salir tu email
select u.email as administrador from public.pocopescas_admins a join auth.users u on u.id = a.user_id;
