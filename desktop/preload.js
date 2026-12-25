// Puente seguro entre la página y el proceso principal (mesa, carpetas, actualizaciones, inicio de sesión).
// Los datos no se guardan aquí: viven en la cuenta, como en la web (ver js/nucleo/store.js).
const { contextBridge, ipcRenderer } = require('electron');

// Marca a la página como app de escritorio (activa el modo app) y le deja pintar los botones de la ventana
contextBridge.exposeInMainWorld('__AppShell', {
  platform: process.platform,
  titlebar: (bg, fg) => ipcRenderer.send('shell:titlebar', String(bg), String(fg)),
  // Menú de la app (Esc): cerrar la aplicación y pasar de pantalla completa a ventana
  salir: () => ipcRenderer.send('app:salir'),
  pantalla: {
    estado: () => ipcRenderer.invoke('shell:pantalla', false),
    alternar: () => ipcRenderer.invoke('shell:pantalla', true),
  },
  // Ajustes propios de la app: tamaño de la interfaz (zoom) y mantener la pantalla encendida durante la partida
  ajustes: {
    leer: () => ipcRenderer.invoke('shell:ajustes'),
    zoom: dir => ipcRenderer.invoke('shell:zoom', dir === 0 ? 0 : dir > 0 ? 1 : -1),
    despierto: v => ipcRenderer.invoke('shell:despierto', v === true),
    mesa: v => ipcRenderer.invoke('shell:mesa', v === true),   // abrir la ventana de mesa al iniciar
    rendimiento: () => ipcRenderer.invoke('shell:rendimiento'),
    onZoom: cb => ipcRenderer.on('shell:zoom-cambiado', (_e, z) => cb(Number(z))),
  },
  // El tomo de la campaña en PDF (desktop/tomo.js): pide dónde guardarlo y devuelve {ok, paginas}, {cancelado} o {error}
  pdf: { guardar: d => ipcRenderer.invoke('shell:tomo', { html: String(d.html), secs: d.secs, nombre: String(d.nombre || '') }) },
  // Atajos globales (desktop/atajos.js): {on, teclas, ocupadas}. pausa(true) los suelta un momento, para poder pulsar la combinación nueva
  atajos: {
    leer: () => ipcRenderer.invoke('shell:atajos'),
    guardar: c => ipcRenderer.invoke('shell:atajos', { on: !!(c && c.on), teclas: (c && c.teclas) || {} }),
    revisa: t => ipcRenderer.invoke('shell:atajos-revisa', String(t)),
    pausa: v => ipcRenderer.send('shell:atajos-pausa', v === true),
    alPulsar: cb => ipcRenderer.on('shell:atajo', (_e, k) => cb(String(k))),
  },
  // Carpeta de imágenes de criaturas (tokens y ambientaciones)
  imagenes: {
    carpeta: () => ipcRenderer.invoke('imagenes:carpeta'),
    elegir: () => ipcRenderer.invoke('imagenes:elegir'),
  },
  // Una imagen de internet (o un vídeo, con video:true) para la sección «Mapas»: {ok, tipo, datos: ArrayBuffer} o {ok: false, error}. La página no puede leerla sola: casi ningún sitio lo permite
  mapas: { bajar: (url, video) => ipcRenderer.invoke('mapas:bajar', String(url), video === true) },
  // Carpeta de sonidos del usuario (sonido de ambiente de la mesa)
  audios: {
    carpeta: () => ipcRenderer.invoke('audios:carpeta'),
    elegir: () => ipcRenderer.invoke('audios:elegir'),
    lista: () => ipcRenderer.invoke('audios:lista'),
  },
  // Búsqueda de sonidos en Freesound y Jamendo (la clave la guarda la app, la página solo la entrega una vez)
  sonidosWeb: {
    estado: () => ipcRenderer.invoke('sonidos:estado'),
    guardarClave: (prov, valor) => ipcRenderer.invoke('sonidos:clave', String(prov), String(valor || '')),
    buscar: (prov, consulta, op) => ipcRenderer.invoke('sonidos:buscar', String(prov), String(consulta || ''), { soloCC0: !op || op.soloCC0 !== false }),
  },
  // Actualizaciones de la app (GitHub Releases)
  actualizar: {
    estado: () => ipcRenderer.invoke('update:estado'),
    buscar: () => ipcRenderer.send('update:buscar'),
    instalar: () => ipcRenderer.send('update:instalar'),
    abrir: () => ipcRenderer.send('update:abrir'),
    onEstado: cb => ipcRenderer.on('update:estado', (_e, x) => cb(x)),
  },
  // Inicio de sesión en el navegador del sistema (Discord): abre la dirección y recibe el retorno por enlace propio
  auth: {
    abrir: url => ipcRenderer.invoke('auth:abrir', String(url)),
    pendiente: () => ipcRenderer.invoke('auth:pendiente'),
    onRetorno: cb => ipcRenderer.on('auth:retorno', (_e, r) => cb(r)),
  },
  // Ventana de la mesa (la que ven los jugadores)
  mesa: {
    abrir: n => ipcRenderer.send('mesa:abrir', n),
    auto: n => ipcRenderer.send('mesa:auto', n),   // la ventana por defecto, al iniciar y con el máster ya dentro
    cerrar: n => ipcRenderer.send('mesa:cerrar', n),
    enviar: x => ipcRenderer.send('mesa:enviar', x),
    valida: x => ipcRenderer.invoke('mesa:valida', x),   // x tal como la recibiría la ventana (sin lo oculto y con las direcciones de la carpeta de ambientes), sin enviarla
    onMedidas: cb => ipcRenderer.on('mesa:medidas', (_e, o) => cb(o && typeof o === 'object' ? o : {})),   // lo que mide de verdad el monitor de cada ventana
    ancho: (n, cm) => ipcRenderer.send('mesa:ancho', n, Number(cm) || 0),   // corregirlo a mano (0 = lo que diga el monitor)
    regla: n => ipcRenderer.send('mesa:regla', n),
    onEstado: cb => { ipcRenderer.on('mesa:estado', (_e, v) => cb(Array.isArray(v) ? v.filter(Number.isInteger) : [])); ipcRenderer.send('mesa:pide'); },   // al recargarse la página (cambio de campaña) pregunta qué ventanas siguen abiertas
    onResultado: cb => ipcRenderer.on('mesa:resultado', (_e, r) => cb(r)),
    onAccion: cb => ipcRenderer.on('mesa:accion', (_e, x) => cb(x)),   // lo que se toca en la propia ventana
  },
});
