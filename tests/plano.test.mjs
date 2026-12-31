// El plano de un mapa táctico (js/combate/plano-core.js): paredes, puertas, ventanas, luces y objetos; qué dejan ver y cruzar, y qué parte llega a los jugadores. Lógica pura, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};
new Function('window',read('js/combate/objetos-pintado-core.js'))(W);new Function('window',read('js/combate/objetos-mapa-core.js'))(W);
new Function('window',read('js/combate/mapa-vivo-core.js'))(W);new Function('window',read('js/combate/plano-core.js'))(W);globalThis.Plano=W.Plano;   // en la página, los núcleos se ven entre sí por window
new Function('window',read('js/combate/niebla-core.js'))(W);globalThis.Niebla=W.Niebla;
new Function('window',read('js/combate/mapas-tacticos-core.js'))(W);
new Function('window',read('js/notas/notas-core.js'))(W);
const P=W.Plano,M=W.MapasTacticos,N=W.Niebla;
// dos salas de 5 × 5 pegadas y, en la pared de en medio, a la altura de la fila 2, un hueco del tipo que toque
const plano=x=>JSON.parse(JSON.stringify(x));   // lo que viene del contexto de la página, comparable con lo de aquí
const casa=(e=0,tipo='p')=>P.pon(P.habitacion(P.habitacion(P.vacio(),0,0,5,5),5,0,5,5),[tipo,5,2,5,3,e]);
const en=(x,y)=>y*10+x,niv=p=>P.niveles(p,10,5),puerta=p=>p.m.findIndex(s=>s[0]!=='m');
const ve=(p,o={},n=niv(p))=>P.vista(p,10,5,{x:2,y:2,...o},n),va=(p,o={})=>P.distancias(p,10,5,{x:2,y:2,...o}).d;

test('puertas, puertas secretas y ventanas: qué dejan ver y qué dejan cruzar',()=>{
  for(const [tipo,e,cruza,mira] of [['p',0,0,0],['p',1,1,1],['p',2,0,0],['s',0,0,0],['s',1,1,1],['v',0,0,1],['v',1,1,1],['v',2,0,0]]){
    const p=casa(e,tipo);
    assert.equal(!!ve(p)[en(7,2)],!!mira,`${tipo}${e}: ver`);assert.equal(va(p)[en(7,2)]>=0,!!cruza,`${tipo}${e}: cruzar`);}
});
test('el camino rodea por la puerta, no corta esquinas y una criatura grande no cabe por un hueco de una casilla',()=>{
  const c=P.camino(P.distancias(casa(1),10,5,{x:0,y:0}),10,7,0);
  assert.ok(c.some(q=>q.x===5&&q.y===2),'pasa por la puerta');assert.equal(c.length,7);
  assert.equal(P.camino(P.distancias(casa(0),10,5,{x:0,y:0}),10,7,0),null);
  const esquina=P.pon(P.pon(P.vacio(),['m',1,0,1,1]),['m',0,1,1,1]);
  assert.equal(P.distancias(esquina,3,3,{x:0,y:0}).d[4],-1);
  assert.equal(va(casa(1),{x:1,y:1,tam:2})[en(6,1)],-1);
});
test('la luz: a oscuras no se ve sin visión en la oscuridad, la antorcha alumbra y las paredes la paran',()=>{
  const oscura={...casa(1),amb:0};
  assert.equal(ve(oscura)[en(3,2)],0);assert.ok(ve(oscura,{osc:12})[en(3,2)]);assert.equal(ve(oscura,{osc:2})[en(9,2)],0,'más allá de su alcance');
  assert.equal(ve({...casa(0),amb:0},{osc:12})[en(7,2)],0,'la visión en la oscuridad no atraviesa puertas');
  const con=e=>P.ponLuz({...casa(e),amb:0},{x:2.5,y:2.5,k:'antorcha'});
  assert.equal(niv(con(0))[en(2,2)],2);assert.equal(niv(con(0))[en(7,2)],0);assert.ok(niv(con(1))[en(7,2)]>0,'con la puerta abierta, pasa');
  assert.equal(niv(P.cambiaLuz(con(0),0,{off:true}))[en(2,2)],0,'apagada');
});
test('cada habitación puede tener su luz',()=>{
  const p=P.cambiaZona(casa(1),0,{luz:0,n:'Cripta'}),n=niv(p);
  assert.equal(p.z[0].n,'Cripta');assert.deepEqual([n[en(0,0)],n[en(7,0)]],[0,2]);
});
test('objetos: los macizos tapan la vista y el paso; se ponen y se quitan, y los desconocidos no entran',()=>{
  const c=P.ponCosa(P.vacio(),{k:'columna',x:4.5,y:2.5,t:1}),m=P.ponCosa(P.vacio(),{k:'mesa',x:4.5,y:2.5,t:1});
  assert.equal(va(c)[en(4,2)],-1);assert.equal(ve(c)[en(7,2)],0);assert.ok(va(m)[en(4,2)]>0,'una mesa no corta el paso');
  assert.equal(P.cosaEn(c,4.5,2.5),0);assert.equal(P.quitaCosa(c,0).e,undefined);
  assert.equal(P.ponCosa(P.vacio(),{k:'dragon',x:1,y:1}).e,undefined);
});
test('objetos: cada uno puede cortar el paso, la vista, las dos cosas o nada',()=>{
  const con=(k,b)=>P.configura(P.ponCosa(P.vacio(),{k,x:4.5,y:2.5,t:1}),0,{b}),mira=p=>[va(p)[en(4,2)]<0,!ve(p)[en(7,2)]];
  assert.deepEqual([0,1,2,3].map(b=>mira(con('mesa',b))),[[false,false],[true,false],[false,true],[true,true]]);assert.deepEqual(mira(con('columna',0)),[false,false]);
  assert.equal(con('columna',3).e[0].b,undefined,'lo de su clase no se guarda');assert.equal(con('columna',0).e[0].b,0);assert.equal(P.norm({...P.vacio(),e:[{k:'mesa',x:1,y:1,b:9,so:{s:'http://x.y/a.mp3'}}]}).e[0].b,undefined);
  const O=W.ObjetosMapa,u='https://x.y/roca.png',k=O.idDe(u),o=O.propioOk({id:k,n:'Roca',g:'Exterior',t:2,u,b:3,lz:'vela',so:{s:'agua',v:500,r:3}});assert.deepEqual(plano([o.b,o.lz,o.so]),[3,'vela',{s:'agua',v:100,r:3}]);
  const p=P.norm({...P.vacio(),im:{[k]:{n:'Roca',g:'Exterior',t:2,u}},e:[{k,x:5,y:2,t:2,b:1}]}),d=va(p,{x:0,y:2});assert.deepEqual([d[en(4,1)],d[en(5,2)]],[-1,-1],'una imagen de internet ocupa su hueco entero');assert.ok(d[en(7,2)]>0);
});
test('objetos: cualquiera puede dar luz; es suya, no se queda encerrada y se quita sin quitarlo',()=>{
  let p=P.configura(P.ponCosa({...P.vacio(),amb:0},{k:'columna',x:4.5,y:2.5,t:1}),0,{luz:'antorcha'});
  assert.equal(P.luzDe(p,p.e[0]),0);assert.equal(P.fuegoDe(p,p.l[0]),0);assert.equal(niv(p)[en(7,2)],2,'una columna que brilla alumbra a su alrededor');
  assert.ok(P.poligono(p,10,5,{x:4.5,y:2.5,r:4,luz:true}).some(([x])=>x>7));
  p=P.configura(p,0,{luz:'vela'});assert.deepEqual([p.l.length,p.l[0].k],[1,'vela']);assert.equal(P.quitaTipo(p,'Luces','vela').e.length,1);
  p=P.configura(p,0,{luz:''});assert.equal(p.l.length,0);assert.equal(p.e[0].lz,undefined);
  const h=P.ponLuz(P.ponCosa(P.vacio(),{k:'mesa',x:1.5,y:1.5}),{x:1.5,y:1.5,k:'antorcha'});assert.equal(P.luzDe(h,h.e[0]),-1,'una luz puesta sobre una mesa no es de la mesa');
});
test('objetos: el sonido baja con la distancia, no se repite y un fuego apagado calla',()=>{
  let p=P.vacio();for(const x of [2.5,8.5])p=P.ponCosa(p,{k:'hoguera',x,y:2.5,so:{s:'fuego',v:50,r:4}});const v=o=>(P.suenan(p,o)[0]||{}).v;
  assert.equal(P.suenan(p,[]).length,1);assert.equal(v([]),.5);assert.equal(v([[2.5,2.5]]),.5);assert.equal(v([[2.5,5.5]]),.25);assert.equal(v([[30,30]]),undefined);
  p=P.cambiaLuz(P.configura(P.quitaCosa(p,1),0,{luz:'hoguera'}),0,{off:true});assert.equal(v([]),undefined);
});
test('objetos: lo que hacen se conserva en la partida al corregir el mapa, salvo que se cambie a propósito',()=>{
  const a=P.ponCosa(P.vacio(),{k:'mesa',x:3.5,y:2.5}),vivo=P.configura(a,0,{b:1,so:{s:'agua'}});
  assert.equal(P.fusiona({...a,amb:1},vivo,a).e[0].b,1);assert.equal(P.fusiona({...a,amb:1},vivo,a).e[0].so.s,'agua');assert.equal(P.fusiona(P.configura(a,0,{b:2}),vivo,a).e[0].b,2);
});
test('objetos: todos tienen dibujo en los tres estilos, siempre el mismo, y están en el encargo para la IA de imágenes',()=>{
  const O=W.ObjetosMapa,doc=read('iconos-para-ia.md');assert.equal(new Set(O.LISTA.map(e=>e.id)).size,O.LISTA.length);
  for(const e of O.LISTA){assert.ok(O.GRUPOS.includes(e.g),e.id);if(P.conTexto(e.id))continue;
    for(const {id} of O.ESTILOS){const d=O.dibujo(e.id,id);assert.match(d,id==='pintado'?/^<g class="(so|f)"/:/^<path/,e.id);assert.doesNotMatch(d,/NaN|undefined/,e.id);}
    assert.ok(W.ObjetosPintado[e.id],e.id+' falta en objetos-pintado-core.js: node tools/objetos-pintados.mjs');assert.doesNotMatch(O.dibujo(e.id,'pintado'),/url\(| id=/,e.id);
    assert.ok(doc.includes('| `'+e.id+'` | '+e.n+' |'),e.id+' falta en iconos-para-ia.md');}
  const p=P.ponCosa(P.ponCosa(P.vacio(),{k:'mesa',x:1,y:1}),{k:'mesa',x:3,y:3});
  assert.equal(P.svgCosas(p).match(/<g id=/g).length,1,'el dibujo repetido va una vez');assert.match(P.svgCosas(p),/#ob-tinta-mesa/);assert.match(P.svgCosas(P.norm({...p,est:'color'})),/#ob-color-mesa/);assert.match(P.svgCosas(P.norm({...p,est:'pintado'})),/#ob-pintado-mesa/);
  assert.doesNotMatch(O.dibujo('hoguera','pintado','-o'),/class="o"/);assert.match(O.dibujo('arbol','pintado','+so'),/^<g class="so">/);assert.equal(O.dibujo('arbol','pintado','+l,k'),'');
  assert.match(P.svgMesa(casa(0)),/pl-tinta/);assert.doesNotMatch(P.svgMesa({...casa(0),est:'color'}),/pl-tinta/);
});
test('a los jugadores no les llega una puerta secreta cerrada, una trampa del máster ni lo que tapa la niebla',()=>{
  const f=(p,v)=>P.publico(p,v).map(s=>s[0]);
  assert.ok(!f(casa(0,'s')).some(t=>t!=='m'),'cerrada es una pared más');assert.ok(f(casa(1,'s')).includes('p'),'abierta, una puerta');
  assert.ok(!f(casa(0),x=>x>7).includes('p'));assert.ok(f(casa(0),x=>x<5).includes('p'));
  const c=P.ponCosa(P.ponCosa(P.vacio(),{k:'mesa',x:3,y:3,t:2}),{k:'trampa',x:1.5,y:1.5,oc:true});
  assert.match(P.svgCosas(c,{todos:true}),/translate\(1\.5 1\.5\)/);assert.doesNotMatch(P.svgCosas(c),/translate\(1\.5 1\.5\)/);assert.match(P.svgCosas(c),/translate\(3 3\)/);
});
test('el plano se sanea, y sanearlo otra vez no lo cambia',()=>{
  assert.equal(P.norm(null),null);
  const p=P.norm({m:[['m',0,0,3,0],['x',0,0,1,0],['m',1,1,1,1],['p',0,0,1,0,9],'no'],z:[{x:1,y:1,w:2,h:2,n:'a\u0000b',luz:7}],l:[{x:1,y:1,k:'sol'},{x:1,y:1,k:'antorcha'}],amb:8});
  assert.deepEqual(p,{m:[['m',0,0,3,0],['p',0,0,1,0,2]],z:[{n:'a b',x:1,y:1,w:2,h:2,luz:''}],l:[{x:1,y:1,k:'antorcha'}],amb:2});
  assert.deepEqual(P.norm(p),p);
});
test('vídeos: el fondo y los efectos de todo el mapa se sanean, cuentan como plano y no salen con el mapa parado',()=>{
  const v='https://x.y/mapa.mp4',l='https://x.y/lluvia.webm',p=P.norm({vid:{u:v,otro:1},enc:[{u:l,n:'Lluvia',o:70,m:'pantalla'},{u:'a:niebla baja.webm',b:true},{u:'http://x.y/a.gif',n:'no'},{u:'a:../fuera.gif'},{u:'https://x.y/sin-terminacion',v:1,n:'S',o:100,m:'otra'}]});
  assert.deepEqual(plano(p.vid),{u:v});assert.deepEqual(plano(p.enc),[{u:l,n:'Lluvia',o:70,m:'pantalla'},{u:'a:niebla baja.webm',n:'Efecto',b:true},{u:'https://x.y/sin-terminacion',v:1,n:'S'}]);
  assert.deepEqual(P.norm(p),p);assert.ok(P.hay(P.norm({vid:{u:v}}))&&P.hay(P.norm({enc:[{u:l}]})));assert.ok(!('vid' in P.norm({vid:{u:'javascript:alert(1)'}})));
  assert.equal(P.norm({enc:Array(20).fill({u:l})}).enc.length,P.MAX.enc);
  const m=plano(P.medios(p,{W:10,H:5}));assert.deepEqual([m.fondo.length,m.medio.length,m.sobre.length],[1,1,2]);assert.deepEqual(m.sobre[0],{src:l,v:1,x:0,y:0,w:100,h:100,o:.7,m:'pantalla',f:'cover'});
  const n=P.medios(p,{W:10,H:5,tapa:true});assert.deepEqual([n.medio.length,n.sobre.length],[3,0]);   // con niebla, todos por debajo de ella
  assert.equal(P.medios(P.norm({...p,quieto:true}),{W:10,H:5}),null);assert.equal(P.medios(P.vacio(),{W:10,H:5}),null);
});
test('vídeos: un objeto que es un vídeo lo pone MapaVideo en su sitio, y los ocultos no llegan a los jugadores',()=>{
  const u='https://x.y/hoguera.webm',id=W.ObjetosMapa.idDe(u),p=P.norm({im:{[id]:{n:'Hoguera',g:'Muebles',t:2,u}},e:[{k:id,x:5,y:2,t:2,g:90},{k:id,x:1,y:1,t:1,oc:true}]});
  const m=plano(P.medios(p,{W:10,H:5}));assert.deepEqual(m.medio,[{src:u,v:1,x:40,y:20,w:20,h:40,g:90,f:'contain',rep:1}]);assert.equal(P.medios(p,{W:10,H:5,todos:true}).medio.length,2);
  assert.deepEqual(plano(P.imagenes(p)),[]);assert.doesNotMatch(P.svgCosas(p,{todos:true,medios:true}),/<image/);assert.match(P.svgCosas(p,{todos:true,medios:true}),/data-ob="0"/);
});
test('borrar quita una casilla de pared; al cambiar la cuadrícula, las paredes siguen sobre el dibujo',()=>{
  assert.deepEqual(P.borraEn(P.pon(P.vacio(),['m',0,0,6,0]),2.5,0).m,[['m',0,0,2,0],['m',3,0,6,0]]);
  const a={casilla:50,offx:0,offy:0},b={casilla:25,offx:25,offy:0},p=P.reescala(casa(0),a,b);
  assert.deepEqual(p.m[0],['m',-1,0,-1,10]);assert.deepEqual(P.reescala(p,b,a).m,casa(0).m);
});
test('corregir un mapa en juego respeta las puertas abiertas en la partida, salvo que se cambien a propósito',()=>{
  const antes=casa(0),vivo=casa(1),e=p=>p.m[puerta(p)][5];
  assert.equal(e(P.fusiona(P.pon(antes,['m',2,1,3,1]),vivo,antes)),1);
  assert.equal(e(P.fusiona(P.cambia(antes,puerta(antes),{e:2}),vivo,antes)),2);
});
test('capas: salen de lo que hay, por clases y tipos, con los ocultos contados',()=>{
  assert.equal(P.capas(P.vacio()).length,0);
  let p=casa(0);for(const e of [{k:'trampa',x:1,y:1,oc:true},{k:'mesa',x:3,y:3},{k:'silla',x:2,y:3},{k:'silla',x:4,y:3}])p=P.ponCosa(p,e);p=P.ponLuz(p,{x:2,y:2,k:'antorcha'});
  const c=P.capas(p);assert.deepEqual(plano(c.filter(x=>x.ob).map(x=>[x.id,x.n,x.oc])),[['Muebles',3,0],['Trampas y armas',1,1]]);
  assert.deepEqual(c.map(x=>x.id),P.CAPAS.filter(x=>c.some(y=>y.id===x)),'siempre en el mismo orden');
  assert.deepEqual(plano(c.find(x=>x.id==='Muebles').tipos.map(t=>[t.k,t.L])),[['mesa',[1]],['silla',[2,3]]]);
  const o=P.ocultaCosas(p,e=>e.k==='silla',true);assert.deepEqual(plano(o.e.map(e=>!!e.oc)),[true,false,true,true]);
  assert.equal(P.borraEn(p,3,3,.3,k=>k!=='Muebles'),p,'lo que no se puede tocar no se borra');assert.equal(P.borraEn(p,3,3,.3).e.length,3);
});
test('quitar desde las capas: uno o todos los de un tipo; el fuego con su luz, la puerta deja pared',()=>{
  let p=casa(0);for(const e of [{k:'marca',x:1.5,y:1.5},{k:'marca',x:3.5,y:3.5},{k:'brasero',x:7.5,y:2.5}])p=P.ponCosa(p,e);p=P.ponLuz(p,{x:7.5,y:2.5,k:'antorcha'});
  assert.deepEqual(plano(P.quitaTipo(p,'Señales','marca',0).e.map(e=>[e.k,e.x])),[['marca',3.5],['brasero',7.5]]);assert.deepEqual(plano(P.quitaTipo(p,'Señales','marca').e.map(e=>e.k)),['brasero']);
  const f=P.quitaTipo(p,'Magia y culto','brasero');assert.equal(f.l.length,0);assert.equal(f.e.length,2);const l=P.quitaTipo(p,'Luces','antorcha');assert.equal(l.l.length,0);assert.equal(l.e.length,2);
  assert.equal(P.quitaTipo(p,'Magia y culto','brasero',-1,c=>c!=='Luces').l.length,1,'una capa bloqueada no se toca');
  const q=P.quitaTipo(p,'Puertas','p');assert.equal(puerta(q),-1);assert.ok(q.m.length);assert.equal(P.quitaTipo(p,'Paredes','m').m.filter(s=>s[0]==='m').length,0);
  assert.equal(P.quitaTipo(p,'Muebles','mesa'),p);assert.equal(P.quitaTipo(p,'Señales','marca',2),p,'un índice de otro tipo no quita nada');
});
test('una letra o un número: corto, se dibuja en su círculo y no va en la leyenda ni al lienzo',()=>{
  const p=P.ponCosa(P.vacio(),{k:'letra',x:1.5,y:1.5,n:' 12bis '});assert.equal(p.e[0].n,'12b');assert.equal(P.ponCosa(P.vacio(),{k:'letra',x:1,y:1,n:' '}).e,undefined);
  assert.match(P.svgCosas(p),/pl-le.*>12b</);assert.match(P.svgCosas(P.ponCosa(P.vacio(),{k:'letra',x:1,y:1,n:'<'})),/&lt;/);assert.equal(P.leyenda(p).length,0);assert.deepEqual(P.norm(p),p);
  assert.match(P.svgMesa(P.ponCosa(p,{k:'hoguera',x:5,y:5})),/pl-le/,'con algo en movimiento sigue en la imagen de la mesa');
});
test('la leyenda de los jugadores no nombra lo oculto, lo que tapa la niebla ni una puerta secreta',()=>{
  let p=casa(0);for(const e of [{k:'trampa',x:1.5,y:1.5,oc:true},{k:'mesa',x:3.5,y:3.5},{k:'altar',x:8.5,y:3.5},{k:'texto',x:2,y:2,n:'Aquí'}])p=P.ponCosa(p,e);p=P.pon(p,['s',2,0,3,0,0]);
  const n=v=>plano(P.leyenda(p,{visto:v}).map(x=>x.n));
  assert.deepEqual(n(),['Altar','Mesa','Puerta']);assert.ok(!n((x)=>x<5).includes('Altar'));
  assert.ok(!/Trampa|secreta/.test(P.svgLeyenda(p).svg));assert.equal(P.svgLeyenda(casa(0)),null,'sin objetos no hace falta');
  assert.deepEqual(plano(P.leyenda(p,{todos:true}).filter(x=>x.oc||x.k==='s').map(x=>x.n)),['Puerta secreta','Trampa'],'la del máster, sí');
  assert.ok(P.leyendaEn(p,0,0,10,5));
  const ne=P.norm({...p,ley:'ne'}),yo=P.ponLeyenda(ne,'yo',false),nadie=P.ponLeyenda(yo,'mesa',false);assert.equal(P.leyendaEn(yo,0,0,10,5),'');assert.ok(P.svgLeyenda(yo),'quitarla de mi mapa no la quita de la mesa');
  assert.equal(P.svgLeyenda(nadie),null);assert.ok(P.leyendaEn(P.ponLeyenda(nadie,'yo',true),0,0,10,5));assert.deepEqual(plano(P.ponLeyenda(P.ponLeyenda(nadie,'yo',true),'mesa',true)),plano(ne),'al volver, en su esquina');
  assert.equal(P.fusiona(ne,nadie,ne).leyno,'todos','lo ocultado en la partida se queda');assert.ok(!('ley' in P.norm({...p,ley:'se'})));
  p=P.ocultaCosas(p,e=>e.k==='trampa',false);assert.ok(n().includes('Trampa'),'al descubrirla, sí');
  assert.ok(!P.svgMesa(P.ocultaCosas(p,()=>true,true)).includes('pl-o'),'en la mesa no queda ni la marca de oculto');
});
test('corregir un mapa en juego no vuelve a tapar una trampa descubierta, salvo a propósito',()=>{
  const antes=P.ponCosa(casa(0),{k:'trampa',x:1.5,y:1.5,oc:true}),vivo=P.cambiaCosa(antes,0,{oc:false}),oc=p=>!!p.e[0].oc;
  assert.equal(oc(P.fusiona(P.ponLuz(antes,{x:2,y:2,k:'vela'}),vivo,antes)),false);
  assert.equal(oc(P.fusiona(antes,vivo,vivo)),true,'ocultada otra vez en «Mapas»');
});
test('paredes traspasables y bajas: qué dejan ver y cruzar, y cómo se guardan',()=>{
  for(const [e,cruza,mira] of [[0,0,0],[1,1,0],[2,0,1]]){const p=P.pon(casa(0),['m',5,0,5,5,e]);
    assert.equal(!!ve(p)[en(7,1)],!!mira,`${e}: ver`);assert.equal(va(p)[en(7,1)]>=0,!!cruza,`${e}: cruzar`);assert.equal(niv({...P.ponLuz(p,{x:2.5,y:1.5,k:'antorcha'}),amb:0})[en(6,1)]>0,!!mira,`${e}: luz`);}
  assert.deepEqual(P.pon(P.vacio(),['m',0,0,3,0,0]).m,[['m',0,0,3,0]],'la normal, como siempre');assert.deepEqual(P.norm({m:[['m',3,0,0,0,2]]}).m,[['m',0,0,3,0,2]]);
  let p=P.pon(P.pon(P.vacio(),['m',0,0,3,0]),['m',3,0,6,0,2]);assert.equal(p.m.length,2,'las de distinto estado no se unen');
  p=P.pon(p,['m',5,0,8,0,2]);assert.deepEqual(p.m,[['m',0,0,3,0],['m',3,0,8,0,2]],'las del mismo, sí');
  p=P.pon(p,['m',2,0,4,0,1]);assert.deepEqual(p.m.map(s=>[s[1],s[3],s[5]||0]).sort((a,b)=>a[0]-b[0]),[[0,2,0],[2,4,1],[4,8,2]],'la nueva ocupa el sitio');
  assert.equal(P.cambia(p,0,{e:2}).m[0][5],2);assert.equal(P.cambia(P.cambia(p,0,{e:2}),0,{e:0}).m[0].length,5);
  assert.deepEqual(P.capas(p)[0].tipos.map(t=>t.n).sort(),['Pared','Pared baja','Pared traspasable']);
  assert.equal(new Set([0,1,2].map(e=>P.svg([['m',0,0,3,0,e]]))).size,3);assert.deepEqual(plano(P.publico(p)).map(s=>s[5]||0).sort(),[0,0,2],'en la mesa, la traspasable es una pared más');
  assert.deepEqual(P.corta(p,['m',5,0,6,0]).m.filter(s=>s[5]===2).length,2);
});
test('al quitar una puerta queda la pared que tiene a los lados',()=>{
  const p=P.pon(P.pon(P.vacio(),['m',0,0,6,0,2]),['p',2,0,3,0,0]);assert.deepEqual(P.tapia(p,puerta(p)).m,[['m',0,0,6,0,2]]);
  const q=P.pon(P.vacio(),['p',2,0,3,0,0]);assert.deepEqual(P.tapia(q,0).m,[['m',2,0,3,0]]);
});
test('trazos a mano: se simplifican, se cierran, respetan las puertas y no dejan rendijas; los vértices se mueven juntos',()=>{
  const c=Array.from({length:200},(_,i)=>[10+6*Math.cos(i/200*Math.PI*2),10+4*Math.sin(i/200*Math.PI*2)]),t=P.trazo(P.vacio(),c,{cierra:true,tol:.1});
  assert.ok(t.m.length>8&&t.m.length<60,String(t.m.length));assert.ok(P.vertices(t).every(v=>v.n===2),'cerrado: cada vértice une dos tramos');
  const n=P.niveles(t,20,20),v=P.vista(t,20,20,{x:10,y:10},n);assert.equal(v[1*20+1]+v[19],0,'desde dentro no se ve fuera');assert.ok(v[10*20+13]);
  assert.deepEqual(P.norm(t),t);assert.equal(P.trazo(P.vacio(),[[1,1]]).m.length,0);assert.equal(P.trazo(P.vacio(),[[0,0],[2,1],[4,0]],{e:1}).m[1][5],1);
  const d=P.trazo(P.pon(P.vacio(),['p',2,0,3,0,0]),[[0,0],[5,0],[5,3]]);assert.deepEqual(d.m.map(s=>s[0]).sort(),['m','m','m','p']);
  const a=P.borraEn(P.trazo(P.vacio(),[[0,0],[2,1],[4,0]]),1,.5);assert.deepEqual(a.m,[['m',2,1,4,0]],'borrar quita solo ese tramo');
  const w=P.pon(P.vacio(),['m',0,0,4,0,2]),x=P.parteEn(w,0,1,.2);assert.deepEqual(x.m,[['m',0,0,1,0,2],['m',1,0,4,0,2]]);assert.equal(P.parteEn(w,0,0,0),w,'en la punta no se parte');
  assert.deepEqual(P.mueveVertice(x,1,0,1,2).m,[['m',0,0,1,2,2],['m',1,2,4,0,2]]);assert.equal(P.mueveVertice(x,7,7,1,1),x);assert.deepEqual(plano(P.vertices(x)),[{x:0,y:0,n:1},{x:1,y:0,n:2},{x:4,y:0,n:1}]);
});
test('una habitación cerrada: no se ve el interior desde fuera; por la ventana, solo de cerca; la luz, siempre',()=>{
  const f=(p,x,y,o)=>P.vista(p,20,9,{x,y,...o},P.niveles(p,20,9)),c=P.habitacion(P.vacio(),10,2,5,5),dentro=(p,x,y)=>{const v=f(p,x,y);let n=0;for(let j=2;j<7;j++)for(let i=10;i<15;i++)n+=v[j*20+i];return n;};
  assert.equal(dentro(c,9,4),0);assert.ok(dentro(P.pon(c,['p',10,4,10,5,1]),7,4)>4,'con la puerta abierta, sí');assert.equal(dentro(P.pon(c,['p',10,4,10,5,0]),9,4),0);
  const v=P.pon(c,['v',10,4,10,5,0]);assert.ok(dentro(v,9,4)>4);assert.ok(dentro(v,7,4)>0,'a tres casillas');assert.equal(dentro(v,6,4),0,'a cuatro, no');
  assert.ok(dentro({...v,vent:0},2,4)>0,'sin tope');assert.equal(dentro({...v,vent:1},8,4),0);assert.equal(dentro(P.cambia(v,puerta(v),{e:2}),9,4),0,'con los postigos');
  assert.ok(P.niveles({...P.ponLuz(v,{x:5.5,y:4.5,k:'dia'}),amb:0},20,9)[4*20+11]>0);
  assert.deepEqual([P.norm({vent:3}).vent,P.norm({vent:'x'}).vent,P.norm({vent:0}).vent,P.norm({cono:180}).cono,P.norm({cono:999}).cono],[undefined,undefined,0,undefined,360]);
});
test('el cono de visión: se ve hacia donde se mira; la visión ciega no mira a ningún lado',()=>{
  const p=P.vacio(),n=P.niveles(p,11,11),f=o=>{const v=P.vista(p,11,11,{x:5,y:5,...o},n);return (x,y)=>v[y*11+x];};
  let v=f({dir:0});assert.ok(v(5,1)&&v(1,5)&&v(5,5));assert.ok(!v(5,6)&&!v(5,9));
  v=f({dir:90,ang:60});assert.ok(v(9,5)&&!v(5,1)&&!v(1,5)&&!v(6,1));v=f({dir:90,ang:60,ciega:2});assert.ok(v(3,5)&&!v(2,5));
  assert.ok(f({})(5,9)&&f({dir:0,ang:360})(5,9));v=f({alc:2,ciega:3});assert.ok(v(5,8)&&!v(5,9));assert.ok(!f({alc:0})(5,4),'sin ojos');
});
test('luces: radios propios, color y cono; se conservan al sanear y vuelven a los suyos al cambiar de fuente',()=>{
  const l=o=>P.norm({l:[{x:5.5,y:5.5,k:'antorcha',...o}]}).l[0];
  assert.deepEqual(l({b:4,p:4,a:360,g:0,c:'rojo'}),{x:5.5,y:5.5,k:'antorcha'});assert.deepEqual(l({b:2,p:null,a:90,g:-90,c:'#FF00aa'}),{x:5.5,y:5.5,k:'antorcha',b:2,a:90,g:270,c:'#ff00aa'});
  assert.deepEqual(plano(P.radios(l({k:'sorda'}))),{b:12,p:12,a:60});assert.deepEqual(plano(P.radios(l({b:2}))),{b:2,p:4,a:360});
  const p=P.cambiaLuz(P.ponLuz(P.vacio(),l({b:9})),0,{k:'vela'});assert.deepEqual(p.l[0],{x:5.5,y:5.5,k:'vela'});
  const n=P.niveles({...P.ponLuz(P.vacio(),{x:5.5,y:5.5,k:'sorda',g:180}),amb:0},11,11);assert.ok(n[9*11+5]===2&&n[5*11+5]===2);assert.equal(n[1*11+5]+n[5*11+9],0);
});
test('el polígono de visión sale de las paredes, el alcance y el cono, sin escalones',()=>{
  const area=Q=>Math.abs(Q.reduce((s,[x,y],i)=>{const [a,b]=Q[(i+1)%Q.length];return s+x*b-a*y;},0)/2);
  assert.ok(Math.abs(area(P.poligono(casa(0),10,5,{x:2.5,y:2.5}))-25)<.05,'una sala cerrada, justo la sala');
  const g=P.poligono(P.vacio(),20,20,{x:10,y:10,r:4});assert.ok(Math.abs(area(g)-Math.PI*16)<.3);assert.ok(Math.abs(area(P.poligono(P.vacio(),20,20,{x:10,y:10}))-400)<.1,'se recorta al tablero');
  const c=P.poligono(P.vacio(),20,20,{x:10,y:10,r:4,dir:90,ang:90});assert.ok(Math.abs(area(c)-Math.PI*4)<.1);assert.ok(c.every(q=>q[0]>=10));
  const v=casa(0,'v');assert.ok(area(P.poligono(v,10,5,{x:.5,y:2.5}))<25.1,'de lejos, la ventana tapa');assert.ok(area(P.poligono(v,10,5,{x:.5,y:2.5,luz:true}))>25.1,'a la luz, no');assert.ok(area(P.poligono(v,10,5,{x:4.5,y:2.5,dir:90,ang:120}))>10);
  const o=P.ponCosa(P.vacio(),{k:'columna',x:4.5,y:2.5,t:1});assert.ok(area(P.poligono(o,10,5,{x:2.5,y:2.5}))<48);
});
test('las paredes de una cueva del generador siguen su dibujo: cerradas, sin cortar ningún paso y sin salirse de lo que cabe',()=>{
  for(const f of ['core','mazmorra-core','render-core'])new Function('window',read(`js/mapas/generador-mapas-${f}.js`))(W);const GM=W.GenMapas;
  for(const [pv,n] of [[{},12],[{salas:25,ancho:70,alto:50},6],[{ancho:16,alto:12,salas:30},12],[{ancho:160,alto:120,salas:60},1]])for(let s=1;s<=n;s++){
    const m=GM.generar('mazmorra',{...pv,estilo:'cueva'},s),p=P.deGenerador(m,1.5),A=m.ancho,ini=m.celdas.findIndex(c=>c),et=`cueva ${s} ${JSON.stringify(pv)}`;
    assert.ok(p.m.length>8&&p.m.length<=P.MAX.m,et);assert.ok(p.m.some(t=>t[1]!==t[3]&&t[2]!==t[4]),et+': a escalones');assert.ok(P.vertices(p).every(v=>v.n%2===0),et+': con huecos');
    const d=P.distancias(p,A,m.alto,{x:ini%A,y:Math.floor(ini/A)}).d;assert.deepEqual(m.celdas.map((c,i)=>i).filter(i=>m.celdas[i]&&d[i]<0),[],et+': suelo cortado');assert.equal(d[0],-1,et+': se sale a la roca');
    // cada pared va por el borde dibujado
    const B=GM.contornoCueva(m).flat().map(q=>[q[0]/1.5,q[1]/1.5]);if(s<3)for(const t of p.m.slice(0,60))assert.ok(B.some(q=>Math.hypot(q[0]-t[1],q[1]-t[2])<.002),et+': fuera del dibujo');}
});
test('corregir un mapa en juego conserva el estado que el máster cambió a una pared, salvo a propósito',()=>{
  const antes=P.norm({...casa(0),cono:120}),i=antes.m.findIndex(s=>s[0]==='m'),vivo=P.norm({...P.cambia(antes,i,{e:2}),cono:360}),e=p=>p.m[i][5]||0;
  assert.equal(e(P.fusiona(antes,vivo,antes)),2);assert.equal(e(P.fusiona(P.cambia(antes,i,{e:1}),vivo,antes)),1);assert.equal(P.fusiona(antes,vivo,antes).cono,360);assert.equal(P.fusiona(P.norm({...antes,cono:90}),vivo,antes).cono,90);
  const a={casilla:50,offx:0,offy:0},b={casilla:25,offx:0,offy:0};assert.equal(P.reescala(vivo,a,b).m[i][5],2);
});
test('en el mapa táctico: la niebla se abre con lo que ven y una criatura tras una puerta cerrada está tapada',()=>{
  const s={factions:[{id:'p',pc:true},{id:'e'}],creatures:[{id:'pj',factionId:'p',init:3},{id:'orco',factionId:'e',init:18}],order:['orco','pj']};
  M.norm(s);M.ponerMapa(s,'m1',{cols:10,filas:5,plano:casa(0),niebla:{...N.nueva(10,5),r:200}});M.colocar(s,'m1','pj',2,2,1);M.colocar(s,'m1','orco',7,2,1);
  const orco=s.creatures.find(c=>c.id==='orco');
  assert.equal(N.descubiertas(s.mapa.niebla),25,'solo su sala');assert.ok(M.tapada(s,s,orco,1));
  M.cambiaPlano(s,'m1',p=>P.cambia(p,puerta(p),{e:1}));
  assert.ok(N.descubiertas(s.mapa.niebla)>25);assert.ok(!M.tapada(s,s,orco,1),'al abrir la puerta se le ve');
  M.cambiaPlano(s,'m1',p=>P.cambia(p,puerta(p),{e:0}));
  assert.ok(M.tapada(s,s,orco,1),'al cerrarla, aunque la casilla ya esté explorada');
});
test('las notas guardan el plano en lugares y documentos, y en ninguna más',()=>{
  const c=(tipo,campos)=>W.Notas.norm({id:'a',tipo,nombre:'A',campos}).campos,cuad={w:100,h:100,casilla:10,offx:0,offy:0,cuad:true};
  assert.deepEqual(c('lugar',{plano:casa(0)}).plano,P.norm(casa(0)));
  assert.equal('plano' in c('lugar',{plano:{m:'x'}}),false,'un plano vacío no se guarda');assert.equal('plano' in c('npc',{plano:casa(0)}),false);
  const h=c('handout',{doc:'Mapa',plano:casa(0),cuadricula:cuad});assert.deepEqual(h.cuadricula,cuad);assert.ok(h.plano);
});
test('efectos en casillas: se unen, se pisan, se quitan y sanearlos otra vez no los cambia',()=>{
  const p=P.ponEfecto(P.vacio(),'fuego',[[1,1],[2,1]]),n=p=>plano(P.efectos(p).map(f=>[f.k,f.c.length]));
  assert.deepEqual(plano(P.celdas(P.efectos(p)[0])),[[1,1],[2,1]]);
  assert.deepEqual(n(P.ponEfecto(p,'fuego',[[3,1]])),[['fuego',3]],'pegado y del mismo tipo: la misma zona');
  assert.deepEqual(n(P.ponEfecto(p,'fuego',[[3,1]],{sola:true})),[['fuego',2],['fuego',1]],'desde una medición, zona propia');
  const q=P.ponEfecto(p,'hielo',[[2,1],[3,1]],{n:'Muro de hielo'});
  assert.deepEqual(plano(P.norm(q)),plano(q));assert.equal(P.efectos(q).find(f=>f.k==='hielo').n,'Muro de hielo');
  assert.deepEqual(n(P.borraEfecto(p,[[1,1]])),[['fuego',1]]);assert.deepEqual(n(P.quitaEfecto(p,0)),[]);
  assert.equal(P.efectos(P.cambiaEfecto(q,0,{k:'humo'}))[0].k,'humo');assert.deepEqual(n(P.norm({...P.vacio(),fx:[{k:'inventado',c:[1]},{k:'fuego',c:['x',-4]}]})),[]);
});
test('el fuego de las casillas alumbra, y apagar la luz de una antorcha apaga su llama',()=>{
  assert.equal(P.luces(P.vacio()).length,0);assert.ok(P.luces(P.ponEfecto(P.vacio(),'fuego',[[2,2]])).length>0);assert.equal(P.luces(P.ponEfecto(P.vacio(),'hielo',[[2,2]])).length,0);
  let p=P.ponLuz(P.ponCosa(P.vacio(),{k:'antorcha',x:2.5,y:2.5,t:1}),{x:2.5,y:2.5,k:'antorcha'});const i=P.luzDe(p,P.cosas(p)[0]);
  assert.equal(i,0);assert.ok(!P.vivo(p,{todos:true}).ob[0][6]);p=P.cambiaLuz(p,0,{off:true});
  assert.equal(P.vivo(p,{todos:true}),null,'nada se mueve: no hace falta el lienzo');assert.ok(P.svgCosas(p,{todos:true}).includes('antorcha-x'),'y se dibuja sin llama');
  assert.equal(P.vivo(P.ponCosa(p,{k:'hoguera',x:6.5,y:2.5,t:1}),{todos:true}).ob[0][6],1);
  const q=P.borraEn(p,2.5,2.5,.1);assert.deepEqual([P.cosas(q).length,q.l.length],[0,0],'al borrarla se va con su luz');
});
test('a los jugadores: solo los efectos que ven, y nunca su nombre',()=>{
  const p=P.ponEfecto(P.ponEfecto(P.vacio(),'fuego',[[1,1],[6,1]],{n:'Muro de fuego'}),'zona',[[7,3]],{col:'#8e44ad'}),v=P.vivo(p,{visto:(x)=>x<5});
  assert.ok(!JSON.stringify(P.vivo(p,{todos:true})).includes('Muro'));assert.deepEqual(plano(v.fx),[['fuego',[1,1]]]);
});
test('los efectos siguen sobre el dibujo al cambiar la cuadrícula',()=>{
  const p=P.ponEfecto(P.vacio(),'fuego',[[1,1]]),r=P.reescala(p,{casilla:50,offx:0,offy:0},{casilla:25,offx:0,offy:0});
  assert.deepEqual(plano(P.celdas(P.efectos(r)[0])).sort(),[[2,2],[2,3],[3,2],[3,3]]);
});
test('objetos de internet: el plano lleva lo suyo, solo entran enlaces https y a la mesa van aparte, sin lo oculto ni lo que tapa la niebla',()=>{
  const O=W.ObjetosMapa,u='https://x.y/llama.gif?a=1&b=2',k=O.idDe(u),im={[k]:{n:'Llama <b>"azul"',g:'Exterior',t:3,u}},b={...P.vacio(),im};
  assert.equal(P.cosas(P.norm({...P.vacio(),im:{'u-malo':{n:'x',u:'http://x.y/a.png'}},e:[{k:'u-malo',x:1,y:1}]})).length,0);
  const p=P.norm({...b,e:[{k,x:1.5,y:1.5,t:3,g:90},{k,x:7.5,y:1.5},{k,x:2.5,y:2.5,oc:true},{k:'mesa',x:4,y:4}]});
  assert.deepEqual(plano(p.im),{[k]:{n:'Llama b azul',g:'Exterior',t:3,u}});assert.deepEqual(plano(P.norm(p)),plano(p));
  assert.deepEqual(plano(P.imagenes(p,x=>x<5)),[{src:u,o:[[1.5,1.5,3,90]]}]);
  assert.deepEqual(plano(P.vivo(p,{}).ob.map(o=>o[0])),['mesa'],'los demás van al lienzo, debajo');
  assert.ok(P.svgCosas(p,{todos:true}).includes('href="https://x.y/llama.gif?a=1&amp;b=2"'));assert.doesNotMatch(P.svgMesa(p),/https:/,'una imagen no puede cargar otra de fuera');
  assert.equal('im' in P.norm({...p,e:p.e.filter(e=>e.k==='mesa')}),false,'sin usarla, el mapa la suelta');
  assert.ok(P.capas(p).some(c=>c.id==='Exterior'&&c.n===3));assert.ok(P.leyenda(p).some(x=>x.n==='Llama b azul'));
  // con copia en la cuenta, la copia; al quitarla del catálogo, el mapa sigue igual
  const c='data:image/webp;base64,AAAA';O.cuenta([O.propioOk({id:k,n:'Llama',g:'Exterior',t:3,u})],{[k]:c});assert.equal(P.imagenes(p)[0].src,c);O.cuenta([]);assert.ok(P.imagenes(p).length);
});
test('objetos de internet: el ajuste del dibujo cambia lo que se ve, no las casillas que ocupa',()=>{
  const O=W.ObjetosMapa,u='https://x.y/fuego.gif',k=O.idDe(u),q=o=>plano(O.propioOk({id:k,n:'Fuego',g:'Exterior',t:2,u,...o}));
  assert.deepEqual(q({z:1,dx:0,dy:0}),q({}),'sin ajustar no se guarda nada');assert.deepEqual([q({z:99}).z,q({z:0}).z,q({dx:-9}).dx,q({z:'x'}).z],[4,.25,-2,undefined]);
  const p=P.norm({...P.vacio(),im:{[k]:{n:'Fuego',g:'Exterior',t:2,u,z:2,dx:.5}},e:[{k,x:5,y:5,t:2},{k,x:9,y:9,t:2,g:90}]});
  assert.deepEqual(plano(p.im[k]),{n:'Fuego',g:'Exterior',t:2,u,z:2,dx:.5});assert.deepEqual(plano(P.mide(p.e[0])),[2,2]);assert.equal(P.cosaEn(p,7,5),-1);
  assert.deepEqual(plano(P.imagenes(p)[0].o),[[6,5,4,0],[9,10,4,90]],'a la mesa va la imagen ya ajustada, girada con su hueco');
  assert.match(P.svgCosas(p),/x="-0.5" y="-1" width="2" height="2"/);assert.match(P.icono(k,'tinta',true),/x="-0.5" y="-0.5" width="1"/,'en el catálogo sale entera');
});
test('WebP animado: junta fotogramas quietos con su duración y su transparencia',()=>{
  const {webpAnimado}=new Function(read('js/mapas/webp-animado.js').replace(/^export .*$/m,'')+';return {webpAnimado};')();
  const tr=(id,n)=>[...Buffer.from(id),n,0,0,0,...Array(n+(n&1)).fill(7)],cu=[...Buffer.from('WEBP'),...tr('VP8X',10),...tr('ALPH',3),...tr('VP8 ',6)],q=Uint8Array.from([...Buffer.from('RIFF'),cu.length,0,0,0,...cu]);
  const b=Buffer.from(webpAnimado([{d:q,ms:90},{d:q,ms:5}],300,2)),F=[];assert.equal(b.readUInt32LE(4),b.length-8);assert.equal(b[20],0x12);assert.equal(b.readUIntLE(24,3),299);
  for(let i=12;i<b.length;){const n=b.readUInt32LE(i+4);if(b.toString('latin1',i,i+4)==='ANMF')F.push([b.readUIntLE(i+20,3),b.toString('latin1',i+24,i+28),n]);i+=8+n+(n&1);}
  assert.deepEqual(F,[[90,'ALPH',42],[20,'ALPH',42]]);assert.throws(()=>webpAnimado([{d:new Uint8Array(30),ms:1}],1,1));
});
