/* ---------- claves de la cuenta ----------
   Hoja sin dependencias, solo literales: la importan js/entrada.js (que baja la cuenta ANTES de cargar la interfaz y no puede importar nada de la
   cadena de módulos, porque evaluaría su estado al importarse) y js/cuenta/campanas-cuentas-y-sincronizacion.js, que la reexporta.
   SYNC_KEYS: bloque de datos_usuario → clave del almacén (Store.root). Los valores son los de KEY, BKEY, PKEY, EKEY, TKEY, MKEY, PREFKEY, PJKEY, HISTKEY y COPIASKEY (js/mapas/objetos-propios.js)
   de sus módulos (HISTKEY, el historial de tiradas: js/dados/historial-tiradas.js): tests/claves-cuenta.test.mjs comprueba que coinciden. SPKEY: el registro del control de versiones de los datos personales ({uid, l, base, disp}: uid = la cuenta dueña; si entra otra en la pestaña, no se hereda). */
const SYNC_KEYS={tracker:'combat-tracker-v1',bestiario:'combat-bestiary-v1',grupo:'combat-party-v1',encuentros:'combat-presets-v1',tablas:'combat-tables-v1',modulos:'combat-modules-v1',preferencias:'combat-prefs-v1',fichas:'fichas-v1',tiradas:'combat-tiradas-v1',objetos:'objetos-mapa-v1'};
delete SYNC_KEYS.modulos;   // los módulos van por su cuenta (modulos_usuario), troceados, igual en la web que en el escritorio
delete SYNC_KEYS.fichas;    // los personajes también: tabla personajes (js/personajes/personajes-sync.js). La clave sigue admitida en datos_usuario (schema.sql)
const SPKEY='combat-sync-v2';
// Proyecto de Supabase. Para usar otro, define window.APP_CONFIG={supabaseUrl,supabaseKey} antes de cargar la página
// (así no hace falta tocar el código al cambiar de cuenta). La clave es la «publishable», pensada para ir en el navegador.
const SB_CFG=(typeof window!=='undefined'&&window.APP_CONFIG)||{};
const SB_URL=SB_CFG.supabaseUrl||'https://mjzolxysvxoauvaxuqcq.supabase.co',SB_KEY=SB_CFG.supabaseKey||'sb_publishable_CwYkw5WqYN5mkgW1zjuGsQ_qE0RyJXD';

// La web publicada: a ella lleva el código QR de los dispositivos (mando.html). Para usar otra, window.APP_CONFIG={webUrl}
const WEB_URL=(SB_CFG.webUrl||'https://herramientas-del-master.sotoaeduardo.workers.dev').replace(/\/+$/,'');
export {SYNC_KEYS,SPKEY,SB_URL,SB_KEY,WEB_URL};
