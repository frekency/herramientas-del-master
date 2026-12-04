// Interruptor de estilos opcionales (fase 0 del plan de integración): Grimorio por zona, Mesa arcana y anillos de recurso (fase 1).
// Apagado por defecto, se lee en el script de arranque, viaja con las preferencias en la copia completa
// y sus tokens (--gr-*, --ma-*) solo existen bajo html[data-estilo~="zona"] o, los del Grimorio, bajo el estilo base único
// html[data-base="cuero"] (madera, cuero y papel), que usa la portada-estantería y la barra en todas las páginas.
// La portada ya no es una zona: es la portada por defecto del estilo base.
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
  assert.equal(arranca({estilo:['grimorio-portada','grimorio-portadas']}).estilo,undefined,'la portada ya no es una zona: una preferencia vieja se ignora');
  assert.equal(arranca({estilo:ZONAS}).skin,'limpio','el estilo se superpone a limpio, no lo cambia');
  assert.equal(arranca().base,'cuero','el estilo base se pone siempre, sin preferencias');
  assert.equal(arranca({estilo:ZONAS}).base,'cuero','y también con zonas encendidas');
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

test('los tokens --gr-* y --ma-* solo cuelgan de html[data-estilo~=…] (o del estilo base) y no hay restos de vela',()=>{
  const css=[...PAGE.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const reglas=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(m=>/--(gr|ma)-[a-z]/.test(m[2]));
  assert.ok(reglas.length>=6,'faltan los tokens del Grimorio y de la Mesa arcana');
  const partes=sel=>{const o=[];let d=0,a='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){o.push(a);a='';}else a+=ch;}o.push(a);return o.map(x=>x.trim()).filter(Boolean);};   // las comas de :is(…) no separan selectores
  for(const [,sel,b] of reglas)for(const s of partes(sel)){
    if(/--ma-[a-z]/.test(b))assert.match(s,/^html\[data-estilo~="mesa-arcana"\]/,'selector de la Mesa arcana fuera de ámbito: '+s);
    else assert.match(s,/^html\[(data-estilo~="grimorio-(ficha|compendio|campana)"|data-base="cuero")\]/,'selector fuera de ámbito: '+s);}
  assert.ok(!/--vela|\.vela\b/.test(css),'el efecto de vela se quitó');
  // tema oscuro único: los tokens oscuros son los de base, sin variantes por tema ni por sistema
  assert.ok(!/data-theme|prefers-color-scheme/.test(css),'quedan variantes por tema');
  const gr=reglas.find(([,s,b])=>/^\s*html\[data-base="cuero"\],/.test(s)&&/--gr-papel:/.test(b)),ma=reglas.find(([,s,b])=>s.trim()==='html[data-estilo~="mesa-arcana"]'&&/--ma-fondo:#17181c/.test(b));
  assert.ok(gr&&/--gr-papel:#17181c/.test(gr[2])&&/--gr-tinta:#ebe7dc/.test(gr[2]),'los tokens del Grimorio no son los oscuros');
  assert.ok(ma,'los tokens de la Mesa arcana no son los oscuros');
});
