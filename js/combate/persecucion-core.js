
window.Persecucion=(()=>{
/* Persecuciones (reglas de «Chases» del DMG 2024). Puro: no toca el DOM, no usa el `state` global y NUNCA tira dados: toda tirada se hace en la bandeja
   de dados de la interfaz. El módulo devuelve «necesita tirada» (pendientes con qué, CD, ventaja) y recibe el resultado con resolver(). Muta el
   estado que se le pasa (como MapasTacticos; deshacer es el commit de la app) y devuelve {ok,registro,necesitaTirada,aviso|error}. Sin Math.random.

   Unidades: la distancia y el avance se cuentan en CASILLAS (1 casilla = 1,5 m = 5 pies). La velocidad de un participante va en METROS (como la
   hoja y las plantillas; 9 m = 30 pies = 6 casillas); velocidadDe() acepta también «30 ft.», «30 pies», «9 m», «6 casillas». El cansancio quita 1 casilla
   (1,5 m) de velocidad por nivel, igual que ficha-core, y −2 por nivel a las tiradas de d20 (la interfaz lo resta; el pendiente lo trae en `bono`).

   Reglas implementadas (con palabras propias; el libro no se copia): hace falta al menos una presa y un perseguidor; cada participante entra en el
   orden de iniciativa y en su turno se mueve (y puede esprintar); el líder es el perseguidor más cercano a la presa; cada criatura puede esprintar
   3 + mod. de CON veces (mínimo 1) gratis y cada Dash extra pide una salvación de CON CD 10 al final de su turno, o gana 1 nivel de cansancio; con 5
   niveles se retira. Tras el último turno de la ronda (cuenta 0) cada presa hace Sigilo (Destreza) contra la mayor Percepción pasiva de los
   perseguidores: si nunca está fuera de la vista del líder falla sin tirar; ventaja o desventaja por el entorno (muchos o pocos escondites, mucha o
   poca gente) y por lo que decida el máster; escapa solo si el total SUPERA la pasiva. Al terminar su turno cada participante tira 1d12 (el dado de
   la tabla) y la complicación, si la hay, afecta al SIGUIENTE participante en iniciativa. Termina cuando todas las presas escapan o son alcanzadas, o
   cuando un bando lo deja. Reglas propias de la app (el libro no las da): alcance de captura en casillas, escape opcional por distancia.

   Captura (decisión del máster): una presa queda «alcanzada» cuando el líder (el perseguidor más cercano) está a config.distCaptura casillas o menos
   (por defecto 1 casilla = 5 pies = adyacente). Alcanzar NO termina la persecución: la fase pasa a 'alcanzada' (en espera del máster; `previa` recuerda
   desde dónde) y mover/terminarTurno se niegan hasta que el máster decida. Salidas: terminar(s,{motivo:'captura',destino:'combate'}) (la persecución solo
   acaba por una acción explícita en este caso), o seguir quitando la marca (quitar al perseguidor, corregir la posición, ajustar distCaptura/capturaAuto).
   Con capturaAuto activa la marca se recalcula sola; con capturaAuto en false solo se pone y se quita a mano (corregir {alcanzada}).
   Escape por distancia (opcional): config.distEscape casillas (por defecto null = desactivado, el libro no lo da); si la presa lo supera, escapa.
   Las presas empiezan «a la vista» (enVista:true) salvo que se diga lo contrario: a la vista el Sigilo de la cuenta 0 falla sin tirar.

   Modo manual (dados físicos): todo se puede introducir a mano. mover pide el avance; los Dash por encima de 3 + CON piden su salvación de CON CD 10 en los
   dos modos; resolver() acepta el resultado como {total}, como {d20[,mod]} (total = d20 + mod; sin mod, el bono del pendiente), como {exito:true|false} (salvaciones
   y Sigilo) y, para la complicación, como {total} o {dado} (el valor del dado de la tabla).

   Estado (JSON puro): {v,fase:'preparada'|'turnos'|'cuenta0'|'alcanzada'|'terminada',previa:null|'turnos'|'cuenta0',modo:'auto'|'manual',ronda,turno,orden:[ids],cerrado,seq,
   config:{distCaptura,capturaAuto,distEscape,tabla,complicaciones},entorno:{escondites:'muchos'|'normal'|'pocos',gente:'multitud'|'normal'|'vacia'},
   participantes:[{id,nombre,rol:'presa'|'perseguidor',origen:{tipo,id,fid},vel,con,pasiva,sigilo,ib,init,pos,dashes,dashesTurno,saveCon,agot,fuera,enVista,ext,
   penMov,velFactor,movido,alcanzada}],pendientes:[…],registro:[{r,t}],resultado:null|{motivo,texto,ronda,destino:'combate'|'ninguno',alcanzadas:[ids]}}. `pos` es
   la posición en la pista (casillas, mayor = más adelante); la distancia entre una presa y el líder es presa.pos − líder.pos. Los nombres antiguos de config
   (captura, escapeDist) se siguen aceptando. Tablas de complicaciones: datos inyectables (setTablas/normTablas), no van en el módulo. */
const VERSION=1;
const ROLES=['presa','perseguidor'],MODOS=['auto','manual'],FASES=['preparada','turnos','cuenta0','alcanzada','terminada'],DESTINOS=['combate','ninguno'];
// fases con la persecución en marcha (la pausa 'alcanzada' cuenta como en marcha)
const EN_MARCHA=['turnos','cuenta0','alcanzada'];
// por defecto: captura a 1 casilla (adyacente); sin escape por distancia; quien se suma a mitad entra en la casilla 0 (junto a la salida)
const DIST_CAPTURA=1,DIST_ESCAPE=null,POS_ENTRADA=0;
const FUERA=['capturado','escapo','agotado','abandono'],MOTIVOS=['dash','complicacion','efecto','sigilo'];
const ESCONDITES=['muchos','normal','pocos'],GENTE=['multitud','normal','vacia'];
const ABS=['FUE','DES','CON','INT','SAB','CAR'],EN_AB={STR:'FUE',DEX:'DES',CON:'CON',INT:'INT',WIS:'SAB',CHA:'CAR'};
const MAX_P=40,MAX_REG=300,MAX_AGOT=5,CD_DASH=10,DASH_BASE=3,DASH_TURNO=4,M_CAS=1.5,FT_M=0.3;

const int=(v,a,b,d=0)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const idOk=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x);
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const nulo=v=>v==null||v==='';
// entero dentro de [a,b] o null: lo fuera de rango o no numérico NO se recorta (para entradas de acciones y de tablas)
const rg=(v,a,b)=>{if(nulo(v)||typeof v==='boolean')return null;const n=Number(v);return Number.isInteger(n)&&n>=a&&n<=b?n:null;};
const clon=x=>JSON.parse(JSON.stringify(x));
const modDe=v=>Math.floor((int(v,1,30,10)-10)/2);
const ab=x=>{const k=String(x||'').trim().toUpperCase();return ABS.includes(k)?k:EN_AB[k]||null;};

/* ---------- unidades ---------- */
const casillas=m=>Math.max(0,Math.floor(Number(m)/M_CAS+1e-9)||0);
const aMetros=c=>Math.round(c*M_CAS*10)/10;
/* velocidad en metros (a pasos de 0,5) desde un número (metros) o un texto: «9 m», «30 ft.», «30 pies», «6 casillas», «9 m, trepar 9 m» (la primera, la de andar); null si no se entiende */
function velocidadDe(v){
  if(typeof v==='number')return Number.isFinite(v)&&v>=0?Math.round(v*2)/2:null;
  const m=/(\d+(?:\.\d+)?)\s*([a-zñ]+)?/.exec(String(v==null?'':v).toLowerCase().replace(/(\d),(\d)/g,'$1.$2'));
  if(!m)return null;
  const n=parseFloat(m[1]),u=m[2]||'m';
  const f=/^(ft|pies?|feet|foot)$/.test(u)?FT_M:/^(cas|casillas?|squares?)$/.test(u)?M_CAS:1;
  return Math.round(n*f*2)/2;
}

/* ---------- tablas de complicaciones (datos inyectables) ----------
   Tabla: {id,nombre,dado,entradas:[{desde,hasta,texto,ninguna,tirada,enFallo,enExito,efecto}]}. Se pueden pasar como array, como {tablas:[…]} o como
   objeto {id: tabla}; el rango de una entrada puede ir como desde/hasta, como `rango:[a,b]` o como texto «7-12» / «7–12» / «4».
   tirada (la que pide la entrada al afectado): {tipo:'salvacion'|'prueba',caracteristicas:['DES',…] (a elegir),habilidad,cd}. Efecto (opcional, solo lo que
   el módulo sabe modelar; el resto va como texto al registro): {costeCas (casillas de movimiento que pierde), costeVel (fracción de su velocidad que
   pierde, 0-1), velFactor (su velocidad queda a esa fracción ese turno), condicion, danio, texto}. enFallo/enExito se aplican según la tirada;
   `efecto` se aplica sin tirada. */
function normEfecto(e){
  if(!obj(e))return null;
  const r={},c=int(e.costeCas,0,99,0),v=Number(e.costeVel),f=e.velFactor==null||e.velFactor===''?NaN:Number(e.velFactor);
  if(c)r.costeCas=c;
  if(v>0&&v<=1)r.costeVel=Math.round(v*100)/100;
  if(f>=0&&f<1)r.velFactor=Math.round(f*100)/100;
  const cd=txt(e.condicion,40),da=txt(e.danio,60),te=txt(e.texto,400);
  if(cd)r.condicion=cd;if(da)r.danio=da;if(te)r.texto=te;
  return Object.keys(r).length?r:null;
}
function normTirada(t){
  if(!obj(t))return null;
  const tipo=t.tipo==='prueba'?'prueba':t.tipo==='salvacion'||t.tipo==='salvación'?'salvacion':null;
  if(!tipo)return null;
  const cs=[...new Set((Array.isArray(t.caracteristicas)?t.caracteristicas:[t.caracteristica]).map(ab).filter(Boolean))],hab=txt(t.habilidad,30);
  if(!cs.length&&!hab)return null;
  return {tipo,caracteristicas:cs,habilidad:hab||null,cd:int(t.cd,1,40,10)};
}
function rangoDe(x){
  let d=x.desde,h=x.hasta;
  if(Array.isArray(x.rango)){d=x.rango[0];h=x.rango[1]!=null?x.rango[1]:x.rango[0];}
  else if(typeof x.rango==='string'||typeof x.rango==='number'){
    const m=/^\s*(\d+)\s*(?:[-\u2010-\u2015]\s*(\d+))?\s*$/.exec(String(x.rango));
    if(m){d=m[1];h=m[2]!=null?m[2]:m[1];}}
  return [d,h==null?d:h];
}
function normEntrada(x,dado){
  if(!obj(x))return null;
  const [d,h]=rangoDe(x);
  if(nulo(d)||nulo(h))return null;
  const desde=rg(d,1,dado),hasta=rg(h,1,dado);
  if(desde==null||hasta==null||hasta<desde)return null;
  return {desde,hasta,texto:txt(x.texto,600),ninguna:!!x.ninguna,tirada:normTirada(x.tirada),enFallo:normEfecto(x.enFallo),enExito:normEfecto(x.enExito),efecto:normEfecto(x.efecto)};
}
function normTabla(t,idDef){
  if(!obj(t))return null;
  const id=idOk(t.id)?t.id:idOk(idDef)?idDef:null;
  if(!id)return null;
  const dado=int(t.dado,2,100,12),entradas=(Array.isArray(t.entradas)?t.entradas:[]).map(e=>normEntrada(e,dado)).filter(Boolean).sort((a,b)=>a.desde-b.desde||a.hasta-b.hasta).slice(0,60);
  return {id,nombre:txt(t.nombre,80)||id,dado,entradas};
}
function normTablas(x){
  const l=Array.isArray(x)?x:obj(x)&&Array.isArray(x.tablas)?x.tablas:obj(x)?Object.entries(x).map(([k,v])=>obj(v)?{id:k,...v}:null):[];
  const vistos=new Set(),r=[];
  for(const t of l){const n=normTabla(t,obj(t)?t.id:null);if(n&&!vistos.has(n.id)){vistos.add(n.id);r.push(n);}}
  return r;
}
// huecos, solapes y entradas fuera del dado de una tabla ya normalizada (lista de problemas; no corrige)
function verificarTabla(t){
  const p=[];
  if(!obj(t)||!Array.isArray(t.entradas))return ['tabla no válida'];
  if(!t.entradas.length)p.push(`${t.id}: sin entradas`);
  let sig=1;
  for(const e of t.entradas){
    if(e.desde<sig)p.push(`${t.id}: el rango ${e.desde}-${e.hasta} se solapa`);
    else if(e.desde>sig)p.push(`${t.id}: faltan los resultados ${sig}-${e.desde-1}`);
    sig=Math.max(sig,e.hasta+1);
    if(!e.texto&&!e.ninguna)p.push(`${t.id}: la entrada ${e.desde}-${e.hasta} no tiene texto`);}
  if(t.entradas.length&&sig<=t.dado)p.push(`${t.id}: faltan los resultados ${sig}-${t.dado}`);
  return p;
}
/* Tabla de complicaciones a partir del TEXTO de una tabla de dados (la del usuario, en un módulo importado o en 🎲 Tablas: una fila por resultado). `filas`: [texto]
   (el resultado es la posición, 1…n) o [[rango,texto]] («7–12», «4»). Reconoce «no surgen/hay complicaciones», la tirada («tirada de salvación de Fuerza, Destreza o Carisma
   (a tu elección) con CD 10») y, en el fallo, terreno difícil (3 m = 2 casillas), derribado, cegado (velocidad a la mitad) y daño; lo demás queda como texto para el máster.
   Devuelve una tabla ya normalizada (lista para setTablas) o null si no sirve. No lleva ningún texto del libro: solo lee el que se le da. */
const AB_ES={fuerza:'FUE',destreza:'DES',constitucion:'CON',inteligencia:'INT',sabiduria:'SAB',carisma:'CAR'};
const plano=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/([a-z])-\s+([a-z])/g,'$1$2');   // sin acentos ni guiones de fin de línea («sal- vación»)
function tiradaDeTexto(texto){
  const t=plano(texto),m=/salvacion de ([a-z0-9, ]+?)(?:\s*\(a tu eleccion\))?\s+(?:con\s+)?cd\s*(\d+)/.exec(t);
  if(!m)return null;
  const cs=Object.keys(AB_ES).filter(k=>m[1].includes(k)).map(k=>AB_ES[k]);
  return cs.length?{tipo:'salvacion',caracteristicas:cs,cd:Math.min(40,Math.max(1,+m[2]))}:null;
}
function efectoDeTexto(texto){
  const o=String(texto==null?'':texto).replace(/\b[Il]d\s?(\d+)/g,'1d$1'),t=plano(o),e={};
  const td=/(\d+(?:[.,]\d+)?)\s*m de terreno dificil/.exec(t);
  if(td)e.costeCas=Math.max(1,Math.round(parseFloat(td[1].replace(',','.'))/M_CAS));
  if(/derribado/.test(t))e.condicion='derribado';
  else if(/cegado/.test(t)){e.condicion='cegado';if(/velocidad se reduce a la mitad/.test(t))e.velFactor=0.5;}
  const da=/(\d+d\d+)(?:\s*[+-]\s*\d+)?\s+de dano\s+([a-z]+)/.exec(t);
  if(da)e.danio=`${da[1]} ${da[2]}`;
  return Object.keys(e).length?e:null;
}
function tablaDeFilas(filas,{id,nombre,dado}={}){
  if(!Array.isArray(filas)||!filas.length)return null;
  const n=filas.length,d=dado!=null?dado:n>=2&&n<=100?n:12,pares=filas.map((f,i)=>Array.isArray(f)?[f[0],f[1]]:[String(i+1),f]);
  const ent=[];
  for(const [rg0,tx0] of pares){
    const texto=txt(tx0,600);if(!texto)continue;
    const ninguna=/\b(?:no (?:surgen?|hay|se produce[n]?) (?:ninguna )?|sin )complicacion/.test(plano(texto))||/^ninguna\b/.test(plano(texto));
    const e={rango:rg0,texto,ninguna};
    if(!ninguna){const t=tiradaDeTexto(texto),f=efectoDeTexto(texto);
      if(t){e.tirada=t;if(f)e.enFallo=f;}else if(f&&f.costeCas)e.efecto=f;}
    ent.push(e);}
  // las entradas «ninguna» seguidas se juntan en un solo rango
  const juntas=[];
  for(const e of ent){const u=juntas[juntas.length-1];
    if(u&&u.ninguna&&e.ninguna){const [,h]=rangoDe(e),[d0]=rangoDe(u);u.rango=[d0,h];}else juntas.push(e);}
  const t=normTabla({id,nombre,dado:d,entradas:juntas},'t-'+plano(nombre).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,34));
  return t&&t.entradas.length?t:null;
}
let TABLAS=new Map();
/* Carga las tablas (sustituye a las que hubiera; con {anadir:true} se suman). Devuelve {ok,n,ids,problemas} con los problemas de cobertura (se cargan igualmente). */
function setTablas(x,{anadir=false}={}){
  const l=normTablas(x),m=anadir?new Map(TABLAS):new Map();
  for(const t of l)m.set(t.id,t);
  TABLAS=m;
  return {ok:true,n:l.length,ids:l.map(t=>t.id),problemas:l.flatMap(verificarTabla)};
}
const tablas=()=>[...TABLAS.values()].map(t=>({id:t.id,nombre:t.nombre,dado:t.dado,n:t.entradas.length}));
const tabla=id=>TABLAS.has(id)?clon(TABLAS.get(id)):null;
const entradaDe=(t,n)=>t.entradas.find(e=>n>=e.desde&&n<=e.hasta)||null;

/* ---------- participantes y estado ---------- */
function normP(x,usados){
  if(!obj(x)||!idOk(x.id)||usados.has(x.id))return null;
  usados.add(x.id);
  const o=obj(x.origen)?x.origen:{},vel=velocidadDe(x.vel),f=x.velFactor==null||x.velFactor===''?1:Number(x.velFactor);
  const p={id:x.id,nombre:txt(x.nombre,60)||'Participante',rol:ROLES.includes(x.rol)?x.rol:'perseguidor',
    origen:{tipo:o.tipo==='criatura'||o.tipo==='personaje'?o.tipo:null,id:idOk(o.id)?o.id:null,fid:idOk(o.fid)?o.fid:null},
    vel:vel==null?9:Math.min(300,vel),con:int(x.con,-5,10,0),pasiva:int(x.pasiva,0,60,10),sigilo:int(x.sigilo,-10,30,0),ib:int(x.ib,-20,40,0),
    init:nulo(x.init)?null:int(x.init,-30,99,null),pos:int(x.pos,-9999,9999,0),dashes:int(x.dashes,0,99,0),dashesTurno:int(x.dashesTurno,0,DASH_TURNO,0),
    saveCon:int(x.saveCon,0,DASH_TURNO,0),agot:int(x.agot,0,MAX_AGOT,0),fuera:FUERA.includes(x.fuera)?x.fuera:null,enVista:x.enVista!==false,
    ext:x.ext==='ventaja'||x.ext==='desventaja'?x.ext:null,penMov:int(x.penMov,0,999,0),velFactor:f>=0&&f<=1?Math.round(f*100)/100:1,movido:!!x.movido,alcanzada:!!x.alcanzada};
  if(p.agot>=MAX_AGOT&&!p.fuera)p.fuera='agotado';
  return p;
}
function normPend(x,ids){
  if(!obj(x)||!idOk(x.id)||!MOTIVOS.includes(x.motivo))return null;
  const para=idOk(x.para)&&ids.has(x.para)?x.para:null;
  if(!para)return null;
  return {id:x.id,motivo:x.motivo,tipo:['salvacion','prueba','dado'].includes(x.tipo)?x.tipo:'dado',para,de:idOk(x.de)&&ids.has(x.de)?x.de:null,texto:txt(x.texto,700),
    caracteristicas:[...new Set((Array.isArray(x.caracteristicas)?x.caracteristicas:[]).map(ab).filter(Boolean))],habilidad:txt(x.habilidad,30)||null,
    cd:nulo(x.cd)?null:int(x.cd,1,99,null),dado:nulo(x.dado)?null:int(x.dado,2,100,null),bono:int(x.bono,-40,60,0),
    ventaja:x.ventaja==='ventaja'||x.ventaja==='desventaja'?x.ventaja:null,superar:nulo(x.superar)?null:int(x.superar,0,99,null),
    tabla:idOk(x.tabla)?x.tabla:null,enFallo:normEfecto(x.enFallo),enExito:normEfecto(x.enExito),efecto:normEfecto(x.efecto)};
}
const cmpIni=(a,b)=>(b.init-a.init)||(b.ib-a.ib);
// mete un id en el orden por iniciativa sin tocar al resto (a igualdad, detrás de los que ya estaban)
function insertarOrden(s,id){
  const p=get(s,id);
  if(!p||p.init==null||s.orden.includes(id))return;
  let i=s.orden.findIndex(o=>cmpIni(p,get(s,o))<0);if(i<0)i=s.orden.length;
  s.orden.splice(i,0,id);
}
const get=(s,id)=>s.participantes.find(p=>p.id===id)||null;

/* Idempotente: rellena lo que falte, corrige tipos y rangos, quita participantes sin id válido o repetidos y pendientes huérfanos, repara orden y turno.
   La regla de los 5 niveles de cansancio se aplica aquí (retira al participante). Un estado sin forma conocida pasa a una persecución vacía. */
function norm(s){
  if(!obj(s))return s;
  const usados=new Set();
  s.v=VERSION;
  s.fase=FASES.includes(s.fase)?s.fase:'preparada';
  s.modo=MODOS.includes(s.modo)?s.modo:'auto';
  s.participantes=(Array.isArray(s.participantes)?s.participantes:[]).map(x=>normP(x,usados)).filter(Boolean).slice(0,MAX_P);
  const c=obj(s.config)?s.config:{};
  // distCaptura/distEscape son los nombres vigentes; captura/escapeDist, los antiguos
  const dc=nulo(c.distCaptura)?c.captura:c.distCaptura,de=nulo(c.distEscape)?c.escapeDist:c.distEscape;
  s.config={distCaptura:int(dc,0,99,DIST_CAPTURA),capturaAuto:c.capturaAuto!==false,distEscape:nulo(de)?DIST_ESCAPE:int(de,1,9999,DIST_ESCAPE),
    tabla:idOk(c.tabla)?c.tabla:null,complicaciones:c.complicaciones!==false};
  const e=obj(s.entorno)?s.entorno:{};
  s.entorno={escondites:ESCONDITES.includes(e.escondites)?e.escondites:'normal',gente:GENTE.includes(e.gente)?e.gente:'normal'};
  const ids=new Set(s.participantes.map(p=>p.id));
  if(s.fase==='preparada')s.orden=s.participantes.filter(p=>p.init!=null).sort(cmpIni).map(p=>p.id);
  else{
    s.orden=[...new Set((Array.isArray(s.orden)?s.orden:[]).filter(id=>ids.has(id)&&get(s,id).init!=null))];
    for(const p of s.participantes)insertarOrden(s,p.id);}
  s.ronda=int(s.ronda,1,9999,1);
  s.turno=int(s.turno,0,Math.max(0,s.orden.length-1),0);
  if(EN_MARCHA.includes(s.fase)&&!s.orden.length)s.fase='preparada';
  // presas alcanzadas: solo cuentan en marcha y siendo presa en pista; la fase 'alcanzada' (pausa) va con ellas
  const enM=EN_MARCHA.includes(s.fase);
  let previa=s.fase==='alcanzada'?(s.previa==='cuenta0'?'cuenta0':'turnos'):null;
  for(const p of s.participantes)if(s.fase==='preparada'||(enM&&(p.rol!=='presa'||p.fuera)))p.alcanzada=false;
  const hay=act(s,'presa').some(p=>p.alcanzada);
  if(enM&&hay&&s.fase!=='alcanzada'){previa=s.fase;s.fase='alcanzada';}
  else if(s.fase==='alcanzada'&&!hay){s.fase=previa;previa=null;}
  s.previa=previa;
  s.cerrado=(s.fase==='turnos'||(s.fase==='alcanzada'&&s.previa==='turnos'))&&!!s.cerrado;
  const vistos=new Set();
  s.pendientes=(Array.isArray(s.pendientes)?s.pendientes:[]).map(x=>normPend(x,ids)).filter(x=>x&&!vistos.has(x.id)&&vistos.add(x.id));
  if(s.fase==='terminada'||s.fase==='preparada')s.pendientes=[];
  s.seq=Math.max(int(s.seq,0,1e9,0),...s.pendientes.map(x=>int(x.id.slice(1),0,1e9,0)));
  s.registro=(Array.isArray(s.registro)?s.registro:[]).filter(obj).map(x=>({r:int(x.r,1,9999,1),t:txt(x.t,800)})).filter(x=>x.t).slice(-MAX_REG);
  const r=s.resultado;
  const alc=obj(r)&&Array.isArray(r.alcanzadas)?r.alcanzadas.filter(idOk).slice(0,MAX_P):[];
  s.resultado=s.fase==='terminada'&&obj(r)?{motivo:txt(r.motivo,40)||'fin',texto:txt(r.texto,300),ronda:int(r.ronda,1,9999,s.ronda),
    destino:DESTINOS.includes(r.destino)?r.destino:'ninguno',alcanzadas:alc}:s.fase==='terminada'?{motivo:'fin',texto:'',ronda:s.ronda,destino:'ninguno',alcanzadas:[]}:null;
  return s;
}
/* Persecución nueva. `o` puede traer modo, config, entorno y participantes (cada uno con su id de criatura o personaje); todo se normaliza. */
const vacia=(o={})=>norm({...(obj(o)?o:{}),fase:'preparada',ronda:1,turno:0,orden:[],pendientes:[],registro:[],seq:0,resultado:null,cerrado:false});
/* Datos de un participante a partir de una criatura de combate ({id,name,init,initBonus,fid,conds}); la velocidad y demás se pasan en `o` (la plantilla o la ficha las conocen) */
function desdeCriatura(c,{rol='perseguidor',vel,con,pasiva,sigilo,pos}={}){
  c=obj(c)?c:{};
  const ag=(Array.isArray(c.conds)?c.conds:[]).find(x=>x&&x.key==='agotamiento');
  return {id:c.id,nombre:c.name,rol,origen:{tipo:c.fid?'personaje':'criatura',id:c.id,fid:c.fid||null},vel,con,pasiva,sigilo,pos,ib:c.initBonus,init:c.init,agot:ag?(ag.lvl||1):0};
}
function asegurar(s){if(!obj(s))return false;if(s.v!==VERSION||!Array.isArray(s.participantes)||!Array.isArray(s.pendientes))norm(s);return true;}

/* ---------- consultas ---------- */
const act=(s,rol)=>s.participantes.filter(p=>p.rol===rol&&!p.fuera);
const dashesGratis=p=>Math.max(1,DASH_BASE+p.con);
const dashesRestantes=p=>Math.max(0,dashesGratis(p)-p.dashes);
const velCas=p=>Math.max(0,Math.floor(Math.max(0,casillas(p.vel)-p.agot)*p.velFactor+1e-9));
// avance de un turno con k Dash: la velocidad una vez y otra por cada Dash, menos lo que cuesten las complicaciones
const avanceDe=(p,k)=>Math.max(0,velCas(p)*(1+k)-p.penMov);
function lider(s){
  asegurar(s);
  let l=null;for(const p of act(s,'perseguidor'))if(!l||p.pos>l.pos)l=p;
  return l?{id:l.id,nombre:l.nombre,pos:l.pos}:null;
}
// casillas entre cada presa en pista y el líder (≤ distCaptura: alcanzada)
function distancias(s){
  asegurar(s);
  const l=lider(s);
  return act(s,'presa').map(q=>({id:q.id,nombre:q.nombre,gap:l?q.pos-l.pos:null,metros:l?aMetros(q.pos-l.pos):null,alcanzada:q.alcanzada}));
}
// ids de las presas alcanzadas en pista (la persecución espera al máster mientras haya alguna)
const alcanzadas=s=>asegurar(s)?act(s,'presa').filter(p=>p.alcanzada).map(p=>p.id):[];
const turnoDe=s=>s.fase==='turnos'?get(s,s.orden[s.turno]):null;
function turnoActual(s){asegurar(s);const p=turnoDe(s);return p?{id:p.id,nombre:p.nombre,rol:p.rol}:null;}
function ventajaSigilo(s,q){
  const e=s.entorno;let a=0,d=0;
  if(e.escondites==='muchos')a++;else if(e.escondites==='pocos')d++;
  if(e.gente==='multitud')a++;else if(e.gente==='vacia')d++;
  if(q.ext==='ventaja')a++;else if(q.ext==='desventaja')d++;
  return a&&d?null:a?'ventaja':d?'desventaja':null;
}
const pasivaMax=s=>Math.max(0,...act(s,'perseguidor').map(p=>p.pasiva));
const pendientes=s=>asegurar(s)?clon(s.pendientes):[];
function necesitaIniciativa(s){
  asegurar(s);
  return s.participantes.filter(p=>p.init==null&&!p.fuera).map(p=>({tipo:'iniciativa',para:p.id,bono:p.ib-2*p.agot,texto:`Iniciativa de ${p.nombre}`}));
}
function resumen(s){
  asegurar(s);
  const l=lider(s),d=distancias(s),t=turnoDe(s);
  const fila=p=>({id:p.id,nombre:p.nombre,rol:p.rol,pos:p.pos,init:p.init,dashes:p.dashes,dashesGratis:dashesGratis(p),agot:p.agot,fuera:p.fuera,enVista:p.enVista,velCas:velCas(p),alcanzada:p.alcanzada});
  const gaps=d.map(x=>x.gap).filter(x=>x!=null);
  return {fase:s.fase,previa:s.previa,modo:s.modo,ronda:s.ronda,turno:t?{id:t.id,nombre:t.nombre}:null,lider:l,alcanzadas:alcanzadas(s),distancia:gaps.length?Math.min(...gaps):null,
    distanciaM:gaps.length?aMetros(Math.min(...gaps)):null,presas:s.participantes.filter(p=>p.rol==='presa').map(fila),
    perseguidores:s.participantes.filter(p=>p.rol==='perseguidor').map(fila),pendientes:s.pendientes.length,resultado:s.resultado?{...s.resultado}:null};
}
/* Lista de problemas de coherencia (no corrige nada; para tests y migración). */
function verificar(s){
  const p=[];
  if(!obj(s))return ['estado no válido'];
  if(s.v!==VERSION)p.push('versión desconocida');
  if(!FASES.includes(s.fase))p.push(`fase no válida: ${s.fase}`);
  if(!MODOS.includes(s.modo))p.push(`modo no válido: ${s.modo}`);
  if(!Array.isArray(s.participantes))return [...p,'faltan los participantes'];
  const ids=new Set();
  for(const x of s.participantes){
    if(!obj(x)||!idOk(x.id)){p.push('participante sin id válido');continue;}
    if(ids.has(x.id))p.push(`participante repetido: ${x.id}`);ids.add(x.id);
    if(!ROLES.includes(x.rol))p.push(`rol no válido: ${x.id}`);
    if(!Number.isFinite(x.pos))p.push(`posición no válida: ${x.id}`);
    if(x.agot>=MAX_AGOT&&!x.fuera)p.push(`con ${MAX_AGOT} niveles de cansancio debería estar fuera: ${x.id}`);
    if(x.fuera&&!FUERA.includes(x.fuera))p.push(`motivo de salida no válido: ${x.id}`);}
  const ord=Array.isArray(s.orden)?s.orden:[];
  if(new Set(ord).size!==ord.length)p.push('orden con repetidos');
  for(const id of ord)if(!ids.has(id))p.push(`en el orden falta el participante ${id}`);
  const enMarcha=EN_MARCHA.includes(s.fase);
  if(s.fase==='alcanzada'){
    if(s.previa!=='turnos'&&s.previa!=='cuenta0')p.push('en espera sin fase previa');
    if(!act(s,'presa').some(x=>x.alcanzada))p.push('en espera del máster sin ninguna presa alcanzada');}
  else{
    if(s.previa!=null)p.push('fase previa sin estar en espera');
    if(s.fase==='turnos'||s.fase==='cuenta0')for(const x of act(s,'presa'))if(x.alcanzada)p.push(`presa alcanzada sin pausar la persecución: ${x.id}`);}
  if(enMarcha){
    if(!act(s,'presa').length)p.push('en marcha sin presas en pista');
    if(!act(s,'perseguidor').length)p.push('en marcha sin perseguidores en pista');
    for(const x of s.participantes)if(x.init==null)p.push(`sin iniciativa: ${x.id}`);
    for(const x of s.participantes)if(x.init!=null&&!ord.includes(x.id))p.push(`fuera del orden: ${x.id}`);
    if(!(s.turno>=0&&s.turno<ord.length))p.push('turno fuera del orden');}
  for(const x of s.pendientes||[]){if(!ids.has(x.para))p.push(`pendiente de alguien que no está: ${x.id}`);if(s.fase==='terminada')p.push(`pendiente en una persecución terminada: ${x.id}`);}
  if(s.fase==='terminada'&&!s.resultado)p.push('terminada sin resultado');
  if(s.fase!=='terminada'&&s.resultado)p.push('resultado en una persecución no terminada');
  const l=s.config&&s.config.tabla;
  if(l&&!TABLAS.has(l))p.push(`tabla de complicaciones no cargada: ${l}`);
  return p;
}

/* ---------- acciones ---------- */
const lg=(s,out,t)=>{s.registro.push({r:s.ronda,t});if(s.registro.length>MAX_REG)s.registro.splice(0,s.registro.length-MAX_REG);out.push(t);};
const err=(error,extra)=>({ok:false,error,...extra});
// si la persecución espera al máster por una presa alcanzada, el resultado lo dice (`alcanzadas`: ids)
function res(s,out,extra){
  const r={ok:true,registro:out,necesitaTirada:clon(s.pendientes),...extra};
  if(s.fase==='alcanzada')r.alcanzadas=alcanzadas(s);
  return r;
}
const MSG_ESPERA='la persecución espera al máster: hay una presa alcanzada (termínala, o quita la captura)';
function nuevaPend(s,o){
  s.seq++;
  const p=normPend({id:'p'+s.seq,...o},new Set(s.participantes.map(x=>x.id)));
  if(p)s.pendientes.push(p);
  return p;
}
const sigIdx=(s,desde)=>{for(let i=desde+1;i<s.orden.length;i++){const p=get(s,s.orden[i]);if(p&&!p.fuera)return i;}return -1;};
// el participante al que afecta una complicación: el siguiente en iniciativa (el primero de la ronda siguiente si es el último); null si solo queda él
function siguienteDe(s){
  const p=turnoDe(s);
  let i=sigIdx(s,s.turno);if(i<0)i=sigIdx(s,-1);
  const q=i>=0?get(s,s.orden[i]):null;
  return q&&q!==p?q:null;
}
function motivoFin(s){
  const f=new Set(s.participantes.filter(p=>p.rol==='presa').map(p=>p.fuera));
  if(f.size!==1)return 'mixto';
  const m={capturado:'captura',escapo:'escape',agotado:'agotamiento',abandono:'abandono'};
  return m[[...f][0]]||'mixto';
}
const TXT_FIN={captura:'Alcanzan a la presa: fin de la persecución.',escape:'La presa se escapa: fin de la persecución.',agotamiento:'La presa cae agotada: fin de la persecución.',
  abandono:'La presa lo deja: fin de la persecución.',mixto:'Fin de la persecución: unas presas escapan y otras son alcanzadas.','sin-perseguidores':'Nadie sigue ya a la presa: fin de la persecución.',manual:'El máster da por terminada la persecución.'};
/* Cierra la persecución. destino: a dónde van las criaturas ('combate' = vuelven al combate, 'ninguno'); por defecto 'combate' si el motivo es la captura y 'ninguno'
   en el resto. Las presas alcanzadas quedan en resultado.alcanzadas y, si el motivo es la captura, pasan a fuera:'capturado'. */
function terminarInterno(s,out,motivo,texto,destino){
  const alc=alcanzadas(s),dest=DESTINOS.includes(destino)?destino:motivo==='captura'?'combate':'ninguno';
  if(motivo==='captura')for(const p of s.participantes)if(alc.includes(p.id))p.fuera='capturado';
  s.fase='terminada';s.previa=null;s.cerrado=false;s.pendientes=[];
  s.resultado={motivo,texto:texto||(TXT_FIN[motivo]||'Fin de la persecución.')+(dest==='combate'?' Las criaturas vuelven al combate.':''),ronda:s.ronda,destino:dest,alcanzadas:alc};
  lg(s,out,s.resultado.texto);
}
/* Efectos que el módulo sabe modelar; el resto va al registro como aviso para el máster */
function aplicarEfecto(s,out,p,ef){
  if(!ef)return;
  if(ef.costeCas){p.penMov+=ef.costeCas;lg(s,out,`${p.nombre} pierde ${ef.costeCas} casillas de movimiento en su turno`);}
  if(ef.costeVel){const c=Math.floor(velCas(p)*ef.costeVel);p.penMov+=c;lg(s,out,`${p.nombre} gasta ${c} casillas de movimiento`);}
  if(ef.velFactor!=null){p.velFactor=Math.min(p.velFactor,ef.velFactor);lg(s,out,`${p.nombre} va a ${Math.round(p.velFactor*100)} % de su velocidad en su turno`);}
  if(ef.condicion)lg(s,out,`${p.nombre} queda ${ef.condicion} (anótalo en su ficha)`);
  if(ef.danio)lg(s,out,`${p.nombre} sufre ${ef.danio} (tira el daño en la bandeja)`);
  if(ef.texto)lg(s,out,ef.texto);
}
/* Tras cambiar posiciones, cansancio, salidas o la configuración: retira al que llega a 5 niveles, marca o desmarca a las presas alcanzadas (la captura NO termina
   la persecución: la deja en la fase 'alcanzada', a la espera del máster; con las marcas quitadas vuelve a la fase previa), escape por distancia (solo con dist) y
   fin de la persecución cuando no quedan presas o perseguidores en pista. */
function revisar(s,out,dist){
  for(const p of s.participantes){
    if(p.agot>=MAX_AGOT&&!p.fuera){p.fuera='agotado';lg(s,out,`${p.nombre} llega a ${MAX_AGOT} niveles de cansancio y deja la persecución`);}
    else if(p.fuera==='agotado'&&p.agot<MAX_AGOT)p.fuera=null;}
  if(!EN_MARCHA.includes(s.fase))return;
  const l=lider(s),c=s.config;
  for(const q of s.participantes){
    if(q.rol!=='presa'||q.fuera){q.alcanzada=false;continue;}
    if(!c.capturaAuto)continue;
    const gap=l?q.pos-l.pos:null,cerca=gap!=null&&gap<=c.distCaptura;
    if(cerca&&!q.alcanzada){q.alcanzada=true;lg(s,out,`${l.nombre} alcanza a ${q.nombre} (a ${gap} casillas)`);}
    else if(!cerca&&q.alcanzada){q.alcanzada=false;lg(s,out,`${q.nombre} ya no está al alcance (a ${gap==null?'—':gap} casillas)`);}}
  if(dist&&c.distEscape!=null&&l)for(const q of act(s,'presa')){
    const gap=q.pos-l.pos;
    if(!q.alcanzada&&gap>c.distEscape){q.fuera='escapo';lg(s,out,`${q.nombre} se pierde en la distancia (a ${gap} casillas)`);}}
  if(!act(s,'presa').length)return terminarInterno(s,out,motivoFin(s));
  if(!act(s,'perseguidor').length)return terminarInterno(s,out,'sin-perseguidores');
  const hay=alcanzadas(s).length>0;
  if(hay&&s.fase!=='alcanzada'){s.previa=s.fase;s.fase='alcanzada';lg(s,out,'La persecución queda a la espera del máster: hay una presa alcanzada');}
  else if(!hay&&s.fase==='alcanzada'){s.fase=s.previa==='cuenta0'?'cuenta0':'turnos';s.previa=null;lg(s,out,'Ya no hay presas alcanzadas: sigue la persecución');}
}
function nuevaRonda(s,out){
  s.ronda++;s.fase='turnos';s.turno=Math.max(0,sigIdx(s,-1));s.cerrado=false;
  lg(s,out,`Empieza la ronda ${s.ronda}`);
}
function cuenta0(s,out){
  s.fase='cuenta0';
  const pm=pasivaMax(s);
  lg(s,out,'Cuenta 0: las presas intentan perderse de vista');
  for(const q of act(s,'presa')){
    if(q.enVista){lg(s,out,`${q.nombre} no ha salido de la vista del líder: no puede escapar esta ronda`);continue;}
    nuevaPend(s,{motivo:'sigilo',tipo:'prueba',para:q.id,caracteristicas:['DES'],habilidad:'sigilo',superar:pm,cd:pm+1,bono:q.sigilo-2*q.agot,ventaja:ventajaSigilo(s,q),
      texto:`Sigilo (Destreza) de ${q.nombre}: debe superar la Percepción pasiva más alta de los perseguidores (${pm})`});}
  if(!s.pendientes.length)nuevaRonda(s,out);
}
function avanzar(s,out){
  const p=get(s,s.orden[s.turno]);
  if(p){p.movido=false;p.dashesTurno=0;p.penMov=0;p.velFactor=1;}
  s.cerrado=false;
  const i=sigIdx(s,s.turno);
  if(i>=0)s.turno=i;else cuenta0(s,out);
}
// con todo lo pendiente resuelto, la persecución sigue sola: cierra el turno que se estaba cerrando o abre la ronda siguiente
function despues(s,out){
  if(s.pendientes.length)return;
  if(s.fase==='cuenta0')nuevaRonda(s,out);
  else if(s.fase==='turnos'&&s.cerrado)avanzar(s,out);
}

/* Anota a un participante (en cualquier momento). Si la persecución ya está en marcha y trae iniciativa entra en su sitio sin quitar el turno a nadie; sin
   iniciativa devuelve necesitaTirada (tipo 'iniciativa') y se completa con ponerIniciativa. */
function sumar(s,x,texto){
  if(!asegurar(s))return err('estado no válido');
  if(s.fase==='terminada')return err('la persecución ha terminado');
  if(s.participantes.length>=MAX_P)return err('demasiados participantes');
  const p=normP(x,new Set(s.participantes.map(q=>q.id)));
  if(!p)return err('participante no válido o repetido');
  const out=[],enMarcha=EN_MARCHA.includes(s.fase),cur=s.orden[s.turno];
  s.participantes.push(p);
  if(enMarcha)insertarOrden(s,p.id);
  if(enMarcha&&cur)s.turno=Math.max(0,s.orden.indexOf(cur));
  lg(s,out,texto(p));
  // en marcha, su posición puede dejar a una presa al alcance (o fuera de él)
  if(enMarcha){revisar(s,out,true);despues(s,out);}
  return res(s,out,{id:p.id,necesitaIniciativa:necesitaIniciativa(s).filter(n=>n.para===p.id)});
}
function anadir(s,x){return sumar(s,x,p=>`${p.nombre} se suma como ${p.rol}`);}
/* «Se une un enemigo» (y, en general, sumar un perseguidor a mitad de persecución): acción explícita, a mano y sin tirada. Fuerza el rol de perseguidor y lo coloca
   en `pos` (casillas; por defecto POS_ENTRADA = 0, junto a la salida: el máster no concretó otra cosa; la `pos` de `x` se ignora). Con iniciativa en `x` entra en el
   orden sin quitar el turno a nadie; sin ella devuelve necesitaIniciativa (para dársela con ponerIniciativa, con el dado físico). Si queda a la distancia de captura de
   una presa, esta queda alcanzada. */
function anadirPerseguidor(s,x,{pos=POS_ENTRADA}={}){
  if(!asegurar(s))return err('estado no válido');
  if(!obj(x))return err('participante no válido');
  const n=rg(pos,-9999,9999);
  if(n==null)return err('posición no válida');
  return sumar(s,{...x,rol:'perseguidor',pos:n},p=>`${p.nombre} se une a la persecución como perseguidor, en la casilla ${p.pos}`);
}
function quitar(s,id){
  if(!asegurar(s))return err('estado no válido');
  const p=get(s,id);if(!p)return err('participante inexistente');
  const out=[],cur=s.orden[s.turno],i=s.orden.indexOf(id);
  s.participantes=s.participantes.filter(q=>q!==p);
  s.orden=s.orden.filter(o=>o!==id);
  s.pendientes=s.pendientes.filter(q=>q.para!==id&&q.de!==id);
  if(cur===id)s.turno=Math.min(Math.max(0,i),Math.max(0,s.orden.length-1));
  else s.turno=Math.max(0,s.orden.indexOf(cur));
  lg(s,out,`${p.nombre} sale de la persecución`);
  revisar(s,out,false);
  despues(s,out);
  return res(s,out);
}
function cambiarRol(s,id,rol){
  if(!asegurar(s))return err('estado no válido');
  const p=get(s,id);if(!p)return err('participante inexistente');
  if(!ROLES.includes(rol))return err('rol no válido');
  const out=[];
  if(p.rol!==rol){p.rol=rol;lg(s,out,`${p.nombre} pasa a ser ${rol}`);revisar(s,out,true);}
  return res(s,out);
}
function ponerIniciativa(s,{id,total}={}){
  if(!asegurar(s))return err('estado no válido');
  const p=get(s,id);if(!p)return err('participante inexistente');
  const n=rg(total,-30,99);
  if(n==null)return err('falta el resultado de la iniciativa');
  const out=[],cur=s.orden[s.turno];
  p.init=n;
  if(s.fase==='preparada')s.orden=s.participantes.filter(q=>q.init!=null).sort(cmpIni).map(q=>q.id);
  else{s.orden=s.orden.filter(o=>o!==id);insertarOrden(s,id);if(cur)s.turno=Math.max(0,s.orden.indexOf(cur));}
  lg(s,out,`${p.nombre}: iniciativa ${n}`);
  return res(s,out);
}
/* Empieza la persecución. `distancia` (casillas, ≥1) coloca a las presas a esa distancia de los perseguidores; sin ella se respetan las `pos` de cada uno.
   Pide que haya al menos una presa y un perseguidor y que todos tengan iniciativa (si no, devuelve necesitaTirada de iniciativa). */
function iniciar(s,{distancia}={}){
  if(!asegurar(s))return err('estado no válido');
  if(s.fase!=='preparada')return err('la persecución ya está en marcha o ha terminado');
  if(!act(s,'presa').length)return err('hace falta al menos una presa');
  if(!act(s,'perseguidor').length)return err('hace falta al menos un perseguidor');
  const falta=necesitaIniciativa(s);
  if(falta.length)return err('falta la iniciativa de '+falta.length,{necesitaTirada:falta});
  const out=[];
  if(!nulo(distancia)){
    const d=rg(distancia,1,9999);if(d==null)return err('distancia no válida');
    for(const p of s.participantes)p.pos=p.rol==='presa'?d:0;}
  s.orden=s.participantes.filter(p=>p.init!=null).sort(cmpIni).map(p=>p.id);
  s.fase='turnos';s.ronda=1;s.turno=Math.max(0,sigIdx(s,-1));s.cerrado=false;s.resultado=null;
  const g=distancias(s).map(x=>x.gap),m=g.length?Math.min(...g):0;
  lg(s,out,`Empieza la persecución: ${act(s,'presa').length} presa(s) y ${act(s,'perseguidor').length} perseguidor(es), a ${m} casillas (${aMetros(m)} m)`);
  revisar(s,out,true);
  return res(s,out);
}
/* Movimiento del participante en turno: `dashes` Dash (0 a 4) y, en modo auto, avance calculado con su velocidad (la velocidad una vez y otra por cada
   Dash, menos lo que le cuesten las complicaciones). `avance` (casillas) lo fija a mano: obligatorio en modo manual y, en auto, sustituye al cálculo y
   se anota. Los Dash por encima de 3 + CON (mín. 1) piden una salvación de CON CD 10 al final del turno (en los dos modos: en manual, con el dado físico).
   Si el movimiento deja a una presa alcanzada, la persecución pasa a la fase 'alcanzada' (el resultado trae `alcanzadas`) y no se cierra sola. */
function mover(s,{id,dashes=0,avance}={}){
  if(!asegurar(s))return err('estado no válido');
  if(s.fase==='alcanzada')return err(MSG_ESPERA,{alcanzadas:alcanzadas(s)});
  if(s.fase!=='turnos')return err('no hay un turno en curso');
  if(s.pendientes.length)return err('hay tiradas pendientes',{necesitaTirada:clon(s.pendientes)});
  const p=turnoDe(s);
  if(!p||p.fuera)return err('no hay nadie en turno');
  if(id!=null&&id!==p.id)return err('no es su turno');
  if(p.movido)return err('ya se ha movido en este turno');
  const k=rg(dashes,0,DASH_TURNO),manual=!nulo(avance),calc=k==null?0:avanceDe(p,k);
  if(k==null)return err(`los Dash por turno van de 0 a ${DASH_TURNO}`);
  if(s.modo==='manual'&&!manual)return err('en modo manual hay que indicar el avance');
  const av=manual?rg(avance,0,9999):calc;
  if(av==null)return err('avance no válido');
  const out=[],antes=p.dashes;
  p.pos+=av;p.dashes+=k;p.dashesTurno=k;p.movido=true;
  p.saveCon=Math.max(0,p.dashes-dashesGratis(p))-Math.max(0,antes-dashesGratis(p));
  let t=`${p.nombre} avanza ${av} casillas (${aMetros(av)} m)`;
  if(k)t+=`, con ${k} Dash (lleva ${p.dashes} de ${dashesGratis(p)} sin cansarse)`;
  if(manual&&s.modo==='auto'&&av!==calc)t+=`; a mano, el cálculo daba ${calc}`;
  else if(manual&&s.modo==='manual')t+=' (a mano)';
  lg(s,out,t);
  revisar(s,out,true);
  return res(s,out,{avance:av});
}
/* Cierra el turno actual. En modo auto, si no se ha movido, se mueve con su velocidad sin Dash. Pide, si toca, la salvación de CON de los Dash de más y el d12
   de complicación (para el siguiente en iniciativa); con todo resuelto pasa solo al siguiente turno (o a la cuenta 0 tras el último). Con una presa alcanzada
   (fase 'alcanzada') no avanza: espera al máster. */
function terminarTurno(s){
  if(!asegurar(s))return err('estado no válido');
  if(s.fase==='alcanzada')return err(MSG_ESPERA,{alcanzadas:alcanzadas(s)});
  if(s.fase!=='turnos')return err('no hay un turno en curso');
  if(s.pendientes.length)return err('hay tiradas pendientes',{necesitaTirada:clon(s.pendientes)});
  const p=turnoDe(s),out=[];
  if(!p){s.turno=0;return res(s,out);}
  if(!p.fuera&&!p.movido&&s.modo==='auto'){
    const r=mover(s,{});if(!r.ok)return r;
    out.push(...r.registro);
    if(s.fase!=='turnos')return res(s,out);}
  let aviso;
  s.cerrado=true;
  if(!p.fuera){
    for(let i=0;i<p.saveCon;i++)nuevaPend(s,{motivo:'dash',tipo:'salvacion',para:p.id,caracteristicas:['CON'],cd:CD_DASH,bono:p.con-2*p.agot,
      texto:`Salvación de Constitución de ${p.nombre} por esprintar de más: si falla, gana 1 nivel de cansancio`});
    p.saveCon=0;
    if(s.config.complicaciones&&s.config.tabla){
      const t=TABLAS.get(s.config.tabla),sig=siguienteDe(s);
      if(!t)aviso='La tabla de complicaciones no está cargada: se salta la complicación';
      else if(sig)nuevaPend(s,{motivo:'complicacion',tipo:'dado',para:sig.id,de:p.id,tabla:t.id,dado:t.dado,
        texto:`Tirada de complicación de ${p.nombre} (d${t.dado}); si la hay, afecta a ${sig.nombre}`});}}
  despues(s,out);
  return res(s,out,aviso?{aviso}:{});
}
/* Lee cómo se da el resultado de una tirada (dados físicos): UNA de estas formas. {total} (con modificadores), {d20[,mod]} (total = d20 + mod; sin mod, el
   bono del pendiente), {dado} (el valor del dado de la tabla; vale también {total}) y {exito:true|false} (solo salvaciones y pruebas: éxito o fracaso sin número).
   Devuelve {n,ex,d20} (n null si solo hay éxito/fracaso) o {error}. */
function leerTirada(pd,a){
  const hay=[!nulo(a.total),!nulo(a.d20),!nulo(a.dado),a.exito!=null].filter(Boolean).length;
  if(!hay)return {error:'falta el resultado de la tirada'};
  if(hay>1)return {error:'da el resultado de una sola forma: total, d20, dado o exito'};
  const dado=pd.motivo==='complicacion';
  if(a.exito!=null){
    if(typeof a.exito!=='boolean')return {error:'exito es sí o no'};
    if(dado)return {error:'la complicación necesita el valor del dado'};
    return {n:null,ex:a.exito,d20:null};}
  if(!nulo(a.d20)){
    if(dado)return {error:'la complicación se da con el valor del dado, no con un d20'};
    const d=rg(a.d20,1,20),m=nulo(a.mod)?pd.bono:rg(a.mod,-60,60);
    if(d==null)return {error:'el d20 va de 1 a 20'};
    if(m==null)return {error:'modificador no válido'};
    return {n:d+m,ex:null,d20:d};}
  const n=rg(!nulo(a.total)?a.total:a.dado,-99,999);
  if(n==null)return {error:'falta el resultado de la tirada'};
  return {n,ex:null,d20:null};
}
// «12 contra CD 10», «d20 14 + 2 = 16 contra CD 10» o «éxito indicado a mano»
const cuenta=(e,cd)=>e.ex!=null?`${e.ex?'éxito':'fracaso'} indicado a mano`:e.d20!=null?`d20 ${e.d20} ${e.n-e.d20<0?'−':'+'} ${Math.abs(e.n-e.d20)} = ${e.n} contra CD ${cd}`:`${e.n} contra CD ${cd}`;
/* Da el resultado de una tirada pendiente: `id` del pendiente y el resultado (ver leerTirada: total, d20 con mod, dado o exito). Dash: éxito si total ≥ CD.
   Complicación: el valor del d12. Efecto de complicación: éxito si total ≥ CD (`eleccion` = la característica elegida, solo para el registro). Sigilo: escapa
   si total > la pasiva más alta. */
function resolver(s,{id,total,d20,mod,dado,exito,eleccion}={}){
  if(!asegurar(s))return err('estado no válido');
  const pd=s.pendientes.find(x=>x.id===id);
  if(!pd)return err('tirada pendiente inexistente');
  const p=get(s,pd.para);
  if(!p)return err('participante inexistente');
  const e=leerTirada(pd,{total,d20,mod,dado,exito});
  if(e.error)return err(e.error);
  const n=e.n;
  const out=[],quita=()=>{s.pendientes=s.pendientes.filter(x=>x!==pd);};
  if(pd.motivo==='dash'){
    quita();
    if(e.ex!=null?e.ex:n>=pd.cd)lg(s,out,`${p.nombre} aguanta el esprint (${cuenta(e,pd.cd)})`);
    else{p.agot=Math.min(MAX_AGOT,p.agot+1);lg(s,out,`${p.nombre} falla la salvación (${cuenta(e,pd.cd)}) y gana 1 nivel de cansancio: ${p.agot}`);}
  }else if(pd.motivo==='complicacion'){
    const t=TABLAS.get(pd.tabla);
    if(!t)return err('tabla no cargada: '+pd.tabla);
    const d=rg(n,1,t.dado);
    if(d==null)return err(`el dado de la tabla va de 1 a ${t.dado}`);
    const e=entradaDe(t,d);
    if(!e)return err(`el resultado ${d} no cae en la tabla`);
    quita();
    if(p.fuera)lg(s,out,`Complicación (${d}) sin efecto: ${p.nombre} ya no está en la persecución`);
    else if(e.ninguna||(!e.tirada&&!e.efecto))lg(s,out,`Tirada de complicación ${d}: ${e.ninguna?'no hay complicación':'para '+p.nombre+': '+e.texto}`);
    else{
      lg(s,out,`Complicación para ${p.nombre} (tirada ${d}): ${e.texto}`);
      if(e.tirada)nuevaPend(s,{motivo:'efecto',tipo:e.tirada.tipo,para:p.id,de:pd.de,caracteristicas:e.tirada.caracteristicas,habilidad:e.tirada.habilidad,cd:e.tirada.cd,
        texto:e.texto,enFallo:e.enFallo,enExito:e.enExito});
      else aplicarEfecto(s,out,p,e.efecto);}
  }else if(pd.motivo==='efecto'){
    quita();
    const ok=e.ex!=null?e.ex:n>=pd.cd;
    lg(s,out,`${p.nombre} ${ok?'supera':'falla'} la tirada de la complicación (${cuenta(e,pd.cd)}${eleccion?', con '+(ab(eleccion)||txt(eleccion,20)):''})`);
    aplicarEfecto(s,out,p,ok?pd.enExito:pd.enFallo);
  }else if(pd.motivo==='sigilo'){
    quita();
    const v=pd.ventaja?` (con ${pd.ventaja})`:'',gana=e.ex!=null?e.ex:n>pd.superar;
    const cifra=e.ex!=null?`${e.ex?'éxito':'fracaso'} indicado a mano`:e.d20!=null?`d20 ${e.d20} ${n-e.d20<0?'−':'+'} ${Math.abs(n-e.d20)} = ${n}`:`${n}`;
    if(gana){p.fuera='escapo';lg(s,out,`${p.nombre} se esconde: ${e.ex!=null?cifra:`${cifra} supera la pasiva ${pd.superar}`}${v}, escapa`);}
    else lg(s,out,`${p.nombre} no logra esconderse: ${e.ex!=null?cifra:`${cifra} no supera la pasiva ${pd.superar}`}${v}`);
  }
  revisar(s,out,false);
  despues(s,out);
  return res(s,out);
}
// quita una tirada pendiente sin resolverla (el máster decide que no hace falta); queda anotado
function descartar(s,id){
  if(!asegurar(s))return err('estado no válido');
  const pd=s.pendientes.find(x=>x.id===id);
  if(!pd)return err('tirada pendiente inexistente');
  const out=[],p=get(s,pd.para);
  s.pendientes=s.pendientes.filter(x=>x!==pd);
  lg(s,out,`A mano: se descarta una tirada pendiente de ${p?p.nombre:'alguien'}`);
  despues(s,out);
  return res(s,out);
}
const en=(a,b)=>v=>rg(v,a,b);
const CAMPOS_P={pos:en(-9999,9999),dashes:en(0,99),agot:en(0,MAX_AGOT),penMov:en(0,999),con:en(-5,10),pasiva:en(0,60),sigilo:en(-10,30),init:en(-30,99),
  vel:v=>{const m=velocidadDe(v);return m==null?null:Math.min(300,m);},
  fuera:v=>nulo(v)?null:FUERA.includes(v)?v:undefined,enVista:v=>typeof v==='boolean'?v:undefined,alcanzada:v=>typeof v==='boolean'?v:undefined,ext:v=>nulo(v)?null:v==='ventaja'||v==='desventaja'?v:undefined,
  nombre:v=>txt(v,60)||undefined};
/* Corrección a mano de un participante: fija valores (pos, dashes, agot, penMov, con, pasiva, sigilo, init, vel, fuera, enVista, ext, nombre) y lo anota en el
   registro con el valor de antes y el de ahora. Vale en cualquier modo. Un valor no válido se rechaza y no cambia nada. `nota` se añade al registro. */
function corregir(s,id,campos,{nota}={}){
  if(!asegurar(s))return err('estado no válido');
  const p=get(s,id);if(!p)return err('participante inexistente');
  if(!obj(campos))return err('sin cambios');
  const nuevos={};
  for(const k of Object.keys(campos)){
    if(!CAMPOS_P[k])return err(`campo no corregible: ${k}`);
    const v=CAMPOS_P[k](campos[k]);
    if(v===undefined||(v===null&&k!=='init'&&k!=='fuera'&&k!=='ext'))return err(`valor no válido para ${k}`);
    nuevos[k]=v;}
  const cambios=[],out=[],cur=s.orden[s.turno];
  for(const k of Object.keys(nuevos))if(p[k]!==nuevos[k]){cambios.push(`${k} ${p[k]==null?'—':p[k]} → ${nuevos[k]==null?'—':nuevos[k]}`);p[k]=nuevos[k];}
  if(!cambios.length)return res(s,out,{aviso:'sin cambios'});
  if('init' in nuevos&&s.fase!=='preparada'){s.orden=s.orden.filter(o=>o!==id);insertarOrden(s,id);if(cur)s.turno=Math.max(0,s.orden.indexOf(cur));}
  if('init' in nuevos&&s.fase==='preparada')s.orden=s.participantes.filter(q=>q.init!=null).sort(cmpIni).map(q=>q.id);
  lg(s,out,`A mano, ${p.nombre}: ${cambios.join(', ')}${nota?` (${txt(nota,120)})`:''}`);
  revisar(s,out,'pos' in nuevos);
  despues(s,out);
  return res(s,out);
}
/* Corrección a mano de la persecución entera: modo, ronda, turno (posición en el orden), distCaptura (casillas; 1 por defecto), capturaAuto, distEscape (casillas o
   null = sin escape por distancia, por defecto), tabla, complicaciones, escondites, gente. `captura` y `escapeDist` valen como nombres antiguos. Cambiar la captura o el
   escape se aplica al momento (puede poner o quitar la espera por una presa alcanzada). */
function ajustar(s,campos,{nota}={}){
  if(!asegurar(s))return err('estado no válido');
  if(!obj(campos))return err('sin cambios');
  const out=[],c=s.config,e=s.entorno,cambios=[];
  let alcance=false;
  const fijar=(k,viejo,nuevo,poner)=>{if(viejo!==nuevo){cambios.push(`${k} ${viejo==null?'—':viejo} → ${nuevo==null?'—':nuevo}`);poner(nuevo);}};
  for(const k0 of Object.keys(campos)){
    const v=campos[k0],k=k0==='captura'?'distCaptura':k0==='escapeDist'?'distEscape':k0;
    if(k==='modo'){if(!MODOS.includes(v))return err('modo no válido');fijar(k,s.modo,v,x=>{s.modo=x;});}
    else if(k==='ronda'){const n=rg(v,1,9999);if(n==null)return err('ronda no válida');fijar(k,s.ronda,n,x=>{s.ronda=x;});}
    else if(k==='turno'){const n=rg(v,0,Math.max(0,s.orden.length-1));if(n==null)return err('turno no válido');
      fijar(k,s.turno,n,x=>{const q=turnoDe(s);if(q){q.movido=false;q.dashesTurno=0;q.penMov=0;q.velFactor=1;}s.turno=x;s.cerrado=false;});}
    else if(k==='distCaptura'){const n=rg(v,0,99);if(n==null)return err('distancia de captura no válida');alcance=true;fijar(k,c.distCaptura,n,x=>{c.distCaptura=x;});}
    else if(k==='capturaAuto'||k==='complicaciones'){if(typeof v!=='boolean')return err(`${k} es sí o no`);if(k==='capturaAuto')alcance=true;fijar(k,c[k],v,x=>{c[k]=x;});}
    else if(k==='distEscape'){const n=rg(v,1,9999);if(!nulo(v)&&n==null)return err('distancia de escape no válida');alcance=true;fijar(k,c.distEscape,n,x=>{c.distEscape=x;});}
    else if(k==='tabla'){if(!nulo(v)&&!idOk(v))return err('tabla no válida');fijar(k,c.tabla,nulo(v)?null:v,x=>{c.tabla=x;});}
    else if(k==='escondites'){if(!ESCONDITES.includes(v))return err('escondites no válidos');fijar(k,e.escondites,v,x=>{e.escondites=x;});}
    else if(k==='gente'){if(!GENTE.includes(v))return err('gente no válida');fijar(k,e.gente,v,x=>{e.gente=x;});}
    else return err(`campo no ajustable: ${k}`);}
  if(!cambios.length)return res(s,out,{aviso:'sin cambios'});
  lg(s,out,`A mano, persecución: ${cambios.join(', ')}${nota?` (${txt(nota,120)})`:''}`);
  if(alcance){revisar(s,out,true);despues(s,out);}
  return res(s,out);
}
/* El máster da por terminada la persecución: es la ÚNICA forma de cerrar una presa alcanzada. motivo: 'captura', 'abandono', 'manual' u otro texto corto.
   destino: a dónde van las criaturas, 'combate' (vuelven al combate) o 'ninguno'; por defecto 'combate' con el motivo 'captura' y 'ninguno' con el resto. */
function terminar(s,{motivo='manual',texto,destino}={}){
  if(!asegurar(s))return err('estado no válido');
  if(s.fase==='terminada')return err('la persecución ya ha terminado');
  if(!nulo(destino)&&!DESTINOS.includes(destino))return err('destino no válido');
  const out=[];
  terminarInterno(s,out,txt(motivo,40)||'manual',txt(texto,300)||undefined,nulo(destino)?undefined:destino);
  return res(s,out);
}

return {VERSION,ROLES,MODOS,FASES,FUERA,DESTINOS,DIST_CAPTURA,DIST_ESCAPE,POS_ENTRADA,vacia,norm,verificar,resumen,desdeCriatura,velocidadDe,casillas,aMetros,modDe,
  normTablas,verificarTabla,setTablas,tablas,tabla,tablaDeFilas,
  anadir,anadirPerseguidor,quitar,cambiarRol,ponerIniciativa,necesitaIniciativa,iniciar,mover,terminarTurno,resolver,descartar,corregir,ajustar,terminar,
  lider,distancias,alcanzadas,turnoActual,pendientes,dashesGratis,dashesRestantes,velCas,avanceDe};
})();
