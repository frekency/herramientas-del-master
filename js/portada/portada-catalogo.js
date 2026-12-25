import './portada-estanteria.js';
import {$,esc,ic,sgn} from '../nucleo/utilidades-iniciales.js';
import {combateEnCurso,roll} from '../combate/combate.js';
import {tbRoll} from '../compendio/tablas.js';
import {_set_catDado,_set_catL,_set_catOrden,_set_catPorId,_set_catQ,_set_catSec,_set_catVista,_set_grEstUlt,CAT_GRUPOS,CAT_MESA_GRUPOS,CAT_ROMANOS,CAT_SECC,catAjusta,catAtrs,catDado,catElegido,catEm,catHoyHTML,catL,catNoModsHTML,catLibros,catNombreSec,catOrden,catPorId,catPortada,catQ,catRenglon,catSec,catSel,catVis,catVista,grEstanteria} from './portada-estanteria.js';
import {_set_grAbriendo,_set_grDadosUlt,GR_MOV_TOPE,grAbriendo,grDadosTablas,grMovOn,grMovSalta} from './portada-barra-y-vida.js';
import {libroAnima,libroDe,libroTr} from '../libro/libro-transiciones.js';
import {curView} from '../compendio/compendio-rutas.js';
import {esJug} from '../nucleo/jugador.js';
const CAT_DCOL={2:'#8a6a1f',4:'#7a5a1f',6:'#5a3a7a',8:'#2f5a3a',10:'#1d4a75',12:'#6a3d20',20:'#7a1f1f',0:'#4f3f2a'};
const CAT_DRAD={4:1,6:.82,8:.94,10:.94,12:.88,20:1};   // tamaño aparente parecido entre tipos (el cubo, con la misma esfera, se vería mayor)
const v3d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],v3x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],v3r=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v3n=a=>Math.hypot(a[0],a[1],a[2]),v3u=a=>{const m=v3n(a);return [a[0]/m,a[1]/m,a[2]/m];};
const CAT_LUZ=v3u([-.45,-.75,.6]);   // luz fija en pantalla: arriba, a la izquierda y delante
function catVertices(n){
  const V=[],pm=[-1,1],F=(1+Math.sqrt(5))/2;
  if(n===4)return [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
  if(n===6){for(const x of pm)for(const y of pm)for(const z of pm)V.push([x,y,z]);return V;}
  if(n===8)return [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  if(n===10){const r=.9,z0=1/((1+Math.cos(Math.PI/5))/(1-Math.cos(Math.PI/5)));V.push([0,1,0],[0,-1,0]);   // trapezoedro pentagonal: caras en cometa
    for(let k=0;k<5;k++){const a=k*2*Math.PI/5,b=a+Math.PI/5;V.push([r*Math.cos(a),z0,r*Math.sin(a)],[r*Math.cos(b),-z0,r*Math.sin(b)]);}return V;}
  if(n===12){for(const x of pm)for(const y of pm)for(const z of pm)V.push([x,y,z]);for(const a of pm)for(const b of pm)V.push([0,a/F,b*F],[a/F,b*F,0],[a*F,0,b/F]);return V;}
  for(const a of pm)for(const b of pm)V.push([0,a,b*F],[a,b*F,0],[a*F,0,b]);return V;   // 20
}
// las caras: planos por tres vértices que dejan todos los demás del mismo lado
function catCarasDe(V){
  const out=[],vistos=new Set(),eps=1e-4;
  for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)for(let k=j+1;k<V.length;k++){
    let n=v3x(v3r(V[j],V[i]),v3r(V[k],V[i]));if(v3n(n)<eps)continue;n=v3u(n);
    let d=v3d(n,V[i]),pos=0,neg=0;for(const p of V){const s=v3d(n,p)-d;if(s>eps)pos++;else if(s<-eps)neg++;}
    if(pos&&neg)continue;if(pos){n=n.map(x=>-x);d=-d;}if(d<0){n=n.map(x=>-x);d=-d;}
    const clave=n.map(x=>Math.round(x*400)).join()+'|'+Math.round(d*400);if(vistos.has(clave))continue;vistos.add(clave);
    out.push({n,idx:V.map((p,ix)=>Math.abs(v3d(n,p)-d)<eps?ix:-1).filter(x=>x>=0)});}
  return out;
}
const CAT_POLI={};
// un poliedro de n caras (en em, radio 1): por cara, su número, su base, el polígono, el radio inscrito, su transform y la orientación final que la pone de frente
function catPoli(n){
  if(CAT_POLI[n])return CAT_POLI[n];
  const V0=catVertices(n).map(v=>[v[0],-v[1],v[2]]),e=CAT_DRAD[n]/Math.max(...V0.map(v3n)),V=V0.map(v=>v.map(c=>c*e)),F=catCarasDe(V);
  const et=new Array(F.length).fill(0);let k=1;   // numeración: las caras opuestas suman n+1 cuando existen
  F.forEach((f,i)=>{if(et[i])return;et[i]=k++;const op=F.findIndex((g,j)=>!et[j]&&j!==i&&v3d(f.n,g.n)<-.98);if(op>=0&&n!==4)et[op]=n+1-et[i];});
  F.forEach((f,i)=>{if(!et[i])et[i]=k++;});
  if(new Set(et).size!==F.length||Math.max(...et)!==F.length)F.forEach((f,i)=>{et[i]=i+1;});
  const r4=x=>+x.toFixed(4);
  return CAT_POLI[n]=F.map((f,i)=>{
    const nn=f.n;let ab=v3r([0,1,0],nn.map(c=>c*nn[1]));if(v3n(ab)<.1)ab=v3r([0,0,1],nn.map(c=>c*nn[2]));ab=v3u(ab);const e1=v3u(v3x(ab,nn));
    const cen=[0,0,0];f.idx.forEach(ix=>{for(let q=0;q<3;q++)cen[q]+=V[ix][q]/f.idx.length;});
    const pts=f.idx.map(ix=>{const r=v3r(V[ix],cen);return [v3d(r,e1),v3d(r,ab)];}).sort((a,b)=>Math.atan2(a[1],a[0])-Math.atan2(b[1],b[0]));
    let inr=Infinity;for(let a=0;a<pts.length;a++){const p=pts[a],q=pts[(a+1)%pts.length];inr=Math.min(inr,Math.abs(p[0]*q[1]-p[1]*q[0])/Math.hypot(q[0]-p[0],q[1]-p[1]));}
    return {v:et[i],n:nn,e1,ab,inr,S:r4(Math.max(...pts.map(p=>Math.hypot(p[0],p[1])))+.03),pts:pts.map(p=>p.map(x=>(x*97).toFixed(1)).join(',')).join(' '),
      tr:`translate3d(${r4(cen[0])}em,${r4(cen[1])}em,${r4(cen[2])}em) matrix3d(${[...e1,0,...ab,0,...nn,0,0,0,0,1].map(r4).join(',')})`,
      fin:`matrix3d(${[e1[0],ab[0],nn[0],0,e1[1],ab[1],nn[1],0,e1[2],ab[2],nn[2],0,0,0,0,1].map(r4).join(',')})`};});
}
const CAT_IDENT='matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)',CAT_VUELTA='matrix3d(-1,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,1)';
/* Un dado 3D. x: {c:caras, t:lo que sale (texto), k:la cara que queda arriba (por defecto t), lab:'dec'|'uni' (los dos d10 del d100), col}.
   o: {i:orden de caída, quieto:sin resultado (en reposo, de canto), ligero:muchos dados (solo las caras que se ven y sin giro)}.
   La cara ganadora lleva .cat-gana; la animación la pone .cat-rodando en la bandeja (rx, rz y x0 al azar en cada dado). */
function catDado3D(x,o={}){
  const c=x.c,col=x.col||CAT_DCOL[c]||CAT_DCOL[0],t=x.t==null?'':String(x.t),num=(s,fs,y=0)=>`<text x="0" y="${y}" dy=".35em" font-size="${fs.toFixed(1)}" fill="#fff8e6">${esc(s)}</text>`;
  const azar=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),lado=Math.random()<.5?-1:1;
  let caras='',fin;
  if(c===2){   // la moneda: dos caras y un canto de 16 tramos; el 2 queda arriba dándole la vuelta
    const g=.09,seg=(2*Math.PI*.86/16+.01).toFixed(3),cara=(v,z,ry)=>`<div class="cat-d3c${!o.quieto&&String(v)===t?' cat-gana':''}" style="left:-.9em;top:-.9em;width:1.8em;height:1.8em;transform:translateZ(${z}em) rotateY(${ry}deg)"><svg viewBox="-90 -90 180 180" aria-hidden="true">`
      +`<circle r="86" fill="${col}" stroke="#f1deae" stroke-width="3"/><circle r="70" fill="none" stroke="#f1deae" stroke-width="2" opacity=".6"/>${num(String(v),78)}</svg></div>`;
    caras=cara(1,g,0)+cara(2,-g,180)+Array.from({length:16},(_,i)=>`<div class="cat-d3c cat-canto" style="left:-${g}em;top:-${(seg/2).toFixed(3)}em;width:${2*g}em;height:${seg}em;background:${col};transform:rotateZ(${i*22.5}deg) translateX(.86em) rotateY(90deg)"></div>`).join('');
    fin=o.quieto?'rotateX(-55deg) rotateY(25deg)':t==='2'?CAT_VUELTA:CAT_IDENT;}
  else{
    const gen=!CAT_DRAD[c],P=catPoli(gen?6:c),k=x.k??x.t,win=o.quieto?null:gen?P.find(f=>f.v===1):P.find(f=>f.v===+k)||P[0];
    fin=win?win.fin:'rotateX(-35deg) rotateY(38deg)';
    const L=win?[0,1,2].map(q=>win.e1[q]*CAT_LUZ[0]+win.ab[q]*CAT_LUZ[1]+win.n[q]*CAT_LUZ[2]):[-.5,-.6,.6];
    const lab=v=>x.lab==='dec'?String(v%10*10).padStart(2,'0'):x.lab==='uni'?String(v%10):String(v)+(c>=10&&(v===6||v===9)?'.':'');   // el punto que distingue el 6 del 9, desde el d10
    caras=P.filter(f=>!o.ligero||!win||v3d(f.n,win.n)>-.25).map(f=>{
      const sh=Math.max(0,.44*(1-Math.max(0,v3d(f.n,L)))-.1),s=lab(f.v),gana=f===win;
      const txt=gen?(gana?num(t,Math.min(f.inr*100*(t.length>2?.9:t.length>1?1.2:1.45),62),-8)+`<text class="cat-dl" x="0" y="${(f.inr*62).toFixed(1)}" font-size="22" fill="#f1deae">d${c}</text>`:'')
        :num(s,Math.min(f.inr*100*(s.replace('.','').length>1?1.3:1.55),62));
      return `<div class="cat-d3c${gana?' cat-gana':''}" style="left:-${f.S}em;top:-${f.S}em;width:${2*f.S}em;height:${2*f.S}em;transform:${f.tr}"><svg viewBox="${-f.S*100} ${-f.S*100} ${f.S*200} ${f.S*200}" aria-hidden="true">`
        +(gen?`<rect x="-46" y="-46" width="92" height="92" rx="14" fill="${col}" stroke="#f1deae" stroke-width="3"/>`:`<polygon points="${f.pts}" fill="${col}" stroke="#f1deae" stroke-width="3" stroke-linejoin="round"/>`)
        +(sh>.01?(gen?`<rect x="-46" y="-46" width="92" height="92" rx="14"`:`<polygon points="${f.pts}"`)+` fill="#000" fill-opacity="${sh.toFixed(2)}"/>`:'')+txt+'</svg></div>';}).join('');}
  return `<div class="cat-dado cat-d${c}" aria-hidden="true" style="--i:${o.i||0};--fin:${fin};--rx:${lado*azar(300,540)}deg;--rz:${lado*azar(240,480)}deg;--x0:${-lado*azar(14,24)/10}em">`
    +`<span class="cat-d3s"></span><div class="cat-d3p"><div class="cat-d3i"><div class="cat-d3d">${caras}</div></div></div></div>`;
}
// d100 como dos d10: decenas (00-90) y unidades (0-9); 100 es «00» y «0» (en el d10, la cara 10 lleva el 0)
const catD100=n=>{const d=Math.floor(n%100/10),u=n%10;return [{c:10,t:String(d*10).padStart(2,'0'),k:d||10,lab:'dec',col:'#1d4a75'},{c:10,t:String(u),k:u||10,lab:'uni',col:'#2f5a3a'}];};
// los dados rápidos: la última configuración (caras, cantidad, modificador y si el d100 son dos d10) sobrevive a los repintados
const CAT_CARAS=[2,4,6,8,10,12,20,100],CAT_DMAX=20;
let catDadosCfg={c:20,n:1,m:0,dos:true};
const catExpr=(c,n,m)=>(n>1?n:'')+'d'+c+(m?sgn(m):'');
// la bandeja de los dados rápidos con la última tirada (catDado.dados: [{c:caras,t:número,col}]) y, para una tabla, la fila en una etiqueta de papel
function catBandeja(){
  const r=catDado;let ds,et='Bandeja de dados vacía: elige qué tirar',quieto=false;
  if(r&&r.dados){ds=r.dados;et=`Bandeja de dados: ${r.que}, `+(r.fila?`sale ${r.n}. ${r.fila}`:`total ${r.v}`);}
  else{ds=[{c:20},{c:10}];quieto=true;}
  const k=ds.length,dw=k<=4?24:k<=6?19:k<=10?15:k<=20?11.5:9,ligero=k>12;   // con tres o más, cuanto más dados, más pequeños (el total siempre está en la línea de la tirada); con más de 12, dados ligeros
  return `<div class="cat-obj cat-o-dados${k===2?' cat-dos':k>2?' cat-muchos':''}${ligero?' cat-ligero':''}" role="img" aria-label="${esc(et)}"${k>2?` style="--cat-dw:${dw}cqi"`:''}><span class="cat-sombra"></span><div class="cat-band"><div class="cat-fieltro${quieto?' cat-quieto':''}">`
    +ds.map((x,i)=>catDado3D(x,{i,quieto,ligero})).join('')+(r&&r.fila?`<p class="cat-etq">${esc(r.fila)}</p>`:'')+'</div></div></div>';
}
/* el tamaño de los dados de la bandeja según cuántos caen y el sitio del fieltro: se prueba cada número de columnas y se queda el mayor tamaño
   que cabe (las cajas se solapan un 6 %, ver el CSS); uno solo deja aire alrededor (72 % del lado corto) y dos, algo menos (80 %). Con la
   etiqueta de la tabla, su fila se descuenta. Sin medir (antes de pintar), el tamaño en cqi de siempre */
function catDadosMide(){
  const o=document.querySelector('#cat-der .cat-o-dados'),f=o&&o.querySelector('.cat-fieltro');if(!f||!f.getClientRects().length)return;
  const k=f.querySelectorAll('.cat-dado').length;if(!k)return;
  const cs=getComputedStyle(f),et=f.querySelector('.cat-etq');
  const W=f.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0);
  let H=f.clientHeight-(parseFloat(cs.paddingTop)||0)-(parseFloat(cs.paddingBottom)||0);
  if(et)H-=et.offsetHeight+(parseFloat(getComputedStyle(et).marginTop)||0)+(parseFloat(getComputedStyle(et).marginBottom)||0)+4;
  if(W<=0||H<=0)return;
  let s=0;const sol=.06;
  for(let c=1;c<=k;c++){const r=Math.ceil(k/c);s=Math.max(s,Math.min(W/(c-(c-1)*sol),H/(r-(r-1)*sol)));}
  s*=k===1?.72:k===2?.8:1;
  if(k===1)s=Math.min(s,.72*Math.min(W,H));
  const v=Math.floor(s)+'px';
  if(o.style.getPropertyValue('--cat-dpx')!==v)o.style.setProperty('--cat-dpx',v);
  o.classList.add('cat-medido');
}
function catObjeto(l){
  const i=s=>`<i class="${s}"></i>`;
  switch(l.obj){
    case 'pantalla':return `<div class="cat-obj cat-o-pantalla" role="img" aria-label="Pantalla del máster de tres paneles"><span class="cat-sombra"></span><div class="cat-panel cat-p1 cat-cueroobj"><div class="cat-hoja"></div></div><div class="cat-panel cat-p2 cat-cueroobj"><div class="cat-hoja"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l8.5 5v9L12 21.5l-8.5-5v-9zM12 2.5L7 11h10zM7 11l-3.5 5.5M17 11l3.5 5.5M7 11l5 10.5L17 11"/></svg></div></div><div class="cat-panel cat-p3 cat-cueroobj"><div class="cat-hoja"></div></div>${i('cat-bisagra cat-b1')+i('cat-bisagra cat-b2')+i('cat-bisagra cat-b3')+i('cat-bisagra cat-b4')}</div>`;
    case 'combate':{   // tablilla de iniciativa: cuatro fichas de turno en orden (la primera, la del turno, con la cinta roja) y dos espadas cruzadas
      const fila=(y,c,n,w)=>`<circle cx="118" cy="${y}" r="15" fill="${c}" stroke="#f6ecd2" stroke-width="3"/><text x="118" y="${y+5}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#fff">${n}</text>`
        +`<rect x="144" y="${y-7}" width="${w}" height="6" rx="3" fill="#5a3a20" opacity=".75"/><rect x="144" y="${y+4}" width="${Math.round(w*.55)}" height="4" rx="2" fill="#5a3a20" opacity=".4"/>`;
      const espada=r=>`<g transform="translate(318 150) rotate(${r})"><path d="M0-112l8 15v112H-8V-97z" fill="url(#catAcero)" stroke="#3a3a40" stroke-width="1.5"/><path d="M0-104V12" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>`
        +`<rect x="-28" y="15" width="56" height="9" rx="4" fill="#c9a54e" stroke="#6b5630" stroke-width="1.5"/><rect x="-5" y="24" width="10" height="34" rx="3" fill="#3a2416"/><circle cy="64" r="8" fill="#d4b06a" stroke="#6b5630" stroke-width="1.5"/></g>`;
      return `<div class="cat-obj cat-o-combate" role="img" aria-label="Mapa táctico: tablilla de iniciativa, de cuero azul y latón, con las fichas de turno en orden y dos espadas cruzadas"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true"><defs><linearGradient id="catMadera" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a4f8c"/><stop offset="1" stop-color="#0e1f40"/></linearGradient>`
        +`<linearGradient id="catAcero" x1="0" x2="1"><stop offset="0" stop-color="#8d929c"/><stop offset=".5" stop-color="#e8ebf0"/><stop offset="1" stop-color="#7a7f89"/></linearGradient></defs>`
        +`<rect x="66" y="34" width="218" height="236" rx="12" fill="url(#catMadera)" stroke="#07122a" stroke-width="2"/><rect x="74" y="42" width="202" height="220" rx="8" fill="none" stroke="#e2c88c" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="5 4"/>`
        +`<rect x="88" y="74" width="174" height="174" rx="4" fill="#eadcb8"/><rect x="128" y="50" width="94" height="16" rx="4" fill="#c9a54e" stroke="#6b5630" stroke-width="1.5"/>`
        +`<path d="M84 96h14l-5 8 5 8H84z" fill="#a82626"/>`+fila(104,'#2f6b9a',18,96)+fila(146,'#a82626',15,80)+fila(188,'#6a3d78',12,104)+fila(230,'#a82626',7,70)
        +espada(-38)+espada(38)+`</svg></div>`;}
    case 'mapas':   // «Mapas»: una caja de cuero con mapas enrollados y uno abierto con sus paredes, su puerta y su luz
      return `<div class="cat-obj cat-o-generador" role="img" aria-label="Mapas: varios mapas enrollados y uno abierto con sus paredes, una puerta y una antorcha"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true">${[[40,-7],[66,3],[92,-3]].map(([y,r])=>`<g transform="translate(200 ${y}) rotate(${r})"><rect x="-140" y="-13" width="280" height="26" rx="13" fill="#d8c393" stroke="#8a7040" stroke-width="2"/><rect x="-12" y="-14" width="24" height="28" fill="#a82626"/><circle cx="-140" cy="0" r="11" fill="#b89d63" stroke="#8a7040" stroke-width="2"/></g>`).join('')}`
        +`<path d="M66 104h268l6 166H60z" fill="#eadcb8" stroke="#8a7040" stroke-width="2"/><circle cx="146" cy="186" r="52" fill="#f2b63c" opacity=".35"/><circle cx="146" cy="186" r="28" fill="#f2b63c" opacity=".45"/>`
        +`<path d="M98 132h112v32M210 206v36H98V132M210 148h92v78h-92" fill="none" stroke="#3b2a1a" stroke-width="8" stroke-linecap="square"/><path d="M210 166l30 26" stroke="#8a5a2a" stroke-width="7"/><path d="M146 172c8 10 8 22 0 26-8-4-8-16 0-26z" fill="#a82626"/></svg></div>`;
    case 'puzles':{   // Puzles: un disco de piedra con anillos de runas y una losa encendida
      const ru=(i,r,h)=>`<path d="${Puzles.trazo('#'+i)}" transform="rotate(${i*45}) translate(0 ${-r}) scale(${h/100}) translate(-30 -50)"/>`;
      return `<div class="cat-obj cat-o-generador" role="img" aria-label="Puzles: un disco de piedra con anillos de runas y una losa que brilla"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true"><g transform="translate(170 146)"><circle r="122" fill="#6d757b" stroke="#2f363b" stroke-width="5"/><circle r="84" fill="#596167" stroke="#2f363b" stroke-width="4"/><circle r="44" fill="#23282c" stroke="#2f363b" stroke-width="4"/><g fill="none" stroke="#15110d" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${[0,1,2,3,4,5,6,7].map(i=>ru(i,103,28)).join('')}<g transform="rotate(20)">${[8,9,10,11,12,13,14,15].map(i=>ru(i,64,26)).join('')}</g></g><path d="${Puzles.trazo('*0')}" transform="scale(.52) translate(-30 -50)" fill="none" stroke="#8fe3ff" stroke-width="7" stroke-linecap="round"/><path d="M-13-134H13L0-112z" fill="#c9a54e"/></g>`
        +`<g transform="translate(312 214) rotate(9)"><path d="M-34-52H34L46-40V40L34 52H-34L-46 40V-40z" fill="#8fe3ff"/><path d="M-30-45H30L39-36V36L30 45H-30L-39 36V-36z" fill="#23282c"/><g fill="none" stroke="#8fe3ff" stroke-linecap="round" stroke-linejoin="round" transform="scale(.6) translate(-30 -50)"><path d="${Puzles.trazo('#23')}" stroke-width="20" opacity=".3"/><path d="${Puzles.trazo('#23')}" stroke-width="8"/></g></g></svg></div>`;}
    case 'minijuegos':   // Minijuegos: una jarra con espuma, dos naipes y dos dados
      return `<div class="cat-obj cat-o-generador" role="img" aria-label="Minijuegos: una jarra de cerveza, dos naipes y dos dados"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true">${[[250,-6,'#a82626','M0-26C16-6 26 2 14 14 8 20 2 16 0 10-2 16-8 20-14 14-26 2-16-6 0-26zM0 8l6 20H-6z'],[306,14,'#3b2a1a','M0-28L20 0 0 28-20 0z']].map(([x,r,c,d])=>`<g transform="translate(${x} 128) rotate(${r})"><rect x="-46" y="-68" width="92" height="136" rx="8" fill="#eadcb8" stroke="#8a7040" stroke-width="2"/><rect x="-38" y="-60" width="76" height="120" rx="4" fill="none" stroke="#8a7040" stroke-opacity=".6"/><path d="${d}" fill="${c}"/></g>`).join('')}`
        +`<path d="M176 128h26a22 22 0 0 1 22 22v44a22 22 0 0 1-22 22h-26" fill="none" stroke="#6b5420" stroke-width="13"/><path d="M72 92h108l-7 164H79z" fill="#8a5a2a" stroke="#3b2a1a" stroke-width="3"/><path d="M99 94l3 160M126 94v160M153 94l-3 160" stroke="#3b2a1a" stroke-opacity=".5" stroke-width="2"/><path d="M73 122h106M78 226h96" stroke="#c9a54e" stroke-width="10"/><path d="M64 96c-8-22 14-32 26-24 6-20 34-20 42-4 14-14 38-6 36 10 18 0 20 24 6 26-8 10-20 4-24-2-8 10-24 10-32 0-8 10-22 8-26 0-10 6-24 4-28-6z" fill="#fff6df" stroke="#d8c393" stroke-width="2"/>`
        +`${[[232,240,-10,[[0,0],[-11,-11],[11,11]]],[292,246,13,[[-11,-11],[11,-11],[-11,11],[11,11]]]].map(([x,y,r,p])=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-23" y="-23" width="46" height="46" rx="8" fill="#a82626" stroke="#5a1010" stroke-width="2"/>${p.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="4.5" fill="#fff1d6"/>`).join('')}</g>`).join('')}</svg></div>`;
    case 'generador-pnj':{   // Generador de PNJ: tres retratos en sus cartas, con un dado delante
      const carta=(x,y,r,c,pelo)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-56" y="-84" width="112" height="168" rx="7" fill="#eadcb8" stroke="#8a7040" stroke-width="2"/><rect x="-46" y="-74" width="92" height="104" rx="3" fill="${c}"/><path d="M-36 30c2-32 18-40 36-40s34 8 36 40z" fill="#3b2a1a"/><circle cy="-32" r="21" fill="#d9ab82"/><path d="${pelo}" fill="#3b2a1a"/><path d="M-34 48h68M-24 62h48" stroke="#8a7040" stroke-width="4" stroke-linecap="round"/></g>`;
      return `<div class="cat-obj cat-o-generador" role="img" aria-label="Generador de PNJ: tres cartas con retratos y un dado de veinte caras"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true">${carta(108,142,-11,'#4d6b5a','M-22-30c-2-34 46-34 44 0-10-14-32-16-44 0z')+carta(292,142,11,'#6b4a6a','M-23-28c-4-38 50-38 46 0l3 28h-9l-3-30c-8-8-20-8-28 0l-3 30h-9z')+carta(200,128,0,'#7a4a2a','M-22-34c4-28 40-28 44 0zM-16-20c4 22 28 22 32 0-8 6-24 6-32 0z')}`
        +`<g transform="translate(200 236)"><path d="M0-42L37-21V21L0 42-37 21V-21z" fill="#a82626" stroke="#5a1010" stroke-width="3" stroke-linejoin="round"/><path d="M0-42L-22 14H22zM-37-21L-22 14 0 42 22 14 37-21M-37 21L-22 14M37 21L22 14" fill="none" stroke="#f0c9a0" stroke-opacity=".7" stroke-width="2" stroke-linejoin="round"/><text y="8" text-anchor="middle" font-family="Georgia,serif" font-size="17" font-weight="700" fill="#fff1d6">20</text></g></svg></div>`;}
    case 'generador':{   // Generador de mapas: una hoja de pergamino con cuadrícula, una mazmorra a tinta, la rosa de los vientos y un compás de latón
      const sala=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f6ecd2" stroke="#3b2a1a" stroke-width="3"/>`;
      let rej='';for(let k=1;k<12;k++)rej+=`M${84+k*19} 46v208M84 ${46+k*17.3}h228`;
      return `<div class="cat-obj cat-o-generador" role="img" aria-label="Generador de mapas: hoja de pergamino con cuadrícula, una mazmorra dibujada a tinta, la rosa de los vientos y un compás de latón"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true"><path d="M78 40h236l-4 220H82z" fill="#eadcb8" stroke="#8a7040" stroke-width="2"/><path d="${rej}" stroke="#8a7040" stroke-opacity=".35" stroke-width="1"/>`
        +`<path d="M122 96h38M141 96v62M141 158h76M217 130v28M236 96h38M255 96v34M236 130h38" stroke="#3b2a1a" stroke-width="9" stroke-linecap="square" fill="none"/>`
        +sala(103,70,38,38)+sala(198,70,57,38)+sala(179,158,76,56)+sala(103,175,57,40)
        +`<path d="M160 195h19" stroke="#3b2a1a" stroke-width="9"/><circle cx="198" cy="186" r="5" fill="#3b2a1a"/><circle cx="236" cy="186" r="5" fill="#3b2a1a"/>`
        +`<g transform="translate(286 226)"><circle r="22" fill="#f6ecd2" stroke="#3b2a1a" stroke-width="2"/><path d="M0-20L5 0 0 20-5 0z" fill="#3b2a1a"/><path d="M0-20L5 0H-5z" fill="#a82626"/><path d="M-20 0L0-5 20 0 0 5z" fill="#3b2a1a" opacity=".55"/></g>`
        +`<g transform="translate(330 70) rotate(24)"><path d="M0 0L-16 120M0 0L16 120" stroke="#8d929c" stroke-width="6" stroke-linecap="round"/><path d="M-16 120l-3 14M16 120l2 12" stroke="#3a3a40" stroke-width="3"/><circle r="11" fill="#c9a54e" stroke="#6b5630" stroke-width="2"/><circle r="4" fill="#6b5630"/></g>`
        +`</svg></div>`;}
    case 'dados':return catBandeja();
    case 'cartas':{   // cambios de jugadores: tres cartas dobladas en abanico; con propuestas, el lacre rojo dice cuántas
      const carta=(x,y,r,c)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-92" y="-62" width="184" height="124" rx="5" fill="${c}" stroke="#8a7040" stroke-width="1.5"/>`
        +`<path d="M-92-62L0 6 92-62" fill="none" stroke="#8a7040" stroke-width="1.5" stroke-opacity=".7"/><path d="M-70 30h90M-70 44h120" stroke="#5a3a20" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/></g>`;
      return `<div class="cat-obj cat-o-cartas" role="img" aria-label="${l.num?`Cartas de los jugadores con un lacre que marca ${l.num} por aprobar`:'Cartas de los jugadores, sin nada por aprobar'}"><span class="cat-sombra"></span>`
        +`<svg viewBox="0 0 400 300" aria-hidden="true">${carta(170,128,-12,'#e3d2aa')+carta(222,140,8,'#efe2c2')+carta(200,176,-2,'#f6ecd2')}`
        +(l.num?`<circle cx="200" cy="182" r="30" fill="#8e1f1f" stroke="#5e1010" stroke-width="3"/><circle cx="200" cy="182" r="22" fill="none" stroke="#d34a3a" stroke-width="2" stroke-dasharray="4 3"/>`
          +`<text x="200" y="${l.num>9?191:193}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${l.num>9?24:30}" fill="#fff">${l.num>99?'99+':l.num}</text>`
          :`<path d="M182 182l12 12 24-26" fill="none" stroke="#2f6b3a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`)
        +`</svg></div>`;}
    case 'modulos':return `<div class="cat-obj cat-o-modulos" role="img" aria-label="Tres cuadernillos de módulos en abanico"><span class="cat-sombra"></span>${i('cat-cuad cat-q1')+i('cat-cuad cat-q2')+i('cat-cuad cat-q3')}</div>`;
    case 'revision':return `<div class="cat-obj cat-o-revision" role="img" aria-label="Pila de hojas con un lacre que marca ${l.num} pendientes"><span class="cat-sombra"></span>${i('cat-hoja-r cat-r1')+i('cat-hoja-r cat-r2')+i('cat-hoja-r cat-r3')}<span class="cat-lacre">${l.num}</span></div>`;
    case 'prefs':return `<div class="cat-obj cat-o-prefs" role="img" aria-label="${l.id==='efectos'?'Placa de latón con tres diales: los efectos':'Placa de latón con tres diales'}"><span class="cat-sombra"></span><div class="cat-placa-p">${i('cat-dial cat-d1')+i('cat-dial cat-d2')+i('cat-dial cat-d3')}</div></div>`;
    case 'cofre':return `<div class="cat-obj cat-o-cofre" role="img" aria-label="Cofre con cerradura de latón"><span class="cat-sombra"></span>${i('cat-tapa')+i('cat-caja')+i('cat-borde')+i('cat-cerradura')}</div>`;
    case 'perg':return `<div class="cat-obj cat-o-perg" role="img" aria-label="${l.id==='historial'?'Pergamino del historial de tiradas':'Pergamino de novedades'}"><span class="cat-sombra"></span>${i('cat-rollo cat-ra')+i('cat-tela-p')+i('cat-rollo cat-rb')}${l.ver?`<span class="cat-nuevo noi18n">${esc(l.ver)}</span>`:''}</div>`;
  }
  return '';
}
// los botones de la página derecha: «Abrir» es el mismo destino que el renglón (la pantalla, con su clase de B2; los dados, el menú de B2)
function catAccHTML(l){
  if(l.dados){   // los dados de siempre (tiran al momento con la cantidad y el modificador elegidos), cualquier dN de 2 a 100 con «Tirar», la tabla al azar y el menú de B2
    let tablas=[];try{tablas=grDadosTablas();}catch{}
    const r=catDado,k=catDadosCfg;
    return `<p class="cat-tirada${r&&r.v.length>28?' cat-tlarga':''}" aria-live="polite">${r?`<span class="noi18n">${esc(r.v)}</span><small>${esc(r.que)}</small>`:'<small>Elige qué tirar</small>'}</p>`
      +`<div class="cat-dsel"><div class="cat-dcaras" role="group" aria-label="Tirar con un dado de">`
      +CAT_CARAS.map(c=>`<button type="button" class="cat-btn cat-fino cat-dbtn" data-cat-tirar="d${c}" aria-pressed="${k.c===c}" aria-label="Tirar ${catExpr(c,k.n,k.m)}">d${c}</button>`).join('')+'</div>'
      +`<div class="cat-dcampos"><label class="cat-dcampo"><span>Cantidad <small>(máx. ${CAT_DMAX})</small></span><input id="cat-dn" type="number" inputmode="numeric" min="1" max="${CAT_DMAX}" step="1" value="${k.n}"></label>`
      +`<label class="cat-dcampo"><span>Caras <small>(2–100)</small></span><span class="cat-dpre">d<input id="cat-dc" type="number" inputmode="numeric" min="2" max="100" step="1" value="${k.c}"></span></label>`
      +`<label class="cat-dcampo"><span>Modificador <small>(±99)</small></span><input id="cat-dm" type="number" inputmode="numeric" min="-99" max="99" step="1" value="${k.m}"></label>`
      +`<label class="cat-dchk"${k.c===100?'':' hidden'}><input type="checkbox" id="cat-d100"${k.dos?' checked':''}>El d100 con dos d10</label></div>`
      +`<p class="cat-derr" id="cat-derr" role="alert"></p></div>`
      +`<div class="cat-acc" role="group" aria-label="Tirar"><button type="button" class="cat-btn cat-abrir" data-cat-tirar="libre">${catEm('dado')}<span class="cat-dexpr">Tirar ${catExpr(k.c,k.n,k.m)}</span></button>`
      +`<button type="button" class="cat-btn cat-fino" data-cat-tirar="tabla"${tablas.length?'':' disabled title="Aún no hay tablas aleatorias"'}>Tabla al azar</button>`
      +`<div class="cat-dados-w"><button type="button" class="cat-btn cat-fino" data-grobj="dados" aria-haspopup="menu" aria-expanded="false" aria-label="Más tiradas: elegir la tabla">Más tiradas</button></div></div>`;
  }
  const tag=l.el&&l.el.href?'a':'button',et=l.abrir==='Abrir'?'Abrir '+l.t:l.abrir;
  return `<div class="cat-acc"><${tag} class="cat-btn cat-abrir${l.pantalla?' cat-pantalla':''}" ${catAtrs(l.el)} aria-label="${esc(et)}">${catEm(l.hueco||l.obj?l.em:'libro')}${esc(l.abrir)}</${tag}>`
    +(l.acc||[]).map(a=>a.href?`<a class="cat-btn cat-fino" href="${esc(a.href)}">${esc(a.t)}</a>`:`<button type="button" class="cat-btn cat-fino" data-act="${esc(a.act)}"${a.attrs||''}>${esc(a.t)}</button>`).join('')+'</div>';
}
function catDerHTML(l){
  if(!l)return '';
  return `<div class="cat-volver"><button type="button" class="cat-btn cat-fino" aria-label="Volver al índice">‹ Índice</button></div><div class="cat-frente"><div class="cat-zona">${l.obj?catObjeto(l):catPortada(l)}</div><div class="cat-ficha"><p class="cat-rot">${esc(l.rot)}</p>`
    +(l.obj?`<h2 class="cat-sr">${esc(l.t)}</h2>`:'')+`<p class="cat-desc${l.dados?' cat-sr':''}">${esc(l.desc)}</p>`   // los dados: el selector ya dice qué se puede tirar (la descripción queda para el lector de pantalla y deja sitio a la bandeja)
    +(l.n?`<dl class="cat-datos"><div><dt>Recuento</dt><dd>${esc(l.n)}</dd></div></dl>`:'')+catAccHTML(l)+'</div></div>';
}
// búsqueda sin tildes ni mayúsculas, por título, subtítulo y dato del renglón
const catNorm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const catCoincide=(l,q)=>!q||catNorm(l.t+' '+(l.sub||'')+' '+(l.d??'')).includes(catNorm(q));
// la lista de una cinta en el orden elegido: «Uso» es el orden natural (no hay historial de uso); «A–Z», los libros por título y los huecos al final
function catLista(L,sec){
  const ls=L.filter(l=>l.s===sec);
  if(catOrden!=='az'||sec==='mesa')return ls;
  return ls.filter(l=>!l.hueco).sort((a,b)=>a.t.localeCompare(b.t,'es')).concat(ls.filter(l=>l.hueco));
}
function catIzqHTML(L,jug,sel){
  const q=catQ.trim(),sec=CAT_SECC.find(s=>s.id===catSec),ls=catLista(L,catSec),F=ls.filter(l=>catCoincide(l,q)),libros=ls.filter(l=>!l.hueco).length;
  const resumen=q?`${F.length} de ${ls.length} con «${q}»`:catSec==='mesa'?`${libros} ${libros===1?'objeto':'objetos'} sobre la mesa`:`${libros} ${libros===1?'libro':'libros'}${catSec==='comp'?' · por capítulos':''}`;
  let cuerpo='';
  if(catSec==='comp')CAT_GRUPOS.forEach(([g,nom],i)=>{const G=F.filter(l=>l.g===g);if(G.length)cuerpo+=`<h3 class="cat-capitulo">Cap. ${CAT_ROMANOS[i]}<span>${esc(nom)}</span></h3><ul class="cat-indice">${G.map(l=>catRenglon(l,sel,false,jug)).join('')}</ul>`;});
  // tanda 4: la mesa, por los grupos del libro Mesa del máster con su rótulo (sin búsqueda; buscando, la lista seguida)
  else if(catSec==='mesa'&&!q)CAT_MESA_GRUPOS.forEach(([g,nom])=>{const G=F.filter(l=>l.mg===g);if(G.length)cuerpo+=`<h3 class="cat-capitulo">${esc(nom)}</h3><ul class="cat-indice">${G.map(l=>catRenglon(l,sel,false,jug)).join('')}</ul>`;});
  else if(F.length)cuerpo=`<ul class="cat-indice">${F.map(l=>catRenglon(l,sel,false,jug)).join('')}</ul>`;
  if(!F.length&&q)cuerpo='<p class="cat-vacio">Ningún libro de esta sección se llama así.</p>';
  if(!q&&catSec==='camp'&&!ls.some(l=>!l.hueco))cuerpo+=`<p class="cat-vacio">${jug?'Cuando entres en una campaña, su libro aparecerá aquí.':'El catálogo está en blanco. Cuando crees tu primera campaña, su libro aparecerá aquí.'}</p>`;
  if(!q&&catSec==='pj'&&!ls.some(l=>!l.hueco))cuerpo+='<p class="cat-vacio">Aún no hay personajes. Cada uno que crees tendrá aquí su libro, con su clase y su nivel en el renglón.</p>';
  // al margen: atajos a lo de las otras cintas (el último libro del compendio abierto, la campaña activa, el primer personaje, el combate en curso)
  if(!q&&catSec!=='comp'){let ult='';try{ult=Store.get('cm-last')||'';}catch{}
    const R=['comp:'+ult,'camp:'+Store.campaigns.active(),(L.find(l=>l.s==='pj'&&!l.hueco)||{}).id,combateEnCurso().n?'pantalla':''].map(i=>catPorId[i]).filter(l=>l&&l.s!==catSec).slice(0,3);
    if(R.length)cuerpo+=`<h3 class="cat-capitulo">Al margen<span>a mano</span></h3><ul class="cat-indice cat-recientes">${R.map(l=>catRenglon(l,null,true,jug)).join('')}</ul>`;}
  // con búsqueda: lo que coincide en las otras cintas
  let pie='';
  if(q){const otros=CAT_SECC.filter(s=>s.id!==catSec).map(s=>[s,L.filter(l=>l.s===s.id&&catCoincide(l,q)).length]).filter(([,n])=>n);
    if(otros.length)pie=`<div class="cat-pie-busq"><span>También en:</span>${otros.map(([s,n])=>`<button type="button" data-cat-ir-sec="${s.id}">${esc(catNombreSec(s,jug))} (${n})</button>`).join('')}</div>`;}
  const orden=catSec==='mesa'?'':`<div class="cat-orden" role="group" aria-label="Orden del índice"><button type="button" data-cat-orden="uso" aria-pressed="${catOrden!=='az'}">Uso</button><button type="button" data-cat-orden="az" aria-pressed="${catOrden==='az'}">A–Z</button></div>`;
  return catHoyHTML(jug)+catNoModsHTML(jug)+`<div class="cat-indcab"><div><h2 id="cat-ind-tit">${esc(catNombreSec(sec,jug))}</h2><p>${esc(resumen)}</p></div>${orden}</div><div class="cat-cuerpo" id="cat-cuerpo">${cuerpo}</div>${pie}`;
}
function grEstanteriaHTML(){
  const jug=esJug(),L=catLibros();   // B6: lo del jugador sin personaje unido ya viene filtrado de catLibros
  _set_catL(L);_set_catPorId(Object.fromEntries(L.map(l=>[l.id,l])));
  if(!CAT_SECC.some(s=>s.id===catSec))_set_catSec('camp');
  for(const s of CAT_SECC)catVis[s.id]=catElegido(s.id,L,jug);
  const sel=catVis[catSec],l=catPorId[sel];
  const cintas=CAT_SECC.map(s=>{const on=s.id===catSec,nom=catNombreSec(s,jug);
    return `<button type="button" class="cat-cinta lgu" role="tab" id="cat-cinta-${s.id}" data-cat-sec="${s.id}" aria-label="${esc(nom)}" aria-selected="${on}" aria-controls="cat-pag-izq" tabindex="${on?0:-1}" style="--cat-tela:${s.tela}">`
      +`<span class="cat-tela">${catEm(s.ico)}<b><span class="cat-largo">${esc(nom)}</span>${s.corto?`<span class="cat-corto" aria-hidden="true">${esc(jug?nom:s.corto)}</span>`:''}</b></span></button>`;}).join('');
  return `<div class="cat-libro" data-cat-sec="${catSec}"><div class="cat-cintas lgus" role="tablist" aria-label="Secciones del catálogo" aria-orientation="vertical">${cintas}</div>`
    +'<div class="cat-cuero" aria-hidden="true"><i class="cat-cantonera cat-c1"></i><i class="cat-cantonera cat-c2"></i><i class="cat-cantonera cat-c3"></i><i class="cat-cantonera cat-c4"></i></div>'
    +'<div class="cat-lomo-grab" aria-hidden="true"><span>Catálogo de la biblioteca</span></div>'
    +`<div class="cat-pliego" data-cat-vista="${catVista==='libro'?'libro':'indice'}">`
    +`<div class="cat-buscador" role="search">${ic('search')}<label class="cat-sr" for="cat-q">Buscar un libro en el catálogo</label>`
    +`<input id="cat-q" type="search" placeholder="Buscar un libro…" autocomplete="off" spellcheck="false" value="${esc(catQ)}" aria-controls="cat-izq"><kbd aria-hidden="true">/</kbd></div>`
    +`<section class="cat-pagina cat-izq" id="cat-pag-izq" role="tabpanel" aria-labelledby="cat-ind-tit"><div class="cat-int" id="cat-izq">${catIzqHTML(L,jug,sel)}</div></section>`
    +`<div class="cat-canal" aria-hidden="true"></div><section class="cat-pagina cat-der" id="cat-pag-der" aria-label="${esc('Libro elegido'+(l?': '+l.t:''))}"><div class="cat-int" id="cat-der">${catDerHTML(l)}</div><span class="cat-esquina" aria-hidden="true"></span></section></div></div>`;
}
// elegir un renglón: solo cambia la marca del índice y la página derecha (sin repintar el índice ni perder el foco)
function catElige(id,anima){
  const l=catPorId[id];if(!l||catVis[l.s]===id)return;
  catSel[l.s]=id;catVis[l.s]=id;_set_catDado(null);
  if(l.s!==catSec)return;
  const g=$('#gr-estanteria');if(!g)return;
  g.querySelectorAll('.cat-renglon[data-cat-id]').forEach(r=>{if(r.dataset.catId===id)r.setAttribute('aria-current','true');else r.removeAttribute('aria-current');});
  const der=$('#cat-der');
  if(der){der.innerHTML=catDerHTML(l);$('#cat-pag-der')?.setAttribute('aria-label','Libro elegido: '+l.t);if(anima&&grMovOn())der.querySelector('.cat-zona')?.classList.add('cat-cambia');catAjusta();catDadosMide();}
  _set_grEstUlt(grEstanteriaHTML());   // lo pintado ya es lo que daría el HTML: el próximo repintado sin cambios no toca nada
}
function catCambiaSec(sec,foco){
  if(!CAT_SECC.some(s=>s.id===sec))return;
  const otra=sec!==catSec;_set_catSec(sec);if(otra)_set_catVista('indice');grEstanteria();catSelVisible();
  if(otra&&grMovOn())$('#cat-der .cat-zona')?.classList.add('cat-cambia');
  if(foco)$('#cat-cinta-'+sec)?.focus();
}
// con la búsqueda, si el libro elegido no queda en el índice, la página derecha pasa al primero que queda (como el prototipo)
function catSelVisible(){
  const R=[...document.querySelectorAll('#cat-izq .cat-renglon[data-cat-id]')];
  if(R.length&&!R.some(r=>r.hasAttribute('aria-current'))){catElige(R[0].dataset.catId,false);return true;}
  return false;
}
// repinta solo el índice (al buscar y al cambiar el orden): la placa de búsqueda no se toca, así que no pierde el foco ni el cursor
function catPintaIzq(){
  const izq=$('#cat-izq');if(!izq)return;
  izq.innerHTML=catIzqHTML(catL,esJug(),catVis[catSec]);
  if(!catSelVisible())_set_grEstUlt(grEstanteriaHTML());
}
function catBusca(v){_set_catQ(String(v??''));catPintaIzq();}
// la vista del móvil (< 900 px): el índice o la página del libro elegido
function catVer(v){
  _set_catVista(v==='libro'?'libro':'indice');
  const p=$('#gr-estanteria .cat-pliego');if(p)p.dataset.catVista=catVista;
  _set_grEstUlt(grEstanteriaHTML());catAjusta();
}
// los dados de la página derecha: de 1 a 20 dados de 2 a 100 caras, cada uno con roll(), y la tabla al azar con tbRoll() (los mismos dados de #tablas y del menú de B2)
function catTira(que){
  if(que==='tabla'){let tbs=[];try{tbs=grDadosTablas();}catch{}if(!tbs.length)return;
    const tb=tbs[Math.min(tbs.length,Math.max(1,roll('1d'+tbs.length).v))-1],r=tbRoll(tb);_set_grDadosUlt(tb.id);
    // el dado de la tabla: el suyo si es de los de siempre (d4…d20); si no, el d100 (dos d10) con la fila que salió
    const fila=(r.parts&&r.parts[0]&&r.parts[0].r)||1,caras=[4,6,8,10,12,20].includes(tb.rows)?tb.rows:100;
    _set_catDado({v:r.text||'(vacío)',que:`${tb.n} · d${tb.rows}`,n:fila,fila:r.text||'(vacío)',dados:caras===100?catD100(fila):[{c:caras,t:fila}]});}
  else{   // un dado de siempre (d20…) o «libre»: lo que digan los campos; cada dado con roll() y el total con el modificador
    const k=catDadosLee(que==='libre'?0:+que.slice(1));if(!k)return;
    const rs=[];for(let i=0;i<k.n;i++){const x=roll('1d'+k.c);if(!x)return;rs.push(x.v);}
    const s=rs.reduce((a,b)=>a+b,0),tot=Math.max(0,s+k.m);   // como roll(): el total no baja de 0
    _set_catDado({v:String(tot),que:k.n===1&&!k.m?'d'+k.c:catExpr(k.c,k.n,k.m)+' · '+rs.join(' + ')+(k.m?' '+(k.m>0?'+ ':'− ')+Math.abs(k.m):''),
      dados:rs.flatMap(v=>k.c===100&&k.dos?catD100(v):[{c:k.c,t:v}])});}
  const der=$('#cat-der'),l=catPorId[catVis[catSec]];if(!der||!l)return;
  catDadosPinta(/^d\d+$/.test(que));
  // solo cambian la línea del resultado (la región viva se conserva y se anuncia) y la bandeja; el resto de la página sigue igual
  const p=der.querySelector('.cat-tirada'),n=document.createElement('div');n.innerHTML=catAccHTML(l);const pn=n.querySelector('.cat-tirada');
  if(p&&pn){p.className=pn.className;p.innerHTML=pn.innerHTML;}else{der.innerHTML=catDerHTML(l);der.querySelector('[data-cat-tirar="'+que+'"]')?.focus();}
  {const b=der.querySelector('.cat-o-dados');if(b)b.outerHTML=catBandeja();}
  catDadosMide();
  _set_grEstUlt(grEstanteriaHTML());
  const o=der.querySelector('.cat-o-dados');if(o&&grMovOn()){o.classList.add('cat-rodando');setTimeout(()=>o.classList.remove('cat-rodando'),1700);}   // la última caída (12 × 45 ms de retraso + 900 ms) ya terminó
}
/* Lee los campos del selector (caras: la del botón si se pulsó uno) y los valida; con un error lo dice junto a los campos y devuelve null. */
function catDadosLee(caras){
  const der=$('#cat-der'),cmp=id=>der&&der.querySelector('#'+id),num=(id,def)=>{const e=cmp(id);if(!e)return def;const v=String(e.value).trim().replace('−','-');return v===''?NaN:Number(v);};
  const k={c:caras||num('cat-dc',catDadosCfg.c),n:num('cat-dn',catDadosCfg.n),m:num('cat-dm',catDadosCfg.m),dos:cmp('cat-d100')?cmp('cat-d100').checked:catDadosCfg.dos};
  if(String(cmp('cat-dm')?.value??'').trim()==='')k.m=0;
  const mal=!Number.isInteger(k.n)||k.n<1||k.n>CAT_DMAX?['cat-dn',`La cantidad va de 1 a ${CAT_DMAX} dados.`]
    :!Number.isInteger(k.c)||k.c<2||k.c>100?['cat-dc','Las caras van de 2 a 100.']:!Number.isInteger(k.m)||k.m<-99||k.m>99?['cat-dm','El modificador va de −99 a +99.']:null;
  ['cat-dn','cat-dc','cat-dm'].forEach(id=>cmp(id)?.setAttribute('aria-invalid',String(!!mal&&mal[0]===id)));
  const err=der&&der.querySelector('.cat-derr');if(err)err.textContent=mal?mal[1]:'';
  if(mal){cmp(mal[0])?.focus();return null;}
  catDadosCfg=k;return k;
}
/* Pone los controles del selector como dice catDadosCfg sin repintarlos (no se pierde el foco ni lo que se esté escribiendo). */
function catDadosPinta(caras){   // caras: se pulsó un dado de siempre y el campo «Caras» pasa a ese dado
  const der=$('#cat-der');if(!der)return;const k=catDadosCfg;
  der.querySelectorAll('.cat-dbtn[data-cat-tirar]').forEach(b=>{const c=+b.dataset.catTirar.slice(1);b.setAttribute('aria-pressed',String(c===k.c));b.setAttribute('aria-label','Tirar '+catExpr(c,k.n,k.m));});
  const dc=der.querySelector('#cat-dc');if(dc&&caras&&+dc.value!==k.c){dc.value=k.c;dc.setAttribute('aria-invalid','false');}
  const ch=der.querySelector('.cat-dchk');if(ch)ch.hidden=k.c!==100;
  const ex=der.querySelector('.cat-dexpr');if(ex)ex.textContent='Tirar '+catExpr(k.c,k.n,k.m);
}
/* Al escribir en los campos: la configuración se guarda si es válida (sin avisar todavía; el aviso sale al tirar) y «Tirar» dice qué tirará. */
function catDadosCampo(){
  const der=$('#cat-der');if(!der)return;const v=id=>{const e=der.querySelector('#'+id);return e?Number(String(e.value).trim().replace('−','-')):NaN;};
  const n=v('cat-dn'),c=v('cat-dc'),m=String(der.querySelector('#cat-dm')?.value??'').trim()===''?0:v('cat-dm'),ch=der.querySelector('#cat-d100');
  const k={...catDadosCfg};
  if(Number.isInteger(n)&&n>=1&&n<=CAT_DMAX)k.n=n;if(Number.isInteger(c)&&c>=2&&c<=100)k.c=c;if(Number.isInteger(m)&&m>=-99&&m<=99)k.m=m;if(ch)k.dos=ch.checked;
  catDadosCfg=k;catDadosPinta();
}
/* abrir con animación (fiel al prototipo): la portada del libro elegido (o el objeto) se clona fija, avanza al centro creciendo, gira sobre
   el lomo y se desvanece (600 ms); a la mitad se navega a la ruta real y la vista se pinta debajo. Con los topes y guardas de la vida de la portada
   (GR_MOV_TOPE, grAbriendo, grMovSalta): sin efectos, con reduced-motion o con teclas modificadoras, el enlace de siempre */
function catAbreLibro(e,a){
  if(grAbriendo){e.preventDefault();return;}   // ya hay un libro saliendo: no se navega dos veces
  const href=a.getAttribute('href')||'',h0=location.hash,f=document.querySelector('#cat-der .cat-zona > *');
  if(!href.startsWith('#')||href===h0||!f||grMovSalta(e,f))return;
  e.preventDefault();_set_grAbriendo(true);
  // desde 900 px, la cubierta común: el catálogo se cierra y se abre el libro (libroCambia, desde el hashchange); el clon que crece queda para el
  // móvil. Mientras dura (como mucho GR_MOV_TOPE), otro clic en la portada no navega otra vez
  if(libroAnima(libroDe(location.href),libroDe(href))){
    const suelta=()=>{clearTimeout(tS);_set_grAbriendo(false);},tS=setTimeout(suelta,GR_MOV_TOPE);
    addEventListener('hashchange',()=>{const t=libroTr;if(t)t.finished.then(suelta,suelta);else suelta();},{once:true});
    try{location.hash=href;}catch(err){console.warn('catAbreLibro',err);suelta();}
    return;
  }
  let clon=null,fin=false,navegado=false;
  const ir=()=>{if(navegado)return;navegado=true;try{if(location.hash===h0)location.hash=href;}catch(err){console.warn('catAbreLibro',err);}};
  const acaba=()=>{if(fin)return;fin=true;clearTimeout(tMitad);clearTimeout(tIr);clearTimeout(tFin);ir();try{clon&&clon.remove();}catch{}_set_grAbriendo(false);};
  const D=600,tMitad=setTimeout(ir,D*.5),tIr=setTimeout(ir,GR_MOV_TOPE),tFin=setTimeout(acaba,GR_MOV_TOPE+700);
  try{
    const r=f.getBoundingClientRect(),cs=getComputedStyle(f);
    clon=f.cloneNode(true);clon.classList.add('cat-clon');clon.removeAttribute('role');clon.removeAttribute('aria-label');clon.setAttribute('aria-hidden','true');
    for(let i=0;i<cs.length;i++){const k=cs[i];if(k.startsWith('--cat-'))clon.style.setProperty(k,cs.getPropertyValue(k));}   // fuera de la estantería, con sus colores y su letra
    Object.assign(clon.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
    document.body.append(clon);
    const dx=innerWidth/2-(r.left+r.width/2),dy=innerHeight/2-(r.top+r.height/2),k=Math.max(innerWidth/r.width,innerHeight/r.height)*.9;
    clon.animate([{transform:'translate(0px,0px) scale(1) perspective(1200px) rotateY(0deg)',opacity:1},
      {transform:`translate(${(dx*.6).toFixed(1)}px,${(dy*.6).toFixed(1)}px) scale(${(1+(k-1)*.5).toFixed(3)}) perspective(1200px) rotateY(-18deg)`,opacity:.9,offset:.5},
      {transform:`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${k.toFixed(3)}) perspective(1200px) rotateY(-70deg)`,opacity:0}],
      {duration:D,easing:'cubic-bezier(.4,.05,.3,1)',fill:'forwards'}).finished.then(acaba,acaba);
  }catch(err){console.warn('catAbreLibro',err);acaba();}
}
// «Abrir» y los renglones: los libros con la portada que crece; el combate (un libro más: se abre con el efecto de libro desde 900 px) y los objetos de la mesa navegan sin animación, y los data-act siguen al delegado global
function catAbre(e,el,l){
  if(!el||!l)return;
  if(l.pantalla){   // el combate: desde 900 px, el libro de la portada se cierra y se abre el del combate (libroCambia, desde el hashchange); si no, el enlace de siempre
    if(grAbriendo){e.preventDefault();return;}
    if(el.matches('a[href]')&&libroAnima(libroDe(location.href),libroDe(el.getAttribute('href')||'')))catAbreLibro(e,el);
    return;}
  if(el.matches('a[href]')&&!l.obj)catAbreLibro(e,el);   // solo los libros: los objetos de la mesa (ventana, módulos, revisión, novedades) navegan sin más
}
{const g=$('#gr-estanteria'),ancho=()=>matchMedia('(min-width:900px)').matches,fino=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;let tPasa=0;
  g.addEventListener('click',e=>{
    if(!(e.target instanceof Element))return;
    const c=e.target.closest('.cat-cinta[data-cat-sec]');if(c){catCambiaSec(c.dataset.catSec,false);return;}
    const s=e.target.closest('.cat-renglon[data-cat-ir]');if(s){const l=catPorId[s.dataset.catIr];if(l){catSel[l.s]=l.id;catCambiaSec(l.s,false);$('#cat-izq .cat-renglon[data-cat-id="'+CSS.escape(l.id)+'"]')?.focus();}return;}
    const d=e.target.closest('[data-cat-tirar]');if(d){if(!d.disabled)catTira(d.dataset.catTirar);return;}
    const o=e.target.closest('[data-cat-orden]');if(o){_set_catOrden(o.dataset.catOrden==='az'?'az':'uso');catPintaIzq();g.querySelector('[data-cat-orden="'+catOrden+'"]')?.focus();return;}
    const is=e.target.closest('[data-cat-ir-sec]');if(is){catCambiaSec(is.dataset.catIrSec,false);(g.querySelector('#cat-izq .cat-renglon[aria-current]')||$('#cat-q'))?.focus();return;}
    const v=e.target.closest('.cat-volver button');if(v){catVer('indice');(g.querySelector('#cat-izq .cat-renglon[aria-current]')||g.querySelector('#cat-izq .cat-renglon'))?.focus();return;}
    const ab=e.target.closest('#cat-der .cat-abrir');if(ab){catAbre(e,ab,catPorId[catVis[catSec]]);return;}
    const r=e.target.closest('.cat-renglon[data-cat-id]');if(r){const id=r.dataset.catId;
      // escritorio con ratón (ya se previsualizó al pasar) o teclado: el renglón abre; los dados eligen y llevan al botón de tirar
      if(ancho()&&(fino()||e.detail===0)){catElige(id,false);if(r.matches('a[href],[data-act]'))catAbre(e,r,catPorId[id]);else $('#cat-der .cat-abrir')?.focus();return;}
      // toque: elige sin navegar; en el móvil pasa a la página del libro («‹ Índice» vuelve); en pantallas grandes abre «Abrir» o el doble toque
      e.preventDefault();e.stopPropagation();catElige(id,false);
      if(!ancho()){catVer('libro');if(grMovOn())$('#cat-der .cat-zona')?.classList.add('cat-cambia');$('#cat-der .cat-abrir')?.focus({preventScroll:true});}
    }
  });
  g.addEventListener('dblclick',e=>{const r=e.target instanceof Element&&e.target.closest('.cat-renglon[data-cat-id]');if(r&&ancho()&&!fino())r.click();});   // click() llega con detail 0: abre
  g.addEventListener('input',e=>{if(e.target instanceof Element&&e.target.id==='cat-q')catBusca(e.target.value);});
  // previsualizar al pasar el ratón (con una pequeña intención para no saltar al cruzar renglones) y al enfocar
  g.addEventListener('pointerover',e=>{const r=e.target instanceof Element&&e.target.closest('.cat-renglon[data-cat-id]');if(!r||e.pointerType!=='mouse'||!ancho())return;
    clearTimeout(tPasa);tPasa=setTimeout(()=>{if(r.isConnected)catElige(r.dataset.catId,true);},110);});
  g.addEventListener('pointerout',e=>{if(e.target instanceof Element&&e.target.closest('.cat-renglon')&&!(e.relatedTarget instanceof Element&&e.relatedTarget.closest('.cat-renglon')))clearTimeout(tPasa);});
  g.addEventListener('focusin',e=>{const r=e.target instanceof Element&&e.target.closest('.cat-renglon[data-cat-id]');if(r&&ancho())catElige(r.dataset.catId,true);});
  // la búsqueda: Esc borra, ↓ baja al índice y Enter abre el primero; las cintas son pestañas (flechas, Inicio y Fin); en el índice,
  // ↑/↓ entre renglones (↑ desde el primero sube a la búsqueda), Inicio y Fin, → pasa a «Abrir» y Enter abre (el clic nativo, detail 0)
  g.addEventListener('keydown',e=>{
    if(!(e.target instanceof Element)||e.altKey||e.ctrlKey||e.metaKey)return;
    const q=e.target.id==='cat-q'?e.target:null;
    if(q){
      if(e.key==='Escape'&&q.value){e.preventDefault();e.stopPropagation();q.value='';catBusca('');}
      else if(e.key==='ArrowDown'){const p=g.querySelector('#cat-izq .cat-renglon');if(p){e.preventDefault();p.focus();}}
      else if(e.key==='Enter'){e.preventDefault();const p=g.querySelector('#cat-izq .cat-renglon');if(p){p.focus();if(ancho())p.click();}}
      return;}
    const t=e.target.closest('.cat-cinta[data-cat-sec]');
    if(t){const ids=CAT_SECC.map(s=>s.id);let i=ids.indexOf(t.dataset.catSec);
      if(e.key==='ArrowDown'||e.key==='ArrowRight')i=(i+1)%ids.length;else if(e.key==='ArrowUp'||e.key==='ArrowLeft')i=(i-1+ids.length)%ids.length;
      else if(e.key==='Home')i=0;else if(e.key==='End')i=ids.length-1;else return;
      e.preventDefault();catCambiaSec(ids[i],true);return;}
    const r=e.target.closest('#cat-izq .cat-renglon');if(!r||r!==e.target)return;
    const R=[...g.querySelectorAll('#cat-izq .cat-renglon')];let i=R.indexOf(r);
    if(e.key==='ArrowDown')i=Math.min(R.length-1,i+1);
    else if(e.key==='ArrowUp'){if(i===0){e.preventDefault();$('#cat-q')?.focus();return;}i--;}
    else if(e.key==='Home')i=0;else if(e.key==='End')i=R.length-1;
    else if(e.key==='ArrowRight'&&ancho()){const b=$('#cat-der .cat-abrir');if(b){e.preventDefault();b.focus();}return;}
    else return;
    e.preventDefault();R[i].focus();R[i].scrollIntoView({block:'nearest'});
  });
  // «/» enfoca la búsqueda del catálogo en la portada (Ctrl K sigue siendo la paleta); no mientras se escribe, con un modal o con la pantalla bloqueada
  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||g.hidden||curView()!=='inicio')return;
    if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
    const lk=$('#lockscr');if(document.body.classList.contains('modal-open')||(lk&&!lk.hidden))return;
    const q=$('#cat-q');if(!q)return;
    e.preventDefault();if(catVista!=='indice')catVer('indice');q.focus();q.select();
  });
}
export {CAT_DCOL,CAT_DRAD,v3d,v3x,v3r,v3n,v3u,CAT_LUZ,catVertices,catCarasDe,CAT_POLI,catPoli,CAT_IDENT,CAT_VUELTA,catDado3D,catD100,CAT_CARAS,CAT_DMAX,catDadosCfg,catExpr,catBandeja,catDadosMide,catObjeto,catAccHTML,catDerHTML,catNorm,catCoincide,catLista,catIzqHTML,grEstanteriaHTML,catElige,catCambiaSec,catSelVisible,catPintaIzq,catBusca,catVer,catTira,catDadosLee,catDadosPinta,catDadosCampo,catAbreLibro,catAbre};
