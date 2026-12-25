import '../campana/revisar-texto.js';   // cadena de evaluación (js/main.js): va tras «Revisar» y antes de menu-escritorio
import {$,esc,ic} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {esJug} from '../nucleo/jugador.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {PREFKEY} from '../nucleo/impresion.js';
import {CP,cpName} from '../campana/campana-datos.js';
import {sesCarga} from '../campana/sesiones-y-reloj.js';
import {mesaEst,mesaSonidoGen,msApp,msPuzleEn,msPuzlePon,msPuzleQuita,msSrc} from '../mesa/mesa-estudio.js';
import {MAX_PUZLES,pzConecta,pzDe,pzGuardaYa,pzLista,pzNombre,pzPon,pzQuita,pzToca} from './puzles-datos.js';
import {pzSuena} from './puzles-sonido.js';
/* ---------- Puzles: #puzles y #puzles/<id> (solo máster) ----------
   Un libro (plantilla-vista-puzles.js, css/puzles/libro-puzles.css) sobre dos núcleos puros: window.Puzles (reglas) y window.PuzlesDibujo (el tablero). Sin puzle elegido, a la izquierda se crea
   uno de los tipos o se abre uno guardado; con él, sus ajustes. A la derecha, el tablero, que se juega ahí mismo y, en la app de escritorio, se enseña en una ventana de mesa: es el mismo
   puzle, así que lo que se toca en un sitio se ve en el otro. A los jugadores solo les llega Puzles.vista. Todo se guarda solo (puzles-datos.js). */
const Z=window.Puzles,D=window.PuzlesDibujo,G={id:'',antes:null,vent:0,listo:false,pide:0};
const V=()=>$('#view-puzles'),q=s=>V()&&V().querySelector(s);
pzConecta({lee:()=>PREFS&&PREFS.puzles,pon:x=>{PREFS.puzles=x;},guarda:()=>{if(esJug())return;try{Store.set(PREFKEY,JSON.stringify(PREFS));}catch(e){console.warn('puzles: no se pudo guardar',e);toast('No se han podido guardar los puzles');}}});

const tipo=t=>Z.TIPOS.find(x=>x[0]===t),conjN=k=>(Z.CONJ.find(c=>c[0]===k)||['',''])[1],actual=()=>pzDe(G.id),aLaVista=()=>V()&&!V().hidden;
const opc=(L,v)=>L.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(t)}</option>`).join('');
const campo=(t,h)=>`<label class="gm-campo"><span>${t}</span>${h}</label>`,chk=(k,t,on)=>`<label class="gm-chk"><input type="checkbox" data-pzl-op="${k}"${on?' checked':''}><span>${t}</span></label>`;
const seg=(k,t,L,v)=>`<fieldset class="gm-seg"><legend class="gm-leyenda">${t}</legend>${L.map(([c,n])=>`<label><input type="radio" name="pzl-${k}" data-pzl-op="${k}" value="${c}"${c===v?' checked':''}><span>${n}</span></label>`).join('')}</fieldset>`;
const DIF=[[1,'Fácil'],[2,'Media'],[3,'Difícil']];
// un símbolo suelto, para botones: su trazo, o la letra
const sim=s=>{const t=Z.trazo(s);return t?`<svg class="pzl-sim" viewBox="0 0 60 100" aria-hidden="true"><path d="${t}"/></svg>`:`<b>${esc(s)}</b>`;};

/* ---------- la página izquierda ---------- */
const DIB={piezas:'M4 5h16v14H4zM9.3 5v14M14.7 5v14M4 12h16',serie:'M3 8h4v8H3zM10 8h4v8h-4zM17 8h4v8h-4z',orden:'M4 5h6v6H4zM14 5h6v6h-6zM4 14h6v6H4zM14 17h6M17.5 14.5 20 17l-2.5 2.5',codigo:'M4 8h4.5v8H4zM9.8 8h4.5v8H9.8zM15.5 8H20v8h-4.5zM5 5l1.2-1.5L7.5 5M11 5l1.2-1.5L13.400 5M16.5 5l1.2-1.5L19 5M5 19l1.2 1.5L7.5 19M11 19l1.2 1.5 1.2-1.5M16.5 19l1.2 1.5L19 19',
  anillos:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 3v7',luces:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7zM16.5 6v3M15 7.5h3M7.5 15v3M6 16.5h3',
  palancas:'M5 21V4h10v17M5 8h4M5 16h4M12 8h7M12 12h7M12 16h7M3 21h18',ganzua:'M3 5h18v14H3zM7 5v6M11 5v9M15 5v6M19 5v9M3 16h18',canal:'M3 7h7a3 3 0 0 1 3 3v4a3 3 0 0 0 3 3h5M3 11h5a1.5 1.5 0 0 1 1.5 1.5V15a6 6 0 0 0 6 6H21',balanza:'M12 4v16M8 20h8M4 7l16-1M4 7l-2.5 7h5zM20 6l-2.5 7h5z',parejas:'M4 4h7v9H4zM13 11h7v9h-7zM6 8.5h3M15 15.5h3',desliza:'M4 4h16v16H4zM4 12h16M12 4v16M14.5 16h3M16 14.5l1.5 1.5-1.5 1.5'};
function listaHTML(){
  const L=pzLista();
  return `<p class="gm-sub">Elige uno y sale hecho, con su solución. Después lo cambias a tu gusto.</p>
    <div class="pzl-tipos">${Z.TIPOS.map(([k,t,x])=>`<button type="button" class="pzl-tipo" data-pzl="nuevo" data-t="${k}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${DIB[k]}"/></svg><span><b>${t}</b><small>${x}</small></span></button>`).join('')}</div>
    ${L.length?`<section class="gm-sec" aria-labelledby="pzl-h-l"><h3 class="gm-h" id="pzl-h-l">Tus puzles</h3><ul class="pzl-lista">${L.map(p=>`<li><a href="#puzles/${p.id}"><b class="noi18n">${esc(pzNombre(p))}</b><small>${esc([p.n?tipo(p.t)[1]:'',conjN(p.conj),DIF[p.dif-1][1]].filter(Boolean).join(' · '))}${p.ok?' · Resuelto':p.ko?' · Sin intentos':p.mov?' · A medias':''}</small></a></li>`).join('')}</ul></section>`:''}`;
}
function imagenes(p){
  const L=CP.filter(i=>!i.id.startsWith('pub_')&&(i.img||i.tipo==='lugar'&&i.mapa)).map(i=>[i.id,cpName(i).slice(0,60)]).sort((a,b)=>a[1].localeCompare(b[1],'es')).slice(0,300);
  if(p.d.nid&&!L.some(x=>x[0]===p.d.nid))L.unshift([p.d.nid,'Una imagen de otra campaña']);
  return [['','El sello de la app'],...L];
}
/* lo propio de cada tipo */
const PROPIO={
  piezas:p=>campo('Imagen',`<select data-pzl-op="nid">${opc(imagenes(p),p.d.nid)}</select>`)+`<div class="pzl-dos">${p.d.gira?'':campo('Columnas',`<select data-pzl-op="c">${opc([2,3,4,5,6,7,8].map(n=>[n,n]),p.d.c)}</select>`)+campo('Filas',`<select data-pzl-op="f">${opc([2,3,4,5,6].map(n=>[n,n]),p.d.f)}</select>`)}${p.d.gira?campo('Piezas por lado',`<select data-pzl-op="c">${opc([2,3,4,5,6].map(n=>[n,n]),p.d.c)}</select>`):''}</div>`+chk('gira','También hay que girar las piezas',p.d.gira),
  desliza:p=>campo('Imagen',`<select data-pzl-op="nid">${opc(imagenes(p),p.d.nid)}</select>`)+`<div class="pzl-dos">${campo('Columnas',`<select data-pzl-op="c">${opc([2,3,4,5,6].map(n=>[n,n]),p.d.c)}</select>`)+campo('Filas',`<select data-pzl-op="f">${opc([2,3,4,5].map(n=>[n,n]),p.d.f)}</select>`)}</div>`,
  balanza:p=>chk('ver','Enseñar lo que pesa cada piedra',p.d.ver),palancas:()=>'',ganzua:()=>'',canal:()=>'',parejas:()=>'',
  serie:()=>'',orden:p=>chk('final','No avisar de los fallos hasta el final',p.d.final),codigo:p=>chk('ayuda','Cada intento dice cuántos símbolos aciertan',p.d.ayuda),
  anillos:p=>chk('une','Girar un anillo mueve también el siguiente',p.d.une),luces:()=>'',
};
function solHTML(p){
  const s=Z.solucion(p),ed=!!Z.MAX_SOL[p.t];if(!ed&&!s.t)return '';
  const texto=['letras','numeros'].includes(p.conj),max=Z.MAX_SOL[p.t];
  const tira=ed?`<ol class="pzl-sol">${p.d.sol.map((x,i)=>{const n=Z.nombreLargo(x),h=p.t==='serie'&&p.d.hue.includes(i);
    return `<li${h?' class="hue"':''}>${texto?`<span class="pzl-s">${sim(x)}</span>`:`<button type="button" class="pzl-s" data-pzl="cambia" data-i="${i}" aria-label="${esc(n)}: cambiar">${sim(x)}</button>`}${texto?'':`<small>${esc(Z.nombre(x))}</small>`}${p.t==='serie'?`<label class="pzl-hue"><input type="checkbox" data-pzl-hue="${i}"${h?' checked':''} aria-label="Falta el ${i+1}.º: ${esc(n)}"><span>Falta</span></label>`:''}</li>`;}).join('')}</ol>`
    +(texto?campo(p.conj==='letras'?'Escríbela tú'+(p.t==='orden'?', sin repetir letras':''):'Escríbela tú, con espacios',`<input type="text" class="noi18n" data-pzl-sol maxlength="60" autocomplete="off" spellcheck="false" value="${esc(p.d.sol.join(p.conj==='letras'?'':' '))}">`)
      :`<div class="pzl-mas"><button type="button" class="gm-b" data-pzl="mas"${p.d.sol.length>=max?' disabled':''}>Añadir uno</button><button type="button" class="gm-b" data-pzl="menos"${p.d.sol.length<=2?' disabled':''}>Quitar el último</button></div><div class="pzl-pal" data-pzl-pal hidden></div>`):'';
  return `<details class="pzl-det" data-pzl-det><summary>Solución</summary><div>${tira}${s.t?`<p class="gm-nota">${esc(s.t)}</p>`:''}</div></details>`;
}
function ajustesHTML(p){
  const [,t]=tipo(p.t),simb=Z.CON_CONJ.includes(p.t);
  return `<a class="pzl-atras" href="#puzles">${ic('prev')}Todos los puzles</a><h3 class="gm-h pzl-que">${t}</h3>
    ${campo('Nombre',`<input type="text" maxlength="80" class="noi18n" data-pzl-txt="n" value="${esc(p.n)}" placeholder="Sin nombre">`)}
    ${campo('Lo que leen los jugadores',`<textarea rows="3" maxlength="600" class="noi18n" data-pzl-txt="txt">${esc(p.txt)}</textarea>`)}
    <section class="gm-sec" aria-labelledby="pzl-h-f"><h3 class="gm-h" id="pzl-h-f">Cómo acaba</h3>
    ${campo('Al resolverlo',`<input type="text" maxlength="200" class="noi18n" data-pzl-txt="fin" value="${esc(p.fin)}" placeholder="¡Resuelto!">`)}
    ${campo('Al resolverlo se abre',`<select data-pzl-op="abre">${opc(Z.ABRE,p.abre)}</select>`)}
    ${campo(Z.CON_FALLOS.includes(p.t)?'Intentos':'Toques que pueden dar',`<input type="number" min="0" max="${Z.MAX_INTENTOS}" step="1" inputmode="numeric" data-pzl-op="max" value="${p.max||''}" placeholder="Sin límite">`)}
    ${p.max?campo('Al quedarse sin '+(Z.CON_FALLOS.includes(p.t)?'intentos':'toques'),`<input type="text" maxlength="200" class="noi18n" data-pzl-txt="mko" value="${esc(p.mko)}" placeholder="Se acabaron los intentos.">`):''}
    ${chk('son','Con sonidos',p.son)}</section>
    <section class="gm-sec" aria-labelledby="pzl-h-c"><h3 class="gm-h" id="pzl-h-c">Cómo es</h3>${seg('dif','Dificultad',DIF,p.dif)}
      ${simb?campo('Símbolos',`<select data-pzl-op="conj">${opc(Z.CONJ,p.conj)}</select>`):''}${PROPIO[p.t](p)}
      ${simb&&['runas','simbolos'].includes(p.conj)?chk('ley','Enseñar el nombre de cada símbolo',p.ley):''}
      ${campo('Aspecto',`<select data-pzl-op="tema">${opc(Z.TEMAS,p.tema)}</select>`)}</section>${solHTML(p)}`;
}
function pintaIzq(){
  const p=actual(),c=q('[data-pzl-izq]'),pie=q('[data-pzl-pieizq]'),ab=c.querySelector('[data-pzl-det][open]'),t=G.pinto===G.id?c.scrollTop:0,f=c.contains(document.activeElement)&&foco(document.activeElement);
  c.innerHTML=p?ajustesHTML(p):listaHTML();G.pinto=G.id;if(ab&&p){const d=q('[data-pzl-det]');if(d)d.open=true;}c.scrollTop=t;
  if(f){const e=c.querySelector(f);if(e)e.focus({preventScroll:true});}
  pie.hidden=!p;pie.innerHTML=p?`<button type="button" class="gm-b gm-prim" data-pzl="otro">${ic('d20')}Generar otro</button><button type="button" class="gm-b" data-pzl="deshace"${G.antes&&G.antes.id===p.id?'':' disabled'}>${ic('undo')}Deshacer</button><button type="button" class="gm-b" data-pzl="copia">${ic('copy')}Duplicar</button><button type="button" class="gm-b" data-pzl="borra">${ic('trash')}Eliminar</button>`:'';
}
// cómo volver a encontrar un control tras repintar
const foco=e=>{const d=e.dataset;return d.pzlOp?`[data-pzl-op="${d.pzlOp}"]`+(e.type==='radio'?`[value="${e.value}"]`:''):d.pzlHue?`[data-pzl-hue="${d.pzlHue}"]`:d.pzlSol!==undefined?'[data-pzl-sol]':d.pzl==='cambia'?`[data-pzl="cambia"][data-i="${d.i}"]`:d.pzl?`[data-pzl="${d.pzl}"]`:'';};

/* ---------- la página derecha: el tablero ---------- */
function pintaTablero(){
  const p=actual(),c=q('[data-pzl-tablero]'),viejo=c.querySelector('.pz');
  if(!p){c.innerHTML=`<div class="pzl-vacio">${ic('puzle')}<p>Aquí sale el puzle, para probarlo antes de enseñarlo.</p></div>`;q('[data-pzl-estado]').textContent='';return;}
  const v={...Z.vista(p),src:p.d.nid?msSrc(p.d.nid,true):''},n=D.pinta(v,{manda:true}),vuelve=D.foco(viejo),mismo=c.dataset.id===p.id;
  c.dataset.id=p.id;c.replaceChildren(n);if(mismo)D.anima(n,viejo);vuelve(n);
  q('[data-pzl-estado]').textContent=p.ok?'Resuelto'+(p.mov?' en '+p.mov+(p.mov===1?' toque':' toques'):''):p.ko?'Sin intentos: reinícialo para dar otra oportunidad':p.mov?p.mov+(p.mov===1?' toque':' toques')+(p.fal?', '+p.fal+(p.fal===1?' fallo':' fallos'):''):'Sin empezar';
}
function pintaPie(){
  const p=actual(),e=q('[data-pzl-pie]'),f=e.contains(document.activeElement)&&document.activeElement.dataset.pzl;e.hidden=!p;if(!p){e.innerHTML='';return;}
  let mesa='';
  if(msApp()){
    const L=mesaEst.abiertas||[],en=msPuzleEn(p.id);if(!L.includes(G.vent))G.vent=en[0]||L[0]||1;
    mesa=`<button type="button" class="gm-b gm-prim" data-pzl="ensena">${ic('pantalla')}${en.includes(G.vent)?'Está en la mesa':'Enseñar en la mesa'}</button>${L.length>1?`<label class="gm-campo pzl-vent"><span class="gm-sr">Ventana</span><select data-pzl-vent>${opc(L.map(n=>[n,'Ventana '+n]),G.vent)}</select></label>`:''}
      ${en.length?`<button type="button" class="gm-b" data-pzl="quita">Quitar de la mesa</button>`:`<button type="button" class="gm-b" data-pzl="encima"${L.includes(G.vent)?'':' disabled'} title="Lo pone sobre lo que ya enseña la ventana">Encima de la escena</button>`}`;
  }
  e.innerHTML=mesa+`<button type="button" class="gm-b" data-pzl="reinicia"${p.mov||p.ok?'':' disabled'}>${ic('undo')}Reiniciar</button><button type="button" class="gm-b" data-pzl="resuelve"${p.ok?' disabled':''}>Dar por resuelto</button>`;
  if(f){const b=e.querySelector(`[data-pzl="${f}"]:not(:disabled)`);if(b)b.focus({preventScroll:true});}
}
const pinta=()=>{pintaIzq();pintaTablero();pintaPie();};

/* ---------- cambiarlo ---------- */
/* las opciones con las que se generó: para sacar otro igual, o con una distinta. mas.d: lo propio del tipo */
const opDe=p=>({dif:p.dif,conj:p.conj,tema:p.tema,ley:p.ley,...(p.t==='piezas'?{c:p.d.c,f:p.d.f,gira:p.d.gira,nid:p.d.nid,ar:p.d.ar}:p.t==='orden'?{final:p.d.final}:p.t==='codigo'?{ayuda:p.d.ayuda}:p.t==='anillos'?{une:p.d.une}:p.t==='balanza'?{ver:p.d.ver}:p.t==='desliza'?{c:p.d.c,f:p.d.f,nid:p.d.nid,ar:p.d.ar}:{})});
/* otro puzle en el mismo sitio: conserva el id, el nombre, el mensaje y el enunciado si lo ha escrito el máster */
function regenera(p,mas={}){
  const n=Z.nuevo(p.t,{...opDe(p),...mas});G.antes=p;
  pzPon({...n,id:p.id,n:p.n,fin:p.fin,mko:p.mko,max:p.max,abre:p.abre,son:p.son,...(p.auto?{}:{txt:p.txt,auto:false})});pinta();
}
const pon=p=>{pzPon(p);pinta();};
function opcion(k,el){
  const p=actual();if(!p)return;const v=el.type==='checkbox'?el.checked:el.value;
  if(k==='tema'||k==='ley'||k==='abre'||k==='son')return pon({...p,[k]:v});
  if(k==='max')return pon(Z.reinicia({...p,max:Math.min(Z.MAX_INTENTOS,Math.max(0,Math.trunc(+v)||0))}));
  if(k==='ver')return pon(Z.reinicia({...p,d:{...p.d,ver:v}}));
  if(k==='final')return pon(Z.reinicia({...p,d:{...p.d,final:v}}));
  if(k==='ayuda')return pon(Z.reinicia({...p,d:{...p.d,ayuda:v}}));
  if(k==='dif')return regenera(p,{dif:+v,...(['piezas','desliza'].includes(p.t)?{c:undefined,f:undefined}:p.t==='anillos'?{une:undefined}:{})});
  if(k==='conj')return regenera(p,{conj:v,ley:undefined});
  if(k==='c'||k==='f')return regenera(p,{[k]:+v});
  if(k==='gira')return regenera(p,{gira:v,...(v?{c:Math.min(6,p.d.c)}:{})});
  if(k==='une')return regenera(p,{une:v});
  if(k==='nid')return ponImagen(p,v);
}
/* la proporción del tablero es la de la imagen: hay que cargarla para saberla */
async function ponImagen(p,nid){
  const n=++G.pide,src=nid?msSrc(nid,true):'';let ar=1.5;
  if(nid){const im=new Image();im.src=src;try{await im.decode();ar=im.naturalWidth/im.naturalHeight;}catch{toast('Esa imagen no se puede leer');pintaIzq();return;}}
  const a=pzDe(p.id);if(n!==G.pide||!a)return;
  pzPon({...a,d:{...a.d,nid,ar:a.d.gira?1:Math.min(2.6,Math.max(.4,ar))}});if(G.id===a.id)pinta();
}
function solucionA(L,aviso){
  const p=actual(),n=p&&Z.conSol(p,L);if(!n){toast(aviso||'Así no vale: hacen falta al menos dos símbolos'+(p&&p.t==='orden'?' y ninguno repetido':''));pintaIzq();return;}
  G.antes=p;const d=p.auto&&p.t!=='serie';pon({...n,...(d?{txt:'',auto:true}:{})});
  if(d)toast('El enunciado era de la solución anterior: escribe el tuyo',5000);
}
function solTexto(el){
  const p=actual();if(!p)return;const m=Z.MAX_SOL[p.t],x=el.value.toUpperCase();
  const L=p.conj==='letras'?[...x.replace(/\s/g,'')]:x.split(/[\s,;]+/).filter(Boolean);
  if(L.join()===p.d.sol.join())return;
  if(L.length>m||!L.every(Z.simOk))return solucionA([],L.length>m?'Caben '+m+' como mucho':'Hay algo que no se puede tallar');
  solucionA(L);
}
/* la paleta, para cambiar el símbolo i de la solución (o añadir el último) */
function paleta(i){
  const p=actual(),c=q('[data-pzl-pal]');if(!p||!c)return;c.hidden=false;
  c.innerHTML=Z.paleta(p.conj).map(s=>`<button type="button" data-pzl="pon" data-i="${i}" data-s="${s}" aria-pressed="${p.d.sol[i]===s}" title="${esc(Z.nombreLargo(s))}" aria-label="${esc(Z.nombreLargo(s))}">${sim(s)}</button>`).join('');
  (c.querySelector('[aria-pressed="true"]')||c.firstElementChild).focus();
}

/* ---------- enganche ---------- */
const HAZ={
  nuevo:b=>{const p=Z.nuevo(b.dataset.t,{conj:b.dataset.t==='serie'?'numeros':'runas'});if(!pzPon(p)){toast('Caben '+MAX_PUZLES+' puzles: elimina alguno');return;}location.hash='#puzles/'+p.id;},
  otro:p=>regenera(p),
  deshace:()=>{const a=G.antes;if(!a)return;G.antes=null;pon(a);},
  copia:p=>{const n={...JSON.parse(JSON.stringify(Z.reinicia(p))),id:Z.nuevo('luces').id,n:(pzNombre(p)+' (copia)').slice(0,80)};if(!pzPon(n)){toast('Caben '+MAX_PUZLES+' puzles: elimina alguno');return;}location.hash='#puzles/'+n.id;},
  borra:async p=>{if(!await Dlg.si(`¿Eliminar «${pzNombre(p)}»?`,{aceptar:'Eliminar'}))return;if(msApp())msPuzleQuita(p.id);pzQuita(p.id);location.hash='#puzles';},
  reinicia:p=>pon(Z.reinicia(p)),resuelve:p=>{suena(p,'listo');pon(Z.resuelve(p));},
  cambia:(p,b)=>paleta(+b.dataset.i),mas:p=>paleta(p.d.sol.length),menos:p=>solucionA(p.d.sol.slice(0,-1)),
  pon:(p,b)=>{const L=[...p.d.sol];L[+b.dataset.i]=b.dataset.s;solucionA(L,p.t==='orden'?'Ese símbolo ya está: en este puzle no se repiten':undefined);const c=q(`[data-pzl="cambia"][data-i="${b.dataset.i}"]`);if(c)c.focus();},
  ensena:p=>{if(!msPuzlePon(G.vent,p.id))toast('No se ha podido enseñar');pintaPie();},
  encima:p=>{if(!msPuzlePon(G.vent,p.id,{capa:true}))toast('No cabe nada más en esa escena');pintaPie();},
  quita:p=>{msPuzleQuita(p.id);pintaPie();},
};
function engancha(){
  if(G.listo||!V())return;G.listo=true;
  V().addEventListener('click',e=>{const b=e.target.closest('[data-pzl]');if(!b)return;const a=b.dataset.pzl;if(a==='nuevo')return HAZ.nuevo(b);const p=actual();if(p)HAZ[a](p,b);});
  V().addEventListener('change',e=>{const t=e.target,d=t.dataset;
    if(d.pzlOp)opcion(d.pzlOp,t);else if(d.pzlSol!==undefined)solTexto(t);else if(d.pzlVent!==undefined){G.vent=+t.value;pintaPie();}
    else if(d.pzlHue){const n=Z.conHueco(actual(),+d.pzlHue);if(n)pon(n);else{toast('Tiene que faltar al menos uno, y no todos');pintaIzq();}}});
  V().addEventListener('input',e=>{const k=e.target.dataset.pzlTxt,p=k&&actual();if(!p)return;pzPon({...p,[k]:e.target.value,...(k==='txt'?{auto:false}:{})});pintaTablero();});
  D.engancha(q('[data-pzl-tablero]'),z=>{if(G.id)pzToca(G.id,z);});
}
const suena=(p,q)=>{if(!p.son)return;const g=mesaSonidoGen();pzSuena(q,g.mudo?0:g.vol/100,p.abre);};   // con el volumen general de la mesa
// lo que se toca, aquí o en la mesa. Con el libro cerrado, solo se avisa de que ha acabado
document.addEventListener('hdm-puzle',e=>{const {id,paso}=e.detail,p=paso&&!esJug()&&pzDe(id);if(!p)return;suena(p,paso);
  if(aLaVista()&&id===G.id){pintaTablero();pintaPie();}else if(paso==='listo'||paso==='fin')toast((paso==='listo'?'Puzle resuelto: ':'Se han quedado sin intentos: ')+pzNombre(p),6000);});
document.addEventListener('hdm-mesa',()=>{if(aLaVista())pintaPie();});   // se ha abierto o cerrado una ventana de mesa
/* al entrar: r, lo que va tras #puzles/ */
function pzRuta(r){
  if(esJug())return;sesCarga();engancha();const id=String(r||'').split('/')[0];
  if(id&&!pzDe(id)){location.replace('#puzles');return;}
  if(G.id!==id)G.antes=null;G.id=id;pinta();
}
const pzSale=()=>pzGuardaYa();
export {pzRuta,pzSale};
