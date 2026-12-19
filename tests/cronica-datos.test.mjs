// La Crónica, tanda 1 (datos): fecha del mundo sobre Harptos (reloj-core: fmNorm, fmDia, fmCmp…), nota «evento» y fm/fmFin de la sesión
// (notas-core) e importación de la fecha del mundo de una sesión (sesion-io-core). Puro: sin DOM.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

function cargar(ids){
  const window={};
  for(const id of ids){
    const m=PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'));
    assert.ok(m,'falta <script id="'+id+'"> en index.html');
    new Function('window',m[1])(window);
  }
  return window;
}
const W=cargar(['reloj-core','notas-core','ev-core','sesion-io-core']);
const H=W.Harptos,N=W.Notas;
const F=(d,m,a)=>({a,m,d});

test('fmNorm: valida la forma y el calendario (meses de 30 días, fiestas, Escudo-encuentro solo en bisiestos)',()=>{
  assert.deepEqual(H.fmNorm(F(2,5,1492)),{a:1492,m:5,d:2});
  assert.deepEqual(H.fmNorm({a:'1492',m:'5',d:'2',x:1}),{a:1492,m:5,d:2},'acepta números escritos y quita lo que sobra');
  assert.deepEqual(H.fmNorm({a:1492,f:'midsummer'}),{a:1492,f:'midsummer'});
  assert.deepEqual(H.fmNorm({a:1492,f:'shieldmeet'}),{a:1492,f:'shieldmeet'});
  assert.equal(H.fmNorm({a:1491,f:'shieldmeet'}),null,'el Escudo-encuentro solo existe en años bisiestos');
  assert.equal(H.fmNorm({a:1492,f:'navidad'}),null);
  for(const x of [null,undefined,'1492',5,{},F(0,5,1492),F(31,5,1492),F(1,0,1492),F(1,13,1492),F(1.5,5,1492),F(1,5,1492.5),F(1,5,10000),F(1,5,-10000),{a:'',m:1,d:1}])
    assert.equal(H.fmNorm(x),null,JSON.stringify(x));
  assert.deepEqual(H.fmNorm(F(1,3,-339)),{a:-339,m:3,d:1},'años negativos (trasfondo antiguo)');
  assert.equal(H.fmValida(F(30,12,1492)),true);assert.equal(H.fmValida(F(31,12,1492)),false);
});

test('fmDia coincide con el día del reloj (aDia) y fmDeDia lo deshace, también con fiestas y años negativos',()=>{
  for(const a of [0,1,1491,1492])for(const m of [1,2,7,12])for(const d of [1,15,30])
    assert.equal(H.fmDia(F(d,m,a)),H.aDia({anio:a,mes:m,dia:d}),a+'-'+m+'-'+d);
  assert.equal(H.fmDia({a:1491,f:'midwinter'}),H.aDia({anio:1491,fiesta:'midwinter'}));
  for(const a of [-401,-5,-4,-1,0,1,3,4,1491,1492]){
    const ini=H.fmDia(F(1,1,a)),n=H.fmDia(F(1,1,a+1))-ini;
    assert.equal(n,H.diasAnio(a),'días del año '+a);
    for(let i=0;i<n;i++){const f=H.fmDeDia(ini+i);assert.equal(f.a,a);assert.equal(H.fmDia(f),ini+i);}
  }
  assert.deepEqual(H.fmDeDia(H.fmDia(F(30,7,1492))+1),{a:1492,f:'midsummer'});
  assert.deepEqual(H.fmDeDia(H.fmDia(F(30,7,1492))+2),{a:1492,f:'shieldmeet'});
  assert.deepEqual(H.fmDeDia(H.fmDia(F(30,7,1492))+3),{a:1492,m:8,d:1});
  assert.ok(Number.isNaN(H.fmDia(null)));assert.equal(H.fmDeDia('x'),null);
});

test('fmDeReloj: la fecha del mundo que marca el reloj de la campaña',()=>{
  const r=H.nuevo(1492,5,2,8);
  assert.deepEqual(H.fmDeReloj(r),{a:1492,m:5,d:2});
  assert.deepEqual(H.fmDeReloj(H.sumar(r,3*1440,'Viaje')),{a:1492,m:5,d:5});
  assert.deepEqual(H.fmDeReloj(H.sumar(H.nuevo(1492,7,30,22),3*60,'Fiesta')),{a:1492,f:'midsummer'},'pasada la medianoche del 30 de Flamerule');
  assert.equal(H.fmDeReloj(null),null);
});

test('fmCmp, fmIgual, fmOrdenar y fmEntre: orden del calendario, fiestas en su sitio y las no válidas al final',()=>{
  assert.equal(H.fmCmp(F(2,5,1492),F(9,5,1492)),-1);
  assert.equal(H.fmCmp(F(9,5,1492),F(2,5,1492)),1);
  assert.equal(H.fmCmp(F(2,5,1492),{a:'1492',m:5,d:2}),0);
  assert.equal(H.fmCmp(F(30,12,1491),F(1,1,1492)),-1,'cambio de año');
  assert.equal(H.fmCmp(F(30,7,1492),{a:1492,f:'midsummer'}),-1);
  assert.equal(H.fmCmp({a:1492,f:'midsummer'},{a:1492,f:'shieldmeet'}),-1);
  assert.equal(H.fmCmp({a:1492,f:'shieldmeet'},F(1,8,1492)),-1);
  assert.equal(H.fmCmp(F(1,1,-5),F(1,1,1492)),-1);
  assert.equal(H.fmCmp(null,F(1,1,1492)),1,'sin fecha, detrás');assert.equal(H.fmCmp(F(1,1,1492),null),-1);assert.equal(H.fmCmp(null,F(31,1,1)),0);
  assert.equal(H.fmIgual(F(2,5,1492),{a:1492,m:5,d:2}),true);assert.equal(H.fmIgual(null,null),false);
  const L=[{id:'c',f:F(13,6,1492)},{id:'x',f:null},{id:'a',f:F(1,3,1470)},{id:'b1',f:F(13,6,1492)},{id:'p',f:{a:1492,f:'midsummer'}},{id:'b0',f:F(2,5,1492)}];
  assert.deepEqual(H.fmOrdenar(L,x=>x.f).map(x=>x.id),['a','b0','c','b1','p','x'],'estable en el mismo día; sin fecha al final');
  assert.equal(L[0].id,'c','no toca la lista original');
  assert.deepEqual(H.fmOrdenar([F(3,1,1),F(1,1,1)]),[F(1,1,1),F(3,1,1)]);
  assert.deepEqual(H.fmOrdenar(null),[]);
  assert.equal(H.fmEntre(F(2,5,1492),F(9,5,1492)),7);
  assert.equal(H.fmEntre(F(9,5,1492),F(2,5,1492)),-7);
  assert.equal(H.fmEntre(F(1,1,1492),F(1,1,1493)),366,'1492 es bisiesto');
  assert.equal(H.fmEntre(F(30,1,1491),F(1,2,1491)),2,'con Pleno Invierno en medio');
  assert.equal(H.fmEntre(null,F(1,1,1)),null);
});

test('fmRangoOk: inicio válido y fin opcional no anterior',()=>{
  assert.equal(H.fmRangoOk(F(1,3,1470),null),true);
  assert.equal(H.fmRangoOk(F(1,3,1470),F(20,9,1478)),true);
  assert.equal(H.fmRangoOk(F(1,3,1470),F(1,3,1470)),true);
  assert.equal(H.fmRangoOk(F(2,3,1470),F(1,3,1470)),false);
  assert.equal(H.fmRangoOk(null,null),false);
  assert.equal(H.fmRangoOk(F(1,3,1470),F(31,3,1470)),false,'fin no válido');
});

test('fmTexto, fmCorta y fmRango: textos de fecha del mundo',()=>{
  assert.equal(H.fmTexto(F(2,5,1492)),'2 de Mirtul, 1492 DR');
  assert.equal(H.fmTexto(F(2,5,1492)),H.texto(H.fecha(H.aDia({anio:1492,mes:5,dia:2}))),'igual que el reloj');
  assert.equal(H.fmTexto({a:1492,f:'midsummer'}),'Pleno Verano, 1492 DR');
  assert.equal(H.fmTexto(F(1,1,-339)),'1 de Martillo, -339 DR');
  assert.equal(H.fmTexto(null),'');assert.equal(H.fmCorta(F(13,6,1492)),'13 Kythorn');assert.equal(H.fmCorta({a:1492,f:'moon'}),'Fiesta de la Luna');
  assert.equal(H.fmRango(F(1,3,1470),F(20,9,1478)),'1 de Ches, 1470 – 20 de Eleint, 1478 DR');
  assert.equal(H.fmRango(F(13,6,1492),F(2,7,1492)),'13 Kythorn – 2 de Flamerule, 1492 DR');
  assert.equal(H.fmRango(F(2,5,1492),F(3,5,1492)),'2–3 de Mirtul, 1492 DR');
  assert.equal(H.fmRango(F(2,5,1492),F(2,5,1492)),'2 de Mirtul, 1492 DR');
  assert.equal(H.fmRango(F(2,5,1492),null),'2 de Mirtul, 1492 DR');
  assert.equal(H.fmRango(F(30,7,1492),{a:1492,f:'midsummer'}),'30 Flamerule – Pleno Verano, 1492 DR');
  assert.equal(H.fmRango(null,F(1,1,1)),'');
});

test('fmFiestas: las fiestas que se pueden elegir como fecha ese año',()=>{
  assert.deepEqual(H.fmFiestas(1492).map(f=>f.k),['midwinter','greengrass','midsummer','shieldmeet','highharvest','moon']);
  assert.deepEqual(H.fmFiestas(1491).map(f=>f.k),['midwinter','greengrass','midsummer','highharvest','moon']);
  for(const f of H.fmFiestas(1492))assert.equal(H.fmValida({a:1492,f:f.k}),true);
});

test('nota «evento»: campos, límites y visibilidad solo del máster; no tiene pestaña ni sale en búsquedas ni enlaces',()=>{
  assert.equal(N.TIPOS.some(t=>t[0]==='evento'),false,'sin pestaña propia (TIPOS pinta las pestañas)');
  assert.deepEqual(N.OCULTOS,['evento']);assert.equal(N.SING.evento,'Evento');
  const e=N.norm({id:'ev1',tipo:'evento',nombre:'La Guerra de la Ceniza',visibilidad:'jugadores',campos:{tipo:'perdida',fecha:F(1,3,1470),fin:{a:'1478',m:'9',d:'20'},
    publico:'x'.repeat(900),pub:1,anuncia:0,sesion:'ses-1',escena:'La fragua',notas:'PRIVADO',extra:'fuera'}});
  assert.deepEqual(Object.keys(e.campos).sort(),['anuncia','escena','fecha','fin','notas','pub','publico','sesion','tipo']);
  assert.equal(e.visibilidad,'dm','un evento nunca es visible entero (las notas del máster van dentro)');
  assert.equal(e.campos.tipo,'perdida');assert.deepEqual(e.campos.fecha,{a:1470,m:3,d:1});assert.deepEqual(e.campos.fin,{a:1478,m:9,d:20});
  assert.equal(e.campos.publico.length,400);assert.equal(e.campos.pub,true);assert.equal(e.campos.anuncia,false);
  assert.equal(e.campos.sesion,'ses-1');assert.equal(e.campos.escena,'La fragua');assert.equal(e.campos.notas,'PRIVADO');
  const v=N.norm({tipo:'evento',nombre:'x',campos:{tipo:'boda',fecha:'1492-05-02',fin:F(1,1,1),sesion:'no vale!'}});
  assert.equal(v.campos.tipo,'');assert.equal(v.campos.fecha,null);assert.equal(v.campos.fin,null,'sin inicio no hay fin');assert.equal(v.campos.sesion,'');
  assert.deepEqual(N.norm({tipo:'evento',nombre:'f',campos:{fecha:{a:1492,f:'midsummer'}}}).campos.fecha,{a:1492,f:'midsummer'},'una fiesta vale como fecha');
  for(const t of N.EV_TIPOS)assert.equal(N.norm({tipo:'evento',campos:{tipo:t}}).campos.tipo,t);
  assert.equal(N.norm({id:'pub_ev1',tipo:'evento',nombre:'p',visibilidad:'jugadores'}).visibilidad,'jugadores','la copia del jugador (pub_) sí');
  // fuera de búsquedas, enlaces y menciones: el resto de la campaña se comporta igual que sin eventos
  const pnj=N.norm({id:'np',tipo:'npc',nombre:'Orlan',texto:'Habla de La Guerra de la Ceniza y de [[La Guerra de la Ceniza]].'});
  const items=[pnj,e];
  assert.deepEqual(N.buscar(items,'guerra').map(i=>i.id),['np']);
  assert.equal(N.porNombre(items,'La Guerra de la Ceniza'),null);
  assert.deepEqual(N.retroenlaces([pnj,N.norm({id:'ev2',tipo:'evento',nombre:'e',campos:{notas:'[[Orlan]]'}})],pnj),[]);
  assert.ok(!/wl auto/.test(N.md(pnj.texto,items,{auto:true,self:'np'})),'no se autoenlaza el nombre de un evento');
  assert.ok(/wl nuevo/.test(N.md('[[La Guerra de la Ceniza]]',items)),'un [[enlace]] a un evento queda como «no existe todavía»');
});

test('el evento sobrevive a guardar y cargar, y a la ida y vuelta de la sincronización (nota:<id> es la nota normalizada)',()=>{
  const e=N.norm({id:'ev1',tipo:'evento',nombre:'Trato con Orlan',campos:{tipo:'alianza',fecha:F(2,5,1492),publico:'Os contrata',pub:true,sesion:'ses1',escena:'La fragua',notas:'secreto'}});
  const s=N.norm({id:'ses1',tipo:'sesion',nombre:'S1',campos:{estado:'jugada',fm:F(2,5,1492),fmFin:F(3,5,1492)}});
  const l=N.cargar(N.guardar([e,s]));
  assert.deepEqual(l,[e,s]);
  assert.deepEqual(N.norm(JSON.parse(JSON.stringify(e))),e);
  assert.deepEqual(N.norm(JSON.parse(JSON.stringify(s))),s);
});

test('sesión: fm y fmFin opcionales; se rellenan desde el reloj al iniciar y al finalizar sin pisar lo que ya haya',()=>{
  const s=N.norm({tipo:'sesion',nombre:'S'});
  assert.equal(s.campos.fm,null);assert.equal(s.campos.fmFin,null);
  assert.deepEqual(N.norm({tipo:'sesion',nombre:'S',campos:{fm:{a:1492,f:'midsummer'},fmFin:F(401,1,1)}}).campos,{...N.norm({tipo:'sesion',nombre:'S'}).campos,fm:{a:1492,f:'midsummer'},fmFin:null});
  const T0=Date.UTC(2026,10,20,20,0,0),a=N.norm({id:'s1',tipo:'sesion',nombre:'S1',campos:{estado:'planeada',fecha:'2026-11-20'}});
  const r=N.iniciarSesion([a],'s1',T0,H.fmDeReloj(H.nuevo(1492,5,2)));
  assert.equal(r.ok,true);assert.deepEqual(r.sesion.campos.fm,F(2,5,1492));assert.equal(r.sesion.campos.fmFin,null);
  const f=N.finalizarSesion(r.items,'s1',{ahora:T0+3600000,mundo:F(3,5,1492)});
  assert.deepEqual(f.sesion.campos.fm,F(2,5,1492));assert.deepEqual(f.sesion.campos.fmFin,F(3,5,1492));
  // sin reloj: quedan vacías, como antes
  const r2=N.iniciarSesion([a],'s1',T0);assert.equal(r2.sesion.campos.fm,null);
  assert.equal(N.finalizarSesion(r2.items,'s1',{ahora:T0+1}).sesion.campos.fmFin,null);
  // lo que el máster ya puso no se pisa
  const b=N.norm({id:'s2',tipo:'sesion',nombre:'S2',campos:{estado:'planeada',fm:F(1,1,1490),fmFin:F(5,1,1490)}});
  const r3=N.iniciarSesion([b],'s2',T0,F(2,5,1492));assert.deepEqual(r3.sesion.campos.fm,F(1,1,1490));
  assert.deepEqual(N.finalizarSesion(r3.items,'s2',{ahora:T0+1,mundo:F(3,5,1492)}).sesion.campos.fmFin,F(5,1,1490));
  // nuevaSesion pasa la fecha del mundo
  assert.deepEqual(N.nuevaSesion([],'Nueva',T0,F(9,5,1492)).sesion.campos.fm,F(9,5,1492));
});

test('importar sesión (hdm-sesion v1): fechaMundo y fechaMundoFin opcionales y compatibles hacia atrás',()=>{
  const ctx={items:[],presets:[],hoy:'2026-12-06',Notas:N,Eventos:W.Eventos};
  const base={formato:'hdm-sesion',version:1,sesion:{nombre:'P',fecha:'2026-12-12'}};
  const r0=W.SesionIO.analizar(base,ctx);
  assert.equal(r0.ok,true);assert.deepEqual(r0.avisos,[]);assert.equal(r0.sesion.campos.fm,null);assert.equal(r0.sesion.campos.fmFin,null);
  const r=W.SesionIO.analizar({...base,sesion:{...base.sesion,fechaMundo:F(2,5,1492),fechaMundoFin:{a:1492,f:'midsummer'}}},ctx);
  assert.equal(r.ok,true);assert.deepEqual(r.avisos,[]);
  assert.deepEqual(r.sesion.campos.fm,F(2,5,1492));assert.deepEqual(r.sesion.campos.fmFin,{a:1492,f:'midsummer'});
  const m=W.SesionIO.analizar({...base,sesion:{...base.sesion,fechaMundo:'2 de Mirtul'}},ctx);
  assert.equal(m.ok,true);assert.equal(m.sesion.campos.fm,null);
  assert.ok(m.avisos.some(a=>/fechaMundo/.test(a)),'avisa de la fecha del mundo que no entiende');
});

test('la forma de la fecha del mundo no recorta días de otros calendarios; la validez la decide el calendario activo',()=>{
  const s=N.norm({tipo:'sesion',nombre:'S',campos:{fm:F(31,12,2026),fmFin:F(29,2,2024)}});
  assert.deepEqual([s.campos.fm,s.campos.fmFin],[F(31,12,2026),F(29,2,2024)],'se conservan aunque Harptos no las admita');
  assert.equal(H.fmValida(s.campos.fm),false,'en Harptos el día 31 no existe');
  H.usarCalendario({modo:'gregoriano'});
  try{
    assert.equal(H.fmValida(s.campos.fm),true);assert.equal(H.fmValida(s.campos.fmFin),true);
  }finally{H.usarCalendario(null);}
  assert.equal(N.norm({tipo:'sesion',nombre:'S',campos:{fm:F(1,61,2026)}}).campos.fm,null,'fuera de la forma (mes > 60)');
});
