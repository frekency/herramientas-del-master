'use strict';
// Menús nativos de la app de escritorio, como plantillas puras (sin tocar Electron): así se pueden probar sin abrir la app.
//  - plantillaContextual: el clic derecho sobre un campo de texto, un texto seleccionado o un enlace (corrector, cortar, copiar, pegar…).
//    Si no hay nada que ofrecer devuelve [] y no se abre ningún menú (el clic derecho sobre el resto de la página queda libre para menús de la propia página).
//  - plantillaMac: la barra de menús del sistema en macOS (en Windows y Linux la app va sin barra de menús).

const MAX_SUGERENCIAS = 5;
const esWeb = u => typeof u === 'string' && /^https?:\/\//i.test(u);

// p: parámetros del evento «context-menu» de Electron; h: acciones que solo el proceso principal sabe hacer
function plantillaContextual(p, h) {
  p = p || {}; h = h || {};
  const f = p.editFlags || {};
  const t = [];
  const sep = () => { if (t.length && t[t.length - 1].type !== 'separator') t.push({ type: 'separator' }); };

  if (p.isEditable && p.misspelledWord) {
    const sug = Array.isArray(p.dictionarySuggestions) ? p.dictionarySuggestions.slice(0, MAX_SUGERENCIAS) : [];
    for (const s of sug) t.push({ label: s, click: () => h.reemplazar && h.reemplazar(s) });
    if (!sug.length) t.push({ label: 'Sin sugerencias', enabled: false });
    t.push({ label: 'Añadir al diccionario', click: () => h.diccionario && h.diccionario(p.misspelledWord) });
    sep();
  }
  if (p.isEditable) {
    t.push({ label: 'Deshacer', role: 'undo', enabled: !!f.canUndo });
    t.push({ label: 'Rehacer', role: 'redo', enabled: !!f.canRedo });
    sep();
    t.push({ label: 'Cortar', role: 'cut', enabled: !!f.canCut });
    t.push({ label: 'Copiar', role: 'copy', enabled: !!f.canCopy });
    t.push({ label: 'Pegar', role: 'paste', enabled: !!f.canPaste });
    t.push({ label: 'Seleccionar todo', role: 'selectAll', enabled: !!f.canSelectAll });
  } else if (p.selectionText && String(p.selectionText).trim()) {
    t.push({ label: 'Copiar', role: 'copy' });
  }
  if (esWeb(p.linkURL)) {
    sep();
    t.push({ label: 'Abrir enlace en el navegador', click: () => h.abrir && h.abrir(p.linkURL) });
    t.push({ label: 'Copiar dirección del enlace', click: () => h.copiar && h.copiar(p.linkURL) });
  }
  while (t.length && t[t.length - 1].type === 'separator') t.pop();
  return t;
}

// Los atajos de Ver solo se muestran (registerAccelerator:false): los atiende before-input-event de main.js, y si también los registrara el menú se aplicarían dos veces.
// a: acciones del proceso principal (zoom, pantalla completa, salir); nombre: título de la app
function plantillaMac(a, nombre) {
  a = a || {};
  return [
    { role: 'appMenu' },
    { role: 'editMenu' },
    { label: 'Ver', submenu: [
      { label: 'Acercar', accelerator: 'CmdOrCtrl+Plus', registerAccelerator: false, click: () => a.zoom && a.zoom(1) },
      { label: 'Alejar', accelerator: 'CmdOrCtrl+-', registerAccelerator: false, click: () => a.zoom && a.zoom(-1) },
      { label: 'Tamaño real', accelerator: 'CmdOrCtrl+0', registerAccelerator: false, click: () => a.zoom && a.zoom(0) },
      { type: 'separator' },
      { label: 'Pantalla completa', accelerator: 'F11', registerAccelerator: false, click: () => a.pantalla && a.pantalla() },
    ] },
    { role: 'windowMenu' },
  ];
}

// Teclas de zoom (Ctrl o Cmd + «+», «-», «0»): devuelve +1, -1, 0, o null si la tecla no es de zoom. Admite teclados sin «+» propio (en español está en otra tecla)
function teclaZoom(input) {
  if (!input || input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return null;
  const k = String(input.key || ''), c = String(input.code || '');
  if (k === '+' || k === '=' || c === 'NumpadAdd' || c === 'Equal') return 1;
  if (k === '-' || k === '_' || c === 'NumpadSubtract' || c === 'Minus') return -1;
  if (k === '0' || c === 'Numpad0' || c === 'Digit0') return 0;
  return null;
}

module.exports = { plantillaContextual, plantillaMac, teclaZoom, MAX_SUGERENCIAS };
