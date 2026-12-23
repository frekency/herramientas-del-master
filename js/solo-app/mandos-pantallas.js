/* ===== «Qué enseña este dispositivo» (SOLO la app de escritorio): el editor de las pantallas de un móvil o un iPad =====
   Lo abre el diálogo del código QR (js/solo-app/mandos.js) con abrePantallas(m, alCambiar). A la izquierda, las pantallas; a la derecha, lo que lleva la elegida. No hay «Guardar»: cada
   cambio se guarda y llega en el acto al dispositivo. El modelo y sus operaciones son puros (js/solo-app/pantallas-core.js); aquí solo se pinta y se escucha. */
import {esc,ic} from '../nucleo/utilidades-iniciales.js';
import {cpName} from '../campana/campana-datos.js';
import {MS} from '../mesa/mesa-estudio.js';
import {elemento,esPublica,fuente,halla,tipoN} from './mandos-datos.js';
import {anade,BLOQUES,cambia,dePlantilla,duplica,GRUPOS,MAX_BL,MAX_NIDS,MAX_NOM,MAX_PANT,MAX_TX,mueve,nuevaPantalla,nuevoBloque,plantillas,quita,serie,valeBloque} from './pantallas-core.js';

const GRP=[['pg','Vida'],['esp','Espacios de conjuro'],['rec','Recursos'],['ca','Clase de armadura']];
const bot=(a,id,txt,{cls='btn',ex=''}={})=>'<button type="button" class="'+cls+'" data-p="'+a+'" data-id="'+esc(id)+'"'+(ex?' '+ex:'')+'>'+txt+'</button>';
/* subir, bajar y quitar: los mismos tres botones para una pantalla y para un bloque */
const mandos=(k,id,n,i,tot)=>'<span class="mp-mv">'+bot(k+'sube',id,ic('up'),{cls:'btn ghost',ex:'aria-label="Subir '+esc(n)+'" title="Subir"'+(i?'':' disabled')})
  +bot(k+'baja',id,ic('down'),{cls:'btn ghost',ex:'aria-label="Bajar '+esc(n)+'" title="Bajar"'+(i<tot-1?'':' disabled')})
  +bot(k+'quita',id,ic('trash'),{cls:'btn ghost danger',ex:'aria-label="Quitar '+esc(n)+'" title="Quitar"'})+'</span>';

function abrePantallas(m,alCambiar){
  const d=document.createElement('dialog');d.className='ask mando-dlg mando-pant';d.setAttribute('aria-labelledby','mp-t');
  const U={sel:m.pant[0].id,mas:'',elige:null};   // la pantalla elegida; la lista de añadir abierta ('pant' o 'bloque'); el buscador abierto: {bid, q, tipo, n}
  const ver=()=>m.modo==='ver',pant=()=>m.pant.find(p=>p.id===U.sel)||m.pant[0],bloque=id=>(pant().bl||[]).find(b=>b.id===id);
  const nomP=p=>p.n||'Sin nombre',nomB=b=>BLOQUES[b.t].n,escena=id=>MS.pl.find(x=>x.id===id);
  d.innerHTML='<h3 id="mp-t">'+ic('movil')+' Qué enseña '+(m.nombre?'«'+esc(m.nombre)+'»':'este dispositivo')+'</h3><p class="hint">En el dispositivo se pasa de una pantalla a otra con los botones de abajo. Los cambios se guardan solos y se ven en el acto.'
    +(ver()?' Los jugadores ven también los nombres de las pantallas.':'')+'</p>'
    +'<div class="mp-cols"><section class="mp-izq" aria-label="Pantallas del dispositivo"></section><section class="mp-der" aria-label="Contenido de la pantalla elegida"></section></div><p class="sr-only" role="status" data-voz></p>'
    +'<div class="inline askrow">'+bot('serie','','Volver a las de serie',{cls:'btn ghost'})+bot('listo','','Listo',{cls:'btn primary'})+'</div>';
  const I=d.querySelector('.mp-izq'),D=d.querySelector('.mp-der'),di=t=>{d.querySelector('[data-voz]').textContent=t;};
  const resumen=p=>p.t==='ventana'?'Lo que hay en la ventana '+m.vent:p.t==='escena'?'Escena: '+(escena(p.pl)?escena(p.pl).nombre||'sin nombre':'ya no existe'):!p.bl.length?'Vacía: aún no sale':p.bl.some(b=>valeBloque(b.t,m.modo))?p.bl.filter(b=>valeBloque(b.t,m.modo)).map(nomB).join(', '):'Solo para el máster: aquí no sale';

  function pintaIzq(){
    const L=m.pant,lleno=L.length>=MAX_PANT;
    I.innerHTML='<h4>Pantallas</h4><ol class="mp-l">'+L.map((p,i)=>'<li class="'+(p.id===U.sel?'on':'')+'">'+bot('elige',p.id,'<b data-nomp>'+esc(nomP(p))+'</b><small>'+esc(resumen(p))+'</small>',{cls:'mp-p',ex:'aria-pressed="'+(p.id===U.sel)+'"'})+mandos('p',p.id,nomP(p),i,L.length)+'</li>').join('')+'</ol>'
      +(lleno?'<p class="hint">Ya hay '+MAX_PANT+' pantallas: quita una para añadir otra.</p>':bot('mas','pant',ic('plusc')+' Añadir una pantalla',{ex:'aria-expanded="'+(U.mas==='pant')+'"'}))
      +(U.mas==='pant'&&!lleno?'<div class="mp-mas" role="group" aria-label="Qué pantalla se añade"><h5>Hechas</h5>'+plantillas(m.modo).map(x=>opcion('nplant',x.k,x.n,x.d)).join('')
        +'<h5>Tus escenas guardadas</h5>'+(MS.pl.length?MS.pl.map(x=>opcion('nescena',x.id,x.nombre||'Sin nombre','Se ve tal cual, sin cambiar ninguna ventana')).join(''):'<p class="hint">Aún no hay ninguna. Se guardan en la Pantalla del máster.</p>')
        +'<h5>A tu gusto</h5>'+opcion('nblanco','','En blanco','Tú eliges lo que lleva')+'</div>':'');
  }
  const opcion=(a,id,n,x)=>bot(a,id,'<b>'+esc(n)+'</b><small>'+esc(x)+'</small>',{cls:'mp-op'});
  function pintaDer(){
    const p=pant();
    let h='<div class="mp-cab"><label class="f">Nombre de la pantalla<input type="text" data-c="nom" maxlength="'+MAX_NOM+'" value="'+esc(p.n)+'" placeholder="Sin nombre"></label>'+bot('pdup',p.id,ic('copy')+' Duplicar',{ex:m.pant.length>=MAX_PANT?'disabled':''})+'</div>';
    if(p.t==='ventana')h+='<p>Enseña lo que haya en cada momento en la ventana '+m.vent+(ver()?': lo que envíes a ella desde la Pantalla del máster.':', y deja manejarla: telón, escenas, elementos y fichas del mapa.')+'</p>';
    else if(p.t==='escena')h+='<label class="f">Escena guardada<select data-c="pl">'+(escena(p.pl)?'':'<option value="">La que había ya no existe: elige otra</option>')+MS.pl.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===p.pl?' selected':'')+'>'+esc(x.nombre||'Sin nombre')+'</option>').join('')+'</select></label>'
      +'<p class="hint">Se ve siempre esta escena, con sus datos al día (turnos, grupo, cuentas atrás). Para cambiarla, edítala y guárdala con el mismo nombre en la Pantalla del máster.'+(ver()?' Los jugadores la verán entera.':'')+'</p>';
    else{
      const L=p.bl,lleno=L.length>=MAX_BL;
      h+='<h4>Lo que lleva</h4>'+(L.length?'<ol class="mp-b">'+L.map((b,i)=>'<li class="'+(valeBloque(b.t,m.modo)?'':'apagado')+'" data-b="'+esc(b.id)+'"><div class="mp-bc"><span><b>'+esc(nomB(b))+'</b><small>'+(valeBloque(b.t,m.modo)?esc(BLOQUES[b.t].d):'Solo para el máster: aquí no sale')+'</small></span>'+mandos('b',b.id,nomB(b),i,L.length)+'</div>'+(valeBloque(b.t,m.modo)?ajustes(b):'')+'</li>').join('')+'</ol>'
          :'<p class="hint">Está vacía. Añade algo para que salga en el dispositivo.</p>')
        +(lleno?'<p class="hint">Ya lleva '+MAX_BL+' elementos: quita uno para añadir otro.</p>':bot('mas','bloque',ic('plusc')+' Añadir un elemento',{ex:'aria-expanded="'+(U.mas==='bloque')+'"'}))
        +(U.mas==='bloque'&&!lleno?'<div class="mp-mas" role="group" aria-label="Qué elemento se añade">'+GRUPOS.map(([g,n])=>{const t=Object.keys(BLOQUES).filter(k=>BLOQUES[k].g===g&&valeBloque(k,m.modo));return t.length?'<h5>'+n+'</h5>'+t.map(k=>opcion('nbloque',k,BLOQUES[k].n,BLOQUES[k].d)).join(''):'';}).join('')+'</div>':'');
    }
    D.innerHTML=h;if(U.elige)pintaRes();
  }
  const chk=(b,k,t,on)=>'<label class="chk"><input type="checkbox" data-c="'+k+'" data-id="'+esc(b.id)+'"'+(on?' checked':'')+'> <span>'+t+'</span></label>';
  function ajustes(b){
    let h='';
    if(b.t==='grupo')h='<fieldset><legend>Qué se enseña de cada personaje</legend>'+GRP.map(([k,n])=>chk(b,'g-'+k,n,b[k])).join('')+'</fieldset>';
    if(b.t==='cuentas'&&ver())h='<p class="hint">Solo salen las que hayas puesto «En la mesa».</p>';
    if(b.t==='texto')h='<label class="f">Texto<textarea rows="4" maxlength="'+MAX_TX+'" data-c="tx" data-id="'+esc(b.id)+'">'+esc(b.tx)+'</textarea></label>';
    if(b.t==='nota'){
      const it=b.nid&&elemento(b.nid);
      h='<p class="mp-el">'+(it?'<b>'+esc(cpName(it))+'</b> <small>'+esc(tipoN(it))+'</small>':b.nid?'La nota que había ya no existe.':'Aún no has elegido cuál: no sale.')+'</p>'
        +(it&&ver()&&!esPublica(it.id)?'<p class="mp-av">Los jugadores todavía no pueden ver esta nota: aparecerá sola cuando la publiques en la campaña.</p>':'')+buscador(b,it?'Cambiar la nota':'Elegir la nota');}
    if(b.t==='arte')h=(b.nids.length?'<ul class="mp-min">'+b.nids.map(id=>{const it=elemento(id),n=it?cpName(it):'Ya no existe';
        return '<li>'+mini(it)+'<span>'+esc(n)+'</span>'+bot('artequita',b.id,'✕',{cls:'btn ghost',ex:'data-n="'+esc(id)+'" aria-label="Quitar '+esc(n)+'" title="Quitar"'})+'</li>';}).join('')+'</ul>':'<p class="mp-el">Aún no has elegido ninguna: no sale.</p>')
      +(ver()&&b.nids.length?'<p class="hint">Los jugadores ven todas las que pongas aquí. El nombre, solo si está publicada.</p>':'')+buscador(b,'Elegir imágenes');
    return '<div class="mp-aj">'+h+chk(b,'w','A todo el ancho en pantallas grandes',b.w===2)+'</div>';
  }
  const mini=it=>{const s=it?it.tipo==='handout'&&!it.img?fuente(it):it.img||it.mapa:'';return s?'<img src="'+esc(s)+'" alt="" loading="lazy" decoding="async">':'<span class="mp-ph">'+ic('image')+'</span>';};
  function buscador(b,txt){
    const on=U.elige&&U.elige.bid===b.id;
    return bot('busca',b.id,ic('search')+' '+(on?'Cerrar el buscador':txt),{ex:'aria-expanded="'+!!on+'"'})+(on?'<div class="mp-bus"><div class="mp-bf"><label class="f">Buscar<input type="search" data-c="q" value="'+esc(U.elige.q)+'" autocomplete="off"></label><label class="f">Tipo<select data-c="tipo"></select></label></div><div data-res></div></div>':'');
  }
  function pintaRes(){
    const E=U.elige,b=bloque(E.bid),z=D.querySelector('[data-res]');if(!b||!z)return;
    const arte=b.t==='arte',L=[];let r;do{r=halla({que:arte?'arte':'notas',q:E.q,tipo:E.tipo,de:L.length});L.push(...r.l);}while(r.mas&&L.length<E.n);
    D.querySelector('[data-c="tipo"]').innerHTML='<option value="">Todo</option>'+r.tipos.map(([k,n])=>'<option value="'+k+'"'+(k===E.tipo?' selected':'')+'>'+esc(n)+'</option>').join('');
    const puesta=id=>arte?b.nids.includes(id):b.nid===id,lleno=arte&&b.nids.length>=MAX_NIDS;
    z.innerHTML=(lleno?'<p class="hint">Ya hay '+MAX_NIDS+' imágenes: quita una para poner otra.</p>':'')
      +(L.length?'<ul class="'+(arte?'mp-gal':'mp-not')+'">'+L.map(it=>'<li>'+bot('pon',it.id,(arte?mini(it):'')+'<span><b>'+esc(cpName(it))+'</b><small>'+esc(tipoN(it))+(!arte&&ver()&&!esPublica(it.id)?' · sin publicar':'')+'</small></span>',{cls:'mp-op',ex:'aria-pressed="'+puesta(it.id)+'"'+(lleno&&!puesta(it.id)?' disabled':'')})+'</li>').join('')+'</ul>'
        :'<p class="hint">'+(E.q||E.tipo?'Nada coincide.':arte?'La campaña aún no tiene imágenes.':'La campaña aún no tiene notas.')+'</p>')+(r.mas?bot('masres','','Ver más'):'');
  }
  /* repinta y deja el foco donde estaba (o donde se diga): el botón se busca por lo que hace, porque es otro */
  const sel=e=>e&&e.dataset?(e.dataset.p?'[data-p="'+e.dataset.p+'"]'+(e.dataset.id?'[data-id="'+CSS.escape(e.dataset.id)+'"]':'')+(e.dataset.n?'[data-n="'+CSS.escape(e.dataset.n)+'"]':''):e.dataset.c?'[data-c="'+e.dataset.c+'"]'+(e.dataset.id?'[data-id="'+CSS.escape(e.dataset.id)+'"]':''):''):'';
  function pinta(...focos){
    const y=[I.scrollTop,D.scrollTop],g=d.querySelector('[data-res]'),yg=g?g.scrollTop:0,fs=[...focos,sel(document.activeElement)];
    pintaIzq();pintaDer();I.scrollTop=y[0];D.scrollTop=y[1];{const z=d.querySelector('[data-res]');if(z)z.scrollTop=yg;}
    for(const f of fs){const e=f&&d.querySelector(f+':not(:disabled)');if(e){e.focus({preventScroll:!focos.length});return;}}
    d.querySelector('[data-p="listo"]').focus({preventScroll:true});
  }
  const pon=(l,...focos)=>{m.pant=l;alCambiar();pinta(...focos);};
  const ponB=(bl,...focos)=>pon(cambia(m.pant,pant().id,{bl}),...focos);
  const F=(a,id)=>'[data-p="'+a+'"]'+(id?'[data-id="'+CSS.escape(id)+'"]':'');
  const nueva=p=>{if(!p)return;U.mas='';U.elige=null;const l=anade(m.pant,p,MAX_PANT);U.sel=l[l.length-1].id;pon(l,'[data-c="nom"]');di('Pantalla añadida: '+nomP(pant()));};
  const HAZ={
    listo:()=>d.close(),
    elige:id=>{U.sel=id;U.elige=null;if(U.mas==='bloque')U.mas='';pinta();D.scrollTop=0;},
    mas:id=>{U.mas=U.mas===id?'':id;pinta(F('mas',id));if(U.mas)d.querySelector('.mp-mas').scrollIntoView({block:'nearest'});},
    nplant:id=>nueva(dePlantilla(id)),
    nescena:id=>{const x=escena(id);nueva(x&&nuevaPantalla({t:'escena',pl:x.id,n:x.nombre||'Escena'}));},
    nblanco:()=>nueva(nuevaPantalla({t:'bloques',n:'Pantalla nueva'})),
    pdup:id=>{const i=m.pant.findIndex(p=>p.id===id),l=duplica(m.pant,id,MAX_PANT);if(l===m.pant)return;U.sel=l[i+1].id;U.elige=null;pon(l,'[data-c="nom"]');di('Pantalla duplicada');},
    psube:id=>{pon(mueve(m.pant,id,-1),F('psube',id),F('pbaja',id));},
    pbaja:id=>{pon(mueve(m.pant,id,1),F('pbaja',id),F('psube',id));},
    async pquita(id){
      if(m.pant.length<2){di('Tiene que quedar al menos una pantalla');Dlg.si('Es la única pantalla. ¿Volver a las de serie?',{aceptar:'Volver a las de serie'}).then(ok=>{if(ok)deSerie();});return;}
      const p=m.pant.find(x=>x.id===id);if(!await Dlg.si('¿Quitar la pantalla «'+nomP(p)+'»?',{aceptar:'Quitar',peligro:true}))return;
      const i=m.pant.findIndex(x=>x.id===id);if(i<0)return;const l=quita(m.pant,id);if(U.sel===id){U.sel=l[Math.min(i,l.length-1)].id;U.elige=null;}
      pon(l,F('elige',U.sel));di('Pantalla quitada');},
    async serie(){if(await Dlg.si('¿Volver a las pantallas de serie? Se pierden las que has preparado para este dispositivo.',{aceptar:'Volver a las de serie',peligro:true}))deSerie();},
    nbloque:t=>{const p=pant(),b=nuevoBloque(t),bl=anade(p.bl,b,MAX_BL);if(bl===p.bl)return;const x=bl[bl.length-1];U.mas='';U.elige=t==='nota'||t==='arte'?{bid:x.id,q:'',tipo:'',n:1}:null;
      ponB(bl,t==='nota'||t==='arte'?'[data-c="q"]':t==='texto'?'[data-c="tx"][data-id="'+x.id+'"]':F('bquita',x.id));di('Añadido: '+BLOQUES[t].n);},
    bsube:id=>{ponB(mueve(pant().bl,id,-1),F('bsube',id),F('bbaja',id));},
    bbaja:id=>{ponB(mueve(pant().bl,id,1),F('bbaja',id),F('bsube',id));},
    bquita:id=>{const b=bloque(id);if(U.elige&&U.elige.bid===id)U.elige=null;ponB(quita(pant().bl,id),F('mas','bloque'));di('Quitado: '+nomB(b));},
    busca:id=>{U.elige=U.elige&&U.elige.bid===id?null:{bid:id,q:'',tipo:'',n:1};if(U.elige)pinta('[data-c="q"]');else pinta(F('busca',id));},
    masres:()=>{const n=d.querySelectorAll('[data-res] li').length;U.elige.n=n+1;pintaRes();const x=d.querySelectorAll('[data-res] li button')[n];if(x)x.focus();},
    pon:nid=>{const b=bloque(U.elige.bid);if(!b)return;
      if(b.t==='nota'){U.elige=null;ponB(cambia(pant().bl,b.id,{nid}),F('busca',b.id));di('Nota elegida');return;}
      const ya=b.nids.includes(nid);if(!ya&&b.nids.length>=MAX_NIDS)return;
      ponB(cambia(pant().bl,b.id,{nids:ya?b.nids.filter(x=>x!==nid):[...b.nids,nid]}),F('pon',nid));di(ya?'Imagen quitada':'Imagen añadida');},
    artequita:(id,e)=>{const b=bloque(id);ponB(cambia(pant().bl,id,{nids:b.nids.filter(x=>x!==e.dataset.n)}),F('artequita',id),F('busca',id));di('Imagen quitada');},
  };
  function deSerie(){const l=serie(m.modo);U.sel=l[0].id;U.elige=null;U.mas='';pon(l,F('elige',l[0].id));di('Pantallas de serie');}
  d.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&Object.hasOwn(HAZ,b.dataset.p))HAZ[b.dataset.p](b.dataset.id,b);});
  let t=0;
  d.addEventListener('input',e=>{
    const k=e.target.dataset.c,v=e.target.value;
    if(k==='nom'){m.pant=cambia(m.pant,pant().id,{n:v.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,MAX_NOM)});const n=I.querySelector('li.on [data-nomp]');if(n)n.textContent=nomP(pant());}
    else if(k==='tx')m.pant=cambia(m.pant,pant().id,{bl:cambia(pant().bl,e.target.dataset.id,{tx:v.slice(0,MAX_TX)})});
    else if(k==='q'){U.elige.q=v;U.elige.n=1;clearTimeout(t);t=setTimeout(()=>{if(U.elige)pintaRes();},180);return;}
    else return;
    alCambiar();});
  d.addEventListener('change',e=>{
    const k=e.target.dataset.c||'',id=e.target.dataset.id;
    if(k==='pl'){if(e.target.value)pon(cambia(m.pant,pant().id,{pl:e.target.value}));}
    else if(k==='tipo'){U.elige.tipo=e.target.value;U.elige.n=1;pintaRes();}
    else if(k==='w'){const b={...bloque(id)};delete b.w;ponB(pant().bl.map(x=>x.id===id?e.target.checked?{...b,w:2}:b:x));}
    else if(k.startsWith('g-'))ponB(cambia(pant().bl,id,{[k.slice(2)]:e.target.checked}));});
  /* Esc cierra primero lo que esté abierto dentro */
  d.addEventListener('cancel',e=>{if(e.target!==d||!U.mas&&!U.elige)return;e.preventDefault();const f=U.elige?F('busca',U.elige.bid):F('mas',U.mas);U.mas='';U.elige=null;pinta(f);});
  d.addEventListener('close',()=>{clearTimeout(t);d.remove();});
  document.body.append(d);d.showModal();pinta(F('elige',U.sel));
  return d;
}
export {abrePantallas};
