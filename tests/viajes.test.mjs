// Planificador de viajes (js/campana/viaje-core.js): duración, terrenos y suministros de una ruta, y su sitio en las notas. Puro, sin navegador.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const W={};for(const f of ['js/campana/viaje-core.js','js/campana/grupos-core.js','js/notas/notas-core.js'])new Function('window',read(f))(W);
const V=W.Viajes,E={w:1000,h:500,km:100};   // 1 % de ancho = 1 km; 1 % de alto = 0,5 km
const R=(p,t,o={})=>V.normRuta({id:'r',n:'R',mapa:'m',p:p.map(([x,y,m])=>({x,y,...m})),t,o});
const cerca=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' '+a+' ≠ '+b);

test('la distancia respeta la proporción de la imagen y la escala sale de dos puntos',()=>{
  cerca(V.distancia({x:0,y:0},{x:30,y:80},E),50);assert.equal(V.distancia({x:0,y:0},{x:1,y:1},null),null);
  cerca(V.escalaDe({x:0,y:0},{x:30,y:80},50,1000,500).km,100);assert.equal(V.escalaDe({x:1,y:1},{x:1,y:1},50,1000,500),null);
});
test('a pie: 27, 36 y 45 km al día, sin pasar del máximo del terreno; un buen camino lo sube un paso',()=>{
  const kmd=(s,o)=>V.calcula(R([[0,0],[50,0]],[s],o),E).tramos[0].kmd;
  cerca(kmd({t:'pradera'},{r:'rapido'}),45);cerca(kmd({t:'bosque'},{r:'rapido'}),36);cerca(kmd({t:'bosque',c:true},{r:'rapido'}),45);
  cerca(kmd({t:'montana'},{r:'normal'}),27);cerca(kmd({t:'montana',c:true},{r:'rapido'}),36);cerca(kmd({t:'pradera'},{r:'lento'}),27);
  cerca(kmd({t:'glacial'},{r:'rapido'}),36,'sin esquís');cerca(kmd({t:'glacial'},{r:'rapido',nieve:true}),45);
  cerca(kmd({t:'pradera',c:true},{r:'rapido',lastre:true}),27,'alguien a media velocidad');cerca(kmd({t:'pradera'},{h:10}),45,'10 horas');
});
test('montura, aeronave, velocidad propia y barco',()=>{
  const kmd=(s,o)=>V.calcula(R([[0,0],[50,0]],[s],o),E).tramos[0].kmd;
  cerca(kmd({t:'pradera'},{modo:'montura'}),40.5,'una hora al día vale por dos');cerca(kmd({t:'pradera'},{modo:'carro'}),36);
  cerca(kmd({t:'montana'},{modo:'aire',r:'lento'}),96);cerca(kmd({t:'pradera'},{modo:'propio',kmh:9}),72);
  cerca(kmd({t:'acuatico'},{barco:'Velero',hb:24}),72);
});
test('jornadas: noches, horas de la última y paradas',()=>{
  const c=V.calcula(R([[0,0],[90,0]],[{t:'pradera'}]),E);
  assert.equal(c.dias,3);cerca(c.marcha,2.5);cerca(c.ultimas,4);assert.deepEqual(c.noches.map(n=>Math.round(n.x)),[36,72]);
  assert.equal(V.calcula(R([[0,0],[72,0]],[{t:'pradera'}]),E).dias,2,'justo dos jornadas no son tres');
  const p=V.calcula(R([[0,0],[18,0,{d:2}],[54,0]],[{t:'pradera'},{t:'bosque'}]),E);
  assert.equal(p.dias,4,'media jornada, dos días parados y otra entera');assert.deepEqual(p.jornadas.map(j=>j.parada||0),[0,1,1,0]);
  const mix=V.calcula(R([[0,0],[18,0],[36,0]],[{t:'pradera'},{t:'bosque'}]),E);
  assert.equal(mix.dias,1);assert.deepEqual(mix.jornadas[0].ter,['pradera','bosque']);assert.deepEqual(mix.terrenos.map(t=>Math.round(t.pc)),[50,50]);
});
test('suministros: raciones, agua y pienso, con margen; y las salvaciones por pasar de 8 horas',()=>{
  const c=V.calcula(R([[0,0],[90,0]],[{t:'pradera'}],{per:5,ani:2,mar:1}),E);
  assert.deepEqual(c.sum,{dias:4,rac:20,racKg:20,racPo:10,agua:80,pienso:40,piensoPo:.4,aguaAni:128,aguaDia:52,ani:2,kg:60,kgAgua:208,cap:420});
  assert.deepEqual(c.cans,[]);assert.deepEqual(V.calcula(R([[0,0],[9,0]],[{t:'pradera'}],{h:10}),E).cans,[11,12]);
});
test('el transporte trae sus animales: un caballo por persona o los de tiro de cada carro, con su pienso y su carga',()=>{
  const s=o=>V.suministros(3,V.normOpciones({per:5,...o}));
  assert.equal(s({modo:'pie'}).pienso,0);assert.deepEqual([s({modo:'montura'}).ani,s({modo:'montura'}).pienso],[5,75]);
  const c=s({modo:'carro',carro:'Carro',veh:2,ani:1});assert.deepEqual([c.ani,c.pienso,c.aguaAni,c.cap],[5,75,240,5210]);
  for(const [n,,cap] of V.VEHICULOS)assert.equal(W.Grupos.TRANSPORTES.find(t=>t.tipo===n).cap,cap,n);
});
test('Phandalin a Triboar: el atajo por el bosque se compara con el camino',()=>{
  const a=R([[10,10,{id:'ph'}],[10,90],[60,90,{id:'tr'}]],[{t:'pradera',c:true},{t:'pradera',c:true}],{r:'rapido'}),b=R([[10,10,{id:'ph'}],[60,90,{id:'tr'}]],[{t:'bosque'}],{r:'rapido'});
  assert.ok(V.mismas(a,b));assert.ok(!V.mismas(a,V.quita(b,1)));
  const x=V.calcula(a,E),y=V.calcula(b,E);assert.ok(x.km>y.km);cerca(x.marcha,90/45);cerca(y.marcha,Math.hypot(50,40)/36);
});
test('sin escala solo se calcula si todos los tramos llevan sus km; con menos de dos puntos, nada',()=>{
  assert.equal(V.calcula(R([[0,0],[9,0]],[{t:'pradera'}]),null),null);cerca(V.calcula(R([[0,0],[9,0]],[{t:'pradera',km:72}]),null).marcha,2);assert.equal(V.calcula(R([[0,0]],[]),E),null);
});
test('editar la ruta: poner, partir, mover y quitar puntos conserva un tramo por hueco',()=>{
  let r=R([[0,0]],[]);r=V.pon(r,{x:10,y:0});r.t[0]={t:'bosque',c:true,km:9};r=V.pon(r,{x:20,y:0});
  assert.deepEqual(r.t[1],{t:'bosque',c:true},'hereda terreno y camino, no los km');
  const p=V.parte(r,0,{x:5,y:5});assert.equal(p.p.length,4);assert.deepEqual(p.t[0],{t:'bosque',c:true});assert.equal(p.t.length,3);
  assert.equal(V.mueve(r,0,{x:1,y:1}).t[0].km,undefined);
  for(let i=0;i<4;i++){const q=V.quita(p,i);assert.equal(q.p.length,3);assert.equal(q.t.length,2);}
});
test('saneado: lo inválido se acota o se descarta, y normalizar dos veces da lo mismo',()=>{
  const r=V.normRuta({id:'a',mapa:'m',p:[{x:-5,y:200,id:'<b>',d:9999},{x:'z',y:1}],t:[{t:'lava',km:-3}],o:{h:99,per:0,modo:'dragon'}});
  assert.deepEqual(r.p[0],{x:0,y:100,d:365});assert.deepEqual(r.t,[{t:'pradera'}]);assert.equal(r.o.h,24);assert.equal(r.o.per,1);assert.equal(r.o.modo,'pie');
  assert.deepEqual(V.normRuta(r),r);assert.equal(V.normRutas(Array.from({length:30},(_,i)=>({id:'r'+i,mapa:'m'}))).length,V.MAX_RUTAS);assert.equal(V.normEscala({w:1,h:1,km:-1}),null);
});
test('orientarse: el mapa de la zona da +5, el ritmo da ventaja o desventaja y por un camino no se tira',()=>{
  const o=x=>V.normOpciones(x);
  assert.deepEqual(V.orientarse({t:'bosque'},o({})),{cd:15,bon:0,modo:''});assert.deepEqual(V.orientarse({t:'bosque'},o({mapa:true,r:'lento'})),{cd:15,bon:5,modo:'ventaja'});
  assert.equal(V.orientarse({t:'bosque'},o({r:'rapido'})).modo,'','el bosque no deja ir rápido');assert.equal(V.orientarse({t:'pradera'},o({r:'rapido'})).modo,'desventaja');
  assert.equal(V.orientarse({t:'bosque',c:true},o({})),null);assert.equal(V.orientarse({t:'acuatico'},o({r:'rapido'})).modo,'');
  const r=R([[0,0],[36,0],[72,0]],[{t:'pradera',c:true},{t:'bosque'}]);cerca(V.perdidos(r,E).km,36+57.6);assert.equal(V.perdidos({...r,t:r.t.map(()=>({t:'pradera',c:true}))},E),null);
});
test('perderse alarga el tramo un 10 % por punto del dado; se puede deshacer y el plan se conserva',()=>{
  const r=R([[0,0],[30,0],[60,0]],[{t:'bosque'},{t:'bosque'}]),p=V.apunta(r,0,4),c=V.calcula(p,E);
  cerca(c.km,72);cerca(c.tramos[0].largo,30);cerca(V.calcula(V.plan(p),E).km,60);assert.equal(V.plan(r),null);assert.equal(V.plan(V.apunta(r,0,0)),null);
  assert.deepEqual(V.apunta(p,0,null),r);assert.deepEqual(V.normRuta(p),p);cerca(V.perdidos(p,E).km,42+48,'solo lo que queda por tirar');assert.equal(V.perdidos(V.apunta(p,1,0),E),null);
  cerca(V.calcula({...p,t:[{...p.t[0],c:true},p.t[1]]},E).km,60,'por un camino no cuenta');assert.equal('ori' in V.parte(p,0,{x:9,y:0}).t[0],false);assert.equal(V.normRuta({...r,t:[{t:'bosque',ori:9}]}).t[0].ori,undefined);
  assert.equal(V.necesitan({cd:15,bon:5}),10);assert.deepEqual([['',0],['',1],['ventaja',1],['desventaja',0],['desventaja',1]].map(([modo,a])=>V.conAyuda({modo},a)),['','max','max','min','']);
});
test('en las notas: la ruta vive en el grupo y la escala en el lugar; sin ellas el campo no existe',()=>{
  const N=W.Notas,r=R([[0,0],[9,0]],[{t:'bosque'}]),g=N.norm({id:'g',tipo:'grupo',nombre:'G',campos:{rutas:[r]}}),l=N.norm({id:'l',tipo:'lugar',nombre:'L',campos:{escala:E}});
  assert.deepEqual(g.campos.rutas,[r]);assert.deepEqual(l.campos.escala,E);assert.equal(g.visibilidad,'dm');
  assert.equal('rutas' in N.norm({id:'g',tipo:'grupo',nombre:'G',campos:{}}).campos,false);assert.equal('escala' in N.norm({id:'l',tipo:'lugar',nombre:'L',campos:{escala:'x'}}).campos,false);
});
test('scPub no publica las rutas del grupo',()=>{
  const s=read('js/cuenta/campanas-cuentas-y-sincronizacion.js'),l=s.split('\n').find(x=>x.includes("if(i.tipo==='grupo'){const v=!!c.ver"));
  assert.ok(l&&!/rutas|\.\.\.c[,}]/.test(l));
});
