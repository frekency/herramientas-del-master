// Interruptor de estilos opcionales (fase 0 del plan de integración): Grimorio por zona, Mesa arcana y anillos de recurso (fase 1).
// Apagado por defecto, se lee en el script de arranque, viaja con las preferencias en la copia completa
// y sus tokens (--gr-*, --ma-*) solo existen bajo html[data-estilo~="zona"], así que apagado no cambia nada.
// Los anillos no tienen tokens propios (usan --ok, --warn, --crit y --line): su CSS entero cuelga de html[data-estilo~="anillos"].
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,SCRIPTS} from './lib.mjs';

const ZONAS=['grimorio-ficha','grimorio-compendio','grimorio-campana','mesa-arcana','anillos'];
const ARRANQUE=SCRIPTS.find(s=>s.includes("dataset.skin='limpio'"));
// Ejecuta el script de arranque con unas preferencias guardadas y devuelve el dataset de <html>
function arranca(prefs){
  const m=new Map();if(prefs!==undefined)m.set('combat-prefs-v1',typeof prefs==='string'?prefs:JSON.stringify(prefs));
  const html={dataset:{},lang:'',classList:{contains:()=>false}};
  new Function('Store','document',ARRANQUE)({get:k=>m.has(k)?m.get(k):null},{documentElement:html});
  return html.dataset;
}
const bloque=id=>PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const Copia=(()=>{const w={};new Function('window',bloque('copia-core'))(w);return w.Copia;})();

test('el script de arranque pone html[data-estilo] solo con zonas conocidas y, por defecto, no lo pone',()=>{
  assert.ok(ARRANQUE,'no se encuentra el script de arranque');
  assert.equal(arranca().estilo,undefined);
  assert.equal(arranca({}).estilo,undefined);
  assert.equal(arranca({estilo:[]}).estilo,undefined);
  assert.equal(arranca('no es json').estilo,undefined);
  assert.equal(arranca({estilo:'mesa-arcana'}).estilo,undefined);
  assert.equal(arranca({estilo:['mesa-arcana','inventada','mesa-arcana','grimorio-ficha']}).estilo,'mesa-arcana grimorio-ficha');
  assert.equal(arranca({estilo:['anillos','anillo']}).estilo,'anillos','los anillos se encienden solos, sin ninguna zona del Grimorio');
  assert.equal(arranca({estilo:ZONAS}).skin,'limpio','el estilo se superpone a limpio, no lo cambia');
});

test('Preferencias ofrece una casilla por zona, todas apagadas de serie, con el aviso de qué cambia ya',()=>{
  const pref=PAGE.match(/<dialog class="modal" id="prefmodal"[\s\S]*?<\/dialog>/)[0];
  const caja=pref.match(/<div id="pf-estilo"[\s\S]*?<\/div>/);assert.ok(caja,'falta el bloque de estilos en Preferencias');
  const casillas=[...caja[0].matchAll(/<input type="checkbox" data-pfestilo="([a-z-]+)"([^>]*)>/g)];
  assert.deepEqual(casillas.map(c=>c[1]),ZONAS);
  for(const c of casillas)assert.ok(!/checked/.test(c[2]),c[1]+' no debe venir marcada');
  assert.ok(caja[0].includes('id="pf-estilo-nada"'));
  assert.ok(PAGE.includes("const ESTILO_ZONAS=['grimorio-ficha','grimorio-compendio','grimorio-campana','mesa-arcana','anillos']"));
  assert.ok(/setPref\('estilo',es\)/.test(PAGE),'la elección se guarda con las demás preferencias');
});

test('la elección viaja en la copia completa con las preferencias',()=>{
  const prefs=JSON.stringify({dist:'all',peso:'kg',estilo:['grimorio-compendio','mesa-arcana']});
  assert.ok(Copia.claveOk('combat-prefs-v1'));
  const r=Copia.leer(Copia.empaquetar({'combat-prefs-v1':prefs},[{id:'local',nombre:'Mi campaña'}],Date.UTC(2026,11,3),'v1.134.0'));
  assert.ok(r.ok);assert.deepEqual(JSON.parse(r.datos['combat-prefs-v1']).estilo,['grimorio-compendio','mesa-arcana']);
  assert.equal(arranca(r.datos['combat-prefs-v1']).estilo,'grimorio-compendio mesa-arcana','al restaurar, el arranque la aplica');
});

test('los tokens --gr-* y --ma-* solo cuelgan de html[data-estilo~=…] y no hay restos de vela',()=>{
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/--(gr|ma)-[a-z]/.test(m[2]));
  assert.ok(reglas.length>=6,'faltan los tokens (claro, oscuro por sistema y oscuro forzado de cada estilo)');
  for(const [,sel] of reglas)for(const s of sel.split(',').map(x=>x.trim()).filter(Boolean))
    assert.match(s,/^html\[data-estilo~="(grimorio-(ficha|compendio|campana)|mesa-arcana)"\]/,'selector fuera de ámbito: '+s);
  assert.ok(!/--vela|\.vela\b/.test(css),'el efecto de vela se quitó');
  // la versión oscura existe en los dos patrones de la app: por sistema (sin tema claro forzado) y forzada
  for(const z of ['grimorio-ficha','mesa-arcana']){
    assert.ok(css.includes('html[data-estilo~="'+z+'"]:not([data-theme="light"])'),z+' sin oscuro por sistema');
    assert.ok(css.includes('html[data-estilo~="'+z+'"][data-theme="dark"]'),z+' sin oscuro forzado');
  }
});
