// Escenas del plan de sesión y lo que ve el jugador (resumen y escenas marcadas como visibles).
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}]}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const click=async sel=>{const b=document.querySelector(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  const typeIn=async(sel,v)=>{const i=document.querySelector(sel);if(!i)throw new Error('no hay '+sel);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));await wait(100);};
  try{
    await wait(1200);
    const s=Notas.nuevo('sesion','La cripta');CP.push(s);cpDirty=true;cpFlush();
    location.hash=Notas.href(s);await wait(500);
    ok('no hay nada público mientras no se marque',scPub(cpGet(s.id))===null);
    await click('#cp-det [data-act="cpadd"][data-f="escenas"]');
    ok('la escena nueva se abre con sus campos',!!document.querySelector('#cp-det details.esc[open] textarea'));
    await wait(500);   // D6: vacía se ve para escribir, pero no se guarda ni se sube
    ok('la escena vacía no se guarda ni se sube',cpGet(s.id).campos.escenas.length===1&&JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===s.id).campos.escenas.length===0&&scSnapshot()['nota:'+s.id].campos.escenas.length===0);
    await typeIn('[data-cpesc="0:t"]','El puente roto');
    await typeIn('[data-cpesc="0:d"]','El jefe espera abajo. SECRETO: es el padre de Lyra.');
    await typeIn('[data-cpesc="0:r"]','Un puente colgante cruza la garganta.');
    await typeIn('[data-cpesc="0:lugar"]','Garganta Negra');
    const t=document.querySelector('[data-cpesc="0:tipo"]');t.value='combate';t.dispatchEvent(new Event('input',{bubbles:true}));
    ok('la escena guarda título, descripción, lugar y tipo',(r=>r.t==='El puente roto'&&r.lugar==='Garganta Negra'&&r.tipo==='combate'&&/SECRETO/.test(r.d))(cpGet(s.id).campos.escenas[0]));
    ok('sin marcar «mostrar», los jugadores no reciben nada',scPub(cpGet(s.id))===null);
    const p=document.querySelector('[data-cpesc="0:pub"]');p.checked=true;p.dispatchEvent(new Event('input',{bubbles:true}));
    ok('mientras la sesión no termina, los jugadores no reciben nada aunque la escena sea visible',scPub(cpGet(s.id))===null);
    cpGet(s.id).campos.estado='jugada';
    const pb=scPub(cpGet(s.id));
    ok('al marcarla (y terminar la sesión) sale en lo público',pb&&pb.escenas.length===1&&pb.escenas[0].t==='El puente roto');
        {const j=JSON.stringify(scPub((()=>{const c=cpGet(s.id);c.texto='SECRETO del plan';return c;})()));ok('lo público lleva el resumen de la escena, nunca su plan ni el texto de la sesión',/puente colgante/.test(j)&&!/padre|SECRETO|jefe/.test(j));}
    ok('un resumen solo también se publica',scPub({tipo:'sesion',visibilidad:'dm',nombre:'x',campos:{estado:'jugada',publico:'Llegáis al pueblo',escenas:[]}}).publico==='Llegáis al pueblo');
    ok('una sesión ya compartida no duplica',scPub({tipo:'sesion',visibilidad:'jugadores',nombre:'x',campos:{publico:'a',escenas:[]}})===null);
    const n=scPubNota('abc',{nombre:'La cripta',fecha:'2026-11-21',estado:'planeada',publico:'Resumen',escenas:[{t:'Uno',tipo:'social',d:'d',lugar:'l',ok:false}]});
    ok('el jugador recibe una copia de solo lectura con las escenas',n&&n.id==='pub_abc'&&n.campos.escenas.length===1&&n.visibilidad==='jugadores');
    cpSel=s.id;cpTab='plan';cpRenderDet();
    ok('la sesión tiene cuatro pestañas y no deja elegir visibilidad',document.querySelectorAll('.sestabs .sestab').length===4&&!document.querySelector('[data-cpf="visibilidad"]'));
    document.querySelector('[data-act="cptab"][data-t="dm"]').click();
    ok('la pestaña del máster edita el resumen del máster',!!document.querySelector('[data-cpf="campos.resumen"]')&&!document.querySelector('[data-cpf="campos.publico"]'));
    document.querySelector('[data-act="cptab"][data-t="jug"]').click();
    ok('la pestaña de jugadores edita lo que ven ellos',!!document.querySelector('[data-cpf="campos.publico"]')&&!document.querySelector('[data-cpf="campos.resumen"]'));
    cpTab='plan';cpRenderDet();
    // puzzles: la solución nunca sale; lo jugable lleva solo una huella y se comprueba en la vista del jugador
    try{
    const pz=Notas.nuevo('puzzle','Cofre de la torre');pz.campos.solucion='Mover las palancas 3-1-2';pz.campos.respuesta='Tres uno dos';pz.campos.jugable=true;pz.campos.pistas=[{t:'El reloj marca las tres',ok:true},{t:'Pista secreta',ok:false}];pz.campos.publico='Un cofre con tres palancas';
    const pp=scPub(pz),pj=JSON.stringify(pp);
    ok('lo público del puzzle lleva la pista dada, no la solución ni la respuesta',pp&&pp.pistas.length===1&&pp.jugable&&pp.hash&&!/palancas 3-1-2|Tres uno dos|secreta/.test(pj));
    const vn=scPubNota(pz.id,pp);CP.push(vn);cpSel=vn.id;cpTipo='puzzle';cpRenderDet();
    document.getElementById('pz-in').value='  TRES, uno... dos! ';document.querySelector('[data-act="pzprobar"]').click();
    ok('la respuesta correcta se acepta aunque cambien mayúsculas, acentos y signos',document.getElementById('pz-res').classList.contains('ok'));
    document.getElementById('pz-in').value='cuatro';document.querySelector('[data-act="pzprobar"]').click();
    ok('una respuesta mala se rechaza',document.getElementById('pz-res').classList.contains('no'));
    }catch(e){ok('PUZZLE ERROR '+e+' '+String(e.stack).slice(0,300),false);}
    // PNJ: bloque de estadísticas propio, inventario y «acompaña al grupo» al empezar un combate
    try{
    const np=Notas.nuevo('npc','Brisa la escolta');np.campos.secreto='Es una espía';CP.push(np);cpDirty=true;cpFlush();cpSel=np.id;cpTipo='npc';cpRenderDet();
    ok('el PNJ tiene bloque de estadísticas, casilla de acompañar e inventario',!!document.querySelector('.cpst [data-cpst="ca"]')&&document.querySelectorAll('.cpst .cpst6 input').length===6&&!!document.querySelector('[data-cpf="campos.acompana"]')&&!!document.querySelector('[data-act="cpadd"][data-f="inventario"]'));
    await typeIn('[data-cpst="ca"]','15');await typeIn('[data-cpst="pg"]','27');await typeIn('[data-cpst="bi"]','3');await typeIn('[data-cpst="ab:1"]','16');await typeIn('[data-cpst="ataques"]','Estoque: +5, 1d8+3');
    const ne=cpGet(np.id).campos.stats;
    ok('las estadísticas se guardan',ne.ca===15&&ne.pg===27&&ne.bi===3&&ne.ab[1]===16&&/Estoque/.test(ne.ataques));
    await click('#cp-det [data-act="cpadd"][data-f="inventario"]');await typeIn('[data-cpinv="0:n"]','Poción de curación');
    ok('el inventario del PNJ se guarda',cpGet(np.id).campos.inventario[0].n==='Poción de curación');
    await click('#cp-det [data-act="cpadd"][data-f="inventario"]');await wait(500);   // D6: el objeto vacío no se guarda
    ok('un objeto añadido y vacío no se guarda',cpGet(np.id).campos.inventario.length===2&&JSON.parse(Store.get(CPKEY)).items.find(x=>x.id===np.id).campos.inventario.length===1);
    ok('lo que ven los jugadores no incluye sus estadísticas',!/Estoque|espía|27/.test(JSON.stringify(scPub(cpGet(np.id))||{})));
    const fl=cpNpcFila(cpGet(np.id));
    ok('la fila de combate sale de sus estadísticas',fl&&fl.maxHp===27&&fl.ac===15&&fl.initBonus===3&&/Estoque/.test(fl.notes)&&fl.npc===np.id);
    ok('sin acompañar no se pregunta por él',!acompPend().some(x=>x.id===np.id));
    const ck=document.querySelector('[data-cpf="campos.acompana"]');ck.checked=true;ck.dispatchEvent(new Event('input',{bubbles:true}));
    ok('al marcarlo acompaña y sale en la lista',cpGet(np.id).campos.acompana===true&&acompPend().some(x=>x.id===np.id));
    PREFS.bandejaDados=false;   /* al empezar, las iniciativas que faltan van por la bandeja de dados (asíncrona); aquí se prueba a quién se pregunta, no la bandeja */
    start();await wait(400);
    const dl=document.querySelector('dialog.ask[open]');
    ok('al empezar el combate se pregunta por el PNJ que acompaña',!!dl&&/Brisa/.test(dl.textContent)&&!state.active);
    if(dl){dl.querySelector('button.primary').click();await wait(400);}
    const cb=state.creatures.find(c=>c.npc===np.id);
    ok('si se acepta, el PNJ entra con sus datos y el combate empieza',cb&&cb.maxHp===27&&cb.ac===15&&cb.initBonus===3&&state.active);
    ok('ya no se vuelve a preguntar',!acompPend().length);
    }catch(e){ok('PNJ ERROR '+e+' '+String(e.stack).slice(0,300),false);}
    CP=CP.filter(x=>x.tipo!=='npc');cpSel=s.id;cpTipo='sesion';
    CP.push(n);cpSel=n.id;cpRenderDet();
    ok('la vista del jugador no tiene campos editables',!document.querySelector('#cp-det input,#cp-det textarea')&&/Uno/.test(document.getElementById('cp-det').textContent));
    ok('la copia del jugador no se vuelve a subir como nota',!('nota:pub_abc' in scSnapshot()));
    // lugares anidados con mapa
    const reg=Notas.nuevo('lugar','Costa de la Espada');CP.push(reg);cpDirty=true;cpFlush();
    cpSel=reg.id;reg.mapa='data:image/png;base64,iVBORw0KGgo=';cpRenderDet();
    document.getElementById('cp-pinl').value='Phandalin';await click('[data-act="cppinarm"]');
    const ph=CP.find(x=>x.nombre==='Phandalin');
    ok('al marcar un lugar nuevo se crea dentro del actual',ph&&ph.tipo==='lugar'&&ph.campos.padre==='Costa de la Espada');
    const im=document.querySelector('#cp-map img');im.getBoundingClientRect=()=>({left:0,top:0,width:200,height:100});
    im.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:50,clientY:25}));await wait(100);
    ok('la chincheta queda en su sitio en porcentaje',reg.campos.pines.length===1&&reg.campos.pines[0].x===25&&reg.campos.pines[0].y===25&&reg.campos.pines[0].l==='Phandalin');
    ok('el mapa y las chinchetas sobreviven a guardar y cargar',(c=>c&&c.mapa&&c.campos.pines.length===1)(Notas.cargar(Notas.guardar(CP)).find(x=>x.id===reg.id)));
    const sub=Notas.nuevo('lugar','Taberna Rueda del Carro');sub.campos.padre='Phandalin';CP.push(sub);
    ok('la ruta de un lugar va de la región al lugar',Notas.ruta(CP,sub).map(x=>x.nombre).join('>')==='Costa de la Espada>Phandalin');
    ok('los lugares dentro de otro se listan',Notas.lugaresDentro(CP,reg).map(x=>x.nombre).join()==='Phandalin');
    // PNJ, lugar, tienda y misión: solo sale lo que el máster decide
    const pn=Notas.nuevo('npc','Mirela');pn.campos.secreto='es la madre del jefe';pn.texto='Nota privada';CP.push(pn);
    ok('un PNJ sin descripción pública no se publica',scPub(pn)===null);
    pn.campos.publico='Posadera amable de Phandalin';const pp=scPub(pn);
    ok('del PNJ solo sale la descripción pública, nunca su secreto ni sus notas',pp&&pp.publico==='Posadera amable de Phandalin'&&!/madre|privada/.test(JSON.stringify(pp)));
    const ti=Notas.nuevo('tienda','Rueda');ti.campos.inventario=[{n:'Daga',p:'2 po',c:'3'}];CP.push(ti);
    ok('el inventario no sale mientras no se marque',scPub(ti)===null);
    ti.campos.verinv=true;ok('con la casilla marcada sale el inventario',scPub(ti).inventario.length===1);
    const mi=Notas.nuevo('mision','Hijo');mi.campos.objetivos=[{t:'Buscar',ok:false}];mi.campos.verobj=true;mi.campos.estado='activa';
    const mp=scPubNota('m1',scPub(mi));
    ok('la copia del jugador de una misión lleva sus objetivos',mp.tipo==='mision'&&mp.campos.objetivos.length===1&&mp.campos.verobj===true);
    reg.campos.vermapa=false;ok('un mapa sin marcar no se publica',scPub(reg)===null);
    reg.campos.vermapa=true;ok('con la casilla marcada sale el mapa, pero no la chincheta de un lugar que los jugadores no conocen',(q=>q&&q.mapa&&q.pines.length===0&&!/Phandalin/.test(JSON.stringify(q)))(scPub(reg)));
    ph.campos.publico='Un pueblo minero';ok('la chincheta de un lugar conocido sí sale',(q=>q.pines.length===1&&q.pines[0].l==='Phandalin')(scPub(reg)));
    {const c=scPubNota(reg.id,scPub(reg)),d=document.createElement('div');d.innerHTML=cpPubVista(c);const p=d.querySelector('.pin');
      ok('en la vista del jugador la chincheta está en su sitio y se puede pulsar',!!p&&p.tagName==='BUTTON'&&p.style.left==='25%'&&p.style.top==='25%');}
    pn.visibilidad='jugadores';ok('una ficha ya compartida no duplica lo público',scPub(pn)===null);
    // galería de documentos
    const big='data:image/jpeg;base64,'+'A'.repeat(700000);
    ok('un documento admite una imagen grande y un PNJ no',Notas.norm({tipo:'handout',nombre:'Carta',img:big}).img===big&&Notas.norm({tipo:'npc',nombre:'x',img:big}).img===null);
    ok('la galería es una pestaña de la campaña',Notas.TIPOS.some(x=>x[0]==='handout')&&!!document.querySelector('[data-cptabs] a[href="#campana/handout"]')||CP_GRUPOS.some(g=>g[1].includes('handout')));
    const ho=Notas.nuevo('handout','Carta del barón');ho.texto='Querido capitán,'+String.fromCharCode(10)+'La cripta debe permanecer cerrada.';CP.push(ho);cpDirty=true;cpFlush();
    ok('un documento nace oculto para los jugadores',ho.visibilidad==='dm');
    ok('un documento solo de texto se puede convertir en carta para la mesa',/^data:image[/]jpeg;base64,/.test(cpCartaImg(ho)));
    cpSel=ho.id;cpRenderDet();ok('el documento tiene su bloque con la imagen y los botones',!!document.querySelector('#cp-det .cpho')&&!!document.querySelector('#cp-det #cp-img'));
    ho.img='data:image/png;base64,iVBORw0KGgo=';cpRenderDet();document.querySelector('#cp-det [data-act="cpzoom"]').click();await wait(100);
    ok('ver a pantalla completa abre el visor y Escape lo cierra',(z=>z&&!z.hidden&&!!z.querySelector('img'))(document.getElementById('cpzoom')));
    document.getElementById('cpzoom').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(60);
    ok('el visor se cierra',document.getElementById('cpzoom').hidden);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__escenas.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('escenas de sesión y lo que ven los jugadores',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-esc-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__escenas.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=42,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
