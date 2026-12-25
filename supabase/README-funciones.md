# Funciones de Supabase (Edge Functions)

## crear-jugador
Un DM crea la cuenta de un jugador con su correo. El jugador entra con el código que le llega ahí, sin contraseña (el envío se configura como dice el `README.md`, en «Cuentas y catálogo»).

Despliegue, una vez (necesita la CLI de Supabase: `npm i -g supabase`, y `supabase login`):

    supabase functions deploy crear-jugador --project-ref TU_REF

`TU_REF` es el identificador del proyecto (Supabase → Project Settings → General → Reference ID).
No hay que configurar claves: la función usa las que Supabase ya le da. Antes hay que haber ejecutado `dm.sql` y `modulos-dm.sql` (la función liga cada jugador nuevo a su DM en `jugadores_dm`).

## revisar-texto
El botón «Revisar» de los textos del máster: los manda a Claude y devuelve una propuesta, que él acepta o descarta. No guarda nada. Mientras no esté desplegada, el botón lo dice y todo lo demás funciona igual.

1. Crea una clave en la Consola de Anthropic (platform.claude.com) y ponle un **límite de gasto** al espacio de trabajo: cualquier cuenta con la marca DM puede usar el botón, y lo paga esa clave.
2. Guárdala como secreto en Supabase → Edge Functions → Secrets, con el nombre `ANTHROPIC_API_KEY`. Nunca en el código ni en la app.
3. Despliega:

       supabase functions deploy revisar-texto --project-ref TU_REF

Opcional: el secreto `REVISAR_MODELO` cambia el modelo (por defecto, `claude-haiku-5-5`, el más barato). El texto que se revisa sale hacia Anthropic; en los registros de la función solo queda el tipo de error.

## calendario
El enlace «Calendario de partidas» de la página Cuenta: devuelve en formato iCalendar (.ics) las próximas sesiones con fecha de las campañas de esa cuenta. Solo lee, y solo la campaña, el nombre, la fecha y la hora.

1. Ejecuta `supabase/calendario.sql` en el SQL Editor. No redefine nada de otros archivos: se puede ejecutar en cualquier momento, después de `personajes.sql`.
2. Despliega **sin comprobación de sesión**, porque quien la llama es Google Calendar y no tiene cuenta (el permiso es el token secreto del enlace):

       supabase functions deploy calendario --no-verify-jwt --project-ref TU_REF

Sin `--no-verify-jwt` el enlace responde 401 y ningún calendario puede leerlo; hay que ponerlo también al volver a desplegar.
