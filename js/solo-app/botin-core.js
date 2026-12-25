/* El BOTÍN que se enseña en la mesa y se reparte: un cofre o una bolsa con monedas y objetos. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Botín: {id, n (nombre), cont:'cofre'|'bolsa', abierto, mim (solo un cofre: '' | 'si', es un mímico y al abrirlo ataca | 'fuera', ya vencido), precios (se enseñan), mon:{pc,pp,pe,po,ppt} (lo que queda dentro), rep (el último reparto de monedas, en palabras), obj:[Objeto]}
   Objeto: {id, n, q, p (precio, texto), ver (los jugadores lo ven), para (a quién va: el id de un personaje, 'g:<nota>' de un grupo o ''), dado (ya entregado: el nombre de quien lo tiene)} */
const MON=['ppt','po','pe','pp','pc'];   // de mayor a menor
const VALE={ppt:1000,po:100,pe:50,pp:10,pc:1};   // en piezas de cobre
const NOMBRE={ppt:'platino',po:'oro',pe:'electro',pp:'plata',pc:'cobre'};
const MAX_BOTINES=30,MAX_OBJ=40,MAX_MON=9999999;
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const ent=(v,a,b,d=a)=>{const n=Math.trunc(Number(v));return Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;};
const nuevoId=()=>'b'+Math.random().toString(36).slice(2,9);
const idOk=v=>typeof v==='string'&&/^[\w-]{1,40}$/.test(v);

const normMon=m=>Object.fromEntries(MON.map(k=>[k,ent(m&&m[k],0,MAX_MON,0)]));
const hayMon=m=>MON.some(k=>m[k]>0);
const sumaMon=(a,b)=>Object.fromEntries(MON.map(k=>[k,Math.min(MAX_MON,(a[k]||0)+(b[k]||0))]));
/* «12 po, 3 pp»; '' si no hay nada */
const monTxt=m=>{const L=MON.filter(k=>m[k]>0).map(k=>m[k]+' '+k);return L.length>1?L.slice(0,-1).join(', ')+' y '+L[L.length-1]:L.join('');};

function normObj(o){
  const n=txt(o&&o.n,80);if(!n)return null;
  return {id:idOk(o.id)?o.id:nuevoId(),n,q:ent(o.q,1,99999,1),p:txt(o.p,30),ver:o.ver!==false,para:typeof o.para==='string'?o.para.slice(0,80):'',dado:txt(o.dado,60)};
}
function norm(b){
  b=b&&typeof b==='object'?b:{};const ids=new Set(),obj=[];
  for(const x of (Array.isArray(b.obj)?b.obj:[])){const o=normObj(x);if(!o||obj.length>=MAX_OBJ)continue;if(ids.has(o.id))o.id=nuevoId();ids.add(o.id);obj.push(o);}
  return {id:idOk(b.id)?b.id:nuevoId(),n:txt(b.n,60),cont:b.cont==='bolsa'?'bolsa':'cofre',abierto:b.abierto===true,mim:b.cont!=='bolsa'&&['si','fuera'].includes(b.mim)?b.mim:'',precios:b.precios===true,mon:normMon(b.mon),rep:txt(b.rep,120),obj};
}
function normLista(L){
  const ids=new Set(),r=[];
  for(const x of (Array.isArray(L)?L:[]).slice(0,MAX_BOTINES)){const b=norm(x);if(ids.has(b.id))b.id=nuevoId();ids.add(b.id);r.push(b);}
  return r;
}

/* Lo que hay escrito, como botín: {mon, obj:[{n,q,p}]}. Entiende las monedas del principio («7 pc y 3 pp en un cofre sin llave»), los recipientes de monedas («Un saco de 120 pc»),
   el precio del final («Rubí (50 po)») y la cantidad del principio («3 velas de sebo»). «Nada, salvo…» no es un objeto */
const MONEDA=/^(\d{1,3}(?:\.\d{3})+|\d+)\s*(ppt|pc|pp|pe|po)\b/i,num=s=>ent(s.replace(/\./g,''),0,MAX_MON,0);
const May=s=>s?s[0].toUpperCase()+s.slice(1):'';
function deTexto(t){
  const mon=normMon(null),obj=[];let s=txt(t,300).replace(/\.$/,'');
  if(!s||/^(nada\b|\(vac[ií]o\)$)/i.test(s))return {mon,obj};
  const saco=/^una?\s+(?:saco|saquito|bolsa|bolsita|cofre|cofrecillo|mont[oó]n|puñado)\s+(?:de|con)\s+(?=\d)/i.exec(s);
  let r=saco?s.slice(saco[0].length):s,m,algo=false;
  while((m=MONEDA.exec(r))){algo=true;const k=m[2].toLowerCase();mon[k]=Math.min(MAX_MON,mon[k]+num(m[1]));r=r.slice(m[0].length).replace(/^\s*(?:,|;|\+|(?:y|e|más)\b)?\s*/i,'');}
  if(algo){if(!r||/^(en|dentro|repartidas?|repartidos?|sueltas?)\b/i.test(r))return {mon,obj};s=r;}
  const p=/\s*\((\d[\d .]*\s*(?:ppt|pc|pp|pe|po))\)\s*$/i.exec(s);if(p)s=s.slice(0,p.index);
  const c=/^(\d{1,5})\s*(?:[x×]\s*)?(?=\p{L})/iu.exec(s);if(c)s=s.slice(c[0].length);
  const n=txt(May(s),80);if(n)obj.push({n,q:c?ent(c[1],1,99999,1):1,p:p?p[1].trim():''});
  return {mon,obj};
}
/* lo que se escribe a mano: varias cosas separadas por comas. Una tabla no pasa por aquí: su coma es parte del nombre («Copa de plata, con gemas») */
function deLista(t){
  return txt(t,300).split(/(?:,\s+|;\s*)(?![^(]*\))/).map(deTexto).reduce((a,x)=>({mon:sumaMon(a.mon,x.mon),obj:[...a.obj,...x.obj]}),{mon:normMon(null),obj:[]});
}
/* añade lo leído al botín. null si no cabe */
function mete(b,x){
  const obj=(x.obj||[]).map(o=>normObj({...o,id:nuevoId()})).filter(Boolean);
  if(b.obj.length+obj.length>MAX_OBJ)return null;
  const hay=hayMon(x.mon||{});
  return norm({...b,mon:hay?sumaMon(b.mon,x.mon):b.mon,rep:hay?'':b.rep,obj:[...b.obj,...obj]});
}

/* Reparto a partes iguales entre n: {cada, resto}. Cada clase de moneda se divide por su lado y lo que sobra se cambia por la siguiente más pequeña (1 po = 10 pp…),
   así que al final quedan, como mucho, n − 1 piezas de cobre. Nunca se pierde ni se crea valor */
const ABAJO={ppt:'po',po:'pp',pe:'pp',pp:'pc'};
function reparte(mon,n){
  const m=normMon(mon),cada=normMon(null),resto=normMon(null);
  if(!(n>=1))return {cada,resto:m};
  for(const k of MON){cada[k]=Math.floor(m[k]/n);const s=m[k]%n,a=ABAJO[k];if(!s)continue;if(a)m[a]+=s*VALE[k]/VALE[a];else resto[k]=s;}
  return {cada,resto};
}

/* La entrega: qué se lleva cada uno, sin tocar nada todavía. modo: 'igual' (entre los de `entre`), '' (las monedas se quedan) o el id de un personaje (todas para él).
   {de: Map id → {mon, obj}, grupos: Map nota → {obj}, cada (el reparto, si es a partes iguales), resto} */
function plan(b,{modo='igual',entre=[]}={}){
  const de=new Map(),grupos=new Map(),pon=(M,k,v)=>{if(!M.has(k))M.set(k,v);return M.get(k);},vacio=()=>({mon:normMon(null),obj:[]});
  let cada=null,resto=b.mon;
  if(hayMon(b.mon)){
    if(modo==='igual'&&entre.length){const r=reparte(b.mon,entre.length);if(hayMon(r.cada)){cada=r.cada;resto=r.resto;for(const id of entre)pon(de,id,vacio()).mon=cada;}}
    else if(modo&&modo!=='igual'){pon(de,modo,vacio()).mon=b.mon;resto=normMon(null);}
  }
  for(const o of b.obj){if(!o.para||o.dado)continue;if(o.para.startsWith('g:'))pon(grupos,o.para.slice(2),{obj:[]}).obj.push(o);else pon(de,o.para,vacio()).obj.push(o);}
  return {de,grupos,cada,resto};
}

/* Lo que sale a la mesa. Cerrado no dice nada de lo que hay dentro (ni a la ventana ni a un dispositivo); abierto, solo lo que el máster deja ver.
   quien(para) → {n, col} o null */
function aMesa(b,quien=()=>null){
  const r={k:b.id,cont:b.cont,n:b.n,abierto:b.abierto,mim:false,mon:[],rep:'',obj:[]};if(!b.abierto)return r;
  if(b.mim==='si'){r.mim=true;return r;}   // el botín no se ve hasta vencerlo
  r.mon=MON.filter(k=>b.mon[k]>0).map(k=>[k,b.mon[k]]);r.rep=b.rep;
  r.obj=b.obj.filter(o=>o.ver).map(o=>{const q=o.dado?{n:o.dado,col:(quien(o.para)||{}).col}:o.para?quien(o.para):null;return {id:o.id,n:o.n,q:o.q,p:b.precios?o.p:'',para:q?q.n:'',col:q&&q.col||'',dado:!!o.dado};});
  return r;
}
export {MON,VALE,NOMBRE,MAX_BOTINES,MAX_OBJ,norm,normLista,normMon,hayMon,sumaMon,monTxt,deTexto,deLista,mete,reparte,plan,aMesa,nuevoId};
