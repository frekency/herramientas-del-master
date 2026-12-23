// La cuadrícula que un mapa ya trae dibujada (js/mapas/cuadricula-core.js): encontrarla en los píxeles, no inventarla, y encajar el cuadro que marca el máster. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};new Function('window',read('js/mapas/cuadricula-core.js'))(W);const C=W.CuadDibujo;
const azar=()=>{let z=7;return ()=>(z=(z*16807)%2147483647)/2147483647;};
// un mapa de mentira: manchas, ruido y las líneas de `L`: [paso, dónde empieza en x, en y, cuánto aclara u oscurece, grosor]
function mapa(w,h,...L){
  const R=azar(),d=new Uint8Array(w*h),B=Array.from({length:20},()=>[R()*w,R()*h,40+R()*120,R()*90-45]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=130+R()*16-8;for(const [a,b,r,q] of B)if((x-a)**2+(y-b)**2<r*r)v+=q;
    for(const [p,ox,oy,f,g] of L)if(((x-ox)%p+p)%p<g||((y-oy)%p+p)%p<g)v+=f;d[y*w+x]=Math.max(0,Math.min(255,v));}
  return d;
}
const cerca=(r,p,ox,oy,t='')=>{assert.ok(r,'la encuentra '+t);assert.ok(Math.abs(r.casilla-p)<.2,`${t} casilla ${r.casilla}, no ${p}`);for(const [a,b] of [[r.offx,ox],[r.offy,oy]])assert.ok(Math.abs(a-b)<2.1,`${t} empieza en ${a}, no en ${b}`);};

test('encuentra la cuadrícula del dibujo: oscura o clara, fina o gruesa, y con casillas que no son enteras',()=>{
  cerca(C.detecta(mapa(900,700,[60,13,40,-40,2]),900,700),60,13,40,'oscura');
  cerca(C.detecta(mapa(800,1000,[47.3,5,11,30,1]),800,1000),47.3,5,11,'clara y con decimales');
  cerca(C.detecta(mapa(900,700,[60,0,0,-25,2]),900,700),60,0,0,'a ras del borde');
});
test('un cuadro del dibujo es una casilla: ni la mitad ni el doble, aunque el suelo tenga losas de media casilla',()=>{
  cerca(C.detecta(mapa(1400,1000,[35,0,0,-30,1],[70,0,0,70,1]),1400,1000),70,0,0,'sobre losas');
});
test('donde no hay cuadrícula no se inventa ninguna',()=>{
  assert.equal(C.detecta(mapa(900,700),900,700),null);
  assert.equal(C.detecta(new Uint8Array(900*700).fill(120),900,700),null,'liso');
  assert.equal(C.detecta(mapa(100,90,[20,0,0,-40,1]),100,90),null,'demasiado pequeña');
});
test('el cuadro marcado a pulso se ajusta a las líneas de al lado; sin líneas, vale como se marcó',()=>{
  const r=C.encaja(mapa(900,700,[60,13,40,-40,2]),900,700,{casilla:63,x:13+60*4+4,y:40+60*3-4});cerca(r,60,13,40);assert.equal(r.segura,true);
  assert.deepEqual(C.encaja(new Uint8Array(900*700).fill(120),900,700,{casilla:50,x:120,y:-10}),{casilla:50,offx:20,offy:40,segura:false});
});
test('los grises salen de los píxeles del lienzo',()=>{assert.deepEqual([...C.gris(new Uint8ClampedArray([255,255,255,255,0,0,0,255]),2,1)],[255,0]);});
