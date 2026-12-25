// Los datos que se imprimen en el PDF del personaje (js/personajes/hojas/hoja-datos.js): orden por niveles, especie aparte, textos enteros, usos de cada rasgo y armas del equipo.
// Necesita Edge o Chrome y el Manual del Jugador (datos/privado); si falta algo, el test se salta.
import {assert,http,readFileSync,existsSync,mkdtempSync,rmSync,execFile,os,path,ROOT,testNav,MANUAL_JS,mime,paginaTest} from './creador-lib.mjs';

const BROWSER=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(b=>existsSync(b));
const niv=(c,n)=>Array.from({length:n},()=>({c,hp:6})),base={v:1,origen:'campana',campana:'local',car:{fue:16,des:12,con:14,int:16,sab:10,car:10},conjuros:[],dotes:[]};
const FICHAS=[
  {...base,id:'c1',nombre:'Bron',especie:'Enano',subclase:'Campeón',trasfondo:'Soldado',niveles:niv('guerrero',5),dotes:['Afortunado'],inventario:[{n:'Hacha a dos manos',q:1,eq:true},{n:'Daga',q:1}],
    rasgos:[{id:'m1',n:'Marca del barón',txt:'Texto <b>mío</b>.',r:''}],recursos:[{id:'q1',n:'Favor',max:3,uso:1,rec:'largo'}]},
  {...base,id:'c2',nombre:'Lyra',especie:'Gnomo',subclase:'',niveles:niv('mago',3),conjuros:['Luz','Escudo','Conjuro que no existe'],magia:{hab:'int',prep:['Escudo'],niv:{}}}];
const HEAD=`<script>window.__err=[];addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__err.push(e.message);});addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('camp-fichas-v1',${JSON.stringify(JSON.stringify(FICHAS))});</script>`;
const TAIL=`<script>(async()=>{const R={c:[]},ok=(n,v)=>R.c.push([n,!!v]),wait=ms=>new Promise(r=>setTimeout(r,ms));try{
  await wait(1200);${MANUAL_JS}pjSyncRec();
  const {hojaDatos}=await import('./js/personajes/hojas/hoja-datos.js'),D=hojaDatos(PJC.find(x=>x.id==='c1')),M=hojaDatos(PJC.find(x=>x.id==='c2')),r=n=>D.rasgos.find(x=>x.n.startsWith(n));
  const cl=D.rasgos.filter(x=>x.k==='clase').map(x=>x.nivel);
  ok('los rasgos de clase van por niveles',cl.length>6&&cl.every((n,i)=>n>0&&(!i||cl[i-1]<=n)));
  ok('primero los de clase, después los de especie y al final los demás',D.rasgos.map(x=>x.k).join().replace(/(\\w+)(,\\1)+/g,'$1')==='clase,especie,otros');
  ok('los de especie salen como tales',r('Aguante enano').k==='especie'&&r('Afinidad con la piedra').rec);
  ok('un rasgo con paréntesis en la tabla encuentra su recurso',r('Acción súbita').rec&&r('Acción súbita').rec.n==='Acción súbita');
  ok('los usos de una dote quedan en la dote y los sueltos, en recursos',D.dotes[0].recs.map(q=>q.n).join()==='Puntos de suerte'&&D.recursos.map(q=>q.n).join()==='Favor');
  ok('un texto escrito a mano sale tal cual y escapado',r('Marca del barón').html==='<p>Texto &lt;b&gt;mío&lt;/b&gt;.</p>');
  const L=M.rasgos.find(x=>x.n==='Lanzamiento de conjuros'),guardado=PJC.find(x=>x.id==='c2').rasgos.find(x=>x.n===L.n).txt;
  ok('un texto que la ficha guarda cortado a 2000 caracteres sale entero',guardado.length>1900&&!/\\.$/.test(guardado)&&/\\.<\\/p>$/.test(L.html));
  ok('las armas equipadas dan su ataque y las guardadas no',D.ataques[0].n==='Hacha a dos manos'&&D.ataques[0].b==='+6'&&!D.ataques.some(a=>a.n==='Daga')&&D.ataques.at(-1).n==='Ataque sin armas');
  ok('un conjuro sin datos no pasa por truco y va al final',M.conjuros.map(c=>c.n).join()==='Luz,Escudo,Conjuro que no existe'&&M.conjuros[2].sinDatos&&!M.conjuros[0].sinDatos);
}catch(e){__err.push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
R.err=window.__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;

testNav('PDF del personaje: los datos de la hoja',{skip:!BROWSER&&'no hay Edge ni Chrome',manual:true,timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__hoja.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(HEAD,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}});
  await new Promise(k=>srv.listen(0,'127.0.0.1',k));const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-hoja-'));
  try{
    const dom=await new Promise((si,no)=>execFile(BROWSER,['--headless','--mute-audio','--disable-gpu','--no-first-run','--no-default-browser-check','--user-data-dir='+prof,'--virtual-time-budget=60000','--dump-dom','http://127.0.0.1:'+srv.address().port+'/__hoja.html'],{maxBuffer:64<<20,timeout:110000},(e,o)=>e&&!o?no(e):si(o)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.equal(R.c.length,9);
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
