// Estudio de la mesa: mapa de combate (calibración, fichas del combate, ocultas, arrastre), iniciativa horizontal y proporción de la pantalla.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
window.__env=[];window.__AppShell={platform:'win32',titlebar(){},mesa:{abrir(){},cerrar(){},enviar(p){window.__env.push(p);},onEstado(){}},audios:{carpeta:async()=>'C:/sonidos',elegir:async()=>'C:/sonidos',lista:async()=>['a.mp3','b.ogg','lluvia.mp4','niebla.gif']},sonidosWeb:{estado:async()=>({...(window.__cl=window.__cl||{freesound:false,jamendo:true})}),guardarClave:async(p,v)=>{(window.__claves=window.__claves||[]).push(p+':'+v);const ok=v===''||/^[A-Za-z0-9]{6,}$/.test(v);if(ok)(window.__cl=window.__cl||{})[p]=v!=='';return ok;},buscar:async(p,q,o)=>{(window.__bus=window.__bus||[]).push([p,q,o.soloCC0]);return {ok:true,res:[{id:'1',n:'Lluvia',autor:'ana',licencia:'CC0',dur:61,url:'https://cdn.freesound.org/a.mp3',pagina:''}]};}}};
localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const q=s=>document.querySelector(s);
  const click=async sel=>{const b=q(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(120);};
  const typeIn=async(sel,v)=>{const i=q(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(80);};
  const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  try{
    await wait(1500);
    const pjF=state.factions.find(f=>f.pc),enF=state.factions.find(f=>!f.pc);
    const mk=(n,f,t,sb)=>({id:uid(),name:n,factionId:f.id,init:null,initBonus:2,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:t,used:{},uses:{},la:0,lr:0,ex:false,sb});
    state.creatures=[mk('Goblin',enF,null,{n:'Goblin',tok:PNG,sz:'Small'}),mk('Ogro',enF,null,{n:'Ogro',sz:'Large'}),mk('Lyra',pjF,null)];
    sortInto(state);render();await wait(200);
    location.hash='#mesa';await wait(900);
    // «Mapa» pregunta cuál: normal (una imagen) o el táctico de Combate
    await click('[data-ms="mapael"]');
    ok('«Mapa» ofrece el mapa normal y los mapas tácticos',!q('#ms-mapael').hidden&&!!q('[data-ms="mapapon"][data-v="normal"]')&&!!q('[data-ms="mapapon"][data-v="foco"]')&&!!q('[data-ms="mapapon"][data-v="nuevo"]'));
    await click('[data-ms="mapapon"][data-v="normal"]');
    ok('el normal es una imagen a pantalla completa, y lleva a elegirla',MS.capas.length===1&&MS.capas[0].tipo==='imagen'&&MS.capas[0].w===100&&MS.tab==='imagenes'&&MS.pick==='normal');
    MS.pick='';msTab('escena');await click('[data-ms="del"]');
    await click('[data-ms="mapael"]');await click('[data-ms="mapapon"][data-v="foco"]');
    ok('el táctico se enlaza con el combate y no guarda fichas propias',MS.capas[0].mt==='foco'&&MS.capas[0].tokens.length===0&&!msEscena(false).capas.length);
    await click('[data-ms="taccuad"]');await wait(300);
    {const c=msEscena(false).capas[0];
      ok('«Solo cuadrícula» crea el mapa en Combate y las fichas son las del combate',!!state.mapa&&!!c.tac&&c.tokens.length===3&&c.tokens.find(t=>t.n==='Ogro').tam===2,JSON.stringify(c&&c.tokens));
      ok('en lo que viaja, ni PG ni CA',!/"hp"|"ac"|maxHp/.test(JSON.stringify(c)));
      const g=state.creatures.find(x=>x.name==='Lyra');mesaFichaMueve(1,{capa:MS.capas[0].id,id:g.id,x:5,y:6},MS);
      ok('mover la ficha en la mesa mueve a la criatura del combate',g.pos.x===5&&g.pos.y===6,JSON.stringify(g.pos));}
    // monturas, hacia dónde miran, lo que tapa la vista y la sombra, con un plano: todo, en lo que viaja
    {const antes=state.creatures,c0=()=>msEscena(false).capas.find(c=>c.tac),t=id=>c0().tokens.find(x=>x.id===id),pon=(n,f,x,y,o)=>({...mk(n,f,null),pos:{x,y},...o});
      const lyra=pon('Lyra',pjF,4,4,{dir:90}),poni=pon('Poni',enF,4,4,{mnt:{t:'m',plazas:1,tam:2,sp:'18 m'},dir:90}),carro=pon('Carro',enF,10,4,{mnt:{t:'t',plazas:4,tam:3,sp:'9 m'}}),gob=pon('Goblin',enF,7,4,{dir:270}),atras=pon('Atras',enF,1,4,{dir:45}),oculto=pon('Oculto',enF,7,7,{oculto:true,dir:10,luz:'antorcha'});
      lyra.mont=poni.id;state.creatures=[lyra,poni,carro,gob,atras,oculto];state.order=state.creatures.map(c=>c.id);
      MapasTacticos.cambiaPlano(state,state.mapaFoco,p=>Plano.ponLuz({...p,amb:1},{x:8,y:4,k:'antorcha',c:'#ff0000'}));state.mapa.niebla=Niebla.todo(Niebla.nueva(state.mapa.cols,state.mapa.filas,{r:60}),true);
      const h=t(poni.id);
      ok('el personaje montado es un solo hueco, del tamaño de la montura',!t(lyra.id)&&h.hueco&&h.tam===2&&h.n==='Lyra'&&h.dir===90&&c0().tokens.filter(x=>x.hueco).length===1,JSON.stringify(c0().tokens));
      ok('el transporte va debajo de los demás, sin hueco',c0().tokens[0].id===carro.id&&c0().tokens[0].mnt==='t'&&!c0().tokens[0].hueco);
      ok('la que nadie mira no sale, y de ella no se dice hacia dónde mira; la que se ve, sí',t(atras.id).oculto&&!('dir' in t(atras.id))&&t(oculto.id).oculto&&!('dir' in t(oculto.id))&&!t(gob.id).oculto&&t(gob.id).dir===270);
      ok('ni el transporte ni la montura montada están en el orden de iniciativa',mesaIniData().lista.map(x=>x.n).sort().join()==='Atras,Goblin,Lyra,Oculto',mesaIniData().lista.map(x=>x.n).join());
      const con=c0().tac.sombra;delete oculto.luz;
      ok('la sombra viaja como una imagen pequeña y la luz de una criatura oculta no se nota en ella',con.startsWith('data:image/')&&con.length<60000&&c0().tac.sombra===con);
      state.mapasTacticos.find(x=>x.id===state.mapaFoco).mesaPJ=true;
      ok('con la ficha del personaje, el jinete va encima y centrado en su montura',(L=>L.findIndex(x=>x.id===poni.id)<L.findIndex(x=>x.id===lyra.id))(c0().tokens)&&t(lyra.id).x===4.5&&t(lyra.id).y===4.5&&!t(poni.id).hueco);
      delete state.mapasTacticos.find(x=>x.id===state.mapaFoco).mesaPJ;state.creatures=antes;state.order=antes.map(c=>c.id);}
    await click('[data-ms="del"]');commit(()=>{MapasTacticos.quitarMapa(state,state.mapaFoco);},'x');
    // un mapa suelto (escenas guardadas antes de enlazarlo con Combate)
    msAnade('mapa');await wait(100);
    const m=MS.capas[0];
    ok('el mapa se añade a pantalla completa con casilla de 2,5 cm y tele de 55"',m.tipo==='mapa'&&m.w===100&&m.h===100&&m.celda===2.5&&m.pantalla===122&&m.cuad===true);
    ok('mientras el mapa está elegido, la vista previa deja arrastrar las fichas',q('.ms-stage').classList.contains('mapasel'));
    const pa=q('[data-ms="mpant"]');pa.value='60';pa.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    ok('elegir un monitor de la lista pone su ancho',m.pantalla===60);
    await typeIn('[data-msf="pantalla"]','900');
    ok('el ancho de pantalla se acota',m.pantalla===600);
    await typeIn('[data-msf="pantalla"]','100');await typeIn('[data-msf="celda"]','99');
    ok('la casilla se acota a 20 cm',m.celda===20);
    await typeIn('[data-msf="celda"]','2.5');
    ok('la escena enviada lleva la calibración',(c=>c.celda===2.5&&c.pantalla===100)(msEscena(false).capas[0]));
    // fichas desde el combate
    await click('[data-ms="mtokcombate"]');
    ok('una ficha por criatura del combate',m.tokens.length===3&&m.tokens.every(t=>t.cid));
    ok('el ogro (Grande) ocupa dos casillas y el goblin una',m.tokens.find(t=>t.n==='Ogro').tam===2&&m.tokens.find(t=>t.n==='Goblin').tam===1);
    ok('las fichas no se pisan: cada una en su casilla',new Set(m.tokens.map(t=>t.x+','+t.y)).size===3);
    await click('[data-ms="mtokcombate"]');
    ok('repetir no duplica fichas',m.tokens.length===3);
    const e1=msEscena(false).capas[0];
    ok('la ficha toma del combate su imagen y el color de su banda',e1.tokens.find(t=>t.n==='Goblin').src===PNG&&e1.tokens.every(t=>/^#[0-9a-f]{6}$/i.test(t.color)));
    ok('sin PG ni CA en lo que viaja',!/"hp"|"ac"|maxHp/.test(JSON.stringify(msEscena(false))));
    // arrastrar en la vista previa
    const g=m.tokens.find(t=>t.n==='Goblin');
    dispatchEvent(new MessageEvent('message',{data:{mesaToken:{capa:m.id,id:g.id,x:7,y:5}},origin:location.origin,source:q('#ms-prev').contentWindow}));await wait(100);
    ok('mover la ficha en la vista previa guarda su casilla',g.x===7&&g.y===5&&q('[data-mt="x"][data-tid="'+g.id+'"]').value==='7');
    dispatchEvent(new MessageEvent('message',{data:{mesaToken:{capa:m.id,id:g.id,x:1,y:1}},origin:location.origin,source:window}));await wait(50);
    ok('un mensaje que no viene de la vista previa se ignora',g.x===7);
    await typeIn('[data-mt="y"][data-tid="'+g.id+'"]','9');
    ok('también se puede escribir la casilla',g.y===9);
    // criatura oculta en el combate
    const gob=state.creatures[0];state.expanded=gob.id;render();await wait(150);
    ok('el combate ofrece ocultar a la criatura a los jugadores',!!q('[data-act="oculto"]'));
    q('[data-act="oculto"]').click();await wait(200);
    ok('la criatura queda oculta y se nota en su fila',gob.oculto===true&&/Oculta/.test(document.body.textContent));
    const li=mesaIniData().lista.find(x=>x.n==='Goblin');
    ok('al orden de iniciativa va marcada como oculta y sin más datos',li.oculto===true&&Object.keys(li).every(k=>['n','actual','caido','color','tok','oculto'].includes(k)));
    ok('su ficha en el mapa sigue al combate y queda oculta',msEscena(false).capas[0].tokens.find(t=>t.id===g.id).oculto===true);
    ok('el inspector no da botón manual a una ficha que sigue al combate',!q('[data-ms="mtokvis"][data-tid="'+g.id+'"]'));
    q('[data-act="oculto"]').click();await wait(200);
    ok('al mostrarla vuelve a verse',gob.oculto===false&&mesaIniData().lista.find(x=>x.n==='Goblin').oculto===false);
    // ficha en blanco, oculta a mano, tamaño y borrar
    await click('[data-ms="mtokvacio"]');
    const fb=m.tokens[m.tokens.length-1];
    ok('ficha en blanco añadida',m.tokens.length===4&&!fb.cid);
    await click('[data-ms="mtokvis"][data-tid="'+fb.id+'"]');
    ok('una ficha manual se oculta a los jugadores',fb.oculto===true&&msEscena(false).capas[0].tokens.find(t=>t.id===fb.id).oculto===true);
    const ts=q('[data-mt="tam"][data-tid="'+fb.id+'"]');ts.value='3';ts.dispatchEvent(new Event('input',{bubbles:true}));await wait(80);
    ok('el tamaño de la ficha se cambia',fb.tam===3);
    await click('[data-ms="mtokdel"][data-tid="'+fb.id+'"]');
    ok('se quita la ficha',m.tokens.length===3&&!m.tokens.some(t=>t.id===fb.id));
    // una criatura que sale del combate se lleva su ficha
    state.creatures=state.creatures.filter(c=>c!==gob);
    ok('si la criatura ya no está en el combate, su ficha no se envía',!msEscena(false).capas[0].tokens.some(t=>t.id===g.id));
    // mapa de fondo desde la galería
    const h=Notas.nuevo('handout','Mazmorra');h.img=PNG;CP.push(h);cpDirty=true;cpFlush();msBiblio();
    const h2=Notas.nuevo('handout','Mapa del puerto');h2.img=PNG;CP.push(h2);const pj=Notas.nuevo('npc','Mapache');pj.img=PNG;CP.push(pj);msBiblio();
    const sale=i=>!!q('#ms-docs button[data-ms="img"][data-id="'+i.id+'"]');
    ok('sin elegir un mapa, la lista enseña toda la Galería',sale(h)&&sale(h2)&&sale(pj)&&q('#ms-libm').hidden);
    await click('[data-ms="mapick"][data-modo="fondo"]');
    ok('al elegir un mapa solo salen los mapas',!sale(h)&&sale(h2)&&!sale(pj)&&!q('#ms-libm').hidden);
    await click('[data-ms="pickno"]');ok('«Cancelar» devuelve la Galería entera',MS.pick===''&&sale(h)&&sale(pj));
    await click('[data-ms="mapick"][data-modo="fondo"]');await click('[data-ms="picktodo"]');ok('«Ver toda la Galería» enseña las demás imágenes',sale(h)&&sale(pj));
    await click('#ms-docs button[data-id="'+h.id+'"]');
    ok('elegir mapa de la galería lo pone de fondo y no crea otra capa',m.nid===h.id&&MS.capas.length===1&&msEscena(false).capas[0].src===PNG);
    ok('la imagen usada como mapa queda apuntada como mapa y la lista vuelve entera',h.campos.doc==='Mapa'&&MS.pick===''&&sale(pj)&&msMapaDe(h)===PNG);
    await click('[data-ms="mapick"][data-modo="token"]');await click('#ms-docs button[data-id="'+h.id+'"]');
    ok('elegir ficha de la galería añade una ficha con su imagen',m.tokens.some(t=>t.nid===h.id)&&msEscena(false).capas[0].tokens.some(t=>t.src===PNG&&t.n==='Mazmorra'));
    // proporción de la pantalla
    const as=q('[data-msg="aspecto"]');as.value='auto';as.dispatchEvent(new Event('input',{bubbles:true}));await wait(80);
    ok('«toda la ventana» llega a la escena',MS.aspecto==='auto'&&msEscena(false).aspecto==='auto');
    as.value='21:9';as.dispatchEvent(new Event('input',{bubbles:true}));await wait(80);
    ok('la vista previa adopta la proporción elegida',msEscena(true).aspecto==='21:9'&&q('.ms-stage').style.aspectRatio.split(' ').join('')==='21/9');
    ok('se guarda con la escena',JSON.parse(Store.get('mesa-estudio-v1')).aspecto==='21:9');
    // iniciativa horizontal
    await click('[data-ms="add"][data-t="iniciativa"]');
    const ic=MS.capas.find(c=>c.tipo==='iniciativa');
    ok('la iniciativa nace vertical y con tokens',ic.orient==='v'&&ic.tokens===true);
    const so=q('[data-msf="orient"]');so.value='h';so.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    ok('se puede poner en horizontal',ic.orient==='h'&&msEscena(false).capas.find(c=>c.tipo==='iniciativa').orient==='h');
    const ct=q('[data-msf="tokens"]');ct.checked=false;ct.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    ok('y quitar los tokens',ic.tokens===false);
    // capa de ambiente: imagen o vídeo en bucle + sonido aparte (sin efectos hechos con código)
    await click('[data-ms="add"][data-t="ambiente"]');
    const am=MS.capas.find(c=>c.tipo==='ambiente');
    const ch=async(s,v)=>{const e=q(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
    ok('el ambiente nace a pantalla completa, sin imagen ni sonido',am.w===100&&am.h===100&&am.visual===''&&am.sonido===false&&!q('[data-ms="ambprueba"]'));
    ok('ya no hay efectos de código ni intensidad',!q('[data-msf="efecto"]')&&!q('[data-msf="intensidad"]')&&!('efecto' in am));
    ok('la imagen o vídeo tiene tres orígenes: ninguno, enlace y carpeta',[...q('[data-msf="visual"]').options].map(o=>o.value).join()===',url,archivo');
    ok('sin imagen ni vídeo no sale la mezcla',!q('[data-msf="mezcla"]'));
    await ch('[data-msf="visual"]','url');
    await typeIn('[data-msf="vurl"]','http://malo.com/a.mp4');
    ok('un enlace http no vale para el vídeo',am.vurl==='');
    await typeIn('[data-msf="vurl"]','https://cdn.ejemplo.com/lluvia.mp4');
    ok('con imagen o vídeo sale la mezcla (normal por defecto) y «pantalla» llega a la escena',am.mezcla==='normal'&&(await ch('[data-msf="mezcla"]','pantalla'),am.mezcla==='pantalla'&&msEscena(false).capas.find(c=>c.tipo==='ambiente').mezcla==='pantalla'));
    ok('un enlace https llega a la escena que se envía',am.vurl==='https://cdn.ejemplo.com/lluvia.mp4'&&(c=>c.visual==='url'&&c.vurl===am.vurl)(msEscena(false).capas.find(c=>c.tipo==='ambiente')));
    await ch('[data-msf="visual"]','archivo');await wait(250);
    ok('con carpeta propia salen sus vídeos e imágenes (no los audios)',[...q('[data-msf="varchivo"]').options].map(o=>o.value).join()===',lluvia.mp4,niebla.gif'&&q('#ms-insp').textContent.includes('C:/sonidos'));
    await ch('[data-msf="varchivo"]','niebla.gif');
    ok('elegir un archivo lo guarda y lo manda a la mesa',am.varchivo==='niebla.gif'&&msEscena(false).capas.find(c=>c.tipo==='ambiente').varchivo==='niebla.gif');
    const cs=q('[data-msf="sonido"]');cs.checked=true;cs.dispatchEvent(new Event('change',{bubbles:true}));await wait(100);
    ok('el sonido es opcional: al activarlo salen volumen y prueba',am.sonido===true&&!!q('[data-msf="volumen"]')&&!!q('[data-ms="ambprueba"]'));
    ok('y llega a la escena que se envía',(c=>c.sonido===true&&c.volumen===40)(msEscena(false).capas.find(c=>c.tipo==='ambiente')));
    await click('[data-ms="ambprueba"]');
    ok('se puede probar el sonido en la vista previa',MS.ambOn===true&&/Parar/.test(q('[data-ms="ambprueba"]').textContent));
    await click('[data-ms="sel"][data-id="'+ic.id+'"]');
    ok('al salir de la capa la prueba se para sola',MS.ambOn===false);
    // origen del sonido: enlace o carpeta propia (ya no existe el generado)
    await click('[data-ms="sel"][data-id="'+am.id+'"]');
    const sf=q('[data-msf="fuente"]');
    ok('el sonido tiene dos orígenes y ninguno es generado',!!sf&&am.fuente==='url'&&[...sf.options].map(o=>o.value).join()==='url,archivo');
    ok('con enlace salen el campo, las radios de SomaFM y el buscador',!!q('[data-msf="url"]')&&!!q('[data-ms="audradio"]')&&!!q('[data-ms="webprov"][data-p="freesound"]'));
    await typeIn('[data-msf="url"]','http://no-seguro.com/a.mp3');
    ok('un enlace http no vale para el sonido',am.url==='');
    await click('[data-ms="audradio"]');
    ok('una radio de la lista rellena el enlace',am.url.startsWith('https://ice1.somafm.com/')&&q('[data-msf="url"]').value===am.url);
    await ch('[data-msf="fuente"]','archivo');await wait(250);
    ok('con carpeta propia salen sus audios (no los vídeos)',am.fuente==='archivo'&&[...q('[data-msf="archivo"]').options].map(o=>o.value).join()===',a.mp3,b.ogg');
    await ch('[data-msf="archivo"]','b.ogg');
    ok('elegir un audio lo guarda y lo manda a la mesa',am.archivo==='b.ogg'&&msEscena(false).capas.find(c=>c.tipo==='ambiente').archivo==='b.ogg');
    // biblioteca de ambientes: guardar, reutilizar, borrar y que sobreviva a recargar
    ok('la biblioteca empieza vacía',MS.amb.length===0&&q('#ms-insp').textContent.includes('Aún no hay ninguno'));
    await click('[data-ms="ambguarda"]');
    ok('sin nombre no guarda nada',MS.amb.length===0);
    q('#ms-amb-n').value='Lluvia fuerte';await click('[data-ms="ambguarda"]');
    ok('se guarda con su nombre y aparece en la lista',MS.amb.length===1&&MS.amb[0].n==='Lluvia fuerte'&&q('.ms-amb .nm').textContent==='Lluvia fuerte');
    ok('guarda enlaces y nombres de archivo, nada más',(s=>s.includes('niebla.gif')&&s.includes('b.ogg')&&!s.includes('data:'))(Store.get('mesa-ambientes-v1')));
    await ch('[data-msf="visual"]','');await ch('[data-msf="sonido"]','');
    am.sonido=false;am.visual='';msInsp();
    await click('[data-ms="ambusa"][data-id="'+MS.amb[0].id+'"]');
    ok('«Usar» recupera la imagen, el sonido y el volumen en la capa',am.visual==='archivo'&&am.varchivo==='niebla.gif'&&am.sonido===true&&am.archivo==='b.ogg'&&am.volumen===40);
    q('#ms-amb-n').value='lluvia FUERTE';await click('[data-ms="ambguarda"]');
    ok('guardar con el mismo nombre lo sustituye',MS.amb.length===1);
    ambLibCarga();
    ok('al recargar la biblioteca sigue ahí',MS.amb.length===1&&MS.amb[0].varchivo==='niebla.gif');
    await click('[data-ms="ambborra"][data-id="'+MS.amb[0].id+'"]');
    ok('se puede borrar',MS.amb.length===0&&Store.get('mesa-ambientes-v1')==='[]');
    // buscar sonidos en Freesound y Jamendo con la clave del usuario
    const sw=q('[data-msf="fuente"]');sw.value='url';sw.dispatchEvent(new Event('change',{bubbles:true}));await wait(250);
    ok('con enlace aparece el buscador con sus dos servicios',!!q('[data-ms="webprov"][data-p="freesound"]')&&!!q('[data-ms="webprov"][data-p="jamendo"]'));
    ok('sin clave de Freesound el buscador remite a Cuenta → APIs',!!q('[data-act="msapis"]')&&!q('[data-web="q"]')&&!q('[data-web="clave"]'));
    const sbU0=SB_USER;SB_USER=sbU0||{id:'u-mesa'};   // en la prueba no hay sesión; la app real exige entrar antes (con sesión, la cuenta no es el libro del acceso y se cierra)
    await click('[data-act="msapis"]');await wait(200);
    ok('se abre Cuenta en la pestaña de claves de APIs',!document.getElementById('acctmodal').hidden&&q('[data-pane="apis"]').hidden===false&&!!q('[data-apik="freesound"]')&&!!q('[data-apik="jamendo"]'));
    ok('Jamendo aparece con clave y Freesound sin ella',q('#ac-apis-body').textContent.includes('Sin clave')&&!!q('[data-act="acapidel"][data-p="jamendo"]'));
    q('[data-apik="freesound"]').value='mala clave!';await click('[data-act="acapisave"][data-p="freesound"]');await wait(150);
    ok('una clave no válida se rechaza',!window.__cl.freesound&&document.getElementById('ac-msg').textContent.length>0);
    q('[data-apik="freesound"]').value='ABCDEF123456';await click('[data-act="acapisave"][data-p="freesound"]');await wait(200);
    ok('la clave válida queda guardada',window.__cl.freesound===true&&!!q('[data-act="acapidel"][data-p="freesound"]'));
    acClose();SB_USER=sbU0;await wait(150);
    ok('con la clave guardada sale el buscador (la clave solo viaja al guardarla)',!!q('[data-web="q"]')&&window.__claves.includes('freesound:ABCDEF123456')&&!JSON.stringify(MS.capas).includes('ABCDEF'));
    ok('Freesound ofrece solo CC0, activado',!!q('[data-web="solo0"]')&&q('[data-web="solo0"]').checked);
    await typeIn('[data-web="q"]','lluvia');await click('[data-ms="websearch"]');await wait(250);
    ok('la búsqueda llega al servicio con la opción CC0',window.__bus.length===1&&window.__bus[0].join('|')==='freesound|lluvia|true');
    ok('salen los resultados con autor, licencia y duración',q('.ms-web li .nm').textContent==='Lluvia'&&q('.ms-web li small').textContent==='ana · CC0 · 1:01');
    await click('[data-ms="webusar"][data-i="0"]');
    ok('usar un resultado pone su enlace y guarda el crédito',am.fuente==='url'&&am.url==='https://cdn.freesound.org/a.mp3'&&am.credito==='Lluvia — ana (CC0) · Freesound'&&q('#ms-insp').textContent.includes('Crédito'));
    ok('y llega a la escena con el audio',msEscena(false).capas.find(c=>c.tipo==='ambiente').url==='https://cdn.freesound.org/a.mp3');
    await click('[data-ms="webprov"][data-p="jamendo"]');
    ok('Jamendo ya tiene clave: sale el buscador sin la casilla CC0',!!q('[data-web="q"]')&&!q('[data-web="solo0"]'));
    await typeIn('[data-web="q"]','bosque');q('[data-web="q"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(250);
    ok('Intro también busca, en Jamendo',window.__bus.length===2&&window.__bus[1][0]==='jamendo'&&window.__bus[1][1]==='bosque');
    await click('[data-act="msapis"]');await wait(200);await click('[data-act="acapidel"][data-p="jamendo"]');await wait(200);acClose();await wait(150);
    ok('se puede borrar la clave desde Cuenta',!q('[data-web="q"]')&&window.__claves.includes('jamendo:')&&window.__cl.jamendo===false);
    // pantalla de carga: se pone y se quita sobre lo que enseña la ventana, con fundido
    MS.capas=[];MS.nombre='Viaje';mesaVent(1).abierta=true;await click('[data-ms="add"][data-t="texto"]');await click('[data-ms="add"][data-t="carga"]');
    const kg=MS.capas[1];
    ok('nace a pantalla completa y lleva a elegir la imagen',kg.tipo==='carga'&&kg.w===100&&kg.h===100&&kg.mov==='acercar'&&MS.tab==='imagenes');
    msTab('escena');await typeIn('[data-msf="t"]','El bosque');msEnviar(false,false);
    const ult=()=>window.__env.filter(x=>x.tipo==='escena').pop();
    ok('viaja con su texto y sin el id de la nota',ult().capas[1].t==='El bosque'&&!('nid' in ult().capas[1])&&mesaQue(1)==='Pantalla de carga · El bosque');
    msCargaVer(1,kg.id);
    ok('al quitarla, con fundido, queda lo de debajo',ult().capas.length===1&&ult().fundido>=800&&!kg.visible);
    msEnviar(true);ok('un cambio cualquiera sigue sin fundido',ult().fundido===0);
    msCargaVer(1,kg.id);ok('y se vuelve a poner',ult().capas.length===2&&ult().fundido>=800);
    // una escena guardada de antes (sin estos campos) se sigue cargando
    Store.set('mesa-estudio-v1',JSON.stringify({fondo:'#102030',capas:[{tipo:'iniciativa',x:1,y:1,w:20,h:80}]}));msLoad();
    ok('las escenas antiguas se cargan con valores por defecto',MS.aspecto==='16:9'&&MS.capas[0].orient==='v'&&MS.capas[0].tokens===true);
    Store.set('mesa-estudio-v1',JSON.stringify({capas:[{tipo:'mapa',celda:'x',pantalla:-4,tokens:[null,{x:'a',tam:99,n:{a:1}},{id:'t',cid:'<b>'}]}]}));msLoad();
    const mm=MS.capas[0];
    ok('un mapa corrupto se sanea',mm.celda===2.5&&mm.pantalla===15&&mm.tokens.length===2&&mm.tokens[0].tam===8&&typeof mm.tokens[0].n==='string'&&mm.tokens[1].cid==='');
  }catch(e){(window.__err=window.__err||[]).push('flujo tras «'+R.c.filter(c=>!c[1]).map(c=>c[0]).join('|')+'»«'+(R.c.length?R.c[R.c.length-1][0]:'-')+'»: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__mapaui.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('estudio de la mesa: mapa de combate, fichas y criaturas ocultas',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-mapaui-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__mapaui.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=68,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
