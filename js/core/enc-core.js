
window.Encuentros=(()=>{
/* Planificación de encuentros (D&D 2024): presupuesto de XP del grupo y generador aleatorio. Puro y sin DOM. */
// presupuesto de XP por personaje y nivel: [bajo, moderado, alto]
const PRES=[[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100],
  [1900,2900,4100],[2200,3700,4700],[2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],[4500,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]];
const DIF=['bajo','moderado','alto'];
const niv=n=>Math.min(20,Math.max(1,Math.trunc(Number(n))||1));
/* grupo: lista de niveles, p. ej. [3,3,4,5] → presupuesto {bajo,moderado,alto} */
function presupuesto(grupo){
  const o={bajo:0,moderado:0,alto:0};
  for(const l of Array.isArray(grupo)?grupo.slice(0,20):[]){const p=PRES[niv(l)-1];DIF.forEach((d,i)=>o[d]+=p[i]);}
  return o;
}
/* veredicto de un total de XP frente al presupuesto */
function veredicto(xp,pres){
  if(!(pres.alto>0))return 'sin_grupo';
  if(xp<=0)return 'vacio';
  if(xp<pres.bajo)return 'trivial';
  if(xp<=pres.bajo)return 'bajo';
  if(xp<=pres.moderado)return 'moderado';
  if(xp<=pres.alto)return 'alto';
  return 'mortal';
}
/* criaturas: [{n,xp,cant}] */
const total=cs=>(Array.isArray(cs)?cs:[]).reduce((s,c)=>s+(Number(c.xp)||0)*(Math.max(0,Math.trunc(Number(c.cant))||0)),0);
function evaluar(grupo,cs){const p=presupuesto(grupo),t=total(cs);return {presupuesto:p,xp:t,veredicto:veredicto(t,p),pct:p.moderado?Math.round(100*t/p.moderado):0};}
/* Generador. pool: [{n,xp,ty}] · opts: {grupo,dificultad:'bajo'|'moderado'|'alto',max,tipos:[],variedad,bloqueadas:[{n,xp,cant}],rng}
   Nunca supera el presupuesto de la dificultad pedida y procura llenar al menos el 70 %. */
function generar(pool,opts){
  opts=opts||{};const rng=typeof opts.rng==='function'?opts.rng:Math.random;
  const pres=presupuesto(opts.grupo),meta=pres[DIF.includes(opts.dificultad)?opts.dificultad:'moderado'];
  const max=Math.min(40,Math.max(1,Math.trunc(Number(opts.max))||8)),variedad=Math.min(6,Math.max(1,Math.trunc(Number(opts.variedad))||3));
  const tipos=(opts.tipos||[]).map(t=>String(t).toLowerCase());
  const cand=(Array.isArray(pool)?pool:[]).filter(c=>c&&c.n&&c.xp>0&&(!tipos.length||tipos.includes(String(c.ty||'').toLowerCase())));
  const sel=new Map();let n=0,xp=0;
  for(const b of Array.isArray(opts.bloqueadas)?opts.bloqueadas:[]){const c=Math.max(1,Math.trunc(Number(b.cant))||1);if(xp+b.xp*c<=meta&&n+c<=max){sel.set(b.n,{n:b.n,xp:b.xp,ty:b.ty,cant:c});n+=c;xp+=b.xp*c;}}
  const elige=a=>a[Math.floor(rng()*a.length)];
  for(let i=0;i<200&&n<max&&xp<meta*0.95;i++){
    const resto=meta-xp,libres=cand.filter(c=>c.xp<=resto&&(sel.has(c.n)||sel.size<variedad));
    if(!libres.length)break;
    let c;
    if(sel.size===0){const jefes=libres.filter(x=>x.xp>=meta*0.25);c=elige(jefes.length?jefes:libres);}   // primero una pieza principal
    else{const rep=libres.filter(x=>sel.has(x.n));c=rng()<0.55&&rep.length?elige(rep):elige(libres);}      // luego refuerzos, a menudo repetidos
    const e=sel.get(c.n);if(e)e.cant++;else sel.set(c.n,{n:c.n,xp:c.xp,ty:c.ty,cant:1});
    n++;xp+=c.xp;
  }
  const criaturas=[...sel.values()];
  return {criaturas,xp,meta,veredicto:veredicto(xp,pres),llena:meta?xp/meta:0};
}
const XPVD={'0':10,'1/8':25,'1/4':50,'1/2':100,'1':200,'2':450,'3':700,'4':1100,'5':1800,'6':2300,'7':2900,'8':3900,'9':5000,'10':5900,'11':7200,'12':8400,'13':10000,'14':11500,'15':13000,'16':15000,'17':18000,'18':20000,'19':22000,'20':25000,'21':33000,'22':41000,'23':50000,'24':62000,'25':75000,'26':90000,'27':105000,'28':120000,'29':135000,'30':155000};
/* experiencia de un VD escrito como "1/4", "0.5" o 10; 0 si no se reconoce */
function xpDeVD(cr){let k=String(cr==null?'':cr).trim();if(k==='0.5')k='1/2';else if(k==='0.25')k='1/4';else if(k==='0.125')k='1/8';return Object.hasOwn(XPVD,k)?XPVD[k]:0;}
/* nivel escrito al final de un texto libre ("Maga 5", "Guerrero 3 / Pícaro 2" → 5 sería mal: solo se toma un número final de 1–20) */
function nivelDeTexto(t){const m=/(\d{1,2})\s*$/.exec(String(t||''));const n=m?Number(m[1]):0;return n>=1&&n<=20?n:0;}
return {PRES,presupuesto,veredicto,total,evaluar,generar,xpDeVD,nivelDeTexto};
})();
