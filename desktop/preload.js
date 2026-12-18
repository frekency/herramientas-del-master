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
    rendimiento: () => ipcRenderer.invoke('shell:rendimiento'),
    onZoom: cb => ipcRenderer.on('shell:zoom-cambiado', (_e, z) => cb(Number(z))),
  },
  // Carpeta de imágenes de criaturas (tokens y ambientaciones)
  imagenes: {
    carpeta: () => ipcRenderer.invoke('imagenes:carpeta'),
    elegir: () => ipcRenderer.invoke('imagenes:elegir'),
  },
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
    cerrar: n => ipcRenderer.send('mesa:cerrar', n),
    enviar: x => ipcRenderer.send('mesa:enviar', x),
    onEstado: cb => ipcRenderer.on('mesa:estado', (_e, v) => cb(Array.isArray(v) ? v.filter(Number.isInteger) : [])),
    onResultado: cb => ipcRenderer.on('mesa:resultado', (_e, r) => cb(r)),
  },
});
