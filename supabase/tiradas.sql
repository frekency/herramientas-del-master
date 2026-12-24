-- Herramientas del Máster · historial de tiradas en la cuenta
-- Pégalo en Supabase → SQL Editor → New query → Run. Se puede volver a ejecutar sin romper nada.
-- Aplicar DESPUÉS de schema.sql y versiones.sql.
--
-- El historial de tiradas deja de ser local: cada persona guarda el suyo en datos_usuario, en un bloque nuevo «tiradas»
-- ({<id de campaña>: [últimas 200 tiradas]}, solo lo lee y escribe su dueño: política «cada uno lo suyo» de schema.sql).
-- Lo único que hace falta en la base de datos es admitir esa clave nueva en la restricción de claves de datos_usuario.
--
-- Las tiradas públicas del máster viajan en datos_campana con la clave «pub:tiradas» y NO necesitan cambios:
--   · leer: la política «leer los de mi campaña» (personajes.sql) ya deja a los jugadores con personaje en la campaña leer todo «pub:%»;
--   · escribir: solo el máster crea, edita y borra en datos_campana; el jugador solo puede editar filas con editable_jugador (que
--     él no puede cambiar: lo conserva el disparador proteger_dato_campana) y su propio diario (dia:%). Así que un jugador no puede
--     escribir «pub:tiradas».

alter table public.datos_usuario drop constraint if exists datos_usuario_clave;
alter table public.datos_usuario add constraint datos_usuario_clave
  check (clave in ('tracker','bestiario','grupo','encuentros','tablas','modulos','preferencias','fichas','objetos','tiradas')) not valid;
