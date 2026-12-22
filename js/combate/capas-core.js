window.CapasTablero=(()=>{
/* Capas del tablero del combate (la página «Mapa»), al estilo de los editores de mapas (Inkarnate y similares). Puro: sin DOM.
   La imagen del mapa, su cuadrícula y las fichas no están aquí: lo que va aquí es lo que el máster pone a mano encima (por ahora, las mediciones de áreas).
   Es de la sesión de mesa: no se guarda en el combate ni en la nube (la interfaz tiene un almacén por mapa táctico, en memoria).

   DOS COSAS DISTINTAS
     CLASE (qué es cada cosa): mediciones (js/combate/areas-core.js); más adelante árboles, prefabs, muros, puertas, trampas (PREVISTAS, sin hacer). Cada clase trae sus reglas:
       {id, nombre, dibuja(elementos, ctx) → SVG, editor? (qué panel la edita), describe?(elemento) → texto}
     CAPA (dónde está): la crea, nombra y ordena el máster. Cualquier capa puede tener cosas de cualquier clase.
       {id, nombre, visible, bloqueada}. Se dibujan de abajo arriba en el orden de la lista; dentro de cada capa, sus elementos por su orden (lo último puesto, encima).
       Ocultar una capa la quita del tablero y de la mesa sin borrar nada; bloquearla impide elegir, mover o editar lo que tiene. Lo nuevo va a la capa activa.
   ELEMENTO = {id, capa, clase, tipo, datos, orden (de dibujo dentro de su capa), visible}

   CapasTablero.crear({capas: ['Mediciones']}) → almacén:
     clases:    defineClase(clase) · clase(id) · clases()
     capas:     nuevaCapa(nombre, {id}) · capas() (de abajo arriba) · capa(id) · renombra(id, nombre) · mueveCapa(id, ±n)
                borraCapa(id) (no la última) · ponVisible(id, v) · visible(id) · ponBloqueada(id, v) · bloqueada(id) · activa() · ponActiva(id)
     elementos: registra(capa, clase, tipo, datos, {id, visible}) → elemento; con un id que ya existe lo actualiza en su sitio (mismo orden, sin duplicar)
                cambia(id, {tipo, datos, visible}) · quita(id) · vacia(capa) → cuántos · elemento(id) · lista(capa) · cuenta(capa)
                deClase(clase) (en orden de dibujo) · mueveA(id, capa) · ordena(id, 'frente' | 'fondo' | ±1)
     dibuja(ctx) → [{capa, visible, svg}]: una entrada por capa, de abajo arriba; las ocultas, con svg vacío (ctx.filtra(e), opcional)
     escucha(fn) → quitar: fn({que, capa, id}) después de cada cambio

   CÓMO SE AÑADE UNA CLASE NUEVA sin tocar lo que hay: defineClase con sus reglas de dibujo y registrar sus elementos en una capa. La lista de capas, el ojo, el candado,
   el contador, el orden, «Borrar todo de esta capa» y la mesa la tratan igual que a las mediciones. */
const PREVISTAS=[{id:'arboles',nombre:'Árboles'},{id:'prefabs',nombre:'Prefabs'},{id:'muros',nombre:'Muros'},{id:'puertas',nombre:'Puertas'},{id:'trampas',nombre:'Trampas'}];
const NOMBRE_MAX=40;

function crear({capas:iniciales=['Mediciones']}={}){
  const clases=new Map(),capas=[],elems=new Map(),oyentes=new Set();
  let activa=null,nCapa=0,nElem=0,nOrden=0;
  const avisa=(que,capa,id)=>{for(const fn of oyentes)fn({que,capa,id});};
  const copia=d=>JSON.parse(JSON.stringify(d));
  const capaDe=id=>capas.find(c=>c.id===id)||null;
  const debe=id=>{const c=capaDe(id);if(!c)throw new Error('No existe la capa '+id);return c;};
  const nombre=(n,def)=>String(n==null?'':n).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,NOMBRE_MAX)||def;
  const C={
    /* ---- clases */
    defineClase(cl){
      if(!cl||!cl.id||typeof cl.dibuja!=='function')throw new Error('Una clase necesita id y dibuja()');
      if(clases.has(cl.id))throw new Error('Clase repetida: '+cl.id);
      clases.set(cl.id,{nombre:cl.id,...cl});
      return C;
    },
    clase:id=>clases.get(id)||null,
    clases:()=>[...clases.values()],

    /* ---- capas */
    nuevaCapa(n,{id}={}){
      if(id&&capaDe(id))throw new Error('Capa repetida: '+id);
      let nid=id;while(!nid||capaDe(nid))nid='capa-'+ ++nCapa;
      const c={id:nid,nombre:nombre(n,'Capa '+(capas.length+1)),visible:true,bloqueada:false};
      capas.push(c);
      activa=c.id;
      avisa('capa',c.id,null);
      return {...c};
    },
    capas:()=>capas.map(c=>({...c})),
    capa:id=>{const c=capaDe(id);return c?{...c}:null;},
    renombra(id,n){const c=debe(id),v=nombre(n,'');if(v&&v!==c.nombre){c.nombre=v;avisa('capa',id,null);return true;}return false;},
    mueveCapa(id,d){
      const i=capas.indexOf(debe(id)),j=Math.max(0,Math.min(capas.length-1,i+d));
      if(i===j)return false;
      capas.splice(j,0,capas.splice(i,1)[0]);
      avisa('capa',id,null);
      return true;
    },
    borraCapa(id){
      const c=debe(id);
      if(capas.length===1)return false;
      for(const [k,e] of elems)if(e.capa===id)elems.delete(k);
      capas.splice(capas.indexOf(c),1);
      if(activa===id)activa=capas[capas.length-1].id;
      avisa('capa',id,null);
      return true;
    },
    ponVisible(id,v){const c=debe(id);if(c.visible!==!!v){c.visible=!!v;avisa('visible',id,null);}},
    visible:id=>debe(id).visible,
    ponBloqueada(id,v){const c=debe(id);if(c.bloqueada!==!!v){c.bloqueada=!!v;avisa('bloqueo',id,null);}},
    bloqueada:id=>debe(id).bloqueada,
    activa:()=>activa,
    ponActiva(id){debe(id);if(activa!==id){activa=id;avisa('activa',id,null);}},

    /* ---- elementos */
    registra(capa,clase,tipo,datos,{id,visible=true}={}){
      debe(capa);
      if(!clases.has(clase))throw new Error('Clase sin definir: '+clase);
      if(id&&elems.has(id)){
        const e=elems.get(id);
        e.capa=capa;e.clase=clase;e.tipo=tipo;e.datos=copia(datos);e.visible=visible;
        avisa('cambia',capa,id);
        return e;
      }
      let nid=id;while(!nid||elems.has(nid))nid='e'+ ++nElem;
      const e={id:nid,capa,clase,tipo,datos:copia(datos),orden:++nOrden,visible};
      elems.set(e.id,e);
      avisa('registra',capa,e.id);
      return e;
    },
    cambia(id,{tipo,datos,visible}={}){
      const e=elems.get(id);
      if(!e)return null;
      if(tipo!==undefined)e.tipo=tipo;
      if(datos!==undefined)e.datos=copia(datos);
      if(visible!==undefined)e.visible=!!visible;
      avisa('cambia',e.capa,id);
      return e;
    },
    quita(id){const e=elems.get(id);if(!e)return false;elems.delete(id);avisa('quita',e.capa,id);return true;},
    vacia(capa){
      debe(capa);
      let n=0;
      for(const [k,e] of elems)if(e.capa===capa){elems.delete(k);n++;}
      if(n)avisa('vacia',capa,null);
      return n;
    },
    elemento:id=>elems.get(id)||null,
    lista:capa=>[...elems.values()].filter(e=>e.capa===capa).sort((a,b)=>a.orden-b.orden),
    cuenta:capa=>{let n=0;for(const e of elems.values())if(e.capa===capa)n++;return n;},
    deClase:clase=>capas.flatMap(c=>C.lista(c.id).filter(e=>e.clase===clase)),
    mueveA(id,capa){const e=elems.get(id);debe(capa);if(!e||e.capa===capa)return false;const de=e.capa;e.capa=capa;e.orden=++nOrden;avisa('mueve',de,id);avisa('mueve',capa,id);return true;},
    ordena(id,como){
      const e=elems.get(id);
      if(!e)return false;
      const l=C.lista(e.capa),i=l.indexOf(e);
      if(como==='frente'){if(i===l.length-1)return false;e.orden=++nOrden;}
      else if(como==='fondo'){if(i===0)return false;e.orden=l[0].orden-1;}
      else{const j=i+Math.sign(como);if(j<0||j>=l.length)return false;[e.orden,l[j].orden]=[l[j].orden,e.orden];}
      avisa('orden',e.capa,id);
      return true;
    },

    /* ---- dibujo: capa a capa, de abajo arriba; cada tramo seguido de una misma clase lo dibuja esa clase */
    dibuja(ctx={}){
      return capas.map(c=>{
        if(!c.visible)return {capa:c.id,visible:false,svg:''};
        let svg='',tramo=[];
        const suelta=()=>{if(tramo.length)svg+=clases.get(tramo[0].clase).dibuja(tramo,ctx);tramo=[];};
        for(const e of C.lista(c.id)){if(!e.visible||(ctx.filtra&&!ctx.filtra(e)))continue;if(tramo.length&&tramo[0].clase!==e.clase)suelta();tramo.push(e);}
        suelta();
        return {capa:c.id,visible:true,svg};
      });
    },
    escucha(fn){oyentes.add(fn);return ()=>oyentes.delete(fn);},
  };
  for(const n of iniciales)C.nuevaCapa(n);
  if(capas.length)activa=capas[0].id;
  return C;
}

return {crear,PREVISTAS,NOMBRE_MAX};
})();
