/* Relaciones entre notas (tanda 1): quién menciona a quién. Puro: sin DOM ni almacenamiento; se prueba aparte. Vale igual en la app y en la web.
   Todo lo que se crea es un NODO con una llave única; las relaciones se DERIVAN del texto (no se guardan) y se suman a las manuales.
     llaves:  «nota:<id>» (nota de la campaña: PNJ, lugar, sesión…), «pj:<id>» (personaje) y «<apartado>:<slug>» (entrada del compendio, la misma de Indice).
     nodo:    {key, ambito:'nota'|'pj'|'comp', tipo, nombre, alias:[], vis:'dm'|'jugadores', textos:[string], refs:[string], auto:bool}
              textos = todo el texto escrito en el elemento; refs = campos que guardan el nombre de otro elemento (dueño, lugar, encargo…).
   Cómo se relaciona un texto con un elemento:
     · «[[Nombre]]» o «[[Nombre|texto]]»: enlace a mano (via 'corchete'). Si no existe nadie con ese nombre queda como PENDIENTE de crear (como en Obsidian).
     · Escribir el nombre a secas (via 'nombre'), sin corchetes: solo con los nodos `auto`. Decide el AUTO por defecto: notas de campaña y personajes con nombre
       de 3 letras o más (salvo sesiones, diario, notas y galería, que solo se enlazan a mano); entradas del compendio solo con nombres de varias palabras
       (así «Luz» o «Sentido» no relacionan nada, pero «Bola de fuego» sí). Se busca sin mayúsculas ni tildes y gana el nombre más largo.
     · Un campo cuyo valor es exactamente el nombre de otro elemento (via 'campo').
     · A mano, desde el tablero o las propiedades de relación (via 'manual').
   Visibilidad: con rol 'jugador' los nodos 'dm' NO existen (ni como origen ni como destino): quien llama solo pasa en `textos` lo que ese rol puede leer.
   Uso: const G=Relaciones.construir(nodos,{rol,manuales}); G.relacionadas(key), G.entrantes(key), G.salientes(key), G.pendientes(), G.grafo(). */
window.Relaciones=(()=>{
  const fold=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  const palabras=s=>fold(s).split(/[^\p{L}\p{N}_]+/u).filter(Boolean);
  const WL=/\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{1,120}))?\]\]/g;
  const PRIO={nota:0,pj:1,comp:2};
  const SIN_AUTO=['sesion','diario','nota','handout','evento'];   // tipos de nota que solo se enlazan a mano
  const MAX_PAL=8;   // palabras de los nombres que se buscan a secas
  const ambitoDe=k=>k.startsWith('nota:')?'nota':k.startsWith('pj:')?'pj':'comp';
  /* ¿se puede mencionar a secas? */
  function autoPorDefecto(n){
    const nom=String(n.nombre||'').trim();if(!nom)return false;
    if(n.ambito==='comp')return palabras(nom).length>=2&&nom.length>=5;
    if(n.ambito==='nota'&&SIN_AUTO.includes(n.tipo))return false;
    return fold(nom).replace(/[^\p{L}\p{N}]/gu,'').length>=3;
  }
  function norm(n){
    if(!n||typeof n.key!=='string'||!n.key)return null;
    const ambito=['nota','pj','comp'].includes(n.ambito)?n.ambito:ambitoDe(n.key);
    const o={key:n.key,ambito,tipo:String(n.tipo||''),nombre:String(n.nombre||'').trim(),alias:(Array.isArray(n.alias)?n.alias:[]).map(a=>String(a||'').trim()).filter(Boolean),
      vis:n.vis==='jugadores'||n.vis==='enlace'?n.vis:'dm',textos:(Array.isArray(n.textos)?n.textos:[]).filter(t=>typeof t==='string'&&t),refs:(Array.isArray(n.refs)?n.refs:[]).filter(t=>typeof t==='string'&&t.trim())};
    o.auto=typeof n.auto==='boolean'?n.auto:autoPorDefecto(o);
    return o;
  }
  /* los [[enlaces]] de un texto (el nombre, sin el «|texto») y el texto sin ellos */
  function corchetes(texto){const t=String(texto||''),nombres=[];for(const m of t.matchAll(WL))nombres.push(m[1].trim());return {nombres,resto:t.replace(WL,' ')};}
  /* nombre a secas: índice «palabras del nombre» → nodos (sin el nombre de cada nodo repetido) */
  function indiceNombres(nodos){
    const ix=new Map();let max=1;
    for(const n of nodos){
      if(!n.auto)continue;
      for(const nom of [n.nombre,...n.alias]){
        const p=palabras(nom);if(!p.length||p.length>MAX_PAL)continue;
        if(n.ambito==='comp'&&p.length<2)continue;   // un alias suelto de una entrada del compendio tampoco
        const k=p.join(' ');if(!ix.has(k))ix.set(k,[]);
        if(!ix.get(k).includes(n))ix.get(k).push(n);
        if(p.length>max)max=p.length;
      }
    }
    for(const l of ix.values())l.sort((a,b)=>PRIO[a.ambito]-PRIO[b.ambito]);
    return {ix,max};
  }
  /* los nodos que un texto nombra a secas: de izquierda a derecha, el nombre más largo gana y no se solapan */
  function mencionados(texto,I){
    const p=palabras(texto),out=[];let i=0;
    while(i<p.length){
      let hit=null,len=0;
      for(let l=Math.min(I.max,p.length-i);l>=1;l--){const k=p.slice(i,i+l).join(' '),c=I.ix.get(k);if(c){hit=c[0];len=l;break;}}
      if(hit){out.push(hit);i+=len;}else i++;
    }
    return out;
  }
  function construir(lista,op={}){
    const jug=op.rol==='jugador';
    const nodos=(Array.isArray(lista)?lista:[]).map(norm).filter(n=>n&&(!jug||n.vis!=='dm'));
    const porKey=new Map();for(const n of nodos)if(!porKey.has(n.key))porKey.set(n.key,n);
    const todos=[...porKey.values()];
    /* por nombre exacto (para [[enlaces]] y campos): gana nota, luego personaje, luego compendio */
    const exacto=new Map();
    for(const n of todos)for(const nom of [n.nombre,...n.alias]){const k=palabras(nom).join(' ');if(!k)continue;if(!exacto.has(k))exacto.set(k,[]);if(!exacto.get(k).includes(n))exacto.get(k).push(n);}
    for(const l of exacto.values())l.sort((a,b)=>PRIO[a.ambito]-PRIO[b.ambito]);
    const resuelve=nombre=>{const l=exacto.get(palabras(nombre).join(' '));return l?l[0]:null;};
    const I=indiceNombres(todos),ar=new Map(),pend=new Map();
    const une=(de,a,via,extra)=>{
      if(de===a)return;
      const k=de+'>'+a;let e=ar.get(k);if(!e){e={de,a,vias:[]};ar.set(k,e);}
      if(!e.vias.includes(via))e.vias.push(via);
      if(extra&&extra.tipo&&!e.tipo)e.tipo=extra.tipo;
    };
    for(const n of todos){
      for(const t of n.textos){
        const c=corchetes(t);
        for(const nom of c.nombres){
          const d=resuelve(nom);
          if(d)une(n.key,d.key,'corchete');
          else{const k=palabras(nom).join(' ');if(!k)continue;let p=pend.get(k);if(!p){p={nombre:nom,desde:new Set()};pend.set(k,p);}p.desde.add(n.key);}
        }
        for(const d of mencionados(c.resto,I))une(n.key,d.key,'nombre');
      }
      for(const r of n.refs){const d=resuelve(r);if(d)une(n.key,d.key,'campo');}
    }
    for(const m of Array.isArray(op.manuales)?op.manuales:[]){
      const de=Array.isArray(m)?m[0]:m&&m.de,a=Array.isArray(m)?m[1]:m&&m.a;
      if(typeof de==='string'&&typeof a==='string'&&porKey.has(de)&&porKey.has(a))une(de,a,'manual',Array.isArray(m)?null:m);
    }
    const aristas=[...ar.values()];
    const vecinosDe=(key,entra)=>aristas.filter(e=>(entra?e.a:e.de)===key).map(e=>({key:entra?e.de:e.a,nodo:porKey.get(entra?e.de:e.a),vias:[...e.vias],...(e.tipo?{tipo:e.tipo}:{})}));
    const ordena=l=>l.sort((a,b)=>PRIO[a.nodo.ambito]-PRIO[b.nodo.ambito]||a.nodo.nombre.localeCompare(b.nodo.nombre,'es'));
    /* los elementos relacionados con uno, vengan o vayan: {key, nodo, sentido:'sale'|'entra'|'ambos', vias} (los manuales cuentan en los dos sentidos) */
    function relacionadas(key){
      const m=new Map();
      for(const s of vecinosDe(key,false))m.set(s.key,{key:s.key,nodo:s.nodo,sentido:'sale',vias:s.vias,...(s.tipo?{tipo:s.tipo}:{})});
      for(const s of vecinosDe(key,true)){const y=m.get(s.key);if(y){y.sentido='ambos';if(s.tipo&&!y.tipo)y.tipo=s.tipo;for(const v of s.vias)if(!y.vias.includes(v))y.vias.push(v);}else m.set(s.key,{key:s.key,nodo:s.nodo,sentido:'entra',vias:s.vias,...(s.tipo?{tipo:s.tipo}:{})});}
      return ordena([...m.values()]);
    }
    return {
      nodo:key=>porKey.get(key)||null,
      salientes:key=>ordena(vecinosDe(key,false)),
      entrantes:key=>ordena(vecinosDe(key,true)),
      relacionadas,
      /* [[enlaces]] sin destino: [{nombre, desde:[llaves]}], con «desde» filtrado si se da una llave */
      pendientes:key=>[...pend.values()].filter(p=>!key||p.desde.has(key)).map(p=>({nombre:p.nombre,desde:[...p.desde]})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')),
      resuelve,
      /* para dibujar el grafo: los nodos con alguna relación (o todos con todos:true) y las aristas */
      grafo:(o={})=>{
        const con=new Set();for(const e of aristas){con.add(e.de);con.add(e.a);}
        return {nodos:todos.filter(n=>o.todos||con.has(n.key)).map(n=>({key:n.key,nombre:n.nombre,ambito:n.ambito,tipo:n.tipo})),aristas:aristas.map(e=>({de:e.de,a:e.a,vias:[...e.vias]}))};
      },
      /* nombres de personajes y notas que un texto nombra a secas (para marcarlos al pintar o proponer enlaces): [{key,nombre}] */
      mencionesEn:texto=>{const c=corchetes(texto),r=[],ya=new Set();
        for(const nom of c.nombres){const d=resuelve(nom);if(d&&!ya.has(d.key)){ya.add(d.key);r.push({key:d.key,nombre:d.nombre,via:'corchete'});}}
        for(const d of mencionados(c.resto,I))if(!ya.has(d.key)){ya.add(d.key);r.push({key:d.key,nombre:d.nombre,via:'nombre'});}
        return r;}
    };
  }
  /* ---- adaptadores: de los datos de cada sitio a nodos ---- */
  /* notas de la campaña (CP). Para rol 'jugador' solo entran las visibles y solo su texto público (campos.publico); el máster ve todo lo escrito. */
  function desdeNotas(items,op={}){
    const jug=op.rol==='jugador',out=[];
    for(const i of Array.isArray(items)?items:[]){
      if(!i||typeof i.id!=='string'||!i.nombre)continue;
      const dm=!i.visibilidad||i.visibilidad==='dm',c=i.campos||{};
      if(jug&&dm)continue;
      const textos=[],refs=[];
      if(jug){if(typeof c.publico==='string'&&c.publico)textos.push(c.publico);}
      else{
        if(i.texto)textos.push(i.texto);
        for(const [k,v] of Object.entries(c)){
          if(typeof v==='string'&&v){if(['lugar','dueno','padre','mision','encargo','sesion'].includes(k)&&v.length<=120&&!/\n/.test(v))refs.push(v);else textos.push(v);}
          else if(Array.isArray(v))for(const e of v){if(e&&typeof e==='object'){const t=[e.t,e.d,e.r,e.l].filter(x=>typeof x==='string'&&x).join('\n');if(t)textos.push(t);if(typeof e.lugar==='string'&&e.lugar)refs.push(e.lugar);if(typeof e.pnj==='string'&&e.pnj)refs.push(e.pnj);}}
        }
      }
      out.push({key:'nota:'+i.id,ambito:'nota',tipo:i.tipo,nombre:i.nombre,vis:dm?'dm':i.visibilidad,textos,refs});
    }
    return out;
  }
  /* personajes: [{id, nombre, textos?}] (los que el rol puede ver) */
  const desdePersonajes=lista=>(Array.isArray(lista)?lista:[]).filter(p=>p&&p.id!=null&&p.nombre).map(p=>({key:'pj:'+p.id,ambito:'pj',tipo:'pj',nombre:p.nombre,vis:'jugadores',textos:p.textos||[]}));
  /* compendio: las filas de Indice.lista() ({ruta, ty, n, en}) ya filtradas por rol */
  const desdeCompendio=lista=>(Array.isArray(lista)?lista:[]).filter(e=>e&&e.ruta&&e.n).map(e=>({key:e.ruta,ambito:'comp',tipo:e.ty||'',nombre:e.n,alias:e.en?[e.en]:[],vis:'jugadores',textos:[]}));
  return {construir,desdeNotas,desdePersonajes,desdeCompendio,corchetes,fold};
})();
