
/* Notas de campaña: modelo, Markdown seguro y enlaces [[así]]. Sin DOM ni almacenamiento: se prueba aparte. */
window.Notas=(()=>{
  const TIPOS=[['sesion','Sesiones','scroll'],['diario','Diario','book'],['npc','PNJ','people'],['lugar','Lugares','map'],['tienda','Tiendas','bag'],['mision','Misiones','target'],['puzzle','Puzzles y juegos','d20'],['handout','Galería','image'],['nota','Notas','list']];
  /* tipos válidos en el modelo que aún no tienen pestaña propia (no van en TIPOS, que pinta las pestañas y el selector de tipo):
     «evento» = hito de la Crónica con fecha del mundo. No entran en búsquedas, enlaces [[…]] ni menciones hasta que tengan su sitio. */
  const OCULTOS=['evento'];
  const SING={sesion:'Sesión',diario:'Entrada',npc:'PNJ',lugar:'Lugar',tienda:'Tienda',mision:'Misión',puzzle:'Puzzle o juego',handout:'Documento',nota:'Nota',evento:'Evento'};
  const ESTADOS={sesion:['planeada','en curso','en pausa','jugada','cancelada'],mision:['pendiente','activa','completada','fallida'],puzzle:['pendiente','en juego','resuelto','fallido']};
  const VIS=['dm','jugadores','enlace'];
  const MAX={mapa:900000,items:2000,nombre:120,texto:100000,campo:2000,filas:200,img:400000,tok:60000};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const tipoOk=t=>TIPOS.some(x=>x[0]===t)||OCULTOS.includes(t);
  const enlazable=i=>!OCULTOS.includes(i.tipo);
  const uid=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const idOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(s);
  const checks=v=>(Array.isArray(v)?v:[]).slice(0,MAX.filas).map(e=>({t:str(e&&e.t,600),ok:!!(e&&e.ok)})).filter(e=>e.t||e.ok);
  const ESC_T=['exploracion','social','combate','misterio','descanso','otra'];
  const escs=v=>(Array.isArray(v)?v:[]).slice(0,MAX.filas).map(e=>({t:str(e&&e.t,300),ok:!!(e&&e.ok),tipo:ESC_T.includes(e&&e.tipo)?e.tipo:'',d:str(e&&e.d,4000),r:str(e&&e.r,2000),l:str(e&&e.l,4000),enc:ids(e&&e.enc),...(e&&idOk(e.id)?{id:e.id}:{}),lugar:str(e&&e.lugar,120),pnj:str(e&&e.pnj,120),pub:!!(e&&e.pub),...(e&&typeof e.cb==='string'&&e.cb?{cb:e.cb.slice(0,120),cbr:str(e.cbr,8000),reg:str(e.reg,40000)}:{})})).filter(e=>e.t||e.ok||e.d||e.r||e.l);   /* cb: escena de un combate guardado solo para el máster (id del combate; cbr = su resumen, reg = su registro); nunca se publica */
  /* fecha del mundo: {a,m,d} o {a,f} (fiesta). Aquí solo la forma (año -9999..9999, mes 1-60, día 1-400, clave de fiesta en minúsculas);
     el calendario de la campaña (cuántos meses y días tiene cada uno, qué fiestas existen, el Escudo-encuentro solo en bisiestos, orden y textos)
     lo sabe Harptos (reloj-core: fmNorm, fmCmp…), así que una fecha que no cuadra con él se queda sin valor allí, no aquí */
  const fm=v=>{if(!v||typeof v!=='object')return null;const n=x=>typeof x==='number'?x:typeof x==='string'&&/^\s*-?\d+\s*$/.test(x)?+x:NaN,a=n(v.a);
    if(!Number.isInteger(a)||a<-9999||a>9999)return null;
    if(v.f!=null&&v.f!=='')return typeof v.f==='string'&&/^[a-z]{1,20}$/.test(v.f)?{a,f:v.f}:null;
    const m=n(v.m),d=n(v.d);return Number.isInteger(m)&&m>=1&&m<=60&&Number.isInteger(d)&&d>=1&&d<=400?{a,m,d}:null;};
  /* tipos de evento de la Crónica (cada uno con glifo, nombre y color en el libro); '' = sin tipo (no se publica) */
  const EV_TIPOS=['revelacion','descubrimiento','alianza','traicion','muerte','victoria','perdida','giro'];
  /* estado actual de un PNJ (La Crónica lo enseña si se publica); '' = sin estado, no se muestra */
  const PNJ_EST=['vivo','herido','cautivo','desaparecido','muerto'];
  const pines=v=>(Array.isArray(v)?v:[]).slice(0,80).map(e=>({x:Math.min(100,Math.max(0,+(e&&e.x)||0)),y:Math.min(100,Math.max(0,+(e&&e.y)||0)),l:str(e&&e.l,120)})).filter(e=>e.l);
  const minu=v=>{const n=Math.round(+v);return Number.isFinite(n)?Math.min(100000,Math.max(0,n)):0;};
  const ids=v=>(Array.isArray(v)?v:[]).filter(idOk).filter((x,i,a)=>a.indexOf(x)===i).slice(0,50);
  /* propiedades de relación de una nota: [{t:«miembro de», con:nombre de otra nota o de un personaje}]; solo las ve el máster (nunca salen en lo que se publica) */
  const rels=v=>(Array.isArray(v)?v:[]).slice(0,60).map(e=>({t:str(e&&e.t,40),con:str(e&&e.con,120),...(e&&e.p===true?{p:true}:{})})).filter(e=>e.con.trim());
  const inv=v=>(Array.isArray(v)?v:[]).slice(0,MAX.filas).map(e=>({n:str(e&&e.n,120),p:str(e&&e.p,40),c:str(e&&e.c,20)})).filter(e=>e.n);
  /* bloque de estadísticas básico de un PNJ: CA, PG, bono de iniciativa, velocidad, seis características, ataques y notas */
  const stat=v=>{v=v&&typeof v==='object'?v:{};const n=(x,a,b)=>{if(x===''||x==null)return null;const y=Math.round(+x);return Number.isFinite(y)?Math.min(b,Math.max(a,y)):null;};
    const ab=Array.isArray(v.ab)?v.ab:[];
    return {ca:n(v.ca,0,40),pg:n(v.pg,1,99999),bi:n(v.bi,-10,30),vel:str(v.vel,60),ab:[0,1,2,3,4,5].map(i=>n(ab[i],1,30)),ataques:str(v.ataques,2000),notas:str(v.notas,2000)};};
  /* clase de referencia de un PNJ: clase + nivel + características + equipo; de ahí sale su statblock */
  const refc=v=>{v=v&&typeof v==='object'?v:{};const n=(x,a,b,d)=>{if(x===''||x==null)return d;const y=Math.round(+x);return Number.isFinite(y)?Math.min(b,Math.max(a,y)):d;},car=Array.isArray(v.car)?v.car:[];
    return {c:/^[a-z]{0,20}$/.test(v.c||'')?(v.c||''):'',n:n(v.n,1,20,1),sub:str(v.sub,80),car:[0,1,2,3,4,5].map(i=>n(car[i],1,30,null)),hab:str(v.hab,400),eq:str(v.eq,600)};};
  /* campos permitidos por tipo y cómo se limpian */
  const CAMPOS={
    sesion:{fecha:'s',estado:'e',escenas:'x',encuentros:'d',inicio:'s',fin:'s',publico:'r',resumen:'r',paso:'s',extras:'d',lectura:'r',fm:'f',fmFin:'f',auto:'s',arco:'r',objetivos:'c',pnj:'d',lugares:'d',pendientes:'c',minutos:'n',pausa:'s',pausado:'s'},   // arco/objetivos/pnj/lugares/pendientes/minutos: planificador (fase 4b; pnj y lugares = ids de nota; minutos = tiempo jugado acumulado, 0-100000; no salen nunca en scPub). fm/fmFin: fecha del mundo al empezar y al terminar; auto: «combates» = sesión creada sola para guardar combates sin sesión en curso. pausa/pausado: la pausa de la sesión (marca de tiempo en ms de cuando empezó la pausa actual, vacía si no está en pausa, y ms de pausa ya acumulados al reanudar); tampoco salen en scPub
    diario:{fecha:'s',sesion:'s'},
    npc:{rol:'s',lugar:'s',actitud:'s',aspecto:'s',quiere:'s',secreto:'s',criatura:'s',equipo:'s',eventos:'c',publico:'p',stats:'t',ref:'k',inventario:'i',acompana:'b',estado:'w',vercron:'b',relaciones:'y'},   // estado: el actual (PNJ_EST o ''); vercron: «Mostrar en La Crónica»
    lugar:{clase:'s',padre:'s',pines:'m',publico:'p',vermapa:'b',combate:'b',relaciones:'y'},
    tienda:{dueno:'s',lugar:'s',oro:'s',descuento:'s',mision:'s',inventario:'i',publico:'p',verinv:'b',relaciones:'y'},
    mision:{estado:'e',encargo:'s',recompensa:'s',objetivos:'c',publico:'p',verobj:'b',relaciones:'y'},
    puzzle:{estado:'e',clase:'s',lugar:'s',reglas:'r',solucion:'r',fallo:'r',recompensa:'s',pistas:'c',respuesta:'s',hash:'s',jugable:'b',publico:'p',relaciones:'y'},
    handout:{doc:'s'},
    nota:{relaciones:'y'},
    /* evento de la Crónica: tipo, fecha del mundo y fin opcional (rangos), texto breve para los jugadores, publicar, anunciar antes de que
       llegue, sesión (id) y escena (título) vinculadas, y notas privadas del máster (nunca salen de «nota:<id>») */
    evento:{tipo:'v',fecha:'f',fin:'f',publico:'q',pub:'b',anuncia:'b',sesion:'j',escena:'s',notas:'r'}
  };
  function norm(x){
    if(!x||typeof x!=='object'||!tipoOk(x.tipo))return null;
    const t=x.tipo,c={},src=x.campos&&typeof x.campos==='object'?x.campos:{};
    for(const [k,k2] of Object.entries(CAMPOS[t])){
      const v=src[k];
      c[k]=k2==='f'?fm(v):k2==='v'?(EV_TIPOS.includes(v)?v:''):k2==='w'?(PNJ_EST.includes(v)?v:''):k2==='q'?str(v,400):k2==='j'?(idOk(v)?v:''):k2==='y'?rels(v):k2==='k'?refc(v):k2==='t'?stat(v):k2==='b'?!!v:k2==='n'?minu(v):k2==='m'?pines(v):k2==='x'?escs(v):k2==='p'?str(v,5000):k2==='r'?str(v,MAX.texto):k2==='c'?checks(v):k2==='d'?ids(v):k2==='i'?inv(v):k2==='e'?(ESTADOS[t].includes(v)?v:ESTADOS[t][0]):str(v,MAX.campo);
    }
    if(t==='evento'&&!c.fecha)c.fin=null;   // sin inicio no hay rango
    const img=typeof x.img==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.img)&&x.img.length<=(t==='handout'?MAX.mapa:MAX.img)?x.img:null;
    const mapa=t==='lugar'&&typeof x.mapa==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.mapa)&&x.mapa.length<=MAX.mapa?x.mapa:null;
    const o={id:idOk(x.id)?x.id:uid(),tipo:t,nombre:str(x.nombre,MAX.nombre),texto:str(x.texto,MAX.texto),visibilidad:(t==='sesion'||t==='puzzle'||t==='evento')&&!String(x.id||'').startsWith('pub_')?'dm':VIS.includes(x.visibilidad)?x.visibilidad:(x.publico?'jugadores':'dm'),img,campos:c,
      creado:Number.isFinite(+x.creado)?+x.creado:Date.now(),editado:Number.isFinite(+x.editado)?+x.editado:Date.now()};
    if(mapa)o.mapa=mapa;
    const tok=t==='npc'&&typeof x.tok==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.tok)&&x.tok.length<=MAX.tok?x.tok:null;
    if(tok)o.tok=tok;
    return o;
  }
  function nuevo(tipo,nombre){return norm({tipo,nombre:nombre||'',campos:{}});}
  function cargar(raw){
    let d;try{d=JSON.parse(raw||'null');}catch{d=null;}
    const seen=new Set(),out=[];
    for(const x of (d&&Array.isArray(d.items)?d.items:[]).slice(0,MAX.items)){const n=norm(x);if(n&&!seen.has(n.id)){seen.add(n.id);out.push(n);}}
    return out;
  }
  const guardar=items=>JSON.stringify({v:1,items});
  const clave=s=>String(s||'').trim().toLowerCase();
  const porNombre=(items,nombre)=>{const k=clave(nombre);return k?items.find(i=>enlazable(i)&&clave(i.nombre)===k)||null:null;};
  /* [[Nombre]] o [[Nombre|texto]] */
  const WL=/\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{1,120}))?\]\]/g;
  const enlaces=texto=>{const o=[];for(const m of String(texto||'').matchAll(WL))o.push(m[1].trim());return o;};
  /* textos donde pueden aparecer enlaces: el cuerpo y los campos de texto libre */
  const textos=i=>[i.texto,...Object.values(i.campos).filter(v=>typeof v==='string')].join('\n');
  /* menciona a it con [[enlace]] o con un campo de enlace (dueño, lugar, encargo…) que sea exactamente su nombre */
  const retroenlaces=(items,it)=>it.nombre?items.filter(o=>o.id!==it.id&&enlazable(o)&&(enlaces(textos(o)).some(n=>clave(n)===clave(it.nombre))||menciona(textos(o),it.nombre)||Object.values(o.campos).some(v=>typeof v==='string'&&clave(v)===clave(it.nombre)))):[];
  const href=i=>`#campana/${i.tipo}/${i.id}`;
  const UNESC=h=>h.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g,e=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}[e]));
  const reEsc=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
  const LIM='(?<![\\p{L}\\p{N}_&#])',FIN='(?![\\p{L}\\p{N}_])';
  /* nombres enlazables: al menos 3 letras, los más largos primero para que «Faro Viejo» gane a «Faro» */
  const nombresAuto=(items,self)=>[...new Set(items.filter(i=>i.id!==self&&enlazable(i)&&i.nombre&&i.nombre.trim().length>=3).map(i=>i.nombre.trim()))].sort((a,b)=>b.length-a.length);
  const menciona=(texto,nombre)=>{const n=String(nombre||'').trim();return n.length>=3&&new RegExp(LIM.replace('&#','')+reEsc(n)+FIN,'iu').test(String(texto||''));};
  /* convierte en enlaces las menciones a otros elementos en el texto ya escapado (no toca enlaces ni código) */
  function autolink(html,items,self){
    const names=nombresAuto(items,self);if(!names.length)return html;
    const re=new RegExp(LIM+'('+names.map(n=>reEsc(esc(n))).join('|')+')'+FIN,'giu');
    let depth=0;
    return html.split(/(<[^>]+>)/).map(seg=>{
      if(seg[0]==='<'){if(/^<(a|code)[\s>]/i.test(seg))depth++;else if(/^<\/(a|code)>/i.test(seg))depth=Math.max(0,depth-1);return seg;}
      if(depth)return seg;
      return seg.replace(re,m=>{const it=porNombre(items,UNESC(m));return it&&it.id!==self?'<a class="wl auto" href="'+esc(href(it))+'">'+m+'</a>':m;});
    }).join('');
  }
  function inline(s,items,o){
    let h=esc(s);
    h=h.replace(/\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{1,120}))?\]\]/g,(_,n,a)=>{
      const it=porNombre(items,n.replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g,e=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}[e])));
      const lbl=a||n;
      return it?`<a class="wl" href="${esc(href(it))}">${lbl}</a>`:`<a class="wl nuevo" href="#campana" data-nuevo="${esc(n)}" title="No existe todavía: pulsa para crearla">${lbl}</a>`;
    });
    h=h.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>');
    return o&&o.auto?autolink(h,items,o.self):h;
  }
  /* Markdown mínimo: títulos, listas, citas, regla, **negrita**, *cursiva*, `código` y enlaces [[…]]. Todo se escapa antes. */
  function md(texto,items=[],o){
    const lines=String(texto||'').replace(/\r/g,'').split('\n'),out=[];let list=null,para=[];
    const flush=()=>{if(para.length){out.push('<p>'+para.map(l=>inline(l,items,o)).join('<br>')+'</p>');para=[];}};
    const close=()=>{if(list){out.push(`</${list}>`);list=null;}};
    for(const l of lines){
      let m;
      if(!l.trim()){flush();close();continue;}
      if((m=l.match(/^(#{1,3})\s+(.+)$/))){flush();close();out.push(`<h${m[1].length+2}>${inline(m[2],items,o)}</h${m[1].length+2}>`);continue;}
      if(/^(-{3,}|\*{3,})\s*$/.test(l)){flush();close();out.push('<hr>');continue;}
      if((m=l.match(/^>\s?(.*)$/))){flush();close();out.push(`<blockquote>${inline(m[1],items,o)}</blockquote>`);continue;}
      if((m=l.match(/^\s*[-*]\s+(.*)$/))){flush();if(list!=='ul'){close();out.push('<ul>');list='ul';}out.push(`<li>${inline(m[1],items,o)}</li>`);continue;}
      if((m=l.match(/^\s*\d+[.)]\s+(.*)$/))){flush();if(list!=='ol'){close();out.push('<ol>');list='ol';}out.push(`<li>${inline(m[1],items,o)}</li>`);continue;}
      close();para.push(l);
    }
    flush();close();return out.join('');
  }
  const buscar=(items,q)=>{const k=clave(q);return k?items.filter(i=>enlazable(i)&&(clave(i.nombre).includes(k)||clave(textos(i)).includes(k))):items;};
  /* ---- sesiones: se activa la que toca, se juega y se finaliza con un resumen opcional para el diario ----
     inicio y fin son marcas de tiempo (ms) escritas como texto. Cada operación devuelve {ok,items,…} sin tocar los originales. */
  const sesiones=items=>items.filter(i=>i.tipo==='sesion');
  /* la sesión abierta: la que está en curso o en pausa (solo una a la vez); si hubiera varias, la que empezó más tarde */
  const abierta=i=>i.campos.estado==='en curso'||i.campos.estado==='en pausa';
  const activa=items=>sesiones(items).filter(abierta).sort((a,b)=>(+b.campos.inicio||0)-(+a.campos.inicio||0))[0]||null;
  const enPausa=it=>!!it&&it.tipo==='sesion'&&it.campos.estado==='en pausa';
  /* milisegundos de pausa de la sesión: los ya acumulados al reanudar más lo que lleva la pausa de ahora (si está en pausa) */
  const msPausado=(it,ahora)=>{const c=it.campos,ya=Math.max(0,+c.pausado||0),p=+c.pausa;return ya+(c.estado==='en pausa'&&p>0?Math.max(0,ahora-p):0);};
  const fechaDe=ms=>{const d=new Date(ms),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());};
  const reemplaza=(items,it)=>items.map(x=>x.id===it.id?it:x);
  /* mundo (opcional): la fecha del mundo del reloj de la campaña al empezar; solo rellena «fm» si la sesión aún no tiene (el máster la puede haber puesto) */
  function iniciarSesion(items,id,ahora,mundo){
    ahora=Number.isFinite(+ahora)?+ahora:Date.now();
    const it=items.find(i=>i.id===id);if(!it||it.tipo!=='sesion')return {ok:false,error:'no_existe'};
    const otra=activa(items),pausa=otra&&enPausa(otra);if(otra)return {ok:false,error:otra.id===id?(pausa?'ya_en_pausa':'ya_en_curso'):(pausa?'otra_en_pausa':'otra_en_curso'),activa:otra};
    if(it.campos.estado!=='planeada')return {ok:false,error:'no_planeada'};
    const n=norm({...it,campos:{...it.campos,estado:'en curso',inicio:String(ahora),fin:'',pausa:'',pausado:'',fecha:it.campos.fecha||fechaDe(ahora),fm:it.campos.fm||fm(mundo)},editado:ahora});
    return {ok:true,items:reemplaza(items,n),sesion:n};
  }
  /* pausa: de «en curso» a «en pausa» (anota cuándo empezó); reanudar: vuelve a «en curso» y suma la pausa a lo acumulado. El tiempo jugado
     (minutosDe, estadísticas) no cuenta la pausa. Solo una sesión abierta a la vez, así que no hay nada que comprobar de las demás */
  function pausarSesion(items,id,ahora){
    ahora=Number.isFinite(+ahora)?+ahora:Date.now();
    const it=items.find(i=>i.id===id);if(!it||it.tipo!=='sesion')return {ok:false,error:'no_existe'};
    if(it.campos.estado!=='en curso')return {ok:false,error:'no_en_curso'};
    const n=norm({...it,campos:{...it.campos,estado:'en pausa',pausa:String(ahora)},editado:ahora});
    return {ok:true,items:reemplaza(items,n),sesion:n};
  }
  function reanudarSesion(items,id,ahora){
    ahora=Number.isFinite(+ahora)?+ahora:Date.now();
    const it=items.find(i=>i.id===id);if(!it||it.tipo!=='sesion')return {ok:false,error:'no_existe'};
    if(it.campos.estado!=='en pausa')return {ok:false,error:'no_en_pausa'};
    const n=norm({...it,campos:{...it.campos,estado:'en curso',pausa:'',pausado:String(Math.round(msPausado(it,ahora)))},editado:ahora});
    return {ok:true,items:reemplaza(items,n),sesion:n};
  }
  function nuevaSesion(items,nombre,ahora,mundo){
    ahora=Number.isFinite(+ahora)?+ahora:Date.now();
    {const o=activa(items);if(o)return {ok:false,error:enPausa(o)?'otra_en_pausa':'otra_en_curso'};}
    const it=norm({tipo:'sesion',nombre:str(nombre,MAX.nombre).trim()||'Sesión '+(sesiones(items).length+1),campos:{fecha:fechaDe(ahora),estado:'planeada'}});
    if(items.length>=MAX.items)return {ok:false,error:'demasiados'};
    return iniciarSesion([...items,it],it.id,ahora,mundo);
  }
  /* op: {resumen:'texto opcional', compartir:true|false, ahora, mundo} → la sesión pasa a «jugada» y el resumen se guarda en la propia sesión (pestaña del máster y, si se comparte, la de los jugadores).
     mundo (opcional): la fecha del mundo del reloj al terminar; solo rellena «fmFin» si la sesión aún no tiene */
  function finalizarSesion(items,id,op){
    op=op||{};const ahora=Number.isFinite(+op.ahora)?+op.ahora:Date.now();
    const it=items.find(i=>i.id===id);if(!it||it.tipo!=='sesion')return {ok:false,error:'no_existe'};
    if(!abierta(it))return {ok:false,error:'no_en_curso'};   // en curso o en pausa (una pausa abierta se cierra al finalizar)
    const res=str(op.resumen,MAX.texto).trim(),une=(v,t)=>str(v,MAX.texto).trim()?str(str(v,MAX.texto).trim()+'\n\n'+t,MAX.texto):t;
    const pausado=Math.round(msPausado(it,ahora));
    const campos={...it.campos,estado:'jugada',fin:String(ahora),pausa:'',pausado:pausado?String(pausado):'',fmFin:it.campos.fmFin||fm(op.mundo)};
    if(res){campos.resumen=une(campos.resumen,res);if(op.compartir)campos.publico=une(campos.publico,res);}   // el resumen queda en las pestañas de la sesión
    const fin=norm({...it,campos,editado:ahora});
    let out=reemplaza(items,fin);const diario=null;
    /* si se sabe cuándo es la siguiente, queda planeada en el calendario (salvo que ya haya una planeada ese día) */
    let proxima=null;const pf=typeof op.proxima==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(op.proxima)?op.proxima:'';
    if(pf&&!out.some(i=>i.tipo==='sesion'&&i.campos.estado==='planeada'&&i.campos.fecha===pf)&&out.length<MAX.items){
      proxima=norm({tipo:'sesion',nombre:'Sesión '+(sesiones(out).length+1),campos:{estado:'planeada',fecha:pf}});out=[...out,proxima];
    }
    return {ok:true,items:out,sesion:fin,diario,proxima,minutos:Math.max(0,Math.round((ahora-(+it.campos.inicio||ahora)-pausado)/60000))};
  }
  /* minutos jugados: desde que empezó, sin contar lo que ha estado en pausa (parada, el contador no avanza) */
  const minutosDe=(it,ahora)=>it&&+it.campos.inicio?Math.max(0,Math.floor((ahora-(+it.campos.inicio)-msPausado(it,ahora))/60000)):0;
  /* Lo que una sesión menciona (con [[enlaces]] o por nombre en su plan, escenas y campos), más lo que eso enlaza un nivel: dueño de tienda, lugar de un PNJ… */
  function referenciados(items,it){
    const txt=[textos(it),...(it.campos.escenas||[]).map(e=>[e.t,e.d,e.r,e.lugar,e.pnj].filter(Boolean).join(' · '))].join('\n'),por=enlaces(txt).map(clave);
    const util=o=>!['sesion','diario','nota',...OCULTOS].includes(o.tipo)&&o.nombre;
    const lv1=items.filter(o=>o.id!==it.id&&util(o)&&(por.includes(clave(o.nombre))||menciona(txt,o.nombre)));
    const ids=new Set(lv1.map(o=>o.id)),extra=[];
    for(const o of lv1)for(const v of Object.values(o.campos)){if(typeof v!=='string'||!v)continue;const x=porNombre(items,v);if(x&&x.id!==it.id&&util(x)&&!ids.has(x.id)){ids.add(x.id);extra.push(x);}}
    return [...lv1,...extra];
  }
  /* Calendario del mes (anio, mes 1-12): celdas completas por semanas que empiezan en lunes, con las sesiones de cada día. */
  function calendario(items,anio,mes){
    const p=n=>String(n).padStart(2,'0'),off=(new Date(anio,mes-1,1).getDay()+6)%7,dias=new Date(anio,mes,0).getDate(),por={};
    for(const i of sesiones(items)){const f=i.campos.fecha;if(/^\d{4}-\d{2}-\d{2}$/.test(f))(por[f]=por[f]||[]).push({id:i.id,estado:i.campos.estado,nombre:i.nombre});}
    const celdas=[];
    for(let k=0;k<Math.ceil((off+dias)/7)*7;k++){const d=new Date(anio,mes-1,1-off+k),f=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());celdas.push({fecha:f,dia:d.getDate(),fuera:d.getMonth()!==mes-1,sesiones:por[f]||[]});}
    return celdas;
  }
  /* La sesión planeada para hoy (fecha 'AAAA-MM-DD'); si hay varias, la más antigua de creación. */
  const sesionDeHoy=(items,hoy)=>sesiones(items).filter(i=>i.campos.estado==='planeada'&&i.campos.fecha===hoy).sort((a,b)=>a.creado-b.creado)[0]||null;
  /* Datos de las sesiones jugadas. Solo cuentan para la duración las que se iniciaron y finalizaron con los botones. */
  function estadisticas(items){
    const todas=sesiones(items),j=todas.filter(i=>i.campos.estado==='jugada');
    const d=j.map(i=>{const a=+i.campos.inicio,b=+i.campos.fin;return a>0&&b>=a?Math.max(0,Math.round((b-a-(+i.campos.pausado||0))/60000)):null;}).filter(x=>x!==null);
    const total=d.reduce((a,b)=>a+b,0);
    return {jugadas:j.length,planeadas:todas.filter(i=>i.campos.estado==='planeada').length,conTiempo:d.length,minutos:total,media:d.length?Math.round(total/d.length):0,maxima:d.length?Math.max(...d):0};
  }
  const lugaresDentro=(items,it)=>items.filter(o=>o.tipo==='lugar'&&o.id!==it.id&&clave(o.campos.padre)&&clave(o.campos.padre)===clave(it.nombre));
  const ruta=(items,it)=>{const r=[],vis=new Set([it.id]);let p=it;for(let i=0;i<8;i++){const u=porNombre(items.filter(o=>o.tipo==='lugar'),p.campos.padre);if(!u||vis.has(u.id))break;vis.add(u.id);r.unshift(u);p=u;}return r;};
  const encsDe=it=>{const l=[...(it.campos.encuentros||[])];for(const e of it.campos.escenas||[])for(const id of e.enc||[])if(!l.includes(id))l.push(id);return l;};
  return {lugaresDentro,ruta,encsDe,referenciados,calendario,sesionDeHoy,estadisticas,fechaDe,activa,enPausa,msPausado,iniciarSesion,nuevaSesion,pausarSesion,reanudarSesion,finalizarSesion,minutosDe,VIS,TIPOS,OCULTOS,EV_TIPOS,PNJ_EST,SING,ESTADOS,CAMPOS,norm,nuevo,cargar,guardar,porNombre,enlaces,retroenlaces,md,buscar,href,uid,menciona};
})();
