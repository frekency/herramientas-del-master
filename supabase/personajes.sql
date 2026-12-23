-- Herramientas del Máster · personajes con dueño que se unen a una campaña (sin copiarse)
-- Ejecútalo DESPUÉS de schema.sql, campanas.sql, permisos.sql, sincro.sql, jugadores.sql, diario-personaje.sql, dm.sql,
-- oneshot.sql y modulos-dm.sql: Supabase → SQL Editor → New query → pégalo entero → Run. Se puede repetir sin romper nada.
-- OJO: si vuelves a ejecutar campanas.sql, jugadores.sql o diario-personaje.sql, ejecuta después este archivo otra vez
-- (esos archivos devuelven las políticas de datos_campana y es_dueno_diario() a su versión anterior).
-- No hay migración: todavía no hay jugadores con personajes en la cuenta.
--
-- Modelo:
--   · Un personaje es una fila de «personajes» con su dueño (un jugador). Lo crea el propio jugador o un DM para uno de sus jugadores.
--   · Se UNE a una sola campaña (o one-shot) a la vez, sin copiarse: campana_id. Libre = null.
--     Para cambiar de campaña hay que quitarlo de la suya (campana_id = null) y luego unirlo a la otra.
--   · Unirlo exige que la campaña esté abierta y que el dueño sea miembro de ella (o que lo haga su máster).
--   · Ven la ficha completa: el dueño, quien lo creó y el máster de la campaña a la que está unido. Nadie más.
--   · La editan: el dueño, el máster de la campaña a la que está unido (mientras esté abierta) y el DM que lo creó, aunque
--     no sea el máster de su campaña (así puede unir a una campaña suya el personaje libre que creó para un jugador).
--   · Los compañeros de grupo solo ven de los demás nombre, retrato, clase, nivel y PG (vista personajes_companeros).
--   · En datos_campana, un jugador solo lee algo de la campaña si tiene al menos un personaje unido a ella; sin personaje,
--     de la campaña solo ve la fila de campanas (nombre). Y solo escribe (su diario, lo que se le abre) si la campaña está abierta.
--
-- Políticas que se eliminan y se vuelven a crear en datos_campana (mismos nombres que las desplegadas):
--   «leer los de mi campaña», «el master crea», «el master edita todo, el jugador lo que se le abre», «el master borra»,
--   «el jugador crea su diario» y «el jugador edita su diario».
-- Cambios respecto a lo desplegado: el jugador ya no lee «fch:» (las fichas viven ahora en personajes), lee «hb:» (las reglas
-- homebrew del máster), necesita tiene_pj_en() para leer nada y campana_abierta() para escribir nada.
-- es_dueno_diario() se reescribe (misma firma y permisos): ya no mira fch:/pj:, sino la tabla personajes.

-- ---------- personajes ----------
-- creado_por no lleva clave foránea a auth.users a propósito: si la cuenta del DM que lo creó se borra, el personaje es del
-- jugador y no debe desaparecer (con «on delete cascade» se borraría; con «set null» chocaría con el not null).
create table if not exists public.personajes (
  id              text primary key check (id ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),   -- el id de la ficha (f…); el diario es «dia:<id>»
  dueno_id        uuid not null references auth.users on delete cascade,
  creado_por      uuid not null default auth.uid(),
  campana_id      uuid references public.campanas on delete set null,
  estado          text not null default 'activo' check (estado in ('activo','retirado')),
  valor           jsonb,
  borrado         boolean not null default false,
  version         integer not null default 1,
  actualizado     timestamptz not null default now(),
  actualizado_por uuid references auth.users on delete set null,
  constraint personajes_valor_check
    check ((borrado and valor is null) or (not borrado and valor is not null and octet_length(valor::text) < 2000000))
);
create index if not exists personajes_dueno on public.personajes (dueno_id);
create index if not exists personajes_campana on public.personajes (campana_id);
alter table public.personajes enable row level security;

-- ---------- funciones auxiliares ----------
-- Mismo patrón que rol_en() y es_miembro(): security definer, stable, search_path vacío, y solo miran al usuario que llama.
-- Las políticas las llaman en vez de consultar miembros_campana o personajes directamente.

-- ¿Tengo algún personaje vivo (no borrado) unido a esta campaña?
create or replace function public.tiene_pj_en(cid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return exists (select 1 from public.personajes
                 where campana_id = cid and dueno_id = auth.uid() and not borrado);
end $$;
revoke all on function public.tiene_pj_en(uuid) from public;
grant execute on function public.tiene_pj_en(uuid) to authenticated;

-- ¿Soy el máster de la campaña a la que está unido este personaje?
create or replace function public.master_de_pj(pid text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return exists (select 1 from public.personajes p
                 join public.miembros_campana m on m.campana_id = p.campana_id
                 where p.id = pid and m.user_id = auth.uid() and m.rol = 'master');
end $$;
revoke all on function public.master_de_pj(text) from public;
grant execute on function public.master_de_pj(text) to authenticated;

-- ¿Es este usuario jugador mío? (yo soy DM y él está en jugadores_dm conmigo o en alguna de mis campañas).
-- Es la dirección contraria a es_jugador_de() (modulos-dm.sql), que pregunta si YO soy jugador de un DM.
create or replace function public.es_mi_jugador(j uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if j is null or j = auth.uid() then return false; end if;
  if not exists (select 1 from public.dms where user_id = auth.uid()) then return false; end if;
  return exists (select 1 from public.jugadores_dm where jugador_id = j and dm_id = auth.uid())
      or exists (select 1 from public.miembros_campana m join public.campanas c on c.id = m.campana_id
                 where m.user_id = j and c.master_id = auth.uid());
end $$;
revoke all on function public.es_mi_jugador(uuid) from public;
grant execute on function public.es_mi_jugador(uuid) to authenticated;

-- Diario del personaje («dia:<id de la ficha>» en datos_campana). Misma firma y permisos que en diario-personaje.sql.
-- Antes: se deducía de fch:<id> → pj:<jugador> → perfiles.usuario. Ahora: soy el dueño del personaje <id> y está unido a esta campaña.
create or replace function public.es_dueno_diario(cid uuid, k text) returns boolean
language sql stable security definer set search_path = '' as $$
  select k like 'dia:%' and exists (
    select 1 from public.personajes p
    where p.id = substr(k, 5)
      and p.campana_id = cid
      and p.dueno_id = (select auth.uid())
      and not p.borrado
  );
$$;
revoke all on function public.es_dueno_diario(uuid, text) from public;
grant execute on function public.es_dueno_diario(uuid, text) to authenticated;

-- ---------- disparador ----------
-- Cada cambio sube la versión y deja quién y cuándo. Además:
--   · id y creado_por no cambian nunca (creado_por lo pone la base de datos al crear).
--   · estado (activo/retirado) solo lo cambia el máster de la campaña a la que está unido; al crear queda 'activo'
--     salvo que lo cree ese máster.
--   · dueno_id solo lo cambia el dueño actual o el DM que lo creó (y este, solo a sí mismo o a un jugador suyo).
--   · campana_id: de null a una campaña (unir) o de una campaña a null (quitar); nunca de una campaña a otra directamente.
--     Unir (y cambiar de dueño estando unido) exige campaña abierta y que el dueño sea miembro, o que lo haga su máster.
--     Si no lo hace el dueño (el DM que lo creó), además tiene que ser el máster de la campaña de destino y el dueño, miembro
--     de ella o jugador suyo (es_mi_jugador).
--     Quitarlo de su campaña: el dueño, o el máster de esa campaña mientras esté abierta (al DM que lo creó no le basta).
--   · Como mucho 200 personajes por dueño, para que nadie llene la base de datos. Ojo: el recuento pasa por la RLS de quien
--     llama; el jugador ve todos los suyos, un DM solo los que puede leer.
-- Un upsert (insert … on conflict do update) dispara siempre el BEFORE INSERT aunque acabe actualizando: si la fila ya existe,
-- este paso no toca nada y decide el BEFORE UPDATE (si no, cada upsert del máster devolvería el estado a 'activo').
create or replace function public.proteger_personaje() returns trigger
language plpgsql set search_path = '' as $$
declare yo uuid := auth.uid(); unir boolean;
begin
  -- Regla de forma, también desde el editor SQL: un personaje está en una sola campaña.
  if tg_op = 'UPDATE' then
    if old.campana_id is not null and new.campana_id is not null and new.campana_id <> old.campana_id then
      raise exception 'El personaje ya está en otra campaña: quítalo de ella antes de unirlo a esta';
    end if;
  end if;
  if current_user not in ('authenticated','anon') then return new; end if;
  new.actualizado_por := yo;
  new.actualizado := now();
  if tg_op = 'INSERT' then
    if exists (select 1 from public.personajes where id = new.id) then return new; end if;
    unir := new.campana_id is not null;
    new.creado_por := yo;
    new.version := 1;
    if new.campana_id is null or public.rol_en(new.campana_id) is distinct from 'master' then
      new.estado := 'activo';
    end if;
    if (select count(*) from public.personajes where dueno_id = new.dueno_id) >= 200 then
      raise exception 'Has llegado al límite de 200 personajes por jugador';
    end if;
  else
    unir := new.campana_id is not null and (old.campana_id is null or new.dueno_id <> old.dueno_id);
    new.id := old.id; new.creado_por := old.creado_por;
    new.version := old.version + 1;
    if new.estado is distinct from old.estado and public.rol_en(old.campana_id) is distinct from 'master' then
      new.estado := old.estado;
    end if;
    if old.campana_id is not null and new.campana_id is null and old.dueno_id <> yo
       and not (public.rol_en(old.campana_id) = 'master' and public.campana_abierta(old.campana_id)) then
      raise exception 'Solo el dueño o el máster de la campaña pueden quitar el personaje de ella';
    end if;
    if new.dueno_id <> old.dueno_id then
      if old.dueno_id = yo then
        null;   -- el dueño actual se lo puede dar a otro
      elsif old.creado_por = yo and public.es_dm() then
        if new.dueno_id <> yo and not public.es_mi_jugador(new.dueno_id) then
          raise exception 'Solo puedes asignar el personaje a uno de tus jugadores';
        end if;
      else
        raise exception 'Solo el dueño o el DM que lo creó pueden cambiar de quién es el personaje';
      end if;
      if (select count(*) from public.personajes where dueno_id = new.dueno_id) >= 200 then
        raise exception 'Has llegado al límite de 200 personajes por jugador';
      end if;
    end if;
  end if;
  if unir then
    if not public.campana_abierta(new.campana_id) then
      raise exception 'La campaña está cerrada: no se le pueden unir personajes';
    end if;
    if public.rol_en(new.campana_id) is distinct from 'master'
       and not exists (select 1 from public.miembros_campana
                       where campana_id = new.campana_id and user_id = new.dueno_id) then
      raise exception 'El dueño del personaje no es jugador de esa campaña';
    end if;
    -- Lo une quien no es su dueño (el DM que lo creó): solo a una campaña suya y si el dueño es jugador de ella o suyo.
    if tg_op = 'UPDATE' and old.dueno_id <> yo then
      if public.rol_en(new.campana_id) is distinct from 'master' then
        raise exception 'Solo puedes unir el personaje a una campaña de la que eres máster';
      end if;
      if not public.es_mi_jugador(new.dueno_id)
         and not exists (select 1 from public.miembros_campana
                         where campana_id = new.campana_id and user_id = new.dueno_id) then
        raise exception 'El dueño del personaje no es jugador tuyo ni de esa campaña';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists proteger_personaje on public.personajes;
create trigger proteger_personaje before insert or update on public.personajes
  for each row execute function public.proteger_personaje();

-- ---------- RLS de personajes ----------
-- Leer la ficha completa: el dueño, quien lo creó y el máster de la campaña a la que está unido. Nunca los compañeros.
drop policy if exists "leer mis personajes y los de mis campañas" on public.personajes;
create policy "leer mis personajes y los de mis campañas" on public.personajes
  for select to authenticated
  using (dueno_id = (select auth.uid())
         or creado_por = (select auth.uid())
         or public.rol_en(campana_id) = 'master');

-- Crear: uno propio, o un DM para uno de sus jugadores (creado_por lo pone el disparador).
drop policy if exists "crear los mios o para mis jugadores" on public.personajes;
create policy "crear los mios o para mis jugadores" on public.personajes
  for insert to authenticated
  with check (dueno_id = (select auth.uid()) or public.es_mi_jugador(dueno_id));

-- Editar: el dueño siempre; el máster de la campaña a la que está unido, mientras esté abierta; y el DM que lo creó, aunque
-- no sea el máster de su campaña (para unir a una campaña suya el personaje libre que creó para un jugador).
-- El with check deja además que el máster lo quite de su campaña (campana_id = null) y que el dueño o quien lo creó
-- cambie el dueño (creado_por = yo ya cubre al DM que lo creó, sin exigir es_dm(): un jugador que creó el suyo y lo regala
-- también lo necesita); lo que se puede cambiar y cómo lo decide el disparador.
drop policy if exists "editar el dueno o el master" on public.personajes;
create policy "editar el dueno o el master" on public.personajes
  for update to authenticated
  using (dueno_id = (select auth.uid())
         or (creado_por = (select auth.uid()) and public.es_dm())
         or (public.rol_en(campana_id) = 'master' and public.campana_abierta(campana_id)))
  with check (dueno_id = (select auth.uid())
              or creado_por = (select auth.uid())
              or campana_id is null
              or (public.rol_en(campana_id) = 'master' and public.campana_abierta(campana_id)));

-- Borrar: el dueño o el DM que lo creó.
drop policy if exists "borrar el dueno o quien lo creo" on public.personajes;
create policy "borrar el dueno o quien lo creo" on public.personajes
  for delete to authenticated
  using (dueno_id = (select auth.uid())
         or (creado_por = (select auth.uid()) and public.es_dm()));

-- ---------- lo que ven los compañeros ----------
-- Helpers sin privilegios (no son security definer): solo transforman el jsonb que reciben. Toleran fichas con basura:
-- un valor raro no puede romper la vista para todo el grupo.
create or replace function public.pj_num(j jsonb, lo integer, hi integer, def integer) returns integer
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'number' then least(greatest(floor(j::numeric), lo), hi)::integer else def end;
$$;
revoke all on function public.pj_num(jsonb, integer, integer, integer) from public;
grant execute on function public.pj_num(jsonb, integer, integer, integer) to authenticated;

create or replace function public.pj_imagen(j jsonb, maximo integer) returns text
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'string' and length(j #>> '{}') <= maximo
              and (j #>> '{}') ~ '^data:image/(webp|png|jpeg|gif);base64,[A-Za-z0-9+/=]+$'
         then j #>> '{}' end;
$$;
revoke all on function public.pj_imagen(jsonb, integer) from public;
grant execute on function public.pj_imagen(jsonb, integer) to authenticated;

-- Lo único que sale de la ficha para los compañeros: nombre, retrato (token e imagen base, sin los de cada estado),
-- clases con su nivel, nivel total y PG (actuales, máximos y temporales).
-- Los PG máximos se calculan como hpMax() de js/core/ficha-core.js: por cada nivel (los 20 primeros de clase válida) el dado
-- (el primero, el máximo del dado de su clase) + mod. de Constitución, mínimo 1; + pgn por nivel; + 2 por nivel con la dote Duro.
create or replace function public.resumen_companero(v jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  with niv as (
    select e.x->>'c' as c, e.x->'hp' as hp, e.i,
           case e.x->>'c' when 'barbaro' then 12 when 'guerrero' then 10 when 'paladin' then 10 when 'explorador' then 10
                          when 'hechicero' then 6 when 'mago' then 6 else 8 end as d
    from jsonb_array_elements(case when jsonb_typeof(v->'niveles') = 'array' then v->'niveles' else '[]'::jsonb end)
         with ordinality as e(x, i)
    where e.i <= 20
      and e.x->>'c' in ('artifice','barbaro','bardo','brujo','clerigo','druida','explorador','guerrero','hechicero','mago','monje','paladin','picaro')
  ), dado as (
    select c, case when row_number() over (order by i) = 1 then d else public.pj_num(hp, 1, d, 1) end as hp from niv
  ), tot as (
    select count(*)::integer as nivel,
           coalesce(sum(greatest(1, hp + floor((public.pj_num(v->'car'->'con', 1, 30, 10) - 10) / 2.0)::integer)), 0)::integer as base
    from dado
  ), mx as (
    select nivel,
           base + nivel * public.pj_num(v->'pgn', 0, 5, 0)
           + case when exists (select 1
                               from jsonb_array_elements(case when jsonb_typeof(v->'dotes') = 'array' then v->'dotes' else '[]'::jsonb end) dt(x)
                               where jsonb_typeof(dt.x) = 'string' and lower(btrim(dt.x #>> '{}')) = 'duro')
                  then 2 * nivel else 0 end as maximo
    from tot
  )
  select jsonb_build_object(
    'nombre', case when jsonb_typeof(v->'nombre') = 'string' then left(v->>'nombre', 80) else '' end,
    'ret',    jsonb_strip_nulls(jsonb_build_object('tok', public.pj_imagen(v->'ret'->'tok', 60000),
                                                   'img', public.pj_imagen(v->'ret'->'img', 260000))),
    'clases', coalesce((select jsonb_object_agg(q.c, q.n) from (select c, count(*) as n from dado group by c) q), '{}'::jsonb),
    'nivel',  mx.nivel,
    'pg',     jsonb_build_object(
                'cur',  case when coalesce(jsonb_typeof(v->'hp'), 'null') = 'null' then mx.maximo
                             else public.pj_num(v->'hp', 0, mx.maximo, mx.maximo) end,
                'max',  mx.maximo,
                'temp', public.pj_num(v->'temp', 0, 999, 0))
  )
  from mx;
$$;
revoke all on function public.resumen_companero(jsonb) from public;
grant execute on function public.resumen_companero(jsonb) to authenticated;

-- La vista corre con los permisos de su dueño (security_invoker = false: se salta la RLS de personajes) y filtra ella misma:
-- solo personajes unidos a una campaña donde yo soy el máster o tengo un personaje unido (y sigo siendo jugador de ella).
-- security_barrier: los filtros que añada quien consulta no se evalúan antes que el nuestro (no se puede sonsacar nada).
-- Solo se da SELECT: una vista simple sería actualizable y, con los permisos de su dueño, saltaría la RLS al escribir.
drop view if exists public.personajes_companeros;
create view public.personajes_companeros with (security_barrier = true, security_invoker = false) as
  select p.id, p.campana_id, p.dueno_id, p.estado,
         public.resumen_companero(p.valor) as resumen
  from public.personajes p
  where p.campana_id is not null
    and not p.borrado
    and (public.rol_en(p.campana_id) = 'master'
         or (public.rol_en(p.campana_id) = 'jugador' and public.tiene_pj_en(p.campana_id)));
revoke all on public.personajes_companeros from public, anon, authenticated;
grant select on public.personajes_companeros to authenticated;

-- ---------- datos de la campaña ----------
-- Lectura: el máster todo. El jugador, solo si tiene un personaje unido a la campaña, y entonces lo de antes menos «fch:»
-- (las fichas ya no van aquí) y más «hb:» (las reglas homebrew que el máster activa en la campaña). Sin personaje, nada.
drop policy if exists "leer los de mi campaña" on public.datos_campana;
create policy "leer los de mi campaña" on public.datos_campana
  for select to authenticated
  using (
    public.rol_en(campana_id) = 'master'
    or (public.rol_en(campana_id) = 'jugador' and public.tiene_pj_en(campana_id) and (
         borrado
         or clave like 'pj:%' or clave like 'pub:%' or clave like 'hb:%'
         or clave = 'cfg:permisos' or clave = 'cfg:reloj'
         or (clave like 'nota:%' and coalesce(valor->>'visibilidad', 'dm') = any (array['jugadores','enlace']))
         or (clave like 'grp:%' and coalesce(valor->>'tipo', '') = 'jugadores')
         or public.es_dueno_diario(campana_id, clave)
    ))
  );

-- El máster crea, edita y borra siempre, también con la campaña cerrada (p. ej. para publicar el resumen de un one-shot).
drop policy if exists "el master crea" on public.datos_campana;
create policy "el master crea" on public.datos_campana
  for insert to authenticated
  with check (public.rol_en(campana_id) = 'master');

drop policy if exists "el master borra" on public.datos_campana;
create policy "el master borra" on public.datos_campana
  for delete to authenticated
  using (public.rol_en(campana_id) = 'master');

-- El jugador edita lo que el máster le abre solo con la campaña abierta y con un personaje unido (si no, ni lo lee).
drop policy if exists "el master edita todo, el jugador lo que se le abre" on public.datos_campana;
create policy "el master edita todo, el jugador lo que se le abre" on public.datos_campana
  for update to authenticated
  using (public.rol_en(campana_id) = 'master'
         or (public.rol_en(campana_id) = 'jugador' and editable_jugador
             and public.campana_abierta(campana_id) and public.tiene_pj_en(campana_id)))
  with check (public.rol_en(campana_id) = 'master'
              or (public.rol_en(campana_id) = 'jugador' and editable_jugador
                  and public.campana_abierta(campana_id) and public.tiene_pj_en(campana_id)));

-- Su diario: crearlo y editarlo, solo con la campaña abierta. Borrar sigue siendo solo del máster.
drop policy if exists "el jugador crea su diario" on public.datos_campana;
create policy "el jugador crea su diario" on public.datos_campana
  for insert to authenticated
  with check (public.rol_en(campana_id) = 'jugador' and public.campana_abierta(campana_id)
              and public.es_dueno_diario(campana_id, clave));

drop policy if exists "el jugador edita su diario" on public.datos_campana;
create policy "el jugador edita su diario" on public.datos_campana
  for update to authenticated
  using (public.rol_en(campana_id) = 'jugador' and public.campana_abierta(campana_id)
         and public.es_dueno_diario(campana_id, clave))
  with check (public.rol_en(campana_id) = 'jugador' and public.campana_abierta(campana_id)
              and public.es_dueno_diario(campana_id, clave));

-- ---------- permisos de las tablas ----------
-- Solo abren la puerta (como en permisos.sql); la RLS decide fila por fila. Nada para anon.
grant select, insert, update, delete on public.personajes to authenticated;
revoke all on public.personajes from anon;
grant select, insert, update, delete on public.personajes to service_role;

-- Que la API reconozca la tabla y la vista nuevas al momento.
notify pgrst, 'reload schema';
