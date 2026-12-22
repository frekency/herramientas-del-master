// Las mediciones de áreas y las capas del tablero del combate (js/combate/areas-core.js y js/combate/capas-core.js): lógica pura, sin navegador.
// Solo cuadrícula, en metros (1 casilla = 1,5 m), con el origen en la esquina de A1.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};
new Function('window',read('js/combate/capas-core.js'))(W);
const A=new Function('window',read('js/combate/areas-core.js')+';return window.AreasTablero;')(W);
const CP=W.CapasTablero;
const R=A.rejilla(30,20);
const cerca=(a,b,t=1e-9)=>Math.abs(a-b)<=t;

test('las áreas salen de su fórmula, en metros cuadrados',()=>{
  assert.equal(A.area({tipo:'cuadrado',origen:{x:0,y:0},lado:3,anclaje:'esquina',dir:135}),9);
  assert.ok(cerca(A.area({tipo:'circulo',origen:{x:0,y:0},radio:6}),Math.PI*36));
  assert.ok(cerca(A.area({tipo:'cono',origen:{x:0,y:0},dir:90,longitud:9,angulo:90}),Math.PI*81/4));
  assert.equal(A.area({tipo:'linea',origen:{x:0,y:0},dir:90,longitud:18,grosor:1.5}),27);
  assert.equal(A.area({tipo:'triangulo',modo:'base',origen:{x:0,y:0},dir:0,base:6,altura:6}),18);
  assert.equal(A.area({tipo:'triangulo',modo:'vertices',puntos:[[0,0],[6,0],[0,6]]}),18);
});

test('el corte a casillas cuenta las que la forma cubre al menos a medias, solo dentro del tablero',()=>{
  // un cuadrado de 3 m pegado a las esquinas cubre justo 2×2 casillas
  const q=A.casillas({tipo:'cuadrado',origen:{x:3,y:3},lado:3,anclaje:'esquina',dir:135},R);
  assert.equal(q.n,4);assert.deepEqual(q.celdas.map(c=>c.i+','+c.j).sort(),['2,2','2,3','3,2','3,3']);
  // con dir 315 crece hacia arriba a la izquierda
  assert.deepEqual(A.casillas({tipo:'cuadrado',origen:{x:3,y:3},lado:3,anclaje:'esquina',dir:315},R).celdas.map(c=>c.i+','+c.j).sort(),['0,0','0,1','1,0','1,1']);
  // una línea de 18 × 1,5 m por el borde de una fila: 12 casillas
  assert.equal(A.casillas({tipo:'linea',origen:{x:0,y:.75},dir:90,longitud:18,grosor:1.5},R).n,12);
  // un círculo de radio 6 m centrado en una casilla: simétrico y cerca de su área
  const c=A.casillas({tipo:'circulo',origen:{x:15.75,y:15.75},radio:6},R);
  assert.ok(Math.abs(c.n-Math.PI*36/2.25)<=4,'casillas ≈ área / 2,25: '+c.n);
  const izq=c.celdas.filter(k=>k.i<10).length,der=c.celdas.filter(k=>k.i>10).length;assert.equal(izq,der,'simétrico a izquierda y derecha');
  // lo que se sale del tablero no cuenta
  assert.equal(A.casillas({tipo:'cuadrado',origen:{x:0,y:0},lado:3,anclaje:'esquina',dir:315},R).n,0);
  assert.equal(A.casillas({tipo:'cuadrado',origen:{x:0,y:0},lado:3,anclaje:'centro'},R).n,1);
  // sin rejilla no hay cuenta
  assert.equal(A.casillas({tipo:'circulo',origen:{x:0,y:0},radio:3},null).n,null);
});

test('la etiqueta va en metros: «Cono 9 m · 90° · N casillas»',()=>{
  assert.match(A.etiqueta({tipo:'cono',origen:{x:6,y:6},dir:90,longitud:9,angulo:90},R),/^Cono 9 m · 90° · \d+ casillas$/);
  assert.equal(A.etiqueta({tipo:'cuadrado',origen:{x:3,y:3},lado:3,anclaje:'esquina',dir:135},R),'Cuadrado 3 m de lado · 4 casillas');
  assert.equal(A.describe({tipo:'linea',origen:{x:0,y:0},dir:90,longitud:18,grosor:1.5}),'Línea 18 m × 1,5 m');
  assert.equal(A.describe({tipo:'circulo',origen:{x:0,y:0},radio:4.5}),'Círculo de radio 4,5 m');
  assert.equal(A.textoCasillas(1),'1 casilla');
  assert.ok(!/pies|hex/i.test(read('js/combate/areas-core.js')),'ni pies ni hexágonos en el núcleo');
});

test('magnético: las esquinas de la cuadrícula; el círculo, al centro de la casilla o a la esquina más cercana',()=>{
  assert.deepEqual(A.iman(R,1,2.4),{x:1.5,y:3});
  assert.deepEqual(A.puntoMagnetico('cono',R,{x:.4,y:.8}),{x:0,y:1.5});
  assert.deepEqual(A.puntoMagnetico('circulo',R,{x:1,y:2.4}),{x:.75,y:2.25},'cerca del centro: el centro');
  assert.deepEqual(A.puntoMagnetico('circulo',R,{x:1.4,y:2.9}),{x:1.5,y:3},'cerca de una esquina: la esquina');
  assert.deepEqual(A.iman(null,1.1,2.2),{x:1.1,y:2.2},'sin rejilla no se mueve');
});

test('metros y píxeles: la casilla del mapa en píxeles equivale a 1,5 m',()=>{
  assert.equal(A.aMetros(70,70),1.5);assert.equal(A.aPx(3,70),140);assert.equal(A.aMetros(35,35)*2,3);
});

test('estirar, mover y convertir conservan lo que deben; limpia deja solo los campos de su forma',()=>{
  const f={id:'a1',tipo:'cono',origen:{x:6,y:6},dir:90,longitud:9,angulo:90,color:'#27ae60',duracion:5,creada:1};
  const e=A.estira(f,6,0);assert.equal(e.dir,0);assert.equal(e.longitud,6);
  assert.deepEqual(A.mueve(f,1.5,-1.5).origen,{x:7.5,y:4.5});
  const c=A.convierte(f,'circulo',{radio:3});
  assert.deepEqual(Object.keys(c).sort(),['color','creada','dir','duracion','id','origen','radio','tipo'].sort());
  assert.equal(c.color,'#27ae60');assert.deepEqual(c.origen,{x:6,y:6});
  const t=A.convierte(f,'triangulo',{modo:'vertices'});assert.equal(t.puntos.length,3);assert.ok(!('origen' in t));
  const l=A.limpia({tipo:'cono',origen:{x:'a',y:1},dir:-90,longitud:9999,angulo:0,color:'rojo',grosor:3});
  assert.deepEqual(l,{tipo:'cono',color:A.COLOR_DEF,origen:{x:0,y:1},dir:270,longitud:A.MAX_M,angulo:1});
  assert.throws(()=>A.limpia({tipo:'hexagono'}));
});

test('las mediciones viven en la capa activa, con su duración; purga las cumplidas y se desvanecen al final',()=>{
  let t=1000;const E=A.estado({ahora:()=>t});
  assert.deepEqual(E.capas.capas().map(c=>c.nombre),['Mediciones'],'al empezar solo existe «Mediciones»');
  const fija=E.anade({tipo:'circulo',origen:{x:3,y:3},radio:3});
  const temp=E.anade({tipo:'linea',origen:{x:0,y:0},dir:90,longitud:9,grosor:1.5,duracion:5,color:'#2e86c1'});
  assert.equal(fija.color,A.COLOR_DEF);assert.equal(E.formas.length,2);
  assert.equal(E.opacidad(temp),1);t+=4800;assert.ok(E.opacidad(temp)<1&&E.opacidad(temp)>0,'se desvanece al final');
  assert.equal(E.resta(fija),Infinity);
  t+=300;assert.deepEqual(E.purga().map(f=>f.id),[temp.id]);assert.equal(E.formas.length,1);
  // cambiar la duración: cuenta desde el cambio; 0 = fija
  E.cambiaDuracion(fija.id,10);t+=9000;assert.equal(E.purga().length,0);t+=1100;assert.equal(E.purga().length,1);
  assert.equal(E.temporales(),false);
});

test('cambiar una forma no cambia su capa, su orden, su duración ni su visibilidad',()=>{
  const E=A.estado({ahora:()=>0}),C=E.capas;
  const a=E.anade({tipo:'cuadrado',origen:{x:0,y:0},lado:3,anclaje:'esquina',dir:135,duracion:30});
  const b=E.anade({tipo:'circulo',origen:{x:6,y:6},radio:3});
  C.cambia(a.id,{visible:false});
  const a2=E.cambia(a.id,{lado:6,duracion:0});
  assert.equal(a2.lado,6);assert.equal(a2.duracion,30);assert.equal(C.elemento(a.id).visible,false);
  assert.deepEqual(E.formas.map(f=>f.id),[a.id,b.id]);
  assert.equal(E.cambia('nada',{}),null);
});

test('capas: crear, renombrar, reordenar, ocultar, bloquear, mover elementos y borrar',()=>{
  const E=A.estado({ahora:()=>0}),C=E.capas;
  const m=C.activa(),f=E.anade({tipo:'circulo',origen:{x:3,y:3},radio:3});
  const c2=C.nuevaCapa('Conjuros');assert.equal(C.activa(),c2.id,'la nueva pasa a ser la activa');
  const g=E.anade({tipo:'cono',origen:{x:9,y:9},dir:0,longitud:6,angulo:90});
  assert.equal(C.elemento(g.id).capa,c2.id,'lo nuevo va a la capa activa');
  assert.equal(C.renombra(c2.id,'  Bola de fuego  '),true);assert.equal(C.capa(c2.id).nombre,'Bola de fuego');
  assert.equal(C.renombra(c2.id,'   '),false,'un nombre vacío no cambia nada');
  assert.deepEqual(C.capas().map(c=>c.id),[m,c2.id]);C.mueveCapa(c2.id,-1);assert.deepEqual(C.capas().map(c=>c.id),[c2.id,m]);
  assert.equal(C.mueveCapa(c2.id,-1),false);
  // ocultar: no se dibuja (svg vacío); el resto sí
  C.ponVisible(c2.id,false);
  const d=C.dibuja({R,u:.05});assert.equal(d.find(x=>x.capa===c2.id).svg,'');assert.match(d.find(x=>x.capa===m).svg,/mp-area/);
  C.ponBloqueada(m,true);assert.equal(C.bloqueada(m),true);
  // mover a otra capa
  assert.equal(C.mueveA(f.id,c2.id),true);assert.equal(C.cuenta(c2.id),2);assert.equal(C.cuenta(m),0);
  // borrar: no la última; una capa borrada se lleva lo suyo
  assert.equal(C.borraCapa(c2.id),true);assert.equal(E.formas.length,0);assert.equal(C.borraCapa(m),false);
  assert.throws(()=>C.ponVisible('no-existe',true));
});

test('las clases de elemento se amplían sin tocar lo que hay (árboles, prefabs, muros… previstas)',()=>{
  assert.deepEqual(CP.PREVISTAS.map(p=>p.id),['arboles','prefabs','muros','puertas','trampas']);
  const E=A.estado({ahora:()=>0}),C=E.capas;
  C.defineClase({id:'arboles',nombre:'Árboles',dibuja:els=>els.map(e=>`<circle data-id="${e.id}"/>`).join('')});
  assert.throws(()=>C.defineClase({id:'arboles',dibuja:()=>''}),/repetida/);
  assert.throws(()=>C.defineClase({id:'sin-dibujo'}));
  E.anade({tipo:'circulo',origen:{x:3,y:3},radio:3});
  C.registra(C.activa(),'arboles','roble',{x:1,y:1});
  const svg=C.dibuja({R}).map(x=>x.svg).join('');
  assert.match(svg,/mp-area/);assert.match(svg,/<circle data-id="e\d+"\/>/);
  assert.equal(E.formas.length,1,'las mediciones solo cuentan las suyas');
  assert.throws(()=>C.registra(C.activa(),'puertas','x',{}),/sin definir/);
});

test('el dibujo: casillas contadas, forma, etiqueta y asas; la elegida, a trazos',()=>{
  const f={id:'a1',tipo:'cuadrado',origen:{x:3,y:3},lado:3,anclaje:'esquina',dir:135,color:'#27ae60'};
  const s=A.svg([f],R,{u:.05,seleccion:'a1'});
  assert.match(s,/data-casillas="4"/);assert.match(s,/stroke-dasharray/);assert.match(s,/Cuadrado 3 m de lado · 4 casillas/);assert.match(s,/fill="#27ae60"/);
  assert.equal(A.svg([f],R,{opacidad:()=>0}),'','una forma ya desvanecida no se dibuja');
  assert.equal((A.svgAsas(f,.05).match(/mp-asa/g)||[]).length,2);
  assert.equal((A.svgAsas({id:'t',tipo:'triangulo',modo:'vertices',puntos:[[0,0],[3,0],[0,3]]},.05).match(/mp-asa/g)||[]).length,3);
  assert.doesNotMatch(A.svg([{...f,color:'"><script>'}],R),/<script>/,'un color raro no se cuela en el SVG');
});

test('las etiquetas: placa de papel con borde, dentro del tablero, sin pisarse y del mismo tamaño en pantalla con cualquier zoom',()=>{
  const placas=s=>[...s.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*fill="#f8f1dc"[^>]*stroke="#2a1c10"/g)].map(m=>({x:+m[1],y:+m[2],w:+m[3],h:+m[4]}));
  const choca=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
  // tres conos iguales pegados al borde de arriba a la izquierda y un círculo en la esquina de abajo a la derecha (su etiqueta se saldría)
  const cono=id=>({id,tipo:'cono',origen:{x:1.5,y:1.5},dir:90,longitud:9,angulo:90});
  const fs=[cono('a'),cono('b'),cono('c'),{id:'d',tipo:'circulo',origen:{x:43.5,y:28.5},radio:3}];
  const s=A.placas(fs,R,{u:.05}),P=placas(s);
  assert.equal(P.length,4,'una placa por forma');
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)assert.ok(!choca(P[i],P[j]),`las placas ${i} y ${j} se pisan`);
  for(const p of P)assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=45+1e-9&&p.y+p.h<=30+1e-9,'dentro del tablero de 30 × 20 casillas (45 × 30 m): '+JSON.stringify(p));
  assert.match(s,/Círculo de radio 3 m · \d+ casillas/);
  // con otros límites (la imagen es más grande que la cuadrícula), se mide contra ellos
  for(const p of placas(A.placas(fs,R,{u:.05,limites:{x:-3,y:-3,w:60,h:40}})))assert.ok(p.x>=-3&&p.y>=-3&&p.x+p.w<=57+1e-9&&p.y+p.h<=37+1e-9);
  // el tamaño va en `u` (metros por píxel de pantalla): al doble de zoom, u a la mitad y la placa, a la mitad en metros (igual en pantalla)
  const h1=placas(A.placas([cono('a')],R,{u:.05}))[0].h,h2=placas(A.placas([cono('a')],R,{u:.025}))[0].h;
  assert.ok(cerca(h1,2*h2,1e-6),h1+' / '+h2);
  // en svg() van encima de todas las formas; sin ellas con etiquetas:false (el tablero las pone aparte, para todas las capas a la vez)
  const t=A.svg(fs,R,{u:.05});assert.ok(t.lastIndexOf('mp-area-forma')<t.indexOf('mp-etq'));
  assert.doesNotMatch(A.svg(fs,R,{u:.05,etiquetas:false}),/mp-etq/);
  // placasCapas: las de las capas visibles, todas juntas; las ocultas no
  const C=CP.crear({capas:['Mediciones','Conjuros']}),E=A.estado({capas:C,ahora:()=>0}),[m,cj]=C.capas().map(c=>c.id);
  E.anade(cono('x'),{capa:m});E.anade({...cono('y'),origen:{x:3,y:1.5}},{capa:cj});
  assert.equal(placas(A.placasCapas(C,R,{u:.05})).length,2);
  C.ponVisible(cj,false);
  assert.equal(placas(A.placasCapas(C,R,{u:.05})).length,1);
});

test('las mediciones no se guardan con el combate: el mapa táctico no tiene campos para ellas',()=>{
  const MT=new Function('window',read('js/combate/mapas-tacticos-core.js')+';return window.MapasTacticos;')({});
  assert.ok(!MT.OPCIONALES.some(k=>/medic|capa|area/i.test(k)));
  assert.ok(!MT.CAMPOS.some(k=>/medic|capa|area/i.test(k)));
  assert.deepEqual(Object.keys(MT.normMapa({w:700,h:420,mediciones:[1],capas:[1]})).filter(k=>/medic|capas/.test(k)),[]);
});
