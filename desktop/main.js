const { app, BrowserWindow, protocol, net, shell, Menu, ipcMain, dialog, clipboard, session, powerSaveBlocker, screen, globalShortcut } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { Readable } = require('node:stream');
const { pathToFileURL } = require('node:url');
const { validar, validarAccion } = require('./mesa');
const auth = require('./auth');
const actualizador = require('./updater');
const ajustes = require('./ajustes');
const atajos = require('./atajos');
const menus = require('./menus');
const tomo = require('./tomo');
const monitores = require('./monitores');

const APP_DIR = path.join(__dirname, 'app');
const imagenes = require('./imagenes');
const audios = require('./audios');
const sonidosWeb = require('./sonidos-web');
const bajarMapa = require('./bajar-mapa');

// Protocolo propio: permite fetch() de los JSON y un origen estable
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

// Solo un proceso a la vez: el retorno del inicio de sesión y la mesa van a una única ventana del máster
if (!app.requestSingleInstanceLock()) app.quit();

function crearVentana() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Herramientas del Máster',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#141414',
    // Siempre a pantalla completa y sin barra de título: todo el alto para el libro. F11 entra y sale; Ctrl+Q (o Cmd+Q) cierra
    fullscreen: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,   // minimizada o tapada sigue al ritmo normal: los dispositivos (código QR) dependen de ella
    },
  });
  master = win;
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
    else if (input.key.toLowerCase() === 'q' && input.control && !input.alt && !input.shift && !input.meta) { e.preventDefault(); app.quit(); }
    else { const z = menus.teclaZoom(input); if (z !== null) { e.preventDefault(); cambiarZoom(z); } }   // Ctrl/Cmd + «+», «-», «0»: tamaño de la interfaz
  });
  win.webContents.on('did-finish-load', aplicarZoom);   // el zoom guardado se vuelve a poner en cada carga
  win.on('resize', aplicarZoom);   // en una ventana estrecha, el zoom que cabe (ver ajustes.zoomQueCabe)
  win.on('closed', () => { for (const i of abiertas()) mesas.get(i).win.close(); });   // sin el máster, las ventanas de mesa no se quedan solas tapando el otro monitor
  // Clic derecho: corrector y portapapeles en los campos de texto, copiar lo seleccionado y enlaces. Sobre el resto de la página no sale nada (lo usan los menús de la propia página)
  win.webContents.on('context-menu', (_e, p) => {
    const t = menus.plantillaContextual(p, {
      reemplazar: s => win.webContents.replaceMisspelling(s),
      diccionario: w => win.webContents.session.addWordToSpellCheckerDictionary(w),
      abrir: u => shell.openExternal(u),
      copiar: u => clipboard.writeText(u),
    });
    if (t.length) Menu.buildFromTemplate(t).popup({ window: win });
  });
  win.loadURL('app://local/index.html');

  // Con cambios aún sin subir a la cuenta, la página pide confirmar antes de cerrar o recargar (en la web lo pregunta el navegador;
  // Electron, sin este aviso, cancelaría el cierre sin decir nada)
  win.webContents.on('will-prevent-unload', e => {
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Salir igualmente', 'Quedarme'], defaultId: 1, cancelId: 1,
      title: 'Cambios sin guardar', message: 'Hay cambios que aún no se han subido a tu cuenta.', detail: 'Si sales ahora, pueden perderse.' });
    if (r === 0) e.preventDefault();
  });

  // Enlaces externos al navegador del sistema
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });
}

// Color de los botones de la ventana (Windows/Linux): lo manda la página según el tema
ipcMain.on('shell:titlebar', (e, bg, fg) => {
  const ok = c => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c);
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w && e.senderFrame && e.senderFrame.url.startsWith('app://local/') && ok(bg) && ok(fg) && w.setTitleBarOverlay) {
    try { w.setTitleBarOverlay({ color: bg, symbolColor: fg, height: 36 }); } catch { /* macOS no lo admite */ }
  }
});

// Menú de la app (Esc en la página): cerrar la aplicación y alternar pantalla completa. Solo lo pide la ventana del máster
ipcMain.on('app:salir', e => { if (delMaster(e)) app.quit(); });   // con cambios sin subir, will-prevent-unload pregunta antes de cerrar
ipcMain.handle('shell:pantalla', (e, alternar) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!delMaster(e) || !w) return false;
  const antes = w.isFullScreen();
  if (alternar) w.setFullScreen(!antes);
  return alternar ? !antes : antes;
});

// Ajustes propios de la app (no de la cuenta): tamaño de la interfaz y pantalla siempre encendida durante la partida
const cfgAjustes = () => path.join(app.getPath('userData'), 'ajustes.json');
let ajustesApp = { ...ajustes.DEFECTO }, bloqueoSuspension = null;   // se leen del disco al arrancar (whenReady)
const zoomVisible = () => (master && !master.isDestroyed() ? ajustes.zoomQueCabe(ajustesApp.zoom, master.getContentBounds().width) : ajustesApp.zoom);
function aplicarZoom() { if (master && !master.isDestroyed()) master.webContents.setZoomFactor(zoomVisible()); }
function cambiarZoom(dir) {
  if (!(dir > 0 && zoomVisible() < ajustesApp.zoom)) ajustesApp.zoom = ajustes.pasoZoom(zoomVisible(), dir);   // al tope de lo que cabe, «+» no acumula pasos que no se ven
  ajustes.guardar(cfgAjustes(), ajustesApp);
  aplicarZoom();
  if (master && !master.isDestroyed()) master.webContents.send('shell:zoom-cambiado', zoomVisible());
  return zoomVisible();
}
function aplicarDespierto() {
  if (ajustesApp.despierto && bloqueoSuspension === null) bloqueoSuspension = powerSaveBlocker.start('prevent-display-sleep');
  else if (!ajustesApp.despierto && bloqueoSuspension !== null) { powerSaveBlocker.stop(bloqueoSuspension); bloqueoSuspension = null; }
}
ipcMain.handle('shell:ajustes', e => (delMaster(e) ? { ...ajustesApp, zoom: zoomVisible() } : null));
ipcMain.handle('shell:zoom', (e, dir) => (delMaster(e) && [1, -1, 0].includes(dir) ? cambiarZoom(dir) : zoomVisible()));
// Uso de la app (para la línea «Uso» del menú de Esc): memoria y CPU sumadas de todos los procesos de Electron. La CPU es la media desde la consulta anterior.
ipcMain.handle('shell:rendimiento', e => {
  if (!delMaster(e)) return null;
  try {
    const m = app.getAppMetrics();
    return { memMB: Math.round(m.reduce((a, p) => a + (p.memory.workingSetSize || 0), 0) / 1024), cpu: Math.round(m.reduce((a, p) => a + (p.cpu.percentCPUUsage || 0), 0)), procesos: m.length };
  } catch { return null; }
});
ipcMain.handle('shell:despierto', (e, v) => {
  if (!delMaster(e)) return ajustesApp.despierto;
  ajustesApp.despierto = v === true;
  ajustes.guardar(cfgAjustes(), ajustesApp);
  aplicarDespierto();
  return ajustesApp.despierto;
});

// El tomo de la campaña: se pide antes dónde guardarlo y, al acabar, se abre con el visor de PDF del equipo
let componiendo = false;
ipcMain.handle('shell:tomo', async (e, d) => {
  if (!delMaster(e) || !d || componiendo) return { error: 'ocupado' };
  componiendo = true;
  try {
    const r = await dialog.showSaveDialog(master, { title: 'Guardar en PDF', defaultPath: path.join(app.getPath('documents'), tomo.nombreArchivo(d.nombre)), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (r.canceled || !r.filePath) return { cancelado: true };
    const pdf = await tomo.componer(d, BrowserWindow);
    try { fs.writeFileSync(r.filePath, pdf); } catch (err) { return { error: ['EBUSY', 'EPERM', 'EACCES'].includes(err.code) ? 'abierto' : 'guardar' }; }
    shell.openPath(r.filePath);
    return { ok: true, paginas: tomo.paginas(pdf) };
  } catch (err) { console.error('tomo:', err.message); return { error: 'pdf' }; } finally { componiendo = false; }
});

// Atajos globales: aunque la app no esté delante. Aquí solo se registran; qué hace cada uno lo decide la página del máster (js/solo-app/atajos.js)
let teclasOcupadas = [];
const teclas = atajos.crea(globalShortcut, k => { if (master && !master.isDestroyed()) master.webContents.send('shell:atajo', k); });
const ponerAtajos = () => { teclasOcupadas = teclas.pon(ajustesApp.atajos); };
ipcMain.handle('shell:atajos', (e, c) => {
  if (!delMaster(e)) return null;
  if (c && typeof c === 'object') { ajustesApp.atajos = atajos.normaliza(c); ajustes.guardar(cfgAjustes(), ajustesApp); ponerAtajos(); }
  return { ...ajustesApp.atajos, ocupadas: teclasOcupadas };
});
ipcMain.handle('shell:atajos-revisa', (_e, t) => atajos.revisa(t));
ipcMain.on('shell:atajos-pausa', (e, v) => { if (delMaster(e)) { if (v === true) teclas.quita(); else ponerAtajos(); } });
app.on('will-quit', () => teclas.quita());

ipcMain.handle('shell:mesa', (e, v) => {
  if (!delMaster(e)) return ajustesApp.mesa;
  ajustesApp.mesa = v === true;
  ajustes.guardar(cfgAjustes(), ajustesApp);
  return ajustesApp.mesa;
});

// Ventanas de la mesa: las que ven los jugadores (hasta 8, cada una con su escena y su telón). Las abre el máster.
const MAX_VENTANAS = 8;
const mesas = new Map();   // id → { win, lista, ultimoMesa, ultimoTelon, ultimoIni }
let ultimoSonido = null;   // el volumen general y el silencio: de todas las ventanas; se repite en la que se abra después
let ultimaIni = null, ultimoCuentas = { tipo: 'cuentas', lista: [] }, ultimoGrupo = { tipo: 'grupo', lista: [] }, master = null;
const TELON_OFF = { tipo: 'telon', activo: false, texto: '' };
const idVentana = n => (Number.isInteger(n) && n >= 1 && n <= MAX_VENTANAS ? n : 1);
const viva = m => !!(m && m.win && !m.win.isDestroyed());
// ultimoIni: el último orden de iniciativa dirigido a esa ventana concreta (mapa táctico fijo en ella); sobrevive al cierre y la reapertura de la ventana
const nuevaMesa = previa => ({ win: null, lista: false, ultimoMesa: { tipo: 'limpiar' }, ultimoTelon: TELON_OFF, ultimoIni: (previa && previa.ultimoIni) || null });
const abiertas = () => [...mesas.entries()].filter(([, m]) => viva(m)).map(([i]) => i).sort((a, b) => a - b);
// Lo que mide de verdad el monitor de cada ventana: a la ventana, sus píxeles por centímetro; a la página del máster, la medida entera (para componer el mapa a escala y enseñarla)
let fichas = [];   // las de los monitores conocidos por el sistema; se leen al arrancar
function medidaDe(m) {
  try { return monitores.medida(screen.getDisplayMatching(m.win.isMinimized() ? m.win.getNormalBounds() : m.win.getBounds()), fichas, ajustesApp.anchos); } catch { return null; }
}
function avisarMedidas() {
  const o = {};
  for (const i of abiertas()) { const m = mesas.get(i), x = medidaDe(m); if (!x) continue; o[i] = x; if (m.lista) m.win.webContents.send('mesa:medida', x.cm ? x.w / x.cm : 0); }
  if (master && !master.isDestroyed()) master.webContents.send('mesa:medidas', o);
}
let medidasT = null;
const medidasLuego = () => { clearTimeout(medidasT); medidasT = setTimeout(avisarMedidas, 300); };
const avisarMesa = () => {
  avisarMedidas();
  if (master && !master.isDestroyed()) master.webContents.send('mesa:estado', abiertas());
};
const delMaster = e => e.senderFrame && e.senderFrame.url.startsWith('app://local/index.html');
const mandar = (m, v) => { if (viva(m) && m.lista) m.win.webContents.send('mesa:mostrar', v); };
const dePagina = sender => [...mesas.entries()].find(([, m]) => viva(m) && m.win.webContents === sender) || null;
// Otro monitor distinto del que tiene la ventana del máster, o null si solo hay uno
function pantallaDeMesa() {
  try {
    const todas = screen.getAllDisplays();
    if (todas.length < 2 || !master || master.isDestroyed()) return null;
    const mia = screen.getDisplayMatching(master.getBounds());
    return todas.find(d => d.id !== mia.id) || null;
  } catch { return null; }
}
// La lleva a pantalla completa al otro monitor, sin quitarle el foco al máster
function aOtroMonitor(w) {
  const otra = pantallaDeMesa();
  if (!otra) return;
  if (w.isMinimized()) w.restore();
  w.setPosition(otra.workArea.x + 40, otra.workArea.y + 40);
  w.setFullScreen(true);
  w.showInactive();
  if (w.isFocused()) master.focus();
}
// sola: la ventana por defecto que se abre al iniciar; con dos monitores va a pantalla completa en el otro y con uno queda minimizada, lista para sacarla
function abrirMesa(id, sola = false) {
  let m = mesas.get(id);
  if (viva(m)) { if (m.win.isMinimized()) m.win.restore(); m.win.show(); m.win.focus(); return; }
  m = nuevaMesa(m);
  mesas.set(id, m);
  const desp = (id - 1) * 32;
  m.win = new BrowserWindow({
    width: 1280, height: 720, title: 'Mesa ' + id, backgroundColor: '#0b0a09', autoHideMenuBar: true, show: !sola,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'mesa-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' },   // el sonido de ambiente arranca solo con la escena
  });
  const otra = pantallaDeMesa();
  if (otra) m.win.setPosition(otra.workArea.x + 40 + desp, otra.workArea.y + 40 + desp);   // con dos monitores, la mesa se abre en el otro (el de los jugadores o el proyector)
  else if (desp) { const [x, y] = m.win.getPosition(); m.win.setPosition(x + desp, y + desp); }
  m.win.setMenu(null);
  if (sola && otra) aOtroMonitor(m.win);
  else if (sola) m.win.minimize();
  m.win.loadURL('app://local/mesa.html');
  m.win.on('move', medidasLuego);   // puede haber cambiado de monitor
  m.win.on('closed', () => { m.win = null; m.lista = false; m.ultimoTelon = TELON_OFF; avisarMesa(); });
  avisarMesa();
}
let autoMesa = 0;   // la ventana que se abrió sola: una vez por arranque: si el máster la cierra, no vuelve a salir sola al cambiar de campaña
function registrarMesa() {
  // al iniciar, la página del máster lo pide cuando ya sabe quién es (js/solo-app/mandos.js)
  ipcMain.on('mesa:auto', (e, n) => {
    if (!delMaster(e) || autoMesa) return;
    autoMesa = idVentana(n);
    if (ajustesApp.mesa && !abiertas().length) abrirMesa(autoMesa, true);
  });
  ipcMain.on('mesa:ancho', (e, n, cm) => {
    const m = mesas.get(idVentana(n)), x = delMaster(e) && viva(m) ? medidaDe(m) : null;
    if (!x) return;
    if (Number.isFinite(cm) && cm >= 10 && cm <= 600) ajustesApp.anchos[x.clave] = Math.round(cm * 100) / 100; else delete ajustesApp.anchos[x.clave];
    ajustes.guardar(cfgAjustes(), ajustesApp);
    avisarMedidas();
  });
  ipcMain.on('mesa:regla', (e, n) => { const m = mesas.get(idVentana(n)); if (delMaster(e) && viva(m)) m.win.webContents.send('mesa:regla'); });
  screen.on('display-metrics-changed', medidasLuego);
  ipcMain.on('mesa:pide', e => { if (delMaster(e) && abiertas().length) avisarMesa(); });
  // se conecta la tele con la app ya abierta: la ventana por defecto, si seguía minimizada, pasa a ella
  screen.on('display-added', () => setTimeout(() => {
    const m = mesas.get(autoMesa);
    if (viva(m) && m.win.isMinimized()) aOtroMonitor(m.win);
  }, 800));
  // si se desconecta el monitor de la mesa, el sistema la pasa al del máster: deja la pantalla completa para no taparlo
  screen.on('display-removed', () => setTimeout(() => {
    if (!master || master.isDestroyed()) return;
    const mia = screen.getDisplayMatching(master.getBounds()).id;
    for (const i of abiertas()) { const w = mesas.get(i).win; if (w.isFullScreen() && screen.getDisplayMatching(w.getBounds()).id === mia) { w.setFullScreen(false); master.focus(); } }
  }, 800));
  ipcMain.on('mesa:abrir', (e, n) => { if (delMaster(e)) abrirMesa(idVentana(n)); });
  ipcMain.on('mesa:cerrar', (e, n) => {
    if (!delMaster(e)) return;
    const ids = n === 'todas' ? abiertas() : [idVentana(n)];
    for (const i of ids) { const m = mesas.get(i); if (viva(m)) m.win.close(); }
  });
  ipcMain.handle('mesa:valida', (e, p) => (delMaster(e) ? validar(p) : null));   // lo mismo que recibiría la ventana, para enseñarlo en la vista previa del máster
  ipcMain.on('mesa:enviar', (e, p) => {
    if (!delMaster(e)) return;
    const v = validar(p);
    if (!v) return;
    const todas = p && p.ventana === 'todas';
    const id = idVentana(p && p.ventana);
    const destinos = todas ? abiertas() : [id];
    if (v.tipo === 'dados') {
      // una tirada es un hecho puntual: no sustituye lo que se está viendo ni se recuerda al reabrir la ventana
      mandar(mesas.get(id), v);
      return;
    }
    if (v.tipo === 'momento') {
      // la presentación de un jefe, un crítico, la victoria: igual, un instante. Solo en ventanas ya abiertas
      for (const i of destinos) { const m = mesas.get(i); if (m) mandar(m, v); }
      return;
    }
    if (v.tipo === 'telon') {
      // el telón tapa la mesa mientras el máster cambia cosas por debajo; se recuerda al reabrir la ventana
      for (const i of destinos) { const m = mesas.get(i); if (m) { m.ultimoTelon = v; mandar(m, v); } }
      return;
    }
    if (v.tipo === 'sonidogen') {
      ultimoSonido = v;
      for (const i of abiertas()) mandar(mesas.get(i), v);
      return;
    }
    if (v.tipo === 'cuentas') {
      // las cuentas atrás van aparte: se superponen a lo que haya y no lo sustituyen (a todas las ventanas)
      ultimoCuentas = v;
      for (const i of abiertas()) mandar(mesas.get(i), v);
      return;
    }
    if (v.tipo === 'grupo') {
      // el resumen del grupo es un dato vivo que solo pinta una capa de la escena: llega a todas las ventanas abiertas
      ultimoGrupo = v;
      for (const i of abiertas()) mandar(mesas.get(i), v);
      return;
    }
    if (v.tipo === 'iniciativa') {
      // con una ventana concreta (1 a 8) el orden es el de un mapa táctico fijo en ella: va solo a esa ventana y se recuerda por ventana, sin tocar el orden común
      const concreta = Number.isInteger(p.ventana) && p.ventana >= 1 && p.ventana <= MAX_VENTANAS;
      if (!concreta) ultimaIni = v;
      if (v.abrir) {
        // el orden de iniciativa solo abre la ventana la primera vez que el máster lo pide; después se limita a actualizarla
        if (!viva(mesas.get(id))) abrirMesa(id);
        const m = mesas.get(id);
        if (concreta) m.ultimoIni = v;
        m.ultimoMesa = v;
        mandar(m, v);
        return;
      }
      if (concreta) {
        // sin «abrir» no abre la ventana: si está cerrada solo lo recuerda para cuando se abra
        let m = mesas.get(id);
        if (!m) { m = nuevaMesa(null); mesas.set(id, m); }
        m.ultimoIni = v;
        if (viva(m)) {
          if (!(m.ultimoMesa && m.ultimoMesa.tipo === 'escena')) m.ultimoMesa = v;
          mandar(m, v);
        }
        return;
      }
      // dentro de una escena la iniciativa es una capa que solo necesita sus datos; «excepto» son las ventanas fijadas por otros mapas tácticos, que no se pisan
      const salvo = Array.isArray(p.excepto) ? p.excepto : [];
      for (const i of abiertas()) {
        if (salvo.includes(i)) continue;
        const m = mesas.get(i);
        if (!(m.ultimoMesa && m.ultimoMesa.tipo === 'escena')) m.ultimoMesa = v;
        mandar(m, v);
      }
      return;
    }
    // lo que se está viendo en una ventana: escena, imagen, aviso o nada
    for (const i of destinos) {
      if (todas && !viva(mesas.get(i))) continue;
      if (!viva(mesas.get(i)) && (v.tipo === 'imagen' || v.tipo === 'escena')) abrirMesa(i);
      const m = mesas.get(i);
      if (!m) continue;
      if (v.tipo === 'limpiar') m.ultimoIni = null;   // al limpiar una ventana suelta también el orden que tenía fijo
      m.ultimoMesa = v;
      mandar(m, v);
    }
  });
  // el resultado de la tirada vuelve al máster: solo cifras y una etiqueta corta
  ipcMain.on('mesa:resultado', (e, r) => {
    const d = dePagina(e.sender);
    if (!d || !master || master.isDestroyed()) return;
    if (!r || typeof r !== 'object' || !Number.isFinite(r.total) || !Array.isArray(r.dados)) return;
    master.webContents.send('mesa:resultado', { ventana: d[0], notacion: String(r.notacion || '').slice(0, 60), total: Math.trunc(r.total), dados: r.dados.slice(0, 20).map(Number).filter(Number.isFinite), mod: Number.isFinite(r.mod) ? Math.trunc(r.mod) : 0 });
  });
  // lo que se toca en la propia ventana (pasar turno, mover una ficha…) lo aplica la página del máster, que es la que tiene los datos
  ipcMain.on('mesa:accion', (e, a) => {
    const d = dePagina(e.sender), v = validarAccion(a);
    if (d && v && master && !master.isDestroyed()) master.webContents.send('mesa:accion', { ventana: d[0], accion: v });
  });
  ipcMain.on('mesa:listo', e => {
    const d = dePagina(e.sender);
    if (!d) return;
    const m = d[1];
    m.lista = true;
    avisarMedidas();
    if (ultimoSonido) mandar(m, ultimoSonido);   // antes que la escena: que no arranque a otro volumen
    mandar(m, m.ultimoMesa);
    const ini = m.ultimoIni || ultimaIni;
    if (ini && m.ultimoMesa.tipo === 'escena') mandar(m, ini);
    mandar(m, ultimoCuentas);
    mandar(m, ultimoGrupo);
    if (m.ultimoTelon.activo) mandar(m, m.ultimoTelon);
  });
  ipcMain.on('mesa:pantalla', e => {
    const d = dePagina(e.sender);
    if (d) d[1].win.setFullScreen(!d[1].win.isFullScreen());
  });
}

// Carpeta de imágenes de criaturas: solo se elige con el diálogo del sistema; la página recibe únicamente tok/, img/ e index.json
function registrarImagenes() {
  const propio = e => e.senderFrame && e.senderFrame.url.startsWith('app://local/');
  ipcMain.handle('imagenes:carpeta', e => (propio(e) ? imagenes.leerConfig(cfgImagenes()).carpeta || '' : ''));
  ipcMain.handle('imagenes:elegir', async e => {
    if (!propio(e)) return '';
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return '';
    imagenes.guardarConfig(cfgImagenes(), { carpeta: r.filePaths[0] });
    return r.filePaths[0];
  });
}
const cfgImagenes = () => path.join(app.getPath('userData'), 'imagenes.json');

// Carpeta de sonidos del usuario: se elige con el diálogo del sistema; la página solo recibe la lista de nombres y los archivos se sirven por app://local/__audios/
const cfgAudios = () => path.join(app.getPath('userData'), 'audios.json');
function registrarAudios() {
  const propio = e => e.senderFrame && e.senderFrame.url.startsWith('app://local/');
  ipcMain.handle('audios:carpeta', e => (propio(e) ? audios.leerConfig(cfgAudios()).carpeta || '' : ''));
  ipcMain.handle('audios:lista', e => (propio(e) ? audios.listar(audios.leerConfig(cfgAudios()).carpeta) : []));
  ipcMain.handle('audios:elegir', async e => {
    if (!propio(e)) return '';
    const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return '';
    audios.guardarConfig(cfgAudios(), { carpeta: r.filePaths[0] });
    return r.filePaths[0];
  });
}
// Búsqueda de sonidos en Freesound y Jamendo con la clave del propio usuario: la clave queda aquí (nunca en las escenas ni en la página)
const cfgClaves = () => path.join(app.getPath('userData'), 'claves-sonido.json');
function registrarSonidosWeb() {
  const propio = e => e.senderFrame && e.senderFrame.url.startsWith('app://local/');
  ipcMain.handle('sonidos:estado', e => (propio(e) ? { freesound: sonidosWeb.tieneClave(cfgClaves(), 'freesound'), jamendo: sonidosWeb.tieneClave(cfgClaves(), 'jamendo') } : {}));
  ipcMain.handle('sonidos:clave', (e, prov, valor) => {
    if (!propio(e)) return false;
    try { sonidosWeb.guardarClave(cfgClaves(), String(prov), valor); return true; } catch { return false; }
  });
  ipcMain.handle('sonidos:buscar', (e, prov, consulta, op) => {
    if (!propio(e)) return { ok: false, error: 'origen' };
    return sonidosWeb.buscar(String(prov), consulta, sonidosWeb.leerClaves(cfgClaves())[prov], { soloCC0: !op || op.soloCC0 !== false }, (u, o) => net.fetch(u, o));
  });
}
// Un mapa de internet para la sección «Mapas»
function registrarMapas() {
  ipcMain.handle('mapas:bajar', (e, url, video) => (delMaster(e) ? bajarMapa.bajar(url, fetch, video === true) : { ok: false, error: 'origen' }));
}
const TIPOS_AUDIO = { '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.ogv': 'video/ogg', '.gif': 'image/gif', '.webp': 'image/webp', '.png': 'image/png', '.apng': 'image/apng', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif' };
// Sirve un audio con soporte de rangos (el reproductor salta al principio para repetir en bucle)
function servirAudio(req, f) {
  let st;
  try { st = fs.statSync(f); } catch { return new Response('No encontrado', { status: 404 }); }
  if (!st.isFile()) return new Response('No encontrado', { status: 404 });
  let ini = 0, fin = st.size - 1, estado = 200;
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (r && (r[1] !== '' || r[2] !== '')) {
    if (r[1] === '') { ini = Math.max(0, st.size - Number(r[2])); }
    else { ini = Number(r[1]); if (r[2] !== '') fin = Math.min(fin, Number(r[2])); }
    if (ini > fin || ini >= st.size) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + st.size } });
    estado = 206;
  }
  const h = { 'content-type': TIPOS_AUDIO[path.extname(f).toLowerCase()] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': String(fin - ini + 1) };
  if (estado === 206) h['content-range'] = `bytes ${ini}-${fin}/${st.size}`;
  if (st.size === 0) return new Response(null, { status: 200, headers: { 'content-type': h['content-type'] } });
  return new Response(Readable.toWeb(fs.createReadStream(f, { start: ini, end: fin })), { status: estado, headers: h });
}

app.whenReady().then(() => {
  // Los datos viven en la cuenta, como en la web: ya no hay almacén local. campanas.db y las copias antiguas de userData se quedan en disco, sin tocar
  registrarMesa();
  registrarImagenes();
  registrarAudios();
  registrarSonidosWeb(); registrarMapas();

  protocol.handle('app', async req => {
    const { pathname } = new URL(req.url);
    if (pathname.startsWith(audios.PREFIJO)) {
      const f = audios.rutaAudio(audios.leerConfig(cfgAudios()).carpeta, pathname);
      return f ? servirAudio(req, f) : new Response('No encontrado', { status: 404 });
    }
    if (pathname.startsWith(imagenes.PREFIJO)) {
      const f = imagenes.rutaImagen(imagenes.leerConfig(cfgImagenes()).carpeta, pathname);
      return f ? net.fetch(pathToFileURL(f).toString()) : new Response('No encontrado', { status: 404 });
    }
    const rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('Prohibido', { status: 403 });
    const resp = await net.fetch(pathToFileURL(file).toString());
    // los módulos de JavaScript y el WebAssembly (dados 3D de la mesa) exigen su tipo: así no dependen del sistema
    const tipo = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json' }[path.extname(file).toLowerCase()];
    return tipo ? new Response(resp.body, { status: resp.status, headers: { 'content-type': tipo } }) : resp;
  });

  ajustesApp = ajustes.leer(cfgAjustes());
  aplicarDespierto();
  ponerAtajos();
  monitores.leerMonitores().then(l => { fichas = l; avisarMedidas(); });
  // Corrector en español donde el sistema lo ofrezca (en macOS lo decide el sistema)
  try { const s = session.defaultSession; if (s.availableSpellCheckerLanguages.includes('es-ES')) s.setSpellCheckerLanguages(['es-ES']); } catch { /* sin corrector */ }
  // En Windows y Linux la app va sin barra de menús; en macOS la barra del sistema es obligatoria: Edición (Cmd+C, Cmd+V…), Ver (tamaño, pantalla completa) y Ventana
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate(menus.plantillaMac({ zoom: cambiarZoom, pantalla: () => { if (master && !master.isDestroyed()) master.setFullScreen(!master.isFullScreen()); } })));
  else Menu.setApplicationMenu(null);
  crearVentana();
  try {
    actualizador.registrar({ app, ipcMain, shell, ventana: () => master, pkg: require('./package.json'), autoUpdater: require('electron-updater').autoUpdater });
  } catch (e) { console.error('actualizaciones:', e.message); }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana(); });
});

// Retorno del inicio de sesión (Discord…): llega como enlace herramientasdelmaster://auth?code=…
let retornoPendiente = null;
function procesarRetorno(url) {
  const r = auth.leerRetorno(url);
  if (!r) return;
  const w = master && !master.isDestroyed() ? master : null;
  if (w && !w.webContents.isLoading()) { w.webContents.send('auth:retorno', r); retornoPendiente = null; } else retornoPendiente = r;
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
}
if (process.defaultApp) { if (process.argv.length >= 2) app.setAsDefaultProtocolClient(auth.PROTOCOLO, process.execPath, [path.resolve(process.argv[1])]); }
else app.setAsDefaultProtocolClient(auth.PROTOCOLO);
app.on('open-url', (e, url) => { e.preventDefault(); procesarRetorno(url); });   // macOS
ipcMain.handle('auth:abrir', (e, url) => {
  if (!delMaster(e) || !auth.esUrlDeAutorizacion(url)) return false;
  shell.openExternal(url); return true;
});
ipcMain.handle('auth:pendiente', e => { if (!delMaster(e)) return null; const r = retornoPendiente; retornoPendiente = null; return r; });

app.on('second-instance', (_e, argv) => {
  const u = auth.urlDeArgv(argv);
  if (u) { procesarRetorno(u); return; }
  const w = master && !master.isDestroyed() ? master : null;   // nunca una ventana de mesa
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
