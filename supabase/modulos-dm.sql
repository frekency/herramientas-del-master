-- Herramientas del Máster · módulos de la casa por DM (lo que un DM tiene activado lo ven todos sus jugadores)
-- Ejecútalo DESPUÉS de schema.sql, campanas.sql y dm.sql: Supabase → SQL Editor → New query → pégalo entero → Run.
-- Se puede repetir sin romper nada.
--
-- Modelo:
--   · modulos_dm: el contenido de los módulos activos de cada DM, troceado (menos de 2 MB por fila) y separado por nivel:
--       - 'publico': lo que puede ver un jugador (conjuros, objetos no mágicos, clases, rasgos, especies, dotes, trasfondos,
--         reglas y las criaturas REDUCIDAS: nombre, tipo, tamaño, token y página; sin estadísticas).
--       - 'dm': todo lo demás (criaturas completas, tablas, objetos mágicos y los módulos que no son oficiales).
--   · jugadores_dm: qué DM creó a qué jugador. La rellena SOLO la función crear-jugador (con la clave de servicio);
--     nunca se miran los metadatos del usuario para dar permisos (el propio usuario puede cambiarlos).
--   · Un jugador lee las filas 'publico' de sus DM: los que le crearon la cuenta (jugadores_dm) y los máster de las
--     campañas en las que está. Nunca escribe. El DM lee y escribe solo lo suyo. Nadie más ve nada.

-- ---------- qué DM tiene a qué jugador ----------
create table if not exists public.jugadores_dm (
  jugador_id uuid not null references auth.users on delete cascade,
  dm_id      uuid not null references auth.users on delete cascade,
  creado     timestamptz not null default now(),
  primary key (jugador_id, dm_id),
  check (jugador_id <> dm_id)
);
create index if not exists jugadores_dm_dm on public.jugadores_dm (dm_id);
alter table public.jugadores_dm enable row level security;
-- Cada uno ve sus filas (el jugador, a sus DM; el DM, a sus jugadores). Sin políticas de escritura: desde la web no se escribe aquí.
drop policy if exists "ver mis vinculos" on public.jugadores_dm;
create policy "ver mis vinculos" on public.jugadores_dm
  for select to authenticated
  using (jugador_id = (select auth.uid()) or dm_id = (select auth.uid()));
grant select on public.jugadores_dm to authenticated;
revoke insert, update, delete on public.jugadores_dm from authenticated;
revoke all on public.jugadores_dm from anon;
grant select, insert, update, delete on public.jugadores_dm to service_role;   -- la función crear-jugador

-- ¿Soy jugador de este DM? (security definer: mira jugadores_dm, miembros_campana y campanas sin pasar por sus políticas;
-- plpgsql y no sql para que Postgres no exija las tablas al crear la función). El DM tiene que seguir teniendo la marca.
create or replace function public.es_jugador_de(dm uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if dm is null or dm = auth.uid() then return false; end if;
  if not exists (select 1 from public.dms where user_id = dm) then return false; end if;
  return exists (select 1 from public.jugadores_dm where jugador_id = auth.uid() and dm_id = dm)
      or exists (select 1 from public.miembros_campana m join public.campanas c on c.id = m.campana_id
                 where m.user_id = auth.uid() and c.master_id = dm);
end $$;
revoke all on function public.es_jugador_de(uuid) from public;
grant execute on function public.es_jugador_de(uuid) to authenticated;

-- ---------- los módulos de cada DM ----------
create table if not exists public.modulos_dm (
  dm_id       uuid not null default auth.uid() references auth.users on delete cascade,
  id          text not null check (id ~ '^[a-z0-9][a-z0-9._-]{0,119}$'),   -- clave del trozo: <nivel p|d>.<módulo>.<tipo>.<n>
  nivel       text not null check (nivel in ('publico','dm')),
  datos       jsonb not null,
  actualizado timestamptz not null default now(),
  primary key (dm_id, id),
  check (octet_length(datos::text) < 2000000)
);
create index if not exists modulos_dm_nivel on public.modulos_dm (dm_id, nivel);
alter table public.modulos_dm enable row level security;
-- El DM (con la marca) lee y escribe todo lo suyo.
drop policy if exists "el dm lo suyo" on public.modulos_dm;
create policy "el dm lo suyo" on public.modulos_dm
  for all to authenticated
  using (dm_id = (select auth.uid()) and public.es_dm())
  with check (dm_id = (select auth.uid()) and public.es_dm());
-- El jugador solo LEE lo público de sus DM. No hay política de escritura para él.
drop policy if exists "el jugador lee lo publico de sus dm" on public.modulos_dm;
create policy "el jugador lee lo publico de sus dm" on public.modulos_dm
  for select to authenticated
  using (nivel = 'publico' and public.es_jugador_de(dm_id));

-- Cada cambio deja la hora, y como mucho 400 trozos por DM (los cuatro manuales con todo ocupan unas 60) para que nadie llene la base de datos.
-- Ojo: un upsert (insert … on conflict do update) dispara SIEMPRE el trigger BEFORE INSERT, aunque luego acabe actualizando una fila que
-- ya existe; por eso el límite solo cuenta si el trozo es nuevo de verdad (si no, un DM con 400 trozos no podría ni reescribir los suyos).
create or replace function public.proteger_modulo_dm() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  if tg_op = 'INSERT'
     and not exists (select 1 from public.modulos_dm where dm_id = new.dm_id and id = new.id)
     and (select count(*) from public.modulos_dm where dm_id = new.dm_id) >= 400 then
    raise exception 'Has llegado al límite de 400 trozos de módulos de la casa';
  end if;
  if tg_op = 'UPDATE' then new.dm_id := old.dm_id; end if;
  new.actualizado := now();
  return new;
end $$;
drop trigger if exists proteger_modulo_dm on public.modulos_dm;
create trigger proteger_modulo_dm before insert or update on public.modulos_dm
  for each row execute function public.proteger_modulo_dm();

-- Permisos de la tabla para quien ha iniciado sesión (sin esto: «permission denied for table»). La seguridad real la ponen las políticas.
grant select, insert, update, delete on public.modulos_dm to authenticated;
revoke all on public.modulos_dm from anon;
grant select, insert, update, delete on public.modulos_dm to service_role;

-- ---------- limpieza del canal anterior ----------
-- Antes el máster publicaba sus módulos en cada campaña (claves «modc.…» de datos_campana), pero la política de lectura del
-- jugador nunca dejó leerlas. Ese canal se retira: se borran sus filas (la web ya no las escribe ni las lee).
delete from public.datos_campana where clave like 'modc.%';

-- ---------- (opcional) jugadores creados antes de este cambio ----------
-- Los jugadores que ya están en alguna campaña del DM ven sus módulos sin hacer nada. Si un jugador se creó antes de este
-- cambio y NO está en ninguna campaña, se puede ligar a mano a su DM (sustituye los nombres de usuario):
--   insert into public.jugadores_dm (jugador_id, dm_id)
--   select j.user_id, d.user_id from public.perfiles j, public.perfiles d
--   where lower(j.usuario) = lower('nombre_del_jugador') and lower(d.usuario) = lower('nombre_del_dm')
--   on conflict do nothing;
--
-- ---------- (a mano) desvincular a un jugador de un DM ----------
-- Desde la web no se puede (jugadores_dm no tiene políticas de escritura). Para que un jugador deje de ver lo público de un DM:
--   delete from public.jugadores_dm
--   where jugador_id = (select user_id from public.perfiles where lower(usuario) = lower('nombre_del_jugador'))
--     and dm_id      = (select user_id from public.perfiles where lower(usuario) = lower('nombre_del_dm'));
-- (o directamente: delete from public.jugadores_dm where jugador_id = '<uuid del jugador>' and dm_id = '<uuid del DM>';)
-- Si además sigue en alguna campaña de ese DM (miembros_campana), lo seguirá viendo hasta que salga de ella.

-- Que la API reconozca las tablas nuevas al momento.
notify pgrst, 'reload schema';
