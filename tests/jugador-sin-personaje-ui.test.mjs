// B6: un jugador solo entra en una campaña (o one-shot) con un personaje suyo unido a ella. Sin él solo ve el nombre de la campaña y el aviso
// «Para entrar en <campaña> une uno de tus personajes» (#view-unir) en lugar de Campaña, Jugar, Grupo, su diario y La Crónica; el catálogo no
// enseña La Crónica ni el Grupo y la campaña ofrece «Unir personaje». Compendio y Personajes siguen abiertos. Unir uno desde el aviso lo
// desbloquea (la ficha queda con dueno = uid de la cuenta). El máster, sin cambios.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest} from './lib.mjs';
import {testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));
const lee=f=>readFileSync(path.join(ROOT,f),'utf8');

test('B6 en el código: la pertenencia manda por dueno y la cadena antigua queda de respaldo',()=>{
  const J=lee('js/vistas/jugador.js'),D=lee('js/vistas/diario-datos.js'),C=lee('js/vistas/cronica.js'),P=lee('js/vistas/paginas.js');
  assert.match(J,/const JUG_CAMP=\['campana','jugadores','diario','cronica'\]/,'las pantallas de campaña que se tapan');
  assert.match(J,/function jugSinPj\(\)\{return esJug\(\)&&/,'jugSinPj');
  assert.match(D,/if\(esJug\(\)\)\{const u=diaUid\(\);if\(f\.dueno&&u\)return f\.dueno===u;/,'diaEsDueno: el uid de la cuenta manda');
  assert.match(D,/const c=diaCuenta\(f\),yo=diaYo\(\);return !!\(c&&yo&&c===yo\);/,'diaEsDueno: la cadena de siempre de respaldo');
  assert.match(C,/PJC\.find\(f=>f&&f\.dueno===yo\)/,'crPJ busca primero por dueno');
  assert.match(C,/function crRuta\(slug\)\{\s*if\(jugSinPj\(\)\)return;/,'crRuta no pinta nada sin personaje');
  assert.match(P,/const sinPj=JUG_CAMP\.includes\(v2\)&&jugSinPj\(\);/,'showView tapa las rutas de campaña');
});

test('B6 cabos sueltos en el código: dueño al unir, Grupos.dueno con la ficha, catálogo, nota «Hoy», carta del fondo y atajos',()=>{
  const J=lee('js/vistas/jugador.js'),PJS=lee('js/vistas/personajes.js'),E=lee('js/vistas/portada-estanteria.js'),K=lee('js/vistas/portada-catalogo.js'),
    F=lee('js/servicios/descansos-bloqueo-y-aspecto.js'),P=lee('js/vistas/paginas.js');
  // 1. el dueño al unir: una sola lógica (jugDuenoAlUnir) que usa pjUnir en todas las vías; jugUnir ya no lo pone por su cuenta
  assert.match(J,/function jugDuenoAlUnir\(f,cid\)\{\s*if\(!f\|\|f\.dueno\|\|jugVista\(\)\)return f;/,'jugDuenoAlUnir: sin tocar si ya tiene dueño o en «Ver como jugador»');
  assert.match(J,/rol=Store\.campaigns\.rol\(cid\)[\s\S]{0,40}return rol==='jugador'\?\{\.\.\.f,dueno:yo\}:f;/,'jugDuenoAlUnir: solo si es jugador en esa campaña');
  assert.doesNotMatch(J,/PJ\[i\]=\{\.\.\.PJ\[i\],dueno:yo\}/,'jugUnir no duplica la lógica del dueño');
  assert.match(PJS,/Ficha\.unir\(i>=0\?jugDuenoAlUnir\(f,c\.id\):f,/,'pjUnir pone el dueño con jugDuenoAlUnir');
  // 2. Grupos.dueno siempre con la ficha entera (con dueño manda la cuenta), nunca con el id suelto
  for(const f of ['js/vistas/personajes.js','js/vistas/acciones.js','js/vistas/diario-datos.js','js/vistas/grupos-campana.js'])
    assert.doesNotMatch(lee(f),/Grupos\.dueno\(GRP,[\w.]*\.id\)/,f+': Grupos.dueno con el id suelto no ve a los jugadores con cuenta');
  // 3. el filtro del jugador sin personaje vive en catLibros (catSinPj ya no existe) y la nota «Hoy» no enseña la sesión
  assert.doesNotMatch(K,/catSinPj/,'catSinPj eliminado del catálogo');
  assert.match(E,/const sinPj=jug&&jugSinPj\(\);/,'catLibros sabe si el jugador no tiene personaje');
  assert.match(E,/if\(c\.id===act&&sinPj\)L\.push\(\{id:'camp:'\+c\.id[\s\S]{0,600}el:\{act:'jugunir'[\s\S]{0,80}abrir:'Unir personaje'/,'la campaña activa: «Unir personaje»');
  assert.match(E,/const fs=sinPj\?PJ\.slice\(\):PJ\.concat\(PJC\);/,'sin las fichas de la campaña');
  assert.match(E,/if\(sesUsa\(\)&&!\(jug&&jugSinPj\(\)\)\)\{const a=Notas\.activa\(CP\)/,'catHoyHTML: sin la sesión');
  // 4. la carta del fondo y los atajos de la portada
  assert.match(F,/sinPj=jugSinPj\(\)[\s\S]{0,300}const notas=!sinPj&&cpLoaded[\s\S]{0,60}fichas=!sinPj&&pjCargado/,'fondoDatos: sin notas ni fichas');
  assert.match(P,/const ps=\(esJug\(\)&&jugSinPj\(\)\?PJ\.slice\(\):PJ\.concat\(PJC\)\)\.slice\(0,3\);/,'#bql-pj: sin las fichas de la campaña');
});

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',dueno:'uid-otro',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],hp:6}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const go=async h=>{location.hash=h;await wait(600);};
  const vis=id=>{const e=document.getElementById(id);return !!e&&!e.hidden;};
  const fuga=()=>[...document.querySelectorAll('.vpage:not([hidden])')].some(v=>/SECRETA-|Mirna/.test(v.textContent));
  const fondo=()=>{try{return JSON.stringify(fondoDatos());}catch{return '';}};
  try{
    await wait(1200);
    PREFS.efectos=false;
    if(!pjCargado)pjLoad();cpLoad();cpLoaded=true;
    Store.campaigns.rename(Store.campaigns.active(),'La Costa');
    CP.push(Notas.norm({id:'pub_s1',tipo:'sesion',nombre:'SECRETA-POSADA',texto:'Llegasteis de noche.',visibilidad:'jugadores',campos:{fecha:'2026-01-01',estado:'jugada',publico:'Llegasteis.'}}),
      Notas.norm({id:'pub_n1',tipo:'npc',nombre:'Mirna',texto:'',visibilidad:'jugadores',campos:{}}),
      Notas.norm({id:'pub_s2',tipo:'sesion',nombre:'SECRETA-HOY',texto:'',visibilidad:'jugadores',campos:{fecha:Notas.fechaDe(Date.now()),estado:'planeada'}}),
      Notas.norm({id:'pub_l1',tipo:'lugar',nombre:'SECRETA-PUERTO',texto:'',visibilidad:'jugadores',campos:{}}));
    // ---- el máster: sin cambios
    ok('máster: no es «jugador sin personaje»',!jugSinPj());
    ok('máster: la nota «Hoy» enseña la sesión de hoy',/SECRETA-HOY/.test(catHoyHTML(false)));
    ok('máster: la carta del fondo enseña lugares y fichas de la campaña',/SECRETA-PUERTO/.test(fondo())&&/Lyra/.test(fondo()));
    // el máster que une una ficha libre (con sesión) no se queda de dueño: lo pone el creador o «Asignar a»
    SB_USER={id:'uid-dm',user_metadata:{usuario:'dm'}};
    PJ.push(Ficha.norm({id:'p8',nombre:'Tor',car:{fue:14,des:12,con:14,int:8,sab:10,car:10},niveles:[{c:'guerrero',hp:10}],hp:12}));
    pjUnir('p8',Store.campaigns.active());
    {const t=PJC.find(f=>f.id==='p8');ok('máster: unir no le pone dueño',!!t&&!t.dueno);}
    pjQuitar('p8');{const k=PJ.findIndex(f=>f.id==='p8');if(k>=0)PJ.splice(k,1);}
    SB_USER=null;
    await go('#inicio');
    ok('máster: los atajos de la portada tienen las fichas de la campaña',/Lyra/.test((document.getElementById('bql-pj')||{}).textContent||''));
    await go('#cronica');
    ok('máster: abre La Crónica (vista previa)',vis('view-cronica')&&!vis('view-unir'));
    await go('#campana/sesion');
    ok('máster: abre la campaña',vis('view-campana')&&!vis('view-unir'));
    await go('#inicio');
    ok('máster: el catálogo tiene La Crónica',catL.some(l=>l.id==='cronica'));
    // ---- el jugador, con cuenta (uid-jug), sin ningún personaje suyo en la campaña (c1 es de otra cuenta) y uno libre en «Mis personajes»
    SB_USER={id:'uid-jug',user_metadata:{usuario:'ana'}};
    PJ.push(Ficha.norm({id:'p9',nombre:'Bran',car:{fue:14,des:12,con:14,int:8,sab:10,car:10},niveles:[{c:'guerrero',hp:10}],hp:12}));
    Store.campaigns.setRol(Store.campaigns.active(),'jugador');navRev();
    ok('jugador: sin personaje unido, jugSinPj',esJug()&&!pjAqui()&&jugSinPj());
    const cr0=document.getElementById('view-cronica').innerHTML;   // lo que dejó el máster al salir (en la app real, cambiar de campaña recarga la página)
    await go('#cronica');
    ok('#cronica: en su lugar, el aviso con el nombre de la campaña',!vis('view-cronica')&&vis('view-unir')&&/Para entrar en La Costa une uno de tus personajes/.test(document.getElementById('view-unir').textContent));
    ok('#cronica: el libro no se ha pintado (ni abierto ni repintado para el jugador)',!crEstado().V.abierto&&document.getElementById('view-cronica').innerHTML===cr0&&document.getElementById('view-cronica').hidden);
    ok('el aviso ofrece «Unir personaje» con sus personajes libres y crear uno nuevo',!!document.querySelector('#view-unir summary')&&/Unir personaje/.test(document.querySelector('#view-unir summary').textContent)
      &&!!document.querySelector('#view-unir [data-act="jugunirpj"][data-id="p9"]')&&!document.querySelector('#view-unir [data-id="c1"]')&&!!document.querySelector('#view-unir [data-act="pjnew"]'));
    for(const [h,v] of [['#campana/sesion','view-campana'],['#campana/npc','view-campana'],['#campana/diario','view-campana'],['#campana/jugadores','view-jugadores'],['#jugadores','view-jugadores'],['#diario/c1','view-diario'],['#cronica/indice','view-cronica']]){
      await go(h);ok(h+': el aviso en lugar de la pantalla de campaña',!vis(v)&&vis('view-unir')&&!fuga());}
    await go('#compendio/conjuros');
    ok('el compendio sigue abierto',location.hash==='#compendio/conjuros'&&!vis('view-unir')&&[...document.querySelectorAll('#view-compendio,#view-conjuros')].some(x=>!x.hidden));
    await go('#personajes');
    ok('sus personajes siguen abiertos',vis('view-personajes')&&!vis('view-unir'));
    await go('#inicio');
    const camp=catPorId['camp:'+Store.campaigns.active()];
    ok('catálogo: sin La Crónica ni el Grupo',!catL.some(l=>l.id==='cronica'||l.id==='grupo'));
    ok('catálogo: la campaña ofrece «Unir personaje»',!!camp&&camp.el.act==='jugunir'&&camp.abrir==='Unir personaje'&&!camp.acc.some(a=>a.href));
    ok('catálogo: sin las fichas de la campaña en Personajes',!catL.some(l=>l.id==='pj:c1')&&catL.some(l=>l.id==='pj:p9'));
    ok('catálogo: nada de la campaña a la vista',!/SECRETA-|Mirna/.test(document.getElementById('gr-estanteria').textContent));
    ok('catálogo: la campaña sin acciones de sesión ni «Ver el diario»',!!camp&&!camp.acc.some(a=>/sesi|diario|Descanso/i.test(a.t)||['seshoy','relcorto','rellargo','sesend'].includes(a.act)));
    ok('nota «Hoy»: sin la sesión de hoy',!/SECRETA-HOY/.test(catHoyHTML(true)));
    ok('carta del fondo: sin lugares ni fichas de la campaña',fondo()!==''&&!/SECRETA-|Lyra/.test(fondo()));
    ok('atajos de la portada: sin fichas de otros jugadores',!/Lyra/.test((document.getElementById('bql-pj')||{}).textContent||''));
    ok('sin novedades de La Crónica',crNovedades().nuevos===0);
    // ---- unir desde el aviso desbloquea
    await go('#cronica');
    document.querySelector('#view-unir [data-act="jugunirpj"][data-id="p9"]').click();await wait(800);
    const u=PJC.find(f=>f.id==='p9');
    ok('unir: la ficha pasa a la campaña con dueno = su cuenta',!!u&&u.dueno==='uid-jug'&&!PJ.some(f=>f.id==='p9'));
    ok('unir: ya tiene personaje aquí',pjAqui()&&!jugSinPj());
    ok('unir: la misma ruta enseña ya La Crónica',location.hash==='#cronica'&&vis('view-cronica')&&!vis('view-unir')&&crEstado().V.abierto);
    await go('#campana/sesion');
    ok('con personaje: entra en Campaña › Jugar',vis('view-campana')&&!vis('view-unir'));
    await go('#inicio');
    ok('con personaje: el catálogo vuelve a tener La Crónica',catL.some(l=>l.id==='cronica'));
    // el botón «Unir a esta campaña» de la hoja (data-act="pjunir"): el jugador con cuenta también se queda de dueño
    PJ.push(Ficha.norm({id:'p7',nombre:'Ivo',car:{fue:10,des:14,con:12,int:10,sab:14,car:10},niveles:[{c:'explorador',hp:10}],hp:11}));
    await go('#personajes/p7');
    {const b=document.querySelector('#pj-body [data-act="pjunir"]');ok('hoja: «Unir a esta campaña»',!!b);if(b){b.click();await wait(600);}}
    {const t=PJC.find(f=>f.id==='p7');ok('hoja: unir pone dueno = su cuenta',!!t&&t.dueno==='uid-jug');}
    Store.campaigns.setRol(Store.campaigns.active(),'master');SB_USER=null;
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__jugsinpj.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('B6: el jugador sin personaje unido solo ve el aviso; con uno unido, la campaña; el máster, igual',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-jugsinpj-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__jugsinpj.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=25,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
