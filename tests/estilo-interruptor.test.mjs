// Zonas de estilo: Grimorio por zona, Mesa arcana y anillos de recurso. Desde el encargo E6 están siempre activas para todos, sin opción
// en Preferencias: el script de arranque pone siempre html[data-estilo] con las seis zonas (orden de ESTILO_ZONAS) y la preferencia
// antigua «estilo» (copias y cuentas de antes) se ignora. Sus tokens (--gr-*, --ma-*) solo existen bajo html[data-estilo~="zona"] o, los
// del Grimorio, bajo el estilo base único html[data-base="cuero"] (madera, cuero y papel), que usa la portada-estantería y la barra.
// La portada ya no es una zona: es la portada por defecto del estilo base.
// Los anillos no tienen tokens propios (usan --ok, --warn, --crit y --line): su CSS entero cuelga de html[data-estilo~="anillos"].
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,SCRIPTS} from './lib.mjs';

const ZONAS=['grimorio-ficha','grimorio-compendio','grimorio-campana','grimorio-diario','mesa-arcana','anillos','grimorio-cronica'];   // grimorio-diario: el libro del diario (D1)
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

test('el script de arranque pone siempre html[data-estilo] con las seis zonas, sin leer la preferencia',()=>{
  assert.ok(ARRANQUE,'no se encuentra el script de arranque');
  const TODAS=ZONAS.join(' ');
  for(const p of [undefined,{},'no es json',{estilo:[]},{estilo:['anillos']},{estilo:'mesa-arcana'},{estilo:['mesa-arcana','inventada','grimorio-ficha']},{estilo:['grimorio-portada']},{estilo:ZONAS}])
    assert.equal(arranca(p).estilo,TODAS,'preferencias '+JSON.stringify(p)+': las zonas no dependen de ellas');
  assert.ok(!/p\.estilo/.test(ARRANQUE),'el arranque ya no lee la preferencia «estilo»');
  assert.equal(arranca({estilo:ZONAS}).skin,'limpio','el estilo se superpone a limpio, no lo cambia');
  assert.equal(arranca().base,'cuero','el estilo base se pone siempre, sin preferencias');
  assert.equal(arranca({estilo:[]}).base,'cuero','y también con una preferencia vieja');
});

test('Preferencias no tiene casillas de zonas ni de efectos: los efectos van solo en el interruptor de la barra',()=>{
  const pref=PAGE.match(/<dialog class="modal" id="prefmodal"[\s\S]*?<\/dialog>/)[0];
  assert.ok(!/data-pfestilo|id="pf-estilo/.test(pref),'quedan restos del bloque de estilos en Preferencias');
  assert.ok(!/Estilos en preparación/.test(pref));
  assert.ok(!/id="pf-efectos"|Efectos del Grimorio/.test(pref),'la casilla de efectos ya no está en Preferencias');
  assert.ok(!/#pf-efectos/.test(PAGE.replace(/\/\*[\s\S]*?\*\//g,'')),'nadie busca #pf-efectos (un $(…) nulo cortaría el script)');
  assert.match(PAGE,/b\.querySelector\('\.grbar-ef input'\)\.addEventListener\('change',ev=>grEfectosPon\(ev\.target\.checked\)\);/);
  assert.match(PAGE,/function grEfectosPon\(on\)\{setPref\('efectos',!!on\);try\{grBarra\(\);\}catch\{\}grEfectosPinta\(\);\}/);
  assert.ok(!/pf-estilo|pfestilo|estiloLee|estiloPinta|setPref\('estilo'/.test(PAGE),'queda código del interruptor de estilos');
  assert.ok(PAGE.includes("const ESTILO_ZONAS=['grimorio-ficha','grimorio-compendio','grimorio-campana','grimorio-diario','mesa-arcana','anillos','grimorio-cronica'];\ndocument.documentElement.dataset.estilo=ESTILO_ZONAS.join(' ');"),'el JS principal también garantiza las zonas');
  assert.match(PAGE,/<span class="un">Preferencias<\/span><span class="ud">Vista, unidades, modo seguro y PIN\.<\/span>/);
});

test('una copia antigua con la preferencia «estilo» viaja sin error y no cambia las zonas',()=>{
  for(const estilo of [['grimorio-compendio','mesa-arcana'],['anillos'],[]]){
    const prefs=JSON.stringify({dist:'all',peso:'kg',estilo});
    assert.ok(Copia.claveOk('combat-prefs-v1'));
    const r=Copia.leer(Copia.empaquetar({'combat-prefs-v1':prefs},[{id:'local',nombre:'Mi campaña'}],Date.UTC(2026,11,3),'v1.134.0'));
    assert.ok(r.ok);
    assert.equal(arranca(r.datos['combat-prefs-v1']).estilo,ZONAS.join(' '),'al restaurar, las zonas siguen todas activas');
  }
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
