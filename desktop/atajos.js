'use strict';
// Atajos globales: funcionan aunque la app no esté delante (otra ventana, el navegador, un Stream Deck que manda teclas). Apagados hasta que el usuario los enciende.
// Aquí están las acciones, sus combinaciones de fábrica, qué combinaciones se admiten y el registro; qué hace cada una lo sabe la página (js/solo-app/atajos.js).
const FABRICA = {
  turno: 'Control+Alt+Right', turnoatras: 'Control+Alt+Left',
  escena: 'Control+Alt+PageDown', escenaatras: 'Control+Alt+PageUp',
  telon: 'Control+Alt+Home', mudo: 'Control+Alt+End', critico: 'Control+Alt+Insert',
};
const ACCIONES = Object.keys(FABRICA);
const MODS = ['Control', 'Alt', 'Shift', 'Super'];
const TECLA = /^(?:[A-Z0-9]|F(?:[1-9]|1\d|2[0-4])|Right|Left|Up|Down|PageDown|PageUp|Home|End|Insert|Space|num[0-9])$/;

// Una combinación, en orden y comprobada: {ok, tecla} o {ok: false, error}. '' vale: esa acción se queda sin atajo.
//   'modificadores': le quitaría una tecla normal a los demás programas (Ctrl+C, una letra suelta…). De F13 a F24 valen solas: no están en ningún teclado y es lo que manda un Stream Deck
//   'altgr': Ctrl+Alt con una letra o un número es AltGr, y con él se escriben @, #, € o los corchetes
function revisa(t) {
  if (t === '') return { ok: true, tecla: '' };
  if (typeof t !== 'string' || t.length > 40) return { ok: false, error: 'tecla' };
  const p = t.split('+'), k = p.pop();
  if (!TECLA.test(k) || p.some(m => !MODS.includes(m)) || new Set(p).size !== p.length) return { ok: false, error: 'tecla' };
  const m = MODS.filter(x => p.includes(x)), f = /^F(\d+)$/.exec(k), n = f ? +f[1] : 0;
  if (n >= 13) { /* sola o acompañada */ } else if (n ? !m.length || (n === 4 && m.includes('Alt')) || m.join() === 'Shift' : m.length < 2) return { ok: false, error: 'modificadores' };
  if (/^[A-Z0-9]$/.test(k) && m.join() === 'Control,Alt') return { ok: false, error: 'altgr' };
  return { ok: true, tecla: [...m, k].join('+') };
}
// Lo guardado: {on, teclas: {acción: combinación}}. Lo que falte o no valga vuelve a la de fábrica; repetida, solo la primera
function normaliza(c) {
  const o = c && typeof c === 'object' ? c : {}, t = o.teclas && typeof o.teclas === 'object' ? o.teclas : {}, teclas = {}, ya = new Set();
  for (const a of ACCIONES) {
    const r = typeof t[a] === 'string' ? revisa(t[a]) : { ok: false };
    let x = r.ok ? r.tecla : FABRICA[a];
    if (x && ya.has(x)) x = '';
    if (x) ya.add(x);
    teclas[a] = x;
  }
  return { on: o.on === true, teclas };
}
// Registra las de `conf` (quitando antes las que hubiera). avisa(acción) al pulsar una; mantenerla pulsada no la repite. Devuelve las acciones cuya combinación ya tiene otro programa
function crea(globalShortcut, avisa, ahora = Date.now) {
  let mias = [];
  const quita = () => { for (const t of mias) try { globalShortcut.unregister(t); } catch { /* ya no estaba */ } mias = []; };
  const pon = conf => {
    quita();
    const ocupadas = [], c = normaliza(conf);
    if (!c.on) return ocupadas;
    for (const a of ACCIONES) {
      const t = c.teclas[a]; if (!t) continue;
      let ok = false, ult = -1e9;
      try { ok = globalShortcut.register(t, () => { const y = ahora(), seguida = y - ult < 180; ult = y; if (!seguida) avisa(a); }); } catch { ok = false; }
      if (ok) mias.push(t); else ocupadas.push(a);
    }
    return ocupadas;
  };
  return { pon, quita };
}
module.exports = { FABRICA, ACCIONES, revisa, normaliza, crea };
