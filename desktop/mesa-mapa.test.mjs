// Ventana de mesa: proporción de la pantalla, mapa de combate calibrado en centímetros, fichas en casillas y orden de iniciativa
// (vertical y horizontal, con tokens y con criaturas ocultas). Necesita Edge o Chrome; si no hay ninguno, el test se salta.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const BROWSERS = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER = BROWSERS.find(b => existsSync(b));

const PAGINA = readFileSync(path.join(here, 'mesa.html'), 'utf8').replace('<script>', `<script>
window.__Mesa={onMostrar:cb=>{window.__cb=cb;},listo(){},pantallaCompleta(){},resultado(){}};
</script>
<script>`);

const PRUEBA = `<script>
(async()=>{
  const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v)=>R.c.push([n,!!v]);
  const until=async(f,ms=5000)=>{for(let t=0;t<ms&&!f();t+=100)await wait(100);return !!f();};
  const q=s=>document.querySelector(s),near=(a,b,e=1.5)=>Math.abs(a-b)<=e;
  const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const base={tipo:'escena',nombre:'',fondo:'#000000',fundido:0};
  try{
    await until(()=>window.__cb);
    // proporción de la pantalla
    window.__cb({...base,aspecto:'auto',capas:[]});await until(()=>q('#lienzo'));
    let r=q('#lienzo').getBoundingClientRect();
    ok('«toda la ventana» llena la pantalla entera',near(r.width,innerWidth)&&near(r.height,innerHeight));
    window.__cb({...base,aspecto:'21:9',capas:[]});await wait(200);
    r=q('#lienzo').getBoundingClientRect();
    ok('21:9 respeta esa proporción',near(r.width/r.height,21/9,0.03));
    window.__cb({...base,capas:[]});await wait(200);
    r=q('#lienzo').getBoundingClientRect();
    ok('sin proporción elegida sigue siendo 16:9',near(r.width/r.height,16/9,0.03));

    // mapa de combate: casilla de 2,5 cm en una pantalla de 100 cm = 2,5 % del ancho
    window.__cb({...base,aspecto:'auto',capas:[{tipo:'mapa',id:'m',x:0,y:0,w:100,h:100,visible:true,op:1,fondo:'#2b2f26',src:'',ajuste:'cubrir',cuad:true,cuadColor:'#ffffff',cuadOp:0.3,celda:2.5,pantalla:100,offx:0,offy:0,
      tokens:[{id:'t1',x:2,y:3,tam:1,n:'Orco',color:'#d0453c',src:PNG},{id:'t2',x:10,y:5,tam:2,n:'Ogro',color:'#d0453c',src:''}]}]});
    await until(()=>q('.capa.mapa .mtok'));
    const L=q('#lienzo').getBoundingClientRect(),cel=L.width*0.025,cap=q('.capa.mapa').getBoundingClientRect();
    ok('el mapa ocupa toda la ventana',near(cap.width,L.width)&&near(cap.height,L.height));
    const g=q('.capa.mapa .mg');
    ok('hay cuadrícula con casillas del tamaño elegido',!!g&&near(parseFloat(getComputedStyle(g).backgroundSize),cel,0.6));
    const t1=q('.mtok[data-id="t1"]').getBoundingClientRect(),t2=q('.mtok[data-id="t2"]').getBoundingClientRect();
    ok('una ficha de una casilla mide una casilla',near(t1.width,cel,0.6)&&near(t1.height,cel,0.6));
    ok('una ficha grande mide dos casillas',near(t2.width,cel*2,1)&&near(t2.height,cel*2,1));
    ok('las fichas se colocan en su casilla',near(t1.left-cap.left,2*cel,0.8)&&near(t1.top-cap.top,3*cel,0.8)&&near(t2.left-cap.left,10*cel,0.8));
    ok('la ficha lleva su imagen o, si no, sus iniciales',/url\\(/.test(q('.mtok[data-id="t1"]').style.backgroundImage)&&q('.mtok[data-id="t2"]').firstChild.textContent==='OG');
    // otra pantalla (más pequeña): la misma casilla ocupa más
    window.__cb({...base,aspecto:'auto',capas:[{tipo:'mapa',id:'m',x:0,y:0,w:100,h:100,visible:true,op:1,fondo:'#2b2f26',src:'',ajuste:'cubrir',cuad:true,cuadColor:'#ffffff',cuadOp:0.3,celda:2.5,pantalla:50,offx:0,offy:0,tokens:[{id:'t1',x:0,y:0,tam:1,n:'',color:'#888888',src:''}]}]});
    await wait(300);
    ok('con la mitad de pantalla la casilla es el doble de ancha',near(q('.mtok').getBoundingClientRect().width,q('#lienzo').getBoundingClientRect().width*0.05,0.8));
    window.__cb({...base,aspecto:'auto',capas:[{tipo:'mapa',id:'m',x:0,y:0,w:100,h:100,visible:true,op:1,fondo:'#2b2f26',src:'',ajuste:'cubrir',cuad:false,cuadColor:'#ffffff',cuadOp:0.3,celda:2.5,pantalla:100,offx:0,offy:0,tokens:[]}]});
    await wait(300);
    ok('la cuadrícula se puede quitar',!q('.capa.mapa .mg'));

    // orden de iniciativa: sin capa no se enseña; con capa, vertical u horizontal
    window.__cb({tipo:'limpiar'});await wait(200);
    const lista=[{n:'Lyra',actual:true,caido:false,color:'#3b82f6',tok:PNG,oculto:false},{n:'Enemigo oculto',actual:false,caido:false,color:'#888888',tok:'',oculto:true},{n:'Goblin',actual:false,caido:true,color:'#d0453c',tok:'',oculto:false}];
    window.__cb({tipo:'iniciativa',abrir:false,activo:true,ronda:2,lista,cuenta:null});await wait(200);
    ok('sin capa de iniciativa no se enseña nada',!q('#lienzo')&&getComputedStyle(q('#ini')).display==='none');
    window.__cb({...base,capas:[{tipo:'iniciativa',id:'i',x:0,y:0,w:30,h:100,visible:true,op:1,orient:'v',tokens:true}]});
    await until(()=>q('.capa.iniciativa .fl'));
    ok('vertical: una fila por combatiente',document.querySelectorAll('.capa.iniciativa .fl').length===3);
    ok('vertical: token con su imagen y la criatura oculta con «?»',/url\\(/.test(q('.capa.iniciativa .fl .tk').style.backgroundImage)&&document.querySelectorAll('.capa.iniciativa .fl .tk')[1].textContent==='?');
    ok('la criatura oculta no revela nada',/Enemigo oculto/.test(q('.capa.iniciativa').textContent)&&!/PG|CA|HP/.test(q('.capa.iniciativa').textContent));
    window.__cb({...base,capas:[{tipo:'iniciativa',id:'i',x:0,y:60,w:100,h:40,visible:true,op:1,orient:'h',tokens:true}]});
    await until(()=>q('.capa.iniciativa .hc'));
    const hs=[...document.querySelectorAll('.capa.iniciativa .hc')];
    ok('horizontal: una tarjeta por combatiente en fila',hs.length===3&&near(hs[1].getBoundingClientRect().top,hs[2].getBoundingClientRect().top,1)&&hs[2].getBoundingClientRect().left>hs[0].getBoundingClientRect().left);
    ok('horizontal: marca al que tiene el turno y la criatura caída',hs[0].classList.contains('actual')&&hs[2].classList.contains('caido'));
    ok('horizontal: la oculta es una tarjeta con «?» y sin nombre real',hs[1].classList.contains('oculto')&&hs[1].querySelector('.tk').textContent==='?'&&hs[1].querySelector('.nm').textContent==='Enemigo oculto');
    ok('las tarjetas caben dentro de la capa',hs.every(h=>{const a=h.getBoundingClientRect(),b=q('.capa.iniciativa').getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1;}));
    window.__cb({...base,capas:[{tipo:'iniciativa',id:'i',x:0,y:0,w:30,h:100,visible:true,op:1,orient:'v',tokens:false}]});
    await wait(300);
    ok('sin tokens la lista es la de siempre',!q('.capa.iniciativa .fl .tk'));
    // ambiente: vídeo o imagen animada en bucle y sonido aparte
    const amb=(o)=>({...base,capas:[{tipo:'ambiente',id:'a',x:0,y:0,w:100,h:100,visible:true,op:.6,visual:'',vsrc:'',vtipo:'video',sonido:false,volumen:40,audio:'',...o}]});
    window.__cb(amb({}));await until(()=>q('.capa.ambiente'));
    ok('sin vídeo ni imagen la capa no pinta nada',q('.capa.ambiente').children.length===0&&!AMB.cur);
    ok('la capa no recibe clics',getComputedStyle(q('.capa.ambiente')).pointerEvents==='none');
    window.__cb(amb({visual:'archivo',vsrc:PNG,vtipo:'imagen'}));await wait(300);
    ok('una imagen animada llena la capa',!!q('.capa.ambiente img.vm')&&q('.capa.ambiente img.vm').getAttribute('src')===PNG);
    window.__cb(amb({visual:'url',vsrc:'/v.webm',vtipo:'video'}));await wait(300);
    const v1=q('.capa.ambiente video.vm');
    ok('un vídeo va en bucle, sin sonido propio y a pantalla completa',!!v1&&v1.loop===true&&v1.muted===true&&v1.autoplay===true&&v1.getBoundingClientRect().width>innerWidth*.9);
    window.__cb(amb({visual:'url',vsrc:'/v.webm',vtipo:'video',op:.3}));await wait(300);
    ok('repintar la escena reutiliza el mismo vídeo (no se reinicia al mover una ficha)',q('.capa.ambiente video.vm')===v1);
    window.__cb({...base,capas:[]});await wait(300);
    ok('al quitar la escena se sueltan los vídeos',VID.size===0);
    const ambA=(au,v)=>({...base,capas:[{tipo:'ambiente',id:'a',x:0,y:0,w:100,h:100,visible:true,op:1,sonido:true,volumen:v||40,fuente:'url',audio:au}]});
    window.__cb(ambA('/s.wav',50));await wait(400);
    ok('con un enlace o archivo suena un reproductor en bucle',AMB.key==='audio|/s.wav'&&AMB.cur.el.loop===true&&Math.abs(AMB.cur.el.volume-0.5)<0.01);
    window.__cb({tipo:'telon',activo:true,texto:'x'});await wait(300);ok('con el telón bajado el audio se silencia',AMB.cur.el.volume===0);
    window.__cb({tipo:'telon',activo:false,texto:''});await wait(300);ok('y vuelve al subirlo',Math.abs(AMB.cur.el.volume-0.5)<0.01);
    window.__cb(ambA('/s.wav',20));await wait(300);ok('cambiar el volumen no reinicia el audio',AMB.key==='audio|/s.wav'&&Math.abs(AMB.cur.el.volume-0.2)<0.01);
    window.__cb({...base,capas:[]});await wait(300);ok('al quitar la capa el reproductor se libera',!AMB.cur&&!AMB.key);
    // pantalla de carga: imagen que se mueve, texto y dado; su sonido manda sobre el del ambiente
    const amS={tipo:'ambiente',id:'a',x:0,y:0,w:100,h:100,visible:true,op:1,sonido:true,volumen:40,audio:'/s.wav'},cg=(o)=>({...base,capas:[amS,{tipo:'carga',id:'k',x:0,y:0,w:100,h:100,visible:true,op:1,src:PNG,t:'El bosque',mov:'acercar',dado:true,vsrc:'',vtipo:'video',mezcla:'normal',sonido:true,volumen:60,audio:'/c.wav',unavez:true,...o}]});
    window.__cb(cg());await until(()=>q('.capa.carga .cgi'));
    ok('la pantalla de carga enseña imagen, texto y dado',q('.capa.carga .cgp p').textContent==='El bosque'&&!!q('.capa.carga .cgp svg'));
    ok('suena lo suyo, una sola vez, en lugar del ambiente',AMB.key.startsWith('carga|k|')&&AMB.key.endsWith('/c.wav')&&AMB.cur.el.loop===false&&AMB.cur.vol===.6);
    {const t0=CARGA_T.get([...CARGA_T.keys()][0]);window.__cb(cg({volumen:50}));await wait(300);ok('repintarla no la empieza de nuevo',CARGA_T.size===1&&[...CARGA_T.values()][0]===t0&&AMB.cur.vol===.5);}
    window.__cb({...base,capas:[amS]});await wait(300);
    ok('al quitarla vuelve lo que había, también su sonido',!q('.capa.carga')&&!!q('.capa.ambiente')&&AMB.key==='audio|/s.wav'&&CARGA_T.size===0);
    window.__cb({...base,capas:[]});await wait(300);
    // «mostrar el orden» desde el combate abre una escena con su capa
    window.__cb({tipo:'limpiar'});await wait(200);
    window.__cb({tipo:'iniciativa',abrir:true,activo:true,ronda:1,lista,cuenta:null});
    await until(()=>q('.capa.iniciativa .fl'));
    ok('pedir el orden crea una escena con su capa de iniciativa',document.querySelectorAll('#lienzo').length===1&&document.querySelectorAll('.capa.iniciativa .fl').length===3);
  }catch(e){(window.__err=window.__err||[]).push('flujo: '+e+' '+String(e.stack).slice(0,200));}
  R.err=window.__err||[];
  fetch('/res',{method:'POST',body:JSON.stringify(R)});
})();
</script>`;

test('mesa: mapa de combate calibrado, proporciones y orden de iniciativa con tokens', { skip: !BROWSER && 'no hay Edge ni Chrome', timeout: 90000 }, async () => {
  const prof = mkdtempSync(path.join(os.tmpdir(), 'hdm-mapa-'));
  let proc;
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x').pathname;
    if (u === '/mesa.html') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(PAGINA.replace('</body>', PRUEBA + '</body>')); }
    if (u === '/s.wav') { const d = Buffer.alloc(44 + 800, 128); d.write('RIFF', 0); d.writeUInt32LE(36 + 800, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(8000, 24); d.writeUInt32LE(8000, 28); d.writeUInt16LE(1, 32); d.writeUInt16LE(8, 34); d.write('data', 36); d.writeUInt32LE(800, 40); r.writeHead(200, { 'content-type': 'audio/wav' }); return r.end(d); }
    if (u === '/res' && q.method === 'POST') { let b = ''; q.on('data', d => b += d); q.on('end', () => { r.end('ok'); srv.emit('res', b); }); return; }
    r.writeHead(404); r.end();
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  try {
    const res = await new Promise((ok, ko) => {
      const timer = setTimeout(() => ko(new Error('la página no terminó la prueba')), 70000);
      srv.once('res', b => { clearTimeout(timer); ok(b); });
      proc = spawn(BROWSER, ['--headless=new', '--mute-audio', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${prof}`, '--window-size=1200,800',
        `http://127.0.0.1:${srv.address().port}/mesa.html`], { stdio: 'ignore' });
    });
    const R = JSON.parse(res);
    assert.deepEqual(R.err, [], 'errores de JavaScript');
    assert.deepEqual(R.c.filter(c => !c[1]).map(c => c[0]), [], 'comprobaciones que fallan');
    assert.ok(R.c.length >= 32, 'el flujo se quedó a medias (' + R.c.length + ')');
  } finally {
    try { proc && proc.kill(); } catch { /* ya cerrado */ }
    srv.close();
    setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch { /* se queda en temporales */ } }, 1500);
  }
});
