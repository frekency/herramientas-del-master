/* Exportar e importar una campaña entera en un archivo .json legible (formato «hdm-campana», versión 1). Puro: no toca el DOM ni el almacenamiento.
   exportar(datos) → el objeto del archivo. analizar(entrada, ctx) → lo que habría que añadir, sin cambiar nada; quien llama lo guarda.
   Solo añade: lo que ya existe (mismo tipo y nombre) se conserva y se enlaza, nunca se pisa. Los elementos se enlazan por nombre o por el «id» que
   lleven en el archivo; al importar todos reciben un id nuevo, así que el mismo archivo vale para varias campañas.
   Los encuentros y las sesiones escritos a mano usan el formato de «Importar sesión» y los lee SesionIO; los exportados van enteros (preset, campos).
   No viajan: las fichas completas de los personajes (son del jugador: se exportan desde su hoja), su diario, el combate en curso, las cuentas de los
   jugadores ni los permisos. De cada jugador sale su tarjeta del grupo. */
window.CampanaIO=(()=>{
  const FORMATO='hdm-campana',VERSION=1,MAX_ITEMS=2000;
  /* secciones que son notas de la campaña: [clave en el archivo, tipo de nota, singular, plural] */
  const SECCIONES=[['sesiones','sesion','sesión','sesiones'],['diario','diario','entrada de diario','entradas de diario'],['pnj','npc','PNJ','PNJ'],['lugares','lugar','lugar','lugares'],
    ['tiendas','tienda','tienda','tiendas'],['misiones','mision','misión','misiones'],['puzzles','puzzle','puzzle','puzzles'],['documentos','handout','documento','documentos'],
    ['notas','nota','nota','notas'],['eventos','evento','evento','eventos']];
  /* el contenido del módulo de la campaña: los mismos tipos que un módulo del compendio (MOD_TYPES) */
  const CONTENIDO=[['criaturas','criatura propia','criaturas propias'],['objetos','objeto propio','objetos propios'],['conjuros','conjuro propio','conjuros propios'],['tablas','tabla','tablas'],['clases','clase propia','clases propias'],
    ['rasgos','rasgo propio','rasgos propios'],['especies','especie propia','especies propias'],['dotes','dote propia','dotes propias'],['trasfondos','trasfondo propio','trasfondos propios'],['reglas','regla','reglas']];
  const K_RAIZ=['formato','version','creada','app','campana','reloj','jugadores','grupos','encuentros',...CONTENIDO.map(c=>c[0]),...SECCIONES.map(s=>s[0])];
  const K_ITEM=['id','nombre','texto','visibilidad','campos','img','mapa','tok','creado','editado','anotaciones'];
  const K_SES=['id','pnj','lugares','arco','objetivos','pendientes'];   // lo que una sesión escrita a mano añade al formato de SesionIO (pnj y lugares: nombres)
  const K_JUG=['nombre','jugador','clase','especie','trasfondo','ca','pg','iniciativa','caracteristicas','salvaciones','tarjeta'];
  const K_GRP=['id','nombre','tipo','color','miembros','texto','campos'];
  const MIEMBRO={jugador:'jugador',pnj:'pnj',criatura:'criatura'};
  const FUERA_TARJETA=['id','n','jug','cls','esp','tf','ac','hp','in','ab','sv','tyl','nick','uid','fid','pen','ex'];   // lo que va con su nombre propio o no debe viajar (cuenta del jugador, ids)
  const IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const lista=v=>Array.isArray(v)?v:[];
  const s=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const clave=v=>String(v||'').trim().toLowerCase();
  const ent=(v,a,b,d)=>{if(v===''||v==null)return d;const x=Math.round(Number(v));return Number.isFinite(x)?Math.min(b,Math.max(a,x)):d;};
  const seis=(v,a,b,d)=>[0,1,2,3,4,5].map(i=>ent(lista(v)[i],a,b,d));
  const copia=v=>JSON.parse(JSON.stringify(v));
  const uidPor=()=>Math.random().toString(36).slice(2,9);
  const deCopia=i=>String(i&&i.id||'').startsWith('pub_');   // copias de solo lectura de los jugadores: no son contenido propio
  /* dos notas son «la misma» por tipo y nombre; las entradas del diario del máster, además, por su fecha (se repiten los títulos) */
  const huella=(tipo,x)=>{const n=clave(x.nombre);return n?tipo+'|'+n+(tipo==='diario'?'|'+((x.campos||{}).fecha||''):''):'';};

  /* ---------- exportar ---------- */
  /* d: {nombre, tipo, items, presets, party, grupos, contenido:{tipo:[…]} (el módulo de la campaña: sale entero), propios:{tipo:[…]} (lo demás de la cuenta: solo sale lo que la campaña usa), reloj, anotaciones:{idLugar:[…]}, imagenes:false para dejarlas fuera, app, creada} */
  function exportar(d){
    const N=window.Notas,G=window.Grupos,conImg=d.imagenes!==false,items=lista(d.items).filter(i=>i&&!deCopia(i)),grupos=lista(d.grupos),party=lista(d.party).filter(p=>p&&!p.ex),presets=lista(d.presets).filter(p=>p&&!p.ex);
    const o={formato:FORMATO,version:VERSION,creada:d.creada||'',...(d.app?{app:d.app}:{}),campana:{nombre:d.nombre||'',tipo:d.tipo==='oneshot'?'oneshot':'campana'}};
    if(d.reloj)o.reloj=copia(d.reloj);
    const sinMedios=x=>{if(!conImg)for(const k of ['img','mapa','tok'])delete x[k];return x;};
    o.jugadores=party.map(p=>{
      const t=sinMedios(copia(p));for(const k of FUERA_TARJETA)delete t[k];
      return {nombre:p.n||'',jugador:p.jug||'',clase:p.cls||'',especie:p.esp||'',trasfondo:p.tf||'',ca:p.ac??null,pg:p.hp??null,iniciativa:p.in||0,caracteristicas:seis(p.ab,1,30,10),salvaciones:seis(p.sv,-10,30,0),...(Object.keys(t).length?{tarjeta:t}:{})};});
    const nomNota=id=>(items.find(i=>i.id===id)||{}).nombre;
    o.grupos=grupos.map(g=>{
      const n=G&&G.notaDe(items,g.id),campos=n?copia(n.campos):{};delete campos.grupo;
      return {id:g.id,nombre:g.n,tipo:g.tipo,color:g.color,texto:n?n.texto:'',campos,
        miembros:g.miembros.filter(m=>MIEMBRO[m.k]).map(m=>({id:m.id,tipo:m.k,nombre:m.k==='jugador'?(party.find(p=>p.id===m.ref)||{}).n||m.n:m.k==='pnj'?nomNota(m.ref)||m.n:m.n,...(m.k==='jugador'?{}:{ref:m.ref}),...(m.cant>1?{cantidad:m.cant}:{})}))};});
    for(const [sec,tipo] of SECCIONES){
      const l=items.filter(i=>i.tipo===tipo).map(i=>{
        const x=sinMedios({id:i.id,nombre:i.nombre,texto:i.texto,visibilidad:i.visibilidad,campos:copia(i.campos),img:i.img,mapa:i.mapa,tok:i.tok,creado:i.creado,editado:i.editado});
        for(const k of ['img','mapa','tok'])if(!x[k])delete x[k];
        const an=lista(d.anotaciones&&d.anotaciones[i.id]);if(an.length)x.anotaciones=copia(an);
        return x;});
      if(l.length)o[sec]=l;}
    o.encuentros=presets.map(p=>{const {id,n,...preset}=copia(p);return {id,nombre:n||'',preset};});
    /* de lo propio de la cuenta («Mi contenido» y criaturas) solo sale lo que esta campaña usa: lo que nombra o lo que lucha en ella */
    const texto=JSON.stringify([o.jugadores,o.grupos,items.map(i=>[i.nombre,i.texto,i.campos]),presets]).toLowerCase(),nombra=n=>{const k=JSON.stringify(clave(n)).slice(1,-1);return k.length>=3&&texto.includes(k);};
    for(const [k] of CONTENIDO){
      const l=lista((d.contenido||{})[k]).filter(x=>x&&x.n),ya=new Set(l.map(x=>clave(x.n)));
      for(const x of lista((d.propios||{})[k]))if(x&&x.n&&!ya.has(clave(x.n))&&(nombra(x.n)||(k==='criaturas'&&x.id&&texto.includes('"my:'+clave(x.id)+'"'))))l.push(x);
      if(l.length)o[k]=l.map(x=>sinMedios(copia(x)));}
    if(!N)throw new Error('falta notas-core');
    return o;
  }

  /* ---------- importar ---------- */
  function lee(entrada,errores){
    let d=entrada;
    if(typeof d==='string'){
      const t=d.replace(/^\uFEFF/,'');
      try{d=JSON.parse(t);}
      catch(e){   // la respuesta de un chat suele venir con ```json … ``` alrededor
        const i=t.indexOf('{'),j=t.lastIndexOf('}');let ok=false;
        if(i>=0&&j>i){try{d=JSON.parse(t.slice(i,j+1));ok=true;}catch{}}
        if(!ok){errores.push('El texto no es un JSON válido ('+e.message+')');return null;}
      }
    }
    if(!obj(d)){errores.push('La raíz del archivo tiene que ser un objeto { … }');return null;}
    if(d.formato!==FORMATO)errores.push(d.formato==='hdm-sesion'?'Este archivo es una sesión, no una campaña: impórtalo desde «Importar sesión»':'Falta «"formato": "'+FORMATO+'"»: este archivo no es una campaña de Herramientas del Máster');
    else if(d.version!==VERSION)errores.push(Number.isInteger(d.version)&&d.version>VERSION?'El archivo es de una versión más nueva del formato ('+d.version+'): actualiza la aplicación':'Falta «"version": '+VERSION+'»');
    return errores.length?null:d;
  }
  /* ctx: {items, presets, party, grupos, contenido:{tipo:[…]} (lo que ya hay en el módulo de la campaña), modulo (el id de ese módulo), reloj (el de la campaña o null), personajes:[nombres de las fichas], uid(), criatura(nombre)→{tpl,hp,ac,ib}|null,
           norm(tipo, x)}. Devuelve {ok, items, notas (notas de grupo que ya existían, con sus huecos rellenos), presets, party, grupos (la lista entera, ya con lo
           nuevo), contenido:{tipo:[…]} (lo nuevo para el módulo de la campaña), reloj (null si no hay que ponerlo), anotaciones:{id:[…]}, avisos, resumen} o {ok:false, errores, avisos} */
  function analizar(entrada,ctx){
    ctx=ctx||{};
    const N=window.Notas,G=window.Grupos,S=window.SesionIO,H=window.Harptos,uid=ctx.uid||uidPor;
    const items=lista(ctx.items),presets=lista(ctx.presets),party=lista(ctx.party),errores=[],avisos=[],fallo=()=>({ok:false,errores,avisos});
    const d=lee(entrada,errores);if(!d)return fallo();
    const extra=(o,validas,w)=>{for(const k of Object.keys(o))if(!validas.includes(k))avisos.push(w+': la clave «'+k+'» no existe en el formato; se ignora');};
    extra(d,K_RAIZ,'Raíz');
    const seccion=k=>{if(d[k]==null)return [];if(!Array.isArray(d[k])){errores.push('«'+k+'» tiene que ser una lista');return [];}
      return d[k].map((x,i)=>({x,w:k+'['+i+']'})).filter(({x,w})=>{if(obj(x))return true;errores.push(w+': tiene que ser un objeto');return false;});};
    const creados={},existentes=[],cuenta=k=>{creados[k]=(creados[k]||0)+1;},ya=nombre=>existentes.push(nombre);

    /* ---- el contenido del módulo: criaturas, objetos, conjuros, tablas… ---- */
    const contenido={},norm=ctx.norm,modulo=ctx.modulo||'camp-nueva',CR={ids:new Map(),nuevos:[]};
    const propios=(k,tengo)=>{const nuevos=[],ids=new Map();
      for(const {x,w} of seccion(k)){
        const n=s(x.n,120).trim();if(!n){errores.push(w+': falta «n» (el nombre)');continue;}
        const e=[...lista(tengo),...nuevos].find(y=>clave(y.n)===clave(n));
        if(e){for(const v of [x.id,x.cid])if(v)ids.set(String(v),e.cid);if(!nuevos.includes(e))ya(n);continue;}
        let y=copia(x);for(const f of ['img','tok'])if(y[f]&&!(typeof y[f]==='string'&&IMG.test(y[f])))delete y[f];
        y.n=n;delete y.id;for(const c of Object.keys(y))if(c[0]==='_')delete y[c];
        delete y.cid;delete y.camp;
        if(k==='conjuros'){y.lv=ent(y.lv,0,9,0);y.cls=lista(y.cls);y.en=s(y.en,120);}
        if(norm)y=norm(k,y);
        if(k==='criaturas'){y.cid=uid();for(const v of [x.id,x.cid])if(v)ids.set(String(v),y.cid);}
        nuevos.push(y);cuenta(k);}
      return {nuevos,ids};};
    for(const [k] of CONTENIDO){const r=propios(k,(ctx.contenido||{})[k]);contenido[k]=r.nuevos;if(k==='criaturas')Object.assign(CR,r);}
    const tpl=t=>{if(typeof t!=='string'||!t)return null;const m=/^(?:my:|mod:camp-[^:]+:)(.+)$/.exec(t);return m&&CR.ids.get(m[1])?'mod:'+modulo+':'+CR.ids.get(m[1]):t.slice(0,200);};
    const criatura=n=>{const c=CR.nuevos.find(y=>clave(y.n)===clave(n));return c?{tpl:'mod:'+modulo+':'+c.cid,hp:Number(c.hp)||0,ac:c.ac??null,ib:c.in??0}:ctx.criatura?ctx.criatura(n):null;};

    /* ---- jugadores: su tarjeta del grupo ---- */
    const pNuevos=[],num=(v,a,b,dd)=>ent(v,a,b,dd);
    for(const {x,w} of seccion('jugadores')){
      extra(x,K_JUG,w);const n=s(x.nombre,60).trim();if(!n){errores.push(w+': falta «nombre»');continue;}
      if([...party,...pNuevos].some(p=>clave(p.n)===clave(n))){if(!pNuevos.some(p=>clave(p.n)===clave(n)))ya(n);continue;}
      let t=obj(x.tarjeta)?copia(x.tarjeta):{};for(const k of FUERA_TARJETA)delete t[k];
      if(t.tok&&!(typeof t.tok==='string'&&IMG.test(t.tok)))delete t.tok;
      if(norm)t=norm('criaturas',t);
      const hp=num(x.pg,1,99999,10),p={...t,id:uid(),n,ac:num(x.ca,0,99,null),hp,cur:num(t.cur,0,hp,hp),in:num(x.iniciativa,-20,40,0),ab:seis(x.caracteristicas,1,30,10),sv:seis(x.salvaciones,-10,30,0)};
      for(const [k,v] of [['jug',x.jugador],['cls',x.clase],['esp',x.especie],['tf',x.trasfondo]])if(s(v,80).trim())p[k]=s(v,80).trim();
      p.tyl=[p.cls,p.esp,p.tf,p.jug].filter(Boolean).join(' · ')||'Personaje';
      pNuevos.push(p);cuenta('jugadores');}

    /* ---- notas: primero se reparte un id a cada una (así se pueden nombrar entre sí en cualquier orden) ---- */
    const idDe=new Map(),porNombre=new Map(),huellas=new Map(),borr=[];   // idDe: id del archivo → id aquí · porNombre: «tipo|nombre» → id aquí
    for(const i of items){const h=huella(i.tipo,i);if(h&&!huellas.has(h))huellas.set(h,i);const k=i.tipo+'|'+clave(i.nombre);if(i.nombre&&!porNombre.has(k))porNombre.set(k,i.id);}
    const enArchivo=new Set();
    for(const [sec,tipo] of SECCIONES)for(const {x,w} of seccion(sec)){
      const nombre=s(x.nombre,N.MAX&&N.MAX.nombre||120).trim(),viejo=x.id!=null?String(x.id):'';
      if(!nombre&&!viejo){errores.push(w+': falta «nombre»');continue;}
      const h=huella(tipo,{nombre,campos:obj(x.campos)?x.campos:{fecha:x.fecha}});
      if(h&&huellas.has(h)){const e=huellas.get(h);if(viejo)idDe.set(viejo,e.id);ya(nombre);continue;}
      if(h&&enArchivo.has(h)&&!viejo){avisos.push(w+': «'+nombre+'» está repetido en el archivo; se usa el primero');continue;}
      if(h)enArchivo.add(h);
      const id=uid();if(viejo)idDe.set(viejo,id);
      if(nombre&&!porNombre.has(tipo+'|'+clave(nombre)))porNombre.set(tipo+'|'+clave(nombre),id);
      borr.push({x,w,sec,tipo,nombre,id});}

    /* ---- encuentros: exportados (preset entero) o escritos a mano (los lee SesionIO) ---- */
    const encId=new Map(),encNom=new Map(),eNuevos=[];
    for(const p of presets)if(p.id&&!encNom.has(clave(p.n)))encNom.set(clave(p.n),p.id);
    for(const {x,w} of seccion('encuentros')){
      const nombre=s(x.nombre,80).trim(),viejo=x.id!=null?String(x.id):'';
      if(!nombre&&!viejo){errores.push(w+': falta «nombre»');continue;}
      const e=nombre&&presets.find(p=>p.id&&clave(p.n)===clave(nombre));
      if(e){if(viejo)encId.set(viejo,e.id);ya(nombre);continue;}
      let p=null;
      if(obj(x.preset)){
        p=copia(x.preset);delete p.ex;
        p.items=lista(p.items).filter(obj).slice(0,200).map(c=>({...c,tpl:tpl(c.tpl),name:s(c.name,80)||'Criatura',fname:s(c.fname,40)||'Enemigos',fcolor:/^#[0-9a-f]{6}$/i.test(c.fcolor||'')?c.fcolor:'#d0453c',maxHp:num(c.maxHp,1,99999,1),ac:num(c.ac,0,99,null),initBonus:num(c.initBonus,-20,40,0),notes:s(c.notes,2000)}));
        const evs=lista(p.eventos).map(v=>obj(v)&&Array.isArray(v.refuerzos)?{...v,refuerzos:v.refuerzos.map(r=>obj(r)&&r.tpl?{...r,tpl:tpl(r.tpl)}:r)}:v);
        p.eventos=window.Eventos&&window.Eventos.normLista?window.Eventos.normLista(evs):[];
      }else{
        if(encNom.has(clave(nombre))){avisos.push(w+': «'+nombre+'» está repetido en el archivo; se usa el primero');continue;}
        const {id:_i,...cuerpo}=x,r=S.analizar({formato:S.FORMATO,version:S.VERSION,sesion:{nombre:'x',fecha:'2000-01-01'},encuentros:[cuerpo]},{criatura,uid});
        const w2=t=>t.replace(/^encuentros\[0\]/,w);
        avisos.push(...r.avisos.map(w2));if(!r.ok){errores.push(...r.errores.map(w2));continue;}
        p=r.presets[0];}
      p.id=uid();p.n=nombre;
      if(viejo)encId.set(viejo,p.id);if(nombre&&!encNom.has(clave(nombre)))encNom.set(clave(nombre),p.id);
      eNuevos.push(p);cuenta('encuentros');}

    /* ---- ahora las notas, con sus enlaces puestos ---- */
    const refNota=(v,...tipos)=>{if(typeof v!=='string'||!v)return '';if(idDe.has(v))return idDe.get(v);for(const t of tipos){const id=porNombre.get(t+'|'+clave(v));if(id)return id;}return '';};
    const refEnc=v=>typeof v!=='string'?'':encId.get(v)||encNom.get(clave(v))||'';
    const todas=(l,f,w,que)=>[...new Set(lista(l).map(v=>{const r=f(v);if(!r)avisos.push(w+': '+que+' «'+v+'» no está en el archivo ni en la campaña; se omite');return r;}).filter(Boolean))];
    const nuevos=[],anotaciones={};
    for(const {x,w,sec,tipo,nombre,id} of borr){
      let it=null;
      if(tipo==='sesion'&&!obj(x.campos)){   // escrita a mano, con el formato de SesionIO
        const base={},mas={};for(const [k,v] of Object.entries(x))(K_SES.includes(k)?mas:base)[k]=v;
        const fecha=/^\d{4}-\d{2}-\d{2}$/.test(x.fecha||'');if(!fecha)base.fecha='2000-01-01';
        const enc=[...presets,...eNuevos],r=S.analizar({formato:S.FORMATO,version:S.VERSION,sesion:base},{items:[...borr.filter(b=>b.tipo!=='sesion').map(b=>({tipo:b.tipo,nombre:b.nombre})),...items.filter(i=>i.tipo!=='sesion')],presets:enc,uid});
        const w2=t=>t.replace(/^sesion/,w);
        avisos.push(...r.avisos.map(w2));if(!r.ok){errores.push(...r.errores.map(w2));continue;}
        it=r.sesion;it.id=id;const c=it.campos;
        if(!fecha){c.fecha='';if(x.fecha)avisos.push(w+': la fecha «'+x.fecha+'» no es AAAA-MM-DD; se deja vacía');}
        it=N.norm({...it,campos:{...c,arco:mas.arco,objetivos:mas.objetivos,pendientes:mas.pendientes,pnj:todas(mas.pnj,v=>refNota(v,'npc'),w,'el PNJ'),lugares:todas(mas.lugares,v=>refNota(v,'lugar'),w,'el lugar')}});
      }else{
        extra(x,K_ITEM,w);
        const c=obj(x.campos)?copia(x.campos):{};
        for(const k of Object.keys(c))if(!(k in N.CAMPOS[tipo])){avisos.push(w+'.campos: «'+k+'» no existe en «'+sec+'»; se ignora');delete c[k];}
        if(tipo==='sesion'){
          c.encuentros=todas(c.encuentros,refEnc,w,'el encuentro');c.pnj=todas(c.pnj,v=>refNota(v,'npc'),w,'el PNJ');c.lugares=todas(c.lugares,v=>refNota(v,'lugar'),w,'el lugar');
          c.extras=todas(c.extras,v=>refNota(v,...SECCIONES.map(z=>z[1])),w,'el añadido');
          c.escenas=lista(c.escenas).filter(obj).map(e=>({...e,enc:todas(e.enc,refEnc,w,'el encuentro'),
            ...(e.mapas?{mapas:lista(e.mapas).filter(obj).map(m=>m.nid?{...m,nid:refNota(m.nid,'lugar','handout')}:m)}:{}),...(obj(e.encm)?{encm:Object.fromEntries(Object.entries(e.encm).map(([k,v])=>[refEnc(k),v]).filter(x=>x[0]))}:{})}));
          if(c.estado==='en curso'||c.estado==='en pausa'){c.estado='jugada';c.pausa='';avisos.push(w+': «'+nombre+'» estaba en curso; entra como jugada');}   // no puede haber dos sesiones abiertas
        }else if(tipo==='lugar')c.pines=lista(c.pines).filter(obj).map(p=>{const {id:v,...q}=p,r=v?refNota(String(v)):'';return r?{...q,id:r}:q;});
        else if(tipo==='evento'){const v=c.sesion;c.sesion=refNota(v,'sesion');if(v&&!c.sesion)avisos.push(w+': la sesión «'+v+'» no está en el archivo ni en la campaña; queda sin vincular');}
        else if(tipo==='diario'&&typeof c.sesion==='string'&&idDe.has(c.sesion))c.sesion=idDe.get(c.sesion);
        it=N.norm({id,tipo,nombre,texto:x.texto,visibilidad:x.visibilidad,campos:c,img:x.img,mapa:x.mapa,tok:x.tok,creado:x.creado||undefined,editado:x.editado||undefined});
        if(it)for(const f of ['img','mapa','tok'])if(x[f]&&!it[f])avisos.push(w+': «'+f+'» no es una imagen válida («data:image/png|jpeg|webp;base64,…», con tamaño razonable); se ignora');
        if(it&&tipo==='lugar'&&N.anotNorm){const a=N.anotNorm(x.anotaciones);if(a.length)anotaciones[id]=a;}
      }
      if(!it){errores.push(w+': no se ha podido leer');continue;}
      nuevos.push(it);cuenta(sec);}

    /* ---- grupos: los que ya están reciben solo a los miembros nuevos; su nota, solo lo que tenga vacío ---- */
    let grupos=G.normLista(copia(lista(ctx.grupos)));const notas=[];
    for(const {x,w} of seccion('grupos')){
      extra(x,K_GRP,w);
      const nombre=s(x.nombre,40).trim();if(!nombre){errores.push(w+': falta «nombre»');continue;}
      const tipo=G.TIPOS.includes(x.tipo)?x.tipo:'neutral';if(x.tipo!=null&&tipo!==x.tipo)avisos.push(w+': el tipo «'+x.tipo+'» no vale ('+G.TIPOS.join(', ')+'); queda «neutral»');
      const esJ=tipo==='jugadores';
      let g=grupos.find(q=>clave(q.n)===clave(nombre)&&q.tipo===tipo)||(esJ&&grupos.find(q=>q.tipo==='jugadores'&&q.n==='Jugadores'&&!q.miembros.length));   // el «Jugadores» que nace solo y vacío hace de este
      if(g){if(g.n!==nombre)g.n=nombre;else if(!esJ)ya(nombre);}
      else{
        if(grupos.length>=G.MAX_G){avisos.push(w+': no caben más de '+G.MAX_G+' grupos; «'+nombre+'» se omite');continue;}
        g=G.normGrupo({id:esJ&&!grupos.some(q=>q.tipo==='jugadores')?'g-jugadores':'g'+uid(),n:nombre,tipo,color:x.color,miembros:[]});grupos.push(g);cuenta('grupos');}
      const mIds=new Map();
      for(const m of lista(x.miembros)){
        const n=obj(m)?s(m.nombre,120).trim():'',k=obj(m)?MIEMBRO[m.tipo]:'';
        if(!k||!n){avisos.push(w+': un miembro necesita «tipo» (jugador, pnj o criatura) y «nombre»; se omite');continue;}
        let ref='';
        if(k==='jugador'){const p=[...party,...pNuevos].find(q=>clave(q.n)===clave(n));if(p){const en=grupos.flatMap(q=>q.miembros).find(q=>q.k==='jugador'&&q.ref===p.id);if(en){if(m.id)mIds.set(String(m.id),en.id);continue;}if(esJ)ref=p.id;}}
        else if(k==='pnj')ref=refNota(m.ref)||refNota(n,'npc');
        else{const c=criatura(n);ref=(c&&c.tpl)||tpl(m.ref)||'';}
        if(!ref){avisos.push(w+': el miembro «'+n+'» no está en el archivo ni en la campaña; se omite');continue;}
        if(g.miembros.length>=G.MAX_M||(k!=='jugador'&&g.miembros.some(q=>q.k===k&&q.ref===ref)))continue;
        const mm=G.normMiembro({k,ref,n,cant:m.cantidad});if(mm){g.miembros.push(mm);if(m.id)mIds.set(String(m.id),mm.id);}}
      const c=obj(x.campos)?copia(x.campos):{};for(const k of Object.keys(c))if(!(k in N.CAMPOS.grupo)||k==='grupo'){avisos.push(w+'.campos: «'+k+'» no existe en «grupos»; se ignora');delete c[k];}
      if(c.rutas)c.rutas=lista(c.rutas).filter(obj).map(r=>({...r,mapa:refNota(String(r.mapa||''),'lugar'),p:lista(r.p).filter(obj).map(({id:v,...q})=>{const n=v?refNota(String(v),'lugar'):'';return n?{...q,id:n}:q;})})).filter(r=>r.mapa);   // los lugares pueden entrar con otro id
      if(c.aparte)c.aparte=lista(c.aparte).filter(obj).map(a=>({...a,m:mIds.get(String(a.m))||''}));
      const antes=G.notaDe(items,g.id),lleno=v=>Array.isArray(v)?v.length>0:v!==''&&v!=null&&v!==false;
      if(!antes){const base=G.notaNueva(g),it=N.norm({...base,texto:x.texto,campos:{...base.campos,...c,grupo:g.id}});if(it)nuevos.push(it);}
      else{const cc={...antes.campos};for(const [k,v] of Object.entries(c))if(!lleno(cc[k])&&lleno(v))cc[k]=v;
        const it=N.norm({...antes,nombre:g.n,texto:antes.texto||x.texto,campos:cc});if(it&&JSON.stringify(it)!==JSON.stringify(antes))notas.push({...it,editado:Date.now()});}
    }
    /* las tarjetas nuevas que ningún grupo reclama van al de jugadores (el primero), como al crearlas a mano */
    if(pNuevos.length)grupos=G.sincronizar(grupos,[...party,...pNuevos].map(p=>p.id),Object.fromEntries([...party,...pNuevos].map(p=>[p.id,p.n])));

    /* ---- reloj: solo si la campaña aún no tiene ---- */
    let reloj=null;
    if(d.reloj!=null){
      if(ctx.reloj)avisos.push('reloj: la campaña ya tiene su reloj; se conserva');
      else{try{reloj=obj(d.reloj)?H.norm(copia(d.reloj)):null;}catch{}if(!reloj)avisos.push('reloj: no se ha podido leer; se ignora');}}

    /* ---- relaciones que no apuntan a nada: se conservan (quedan «por crear») y se avisa ---- */
    const conocidos=new Set([...items,...nuevos].map(i=>clave(i.nombre)).concat([...party,...pNuevos].map(p=>clave(p.n)),lista(ctx.personajes).map(clave)));
    let nRel=0;const sueltas=new Set();
    for(const i of nuevos)for(const r of lista(i.campos.relaciones)){nRel++;if(!conocidos.has(clave(r.con)))sueltas.add(i.nombre+' → '+r.con);}
    for(const t of sueltas)avisos.push('Relación sin destino: '+t);
    if(items.length+nuevos.length>MAX_ITEMS)errores.push('La campaña no tiene sitio: el máximo es '+MAX_ITEMS+' elementos y esto añadiría '+nuevos.length);
    if(errores.length)return fallo();
    return {ok:true,items:nuevos,notas,presets:eNuevos,party:pNuevos,grupos,contenido,reloj,anotaciones,avisos,
      resumen:{campana:s(obj(d.campana)?d.campana.nombre:'',60),creados,existentes,relaciones:nRel,reloj:!!reloj}};
  }

  /* Lo que se va a añadir, línea a línea (vista previa y resultado). */
  const ROT={jugadores:['jugador','jugadores'],grupos:['grupo','grupos'],encuentros:['encuentro','encuentros'],...Object.fromEntries(CONTENIDO.map(x=>[x[0],[x[1],x[2]]])),...Object.fromEntries(SECCIONES.map(x=>[x[0],[x[2],x[3]]]))};
  function describir(r){
    const l=Object.keys(ROT).filter(k=>r.creados[k]).map(k=>r.creados[k]+' '+ROT[k][r.creados[k]===1?0:1]);
    if(r.relaciones)l.push(r.relaciones+(r.relaciones===1?' relación':' relaciones'));
    if(r.reloj)l.push('El reloj de la campaña');
    if(!l.length)l.push('Nada nuevo: todo lo del archivo ya está en la campaña');
    if(r.existentes.length)l.push('Ya existían y se conservan ('+r.existentes.length+'): '+r.existentes.slice(0,12).join(', ')+(r.existentes.length>12?'…':''));
    return l;
  }
  const esCampana=x=>obj(x)&&x.formato===FORMATO;
  return {FORMATO,VERSION,SECCIONES,CONTENIDO,exportar,analizar,describir,esCampana};
})();
