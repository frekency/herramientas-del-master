import './mapa-exploracion.js';   // cadena de evaluación (js/main.js): va tras él
import {$,esc} from '../nucleo/utilidades-iniciales.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from './estado-combate.js';
import {commit,fac,get} from './combate.js';
import {mtD,mtMenuAbre,mtTam} from './mapas-tacticos.js';
import {mpAnclaEn} from './mapa-tactico.js';
import {xpCadaUna,xpElegidas,xpFuentes,xpMetros,xpPunto,xpSentidos,xpSitio} from './mapa-exploracion.js';
import {esJug} from '../nucleo/jugador.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- Hacia dónde mira y qué ve cada ficha (página «Mapa»; solo el máster) ----------
   - GIRAR: la muesca del borde de cada ficha la pinta mapa-tactico.js; aquí, el asa de la elegida (#mpgira), las teclas Q y E y el menú. La dirección va en la criatura (`dir`); al mover la pone el núcleo.
   - VISIÓN («Visión», se recuerda en este navegador): lo que ve ahora la ficha elegida, con Plano.poligono: amarillo, con luz; malva, en penumbra; azul, a oscuras, solo por su visión en la oscuridad;
     verde, por su visión ciega. Es un dibujo suave: lo que cuenta (qué descubre, a quién ve) lo decide el núcleo casilla a casilla.
   - LUCES: el resplandor de cada una con su color, sobre las sombras por casilla. Las de fuego parpadean (MapaVivo.brillo); las reglas no cambian: cada casilla sigue igual de iluminada.
   - Panel «Luz y visión» (#mpluv): el plano vacío que lo pone en marcha, el ángulo del mapa y los sentidos de la ficha elegida, de dónde sale cada uno y cómo cambiarlo solo en ese token. */
const RUMBOS=['al norte','al noreste','al este','al sureste','al sur','al suroeste','al oeste','al noroeste'];
const rumboTxt=d=>Number.isFinite(d)?RUMBOS[Math.round(d/45)%8]:'alrededor';
const K_VER='mapa-vision';
let ver=true;try{ver=Store.get(K_VER)!=='0';}catch{}
let giro=null,vivaDir=null;   // el arrastre del asa y la dirección que lleva mientras tanto
const plano=()=>state.mapa&&state.mapa.plano||null;
const aLaVista=()=>{const p=$('#mappanel');return !!p&&!!p.getClientRects().length;};
/* ---------- girar ---------- */
// una montura gira con sus jinetes: si van elegidos los dos, solo se gira ella
const sueltos=L=>L.filter(c=>{const j=MapasTacticos.montura(state,c);return !(j&&L.includes(j));});
function gira(L,f,lbl){L=sueltos(L).filter(c=>c.pos);if(L.length)commit(()=>{for(const c of L)MapasTacticos.girar(state,state.mapaFoco,[c.id],f(c));},lbl||(L.length===1?`${L[0].name} se gira`:'Girar a las elegidas'));}
const giraPor=(L,g)=>gira(L,c=>(Number.isFinite(c.dir)?c.dir:0)+g);
function items(L,x,y){
  const M=L.filter(c=>c.pos);if(!M.length)return [];
  return [{t:'Mira hacia…',fn:()=>mtMenuAbre(mpAnclaEn(x,y),'Mira hacia…',['Arriba (norte)','Arriba a la derecha','Derecha (este)','Abajo a la derecha','Abajo (sur)','Abajo a la izquierda','Izquierda (oeste)','Arriba a la izquierda'].map((t,i)=>({t,marcado:M.every(c=>c.dir===i*45),fn:()=>gira(M,()=>i*45)})))},
    {t:'Ve alrededor',marcado:M.every(c=>!Number.isFinite(c.dir)),titulo:'No mira a ningún lado en concreto hasta que se mueva o la gires',fn:()=>gira(M,()=>null,'Ve alrededor')}];
}
document.addEventListener('keydown',e=>{
  const g=/^q$/i.test(e.key)?-45:/^e$/i.test(e.key)?45:0;if(!g||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||esJug()||!state.mapa||!aLaVista()||document.body.classList.contains('modal-open'))return;
  if(e.target.closest&&e.target.closest('input,select,textarea,[contenteditable],dialog,#mtmenu'))return;
  const L=xpElegidas();if(!L.length)return;e.preventDefault();giraPor(L,g);
});
const unica=()=>{const L=xpElegidas();return L.length===1?L[0]:null;};
// la dirección de la ficha elegida, también mientras se arrastra el asa
const dirDe=c=>giro&&giro.id===c.id&&vivaDir!==null?vivaDir:c.dir;
const centro=c=>{const t=mtTam(c);return {t,x:c.pos.x+t/2,y:c.pos.y+t/2};};
function asaPinta(){
  const t=$('#mptab'),c=t&&state.mapa&&!t.classList.contains('conniebla')?unica():null;let a=$('#mpgira');
  if(!c){if(a)a.remove();return;}
  if(!a){a=document.createElement('button');a.id='mpgira';a.type='button';a.className='mp-gira';a.tabIndex=-1;a.setAttribute('aria-hidden','true');a.title='Arrástrala para girar la ficha (con Mayús, grado a grado). Q y E la giran 45°';a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 1 2.2 5.1M5 20v-4.2h4.2"/></svg>';t.append(a);}
  const m=state.mapa,o=MapasTacticos.origen(m),q=centro(c),d=(Number.isFinite(dirDe(c))?dirDe(c):0)*Math.PI/180,R=q.t/2+.62,lim=(v,n)=>Math.max(.3,Math.min(n-.3,v));   // en el borde del tablero se arrima a la ficha
  a.style.left=(o.x+lim(q.x+Math.sin(d)*R,m.cols)*m.casilla)/MapasTacticos.anchoPx(m)*100+'%';a.style.top=(o.y+lim(q.y-Math.cos(d)*R,m.filas)*m.casilla)/MapasTacticos.altoPx(m)*100+'%';
}
const enCasillas=e=>{const m=state.mapa,q=xpPunto(e),o=MapasTacticos.origen(m);return {x:(q.x-o.x)/m.casilla,y:(q.y-o.y)/m.casilla};};
document.addEventListener('pointerdown',e=>{
  if(e.button||!e.target.closest||!e.target.closest('#mpgira'))return;const c=unica();if(!c)return;
  e.preventDefault();e.stopPropagation();giro={id:c.id,pid:e.pointerId};vivaDir=null;try{$('#mpgira').setPointerCapture(e.pointerId);}catch{}
},true);
document.addEventListener('pointermove',e=>{
  if(!giro||e.pointerId!==giro.pid)return;const c=get(giro.id);if(!c||!c.pos||!$('#mptab'))return sueltaGiro();
  const p=enCasillas(e),q=centro(c);if(Math.hypot(p.x-q.x,p.y-q.y)<.15)return;
  const a=Math.atan2(p.x-q.x,q.y-p.y)*180/Math.PI,paso=e.shiftKey?1:15,d=((Math.round(a/paso)*paso)%360+360)%360;if(d===vivaDir)return;
  vivaDir=d;const f=document.querySelector(`#mpfichas .mtk[data-id="${CSS.escape(c.id)}"]`);if(f){f.classList.add('mira');f.style.setProperty('--dir',d+'deg');}
  visionPinta();asaPinta();
});
function sueltaGiro(){giro=null;vivaDir=null;visionPinta();asaPinta();}
document.addEventListener('pointerup',e=>{
  if(!giro||e.pointerId!==giro.pid)return;const c=get(giro.id),d=vivaDir;giro=null;vivaDir=null;
  if(c&&d!==null&&d!==c.dir)gira([c],()=>d);else asaPinta();
});
document.addEventListener('pointercancel',e=>{if(giro&&e.pointerId===giro.pid)sueltaGiro();});
/* ---------- las luces ---------- */
const LUMBRE='#ffb14a',FRIA='#bcd4ff';   // sin color propio: fuego, o magia
const F=n=>Math.round(n*1000)/1000,trazo=P=>P.length>2?'M'+P.map(q=>F(q[0])+' '+F(q[1])).join('L')+'z':'';
// las del mapa y las que llevan las criaturas (la elegida, hacia donde apunta el asa). quien: de quién es
function luces(p){
  const L=Plano.luces(p).filter(l=>!l.off).map(l=>({...l}));
  for(const c of state.creatures)if(c.luz&&c.pos&&Plano.fuente(c.luz)){const q=centro(c),d=dirDe(c);L.push({x:q.x,y:q.y,k:c.luz,...(Number.isFinite(d)?{g:d}:{a:360})});}
  return L.map(l=>{const r=Plano.radios(l),f=Plano.fuente(l.k);return {x:l.x,y:l.y,b:r.b,p:r.p,ang:r.a,dir:r.a<360?l.g||0:undefined,osc:!!f.osc,fl:Plano.flamea(l),col:l.c||(f.c?FRIA:LUMBRE)};});
}
const alcanza=(p,m,l,r)=>trazo(Plano.poligono(p,m.cols,m.filas,{x:l.x,y:l.y,r,dir:l.dir,ang:l.ang,luz:true}));
function caja(id,cls){
  const t=$('#mptab');let s=$('#'+id);if(!s){t.insertAdjacentHTML('beforeend',`<svg id="${id}" class="${cls}" preserveAspectRatio="none" aria-hidden="true"></svg>`);s=$('#'+id);s._f='';}
  const m=state.mapa,o=MapasTacticos.origen(m),c=m.casilla,v=`${-o.x/c} ${-o.y/c} ${MapasTacticos.anchoPx(m)/c} ${MapasTacticos.altoPx(m)/c}`;if(s.getAttribute('viewBox')!==v)s.setAttribute('viewBox',v);
  return s;
}
let lucesP=null;
function lucesPinta(){
  const p=plano(),L=p?luces(p).filter(l=>!l.osc):[],s0=$('#mpluces');if(!L.length){if(s0)s0.remove();return;}
  const s=caja('mpluces','mp-luces nou'),m=state.mapa,f=JSON.stringify([m.cols,m.filas,L]);if(s._f===f&&lucesP===p)return;s._f=f;lucesP=p;
  s.classList.toggle('dia',p.amb===2);
  s.innerHTML='<defs>'+L.map((l,i)=>`<radialGradient id="mpl${i}" gradientUnits="userSpaceOnUse" cx="${F(l.x)}" cy="${F(l.y)}" r="${F(l.b+l.p||1)}"><stop offset="0" stop-color="${esc(l.col)}" stop-opacity=".62"/><stop offset="${F(l.b/(l.b+l.p||1)*.95)}" stop-color="${esc(l.col)}" stop-opacity=".3"/><stop offset="1" stop-color="${esc(l.col)}" stop-opacity="0"/></radialGradient>`).join('')+'</defs>'+L.map((l,i)=>`<path${l.fl?` data-fl="${F(MapaVivo.az(l.x,l.y))}"`:''} fill="url(#mpl${i})" d="${alcanza(p,m,l,l.b+l.p)}"/>`).join('');
  // las de fuego parpadean, cada una a su aire
  const L2=[...s.querySelectorAll('[data-fl]')];if(s._para)s._para();s._para=L2.length&&!p.quieto?MapaVivo.late(s,t=>{for(const e of L2)e.style.opacity=PREFS.efectos===false?'':MapaVivo.brillo(+e.dataset.fl,t).toFixed(2);}):null;
}
/* ---------- lo que ve la elegida ---------- */
function visionPinta(){
  const b=$('#mp-verb'),p=plano(),c=ver&&p?unica():null,s0=$('#mpve');if(b){b.setAttribute('aria-pressed',String(ver));b.disabled=!p;}
  $('#mptab').classList.toggle('viendo',!!c);if(!c||!c.pos){if(s0)s0.remove();return;}
  const m=state.mapa,q=centro(c),S=xpSentidos(c),ang=S.ang??p.cono??Plano.CONO,dir=dirDe(c),alc=S.alc??400,L=luces(p);
  const s=caja('mpve','mp-ve nou'),pol=(r,o={})=>trazo(Plano.poligono(p,m.cols,m.filas,{x:q.x,y:q.y,r,dir,ang,...o})),borde=q.t/2;   // se mide desde el borde de su huella
  const zona=(cls,d,x='')=>d?`<path class="${cls}" d="${d}"${x}/>`:'',AMB=['','pen','luz'];
  const cono=pol(alc+borde),osc=S.osc?pol(Math.min(alc,S.osc)+borde):'',rect=(z,cls)=>`<rect${cls?` class="${cls}"`:''} x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}"/>`,Z=p.z.filter(z=>z.luz!==''&&z.luz!==p.amb),neg=Z.filter(z=>z.luz===0);
  // de abajo arriba: la luz del mapa (o, a oscuras, hasta donde llegue su visión en la oscuridad), la de cada zona y la de cada luz
  let h=(p.amb?zona(AMB[p.amb],cono):zona('osc',osc))+Z.map(z=>rect(z,AMB[z.luz]||'nada')).join('')+(neg.length?`<g clip-path="url(#mpvez)">${zona('osc',osc)}</g>`:'');
  const V=L.filter(l=>!l.osc);h+=V.map(l=>zona('pen',alcanza(p,m,l,l.b+l.p))).join('')+V.map(l=>l.b?zona('luz',alcanza(p,m,l,l.b)):'').join('');
  const N=L.filter(l=>l.osc).map(l=>zona('nada',alcanza(p,m,l,l.b))).join('');   // la oscuridad mágica no la salva ni la visión en la oscuridad
  s.innerHTML=`<defs><clipPath id="mpvec"><path d="${cono}"/></clipPath>${neg.length?`<clipPath id="mpvez">${neg.map(z=>rect(z)).join('')}</clipPath>`:''}${N?`<mask id="mpven" maskUnits="userSpaceOnUse" x="-1" y="-1" width="${m.cols+2}" height="${m.filas+2}"><rect x="-1" y="-1" width="${m.cols+2}" height="${m.filas+2}" fill="#fff"/>${N}</mask>`:''}</defs>`
    +`<g class="mp-ve-z" clip-path="url(#mpvec)"><g${N?' mask="url(#mpven)"':''}>${h}</g></g>`+(S.ciega?`<g class="mp-ve-z">${zona('cie',pol(S.ciega+borde,{dir:undefined,ang:360}))}</g>`:'')+zona('mp-ve-b',cono);
  s.style.setProperty('--fc',fac(c.factionId).color);
}
/* ---------- el panel «Luz y visión» ---------- */
const num=n=>xpMetros(n),SIN=1000;   // «Sin tope», cuando su ficha sí lo tiene
const CAMPOS=[
  {k:'osc',c:'vosc',n:'Visión en la oscuridad',L:[0,6,12,24,40,80],t:n=>n?num(n):'No',lbl:'Visión en la oscuridad'},
  {k:'ciega',c:'vciega',n:'Visión ciega o verdadera',L:[0,2,4,6,12,20,40],t:n=>n?num(n):'No',lbl:'Visión ciega'},
  {k:'alc',c:'valc',n:'Hasta dónde ve',L:[0,2,4,6,8,12,16,24,40,80,SIN],t:n=>n==null||n>=SIN?'Sin tope':n?num(n):'Nada: no ve con los ojos',lbl:'Alcance de su vista'},
  {k:'ang',c:'vang',n:'Cuánto abarca',L:[60,90,120,180,220,270,360],t:n=>n==null?`${gradosTxt(plano().cono??Plano.CONO)} · el mapa`:gradosTxt(n),lbl:'Ángulo de su vista'}];
function gradosTxt(n){return n>=360?'todo alrededor':n+'°';}
const op=(v,t,s)=>`<option value="${esc(String(v))}"${s?' selected':''}>${esc(t)}</option>`;
const luzFicha=c=>Sentidos.alSacar(cTpl(c)).luz||'',cambiada=c=>CAMPOS.some(f=>c[f.c]!=null)||(c.luz||'')!==luzFicha(c);
function sentidosHTML(c){
  const suyo=Sentidos.de(null,cTpl(c)),de=(aqui,t)=>`<small class="${aqui?'aqui':''}">${aqui?'Cambiado aquí':t}</small>`;
  const f=CAMPOS.map(q=>{const v=c[q.c],L=v!=null&&!q.L.includes(v)?[...q.L,v].sort((a,b)=>a-b):q.L,b=suyo[q.k];
    return `<label class="mp-sen"><span>${q.n}${de(v!=null,b==null?'':'De su ficha')}</span><select data-sen="${q.k}">${op('',b==null?q.t(b):`${q.t(b)} · su ficha`,v==null)}${L.map(n=>op(n,q.t(n),v===n)).join('')}</select></label>`;}).join('');
  const lf=luzFicha(c),luz=c.luz||'';
  return `<h4 class="noi18n">${esc(c.name)}</h4><p class="hint">${Number.isFinite(c.dir)?'Mira':'Ve'} ${rumboTxt(c.dir)}. Q y E la giran.</p>${f}<label class="mp-sen"><span>Luz que lleva${de(luz!==lf,lf?'De su ficha':'')}</span><select data-sen="luz">${op('','Ninguna',!luz)}${xpFuentes().map(x=>op(x.id,x.t,x.id===luz)).join('')}</select></label>`
    +(cambiada(c)?'<div class="mp-acts"><button type="button" class="btn sm" data-luv="ficha">Volver a lo de su ficha</button></div>':'');
}
const vacioP=p=>!Plano.hay(p)||!p.m.length&&!p.l.length&&!Plano.cosas(p).length&&!p.z.length&&p.amb===2;
function panelPinta(){
  const d=$('#mpluv'),b=$('#mpluvc');if(!d)return;d.hidden=!state.mapa;if(!state.mapa)return;
  const p=plano(),c=unica(),n=xpElegidas().length;let h;
  if(!p)h='<p class="hint">Ahora este mapa está iluminado por igual y todos ven alrededor. Si lo activas, cada ficha verá solo hacia donde mira, según sus sentidos y la luz, y podrás poner luces y paredes.</p><div class="mp-acts"><button type="button" class="btn" data-luv="crea">Luz y visión según hacia dónde miran</button></div>';
  else{const a=p.cono??Plano.CONO,L=[90,120,180,220,270,360];
    h=`<label class="f">Cada ficha abarca<select data-luv="cono">${(L.includes(a)?L:[...L,a].sort((x,y)=>x-y)).map(n=>op(n,n===180?'180° (lo que tiene delante)':n===360?'Todo alrededor':n+'°',n===a)).join('')}</select></label><label class="f">Luz donde no haya otra<select data-luv="amb">${Plano.LUCES.map((t,i)=>op(i,t,i===p.amb)).join('')}</select></label>`
      +(vacioP(p)?'<div class="mp-acts"><button type="button" class="btn sm ghost" data-luv="quita">Quitar la luz y la visión</button></div>':'')+`<div class="mp-sens">${c?sentidosHTML(c):`<p class="hint">${n>1?'Elige una sola ficha':'Elige una ficha'} para ver y cambiar sus sentidos.</p>`}</div>`;}
  if(b._h===h)return;const a=document.activeElement,k=b.contains(a)&&(a.dataset.sen?`[data-sen="${a.dataset.sen}"]`:a.dataset.luv?`[data-luv="${a.dataset.luv}"]`:'');b._h=h;b.innerHTML=h;if(k){const x=b.querySelector(k);if(x)x.focus({preventScroll:true});}
}
const cambiaP=(f,lbl)=>commit(()=>{MapasTacticos.cambiaPlano(state,state.mapaFoco,f);},lbl);
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#mpluv button[data-luv],#mp-verb');if(!b||esJug()||!state.mapa)return;
  if(b.id==='mp-verb'){ver=!ver;try{Store.set(K_VER,ver?'1':'0');}catch{}visionPinta();return;}
  if(b.dataset.luv==='crea')cambiaP(p=>p,'Luz y visión en el mapa');
  else if(b.dataset.luv==='quita')commit(()=>{MapasTacticos.ponerMapa(state,state.mapaFoco,{plano:null});},'Quitar la luz y la visión');
  else{const c=unica();if(c)xpCadaUna([c],k=>{for(const f of CAMPOS)delete k[f.c];const l=luzFicha(k);if(l)k.luz=l;else delete k.luz;},`${c.name}: sentidos de su ficha`);}
});
document.addEventListener('change',e=>{
  const t=e.target,v=t.value;if(!t.closest||!t.closest('#mpluv')||esJug()||!state.mapa)return;
  if(t.dataset.luv==='cono')cambiaP(p=>({...p,cono:+v}),'Ángulo de visión del mapa');
  else if(t.dataset.luv==='amb')cambiaP(p=>({...p,amb:+v}),`Luz del mapa: ${Plano.LUCES[+v].toLowerCase()}`);
  else if(t.dataset.sen){const c=unica(),f=CAMPOS.find(q=>q.k===t.dataset.sen);if(!c)return;
    if(!f)xpCadaUna([c],k=>{if(v)k.luz=v;else delete k.luz;},v?`${c.name}: ${Plano.fuente(v).n}`:`${c.name} apaga su luz`);
    else xpCadaUna([c],k=>{if(v==='')delete k[f.c];else k[f.c]=+v;},`${c.name}: ${f.lbl}`);}
});
// la niebla suave: lo explorado que ahora no mira ningún personaje (lo no explorado lo pinta la niebla de guerra). Se escala sin escalones
let detrasV=null,detrasN=null;
function detrasPinta(){
  const t=$('#mptab'),m=state.mapa,n=m.niebla,ve=n&&n.on?MapasTacticos.vista(state,mtD(state.mapaFoco)).ve:null;let k=$('#mpdetras');
  if(!ve){if(k)k.remove();detrasV=null;return;}
  if(!k){k=document.createElement('canvas');k.id='mpdetras';k.className='mp-detras';t.append(k);detrasV=null;}
  if(detrasV===ve&&detrasN===n.v)return;detrasV=ve;detrasN=n.v;k.width=m.cols;k.height=m.filas;const g=k.getContext('2d');g.fillStyle='#10131c';
  for(let i=0;i<ve.length;i++)if(!ve[i]&&Niebla.visto(n,i%m.cols,Math.floor(i/m.cols)))g.fillRect(i%m.cols,Math.floor(i/m.cols),1,1);
  xpSitio(k,0,0,m.cols-1,m.filas-1);
}
/* al final de cada pintado del mapa (mapa-exploracion.js) */
function pinta(){
  panelPinta();if(!state.mapa||!$('#mptab')){const b=$('#mp-verb');if(b)b.disabled=!plano();return;}
  if(giro&&!get(giro.id))giro=null;
  detrasPinta();lucesPinta();visionPinta();asaPinta();
}
export {pinta as xvPinta,items as xvItems,visionPinta as xvVision,asaPinta as xvAsa,rumboTxt as xvRumbo};
