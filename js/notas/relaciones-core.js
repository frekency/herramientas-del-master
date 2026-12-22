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
     · A mano, desde el tablero (via 'manual') o desde las propiedades de relación de una nota, «miembro de», «padre o madre de»… (via 'relacion', con `tipo`; ver TIPOS_REL).
   Visibilidad: con rol 'jugador' los nodos 'dm' NO existen (ni como origen ni como destino): quien llama solo pasa en `textos` lo que ese rol puede leer.
   Uso: const G=Relaciones.construir(nodos,{rol,manuales}); G.relacionadas(key), G.entrantes(key), G.salientes(key), G.pendientes(), G.grafo(). */
window.Relaciones=(()=>{
  const fold=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  const palabras=s=>fold(s).split(/[^\p{L}\p{N}_]+/u).filter(Boolean);
  const WL=/\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{1,120}))?\]\]/g;
  const PRIO={nota:0,pj:1,comp:2};
  const SIN_AUTO=['sesion','diario','nota','handout','grupo','evento'];   // tipos de nota que solo se enlazan a mano
  /* tipos de relación que se proponen al escribir las propiedades de una nota (se puede poner cualquier otro texto): [etiqueta, inversa o null si vale igual a los dos lados, familia].
     Si A «es miembro de» B, desde B se lee «tiene como miembro» A. */
  const TIPOS_REL=[['miembro de','tiene como miembro','Facción'],['líder de','liderada por','Facción'],['sirve a','tiene a su servicio','Facción'],
    ['padre o madre de','hijo o hija de','Parentesco'],['hermano o hermana de',null,'Parentesco'],['pareja de',null,'Parentesco'],['familiar de',null,'Parentesco'],
    ['aliado de',null,'Actitud'],['amigo de',null,'Actitud'],['enemigo de',null,'Actitud'],['rival de',null,'Actitud'],['mentor de','discípulo de','Actitud'],['debe un favor a','le deben un favor','Actitud']];
  const INV=new Map(),FAM=new Map();
  for(const [a,b,f] of TIPOS_REL){INV.set(fold(a),b||a);FAM.set(fold(a),f);if(b){INV.set(fold(b),a);FAM.set(fold(b),f);}}
  const inversa=t=>INV.get(fold(t))||String(t||'');
  const simetrica=t=>{const k=fold(t);return !INV.has(k)||INV.get(k)===String(t||'')||fold(INV.get(k))===k;};
  /* familia y tono de una relación: {familia:'Facción'|'Parentesco'|'Actitud'|'', tono:'hostil'|'amistoso'|''} */
  const categoria=t=>{const k=fold(t);return {familia:FAM.get(k)||'',tono:/enemigo|rival/.test(k)?'hostil':/aliado|amigo|mentor|discipulo|favor/.test(k)?'amistoso':''};};
  /* la actitud del PNJ ante los jugadores es un texto libre: se lee por palabras clave */
  const tonoActitud=t=>{const k=fold(t);return /hostil|enemig|agresiv|odia|amenaz|desconf/.test(k)?'hostil':/amig|aliad|amable|leal|favorabl|servicial|cordial/.test(k)?'amistoso':/neutr|indiferen|cauto|reservad/.test(k)?'neutral':'';};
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
      vis:n.vis==='jugadores'||n.vis==='enlace'?n.vis:'dm',textos:(Array.isArray(n.textos)?n.textos:[]).filter(t=>typeof t==='string'&&t),refs:(Array.isArray(n.refs)?n.refs:[]).filter(t=>typeof t==='string'&&t.trim()),
      rels:(Array.isArray(n.rels)?n.rels:[]).filter(r=>r&&typeof r.con==='string'&&r.con.trim()).map(r=>({t:String(r.t||'').trim().slice(0,40),con:r.con.trim()})),estado:String(n.estado||''),actitud:String(n.actitud||'')};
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
      const k=de+'>'+a;let e=ar.get(k);if(!e){e={de,a,vias:[],tipos:[]};ar.set(k,e);}
      if(!e.vias.includes(via))e.vias.push(via);
      if(extra&&extra.tipo){if(!e.tipo)e.tipo=extra.tipo;if(!e.tipos.includes(extra.tipo))e.tipos.push(extra.tipo);}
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
      for(const r of n.rels){   // propiedades de relación: «miembro de» + nombre; si no existe, queda por crear
        const d=resuelve(r.con);
        if(d)une(n.key,d.key,'relacion',r.t?{tipo:r.t}:null);
        else if(!jug){const k=palabras(r.con).join(' ');if(!k)continue;let p=pend.get(k);if(!p){p={nombre:r.con,desde:new Set()};pend.set(k,p);}p.desde.add(n.key);}   // al jugador no se le enseña un nombre que no ve
      }
    }
    for(const m of Array.isArray(op.manuales)?op.manuales:[]){
      const de=Array.isArray(m)?m[0]:m&&m.de,a=Array.isArray(m)?m[1]:m&&m.a;
      if(typeof de==='string'&&typeof a==='string'&&porKey.has(de)&&porKey.has(a))une(de,a,'manual',Array.isArray(m)?null:m);
    }
    const aristas=[...ar.values()];
    const vecinosDe=(key,entra)=>aristas.filter(e=>(entra?e.a:e.de)===key).map(e=>({key:entra?e.de:e.a,nodo:porKey.get(entra?e.de:e.a),vias:[...e.vias],...(e.tipo?{tipo:e.tipo}:{}),tipos:e.tipos.map(t=>entra?inversa(t):t)}));
    const ordena=l=>l.sort((a,b)=>PRIO[a.nodo.ambito]-PRIO[b.nodo.ambito]||a.nodo.nombre.localeCompare(b.nodo.nombre,'es'));
    /* los elementos relacionados con uno, vengan o vayan: {key, nodo, sentido:'sale'|'entra'|'ambos', vias} (los manuales cuentan en los dos sentidos) */
    function relacionadas(key){
      const m=new Map();
      for(const s of vecinosDe(key,false))m.set(s.key,{key:s.key,nodo:s.nodo,sentido:'sale',vias:s.vias,tipos:s.tipos,...(s.tipo?{tipo:s.tipo}:{})});
      for(const s of vecinosDe(key,true)){const y=m.get(s.key);if(y){y.sentido='ambos';if(s.tipo&&!y.tipo)y.tipo=s.tipo;for(const v of s.vias)if(!y.vias.includes(v))y.vias.push(v);for(const t of s.tipos)if(!y.tipos.includes(t))y.tipos.push(t);}else m.set(s.key,{key:s.key,nodo:s.nodo,sentido:'entra',vias:s.vias,tipos:s.tipos,...(s.tipo?{tipo:s.tipo}:{})});}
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
        return {nodos:todos.filter(n=>o.todos||con.has(n.key)).map(n=>({key:n.key,nombre:n.nombre,ambito:n.ambito,tipo:n.tipo,estado:n.estado,actitud:n.actitud})),aristas:aristas.map(e=>({de:e.de,a:e.a,vias:[...e.vias],tipos:[...e.tipos]}))};
      },
      /* nombres de personajes y notas que un texto nombra a secas (para marcarlos al pintar o proponer enlaces): [{key,nombre}] */
      mencionesEn:texto=>{const c=corchetes(texto),r=[],ya=new Set();
        for(const nom of c.nombres){const d=resuelve(nom);if(d&&!ya.has(d.key)){ya.add(d.key);r.push({key:d.key,nombre:d.nombre,via:'corchete'});}}
        for(const d of mencionados(c.resto,I))if(!ya.has(d.key)){ya.add(d.key);r.push({key:d.key,nombre:d.nombre,via:'nombre'});}
        return r;}
    };
  }
  /* ---- candidatos a nota: nombres propios que el texto escribe y que todavía no son ninguna nota ----
     Heurística local, sin IA: palabras con mayúscula que no abren frase («Euterpe», «Faro Viejo», «Torre de Marfil»). Una palabra suelta al principio de una frase solo cuenta si
     se repite o aparece también a mitad de frase. Quedan fuera los [[enlaces]], las palabras corrientes con mayúscula (artículos, días, meses…) y todo lo que ya existe
     (nota, personaje o compendio: `existe(nombre)`). Devuelve [{nombre, n}] de más a menos citados. */
  const CONECT=new Set(['de','del','la','las','los','el']);
  const COMUNES=new Set(('el la los las un una unos unas de del y o u e pero si no ni que quien como cuando donde mientras aunque entonces tambien tras ante bajo con sin sobre este esta estos estas ese esa esos esas aquel aquella aquellos aquellas eso esto aqui alli ya ahora luego despues antes hoy ayer manana el ella ellos ellas yo tu usted nosotros vosotros ustedes mi su sus cada todo todos toda todas nada algo alguien nadie dios lunes martes miercoles jueves viernes sabado domingo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre ademas asi otro otra otros otras muy mas menos solo durante segun hacia desde hasta por para pues uno dos tres cuatro cinco seis siete ocho nueve diez nota notas sesion pnj dm pj nivel ca pg cd').split(' '));
  function candidatos(textos,existe,op={}){
    const cuenta=new Map(),ign=new Set((op.ignorar||[]).map(fold));
    const esCap=w=>/^\p{Lu}/u.test(w)&&!(w.length>1&&w===w.toUpperCase());
    for(const t0 of Array.isArray(textos)?textos:[]){
      const t=corchetes(t0).resto,re=/[\p{L}][\p{L}'’-]*/gu,toks=[];let m;
      while((m=re.exec(t)))toks.push({w:m[0],i:m.index,f:m.index+m[0].length});
      const inicio=k=>{const a=toks[k];let j=a.i-1;while(j>=0&&/[\s"«“'(\-–—]/.test(t[j]))j--;return j<0||/[.!?¿¡:;\n]/.test(t[j])||/\n/.test(t.slice(j+1,a.i));};
      for(let k=0;k<toks.length;k++){
        if(!esCap(toks[k].w)||COMUNES.has(fold(toks[k].w))){continue;}
        const ini=inicio(k);let e=k;
        for(let j=k+1;j<toks.length;j++){
          const sep=t.slice(toks[j-1].f,toks[j].i);if(!/^[ ]$/.test(sep))break;
          if(esCap(toks[j].w)&&!COMUNES.has(fold(toks[j].w)))e=j;
          else if(CONECT.has(toks[j].w)){   // «de», «del», «de la»…: hasta dos conectores seguidos y una palabra con mayúscula
            let q=j;while(q+1<toks.length&&q<j+1&&CONECT.has(toks[q+1].w)&&/^[ ]$/.test(t.slice(toks[q].f,toks[q+1].i)))q++;
            if(q+1<toks.length&&/^[ ]$/.test(t.slice(toks[q].f,toks[q+1].i))&&esCap(toks[q+1].w)&&!COMUNES.has(fold(toks[q+1].w))){e=q+1;j=q+1;}else break;
          }else break;
        }
        const nom=t.slice(toks[k].i,toks[e].f),multi=e>k;k=e;
        if(fold(nom).replace(/[^\p{L}\p{N}]/gu,'').length<3||ign.has(fold(nom))||existe(nom))continue;
        const c=cuenta.get(fold(nom))||{nombre:nom,n:0,fuera:0,multi};
        c.n++;if(!ini||multi)c.fuera++;cuenta.set(fold(nom),c);
      }
    }
    return [...cuenta.values()].filter(c=>c.multi||c.fuera>0||c.n>=2).sort((a,b)=>b.n-a.n||a.nombre.localeCompare(b.nombre,'es')).slice(0,op.max||6).map(c=>({nombre:c.nombre,n:c.n}));
  }
  /* ---- adaptadores: de los datos de cada sitio a nodos ---- */
  /* notas de la campaña (CP). Para rol 'jugador' solo entran las visibles y solo su texto público (campos.publico); el máster ve todo lo escrito. */
  function desdeNotas(items,op={}){
    const jug=op.rol==='jugador',out=[];
    for(const i of Array.isArray(items)?items:[]){
      if(!i||typeof i.id!=='string'||!i.nombre)continue;
      const dm=!i.visibilidad||i.visibilidad==='dm',c=i.campos||{};
      if(jug&&dm)continue;
      const textos=[],refs=[],rels=[];
      if(jug){if(typeof c.publico==='string'&&c.publico)textos.push(c.publico);}
      else{
        if(i.texto)textos.push(i.texto);
        for(const [k,v] of Object.entries(c)){
          if(typeof v==='string'&&v){if(k==='grupo'&&i.tipo==='grupo')continue;   // el id del grupo no es texto de nadie
            if(['lugar','destino','dueno','padre','mision','encargo','sesion'].includes(k)&&v.length<=120&&!/\n/.test(v))refs.push(v);else textos.push(v);}
          else if(Array.isArray(v))for(const e of v){if(e&&typeof e==='object'){const t=[e.t,e.d,e.r,e.l].filter(x=>typeof x==='string'&&x).join('\n');if(t)textos.push(t);if(typeof e.lugar==='string'&&e.lugar)refs.push(e.lugar);if(typeof e.pnj==='string'&&e.pnj)refs.push(e.pnj);}}
        }
      }
      if(Array.isArray(c.relaciones))for(const r of c.relaciones)if(r&&typeof r.con==='string'&&r.con.trim()&&(!jug||r.p===true))rels.push({t:r.t,con:r.con});   // el jugador solo las marcadas como visibles
      out.push({key:'nota:'+i.id,ambito:'nota',tipo:i.tipo,nombre:i.nombre,vis:dm?'dm':i.visibilidad,textos,refs,rels,...(!jug&&i.tipo==='npc'?{estado:c.estado,actitud:c.actitud}:{})});
    }
    return out;
  }
  /* personajes: [{id, nombre, textos?}] (los que el rol puede ver) */
  const desdePersonajes=lista=>(Array.isArray(lista)?lista:[]).filter(p=>p&&p.id!=null&&p.nombre).map(p=>({key:'pj:'+p.id,ambito:'pj',tipo:'pj',nombre:p.nombre,vis:'jugadores',textos:p.textos||[]}));
  /* compendio: las filas de Indice.lista() ({ruta, ty, n, en}) ya filtradas por rol */
  const desdeCompendio=lista=>(Array.isArray(lista)?lista:[]).filter(e=>e&&e.ruta&&e.n).map(e=>({key:e.ruta,ambito:'comp',tipo:e.ty||'',nombre:e.n,alias:e.en?[e.en]:[],vis:'jugadores',textos:[]}));
  return {construir,desdeNotas,desdePersonajes,desdeCompendio,corchetes,candidatos,fold,TIPOS_REL,inversa,simetrica,categoria,tonoActitud};
})();
