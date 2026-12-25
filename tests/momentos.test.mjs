// Combate con momentos y «Anteriormente en…»: los núcleos (js/solo-app/*-core.js) y qué deja pasar la ventana de mesa (desktop/mesa.js).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as M from '../js/solo-app/momentos-core.js';
import * as A from '../js/solo-app/anteriormente-core.js';
const {validar}=createRequire(import.meta.url)('../desktop/mesa.js');

test('momentos: el título sale de lo que va tras la coma y lo elegido se guarda completo',()=>{
  assert.deepEqual(M.partes('Strahd, señor de Barovia'),{n:'Strahd',sub:'Señor de Barovia'});
  assert.deepEqual(M.partes('Goblin 3'),{n:'Goblin 3',sub:''});
  assert.deepEqual(M.partes('Strahd, '),{n:'Strahd',sub:''});
  assert.deepEqual(M.norm(null),{critico:true,victoria:true,herido:true});
  assert.deepEqual(M.norm({critico:false,otra:1}),{critico:false,victoria:true,herido:true});
});
test('victoria: solo al terminar el combate sin enemigos en pie y con alguien vivo; nunca al deshacer',()=>{
  const a={id:'m',activo:true,final:false,enemigos:2,enPie:0,aliados:1},b={...a,activo:false,final:true};
  assert.equal(M.gana(a,b),true);
  for(const x of [{final:false},{enPie:1},{enemigos:0},{aliados:0},{id:'otro'},{activo:true}])assert.equal(M.gana(a,{...b,...x}),false,JSON.stringify(x));
  assert.equal(M.gana(null,b),false);assert.equal(M.gana({...a,activo:false},b),false);
});
test('malherida: a media vida o menos y en pie',()=>{
  assert.deepEqual([[10,20],[11,20],[0,20],[1,0]].map(([hp,maxHp])=>M.herida({hp,maxHp})),[true,false,false,false]);
});
test('la mesa admite los momentos conocidos y nada más',()=>{
  const j=validar(M.jefe('Strahd, señor de Barovia'));assert.equal(j.q,'jefe');assert.equal(j.n,'Strahd');
  assert.equal(validar({tipo:'momento',q:'otra',n:'x'}),null);
  assert.ok(!validar({tipo:'momento',q:'jefe',n:'x',src:'https://malo/x.png'}).src,'solo imágenes incrustadas');
});
test('el guion lleva lo publicado de los últimos capítulos y cabe en algo más de un minuto',()=>{
  const largo='El grupo avanzó por el camino hasta la torre sin mirar atrás. '.repeat(60),P=A.guion({campana:'Barovia',caps:[1,2,3,4,5].map(n=>({n,nombre:'C'+n,publico:largo})),imgs:[],ruta:true});
  assert.equal(P[0].k,'titulo');assert.equal(P.at(-1).k,'cierre');assert.equal(P.at(-2).k,'ruta');
  assert.ok(A.total(P)<80000,A.total(P)+' ms');
  assert.ok(P.some(p=>p.cab.startsWith('Capítulo 5'))&&!P.some(p=>p.cab.startsWith('Capítulo 2')),'como mucho, los tres últimos');
  assert.deepEqual(A.guion({campana:'x',caps:[]}),[]);
});
test('los textos salen lisos: sin Markdown, sin enlaces y sin marcas de fragmento',()=>{
  assert.deepEqual(A.parrafos('# Título\nVan a [[Villa|la villa]] con **Lía**.\n:::r1:::\n- Uno\n---'),['Van a la villa con Lía.','Uno']);
  for(const g of A.golpes('palabra '.repeat(200).trim()))assert.ok(g.length<=241);
});
test('la imagen de un texto es la del nombre más largo que aparece entero',()=>{
  const I=[{nid:'a',n:'Torre'},{nid:'b',n:'Torre Negra'},{nid:'c',n:'Ana'}];
  assert.equal(A.imagenDe('Llegan a la torre negra.',I),'b');assert.equal(A.imagenDe('Una manzana.',I),'');
});
test('el encuadre del mapa contiene la ruta y no se sale de la imagen',()=>{
  const pts=[{x:20,y:30},{x:900,y:560}],E=A.encuadre(pts,1000,600);
  assert.ok(E.x>=0&&E.y>=0&&E.x+E.w<=1000.01&&E.y+E.h<=600.01);assert.ok(Math.abs(E.w/E.h-16/9)<.01);
});
test('la capa «relato» llega validada a la mesa',()=>{
  const c=validar({tipo:'escena',capas:[{tipo:'relato',id:'relato',x:0,y:0,w:100,h:100,visible:true,cab:'Capítulo 1',t:'Hola',src:'https://malo/x.png',pts:[[10,20,'Villa'],['x',1,'mal']]}]}).capas[0];
  assert.equal(c.t,'Hola');assert.ok(!c.src);assert.ok(c.pts.every(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])));
});
