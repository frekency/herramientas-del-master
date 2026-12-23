// Importar y exportar una campaña entera (js/campana/campana-io-core.js). Puro: se prueba con los núcleos reales.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function cargar(){
  const window={};
  for(const f of ['campana/reloj-core','notas/notas-core','campana/ev-core','campana/grupos-core','notas/relaciones-core','campana/sesion-io-core','campana/campana-io-core'])   // el mismo orden que en index.html
    new Function('window',...Object.keys(window),readFileSync(new URL('../js/'+f+'.js',import.meta.url),'utf8'))(window,...Object.values(window));
  return window;
}
const w=cargar(),C=w.CampanaIO;
const base=()=>({modulo:'camp-x',grupos:w.Grupos.sincronizar([],[],{})});
const archivo=()=>({formato:'hdm-campana',version:1,campana:{nombre:'P'},jugadores:[{nombre:'Ana',clase:'Barda 3',ca:14,pg:20}],
  criaturas:[{id:'c1',n:'Bicho',hp:9,ac:12,in:1}],objetos:[{n:'Libro X',k:'libro',pag:[{t:'a',x:'b'}]}],
  lugares:[{nombre:'Pueblo'},{nombre:'Taberna',campos:{padre:'Pueblo'}}],
  pnj:[{nombre:'Bob',texto:'Lee [[Libro X]]',campos:{lugar:'Taberna',relaciones:[{t:'amigo de',con:'Nadie'}]}}],
  sesiones:[{nombre:'S1',estado:'jugada',pnj:['Bob'],lugares:['Pueblo'],escenas:[{titulo:'E',lugar:'Taberna',pnj:'Bob',encuentros:['Pelea']}]}],
  eventos:[{nombre:'Ev',campos:{tipo:'victoria',sesion:'S1'}}],encuentros:[{nombre:'Pelea',criaturas:[{nombre:'Bicho',cantidad:2}]}],
  grupos:[{nombre:'Trío',tipo:'jugadores',miembros:[{tipo:'jugador',nombre:'Ana'}],campos:{lugar:'Pueblo'}}]});
const estado=r=>({items:r.items,presets:r.presets,party:r.party,grupos:r.grupos,contenido:r.contenido,modulo:'camp-x'});

test('las referencias por nombre se enlazan entre sí',()=>{
  const r=C.analizar(archivo(),base());assert.equal(r.ok,true,JSON.stringify(r.errores));
  const ses=r.items.find(i=>i.tipo==='sesion'),bob=r.items.find(i=>i.nombre==='Bob');
  assert.deepEqual(ses.campos.pnj,[bob.id]);assert.equal(ses.campos.escenas[0].enc[0],r.presets[0].id);
  assert.equal(r.presets[0].items[0].tpl,'mod:camp-x:'+r.contenido.criaturas[0].cid);
  assert.equal(r.items.find(i=>i.tipo==='evento').campos.sesion,ses.id);
  assert.equal(r.grupos[0].miembros[0].ref,r.party[0].id);
});
test('avisa de una relación con alguien que no existe',()=>{assert.ok(C.analizar(archivo(),base()).avisos.some(a=>/Nadie/.test(a)));});
test('lo exportado se vuelve a importar entero',()=>{
  const r=C.analizar(archivo(),base()),r2=C.analizar(JSON.stringify(C.exportar({nombre:'P',...estado(r)})),{...base(),modulo:'camp-y'});
  assert.equal(r2.ok,true);assert.deepEqual(r2.items.map(i=>i.tipo+i.nombre).sort(),r.items.map(i=>i.tipo+i.nombre).sort());
  assert.equal(r2.items.find(i=>i.tipo==='sesion').campos.escenas[0].enc[0],r2.presets[0].id);
  assert.equal(r2.contenido.objetos[0].pag[0].x,'b');
  assert.equal(r2.presets[0].items[0].tpl,'mod:camp-y:'+r2.contenido.criaturas[0].cid);   // la criatura pasa al módulo de la campaña nueva
});
test('importar sobre lo mismo no duplica nada',()=>{
  const r=C.analizar(archivo(),base()),r2=C.analizar(archivo(),estado(r));
  assert.equal(r2.items.length+r2.presets.length+r2.party.length+Object.values(r2.contenido).flat().length,0);
});
test('el módulo sale entero y, de lo demás de la cuenta, solo lo que la campaña usa',()=>{
  const r=C.analizar(archivo(),base()),x=C.exportar({nombre:'P',...estado(r),contenido:{...r.contenido,conjuros:[{n:'Chispa de Bob',lv:1}]},
    propios:{objetos:[{n:'Libro X',d:'otro'},{n:'Cosa ajena'}],criaturas:[{id:'z',n:'Sin usar'}]}});
  assert.deepEqual(x.objetos.map(o=>o.n),['Libro X']);assert.ok(x.objetos[0].pag,'manda la del módulo');
  assert.deepEqual(x.criaturas.map(o=>o.n),['Bicho']);assert.deepEqual(x.conjuros.map(o=>o.n),['Chispa de Bob']);
});
test('un archivo que no vale se rechaza entero',()=>{
  for(const m of ['{','{"formato":"hdm-sesion"}','{"formato":"hdm-campana","version":2}','{"formato":"hdm-campana","version":1,"pnj":3}','{"formato":"hdm-campana","version":1,"pnj":[{}]}'])
    assert.equal(C.analizar(m,{}).ok,false,m);
});
