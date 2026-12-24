-- Herramientas del Máster · copias de los objetos de mapa añadidos de internet
-- Pégalo en Supabase → SQL Editor → New query → Run. Se puede volver a ejecutar sin romper nada.
-- Aplicar DESPUÉS de schema.sql y versiones.sql.
--
-- Los objetos se guardan como enlaces en las preferencias y no necesitan nada. Esto solo hace falta para «Guardar una copia»: las copias van en datos_usuario, en un bloque nuevo «objetos»
-- ({<id del objeto>: imagen reducida}, solo lo lee y escribe su dueño), y hay que admitir esa clave.

alter table public.datos_usuario drop constraint if exists datos_usuario_clave;
alter table public.datos_usuario add constraint datos_usuario_clave
  check (clave in ('tracker','bestiario','grupo','encuentros','tablas','modulos','preferencias','fichas','objetos','tiradas')) not valid;
