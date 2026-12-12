// Libro del combate (fase L, tandas L1–L3: css/libro-combate.css y el bloque «libro del combate» de js/vistas/combate-render.js), en el navegador:
// desde 681 px (compacto de 681 a 899, completo desde 900), con el estilo de cuero, el combate es un libro de alto fijo con la banda de turnos sobre las dos páginas, la lista con su propio
// desplazamiento (el turno se busca dentro de ella), «+ Criatura», las cintas de páginas por el borde derecho (teclado en captura) con su
// paginador y las páginas finales (Registro, Opciones, Bandos, Añadir criatura, Encuentros), que son los MISMOS nodos de siempre en otro sitio.
// Hasta 680 px (L4) es una columna: la misma cubierta, las cintas de mapas por arriba y las hojas apiladas (ver «por tamaño» al final). Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, los tests se saltan.
import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {ROOT,mime,paginaTest,ACCESO_JS,testNav,read} from './lib.mjs';

const BROWSERS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const BROWSER=BROWSERS.find(b=>existsSync(b));

/* ---------- estático: piezas del libro en index.html y en el CSS ---------- */
test('libro del combate: estructura de la página (cintas de páginas, paginador, banda y páginas finales)',()=>{
  const H=read('index.html'),C=read('css/libro-combate.css');
  const main=H.slice(H.indexOf('<main class="wrap">'),H.indexOf('</main>'));
  assert.ok(main.includes('<section id="cbizq"'),'la página izquierda es la section #cbizq');
  assert.ok(/<div class="cb-scroll" id="cbscroll">/.test(main),'la lista va dentro de .cb-scroll (su desplazamiento en el libro)');
  assert.ok(/<div class="cb-banda">[^]*?id="rail"[^]*?id="fsum"[^]*?<\/div><\/div>/.test(main),'la banda de turnos lleva #rail y #fsum');
  assert.ok(/data-act="addquick"/.test(main),'falta «+ Criatura» en la lista');
  const tabs=[...main.matchAll(/<button type="button" role="tab" class="cb-pag" id="cbp-(\w+)" data-act="cbpag" data-p="\1" aria-selected="(true|false)" aria-controls="cbizq" tabindex="(0|-1)">/g)].map(m=>m[1]);
  assert.deepEqual(tabs,['iniciativa','registro','opciones','bandos','anadir','encuentros'],'las seis cintas de páginas, en el orden de la maqueta');
  assert.ok(/id="cbpags" role="tablist" aria-label="Páginas del libro" aria-orientation="vertical"/.test(main),'el tablist de las páginas');
  for(const k of ['registro','opciones','bandos','anadir','encuentros'])assert.ok(main.includes(`data-cbp="${k}"`),'falta el panel de la página '+k);
  assert.ok(/data-act="cbpaso" data-d="-1"[^]*?id="cbpn"[^]*?data-act="cbpaso" data-d="1"/.test(main),'falta el paginador');
  // fuera del libro, los envoltorios no cuentan y las piezas del libro no se ven
  assert.ok(/\.cb-cuero,\.cb-cantonera,\.cb-lomo,\.cb-solo\{display:none\}/.test(C)&&/\.cb-banda,\.cb-scroll\{display:contents\}/.test(C),'fuera del libro: .cb-solo oculto y envoltorios con display:contents');
  assert.ok(/@container cbpag/.test(C)&&/container:cbpag\/inline-size/.test(C),'las filas se adaptan al ancho de la página (container queries)');
  assert.doesNotMatch(C,/max-width:980px|min-width:1181px/,'quedan las soluciones provisionales de L1');
});
test('libro del combate (L4): el CSS de una columna (hasta 680 px), el compacto y el común cuelgan del estilo de cuero y de la pantalla del combate',()=>{
  const C=read('css/libro-combate.css'),i=C.indexOf('@media screen and (max-width:680px){');
  assert.ok(i>0,'falta el bloque de una columna (hasta 680 px: el umbral de las hojas apiladas)');
  assert.ok(!/max-width:899px\)\{\nhtml\[data-base="cuero"\]\[data-page="combate"\]:not\(\.ficha-max\) main\.wrap\{position:relative/.test(C),'las hojas apiladas ya no llegan a 899 px: de 681 a 899 es el libro compacto de dos páginas');
  const estrecho=C.slice(i),comun=C.slice(C.indexOf('@media screen{'),C.indexOf('@media screen and (min-width:681px){'));
  for(const [n,b] of [['una columna y tamaños pequeños',estrecho],['común a todos los tamaños',comun]]){
    const reglas=b.split('\n').filter(l=>/\{/.test(l)&&!/^\s*(@media|\})/.test(l)&&!/^\s*\/\*/.test(l)&&!/^\s{2}/.test(l)&&/^[^@]/.test(l));
    const sueltas=reglas.filter(l=>!/^html\[data-base="cuero"\](\[data-view="mini"\])?\[data-page="combate"\]:not\(\.ficha-max\)/.test(l)&&!/^@media \(/.test(l));
    assert.deepEqual(sueltas.map(l=>l.slice(0,90)),[],'reglas del CSS «'+n+'» fuera del ámbito del libro');
  }
  assert.ok(/max-width:680px\)\{[^]*?margin:58px auto calc\(132px \+ env\(safe-area-inset-bottom/.test(estrecho),'en el móvil el hueco de la barra fija es el margen de abajo de la cubierta');
  assert.ok(/@media screen and \(min-width:681px\)\{[^]*?\.mtbar:not\(\[hidden\]\)\{left:64px;right:28px\}/.test(C),'las cintas de mapas llegan de borde a borde en una columna y con hueco desde 681 (el libro)');
});

const mk=(id,name,fac,init,hp,conds=[])=>({id,name,factionId:fac,init,initBonus:1,hp,maxHp:hp,temp:0,ac:13,conds,notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0});
const FAC=[{id:'pj',name:'Jugadores',color:'#3d7bd9',pc:true},{id:'al',name:'Aliados',color:'#3fa266',pc:false},{id:'en',name:'Enemigos',color:'#d0453c',pc:false}];
const EV={lista:[],hecho:{},descartado:{},retorno:{},pend:[],reloj:{acum:0,corre:false,desde:0}};
const CR=[mk('a1','Lyra','pj',19,24),mk('a2','Goblin jefe','en',17,21,[{key:'envenenado',rounds:2}]),mk('a3','Thorin Escudo de Roble','pj',15,38),mk('a4','Goblin 1','en',14,7),mk('a5','Mastín','al',13,11),
  mk('a6','Goblin 2','en',12,7),mk('a7','Sera','pj',10,18),mk('a8','Orco','en',8,15),mk('a9','Goblin 3','en',5,0)];
/* sin rotar la lista: el turno va bajando y hay que buscarlo dentro de la página */
const NUEVE={example:false,factions:FAC,creatures:CR,order:CR.map(c=>c.id),active:true,turnIdx:0,round:2,total:9,skipDead:true,tickDur:true,hpRoll:false,hpMode:'media',iniMode:'tirada',rotate:false,
  autoRecharge:true,adv:0,lastRoll:null,log:[{r:2,msg:'Goblin 1 recibe 4 de daño',round:false}],expanded:null,ev:EV,
  mapasTacticos:[{id:'m1',nombre:'Emboscada'},{id:'m2',nombre:'Los túneles'}],mapaFoco:'m1',
  mapasDormidos:{m2:{creatures:[],order:[],active:false,turnIdx:0,round:1,total:0,log:[],summary:null,ev:EV,expanded:null}}};

const head=st=>`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
localStorage.clear();localStorage.setItem('combat-tracker-v1',${JSON.stringify(JSON.stringify(st))});location.hash='#combate';</script>`;
const COMUN=`const R={c:[]},wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([n,!!v,x]),Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],
 kd=(el,k)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})),
 hasta=async fn=>{for(let i=0;i<400;i++){try{if(fn())return true;}catch(e){}await wait(15);}return false;},
 cuando=async(n,fn,dx)=>{const v=await hasta(fn);ok(n,v,v?'':(()=>{try{return dx?dx():'';}catch(e){return 'dx: '+e;}})());return v;},
 frame=async()=>{let f=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{f=true;}));for(let i=0;i<3000&&!f;i++)await fetch('/__acwait').catch(()=>{});},   // dos fotogramas reales
 reposo=async()=>{let y=-1;for(let i=0;i<40;i++){await frame();if(i>1&&scrollY===y)return;y=scrollY;}},   // un desplazamiento pendiente cierra el menú de mapas
 caja=e=>e.getBoundingClientRect(),
 dentro=(e,c)=>{const a=caja(e),b=caja(c);return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=b.left-1&&a.right<=b.right+1;},
 asoma=(e,c)=>{const a=caja(e),b=caja(c);return a.top>=b.top-1&&a.top<b.bottom-8&&a.left>=b.left-1&&a.right<=b.right+1;};   // empieza a la vista (un registro largo sigue con el desplazamiento)`;
const flujo=cuerpo=>`<script>(async()=>{${COMUN}
try{${ACCESO_JS}await window.__acEsperar();
 await cuando('el combate se pinta',()=>document.documentElement.dataset.page==='combate'&&QA('#list .row').length===9);
${cuerpo}
}catch(e){__err.push('flujo: '+e+' '+String(e.stack).slice(0,300));}
R.err=__err;const p=document.createElement('pre');p.id='__res';p.textContent=JSON.stringify(R);document.body.append(p);})();</script>`;

const LIBRO=`
 const W=Q('main.wrap'),sec=Q('#cbizq'),side=Q('main.wrap>.side'),sc=Q('#cbscroll');
 ok('es el libro (cbOn)',window.cbOn===true);
 ok('sin desbordamiento horizontal',document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollWidth+' '+innerWidth);
 // alto fijo y desplazamiento por página
 ok('el pliego cabe bajo la cabecera (o mide el mínimo de 480 px)',Math.round(caja(W).height)===480||caja(W).bottom<=innerHeight+1,caja(W).bottom+' '+innerHeight);
 ok('la lista se desplaza dentro de la página izquierda',getComputedStyle(sc).overflowY==='auto'&&sc.scrollHeight>sc.clientHeight);
 ok('la página derecha tiene su propio desplazamiento',getComputedStyle(side).overflowY==='auto');
 // banda de turnos sobre las dos páginas
 const banda=Q('main.wrap>.cb-banda');
 ok('la banda de turnos es hija de main.wrap y cubre las dos páginas',!!banda&&caja(banda).left<=caja(sec).left+1&&caja(banda).right>=caja(side).right-1&&caja(banda).bottom<=caja(sec).top+1);
 ok('fichas de turno de 44 px o más (56 y 68 con más pantalla)',QA('#rail .tok').length===9&&QA('#rail .tok').every(t=>caja(t).width>=43.5&&caja(t).height>=43.5));
 ok('contadores por bando en la banda',banda.contains(Q('#fsum'))&&QA('#fsum .fsum').length===3);
 // filas: sin desbordar a lo ancho de la página
 ok('las filas no se salen de la página',QA('#list .rmain').every(r=>r.scrollWidth<=r.clientWidth+1&&[...r.children].every(x=>caja(x).right<=caja(r).right+1)));
 // el turno se busca dentro de la página al pasar turno (sin rotar, baja por la lista)
 const vis=()=>{const c=Q('#list .row.cur');return !!c&&dentro(c,sc);};
 for(let i=0;i<8;i++){next();await cuando('turno '+(i+2)+' a la vista dentro de la página',vis,()=>JSON.stringify([state.turnIdx,sc.scrollTop,caja(Q('#list .row.cur')).top,caja(sc).top,caja(sc).bottom]));}
 ok('pasar turno no mueve la ventana más allá del libro',caja(W).top>-1||scrollY<=innerHeight);
 // «+ Criatura»: página «Añadir criatura» con el foco en el nombre
 const mas=Q('[data-act=addquick]');
 ok('«+ Criatura» de 44 px',caja(mas).height>=43.5&&caja(mas).width>=43.5);
 mas.click();
 await cuando('«+ Criatura» abre la página «Añadir criatura» y enfoca el nombre',()=>W.dataset.cbpag==='anadir'&&document.activeElement===Q('#a-name')&&dentro(Q('#a-name'),sc));
 ok('el formulario es el de siempre (mismo nodo, en la página izquierda)',sec.contains(Q('#addform'))&&Q('#addform').dataset.cbp==='anadir');
 // cintas de páginas: teclado en captura (las flechas no pasan el turno) y tabindex en roving
 const t0=state.turnIdx,r0=state.round,tabs=QA('#cbpags [role=tab]');
 ok('cintas de páginas de 44 px y a la vista',tabs.length===6&&tabs.every(t=>caja(t).height>=43.5&&caja(t).right<=innerWidth+1));
 Q('#cbp-iniciativa').click();Q('#cbp-iniciativa').focus();kd(Q('#cbp-iniciativa'),'ArrowDown');
 ok('↓ pasa a Registro con el foco',W.dataset.cbpag==='registro'&&document.activeElement===Q('#cbp-registro')&&Q('#cbp-registro').tabIndex===0&&Q('#cbp-iniciativa').tabIndex===-1);
 kd(document.activeElement,'End');ok('Fin → Encuentros',W.dataset.cbpag==='encuentros'&&document.activeElement===Q('#cbp-encuentros'));
 kd(document.activeElement,'Home');ok('Inicio → Iniciativa',W.dataset.cbpag==='iniciativa'&&document.activeElement===Q('#cbp-iniciativa'));
 kd(document.activeElement,'ArrowUp');ok('↑ en la primera da la vuelta',W.dataset.cbpag==='encuentros');
 ok('las flechas de las cintas no pasan el turno',state.turnIdx===t0&&state.round===r0);
 ok('la página izquierda es el tabpanel de la cinta elegida',sec.getAttribute('role')==='tabpanel'&&sec.getAttribute('aria-labelledby')==='cbp-encuentros');
 // paginador y páginas finales: cada panel en su página, a la vista; la ficha de la derecha no cambia
 Q('#cbp-iniciativa').click();Q('.cb-pie [data-d="1"]').click();
 ok('paginador: «siguiente» → página 2 de 6',W.dataset.cbpag==='registro'&&Q('#cbpn').textContent==='página 2 de 6'&&Q('#cbtit').textContent==='Registro');
 for(const [k,s] of [['registro','#log'],['opciones','#o-skip'],['bandos','#flist'],['anadir','#a-name'],['encuentros','#enc-name']]){
   Q('#cbp-'+k).click();ok('página '+k+': '+s+' a la vista en la página izquierda',Q(s).checkVisibility()&&asoma(Q(s),Q('#cbscroll'))&&!Q('#list').checkVisibility(),JSON.stringify([caja(Q(s)),caja(Q('#cbscroll'))]));
   ok('página '+k+': la ficha del turno sigue en la derecha',Q('#curpanel').checkVisibility()&&side.contains(Q('#curpanel')));}
 Q('.cb-pie [data-d="1"]').click();ok('paginador: en la última no pasa de página',W.dataset.cbpag==='encuentros'&&Q('.cb-pie [data-d="1"]').getAttribute('aria-disabled')==='true');
 Q('#rail .tok').click();ok('una ficha de turno vuelve a la página de Iniciativa',W.dataset.cbpag==='iniciativa');
 // el botón «Historial» no pisa el libro
 {const f=caja(Q('#histfab')),w=caja(W);ok('«Historial» no pisa el libro',f.right<=w.left||f.left>=w.right||f.bottom<=w.top||f.top>=w.bottom,JSON.stringify([f,w]));}
 // atajos de turno y foco al repintar
 document.activeElement.blur();const t1=state.turnIdx;document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
 await cuando('→ sigue pasando el turno',()=>state.turnIdx!==t1);
`;
const SIN_LIBRO=`
 const W=Q('main.wrap'),side=Q('main.wrap>.side');
 ok('no es el libro (cbOn falso)',window.cbOn===false);
 ok('sin cintas de páginas, paginador, cabecera de página ni «+ Criatura»',[Q('#cbpags'),Q('.cb-pie'),Q('.cb-cab'),Q('[data-act=addquick]')].every(e=>!e.checkVisibility()));
 ok('los paneles siguen en la columna de la derecha, en su orden',['#addform','#encpanel','[data-cbp=bandos]','[data-cbp=opciones]','.logpanel'].every(s=>side.contains(Q(s)))&&Q('#addform').compareDocumentPosition(Q('.logpanel'))&Node.DOCUMENT_POSITION_FOLLOWING);
 ok('la banda no cuenta (display:contents) y #fsum sigue sobre la lista',getComputedStyle(Q('.cb-banda')).display==='contents'&&Q('#fsum').compareDocumentPosition(Q('#list'))&Node.DOCUMENT_POSITION_FOLLOWING);
 ok('#endsum sigue en la lista',Q('#cbizq').contains(Q('#endsum')));
 ok('la página no tiene alto fijo',getComputedStyle(Q('#cbscroll')).display==='contents'&&W.scrollHeight<=W.clientHeight+1);
`;
const pagina=(st,cuerpo)=>paginaTest(head(st),flujo(cuerpo));
/* La ficha (statblock) de la criatura desplegada va a la página derecha y el token en la tira de turnos. Dos criaturas del bestiario propio: el trasgo con un token
   (PNG de 1×1) y el orco con un token que no es una imagen (no carga: vuelve a las iniciales); la 3.ª criatura sin ficha ni token */
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',ROTA='data:image/png;base64,AAAA';
const bicho=(id,n,tok)=>({id,n,sz:'Small',ty:'Humanoid',al:'Neutral Evil',ac:15,hp:7,hd:'2d6',sp:'30 ft.',in:2,ab:[8,14,10,10,8,8],sv:[-1,2,0,0,-1,-1],cr:'1/4',tok,t:[['Escape ágil','Puede Destrabarse o Esconderse como acción adicional.']],a:[['Cimitarra','Ataque cuerpo a cuerpo: +4. Impacto: 5 (1d6 + 2) cortante.']]});
const CRF=[mk('a1','Lyra','pj',19,24),mk('a2','Trasgo 1','en',17,7),mk('a3','Orco 1','en',14,15),mk('a4','Mastín','al',12,11),mk('a5','Trasgo 2','en',10,7)];
CRF[1].tpl='my:g1';CRF[2].tpl='my:g2';CRF[4].tpl='my:g1';
const FICHAS={...NUEVE,creatures:CRF,order:CRF.map(c=>c.id),log:[],mapasDormidos:{m2:NUEVE.mapasDormidos.m2}};
const paginaF=(cuerpo,st=FICHAS)=>paginaTest(head(st)+`<script>localStorage.setItem('combat-bestiary-v1',${JSON.stringify(JSON.stringify([bicho('g1','Trasgo',PNG),bicho('g2','Orco',ROTA)]))});</script>`,
  flujo(cuerpo).replace("QA('#list .row').length===9","QA('#list .row').length===5"));
const FICHA_LIBRO=`
 PREFS.efectos=false;
 const W=Q('main.wrap'),side=Q('main.wrap>.side'),der=()=>Q('#cursb .sb')?.dataset.cid||'',tit=()=>Q('#curtitle').textContent,tog=id=>Q('.row[data-id="'+id+'"] [data-act="toggle"]').click();
 ok('es el libro',window.cbOn===true);
 // tira de turnos: token del bestiario (el del statblock) con aro de bando, insignia de iniciativa y las iniciales cuando no hay imagen o no carga
 const tk=id=>Q('#rail .tok[data-id="'+id+'"]');
 ok('con token: el disco lleva la imagen (circular, recortada) y conserva el aro de bando y la insignia de iniciativa',!!tk('a2').querySelector('.disc.conimg img.dimg')&&tk('a2').querySelector('img').getAttribute('src')===${JSON.stringify(PNG)}&&getComputedStyle(tk('a2').querySelector('img')).objectFit==='cover'&&getComputedStyle(tk('a2').querySelector('img')).borderRadius==='50%'&&getComputedStyle(tk('a2')).borderTopColor===getComputedStyle(tk('a3')).borderTopColor&&tk('a2').querySelector('em').textContent==='17');
 ok('el nombre sigue en title y para el lector (iniciales y nombre)',tk('a2').title==='Trasgo 1'&&!!tk('a2').querySelector('.tn')&&tk('a2').querySelector('.ini').textContent==='T1');
 ok('sin ficha: las iniciales de siempre, sin imagen',!tk('a1').querySelector('img')&&tk('a1').querySelector('.disc').textContent.startsWith('L')&&!tk('a1').querySelector('.conimg'));
 await cuando('un token que no carga cae a las iniciales, sin icono roto',()=>!tk('a3').querySelector('img')&&!tk('a3').querySelector('.conimg')&&/^O1/.test(tk('a3').querySelector('.disc').textContent));
 ok('el token (44 px o más) sigue siendo un círculo',caja(tk('a2')).width>=43.5&&getComputedStyle(tk('a2')).borderRadius==='50%');
 // sin desplegar: la derecha sigue el turno (Lyra no tiene ficha: resumen) y ninguna fila lleva statblock
 ok('sin desplegar, la derecha es la del turno',/Lyra/.test(tit())&&!Q('#cursb .sb')&&Q('#cursb .nostat')&&QA('#list .rdet').length===0);
 // desplegar el trasgo: su statblock sale en la derecha, no en la fila
 tog('a2');
 await cuando('desplegar muestra su ficha en la página derecha',()=>der()==='a2'&&/Trasgo 1/.test(tit()),()=>tit()+' '+der());
 ok('el statblock completo está en la derecha (con acciones)',side.contains(Q('#cursb .sb'))&&/Cimitarra/.test(Q('#cursb').textContent)&&!!Q('#cursb .sb [data-roll]'));
 ok('la fila desplegada lleva los controles pero no el statblock',QA('.row[data-id="a2"] .rdet .sb').length===0&&!!Q('.row[data-id="a2"] .rdet .condgrid')&&!!Q('.row[data-id="a2"] [data-act="reroll"]')&&!!Q('.row[data-id="a2"] [data-act="del"]'));
 ok('sin ids repetidos (init-, amt-, dur-, cc-, e-*)',['init-a2','amt-a2','dur-a2','cc-a2','e-name-a2','e-hp-a2','e-notes-a2'].every(i=>QA('#'+i).length===1)&&QA('#list [id],#curpanel [id]').length===new Set(QA('#list [id],#curpanel [id]').map(e=>e.id)).size);
 ok('la ficha de la derecha tiene su propio desplazamiento',getComputedStyle(side).overflowY==='auto'&&side.scrollHeight>=side.clientHeight);
 // desplegar otra criatura cambia la derecha; una sin ficha enseña su resumen
 tog('a3');
 await cuando('otra criatura desplegada cambia la derecha (el orco, con ficha)',()=>der()==='a3'&&/Orco 1/.test(tit()),()=>tit()+' '+der());
 ok('solo una desplegada a la vez (la anterior se pliega)',QA('#list .rdet').length===1);
 tog('a4');
 await cuando('una criatura sin ficha enseña su resumen en la derecha',()=>/Mastín/.test(tit())&&!Q('#cursb .sb')&&!!Q('#cursb .nostat'),()=>tit());
 // la derecha no sigue al turno mientras haya una desplegada; al plegar vuelve al turno
 next();
 await cuando('con una desplegada, pasar turno no cambia la derecha',()=>state.turnIdx===1&&/Mastín/.test(tit()));
 tog('a4');
 await cuando('plegar vuelve a la ficha del turno (el trasgo en turno)',()=>der()==='a2'&&/Ficha del turno · Trasgo 1/.test(tit()),()=>tit());
 ok('sin ninguna desplegada, ninguna fila lleva statblock',QA('#list .rdet').length===0&&QA('#list .sb').length===0);
 next();next();
 await cuando('al pasar turno sin desplegar, la derecha sigue al turno',()=>state.turnIdx===3&&/Mastín/.test(tit()));
 // acciones de la ficha de la derecha sobre su criatura
 tog('a5');await cuando('trasgo 2 desplegado',()=>der()==='a5');
 ok('el cuerpo del libro sigue sin desbordar',document.documentElement.scrollWidth<=innerWidth+1);
`;
const FICHA_COLUMNA=`
 PREFS.efectos=false;
 ok('una columna: no es el libro',window.cbOn===false);
 Q('.row[data-id="a2"] [data-act="toggle"]').click();
 await cuando('con una columna el statblock sigue dentro de la fila desplegada',()=>QA('.row[data-id="a2"] .rdet .sb').length===1&&/Cimitarra/.test(Q('.row[data-id="a2"] .rdet').textContent));
 ok('la ficha del turno sigue en su panel (no cambia al desplegar)',/Lyra/.test(Q('#curtitle').textContent)&&!Q('#cursb .sb'));
 ok('sin ids repetidos entre la fila y la ficha',QA('#list [id],#curpanel [id]').length===new Set(QA('#list [id],#curpanel [id]').map(e=>e.id)).size);
`;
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
/* bajo ~500 px el navegador sin cabeza no baja: con {iframe:[ancho,alto]} la página va en un iframe de ese tamaño (su ventana es la del iframe, con sus @media) */
const ANFITRION=(w,h)=>`<body style="margin:0"><iframe id="f" src="/__m.html" style="width:${w}px;height:${h}px;border:0"></iframe><script>(async()=>{for(let i=0;i<4000;i++){await new Promise(r=>setTimeout(r,25));const d=document.getElementById('f').contentDocument,x=d&&d.getElementById('__res');if(x){const p=document.createElement('pre');p.id='__res';p.textContent=x.textContent;document.body.append(p);return;}}})();</script>`;
async function correr(html,ancho,alto,{min=10,iframe=null}={}){
  const srv=await serve(iframe?{'/__l.html':ANFITRION(iframe[0],iframe[1]),'/__m.html':html}:{'/__l.html':html}),prof=mkdtempSync(path.join(os.tmpdir(),'hdm-cb-'));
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
for(const [w,h] of [[1440,900],[1024,768]])
  testNav(`libro del combate a ${w}×${h}: pliego de alto fijo, banda, turno a la vista, «+ Criatura», cintas de páginas y páginas finales`,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
    await correr(pagina(NUEVE,LIBRO),w,h,{min:40});
  });
testNav('libro del combate: hasta 680 px (una columna) el combate sigue como antes',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr(pagina(NUEVE,SIN_LIBRO),650,900,{min:6});
});
testNav('libro del combate: la ficha de la criatura desplegada va a la página derecha y la tira de turnos lleva su token',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr(paginaF(FICHA_LIBRO),1440,900,{min:20});
});
testNav('libro del combate: con una columna (hasta 680 px) el statblock desplegado sigue dentro de su fila',{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
  await correr(paginaF(FICHA_COLUMNA),650,900,{min:4});
});
/* ---------- por tamaño (L4): 1440×900, 1024×768, 800×1000, 390×844 y 360×740 con DOS mapas tácticos de nombre largo y el turno en una criatura con ficha ---------- */
const PRESETS_T=[{id:'e1',n:'Emboscada goblin',items:[1,2,3].map(i=>({tpl:null,name:'Goblin '+i,fname:'Enemigos',fcolor:'#d0453c',maxHp:10,ac:15,initBonus:2,notes:''}))},{id:'e2',n:'Patrulla de lobos del bosque',items:[1,2].map(i=>({tpl:null,name:'Lobo '+i,fname:'Enemigos',fcolor:'#d0453c',maxHp:11,ac:13,initBonus:2,notes:''}))}];
const TAM={...FICHAS,turnIdx:1,expanded:null,log:[{r:2,msg:'Trasgo 1 recibe 4 de daño',round:false}],mapasTacticos:[{id:'m1',nombre:'Emboscada en el camino real'},{id:'m2',nombre:'Los túneles de la mina vieja'}],mapaFoco:'m1',mapasDormidos:{m2:NUEVE.mapasDormidos.m2}};
const paginaT=(cuerpo,{mini=false}={})=>paginaTest(head(TAM)+`<script>localStorage.setItem('combat-bestiary-v1',${JSON.stringify(JSON.stringify([bicho('g1','Trasgo',PNG),bicho('g2','Orco',ROTA)]))});localStorage.setItem('combat-presets-v1',${JSON.stringify(JSON.stringify(PRESETS_T))});${mini?"localStorage.setItem('combat-view','mini');":''}</script>`,
  flujo(cuerpo).replace("QA('#list .row').length===9","QA('#list .row').length===5"));
const TAMANO=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const W=Q('main.wrap'),sec=Q('#cbizq'),side=Q('main.wrap>.side'),ancho=innerWidth,alto=innerHeight,movil=ancho<=680,libro=ancho>=681,compacto=libro&&ancho<900,de=document.documentElement,
  vis=e=>!!e&&e.checkVisibility(),cabe=r=>r.left>=-0.5&&r.right<=ancho+0.5;
 ok('ventana de '+ancho+' px: '+(libro?(compacto?'es el libro de dos páginas, compacto':'es el libro de dos páginas'):'una columna (no es el libro)'),window.cbOn===libro,String(window.cbOn));
 ok('con dos mapas tácticos no hay desbordamiento horizontal',de.scrollWidth<=ancho+1&&document.body.scrollWidth<=ancho+1,de.scrollWidth+' '+document.body.scrollWidth+' '+ancho);
 ok('main.wrap cabe en la ventana',cabe(caja(W)),JSON.stringify(caja(W)));
 // cintas de mapas: aria, tamaño táctil, a la vista y sin nada encima
 const tabs=QA('#mtlist [role=tab]'),bar=Q('#mtbar'),nuevo=Q('#mtnew');
 ok('cintas de mapas: tablist con nombre, dos pestañas, una con tabindex 0 y aria-selected',Q('#mtlist').getAttribute('role')==='tablist'&&!!Q('#mtlist').getAttribute('aria-label')&&tabs.length===2&&tabs.filter(t=>t.tabIndex===0).length===1&&tabs[0].getAttribute('aria-selected')==='true'&&tabs[1].getAttribute('aria-selected')==='false'&&tabs[0].tabIndex===0);
 ok('la tira de cintas cabe en la ventana y «+ Combate» se ve',cabe(caja(bar))&&vis(nuevo)&&cabe(caja(nuevo)),JSON.stringify([caja(bar),caja(nuevo)]));
 ok('las cintas y sus botones miden 44 px o más',[...tabs,nuevo,...QA('#mtlist .mtx')].every(e=>caja(e).height>=43.5&&caja(e).width>=43.5),JSON.stringify([...tabs,nuevo,...QA('#mtlist .mtx')].map(e=>[e.textContent.trim().slice(0,8),Math.round(caja(e).width),Math.round(caja(e).height)])));
 if(ancho>=900)ok('desde 900 px, las cintas asoman por el borde derecho de la cubierta (44 px a la vista) y no por encima (allí va la placa)',caja(tabs[0]).right-caja(W).right>=43.5&&caja(tabs[0]).top>=caja(W).top,caja(W).right+' '+caja(tabs[0]).right+' '+caja(W).top+' '+caja(tabs[0]).top);
 else ok('las cintas asoman por encima de la cubierta (44 px a la vista)',caja(W).top-caja(tabs[0]).top>=43.5,caja(W).top+' '+caja(tabs[0]).top);
 {const t=caja(tabs[0]),e=document.elementFromPoint(t.left+Math.min(40,t.width/2),t.top+10);ok('nada tapa la cinta activa (el toque llega a ella)',!!e&&e.closest('.mtt')===tabs[0].closest('.mtt'),e&&(e.tagName+'#'+e.id+'.'+e.className));}
 ok('las cintas son de tela con las ranuras del nombre y el estado',tabs.every(t=>t.querySelector('b')&&t.querySelector('small')&&t.title.includes('criaturas')||t.title.includes('Sin empezar')));
 // el foco de teclado se ve en las cintas
 tabs[0].focus();ok('foco visible en la cinta (contorno de 3 px)',getComputedStyle(tabs[0]).outlineStyle!=='none'&&parseFloat(getComputedStyle(tabs[0]).outlineWidth)>=3,getComputedStyle(tabs[0]).outline);
 if(!libro){
   // sin cubierta común: cubierta propia, hojas apiladas y sin alto fijo
   ok('la cubierta de cuero y las cantoneras se ven; el lomo, las cintas de páginas y el paginador no',vis(Q('main.wrap>.cb-cuero'))&&QA('main.wrap>.cb-cantonera').every(vis)&&!vis(Q('.cb-lomo'))&&!vis(Q('#cbpags'))&&!vis(Q('.cb-pie'))&&!vis(Q('.cb-cab')));
   ok('la cubierta cubre main.wrap',Math.abs(caja(Q('main.wrap>.cb-cuero')).height-caja(W).height)<=1&&Math.abs(caja(Q('main.wrap>.cb-cuero')).width-caja(W).width)<=1);
   ok('hojas apiladas: la derecha va debajo de la lista, sin alto fijo ni desplazamiento propio',caja(side).top>=caja(sec).bottom-1&&getComputedStyle(Q('#cbscroll')).display==='contents'&&getComputedStyle(side).overflowY!=='auto'&&caja(W).height>caja(sec).height);
   ok('las hojas caben en la cubierta',[sec,side].every(h=>caja(h).left>=caja(W).left&&caja(h).right<=caja(W).right+0.5));
   ok('las filas no se salen de la hoja',QA('#list .rmain').every(r=>r.scrollWidth<=r.clientWidth+1&&[...r.children].every(x=>caja(x).right<=caja(r).right+1)));
 }
 if(movil){
   // barra de acciones fija abajo, «ver ficha», «Después» y el hueco de la ficha
   const nav=Q('.bar .nav'),nv=()=>caja(nav);
   ok('la barra de acciones es fija y está pegada abajo',getComputedStyle(nav).position==='fixed'&&Math.abs(nv().bottom-alto)<=1&&nv().height>=48,JSON.stringify(nv()));
   ok('los botones de la barra miden 44 px y caben',[...nav.querySelectorAll('button,a')].filter(vis).every(b=>caja(b).height>=43.5&&caja(b).width>=43.5&&cabe(caja(b))),JSON.stringify([...nav.querySelectorAll('button,a')].filter(vis).map(b=>[b.id,Math.round(caja(b).width),Math.round(caja(b).height)])));
   ok('«Siguiente» no queda apretado (80 px o más a 400 px o menos, con «Historial» en la barra; 100 si hay más sitio)',caja(Q('#next')).width>=(ancho<=400?80:100)&&Q('#next').scrollWidth<=Q('#next').clientWidth+1,String(caja(Q('#next')).width));
   ok('«Historial» es un botón más de la barra fija (44 px, cabe) y el botón flotante ya no está',vis(Q('#histbtn'))&&nav.contains(Q('#histbtn'))&&caja(Q('#histbtn')).width>=43.5&&caja(Q('#histbtn')).height>=43.5&&cabe(caja(Q('#histbtn')))&&!vis(Q('#histfab')),JSON.stringify([caja(Q('#histbtn')),vis(Q('#histfab'))]));
   ok('ningún botón de la barra se superpone con otro',(()=>{const b=[...nav.querySelectorAll('button,a')].filter(vis).map(caja).sort((x,y)=>x.left-y.left);return b.every((x,i)=>!i||x.left>=b[i-1].right-0.5);})());
   const gs=Q('#gosheet');
   ok('«ver ficha» (#gosheet) se ve, mide 44 px y cabe (el turno es de una criatura con ficha)',vis(gs)&&caja(gs).height>=43.5&&caja(gs).width>=43.5&&cabe(caja(gs)),JSON.stringify(caja(gs)));
   const cur=Q('#list .row.cur'),nx=Q('#list li.nextup'),sl=Q('#list li.sheetslot');
   ok('«Después» va justo tras la fila del turno y lista a quien sigue',!!nx&&cur.nextElementSibling===nx&&/Después/.test(nx.textContent)&&nx.querySelectorAll('.nn').length>=1,nx&&nx.textContent);
   ok('el hueco de la ficha va tras «Después» y lleva #curpanel con la ficha',!!sl&&nx.nextElementSibling===sl&&sl.contains(Q('#curpanel'))&&vis(Q('#curpanel'))&&!!Q('#cursb .sb'));
   const sv=Element.prototype.scrollIntoView;let llamado=null;Element.prototype.scrollIntoView=function(o){llamado=this;return sv.call(this,{...o,behavior:'instant'});};   // sin desplazamiento suave: el reloj virtual del navegador sin cabeza no lo avanza
   gs.click();
   ok('«ver ficha» pide ver la ficha del turno y la despliega',llamado===Q('#curpanel')&&!Q('#curpanel').classList.contains('folded'));
   await cuando('«ver ficha» lleva la ficha del turno a la vista, bajo la cabecera',()=>{const r=caja(Q('#curpanel'));return r.top>=0&&r.top<alto*.6;},()=>JSON.stringify([caja(Q('#curpanel')),scrollY]));
   await reposo();
   // al final de la página: ni la barra fija ni el botón del historial tapan lo último
   scrollTo(0,de.scrollHeight);
   await cuando('la página llega a su final',()=>Math.abs(scrollY+alto-de.scrollHeight)<=2,()=>scrollY+' '+de.scrollHeight);
   await reposo();
   {const ult=[...side.children].filter(vis).pop(),fab=Q('#histfab');
    ok('con la página al final, la última sección queda por encima de la barra fija',caja(ult).bottom<=nv().top+0.5&&caja(W).bottom<=nv().top-20,JSON.stringify([caja(ult).bottom,caja(W).bottom,nv().top]));
    ok('el botón del historial no tapa la cubierta al final',!vis(fab)||caja(fab).top>=caja(W).bottom-1,JSON.stringify([caja(fab),caja(W).bottom]));}
   scrollTo(0,0);await reposo();
 }else{
   ok('desde 681 px no hay «Después» ni hueco (solo en una columna, hasta 680 px): la ficha del turno está a la vista en la página de la derecha, junto a la lista',!Q('#list li.nextup')&&!Q('#list li.sheetslot')&&side.contains(Q('#curpanel'))&&!vis(Q('#gosheet'))&&vis(Q('#curpanel'))&&caja(Q('#curpanel')).top<alto&&caja(Q('#curpanel')).left>=caja(sec).right-1);
 }
 if(compacto){
   // de 681 a 899 px: dos columnas siempre que se pueda (el umbral de las hojas apiladas es 680): libro compacto, sin lomo y con cintas de páginas de solo icono
   ok('compacto: dos páginas lado a lado, cada una con su ancho útil (izquierda ≥ 290, derecha ≥ 235 px de texto)',caja(side).left>=caja(sec).right-1&&caja(sec).width-parseFloat(getComputedStyle(sec).paddingLeft)-parseFloat(getComputedStyle(sec).paddingRight)>=289&&caja(side).width-parseFloat(getComputedStyle(side).paddingLeft)-parseFloat(getComputedStyle(side).paddingRight)>=234,JSON.stringify([caja(sec),caja(side)]));
   ok('compacto: sin lomo; las seis cintas de páginas son de solo icono, caben en la ventana y miden 44 px',!vis(Q('.cb-lomo'))&&QA('#cbpags [role=tab]').length===6&&QA('#cbpags [role=tab]').every(t=>vis(t)&&caja(t).right<=ancho+0.5&&caja(t).height>=43.5&&caja(t).width>=43.5&&!!t.querySelector('.cb-ico')&&vis(t.querySelector('.cb-ico'))&&caja(t.querySelector('.cb-tx')).width<=1.5&&t.title===t.querySelector('.cb-tx').textContent));
   ok('compacto: la lista y sus herramientas caben en su página',QA('#list .rmain').every(r=>r.scrollWidth<=r.clientWidth+1)&&caja(Q('.listhead .tools')).right<=caja(sec).right+0.5&&Q('.listhead').scrollWidth<=Q('.listhead').clientWidth+1);
   ok('compacto: el statblock no se sale de la página derecha',side.scrollWidth<=side.clientWidth+1);
   Q('#cbp-opciones').click();
   ok('compacto: una cinta de solo icono lleva a su página',W.dataset.cbpag==='opciones'&&vis(Q('#o-skip')));
   Q('#cbp-iniciativa').click();
 }
 // menús de los mapas: caben en la ventana, botones de 44 px, Esc devuelve el foco
 const menuOk=async(nom,fn)=>{await cuando(nom+': el menú se abre',()=>!Q('#mtmenu').hidden&&QA('#mtmenu button').length>=2,()=>String(Q('#mtmenu').hidden));const m=Q('#mtmenu'),r=caja(m);
   ok(nom+': el menú cabe en la ventana',!m.hidden&&r.left>=-0.5&&r.right<=ancho+0.5&&r.top>=-0.5&&r.bottom<=alto+0.5,JSON.stringify(r));
   ok(nom+': botones de 44 px y nombre accesible',[...m.querySelectorAll('button')].every(b=>caja(b).height>=43.5)&&!!m.getAttribute('aria-label'));
   ok(nom+': sin desbordamiento horizontal con el menú abierto',de.scrollWidth<=ancho+1);
   kd(m,'Escape');await cuando(nom+': Esc cierra y devuelve el foco',()=>Q('#mtmenu').hidden&&document.activeElement===fn(),()=>String(document.activeElement.outerHTML).slice(0,80));};
 Q('#mtlist [data-tac=cerrar]').scrollIntoView({block:'nearest',inline:'nearest'});await reposo();
 Q('#mtlist [data-tac=cerrar]').click();await menuOk('cerrar el mapa',()=>Q('#mtlist [data-tac=cerrar]'));
 Q('.row[data-id="a2"] [data-act="toggle"]').click();
 await cuando('el detalle de Trasgo 1 trae «Mover a otro mapa táctico»',()=>Q('.row[data-id="a2"] [data-tac="mover"]'));
 Q('.row[data-id="a2"] [data-tac="mover"]').scrollIntoView({block:'center'});await reposo();
 ok('el botón de mover cabe en la ventana',cabe(caja(Q('.row[data-id="a2"] [data-tac="mover"]'))),JSON.stringify(caja(Q('.row[data-id="a2"] [data-tac="mover"]'))));
 Q('.row[data-id="a2"] [data-tac="mover"]').click();await menuOk('mover a otro mapa',()=>Q('.row[data-id="a2"] [data-tac="mover"]'));
 // «+ Combate»: crea otro mapa y ofrece los encuentros guardados
 scrollTo(0,0);await reposo();   // las cintas no son fijas: para tocarlas se sube
 Q('#mtnew').click();
 await menuOk('encuentros guardados',()=>Q('#mtnew'));
 ok('con tres mapas tampoco hay desbordamiento horizontal',de.scrollWidth<=ancho+1&&QA('#mtlist [role=tab]').length===3&&cabe(caja(Q('#mtbar'))));
`;
const TAMANO_MINI=`
 PREFS.efectos=false;PREFS.bandejaDados=false;
 const W=Q('main.wrap'),ancho=innerWidth,alto=innerHeight,movil=ancho<=680,libro=ancho>=681,de=document.documentElement,vis=e=>!!e&&e.checkVisibility(),cabe=r=>r.left>=-0.5&&r.right<=ancho+0.5;
 ok('vista Minimalista activa',de.dataset.view==='mini'&&Q('#view').value==='mini');
 ok('es el libro desde 681 px (las hojas apiladas, solo hasta 680)',window.cbOn===libro);
 ok('sin desbordamiento horizontal en la vista Minimalista',de.scrollWidth<=ancho+1&&cabe(caja(W)),de.scrollWidth+' '+ancho);
 if(ancho>=900)ok('desde 900 px «Ajustes» no va en la placa (solo Inicio, búsqueda y cuenta): las Opciones se abren con su cinta, que se ve, mide 44 px y cabe',!vis(Q('#cfgbtn'))&&vis(Q('#cbp-opciones'))&&caja(Q('#cbp-opciones')).height>=43.5&&caja(Q('#cbp-opciones')).width>=43.5&&cabe(caja(Q('#cbp-opciones'))),JSON.stringify(caja(Q('#cbp-opciones'))));
 else ok('«Ajustes» (#cfgbtn) se ve, mide 44 px y cabe',vis(Q('#cfgbtn'))&&caja(Q('#cfgbtn')).height>=43.5&&caja(Q('#cfgbtn')).width>=43.5&&cabe(caja(Q('#cfgbtn'))),JSON.stringify(caja(Q('#cfgbtn'))));
 ok('las cintas de mapas se ven y caben',vis(Q('#mtnew'))&&cabe(caja(Q('#mtbar'))),JSON.stringify(caja(Q('#mtbar'))));
 ok('las filas se ven sin ayudas largas (sin .hint) y caben',QA('#list .rmain').every(r=>r.scrollWidth<=r.clientWidth+1)&&QA('main.wrap .hint').every(h=>!vis(h)));
 if(movil){
   ok('en el móvil la barra fija sigue entera: «Siguiente» no queda apretado y los botones caben',caja(Q('#next')).width>=(ancho<=380?80:64)&&Q('#next').scrollWidth<=Q('#next').clientWidth+1&&[...Q('.bar .nav').querySelectorAll('button,a')].filter(vis).every(b=>cabe(caja(b))&&caja(b).height>=43.5),String(caja(Q('#next')).width));
   ok('«ver ficha», «Después» y el hueco de la ficha siguen',vis(Q('#gosheet'))&&!!Q('#list li.nextup')&&!!Q('#list li.sheetslot #curpanel'));
 }
 if(libro){
   // «Ajustes» lleva a la página de Opciones y vuelve a la de Iniciativa; el aria-expanded sigue a la página
   Q('#cfgbtn').click();
   await cuando('«Ajustes» abre la página «Opciones» (aria-expanded true)',()=>W.dataset.cbpag==='opciones'&&Q('#cfgbtn').getAttribute('aria-expanded')==='true'&&vis(Q('#o-skip')));
   Q('#cfgbtn').click();
   await cuando('«Ajustes» otra vez vuelve a la página de Iniciativa (aria-expanded false)',()=>W.dataset.cbpag==='iniciativa'&&Q('#cfgbtn').getAttribute('aria-expanded')==='false'&&vis(Q('#list')));
   for(const k of ['registro','opciones','bandos','anadir','encuentros']){Q('#cbp-'+k).click();ok('Minimalista, página '+k+': su panel se ve (los de «ajustes» no se ocultan en el libro)',vis(Q('[data-cbp="'+k+'"]'))&&caja(Q('[data-cbp="'+k+'"]')).height>20,k);}
   Q('#cbp-iniciativa').click();
 }else{
   Q('#cfgbtn').click();
   await cuando('«Ajustes» muestra encuentros, bandos y opciones en la columna',()=>de.dataset.cfg==='1'&&vis(Q('#encpanel'))&&vis(Q('[data-cbp="opciones"]'))&&Q('#cfgbtn').getAttribute('aria-expanded')==='true');
   ok('con los ajustes abiertos tampoco desborda',de.scrollWidth<=ancho+1);
   Q('#cfgbtn').click();
   await cuando('«Ajustes» otra vez los oculta',()=>de.dataset.cfg!=='1'&&!vis(Q('#encpanel')));
 }
`;
const TAMANOS=[[1440,900],[1024,768],[923,900],[800,1000],[705,900],[390,844],[360,740]];   // 923 y 705 de ventana son 899 y 681 px de ancho útil: los dos extremos del libro compacto
for(const [w,h] of TAMANOS)for(const [nom,cuerpo,mini] of [['dos mapas, menús y barra fija',TAMANO,false],['vista Minimalista',TAMANO_MINI,true]])
  testNav(`libro del combate por tamaño ${w}×${h}: ${nom}`,{skip:!BROWSER&&'no hay Edge ni Chrome',timeout:300000},async()=>{
    const pag=paginaT(cuerpo,{mini});
    if(w<600)await correr(pag,1000,1000,{min:mini?8:20,iframe:[w,h]});else await correr(pag,w,h,{min:mini?8:20});
  });
