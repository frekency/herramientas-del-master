
/* Notas de campaña: modelo, Markdown seguro y enlaces [[así]]. Sin DOM ni almacenamiento: se prueba aparte. */
window.Notas=(()=>{
  const TIPOS=[['sesion','Sesiones','scroll'],['diario','Diario','book'],['npc','PNJ','people'],['lugar','Lugares','map'],['tienda','Tiendas','bag'],['mision','Misiones','target'],['puzzle','Puzzles y juegos','d20'],['handout','Galería','image'],['nota','Notas','list'],['grupo','Grupos','compass']];
  /* tipos válidos en el modelo que aún no tienen pestaña propia (no van en TIPOS, que pinta las pestañas y el selector de tipo):
     «evento» = hito de la Crónica con fecha del mundo. No entran en búsquedas, enlaces [[…]] ni menciones hasta que tengan su sitio. */
  const OCULTOS=['evento'];
  const SING={sesion:'Sesión',diario:'Entrada',npc:'PNJ',lugar:'Lugar',tienda:'Tienda',mision:'Misión',puzzle:'Puzzle o juego',handout:'Documento',nota:'Nota',grupo:'Grupo',evento:'Evento'};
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
  /* los mapas de una escena: {id, nid (el lugar o la imagen de la Galería) | plant (una plantilla de la app)}; y dónde ocurre cada encuentro (encm: {id del encuentro: id de uno de esos mapas, o
     «aparte» (sin mapa)}); sin entrada, en el mapa que se esté explorando. Solo del máster (scPub no los publica) */
  const escMapas=v=>{const u=new Set();return (Array.isArray(v)?v:[]).slice(0,24).map(m=>m&&idOk(m.id)&&(idOk(m.nid)||/^[a-z]{1,20}$/.test(m.plant||''))?{id:m.id,...(idOk(m.nid)?{nid:m.nid}:{plant:m.plant})}:null).filter(m=>m&&!u.has(m.id)&&u.add(m.id));};
  const escDonde=(v,enc,mapas)=>{const o={};if(v&&typeof v==='object')for(const k of enc)if(v[k]==='aparte'||mapas.some(m=>m.id===v[k]))o[k]=v[k];return Object.keys(o).length?{encm:o}:{};};
  const escs=v=>(Array.isArray(v)?v:[]).slice(0,MAX.filas).map(e=>({t:str(e&&e.t,300),ok:!!(e&&e.ok),tipo:ESC_T.includes(e&&e.tipo)?e.tipo:'',d:str(e&&e.d,4000),r:str(e&&e.r,2000),l:str(e&&e.l,4000),enc:ids(e&&e.enc),...(e&&idOk(e.id)?{id:e.id}:{}),lugar:str(e&&e.lugar,120),pnj:str(e&&e.pnj,120),pub:!!(e&&e.pub),...(e&&typeof e.cb==='string'&&e.cb?{cb:e.cb.slice(0,120),cbr:str(e.cbr,8000),reg:str(e.reg,40000)}:{})})).map((e,i)=>{const x=v[i]||{},m=escMapas(x.mapas);return {...e,...(m.length?{mapas:m}:{}),...escDonde(x.encm,e.enc,m)};}).filter(e=>e.t||e.ok||e.d||e.r||e.l||e.mapas);   /* cb: escena de un combate guardado solo para el máster (id del combate; cbr = su resumen, reg = su registro); nunca se publica */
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
  /* estado actual de un grupo (dónde está y qué hace); '' = sin estado, no se muestra */
  const GRP_EST=['en un sitio','viajando','acampado','en combate','separado'];
  /* aspecto de una chincheta en un mapa (solo presentación, también lo ve el jugador): i icono (uno de PIN_ICONOS; sin él, el que toca por el tipo), t tamaño 0,6-4, p posición del letrero
     (a arriba, b abajo, d derecha, i izquierda, o oculto; sin ella, la que evita choques), f tamaño de letra 0,7-2, fo/bo/so fondo, borde y sombra del letrero (solo se guarda false: lo normal es tenerlos).
     Colores (#rrggbb; sin ellos, los de siempre): cf/ci/cb fondo, icono y borde de la chincheta; lf/ll/lb fondo, letra y borde del letrero (PIN_COLORES).
     Lo que vale lo mismo que por defecto no se guarda y, sin nada que guardar, no hay aspecto (null) */
  const PIN_ICONOS=['mapa','region','ciudad','taberna','tienda','templo','ruina','natural','casa','sala'];
  const PIN_COLORES=['cf','ci','cb','lf','ll','lb'];
  const pinA=a=>{if(!a||typeof a!=='object')return null;const o={},num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.min(hi,Math.max(lo,v))*100)/100:1;
    if(PIN_ICONOS.includes(a.i))o.i=a.i;
    const t=num(a.t,.6,4);if(t!==1)o.t=t;
    if(['a','b','d','i','o'].includes(a.p))o.p=a.p;
    const f=num(a.f,.7,2);if(f!==1)o.f=f;
    for(const k of ['fo','bo','so'])if(a[k]===false)o[k]=false;
    for(const k of PIN_COLORES)if(/^#[0-9a-f]{6}$/i.test(a[k]))o[k]=a[k].toLowerCase();
    return Object.keys(o).length?o:null;};
  const pines=v=>(Array.isArray(v)?v:[]).slice(0,80).map(e=>{const a=pinA(e&&e.a);return {x:Math.min(100,Math.max(0,+(e&&e.x)||0)),y:Math.min(100,Math.max(0,+(e&&e.y)||0)),l:str(e&&e.l,120),...(e&&idOk(e.id)?{id:e.id}:{}),...(a?{a}:{})};}).filter(e=>e.l);   // l: el nombre del lugar; id: su nota (las antiguas solo llevan el nombre); a: su aspecto
  /* La cuadrícula del mapa de un lugar para usarlo de mapa táctico: {w,h,casilla,offx,offy,cuad,propia?}, con las MISMAS unidades y límites que MapasTacticos.normMapa
     (js/combate/mapas-tacticos-core.js): píxeles de la imagen, casilla de 8 a 400 con dos decimales, desplazamientos dentro de una casilla, w y h los píxeles de la imagen con que se ajustó.
     Con otra imagen (w y h distintos) no vale: quien la lee lo comprueba. Sin imagen medida (w o h a 0) no hay cuadrícula. `propia`: el dibujo ya la trae. */
  const cuadr=v=>{
    if(!v||typeof v!=='object'||Array.isArray(v))return null;
    const E=x=>{x=Math.trunc(Number(x));return Number.isFinite(x)?Math.min(8192,Math.max(0,x)):0;},w=E(v.w),h=E(v.h);if(!(w&&h))return null;
    const n=Number(v.casilla),dec=x=>Math.round(x*100)/100,casilla=dec(Number.isFinite(n)?Math.min(400,Math.max(8,n)):70);
    const off=x=>{x=Number(x);if(!Number.isFinite(x))return 0;const r=dec(((x%casilla)+casilla)%casilla);return r>=casilla?0:r;};
    return {w,h,casilla,offx:off(v.offx),offy:off(v.offy),cuad:v.cuad!==false,...(v.propia===true?{propia:true}:{})};};
  /* Con qué se hizo el mapa de un lugar en el Generador de mapas (js/mapas/generador-mapas.js), para poder volver a generarlo: {tipo, semilla, parametros,
     casilla_m, estilo}. Solo del máster (scPub no lo publica). Los parámetros se guardan tal cual (pocos números, textos cortos y sí/no): GenMapas.parametros
     los acota al volver a generar. Sin un tipo de mapa conocido no hay nada */
  const GEN_TIPOS=['mazmorra','asentamiento','campamento'];
  const genm=v=>{
    if(!v||typeof v!=='object'||Array.isArray(v)||!GEN_TIPOS.includes(v.tipo))return null;
    const src=v.parametros&&typeof v.parametros==='object'&&!Array.isArray(v.parametros)?v.parametros:{},p={};
    for(const [k,x] of Object.entries(src).slice(0,30))if(/^[A-Za-z]{1,20}$/.test(k)&&(typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x))||(typeof x==='string'&&x.length<=20)))p[k]=x;
    const L=Number(v.casilla_m);
    return {tipo:v.tipo,semilla:str(v.semilla,80),parametros:p,casilla_m:[1.5,3,6].includes(L)?L:1.5,estilo:['ilustrado','tinta','pintado'].includes(v.estilo)?v.estilo:'esquematico'};};
  /* Las paredes, puertas, ventanas, habitaciones y luz de un mapa (js/combate/plano-core.js), en casillas de su `cuadricula`. Solo del máster (scPub no lo publica) */
  const plan=v=>{const p=window.Plano?window.Plano.norm(v):null;return p&&(window.Plano.hay(p)||p.z.length||p.dib)?p:null;};
  /* Los transportes de un grupo (carro, barco…) con su perfil para el mapa: ver TRANSPORTES en js/campana/grupos-core.js */
  const tran=v=>{const l=window.Grupos?window.Grupos.normTransportes(v):[];return l.length?l:null;};
  /* Las rutas planeadas de un grupo y la escala de un mapa: ver js/campana/viaje-core.js */
  const ruts=v=>{const l=window.Viajes?window.Viajes.normRutas(v):[];return l.length?l:null;},esca=v=>window.Viajes?window.Viajes.normEscala(v):null;
  /* Anotaciones del máster sobre un mapa de «Consultar mapa»: SOLO del máster. No van dentro de la nota del lugar (una ficha compartida viaja entera a los jugadores en «nota:<id>»),
     sino en su propio almacén local y su propia fila «anm:<id del lugar>» de la campaña, que la política de lectura de los jugadores no deja leer. Una por punto del mapa:
     {id, x, y en %, t texto de hasta 300 caracteres con saltos de línea, c color de ANOT_COLORES, s tamaño 0,7-2,5}; como mucho ANOT_MAX por mapa. Sin texto, no existe */
  const ANOT_COLORES=['amarillo','verde','azul','rosa','naranja'],ANOT_MAX=60,ANOT_TXT=300;
  const anotLugarOk=id=>typeof id==='string'&&/^[a-z0-9_-]{1,40}$/.test(id)&&!id.startsWith('pub_');   // minúsculas: es la clave de una fila de la campaña (Sincro.CLAVE); «pub_» son copias de los jugadores
  const anotNorm=v=>{const r=[],vistas=new Set(),pc=n=>Math.round(Math.min(100,Math.max(0,+n||0))*100)/100;
    for(const e of Array.isArray(v)?v:[]){
      if(r.length>=ANOT_MAX)break;if(!e||typeof e!=='object')continue;
      const t=str(e.t,ANOT_TXT).replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'');if(!t.trim())continue;
      const id=idOk(e.id)&&!vistas.has(e.id)?e.id:uid();vistas.add(id);
      r.push({id,x:pc(e.x),y:pc(e.y),t,c:ANOT_COLORES.includes(e.c)?e.c:'amarillo',s:typeof e.s==='number'&&Number.isFinite(e.s)?Math.round(Math.min(2.5,Math.max(.7,e.s))*10)/10:1});}
    return r;};
  const minu=v=>{const n=Math.round(+v);return Number.isFinite(n)?Math.min(100000,Math.max(0,n)):0;};
  const ids=v=>(Array.isArray(v)?v:[]).filter(idOk).filter((x,i,a)=>a.indexOf(x)===i).slice(0,50);
  /* propiedades de relación de una nota: [{t:«miembro de», con:nombre de otra nota o de un personaje}]; solo las ve el máster (nunca salen en lo que se publica) */
  const rels=v=>(Array.isArray(v)?v:[]).slice(0,60).map(e=>({t:str(e&&e.t,40),con:str(e&&e.con,120),...(e&&e.p===true?{p:true}:{})})).filter(e=>e.con.trim());
  /* jugadores de un grupo que están en otro sitio: [{m:id del miembro en su grupo, l:nombre del lugar}]; sin repetidos. Lo que se publica a los jugadores no lleva m sino n (el nombre) */
  const aparte=v=>{const vis=new Set();return (Array.isArray(v)?v:[]).slice(0,60).map(e=>({...(idOk(e&&e.m)?{m:e.m}:{}),l:str(e&&e.l,120).trim(),...(str(e&&e.n,60).trim()?{n:str(e.n,60).trim()}:{})}))
    .filter(e=>{const k=e.m||e.n;if(!e.l||!k||vis.has(k))return false;vis.add(k);return true;});};
  const inv=v=>(Array.isArray(v)?v:[]).slice(0,MAX.filas).map(e=>({n:str(e&&e.n,120),p:str(e&&e.p,40),c:str(e&&e.c,20)})).filter(e=>e.n);
  /* bloque de estadísticas básico de un PNJ: CA, PG, bono de iniciativa, velocidad, seis características, ataques y notas */
  const stat=v=>{v=v&&typeof v==='object'?v:{};const n=(x,a,b)=>{if(x===''||x==null)return null;const y=Math.round(+x);return Number.isFinite(y)?Math.min(b,Math.max(a,y)):null;};
    const ab=Array.isArray(v.ab)?v.ab:[];
    return {ca:n(v.ca,0,40),pg:n(v.pg,1,99999),bi:n(v.bi,-10,30),vel:str(v.vel,60),ab:[0,1,2,3,4,5].map(i=>n(ab[i],1,30)),ataques:str(v.ataques,2000),notas:str(v.notas,2000)};};
  /* clase de referencia de un PNJ: clase + nivel + características + equipo; de ahí sale su statblock */
  const refc=v=>{v=v&&typeof v==='object'?v:{};const n=(x,a,b,d)=>{if(x===''||x==null)return d;const y=Math.round(+x);return Number.isFinite(y)?Math.min(b,Math.max(a,y)):d;},car=Array.isArray(v.car)?v.car:[];
    return {c:/^[a-z]{0,20}$/.test(v.c||'')?(v.c||''):'',n:n(v.n,1,20,1),sub:str(v.sub,80),car:[0,1,2,3,4,5].map(i=>n(car[i],1,30,null)),hab:str(v.hab,400),eq:str(v.eq,600)};};
  /* la hora de una sesión («20:30») y la zona horaria en la que se puso */
  const horaOk=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:'';
  const zonaOk=v=>typeof v==='string'&&v.length<=60&&/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(v)?v:'';
  const zonaAqui=()=>{try{return zonaOk(Intl.DateTimeFormat().resolvedOptions().timeZone);}catch{return '';}};
  /* pone o quita la hora de una sesión (cambia sus campos): con la zona de este equipo */
  function ponHora(campos,v){const h=horaOk(v);if(h){campos.hora=h;campos.zona=zonaAqui();if(!campos.zona)delete campos.zona;}else{delete campos.hora;delete campos.zona;}return campos;}
  /* para leerla: «20:30», o «20:30 (hora de Canary)» si se puso en otra zona horaria */
  function horaTxt(x){const h=horaOk(x&&x.hora);if(!h)return '';const z=zonaOk(x.zona);return h+(z&&z!==zonaAqui()?' (hora de '+z.split('/').pop().replace(/_/g,' ')+')':'');}
  /* campos permitidos por tipo y cómo se limpian */
  const CAMPOS={
    sesion:{fecha:'s',hora:'l',zona:'l',estado:'e',escenas:'x',encuentros:'d',inicio:'s',fin:'s',publico:'r',resumen:'r',paso:'s',extras:'d',lectura:'r',fm:'f',fmFin:'f',auto:'s',arco:'r',objetivos:'c',pnj:'d',lugares:'d',pendientes:'c',minutos:'n',pausa:'s',pausado:'s'},   // hora (HH:MM, opcional) y zona (la del equipo donde se puso, p. ej. «Europe/Madrid»): a qué hora se juega; sin ella, los dos campos no existen. arco/objetivos/pnj/lugares/pendientes/minutos: planificador (fase 4b; pnj y lugares = ids de nota; minutos = tiempo jugado acumulado, 0-100000; no salen nunca en scPub). fm/fmFin: fecha del mundo al empezar y al terminar; auto: «combates» = sesión creada sola para guardar combates sin sesión en curso. pausa/pausado: la pausa de la sesión (marca de tiempo en ms de cuando empezó la pausa actual, vacía si no está en pausa, y ms de pausa ya acumulados al reanudar); tampoco salen en scPub
    diario:{fecha:'s',sesion:'s'},
    npc:{rol:'s',lugar:'s',actitud:'s',aspecto:'s',quiere:'s',secreto:'s',criatura:'s',equipo:'s',eventos:'c',publico:'p',stats:'t',ref:'k',inventario:'i',acompana:'b',estado:'w',vercron:'b',relaciones:'y'},   // estado: el actual (PNJ_EST o ''); vercron: «Mostrar en La Crónica»
    lugar:{clase:'s',padre:'s',pines:'m',publico:'p',conocido:'b',vermapa:'b',principal:'b',combate:'b',cuadricula:'u',generado:'z',plano:'h',escala:'1',relaciones:'y'},   // cuadricula: la del mapa táctico de este lugar (solo máster; scPub no la publica), ver cuadr(). generado: con qué se hizo su mapa en el Generador de mapas, ver genm(). plano: sus paredes, puertas y luz (la sección «Mapas»), ver plan(); también en un handout que sirve de mapa
    tienda:{dueno:'s',lugar:'s',oro:'s',descuento:'s',mision:'s',inventario:'i',publico:'p',verinv:'b',relaciones:'y'},
    mision:{estado:'e',encargo:'s',recompensa:'s',objetivos:'c',publico:'p',verobj:'b',relaciones:'y'},
    puzzle:{estado:'e',clase:'s',lugar:'s',reglas:'r',solucion:'r',fallo:'r',recompensa:'s',pistas:'c',respuesta:'s',hash:'s',jugable:'b',publico:'p',relaciones:'y'},
    handout:{doc:'s',cuadricula:'u',plano:'h'},
    nota:{relaciones:'y'},
    grupo:{grupo:'j',estado:'g',lugar:'s',destino:'s',transporte:'s',transportes:'o',inventario:'i',publico:'p',ver:'b',relaciones:'y',aparte:'a',rutas:'2'},   // rutas: viajes planeados (solo máster; scPub no las publica). aparte: jugadores del grupo que están en otro lugar (ver aparte arriba). grupo: id del grupo de la campaña (grupos-core; camp-grupos-v1) al que pertenece la nota; estado: GRP_EST o ''; ver: «Mostrar a los jugadores ubicación, estado, transporte e inventario». El texto de la nota son las notas del máster
    /* evento de la Crónica: tipo, fecha del mundo y fin opcional (rangos), texto breve para los jugadores, publicar, anunciar antes de que
       llegue, sesión (id) y escena (título) vinculadas, y notas privadas del máster (nunca salen de «nota:<id>») */
    evento:{tipo:'v',fecha:'f',fin:'f',publico:'q',pub:'b',anuncia:'b',sesion:'j',escena:'s',notas:'r'}
  };
  function norm(x){
    if(!x||typeof x!=='object'||!tipoOk(x.tipo))return null;
    const t=x.tipo,c={},src=x.campos&&typeof x.campos==='object'?x.campos:{};
    for(const [k,k2] of Object.entries(CAMPOS[t])){
      const v=src[k];
      c[k]=k2==='l'?(k==='hora'?horaOk(v):zonaOk(v)):k2==='f'?fm(v):k2==='v'?(EV_TIPOS.includes(v)?v:''):k2==='w'?(PNJ_EST.includes(v)?v:''):k2==='g'?(GRP_EST.includes(v)?v:''):k2==='q'?str(v,400):k2==='j'?(idOk(v)?v:''):k2==='y'?rels(v):k2==='a'?aparte(v):k2==='k'?refc(v):k2==='t'?stat(v):k2==='b'?!!v:k2==='n'?minu(v):k2==='m'?pines(v):k2==='u'?cuadr(v):k2==='z'?genm(v):k2==='h'?plan(v):k2==='o'?tran(v):k2==='1'?esca(v):k2==='2'?ruts(v):k2==='x'?escs(v):k2==='p'?str(v,5000):k2==='r'?str(v,MAX.texto):k2==='c'?checks(v):k2==='d'?ids(v):k2==='i'?inv(v):k2==='e'?(ESTADOS[t].includes(v)?v:ESTADOS[t][0]):str(v,MAX.campo);
    }
    for(const k of ['cuadricula','plano','transportes','escala','rutas'])if(k in c&&!c[k])delete c[k];   // sin cuadrícula, sin paredes o sin transportes, el campo no existe (las notas de siempre no cambian)
    if(t==='sesion'){if(!c.hora)c.zona='';for(const k of ['hora','zona'])if(!c[k])delete c[k];}   // sin hora, las sesiones de siempre no cambian
    if(t==='lugar'&&!c.generado)delete c.generado;   // lo mismo sin mapa generado
    if(t==='evento'&&!c.fecha)c.fin=null;   // sin inicio no hay rango
    const img=typeof x.img==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.img)&&x.img.length<=(t==='handout'?MAX.mapa:MAX.img)?x.img:null;
    const mapa=t==='lugar'&&typeof x.mapa==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.mapa)&&x.mapa.length<=MAX.mapa?x.mapa:null;
    const o={id:idOk(x.id)?x.id:uid(),tipo:t,nombre:str(x.nombre,MAX.nombre),texto:str(x.texto,MAX.texto),visibilidad:(t==='sesion'||t==='puzzle'||t==='grupo'||t==='evento')&&!String(x.id||'').startsWith('pub_')?'dm':VIS.includes(x.visibilidad)?x.visibilidad:(x.publico?'jugadores':'dm'),img,campos:c,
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
  /* nombres enlazables: al menos 3 letras, los más largos primero para que «Faro Viejo» gane a «Faro». Los grupos solo se enlazan a mano:
     el de los jugadores se llama «Jugadores» y convertiría en enlace cada vez que una sesión nombra a los jugadores */
  const nombresAuto=(items,self)=>[...new Set(items.filter(i=>i.id!==self&&enlazable(i)&&i.tipo!=='grupo'&&i.nombre&&i.nombre.trim().length>=3).map(i=>i.nombre.trim()))].sort((a,b)=>b.length-a.length);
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
      proxima=norm({tipo:'sesion',nombre:'Sesión '+(sesiones(out).length+1),campos:ponHora({estado:'planeada',fecha:pf},op.proximaHora)});out=[...out,proxima];
    }
    return {ok:true,items:out,sesion:fin,diario,proxima,minutos:Math.max(0,Math.round((ahora-(+it.campos.inicio||ahora)-pausado)/60000))};
  }
  /* minutos jugados: desde que empezó, sin contar lo que ha estado en pausa (parada, el contador no avanza) */
  const minutosDe=(it,ahora)=>it&&+it.campos.inicio?Math.max(0,Math.floor((ahora-(+it.campos.inicio)-msPausado(it,ahora))/60000)):0;
  /* Lo que una sesión menciona (con [[enlaces]] o por nombre en su plan, escenas y campos), más lo que eso enlaza un nivel: dueño de tienda, lugar de un PNJ… */
  function referenciados(items,it){
    const txt=[textos(it),...(it.campos.escenas||[]).map(e=>[e.t,e.d,e.r,e.lugar,e.pnj].filter(Boolean).join(' · '))].join('\n'),por=enlaces(txt).map(clave);
    const util=o=>!['sesion','diario','nota','grupo',...OCULTOS].includes(o.tipo)&&o.nombre;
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
  /* un lugar que los jugadores conocen: la copia publicada, una ficha compartida o una de «Solo yo» con algo publicado (descripción o mapa) */
  const lugarConocido=l=>!!l&&l.tipo==='lugar'&&(String(l.id).startsWith('pub_')||l.visibilidad!=='dm'||!!l.campos.conocido||!!String(l.campos.publico||'').trim()||!!(l.campos.vermapa&&l.mapa));
  /* chinchetas de un mapa que pueden ver los jugadores: solo las de lugares que conocen. Una que no lleva a ningún lugar se calla (se falla cerrado) */
  /* el lugar de una chincheta: por su id (o su copia pública «pub_») y, si no lo lleva o ya no existe, por el nombre */
  const lugarDePin=(items,q)=>{if(!q)return null;const ls=items.filter(o=>o.tipo==='lugar'),k=clave(q.l);
    return (q.id&&ls.find(o=>o.id===q.id||o.id==='pub_'+q.id))||(k?ls.find(o=>clave(o.nombre)===k&&lugarConocido(o))||ls.find(o=>clave(o.nombre)===k):null)||null;};
  const pinConocido=(items,q)=>lugarConocido(lugarDePin(items,q));
  const pinesConocidos=(items,it)=>(it.campos.pines||[]).filter(q=>pinConocido(items,q));
  /* el lugar que contiene a otro: el de «Dentro de» o, si no lo dice, el del mapa donde está su chincheta */
  const lugarPadre=(items,l)=>{const ls=items.filter(o=>o.tipo==='lugar'&&o.id!==l.id),k=clave(l.campos.padre);
    return k?ls.find(o=>clave(o.nombre)===k)||null:ls.find(o=>(o.campos.pines||[]).some(q=>(lugarDePin(items,q)||{}).id===l.id))||null;};
  /* para los jugadores, el más cercano de los que lo contienen que ellos conozcan (los que no, ni se nombran) */
  const lugarPadreConocido=(items,l)=>{const vis=new Set([l.id]);for(let p=lugarPadre(items,l);p&&!vis.has(p.id);p=lugarPadre(items,p)){if(lugarConocido(p))return p;vis.add(p.id);}return null;};
  /* un texto de lugar (el de una escena, la ubicación del grupo) tal como puede verlo un jugador: si es, o nombra, un lugar que no conoce,
     «Lugar desconocido». Un texto libre que no nombra ninguna nota se queda como está */
  const LUGAR_X='Lugar desconocido';
  const lugaresOcultos=(items,texto)=>{const t=String(texto||'').trim(),k=clave(t);if(!k)return [];   // las notas por las que ese texto no se enseña
    const ls=items.filter(o=>o.tipo==='lugar'),ig=ls.filter(o=>clave(o.nombre)===k);
    return ig.length?(ig.some(lugarConocido)?[]:ig):ls.filter(o=>!lugarConocido(o)&&menciona(t,o.nombre));};
  const lugarPublico=(items,texto)=>lugaresOcultos(items,texto).length?LUGAR_X:String(texto||'').trim();
  /* El viaje del grupo, en datos (Consultar mapa, «Cronología»). Puro: no lee notas ni sabe quién mira; quien llama le da solo lo que esa persona puede ver.
     ses: [{id, nombre, fecha, fm, fmFin, ini, num, escenas:[{t, lugar}]}]  (id sin «pub_»; escenas: las hechas que puede ver, en orden; num: cuenta como capítulo de La Crónica)
     o.lugar(texto) → {id} un lugar | {oculto:true} uno que no se nombra («Lugar desconocido») | null no es un lugar (esa escena no cuenta)
     o.hoy: id del lugar donde consta el grupo ('' si no se sabe)
     → {ses:[{id, n, nombre, fecha, fm, fmFin, paradas:[{lugar, oculto, esc:[títulos]}]}], hoy:{lugar, nuevo}|null}
     Orden como La Crónica: fecha (sin fecha, al final), inicio, id. n = su número en La Crónica (0 si no cuenta). Seguidas en el mismo lugar son una parada (las ocultas, entre sí,
     también). Solo salen las sesiones con alguna parada. Una parada oculta no lleva lugar ni títulos de escena. hoy.nuevo es false si el grupo sigue donde acabó la última parada */
  const viaje=(ses,o)=>{
    o=o||{};const lg=typeof o.lugar==='function'?o.lugar:()=>null,out=[];let n=0;
    const ord=(Array.isArray(ses)?ses:[]).filter(s=>s&&s.id).slice().sort((a,b)=>String(a.fecha||'9999').localeCompare(String(b.fecha||'9999'))||(+a.ini||0)-(+b.ini||0)||String(a.id).localeCompare(String(b.id)));
    for(const s of ord){
      const k=s.num?++n:0,ps=[];
      for(const e of Array.isArray(s.escenas)?s.escenas:[]){
        const r=lg(e.lugar);if(!r||(!r.id&&!r.oculto))continue;
        const oc=!!r.oculto,l=oc?'':String(r.id),u=ps[ps.length-1];
        if(u&&u.oculto===oc&&u.lugar===l){if(!oc&&e.t&&!u.esc.includes(e.t))u.esc.push(e.t);continue;}
        ps.push({lugar:l,oculto:oc,esc:!oc&&e.t?[e.t]:[]});
      }
      if(ps.length)out.push({id:s.id,n:k,nombre:String(s.nombre||''),fecha:String(s.fecha||''),fm:s.fm||null,fmFin:s.fmFin||null,paradas:ps});
    }
    const u=out.length?out[out.length-1].paradas[out[out.length-1].paradas.length-1]:null,h=o.hoy?String(o.hoy):'';
    return {ses:out,hoy:h?{lugar:h,nuevo:!(u&&!u.oculto&&u.lugar===h)}:null};
  };
  const encsDe=it=>{const l=[...(it.campos.encuentros||[])];for(const e of it.campos.escenas||[])for(const id of e.enc||[])if(!l.includes(id))l.push(id);return l;};
  return {horaOk,zonaAqui,ponHora,horaTxt,PIN_ICONOS,PIN_COLORES,pinA,ANOT_COLORES,ANOT_MAX,ANOT_TXT,anotLugarOk,anotNorm,lugaresDentro,ruta,lugarConocido,lugarDePin,lugarPadre,lugarPadreConocido,lugarPublico,lugaresOcultos,LUGAR_X,viaje,pinConocido,pinesConocidos,encsDe,referenciados,calendario,sesionDeHoy,estadisticas,fechaDe,activa,enPausa,msPausado,iniciarSesion,nuevaSesion,pausarSesion,reanudarSesion,finalizarSesion,minutosDe,VIS,TIPOS,OCULTOS,EV_TIPOS,PNJ_EST,GRP_EST,SING,ESTADOS,CAMPOS,norm,nuevo,cargar,guardar,porNombre,enlaces,retroenlaces,md,buscar,href,uid,menciona};
})();
