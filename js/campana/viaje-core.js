/* Planificador de viajes (window.Viajes): cuánto dura una ruta, por qué terrenos pasa y qué suministros pide. Puro: sin DOM ni datos de la campaña.
   Reglas: «Ritmo de viaje», «Deshidratación» y «Desnutrición» del Manual del Jugador 2024; «Terreno de viaje» y «Viajes» de la Guía del Máster 2024.
   Una ruta vive en la nota del grupo (campos.rutas), que es siempre privada del máster: scPub no la publica.
   Ruta: {id, n, mapa: id del lugar cuyo mapa recorre, p: puntos [{x, y en %, id?: lugar, l?: su nombre, d?: días de parada}], t: tramos [{t: terreno, c?: buen camino, km?: a mano, ori?: cómo fue orientarse (0 superada; 1-6, perdidos: el tramo se alarga ese número × 10 %)}]
   (t[i] va de p[i] a p[i+1]), o: opciones (ver OPC)}. La escala es del mapa: campos.escala {w, h: la imagen con que se midió, km: lo que mide de ancho}. */
(function(g){
const RITMOS=[['lento','Lento',27],['normal','Normal',36],['rapido','Rápido',45]];   // km por jornada de 8 horas
/* k, nombre, ritmo máximo (índice de RITMOS), distancia de encuentro, CD de forrajear, de orientarse y de buscar */
const TERRENOS=[['pradera','Pradera',2,'6d6 × 3 m',15,5,15],['bosque','Bosque',1,'2d8 × 3 m',10,15,15],['colina','Colina',1,'2d10 × 3 m',15,10,15],['montana','Montaña',0,'4d10 × 3 m',20,15,20],['pantano','Pantano',0,'2d8 × 3 m',10,15,20],
  ['costa','Costa',1,'2d10 × 3 m',10,5,15],['desierto','Desierto',1,'6d6 × 3 m',20,10,10],['glacial','Glacial',2,'6d6 × 3 m',20,10,10],['infraoscuridad','Infraoscuridad',1,'2d6 × 3 m',20,10,20],['localidad','Localidad',1,'2d6 × 3 m',20,15,15],['acuatico','Acuático',2,'6d6 × 3 m',15,10,15]]
  .map(([k,n,max,enc,forr,ori,bus])=>({k,n,max,enc,forr,ori,bus}));
const MODOS=[['pie','A pie'],['montura','A caballo u otra montura'],['carro','En carro o carruaje'],['aire','En aeronave (12 km/h)'],['propio','Velocidad propia']];
const BARCOS=[['Bote de remos',2.25],['Barcaza',1.5],['Velero',3],['Drakkar',4.5],['Navío de guerra',3.75],['Galera',6]];   // km/h, tabla «Vehículos aéreos y acuáticos»
/* vehículos de tierra: animales de tiro y kg que cargan, sin contar lo que pesa el vehículo (los mismos de Grupos.TRANSPORTES) */
const VEHICULOS=[['Carreta',1,1250],['Carro',2,2500],['Carruaje',2,2400],['Trineo',1,1200]];
const AIRE=12,MULA=210,MAX_RUTAS=12,MAX_PUNTOS=40;
/* números de las opciones: [mínimo, máximo, por defecto]. h: horas de marcha al día; kmh: la velocidad propia; hb: horas de navegación al día; per: personas; veh: vehículos; ani: animales de carga aparte de las monturas y los de tiro; mar: días de margen */
const OPC={h:[1,24,8],kmh:[.5,100,6],hb:[1,24,8],per:[1,200,4],veh:[1,20,1],ani:[0,100,0],mar:[0,60,0]};
/* lo que consume al día una criatura Mediana o Pequeña (una ración, 4 litros) y un animal Grande (5 kg de alimento, 16 litros), y lo que pesa y cuesta */
const SUM={agua:4,racKg:1,racPo:.5,aniKg:5,aniPo:.05,aniAgua:16};
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'',idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const acota=(v,[a,b,d])=>{const n=v===''||v==null?NaN:Number(v);return Number.isFinite(n)?Math.round(Math.min(b,Math.max(a,n))*100)/100:d;};
const terreno=k=>TERRENOS.find(t=>t.k===k)||TERRENOS[0];

/* ---- saneado ---- */
function normEscala(v){
  if(!v||typeof v!=='object')return null;const w=Math.round(+v.w),h=Math.round(+v.h),km=Number(v.km);
  return w>0&&h>0&&w<=20000&&h<=20000&&km>0&&km<=100000?{w,h,km:Math.round(km*1000)/1000}:null;
}
function normOpciones(o){
  o=o&&typeof o==='object'?o:{};const r={r:RITMOS.some(x=>x[0]===o.r)?o.r:'normal',modo:MODOS.some(x=>x[0]===o.modo)?o.modo:'pie',barco:BARCOS.some(x=>x[0]===o.barco)?o.barco:'Bote de remos',carro:VEHICULOS.some(x=>x[0]===o.carro)?o.carro:'Carro'};
  for(const k in OPC)r[k]=acota(o[k],OPC[k]);
  for(const k of ['per','veh','ani','mar'])r[k]=Math.round(r[k]);
  if(o.nieve===true)r.nieve=true;if(o.lastre===true)r.lastre=true;if(o.mapa===true)r.mapa=true;   // mapa: llevan un mapa preciso de la zona; nieve: esquís o parecido; lastre: alguien va a la mitad de su velocidad o menos
  return r;
}
function normRuta(x){
  if(!x||typeof x!=='object'||!idOk(x.id)||!idOk(x.mapa))return null;
  const pc=v=>Math.round(Math.min(100,Math.max(0,+v||0))*100)/100;
  const p=(Array.isArray(x.p)?x.p:[]).filter(q=>q&&typeof q==='object').slice(0,MAX_PUNTOS).map(q=>{const d=Math.round(acota(q.d,[0,365,0]));return {x:pc(q.x),y:pc(q.y),...(idOk(q.id)?{id:q.id}:{}),...(str(q.l,120)?{l:str(q.l,120)}:{}),...(d?{d}:{})};});
  const ts=Array.isArray(x.t)?x.t:[],t=p.slice(1).map((_,i)=>{const s=ts[i]&&typeof ts[i]==='object'?ts[i]:{},km=Number(s.km);return {t:terreno(s.t).k,...(s.c===true?{c:true}:{}),...(km>0?{km:Math.round(Math.min(100000,km)*10)/10}:{}),...(Number.isInteger(s.ori)&&s.ori>=0&&s.ori<=6?{ori:s.ori}:{})};});
  return {id:x.id,n:str(x.n,80)||'Ruta',mapa:x.mapa,p,t,o:normOpciones(x.o)};
}
function normRutas(l){const vis=new Set(),r=[];for(const x of Array.isArray(l)?l:[]){const n=normRuta(x);if(n&&!vis.has(n.id)&&r.length<MAX_RUTAS){vis.add(n.id);r.push(n);}}return r;}

/* ---- editar: cada operación devuelve una ruta nueva ---- */
/* un punto más al final; su tramo hereda el terreno y el camino del anterior */
function pon(r,q){const u=r.t[r.t.length-1];return r.p.length>=MAX_PUNTOS?r:{...r,p:[...r.p,q],t:r.p.length?[...r.t,{t:u?u.t:'pradera',...(u&&u.c?{c:true}:{})}]:[]};}
/* parte el tramo i en dos con un punto en medio; las dos mitades conservan terreno y camino (los km puestos a mano y la tirada de orientarse dejan de valer) */
function parte(r,i,q){if(!r.t[i]||r.p.length>=MAX_PUNTOS)return r;const {km,ori,...m}=r.t[i];return {...r,p:[...r.p.slice(0,i+1),q,...r.p.slice(i+1)],t:[...r.t.slice(0,i),m,{...m},...r.t.slice(i+1)]};}
/* quita el punto i: en medio, sus dos tramos se juntan en uno con el terreno del primero */
function quita(r,i){
  const p=r.p.filter((_,k)=>k!==i);let t=r.t.slice();
  if(i>0&&i<r.p.length-1){const {km,ori,...m}=t[i-1];t.splice(i-1,2,m);}else t.splice(i?i-1:0,1);
  return {...r,p,t};
}
/* mueve el punto i: los km a mano de los tramos que toca se olvidan */
function mueve(r,i,q){const sin=({km,...m})=>m;return {...r,p:r.p.map((x,k)=>k===i?{...(x.d?{d:x.d}:{}),...q}:x),t:r.t.map((x,k)=>k===i||k===i-1?sin(x):x)};}

/* ---- cálculo ---- */
/* los km que mide en el mapa la línea de a a b (puntos en %), o null sin escala */
function distancia(a,b,e){return e?Math.hypot((b.x-a.x)/100*e.km,(b.y-a.y)/100*e.km*e.h/e.w):null;}
/* la escala a partir de dos puntos y los km que hay entre ellos */
function escalaDe(a,b,km,w,h){const d=Math.hypot((b.x-a.x)/100*w,(b.y-a.y)/100*h);return d>0&&km>0?normEscala({w,h,km:km*w/d}):null;}
/* ritmo que se puede llevar en un tramo: el elegido, sin pasar del máximo del terreno (un buen camino lo sube un paso) */
function ritmoEn(s,o){
  const t=terreno(s.t),vuela=o.modo==='aire';let max=vuela?2:t.max;if(t.k==='glacial'&&!o.nieve&&!vuela)max=1;if(s.c&&!vuela)max=Math.min(2,max+1);
  const quiere=RITMOS.findIndex(x=>x[0]===o.r),i=Math.min(quiere,max,o.lastre&&!vuela?0:2);return {i,k:RITMOS[i][0],max,frena:i<quiere};
}
/* km por jornada y horas de esa jornada en un tramo */
function marcha(s,o){
  if(o.modo==='aire')return {kmd:AIRE*o.h,h:o.h,ritmo:null};
  if(s.t==='acuatico')return {kmd:BARCOS.find(x=>x[0]===o.barco)[1]*o.hb,h:o.hb,ritmo:null,barco:true};
  const ritmo=ritmoEn(s,o),F=[2/3,1,4/3][ritmo.i];
  if(o.modo==='propio')return {kmd:o.kmh*o.h*F,h:o.h,ritmo};   // «Movimiento especial»: km/h × horas, y el ritmo lo multiplica
  return {kmd:RITMOS[ritmo.i][2]/8*(o.modo==='montura'?o.h+1:o.h),h:o.h,ritmo};   // en montura, 1 de las horas cuenta doble (galope, y luego necesita un descanso)
}
/* Orientarse en un tramo: Sabiduría (Supervivencia) contra la CD del terreno, +5 con un mapa preciso de la zona (Manual del Jugador, «Mapa»), con ventaja a ritmo lento y desventaja a ritmo rápido.
   null si siguen un camino: ahí no se pierden. Si fallan, el tramo se alarga 1d6 × 10 % */
const MAPA_BON=5;
function orientarse(s,o){const m=marcha(s,o).ritmo;return s.c?null:{cd:terreno(s.t).ori,bon:o.mapa?MAPA_BON:0,modo:m&&m.k==='lento'?'ventaja':m&&m.k==='rapido'?'desventaja':''};}
/* lo que han de sacar en total sin contar el mapa; y el resultado de una tirada digital: ds los d20, mod su Supervivencia, ayuda: le ayudan (ventaja, que con la desventaja se anula) */
const necesitan=q=>q.cd-q.bon,conAyuda=(q,ayuda)=>{const n=(q.modo==='ventaja'||ayuda?1:0)-(q.modo==='desventaja'?1:0);return n>0?'max':n<0?'min':'';};
/* la tirada de un tramo cuenta si no es por un camino */
const extra=s=>!s.c&&s.ori>0?s.ori/10:0;
/* apunta cómo fue orientarse en el tramo i (0-6), o lo borra con null */
function apunta(r,i,v){return {...r,t:r.t.map((s,k)=>{if(k!==i)return s;const {ori,...m}=s;return v==null?m:{...m,ori:v};})};}
/* la ruta como estaba prevista, sin tiradas; null si ninguna la ha alargado */
function plan(r){return r.t.some(extra)?{...r,t:r.t.map(({ori,...m})=>m)}:null;}
/* lo peor que puede pasar: un 6 en cada tramo sin camino que quede por tirar. null si no queda ninguno */
function perdidos(r,e){const q=s=>!s.c&&s.ori==null;return calcula(r,e)&&r.t.some(q)?calcula({...r,t:r.t.map(s=>q(s)?{...s,ori:6}:s)},e):null;}
/* Todo lo de una ruta con la escala e de su mapa. null si faltan puntos, o si falta la escala y algún tramo no tiene sus km a mano.
   {km, tramos:[{km (con lo que se hayan perdido), largo: sin perderse, extra, mano, ter, kmd, ritmo, dias, barco}], terrenos:[{ter, km, pc}] de más a menos, jornadas:[{n, km, h, ter:[claves], fin: punto al que se llega} | {n, parada: punto}], noches:[{x, y}],
    dias: de calendario, marcha: jornadas de viaje con decimales, ultimas: horas de la última jornada, cans: CD de Constitución de cada hora pasada de 8, sum: suministros(…)} */
function calcula(r,e){
  if(!r||r.p.length<2)return null;
  const tramos=[];
  for(let i=0;i<r.t.length;i++){const s=r.t[i],largo=s.km||distancia(r.p[i],r.p[i+1],e);if(largo==null)return null;const m=marcha(s,r.o),km=largo*(1+extra(s));tramos.push({km,largo,extra:extra(s),mano:!!s.km,ter:terreno(s.t),kmd:m.kmd,h:m.h,ritmo:m.ritmo,barco:!!m.barco,dias:km/m.kmd});}
  const jornadas=[],noches=[];let j=null,usado=0;const EPS=1e-6;
  const cierra=()=>{if(j){jornadas.push(j);j=null;}usado=0;};
  tramos.forEach((t,i)=>{
    const a=r.p[i],b=r.p[i+1];let hecho=0;
    while(t.dias-hecho>EPS){
      if(!j)j={n:jornadas.length+1,km:0,h:0,ter:[],barco:false};
      const d=Math.min(1-usado,t.dias-hecho);hecho+=d;usado+=d;j.km+=d*t.kmd;j.h+=d*t.h;if(!j.ter.includes(t.ter.k))j.ter.push(t.ter.k);if(!t.barco)j.tierra=true;
      if(usado>1-EPS){const f=Math.min(1,hecho/t.dias);if(f>1-EPS)j.fin=i+1;if(i<tramos.length-1||f<1-EPS)noches.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});cierra();}
    }
    if(b.d&&i<tramos.length-1){   // una parada acaba la jornada; se sale otra vez la mañana siguiente a los días de descanso
      if(j){j.fin=i+1;noches.push({x:b.x,y:b.y});cierra();}
      for(let k=0;k<b.d;k++)jornadas.push({n:jornadas.length+1,parada:i+1});
    }
  });
  if(j){j.fin=r.p.length-1;cierra();}
  const km=tramos.reduce((s,t)=>s+t.km,0),por=new Map();for(const t of tramos)por.set(t.ter.k,(por.get(t.ter.k)||0)+t.km);
  const terrenos=[...por].map(([k,v])=>({ter:terreno(k),km:v,pc:km?v/km*100:0})).sort((a,b)=>b.km-a.km),ult=jornadas[jornadas.length-1];
  const cans=[];if(r.o.modo!=='aire'&&tramos.some(t=>!t.barco))for(let h=9;h<=r.o.h;h++)cans.push(10+h-8);
  return {km,tramos,terrenos,jornadas,noches,dias:jornadas.length,marcha:tramos.reduce((s,t)=>s+t.dias,0),ultimas:ult&&ult.h||0,cans,sum:suministros(jornadas.length+r.o.mar,r.o)};
}
/* los animales que hay que alimentar: una montura por persona o los de tiro de cada vehículo, más los de carga */
const tiro=o=>o.modo==='montura'?o.per:o.modo==='carro'?o.veh*VEHICULOS.find(x=>x[0]===o.carro)[1]:0,animales=o=>tiro(o)+o.ani;
/* los kg que cabe llevar en los vehículos y en los animales de carga (mulas); 0 si no hay. En las monturas no se cuenta: llevan además al jinete y su equipo */
const capacidad=o=>(o.modo==='carro'?o.veh*VEHICULOS.find(x=>x[0]===o.carro)[2]:0)+o.ani*MULA;
/* Suministros teóricos de n días: todo el mundo come su ración y bebe su agua, y cada animal su alimento y la suya, sin contar con forrajear.
   kg: la comida; kgAgua: lo que sumaría llevar toda el agua (1 kg por litro); cap: lo que se puede cargar */
function suministros(n,o){
  const ani=animales(o),rac=n*o.per,agua=n*o.per*SUM.agua,pienso=n*ani*SUM.aniKg,aguaAni=n*ani*SUM.aniAgua;
  return {dias:n,ani,rac,racKg:rac*SUM.racKg,racPo:rac*SUM.racPo,agua,pienso,piensoPo:n*ani*SUM.aniPo,aguaAni,aguaDia:o.per*SUM.agua+ani*SUM.aniAgua,kg:rac*SUM.racKg+pienso,kgAgua:agua+aguaAni,cap:capacidad(o)};
}
/* ¿van a y b del mismo sitio al mismo sitio? (alternativas que se comparan) */
function mismas(a,b){
  const cerca=(p,q)=>!!p&&!!q&&(p.id&&q.id?p.id===q.id:Math.hypot(p.x-q.x,p.y-q.y)<1.5);
  return a.mapa===b.mapa&&a.p.length>1&&b.p.length>1&&cerca(a.p[0],b.p[0])&&cerca(a.p[a.p.length-1],b.p[b.p.length-1]);
}
g.Viajes={RITMOS,TERRENOS,MODOS,BARCOS,VEHICULOS,OPC,SUM,MAX_RUTAS,MAX_PUNTOS,terreno,normEscala,normOpciones,normRuta,normRutas,pon,parte,quita,mueve,distancia,escalaDe,calcula,orientarse,necesitan,conAyuda,apunta,plan,perdidos,animales,suministros,mismas};
})(window);
