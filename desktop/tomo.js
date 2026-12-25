'use strict';
// El tomo de la campaña: el documento que monta la página (js/solo-app/tomo-core.js) hecho PDF, en una ventana oculta sin JavaScript y sin red (su propia CSP solo deja imágenes incrustadas).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const MAX = 400 * 1024 * 1024;
const ID = /^[a-z0-9]{1,24}$/;
// cuántas páginas tiene un PDF: el nodo raíz de sus páginas es el del recuento mayor
function paginas(buf) {
  let n = 0;
  for (const m of buf.toString('latin1').matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) n = Math.max(n, +(m[1] || m[2]));
  return n;
}
const nombreArchivo = s => (String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 80) || 'Crónica') + '.pdf';
// {html, secs} → Buffer. El índice lleva la página de cada apartado: como cada uno empieza en página nueva, primero se imprime cada uno solo, para contar las suyas, y luego el libro entero
async function componer({ html, secs }, BrowserWindow) {
  if (typeof html !== 'string' || html.length > MAX || !Array.isArray(secs) || secs.length > 2000 || !secs.every(s => typeof s === 'string' && ID.test(s))) throw new Error('documento');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hdm-tomo-')), arch = path.join(dir, 'tomo.html');
  const win = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true, contextIsolation: true, nodeIntegration: false, partition: 'tomo' } });
  const w = win.webContents;
  w.setWindowOpenHandler(() => ({ action: 'deny' }));
  const pdf = () => w.printToPDF({ preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true, generateDocumentOutline: true });
  try {
    fs.writeFileSync(arch, html);
    await win.loadFile(arch);
    const pag = {};
    let va = 1;
    for (const s of secs) {
      const k = await w.insertCSS('.s:not(#' + s + '){display:none!important}#' + s + '{break-before:auto!important}');
      pag[s] = va; va += Math.max(1, paginas(await pdf()));
      await w.removeInsertedCSS(k);
    }
    fs.writeFileSync(arch, html.replace(/\{\{p:([a-z0-9]{1,24})\}\}/g, (_m, s) => pag[s] || ''));
    await win.loadFile(arch);
    return await pdf();
  } finally {
    if (!win.isDestroyed()) win.destroy();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
module.exports = { paginas, nombreArchivo, componer };
