/* Lo que se PIDE a los jugadores en la mesa: una tirada, una decisión del grupo y los relojes de progreso. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Tirada: {k (cambia al pedir otra), h ('hab:percepcion', 'salv:des', 'car:fue' o ''), n (título propio), t (motivo), cd (0: sin CD), vcd (la ven los jugadores), modo:'cada'|'grupo'|'alta',
     v:''|'max'|'min' (ventaja, desventaja), fuera:[ids] (los que no tiran), ver:'todo'|'pasa'|'nada' (qué se ve de los resultados), res:{id: total},
     tj (los jugadores pueden tirar ellos, en la mesa o en su móvil), sec (en secreto: no sale en la mesa, solo en el móvil de cada uno), env (la secreta está pedida)}
   Decisión: {k, p (la pregunta), op:[{id, t, v (votos)}], votos (se enseñan), fin (id de la elegida o '')}
   Reloj: {id, n, tot, va, mal (es una amenaza; si no, un avance del grupo), ver} */
const MAX_OP=6,MAX_REL=8;
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const ent=(v,a,b,d=a)=>{const n=v===''||v==null?NaN:Math.trunc(Number(v));return Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;};
const nuevoId=()=>'p'+Math.random().toString(36).slice(2,9);
const idOk=v=>typeof v==='string'&&/^[\w-]{1,60}$/.test(v);
const de=(v,L)=>L.includes(v)?v:L[0];
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};

function normTirada(t){
  t=obj(t);const res={};for(const [k,v] of Object.entries(obj(t.res)).slice(0,40))if(idOk(k)&&Number.isFinite(v))res[k]=ent(v,-99,999,0);
  return {k:idOk(t.k)?t.k:nuevoId(),h:/^(hab|salv|car):[a-z]{2,20}$/.test(t.h||'')?t.h:'',n:txt(t.n,60),t:txt(t.t,160),cd:ent(t.cd,0,60,0),vcd:t.vcd===true,modo:de(t.modo,['cada','grupo','alta']),
    v:de(t.v,['','max','min']),fuera:(Array.isArray(t.fuera)?t.fuera:[]).filter(idOk).slice(0,40),ver:de(t.ver,['todo','pasa','nada']),tj:t.tj!==false,sec:t.sec===true,env:t.sec===true&&t.env===true,res};
}
function normDecision(d){
  d=obj(d);const ids=new Set(),op=(Array.isArray(d.op)?d.op:[]).slice(0,MAX_OP).map(o=>{o=obj(o);let id=idOk(o.id)?o.id:nuevoId();if(ids.has(id))id=nuevoId();ids.add(id);return {id,t:txt(o.t,80),v:ent(o.v,0,99,0)};});
  while(op.length<2)op.push({id:nuevoId(),t:'',v:0});
  return {k:idOk(d.k)?d.k:nuevoId(),p:txt(d.p,160),op,votos:d.votos!==false,fin:op.some(o=>o.id===d.fin&&o.t)?d.fin:''};
}
function normReloj(r){r=obj(r);const tot=ent(r.tot,2,12,6);return {id:idOk(r.id)?r.id:nuevoId(),n:txt(r.n,60),tot,va:ent(r.va,0,tot,0),mal:r.mal!==false,ver:r.ver!==false};}
function norm(x){
  x=obj(x);const ids=new Set();
  return {t:normTirada(x.t),d:normDecision(x.d),r:(Array.isArray(x.r)?x.r:[]).slice(0,MAX_REL).map(r=>{const o=normReloj(r);if(ids.has(o.id))o.id=nuevoId();ids.add(o.id);return o;})};
}

/* Cómo va la tirada entre los que tiran (ids): {faltan:[ids], pasa: Map id → true|false|null (null: no hay con qué compararlo), fin (el del grupo: true|false|null), txt}. nom(id) → su nombre */
function estado(t,ids,nom=()=>''){
  const hay=ids.filter(i=>i in t.res),faltan=ids.filter(i=>!(i in t.res)),pasa=new Map(hay.map(i=>[i,null]));let fin=null,s='';
  const listo=ids.length>0&&!faltan.length;
  if(t.modo==='alta'){
    if(listo){const m=Math.max(...hay.map(i=>t.res[i])),g=hay.filter(i=>t.res[i]===m);for(const i of hay)pasa.set(i,t.res[i]===m);const L=g.map(nom);s=g.length>1?'Empate: '+L.slice(0,-1).join(', ')+' y '+L[L.length-1]:'Gana '+L[0];}
  }else if(t.cd){
    for(const i of hay)pasa.set(i,t.res[i]>=t.cd);const n=hay.filter(i=>pasa.get(i)).length;
    if(listo&&t.modo==='grupo'){fin=n*2>=ids.length;s=fin?'El grupo lo consigue':'El grupo no lo consigue';}   // prueba de grupo: basta con la mitad
    else if(listo){s=ids.length===1?(n?'Lo consigue':'No lo consigue'):n===ids.length?'Lo consiguen todos':n?(n===1?'Lo consigue ':'Lo consiguen ')+n+' de '+ids.length:'No lo consigue nadie';fin=ids.length===1||!n||n===ids.length?n>0:null;}
  }
  return {faltan,pasa,fin,txt:s};
}

/* ---------- lo que sale a la mesa: solo lo que el máster deja ver ---------- */
const VENT={max:'Con ventaja',min:'Con desventaja'};
/* gente: [{id, n, col}], los que tiran; nomH: el nombre de lo que se tira; rueda: los que tienen sus dados rodando */
function tiradaMesa(t,gente,nomH='',rueda=new Set()){
  const E=estado(t,gente.map(g=>g.id),i=>(gente.find(g=>g.id===i)||{}).n||''),nada=t.ver==='nada';
  return {q:'tirada',k:t.k,tj:t.tj,n:t.n||nomH||'Tirada',que:t.n&&nomH&&nomH!==t.n?nomH:'',t:t.t,cd:t.vcd&&t.modo!=='alta'?t.cd:0,
    v:[VENT[t.v]||'',t.modo==='grupo'?'Prueba de grupo':t.modo==='alta'?'Gana la más alta':''].filter(Boolean).join(' · '),
    gente:gente.map(g=>{const hay=g.id in t.res,p=E.pasa.get(g.id);return {id:g.id,n:g.n,col:g.col||'',s:!hay?(rueda.has(g.id)?'rueda':''):nada||p==null?'ya':p?'si':t.modo==='alta'?'ya':'no',x:hay&&t.ver==='todo'?String(t.res[g.id]):''};}),
    fin:nada?'':E.fin==null?'':E.fin?'si':'no',ft:nada?'':E.txt};
}
/* lo mismo en el móvil de un jugador: solo sus personajes (ids). En secreto no dice nada de los demás, ni siquiera que los hay. Sin nada que tirar, null */
function tiradaMovil(t,gente,nomH,ids,rueda){
  const r=tiradaMesa(t,gente,nomH,rueda),L=r.gente.filter(g=>ids.includes(g.id));if(!L.length)return null;
  if(!t.sec)return {...r,sec:false,gente:L};
  return {...r,sec:true,v:VENT[t.v]||'',gente:L.map(g=>t.modo==='alta'&&g.s==='si'?{...g,s:'ya'}:g),fin:'',ft:''};
}
function decisionMesa(d){
  const op=d.op.filter(o=>o.t);if(!d.p&&!op.length)return null;
  return {q:'decision',k:d.k,n:d.p||'¿Qué hacéis?',op:op.map(o=>({id:o.id,t:o.t,v:d.votos?o.v:0})),fin:d.fin};
}
const relojesMesa=L=>{const r=L.filter(x=>x.ver);return r.length?{q:'relojes',k:'relojes',rel:r.map(x=>({id:x.id,n:x.n,tot:x.tot,va:x.va,mal:x.mal}))}:null;};

export {MAX_OP,MAX_REL,decisionMesa,ent,estado,norm,normDecision,normReloj,normTirada,nuevoId,relojesMesa,tiradaMesa,tiradaMovil};
