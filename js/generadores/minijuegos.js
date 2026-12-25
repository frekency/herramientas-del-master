import './generador-pnj.js';   // cadena de evaluación (js/main.js): va tras el Generador de PNJ y antes de menu-escritorio
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {tiraLote,toast} from '../combate/combate.js';
import {dadosBandeja,dadosBandejaOn,dadosCuenta} from '../dados/dados-bandeja.js';
import {tiradaDeDados} from '../dados/historial-tiradas.js';
import {esJug} from '../nucleo/jugador.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {ABN,PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {_set_cpDirty,CP,cpFlush} from '../campana/campana-datos.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
import {MESA_VIVA,mesaEst,mesaViva1,mesaVivaEdita,mesaVent,MS,msApp} from '../mesa/mesa-estudio.js';
/* ---------- Minijuegos: #minijuegos (solo máster) ----------
   Un libro (plantilla-vista-minijuegos.js, css/generadores/minijuegos.css) sobre el núcleo puro window.Minijuegos. A la izquierda, los propios y los de la app; a la derecha, el elegido: se juega
   (fases, ronda, participantes, tiradas contra su CD y marcador) o se edita. Los personajes de la campaña tiran con lo que dice su hoja; los demás, con el modificador que se les ponga.
   Toda tirada va por la bandeja de dados, y la de todos, en UNA sola tirada.
   Los minijuegos y sus partidas van en las preferencias de la cuenta (PREFS.minijuegos): sirven para todas las campañas. Los de la app no se editan: se hace una copia propia.
   En la app de escritorio, las normas, la fase o el marcador salen en una ventana de mesa como un cartel sobre su escena (Minijuegos.mesa) que sigue a la partida hasta que se quita. */
const M=window.Minijuegos;
const G={lista:[],partidas:{},sel:'',edita:null,nuevo:false,listo:false,mesa:{vent:0,que:'',cd:false,marcador:true}};
const V=()=>$('#view-minijuegos'),q=s=>V()&&V().querySelector(s);
const camp=()=>String(Store.campaigns.active()||'');
const busca=id=>G.lista.find(j=>j.id===id)||M.MODELOS.find(j=>j.id===id)||null;
const juego=()=>busca(G.sel);
const sgn=n=>(n<0?'−':'+')+Math.abs(n);

/* ---------- las preferencias de la cuenta ---------- */
let tg=0;
function guardaYa(){clearTimeout(tg);tg=0;if(esJug())return;try{PREFS.minijuegos={v:1,lista:G.lista,partidas:G.partidas};Store.set(PREFKEY,JSON.stringify(PREFS));}catch(e){console.warn('minijuegos: no se pudo guardar',e);toast('No se han podido guardar los minijuegos');}}
function guarda(){clearTimeout(tg);tg=setTimeout(guardaYa,500);}
function lee(){
  const s=PREFS&&PREFS.minijuegos,o=s&&typeof s==='object'&&s.v===1?s:{};
  G.lista=M.lista(o.lista);G.partidas={};
  if(o.partidas&&typeof o.partidas==='object')for(const [k,x] of Object.entries(o.partidas)){const j=busca(k),p=j&&M.partida(x,j);if(p)G.partidas[k]=p;}
}

/* ---------- los participantes ---------- */
const fichas=()=>{if(!pjCargado)try{pjLoad();}catch{}return PJC.filter(f=>f&&f.estado==='activo');};
const ficha=p=>p.pj?fichas().find(f=>f.id===p.pj)||null:null;
function nomH(h){const [a,b]=String(h||'').split(':');return a==='car'?ABN[b]||'':a==='salv'?'Salvación de '+(ABN[b]||''):a==='hab'?Ficha.HAB_NOM[b]||'':'';}
/* lo que suma cada uno a una tirada: lo de su hoja, o el modificador escrito a mano. pen: el cansancio, solo en un d20 */
function suma(p,t){
  const f=ficha(p),[a,b]=t.h.split(':'),x=M.dado(t.dados),es20=x.n===1&&x.d===20;
  if(!t.h)return {mod:0,pen:es20&&f?Ficha.penTir(f):0};
  if(!f)return {mod:p.mod,pen:0};
  let mod=0;try{mod=a==='car'?Math.floor((f.car[b]-10)/2):a==='salv'?Ficha.salvBonus(f,b):Ficha.habBonus(f,b);}catch{}
  return {mod:Number.isFinite(mod)?mod:0,pen:es20?Ficha.penTir(f):0};
}
function partida(){
  const j=juego();if(!j)return null;let p=G.partidas[j.id];
  if(!p||p.camp!==camp()){p=G.partidas[j.id]=M.nueva(camp(),G.gente&&G.gente.camp===camp()?G.gente.l:fichas().map(f=>({n:f.nombre,pj:f.id})));   // al cambiar de minijuego siguen los mismos
    const ks=Object.keys(G.partidas);for(const k of ks.slice(0,Math.max(0,ks.length-M.MAX.partidas)))if(k!==j.id)delete G.partidas[k];}
  p.fase=Math.min(p.fase,j.fases.length-1);   // al editarlo puede haber perdido fases
  for(const x of p.gente){const f=ficha(x);if(f)x.n=f.nombre||x.n;}
  G.gente={camp:p.camp,l:p.gente};
  return p;
}
const faseDe=(j,P)=>j.fases[P.fase]||j.fases[0];

/* ---------- tirar ---------- */
function resuelve(j,P,t,ps,vals){
  if(G.partidas[j.id]!==P)return;   // se ha empezado otra partida mientras rodaban
  const o={};ps.forEach((p,i)=>{if(P.gente.includes(p))o[p.id]=total(p,t,vals[i]);});
  M.apunta(j,P,t,o);guarda();
  if(G.sel===j.id&&!G.edita)repinta();
  sigueMesa();
}
const total=(p,t,ds)=>{const x=M.dado(t.dados),s=suma(p,t),b=x.n===1&&x.d===20&&ds.length===2?Math[p.v==='min'?'min':'max'](...ds):ds.reduce((a,c)=>a+c,0);return b+x.k+s.mod+s.pen;};
const marcaTxt=(t,P,tot)=>t.modo==='cd'?tot+(tot>=M.cd(t,P.ronda)?' ✓':' ✗'):String(tot);
function tira(t,ids,boton){
  const j=juego(),P=partida(),x=M.dado(t.dados),ps=P.gente.filter(p=>ids?ids.includes(p.id):!M.fuera(j,p));
  if(!ps.length){toast(P.gente.length?'No queda nadie que pueda tirar':'Añade antes a los participantes');return;}
  const dos=p=>x.n===1&&x.d===20&&!!p.v,etq=[j.n,t.n].filter(Boolean).join(': ');
  if(ps.length>1){   // todos juntos: una sola tirada, con una fila por participante
    tiraLote(ps.map(p=>({n:dos(p)?2:x.n,d:x.d})),{etq,boton,lista:r=>ps.map((p,i)=>({etq:p.n,val:marcaTxt(t,P,total(p,t,r[i])),det:r[i].join(dos(p)?' / ':' + ')}))},r=>resuelve(j,P,t,ps,r));return;}
  const p=ps[0],s=suma(p,t),g=[{qty:dos(p)?2:x.n,sides:x.d}];
  const d={grupos:g,elige:dos(p)?p.v:'',mod:s.mod+x.k,pen:s.pen,quien:p.n,etq,tipo:x.n===1&&x.d===20?'d20':'otra',boton,cuenta:R=>t.modo==='cd'?{notas:[...(R.notas||[]),R.total>=M.cd(t,P.ronda)?'Lo consigue':'Falla']}:{}};
  if(dadosBandejaOn()){dadosBandeja(d).then(R=>{if(R)resuelve(j,P,t,ps,[R.vals[0]]);});return;}
  const v=[Array.from({length:g[0].qty},()=>1+Math.floor(Math.random()*x.d))];tiradaDeDados(d,g,dadosCuenta(d,g,v));resuelve(j,P,t,ps,v);
}

/* ---------- la página izquierda ---------- */
function pintaLista(){
  const it=j=>`<li><button type="button" class="mj-item" data-mj="abre" data-id="${esc(j.id)}"${j.id===G.sel?' aria-current="true"':''}><b class="noi18n">${esc(j.n)}</b><small>${esc(M.claseN(j.clase))} · ${j.fases.length} ${j.fases.length===1?'fase':'fases'}</small></button></li>`;
  const mios=[...G.lista].sort((a,b)=>a.n.localeCompare(b.n,'es'));
  q('[data-mj-lista]').innerHTML=`<section aria-labelledby="mj-h-mios"><h3 class="gm-h" id="mj-h-mios">Los tuyos</h3>${mios.length?`<ul class="mj-lista">${mios.map(it).join('')}</ul>`:'<p class="gm-sub">Aún no hay ninguno. Crea uno nuevo o haz una copia de los de la app para cambiarle las normas, las tiradas o las CD.</p>'}</section>
    <section class="gm-sec" aria-labelledby="mj-h-app"><h3 class="gm-h" id="mj-h-app">De la app</h3><ul class="mj-lista">${M.MODELOS.map(it).join('')}</ul></section>`;
}

/* ---------- la página derecha: jugar ---------- */
const parr=s=>String(s||'').trim().split(/\n{2,}/).filter(Boolean).map(p=>`<p class="noi18n">${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
const paso=(a,k,et,v,ex='')=>`<span class="mj-paso"><button type="button" class="mj-b" data-mj="${a}" data-d="-1"${ex} data-k="${k}-" aria-label="${esc(et)}: uno menos">−</button><output aria-label="${esc(et)}">${v}</output><button type="button" class="mj-b" data-mj="${a}" data-d="1"${ex} data-k="${k}+" aria-label="${esc(et)}: uno más">+</button></span>`;
function tiradaHTML(j,P,t){
  const T=M.deRonda(P,t),S=M.salen(j,P,t),cd=M.cd(t,P.ronda),algo=Object.values(S);
  return `<article class="mj-tirada"><div class="mj-tcab"><div><h4 class="noi18n">${esc(t.n||nomH(t.h)||'Tirada')}</h4><p class="mj-que">${esc([t.h&&nomH(t.h)!==t.n?nomH(t.h):'',t.dados==='1d20'?'':t.dados,t.modo==='alta'?'gana la más alta':t.modo==='info'?'solo el resultado':'',t.pts?'':'no puntúa'].filter(Boolean).join(' · '))}</p></div>
      ${t.modo==='cd'?`<p class="mj-cd" title="${t.sube?'Sube '+t.sube+' por ronda':'CD de la tirada'}"><small>CD</small> ${cd}</p>`:''}<button type="button" class="gm-b" data-mj="tira" data-t="${esc(t.id)}" data-k="t:${esc(t.id)}">${ic('d20')}Tirar todos</button></div>
    ${P.gente.length?`<ul class="mj-res">${P.gente.map(p=>{const s=suma(p,t),n=T[p.id],r=S[p.id],fu=M.fuera(j,p);
      return `<li${fu?' class="mj-fuera"':''}><button type="button" class="mj-quien" data-mj="tira" data-t="${esc(t.id)}" data-p="${esc(p.id)}" data-k="t:${esc(t.id)}:${esc(p.id)}" aria-label="Tirar ${esc(t.n||'')}: ${esc(p.n)} (${sgn(s.mod+s.pen)})"><span class="noi18n">${esc(p.n)}</span><small>${sgn(s.mod+s.pen)}</small></button>${n==null?'':`<b class="mj-tot${r===1?' si':r===-1?' no':''}">${n}<span class="gm-sr"> ${r===1?'lo consigue':r===-1?'falla':''}</span>${r===1?ic('star'):r===-1?'<i aria-hidden="true">✗</i>':''}</b>`}</li>`;}).join('')}</ul>`:''}
    ${t.ok?`<p class="mj-sal${algo.includes(1)?' on':''}"><b>Si lo consigue:</b> <span class="noi18n">${esc(t.ok)}</span></p>`:''}${t.no?`<p class="mj-sal${algo.includes(-1)?' on':''}"><b>Si falla:</b> <span class="noi18n">${esc(t.no)}</span></p>`:''}</article>`;
}
function genteHTML(j,P){
  const libres=fichas().filter(f=>!P.gente.some(p=>p.pj===f.id));
  return `<section class="gm-sec" aria-labelledby="mj-h-gente"><h3 class="gm-h" id="mj-h-gente">Participantes</h3>
    ${P.gente.length?`<ul class="mj-gente">${P.gente.map(p=>{const d=` data-p="${esc(p.id)}"`,F=ficha(p);return `<li${M.fuera(j,p)?' class="mj-fuera"':''}><div class="mj-gn"><b class="noi18n">${esc(p.n)}</b>${M.fuera(j,p)?'<small>Fuera</small>':''}</div>
      <label class="mj-c"><span>Mod.</span>${F?'<em title="Sale de su hoja, según la tirada">hoja</em>':`<input type="number" min="-10" max="30" value="${p.mod}" data-mj-p="mod"${d} data-k="mod:${esc(p.id)}" aria-label="Modificador de ${esc(p.n)}">`}</label>
      <label class="mj-c"><span>Tira con</span><select data-mj-p="v"${d} data-k="v:${esc(p.id)}" aria-label="Cómo tira ${esc(p.n)}">${[['','Normal'],['max','Ventaja'],['min','Desventaja']].map(([k,t])=>`<option value="${k}"${p.v===k?' selected':''}>${t}</option>`).join('')}</select></label>
      <div class="mj-c"><span>Aciertos</span>${paso('ok','ok:'+esc(p.id),'Aciertos de '+p.n,p.ok+(j.meta?'/'+j.meta:''),d)}</div><div class="mj-c"><span>Fallos</span>${paso('no','no:'+esc(p.id),'Fallos de '+p.n,p.no+(j.tope?'/'+j.tope:''),d)}</div>
      <button type="button" class="mj-b" data-mj="saca"${d} aria-label="Quitar a ${esc(p.n)}" title="Quitar">✕</button></li>`;}).join('')}</ul>`:'<p class="gm-sub">Aún no juega nadie.</p>'}
    <form class="mj-mas" data-mj-mas autocomplete="off">${libres.map(f=>`<button type="button" class="mj-chip noi18n" data-mj="pj" data-id="${esc(f.id)}">+ ${esc(f.nombre||'Sin nombre')}</button>`).join('')}
      <label class="gm-campo"><span>Otro: PNJ, rival…</span><input type="text" name="n" maxlength="80" list="mj-pnj" required><datalist id="mj-pnj">${CP.filter(i=>i.tipo==='npc'&&i.nombre).map(i=>`<option value="${esc(i.nombre)}">`).join('')}</datalist></label>
      <label class="gm-campo mj-num"><span>Mod.</span><input type="number" name="m" min="-10" max="30" value="0"></label><button type="submit" class="gm-b">Añadir</button></form></section>`;
}
const ventanas=()=>msApp()?(mesaEst.abiertas||[]).filter(n=>mesaVent(n).abierta):[];
function mesaHTML(){
  if(!msApp())return '';const L=ventanas(),o=G.mesa;if(!L.includes(o.vent))o.vent=L[0]||0;
  if(!L.length)return `<section class="gm-sec" aria-labelledby="mj-h-mesa"><h3 class="gm-h" id="mj-h-mesa">Ventana de mesa</h3><p class="gm-sub">Abre una ventana en la <a href="#mesa-master/pantalla">Pantalla del máster</a> para enseñar aquí las normas, las fases y el marcador.</p></section>`;
  const on=enMesa(),b=(k,t)=>`<button type="button" class="gm-b" data-mj="mesa" data-que="${k}" data-k="mesa:${k}" aria-pressed="${on===k}">${t}</button>`;
  return `<section class="gm-sec" aria-labelledby="mj-h-mesa"><h3 class="gm-h" id="mj-h-mesa">Ventana de mesa</h3>
    <div class="mj-mesa">${b('normas','Normas')}${b('fase','Fase actual')}${b('marcador','Marcador')}<button type="button" class="gm-b" data-mj="mesaquita" data-k="mesaquita"${on?'':' disabled'}>Quitar</button>${L.length>1?`<label class="gm-campo"><span class="gm-sr">Ventana</span><select data-mj-m="vent" data-k="mv">${L.map(n=>`<option value="${n}"${n===o.vent?' selected':''}>Ventana ${n}</option>`).join('')}</select></label>`:''}</div>
    <div class="mj-mesaop"><label class="gm-chk"><input type="checkbox" data-mj-m="marcador" data-k="mm"${o.marcador?' checked':''}><span>Con el marcador debajo</span></label><label class="gm-chk"><input type="checkbox" data-mj-m="cd" data-k="mc"${o.cd?' checked':''}><span>Enseñar las CD</span></label></div>
    <p class="gm-nota" role="status">${on?'Los jugadores lo están viendo. Al cambiar de fase, de ronda o de marcador, cambia solo.':'Tus notas y lo que pasa al acertar o fallar no salen nunca.'}</p></section>`;
}
function juegaHTML(j){
  const P=partida(),F=faseDe(j,P),n=j.fases.length,E=M.estado(j,P),dato=(t,v)=>v?`<div><dt>${t}</dt><dd class="noi18n">${esc(v)}</dd></div>`:'';
  return `<header class="mj-cab"><h3 class="mj-nom noi18n">${esc(j.n)}</h3><p class="mj-sub">${esc([M.claseN(j.clase),M.reglaFin(j)].filter(Boolean).join(' · '))}</p></header>
    <details class="mj-normas" data-mj-ab="normas"${G.cerradas?'':' open'}><summary>Normas</summary>${parr(j.normas)||'<p>Sin normas escritas.</p>'}<dl>${dato('Apuesta',j.apuesta)}${dato('Premio',j.premio)}${dato('Solo para ti',j.master)}</dl></details>
    <section class="gm-sec" aria-labelledby="mj-h-fase"><div class="mj-fcab"><h3 class="gm-h" id="mj-h-fase">Fase ${P.fase+1} de ${n}</h3><div class="mj-ronda"><span>Ronda</span>${paso('ronda','ronda','Ronda',P.ronda)}</div></div>
      ${n>1?`<div class="mj-fases" role="group" aria-label="Fases">${j.fases.map((f,i)=>`<button type="button" class="mj-chip noi18n" data-mj="fase" data-i="${i}" data-k="f:${i}" aria-pressed="${i===P.fase}">${i+1}. ${esc(f.n||'Fase')}</button>`).join('')}</div>`:''}
      ${n>1?'':F.n?`<h4 class="mj-fn noi18n">${esc(F.n)}</h4>`:''}<div class="mj-lee">${parr(F.t)}</div>${F.tiradas.map(t=>tiradaHTML(j,P,t)).join('')||'<p class="gm-sub">Esta fase no tiene tiradas.</p>'}
      <div class="mj-sigue"><button type="button" class="gm-b gm-prim" data-mj="sigue" data-k="sigue">${P.fase<n-1?'Fase siguiente':'Ronda siguiente'}</button></div>
      <p class="mj-fin" role="status">${esc(E.txt)}</p></section>
    ${mesaHTML()}${genteHTML(j,P)}`;
}

/* ---------- la página derecha: editar ---------- */
const campo=(t,h,cls='')=>`<label class="gm-campo${cls?' '+cls:''}"><span>${t}</span>${h}</label>`;
const inp=(k,v,m,ex='')=>`<input type="text" maxlength="${m}" value="${esc(v)}" ${k} ${ex}>`;
const num=(k,v,a,b)=>`<input type="number" min="${a}" max="${b}" value="${v}" ${k}>`;
const area=(k,v,m,f=3)=>`<textarea rows="${f}" maxlength="${m}" ${k}>${esc(v)}</textarea>`;
const ops=(L,v)=>L.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('');
const opsH=v=>`<option value="">Nada: solo los dados</option><optgroup label="Característica">${ops(Ficha.AB.map(a=>['car:'+a,ABN[a]]),v)}</optgroup><optgroup label="Salvación">${ops(Ficha.AB.map(a=>['salv:'+a,'Salvación de '+ABN[a]]),v)}</optgroup><optgroup label="Habilidad">${ops(Ficha.HABIL.map(([h])=>['hab:'+h,Ficha.HAB_NOM[h]]),v)}</optgroup>`;
const mueve=(a,ex,i,n,et)=>`<button type="button" class="mj-b" data-mj="${a}" data-d="-1"${ex} data-k="${a}${i}-" aria-label="Subir ${et}"${i?'':' disabled'}>↑</button><button type="button" class="mj-b" data-mj="${a}" data-d="1"${ex} data-k="${a}${i}+" aria-label="Bajar ${et}"${i<n-1?'':' disabled'}>↓</button>`;
function editaHTML(j){
  const nt=j.fases.length;
  return `<form class="mj-edita" data-mj-edita autocomplete="off">
    ${campo('Nombre',inp('data-mj-f="n" data-k="n"',j.n,80,'placeholder="La última jarra"'))}
    <div class="mj-fila">${campo('Tipo',`<select data-mj-f="clase">${ops(M.CLASES,j.clase)}</select>`)}${campo('Aciertos para ganar <small>(0: no cuenta)</small>',num('data-mj-f="meta"',j.meta,0,20))}${campo('Fallos que eliminan <small>(0: no cuenta)</small>',num('data-mj-f="tope"',j.tope,0,20))}</div>
    ${campo('Normas <small>(para los jugadores)</small>',area('data-mj-f="normas"',j.normas,M.MAX.texto,4))}
    <div class="mj-fila">${campo('Apuesta',inp('data-mj-f="apuesta"',j.apuesta,200))}${campo('Premio',inp('data-mj-f="premio"',j.premio,200))}</div>
    ${campo('Notas del máster <small>(nunca salen en la mesa)</small>',area('data-mj-f="master"',j.master,M.MAX.texto,2))}
    ${j.fases.map((f,i)=>{const d=` data-i="${i}"`;return `<fieldset class="mj-fase"${d}><legend>Fase ${i+1}</legend><div class="mj-fcab">${campo('Nombre de la fase',inp(`data-mj-f="fn"${d} data-k="fn${i}"`,f.n,80))}<span class="mj-mv">${mueve('fmueve',d,i,nt,'la fase')}<button type="button" class="mj-b" data-mj="fquita"${d} aria-label="Quitar la fase ${i+1}" title="Quitar la fase"${nt>1?'':' disabled'}>✕</button></span></div>
      ${campo('Qué pasa <small>(para los jugadores)</small>',area(`data-mj-f="ft"${d}`,f.t,M.MAX.texto,2))}
      ${f.tiradas.map((t,k)=>{const e=`${d} data-t="${k}"`;return `<fieldset class="mj-te"><legend>Tirada ${k+1}</legend>
        <div class="mj-fcab">${campo('Nombre',inp(`data-mj-f="tn"${e} data-k="tn${i}.${k}"`,t.n,80,'placeholder="Aguantar la jarra"'))}<button type="button" class="mj-b" data-mj="tquita"${e} aria-label="Quitar la tirada ${k+1}" title="Quitar la tirada">✕</button></div>
        <div class="mj-fila">${campo('Se suma',`<select data-mj-f="th"${e}>${opsH(t.h)}</select>`)}${campo('Dados',inp(`data-mj-f="tdados"${e}`,t.dados,10,'spellcheck="false"'),'mj-corto')}${campo('Cómo se resuelve',`<select data-mj-f="tmodo"${e} data-k="tm${i}.${k}">${ops(M.MODOS,t.modo)}</select>`)}
          ${t.modo==='cd'?campo('CD',num(`data-mj-f="tcd"${e}`,t.cd,1,60),'mj-corto')+campo('Sube por ronda',num(`data-mj-f="tsube"${e}`,t.sube,0,20),'mj-corto'):''}</div>
        ${t.modo==='info'?'':`<div class="mj-fila">${campo('Si lo consigue',area(`data-mj-f="tok"${e}`,t.ok,500,1))}${campo('Si falla',area(`data-mj-f="tno"${e}`,t.no,500,1))}</div>`}
        <div class="mj-mesaop">${t.modo==='info'?'':`<label class="gm-chk"><input type="checkbox" data-mj-f="tpts"${e}${t.pts?' checked':''}><span>Cuenta para ganar o caer</span></label>`}<label class="gm-chk"><input type="checkbox" data-mj-f="tver"${e}${t.ver?' checked':''}><span>Sale en la ventana de mesa</span></label></div></fieldset>`;}).join('')}
      ${f.tiradas.length<M.MAX.tiradas?`<button type="button" class="gm-b" data-mj="tmas"${d} data-k="tmas${i}">Añadir tirada</button>`:''}</fieldset>`;}).join('')}
    ${nt<M.MAX.fases?'<button type="button" class="gm-b" data-mj="fmas" data-k="fmas">Añadir fase</button>':''}</form>`;
}
function pintaPie(j){
  const b=(a,t,p)=>`<button type="button" class="gm-b${p?' gm-prim':''}" data-mj="${a}">${t}</button>`;
  q('[data-mj-pie]').innerHTML=!j?'':G.edita?b('listo','Listo',1)+(G.nuevo&&!G.tocado?'':b('borra','Eliminar')):b('reinicia','Empezar de nuevo')+b('campana','A la campaña')+(j.app?b('copia','Hacer una copia'):b('edita','Editar')+b('copia','Duplicar'))+b('texto','Copiar texto');
}
function pintaHoja(){const j=G.edita||juego(),h=q('[data-mj-hoja]');h.innerHTML=!j?'':G.edita?editaHTML(j):juegaHTML(j);pintaPie(j);}
/* repinta la hoja sin perder el foco ni la altura por la que se iba */
function repinta(k){
  const h=q('[data-mj-hoja]');if(!h)return;const a=document.activeElement,f=k||(h.contains(a)&&a.dataset.k)||'',y=h.scrollTop,mas=()=>[...h.querySelectorAll('.mj-mas input')],v=mas().map(i=>i.value),en=k?-1:mas().indexOf(a);
  pintaHoja();h.scrollTop=y;
  mas().forEach((i,n)=>{if(v[n]!=null)i.value=v[n];});   // lo que se está escribiendo en «Otro» no se pierde
  const b=en>=0?mas()[en]:f&&[...h.querySelectorAll('[data-k]')].find(x=>x.dataset.k===f);
  if(b)b.focus({preventScroll:!k});
}
function pinta(){pintaLista();pintaHoja();}

/* ---------- la ventana de mesa ---------- */
const capasDe=n=>{const v=n&&mesaViva1(n);return v?v.capas.filter(M.esCapa):[];};
const enMesa=()=>G.mesa.que&&G.mesa.juego===G.sel&&capasDe(G.mesa.vent).length?G.mesa.que:'';
/* pone (o quita, con L vacía) el cartel sobre la escena de la ventana n sin tocar lo demás; también en lo que se prepara, si es la misma escena: si no, el siguiente «Enviar» lo quitaría */
function mesaPon(n,L,nombre=''){
  if(!n||!mesaVent(n).abierta)return false;
  if(!mesaViva1(n))return L.length?mesaVivaEdita(n,null,{nombre,fondo:'#14110d',capas:L}):true;
  const viva=MESA_VIVA[n].capas,b=n===MS.vent?MS:MS.otros[n],misma=!!b&&b.capas.some(x=>viva.some(y=>y.id===x.id));
  return mesaVivaEdita(n,C=>{
    const v=C===viva,resto=C.filter(c=>!M.esCapa(c));if(!v&&!misma)return;
    if(resto.length+L.length>40)return v?false:undefined;
    C.splice(0,C.length,...resto,...L.map(c=>({...c})));});
}
function mesaPinta(){const j=juego(),o=G.mesa;return !!j&&mesaPon(o.vent,M.mesa(j,partida(),{...o,nomH}),j.n);}
/* la partida ha cambiado: si su cartel sigue puesto, se pone al día */
function sigueMesa(){if(msApp()&&enMesa())mesaPinta();}

/* ---------- acciones ---------- */
function abre(id){
  sueltaEdicion();G.sel=id;G.edita=null;try{Store.set('mj-sel',id);}catch{}
  pinta();const h=q('[data-mj-hoja]');h.scrollTop=0;if(matchMedia('(max-width:899px)').matches)h.scrollIntoView();h.focus({preventScroll:true});
}
/* «Nuevo» no crea nada hasta que se escribe algo (PRODUCT.md): el borrador entra en la lista con el primer cambio */
function tocado(){const j=G.edita;if(!j)return;if(G.nuevo&&!G.tocado){G.tocado=true;pintaPie(j);}const n=M.norm(j),i=G.lista.findIndex(x=>x.id===j.id);if(i<0)G.lista.push(n);else G.lista[i]=n;guarda();pintaLista();}
function sueltaEdicion(){if(!G.edita)return;const id=G.edita.id;if(busca(id))G.sel=id;else if(!juego())G.sel=M.MODELOS[0].id;G.edita=null;G.nuevo=G.tocado=false;if(tg)guardaYa();}
function edita(j,nuevo){sueltaEdicion();G.edita=JSON.parse(JSON.stringify(j));if(nuevo)G.edita.n='';G.nuevo=!!nuevo;G.tocado=false;if(!nuevo)G.sel=j.id;pinta();q('[data-mj-hoja]').scrollTop=0;const i=q('[data-mj-f="n"]');if(i)i.focus();}
const lleno=()=>{if(G.lista.length<M.MAX.juegos)return false;toast('Hay '+M.MAX.juegos+' minijuegos: elimina alguno antes de crear otro');return true;};
async function aCampana(j){
  sesCarga();const ya=Notas.porNombre(CP,j.n);
  if(ya){const r=await Dlg.elige(`Ya hay una nota «${ya.nombre}» en la campaña.`,[{t:'Abrir la que hay'},{t:'Guardar otra igualmente'}]);if(r===null)return;if(r===0){location.hash=Notas.href(ya);return;}}
  const it=Notas.norm(M.nota(j,nomH));if(!it){toast('No se ha podido añadir a la campaña');return;}
  CP.push(it);_set_cpDirty(true);cpFlush();
  if(await Dlg.elige(`«${it.nombre}» ya está en «Puzzles y juegos» de la campaña. Solo lo ves tú.`,[{t:'Abrir la nota'}],{cancelar:'Seguir aquí'})===0)location.hash=Notas.href(it);
}
async function accion(b){
  const a=b.dataset.mj,j=juego();
  if(a==='abre'){abre(b.dataset.id);return;}
  if(a==='nuevo'){if(!lleno())edita(M.norm({n:'',fases:[{n:'',tiradas:[{}]}]}),true);return;}
  if(G.edita){editaAccion(a,b);return;}
  if(!j)return;
  if(a==='edita'){edita(j);return;}
  if(a==='copia'){if(lleno())return;const c=M.copia(j,j.app&&!G.lista.some(x=>x.n===j.n)?j.n:j.n.slice(0,70)+' (copia)');G.lista.push(c);guarda();edita(c);toast('Copia creada: ya puedes cambiarla');return;}
  if(a==='texto'){navigator.clipboard?.writeText(M.texto(j,nomH)).then(()=>toast('Copiado')).catch(()=>toast('No se ha podido copiar'));return;}
  if(a==='campana'){aCampana(j);return;}
  const P=partida(),p=P.gente.find(x=>x.id===b.dataset.p),F=faseDe(j,P);
  if(a==='tira'){const t=F.tiradas.find(x=>x.id===b.dataset.t);if(t)tira(t,p?[p.id]:null,b);return;}
  if(a==='mesa'){Object.assign(G.mesa,{que:b.dataset.que,juego:j.id});if(!mesaPinta()){G.mesa.que='';toast('No se ha podido enseñar: abre la ventana de mesa');}repinta();return;}
  if(a==='mesaquita'){mesaPon(G.mesa.vent,[]);G.mesa.que='';repinta('mesa:fase');return;}
  let foco='';
  if(a==='reinicia'){
    if((P.ronda>1||P.gente.some(x=>x.ok||x.no))&&!await Dlg.si('¿Empezar de nuevo? Se ponen a cero la ronda y el marcador; los participantes se quedan.',{aceptar:'Empezar de nuevo'}))return;
    G.partidas[j.id]=M.nueva(camp(),P.gente);
  }
  else if(a==='fase')P.fase=+b.dataset.i;
  else if(a==='sigue'){if(P.fase<j.fases.length-1)P.fase++;else{P.fase=0;P.ronda=Math.min(99,P.ronda+1);}foco='sigue';}
  else if(a==='ronda')P.ronda=Math.min(99,Math.max(1,P.ronda+ +b.dataset.d));
  else if((a==='ok'||a==='no')&&p)p[a]=Math.min(99,Math.max(0,p[a]+ +b.dataset.d));
  else if(a==='saca'&&p)M.quita(P,p.id);
  else if(a==='pj'){const f=fichas().find(x=>x.id===b.dataset.id);if(f&&P.gente.length<M.MAX.gente)P.gente.push(M.persona({n:f.nombre,pj:f.id}));}
  else return;
  guarda();repinta(foco);sigueMesa();
}
function editaAccion(a,b){
  const j=G.edita,i=+b.dataset.i,k=+b.dataset.t,f=j.fases[i];let foco='';
  if(a==='listo'){sueltaEdicion();pinta();q('[data-mj-hoja]').scrollTop=0;sigueMesa();q('[data-mj-hoja]').focus({preventScroll:true});return;}
  if(a==='borra'){Dlg.si(`¿Eliminar «${j.n||'este minijuego'}»?`,{peligro:true,aceptar:'Eliminar'}).then(ok=>{if(!ok||G.edita!==j)return;
    if(enMesa())mesaPon(G.mesa.vent,[]);G.lista=G.lista.filter(x=>x.id!==j.id);delete G.partidas[j.id];G.edita=null;G.nuevo=G.tocado=false;G.sel=(G.lista[0]||M.MODELOS[0]).id;guardaYa();pinta();toast('Minijuego eliminado');});return;}
  if(a==='fmas'){j.fases.push(M.fase({}));foco='fn'+(j.fases.length-1);}
  else if(a==='fquita'&&f&&j.fases.length>1){if((f.t||f.tiradas.some(t=>t.n))&&!b.dataset.si){Dlg.si(`¿Quitar la fase ${i+1} con sus tiradas?`,{peligro:true,aceptar:'Quitar'}).then(ok=>{if(ok&&G.edita===j){b.dataset.si='1';editaAccion(a,b);}});return;}j.fases.splice(i,1);foco='fmas';}
  else if(a==='fmueve'&&f){const d=+b.dataset.d,n=i+d;if(n<0||n>=j.fases.length)return;j.fases.splice(i,1);j.fases.splice(n,0,f);foco='fn'+n;}
  else if(a==='tmas'&&f){f.tiradas.push(M.tirada({}));foco='tn'+i+'.'+(f.tiradas.length-1);}
  else if(a==='tquita'&&f){f.tiradas.splice(k,1);foco='tmas'+i;}
  else return;
  tocado();repinta(foco);
}
const NUM={meta:[0,20],tope:[0,20],tcd:[1,60],tsube:[0,20]};
/* un campo del editor: al escribir se guarda; al salir de él (fin) se corrige lo que no vale */
function escribe(el,fin){
  const j=G.edita,k=el.dataset.mjF;if(!j||!k)return;const f=j.fases[+el.dataset.i],t=f&&f.tiradas[+el.dataset.t],o=t||f||j,c=t||f?k.slice(1):k;
  if(el.type==='checkbox')o[c]=el.checked;
  else if(NUM[k]){const n=Math.round(+el.value),ok=el.value!==''&&n>=NUM[k][0]&&n<=NUM[k][1];if(!ok){if(fin)el.value=o[c];return;}o[c]=n;}
  else if(k==='tdados'){if(!M.dado(el.value)){if(fin){toast('Escribe los dados así: 1d20, 2d6 o 3d4+1');el.value=o[c];}return;}o[c]=el.value;}
  else o[c]=el.value;
  tocado();if(k==='tmodo'&&fin)repinta('tm'+el.dataset.i+'.'+el.dataset.t);
}

/* ---------- enganche ---------- */
function engancha(){
  if(G.listo||!V())return;G.listo=true;
  V().addEventListener('click',e=>{const b=e.target.closest('[data-mj]');if(b)accion(b);});
  V().addEventListener('toggle',e=>{if(e.target.dataset&&e.target.dataset.mjAb)G.cerradas=!e.target.open;},true);
  V().addEventListener('input',e=>{if(e.target.dataset.mjF&&!e.target.matches('select,[type="checkbox"]'))escribe(e.target,false);});
  V().addEventListener('change',e=>{
    const el=e.target;
    if(el.dataset.mjF){escribe(el,true);return;}
    if(el.dataset.mjP){const P=partida(),p=P.gente.find(x=>x.id===el.dataset.p);if(!p)return;if(el.dataset.mjP==='v')p.v=el.value;else p.mod=M.persona({...p,mod:el.value}).mod;guarda();repinta();return;}
    if(el.dataset.mjM){const k=el.dataset.mjM;
      if(k==='vent'){const que=enMesa();if(que)mesaPon(G.mesa.vent,[]);G.mesa.vent=+el.value;if(que)mesaPinta();}else{G.mesa[k]=el.checked;sigueMesa();}repinta();}
  });
  V().addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(!f.matches('[data-mj-mas]'))return;
    const P=partida(),n=f.elements.n.value.trim();if(!n)return;if(P.gente.length>=M.MAX.gente){toast('Como mucho, '+M.MAX.gente+' participantes');return;}
    P.gente.push(M.persona({n,mod:f.elements.m.value}));guarda();f.elements.n.value='';f.elements.m.value='0';repinta();const i=q('.mj-mas [name="n"]');if(i)i.focus();sigueMesa();});
}
const aLaVista=()=>G.listo&&V()&&!V().hidden;
document.addEventListener('hdm-prefs',()=>{if(!G.listo||tg||G.edita)return;lee();if(!juego())G.sel=(G.lista[0]||M.MODELOS[0]).id;if(aLaVista()){pintaLista();repinta();}});   // llegan de otro dispositivo; sin pisar lo que se está escribiendo aquí
document.addEventListener('hdm-mesa',()=>{if(aLaVista()&&!G.edita&&!(document.activeElement&&document.activeElement.matches('#view-minijuegos .mj-gente :is(input,select)')))repinta();});   // se ha abierto o cerrado una ventana de mesa
addEventListener('pagehide',()=>{if(tg)guardaYa();});
function mjRuta(){
  if(esJug())return;sesCarga();engancha();if(!tg&&!G.edita)lee();
  if(!juego()){let s='';try{s=Store.get('mj-sel')||'';}catch{}G.sel=busca(s)?s:(G.lista[0]||M.MODELOS[0]).id;}
  pinta();
}
/* al salir, lo pendiente se guarda ya y el borrador sin tocar se descarta */
function mjSale(){if(!G.listo)return;if(G.edita)sueltaEdicion();if(tg)guardaYa();}
const mjEstado=()=>G;   // para los tests de navegador
export {mjRuta,mjSale,mjEstado};
