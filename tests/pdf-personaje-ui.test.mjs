// La ventana «PDF del personaje», en el navegador: la hoja oficial, la avanzada (cuaderno con sus hojas a elegir) y las cartas de conjuro aparte; verlas, imprimirlas y guardarlas en la app de escritorio.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta. No usa el Manual: los conjuros de prueba van en la ficha y en un módulo propio.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,PAGE_RAW,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const niv=(c,n)=>Array.from({length:n},()=>({c,hp:4})),car={fue:8,des:14,con:14,int:16,sab:10,car:10};
const LARGO=Array.from({length:60},(_,i)=>'Frase número '+(i+1)+' de un conjuro que no cabe en una sola carta de ninguna manera.').join(' ');
const CONJUROS=[{n:'Muro de prueba',lv:3,sch:'Evocación',ct:'Acción',rg:'36 m / 120 f / 24 cas',comp:'V, S, M (50 po*)',dur:'1 min',conc:true,use:'TdS Des.',cls:['Mago'],d:LARGO+'\nCon un espacio de conjuro de nivel superior. El muro crece 3 m.'},
  {n:'Chispa de prueba',lv:0,sch:'Evocación',ct:'Acción',rg:'18 m / 60 f / 12 cas',comp:'V, S',dur:'Instant.',use:'D20+ata.conj.',cls:['Mago'],d:'Una chispa <b>&</b> nada más.\nMejora de truco. El daño aumenta en 1d10 a nivel 5.'},
  {n:'Aviso de prueba',lv:1,sch:'Abjuración',ct:'1 min o ritual',rg:'Toque',comp:'V',dur:'8 h',rit:true,use:'Directo',cls:['Mago'],d:'Suena una campanilla.'}];
const FICHAS=[{v:1,id:'c1',nombre:'Lyra <b>',origen:'campana',campana:'local',car,niveles:niv('mago',5),habil:{arcanos:2},conjuros:CONJUROS.map(c=>c.n),magia:{hab:'int',prep:['Aviso de prueba'],niv:{}}},
  {v:1,id:'c2',nombre:'Bron',origen:'campana',campana:'local',car,niveles:niv('guerrero',3),conjuros:[]}];
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('camp-fichas-v1',${JSON.stringify(JSON.stringify(FICHAS)).replace(/</g,'\\u003c')});</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]),q=s=>document.querySelector(s);
  const click=async sel=>{const b=q(sel);if(!b)throw new Error('no hay '+sel);b.click();await wait(150);};
  // hasta que la vista previa termina de componerse
  const lista=async()=>{for(let i=0;i<300;i++){await wait(100);const b=q('#prtprev .btn.primary');if(b&&b.getAttribute('aria-disabled')==='false')return +(/(\\d+) página/.exec(q('#pdf-est').textContent)||[])[1];}throw new Error('la vista previa no termina: '+q('#pdf-est').textContent);};
  const elige=async(n,v)=>{q('#prtprev [name="'+n+'"][value="'+v+'"]').click();return lista();};
  const doc=()=>new DOMParser().parseFromString(q('#prtprev iframe').srcdoc,'text/html'),fin=()=>dispatchEvent(new Event('afterprint'));
  try{
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(1200);window.__sinImprimir=true;
    await importModule(JSON.stringify({libro:'Pruebas',conjuros:${JSON.stringify(CONJUROS).replace(/</g,'\\u003c')}}),'pruebas.json','PRU');await wait(300);
    location.hash='#personajes/c1';await wait(600);const titulo=document.title;
    await click('[data-act="pjprint"]');
    ok('se abre en la hoja oficial, con las tres versiones',!q('#prtprev').hidden&&q('[name="pdf-v"]:checked').value==='oficial'&&document.querySelectorAll('[name="pdf-v"]').length===3&&/class="hoja|hs-pg|class="hs/.test(q('#prtprev iframe').srcdoc));
    const n=await elige('pdf-v','avanzada');let d=doc();
    ok('avanzada: tantas páginas como dice, sobre pergamino, y el documento sin red ni scripts',n>1&&d.querySelectorAll('.ha.pergamino>.ha-p').length===n&&/default-src 'none'/.test(q('#prtprev iframe').srcdoc)&&!d.querySelector('script,link'));
    ok('el nombre va escapado',!d.querySelector('.ha-pie b')&&d.querySelector('.ha-pie').textContent.startsWith('Lyra <b>'));
    ok('con conjuros se ofrecen las cartas',!!q('[data-pdfsec="cartas"]')&&!!q('#pdf-prep')&&!!d.querySelector('.ca'));
    await elige('pdf-f','blanco');ok('fondo blanco',!!doc().querySelector('.ha.blanco')&&!doc().querySelector('.ha.pergamino'));
    q('[data-pdfsec="cartas"]').click();const m=await lista();ok('sin las cartas hay menos páginas',m<n&&!doc().querySelector('.ca')&&doc().querySelectorAll('.ha-p').length===m);
    // varios cambios seguidos: vale el último
    for(const v of ['pergamino','blanco','pergamino'])q('[name="pdf-f"][value="'+v+'"]').click();await lista();await wait(300);ok('varios cambios seguidos: queda el último',!!doc().querySelector('.ha.pergamino')&&doc().querySelectorAll('.ha-p').length===m);
    await click('[data-act="pdfimprime"]');
    const p=q('#printdoc'),s=p.firstChild.shadowRoot,pag=()=>[...document.head.querySelectorAll('style')].filter(x=>x.textContent.includes('@page{size:A4 portrait;margin:0}')).length;
    ok('al imprimir va en una raíz sombra, a página completa y con su nombre',q('#prtprev').hidden&&!!s&&s.querySelectorAll('.ha-p').length===m&&pag()===1&&document.title==='Lyra <b> - Hoja avanzada'&&document.documentElement.classList.contains('printing'));
    fin();ok('al acabar no queda nada',!p.innerHTML&&pag()===0&&document.title===titulo&&!document.documentElement.classList.contains('printing'));
    // cartas aparte, y desde Exportar
    await click('[data-act="pjexport"]');await click('dialog[open] [data-act="pjprint"]');
    ok('desde Exportar se abre la misma ventana y recuerda lo elegido',!q('#prtprev').hidden&&q('[name="pdf-v"]:checked').value==='avanzada');await lista();ok('y las hojas quitadas',!q('[data-pdfsec="cartas"]').checked);
    await elige('pdf-v','cartas');d=doc();
    const cartas=[...d.querySelectorAll('.ca')],nombres=cartas.map(c=>c.querySelector('h2').textContent),frases=cartas.filter(c=>c.querySelector('h2').textContent==='Muro de prueba').map(c=>c.querySelector('.ca-tx').textContent).join(' ');
    ok('cartas aparte: por nivel, de los trucos arriba, y la continuación detrás de la suya',nombres[0]==='Chispa de prueba'&&nombres[1]==='Aviso de prueba'&&nombres.length>3&&nombres.slice(2).every(x=>x==='Muro de prueba')&&cartas[2].querySelector('.ca-nm small').textContent==='1/'+(cartas.length-2));
    ok('no se pierde ni una frase, y la banda de niveles va en la última',Array.from({length:60},(_,i)=>'Frase número '+(i+1)+' de').every(x=>frases.replace(/\\s+/g,' ').includes(x))&&cartas.slice(2).findIndex(c=>c.querySelector('.ca-su'))===cartas.length-3);
    ok('hojas limpias, con marcas de corte y de naipe',!d.querySelector('.ha-marco')&&d.querySelectorAll('.ca-hoja.ca-naipe').length===d.querySelectorAll('.ca-corte').length);
    ok('los datos, limpios y escapados',/18 m\\s*12 casillas/.test(cartas[0].textContent)&&!!cartas[0].querySelector('.ca-av')&&/Ataque de conjuro \\+6/.test(cartas[0].textContent)&&/50 po \\(se gasta\\)/.test(cartas[2].textContent)&&/CD 14 · Destreza/.test(cartas[2].textContent)&&/8 horas/.test(cartas[1].textContent));
    await elige('pdf-t','grande');ok('tamaño grande',!!doc().querySelector('.ca-hoja')&&!doc().querySelector('.ca-naipe'));
    q('#pdf-prep').click();await lista();ok('solo trucos y preparados',[...doc().querySelectorAll('.ca h2')].map(x=>x.textContent).join()==='Chispa de prueba,Aviso de prueba');
    // en la app de escritorio: guardar
    await click('[data-act="prtvclose"]');let env=null;const shell=window.__AppShell;window.__AppShell={pdf:{guardar:async x=>{env=x;return {ok:true,paginas:1};}}};
    await click('[data-act="pjprint"]');await lista();ok('en la app hay «Guardar PDF…»',!!q('[data-act="pdfguarda"]')&&!!q('[data-act="pdfimprime"]'));
    await click('[data-act="pdfguarda"]');
    ok('se manda el documento suelto, con su nombre, y se cierra',env&&env.nombre==='Lyra <b> - Cartas de conjuro'&&Array.isArray(env.secs)&&!env.secs.length&&env.html.startsWith('<!doctype html>')&&env.html.includes('ca-hoja')&&!/background:#6b6b6b;padding/.test(env.html)&&q('#prtprev').hidden);
    window.__AppShell=shell;
    // quien no lanza conjuros
    location.hash='#personajes/c2';await wait(600);await click('[data-act="pjprint"]');
    ok('sin conjuros no se ofrecen las cartas, y lo último elegido no estorba',!q('[name="pdf-v"][value="cartas"]')&&q('[name="pdf-v"]:checked').value==='oficial'&&/class="hoja|hs-pg|class="hs/.test(q('#prtprev iframe').srcdoc));
    await elige('pdf-v','avanzada');ok('ni las cartas ni el libro de conjuros en el cuaderno',!q('[data-pdfsec="cartas"]')&&!q('[data-pdfsec="conjuros"]')&&!!q('[data-pdfsec]')&&!q('#pdf-prep'));
    q('#prtprev').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));ok('Esc cierra',q('#prtprev').hidden);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__pdf.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL,PAGE_RAW));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('PDF del personaje: oficial, avanzada y cartas de conjuro',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:180000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-pdf-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${port}/__pdf.html`],{maxBuffer:64<<20,timeout:170000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=20,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
