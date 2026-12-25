/* ===== Ventanas en un dispositivo: código QR (SOLO la app de escritorio; la pide js/nucleo/arranque.js con cargaSoloApp('mandos',{css:true})) =====
   Una ventana de mesa (1 a 8) puede abrirse en un móvil o un iPad en vez de en un monitor: se escanea el QR y se abre mando.html (js/mando/mando.js), sin cuenta ni instalación.
   Dos clases: «master» (lo maneja el máster: combate, grupo, fichas, escenas y sonido) y «ver» (para los jugadores: solo lo publicado o enviado a la mesa; lo único que pueden
   tocar es su tirada, cuando el máster la pide con js/solo-app/pedir.js).
   Es para una pantalla que mira toda la mesa; el móvil de cada jugador, con su personaje y lo que es solo para él, es otra cosa (js/solo-app/moviles.js).
   - La app manda: tiene los datos, los enseña y hace los cambios (js/solo-app/mandos-acciones.js). El dispositivo solo pide.
   - Un dispositivo tiene varias PANTALLAS (js/solo-app/pantallas-core.js; se eligen en js/solo-app/mandos-pantallas.js) y solo recibe lo que necesita la que tiene delante.
     Si la app se cierra, el dispositivo no ve nada.
   - En vivo en los dos sentidos: cada CADA ms se compara lo que ve cada dispositivo con lo de ahora y se manda solo la parte que ha cambiado (también lo que
     cambia porque otra persona ha tocado la campaña); lo que se pulsa fuera llega como acción y la app se repinta como si se hubiera pulsado en ella.
   - El canal va cifrado y la clave solo está en el QR (js/mando/canal.js). Los enlaces se guardan en este equipo (localStorage, no en la cuenta) y valen hasta que se quitan o se renuevan. */
import {$,AB,CLABEL,ic,mod,SECS,SIZE,sgn,tr,TYPE} from '../nucleo/utilidades-iniciales.js';
import {cTpl,laMax,lrMax,vars} from '../compendio/bestiario-datos.js';
import {state,undoStack} from '../combate/estado-combate.js';
import {esPer,fac,fueraCb,get,muerta,sinTurno,toast} from '../combate/combate.js';
import {esAmb,CUL,mesaEst,mesaGrupoData,mesaPanelRender,mesaVent,mesaIniData,mesaSonidoGen,mesaViva1,MS,msEscenaDe,msEstado,msGrupoOn,msLoad,msNom,msVentana,msVentLista,msVentTabs,tacId} from '../mesa/mesa-estudio.js';
import {ambLibCarga} from '../mesa/mesa-estudio-inspector.js';
import {mesaResultado} from '../mesa/mesa-estudio-acciones.js';
import {mesaAlDado,mesaDispPon,mesaEsDisp,mesaEsMonitor,mesaUltimo,mesaVersion} from '../mesa/mesa-envio.js';
import {pjStatM} from '../personajes/personajes-motor.js';
import {pjGet} from '../personajes/personajes.js';
import {esJug} from '../nucleo/jugador.js';
import {nombreCampVisible,SB,SB_USER} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {WEB_URL} from '../cuenta/claves-cuenta.js';
import {abreCanal,nuevoId,nuevoSecreto,valeSecreto} from '../mando/canal.js';
import {mtCoord,mtFijaId} from '../combate/mapas-tacticos.js';
import {xpAndado} from '../combate/mapa-exploracion.js';
import {dialogo,ejecuta} from './mandos-acciones.js';
import {cada,esPublica,IMGS,pArte,pCuentas,pDados,pNotas,pOrdenj,reducida,ref} from './mandos-datos.js';
import {abrePantallas} from './mandos-pantallas.js';
import {cambiaModo,norm,paraModo,partesDe} from './pantallas-core.js';
import qrcode from '../../vendor/qrcode-generator/qrcode.js';

const CLAVE='hdm-mandos-v1',CADA=250,LATIDO=5000,VIDA=26000,MAX_CLI=6;
const SES=nuevoId();   // esta sesión de la app: una orden de otra sesión no vale
let L=[];   // {id, vent, nombre, modo, pant (sus pantallas), secreto, canal, cli: Map(dispositivo → {…}), dado}
const enlace=m=>WEB_URL+'/mando.html#k='+m.secreto;
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(L.map(({id,vent,nombre,modo,secreto,pant})=>({id,vent,nombre,modo,secreto,pant}))));}catch{}};
const lee=()=>{try{const l=JSON.parse(localStorage.getItem(CLAVE)||'[]'),v=new Set();
  return (Array.isArray(l)?l:[]).filter(m=>m&&valeSecreto(m.secreto)&&Number.isInteger(m.vent)&&m.vent>=1&&m.vent<=8&&!v.has(m.vent)&&v.add(m.vent)).map(m=>nuevo(m.vent,m));}catch{return [];}};
const nuevo=(vent,o={})=>({id:String(o.id||nuevoId(6)).slice(0,20),vent,nombre:String(o.nombre||'').slice(0,40),modo:o.modo==='ver'?'ver':'master',secreto:o.secreto||nuevoSecreto(),pant:norm(o.pant,o.modo),canal:null,cli:new Map(),dado:null,mom:null});
const de=n=>L.find(m=>m.vent===n)||null;
const vivos=m=>[...m.cli.values()];

/* ---------- lo que se ve: un trozo de estado por página ---------- */
const pausado=()=>esJug()?'La app está en la vista de jugador.':!$('#lockscr').hidden?'La app está bloqueada. Desbloquéala para seguir.':'';
const conds=c=>(c.conds||[]).map(x=>({k:x.key,t:(CLABEL[x.key]||x.label||'')+(x.lvl?' '+x.lvl:''),r:x.rounds??null}));
/* dónde está en el mapa y lo que lleva andado en su turno; sin casilla, nada: el dispositivo no le pone los botones de moverla */
const enMapa=c=>c.pos&&state.mapa?{cas:mtCoord(c.pos.x,c.pos.y),and:xpAndado(c)}:{};
function pCombate(){
  const d=dialogo();
  return {act:!!state.active,ronda:state.round,turno:state.active?state.order[state.turnIdx]||'':'',des:undoStack.length>0,per:esPer(),dlg:d?{txt:d.txt,bot:d.bot}:null,
    lista:state.order.map(id=>{const c=get(id);if(!c||fueraCb(c)||sinTurno(c))return null;const m=c.fid?null:cTpl(c);
      return {id,n:c.name,pg:c.hp,max:c.maxHp,tmp:c.temp||0,ca:c.ac??null,ini:c.init??null,col:fac(c.factionId).color,oc:!!c.oculto,cae:c.hp<=0,mu:muerta(c),con:conds(c),pj:!!(c.fid||c.pcId),ds:c.ds||0,df:c.df||0,la:m&&laMax(m)?[c.la,laMax(m)]:null,...enMapa(c)};}).filter(Boolean)};
}
function pGrupo(){
  const L0=mesaGrupoData().lista;
  return {lista:L0.map(j=>{const c=state.creatures.find(x=>x.fid===j.id);return {...j,con:c?conds(c):[]};})};
}
function pFicha(id){
  const c=get(id&&id!=='turno'?id:state.active?state.order[state.turnIdx]:state.order[0]);if(!c)return {vacia:true};
  let m=null;if(c.fid){const s=pjGet(c.fid);m=s?pjStatM(s.f):null;}else m=cTpl(c);
  const o={id:c.id,n:c.name,pg:c.hp,max:c.maxHp,tmp:c.temp||0,con:conds(c)};
  if(!m)return {...o,sin:true,ca:c.ac??null,notas:String(c.notes||'').slice(0,1500)};
  const lin=(l,v)=>v||v===0?[[l,String(v)]]:[];
  return {...o,m:m.n,sub:m.tyl||[tr(TYPE,m.ty||''),tr(SIZE,m.sz||'').toLowerCase(),m.al||''].filter(Boolean).join(' · '),ca:String(m.ac??c.ac??'–'),vel:m.sp||'',ini:sgn(m.in??c.initBonus??0),pen:m.pen||0,
    ab:(m.ab||[10,10,10,10,10,10]).map((v,i)=>[AB[i],v,mod(v),m.sv?m.sv[i]:mod(v)]),
    lin:[...lin('Habilidades',m.sk),...lin('Vulnerabilidades',m.vu),...lin('Resistencias',m.re),...lin('Inmunidades',m.im),...lin('Sentidos',[m.se,m.pp!=null?'Percepción pasiva '+m.pp:''].filter(Boolean).join('; ')),...lin('Idiomas',m.la),...lin('VD',m.cr)],
    la:laMax(m)?[c.la,laMax(m)]:null,lr:lrMax(m)?[c.lr,lrMax(m)]:null,
    sec:SECS.map(([k,t])=>[t,(m[k]||[]).map(a=>{const tag=String(a[2]||''),dia=/(\d+)\/(?:Day|día)/i.exec(tag);
      return {n:a[0],t:String(vars(a[1],m)||''),tag:tag.replace('Recharge','Recarga'),dia:dia?[c.uses[a[0]]||0,+dia[1]]:null,gas:tag&&!dia?!!c.used[a[0]]:null};})]).filter(s=>s[1].length),
    spc:m.spc?{cd:m.spc.dc??null,atk:m.spc.atk??null,l:(m.spc.list||[]).slice(0,80)}:null};
}
const QUE={escena:'Escena',nada:'Vacía',iniciativa:'Orden de iniciativa',imagen:'Imagen',aviso:'Aviso'};
const ventanas=()=>(mesaEst.abiertas||[]).map(n=>{const v=mesaVent(n);return {n,t:v.que==='escena'||v.que==='imagen'?v.titulo||QUE[v.que]:QUE[v.que]||'',telon:!!v.telon,disp:mesaEsDisp(n)};});
/* si la ventana enseña el mapa táctico que está en foco, las fichas que se pueden mover: la elegida en la app o, sin elegir, la del turno */
function pFichas(v,e){
  if(!state.mapa||!e||!e.capas.some(c=>c.visible&&c.tipo==='mapa'&&c.mt&&tacId(c,v)===state.mapaFoco))return null;
  const L=state.creatures.filter(c=>c.pos),de=id=>L.find(c=>c.id===id),s=de(state.expanded)||state.active&&de(state.order[state.turnIdx])||null;
  return {l:L.map(c=>[c.id,c.name]),sel:s?{id:s.id,...enMapa(s)}:null};
}
function pEscena(v){
  const e=mesaViva1(v),b=v===MS.vent?MS:MS.otros[v];
  return {v,vents:ventanas(),mv:pFichas(v,e),capas:e?[...e.capas].reverse().map(c=>({id:c.id,tipo:c.tipo,n:msNom(c),on:c.visible})):[],
    cu:CUL.map(c=>({id:c.id,n:c.n,corre:!!c.corre})),pl:MS.pl.map(p=>({id:p.id,n:p.nombre})),bor:!!(b&&b.capas.length)};
}
function pSonido(){
  return {vents:ventanas().filter(x=>mesaEsMonitor(x.n)).map(x=>{const e=mesaViva1(x.n);return {n:x.n,t:x.t,telon:x.telon,esc:!!e,capas:e?e.capas.filter(esAmb).map(c=>({id:c.id,on:c.sonido,vis:c.visible,vol:c.volumen,f:c.fuente==='archivo'?c.archivo:c.credito||c.url})):[]};}),
    amb:(MS.amb||[]).filter(a=>a.sonido||a.visual).map(a=>({id:a.id,n:a.n})),gen:mesaSonidoGen()};
}

/* ---------- lo que enseña una ventana, listo para salir de la app: sin nada oculto y con las imágenes aparte ----------
   Las imágenes no van en el mensaje: van sus nombres y el dispositivo pide, reducidas, las que no tiene (ref e IMGS, js/solo-app/mandos-datos.js) */
const listaIni=p=>({...p,lista:(p.lista||[]).map(e=>e.oculto?{n:'Enemigo oculto',actual:e.actual,caido:false,color:'#888888',tok:'',oculto:true}:{...e,tok:ref(e.tok,96)})});
const HTTPS=/^https:\/\/[^\s"'<>\\]{4,480}$/,ES_IMG=/\.(?:gif|webp|png|jpe?g|avif|apng)(?:[?#].*)?$/i;
// los vídeos de un mapa: a un dispositivo solo le llegan los de un enlace; los de la carpeta del equipo no salen de él, y queda la imagen del mapa
const medEnlace=m=>({...m,...Object.fromEntries(['fondo','medio','sobre'].map(k=>[k,(m[k]||[]).filter(i=>HTTPS.test(i.src))]))});
function limpia(p){
  if(p.tipo==='imagen')return {tipo:'imagen',titulo:p.titulo||'',src:ref(p.src,1400)};
  if(p.tipo==='iniciativa')return listaIni(p);
  if(p.tipo!=='escena')return p;
  return {...p,fsrc:ref(p.fsrc,1400),capas:p.capas.filter(c=>c.visible!==false).map(c=>{
    if(c.tipo==='imagen')return {...c,src:ref(c.src,1400)};
    if(c.tipo==='mapa')return {...c,src:c.tac&&HTTPS.test(c.src||'')?c.src:ref(c.src,1400),...(c.areas?{areas:ref(c.areas,1400)}:{}),...(c.imgs&&c.imgs.length?{imgs:c.imgs.map(i=>({...i,src:HTTPS.test(i.src)?i.src:ref(i.src,256)}))}:{}),...(c.med?{med:medEnlace(c.med)}:{}),tokens:(c.tokens||[]).filter(t=>!t.oculto).map(t=>({...t,src:ref(t.src,96)}))};
    if(esAmb(c)){const u=c.visual==='url'&&HTTPS.test(c.vurl||'')?c.vurl:'';return {tipo:c.tipo,id:c.id,x:c.x,y:c.y,w:c.w,h:c.h,op:c.op,visible:true,mezcla:c.mezcla,vsrc:u,vtipo:ES_IMG.test(u)?'imagen':'video',...(c.tipo==='carga'?{src:ref(c.src,1400),t:c.t,mov:c.mov,dado:c.dado}:{})};}   // el sonido suena en la mesa, no en el dispositivo
    return typeof c.src==='string'?{...c,src:ref(c.src,1400)}:c;})};
}
const LIM=new Map();   // lo limpio de cada ventana, mientras no cambie nada en la mesa
function pMesa(v){
  const ver=mesaVersion(),x=LIM.get(v);if(x&&x.ver===ver)return x.r;
  const u=mesaUltimo(v),r={mesa:JSON.stringify(limpia(u.mesa)),ini:u.ini?JSON.stringify({...listaIni(u.ini),abrir:false}):'null',cu:JSON.stringify(u.cuentas||null),telon:JSON.stringify(u.telon||null)};
  LIM.set(v,{ver,r});return r;
}
/* una escena guardada, para una pantalla propia: con sus datos vivos y sin tocar ninguna ventana. El orden, el grupo y las cuentas, solo si la escena los enseña */
const pEscenaDe=(id,v)=>cada('esc|'+id+'|'+v,700,()=>{
  const p=MS.pl.find(x=>x.id===id),e=p&&msEscenaDe(p.esc,v);if(!e)return {mesa:'{"tipo":"limpiar"}',ini:'null',cu:'null',telon:'null',grp:'null'};
  const hay=(...t)=>e.capas.some(c=>t.includes(c.tipo)),cids=new Set(e.capas.filter(c=>c.tipo==='cuentas').map(c=>c.cid)),cu=CUL.filter(c=>c.mesa||cids.has(c.id));
  return {mesa:JSON.stringify(limpia({...e,tipo:'escena',fundido:0})),ini:hay('iniciativa','turno')?JSON.stringify({...listaIni(mesaIniData(mtFijaId(v))),abrir:false}):'null',
    cu:hay('cuentas')?JSON.stringify({tipo:'cuentas',lista:Cuentas.paraMesa(cu.map(c=>({...c,mesa:true})),Date.now()).map((x,i)=>({...x,id:cu[i].id}))}):'null',
    telon:'null',grp:hay('grupo')?JSON.stringify({tipo:'grupo',lista:mesaGrupoData().lista}):'null'};
});

const CAT=JSON.stringify(Object.entries(CLABEL));   // los estados que se pueden poner
/* ---------- partes de cada dispositivo y envío de lo que cambia ---------- */
const pantDe=m=>paraModo(m.pant,m.modo,{nota:m.modo==='ver'?esPublica:()=>true,escena:id=>MS.pl.some(p=>p.id===id)});
/* el grupo para los jugadores: lo que se ha elegido enseñar, y sin los estados que apunta el máster */
function pGrupoVer(bl){
  const b=bl.filter(x=>x.t==='grupo'),on=k=>b.some(x=>x[k]);
  return {lista:mesaGrupoData().lista.map(j=>({...j,con:[],...(on('pg')?{}:{pg:null,max:null,tmp:0}),...(on('ca')?{}:{ca:null}),...(on('esp')?{}:{esp:[],pacto:null}),...(on('rec')?{}:{rec:[]})}))};
}
function partes(m,c){
  const off=pausado();if(off)return {off:JSON.stringify(off)};
  const ver=m.modo==='ver',P=pantDe(m),pt=P.find(x=>x.id===c.pag)||P[0],bl=pt.bl||[],v=ver?m.vent:c.v||m.vent;
  const p={off:'""',pant:JSON.stringify(P.map(x=>({id:x.id,n:x.n,t:x.t,...(x.bl?{bl:x.bl}:{})}))),pag:JSON.stringify(pt.id)};
  const PON={
    mesa:()=>{if(pt.t==='escena')Object.assign(p,pEscenaDe(pt.pl,v));
      else{Object.assign(p,pMesa(v));p.grp=msGrupoOn()?JSON.stringify({tipo:'grupo',lista:mesaGrupoData().lista}):'null';}
      p.dado=JSON.stringify(m.dado);p.mom=JSON.stringify(m.mom?{...m.mom,src:ref(m.mom.src,1000)}:null);},
    cat:()=>{p.cat=CAT;},
    combate:()=>{p.combate=JSON.stringify(pCombate());},
    ficha:()=>{p.ficha=JSON.stringify(pFicha(c.ficha));},
    grupo:()=>{p.grupo=JSON.stringify(ver?pGrupoVer(bl):pGrupo());},
    escena:()=>{p.escena=JSON.stringify(pEscena(v));},
    sonido:()=>{p.sonido=JSON.stringify(pSonido());},
    ordenj:()=>{p.ordenj=JSON.stringify(pOrdenj(v));},
    notas:()=>{p.notas=JSON.stringify(pNotas([...bl.filter(b=>b.t==='nota').map(b=>b.nid),...(!ver&&bl.some(b=>b.t==='notas')?[c.nv]:[])],ver));},
    arte:()=>{p.arte=JSON.stringify(pArte([...bl.filter(b=>b.t==='arte').flatMap(b=>b.nids),...(!ver&&c.nv&&bl.some(b=>b.t==='galeria')?[c.nv]:[])],ver));},   // y la que se está viendo en grande en el buscador
    cuentas:()=>{p.cuentas=JSON.stringify(pCuentas(ver));},
    dados:()=>{p.dados=JSON.stringify(pDados(ver));},
  };
  for(const k of partesDe(pt,m.modo))PON[k]();
  return p;
}
function pone(m,c,todo){
  if(!m.canal||!m.canal.vivo()||m.canal.cola()>6)return;   // si la red va lenta no se amontona: se manda lo último cuando haya hueco
  const P=partes(m,c),d={};let n=0;
  for(const k in P)if(todo||c.env[k]!==P[k]){d[k]=JSON.parse(P[k]);c.env[k]=P[k];n++;for(const x of P[k].match(/"i\d+"/g)||[])c.refs.add(x.slice(1,-1));}
  const ya=Date.now();
  if(n)c.n++;else if(ya-c.lat<LATIDO)return;
  c.lat=ya;m.canal.manda({t:'est',para:c.id,s:SES,ya,n:c.n,todo:!!todo,modo:m.modo,vent:m.vent,nombre:m.nombre,p:d});
}
function tic(){
  const ya=Date.now();
  for(const m of L){
    for(const c of vivos(m))if(ya-c.visto>VIDA){m.cli.delete(c.id);cambiaCli();}
    for(const c of vivos(m))try{pone(m,c);}catch(e){console.warn('mando',e);}
  }
}
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f<>]/g,' ').trim().slice(0,n):'';
async function llega(m,o){
  if(typeof o.c!=='string'||!/^[\w-]{6,24}$/.test(o.c))return;
  let c=m.cli.get(o.c);
  if(o.t==='adios'){if(c){m.cli.delete(o.c);cambiaCli();}return;}
  if(o.t==='hola'){
    const nue=!c;
    if(nue){if(m.cli.size>=MAX_CLI)return;c={id:o.c,n:0,env:{},lat:0,hechas:new Map(),refs:new Set()};m.cli.set(o.c,c);}
    c.visto=Date.now();c.nom=txt(o.nom,30)||'Dispositivo';c.pag=txt(o.pag,40);c.nv=txt(o.nv,80);c.ficha=txt(o.ficha,60);c.v=Number.isInteger(o.v)&&o.v>=1&&o.v<=8?o.v:0;
    if(nue){toast(c.nom+' conectado a la ventana '+m.vent,4000);cambiaCli();}
    pone(m,c,nue||o.todo===true||o.s!==SES);return;
  }
  if(!c||o.s!==SES)return;   // de otra sesión de la app: el dispositivo volverá a saludar
  c.visto=Date.now();
  if(o.t==='img'){   // los jugadores, solo las que se les han enseñado
    for(const id of (Array.isArray(o.ids)?o.ids:[]).slice(0,40)){const x=(m.modo!=='ver'||c.refs.has(id))&&IMGS.get(id);if(x)m.canal.manda({t:'img',para:c.id,s:SES,id,src:await reducida(x)});}
    return;}
  if(o.t==='dado'){   // los dados han caído en la pantalla del dispositivo: cuenta el primero que contesta
    if(m.dado&&o.id===m.dado.id&&!m.dado.hecho&&o.r&&Number.isFinite(o.r.total)&&Array.isArray(o.r.dados)){Object.defineProperty(m.dado,'hecho',{value:true});
      mesaResultado({ventana:m.vent,notacion:m.dado.notacion,total:Math.trunc(o.r.total),dados:o.r.dados.slice(0,20).map(Number).filter(Number.isFinite),mod:Number.isFinite(o.r.mod)?Math.trunc(o.r.mod):0});}
    return;}
  if(o.t!=='acc'||typeof o.id!=='string'||o.id.length>24)return;
  /* una orden puede llegar dos veces (el dispositivo insiste si no le contestan): se hace una y se repite la respuesta */
  if(c.hechas.has(o.id)){const r=c.hechas.get(o.id);if(r)m.canal.manda(r);return;}
  c.hechas.set(o.id,null);if(c.hechas.size>200)c.hechas.delete(c.hechas.keys().next().value);
  const a=o.a&&typeof o.a==='object'?o.a:null,suya=m.modo==='ver'&&!!a&&a.k==='pidetira',veto=m.modo==='ver'&&!suya?'Este dispositivo solo puede mirar':pausado();
  m.canal.manda({t:'rec',para:c.id,s:SES,id:o.id});   // recibida: una tirada puede tardar en caer
  const r=veto?{ok:false,txt:veto}:suya?await ejecuta({k:'pidetira',id:a.id,p:a.p,v:m.vent}):await ejecuta(a?{...a,v:a.v??(c.v||m.vent)}:null);
  const res={t:'res',para:c.id,s:SES,id:o.id,ok:r.ok,txt:r.txt||'',...(r.dat?{dat:r.dat}:{})};c.hechas.set(o.id,res);m.canal.manda(res);
  for(const x of L)for(const y of vivos(x))pone(x,y);   // el cambio, sin esperar al siguiente repaso
}

/* ---------- alta, baja y diálogo del QR ---------- */
async function conecta(m){
  if(m.canal||!SB)return;
  const s=m.secreto;m.canal={vivo:()=>false,cola:()=>0,manda(){},cierra(){}};   // mientras se abre
  const c=await abreCanal(SB,s,{soy:'app',alLlegar:o=>{if(m.secreto===s)llega(m,o);},alEstado:()=>cambiaCli()});
  if(m.secreto!==s||!L.includes(m))c.cierra();else m.canal=c;
}
function corta(m){const c=m.canal;m.canal=null;m.cli.clear();if(c){Promise.resolve(c.manda({t:'fin'})).finally(()=>setTimeout(()=>c.cierra(),400));}}
function crea(){
  if(!MS_CARGADO)carga();
  const oc=new Set(msVentLista());for(const m of L)oc.add(m.vent);
  let n=2;while(oc.has(n))n++;
  if(n>8){toast('Ya hay ocho ventanas: quita una para añadir un dispositivo',5000);return;}
  const m=nuevo(n);L.push(m);guarda();mesaDispPon(n,true);conecta(m);
  if(document.documentElement.classList.contains('mm-pantalla')&&$('#ms-bar').innerHTML)msVentana(n);
  abreDlg(m);
}
/* al conectar un dispositivo, dos cosas distintas y cada una con su código: una ventana de mesa más, o el móvil de un jugador con su personaje (js/solo-app/moviles.js) */
function elige(){
  if(!window.__Moviles){crea();return;}
  const d=document.createElement('dialog');d.className='ask mando-elige';d.setAttribute('aria-labelledby','mando-e');
  const op=(k,i,t,x)=>'<button type="button" class="btn" data-x="'+k+'">'+ic(i)+'<span><b>'+t+'</b><small>'+x+'</small></span></button>';
  d.innerHTML='<h3 id="mando-e">¿Qué quieres conectar?</h3>'
    +op('ventana','pantalla','Una ventana de mesa','Un iPad, una tableta o un móvil enseña lo que envíes a esa ventana, para toda la mesa o para manejar tú la partida.')
    +op('jugador','movil','El móvil de un jugador','Cada uno entra con su personaje en su propio móvil: su hoja, tus notas privadas y las tiradas que le pidas. El código es el mismo para todos.')
    +'<div class="inline askrow"><button type="button" class="btn sm" data-x="nada">Cancelar</button></div>';
  d.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const a=b.dataset.x;d.close();
    if(a==='ventana')crea();
    else if(a==='jugador'){window.__Moviles.abre();const v=$('#movilespanel [data-mv="verqr"][aria-expanded="false"]');if(v)v.click();}});   // con el código a la vista
  d.addEventListener('close',()=>d.remove());
  document.body.append(d);d.showModal();
}
function quita(n){
  const m=de(n);if(!m)return;
  L=L.filter(x=>x!==m);corta(m);guarda();mesaDispPon(n,false);if(DLG&&DLG.m===m)DLG.d.close();
  msEstado();msVentTabs();mesaPanelRender();toast('La ventana '+n+' ya no se ve en ningún dispositivo: su código QR deja de valer',5000);
}
let MS_CARGADO=false;
function carga(){MS_CARGADO=true;if(!$('#ms-bar').innerHTML){msLoad();ambLibCarga();}}   // el estudio solo lee sus escenas y plantillas al abrir su página
let DLG=null;
function qrSVG(t){
  const q=qrcode(0,'M');q.addData(t);q.make();const n=q.getModuleCount(),b=4;let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+(x+b)+' '+(y+b)+'h1v1h-1z';
  return '<svg viewBox="0 0 '+(n+b*2)+' '+(n+b*2)+'" role="img" aria-label="Código QR del enlace" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';
}
function abreDlg(m){
  if(DLG)DLG.d.close();
  const d=document.createElement('dialog');d.className='ask mando-dlg';d.setAttribute('aria-labelledby','mando-t');DLG={d,m};
  d.innerHTML='<h3 id="mando-t">'+ic('movil')+' Ventana '+m.vent+' en un dispositivo</h3><div class="mando-cols"><div class="mando-qr" data-q></div><div class="mando-ops">'
    +'<p>Escanea el código con la cámara del móvil o del iPad. No hace falta cuenta ni instalar nada.</p>'
    +'<label class="f">Nombre<input type="text" maxlength="40" data-nom placeholder="Ej.: Mi iPad"></label>'
    +'<fieldset><legend>Quién lo usa</legend><label class="chk"><input type="radio" name="mando-m" value="master"> <span><b>Yo, para manejar la partida</b><small>Turnos, vida, fichas, notas, dados, escenas y sonido. Enseña datos del máster.</small></span></label>'
    +'<label class="chk"><input type="radio" name="mando-m" value="ver"> <span><b>Los jugadores, para ver la mesa</b><small>Lo que envíes a esta ventana y las pantallas que elijas. Solo pueden tocar su nombre para hacer la tirada que pidas a la vista. Para que cada uno tenga su personaje, conecta el móvil de un jugador.</small></span></label></fieldset>'
    +'<div class="mando-pan"><p><b>Qué enseña</b> <span data-pan></span></p><button type="button" class="btn" data-x="pant">'+ic('sliders')+' Elegir las pantallas</button></div>'
    +'<p class="mando-est" data-est role="status"></p></div></div>'
    +'<p class="hint">Quien tenga este código puede entrar mientras la app esté abierta. Si lo ha visto quien no debe, cámbialo.</p>'
    +'<div class="inline askrow"><button type="button" class="btn sm ghost danger" data-x="quita">Quitar el dispositivo</button><button type="button" class="btn sm" data-x="renueva">Cambiar el código</button><button type="button" class="btn sm" data-x="copia">Copiar el enlace</button><button type="button" class="btn primary" data-x="cierra">Listo</button></div>';
  const pinta=()=>{d.querySelector('[data-q]').innerHTML=qrSVG(enlace(m));};pinta();
  const pan=()=>{d.querySelector('[data-pan]').textContent=paraModo(m.pant,m.modo).map(p=>p.n||'Sin nombre').join(' · ');};pan();
  d.querySelector('[data-nom]').value=m.nombre;d.querySelector('[value="'+m.modo+'"]').checked=true;
  d.addEventListener('input',e=>{if(e.target.dataset.nom!==undefined){m.nombre=e.target.value.slice(0,40);guarda();}});
  d.addEventListener('change',e=>{if(e.target.name==='mando-m'){const a=m.modo;m.modo=e.target.value==='ver'?'ver':'master';m.pant=cambiaModo(m.pant,a,m.modo);guarda();pan();for(const c of vivos(m)){c.env={};c.refs.clear();pone(m,c,true);}}});
  d.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const a=b.dataset.x;
    if(a==='cierra')d.close();else if(a==='quita')quita(m.vent);
    else if(a==='pant')abrePantallas(m,()=>{guarda();pan();for(const c of vivos(m))pone(m,c);});   // cada cambio, en el acto en el dispositivo
    else if(a==='copia')navigator.clipboard.writeText(enlace(m)).then(()=>toast('Enlace copiado'),()=>toast('No se ha podido copiar'));
    else{corta(m);m.secreto=nuevoSecreto();guarda();conecta(m);pinta();cambiaCli();toast('Código nuevo: el anterior ya no vale');}});
  d.addEventListener('close',()=>{d.remove();if(DLG&&DLG.d===d)DLG=null;});
  document.body.append(d);d.showModal();cambiaCli();
}
/* lo que sabe de la ventana n el panel de ventanas (js/mesa/mesa-estudio.js): su nombre, para quién es y qué dispositivos hay conectados */
const info=n=>{const m=de(n);return m?{nombre:m.nombre,modo:m.modo,con:vivos(m).map(c=>c.nom)}:null;};
function cambiaCli(){
  mesaPanelRender();   // y el recuento de la barra baja
  if(!DLG)return;const {d,m}=DLG,n=vivos(m).map(c=>c.nom),e=d.querySelector('[data-est]'),con=m.canal&&m.canal.vivo();
  e.classList.toggle('ok',n.length>0);
  e.textContent=n.length?'Conectado: '+n.join(', '):con?'Esperando a que escanees el código…':'Conectando con el servidor…';
}
/* La ventana de mesa por defecto: al iniciar la app, con la sesión abierta y la carga terminada, y solo para el máster de la campaña. El proceso principal la abre
   una vez por arranque (a pantalla completa en el segundo monitor; con uno solo, minimizada), si el ajuste del menú de Esc está puesto. Va a la primera ventana que no sea un dispositivo. */
function porDefecto(){
  const S=window.__AppShell.mesa;if(!S.auto)return;
  const t=setInterval(()=>{
    if(!SB_USER||document.getElementById('loading'))return;
    clearInterval(t);
    const n=[1,2,3,4,5,6,7,8].find(x=>!mesaEsDisp(x));
    if(n&&!esJug()&&nombreCampVisible())S.auto(n);
  },500);
}
/* lo llama arranque.js con la interfaz ya evaluada */
let iniciado=false;
function inicia(){
  if(iniciado||!window.__AppShell||!window.__AppShell.mesa)return;iniciado=true;
  L=lee();
  if(L.length)carga();
  for(const m of L)mesaDispPon(m.vent,true);
  document.addEventListener('hdm-mando-nuevo',elige);
  document.addEventListener('hdm-mando-qr',e=>{const m=de(e.detail);if(m)abreDlg(m);});
  document.addEventListener('hdm-mando-quita',e=>quita(e.detail));
  mesaAlDado((n,p)=>{const m=de(n);if(!m)return;
    if(p.tipo==='momento'){const x=m.mom={id:nuevoId(6),q:p.q,n:p.n,sub:p.sub,src:p.src||''};setTimeout(()=>{if(m.mom===x)m.mom=null;},12000);return;}   // un momento del combate: quien se conecte después ya no lo ve
    if(!m.cli.size){toast('No hay ningún dispositivo conectado a la ventana '+n,4000);return;}m.dado={id:nuevoId(6),notacion:p.notacion};});
  porDefecto();
  const S=window.__AppShell.mesa;
  if(S.onAccion)S.onAccion(async x=>{if(!x||!x.accion||pausado())return;if(!MS_CARGADO)carga();const r=await ejecuta({...x.accion,v:x.ventana});if(!r.ok&&r.txt)toast(r.txt,4000);});   // lo que se toca en una ventana de un monitor
  setInterval(()=>{if(L.length){for(const m of L)if(!m.canal)conecta(m);tic();}},CADA);
  addEventListener('pagehide',()=>{for(const m of L)if(m.canal)m.canal.manda({t:'pausa'});});
  window.__Mandos={info,carga,lista:()=>L,abre:n=>{const m=de(n);if(m)abreDlg(m);},enlace:n=>{const m=de(n);return m?enlace(m):'';}};
}
export {inicia,qrSVG};
