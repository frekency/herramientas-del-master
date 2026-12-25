// La página de un dispositivo (mando.html): pinta las pantallas y los bloques que manda la app, sin perder lo que se está escribiendo. La app es de mentira
// (tests/fixtures/mando-app-falsa.js) y habla por el canal cifrado de verdad, dentro de la propia página: sin red ni Supabase.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {ROOT,read,mime,testNav} from './lib.mjs';
import {BROWSER,execEdge} from './edge-compartido.mjs';

const PASOS=`
const R=[],wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.push([n,!!v,x===undefined?'':String(x).slice(0,300)]),q=s=>document.querySelector(s),qq=s=>[...document.querySelectorAll(s)];
const hasta=async f=>{for(let i=0;i<60&&!f();i++)await wait(100);return !!f();};
const clic=async s=>{const e=q(s);if(!e)throw new Error('no hay '+s);e.click();await wait(150);};
const ir=async(id,listo)=>{await clic('#nav [data-v="'+id+'"]');await hasta(()=>APP.hola.pag===id&&(!listo||q(listo)));};
const escribe=(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};
const ultima=()=>JSON.stringify(APP.pide.at(-1)),estrecha=()=>document.documentElement.scrollWidth<=innerWidth;
const errores=[];addEventListener('error',e=>errores.push(e.message));addEventListener('unhandledrejection',e=>errores.push(String(e.reason)));
`,FIN=`catch(e){R.push(['sin excepciones',false,e.stack]);}ok('sin errores en la página',!errores.length,errores);const p=document.createElement('pre');p.id='R';p.textContent=JSON.stringify(R);document.body.append(p);`;
const MASTER=`try{
  await hasta(()=>window.APP&&q('.trn'));
  ok('una barra con las nueve pantallas y sin salirse de ancho',qq('#nav button').length===9&&!q('#nav').hidden&&estrecha());
  ok('de quién es el turno y quién va después (el caído se salta)',/Capitán bandido/.test(q('.trn h2').textContent)&&/Después, Bandido 2/.test(q('.trn').textContent),q('.trn').textContent);
  ok('los botones de turno, abajo y una sola vez',!q('#turnos').hidden&&qq('[data-a*="turno"]').length===2);
  await clic('#turnos .lat');ok('Siguiente pide pasar turno',ultima()==='{"k":"turno","d":1}',ultima());
  // lo que se escribe no se pierde aunque la app mande cambios
  await clic('.fila');const c=q('[data-c="cant"]');c.focus();escribe(c,'12');APP.D.combate.lista[0].pg=20;APP.D.combate.lista.splice(2,1);APP.pon();
  await hasta(()=>/^20/.test(q('.cr .pgn').textContent));
  ok('al llegar un cambio siguen el campo, el foco y la cantidad',q('[data-c="cant"]')===c&&document.activeElement===c&&c.value==='12'&&qq('.cr').length===4);
  await clic('.vp [data-pg="dmg"]');ok('Daño con esa cantidad, y el campo queda vacío',ultima()==='{"k":"pg","id":"p1","m":"dmg","n":12}'&&c.value==='',ultima()+c.value);
  // mover por el mapa
  ok('la criatura abierta trae ocho direcciones y su casilla',qq('.cruz button').length===8&&/C4/.test(q('.cruz p').textContent)&&estrecha());
  await clic('.cruz [aria-label="Mover arriba a la derecha"]');ok('cada dirección pide un paso',ultima()==='{"k":"paso","id":"p1","dx":1,"dy":-1}',ultima());
  await clic('[data-key="c2"] .fila');ok('quien no está en el mapa no los tiene',!!q('[data-key="c2"] .panel')&&!q('.cruz'));
  // notas
  await ir('m4','.nl');ok('sin combate en la pantalla no hay botones de turno',q('#turnos').hidden);
  ok('lista de notas, de 40 en 40, con los tipos',qq('.nl').length===40&&qq('.tipos button').length===6);
  await clic('[data-u="masres"]');await hasta(()=>qq('.nl').length===80);ok('Ver más añade detrás',qq('.nl').length===80&&APP.pide.at(-1).de===40);
  const b=q('.bus input');b.focus();escribe(b,'número 7');await hasta(()=>APP.pide.at(-1).q==='número 7'&&!/número 9/.test(q('.nls').textContent));
  ok('buscar conserva el campo y el foco',q('.bus input')===b&&document.activeElement===b&&b.value==='número 7'&&qq('.nl').length>1,qq('.nl').length);
  await clic('.nl');await hasta(()=>q('.nt h2'));ok('la nota pide su texto con nv y se lee',APP.hola.nv==='n7'&&/doppelgänger/.test(q('.nt').textContent));
  ok('el texto que llega se enseña tal cual, sin interpretarlo',!q('.nt section b')&&q('.nt').textContent.includes('<b>No</b>'));
  await clic('.volver');ok('volver deja la búsqueda como estaba',q('.bus input').value==='número 7'&&!q('.nt')&&APP.hola.nv==='');
  // imágenes
  await ir('m5','.mnt img');await hasta(()=>q('.mnt img').getAttribute('src'));ok('las miniaturas se piden y se ponen',/^data:image/.test(q('.mnt img').getAttribute('src'))&&APP.imgs.length>0);
  await clic('.mnt');await hasta(()=>q('#vis').open);await clic('#vis [data-u="elige"]');
  ok('con varias ventanas pregunta a cuál',qq('#vis [data-u="envia"]').length===2);
  await clic('#vis [data-u="envia"]');ok('enviar a la ventana',/"k":"enviar","v":1,"nid":"n2"/.test(ultima()),ultima());
  await clic('[data-u="cierravis"]');ok('se cierra',!q('#vis').open&&APP.hola.nv==='');
  // dados
  await ir('m6','.dds');await clic('[data-u="dado"][data-v="20"]');ok('un d20 suelto ofrece ventaja',qq('[data-u="dadv"]').length===3);
  await clic('[data-u="dadv"][data-v="1"]');await clic('[data-u="mod"][data-v="1"]');const s=q('[data-c="quien"]');s.value='p1';s.dispatchEvent(new Event('change',{bubbles:true}));
  await clic('[data-u="tirar"]');ok('tira con ventaja, modificador y firma',ultima()==='{"k":"tira","g":[[20,1]],"mod":1,"adv":1,"quien":"p1","etq":""}'.replace('[20,1]','[1,20]'),ultima());
  await clic('[data-u="dado"][data-v="6"]');ok('con más dados no hay ventaja',!q('[data-u="dadv"]'));await clic('[data-u="menos"][data-v="6"]');ok('se pueden quitar',!q('[data-u="menos"][data-v="6"]'));
  ok('la última en grande y los naturales con palabras',q('.ultima strong').textContent==='25'&&/20 natural/.test(q('.ultima').textContent)&&/1 natural/.test(q('.tiradas').textContent));
  APP.D.dados={...APP.D.dados,rueda:true};APP.pon();await hasta(()=>/rodando/.test(q('.rueda').textContent));ok('mientras ruedan, lo dice y no deja tirar otra vez',/rodando/.test(q('.rueda').textContent)&&q('[data-u="tirar"]').disabled);
  // sonido
  await ir('m7','.gen');const v=q('[data-volgen]');escribe(v,'30');v.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);ok('volumen general',ultima()==='{"k":"volgen","n":30}',ultima());
  await clic('[data-a*="mudo"]');ok('silencio',ultima()==='{"k":"mudo","on":true}');await clic('[data-a*="silencio"]');ok('parar todo',ultima()==='{"k":"silencio"}');
  // la ventana y una escena guardada
  await ir('m3','#esctl [data-a]');ok('la ventana trae sus mandos',!q('#escena').hidden&&q('#pag').hidden&&!!q('[data-u="mover"]'));
  ok('y, con el mapa del combate puesto, los botones de la ficha elegida',qq('#esctl .cruz button').length===8&&/F7.*6 m de 9 m/.test(q('#esctl .cruz p').textContent)&&q('[data-c="elige"]').value==='c2');
  {const s=q('[data-c="elige"]');s.value='p1';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);ok('elegir otra la elige en la app',ultima()==='{"k":"elige","id":"p1"}',ultima());}
  await ir('m8');ok('la escena guardada, sin mandos',!q('#escena').hidden&&q('#esctl').hidden&&q('#marco iframe').clientHeight>300,q('#marco iframe').clientHeight);
  // varios bloques y las cuentas atrás
  await ir('m9','.cta');ok('cada bloque en su sitio; una imagen que ya no está se salta',qq('.blq').length===5&&qq('.mnt').length===2&&estrecha());
  const t=q('.cta').textContent,n=APP.pide.length;await wait(2300);ok('la cuenta atrás corre sola, sin pedir nada',/^12:/.test(t)&&q('.cta').textContent!==t&&APP.pide.length===n,t+' '+q('.cta').textContent);
  ok('acabada, avisa',/Tiempo/.test(qq('.cta')[2].textContent));
  // si la app dice que no, se nota y se puede repetir
  APP.falla='busca';await ir('m4','.bus');escribe(q('.bus input'),'x');await hasta(()=>q('[data-u="rebusca"]'));APP.falla='';await clic('[data-u="rebusca"]');await hasta(()=>!q('[data-u="rebusca"]'));ok('una búsqueda fallida se puede repetir',!q('[data-u="rebusca"]'));
  const g=Object.keys(localStorage).filter(k=>k.startsWith('hdm-mando'));ok('recuerda la última pantalla de este enlace, sin guardar el enlace',g.length===1&&localStorage[g[0]]==='m4'&&!g[0].includes('AAAA'),g);
  APP.PANT.splice(0,9,{id:'z',n:'Una',t:'bloques',bl:[{id:'q',t:'texto',tx:'Hola'}]});APP.pon();await hasta(()=>q('.libre'));ok('con una sola pantalla no hay barra; si quitan la que se veía, pasa a otra',q('#nav').hidden&&q('.libre').textContent==='Hola');
}`;
const VER=`try{
  await hasta(()=>window.APP&&!q('#nav').hidden&&q('#marco iframe'));
  ok('la mesa a pantalla completa, con navegación si hay más de una',document.body.classList.contains('lleno')&&qq('#nav button').length===2&&q('#esctl').hidden);
  await ir('v2','.oj');
  ok('el orden de turnos, sin vida ni botones',qq('.oj').length===3&&!q('.oj .pgn')&&/Enemigo oculto/.test(q('.oj.turno').textContent));
  ok('nada que pulsar que pida algo a la app',!q('[data-a]')&&!q('[data-u="tirar"]')&&!q('.bus')&&q('#turnos').hidden);
  ok('un bloque del máster no se pinta aunque llegue',!q('.sb')&&qq('.blq').length===7);
  ok('el grupo respeta lo que se ha elegido enseñar',/38/.test(q('.pj').textContent)&&!/CA 13/.test(q('.pj').textContent));
  await clic('.mnt');ok('una imagen se ve en grande, sin enviar',q('#vis').open&&!q('#vis .env'));
  ok('no ha pedido ninguna acción',APP.pide.length===0);
}`;

async function corre(modo,pasos,tam){
  const srv=http.createServer((req,res)=>{
    let u=decodeURIComponent(req.url.split('?')[0]);if(u==='/mesa.html')u='/desktop/mesa.html';
    const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!existsSync(f)){res.writeHead(404);return res.end();}
    res.writeHead(200,{'Content-Type':mime(f)});
    res.end(u==='/mando.html'?read('mando.html').replace(/<script defer src="https:[^>]*><\/script>/,'<script type="module" src="tests/fixtures/mando-app-falsa.js"></script>').replace('</body>',()=>'<script type="module">'+PASOS+pasos+FIN+'</script></body>'):readFileSync(f));
  });
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  try{
    const out=await new Promise((si,no)=>execEdge(['--headless','--virtual-time-budget=45000','--window-size='+tam,'--dump-dom',`http://127.0.0.1:${srv.address().port}/mando.html?modo=${modo}#k=${'A'.repeat(22)}`],{timeout:55000,maxBuffer:1<<26},(e,o)=>e?no(e):si(o)));
    const m=/<pre id="R">([\s\S]*?)<\/pre>/.exec(out);assert.ok(m,'el flujo no terminó');
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));
    assert.deepEqual(R.filter(x=>!x[1]),[]);assert.ok(R.length>6);
  }finally{srv.closeAllConnections();srv.close();}
}
const skip=!BROWSER&&'no hay Edge ni Chrome';
testNav('dispositivo del máster: pantallas, bloques, buscadores, dados y sonido',{skip},()=>corre('master',MASTER,'390,844'));
testNav('dispositivo de los jugadores: solo mira si no se le pide nada',{skip},()=>corre('ver',VER,'1180,820'));
