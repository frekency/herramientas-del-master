
/* Grupos de una campaña. Un grupo es un bando que luego se usa como facción en los encuentros: el de los jugadores (lo normal, uno solo),
   aliados, rivales, neutrales. Puro: sin DOM ni almacenamiento.
   Grupo:   {id,n,color,tipo:'jugadores'|'aliados'|'rivales'|'neutral',miembros:[Miembro]}   (lo que no es de combate —ubicación, estado, inventario— vive en su nota de campaña, tipo «grupo»: ver notaDe)
   Miembro: {id,k:'jugador'|'criatura'|'pnj'|'pj',ref,n,cant,pj,usuario,uid}
     jugador  → ref = id de la tarjeta del grupo (PARTY); usuario = cuenta (vacío si el máster lo añadió a mano); uid = id de esa cuenta (user_id).
                Con uid, el personaje que lleva se deduce de la ficha (ficha.dueno === uid); pj = id del personaje de campaña que lleva ahora,
                solo para tarjetas sin cuenta
     criatura → ref = clave del bestiario (my:…, mod:…) · pnj → ref = id de la nota de PNJ · pj → ref = id de un personaje de campaña (p. ej. uno llevado por el máster) */
window.Grupos=(()=>{
const TIPOS=['jugadores','aliados','rivales','neutral'],KINDS=['jugador','criatura','pnj','pj'];
const COLOR={jugadores:'#3d7bd9',aliados:'#4f9a5a',rivales:'#d0453c',neutral:'#c9a14a'};
const MAX_G=12,MAX_M=60;
const ID_JUG='g-jugadores';
const int=(v,a,b,d=0)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';
const id=p=>p+Math.random().toString(36).slice(2,9);
const idOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(s);
function normMiembro(m){
  if(!m||typeof m!=='object'||!KINDS.includes(m.k))return null;
  const ref=typeof m.ref==='string'?m.ref.slice(0,120):'';if(!ref)return null;
  const o={id:idOk(m.id)?m.id:id('m'),k:m.k,ref,n:txt(m.n,60),cant:m.k==='criatura'?int(m.cant,1,40,1):1};
  if(m.k==='jugador'){o.pj=idOk(m.pj)?m.pj:'';o.usuario=txt(m.usuario,60);const u=txt(m.uid,60);if(u)o.uid=u;}
  return o;
}
function normGrupo(g){
  if(!g||typeof g!=='object')return null;
  const tipo=TIPOS.includes(g.tipo)?g.tipo:'neutral',vistos=new Set(),miembros=[];
  for(const m of Array.isArray(g.miembros)?g.miembros.slice(0,MAX_M):[]){const x=normMiembro(m);if(x&&!vistos.has(x.id)){vistos.add(x.id);miembros.push(x);}}
  return {id:idOk(g.id)?g.id:id('g'),n:txt(g.n,40)||'Grupo',color:/^#[0-9a-f]{6}$/i.test(g.color)?g.color:COLOR[tipo],tipo,miembros};
}
function normLista(l){
  const r=[],vistos=new Set();
  for(const g of Array.isArray(l)?l.slice(0,MAX_G):[]){const x=normGrupo(g);if(x&&!vistos.has(x.id)){vistos.add(x.id);r.push(x);}}
  return r;
}
/* Pone la lista en orden con las tarjetas del grupo (partyIds): toda tarjeta pertenece a un grupo de jugadores (el primero, si no tenía) y las que ya no existen se quitan.
   Siempre hay al menos un grupo de jugadores. Así los datos anteriores (un único grupo) se migran solos. */
function sincronizar(lista,partyIds,nombres){
  let l=normLista(lista);const ids=new Set(partyIds);
  /* Los «Jugadores» creados solos tienen siempre el mismo id: así dos dispositivos que arrancan vacíos no se inventan cada uno el suyo y la sincronización no los acumula.
     Los que ya se repitieron (mismo nombre, sin tocar) se funden en uno. */
  const auto=g=>g.tipo==='jugadores'&&g.n==='Jugadores';
  const dups=l.filter(auto);
  if(dups.length>1){
    const base=dups.find(g=>g.id===ID_JUG)||dups[0];
    for(const g of dups){if(g===base)continue;for(const m of g.miembros)if(!(m.k==='jugador'&&base.miembros.some(y=>y.k==='jugador'&&y.ref===m.ref))&&base.miembros.length<MAX_M)base.miembros.push(m);}
    l=l.filter(g=>g===base||!auto(g));
  }
  let gj=l.find(g=>g.tipo==='jugadores');
  if(!gj){gj=normGrupo({id:ID_JUG,n:'Jugadores',tipo:'jugadores'});l.unshift(gj);}
  const tiene=new Set();
  for(const g of l)g.miembros=g.miembros.filter(m=>m.k!=='jugador'||(ids.has(m.ref)&&!tiene.has(m.ref)&&tiene.add(m.ref)));
  for(const p of partyIds){if(tiene.has(p))continue;const m=normMiembro({k:'jugador',ref:p,n:(nombres&&nombres[p])||''});if(m)gj.miembros.push(m);}
  return l;
}
function crear(l,x){
  if(l.length>=MAX_G)return {ok:false,error:'demasiados'};
  const g=normGrupo({n:x&&x.n,tipo:x&&x.tipo,color:x&&x.color,miembros:[]});return {ok:true,lista:[...l,g],g};
}
function borrar(l,gid){
  const g=l.find(x=>x.id===gid);if(!g)return {ok:false,error:'no_existe'};
  if(g.tipo==='jugadores'&&l.filter(x=>x.tipo==='jugadores').length===1)return {ok:false,error:'ultimo_jugadores'};
  if(g.miembros.some(m=>m.k==='jugador'))return {ok:false,error:'tiene_jugadores'};
  return {ok:true,lista:l.filter(x=>x.id!==gid)};
}
function agregar(l,gid,m){
  const g=l.find(x=>x.id===gid);if(!g)return {ok:false,error:'no_existe'};
  if(g.miembros.length>=MAX_M)return {ok:false,error:'demasiados'};
  const x=normMiembro({...m,id:undefined});if(!x)return {ok:false,error:'miembro_invalido'};
  if(x.k==='jugador'&&g.tipo!=='jugadores')return {ok:false,error:'jugador_en_grupo_no_jugador'};
  if(x.k==='jugador'&&l.some(h=>h.miembros.some(y=>y.k==='jugador'&&y.ref===x.ref)))return {ok:false,error:'ya_esta'};
  return {ok:true,m:x,lista:l.map(h=>h.id===gid?{...h,miembros:[...h.miembros,x]}:h)};
}
function quitar(l,mid){
  if(!l.some(g=>g.miembros.some(m=>m.id===mid)))return {ok:false,error:'no_existe'};
  return {ok:true,lista:l.map(g=>({...g,miembros:g.miembros.filter(m=>m.id!==mid)}))};
}
function mover(l,mid,gid){
  const a=l.find(g=>g.miembros.some(m=>m.id===mid)),b=l.find(g=>g.id===gid);if(!a||!b)return {ok:false,error:'no_existe'};
  const m=a.miembros.find(x=>x.id===mid);
  if(m.k==='jugador'&&b.tipo!=='jugadores')return {ok:false,error:'jugador_en_grupo_no_jugador'};
  if(b.miembros.length>=MAX_M&&a.id!==b.id)return {ok:false,error:'demasiados'};
  return {ok:true,lista:l.map(g=>g.id===a.id&&a.id!==b.id?{...g,miembros:g.miembros.filter(x=>x.id!==mid)}:g.id===b.id&&a.id!==b.id?{...g,miembros:[...g.miembros,m]}:g)};
}
/* La nota de campaña de cada grupo (tipo «grupo» de Notas: ubicación, estado, inventario…). Se enlaza por campos.grupo = id del grupo y su id sale del del
   grupo, así dos dispositivos que la crean a la vez escriben la misma nota y la sincronización no la duplica. */
const idNota=gid=>('ng_'+gid).slice(0,40);
/* La nota de un grupo entre las notas dadas; si por un cruce entre dispositivos hubiera dos, la más antigua (a igual fecha, la de menor id). */
function notaDe(notas,gid){
  let r=null;
  for(const n of Array.isArray(notas)?notas:[])if(n&&n.tipo==='grupo'&&n.campos&&n.campos.grupo===gid&&(!r||n.creado<r.creado||(n.creado===r.creado&&n.id<r.id)))r=n;
  return r;
}
/* La nota con la que nace un grupo (para pasarla por Notas.norm): lleva el nombre del grupo y, solo en los de jugadores, publicada su ubicación y estado. */
const notaNueva=g=>({id:idNota(g.id),tipo:'grupo',nombre:g.n,campos:{grupo:g.id,ver:g.tipo==='jugadores'}});
/* ---- Transportes del grupo ----
   Los de la nota de cada grupo (campos.transportes, hasta 8): {id, n, tipo (de TRANSPORTES, o '' si es propio), ca, pg, pgMax, ud umbral de daño, vel (texto, metros por asalto), tam (casillas),
   plazas, cap (carga en kg), desc}. El texto libre campos.transporte es otra cosa y se conserva.
   Barcos y aeronave: tabla «Vehículos aéreos y acuáticos» del Manual del Jugador 2024 (CA, PG, umbral, cargamento; plazas = tripulación + pasajeros). Su velocidad por asalto sale de los km/h de la tabla
   (1,5 km/h son 3 m por asalto). Los terrestres no tienen perfil en el manual: CA 15 de la madera y 27 PG del objeto Grande resistente (regla «Romper objetos», que pone la carreta de ejemplo),
   la velocidad del animal que tira y, de carga, cinco veces la de sus animales menos el peso del vehículo (uno en la carreta y el trineo; dos en los demás). El tamaño y las plazas de los
   terrestres, y el tamaño de los barcos, son orientativos. */
const TRANSPORTES=[
  {tipo:'Carreta',ca:15,pg:27,ud:0,vel:'12 m',tam:2,plazas:2,cap:1250,desc:'Dos ruedas y un animal de tiro.'},
  {tipo:'Carro',ca:15,pg:27,ud:0,vel:'12 m',tam:2,plazas:6,cap:2500,desc:'Cuatro ruedas y dos animales de tiro.'},
  {tipo:'Carro de guerra',ca:15,pg:27,ud:0,vel:'18 m',tam:2,plazas:2,cap:2650,desc:'Dos caballos de guerra.'},
  {tipo:'Carruaje',ca:15,pg:27,ud:0,vel:'12 m',tam:2,plazas:6,cap:2400,desc:'Cubierto, con dos animales de tiro.'},
  {tipo:'Trineo',ca:15,pg:27,ud:0,vel:'12 m',tam:2,plazas:2,cap:1200,desc:'Para nieve y hielo, con un animal de tiro.'},
  {tipo:'Bote de remos',ca:11,pg:50,ud:0,vel:'4,5 m',tam:2,plazas:4,cap:0,desc:'2,25 km/h. Tripulación: 1. Pasajeros: 3.'},
  {tipo:'Barcaza',ca:15,pg:100,ud:10,vel:'3 m',tam:4,plazas:7,cap:500,desc:'1,5 km/h. Tripulación: 1. Pasajeros: 6.'},
  {tipo:'Velero',ca:15,pg:300,ud:15,vel:'6 m',tam:6,plazas:40,cap:100000,desc:'3 km/h. Tripulación: 20. Pasajeros: 20.'},
  {tipo:'Drakkar',ca:15,pg:300,ud:15,vel:'9 m',tam:6,plazas:190,cap:10000,desc:'4,5 km/h. Tripulación: 40. Pasajeros: 150.'},
  {tipo:'Navío de guerra',ca:15,pg:500,ud:20,vel:'7,5 m',tam:8,plazas:120,cap:200000,desc:'3,75 km/h. Tripulación: 60. Pasajeros: 60.'},
  {tipo:'Galera',ca:15,pg:500,ud:20,vel:'12 m',tam:10,plazas:80,cap:150000,desc:'6 km/h. Tripulación: 80.'},
  {tipo:'Aeronave',ca:13,pg:300,ud:0,vel:'volar 24 m',tam:6,plazas:30,cap:1000,desc:'12 km/h. Tripulación: 10. Pasajeros: 20.'}];
const TRANSPORTE_PROPIO={ca:15,pg:27,ud:0,vel:'12 m',tam:2,plazas:4,cap:0,desc:''},MAX_TRANSPORTES=8;
const T_NUM={ca:[0,40],pg:[0,99999],pgMax:[1,99999],ud:[0,999],tam:[1,12],plazas:[0,500],cap:[0,9999999]};
/* Sanea la lista (al guardar y al leer lo publicado); lo que falta, de su tipo. */
function normTransportes(l){
  const r=[],vistos=new Set();
  for(const x of Array.isArray(l)?l:[]){
    if(r.length>=MAX_TRANSPORTES)break;if(!x||typeof x!=='object')continue;
    const p=TRANSPORTES.find(q=>q.tipo===x.tipo),d=p||TRANSPORTE_PROPIO,num=(k,b)=>x[k]==null||x[k]===''?b:int(x[k],...T_NUM[k],b),pgMax=num('pgMax',d.pg);
    let i=idOk(x.id)?x.id:'t'+r.length;while(vistos.has(i))i=id('t');vistos.add(i);
    r.push({id:i,n:txt(x.n,60)||(p?p.tipo:'Transporte'),tipo:p?p.tipo:'',ca:num('ca',d.ca),pg:Math.min(pgMax,num('pg',pgMax)),pgMax,ud:num('ud',d.ud),vel:txt(x.vel,40)||d.vel,tam:num('tam',d.tam),plazas:num('plazas',d.plazas),cap:num('cap',d.cap),
      desc:typeof x.desc==='string'?x.desc.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,' ').slice(0,600):d.desc});}
  return r;
}
/* x: {tipo (de TRANSPORTES, o ''), n (obligatorio si es propio)} */
function transporteAnadir(l,x){
  l=normTransportes(l);if(l.length>=MAX_TRANSPORTES)return {ok:false,error:'demasiados'};
  const p=TRANSPORTES.find(q=>q.tipo===(x&&x.tipo)),n=txt(x&&x.n,60);if(!p&&!n)return {ok:false,error:'sin_nombre'};
  const r=normTransportes([...l,{id:id('t'),tipo:p?p.tipo:'',n}]);return {ok:true,lista:r,t:r[r.length-1]};
}
/* campo: n | ca | pg | pgMax | ud | vel | tam | plazas | cap | desc */
function transporteEditar(l,tid,campo,v){
  l=normTransportes(l);const t=l.find(x=>x.id===tid);if(!t)return {ok:false,error:'no_existe'};
  if(T_NUM[campo]){if(String(v??'').trim()===''||!Number.isFinite(Number(v)))return {ok:false,error:'invalido'};const entero=t.pg>=t.pgMax;t[campo]=v;if(campo==='pgMax'&&entero)delete t.pg;}   // intacto, sigue intacto con los PG nuevos
  else if(campo==='n'||campo==='vel'){v=txt(v,60);if(!v)return {ok:false,error:'invalido'};t[campo]=campo==='vel'&&/^\d+(?:[.,]\d+)?$/.test(v)?v+' m':v;}
  else if(campo==='desc')t.desc=String(v||'');
  else return {ok:false,error:'invalido'};
  return {ok:true,lista:normTransportes(l)};
}
const transporteQuitar=(l,tid)=>normTransportes(l).filter(t=>t.id!==tid);
/* Un transporte por el id de la nota de su grupo y el suyo: {nota, t}, o null. También en la copia publicada que tiene el jugador («pub_<id>»). */
function transporteDe(notas,nid,tid){
  const nota=(Array.isArray(notas)?notas:[]).find(n=>n&&n.tipo==='grupo'&&(n.id===nid||n.id==='pub_'+nid)),t=nota&&nota.campos&&(nota.campos.transportes||[]).find(x=>x.id===tid);
  return t?{nota,t}:null;
}
/* Sus PG actuales, desde el combate: {ok, campos} con los campos de la nota (una copia) para guardarlos en ella. */
function fijarPGTransporte(nota,tid,pg){
  const r=transporteEditar(nota&&nota.campos&&nota.campos.transportes,tid,'pg',pg);
  return r.ok?{ok:true,campos:{...nota.campos,transportes:r.lista}}:r;
}
/* El personaje de campaña que lleva ahora un jugador ('' lo deja sin personaje). */
function asignarPj(l,mid,fichaId){
  let hallado=false;
  const r=l.map(g=>({...g,miembros:g.miembros.map(m=>{if(m.id!==mid||m.k!=='jugador')return m;hallado=true;return {...m,pj:idOk(fichaId)?fichaId:''};})}));
  return hallado?{ok:true,lista:r}:{ok:false,error:'no_existe'};
}
/* ¿Quién lleva este personaje? f: id de la ficha o la ficha entera ({id,dueno}). Con dueño (uid de la cuenta, en la ficha o en duenoUid) manda
   el miembro con esa cuenta; si no, el que la tiene asignada en pj (tarjetas sin cuenta). */
function dueno(l,f,duenoUid){
  const fid=f&&typeof f==='object'?f.id:f,uidF=typeof duenoUid==='string'&&duenoUid?duenoUid:f&&typeof f==='object'&&typeof f.dueno==='string'?f.dueno:'';
  if(uidF)for(const g of l)for(const m of g.miembros)if(m.k==='jugador'&&m.uid&&m.uid===uidF)return {g,m};
  for(const g of l)for(const m of g.miembros)if(m.k==='jugador'&&m.pj&&m.pj===fid)return {g,m};   // también un pj antiguo de un miembro que ya tiene cuenta (aún sin migrar)
  return null;}
/* Pasa un grupo a bando de combate: devuelve las filas a añadir ({tpl,name,cant,…}) y los miembros que no se pudieron resolver.
   resolver(m) → {tpl?,name,maxHp,ac,initBonus,notes} o null. Los jugadores no salen aquí: entran con su tarjeta (addPC). */
function aFilas(g,resolver){
  const filas=[],fallan=[];
  for(const m of g.miembros){
    if(m.k==='jugador')continue;
    const r=resolver(m);if(!r){fallan.push(m);continue;}
    filas.push({tpl:r.tpl||null,name:r.name||m.n||'Criatura',cant:m.cant,maxHp:r.maxHp,ac:r.ac==null?null:r.ac,initBonus:r.initBonus||0,notes:r.notes||'',fname:g.n,fcolor:g.color,pj:m.k==='pj',npc:r.npc||''});
  }
  return {filas,fallan};
}
return {TRANSPORTES,MAX_TRANSPORTES,normTransportes,transporteAnadir,transporteEditar,transporteQuitar,transporteDe,fijarPGTransporte,TIPOS,COLOR,MAX_G,MAX_M,normMiembro,normGrupo,normLista,sincronizar,crear,borrar,agregar,quitar,mover,idNota,notaDe,notaNueva,asignarPj,dueno,aFilas};
})();
