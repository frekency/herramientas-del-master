import '../personajes/ejemplar-unico.js';
import {$,esc,uid} from '../nucleo/utilidades-iniciales.js';
import {laMax,lrMax,tpl} from '../compendio/bestiario-datos.js';
import {save,state} from '../combate/estado-combate.js';
import {commit,d20,log,tiraIniciativas,toast} from '../combate/combate.js';
import {_set_mesaIni,mesaEst,mesaIni,mesaSendIni} from '../mesa/mesa-estudio.js';
import {addCreature} from '../combate/combate-acciones.js';
import {mtFocoFijo} from '../combate/mapas-tacticos.js';
import {CP} from './campana-datos.js';
import {epToItems} from './campana.js';
import {mesaEnvia} from '../mesa/mesa-envio.js';
/* ---------- eventos del combate (tarjetas, reloj y efectos; el máster decide siempre) ---------- */
const evFmt=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
function evCheck(){
  if(!state||!state.ev||!state.ev.lista.length)return;
  const r=Eventos.revisar(state.ev,{ronda:state.round,activo:state.active,ahora:Date.now()});
  if(r.nuevos.length){state.ev=r.s;save();evRender();toast(T('Evento pendiente')+': '+r.nuevos.map(id=>r.s.lista.find(e=>e.id===id).n).join(', '),6000);}
}
function evRender(){
  const el=$('#evbar');if(!el||!state||!state.ev)return;const ev=state.ev;
  if(!ev.lista.length){el.hidden=true;el.textContent='';return;}
  el.hidden=false;
  const cartas=ev.pend.map(id=>ev.lista.find(e=>e.id===id)).filter(Boolean).map(e=>{
    const ref=e.refuerzos.length?'<p>'+esc(T('Refuerzos'))+': '+e.refuerzos.map(r=>r.cant+'× '+esc(r.name)).join(', ')+'</p>':'';
    return '<div class="evcard" data-id="'+esc(e.id)+'"><h4>'+esc(e.n)+'</h4>'+(e.aviso.texto?'<p>'+esc(e.aviso.texto)+'</p>':'')+ref+(e.nota?'<p class="evnota">'+esc(e.nota)+'</p>':'')
     +'<div class="evops">'
     +(e.aviso.texto?'<label><input type="checkbox" data-evop="aviso" checked> '+esc(T('Mostrar el aviso'))+'</label><label><input type="checkbox" data-evop="mesa"'+(e.aviso.mesa?' checked':'')+'> '+esc(T('Mostrar el aviso en la mesa'))+'</label>':'')
     +(e.refuerzos.length?'<label><input type="checkbox" data-evop="refuerzos" checked> '+esc(T('Añadir los refuerzos'))+'</label>':'')
     +(e.imagen?'<label><input type="checkbox" data-evop="imagen" checked> '+esc(T('Cambiar la imagen de la mesa'))+'</label>':'')+'</div>'
     +'<div class="inline"><button type="button" class="btn sm primary" data-act="evdisparar">'+esc(T('Disparar'))+'</button><button type="button" class="btn sm" data-act="evposponer">'+esc(T('Posponer'))+'</button><button type="button" class="btn sm ghost" data-act="evdescartar">'+esc(T('Descartar'))+'</button></div></div>';}).join('');
  const hayTiempo=ev.lista.some(e=>e.cuando.tipo==='tiempo'),libres=ev.lista.filter(e=>!ev.pend.includes(e.id)&&!ev.descartado[e.id]);
  const ctl='<div class="evctl">'+(hayTiempo?esc(T('Tiempo'))+' <span class="evclock" id="evclock">'+evFmt(Eventos.transcurrido(ev,Date.now()))+'</span>'
     +'<button type="button" class="btn sm" data-act="evreloj" data-op="'+(ev.reloj.corre?'pausar':'iniciar')+'">'+esc(ev.reloj.corre?T('Pausar'):T('Iniciar'))+'</button>'
     +'<button type="button" class="btn sm ghost" data-act="evreloj" data-op="reiniciar">'+esc(T('Reiniciar'))+'</button>'+(ev.reloj.corre?'':'<span>'+esc(T('Pausado'))+'</span>'):'')
     +(libres.length?'<details><summary>'+esc(T('Eventos'))+' ('+libres.length+')</summary><div class="evlist">'+libres.map(e=>'<button type="button" class="btn sm" data-act="evmanual" data-id="'+esc(e.id)+'">'+esc(T('Ocurre ahora'))+': '+esc(e.n)+'</button>').join('')+'</div></details>':'')+'</div>';
  el.innerHTML=cartas+ctl;
}
function evCarta(b){
  const card=b.closest('.evcard');if(!card||!state.ev)return;const id=card.dataset.id,ctx={ronda:state.round,ahora:Date.now()};
  if(b.dataset.act==='evposponer'){const r=Eventos.posponer(state.ev,id,ctx);if(r.ok){state.ev=r.s;save();evRender();}return;}
  if(b.dataset.act==='evdescartar'){const r=Eventos.descartar(state.ev,id);if(r.ok){state.ev=r.s;save();evRender();}return;}
  const op={};card.querySelectorAll('[data-evop]').forEach(i=>{op[i.dataset.evop]=i.checked;});
  evAplicar(id,op);
}
function evManual(id){if(!state.ev||state.ev.pend.includes(id)||!state.ev.lista.some(x=>x.id===id))return;state.ev.pend=[...state.ev.pend,id];save();evRender();}
function evReloj(op){
  const now=Date.now();
  if(op==='iniciar')state.ev=Eventos.iniciar(state.ev,now);else if(op==='pausar')state.ev=Eventos.pausar(state.ev,now);else if(op==='reiniciar')state.ev=Eventos.reiniciar(state.ev);
  save();evRender();if(window.__AppShell&&(mesaIni||mtFocoFijo()))mesaSendIni(false);
}
function evAplicar(id,op){
  const r0=Eventos.disparar(state.ev,id,{ronda:state.round,ahora:Date.now()});if(!r0.ok)return;
  const its=op.refuerzos&&r0.efecto.refuerzos.length?epToItems(r0.efecto.refuerzos):[];
  tiraIniciativas(its.map(()=>false),{quien:r0.efecto.n,nombres:its.map(it=>it.name),bonos:its.map(it=>it.initBonus||0)},rs=>{   /* los d20 de todos los refuerzos, juntos en una sola tirada de la bandeja; el evento se vuelve a disparar sobre el estado de ahora */
  const r=Eventos.disparar(state.ev,id,{ronda:state.round,ahora:Date.now()});if(!r.ok)return;const e=r.efecto;
  commit(()=>{
    state.ev=r.s;
    if(its.length){
      for(const [i,it] of its.entries()){
        let f=state.factions.find(x=>x.name===it.fname);if(!f){f={id:uid(),name:it.fname||'Enemigos',color:it.fcolor||'#d0453c',pc:false};state.factions.push(f);}
        const m=tpl(it.tpl);
        addCreature({id:uid(),name:it.name,factionId:f.id,init:(rs[i]??d20())+(it.initBonus||0),initBonus:it.initBonus||0,hp:it.maxHp,maxHp:it.maxHp,temp:0,ac:it.ac,conds:[],notes:it.notes||'',ds:0,df:0,tpl:m?it.tpl:null,used:{},uses:{},la:m?laMax(m):0,lr:m?lrMax(m):0});
      }
    }
    log(T('Evento')+': '+e.n+((op.aviso&&e.aviso.texto)?' — '+e.aviso.texto:''));
  });
  if(op.aviso&&e.aviso.texto)toast(e.n+': '+e.aviso.texto,7000);
  const S=window.__AppShell;
  if(S&&S.mesa){
    const nota=op.imagen&&e.imagen?CP.find(x=>x.id===e.imagen&&x.img):null;
    if(nota){_set_mesaIni(false);mesaEst.que='imagen';mesaEst.titulo=op.mesa&&e.aviso.texto?e.aviso.texto:nota.nombre;mesaEst.congelado=false;mesaEnvia({tipo:'imagen',src:nota.img,titulo:mesaEst.titulo});}
    else if(op.mesa&&e.aviso.texto){_set_mesaIni(false);mesaEst.que='aviso';mesaEst.titulo=e.n;mesaEst.congelado=false;mesaEnvia({tipo:'aviso',titulo:e.n,texto:e.aviso.texto});}
  }
  });
}
var evUlt=0;
setInterval(()=>{
  if(!state||!state.ev||!state.ev.lista.length)return;
  const now=Date.now();evCheck();
  const c=$('#evclock');if(c)c.textContent=evFmt(Eventos.transcurrido(state.ev,now));
  if(window.__AppShell&&(mesaIni||mtFocoFijo())&&Eventos.cuentaAtras(state.ev,now))mesaSendIni(false);
  if(state.ev.reloj.corre&&now-evUlt>10000){evUlt=now;state.ev=Eventos.iniciar(Eventos.pausar(state.ev,now),now);save();}   // asienta lo acumulado: si se cierra la app, queda en pausa en este punto
},1000);

export {evFmt,evCheck,evRender,evCarta,evManual,evReloj,evAplicar,evUlt};
