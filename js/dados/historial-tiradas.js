import './dados-bandeja.js';
import {$,DMG,esc,sgn,tr} from '../nucleo/utilidades-iniciales.js';
import {state} from '../combate/estado-combate.js';
import {commit,d20,ganchos,get,log,roll,sortInto,toast} from '../combate/combate.js';
import {pjVentaja} from '../compendio/ficha-criatura.js';
import {dadosBandeja,dadosBandejaOn,dadosCuenta,dadosExpr,dadosTxt} from './dados-bandeja.js';
import {MS,msVivo} from '../mesa/mesa-estudio.js';
import {pjSel} from '../personajes/personajes-motor.js';
import {pjGet} from '../personajes/personajes.js';
import {grEfecto} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {mesaEnvia} from '../mesa/mesa-envio.js';
/* ---------- historial de tiradas ----------
   Una entrada por tirada que hace el usuario: {id, t, quien, etq, det, total, nat20, nat1, tipo ('d20'|'daño'|'otra'), marcas, pub}. La forma, el recorte
   y la fusión son puros y viven en js/dados/tiradas-core.js (Tiradas). Todo va en la cuenta; no hay copia local (la web solo guarda la pestaña):
   - HISTKEY: el historial propio, bloque «tiradas» de datos_usuario (SYNC_KEYS.tiradas), {<campaña>: [últimas HIST_MAX]}. La campaña es la de la cuenta
     (Store.campaigns.remote) y, sin cuenta, la local. Son todas las tiradas de esta persona, también las privadas del máster.
   - Visibilidad (solo el máster de una campaña de la cuenta): el modo por campaña (Tiradas.modo/ponModo, dentro del propio bloque «tiradas», no en las preferencias)
     hace públicas las tiradas nuevas (por defecto, privadas). Cada tirada lleva su pub y el máster puede cambiarlo después (histVisAlterna). El máster publica las últimas 100 públicas como «pub:tiradas»
     en la campaña (js/cuenta/campanas-cuentas-y-sincronizacion.js: scSnapshot); el jugador las recibe de solo lectura en PUBKEY (scoped, tiradaPubPon)
     y las ve junto a las suyas, marcadas «del máster». El jugador no puede escribir esa clave: la RLS solo deja al máster.
   Lo apuntan la bandeja (dadosBandeja, solo la tirada que se resuelve), los caminos sin bandeja (pjTirar, doRoll, pjsalvm, grDadosDado) y el retorno
   de la mesa (mesaResultado). No se apuntan las tiradas en lote (iniciativa del grupo, recargas, PG al crear criaturas) ni las de las tablas. */
const HISTKEY='combat-tiradas-v1',PUBKEY='camp-tiradas-pub-v1',HIST_MAX=Tiradas.MAX_CAMP,HIST_TIPOS=[...Tiradas.TIPOS];
const histId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const histCamp=()=>{const C=Store.campaigns;return C.remote(C.active())||C.active();};   // la campaña en la cuenta (la misma en todos los dispositivos) o, sin cuenta, la local
const histEsDM=()=>{const C=Store.campaigns;return C.rol()!=='jugador'&&!!C.remote(C.active());};   // máster de una campaña de la cuenta: el único que puede elegir la visibilidad (con «ver como jugador», no)
function histBloque(){try{return Tiradas.normBloque(JSON.parse(Store.root.get(HISTKEY)||'null'));}catch{return {};}}
const histPublicasOn=()=>histEsDM()&&Tiradas.modo(histBloque(),histCamp());   // el modo por campaña vive en el propio bloque de tiradas (sin dato, privadas)
function histGuarda(b){try{if(Object.keys(b).length)Store.root.set(HISTKEY,JSON.stringify(b));else Store.root.remove(HISTKEY);}catch{}}
/* las tiradas propias de la campaña actual (de la más antigua a la más reciente) */
function tiradaLee(){return Tiradas.lista(histBloque(),histCamp());}
/* las públicas del máster que este jugador tiene bajadas (vacío para el máster: las suyas ya están en tiradaLee) */
function tiradaDelMaster(){if(histEsDM())return [];try{return Tiradas.normPub(JSON.parse(Store.get(PUBKEY)||'null'));}catch{return [];}}
const tiradaTodas=()=>Tiradas.visibles(tiradaLee(),tiradaDelMaster());   // lo que enseña el historial
/* llega (o se retira) la lista pública del máster; la llama la sincronización de la campaña dentro de Store.sinAviso (no es una edición) */
function tiradaPubPon(v){
  try{if(v&&typeof v==='object')Store.set(PUBKEY,JSON.stringify(v));else Store.remove(PUBKEY);}catch{}
  histRepinta();
}
/* e.priv: nunca pública, aunque lo sean las tiradas nuevas (lo que el máster calla al pedir una tirada, js/solo-app/pedir.js).
   la puerta única: normaliza, añade al final (de más antigua a más reciente), recorta y guarda. Devuelve la entrada o null */
function tiradaRegistra(e){
  try{
    if(!e||!Number.isFinite(+e.total))return null;
    const x=Tiradas.norm({id:histId(),t:Date.now(),quien:e.quien,etq:e.etq,det:e.det,total:+e.total,nat20:e.nat20,nat1:e.nat1,tipo:e.tipo,marcas:e.marcas,pub:!e.priv&&histPublicasOn()});
    if(!x)return null;
    histGuarda(Tiradas.anade(histBloque(),histCamp(),x));
    histRepinta();   // con su página a la vista, la tirada aparece sola
    return x;
  }catch{return null;}
}
/* desde los datos de una tirada de dados (p de dadosBandeja, sus grupos y el resultado de dadosCuenta) */
function tiradaDeDados(p,g,R){
  try{
    const es20=g.length===1&&g[0].sides===20&&(g[0].qty===1||g[0].qty===2&&!!p.elige),mc=[];
    if(p.elige==='max')mc.push('ventaja');else if(p.elige==='min')mc.push('desventaja');
    if((+p.pen||0)<0)mc.push('cansancio');
    for(const m of p.marcas||[])if(!mc.includes(m))mc.push(m);
    return tiradaRegistra({quien:p.quien||'',etq:p.etq||'',det:R.det,total:R.total,nat20:R.nat20,nat1:R.nat1,tipo:p.tipo||(es20?'d20':'otra'),marcas:mc,priv:p.priv});
  }catch{return null;}
}
/* tirada sin bandeja hecha con roll() ({v,txt}): el mismo desglose que la bandeja («2d6: 4 + 5 + 3») si es una expresión de dados */
function tiradaDeRoll(p,ex,crit,r){
  const x=dadosExpr(ex,crit),m=/→ \[([^\]]*)\]/.exec(r&&r.txt||'');
  if(x&&m){const rs=m[1].split(',').map(Number);if(rs.length===x.n&&rs.every(Number.isInteger)){const R=dadosCuenta({mod:x.k,extras:p.extras},[{qty:x.n,sides:x.d}],[rs]);R.total=r.v;return tiradaDeDados(p,[{qty:x.n,sides:x.d}],R);}}
  return tiradaRegistra({quien:p.quien||'',etq:p.etq||'',det:r?r.txt:'',total:r?r.v:NaN,tipo:p.tipo||'otra',marcas:p.marcas||[]});
}
function histDia(t){
  const d=new Date(t),hoy=new Date();hoy.setHours(0,0,0,0);const d0=new Date(d);d0.setHours(0,0,0,0);
  const dif=Math.round((hoy-d0)/86400000);
  if(dif===0)return T('Hoy');if(dif===1)return T('Ayer');
  const s=d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1);
}
const histHora=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
/* el interruptor «Tiradas: Privadas / Públicas» de la cabecera: solo lo ve el máster de una campaña de la cuenta */
function histVisPinta(){
  const f=$('#hist-vis');if(!f)return;
  const dm=histEsDM();f.hidden=!dm;if(!dm)return;
  const p=histPublicasOn();
  for(const b of f.querySelectorAll('button[data-hist="modo"]')){const on=(b.dataset.v==='1')===p;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');}
  const n=$('#hist-vis-n');if(n)n.textContent=p?T('Tus tiradas nuevas también las ven tus jugadores.'):T('Tus tiradas nuevas solo las ves tú.');
}
/* cambia la visibilidad de las tiradas NUEVAS en esta campaña: se guarda en el bloque de tiradas (Tiradas.ponModo, con su hora; gana el cambio más reciente al fundir dos dispositivos) */
function histModo(p){
  if(!histEsDM())return;
  histGuarda(Tiradas.ponModo(histBloque(),histCamp(),p));
  histVisPinta();toast(p?T('Tus tiradas nuevas serán públicas: las verán tus jugadores.'):T('Tus tiradas nuevas serán privadas: solo las verás tú.'),3200);
}
/* pasa una tirada propia de pública a privada o al revés (solo el máster); la lista que ven los jugadores se rehace sola al sincronizar */
function histVisAlterna(id){
  if(!histEsDM())return;
  const c=histCamp(),b=histBloque(),x=(b[c]||[]).find(y=>y.id===id);if(!x)return;
  histGuarda(Tiradas.ponPub(b,c,id,!x.pub));histRepinta();
  toast(x.pub?T('Tirada privada: ya no la ven tus jugadores.'):T('Tirada pública: la ven tus jugadores.'),3200);
}
function histPinta(){
  histVisPinta();
  const a=tiradaTodas(),prop=tiradaLee().length,dm=histEsDM(),q=$('#hist-quien'),ty=$('#hist-tipo'),lista=$('#hist-lista');if(!q||!ty||!lista)return;
  const nombres=[...new Set(a.map(x=>x.quien).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'es'));
  const qv=nombres.includes(q.value)?q.value:'';
  q.innerHTML='<option value="">'+esc(T('Todos'))+'</option>'+nombres.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');q.value=qv;
  const tv=ty.value,L=a.filter(x=>(!qv||x.quien===qv)&&(!tv||x.tipo===tv)).reverse();
  $('#hist-n').textContent=L.length===1?T('1 tirada'):L.length+' '+T('tiradas');
  $('#hist-borrar').disabled=!prop;   // solo se borran las propias: las públicas del máster no son del jugador
  if(!L.length){lista.innerHTML='<p class="hint hist-vacio">'+esc(a.length?T('Ninguna tirada con estos filtros.'):T('Aún no hay tiradas. Las que hagas aparecerán aquí.'))+'</p>';return;}
  const grupos=[];
  for(const x of L){const k=new Date(x.t).toDateString(),g=grupos[grupos.length-1];if(g&&g.k===k)g.l.push(x);else grupos.push({k,t:x.t,l:[x]});}
  lista.innerHTML=grupos.map(g=>'<section class="hist-dia"><h3>'+esc(histDia(g.t))+'</h3><ol class="hist-ol">'+g.l.map(x=>{
    const tit=[x.quien,x.etq||(x.tipo==='daño'?T('Daño'):x.tipo==='d20'?'d20':T('Tirada'))].filter(Boolean).join(' · ');
    const nota=x.nat20?' <span class="sr-only">('+esc(T('Natural 20'))+')</span>':x.nat1?' <span class="sr-only">('+esc(T('Pifia'))+')</span>':'';
    /* visibilidad: el máster (de una campaña de la cuenta) ve en cada tirada suya «Pública» o «Privada» y puede cambiarla; el jugador ve «Del máster» en las públicas que le llegan */
    const vis=x.dm?'<span class="hist-vis dm">'+esc(T('Del máster'))+'</span>'
      :dm?'<button type="button" class="hist-vis '+(x.pub?'pub':'priv')+'" data-hist="vis" data-id="'+esc(x.id)+'" aria-label="'+esc(x.pub?T('Pública: pulsa para hacerla privada'):T('Privada: pulsa para hacerla pública'))+'" title="'+esc(x.pub?T('Pública: la ven tus jugadores. Pulsa para hacerla privada.'):T('Privada: solo la ves tú. Pulsa para hacerla pública.'))+'">'+esc(x.pub?T('Pública'):T('Privada'))+'</button>':'';
    return '<li class="hist-f'+(x.nat20?' nat20':x.nat1?' nat1':'')+'"><time class="hist-h" datetime="'+new Date(x.t).toISOString()+'">'+histHora(x.t)+'</time>'
      +'<div class="hist-q"><b class="noi18n">'+esc(tit)+'</b>'+(x.det?'<small class="noi18n">'+esc(x.det)+'</small>':'')+vis+'</div><b class="hist-t">'+esc(String(x.total))+nota+'</b></li>';}).join('')+'</ol></section>').join('');
}
/* el historial es la página «Historial de tiradas» del libro Mesa del máster (#mesa-master/historial, js/mesa/mesa-master.js; antes, el
   diálogo #histmodal): abrirlo (data-act="histopen": #histfab, #histbtn, la barra baja, «Ver historial» de la bandeja) lleva a esa página;
   «cerrarlo» (histclose, ya sin botón propio) vuelve al índice del libro */
const HIST_PAGINA='#mesa-master/historial';
function histAbre(){if(location.hash!==HIST_PAGINA)location.hash=HIST_PAGINA;else histPinta();}
function histCierra(){if(location.hash===HIST_PAGINA)location.hash='#mesa-master';}
function histBorra(){
  if(!tiradaLee().length)return;
  const dm=histEsDM();
  Dlg.si(T('¿Borrar todo el historial de tiradas de esta campaña?')+(dm?' '+T('Tus jugadores dejarán de ver las públicas.'):''),{peligro:true,aceptar:T('Borrar')}).then(ok=>{if(!ok)return;
    histGuarda(Tiradas.borra(histBloque(),histCamp()));histRepinta();toast(T('Historial de tiradas borrado'));});   // vacío, no quitado: así el máster también vacía su lista pública
}
/* se repinta lo que enseña el historial (su página a la vista e insignia): al apuntar una tirada, al borrar, al cambiar su visibilidad y al llegar datos de la cuenta */
function histRepinta(){
  try{const d=$('#mm-historial');if(d&&!d.closest('[hidden]'))histPinta();}catch{}
  histFabPinta();
}
/* insignia del botón flotante (#histfab): las tiradas de la campaña actual (con las públicas del máster), solo si hay, como mucho «99+». Se repinta al apuntar una tirada,
   al borrar el historial y al arrancar (cambiar de campaña recarga la página) */
function histFabPinta(){
  try{
    const b=$('#histfab');if(!b)return;const n=tiradaTodas().length,c=b.querySelector('.histfab-n');
    if(c){c.hidden=!n;c.textContent=n>99?'99+':String(n);}
    b.setAttribute('aria-label',n?T('Historial de tiradas')+' ('+(n===1?T('1 tirada'):n+' '+T('tiradas'))+')':T('Historial de tiradas'));
  }catch{}
}
histFabPinta();
for(const id of ['#hist-quien','#hist-tipo']){const s=$(id);if(s)s.addEventListener('change',histPinta);}
{const d=$('#mm-historial');if(d)d.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hist]');if(!b)return;   // interruptor de visibilidad y botón de cada tirada (solo el máster los ve)
  if(b.dataset.hist==='modo')histModo(b.dataset.v==='1');else if(b.dataset.hist==='vis')histVisAlterna(b.dataset.id);});}

/* tiradas */
/* Tirada de la ficha: 1d20 + bonificador. En el escritorio, con la mesa en vivo y una bandeja, cae en los dados 3D; si no, se tira aquí y sale el resultado. */
function pjTirar(b){
  const md=+b.dataset.mod||0,pn=Math.min(0,+b.dataset.pen||0),lbl=b.dataset.lbl||'',s=typeof pjGet==='function'?pjGet(pjSel):null,who=s?s.f.nombre:'';   // pn: cansancio, se aplica al final de la tirada
  const S=window.__AppShell,mt=md+pn,V=pjVentaja(s&&s.f,b.dataset.clave),dos=!!V.elige;   // V: ventaja del selector de la hoja y de la clase (no state.adv, que es del combate)
  // la mesa en vivo solo recibe tiradas normales: con ventaja o desventaja se tira aquí, en la bandeja local
  if(!dos&&S&&S.mesa&&typeof msVivo==='function'&&msVivo()&&MS.capas.some(c=>c.visible&&c.tipo==='dados')){MS.etq=(who?who+' · ':'')+lbl;MS.tq={quien:who,etq:lbl,tipo:'d20',marcas:pn?['cansancio']:[]};mesaEnvia({tipo:'dados',notacion:'1d20'+(mt?(mt<0?'-':'+')+Math.abs(mt):''),ventana:MS.vent});toast(T('Tirando')+'… '+lbl,2500);return;}   // MS.tq: para el historial, al volver por mesaResultado
  if(dadosBandejaOn()){dadosBandeja({grupos:[{qty:dos?2:1,sides:20}],elige:V.elige,mod:md,pen:pn,quien:who,etq:lbl,tipo:'d20',boton:b,hoja:true,...(V.notas.length?{cuenta:R=>({notas:[...V.notas,...R.notas]})}:{})});return;}   // la bandeja enseña el resultado
  const a=d20(),a2=dos?d20():a,nat=V.elige==='max'?Math.max(a,a2):V.elige==='min'?Math.min(a,a2):a,tot=nat+md+pn;
  const msg=(who?who+' · ':'')+lbl+': '+tot+' (d20 '+(dos?a+' / '+a2+' → '+nat:a)+' '+sgn(md)+(pn?' − '+(-pn)+' '+T('cansancio'):'')+')'+V.notas.map(n=>' · '+n).join('')+(nat===20?' · '+T('¡Natural 20!'):nat===1?' · '+T('pifia'):'');
  toast(msg,4200);if(nat===20)grEfecto('borron');
  {const p={mod:md,pen:pn,elige:V.elige,quien:who,etq:lbl,tipo:'d20'},g=[{qty:dos?2:1,sides:20}];tiradaDeDados(p,g,dadosCuenta(p,g,[dos?[a,a2]:[a]]));}
}
function doRoll(b){
  if(typeof pjGet==='function'&&pjSel&&b.closest&&b.closest('.pjsheet')){const s=pjGet(pjSel);if(s&&Ficha.muerto(s.f)){toast(T('Personaje muerto: no puede tirar.'));return;}}
  if(b.dataset.roll==='pjchk')return pjTirar(b);
  const sb=b.closest('.sb'),fi=!sb&&typeof pjGet==='function'?pjGet(pjSel):null,who=sb?sb.dataset.who:(fi&&fi.f?fi.f.nombre:''),cid=sb?sb.dataset.cid:'';   // fi: la tirada sale de la hoja del personaje, no del combate
  const act=b.closest('.act')?.dataset.n||b.dataset.lbl||'';
  const k=b.dataset.roll;
  // con la bandeja (dadosBandejaOn) la tirada es asíncrona: el registro, commit y lo demás van al parar los dados, con los mismos mensajes;
  // el aviso de abajo solo queda donde da una instrucción (aplicar el daño). bd: viene de la bandeja
  if(k==='hp'){
    const finHp=(r,bd)=>{const c=cid?get(cid):null;
      if(c){const lost=c.maxHp-c.hp;commit(()=>{c.maxHp=Math.max(1,r.v);c.hp=Math.max(0,c.maxHp-lost);log(`${c.name}: PG máximos tirados ${r.txt} → ${c.hp}/${c.maxHp}`);});if(!bd)toast(`${c.name} tiene ahora ${c.maxHp} PG máximos (${r.txt})`,4200);}
      else if(!bd)toast(`${who} · PG: ${r.v} (${r.txt})`,4200);};
    const x=dadosBandejaOn()?dadosExpr(b.dataset.ex):null;
    if(!x){const r=roll(b.dataset.ex);if(!r)return;finHp(r,false);tiradaDeRoll({quien:who,etq:'PG'},b.dataset.ex,false,r);return;}
    dadosBandeja({grupos:[{qty:x.n,sides:x.d}],mod:x.k,quien:who,etq:'PG',tipo:'otra',boton:b,hoja:!!fi,cuenta:R=>({total:Math.max(0,R.total)})}).then(R=>{if(R)finHp(dadosTxt(x,R.vals[0]),true);});
    return;
  }
  if(k==='hit'||k==='chk'){
    // la hoja (botón dentro de .pjsheet) usa su selector y la ventaja de clase (pjVentaja); las tarjetas del combate, state.adv como siempre
    const V=fi&&fi.f&&b.closest('.pjsheet')?pjVentaja(fi.f,b.dataset.clave):null;
    const md=+b.dataset.mod,pn=Math.min(0,+b.dataset.pen||0),adv=V?(V.elige==='max'?1:V.elige==='min'?-1:0):state.adv,ini=cid&&b.dataset.lbl==='iniciativa';   // pn: cansancio, al final de la tirada
    const sigue=(a,bb,bd)=>{
      const nat=adv>0?Math.max(a,bb):adv<0?Math.min(a,bb):a;
      const tot=nat+md+pn,dice=adv?`${a} / ${bb} → ${nat}`:`${a}`;
      let note=V?V.notas.map(n=>' · '+n).join(''):'';
      if(k==='hit'&&nat===20){note+=' · ¡CRÍTICO! El próximo daño dobla los dados';critFor=who;}
      else if(k==='hit'&&nat===1)note+=' · pifia';
      const msg=`${who} · ${act}: ${tot} (d20 ${dice} ${sgn(md)}${pn?' − '+(-pn)+' '+T('cansancio'):''})${note}`;
      const ci=ini?get(cid):null;
      commit(()=>{log(msg);if(ci){ci.init=tot;sortInto(state);log(`${ci.name}: iniciativa fijada en ${tot}`);}});
      if(k==='hit'&&nat===20&&ganchos.critico)ganchos.critico(who,cid);   // el crítico, en la mesa (js/solo-app/momentos.js)
      if(bd)return;   // con la bandeja, el historial ya lo apuntó ella
      {const p={mod:md,pen:pn,elige:adv>0?'max':adv<0?'min':'',quien:who,etq:act,tipo:'d20'},g=[{qty:adv?2:1,sides:20}];tiradaDeDados(p,g,dadosCuenta(p,g,[adv?[a,bb]:[a]]));}
      toast(ci?`${msg} · fijada para ${ci.name}`:msg,4200);
      if(nat===20&&b.closest&&b.closest('.pjsheet'))grEfecto('borron');   // efecto del Grimorio de la ficha: solo las tiradas de la hoja
    };
    if(!dadosBandejaOn()){sigue(d20(),d20(),false);return;}
    dadosBandeja({grupos:[{qty:adv?2:1,sides:20}],elige:adv>0?'max':adv<0?'min':'',mod:md,pen:pn,quien:who,etq:act,tipo:'d20',boton:b,hoja:!!fi,
      cuenta:R=>{const ns=[...(V?V.notas:[]),...R.notas];if(k==='hit'&&R.nat20)ns.push(T('¡Crítico! El próximo daño dobla los dados'));const ci=ini?get(cid):null;if(ci)ns.push(T('fijada para')+' '+ci.name);return {notas:ns};}})
      .then(R=>{if(!R)return;const v=R.vals[0];sigue(v[0],v.length>1?v[1]:v[0],true);});
  }else{
    const cura=b.dataset.cura!=null,crit=!cura&&critFor===who;if(!cura)critFor=null;   // una curación no hereda el crítico de un ataque
    const ty=b.dataset.ty?tr(DMG,b.dataset.ty):'';
    const finDano=(r,bd)=>{
      const msg=`${who} · ${act}: ${r.v}${ty?' '+ty:''}${crit?' (crítico)':''} — ${r.txt}`;
      if(fi){if(!bd)toast(msg,4800);return;}   // en la hoja no hay objetivos: solo se calcula el daño, sin tocar el combate
      if(cura){commit(()=>log(msg));toast(`${msg}. Escríbelo en la casilla de quien se cura y pulsa +`,4800);return;}
      commit(()=>{state.lastRoll={v:r.v,lbl:`${ty||'daño'} · ${who}`};log(msg);});
      toast(bd?T('Pulsa − en el objetivo para aplicarlo'):`${msg}. Pulsa − en el objetivo para aplicarlo`,bd?3200:4800);
    };
    const x=dadosBandejaOn()?dadosExpr(b.dataset.ex,crit):null;   // el daño no lleva cansancio (no es una prueba de d20)
    const etqD=[act,ty].filter(Boolean).join(' · ');
    // data-ext (hoja): bonos con origen que data-ex no lleva ([{"v":2,"o":"Furia"}]); se suman una vez y no se doblan con crítico
    let ext=[];try{const j=JSON.parse(b.dataset.ext||'[]');if(Array.isArray(j))ext=j.filter(e=>e&&Number.isFinite(+e.v)&&+e.v).map(e=>({v:+e.v,o:String(e.o||'')}));}catch{}
    const ek=ext.reduce((s,e)=>s+e.v,0),conExt=r=>ek?{v:Math.max(0,r.v+ek),txt:String(r.txt).replace(/ = -?\d+$/,'')+ext.map(e=>' '+(e.v<0?'−':'+')+' '+Math.abs(e.v)+(e.o?' ('+e.o+')':'')).join('')+' = '+Math.max(0,r.v+ek)}:r;
    if(!x){const r0=roll(b.dataset.ex,crit);if(!r0)return;const r=conExt(r0);finDano(r,false);tiradaDeRoll({quien:who,etq:etqD,tipo:'daño',marcas:crit?['crítico']:[],extras:ext},b.dataset.ex,crit,r);return;}
    dadosBandeja({grupos:[{qty:x.n,sides:x.d}],mod:x.k,extras:ext,quien:who,etq:etqD,tipo:'daño',marcas:crit?['crítico']:[],boton:b,hoja:!!fi,cuenta:R=>({total:Math.max(0,R.total),notas:crit?[T('crítico')]:[]})})
      .then(R=>{if(R)finDano(conExt(dadosTxt(x,R.vals[0])),true);});
  }
}
let critFor=null;

export {HISTKEY,PUBKEY,HIST_MAX,HIST_TIPOS,histCamp,histEsDM,histPublicasOn,histModo,histVisAlterna,histRepinta,tiradaLee,tiradaDelMaster,tiradaTodas,tiradaPubPon,tiradaRegistra,tiradaDeDados,tiradaDeRoll,histDia,histHora,histPinta,histAbre,histCierra,histBorra,histFabPinta,pjTirar,doRoll,critFor};
