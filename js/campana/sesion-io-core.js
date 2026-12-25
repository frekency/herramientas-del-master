
/* Importar una sesión completa desde un archivo .json (formato «hdm-sesion», versión 1). Puro: no toca el DOM ni el almacenamiento.
   analizar(entrada, ctx) recibe lo que ya hay (ctx.items = notas de la campaña, ctx.presets = encuentros guardados) y devuelve, sin cambiar nada,
   lo que habría que añadir; quien llama lo guarda. Lo que ya existe (mismo tipo y nombre, o mismo nombre de encuentro) se conserva y se enlaza:
   nunca se pisa. La sesión se crea siempre nueva. Los enlaces entre elementos son por nombre, como en el resto de la campaña.
   ctx: {items, presets, hoy:'AAAA-MM-DD', uid(), criatura(nombre)→{tpl,hp,ac,ib}|null, Notas, Eventos, Harptos} (los tres últimos, por defecto, los globales;
   Harptos —reloj-core, que se carga antes— valida la fecha del mundo contra el calendario). */
window.SesionIO=(()=>{
  const FORMATO='hdm-sesion',VERSION=1,MAX_ITEMS=2000;
  const SECCIONES=[['pnj','npc'],['lugares','lugar'],['tiendas','tienda'],['misiones','mision'],['puzzles','puzzle'],['documentos','handout'],['notas','nota']];
  const K_RAIZ=['formato','version','sesion','encuentros',...SECCIONES.map(s=>s[0])];
  const K_SESION=['nombre','fecha','hora','estado','plan','introduccion','resumen','resumenJugadores','escenas','encuentros','fechaMundo','fechaMundoFin'];   // fechaMundo(Fin): opcionales, {a,m,d} o {a,f} (fiesta)
  const K_ESCENA=['titulo','tipo','lugar','pnj','textoJugadores','plan','resumenJugadores','mostrarResumen','hecha','encuentros'];
  const K_ITEM=['nombre','texto','visibilidad','campos','img','mapa','tok'];
  const K_ENC=['nombre','criaturas','eventos'];
  const K_CRIA=['nombre','cantidad','pg','ca','iniciativa','faccion','color','notas'];
  const ESTADOS=['planeada','jugada','cancelada'],TIPOS_ESCENA=['exploracion','social','combate','misterio','descanso','otra'];
  const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const s=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const clave=v=>String(v||'').trim().toLowerCase();
  const ent=(v,a,b,d)=>{if(v===''||v==null)return d;const x=Math.round(Number(v));return Number.isFinite(x)?Math.min(b,Math.max(a,x)):d;};
  const uidPor=()=>Math.random().toString(36).slice(2,9);
  function extra(o,validas,donde,avisos){for(const k of Object.keys(o))if(!validas.includes(k))avisos.push(donde+': la clave «'+k+'» no existe en el formato; se ignora');}

  function analizar(entrada,ctx){
    ctx=ctx||{};
    const N=ctx.Notas||window.Notas,EV=ctx.Eventos||window.Eventos,H=ctx.Harptos||window.Harptos,uid=ctx.uid||uidPor;
    const items=Array.isArray(ctx.items)?ctx.items:[],presets=Array.isArray(ctx.presets)?ctx.presets:[];
    const errores=[],avisos=[],fallo=()=>({ok:false,errores,avisos});
    let d=entrada;
    if(typeof d==='string'){
      const t=d.replace(/^﻿/,'');
      try{d=JSON.parse(t);}
      catch(e){   // la respuesta de un chat suele venir con ```json … ``` y alguna frase alrededor: se prueba solo lo que hay entre la primera { y la última }
        const i=t.indexOf('{'),j=t.lastIndexOf('}');let ok=false;
        if(i>=0&&j>i){try{d=JSON.parse(t.slice(i,j+1));ok=true;}catch{}}
        if(!ok){errores.push('El texto no es un JSON válido ('+e.message+')');return fallo();}
      }
    }
    if(!obj(d)){errores.push('La raíz del archivo tiene que ser un objeto { … }');return fallo();}
    if(d.formato!==FORMATO)errores.push('Falta «"formato": "'+FORMATO+'"»: este archivo no es una sesión de Herramientas del Máster');
    if(d.version!==VERSION)errores.push(Number.isInteger(d.version)&&d.version>VERSION?'El archivo es de una versión más nueva del formato ('+d.version+'): actualiza la aplicación':'Falta «"version": '+VERSION+'»');
    if(!obj(d.sesion))errores.push('Falta el objeto «sesion»');
    if(errores.length)return fallo();
    extra(d,K_RAIZ,'Raíz',avisos);

    /* ---- encuentros: los del archivo (nuevos o ya existentes por nombre) ---- */
    const idEnc=new Map(),presetsNuevos=[],encExistentes=[];
    const buscaEnc=nombre=>{const k=clave(nombre);if(idEnc.has(k))return idEnc.get(k);const p=presets.find(x=>clave(x.n)===k&&x.id);return p?p.id:null;};
    if(d.encuentros!=null&&!Array.isArray(d.encuentros))errores.push('«encuentros» tiene que ser una lista');
    (Array.isArray(d.encuentros)?d.encuentros:[]).forEach((e,i)=>{
      const w='encuentros['+i+']';
      if(!obj(e)){errores.push(w+': tiene que ser un objeto');return;}
      extra(e,K_ENC,w,avisos);
      const nombre=s(e.nombre,80).trim();if(!nombre){errores.push(w+': falta «nombre»');return;}
      const k=clave(nombre);
      if(idEnc.has(k)){avisos.push(w+': «'+nombre+'» está repetido en el archivo; se usa el primero');return;}
      const ya=presets.find(p=>clave(p.n)===k&&p.id);
      if(ya){idEnc.set(k,ya.id);encExistentes.push(nombre);return;}
      const filas=Array.isArray(e.criaturas)?e.criaturas:[];
      if(!filas.length){errores.push(w+' («'+nombre+'»): necesita al menos una criatura');return;}
      const lista=[];
      filas.forEach((c,j)=>{
        const wc=w+'.criaturas['+j+']';
        if(!obj(c)||!s(c.nombre,60).trim()){errores.push(wc+': falta «nombre»');return;}
        extra(c,K_CRIA,wc,avisos);
        const nom=s(c.nombre,60).trim(),cant=ent(c.cantidad,1,40,1),b=ctx.criatura?ctx.criatura(nom):null;
        let pg=ent(c.pg,1,99999,b&&b.hp>0?Math.round(b.hp):null);
        if(!b)avisos.push(wc+': «'+nom+'» no está en el bestiario; entra sin ficha propia'+(pg==null?' y con 1 PG (ajústalo)':''));
        if(pg==null)pg=1;
        const ac=ent(c.ca,0,99,b&&b.ac!=null?b.ac:null),ib=ent(c.iniciativa,-20,40,b&&b.ib?b.ib:0);
        const fname=s(c.faccion,40).trim()||'Enemigos',fcolor=/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'#d0453c',notes=s(c.notas,300);
        for(let n=1;n<=cant;n++)lista.push({tpl:b?b.tpl:null,name:cant>1?nom+' '+n:nom,fname,fcolor,maxHp:pg,ac,initBonus:ib,notes});
      });
      if(!lista.length)return;
      /* los refuerzos de un evento que nombran una criatura del bestiario toman de ella su ficha, PG y CA si no se dan */
      const evs=(Array.isArray(e.eventos)?e.eventos:[]).map(x=>{
        if(!obj(x)||!Array.isArray(x.refuerzos))return x;
        return {...x,refuerzos:x.refuerzos.map(r=>{
          if(!obj(r)||typeof r.name!=='string'||!ctx.criatura)return r;
          const b=ctx.criatura(r.name.trim());if(!b)return r;
          return {...r,tpl:r.tpl||b.tpl,hp:r.hp!=null?r.hp:b.hp,ac:r.ac!=null?r.ac:b.ac,ib:r.ib!=null?r.ib:(b.ib||0)};})};});
      if(e.eventos!=null&&!Array.isArray(e.eventos))avisos.push(w+': «eventos» tiene que ser una lista; se ignora');
      const id=uid();idEnc.set(k,id);
      presetsNuevos.push({id,n:nombre,items:lista,eventos:EV&&EV.normLista?EV.normLista(evs):[]});
    });

    /* ---- elementos de apoyo (PNJ, lugares, tiendas…) ---- */
    const nuevos=[],existentes=[],cuentas={};
    const hay=(tipo,nombre)=>{const k=clave(nombre);return items.some(o=>o.tipo===tipo&&clave(o.nombre)===k)||nuevos.some(o=>o.tipo===tipo&&clave(o.nombre)===k);};
    for(const [sec,tipo] of SECCIONES){
      if(d[sec]==null)continue;
      if(!Array.isArray(d[sec])){errores.push('«'+sec+'» tiene que ser una lista');continue;}
      d[sec].forEach((x,i)=>{
        const w=sec+'['+i+']';
        if(!obj(x)){errores.push(w+': tiene que ser un objeto');return;}
        extra(x,K_ITEM,w,avisos);
        const nombre=s(x.nombre,120).trim();if(!nombre){errores.push(w+': falta «nombre»');return;}
        const k=clave(nombre);
        if(items.some(o=>o.tipo===tipo&&clave(o.nombre)===k)){existentes.push({tipo,nombre});return;}
        if(nuevos.some(o=>o.tipo===tipo&&clave(o.nombre)===k)){avisos.push(w+': «'+nombre+'» está repetido en el archivo; se usa el primero');return;}
        const campos=obj(x.campos)?x.campos:{};
        for(const c of Object.keys(campos))if(!(c in N.CAMPOS[tipo]))avisos.push(w+'.campos: «'+c+'» no existe en «'+sec+'»; se ignora');
        const it=N.norm({tipo,nombre,texto:x.texto,visibilidad:x.visibilidad,campos,img:x.img,mapa:x.mapa,tok:x.tok});
        if(!it){errores.push(w+': no se ha podido leer');return;}
        for(const f of ['img','mapa','tok'])if(x[f]&&!it[f])avisos.push(w+': «'+f+'» no es una imagen válida («data:image/png|jpeg|webp;base64,…», con tamaño razonable); se ignora');
        nuevos.push(it);cuentas[sec]=(cuentas[sec]||0)+1;
      });
    }

    /* ---- la sesión ---- */
    const S=d.sesion;extra(S,K_SESION,'sesion',avisos);
    const nSes=items.filter(o=>o.tipo==='sesion').length+1;
    const nombre=s(S.nombre,120).trim()||('Sesión '+nSes);
    if(!s(S.nombre,120).trim())avisos.push('sesion: sin «nombre»; se llama «'+nombre+'»');
    let fecha=s(S.fecha,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha)){avisos.push('sesion: '+(S.fecha?'la fecha «'+S.fecha+'» no es AAAA-MM-DD':'sin «fecha»')+'; se pone '+(ctx.hoy||'ninguna'));fecha=ctx.hoy||'';}
    const hora=N.horaOk(S.hora);if(S.hora&&!hora)avisos.push('sesion: la hora «'+S.hora+'» no es HH:MM; se ignora');
    let estado=S.estado==null?'planeada':String(S.estado);
    if(!ESTADOS.includes(estado)){avisos.push('sesion: el estado «'+estado+'» no vale ('+ESTADOS.join(', ')+'); queda «planeada»');estado='planeada';}
    const resuelve=(lista,w)=>{
      if(lista==null)return [];
      if(!Array.isArray(lista)){avisos.push(w+': «encuentros» tiene que ser una lista de nombres; se ignora');return [];}
      const out=[];
      for(const n of lista){const id=typeof n==='string'?buscaEnc(n):null;
        if(!id)avisos.push(w+': el encuentro «'+n+'» no está en el archivo ni entre tus encuentros; se omite');
        else if(!out.includes(id))out.push(id);}
      return out;
    };
    const existeRef=(tipo,n)=>hay(tipo,n);
    if(S.escenas!=null&&!Array.isArray(S.escenas))errores.push('«sesion.escenas» tiene que ser una lista');
    const escenas=[];
    (Array.isArray(S.escenas)?S.escenas:[]).forEach((e,i)=>{
      const w='sesion.escenas['+i+']';
      if(!obj(e)){errores.push(w+': tiene que ser un objeto');return;}
      extra(e,K_ESCENA,w,avisos);
      let tipo=e.tipo==null||e.tipo===''?'':String(e.tipo);
      if(tipo&&!TIPOS_ESCENA.includes(tipo)){avisos.push(w+': el tipo «'+tipo+'» no vale ('+TIPOS_ESCENA.join(', ')+'); queda sin tipo');tipo='';}
      const titulo=s(e.titulo,300).trim();if(!titulo)avisos.push(w+': sin «titulo»');
      const lugar=s(e.lugar,120).trim(),pnj=s(e.pnj,120).trim();
      if(lugar&&!existeRef('lugar',lugar))avisos.push(w+': el lugar «'+lugar+'» no existe como Lugar de la campaña ni en el archivo');
      if(pnj&&!existeRef('npc',pnj))avisos.push(w+': el PNJ «'+pnj+'» no existe como PNJ de la campaña ni en el archivo');
      escenas.push({t:titulo||('Escena '+(i+1)),tipo,lugar,pnj,l:s(e.textoJugadores,4000),d:s(e.plan,4000),r:s(e.resumenJugadores,2000),pub:!!e.mostrarResumen,ok:!!e.hecha,enc:resuelve(e.encuentros,w)});
    });
    if(items.length+nuevos.length+1>MAX_ITEMS)errores.push('La campaña no tiene sitio: el máximo es '+MAX_ITEMS+' elementos y esto añadiría '+(nuevos.length+1));
    const sesion=N.norm({tipo:'sesion',nombre,texto:s(S.plan,100000),campos:{...N.ponHora({fecha},hora),estado,escenas,encuentros:resuelve(S.encuentros,'sesion'),publico:s(S.resumenJugadores,100000),resumen:s(S.resumen,100000),lectura:s(S.introduccion,100000),fm:S.fechaMundo,fmFin:S.fechaMundoFin}});
    if(!sesion)errores.push('sesion: no se ha podido leer');
    else for(const [k,c] of [['fechaMundo','fm'],['fechaMundoFin','fmFin']]){
      if(S[k]==null)continue;
      if(!sesion.campos[c]){avisos.push('sesion: «'+k+'» no es una fecha del mundo válida ({"a":1492,"m":5,"d":2} o {"a":1492,"f":"midsummer"}); se ignora');continue;}
      /* la forma vale (notas-core); el calendario (qué fiestas hay, el Escudo-encuentro solo en bisiestos) lo sabe Harptos: si no cuadra, la sesión entra sin esa fecha */
      if(H&&H.fmNorm&&!H.fmNorm(sesion.campos[c])){
        const v=sesion.campos[c];
        avisos.push('sesion: «'+k+'» no existe en el calendario de Harptos ('+(v.f?(v.f==='shieldmeet'?'el Escudo-encuentro solo cae en años bisiestos y '+v.a+' no lo es':'no hay ninguna fiesta «'+v.f+'»'):'fecha fuera del calendario')+'); la sesión se importa sin esa fecha');
        sesion.campos[c]=null;
      }
    }
    if(items.some(o=>o.tipo==='sesion'&&clave(o.nombre)===clave(nombre)))avisos.push('sesion: ya tenías una sesión llamada «'+nombre+'»; se crea otra igual');
    if(errores.length)return fallo();
    return {ok:true,sesion,items:[...nuevos,sesion],presets:presetsNuevos,avisos,
      resumen:{sesion:nombre,escenas:escenas.length,creados:cuentas,encuentrosNuevos:presetsNuevos.map(p=>p.n),encuentrosExistentes:encExistentes,existentes}};
  }

  /* Texto corto de lo importado, línea a línea (para el diálogo y los avisos). */
  const ROT={pnj:['PNJ','PNJ'],lugares:['lugar','lugares'],tiendas:['tienda','tiendas'],misiones:['misión','misiones'],puzzles:['puzzle','puzzles'],documentos:['documento','documentos'],notas:['nota','notas']};
  function describir(r){
    const l=['Sesión «'+r.sesion+'»'+(r.escenas?' con '+r.escenas+(r.escenas===1?' escena':' escenas'):'')];
    for(const [sec,n] of Object.entries(r.creados))l.push(n+' '+ROT[sec][n===1?0:1]+' nuevos');
    if(r.encuentrosNuevos.length)l.push(r.encuentrosNuevos.length+(r.encuentrosNuevos.length===1?' encuentro nuevo':' encuentros nuevos'));
    const ya=[...r.existentes.map(x=>x.nombre),...r.encuentrosExistentes];
    if(ya.length)l.push('Ya existían y se han conservado: '+ya.join(', '));
    return l;
  }

  /* Archivo de ejemplo / plantilla: usa solo criaturas que casi seguro están en el bestiario, y pasa su propia validación. */
  function ejemplo(){return {
    formato:FORMATO,version:VERSION,
    sesion:{
      nombre:'La emboscada del Camino Real',fecha:'2026-12-12',estado:'planeada',fechaMundo:{a:1492,m:5,d:2},
      plan:'# Resumen\nEl grupo escolta a [[Marta la herbolaria]] hasta [[Puerto Gris]]. Una banda de goblins los espera en el desfiladero.\n\n- Gancho: Marta lleva una carta sellada.\n- Si salen mal parados, la banda los persigue hasta la posada.',
      introduccion:'La niebla cubre el camino. A lo lejos, el graznido de un cuervo corta el silencio.',
      resumen:'',resumenJugadores:'',
      escenas:[
        {titulo:'Salida de la posada',tipo:'social',lugar:'La posada del Cuervo',pnj:'Marta la herbolaria',textoJugadores:'Marta os espera junto al carro, nerviosa.',plan:'Marta ofrece 50 po y pide discreción. Si preguntan por la carta, evade la respuesta.',resumenJugadores:'',mostrarResumen:false},
        {titulo:'La emboscada',tipo:'combate',lugar:'Desfiladero del Cuervo',plan:'Los goblins atacan desde las rocas. Si matan al jefe, huyen.',encuentros:['Emboscada goblin']}
      ],
      encuentros:['Emboscada goblin']
    },
    pnj:[{nombre:'Marta la herbolaria',texto:'Mujer menuda de mirada inquieta, esconde algo.',visibilidad:'dm',campos:{rol:'Herbolaria',lugar:'La posada del Cuervo',actitud:'Receloso',aspecto:'Capa verde y un zurrón lleno de hierbas',quiere:'Llegar viva a Puerto Gris',secreto:'La carta que lleva incrimina al alcalde.',publico:'Una herbolaria de camino a Puerto Gris.'}}],
    lugares:[
      {nombre:'La posada del Cuervo',texto:'Posada de piedra con un cuervo disecado sobre la chimenea.',campos:{clase:'Posada',publico:'Una posada cálida junto al camino.'}},
      {nombre:'Desfiladero del Cuervo',texto:'Paso estrecho entre rocas, ideal para una emboscada.',campos:{clase:'Paraje'}}
    ],
    tiendas:[],
    misiones:[{nombre:'Escoltar a Marta',texto:'Llevar a Marta sana y salva a Puerto Gris.',campos:{estado:'pendiente',encargo:'Marta la herbolaria',recompensa:'50 po',objetivos:[{t:'Salir de la posada',ok:false},{t:'Sobrevivir a la emboscada',ok:false},{t:'Llegar a Puerto Gris',ok:false}],publico:'Acompañar a Marta hasta Puerto Gris.'}}],
    puzzles:[],documentos:[],notas:[],
    encuentros:[{
      nombre:'Emboscada goblin',
      criaturas:[{nombre:'Goblin',cantidad:4,faccion:'Goblins',color:'#5a8a3a'},{nombre:'Hobgoblin',cantidad:1,faccion:'Goblins',color:'#5a8a3a',notas:'El jefe de la banda'}],
      eventos:[{n:'Llegan refuerzos',cuando:{tipo:'ronda',ronda:3,cada:0},aviso:{texto:'Dos goblins más salen de entre las rocas',mesa:false},refuerzos:[{name:'Goblin',cant:2}],nota:'Solo si el combate va bien para el grupo.'}]
    }]
  };}
  /* El prompt que se le da a Claude (u otro asistente) junto con el resumen del máster para que devuelva un archivo importable. */
  const PLANTILLA={
    formato:FORMATO,version:VERSION,
    sesion:{nombre:'',fecha:'AAAA-MM-DD',estado:'planeada',fechaMundo:{a:1492,m:5,d:2},plan:'Resumen general del máster, con [[enlaces]]',introduccion:'Lo que se lee a los jugadores al empezar',resumen:'Resumen del máster (solo si la sesión ya se jugó)',resumenJugadores:'Resumen para los jugadores (solo si ya se jugó)',
      encuentros:['Nombre de un encuentro de abajo'],
      escenas:[{titulo:'',tipo:'social',lugar:'Nombre de un lugar',pnj:'Nombre de un PNJ',textoJugadores:'Lo que se les cuenta al empezar la escena',plan:'Qué ocurre, qué se descubre, cómo se resuelve (solo máster)',resumenJugadores:'',mostrarResumen:false,hecha:false,encuentros:['Nombre de un encuentro']}]},
    encuentros:[{nombre:'',criaturas:[{nombre:'Goblin',cantidad:4,faccion:'Goblins',color:'#5a8a3a',notas:''}],
      eventos:[{n:'Llegan refuerzos',cuando:{tipo:'ronda',ronda:3,cada:0},aviso:{texto:'',mesa:false},refuerzos:[{name:'Goblin',cant:2}],nota:''}]}],
    pnj:[{nombre:'',texto:'Descripción libre',visibilidad:'dm',campos:{rol:'',lugar:'Nombre de un lugar',actitud:'Neutral',aspecto:'',quiere:'',secreto:'',criatura:'',equipo:'',publico:'Lo que los jugadores saben de él'}}],
    lugares:[{nombre:'',texto:'',visibilidad:'dm',campos:{clase:'Posada, mazmorra, ciudad…',padre:'Lugar que lo contiene',publico:''}}],
    tiendas:[{nombre:'',texto:'',campos:{dueno:'Nombre de un PNJ',lugar:'Nombre de un lugar',inventario:[{n:'Poción de curación',p:'50 po',c:'3'}]}}],
    misiones:[{nombre:'',texto:'',campos:{estado:'pendiente',encargo:'Nombre de un PNJ',recompensa:'',objetivos:[{t:'Objetivo',ok:false}],publico:''}}],
    puzzles:[{nombre:'',campos:{estado:'pendiente',clase:'',lugar:'',reglas:'',solucion:'',fallo:'',recompensa:'',pistas:[{t:'Pista',ok:false}]}}],
    documentos:[{nombre:'',texto:'Contenido de la carta, cartel o pista',campos:{doc:'Carta'}}],
    notas:[{nombre:'',texto:''}]
  };
  function prompt(resumen){
    const FENCE='```';
    return [
      '## Tu tarea','',
      'Convierte mi resumen en un archivo JSON de sesión para mi herramienta de máster de D&D. Organiza lo que te cuento en escenas, PNJ, lugares, misiones y encuentros, siguiendo EXACTAMENTE el formato de abajo.','',
      '## Reglas','',
      '1. Respóndeme solo con un bloque de código json, sin texto antes ni después. Lo que no hayas podido resolver o dudes, ponlo al final de sesion.plan bajo el título «## Pendiente de decidir».',
      '2. No inventes nada que yo no haya dicho (nombres, secretos, estadísticas, recompensas). Si falta algo, deja el campo vacío ("") o no lo incluyas.',
      '3. Nombres exactos y consistentes: si un PNJ se llama «Marta la herbolaria», escribe siempre exactamente eso en pnj, en escenas[].pnj, en los textos [[Marta la herbolaria]] y en los campos que lo enlazan. Lo mismo con lugares y encuentros: los enlaces son por nombre.',
      '4. Escenas: una por cada momento de la sesión, en orden. Pon tipo solo si es evidente: exploracion, social, combate, misterio, descanso u otra.',
      '5. Separa lo que sabe el máster de lo que saben los jugadores: plan, secreto y solucion son solo del máster; textoJugadores, resumenJugadores y campos.publico es lo que los jugadores pueden saber.',
      '6. Encuentros: usa nombres de criaturas oficiales (por ejemplo Goblin, Hobgoblin, Lobo, Esqueleto) y pon cantidad. Solo pon pg, ca o iniciativa si yo te los he dado; si no, la herramienta los toma de mi bestiario.',
      '7. visibilidad de los elementos: "dm" salvo que te diga que los jugadores ya lo conocen ("jugadores").',
      '8. No escribas ids. Fechas como AAAA-MM-DD. Estado de la sesión: planeada, jugada o cancelada. sesion.fechaMundo (y sesion.fechaMundoFin, al terminar) es la fecha dentro del juego, en el calendario de Harptos: {"a":año DR,"m":mes de 1 a 12,"d":día de 1 a 30} o, si es una fiesta, {"a":año DR,"f":"clave de la fiesta"} (por ejemplo "midsummer"); ponla solo si yo te la doy y, si no, quítala.',
      '9. Los textos pueden usar Markdown simple (#, listas con -, **negrita**) y enlaces [[Nombre]].',
      '10. Omite las secciones vacías o déjalas como [].','',
      '## Formato','',
      FENCE+'json',JSON.stringify(PLANTILLA,null,2),FENCE,'',
      'Valores permitidos: actitud = Aliado, Amistoso, Neutral, Receloso, Hostil. misiones.estado = pendiente, activa, completada, fallida. puzzles.estado = pendiente, en juego, resuelto, fallido. cuando.tipo = ronda, tiempo (con "seg") o manual.','',
      '## Mi resumen','',
      String(resumen||'').trim()||'(escribe aquí tu resumen)'
    ].join('\n');
  }
  return {FORMATO,VERSION,analizar,describir,ejemplo,prompt,PLANTILLA};
})();
