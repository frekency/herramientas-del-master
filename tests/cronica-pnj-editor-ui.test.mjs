// La Crónica y el editor del PNJ: el bloque «Lo que ven los jugadores» (texto en Markdown y «Mostrar en La Crónica») se ve también con la
// ficha compartida («Jugadores» o «Cualquiera con el enlace»), con un aviso de que ahora la ficha viaja entera y un botón «Pasar a «Solo yo»».
// Ida y vuelta: el máster marca la casilla, pasa la ficha a «Solo yo» y el PNJ sale en La Crónica del jugador (copias «pub_<id>»), sin
// nada privado de la ficha. Cambiar «Quién puede verlo» repinta el bloque. El mismo patrón vale para los lugares.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(600);};
  const D=s=>document.querySelector('#cp-det '+s);
  const pon=async(s,v)=>{const n=D(s);n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const aviso=()=>D('.cppubbox .cppubaviso'),pnjCron=()=>scCronica().pnj.map(x=>x.nombre);
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    {const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);}
    PREFS.efectos=false;   // desde 900 px el cambio de libro lleva su efecto (cierre y apertura, o el tope de 3,5 s con el tiempo virtual): el flujo va sin Efectos, con el cambio en el acto
    Store.campaigns.create('Phandelver');
    if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}
    CP.push(Notas.norm({id:'p1',tipo:'npc',nombre:'PIP',texto:'NOTAS-PRIVADAS',visibilidad:'jugadores',campos:{rol:'Mediano',secreto:'SECRETO-PIP',estado:'vivo'}}));
    CP.push(Notas.norm({id:'p2',tipo:'npc',nombre:'Sildar',visibilidad:'enlace',campos:{rol:'Caballero'}}));
    CP.push(Notas.norm({id:'l1',tipo:'lugar',nombre:'Phandalin',visibilidad:'jugadores',campos:{clase:'Pueblo'}}));
    cpDirty=true;cpFlush();
    const pip=CP.find(i=>i.id==='p1');

    // 1) PNJ compartido («Jugadores»): el bloque se ve, con aviso y botón, y el texto y la casilla siguen ahí
    await go(Notas.href(pip));
    ok('PNJ compartido: el bloque «Lo que ven los jugadores» se pinta',!!D('.cppubbox')&&/Lo que ven los jugadores/.test(D('.cppubbox h4').textContent));
    ok('PNJ compartido: aviso de que la ficha se ve entera, con La Crónica',!!aviso()&&/Ahora los jugadores ven esta ficha entera/.test(aviso().textContent)&&/\\(y La Crónica\\)/.test(aviso().textContent)&&/«Solo yo»/.test(aviso().textContent));
    ok('PNJ compartido: botón «Pasar a «Solo yo»»',!!D('[data-act="cpsoloyo"]')&&D('[data-act="cpsoloyo"]').textContent==='Pasar a «Solo yo»');
    ok('PNJ compartido: textarea y casilla «Mostrar en La Crónica» visibles',!!D('[data-cpf="campos.publico"]')&&!!D('[data-cpf="campos.vercron"]')&&/Mostrar en La Crónica/.test(D('[data-cpf="campos.vercron"]').closest('label').textContent));
    ok('PNJ compartido: nota de que solo se publica en «Solo yo»',/solo se publica cuando la ficha está en «Solo yo»/.test(D('.cppubbox').textContent));
    ok('el selector «Quién puede verlo» está en la ficha y dice «Jugadores»',!!D('.cpvis [data-cpf="visibilidad"]')&&D('[data-cpf="visibilidad"]').value==='jugadores');

    // 2) marcar la casilla y escribir con la ficha compartida: se guarda, pero no se publica
    D('[data-cpf="campos.vercron"]').click();await wait(150);
    await pon('[data-cpf="campos.publico"]','Un mediano **valiente**.');
    ok('casilla y texto guardados en la ficha',pip.campos.vercron===true&&pip.campos.publico==='Un mediano **valiente**.');
    ok('compartida: scPub no publica nada y La Crónica no lo enseña',scPub(pip)===null&&!pnjCron().includes('PIP'));

    // 3) «Pasar a «Solo yo»»: cambia la visibilidad, repinta sin aviso y guarda
    D('[data-act="cpsoloyo"]').click();await wait(400);
    cpFlush();
    ok('«Pasar a «Solo yo»»: visibilidad dm',pip.visibilidad==='dm');
    ok('sin aviso, con el texto y la casilla marcada',!aviso()&&!!D('[data-cpf="campos.vercron"]')&&D('[data-cpf="campos.vercron"]').checked&&D('[data-cpf="campos.publico"]').value==='Un mediano **valiente**.');
    ok('el selector de visibilidad dice «Solo yo»',D('[data-cpf="visibilidad"]').value==='dm');
    ok('guardado en la campaña con «dm»',(()=>{const g=Notas.cargar(Store.get('camp-notes-v1')).find(i=>i.id==='p1');return g&&g.visibilidad==='dm'&&g.campos.vercron===true;})());
    {const p=scPub(pip);
     ok('Solo yo: scPub publica foto, nombre, estado y texto, nada privado',!!p&&p.vercron&&p.nombre==='PIP'&&p.estado==='vivo'&&p.publico==='Un mediano **valiente**.'&&!/SECRETO|NOTAS-PRIVADAS|Mediano/.test(JSON.stringify(p)));}
    ok('vista previa del máster: PIP en La Crónica',pnjCron().includes('PIP'));

    // 4) el selector de visibilidad también repinta el bloque
    const sil=CP.find(i=>i.id==='p2');
    await go(Notas.href(sil));
    ok('«Cualquiera con el enlace»: aviso',!!aviso()&&D('[data-cpf="visibilidad"]').value==='enlace');
    await pon('[data-cpf="visibilidad"]','dm');
    ok('selector a «Solo yo»: el bloque se repinta sin aviso y el foco sigue en el selector',sil.visibilidad==='dm'&&!aviso()&&document.activeElement===D('[data-cpf="visibilidad"]'));
    await pon('[data-cpf="visibilidad"]','jugadores');
    ok('selector a «Jugadores»: vuelve el aviso',sil.visibilidad==='jugadores'&&!!aviso());

    // 5) un lugar compartido: el mismo patrón, sin mencionar La Crónica
    await go(Notas.href(CP.find(i=>i.id==='l1')));
    ok('lugar compartido: aviso sin La Crónica, botón, texto y casilla del mapa',!!aviso()&&!/Crónica/.test(aviso().textContent)&&!!D('[data-act="cpsoloyo"]')&&!!D('[data-cpf="campos.publico"]')&&!!D('[data-cpf="campos.vermapa"]'));

    // 6) el jugador: solo sus copias «pub_<id>»; PIP sale en su Crónica y Sildar (compartido entero) no viaja por aquí
    const copias=CP.filter(i=>!i.id.startsWith('pub_')).map(i=>{const p=scPub(i);return p?scPubNota(i.id,p):null;}).filter(Boolean);
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');
    CP.length=0;CP.push(...copias);
    {const L=scCronica().pnj,x=L.find(n=>n.nombre==='PIP');
     ok('jugador: PIP en La Crónica con su texto y estado',!!x&&x.publico==='Un mediano **valiente**.'&&x.estado==='vivo');
     ok('jugador: nada privado de la ficha y sin Sildar',!/SECRETO|NOTAS-PRIVADAS|Mediano/.test(JSON.stringify(CP))&&!L.some(n=>n.nombre==='Sildar'));}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('La Crónica y el editor del PNJ: bloque «Lo que ven los jugadores» con la ficha compartida, «Pasar a «Solo yo»» e ida y vuelta al jugador',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__cronica-pnj.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cronica-pnj-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1440,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__cronica-pnj.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,20,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
