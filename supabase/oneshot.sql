-- Herramientas del Máster · one-shots y campañas cerradas
-- Ejecútalo UNA vez: Supabase → SQL Editor → New query → pégalo entero → Run. Se puede repetir sin romper nada.
-- Requiere haber ejecutado antes schema.sql, campanas.sql, permisos.sql y dm.sql.
-- OJO: si vuelves a ejecutar campanas.sql, ejecuta después este archivo otra vez (campanas.sql devuelve
-- proteger_campana() y unirse_campana() a su versión sin one-shots).
--
-- Modelo:
--   · Un one-shot es una campaña de una sola sesión: misma tabla, tipo = 'oneshot'.
--   · Toda campaña está abierta o cerrada. Al cerrarla queda la fecha (cerrada); al reabrirla se borra.
--   · En una campaña cerrada no entra nadie nuevo. Otras reglas (p. ej. que el jugador no escriba) usan campana_abierta().
--   · El límite de 20 campañas por máster cuenta solo las abiertas, para que los one-shots ya jugados no agoten el cupo.

-- ---------- columnas nuevas ----------
-- Las campañas que ya existen quedan como 'campana' y 'abierta' (los valores por defecto).
alter table public.campanas
  add column if not exists tipo   text not null default 'campana' check (tipo in ('campana','oneshot')),
  add column if not exists estado text not null default 'abierta' check (estado in ('abierta','cerrada')),
  add column if not exists cerrada timestamptz;
create index if not exists campanas_master_estado on public.campanas (master_id, estado);

-- Cambiar tipo o estado es editar la campaña: la política «editar las mias» (campanas.sql) ya lo limita al máster.

-- ---------- disparador ----------
-- Antes: al insertar, como mucho 20 campañas por máster (contando todas).
-- Ahora:  como mucho 20 campañas ABIERTAS por máster (también al reabrir una) y 200 en total, cerradas incluidas,
--         para que nadie llene la base de datos creando y cerrando campañas sin fin.
-- La fecha de cierre la pone siempre la base de datos (también desde el editor SQL); lo que mande la web se ignora.
create or replace function public.proteger_campana() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.estado <> 'cerrada' then
    new.cerrada := null;
  elsif tg_op = 'INSERT' then
    new.cerrada := now();
  elsif old.estado = 'cerrada' then
    new.cerrada := coalesce(old.cerrada, now());   -- ya estaba cerrada: conserva la fecha
  else
    new.cerrada := now();
  end if;
  if current_user not in ('authenticated','anon') then return new; end if;
  if tg_op = 'UPDATE' then
    new.master_id := old.master_id; new.creado := old.creado;
    if new.estado = 'abierta' and old.estado = 'cerrada'
       and (select count(*) from public.campanas where master_id = new.master_id and estado = 'abierta') >= 20 then
      raise exception 'Has llegado al límite de 20 campañas abiertas: cierra alguna antes de reabrir esta';
    end if;
  elsif (select count(*) from public.campanas where master_id = new.master_id) >= 200 then
    raise exception 'Has llegado al límite de 200 campañas en total: borra alguna cerrada';
  elsif new.estado = 'abierta'
        and (select count(*) from public.campanas where master_id = new.master_id and estado = 'abierta') >= 20 then
    raise exception 'Has llegado al límite de 20 campañas abiertas: cierra alguna';
  end if;
  new.actualizado := now();
  return new;
end $$;
drop trigger if exists proteger_campana on public.campanas;
create trigger proteger_campana before insert or update on public.campanas
  for each row execute function public.proteger_campana();

-- ---------- funciones auxiliares ----------
-- ¿Está abierta la campaña? Mismo patrón que rol_en() y es_miembro(): las políticas la llaman en vez de consultar campanas.
create or replace function public.campana_abierta(cid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return exists (select 1 from public.campanas where id = cid and estado = 'abierta');
end $$;
revoke all on function public.campana_abierta(uuid) from public;
grant execute on function public.campana_abierta(uuid) to authenticated;

-- El máster cierra (cerrar = true) o reabre (cerrar = false) su campaña o one-shot.
-- Corre con los permisos de quien llama: la RLS solo deja tocar las campañas propias y el disparador pone la fecha.
create or replace function public.cerrar_campana(cid uuid, cerrar boolean default true) returns void
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  if not exists (select 1 from public.campanas where id = cid and master_id = auth.uid()) then
    raise exception 'Solo el máster puede cerrar o reabrir la campaña';
  end if;
  update public.campanas set estado = case when cerrar then 'cerrada' else 'abierta' end
    where id = cid and master_id = auth.uid();
end $$;
revoke all on function public.cerrar_campana(uuid, boolean) from public;
grant execute on function public.cerrar_campana(uuid, boolean) to authenticated;

-- ---------- invitaciones ----------
-- Igual que en campanas.sql (misma firma y permisos), pero una campaña cerrada ya no admite jugadores nuevos.
-- Quien ya estaba dentro sigue entrando con el código, como antes.
create or replace function public.unirse_campana(c text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare inv public.invitaciones_campana; cp public.campanas;
begin
  if auth.uid() is null then raise exception 'Inicia sesión para unirte'; end if;
  select * into inv from public.invitaciones_campana where codigo = upper(trim(c)) for update;
  if not found or inv.caduca < now() or inv.usos >= inv.usos_max then
    raise exception 'Invitación no válida o caducada';
  end if;
  if exists (select 1 from public.miembros_campana where campana_id = inv.campana_id and user_id = auth.uid()) then
    return inv.campana_id;   -- ya estaba dentro: no gasta un uso
  end if;
  select * into cp from public.campanas where id = inv.campana_id;
  if cp.estado = 'cerrada' then
    if cp.tipo = 'oneshot' then raise exception 'El one-shot ya ha terminado'; end if;
    raise exception 'La campaña está cerrada';
  end if;
  if (select count(*) from public.miembros_campana where campana_id = inv.campana_id) >= 30 then
    raise exception 'La campaña está completa';
  end if;
  insert into public.miembros_campana (campana_id, user_id, rol) values (inv.campana_id, auth.uid(), 'jugador');
  update public.invitaciones_campana set usos = usos + 1 where codigo = inv.codigo;
  return inv.campana_id;
end $$;
revoke all on function public.unirse_campana(text) from public;
grant execute on function public.unirse_campana(text) to authenticated;
