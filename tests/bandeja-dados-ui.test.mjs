// Bandeja de dados: cada tirada del usuario se lanza en una bandeja que aparece en el centro con dados 3D (dice-box) y, al parar, el total
// sale en grande encima (role=status), con la etiqueta y el desglose debajo. El resultado lo manda la física (onRollComplete); aquí el motor 3D
// es uno falso (window.__dadosMotor) que suelta los valores cuando el test quiere. Sin 3D, la bandeja con dados dibujados (window.__dadosAnimMs
// fija su espera); con «menos movimiento», solo el resultado grande;
// con la preferencia apagada (PREFS.bandejaDados=false), el aviso de abajo como antes. Comprueba también ventaja (2d20), daño con varios
// dados, 20 natural, pifia, cansancio (data-pen), Esc, cierre solo y que el clic repetido del mismo botón no tira dos veces.
// El cartel va por fases: la bandeja se va antes (window.__dadosBandejaMs) y el cartel se queda solo con una barra que baja hasta que se va
// él (window.__dadosResMs); un clic dentro no lo cierra, uno fuera (también el que lanza otra tirada) o su ✕, sí.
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

const STORE={'camp-fichas-v1':[{v:1,id:'c1',nombre:'Lyra',origen:'campana',campana:'local',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},
  niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'mago',hp:4}],hp:10}]};
const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(STORE)}))localStorage.setItem(k,JSON.stringify(v));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const body=()=>document.getElementById('pj-body');
  const rol=async v=>{const s=document.getElementById('pj-rol');if(!s)return;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
  const ib=()=>body().querySelector('.pjsheet [data-roll="pjchk"][data-lbl="Iniciativa"]');
  const B=()=>document.getElementById('dbandeja'),Rs=()=>document.getElementById('dresul'),T0=()=>document.getElementById('toast');
  const abierta=()=>!!B()&&B().classList.contains('abierta')&&B().matches(':popover-open');
  const visto=()=>!!Rs()&&Rs().classList.contains('ve')&&Rs().matches(':popover-open');
  const num=()=>Rs().querySelector('.dresul-n').textContent,lin=()=>Rs().querySelector('.dresul-l').textContent;
  // motor falso: guarda lo que se le pide y suelta los dados con __suelta([[valores del grupo 1],[…]])
  const M={n:[],roll(notas){this.n.push(notas);return new Promise(r=>{window.__suelta=vals=>r(vals.map(v=>({rolls:v.map(x=>({value:x})),value:v.reduce((a,b)=>a+b,0)})));});}};
  const suelta=async v=>{window.__suelta(v);await wait(60);};
  const esc=async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(600);};
  const sb=(who,html)=>{const d=document.createElement('div');d.className='sb';d.dataset.who=who;d.innerHTML=html;document.body.append(d);return d;};
  try{
    await wait(1200);
    ${ACCESO_JS}await (window.__acEsperar?window.__acEsperar():wait(250));
    const ac=document.getElementById('acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}await wait(100);
    if(ac)new MutationObserver(()=>{if(!ac.hidden){ac.hidden=true;syncModalOpen();}}).observe(ac,{attributes:true,attributeFilter:['hidden']});
    location.hash='#personajes/c1';await wait(500);await rol('dm');
    ok('la preferencia viene encendida de serie y está en Preferencias',PREFS.bandejaDados!==false&&!!document.querySelector('#mm-prefs #pf-dados[role="switch"]'));
    ok('dice-box no se carga al arrancar (ni la bandeja existe)',!B()&&!DB.motorP);
    window.__dadosMotor=M;
    const md=+ib().dataset.mod;
    // ---- la bandeja entra y el resultado espera a los dados
    ib().click();await wait(60);
    ok('la bandeja entra (clase abierta, capa superior) y pide 1d20',abierta()&&JSON.stringify(M.n[0])==='["1d20"]');
    ok('mientras ruedan no hay resultado',!visto());
    ok('el lienzo de los dados no recibe clics',getComputedStyle(document.getElementById('dbandeja-c')).pointerEvents==='none');
    ib().click();await wait(60);
    ok('un clic repetido en el mismo botón mientras ruedan no tira otra vez',M.n.length===1);
    await suelta([[20]]);
    ok('20 natural: total en grande con la etiqueta (sin el nombre: sale de su hoja), el desglose y «Natural 20»',visto()&&num()===String(20+md)&&/^Iniciativa · d20: 20/.test(lin())&&/Natural 20/.test(lin())&&Rs().classList.contains('nat20'));
    ok('el resultado se anuncia (role=status, aria-live=polite)',Rs().getAttribute('role')==='status'&&Rs().getAttribute('aria-live')==='polite');
    await esc();
    ok('Esc cierra el resultado y la bandeja sale',!visto()&&!abierta());
    // ---- pifia y cierre por fases: la bandeja se va antes y el cartel se queda solo con su barra, que baja hasta que se cierra él
    window.__dadosResMs=1600;window.__dadosBandejaMs=500;
    ib().click();await wait(60);await suelta([[1]]);
    ok('pifia: total y «Pifia» destacados',visto()&&num()===String(1+md)&&/Pifia/.test(lin())&&Rs().classList.contains('nat1'));
    const barra=()=>Rs().querySelector('.dresul-barra');
    ok('el cartel lleva la barra (oculta al lector) y dura lo que el cartel',!!barra()&&barra().getAttribute('aria-hidden')==='true'&&getComputedStyle(barra()).animationDuration==='1.6s');
    ok('el cartel lleva su ✕ y «Ver historial», botones de verdad',Rs().querySelector('.dresul-x').tagName==='BUTTON'&&Rs().querySelector('.dresul-hist').tagName==='BUTTON');
    await wait(700);
    ok('a los ~0,5 s la bandeja se va y el cartel se queda solo',!abierta()&&visto());
    // la barra corre (no está en pausa) y, si ya arrancó, va por encima del 20 %. Con la máquina cargada, el navegador sin cabeza y el tiempo
    // virtual adelantan los temporizadores sin pintar fotogramas: la animación puede seguir pendiente de arrancar (pending, currentTime 0)
    // aunque hayan pasado los 700 ms del temporizador; eso es del entorno de prueba, no de la barra, y entonces solo se exige que esté en marcha
    {const a=barra().getAnimations()[0];
      ok('la barra va bajando',!!a&&a.animationName==='dresul-baja'&&a.playState==='running'&&!Rs().classList.contains('pausa')&&(a.pending||a.effect.getComputedTiming().progress>0.2));}
    Rs().querySelector('.dresul-l').click();await wait(100);
    ok('un clic dentro del cartel no lo cierra',visto());
    await wait(1300);
    ok('el cartel se cierra solo al acabar la barra',!visto()&&!abierta());
    // ---- clic fuera, ✕ del cartel y otra tirada con el cartel a la vista
    {ib().click();await wait(60);await suelta([[12]]);
      const f=document.createElement('div');f.style.cssText='width:10px;height:10px';document.body.append(f);
      ok('con la bandeja aún detrás',visto()&&abierta());
      f.click();await wait(400);f.remove();
      ok('un clic fuera del cartel lo quita al instante con la bandeja',!visto()&&!abierta());
      ib().click();await wait(60);await suelta([[12]]);
      Rs().querySelector('.dresul-x').click();await wait(400);
      ok('el ✕ del cartel lo cierra con la bandeja',!visto()&&!abierta());
      ib().click();await wait(60);await suelta([[5]]);const n0=M.n.length;
      ib().click();await wait(60);
      ok('otra tirada con el cartel a la vista: lo quita y lanza la nueva',!visto()&&abierta()&&M.n.length===n0+1);
      await suelta([[6]]);
      ok('… y su cartel sale sin que lo cierre el clic anterior',visto()&&num()===String(6+md));
      await esc();}
    delete window.__dadosResMs;delete window.__dadosBandejaMs;
    // ---- cansancio: se aplica al final y se ve en el desglose
    ib().dataset.pen='-4';ib().click();await wait(60);await suelta([[14]]);
    ok('cansancio: total con −4 y «− 4 cansancio» en el desglose',num()===String(14+md-4)&&/d20: 14 .* − 4 cansancio/.test(lin()));
    delete ib().dataset.pen;await esc();
    // ---- otra tirada sustituye a la que rueda
    {ib().click();await wait(60);const n0=M.n.length;
      const x=sb('Trasgo','<button type="button" data-roll="chk" data-mod="2" data-lbl="prueba de FUE">+2</button>');state.adv=1;const l0=state.log.length;
      x.querySelector('button').click();await wait(60);
      ok('ventaja: otra tirada sustituye a la anterior y pide 2d20',M.n.length===n0+1&&JSON.stringify(M.n[n0])==='["2d20"]');
      await suelta([[14,9]]);
      ok('ventaja: se queda el mayor, con el desglose de los dos',num()==='16'&&/Trasgo · prueba de FUE · d20: 14 \\/ 9 → 14 \\+ 2/.test(lin()));
      ok('ventaja: el registro, con el mensaje de siempre (la tirada sustituida no apunta nada)',state.log.length===l0+1&&state.log[0].msg==='Trasgo · prueba de FUE: 16 (d20 14 / 9 → 14 +2)');
      state.adv=0;await esc();
      // ---- daño con varios dados: la suma real de los dados + el modificador, la última tirada y el aviso con la instrucción
      x.innerHTML='<button type="button" data-roll="dmg" data-ex="2d6+3" data-ty="">2d6+3</button>';
      x.querySelector('button').click();await wait(60);
      ok('daño: pide 2d6',JSON.stringify(M.n[M.n.length-1])==='["2d6"]');
      await suelta([[4,5]]);
      ok('daño: total 12 con «2d6: 4 + 5 + 3»',num()==='12'&&/2d6: 4 \\+ 5 \\+ 3/.test(lin()));
      ok('daño: última tirada, registro con el formato de siempre y aviso para aplicarlo',state.lastRoll&&state.lastRoll.v===12&&/2d6\\+3 → \\[4, 5\\]\\+3 = 12/.test(state.log[0].msg)&&/Pulsa − en el objetivo/.test(T0().textContent));
      await esc();x.remove();}
    // ---- «menos movimiento»: sin bandeja ni motor, solo el resultado grande
    {const mm=window.matchMedia,n0=M.n.length;window.matchMedia=q=>/reduced-motion/.test(q)?{matches:true,media:q,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm.call(window,q);
      let v1=false,v2=false;
      try{ib().click();await wait(60);v1=visto();ib().click();await wait(60);v2=visto()&&!Rs().classList.contains('sale');}finally{window.matchMedia=mm;}
      const v=+num()-md;
      ok('menos movimiento: sin bandeja ni motor, solo el resultado grande',v1&&!abierta()&&visto()&&M.n.length===n0&&v>=1&&v<=20);
      ok('menos movimiento: el clic que lanza la tirada no cierra su propio cartel y otra tirada no lo pisa',v2);
      await esc();}
    // ---- sin 3D (sin motor ni WebGL, o abierta como file://): la bandeja sale igual, con dados dibujados que se lanzan; el resultado, al
    // pararse. window.__dadosAnimMs fija la espera del lanzamiento para que el test no dependa de los tiempos de la animación
    {delete window.__dadosMotor;DB.sin3d=true;window.__dadosAnimMs=400;ib().click();await wait(60);
      const dib=()=>B().querySelector('.dbandeja-dib');
      ok('sin 3D: la bandeja sale con un d20 dibujado (aria-hidden) y su etiqueta, aún sin resultado',abierta()&&dib().querySelectorAll('.cat-dado').length===1
        &&dib().getAttribute('aria-hidden')==='true'&&dib().querySelector('.ddado-et').textContent==='d20'&&!visto());
      ok('el panel no recibe clics (solo el ✕)',getComputedStyle(B()).pointerEvents==='none'&&getComputedStyle(B().querySelector('.dbandeja-x')).pointerEvents==='auto');
      await wait(500);
      const v=+num()-md,cara=dib().querySelector('.cat-gana text');
      ok('sin 3D: al pararse, el resultado grande con el desglose y la bandeja sigue detrás',visto()&&abierta()&&/Iniciativa · d20: \\d+/.test(lin())&&v>=1&&v<=20);
      ok('sin 3D: la cara de arriba del dado dibujado es el valor tirado',!!cara&&cara.textContent.replace('.','')===String(v));
      const cx=document.documentElement.clientWidth/2,cy=innerHeight/2,c=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
      ok('el resultado y la bandeja, centrados en la pantalla',[Rs(),B()].every(e=>{const [x,y]=c(e);return Math.abs(x-cx)<3&&Math.abs(y-cy)<3;}));
      await esc();
      ok('sin 3D: Esc cierra el resultado y la bandeja a la vez',!visto()&&!abierta());
      const pr=dadosBandeja({grupos:[{qty:15,sides:6}],etq:'muchos'});await wait(60);
      ok('sin 3D: con más de 12 dados, 12 dibujados y «+3»',dib().querySelectorAll('.cat-dado').length===12&&(dib().querySelector('.ddado-mas')||{}).textContent==='+3');
      await esc();
      ok('sin 3D: Esc mientras se lanzan cancela la tirada (null) sin resultado',await pr===null&&!visto()&&!abierta());
      const p3=dadosBandeja({grupos:[{qty:1,sides:3}],etq:'d3'});await wait(500);const R3=await p3;
      ok('sin 3D: un d3 (que dice-box no tiene) también, con fisica:false y el mismo objeto de siempre',!!R3&&R3.fisica===false&&R3.vals[0][0]>=1&&R3.vals[0][0]<=3
        &&num()===String(R3.total)&&['total','base','nat20','nat1','det','notas'].every(k=>k in R3));
      await esc();delete window.__dadosAnimMs;DB.sin3d=false;}
    // ---- d20 rápido por la bandeja
    {window.__dadosMotor=M;grDadosDado(20);await wait(60);await suelta([[7]]);
      ok('d20 rápido: por la bandeja',num()==='7'&&/^d20 · d20: 7/.test(lin()));await esc();}
    // ---- tirada masiva por criatura (porCriatura): sin total gigante ni suma, una fila por criatura en el orden dado y fuera del historial; color de los dados
    {window.__dadosMotor=M;const n0=M.n.length,h0=tiradaLee().length;
      const pm=dadosBandeja({grupos:[{qty:3,sides:20}],etq:'PNJ · iniciativa',quien:'',porCriatura:R=>[{etq:'Goblin 2',val:R.vals[0][1]+2,det:R.vals[0][1]+' + 2'},{etq:'Goblin 1',val:R.vals[0][0]},{etq:'Orco',val:R.vals[0][2],det:'5 / 9 → 5'}]});
      await wait(60);await suelta([[3,16,13]]);const Rm=await pm;
      ok('masiva: el motor recibe un solo 3d20 y la tirada devuelve lista y sinSuma',JSON.stringify(M.n[n0])==='["3d20"]'&&Rm.sinSuma===true&&Rm.lista.length===3);
      ok('masiva: el cartel no enseña el total (32) sino una fila por criatura, en el orden dado',visto()&&Rs().classList.contains('lista')&&num()===''&&!/32/.test(Rs().textContent)
        &&[...Rs().querySelectorAll('.dresul-lista li')].map(li=>li.querySelector('.dresul-q').textContent+'='+li.querySelector('b').textContent).join()==='Goblin 2=18,Goblin 1=3,Orco=13');
      ok('masiva: el rótulo es solo la etiqueta (sin el desglose de la suma) y la tirada no se apunta en el historial',lin()==='PNJ · iniciativa'&&tiradaLee().length===h0);
      await esc();
      const p1=dadosBandeja({grupos:[{qty:2,sides:8}],etq:'PG',mod:1});await wait(60);await suelta([[3,4]]);await p1;
      ok('una sola criatura con varias partes sigue sumando (2d8+1 = 8) y sale en el historial',num()==='8'&&!Rs().classList.contains('lista')&&Rs().querySelectorAll('.dresul-lista li').length===0&&tiradaLee().length===h0+1);
      await esc();
      // dados de otro color: el motor recibe la notación con themeColor y los dados dibujados llevan ese relleno
      const n1=M.n.length,pc=dadosBandeja({grupos:[{qty:1,sides:20}],etq:'salvación contra muerte',color:'negro'});await wait(60);
      ok('color negro: el motor recibe el d20 con themeColor distinto del rojo de siempre',M.n.length===n1+1&&M.n[n1].length===1&&M.n[n1][0].qty===1&&M.n[n1][0].sides===20&&/^#[0-9a-f]{6}$/i.test(M.n[n1][0].themeColor)&&M.n[n1][0].themeColor!=='#8c1c1c');
      await suelta([[12]]);await pc;await esc();
      const n2=M.n.length,pn=dadosBandeja({grupos:[{qty:1,sides:20}],etq:'normal'});await wait(60);
      ok('sin color, la notación es la de siempre',JSON.stringify(M.n[n2])==='["1d20"]');await suelta([[9]]);await pn;await esc();}
    // ---- preferencia apagada: el aviso de siempre, síncrono
    {const c=document.getElementById('pf-dados');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(50);
      const n0=M.n.length;ib().click();
      ok('apagada: se guarda en las preferencias',PREFS.bandejaDados===false&&JSON.parse(Store.get('combat-prefs-v1')).bandejaDados===false);
      ok('apagada: el aviso de abajo en el acto, sin bandeja ni resultado grande',M.n.length===n0&&!abierta()&&!visto()&&/Lyra · Iniciativa: -?\\d+ \\(d20 \\d+ /.test(T0().textContent));}
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+(e.stack||'').split('\\n')[1]);}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

function serve(){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__bandeja.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}   // leer antes de la cabecera: una carpeta (el service worker pide «/») da 404
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}

testNav('bandeja de dados: aparece en el centro, el total sale en grande con su desglose, sin 3D con dados dibujados y apagada se tira como antes',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=await serve(),port=srv.address().port,prof=mkdtempSync(path.join(os.tmpdir(),'hdm-bandeja-'));
  try{
    // --disable-threaded-animation: la barra del cartel anima transform, que va al compositor; sin cabeza y con tiempo virtual el compositor a
    // veces no confirma el arranque y la animación se queda pendiente (currentTime 0 aunque pasen 700 ms), así que «la barra va bajando» fallaba
    // la mitad de las veces. En el hilo principal arranca en el siguiente fotograma, como en un navegador de verdad
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--disable-threaded-animation','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${port}/__bandeja.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=30,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
