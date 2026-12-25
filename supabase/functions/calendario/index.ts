// Herramientas del Máster · función «calendario» (Supabase Edge Function)
// GET …/functions/v1/calendario/<token>.ics → las próximas partidas del dueño del enlace, para suscribirse desde Google Calendar, iCloud, Outlook…
// Quien la llama es un calendario y no lleva sesión: se despliega con --no-verify-jwt y el permiso es el propio token (supabase/calendario.sql).
// Despliegue: ver supabase/README-funciones.md.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { calendarioICS } from './ics.mjs';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS' };
const texto = (t: string, status: number) =>
  new Response(t, { status, headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'GET' && req.method !== 'HEAD') return texto('Método no permitido', 405);
  const token = /\/([0-9a-f]{64})\.ics$/.exec(new URL(req.url).pathname)?.[1];
  if (!token) return texto('Este calendario no existe', 404);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('calendario_partidas', { t: token });
  // un fallo nunca se contesta con un calendario vacío: el de quien lo lee borraría sus partidas
  if (error) { console.error('calendario_partidas', error.code); return texto('No se ha podido leer el calendario', 503); }
  if (!Array.isArray(data)) return texto('Este calendario no existe', 404);
  return new Response(req.method === 'HEAD' ? null : calendarioICS(data), {
    headers: { ...CORS, 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="partidas.ics"', 'Cache-Control': 'private, max-age=300' },
  });
});
