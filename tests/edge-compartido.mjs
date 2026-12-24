/* Un solo Edge para todos los tests de navegador, en vez de uno nuevo por test.
   Por qué: arrancar Edge con un perfil nuevo cuesta ~0,8 s en solitario y más de 4 s con varios tests a la vez (era la fase que más crecía con
   la carga y la mitad del tiempo de muchos tests). Ahora cada volcado abre un contexto aislado (como un perfil nuevo: sin localStorage, IndexedDB ni
   caché de otros tests) en un Edge que ya está abierto, por el protocolo DevTools: ~0,3 s.

   execEdge(args, opts, cb) sustituye a execFile(BROWSER, args, opts, cb) con los mismos argumentos de línea de órdenes:
     --virtual-time-budget=N   presupuesto de tiempo virtual (pauseIfNetworkFetchesPending), que empieza al navegar, como en la línea de órdenes
     --dump-dom                al cargar la página y agotar el presupuesto se devuelve el HTML (doctype + outerHTML)
     --window-size=A,H         tamaño de la ventana (sin él, 780×580: la página mide 756×488, igual que el Edge sin cabeza de la línea de órdenes)
     --hide-scrollbars         sin barras de desplazamiento
   --headless, --mute-audio, --disable-gpu, --no-first-run, --no-default-browser-check y --user-data-dir se aceptan y no hacen falta (el contexto ya es nuevo).
   Con cualquier otra opción, sin --dump-dom o con HDM_EDGE_PROPIO=1, se lanza un Edge propio como antes.

   ¿Qué Edge? Con «node --test --test-global-setup=tests/preparar-navegador.mjs» (npm test y el hook de push), uno para toda la suite (HDM_CDP).
   Con un archivo suelto («node --test tests/x.test.mjs»), uno para ese proceso, que se cierra al salir. */
import {execFile, spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const BROWSERS = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
export const BROWSER = BROWSERS.find(b => existsSync(b));

const espera = ms => new Promise(r => setTimeout(r, ms));
const SIN_EFECTO = /^--(headless|mute-audio|disable-gpu|no-first-run|no-default-browser-check|dump-dom|hide-scrollbars|user-data-dir=.*|virtual-time-budget=\d+|window-size=\d+,\d+)$/;

/* Lanza un Edge sin cabeza con DevTools en un puerto libre; devuelve {proc, ws, dir}. */
export async function lanzaEdge(navegador = BROWSER) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'hdm-edge-'));
  const proc = spawn(navegador, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${dir}`,
    '--disable-extensions', '--disable-component-update', '--disable-background-networking', '--disable-sync', '--no-pings', '--mute-audio', 'about:blank'], {stdio: 'ignore'});
  const f = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 1500; i++) {   // hasta 30 s: con la máquina cargada el primer arranque puede tardar
    if (existsSync(f)) { const [port, ruta] = readFileSync(f, 'utf8').split('\n').map(s => s.trim()); if (port && ruta) return {proc, ws: `ws://127.0.0.1:${port}${ruta}`, dir}; }
    if (proc.exitCode != null) break;
    await espera(20);
  }
  proc.kill();
  throw new Error('Edge no ha abierto DevTools');
}

export function cierraEdge(e) {
  if (!e) return;
  try { e.proc.kill(); } catch {}
  for (let i = 0; i < 5; i++) { try { rmSync(e.dir, {recursive: true, force: true}); return; } catch {} }
}

// Edge de este proceso (si la suite no ha dejado uno compartido en HDM_CDP): se lanza la primera vez y se cierra al salir
let propio = null;
async function wsDelNavegador() {
  if (process.env.HDM_CDP) return process.env.HDM_CDP;
  if (!propio) {
    propio = lanzaEdge();
    const e = await propio;
    e.proc.unref();   // no retiene el proceso de los tests
    process.once('exit', () => cierraEdge(e));
  }
  return (await propio).ws;
}

async function conecta(url) {
  const ws = new WebSocket(url);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error('no se puede conectar con Edge (DevTools)')); });
  let n = 0;
  const pend = new Map(), oyentes = new Set();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const [ok, ko] = pend.get(m.id); pend.delete(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); }
    else for (const o of oyentes) o(m);
  };
  ws.onclose = () => { for (const [, ko] of pend.values()) ko(new Error('Edge ha cerrado la conexión')); pend.clear(); };
  const send = (method, params = {}, sessionId) => new Promise((ok, ko) => {
    const id = ++n; pend.set(id, [ok, ko]);
    ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
  });
  return {send, oyentes, cerrar: () => { try { ws.close(); } catch {} }};
}

/* Carga url en un contexto nuevo y devuelve su HTML cuando ha cargado y se ha agotado el presupuesto de tiempo virtual. */
export async function volcarDom(url, {presupuesto = 5000, ancho = 780, alto = 580, ocultarBarras = false, senal = null} = {}) {
  const c = await conecta(await wsDelNavegador());
  let ctx = null, target = null;
  // con la señal cancelada (plazo vencido) se deja de esperar y se cierra todo: si no, la conexión abierta impide que el proceso del test termine
  if (senal) senal.addEventListener('abort', () => setTimeout(() => c.cerrar(), 2000), {once: true});   // si Edge no responde ni a cerrar la pestaña: al cerrar la conexión el contexto se descarta solo (disposeOnDetach)
  const corta = pr => !senal ? pr : Promise.race([pr, new Promise((_, ko) => { const f = () => ko(senal.reason || new Error('cancelado')); senal.aborted ? f() : senal.addEventListener('abort', f, {once: true}); })]);
  try {
    ({browserContextId: ctx} = await c.send('Target.createBrowserContext', {disposeOnDetach: true}));
    ({targetId: target} = await c.send('Target.createTarget', {url: 'about:blank', browserContextId: ctx, width: ancho, height: alto}));
    const {sessionId} = await c.send('Target.attachToTarget', {targetId: target, flatten: true});
    let navOk, finOk;
    const navegada = new Promise(r => navOk = r), fin = new Promise(r => finOk = r);
    let cargada = false, vencido = false;
    c.oyentes.add(m => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) navOk();
      else if (m.method === 'Page.loadEventFired') cargada = true;
      else if (m.method === 'Emulation.virtualTimeBudgetExpired') vencido = true;
      if (cargada && vencido) finOk();
    });
    await c.send('Page.enable', {}, sessionId);
    if (ocultarBarras) await c.send('Emulation.setScrollbarsHidden', {hidden: true}, sessionId);
    // el presupuesto empieza al navegar (si se fija antes, el about:blank inicial lo gasta entero): tiempo congelado, navegar y entonces el presupuesto
    await c.send('Emulation.setVirtualTimePolicy', {policy: 'pause'}, sessionId);
    const nav = await c.send('Page.navigate', {url}, sessionId);
    if (nav.errorText) throw new Error('no se pudo abrir ' + url + ': ' + nav.errorText);
    await corta(navegada);
    await c.send('Emulation.setVirtualTimePolicy', {policy: 'pauseIfNetworkFetchesPending', budget: presupuesto}, sessionId);
    await corta(fin);
    const r = await c.send('Runtime.evaluate', {expression: "(document.doctype?new XMLSerializer().serializeToString(document.doctype)+'\\n':'')+document.documentElement.outerHTML", returnByValue: true}, sessionId);
    return r.result.value;
  } finally {
    if (target) await c.send('Target.closeTarget', {targetId: target}).catch(() => {});
    if (ctx) await c.send('Target.disposeBrowserContext', {browserContextId: ctx}).catch(() => {});
    c.cerrar();
  }
}

/* Igual que execFile(BROWSER, args, opts, cb) con --dump-dom; ver la cabecera. */
export function execEdge(args, opts, cb) {
  if (typeof opts === 'function') { cb = opts; opts = {}; }
  opts = opts || {};
  const flags = args.filter(a => a.startsWith('--')), urls = args.filter(a => !a.startsWith('--'));
  if (process.env.HDM_EDGE_PROPIO === '1' || !flags.includes('--dump-dom') || urls.length !== 1 || flags.some(f => !SIN_EFECTO.test(f)))
    return void execFile(BROWSER, args.includes('--mute-audio') ? args : ['--mute-audio', ...args], opts, cb);   // sin sonido por los altavoces
  const val = n => { const f = flags.find(x => x.startsWith('--' + n + '=')); return f ? f.slice(n.length + 3) : null; };
  const tam = val('window-size'), [ancho, alto] = tam ? tam.split(',').map(Number) : [780, 580];
  const o = {presupuesto: +(val('virtual-time-budget') || 0) || 5000, ancho, alto, ocultarBarras: flags.includes('--hide-scrollbars')};
  // como execFile con timeout (que mata a Edge): al vencer el plazo se cancela el volcado; sin plazo, 5 minutos para que nada se quede colgado
  const ctl = new AbortController(), plazo = opts.timeout || 5 * 60 * 1000;
  const tm = setTimeout(() => ctl.abort(Object.assign(new Error('Edge: se agotó el tiempo (' + plazo + ' ms)'), {killed: true})), plazo);
  volcarDom(urls[0], {...o, senal: ctl.signal}).then(out => { clearTimeout(tm); cb(null, out, ''); }, e => { clearTimeout(tm); cb(e, '', ''); });
}
