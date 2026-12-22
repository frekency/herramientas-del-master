-- Fragmentos reservados del resumen de la Crónica: lo que el máster escribe «solo para» algunos jugadores.
-- Cada fragmento viaja en una fila aparte  «pubj:<id de la sesión>:<id de la cuenta del jugador>»  de datos_campana, y solo la lee esa cuenta
-- (y el máster). El resumen de todos («pub:<id>») lleva únicamente una marca en el lugar de cada fragmento; los demás jugadores no lo reciben nunca.
-- Escribir ya lo puede hacer solo el máster (políticas «el master crea / edita / borra»): no hace falta tocar nada más.
-- Hasta que se aplique, el máster sigue pudiendo escribir fragmentos pero ningún jugador los recibe (el resto del resumen llega igual): falla cerrado.
-- Aplicar DESPUÉS de personajes.sql y diario-personaje.sql; es idempotente:  supabase db query --remote=<ref> -f supabase/reservados-cronica.sql

-- ¿Es esta fila «pubj:…» para mi cuenta?  (el último tramo de la clave es el id de la cuenta del jugador)
create or replace function public.es_destinatario_pubj(k text) returns boolean
language sql stable set search_path = '' as $$
  select k like 'pubj:%' and split_part(k, ':', 3) = (select auth.uid())::text;
$$;
revoke all on function public.es_destinatario_pubj(text) from public;
grant execute on function public.es_destinatario_pubj(text) to authenticated;

-- Lectura: se mantiene la regla vigente de personajes.sql y se añade «lo reservado para mí».
-- («clave like 'pub:%'» no alcanza a «pubj:…»: tras «pub» va una «j», no los dos puntos.)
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
         or public.es_destinatario_pubj(clave)
    ))
  );
