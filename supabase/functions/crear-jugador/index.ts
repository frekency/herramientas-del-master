// Herramientas del Máster · función «crear-jugador» (Supabase Edge Function)
// Un DM crea la cuenta de un jugador que no tiene: usuario + contraseña provisional (la app le obliga a cambiarla al entrar).
// Despliegue: ver supabase/README-funciones.md. Solo acepta a quien tenga la marca DM (supabase/dm.sql) y usa jugadores_dm (supabase/modulos-dm.sql).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Mismo dominio inventado que usa la app para entrar con «usuario» en vez de correo. Nunca se envía correo a esa dirección.
const DOMINIO = 'jugadores.herramientas.local';
const provisional = () => {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(b, (x) => abc[x % abc.length]).join('');
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'método no permitido' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const auth = req.headers.get('Authorization') ?? '';

  // 1) quién llama: con su propio token, no con el de servicio
  const yo = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: u } = await yo.auth.getUser();
  if (!u?.user) return json({ error: 'sin sesión' }, 401);
  const { data: esDm } = await yo.rpc('es_dm');
  if (esDm !== true) return json({ error: 'solo un DM puede crear cuentas de jugador' }, 403);

  // 2) datos
  let b: { usuario?: string; campana_id?: string; email?: string };
  try { b = await req.json(); } catch { return json({ error: 'petición no válida' }, 400); }
  const usuario = String(b.usuario ?? '').trim();
  if (!/^[A-Za-z0-9_.-]{3,24}$/.test(usuario)) return json({ error: 'usuario no válido (3 a 24: letras, números, punto, guion, guion bajo)' }, 400);

  // correo real (opcional): así el jugador puede recuperar su contraseña; si no, uno inventado que nunca se usa
  const correo = String(b.email ?? '').trim().toLowerCase();
  if (correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return json({ error: 'correo no válido' }, 400);

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: libre } = await admin.rpc('usuario_libre', { u: usuario });
  if (libre === false) return json({ error: 'ese usuario ya existe' }, 409);

  // 3) si es para una campaña, tiene que ser suya
  const cid = b.campana_id && /^[0-9a-f-]{36}$/.test(b.campana_id) ? b.campana_id : null;
  if (cid) {
    const { data: c } = await admin.from('campanas').select('id').eq('id', cid).eq('master_id', u.user.id).maybeSingle();
    if (!c) {
      const { data: real } = await admin.from('campanas').select('master_id').eq('id', cid).maybeSingle();
      const motivo = real ? 'la campaña es de otra cuenta' : 'la campaña no existe en la cuenta';
      return json({ error: `esa campaña no es tuya (${motivo}; campaña ${cid.slice(0, 8)}, tú ${u.user.id.slice(0, 8)}${real ? ', dueño ' + String(real.master_id).slice(0, 8) : ''})` }, 403);
    }
  }

  // 4) la cuenta
  const pass = provisional();
  const { data: nuevo, error } = await admin.auth.admin.createUser({
    email: correo || `${usuario.toLowerCase()}@${DOMINIO}`,
    password: pass,
    email_confirm: true,
    user_metadata: { usuario, cambiar_pass: true, creado_por: u.user.id },
  });
  if (error || !nuevo?.user) return json({ error: error?.message ?? 'no se pudo crear' }, 400);
  // 5) la campaña: si falla, la cuenta ya existe y se devuelve igual (con su contraseña), pero con un aviso para el DM
  let aviso: string | undefined;
  if (cid) {
    const { error: eMiembro } = await admin.from('miembros_campana').insert({ campana_id: cid, user_id: nuevo.user.id, rol: 'jugador' });
    if (eMiembro) aviso = `la cuenta se ha creado, pero no se ha podido añadir a la campaña (${eMiembro.message})`;
  }
  // 6) el jugador queda ligado a este DM (jugadores_dm, supabase/modulos-dm.sql): así ve los módulos de la casa del DM aunque no
  //    esté en ninguna campaña suya. Solo se escribe aquí, con la clave de servicio; nunca a partir de los metadatos del usuario (él puede cambiarlos).
  const { error: eDm } = await admin.from('jugadores_dm').insert({ jugador_id: nuevo.user.id, dm_id: u.user.id });
  if (eDm) {
    const m = `no se ha podido ligar a tus jugadores, así que no verá tus módulos hasta que entre en una campaña tuya (${eDm.message})`;
    aviso = aviso ? `${aviso}; además, ${m}` : `la cuenta se ha creado, pero ${m}`;
  }

  return json({ ok: true, usuario, password: pass, user_id: nuevo.user.id, ...(aviso ? { aviso } : {}) });
});
