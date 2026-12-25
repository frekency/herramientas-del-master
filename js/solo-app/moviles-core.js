/* Los móviles de los jugadores: qué personaje tiene cada uno y las notas que les manda el máster. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Estado de una campaña: {sala (el secreto del QR común), j:{fid: secreto del móvil de ese personaje}, m:[notas, la última al final]}
   Nota: {id, para:[fid], t (título), sec:[{t, x}], nid (elemento de la campaña con su imagen o ''), at (cuándo), visto:{fid: cuándo},
   op:[respuestas entre las que elegir], lib (puede escribir la suya), resp:{fid:{o (la elegida, o -1), x (lo escrito), at, v (el máster ya la ha visto)}}} */
const MAX_NOTAS=80,MAX_TX=4000,MAX_SEC=40,MAX_OP=6,MAX_RESP=600;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const idOk=v=>typeof v==='string'&&/^[\w-]{1,80}$/.test(v)&&v!=='__proto__';
const secOk=v=>typeof v==='string'&&/^[\w-]{22}$/.test(v);
const linea=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const parrafo=(v,n)=>typeof v==='string'?v.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim().slice(0,n):'';
const nuevoId=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);

/* una contestación que vale para esa nota: {o, x}, o null */
function normResp(n,r){r=obj(r);const o=Number.isInteger(r.o)&&r.o>=0&&r.o<n.op.length?r.o:-1,x=n.lib?parrafo(r.x,MAX_RESP):'';return o>=0||x?{o,x}:null;}
function normNota(n){
  n=obj(n);const para=[...new Set((Array.isArray(n.para)?n.para:[]).filter(idOk))].slice(0,40);
  let q=20000;const sec=(Array.isArray(n.sec)?n.sec:[]).slice(0,MAX_SEC).map(s=>{s=obj(s);const x=parrafo(s.x,q);q-=x.length;return {t:linea(s.t,120),x};}).filter(s=>s.t||s.x);
  const o={id:idOk(n.id)?n.id:nuevoId(),para,t:linea(n.t,80),sec,nid:idOk(n.nid)?n.nid:'',at:Number.isFinite(n.at)?n.at:0,visto:{},
    op:(Array.isArray(n.op)?n.op:[]).map(x=>linea(x,120)).filter(Boolean).slice(0,MAX_OP),lib:n.lib===true,resp:{}};
  for(const [f,t] of Object.entries(obj(n.visto)))if(para.includes(f)&&Number.isFinite(t))o.visto[f]=t;
  for(const [f,r] of Object.entries(obj(n.resp))){const y=para.includes(f)&&normResp(o,r);if(y)o.resp[f]={...y,at:Number.isFinite(r.at)?r.at:0,v:r.v===true};}
  return para.length&&(o.t||sec.length||o.nid)?o:null;
}
function norm(x){
  x=obj(x);const j={},ids=new Set();
  for(const [f,s] of Object.entries(obj(x.j)).slice(0,40))if(idOk(f)&&secOk(s))j[f]=s;
  return {sala:secOk(x.sala)?x.sala:'',j,m:(Array.isArray(x.m)?x.m:[]).map(normNota).filter(n=>n&&!ids.has(n.id)&&ids.add(n.id)).slice(-MAX_NOTAS)};
}
/* con una nota más; null si no lleva nada o no va para nadie */
function envia(S,{para,t='',x='',sec=[],nid='',op=[],lib=false},at){
  const n=normNota({para,t,sec:[{t:'',x:parrafo(x,MAX_TX)},...sec],nid,op,lib,at});
  return n?{...S,m:[...S.m,n].slice(-MAX_NOTAS)}:null;
}
const retira=(S,id)=>({...S,m:S.m.filter(n=>n.id!==id)});
/* el jugador la ha abierto. Sin cambios devuelve el mismo S */
function leida(S,fid,ids,at){
  const L=new Set(Array.isArray(ids)?ids:[]);let hay=false;
  const m=S.m.map(n=>L.has(n.id)&&n.para.includes(fid)&&!n.visto[fid]?(hay=true,{...n,visto:{...n.visto,[fid]:at}}):n);
  return hay?{...S,m}:S;
}
/* el jugador contesta, una sola vez. Si no vale o ya había contestado, el mismo S */
function responde(S,fid,id,r,at){
  const n=S.m.find(x=>x.id===id),y=n&&n.para.includes(fid)&&!n.resp[fid]&&normResp(n,r);
  return y?{...S,m:S.m.map(x=>x===n?{...n,visto:{[fid]:at,...n.visto},resp:{...n.resp,[fid]:{...y,at,v:false}}}:x)}:S;
}
const porVer=S=>S.m.reduce((s,n)=>s+Object.values(n.resp).filter(r=>!r.v).length,0);
const vistas=S=>porVer(S)?{...S,m:S.m.map(n=>({...n,resp:Object.fromEntries(Object.entries(n.resp).map(([f,r])=>[f,{...r,v:true}]))}))}:S;
/* Lo que recibe el móvil de un personaje: solo sus notas, y sin decir a quién más se le ha mandado ni qué han contestado los demás. img(nid) → nombre de la imagen o '' */
const notasDe=(S,fid,img=()=>'')=>S.m.filter(n=>n.para.includes(fid)).slice(-30).map(n=>({id:n.id,t:n.t,sec:n.sec,img:n.nid?img(n.nid):'',at:n.at,leida:!!n.visto[fid],op:n.op,lib:n.lib,resp:n.resp[fid]?{o:n.resp[fid].o,x:n.resp[fid].x}:null}));
const sinLeer=(S,fid)=>S.m.filter(n=>n.para.includes(fid)&&!n.visto[fid]).length;
export {MAX_NOTAS,MAX_TX,MAX_OP,responde,porVer,vistas,norm,envia,retira,leida,notasDe,sinLeer};
