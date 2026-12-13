// Libro del combate en ventanas bajas (un portátil de 13": 1440×780, 1280×720), en el navegador: el bloque «versión compacta» del final de css/libro-combate.css
// (desde 900 px de ancho y hasta 860 px de alto). Comprueba que con el aviso de «sin cuenta» a la vista caben al menos tres filas completas de iniciativa en la página izquierda,
// que la barra de «Quitar varias» sigue a la vista al desplazar la lista (pegajosa), que no hay desbordamiento horizontal y que los blancos táctiles bajan a ~34 px solo con
// ratón y en esa condición (con puntero grueso o en ventanas más altas siguen en 44 px). Dos pasadas: la ventana baja (el navegador sin cabeza resta ~24×92 px a la de
// --window-size: 1304×812 son ~1280×720 de zona útil) y una alta, donde no cambia nada. Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, se saltan.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

const mk=(id,name,fac,init,hp,conds=[])=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds,notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const CR=[mk('a1','Lyra','pj',19,24),mk('a2','Goblin jefe','en',17,21,[{key:'envenenado',rounds:2}]),mk('a3','Thorin Escudo de Roble','pj',15,38),mk('a4','Goblin 1','en',14,7),mk('a5','Mastín','al',13,11),
  mk('a6','Goblin 2','en',12,7),mk('a7','Sera','pj',10,18),mk('a8','Orco','en',8,15),mk('a9','Goblin 3','en',5,0)];
const NUEVE={example:false,factions:FAC,creatures:CR,order:CR.map(c=>c.id),active:true,turnIdx:0,round:2,total:9,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log:[{r:2,msg:'Goblin 1 recibe 4 de daño',round:false}],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada'}],mapaFoco:'m1',mapasDormidos:{}};

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(NUEVE))});location.hash='#combate';</script>`;
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],
 hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;},
 cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;},
 frame=async()=>{let f=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{f=true;}));for(let i=0;i<3000&&!f;i++)await fetch('/__acwait').catch(()=>{});},   // dos fotogramas reales
 caja=e=>e.getBoundingClientRect(),vis=e=>!!e&&e.checkVisibility(),de=document.documentElement,
 dentro=(e,c)=>{const a=caja(e),b=caja(c);return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=b.left-1&&a.right<=b.right+1;};`;
/* BAJA: la ventana cumple la condición del bloque compacto (900 px de ancho o más y 860 de alto o menos); ALTA: no la cumple y todo sigue como antes */
const CUERPO=baja=>`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const W=Q('main.wrap'),sc=Q('#cbscroll'),COMPACTO=matchMedia('screen and (min-width:900px) and (max-height:860px)').matches,GRUESO=matchMedia('(pointer:coarse)').matches,
  aviso=Q('#cbscroll .localwarn'),filas=()=>QA('#list .row'),completas=()=>filas().filter(r=>dentro(r,sc)).length;
 ok('es el libro y la ventana ${baja?'cumple':'no cumple'} la condición de ventana baja ('+innerWidth+'×'+innerHeight+')',window.cbOn===true&&COMPACTO===${baja},COMPACTO+' '+innerWidth+'×'+innerHeight);
 aviso.hidden=false;await frame();await frame();
 ok('el aviso de «sin cuenta» está a la vista, con su enlace y su cierre',vis(aviso)&&vis(aviso.querySelector('[data-act=acopen]'))&&vis(aviso.querySelector('[data-act=lwhide]'))&&dentro(aviso,sc));
 ${baja?`
 ok('el aviso se lee en su versión corta, en una línea o dos',vis(aviso.querySelector('.cb-sh'))&&!vis(aviso.querySelector('.cb-lg'))&&caja(aviso).height<=44,String(caja(aviso).height));
 ok('con el aviso a la vista caben al menos 3 filas completas de iniciativa',completas()>=3,completas()+' de '+filas().length+' · alto de la lista '+Math.round(caja(sc).height)+' · fila '+Math.round(caja(filas()[0]).height));
 ok('las filas bajan de ~98 a menos de 90 px',filas().every(f=>caja(f).height<90),filas().map(f=>Math.round(caja(f).height)).join(' '));
 ok('la cabecera de la página es de una línea (rótulo y nombre del mapa)',caja(Q('.cb-cab')).height<=36&&Math.abs(caja(Q('#cbrot')).top-caja(Q('#cbtit')).top)<20,JSON.stringify([caja(Q('.cb-cab')),caja(Q('#cbrot')),caja(Q('#cbtit'))]));
 `:`
 ok('con la ventana alta el aviso sigue en su versión larga',vis(aviso.querySelector('.cb-lg'))&&!vis(aviso.querySelector('.cb-sh')));
 ok('con la ventana alta la cabecera y las filas son las de siempre (más de 90 px de fila)',filas().every(f=>caja(f).height>=90)&&caja(Q('.cb-cab')).height>=40,filas().map(f=>Math.round(caja(f).height)).join(' '));
 `}
 ok('sin desbordamiento horizontal (ventana, lista y filas)',de.scrollWidth<=innerWidth+1&&sc.scrollWidth<=sc.clientWidth+1&&QA('#list .rmain').every(r=>r.scrollWidth<=r.clientWidth+1&&[...r.children].every(x=>caja(x).right<=caja(r).right+1)),de.scrollWidth+'/'+innerWidth+' '+sc.scrollWidth+'/'+sc.clientWidth);
 // blancos táctiles: 44 px, o ~34 con ratón en la ventana baja
 const MIN=(GRUESO||!COMPACTO)?43.5:31.5,btns=[...QA('.listhead .tools .btn')].filter(vis),pie=QA('.cb-pie .btn');
 ok('herramientas y paginador: '+(MIN>40?'44 px':'al menos 32 px con ratón')+' y a la vista',btns.length===6&&btns.every(b=>caja(b).height>=MIN&&caja(b).width>=MIN)&&pie.length===2&&pie.every(b=>caja(b).height>=MIN&&caja(b).width>=MIN),JSON.stringify([btns,pie].map(l=>l.map(b=>[Math.round(caja(b).width),Math.round(caja(b).height)]))));
 ok('el paginador sigue funcionando',(()=>{Q('.cb-pie [data-d="1"]').click();const r=W.dataset.cbpag==='registro'&&Q('#cbpn').textContent==='página 2 de 6';Q('#cbp-iniciativa').click();return r&&W.dataset.cbpag==='iniciativa';})());
 // modo «Quitar varias»: la barra no se va al desplazar la lista
 Q('[data-act=selmodo]').click();
 await cuando('el modo «Quitar varias» saca la barra de selección y las casillas',()=>vis(Q('#selbar'))&&QA('#list [data-selq]').length===9);
 for(const id of ['a4','a6','a9'])Q('.row[data-id="'+id+'"] [data-selq]').click();
 await cuando('«3 seleccionadas» y «Quitar 3»',()=>/3 seleccionadas/.test(Q('#selbar .selcount').textContent)&&/Quitar 3/.test(Q('#selbar [data-act=selquitar]').textContent));
 ok('la barra de selección cabe en la página, sin desbordar',dentro(Q('#selbar'),sc)&&Q('#selbar').scrollWidth<=Q('#selbar').clientWidth+1,JSON.stringify(caja(Q('#selbar'))));
 ${baja?`ok('la barra de selección es baja (contador y botones arriba, atajos debajo en una línea)',caja(Q('#selbar')).height<=90,String(caja(Q('#selbar')).height));`:''}
 sc.scrollTop=sc.scrollHeight;await frame();await frame();
 ok('la lista se desplazó',sc.scrollTop>40,String(sc.scrollTop));
 const barra=Q('#selbar'),q=Q('#selbar [data-act=selquitar]'),c=Q('#selbar [data-act=selcancel]');
 ok('tras desplazar, la barra (contador, «Quitar 3» y «Cancelar») sigue a la vista, pegada arriba de la lista',vis(barra)&&dentro(barra,sc)&&caja(barra).top-caja(sc).top<=3&&dentro(q,sc)&&dentro(c,sc),JSON.stringify([caja(barra),caja(sc)]));
 ok('y no la tapa ninguna fila (el clic en «Quitar 3» llega al botón)',(()=>{const r=caja(q),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&(e===q||q.contains(e));})());
 ok('los atajos y los botones de la barra: '+(GRUESO?'44 px':'al menos 28 px con ratón'),[...QA('#selbar .btn')].every(b=>caja(b).height>=(GRUESO?43.5:27.5)),[...QA('#selbar .btn')].map(b=>Math.round(caja(b).height)).join(' '));
 c.click();
 await cuando('«Cancelar» cierra la barra y quita las casillas',()=>!vis(Q('#selbar'))&&QA('#list [data-selq]').length===0);
 ok('al salir del modo la lista vuelve a verse entera, sin desbordar',de.scrollWidth<=innerWidth+1&&sc.scrollWidth<=sc.clientWidth+1);
`;
const flujo=cuerpo=>`<script>(async()=>{${COMUN}
try{${ACCESO_JS}await window.__acEsperar();
 await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&QA('#list .row').length===9);
${cuerpo}
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
R.err=__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;
function serve(paginas){
  const srv=http.createServer((q,r)=>{
    const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(paginas[u]){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(paginas[u]);}
    const f=path.join(ROOT,path.normalize(u).replace(/^([/\\])+/,''));
    if(!f.startsWith(ROOT)||!existsSync(f)){r.writeHead(404);return r.end();}
    try{const b=readFileSync(f);r.writeHead(200,{'content-type':mime(f)});r.end(b);}catch{r.writeHead(404);r.end();}
  });
  return new Promise(ok=>srv.listen(0,'127.0.0.1',()=>ok(srv)));
}
async function correr(html,ancho,alto,{min=10}={}){
  const srv=await serve({'/__l.html':html}),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cbc-'));
  try{
    const dom=await new Promise((ok,ko)=>execFile(BROWSER,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
      `--user-data-dir=${prof}`,`--window-size=${ancho},${alto}`,'--virtual-time-budget=120000','--dump-dom',`http://127.0.0.1:${srv.address().port}/__l.html`],{maxBuffer:64<<20,timeout:170000},(e,out)=>e&&!out?ko(e):ok(out)));
    const m=dom.match(/<pre id="__res">([\s\S]*?)<\/pre>/);
    assert.ok(m,'la página no terminó el flujo: '+dom.slice(-300));
    const R=JSON.parse(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(R.err,[],'errores de JavaScript');
    assert.deepEqual(R.c.filter(c=>!c[1]).map(c=>c[0]+(c[2]?' → '+c[2]:'')),[],'comprobaciones que fallan');
    assert.ok(R.c.length>=min,'el flujo se quedó a medias ('+R.c.length+')');
  }finally{srv.close();try{rmSync(prof,{recursive:true,force:true});}catch{}}
}
/* ventana baja: 1304×812 de --window-size son ~1280×720 de zona útil (1280×720 es el tamaño del encargo); ventana alta: 1464×1000 son ~1440×908, fuera de la condición compacta */
for(const [w,h,baja,nom] of [[1304,812,true,'ventana baja (~1280×720)'],[1464,1000,false,'ventana alta (~1440×908): sin cambios']])
  testNav(`libro del combate compacto, ${nom}: filas, aviso, blancos táctiles y barra de selección pegajosa`,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
    await correr(paginaTest(head,flujo(CUERPO(baja))),w,h,{min:baja?18:15});
  });
