// Los mapas de la propia app (js/combate/plantillas-mapa-core.js) puestos en un mapa táctico. Lógica pura, sin navegador: el dibujo no se prueba aquí.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT} from './lib.mjs';

const W={},read=f=>readFileSync(path.join(ROOT,f),'utf8');
new Function('window',read('js/combate/plantillas-mapa-core.js'))(W);globalThis.PlantillasMapa=W.PlantillasMapa;   // en la página, los núcleos se ven entre sí por window
new Function('window',read('js/combate/mapas-tacticos-core.js'))(W);
const P=W.PlantillasMapa,M=W.MapasTacticos;
const con=c=>{const s={creatures:[],order:[]};M.norm(s);M.ponerMapa(s,'m1',c);return s;};

test('el ajedrez tiene justo 8 × 8 casillas, centradas, y nada de la cuadrícula las cambia',()=>{
  const s=con({plant:'ajedrez',cols:30,filas:20}),m=s.mapa,o=M.origen(m);
  assert.deepEqual([m.cols,m.filas],[8,8]);
  assert.deepEqual([o.x,o.y],[M.anchoPx(m)-o.x-8*m.casilla,M.altoPx(m)-o.y-8*m.casilla],'el mismo marco a cada lado');
  M.ponerMapa(s,'m1',{casilla:35,offx:3,cols:12});assert.deepEqual(s.mapa,m);
});
test('las demás tienen las columnas y las filas que se elijan',()=>{
  for(const p of P.LISTA.filter(x=>!x.fija)){const s=con({plant:p.id,cols:21,filas:12});assert.deepEqual([s.mapa.plant,s.mapa.cols,s.mapa.filas,s.mapa.w],[p.id,21,12,0]);
    M.ponerMapa(s,'m1',{cols:40});assert.equal(s.mapa.cols,40);}
});
test('imagen, enlace y plantilla se sustituyen entre sí; sin plantilla la forma guardada es la de siempre',()=>{
  const s=con({nid:'img1',w:700,h:700});assert.ok(!('plant' in s.mapa));
  M.ponerMapa(s,'m1',{plant:'ajedrez'});assert.deepEqual([s.mapa.nid,s.mapa.plant],[null,'ajedrez']);
  M.ponerMapa(s,'m1',{url:'https://x.y/z.png',w:700,h:350});assert.deepEqual([s.mapa.url,s.mapa.cols,s.mapa.filas,'plant' in s.mapa,s.mapa.cuad],['https://x.y/z.png',10,5,false,true],'no hereda el marco del ajedrez');
  M.ponerMapa(s,'m1',{plant:'blanco',cols:9,filas:9});assert.deepEqual([s.mapa.url,s.mapa.plant,s.mapa.cols],[null,'blanco',9]);
  assert.ok(!('plant' in con({plant:'inventada'}).mapa));
});
test('guardar y volver a leer no cambia nada',()=>{
  for(const p of P.LISTA){const s=con({plant:p.id,cols:10,filas:10}),a=JSON.stringify(s);M.norm(s);assert.equal(JSON.stringify(s),a);assert.deepEqual(M.verificar(s),[]);}
});
