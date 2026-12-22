
/* Capas flotantes nativas: los diálogos son <dialog> abiertos con showModal() (página inerte, foco contenido, capa superior, Esc) y la confirmación
   flotante es un popover manual. El resto del código sigue mandando con la propiedad «hidden»; aquí se traduce a abrir y cerrar de verdad. */
window.Capa=(()=>{
  const abre=el=>{try{if(el instanceof HTMLDialogElement){if(!el.open&&el.isConnected)el.showModal();}else if(el.matches&&el.matches('[popover]')&&el.isConnected&&!el.matches(':popover-open'))el.showPopover();}catch{}};
  const cierra=el=>{try{if(el instanceof HTMLDialogElement){if(el.open)el.close();}else if(el.matches&&el.matches('[popover]')&&el.matches(':popover-open'))el.hidePopover();}catch{}};
  const sync=el=>el.hidden?cierra(el):abre(el);
  const obs=new MutationObserver(ms=>{for(const m of ms)sync(m.target);});
  function une(el){
    if(!el||el.__capa)return;el.__capa=1;
    const d=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'hidden');
    Object.defineProperty(el,'hidden',{configurable:true,get(){return d.get.call(this);},set(v){d.set.call(this,v);sync(this);}});   // síncrono: lo que sigue a «hidden=false» ya ve el diálogo abierto
    obs.observe(el,{attributes:true,attributeFilter:['hidden']});
    if(el instanceof HTMLDialogElement){
      el.addEventListener('cancel',e=>{   // Esc o gesto de atrás
        if(el.id==='lockscr'||(el.id==='acctmodal'&&(el.classList.contains('la-on')||typeof acBloqueado==='function'&&acBloqueado()))){e.preventDefault();return;}   // ni el bloqueo ni el acceso obligatorio (ni el libro a media apertura) se saltan con Esc
        queueMicrotask(()=>{if(!e.defaultPrevented&&!el.hidden){el.hidden=true;if(typeof syncModalOpen==='function')syncModalOpen();}});   // el estado queda coherente sin esperar al evento «close»
      });
      el.addEventListener('close',()=>{if(el.open)return;   // se reabrió antes de que llegara este «close» tardío: no hay nada que cerrar
      if(el.id==='lockscr'&&!el.hidden){abre(el);return;}if(!el.hidden){el.hidden=true;if(typeof syncModalOpen==='function')syncModalOpen();}});
    }
  }
  function init(){document.querySelectorAll('dialog.modal,dialog#lockscr,#cpop').forEach(e=>{une(e);sync(e);});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  return {une,sync,abre,cierra};
})();
/* Preguntas sencillas con el mismo aspecto que el resto de la app: Dlg.si('¿Seguro?') → Promise<boolean>; Dlg.texto('¿Por qué?') → Promise<string|null>. */
window.Dlg=(()=>{
  function ask(msg,o){
    o=o||{};
    return new Promise(res=>{
      const d=document.createElement('dialog');d.className='ask';d.setAttribute('aria-labelledby','ask-t');
      const f=document.createElement('form'),p=document.createElement('p');p.id='ask-t';p.className='askt';p.textContent=msg;f.append(p);
      let inp=null;if(o.texto){inp=document.createElement('input');if(o.valor)inp.value=o.valor;inp.type='text';inp.className='askin';inp.maxLength=500;inp.autocomplete='off';inp.setAttribute('aria-labelledby','ask-t');f.append(inp);}
      const row=document.createElement('div');row.className='inline askrow';
      const no=document.createElement('button');no.type='button';no.className='btn ghost';no.textContent=o.cancelar||'Cancelar';
      const si=document.createElement('button');si.type='submit';si.className='btn '+(o.peligro?'danger':'primary');si.textContent=o.aceptar||'Aceptar';
      if(!inp)no.autofocus=true;else inp.autofocus=true;   // en una confirmación, el foco empieza en la opción segura
      row.append(no,si);f.append(row);d.append(f);
      let hecho=false;const fin=v=>{if(hecho)return;hecho=true;res(inp?(v?inp.value:null):!!v);try{d.close();}catch{}d.remove();};
      no.addEventListener('click',()=>fin(false));
      f.addEventListener('submit',e=>{e.preventDefault();fin(true);});
      d.addEventListener('cancel',()=>fin(false));d.addEventListener('close',()=>fin(false));
      document.body.append(d);try{d.showModal();}catch{fin(false);}
    });
  }
  /* Elegir entre varias salidas: Dlg.elige('¿Qué hago?',[{t:'Una'},{t:'Otra',off:true,titulo:'Por qué no'}],{cancelar:'Cancelar'}) → Promise<posición elegida | null si cancela> */
  function elige(msg,ops,o){
    o=o||{};
    return new Promise(res=>{
      const d=document.createElement('dialog');d.className='ask';d.setAttribute('aria-labelledby','ask-t');
      const f=document.createElement('form'),p=document.createElement('p');p.id='ask-t';p.className='askt';p.textContent=msg;f.append(p);
      const row=document.createElement('div');row.className='inline askrow';row.style.flexWrap='wrap';
      let hecho=false;const fin=v=>{if(hecho)return;hecho=true;res(v);try{d.close();}catch{}d.remove();};
      const no=document.createElement('button');no.type='button';no.className='btn ghost';no.textContent=o.cancelar||'Cancelar';no.autofocus=true;no.addEventListener('click',()=>fin(null));
      row.append(no);
      ops.forEach((x,i)=>{const b=document.createElement('button');b.type='button';b.className='btn '+(x.peligro?'danger':'primary');b.textContent=x.t;if(x.off){b.disabled=true;if(x.titulo)b.title=x.titulo;}b.addEventListener('click',()=>fin(i));row.append(b);});
      f.append(row);d.append(f);
      d.addEventListener('cancel',()=>fin(null));d.addEventListener('close',()=>fin(null));
      document.body.append(d);try{d.showModal();}catch{fin(null);}
    });
  }
  return {si:(m,o)=>ask(m,o),texto:(m,o)=>ask(m,{...o,texto:true}),elige};
})();
