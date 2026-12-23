// Puente mínimo de la ventana de la mesa: recibe lo que el proceso principal ya validó y devuelve el resultado de los dados y lo que se toca en ella.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__Mesa', {
  onMostrar: cb => ipcRenderer.on('mesa:mostrar', (_e, p) => cb(p)),
  onMedida: cb => ipcRenderer.on('mesa:medida', (_e, v) => cb(Number(v) || 0)),   // píxeles por centímetro del monitor en el que está (0 = no se sabe)
  onRegla: cb => ipcRenderer.on('mesa:regla', () => cb()),
  listo: () => ipcRenderer.send('mesa:listo'),
  pantallaCompleta: () => ipcRenderer.send('mesa:pantalla'),
  resultado: r => ipcRenderer.send('mesa:resultado', r),
  accion: a => ipcRenderer.send('mesa:accion', a),
});
