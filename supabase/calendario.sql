-- Herramientas del Máster · el enlace del calendario de partidas
-- Ejecútalo DESPUÉS de campanas.sql, sincro.sql, oneshot.sql y personajes.sql: Supabase → SQL Editor → New query → pégalo entero → Run.
-- Se puede repetir sin romper nada (los enlaces ya creados siguen valiendo) y no redefine nada de otros archivos.
--
-- Modelo:
--   · Cada cuenta tiene como mucho un enlace secreto. Quien lo tenga ve sus próximas partidas (campaña, sesión, fecha y hora) y nada más.
--   · Lo lee la función «calendario» (supabase/functions/calendario) con la clave de servicio; desde la web nadie puede consultar un token.
--   · Sale lo mismo que la app enseña en «Próximas sesiones»: las filas «pub:», nunca las notas del máster.
--   · Cambiar el enlace o quitarlo deja el anterior sin efecto.

create table if not exists public.enlaces_calendario (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  token   text not null unique check (token ~ '^[0-9a-f]{64}$'),
  creado  timestamptz not null default now()
);
alter table public.enlaces_calendario enable row level security;
drop policy if exists "ver mi enlace" on public.enlaces_calendario;
create policy "ver mi enlace" on public.enlaces_calendario
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "quitar mi enlace" on public.enlaces_calendario;
create policy "quitar mi enlace" on public.enlaces_calendario
  for delete to authenticated using (user_id = (select auth.uid()));
-- Sin políticas de insert ni update: el token lo pone siempre renovar_calendario(), nunca la web.
revoke all on public.enlaces_calendario from anon, authenticated;
grant select, delete on public.enlaces_calendario to authenticated;
grant select on public.enlaces_calendario to service_role;

-- Crea mi enlace o, si ya tenía, lo cambia por otro. Devuelve el token nuevo.
create or replace function public.renovar_calendario() returns text
language plpgsql security definer set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  insert into public.enlaces_calendario (user_id, token) values (auth.uid(), t)
  on conflict (user_id) do update set token = excluded.token, creado = now();
  return t;
end $$;
revoke all on function public.renovar_calendario() from public, anon;
grant execute on function public.renovar_calendario() to authenticated;

-- Las próximas partidas del dueño del enlace, o null si el enlace no existe.
-- Quién ve qué, igual que en la política «leer los de mi campaña»: el máster, y el jugador que tiene un personaje en la campaña.
-- Se cuenta desde ayer: el servidor va en UTC y la partida de hoy no debe desaparecer donde aún no ha terminado el día.
create or replace function public.calendario_partidas(t text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid;
begin
  select user_id into u from public.enlaces_calendario where token = t;
  if u is null then return null; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'campana', x.campana, 'nombre', x.nombre, 'fecha', x.fecha, 'hora', x.hora, 'zona', x.zona, 'actualizado', x.actualizado)
                     order by x.fecha, x.hora nulls last, x.campana, x.id)
    from (
      select c.id::text || '-' || substr(d.clave, 5) as id, c.nombre as campana,
             coalesce(d.valor->>'nombre', '') as nombre, d.valor->>'fecha' as fecha,
             d.valor->>'hora' as hora, d.valor->>'zona' as zona, d.actualizado
      from public.miembros_campana m
      join public.campanas c on c.id = m.campana_id and c.estado = 'abierta'
      join public.datos_campana d on d.campana_id = c.id and d.clave like 'pub:%' and not d.borrado
      where m.user_id = u
        and (m.rol = 'master' or exists (select 1 from public.personajes p
                                         where p.campana_id = c.id and p.dueno_id = u and not p.borrado))
        and coalesce(d.valor->>'tipo', 'sesion') = 'sesion'
        and d.valor->>'estado' in ('planeada', 'en curso', 'en pausa')
        and d.valor->>'fecha' ~ '^\d{4}-\d{2}-\d{2}$'
        and d.valor->>'fecha' >= to_char((now() at time zone 'utc')::date - 1, 'YYYY-MM-DD')
      order by d.valor->>'fecha'
      limit 500
    ) x), '[]'::jsonb);
end $$;
revoke all on function public.calendario_partidas(text) from public, anon, authenticated;
grant execute on function public.calendario_partidas(text) to service_role;
