// Planear un viaje en «Consultar mapa» (js/mapas/planear-viaje.js): escala, ruta, alternativa por el bosque, transporte, suministros y que el jugador no reciba nada.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se salta.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,testNav} from './lib.mjs';
import {execEdge} from './edge-compartido.mjs';   // un solo Edge para la suite (ver el archivo)

const BROWSER=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(b=>existsSync(b));
// decode() a veces no termina con el tiempo virtual del navegador sin pantalla: aquí basta con que la imagen esté cargada
const head=`<script>HTMLImageElement.prototype.decode=function(){return new Promise((ok,ko)=>{if(this.complete&&this.naturalWidth)return ok();this.addEventListener('load',()=>ok());this.addEventListener('error',ko);});};window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));localStorage.clear();</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  try{
    await new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r));
    if(window.__ENTRADA)await window.__ENTRADA.lista;await wait(600);
    {const ac=document.getElementById('acctmodal'),fuera=()=>{if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}};fuera();if(ac)new MutationObserver(fuera).observe(ac,{attributes:true,attributeFilter:['hidden']});await wait(100);}
    PREFS.efectos=false;
    const $m=s=>document.querySelector('#view-mapa '+s),pulsa=async s=>{const b=typeof s==='string'?$m(s):s;if(!b)throw new Error('no hay '+s);b.click();await wait(200);};
    const pt=(el,t,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',button:0,clientX:x,clientY:y}));
    const pon=async(k,v)=>{const e=$m('[data-plk="'+k+'"]');if(!e)throw new Error('no hay campo '+k);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);};
    const cv=document.createElement('canvas');cv.width=1600;cv.height=1000;const g=cv.getContext('2d');g.fillStyle='#c9bd8e';g.fillRect(0,0,1600,1000);g.fillStyle='#7f9a63';g.beginPath();g.ellipse(900,520,300,230,0,0,7);g.fill();const IMG=cv.toDataURL('image/webp',.8);
    Store.campaigns.create('La Corona de Ceniza');if(!pjCargado)pjLoad();if(!cpLoaded){cpLoad();cpLoaded=true;}grpSync();
    const costa=cpNew('lugar','Costa de la Espada'),ph=cpNew('lugar','Phandalin'),tr=cpNew('lugar','Triboar');
    costa.mapa=IMG;costa.campos.pines=[{x:40,y:70,l:'Phandalin',id:ph.id},{x:80,y:30,l:'Triboar',id:tr.id}];cpDirty=true;cpFlush();
    location.hash='#mapa';for(let i=0;i<40&&!$m('.mp-p');i++)await wait(100);await wait(400);
    const pin=n=>[...document.querySelectorAll('#view-mapa .mp-p')].find(b=>b.querySelector('.mp-l').textContent===n),E=()=>$m('.mp-esc'),PL=()=>mapaEstado().PL;
    const cen=b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];},enMapa=(x,y)=>{const c=mapaEstado().cam,r=E().getBoundingClientRect();return [r.left+c.x+x/100*1600*c.s,r.top+c.y+y/100*1000*c.s];};
    const clic=async(el,x,y)=>{pt(el,'pointerdown',x,y);pt(el,'pointerup',x,y);await wait(250);},rutas=()=>{const n=Grupos.notaDe(CP,GRP.find(z=>z.tipo==='jugadores').id);return n.campos.rutas||[];},tx=()=>$m('.mp-plan').textContent;
    await pulsa('[data-mp="plan"]');
    ok('se abre su página, sin escala todavía',!$m('.mp-plan').hidden&&/Falta la escala/.test(tx()));
    await pulsa('[data-mp="plesc"]');await clic(E(),...enMapa(40,90));await clic(E(),...enMapa(90,90));
    ok('medir: dos puntos y pregunta los km, sin crear ruta',$m('[data-plk="escd"]')&&!rutas().length);
    $m('[data-plk="escd"]').value='100';await pulsa('[data-mp="plescok"]');
    ok('la escala se guarda en el mapa',Math.abs(costa.campos.escala.km-200)<.5&&costa.campos.escala.w===1600);
    await clic(pin('Phandalin'),...cen(pin('Phandalin')));await clic(E(),...enMapa(40,30));await clic(pin('Triboar'),...cen(pin('Triboar')));
    let r=rutas()[0];
    ok('pulsar lugares y puntos traza la ruta sin abrir fichas',rutas().length===1&&r.p.length===3&&r.p[0].id===ph.id&&r.p[2].id===tr.id&&!r.p[1].id&&$m('.mp-ficha').hidden);
    await pon('t.0.c',true);await pon('t.1.c',true);await pon('o.per','5');await pon('o.r','rapido');
    let c=Viajes.calcula(rutas()[0],costa.campos.escala);
    ok('50 + 80 km de buen camino a ritmo rápido: 3 días y 15 raciones para 5',Math.abs(c.km-130)<1&&c.dias===3&&c.sum.rac===15&&/3 días/.test($m('.mp-plgr').textContent)&&document.querySelectorAll('#view-mapa .mp-ruta .pn').length===2);
    await pulsa('[data-mp="plalt"]');await pon('t.0.t','bosque');await pon('t.0.c',false);
    ok('la alternativa por el bosque se compara con el camino',rutas().length===2&&/Alternativas/.test(tx())&&$m('.mp-plt').querySelectorAll('tbody tr').length===2&&/Bosque/.test($m('.mp-plt').textContent)&&!!$m('.mp-ruta path.pa'));
    ok('sin mapa de la zona, orientarse en el bosque va a pelo; con él, +5',/Supervivencia en los tramos/.test(tx())&&!/por el mapa/.test(tx()));
    await pon('o.mapa',true);ok('el mapa de la zona suma 5 y se guarda',/CD 15, \\+5 por el mapa/.test(tx())&&rutas()[1].o.mapa===true&&!rutas()[0].o.mapa);
    await pulsa('[data-mp="plparte"]');
    {const p=rutas()[1].p[1],[x,y]=enMapa(p.x,p.y),k0=Viajes.calcula(rutas()[1],costa.campos.escala).km;pt(E(),'pointerdown',x,y);pt(E(),'pointermove',x+30,y+10);pt(E(),'pointermove',x+60,y+40);pt(E(),'pointerup',x+60,y+40);await wait(250);
      const q=rutas()[1];ok('arrastrar un punto lo mueve, no añade otro y cambia la distancia',q.p.length===3&&q.p[1].x>p.x+1&&Viajes.calcula(q,costa.campos.escala).km>k0+1);}
    // orientarse: a mano, en la app y deshacer
    {const km=()=>Viajes.calcula(rutas()[1],costa.campos.escala).km,k0=km();
      ok('dice lo que han de sacar sin contar el mapa',/Superan con 10/.test(tx()));
      await pulsa('[data-mp="plono"][data-i="0"]');await pulsa('[data-mp="plod6"][data-v="4"]');
      ok('a mano: se pierden y un 4 en el dado alargan el tramo un 40 %',rutas()[1].t[0].ori===4&&km()>k0*1.1&&/Se han perdido/.test(tx())&&/Previsto/.test(tx())&&/Perdidos, \\+40 %/.test($m('.mp-ruta').textContent));
      await pulsa('[data-mp="plodes"][data-i="0"]');ok('deshacer vuelve al plan',Math.abs(km()-k0)<.01&&!/Se han perdido/.test(tx()));
      await pulsa('[data-mp="plosi"][data-i="1"]');ok('superada no cambia la distancia',rutas()[1].t[1].ori===0&&Math.abs(km()-k0)<.01);
      const g0=PJC.length;PJC.push(Ficha.norm({id:'tar1',nombre:'Tarin',origen:'campana',campana:Store.campaigns.active(),car:{fue:10,des:14,con:12,int:10,sab:16,car:8},niveles:[{c:'explorador',hp:10}],hp:10}));
      window.__dadosResMs=50;window.__dadosMotor={roll:async n=>n.map(x=>{const q=parseInt(x.qty||x,10)||1;return {rolls:Array(q).fill({value:1}),value:q};})};   // dados fijos: siempre un 1
      await pulsa('[data-mp="plodig"][data-i="0"]');ok('en la app: elige quién guía y nace en secreto',!!$m('[data-plk="guia"]')&&$m('[data-plk="sec"]').checked);
      $m('[data-mp="plotir"]').click();for(let i=0;i<60&&!$m('[data-mp="plofin"]');i++)await wait(100);delete window.__dadosMotor;
      ok('en la app: un 1 falla, tira el 1d6 y propone sin apuntar nada',/se pierden/.test(tx())&&/se alarga un 10 %/.test(tx())&&rutas()[1].t[0].ori===undefined);
      await pulsa('[data-mp="plofin"]');ok('al anotarlo, cuenta',rutas()[1].t[0].ori===1);
      if(window.__captura&&window.__capOri){await window.__captura();}
      await pulsa('[data-mp="plodes"][data-i="0"]');PJC.length=g0;}
    await pulsa('[data-mp="plmodo"][data-v="montura"]');c=Viajes.calcula(rutas()[1],costa.campos.escala);
    ok('a caballo: uno por persona, con su pienso',c.sum.ani===5&&c.sum.pienso===25*c.dias&&/Pienso \\(5 animales\\)/.test(tx()));
    await pulsa('[data-mp="plmodo"][data-v="carro"]');await pon('o.carro','Carro');
    ok('en carro: los animales de tiro y lo que cabe',Viajes.calcula(rutas()[1],costa.campos.escala).sum.ani===2&&/caben 2500 kg|caben 2\\.500 kg/.test(tx()));
    ok('lo guardado vuelve a leerse igual',JSON.stringify(Notas.cargar(Store.get(CPKEY)).find(n=>n.campos.rutas).campos.rutas)===JSON.stringify(rutas()));
    {const gn=CP.find(n=>n.campos.rutas);ok('nada de la ruta se publica a los jugadores',!/rutas|alternativa/i.test(JSON.stringify(scPub(gn)||{})));}
    await pulsa('[data-mp="plsale"]');
    ok('poner en camino: el grupo viaja a Triboar',(c=>c.estado==='viajando'&&c.destino==='Triboar')(CP.find(n=>n.campos.rutas).campos));
    if(window.__captura)await window.__captura();
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await wait(200);
    ok('Esc cierra y el trazo desaparece',$m('.mp-plan').hidden&&!$m('.mp-ruta path'));
    await clic(pin('Triboar'),...cen(pin('Triboar')));ok('y pulsar un lugar vuelve a abrir su ficha',!$m('.mp-ficha').hidden);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,300));}
  R.err=window.__err||[];
  const pre=document.createElement('pre');pre.id='__res';pre.textContent=JSON.stringify(R);document.body.append(pre);
})();
</script>`;

testNav('planear un viaje: ruta, alternativas, transporte y suministros',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:120000},async()=>{
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(u==='/__viaje.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginaTest(head,TAIL));}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const prof=mkdtempSync(path.join(os.tmpdir(),'hdm-viaje-'));
  try{
    const dom=await new Promise((ok,ko)=>execEdge(['--headless','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
      `--user-data-dir=${prof}`,'--window-size=1400,900','--virtual-time-budget=60000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__viaje.html`],{maxBuffer:64<<20,timeout:110000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=23,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
});
