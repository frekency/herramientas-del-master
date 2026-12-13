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

test('una copia antigua con la preferencia «estilo» viaja sin error y no cambia las zonas',()=>{
  for(const estilo of [['grimorio-compendio','mesa-arcana'],['anillos'],[]]){
    const prefs=JSON.stringify({dist:'all',peso:'kg',estilo});
    assert.ok(Copia.claveOk('combat-prefs-v1'));
    const r=Copia.leer(Copia.empaquetar({'combat-prefs-v1':prefs},[{id:'local',nombre:'Mi campaña'}],Date.UTC(2026,11,3),'v1.134.0'));
    assert.ok(r.ok);
    assert.equal(arranca(r.datos['combat-prefs-v1']).estilo,ZONAS.join(' '),'al restaurar, las zonas siguen todas activas');
  }
});
