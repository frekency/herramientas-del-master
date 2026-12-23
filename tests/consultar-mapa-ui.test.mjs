// Consultar mapa (#mapa): lugares con mapa y sin él, chinchetas, lo que conocen los jugadores y «Lugar desconocido».
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, la parte de navegador se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,read,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const Notas=new Function('window',read('js/notas/notas-core.js')+';return window.Notas;')({});
const L=(id,nombre,campos={},mas={})=>Notas.norm({id,tipo:'lugar',nombre,campos,...mas});

test('un lugar nace oculto; lo conocen con la casilla, con descripción para ellos o con la ficha compartida',()=>{
  assert.equal(Notas.lugarConocido(L('a','Guarida')),false);
  assert.equal(Notas.lugarConocido(L('a','Guarida',{conocido:true})),true);
  assert.equal(Notas.lugarConocido(L('a','Guarida',{publico:'Una cueva'})),true);
  assert.equal(Notas.lugarConocido(L('a','Guarida',{},{visibilidad:'jugadores'})),true);
});
test('una escena en un lugar que no conocen dice «Lugar desconocido», también si solo lo nombra; el texto libre se queda',()=>{
  const items=[L('a','Guarida de Vesper'),L('b','Phandalin',{conocido:true})];
  assert.equal(Notas.lugarPublico(items,'Guarida de Vesper'),'Lugar desconocido');
  assert.equal(Notas.lugarPublico(items,'La entrada de la guarida de Vesper'),'Lugar desconocido');
  assert.equal(Notas.lugarPublico(items,'Phandalin'),'Phandalin');
  assert.equal(Notas.lugarPublico(items,'Un cruce de caminos'),'Un cruce de caminos');
  assert.equal(Notas.lugarPublico(items,''),'');
  assert.deepEqual(Notas.lugaresOcultos(items,'Guarida de Vesper').map(l=>l.id),['a']);
});
test('una chincheta sigue a su lugar por el id aunque cambie de nombre, y quien contiene a un lugar oculto no se nombra',()=>{
  const items=[L('r','Región',{conocido:true,pines:[{x:10,y:20,l:'Antiguo',id:'p'}]}),L('p','Nuevo'),L('t','Taberna',{padre:'Nuevo',conocido:true})];
  assert.deepEqual(items[0].campos.pines,[{x:10,y:20,l:'Antiguo',id:'p'}],'el id se conserva al normalizar');
  assert.equal(Notas.lugarDePin(items,items[0].campos.pines[0]).id,'p');
  assert.equal(Notas.lugarPadre(items,items[1]).id,'r','sin «Dentro de», lo contiene el mapa donde está');
  assert.equal(Notas.lugarPadre(items,items[2]).id,'p');
  assert.equal(Notas.lugarPadreConocido(items,items[2]).id,'r','se salta el que los jugadores no conocen');
});

test('el aspecto de una chincheta solo guarda valores válidos y distintos de los normales',()=>{
  const pin=a=>Notas.norm({id:'r',tipo:'lugar',nombre:'R',campos:{pines:[{x:1,y:2,l:'A',a}]}}).campos.pines[0];
  assert.deepEqual(pin({i:'taberna',t:2.5,p:'b',f:1.3,fo:false,bo:false,so:false}).a,{i:'taberna',t:2.5,p:'b',f:1.3,fo:false,bo:false,so:false});
  assert.equal('a' in pin({t:1,f:1,fo:true,bo:true,so:true,p:'',i:''}),false,'lo normal no se guarda y sin nada no hay aspecto');
  assert.deepEqual(pin({i:'<script>',t:'9',p:'z',f:50,fo:'no',x:1}).a,{f:2},'lo inválido se descarta y los números se acotan');
  assert.deepEqual(pin({t:99}).a,{t:4});assert.deepEqual(pin({t:0}).a,{t:.6});assert.equal('a' in pin('hola'),false);
  assert.deepEqual(pin({cf:'#A8331F',ci:'red',lf:'#fff',lb:'#00ff00;x',ll:'#102030'}).a,{cf:'#a8331f',ll:'#102030'},'los colores, solo #rrggbb');
});

const MT=new Function('window',read('js/combate/mapas-tacticos-core.js')+';return window.MapasTacticos;')({});
test('la cuadrícula de un lugar se normaliza con las mismas unidades, límites y significado que el mapa táctico, y sin ella el campo no existe',()=>{
  const c=v=>Notas.norm({id:'a',tipo:'lugar',nombre:'A',campos:{combate:true,cuadricula:v}}).campos.cuadricula;
  assert.deepEqual(c({w:1600,h:1000,casilla:66.66,offx:300,offy:-5,cuad:false}),{w:1600,h:1000,casilla:66.66,offx:33.36,offy:61.66,cuad:false},'dos decimales, desplazamientos dentro de una casilla');
  assert.equal(c({w:9,h:9,propia:true}).propia,true);assert.equal('propia' in c({w:9,h:9,propia:'si'}),false,'la del dibujo solo se guarda si lo es');
  assert.deepEqual(c({w:1600,h:1000}),{w:1600,h:1000,casilla:70,offx:0,offy:0,cuad:true},'por defecto, la casilla del mapa táctico y visible');
  assert.equal(c({w:1600,h:1000,casilla:2}).casilla,8);assert.equal(c({w:1600,h:1000,casilla:9999}).casilla,400);assert.equal(c({w:1600,h:1000,casilla:'x'}).casilla,70);
  assert.equal(c({w:99999,h:12.9,casilla:50}).w,8192);assert.equal(c({w:99999,h:12.9,casilla:50}).h,12);
  for(const v of [undefined,null,'texto',[],{},{w:0,h:100},{w:100},{w:'a',h:'b'}])assert.equal(c(v),undefined,'sin imagen medida no hay cuadrícula: '+JSON.stringify(v));
  assert.equal('cuadricula' in L('b','Sin').campos,false,'un lugar sin cuadrícula no lleva el campo');
  assert.equal('cuadricula' in Notas.norm({id:'n',tipo:'npc',nombre:'N',campos:{cuadricula:{w:1,h:1}}}).campos,false,'solo los lugares');
  for(const v of [{w:1600,h:1000,casilla:66.66,offx:300,offy:-5,cuad:false},{w:700,h:420,casilla:35.04,offx:10,offy:99.99},{w:2048,h:1100,casilla:400,offx:1e6,offy:.04},{w:300,h:300,casilla:8,offx:7.96,offy:'3'}]){
    const a=c(v),m=MT.normMapa(v);
    assert.deepEqual([a.casilla,a.offx,a.offy,a.cuad,a.w,a.h],[m.casilla,m.offx,m.offy,m.cuad,m.w,m.h],'lo mismo que normMapa: '+JSON.stringify(v));
    assert.deepEqual(c(a),a,'idempotente');}
});
test('las anotaciones del máster se normalizan: texto de hasta 300 caracteres con saltos de línea, color de la lista, tamaño 0,7-2,5, % en 0-100, ids únicos, las vacías no existen y hay un tope',()=>{
  const a=Notas.anotNorm([{id:'a1',x:12.3456,y:-5,t:'  Hola\r\nmundo ',c:'verde',s:1.26},{id:'a1',x:200,y:50,t:'x'.repeat(400),c:'fucsia',s:'1'},{id:'a3',x:1,y:1,t:'   '},{x:1,y:1,t:'sin id',s:9},null,'texto',{id:'<b>',x:1,y:1,t:'id raro',s:.1}]);
  assert.deepEqual(a.map(e=>e.t.length),[13,300,6,7],'las vacías se descartan y el texto se corta a 300');
  assert.deepEqual(a[0],{id:'a1',x:12.35,y:0,t:'  Hola\nmundo ',c:'verde',s:1.3},'\\r\\n pasa a \\n, el % se acota y se redondea, el tamaño a una cifra');
  assert.equal(a[1].x,100);assert.equal(a[1].c,'amarillo','un color que no es de la lista vuelve al normal');assert.equal(a[1].s,1,'un tamaño que no es número vale 1');
  assert.equal(new Set(a.map(e=>e.id)).size,4,'un id repetido o inválido se cambia por uno nuevo');
  assert.equal(a[2].s,2.5);assert.equal(a[3].s,.7);
  assert.equal(Notas.anotNorm(Array.from({length:99},(_,i)=>({id:'n'+i,x:1,y:1,t:'t'+i}))).length,Notas.ANOT_MAX);
  assert.deepEqual(Notas.anotNorm('no es una lista'),[]);assert.equal(Notas.ANOT_COLORES.length,5);
  assert.deepEqual(Notas.anotNorm(a),a,'normalizar dos veces da lo mismo');
  assert.equal(Notas.anotLugarOk('n1abc'),true);assert.equal(Notas.anotLugarOk('pub_n1'),false);assert.equal(Notas.anotLugarOk('N1'),false);assert.equal(Notas.anotLugarOk('a:b'),false);
});

test('el viaje del grupo: orden como La Crónica, paradas seguidas juntas, lo oculto sin lugar ni títulos, y «Hoy»',()=>{
  const lugar=t=>t==='A'?{id:'a'}:t==='B'?{id:'b'}:t==='X'?{oculto:true}:null;
  const S=(id,fecha,ls,x={})=>({id,nombre:'S'+id,fecha,ini:0,num:true,escenas:ls.map(l=>({t:'t'+l,lugar:l})),...x});
  const v=Notas.viaje([S('3','2026-03-01',['A']),S('1','2026-01-01',['A','A','B','?']),S('2','2026-02-01',['X','X','B']),S('0','',['B']),S('9','2026-01-05',['?'])],{lugar,hoy:'a'});
  assert.deepEqual(v.ses.map(s=>s.id),['1','2','3','0'],'por fecha, sin fecha al final; sin paradas no sale');
  assert.deepEqual(v.ses.map(s=>s.n),[1,3,4,5],'el número cuenta también las que no salen (como La Crónica)');
  assert.deepEqual(v.ses[0].paradas,[{lugar:'a',oculto:false,esc:['tA']},{lugar:'b',oculto:false,esc:['tB']}],'seguidas en el mismo lugar, una parada; lo que no es un lugar no cuenta');
  assert.deepEqual(v.ses[1].paradas,[{lugar:'',oculto:true,esc:[]},{lugar:'b',oculto:false,esc:['tB']}],'lo oculto no lleva lugar ni títulos y las seguidas se juntan');
  assert.deepEqual(v.hoy,{lugar:'a',nuevo:true});
  assert.equal(Notas.viaje([S('1','2026-01-01',['A','B'])],{lugar,hoy:'b'}).hoy.nuevo,false,'«Hoy» donde acabó la última parada no es una parada nueva');
  assert.equal(Notas.viaje([S('1','2026-01-01',['A'])],{lugar}).hoy,null);
  const mismaFecha=Notas.viaje([S('b','2026-01-01',['A'],{ini:5}),S('a','2026-01-01',['A'],{ini:9}),S('c','2026-01-01',['A'],{ini:5})],{lugar});
  assert.deepEqual(mismaFecha.ses.map(s=>s.id),['b','c','a'],'a igual fecha, por hora de inicio y luego por id');
  assert.deepEqual(Notas.viaje([S('1','2026-01-01',['A'],{num:false}),S('2','2026-01-02',['A'])],{lugar}).ses.map(s=>s.n),[0,1],'una sesión que no es capítulo no se numera');
  assert.deepEqual(Notas.viaje(null,{}),{ses:[],hoy:null});
});

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
// decode() a veces no termina con el tiempo virtual del navegador sin pantalla (la app, en tiempo real, sí): aquí basta con que la imagen esté cargada
const head=`<script>HTMLImageElement.prototype.decode=function(){return new Promise((ok,ko)=>{if(this.complete&&this.naturalWidth)return ok();this.addEventListener('load',()=>ok());this.addEventListener('error',ko);});};window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(600);
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};fuera();if(ac)new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['hidden']});await wait(100);}   // sin cuenta, el acceso puede abrirse más tarde (con la máquina cargada) y se quedaría con Esc
    PREFS.efectos=false;
    const $m=s=>document.querySelector('#view-mapa '+s),$t=()=>[...document.querySelectorAll('#view-mapa .mp-p')],nom=()=>$t().map(b=>b.querySelector('.mp-l').textContent).sort().join('|');
    const pin=n=>$t().find(b=>b.querySelector('.mp-l').textContent===n),pulsa=async s=>{const b=typeof s==='string'?$m(s):s;if(!b)throw new Error('no hay '+s);b.click();await wait(250);};
    const hasta=async f=>{for(let i=0;i<40&&!f();i++)await wait(100);await wait(100);};   // abrir un mapa descarga y decodifica su imagen: se espera a que llegue, no un tiempo fijo
    const pt=(el,t,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,clientX:x,clientY:y}));
    const toca=async(el,x,y)=>{pt(el,'pointerdown',x,y);pt(el,'pointerup',x,y);await wait(300);};
    const cv=document.createElement('canvas');cv.width=1600;cv.height=1000;const g=cv.getContext('2d');g.fillStyle='#b9c48a';g.fillRect(0,0,1600,1000);const IMG=cv.toDataURL('image/webp',.8);
    Store.campaigns.create('La Corona de Ceniza');if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}
    location.hash='#mapa';await wait(500);
    ok('sin mapas, invita a empezar',$m('.mp-primero')&&!$m('.mp-vacio').hidden);
    const costa=cpNew('lugar','Costa'),ph=cpNew('lugar','Phandalin'),gu=cpNew('lugar','Guarida'),po=cpNew('lugar','El Poni');
    costa.mapa=IMG;ph.mapa=IMG;ph.campos.clase='Pueblo';po.campos.clase='Taberna';ph.campos.padre='Costa';po.campos.padre='Phandalin';gu.campos.padre='Costa';gu.texto='SECRETO';
    costa.campos.pines=[{x:30,y:40,l:'Phandalin'},{x:70,y:60,l:'Guarida'}];ph.campos.pines=[{x:50,y:50,l:'El Poni',id:po.id}];cpDirty=true;cpFlush();
    location.hash='#inicio';await wait(300);location.hash='#mapa';await wait(700);
    ok('abre el mapa principal con sus chinchetas (las antiguas, por nombre)',mapaEstado().V.en===costa.id&&nom()==='Guarida|Phandalin');
    ok('la barra es la común (la placa, arriba en la web) y el mapa no lleva barra propia: Lugares y migas arriba, zoom abajo a la derecha',document.documentElement.classList.contains('libro-placa')&&!$m('.mp-barra')&&!$m('.mp-placa')&&!!$m('.mp-cab [data-mp="indice"]')&&!$m('.mp-zoom').hidden&&document.querySelector('header.bar').getBoundingClientRect().top<70&&document.getElementById('view-mapa').getBoundingClientRect().top===0&&$m('.mp-cab').getBoundingClientRect().top>=document.querySelector('header.bar').getBoundingClientRect().bottom);
    ok('la del lugar con mapa se distingue y la oculta también',pin('Phandalin').classList.contains('map')&&pin('Guarida').classList.contains('ocu'));
    await pulsa(pin('Phandalin'));
    ok('pulsar abre su ficha',!$m('.mp-ficha').hidden&&$m('.mp-ficha h2').textContent==='Phandalin'&&location.hash==='#mapa/'+ph.id);
    await pulsa('[data-mp="entra"]');await hasta(()=>mapaEstado().V.en===ph.id);
    ok('entra en su mapa',mapaEstado().V.en===ph.id&&nom()==='El Poni'&&/Costa.*Phandalin/.test($m('.mp-migas').textContent));
    {const r=$m('.mp-esc').getBoundingClientRect(),e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+2,clientY:r.top+2});$m('.mp-esc').dispatchEvent(e);
      ok('fuera de la imagen, el clic derecho no hace nada (queda el menú normal)',!e.defaultPrevented&&$m('.mp-nuevo').hidden);}
    {const VM=document.getElementById('view-mapa'),EE=$m('.mp-esc'),c0=mapaEstado().cam,w=EE.clientWidth,h=EE.clientHeight,px=(w/2-c0.x)/c0.s,py=(h/2-c0.y)/c0.s;   // la barra baja de la app le quita sitio abajo: la cámara se recoloca sin perder el punto que se miraba
      VM.style.bottom='56px';await wait(100);mapaEstado().recentra(w,h);   // (el navegador sin pantalla no pinta fotogramas: el ResizeObserver no llega, se llama a lo que él llama)
      const c1=mapaEstado().cam;
      ok('al quitarle sitio abajo, el punto que se miraba sigue en el centro y la escala no cambia',EE.clientHeight===h-56&&c1.s===c0.s&&Math.abs((EE.clientWidth/2-c1.x)/c1.s-px)<1&&Math.abs((EE.clientHeight/2-c1.y)/c1.s-py)<1);VM.style.bottom='';await wait(300);}
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await hasta(()=>mapaEstado().V.en===costa.id);
    ok('Esc sube al mapa que lo contiene',mapaEstado().V.en===costa.id);
    // colocar: crear pulsando en el mapa y mover arrastrando
    await pulsa('[data-mp="edit"]');const r=$m('.mp-esc').getBoundingClientRect();await toca($m('.mp-esc'),r.left+r.width*.5,r.top+r.height*.4);
    const f=$m('.mp-nuevo');ok('en «Colocar», pulsar en el mapa pregunta el lugar',!f.hidden);
    f.elements.n.value='Torre';f.elements.c.value='Torre';f.requestSubmit();await wait(400);
    const to=CP.find(x=>x.nombre==='Torre'),pq=()=>costa.campos.pines.find(q=>q.id===to.id);
    ok('se crea oculto, dentro de este mapa y con su chincheta',to&&!Notas.lugarConocido(to)&&to.campos.padre==='Costa'&&pq());
    const x0=pq().x,b=pin('Torre'),br=b.getBoundingClientRect(),bx=br.left+22,by=br.top+22;
    pt(b,'pointerdown',bx,by);pt($m('.mp-esc'),'pointermove',bx+60,by+10);pt($m('.mp-esc'),'pointermove',bx+90,by+10);pt($m('.mp-esc'),'pointerup',bx+90,by+10);await wait(300);
    ok('arrastrar la mueve y se guarda',pq().x>x0+1&&JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===costa.id).campos.pines.some(q=>q.id===to.id&&q.x===pq().x));
    await pulsa('[data-mp="edit"]');
    // el aspecto de cada chincheta y el clic derecho
    const dot=n=>pin(n).querySelector('.mp-d').getBoundingClientRect(),lab=n=>pin(n).querySelector('.mp-l'),pph=()=>costa.campos.pines.find(q=>q.l==='Phandalin'),ent=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));};
    await pulsa(pin('Phandalin'));
    ok('la ficha lleva «Chincheta en este mapa», plegada al principio',(d=>d&&!d.open)($m('.mp-ficha .mp-det')));
    $m('.mp-det').open=true;await wait(100);
    const rg0=$m('[data-mpa="t"]');ent(rg0,'3');await wait(150);
    ok('el tamaño se ve al momento: círculo ×3 (medidas reales, no escalado) y botón ×3',(()=>{const d=dot('Phandalin'),b=pin('Phandalin').getBoundingClientRect();return Math.abs(d.width-102)<1&&Math.abs(b.width-132)<1;})());
    await wait(1500);
    ok('el tamaño se guarda (con retardo) y la barra sigue siendo la misma (no se rehace la ficha, así no pierde el foco)',pph().a&&pph().a.t===3&&JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===costa.id).campos.pines.some(q=>q.l==='Phandalin'&&q.a&&q.a.t===3)&&$m('[data-mpa="t"]')===rg0);
    await pulsa('[data-mp="pini"][data-v="taberna"]');
    ok('elegir un icono lo cambia (el anillo de «tiene mapa» se conserva) y se guarda',pph().a.i==='taberna'&&pin('Phandalin').classList.contains('map')&&/^M6 8h9/.test(pin('Phandalin').querySelector('.mp-d path').getAttribute('d'))&&$m('[data-mp="pini"][data-v="taberna"]').getAttribute('aria-pressed')==='true');
    {const lados={a:(l,d)=>l.bottom<=d.top+1,b:(l,d)=>l.top>=d.bottom-1,d:(l,d)=>l.left>=d.right-1,i:(l,d)=>l.right<=d.left+1};
      for(const z of 'abdi'){ent($m('[data-mpa="p"]'),z);await wait(50);ok('el letrero va '+({a:'arriba',b:'abajo',d:'a la derecha',i:'a la izquierda'})[z]+', fuera de la chincheta crecida',lab('Phandalin').dataset.s===z&&lados[z](lab('Phandalin').getBoundingClientRect(),dot('Phandalin'))&&pph().a.p===z);}}
    ent($m('[data-mpa="p"]'),'o');await wait(50);
    ok('oculto: el letrero no se ve y el botón conserva su nombre accesible',pph().a.p==='o'&&getComputedStyle(lab('Phandalin')).display==='none'&&/Phandalin/.test(pin('Phandalin').getAttribute('aria-label')));
    ent($m('[data-mpa="p"]'),'');ent($m('[data-mpa="f"]'),'1.5');
    for(const k of ['fo','bo','so'])$m('[data-mpa="'+k+'"]').click();await wait(100);
    ok('sin fondo, borde ni sombra: solo la letra (con contorno claro), más grande',pph().a.fo===false&&pph().a.bo===false&&pph().a.so===false&&lab('Phandalin').matches('.sf.sb.ss')&&getComputedStyle(lab('Phandalin')).backgroundColor==='rgba(0, 0, 0, 0)'&&parseFloat(getComputedStyle(lab('Phandalin')).fontSize)>=19&&getComputedStyle(lab('Phandalin')).webkitTextStrokeWidth==='3px');
    await pulsa('[data-mp="pint"][data-d="1"]');ok('«+» agranda un poco más',pph().a.t===3.2);
    await pulsa('[data-mp="edit"]');{const b=pin('Phandalin'),br=b.getBoundingClientRect(),bx=br.left+br.width/2,by=br.top+br.height/2,x1=pph().x;
      pt(b,'pointerdown',bx,by);pt($m('.mp-esc'),'pointermove',bx+40,by);pt($m('.mp-esc'),'pointermove',bx+80,by);pt($m('.mp-esc'),'pointerup',bx+80,by);await wait(300);
      ok('mover la chincheta conserva su aspecto',pph().x>x1+1&&pph().a&&pph().a.t===3.2&&pph().a.i==='taberna'&&pph().a.fo===false);}
    $m('.mp-det')&&($m('.mp-det').open=false);{const br=pin('Phandalin').getBoundingClientRect();await toca(pin('Phandalin'),br.left+br.width/2,br.top+br.height/2);}
    ok('en «Colocar», pulsar una chincheta abre su ficha con el aspecto desplegado',!$m('.mp-ficha').hidden&&mapaEstado().V.sel===ph.id&&$m('.mp-ficha .mp-det').open);
    await pulsa('[data-mp="edit"]');await pulsa(pin('Phandalin'));
    {const cs=(e)=>getComputedStyle(e),D=()=>pin('Phandalin').querySelector('.mp-d'),au=k=>$m('[data-mp="pinauto"][data-v="'+k+'"]');
      ent($m('[data-mpa="cf"]'),'#ffe060');await wait(50);
      ok('el color de fondo se ve al momento y el icono sale oscuro para leerse',cs(D()).backgroundColor==='rgb(255, 224, 96)'&&cs(D()).color==='rgb(43, 29, 16)'&&pph().a.cf==='#ffe060'&&au('cf').getAttribute('aria-pressed')==='false'&&$m('[data-mpa="ci"]').value==='#2b1d10');
      ent($m('[data-mpa="ci"]'),'#0000ff');ent($m('[data-mpa="cb"]'),'#ff0000');await wait(50);
      ok('icono y borde, también',cs(D()).color==='rgb(0, 0, 255)'&&cs(D()).borderTopColor==='rgb(255, 0, 0)');
      ent($m('[data-mpa="lf"]'),'#27477a');ent($m('[data-mpa="lb"]'),'#00ff00');await wait(50);
      ok('el letrero toma su fondo y su borde (y los enciende si estaban quitados) con la letra legible',(c=>c.backgroundColor==='rgb(39, 71, 122)'&&c.borderTopColor==='rgb(0, 255, 0)'&&c.color==='rgb(255, 255, 255)')(cs(lab('Phandalin')))&&!('fo' in pph().a)&&!('bo' in pph().a)&&$m('[data-mpa="fo"]').checked);
      au('cf').click();await wait(50);
      ok('«Auto» quita solo ese color',!('cf' in pph().a)&&pph().a.cb==='#ff0000'&&au('cf').getAttribute('aria-pressed')==='true');}
    await pulsa('[data-mp="pinreset"]');
    ok('«Volver al aspecto normal» quita todo (y no queda aspecto guardado)',!('a' in pph())&&lab('Phandalin').className==='mp-l noi18n'&&$m('[data-mpa="t"]').value==='1'&&pin('Phandalin').style.getPropertyValue('--t')==='1');
    // clic derecho: lugar nuevo en el punto exacto, sin entrar en «Colocar»
    const faro=cpNew('lugar','Faro');faro.campos.padre='Costa';cpDirty=true;cpFlush();location.hash='#inicio';await wait(300);location.hash='#mapa/'+costa.id;await wait(800);
    const ES=()=>$m('.mp-esc'),clic=(x,y,el)=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y});(el||ES()).dispatchEvent(e);return e;},abajo=(fx,fy)=>{const r=ES().getBoundingClientRect(),c=mapaEstado().cam,x=r.left+r.width*fx,y=r.top+r.height*fy;return {x,y,px:(x-r.left-c.x)/c.s/1600*100,py:(y-r.top-c.y)/c.s/1000*100};};
    {const o=abajo(.2,.8),e=clic(o.x,o.y);
      ok('clic derecho en un punto vacío cancela el menú del navegador y abre el cuadro del lugar nuevo, sin «Colocar»',e.defaultPrevented&&!$m('.mp-nuevo').hidden&&!mapaEstado().V.edit);
      ok('el cuadro ofrece los lugares del mapa sin colocar',[...document.querySelectorAll('#view-mapa .mp-nuevo [data-mp="ponaqui"]')].map(b=>b.textContent).join()==='Faro');
      await pulsa('.mp-nuevo [data-mp="ponaqui"]');const pf=costa.campos.pines.find(q=>q.id===faro.id);
      ok('«Faro» queda en ese punto (el evento da el clic en píxeles enteros), elegido y con su ficha abierta',pf&&Math.abs(pf.x-o.px)<.1&&Math.abs(pf.y-o.py)<.1&&mapaEstado().V.sel===faro.id&&$m('.mp-ficha h2').textContent==='Faro'&&$m('.mp-nuevo').hidden);}
    {const o=abajo(.8,.2);clic(o.x,o.y);const f2=$m('.mp-nuevo');f2.elements.n.value='Atalaya';f2.elements.c.value='Torre';f2.requestSubmit();await wait(400);
      const at=CP.find(x=>x.nombre==='Atalaya'),pa=at&&costa.campos.pines.find(q=>q.id===at.id);
      ok('crear con nombre nuevo coloca el lugar en el punto, oculto para los jugadores y con su ficha',pa&&Math.abs(pa.x-o.px)<.1&&Math.abs(pa.y-o.py)<.1&&!Notas.lugarConocido(at)&&mapaEstado().V.sel===at.id);}
    {const mu=cpNew('lugar','Muelle'),o=abajo(.5,.9);clic(o.x,o.y);const f3=$m('.mp-nuevo');f3.elements.n.value='muelle';f3.requestSubmit();await wait(300);const pm=costa.campos.pines.find(q=>q.id===mu.id);
      ok('si el nombre es de un lugar que ya existe, se coloca ese en el punto (no se duplica)',pm&&Math.abs(pm.x-o.px)<.1&&CP.filter(x=>x.tipo==='lugar'&&x.nombre.toLowerCase()==='muelle').length===1&&mapaEstado().V.sel===mu.id);}
    $m('[data-mp="cierra"]').click();await wait(200);
    clic(0,0,pin('Phandalin'));await wait(300);
    ok('clic derecho sobre una chincheta abre su ficha con «Chincheta en este mapa» desplegado',mapaEstado().V.sel===ph.id&&$m('.mp-ficha .mp-det').open&&$m('.mp-nuevo').hidden);
    {const ptt=(el,t,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',button:0,clientX:x,clientY:y})),o=abajo(.3,.85);
      ptt(ES(),'pointerdown',o.x,o.y);ptt(ES(),'pointerup',o.x,o.y);await wait(700);
      ok('un toque corto no abre el cuadro',$m('.mp-nuevo').hidden);
      ptt(ES(),'pointerdown',o.x,o.y);ptt(ES(),'pointermove',o.x+30,o.y);await wait(700);ptt(ES(),'pointerup',o.x+30,o.y);
      ok('arrastrar con el dedo no lo abre',$m('.mp-nuevo').hidden);
      ptt(ES(),'pointerdown',o.x,o.y);await wait(700);
      ok('una pulsación larga (500 ms sin moverse) abre el cuadro en ese punto',!$m('.mp-nuevo').hidden);
      const sel0=mapaEstado().V.sel;ptt(ES(),'pointerup',o.x,o.y);await wait(300);
      ok('y al soltar no hay además el toque normal (ni se cierra la ficha ni se cambia lo elegido)',!$m('.mp-nuevo').hidden&&mapaEstado().V.sel===sel0);
      $m('.mp-nuevo [data-mp="cancela"]').click();await wait(100);}
    // anotaciones del máster: papel sobre el mapa, solo del máster y fuera de la nota del lugar
    {const AN=()=>anGet(costa.id),nts=()=>[...document.querySelectorAll('#view-mapa .mp-an .mp-a')],ed=()=>$m('.mp-an .mp-a.ed textarea'),zi=e=>+getComputedStyle(e).zIndex,ALM=()=>JSON.parse(Store.get('camp-anot-v1')||'{"l":{}}').l,
        tecla=(el,k,x={})=>{const e=new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...x});el.dispatchEvent(e);return e;},escribe=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},
        btn=i=>nts()[i].querySelector('.mp-ab');
      document.documentElement.classList.remove('cargando');   // sin sesión la pantalla de carga sigue puesta y oculta la página (visibility:hidden): sin verla, los campos no pueden tener el foco
      if($m('[data-mp="cierra"]'))$m('[data-mp="cierra"]').click();await wait(200);
      ok('sin ninguna anotación, el botón «Anotaciones» no sale',!!$m('[data-mp="anver"]')&&$m('[data-mp="anver"]').hidden&&!nts().length);
      await pulsa('[data-mp="edit"]');
      ok('«Colocar» ofrece Lugar o Anotación dentro del mismo recuadro (sin barras nuevas)',[...document.querySelectorAll('#view-mapa .mp-nota [data-mp="mo"]')].map(b=>b.textContent+b.getAttribute('aria-pressed')).join()==='Lugartrue,Anotaciónfalse'&&document.querySelectorAll('#view-mapa .mp-nota').length===1);
      await pulsa('.mp-nota [data-mp="mo"][data-v="a"]');
      ok('al elegir «Anotación» el recuadro lo dice y no ofrece lo de los lugares',$m('.mp-nota [data-v="a"]').getAttribute('aria-pressed')==='true'&&/anotación/.test($m('.mp-nota p').textContent)&&!$m('.mp-nota [data-mp="colocar"]'));
      {const o=abajo(.3,.3);await toca(ES(),o.x,o.y);
        ok('con «Anotación», pulsar el mapa crea una nota en ese punto y se escribe ahí mismo: editor con el foco y sin ventanas',AN().length===1&&Math.abs(AN()[0].x-o.px)<.1&&Math.abs(AN()[0].y-o.py)<.1&&!!ed()&&document.activeElement===ed()&&!document.querySelector('dialog[open]')&&$m('.mp-nuevo').hidden&&!$m('.mp-nota [data-mp="colocar"]'));}
      escribe(ed(),'Cuidado: TRAMPA-SECRETA\\nbajo la alfombra');
      ok('al escribir, la nota ya lleva el texto (se guarda con retardo)',AN()[0].t==='Cuidado: TRAMPA-SECRETA\\nbajo la alfombra');
      ok('Mayús+Intro salta de línea (no guarda ni cierra)',!tecla(ed(),'Enter',{shiftKey:true}).defaultPrevented&&!!ed());
      ok('Intro guarda y cierra el editor',tecla(ed(),'Enter').defaultPrevented&&!ed()&&nts().length===1&&/TRAMPA/.test(nts()[0].textContent)&&getComputedStyle(nts()[0].querySelector('.mp-at')).whiteSpace==='pre-wrap');
      ok('queda en su almacén y no en la nota del lugar, ni en las notas guardadas',ALM()[costa.id][0].t==='Cuidado: TRAMPA-SECRETA\\nbajo la alfombra'&&!JSON.stringify(costa).includes('TRAMPA')&&!JSON.stringify(CP).includes('TRAMPA')&&!(Store.get(CPKEY)||'').includes('TRAMPA'));
      ok('el botón «Anotaciones» sale, apretado; la nota va sobre el recorrido y bajo las chinchetas y deja pasar el puntero fuera de sí',!$m('[data-mp="anver"]').hidden&&$m('[data-mp="anver"]').getAttribute('aria-pressed')==='true'&&zi($m('.mp-ruta'))===1&&zi($m('.mp-an'))===1&&zi($m('.mp-pins'))===2&&!!($m('.mp-ruta').compareDocumentPosition($m('.mp-an'))&4)&&getComputedStyle($m('.mp-an')).pointerEvents==='none'&&getComputedStyle(nts()[0]).pointerEvents==='auto');
      ok('no es una chincheta (rectángulo con esquina doblada, no un círculo) y su botón dice qué es',btn(0).getBoundingClientRect().width>btn(0).getBoundingClientRect().height&&getComputedStyle(btn(0),'::after').content!=='none'&&/^Anotación: Cuidado/.test(btn(0).getAttribute('aria-label')));
      // mover (en «Colocar») y abrir con una pulsación
      {const b=btn(0),br=b.getBoundingClientRect(),bx=br.left+12,by=br.top+12,x0=AN()[0].x;
        pt(b,'pointerdown',bx,by);pt(ES(),'pointermove',bx+60,by+30);pt(ES(),'pointermove',bx+90,by+30);pt(ES(),'pointerup',bx+90,by+30);await wait(300);
        ok('arrastrarla en «Colocar» la mueve y se guarda, sin mover el mapa',AN()[0].x>x0+1&&ALM()[costa.id][0].x===Math.round(AN()[0].x*100)/100&&!ES().classList.contains('mueve'));}
      {const b=btn(0),br=b.getBoundingClientRect();await toca(b,br.left+12,br.top+12);}
      ok('pulsarla (también en «Colocar») abre el editor con su texto',!!ed()&&ed().value.startsWith('Cuidado')&&document.activeElement===ed());
      escribe(ed(),'otra cosa');$m('.mp-sw[data-v="azul"]').click();await pulsa('[data-mp="ans"][data-d="1"]');
      ok('el color y el tamaño se ven al momento; el color elegido lleva una marca, no solo color',AN()[0].c==='azul'&&AN()[0].s===1.2&&nts()[0].classList.contains('c-azul')&&nts()[0].style.getPropertyValue('--s')==='1.2'&&$m('.mp-sw[data-v="azul"]').getAttribute('aria-pressed')==='true'&&$m('.mp-sw[data-v="amarillo"]').getAttribute('aria-pressed')==='false'&&getComputedStyle($m('.mp-sw[data-v="azul"] .mp-i')).opacity==='1'&&getComputedStyle($m('.mp-sw[data-v="rosa"] .mp-i')).opacity==='0');
      ok('Esc cancela el cambio (texto, color y tamaño) y no cierra nada más: «Colocar» sigue puesto',tecla(ed(),'Escape').defaultPrevented&&!ed()&&AN()[0].t.startsWith('Cuidado')&&AN()[0].c==='amarillo'&&AN()[0].s===1&&mapaEstado().V.edit===true&&ALM()[costa.id][0].c==='amarillo');
      {const b=btn(0),br=b.getBoundingClientRect();await toca(b,br.left+12,br.top+12);}
      $m('.mp-sw[data-v="verde"]').click();await pulsa('[data-mp="ans"][data-d="1"]');await pulsa('[data-mp="ans"][data-d="1"]');await pulsa('[data-mp="anok"]');
      ok('«Listo» guarda color y tamaño',!ed()&&AN()[0].c==='verde'&&AN()[0].s===1.4&&ALM()[costa.id][0].c==='verde'&&ALM()[costa.id][0].s===1.4);
      // sin texto no existe; Esc en una nueva la deja sin crear; Borrar
      {const o=abajo(.7,.35);await toca(ES(),o.x,o.y);tecla(ed(),'Enter');await wait(100);
        ok('una nota vacía se elimina',AN().length===1&&nts().length===1);
        await toca(ES(),o.x,o.y);escribe(ed(),'borrador');tecla(ed(),'Escape');await wait(100);
        ok('Esc en una nueva la deja sin crear',AN().length===1&&ALM()[costa.id].length===1);
        await toca(ES(),o.x,o.y);escribe(ed(),'borrar esta');await pulsa('[data-mp="anborra"]');
        ok('«Borrar» la quita del mapa y del almacén',AN().length===1&&nts().length===1&&ALM()[costa.id].length===1&&!JSON.stringify(ALM()).includes('borrar esta'));
        await toca(ES(),o.x,o.y);escribe(ed(),'Al fondo, SEGUNDA');const o2=abajo(.4,.7);tecla(ed(),'Enter');}
      {const b=btn(0),br=b.getBoundingClientRect();await toca(b,br.left+12,br.top+12);escribe(ed(),'TRAMPA-SECRETA, editada');const o=abajo(.9,.9);await toca(ES(),o.x,o.y);
        ok('en «Anotación», pulsar el mapa vacío con el editor abierto lo guarda y lo cierra, sin crear otra nota',!ed()&&AN().length===2&&AN().some(a=>a.t==='TRAMPA-SECRETA, editada')&&ALM()[costa.id].some(a=>a.t==='TRAMPA-SECRETA, editada'));}
      await pulsa('[data-mp="edit"]');await pulsa('[data-mp="mas"]');
      // fuera de «Colocar»: arrastrarla mueve el mapa y la rueda acerca, como en cualquier otro punto
      {const b=btn(0),br=b.getBoundingClientRect(),c0={...mapaEstado().cam},x0=AN()[0].x;
        pt(b,'pointerdown',br.left+12,br.top+12);pt(ES(),'pointermove',br.left-28,br.top+12);pt(ES(),'pointermove',br.left-68,br.top+12);pt(ES(),'pointerup',br.left-68,br.top+12);await wait(200);
        ok('arrastrarla fuera de «Colocar» mueve el mapa, no la nota, y no la abre',mapaEstado().cam.x!==c0.x&&AN()[0].x===x0&&!ed());
        const s0=mapaEstado().cam.s,r1=btn(0).getBoundingClientRect();btn(0).dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-300,clientX:r1.left+10,clientY:r1.top+10}));await wait(100);
        ok('la rueda sobre una nota sigue acercando el mapa',mapaEstado().cam.s>s0);await pulsa('[data-mp="entero"]');await wait(500);}
      // clic derecho en un punto vacío: «Anotación aquí»
      {const o=abajo(.15,.85),e=clic(o.x,o.y);
        ok('el cuadro del clic derecho ofrece «Anotación aquí»',e.defaultPrevented&&!$m('.mp-nuevo').hidden&&/Anotación aquí/.test($m('.mp-nuevo [data-mp="anaqui"]').textContent));
        await pulsa('.mp-nuevo [data-mp="anaqui"]');
        ok('«Anotación aquí» pone una nota en ese punto, se escribe ahí y cierra el cuadro',AN().length===3&&Math.abs(AN()[2].x-o.px)<.1&&Math.abs(AN()[2].y-o.py)<.1&&!!ed()&&$m('.mp-nuevo').hidden);
        escribe(ed(),'Tercera');tecla(ed(),'Enter');await wait(100);}
      // ocultar todas y alejar
      await pulsa('[data-mp="anver"]');
      ok('«Anotaciones» las oculta todas y queda sin apretar',!nts().length&&$m('[data-mp="anver"]').getAttribute('aria-pressed')==='false'&&AN().length===3);
      await pulsa('[data-mp="anver"]');ok('y las vuelve a mostrar',nts().length===3&&$m('[data-mp="anver"]').getAttribute('aria-pressed')==='true');
      for(let i=0;i<4;i++)await pulsa('[data-mp="menos"]');
      ok('al alejar mucho se reducen a un puntito (sin texto a la vista) y siguen siendo botones con nombre',nts().length===3&&nts().every(n=>n.classList.contains('pt')&&getComputedStyle(n.querySelector('.mp-at')).display==='none'&&n.querySelector('.mp-ab').getBoundingClientRect().width<=30&&/^Anotación: /.test(n.querySelector('.mp-ab').getAttribute('aria-label'))));
      {const b=btn(0),br=b.getBoundingClientRect();await toca(b,br.left+14,br.top+14);}
      ok('un puntito se abre al pulsarlo (con el editor completo)',!!ed()&&!$m('.mp-an .mp-a.ed').classList.contains('pt'));
      tecla(ed(),'Escape');await pulsa('[data-mp="entero"]');await wait(300);
      ok('al volver a verlo entero, otra vez con su texto',nts().every(n=>!n.classList.contains('pt')&&getComputedStyle(n.querySelector('.mp-at')).display!=='none'));
      // el teclado: el botón de la nota se enfoca y Intro la abre; en «Colocar» las flechas la mueven
      btn(0).focus();btn(0).click();
      ok('con el teclado, Intro sobre la nota la abre',!!ed());tecla(ed(),'Escape');ok('y Esc devuelve el foco a la nota',document.activeElement===btn(0));
      // anotaciones de otro mapa, y sincronización del máster: ida y vuelta, otro dispositivo y sin perder el foco
      anPon(ph.id,{id:'enl1',x:20,y:20,t:'PUBLICADO-SECRETO',c:'rosa',s:1},false);
      const A1=Notas.anotNorm(AN()),snap0=scSnapshot();   // lo que sale de aquí va normalizado (% a dos decimales)
      ok('el máster sube una fila por mapa («anm:<lugar>»), aparte de la nota',JSON.stringify(snap0['anm:'+costa.id].a)===JSON.stringify(A1)&&!!snap0['anm:'+ph.id]&&!('anm:'+gu.id in snap0)&&Sincro.CLAVE.test('anm:'+costa.id));
      anQuita(costa.id);ok('quitar las de un mapa deja su fila vacía en el almacén',!AN().length&&!ALM()[costa.id]);
      SC.l=Sincro.editar(Sincro.vacio(),'anm:'+costa.id,snap0['anm:'+costa.id],5).l;scApply({bajados:['anm:'+costa.id],borrados:[]});await wait(300);
      ok('ida y vuelta por la sincronización: lo que baja de la cuenta es lo que se subió, se ve en el mapa y se guarda en el almacén',JSON.stringify(AN())===JSON.stringify(A1)&&nts().length===3&&JSON.stringify(ALM()[costa.id])===JSON.stringify(A1));
      anLoad();ok('al recargar el almacén siguen ahí',JSON.stringify(AN())===JSON.stringify(A1)&&anGet(ph.id)[0].t==='PUBLICADO-SECRETO');
      {const b=btn(0),br=b.getBoundingClientRect();await toca(b,br.left+12,br.top+12);const t0=ed();t0.value='escribiendo…';t0.dispatchEvent(new Event('input',{bubbles:true}));
        const el=snap0['anm:'+costa.id].a.map(a=>a.id===A1[1].id?{...a,t:'Cambio remoto'}:a);
        SC.l=Sincro.editar(SC.l,'anm:'+costa.id,{a:el},9).l;scApply({bajados:['anm:'+costa.id],borrados:[]});await wait(300);
        ok('si llegan datos de otro dispositivo mientras se escribe, no se pierde el foco ni lo escrito, y el cambio ajeno queda',ed()===t0&&document.activeElement===t0&&t0.value==='escribiendo…'&&AN().some(a=>a.t==='Cambio remoto'));
        tecla(ed(),'Escape');await wait(100);}
      scApply({bajados:[],borrados:['anm:'+costa.id]});await wait(300);
      ok('otro dispositivo las quita todas: desaparecen del mapa y del almacén',!AN().length&&!nts().length&&!ALM()[costa.id]);
      anDesdeNube(costa.id,A1);location.hash='#inicio';await wait(300);location.hash='#mapa/'+costa.id;await wait(800);
    }
    // seguridad: el texto de una anotación no está en NADA de lo que un jugador puede leer (las políticas de lectura de supabase/*.sql), aunque la ficha del lugar esté compartida entera
    {const sql=async f=>await(await fetch('/supabase/'+f)).text(),re=p=>new RegExp('^'+p.split('%').join('.*')+'$'),
        pol=t=>{const x=t.slice(t.indexOf("= 'jugador'"));return {like:[...x.matchAll(/clave like '([^']+)'/g)].map(m=>m[1]),igual:[...x.matchAll(/clave = '([^']+)'/g)].map(m=>m[1])};};
      const archivos=['jugadores.sql','personajes.sql','diario-personaje.sql','reservados-cronica.sql'],P={};for(const f of archivos)P[f]=pol(await sql(f));
      ok('las políticas de lectura de los jugadores se han leído de verdad y ninguna deja leer «anm:»',archivos.every(f=>P[f].like.length>=3&&P[f].like.includes('pub:%')&&!P[f].like.concat(P[f].igual).some(p=>re(p).test('anm:'+costa.id)))&&!(await sql('reservados-cronica.sql')).includes('anm'));
      const v0=[costa.visibilidad,costa.campos.vermapa,gu.visibilidad,ph.campos.vermapa];   // costa: ficha compartida entera («jugadores»); Guarida: por enlace; Phandalin: el máster publica su mapa (vermapa)
      costa.visibilidad='jugadores';costa.campos.vermapa=true;gu.visibilidad='enlace';ph.campos.vermapa=true;anPon(gu.id,{id:'enl2',x:5,y:5,t:'ENLACE-SECRETO',c:'azul',s:1},false);
      const sn=scSnapshot();
      ok('el máster sí sube la fila de anotaciones de cada mapa (con su texto)',/TRAMPA-SECRETA/.test(JSON.stringify(sn['anm:'+costa.id]))&&/PUBLICADO-SECRETO/.test(JSON.stringify(sn['anm:'+ph.id]))&&/ENLACE-SECRETO/.test(JSON.stringify(sn['anm:'+gu.id])));
      for(const f of archivos){const {like,igual}=P[f],lee=Object.entries(sn).filter(([k])=>like.some(p=>re(p).test(k))||igual.includes(k)),t=JSON.stringify(lee);
        ok('con la ficha compartida entera (jugadores y enlace) y el mapa publicado, lo que deja leer '+f+' no lleva el texto de ninguna anotación',lee.length>5&&lee.some(([k])=>k==='nota:'+costa.id)&&lee.some(([k])=>k==='nota:'+gu.id)&&lee.some(([k])=>k==='pub:'+ph.id&&!!sn[k].mapa)&&!lee.some(([k])=>k.startsWith('anm'))&&!/TRAMPA-SECRETA|PUBLICADO-SECRETO|ENLACE-SECRETO|Tercera|SEGUNDA/.test(t));}
      [costa.visibilidad,costa.campos.vermapa,gu.visibilidad,ph.campos.vermapa]=v0;anQuita(gu.id);
      ok('ni el buscador ni la paleta encuentran nada de ellas, ni salen en las notas guardadas',!Indice.busca('TRAMPA',20).res.length&&!Notas.buscar(CP,'TRAMPA').length&&!JSON.stringify(Notas.guardar(CP)).includes('TRAMPA'));
    }
    // cuadrícula del mapa de combate (solo máster): se guarda en el lugar, se dibuja bajo lo demás, se ve al momento y «Usar en el combate» la lleva al combate (js/combate/mapa-tactico.js)
    {const D=()=>$m('.mp-cuadr'),G=()=>costa.campos.cuadricula,rej=()=>$m('.mp-rej'),zi=e=>+getComputedStyle(e).zIndex,dr=c=>{const p=rej().querySelector('path.'+c);return p?p.getAttribute('d'):'';},Mn=c=>c.split('M').length-1,
        ent2=(k,v,tipo)=>{const i=document.querySelector('#view-mapa .mp-cuadr [data-mpg="'+k+'"][type="'+(tipo||'range')+'"]');i.value=v;i.dispatchEvent(new Event(tipo==='number'?'change':'input',{bubbles:true}));},
        abreFicha=async()=>{location.hash='#inicio';await wait(300);location.hash='#mapa/'+costa.id;await wait(800);$m('.mp-migas [aria-current]').click();await wait(300);},
        sinTodo=()=>JSON.stringify([state.creatures,state.order,state.turnIdx,state.round,state.active]),Q2=s=>document.querySelector(s),nMapas=()=>state.mapasTacticos.length;
      costa.campos.combate=false;cpDirty=true;cpFlush();await abreFicha();
      ok('sin «Sirve como mapa de combate» no hay apartado «Cuadrícula», ni «Usar en el combate», ni dibujo',!D()&&!$m('[data-mp="usacb"]')&&!$m('.mp-rej path'));
      $m('[data-mpc="combate"]').click();await wait(300);
      ok('al marcarlo sale «Cuadrícula» plegado (como «Chincheta en este mapa»), con «Usar en el combate»; aún sin guardar ni dibujar nada',!!D()&&!D().open&&D().classList.contains('mp-det')&&D().querySelector('summary').textContent==='Cuadrícula'&&!!D().querySelector('[data-mp="usacb"]')&&!G()&&!$m('.mp-rej path'));
      D().open=true;await wait(100);
      $m('[data-mpc="clase"]').dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
      ok('el desplegable recuerda que está abierto aunque se rehaga la ficha',!!D()&&D().open);
      $m('[data-mpg="cuad"]').click();await wait(200);
      ok('«Ver la cuadrícula» la guarda con la casilla de siempre, en píxeles de la imagen, y se dibuja con las casillas correctas (22 × 14: 23 + 15 líneas)',JSON.stringify(G())==='{"w":1600,"h":1000,"casilla":70,"offx":0,"offy":0,"cuad":true}'&&Mn(dr('s'))===38&&dr('s')===dr('l')&&JSON.stringify(JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===costa.id).campos.cuadricula)===JSON.stringify(G()));
      ent2('casilla','50');ent2('offx','20');
      ok('los controles cambian la cuadrícula al momento: casilla 50 y desplazamiento 20 dan 31 × 20 casillas, que se dicen con sus metros, y la primera línea cae en el píxel 20',G().casilla===50&&G().offx===20&&Mn(dr('s'))===32+21&&/31 × 20 casillas/.test($m('[data-gv="info"]').textContent)&&/46,5 × 30 metros/.test($m('[data-gv="info"]').textContent)&&dr('s').startsWith('M20 0V'));
      $m('[data-mp="gaj"][data-k="offy"][data-d="1"]').click();await wait(100);$m('[data-mp="gaj"][data-k="offy"][data-d="1"]').click();await wait(100);$m('[data-mp="gaj"][data-k="casilla"][data-d="-1"]').click();await wait(100);$m('[data-mp="gaj"][data-k="casilla"][data-d="1"]').click();await wait(100);
      ok('«+» y «−» ajustan con pasos finos (0,5 px) y los controles de la misma fila siguen al valor',G().offy===1&&G().casilla===50&&document.querySelector('#view-mapa .mp-cuadr [data-mpg="offy"][type="number"]').value==='1');
      ent2('casilla','66.66','number');ent2('offx','300','number');
      {const r=MapasTacticos.normMapa({w:1600,h:1000,casilla:66.66,offx:300,offy:1});
        ok('escribir el número exacto vale igual: dos decimales en la casilla y el desplazamiento dentro de una casilla, como en el mapa táctico',G().casilla===66.66&&G().offx===r.offx&&r.offx===33.36&&G().offy===1&&['casilla','offx','offy','cuad'].every(k=>JSON.stringify(Notas.norm(costa).campos.cuadricula[k])===JSON.stringify(MapasTacticos.normMapa({...G()})[k])));}
      ent2('casilla','50');ent2('offx','20');ent2('offy','10');
      ok('se dibuja tras la lámina y bajo recorrido (1), anotaciones (1) y chinchetas (2), sin captar el puntero; solo el máster tiene el SVG con líneas',zi(rej())===0&&zi($m('.mp-ruta'))===1&&zi($m('.mp-an'))===1&&zi($m('.mp-pins'))===2&&!!($m('.mp-lams').compareDocumentPosition(rej())&4)&&getComputedStyle(rej()).pointerEvents==='none'&&getComputedStyle(rej().querySelector('path.l')).vectorEffect==='non-scaling-stroke');
      {const d0=dr('s'),t0=rej().firstChild.getAttribute('transform');await pulsa('[data-mp="mas"]');
        ok('sigue a la cámara sin rehacerse (solo cambia su transform)',rej().firstChild.getAttribute('transform')!==t0&&dr('s')===d0);
        const cerca=(ent2('casilla','8'),Mn(dr('s')));for(let i=0;i<4;i++)await pulsa('[data-mp="menos"]');const lejos=Mn(dr('s'));
        ok('con casillas pequeñas, al alejar se aligera: se dibuja una línea de cada varias casillas (nunca miles)',cerca>300&&lejos<cerca*.6&&lejos>20);
        ent2('casilla','50');ent2('offx','20');ent2('offy','10');await pulsa('[data-mp="entero"]');await wait(300);}   // (con casillas de 8 px los desplazamientos se reducen a una casilla: se vuelven a poner)
      ok('«Usar en el combate» sale en el apartado y en la ficha del lugar cuando su mapa no está abierto',!!$m('.mp-cuadr [data-mp="usacb"]'));
      // otra imagen: una cuadrícula de otro tamaño de imagen no tiene sentido y no se usa
      {const keep=costa.mapa,cv2=document.createElement('canvas');cv2.width=800;cv2.height=500;cv2.getContext('2d').fillRect(0,0,800,500);costa.mapa=cv2.toDataURL('image/webp',.8);cpDirty=true;cpFlush();await abreFicha();
        ok('con una imagen de otro tamaño, la cuadrícula guardada no se dibuja ni se usa: el apartado parte de cero',!$m('.mp-rej path')&&!$m('[data-mpg="cuad"]').checked&&$m('[data-mpg="casilla"]').value==='70');
        costa.mapa=keep;cpDirty=true;cpFlush();await abreFicha();
        ok('y con la imagen de antes vuelve a valer',Mn(dr('s'))===32+20&&$m('[data-mpg="cuad"]').checked);}
      // «Usar en el combate»
      const elige0=Dlg.elige;let eN=0,eR=null,eM='',eO=[];Dlg.elige=async(m,o)=>{eN++;eM=m;eO=o;return eR;};
      const usa=async()=>{const b=$m('.mp-cuadr [data-mp="usacb"]');b.click();await wait(900);};
      const lugarEnCombate=()=>state.mapa&&state.mapa.nid===costa.id&&state.mapa.casilla===50&&state.mapa.offx===20&&state.mapa.offy===10&&state.mapa.cuad===true&&state.mapa.w===1600&&state.mapa.cols===31&&state.mapa.filas===19;
      ok('(el combate parte sin mapa)',!state.mapa&&nMapas()===1);
      {const antes=sinTodo(),u0=undoStack.length;await usa();
        ok('con el mapa táctico en foco sin imagen, la recibe ahí, con la cuadrícula ya puesta y sin preguntar',lugarEnCombate()&&eN===0&&nMapas()===1);
        ok('lleva a la página «Mapa» del combate',location.hash==='#combate'&&document.querySelector('main.wrap').dataset.cbpag==='mapa');
        ok('no toca iniciativa, criaturas ni rondas, y es un solo paso de deshacer',sinTodo()===antes&&undoStack.length===u0+1);
        ok('las chinchetas y anotaciones del lugar no pasan al combate (solo la referencia a la imagen y la cuadrícula)',Object.keys(state.mapa).sort().join()==='casilla,cols,cuad,filas,h,nid,offx,offy,salidas,url,v,w'&&!/TRAMPA|Phandalin|Guarida|Torre|Faro/.test(JSON.stringify(state)));
        undo();ok('deshacer lo quita',!state.mapa&&undoStack.length===u0);}
      // la página «Mapa» del combate: enlace al lugar
      await mpPonerImagen({nid:costa.id,url:null});await wait(300);
      ok('«De la campaña»/ponerImagen: el mapa del lugar llega con la cuadrícula guardada en vez de la de por defecto',lugarEnCombate());
      {const a=Q2('#mplugar');ok('la página «Mapa» dice que la imagen es de un lugar y enlaza a Consultar mapa',!a.hidden&&/Costa/.test(a.textContent)&&a.querySelector('a').getAttribute('href')==='#mapa/'+costa.id&&/Ver en Consultar mapa/.test(a.textContent));
        const i=Q2('#mappanel [data-mpc="casilla"]');i.value='33';i.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
        ok('un cambio de cuadrícula hecho en el combate no modifica el lugar',state.mapa.casilla===33&&G().casilla===50&&G().offx===20);
        undo();undo();ok('(vuelve el combate al principio)',!state.mapa);}
      {const o=Notas.nuevo('handout','Otro mapa');o.img=IMG;CP.push(o);await mpPonerImagen({nid:o.id,url:null});await wait(300);
        ok('con una imagen que no es de un lugar no hay enlace',state.mapa.nid===o.id&&Q2('#mplugar').hidden);
        // el menú real «De la campaña»
        Q2('#mappanel [data-mpa="quitaimg"]').click();await wait(200);
        Q2('#mappanel [data-mpa="campana"]').click();await wait(200);
        const op=[...document.querySelectorAll('#mtmenu [data-tac="op"]')].find(b=>/Lugar · Costa/.test(b.textContent));if(op)op.click();await wait(700);
        ok('en el menú «De la campaña», elegir el lugar hereda su cuadrícula',!!op&&lugarEnCombate());
        undo();undo();undo();
        // ya hay otra imagen: se pregunta
        await mpPonerImagen({nid:o.id,url:null});await wait(300);const antes=sinTodo(),u0=undoStack.length;await abreFicha();
        eR=null;await usa();
        ok('con otra imagen, pregunta («Cambiar el mapa actual» o «Abrir un mapa táctico nuevo», y cancelar) y cancelar no cambia nada',eN===1&&/ya tiene un mapa/.test(eM)&&eO.map(x=>x.t).join()==='Cambiar el mapa actual,Abrir un mapa táctico nuevo'&&state.mapa.nid===o.id&&nMapas()===1&&undoStack.length===u0&&location.hash!=='#combate');
        eR=0;await usa();
        ok('«Cambiar el mapa actual» pone el lugar en este mapa táctico, con su cuadrícula, y va al combate',eN===2&&lugarEnCombate()&&nMapas()===1&&location.hash==='#combate'&&sinTodo()===antes);
        undo();ok('y se deshace',state.mapa.nid===o.id);
        await abreFicha();const foco0=state.mapaFoco,cr0=JSON.stringify(state.creatures);eR=1;await usa();
        ok('«Abrir un mapa táctico nuevo» lo crea, lo pone en foco con el lugar y su cuadrícula, y deja el otro como estaba',eN===3&&nMapas()===2&&state.mapaFoco!==foco0&&lugarEnCombate()&&mtD(foco0).mapa.nid===o.id&&JSON.stringify(mtD(foco0).creatures)===cr0&&location.hash==='#combate');
        const nuevoId=state.mapaFoco;undo();ok('y de un solo paso se deshace (el mapa nuevo desaparece y vuelve el foco)',nMapas()===1&&state.mapaFoco===foco0&&state.mapa.nid===o.id&&!state.mapasDormidos[nuevoId]);
        // ya en uso: va a él sin duplicar
        await abreFicha();eR=0;await usa();const n1=undoStack.length;await abreFicha();const dlg=eN;await usa();
        ok('si un mapa táctico ya usa ese lugar, va a él sin preguntar ni duplicar',eN===dlg&&undoStack.length===n1&&nMapas()===1&&lugarEnCombate()&&location.hash==='#combate');
        undo();
        // tope de mapas y persecución
        const extra=[];while(nMapas()<MapasTacticos.MAX_MAPAS)extra.push(MapasTacticos.crear(state,{}).id);
        await abreFicha();eR=null;await usa();
        ok('con el tope de mapas tácticos, «Abrir un mapa táctico nuevo» no se ofrece',eO.length===2&&eO[1].off===true&&nMapas()===MapasTacticos.MAX_MAPAS);
        for(const id of extra)MapasTacticos.cerrar(state,id);save();render();
        Q2('#mappanel [data-mpa="quitaimg"]').click();await wait(200);
        {const p=mtCrear('Persecución de prueba','persecucion');mtEnfocar(p.id);await abreFicha();eN=0;await usa();
          ok('una persecución en foco sin imagen recibe el mapa como cualquier otro',state.mapaFoco===p.id&&lugarEnCombate()&&eN===0&&mtD(p.id).persecucion!==undefined);
          mtCerrar(p.id,foco0);}
      }
      Dlg.elige=elige0;
      // seguridad: el jugador no recibe la cuadrícula (scPub no la lleva ni con el mapa publicado y la ficha compartida entera)
      {const v0=[costa.visibilidad,costa.campos.vermapa];costa.campos.vermapa=true;const pj=scPub(costa),js=JSON.stringify(pj);
        ok('lo que se publica del lugar con su mapa a la vista (scPub) no lleva la cuadrícula',!!pj&&!!pj.mapa&&!/cuadricula|casilla|offx/.test(js)&&!!G());[costa.visibilidad,costa.campos.vermapa]=v0;}
      // cambiar la imagen del lugar quita la cuadrícula guardada
      {const cvf=document.createElement('canvas');cvf.width=1600;cvf.height=1000;cvf.getContext('2d').fillRect(0,0,1600,1000);const blob=await new Promise(r=>cvf.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'otro.png',{type:'image/png'}));
        await abreFicha();const fi=$m('.mp-file'),g0=JSON.stringify(G());fi.dataset.id=costa.id;fi.files=dt.files;fi.dispatchEvent(new Event('change',{bubbles:true}));await wait(1200);
        ok('cambiar la imagen del lugar quita su cuadrícula guardada, también con el mismo tamaño',!!g0&&!G()&&!costa.campos.cuadricula&&!JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===costa.id).campos.cuadricula&&!$m('.mp-rej path'));}
      await abreFicha();$m('[data-mpg="cuad"]').click();await wait(200);ent2('casilla','50');
      ok('(la cuadrícula vuelve a estar puesta para lo que sigue)',!!G()&&Mn(dr('s'))>20);
    }
    // lo que se publica
    ok('sin marcar nada, no sale ningún lugar',[costa,ph,gu,po].every(l=>scPub(l)===null));
    await pulsa(pin('Phandalin'));const c=$m('[data-mpc="conocido"]');c.click();await wait(300);
    ok('la casilla lo hace conocido y se publica sin su mapa',ph.campos.conocido&&(p=>p&&p.nombre==='Phandalin'&&!p.mapa&&!p.pines.length&&!p.padre)(scPub(ph)));
    const s=cpNew('sesion','Sesión 1');s.campos.estado='jugada';s.campos.escenas=[{t:'Emboscada',lugar:'Guarida',pub:true,ok:true},{t:'Llegada',lugar:'Phandalin',pub:true,ok:true}];
    ok('La Crónica no nombra el lugar oculto',(e=>e[0].lugar==='Lugar desconocido'&&e[1].lugar==='Phandalin')(scPub(s).escenas)&&!/Guarida/.test(JSON.stringify(scCronica())));
    location.hash=Notas.href(s);await wait(500);const av=document.querySelector('#cp-det [data-act="cplugconoce"]');
    ok('la escena avisa al máster',av&&/Guarida/.test(av.closest('.cplugaviso').textContent));
    // quién está aquí: grupo, jugadores apartados y PNJ
    const es=cpNew('lugar','Establo');es.campos.padre='Phandalin';es.campos.conocido=true;
    PARTY.push({id:'q1',n:'Ana',hp:10,ac:12,in:0},{id:'q2',n:'Bram',hp:10,ac:12,in:0},{id:'q3',n:'Cora',hp:10,ac:12,in:0});saveParty();grpSync();
    const gj=GRP.find(g=>g.tipo==='jugadores'),gn=Grupos.notaDe(CP,gj.id),mi=n=>gj.miembros.find(m=>m.n===n).id;
    gn.campos.lugar='Phandalin';gn.campos.ver=true;gn.campos.aparte=[{m:mi('Bram'),l:'Guarida'},{m:mi('Cora'),l:'Establo'}];
    const sil=cpNew('npc','Sildar'),gun=cpNew('npc','Gundren'),esc_=cpNew('npc','Escolta');sil.campos.lugar='Phandalin';gun.campos.lugar='Guarida';esc_.campos.acompana=true;esc_.campos.lugar='Guarida';
    cpDirty=true;cpFlush();location.hash='#inicio';await wait(300);location.hash='#mapa/'+costa.id;await wait(800);
    const qg=n=>pin(n)&&pin(n).querySelector('.mp-q:not(.n)'),qn=n=>pin(n)&&pin(n).querySelector('.mp-q.n');
    ok('la chincheta donde cae el grupo lleva la insignia, con los nombres en su etiqueta',qg('Phandalin')&&/Jugadores/.test(pin('Phandalin').getAttribute('aria-label'))&&/Cora/.test(pin('Phandalin').getAttribute('aria-label'))&&qg('Guarida')&&/Bram/.test(pin('Guarida').getAttribute('aria-label')));
    ok('los PNJ, un contador solo del máster (el que acompaña va con el grupo)',qn('Phandalin')&&/^2 PNJ/.test(qn('Phandalin').textContent)&&qn('Guarida')&&/^1 PNJ/.test(qn('Guarida').textContent));
    ok('los nombres de las chinchetas no quedan bajo las insignias',(()=>{const qs=[...document.querySelectorAll('#view-mapa .mp-q')].map(e=>e.getBoundingClientRect());return $t().every(b=>{const l=b.querySelector('.mp-l');if(l.dataset.s==='x')return true;const r=l.getBoundingClientRect();return !qs.some(q=>q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top);});})());
    {const mp=mapaEstado().MO.por.get(costa.id).pines.find(p=>p.id===ph.id),EE=$m('.mp-esc'),sigue=()=>{const d=dot('Phandalin'),i=pin('Phandalin').querySelector('.mp-q').getBoundingClientRect();return i.bottom<d.top+d.height/2&&i.top<d.top&&Math.abs(i.left+i.width/2-(d.left+d.width/2))<1;};
      mp.a={t:4};mapaEstado().recentra(EE.clientWidth,EE.clientHeight);const g4=sigue()&&Math.abs(dot('Phandalin').width-136)<1;mp.a={t:.6};mapaEstado().recentra(EE.clientWidth,EE.clientHeight);const g06=sigue()&&pin('Phandalin').getBoundingClientRect().width>=32;mp.a=null;mapaEstado().recentra(EE.clientWidth,EE.clientHeight);
      ok('la insignia de quién está aquí sigue a la chincheta a ×4 y a ×0,6, y la pequeña conserva 32 px de área',g4&&g06);}
    await pulsa(pin('Phandalin'));const fq=[...document.querySelectorAll('#view-mapa .mp-ficha .mp-qf')].map(e=>e.textContent).join(' '),dent=[...document.querySelectorAll('#view-mapa .mp-ficha .mp-li')].map(e=>e.textContent).join(' ');
    ok('la ficha del lugar dice quién está: el grupo y los PNJ, y de dentro solo el sitio',/Quién está aquí/.test($m('.mp-ficha').textContent)&&/Jugadores/.test(fq)&&/Sildar/.test(fq)&&/Escolta/.test(fq)&&/También hay gente dentro/.test($m('.mp-ficha').textContent)&&/Establo/.test(dent)&&!/Cora/.test(fq)&&!$m('.mp-qf [data-mp="quita"][data-id="'+esc_.id+'"]'));
    const sel=$m('[data-mpq]');sel.value='n:'+gun.id;await pulsa('[data-mp="trae"]');
    ok('«Traer aquí» pone al PNJ en el lugar y se guarda',gun.campos.lugar==='Phandalin'&&JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===gun.id).campos.lugar==='Phandalin');
    $m('[data-mpq]').value='p:'+gn.id+':'+mi('Bram');await pulsa('[data-mp="trae"]');
    ok('un jugador que llega adonde está su grupo vuelve con él',!gn.campos.aparte.some(e=>e.m===mi('Bram'))&&gn.campos.aparte.length===1);
    await pulsa('[data-mp="quita"][data-k="n"][data-id="'+gun.id+'"]');
    ok('quitar a un PNJ lo deja sin lugar',gun.campos.lugar==='');
    gn.campos.aparte=[{m:mi('Bram'),l:'Guarida'},{m:mi('Cora'),l:'Establo'}];cpDirty=true;cpFlush();
    await pulsa(pin('Guarida'));$m('[data-mpq]').value='g:'+gn.id;await pulsa('[data-mp="trae"]');
    ok('si el grupo se lleva adonde estaba un jugador apartado, este deja de constar aparte (y el otro sigue)',gn.campos.lugar==='Guarida'&&!gn.campos.aparte.some(e=>e.m===mi('Bram'))&&gn.campos.aparte.length===1&&gn.campos.aparte[0].m===mi('Cora'));
    gn.campos.lugar='Phandalin';gn.campos.aparte=[{m:mi('Bram'),l:'Guarida'},{m:mi('Cora'),l:'Establo'}];cpDirty=true;cpFlush();
    const pb=scPub(gn),js=JSON.stringify(pb);
    ok('al jugador le llega el grupo y a quien está en un lugar que conoce; del oculto, nada',pb.lugar==='Phandalin'&&pb.aparte.length===1&&pb.aparte[0].n==='Cora'&&pb.aparte[0].l==='Establo'&&!/Bram|Guarida|Sildar|Gundren|Escolta|"m":/.test(js));
    gn.campos.ver=false;ok('sin «mostrar», no sale nada de dónde está',(p=>!p||(!p.lugar&&!p.aparte.length))(scPub(gn)));gn.campos.ver=true;
    // el aviso al jugar una escena
    gn.campos.lugar='Phandalin';gn.campos.estado='viajando';gn.campos.destino='Guarida';
    const sj=cpNew('sesion','Sesión en juego');sj.campos.estado='en curso';sj.campos.escenas=[{id:'e1',t:'Asalto',lugar:'Guarida'},{id:'e2',t:'Vuelta',lugar:'Phandalin'}];sj.campos.paso='0';cpTab='juego';cpDirty=true;cpFlush();
    location.hash=Notas.href(sj);await wait(600);const mv=document.querySelector('#cp-det [data-act="jlugmover"]');
    ok('al jugar una escena en otro lugar se propone mover al grupo, sin moverlo',mv&&/Guarida/.test(mv.closest('.cplugaviso').textContent)&&gn.campos.lugar==='Phandalin');
    mv.click();await wait(300);
    ok('«Sí, moverlo» lo pone allí y, si viajaba, ya ha llegado',gn.campos.lugar==='Guarida'&&gn.campos.estado==='en un sitio'&&gn.campos.destino===''&&!document.querySelector('#cp-det [data-act="jlugmover"]'));
    sj.campos.paso='1';cpDirty=true;cpFlush();cpRenderDet();await wait(200);const no=document.querySelector('#cp-det [data-act="jlugno"]');
    ok('en otra escena vuelve a proponerlo, y «No» lo descarta sin mover',no&&(no.click(),true)&&(await wait(200),!document.querySelector('#cp-det [data-act="jlugno"]'))&&gn.campos.lugar==='Guarida');
    gn.campos.lugar='Phandalin';cpDirty=true;cpFlush();
    pph().a=Notas.pinA({t:2,p:'b',i:'region'});costa.campos.vermapa=true;ph.campos.vermapa=true;
    const pc=scPub(costa),pp=scPub(ph);ok('del mapa publicado solo salen los lugares conocidos',pc.pines.length===1&&pc.pines[0].l==='Phandalin'&&pp.padre==='Costa'&&!/Guarida|SECRETO|Torre/.test(JSON.stringify([pc,pp].map(p=>({...p,mapa:0})))));
    ok('el aspecto de la chincheta se publica (solo presentación) y la del lugar oculto sigue sin salir',JSON.stringify(pc.pines[0].a)==='{"i":"region","t":2,"p":"b"}'&&pc.pines.length===1);
    // la cronología del viaje: de dónde salió el grupo hasta hoy (datos: las sesiones jugadas; no se guarda nada)
    s.campos.fecha='2026-01-01';
    const isla=cpNew('lugar','Isla');isla.campos.conocido=true;isla.campos.padre='Costa';   // conocido y sin chincheta en ningún mapa: sale «sin colocar»
    const s2=cpNew('sesion','Sesión 2');s2.campos.estado='jugada';s2.campos.fecha='2026-01-08';
    s2.campos.escenas=[{t:'Mercado',lugar:'Establo',pub:true,ok:true},{t:'Camino',lugar:'Faro',pub:true,ok:true},{t:'Fogata',lugar:'Faro',pub:true,ok:true},{t:'Aún sin hacer',lugar:'Torre',pub:true},{t:'Escaramuza',lugar:'Muelle',cb:'c1',ok:true}];
    const s3=cpNew('sesion','Sesión 3');s3.campos.estado='jugada';s3.campos.fecha='2026-01-15';
    s3.campos.escenas=[{t:'Naufragio',lugar:'Isla',pub:true,ok:true},{t:'Vuelta',lugar:'Faro',pub:true,ok:true},{t:'Charla',lugar:'Un camino cualquiera',pub:true,ok:true}];
    gn.campos.lugar='Phandalin';cpDirty=true;cpFlush();
    const crK=()=>$m('.mp-cab [data-mp="cron"]'),crD=c=>(document.querySelector('#view-mapa .mp-ruta .'+c)||{getAttribute:()=>''}).getAttribute('d'),crM=c=>(crD(c).match(/M/g)||[]).length,V_=()=>mapaEstado().V,vj=()=>mapaEstado().viaje(),rec=()=>mapaEstado().recorrido();
    const muelle=CP.find(x=>x.nombre==='Muelle'),enV=ids=>{const c=mapaEstado().cam,EE=$m('.mp-esc'),pn=mapaEstado().MO.por.get(costa.id).pines;return ids.every(id=>{const p=pn.find(q=>q.id===id);const x=p.x/100*1600*c.s+c.x,y=p.y/100*1000*c.s+c.y;return x>=400&&x<=EE.clientWidth&&y>=0&&y<=EE.clientHeight;});};
    location.hash='#inicio';await wait(300);location.hash='#mapa';await wait(900);
    ok('«Cronología» está en la cabecera junto a «Lugares», sin barra nueva',crK()&&crK().parentElement===$m('.mp-cab')&&crK().previousElementSibling===$m('.mp-cab [data-mp="indice"]')&&!crK().hidden&&crK().getAttribute('aria-pressed')==='false'&&!document.querySelector('#view-mapa .mp-barra')&&!$m('.mp-ruta path'));
    ok('el viaje: sesiones por fecha, seguidas en el mismo lugar juntas, sin lo no hecho y con el combate guardado si tiene lugar; la última parada es «Hoy»',(v=>v.ses.map(x=>x.id).join()===[s.id,s2.id,s3.id].join()&&v.ses.map(x=>x.n).join()==='1,2,3'&&v.ses[1].paradas.map(p=>p.lugar).join()===[es.id,faro.id,muelle.id].join()&&v.ses[1].paradas[1].esc.join()==='Camino,Fogata'&&v.ses[2].paradas.map(p=>p.lugar).join()===[isla.id,faro.id].join()&&v.hoy&&v.hoy.lugar===ph.id&&v.hoy.nuevo)(vj()));
    ok('los tramos: el que sale y llega al mismo punto no se dibuja; una parada sin colocar corta la línea',rec().ed.length===4&&rec().st.find(x=>x.p.lugar===isla.id&&!x.ok)&&!rec().ed.some(e=>e.a.p.lugar===isla.id||e.b.p.lugar===isla.id));
    await pulsa(crK());await hasta(()=>V_().cron);
    ok('abrirla pone una página a la izquierda con el aspecto del índice, cierra el índice y se ve en la dirección',V_().cron&&!$m('.mp-cron').hidden&&$m('.mp-cron').classList.contains('mp-indice')&&$m('.mp-indice:not(.mp-cron)').hidden&&crK().getAttribute('aria-pressed')==='true'&&location.hash==='#mapa/cronologia'&&V_().en===costa.id&&$m('.mp-cron h2').textContent==='Cronología');
    ok('lista las sesiones con número, nombre y fecha',[...document.querySelectorAll('#view-mapa .mp-ses')].length===3&&/Sesión 2/.test($m('.mp-ses[data-id="'+s2.id+'"]').textContent)&&/Sesión 2/.test($m('.mp-ses[data-id="'+s2.id+'"]').textContent)&&/8 ene 2026/.test($m('.mp-ses[data-id="'+s2.id+'"]').textContent));
    ok('el recorrido es un SVG entre la lámina y las chinchetas, que no captura el puntero, con la salida y «Hoy»',(r=>r&&getComputedStyle(r).pointerEvents==='none'&&r.previousElementSibling===$m('.mp-lams')&&r.nextElementSibling===$m('.mp-pins')&&!!r.querySelector('.mr.s')&&!!r.querySelector('.mr.h')&&crM('o')===4&&crM('t')===4&&crM('f')===0)($m('.mp-ruta')));
    {const g=()=>$m('.mp-ruta g').getAttribute('transform'),d0=crD('t'),t0=g();await pulsa('[data-mp="mas"]');
      ok('sigue a la cámara sin rehacerse (solo cambia su transform) y el trazo no escala: mismo grosor de cerca y de lejos',g()!==t0&&crD('t')===d0&&getComputedStyle($m('.mp-ruta .t')).vectorEffect==='non-scaling-stroke'&&getComputedStyle($m('.mp-ruta .h')).vectorEffect==='non-scaling-stroke');
      await pulsa('[data-mp="menos"]');}
    await pulsa('[data-mp="cses"][data-id="'+s2.id+'"]');
    ok('elegir una sesión enseña sus paradas, resalta su tramo, atenúa lo posterior, lo encuadra y sale en la dirección',V_().cs===s2.id&&document.querySelectorAll('#view-mapa .mp-cs.on .mp-par').length===3&&/Camino · Fogata/.test($m('.mp-cs.on').textContent)&&crM('s')===2&&crM('o')===3&&crM('f')===1&&enV([ph.id,faro.id,muelle.id])&&location.hash==='#mapa/cronologia:'+s2.id&&$m('.mp-cron a[href="#cronica/'+s2.id+'"]'));
    await pulsa('[data-mp="csig"]');ok('«Siguiente» pasa a la sesión siguiente y «Anterior» a la de antes',V_().cs===s3.id&&$m('[data-mp="csig"]').getAttribute('aria-disabled')==='true');
    ok('una parada sin colocar sale en la lista como tal y la línea se corta ahí',/Isla/.test($m('.mp-cs.on').textContent)&&/Sin colocar en este mapa/.test($m('.mp-cs.on').textContent)&&crM('s')===1);
    await pulsa('[data-mp="cant"]');await pulsa('[data-mp="cant"]');ok('«Anterior»',V_().cs===s.id&&$m('[data-mp="cant"]').getAttribute('aria-disabled')==='true');
    await pulsa('[data-mp="csig"]');
    await pulsa('[data-mp="cparada"][data-id="'+faro.id+'"]');
    ok('pulsar una parada abre la ficha del lugar y la cronología sigue abierta',V_().sel===faro.id&&!$m('.mp-ficha').hidden&&$m('.mp-ficha h2').textContent==='Faro'&&V_().cron);
    await pulsa(pin('Phandalin'));ok('las chinchetas y las insignias siguen funcionando con el recorrido a la vista',V_().sel===ph.id&&!!qg('Phandalin')&&$m('.mp-ruta path.t').getAttribute('d')!=='');
    $m('[data-mp="cierra"]').click();await wait(200);
    await pulsa('[data-mp="ctodo"]');ok('«Todo el viaje» quita la sesión elegida y encuadra todo',V_().cs===''&&location.hash==='#mapa/cronologia'&&crM('o')===4&&enV([ph.id,faro.id,muelle.id]));
    await pulsa('[data-mp="cplay"]');
    ok('«Reproducir el viaje» empieza por la primera sesión',V_().cs===s.id&&$m('[data-mp="cplay"]').getAttribute('aria-pressed')==='true'&&/Parar/.test($m('[data-mp="cplay"]').textContent));
    await wait(1500);ok('y avanza solo, sin animar si el movimiento está apagado',V_().cs===s2.id);
    {const r=$m('.mp-esc').getBoundingClientRect();pt($m('.mp-esc'),'pointerdown',r.left+r.width*.7,r.top+r.height*.7);pt($m('.mp-esc'),'pointerup',r.left+r.width*.7,r.top+r.height*.7);}
    await wait(1600);ok('tocar el mapa lo detiene',V_().cs===s2.id&&$m('[data-mp="cplay"]').getAttribute('aria-pressed')==='false'&&/Reproducir el viaje/.test($m('[data-mp="cplay"]').textContent));
    await pulsa('[data-mp="cplay"]');await pulsa('[data-mp="cron"]');await wait(1500);
    ok('cerrar la cronología detiene la reproducción y quita el recorrido',!V_().cron&&$m('.mp-cron').hidden&&!$m('.mp-ruta').firstChild&&V_().cs===''&&location.hash==='#mapa/'+costa.id);
    await pulsa(crK());await pulsa('[data-mp="indice"]');
    ok('índice y cronología no están abiertos a la vez',V_().ind&&!V_().cron&&$m('.mp-cron').hidden&&!$m('.mp-indice:not(.mp-cron)').hidden);
    await pulsa(crK());ok('y al revés',!V_().ind&&V_().cron&&$m('.mp-indice:not(.mp-cron)').hidden);
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(200);
    ok('Esc la cierra',!V_().cron&&$m('.mp-cron').hidden);
    await pulsa(crK());await pulsa(pin('Phandalin'));await pulsa('[data-mp="entra"]');await hasta(()=>V_().en===ph.id);
    ok('entrar en otro mapa con la cronología abierta la cierra',V_().en===ph.id&&!V_().cron&&$m('.mp-cron').hidden&&!$m('.mp-ruta').firstChild);
    await pulsa(crK());await hasta(()=>V_().en===costa.id&&V_().cron);
    ok('dentro de un mapa que no es el principal, abrirla vuelve al principal y dibuja el recorrido',V_().en===costa.id&&V_().cron&&crM('t')===4);
    location.hash='#inicio';await wait(300);location.hash='#mapa/cronologia:pub_'+s2.id;await hasta(()=>V_().cron&&V_().cs===s2.id);
    ok('#mapa/cronologia:<sesión> abre esa sesión, con o sin «pub_»',V_().cron&&V_().cs===s2.id&&V_().en===costa.id&&crM('s')===2);
    location.hash='#mapa/cronologia';await wait(500);ok('#mapa/cronologia abre todo el viaje',V_().cron&&V_().cs==='');
    history.back();await wait(500);ok('atrás vuelve a la sesión de antes (la cronología no llena «Atrás» de pasos)',V_().cron&&V_().cs===s2.id);
    history.forward();await wait(500);ok('y adelante, a todo el viaje',V_().cron&&V_().cs==='');
    location.hash='#mapa/'+costa.id;await wait(500);ok('un enlace a un lugar la cierra',!V_().cron&&$m('.mp-cron').hidden);
    location.hash='#mapa/cronologia:inventada';await hasta(()=>V_().cron);ok('una sesión que no existe abre todo el viaje',V_().cron&&V_().cs==='');
    // La Crónica: un botón por sesión con paradas en el mapa y un acceso general
    location.hash='#cronica/'+s2.id;await wait(1200);
    ok('La Crónica: «Ver en el mapa» en la sesión con paradas, con su enlace',(a=>a&&a.getAttribute('href')==='#mapa/cronologia:'+s2.id&&/Ver en el mapa/.test(a.textContent))(document.getElementById('cr-map-'+s2.id))&&crEstado().M.mapa.size===3);
    location.hash='#cronica/inicio';await wait(900);
    {let rebosa=0,pag=0;for(let i=0;i<12;i++){pag++;for(const id of ['cr-cIzq','cr-cDer']){const c=document.getElementById(id);if(!c||c.offsetParent===null)continue;const cb=c.getBoundingClientRect().bottom,u=[...c.querySelectorAll('.cr-b')].pop();if(u&&u.getBoundingClientRect().bottom>cb+1)rebosa++;}
      const b=document.getElementById('cr-btnSig');if(!b||b.getAttribute('aria-disabled')==='true')break;b.click();await wait(250);}
      ok('y ninguna página de La Crónica rebosa con el botón nuevo (ni con el acceso del índice)',rebosa===0&&pag>=2);}
    location.hash='#cronica/indice';await wait(800);
    ok('el índice de La Crónica lleva «Ver el viaje en el mapa»',(a=>a&&a.getAttribute('href')==='#mapa/cronologia')(document.getElementById('cr-idxViaje')));
    location.hash='#cronica/'+s.id;await wait(900);const ab=document.getElementById('cr-map-'+s.id);if(ab)ab.click();await hasta(()=>location.hash.indexOf('#mapa')===0&&V_().cron);
    ok('el botón de La Crónica abre esa sesión en el mapa',V_().cron&&V_().cs===s.id&&V_().en===costa.id);
    // el dispositivo de un jugador: solo las copias públicas
    const copias=CP.filter(i=>i.tipo==='lugar'||i.tipo==='grupo'||i.tipo==='sesion').map(i=>[i.id,scPub(i)]).filter(x=>x[1]).map(([id,v])=>scPubNota(id,JSON.parse(JSON.stringify(v))));
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    PJC.push(Ficha.norm({id:'cj1',nombre:'Lyra',origen:'campana',dueno:'uid-jug',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6}));diaPon('cj1',{cap:[],sem:1});
    // con las notas del máster delante (como en «Ver como jugador») tampoco se cuela nada
    location.hash='#mapa/'+gu.id;await wait(800);
    ok('la dirección de un lugar oculto no lo enseña',mapaEstado().V.en===costa.id&&!mapaEstado().V.sel&&nom()==='Phandalin'&&!/Guarida|SECRETO|Torre/.test(document.getElementById('view-mapa').textContent));
    {const t=document.getElementById('view-mapa').innerHTML;ok('viendo la app como jugador no se cuela ningún PNJ ni lugar oculto',!!qg('Phandalin')&&!$m('.mp-q.n')&&!/Sildar|Gundren|Escolta|Bram|Guarida|SECRETO/.test(t));}
    ok('viendo la app como jugador no hay cuadrícula ni apartado ni botón «Usar en el combate», con el lugar marcado como mapa de combate y su cuadrícula puesta',!!costa.campos.combate&&!!costa.campos.cuadricula&&!$m('.mp-rej path')&&!$m('.mp-rej').childElementCount&&!$m('.mp-cuadr')&&!$m('[data-mp="usacb"]')&&!/mp-cuadr|usacb|casilla|offx/.test(document.getElementById('view-mapa').innerHTML));
    // anotaciones del máster: un dispositivo con rol de jugador (también «Ver como jugador», que lleva las notas del máster delante) ni las sube, ni las acepta, ni las guarda, ni las pinta
    {const todo=()=>{const c=document.documentElement.cloneNode(true);c.querySelectorAll('script').forEach(x=>x.remove());return c.outerHTML;},sn=scSnapshot(),SECRETO=/TRAMPA-SECRETA|PUBLICADO-SECRETO|ENLACE-SECRETO|SEGUNDA|Tercera/;
      ok('como jugador: sin anotaciones en el mapa, ni botón «Anotaciones», ni opción en «Colocar», ni su texto en ningún sitio del DOM',!!anGet&&!$m('.mp-an').childElementCount&&!$m('[data-mp="anver"]')&&!$m('[data-mp="mo"]')&&!$m('.mp-a')&&!SECRETO.test(todo()));
      ok('como jugador: anGet no da nada aunque el almacén las tenga, y no se puede crear ni guardar ninguna',!anGet(costa.id).length&&anPon(costa.id,{id:'jug1',x:1,y:1,t:'INFILTRADA',c:'azul',s:1},false)===false&&!(Store.get('camp-anot-v1')||'').includes('INFILTRADA')&&!anLista()[costa.id]);
      ok('como jugador: lo que subiría no lleva ninguna fila «anm:» ni el texto de las anotaciones',!Object.keys(sn).some(k=>k.startsWith('anm'))&&!SECRETO.test(JSON.stringify(sn)));
      SC.l=Sincro.editar(Sincro.vacio(),'anm:zzz1',{a:[{id:'inf',x:1,y:1,t:'INFILTRADA',c:'verde',s:1}]},9).l;scApply({bajados:['anm:zzz1'],borrados:[]});
      const n1=Store.get('camp-anot-v1');SC.l=Sincro.editar(SC.l,'anm:'+costa.id,{a:[]},10).l;scApply({bajados:[],borrados:['anm:'+costa.id]});
      ok('un dispositivo jugador ignora una fila de anotaciones que le llegara (y su borrado): no la guarda ni la pinta, y no toca el almacén',!anGet('zzz1').length&&!(Store.get('camp-anot-v1')||'').includes('INFILTRADA')&&Store.get('camp-anot-v1')===n1&&!/INFILTRADA/.test(todo()));}
    // la cronología viendo la app como jugador (con las notas del máster delante): se filtra al pintar, como scPub; nada del lugar oculto en ningún sitio del DOM
    {const oc=[gu,faro,muelle,to,CP.find(x=>x.nombre==='Atalaya')],todo=()=>document.getElementById('view-mapa').innerHTML,limpioDe=()=>!oc.some(l=>todo().includes(l.id)||todo().includes(l.nombre))&&!/SECRETO|Camino|Fogata|Vuelta|Emboscada/.test(todo());
      location.hash='#mapa/cronologia';await hasta(()=>V_().cron);for(const id of [s.id,s2.id,s3.id])await pulsa('[data-mp="cses"][data-id="'+id+'"]');
      ok('como jugador: una escena en un lugar oculto sale como «Lugar desconocido», sin punto en el mapa y con la línea cortada; la oculta no deja rastro (nombre, id, título ni punto)',vj().ses.length===3&&vj().ses[0].paradas[0].oculto&&vj().ses[0].paradas[0].lugar===''&&rec().ed.length===0&&!crD('t')&&!document.querySelector('#view-mapa .mp-ruta .mr.s')&&limpioDe()&&/Lugar desconocido/.test($m('.mp-cron').textContent));
      await pulsa('[data-mp="cses"][data-id="'+s2.id+'"]');
      ok('como jugador: la fila oculta no es pulsable, no lleva id y la sesión sigue mostrando las paradas conocidas',[...document.querySelectorAll('#view-mapa .mp-cp .mp-par')].filter(e=>/Lugar desconocido/.test(e.textContent)).every(e=>e.tagName==='DIV'&&!e.dataset.id&&!e.querySelector('[data-id]'))&&/Establo/.test($m('.mp-cs.on').textContent)&&limpioDe());
      ok('como jugador: «Hoy» sale con el grupo a la vista y en un lugar conocido',vj().hoy&&vj().hoy.lugar===ph.id&&!!document.querySelector('#view-mapa .mp-ruta .mr.h')&&/El grupo está aquí/.test($m('.mp-cron').textContent));
      gn.campos.ver=false;cpDirty=true;cpFlush();location.hash='#inicio';await wait(300);location.hash='#mapa/cronologia';await hasta(()=>V_().cron);
      ok('como jugador: sin el grupo a la vista no hay «Hoy»',vj().hoy===null&&!document.querySelector('#view-mapa .mp-ruta .mr.h')&&!$m('.mp-cron h3'));
      gn.campos.ver=true;cpDirty=true;cpFlush();
      }
    location.hash='#inicio';await wait(300);CP.length=0;CP.push(...copias);location.hash='#mapa/'+costa.id;await wait(800);
    ok('el jugador ve el mapa y solo lo que conoce',nom()==='Phandalin'&&!$m('[data-mp="edit"]')&&!$m('.mp-smap'));
    ok('el jugador ve la chincheta con el mismo aspecto (copia pub_), y el clic derecho no hace nada especial',pin('Phandalin').style.getPropertyValue('--t')==='2'&&lab('Phandalin').dataset.s==='b'&&pin('Phandalin').querySelector('.mp-d circle')!==null&&(e=>!e.defaultPrevented&&$m('.mp-nuevo').hidden)((o=>clic(o.x,o.y))(abajo(.5,.5))));
    await pulsa(pin('Phandalin'));ok('su ficha no lleva datos del máster',!$m('.mp-ficha').hidden&&!$m('[data-mpc]')&&!$m('.mp-solo'));
    ok('el jugador ve al grupo y a quien está en un lugar conocido, sin PNJ ni nada oculto',qg('Phandalin')&&!$m('.mp-q.n')&&/Jugadores/.test(pin('Phandalin').getAttribute('aria-label'))&&!/Bram|Guarida|Sildar|Gundren|Escolta|SECRETO/.test(document.getElementById('view-mapa').innerHTML));
    ok('y su ficha no deja asignar ni quitar a nadie',!$m('[data-mpq]')&&!$m('[data-mp="trae"]')&&!$m('[data-mp="quita"]')&&/Quién está aquí/.test($m('.mp-ficha').textContent)&&/Establo/.test($m('.mp-ficha').textContent));
    await pulsa('[data-mp="indice"]');
    ok('el recuento del índice solo cuenta lo que el jugador conoce, sin «sin colocar»',/^1 lugar en este mapa$/.test($m('.mp-indice .mp-cuenta').textContent)&&!/Guarida|Torre|sin colocar/i.test($m('.mp-indice').textContent));
    await pulsa('[data-mp="indice"]');
    await pulsa('[data-mp="entra"]');await hasta(()=>mapaEstado().V.en==='pub_'+ph.id);ok('y puede entrar en su mapa',mapaEstado().V.en==='pub_'+ph.id&&!$t().length);
    // un jugador de verdad: solo las copias «pub_» de cada sesión
    {const todo=()=>document.getElementById('view-mapa').innerHTML,pid=x=>'pub_'+x.id;
      location.hash='#mapa/cronologia:pub_'+s2.id;await hasta(()=>V_().cron&&V_().cs===s2.id);
      ok('jugador (copias pub_): abre la sesión por su dirección, con o sin «pub_», y el viaje sale de lo publicado',V_().cron&&V_().cs===s2.id&&vj().ses.length===3&&vj().ses[0].paradas[0].oculto&&rec().ed.length===0&&vj().hoy&&vj().hoy.lugar==='pub_'+ph.id);
      for(const id of [s.id,s3.id])await pulsa('[data-mp="cses"][data-id="'+id+'"]');
      ok('jugador (copias pub_): ni el nombre, ni el id, ni el punto de un lugar oculto en ningún sitio del DOM',![gu,faro,muelle,to].some(l=>todo().includes(l.nombre)||todo().includes(l.id))&&!/SECRETO|Guarida|Faro|Muelle/.test(todo())&&/Lugar desconocido/.test($m('.mp-cron').textContent)&&!document.querySelector('#view-mapa .mp-ruta .mr.s'));
      const crPag=async x=>{location.hash='#cronica/'+x.id;await wait(1000);return !!document.getElementById('cr-cap-'+x.id);};
      const aS=await crPag(s)&&!!document.getElementById('cr-map-'+s.id),aS2=await crPag(s2)&&!!document.getElementById('cr-map-'+s2.id),aS3=await crPag(s3)&&!document.getElementById('cr-map-'+s3.id);
      ok('jugador: La Crónica ofrece «Ver en el mapa» en las sesiones con paradas conocidas y colocadas, y no en la que solo tiene ocultas o sin colocar',aS&&aS2&&aS3&&crEstado().M.mapa.size===2&&!crEstado().M.mapa.has(s3.id));}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('consultar mapa: navegar, colocar, publicar y lo que ve un jugador',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__mapa.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mapa-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1400,900','--virtual-time-budget=150000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__mapa.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=100,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
