/* Las PANTALLAS de un dispositivo (móvil, iPad…): qué enseña cada una. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Una pantalla es {id, n (nombre), t, bl?, pl?}:
   - t:'ventana', lo que hay en la ventana de mesa de ese dispositivo · t:'escena', una escena guardada (pl: su id) · t:'bloques', hasta 12 bloques (bl) de los de BLOQUES.
   Un bloque es {id, t, …ajustes, w?} (w:2, a todo el ancho en una pantalla grande). «jug»: también vale para los jugadores (modo «ver»), con su versión segura; los demás son solo del
   máster y paraModo los quita. Las operaciones devuelven siempre una lista nueva. */
const MAX_PANT=10,MAX_BL=12,MAX_NIDS=12,MAX_NOM=24,MAX_TX=1000;
const GRUPOS=[['controles','Controles'],['informacion','Información'],['campana','Campaña']];
/* partes: lo que necesita recibir (js/solo-app/mandos.js); ver: lo mismo para los jugadores. «escena» lleva la lista de ventanas, para elegir a cuál se envía una imagen */
const BLOQUES={
  turno:{n:'Turno',d:'De quién es el turno y quién va después, con los botones de anterior, siguiente y deshacer.',g:'controles',partes:['combate','cat']},
  orden:{n:'Orden de turnos',d:'La lista del combate. Tú ves y cambias la vida; los jugadores solo ven los nombres y a quién le toca.',g:'informacion',jug:true,partes:['combate','cat'],ver:['ordenj']},
  ficha:{n:'Ficha',d:'La ficha de quien tiene el turno, o de quien elijas.',g:'informacion',partes:['ficha','combate','cat']},
  grupo:{n:'Vida y recursos del grupo',d:'Los personajes con su vida, sus espacios de conjuro y sus recursos. Tú puedes cambiarlos.',g:'informacion',jug:true,partes:['grupo'],ver:['grupo']},
  cuentas:{n:'Cuentas atrás',d:'Las cuentas atrás de la mesa. Tú las pones en marcha y las paras.',g:'controles',jug:true,partes:['cuentas'],ver:['cuentas']},
  dados:{n:'Dados',d:'Tirar en la bandeja de la app y ver las últimas tiradas. Los jugadores solo ven las tiradas públicas.',g:'controles',jug:true,partes:['dados'],ver:['dados']},
  sonido:{n:'Sonido',d:'Ambientes, volumen de cada uno, volumen general y silencio.',g:'controles',partes:['sonido']},
  mesa:{n:'Mandos de la mesa',d:'Telón, limpiar la ventana, sus elementos y tus escenas guardadas.',g:'controles',partes:['escena']},
  nota:{n:'Una nota o un documento',d:'Siempre el mismo texto de la campaña, a la vista.',g:'campana',jug:true,partes:['notas'],ver:['notas']},
  notas:{n:'Buscador de notas',d:'Busca y lee cualquier nota de la campaña.',g:'campana',partes:['notas','escena']},
  arte:{n:'Imágenes elegidas',d:'Las imágenes que elijas: PNJ, lugares, objetos, galería…',g:'campana',jug:true,partes:['arte','escena'],ver:['arte']},
  galeria:{n:'Buscador de imágenes',d:'Todo el arte de la campaña, para enviarlo a una ventana.',g:'campana',partes:['arte','escena']},
  texto:{n:'Texto libre',d:'Lo que escribas: un recordatorio, las reglas de la casa, un aviso…',g:'informacion',jug:true,partes:[],ver:[]},
};
const TIPOS=['bloques','escena','ventana'];
const ID=/^[\w-]{1,40}$/;
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,n):'';
const idNuevo=usados=>{let id;do id='p'+Math.random().toString(36).slice(2,9);while(usados&&usados.has(id));return id;};
const hay=t=>typeof t==='string'&&Object.hasOwn(BLOQUES,t);

function normBloque(b,usados=new Set()){
  if(!b||typeof b!=='object'||!hay(b.t))return null;
  const o={id:typeof b.id==='string'&&ID.test(b.id)&&!usados.has(b.id)?b.id:idNuevo(usados),t:b.t};usados.add(o.id);
  if(b.w===2)o.w=2;
  if(b.t==='grupo')for(const k of ['pg','esp','rec','ca'])o[k]=b[k]!==false;
  if(b.t==='nota')o.nid=typeof b.nid==='string'&&ID.test(b.nid)?b.nid:'';
  if(b.t==='arte')o.nids=[...new Set((Array.isArray(b.nids)?b.nids:[]).filter(x=>typeof x==='string'&&ID.test(x)))].slice(0,MAX_NIDS);
  if(b.t==='texto')o.tx=typeof b.tx==='string'?b.tx.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').slice(0,MAX_TX):'';
  return o;
}
function normPantalla(p,usados=new Set()){
  if(!p||typeof p!=='object'||!TIPOS.includes(p.t))return null;
  const o={id:typeof p.id==='string'&&ID.test(p.id)&&!usados.has(p.id)?p.id:idNuevo(usados),n:txt(p.n,MAX_NOM),t:p.t};usados.add(o.id);
  if(p.t==='escena')o.pl=typeof p.pl==='string'&&ID.test(p.pl)?p.pl:'';
  if(p.t==='bloques'){const u=new Set();o.bl=(Array.isArray(p.bl)?p.bl:[]).map(b=>normBloque(b,u)).filter(Boolean).slice(0,MAX_BL);}
  return o;
}
/* lo guardado, saneado; sin nada que valga (un dispositivo de antes de las pantallas), las de serie de su modo */
function norm(l,modo){
  const u=new Set(),r=(Array.isArray(l)?l:[]).map(p=>normPantalla(p,u)).filter(Boolean).slice(0,MAX_PANT);
  return r.length?r:serie(modo);
}

/* las que se ofrecen hechas; «serie»: con las que nace un dispositivo de ese modo, siempre con los mismos id (paraModo puede devolverlas una y otra vez y no deben parecer un cambio) */
const B=(...ts)=>ts.map(t=>({id:'b-'+t,t}));
const PLANTILLAS=[
  {k:'combate',n:'Combate',d:'Turno, orden y ficha',modo:'master',serie:true,p:{t:'bloques',bl:B('turno','orden','ficha')}},
  {k:'grupo',n:'Grupo',d:'Vida y recursos de los personajes',modo:'master',serie:true,p:{t:'bloques',bl:B('grupo')}},
  {k:'ventana',n:'Ventana',d:'Lo que enseña esta ventana, y sus mandos',modo:'master',serie:true,p:{t:'ventana'}},
  {k:'notas',n:'Notas',d:'Buscar y leer las notas de la campaña',modo:'master',serie:true,p:{t:'bloques',bl:B('notas')}},
  {k:'arte',n:'Arte',d:'Buscar imágenes y enviarlas a la mesa',modo:'master',serie:true,p:{t:'bloques',bl:B('galeria')}},
  {k:'dados',n:'Dados',d:'Tirar en la bandeja y ver las últimas tiradas',modo:'master',serie:true,p:{t:'bloques',bl:B('dados')}},
  {k:'sonido',n:'Sonido',d:'Ambientes y volumen',modo:'master',serie:true,p:{t:'bloques',bl:B('sonido')}},
  {k:'mesa-v',n:'Mesa',d:'Lo que envíes a esta ventana',modo:'ver',serie:true,p:{t:'ventana'}},
  {k:'orden-v',n:'Turnos',d:'A quién le toca y quién va después',modo:'ver',p:{t:'bloques',bl:B('orden')}},
  {k:'grupo-v',n:'Grupo',d:'Vida y recursos de los personajes',modo:'ver',p:{t:'bloques',bl:B('grupo')}},
  {k:'dados-v',n:'Tiradas',d:'Las últimas tiradas públicas',modo:'ver',p:{t:'bloques',bl:B('dados')}},
];
const nombreModo=modo=>modo==='ver'?'ver':'master';
const plantillas=modo=>PLANTILLAS.filter(x=>x.modo===nombreModo(modo));
const dePlantilla=k=>{const x=PLANTILLAS.find(y=>y.k===k);return x?normPantalla({...x.p,n:x.n}):null;};
function serie(modo){const u=new Set();return plantillas(modo).filter(x=>x.serie).map(x=>normPantalla({...x.p,id:x.k,n:x.n},u));}
const sinId=l=>JSON.stringify(l,(k,v)=>k==='id'?undefined:v);
const esSerie=(l,modo)=>sinId(l)===sinId(serie(modo));
/* cambia para quién es el dispositivo: si nadie ha tocado las pantallas, pasa a las de serie del modo nuevo; si no, se respetan */
const cambiaModo=(l,antes,ahora)=>nombreModo(antes)!==nombreModo(ahora)&&esSerie(l,antes)?serie(ahora):l;

const valeBloque=(t,modo)=>hay(t)&&(nombreModo(modo)==='master'||!!BLOQUES[t].jug);
/* Las pantallas tal como las recibe un dispositivo de ese modo. Fuera lo que no le toca, lo que está por elegir (una nota o unas imágenes sin poner) y las pantallas que se quedan sin nada.
   nota(nid), arte(nid) y escena(pl) dicen si eso se puede enseñar. Si no queda ninguna, la de serie: un dispositivo nunca se queda en blanco */
function paraModo(l,modo,{nota=()=>true,arte=()=>true,escena=()=>true}={}){
  const r=[];
  for(const p of l){
    if(p.t==='escena'){if(p.pl&&escena(p.pl))r.push(p);continue;}
    if(p.t!=='bloques'){r.push(p);continue;}
    const bl=p.bl.filter(b=>valeBloque(b.t,modo)).map(b=>b.t==='arte'?{...b,nids:b.nids.filter(arte)}:b).filter(b=>b.t==='nota'?b.nid&&nota(b.nid):b.t==='arte'?b.nids.length:b.t==='texto'?b.tx.trim():true);
    if(bl.length)r.push({...p,bl});
  }
  return r.length?r:serie(modo);
}
/* qué partes del estado necesita una pantalla. «mesa»: lo que enseña el marco (mesa, ini, cu, telon, grp y dado) */
function partesDe(p,modo){
  const ver=nombreModo(modo)==='ver';
  if(p.t==='ventana')return ver?['mesa']:['escena','mesa'];
  if(p.t==='escena')return ['mesa'];
  return [...new Set((p.bl||[]).filter(b=>valeBloque(b.t,modo)).flatMap(b=>ver?BLOQUES[b.t].ver:BLOQUES[b.t].partes))];
}

/* ---------- operaciones del editor: valen para la lista de pantallas y para los bloques de una ---------- */
const ids=l=>new Set(l.map(x=>x.id));
const nuevaPantalla=o=>normPantalla({n:'',...o});
const nuevoBloque=(t,o={})=>normBloque({...o,t});
/* añade x al final (o detrás de «tras»); con la lista llena, la misma lista */
function anade(l,x,max,tras){
  if(!x||l.length>=max)return l;
  const o=ids(l).has(x.id)?{...x,id:idNuevo(ids(l))}:x,i=tras?l.findIndex(y=>y.id===tras):-1,r=[...l];
  r.splice(i<0?r.length:i+1,0,o);return r;
}
const quita=(l,id)=>l.filter(x=>x.id!==id);
function mueve(l,id,d){
  const i=l.findIndex(x=>x.id===id),j=i+(d<0?-1:1);if(i<0||j<0||j>=l.length)return l;
  const r=[...l];[r[i],r[j]]=[r[j],r[i]];return r;
}
const duplica=(l,id,max)=>{const x=l.find(y=>y.id===id);return x?anade(l,{...JSON.parse(JSON.stringify(x)),id:idNuevo(ids(l))},max,id):l;};
const cambia=(l,id,o)=>l.map(x=>x.id===id?{...x,...o,id:x.id,t:x.t}:x);

export {MAX_PANT,MAX_BL,MAX_NIDS,MAX_NOM,MAX_TX,GRUPOS,BLOQUES,norm,serie,plantillas,dePlantilla,esSerie,cambiaModo,valeBloque,paraModo,partesDe,nuevaPantalla,nuevoBloque,anade,quita,mueve,duplica,cambia};
