-- Herramientas del Máster · marcas de cambio para avisar con Supabase Realtime (en vez de preguntar cada pocos segundos)
-- Ejecútalo DESPUÉS de schema.sql, campanas.sql, sincro.sql, versiones.sql, modulos_usuario.sql, dm.sql, modulos-dm.sql y
-- personajes.sql: Supabase → SQL Editor → New query → pégalo entero → Run. Se puede repetir sin romper nada.
--
-- Modelo:
--   · marcas: una fila diminuta por ámbito con un contador (version) que sube cada vez que cambia algo de ese ámbito.
--       - 'c:<id de la campaña>': datos_campana de esa campaña y los personajes unidos a ella.
--       - 'u:<id del usuario>':   sus datos_usuario, sus modulos_usuario y sus personajes (como dueño).
--       - 'd:<id del DM>':        sus modulos_dm (los módulos de la casa que ven sus jugadores).
--   · Las marcas las escriben SOLO los disparadores de este archivo; desde la web nadie inserta, edita ni borra.
--   · La web se suscribe por Realtime a las marcas que puede leer y, cuando una sube, hace la lectura incremental de siempre.
--     Así sustituye a los vigilantes por intervalo (4, 10, 20 y 60 s).
--   · Los disparadores solo leen las columnas de identidad (campana_id, user_id, dueno_id, dm_id): nunca valor ni datos,
--     que pueden pesar casi 2 MB. Y nunca hacen fallar el guardado: si la marca no se puede subir, se pierde ese aviso y ya.
--
-- Origen (quién escribió, para que una pestaña no reaccione a sus propios cambios):
--   supabase-js no mantiene una sesión SQL entre peticiones, así que ni set_config() ni una RPC previa sirven (cada petición
--   es su propia transacción). Lo sencillo y fiable es una cabecera HTTP: el cliente crea su createClient con
--   global.headers = { 'x-hdm-origen': '<id aleatorio de la pestaña>' } y PostgREST la deja en request.headers, que el
--   disparador lee. Sin cabecera (editor SQL, funciones con la clave de servicio) origen queda null.
--   Si el cliente no quiere usarla, puede ignorar origen y comparar la version que ya conoce: las dos cosas funcionan.

-- ---------- tabla ----------
create table if not exists public.marcas (
  ambito      text primary key check (ambito ~ '^[cud]:[0-9a-f-]{36}$'),
  version     bigint not null default 0,
  actualizado timestamptz not null default now(),
  origen      text   -- id de la pestaña que escribió (cabecera x-hdm-origen); null si no venía
);
alter table public.marcas enable row level security;

-- ---------- subir una marca ----------
-- La usan solo los disparadores (no se puede llamar desde la web). Nunca lanza error: una marca perdida no rompe un guardado.
create or replace function public.subir_marca(a text) returns void
language plpgsql security definer set search_path = '' as $$
declare o text;
begin
  if a is null then return; end if;
  begin
    o := nullif(left(regexp_replace(coalesce(current_setting('request.headers', true)::json->>'x-hdm-origen', ''),
                                    '[^A-Za-z0-9_-]', '', 'g'), 64), '');
  exception when others then o := null;
  end;
  begin
    insert into public.marcas as m (ambito, version, actualizado, origen) values (a, 1, now(), o)
    on conflict (ambito) do update set version = m.version + 1, actualizado = now(), origen = excluded.origen;
  exception when others then
    raise warning 'marcas: no se pudo subir % (%)', a, sqlerrm;
  end;
end $$;
revoke all on function public.subir_marca(text) from public, anon, authenticated;

-- ---------- disparadores ----------
-- AFTER: la fila ya está guardada; la marca sube en la misma transacción y Realtime la emite al confirmar, cuando los datos ya
-- se pueden leer. Un upsert que acaba actualizando dispara el AFTER UPDATE (no el AFTER INSERT): sube una sola vez.

-- datos_campana → c:<campaña>. También cuando escribe un jugador (su dia:), para que el máster y los demás se enteren.
create or replace function public.marca_dato_campana() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform public.subir_marca('c:' || old.campana_id::text);
  else
    perform public.subir_marca('c:' || new.campana_id::text);
  end if;
  return null;
exception when others then return null;
end $$;
revoke all on function public.marca_dato_campana() from public, anon, authenticated;
drop trigger if exists marca_dato_campana on public.datos_campana;
create trigger marca_dato_campana after insert or update or delete on public.datos_campana
  for each row execute function public.marca_dato_campana();

-- personajes → c: de la campaña a la que está unido (la nueva y la vieja si cambió) y u: del dueño (el nuevo y el viejo si cambió).
-- Los ámbitos se suben siempre en el mismo orden (ordenados) para que dos guardados a la vez no se bloqueen entre sí.
create or replace function public.marca_personaje() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  for a in
    select distinct x from unnest(array[
      case when tg_op <> 'INSERT' and old.campana_id is not null then 'c:' || old.campana_id::text end,
      case when tg_op <> 'DELETE' and new.campana_id is not null then 'c:' || new.campana_id::text end,
      case when tg_op <> 'INSERT' then 'u:' || old.dueno_id::text end,
      case when tg_op <> 'DELETE' then 'u:' || new.dueno_id::text end
    ]) as t(x)
    where x is not null
    order by x
  loop
    perform public.subir_marca(a);
  end loop;
  return null;
exception when others then return null;
end $$;
revoke all on function public.marca_personaje() from public, anon, authenticated;
drop trigger if exists marca_personaje on public.personajes;
create trigger marca_personaje after insert or update or delete on public.personajes
  for each row execute function public.marca_personaje();

-- datos_usuario y modulos_usuario → u:<usuario>.
create or replace function public.marca_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform public.subir_marca('u:' || old.user_id::text);
  else
    perform public.subir_marca('u:' || new.user_id::text);
  end if;
  return null;
exception when others then return null;
end $$;
revoke all on function public.marca_usuario() from public, anon, authenticated;
drop trigger if exists marca_dato_usuario on public.datos_usuario;
create trigger marca_dato_usuario after insert or update or delete on public.datos_usuario
  for each row execute function public.marca_usuario();
drop trigger if exists marca_modulo_usuario on public.modulos_usuario;
create trigger marca_modulo_usuario after insert or update or delete on public.modulos_usuario
  for each row execute function public.marca_usuario();

-- modulos_dm → d:<DM>.
create or replace function public.marca_modulo_dm() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform public.subir_marca('d:' || old.dm_id::text);
  else
    perform public.subir_marca('d:' || new.dm_id::text);
  end if;
  return null;
exception when others then return null;
end $$;
revoke all on function public.marca_modulo_dm() from public, anon, authenticated;
drop trigger if exists marca_modulo_dm on public.modulos_dm;
create trigger marca_modulo_dm after insert or update or delete on public.modulos_dm
  for each row execute function public.marca_modulo_dm();

-- ---------- quién lee cada marca ----------
-- Mismo patrón que es_miembro() y es_jugador_de(): security definer y solo mira al usuario que llama.
-- Una sola función para no depender del orden en que Postgres evalúe las condiciones (el uuid se convierte después de validarlo).
--   · u:<yo>.
--   · c:<campaña> de la que soy miembro (máster o jugador; tener personaje no hace falta: la marca solo dice «algo cambió»).
--   · d:<DM>: el mío propio y el de los DM de los que soy jugador (los mismos cuyo contenido público puedo leer en modulos_dm).
create or replace function public.puedo_ver_marca(a text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare yo uuid := auth.uid(); id uuid;
begin
  if yo is null or a is null or a !~ '^[cud]:[0-9a-f-]{36}$' then return false; end if;
  id := substr(a, 3)::uuid;
  case left(a, 1)
    when 'u' then return id = yo;
    when 'c' then return public.es_miembro(id);
    when 'd' then return id = yo or public.es_jugador_de(id);
    else return false;
  end case;
exception when others then return false;
end $$;
revoke all on function public.puedo_ver_marca(text) from public, anon;
grant execute on function public.puedo_ver_marca(text) to authenticated;

drop policy if exists "leer mis marcas" on public.marcas;
create policy "leer mis marcas" on public.marcas
  for select to authenticated
  using (public.puedo_ver_marca(ambito));
-- Sin políticas de insert, update ni delete: solo escriben los disparadores (security definer, dueños de la tabla).

-- ---------- permisos de la tabla ----------
grant select on public.marcas to authenticated;
revoke insert, update, delete, truncate on public.marcas from authenticated;
revoke all on public.marcas from anon;
grant select, insert, update, delete on public.marcas to service_role;

-- ---------- Realtime ----------
-- Se añade a la publicación de Supabase solo si no estaba ya. Con la identidad de réplica por defecto basta: las filas son
-- diminutas y Realtime manda la fila nueva entera en cada cambio.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'marcas') then
    alter publication supabase_realtime add table public.marcas;
  end if;
end $$;

-- Que la API reconozca la tabla nueva al momento.
notify pgrst, 'reload schema';

-- ---------- cómo comprobarlo ----------
-- ¿Están los disparadores?
--   select event_object_table, trigger_name, event_manipulation from information_schema.triggers
--   where trigger_name like 'marca_%' order by 1, 2, 3;
-- ¿Está la tabla en Realtime?
--   select * from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'marcas';
-- Las marcas que más se mueven:
--   select ambito, version, actualizado, origen from public.marcas order by actualizado desc limit 20;
-- Subir a mano la de una campaña (debe aumentar version en 1):
--   select public.subir_marca('c:<uuid de la campaña>');
--   select * from public.marcas where ambito = 'c:<uuid de la campaña>';
-- Marcas huérfanas (campañas o usuarios que ya no existen); se pueden borrar sin problema:
--   delete from public.marcas m
--   where (m.ambito like 'c:%' and not exists (select 1 from public.campanas c where 'c:' || c.id::text = m.ambito))
--      or (m.ambito ~ '^[ud]:' and not exists (select 1 from auth.users u where u.id::text = substr(m.ambito, 3)));
--
-- ---------- cómo deshacerlo ----------
-- (la web debe haber vuelto antes a los vigilantes por intervalo)
--   alter publication supabase_realtime drop table public.marcas;
--   drop trigger if exists marca_dato_campana   on public.datos_campana;
--   drop trigger if exists marca_personaje      on public.personajes;
--   drop trigger if exists marca_dato_usuario   on public.datos_usuario;
--   drop trigger if exists marca_modulo_usuario on public.modulos_usuario;
--   drop trigger if exists marca_modulo_dm      on public.modulos_dm;
--   drop function if exists public.marca_dato_campana();
--   drop function if exists public.marca_personaje();
--   drop function if exists public.marca_usuario();
--   drop function if exists public.marca_modulo_dm();
--   drop function if exists public.puedo_ver_marca(text);
--   drop function if exists public.subir_marca(text);
--   drop table if exists public.marcas;
--   notify pgrst, 'reload schema';
