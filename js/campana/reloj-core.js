
/* Reloj de campaña y calendario del mundo. Una sola capa de calendario para toda la app (reloj, fecha del mundo de sesiones y eventos, La Crónica,
   planificador, diario): hay tres calendarios y la campaña elige uno, que se guarda dentro del propio reloj (campo «cal» de camp-reloj-v1, que
   viaja en la clave cfg:reloj y por tanto también lo leen los jugadores).
   - «harptos» (por defecto, y lo único que había): Reinos Olvidados, 12 meses de 30 días (3 decenas), 5 fiestas entre meses y el Escudo-encuentro
     cada 4 años (año divisible entre 4); era DR.
   - «gregoriano»: 12 meses reales (febrero de 28 o 29 días; bisiesto cada 4 años salvo siglos no divisibles entre 400), con semana de 7 días.
   - «propio»: el máster define los meses (nombre y días), los días de la semana y, si quiere, el nombre de la era. Sin años bisiestos ni fiestas.
   El tiempo es un número de minutos desde el 1.º del primer mes del año 0 (el día 0 del calendario). Las fechas ya guardadas en Harptos no cambian
   (sin «cal» el reloj es Harptos); cambiar de calendario conserva los minutos y reinterpreta la fecha. El calendario activo (usarCalendario) lo fija quien
   carga el reloj; todas las funciones de fecha de esta capa lo siguen. */
(function(g){
const MESES_H=[['Hammer','Martillo','invierno'],['Alturiak','Alturiak','invierno'],['Ches','Ches','primavera'],['Tarsakh','Tarsakh','primavera'],['Mirtul','Mirtul','primavera'],['Kythorn','Kythorn','verano'],['Flamerule','Flamerule','verano'],['Eleasis','Eleasis','verano'],['Eleint','Eleint','otoño'],['Marpenoth','Marpenoth','otoño'],['Uktar','Uktar','otoño'],['Nightal','Nightal','invierno']].map(m=>[...m,30]);
// fiestas: «tras» = mes (1-12) después del cual caen; «est» = estación en la que cuentan
const FIESTAS_H=[{k:'midwinter',n:'Pleno Invierno',tras:1,est:'invierno'},{k:'greengrass',n:'Hierba Verde',tras:2,est:'primavera'},{k:'midsummer',n:'Pleno Verano',tras:7,est:'verano'},{k:'shieldmeet',n:'Escudo-encuentro',tras:7,est:'verano',bisiesto:true},{k:'highharvest',n:'Alta Cosecha',tras:9,est:'otoño'},{k:'moon',n:'Fiesta de la Luna',tras:11,est:'otoño'}];
const MESES_G=[['January','enero','invierno',31],['February','febrero','invierno',28],['March','marzo','primavera',31],['April','abril','primavera',30],['May','mayo','primavera',31],['June','junio','verano',30],['July','julio','verano',31],['August','agosto','verano',31],['September','septiembre','otoño',30],['October','octubre','otoño',31],['November','noviembre','otoño',30],['December','diciembre','invierno',31]];
const SEMANA_G=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const ESTACIONES=['invierno','primavera','verano','otoño'];
const MES_MAX=36,DIA_MAX=400,SEM_MAX=14;   // topes del calendario propio
const mod=(a,b)=>((a%b)+b)%b;
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const calStr=(v,n)=>typeof v==='string'?v.replace(/[\r\n\t]+/g,' ').trim().slice(0,n):'';

/* ---- configuración del calendario: {modo:'harptos'} | {modo:'gregoriano'} | {modo:'propio',meses:[{n,d}],semana:[nombres],era} ---- */
function calNorm(c){
  if(!c||typeof c!=='object')return {modo:'harptos'};
  if(c.modo==='gregoriano')return {modo:'gregoriano'};
  if(c.modo==='propio'){
    const meses=(Array.isArray(c.meses)?c.meses:[]).slice(0,MES_MAX).map(m=>({n:calStr(m&&m.n,40),d:Math.max(1,Math.min(DIA_MAX,Math.floor(+(m&&m.d))||30))})).filter(m=>m.n);
    if(!meses.length)return {modo:'harptos'};   // un calendario propio sin meses no existe: se queda el de siempre
    return {modo:'propio',meses,semana:(Array.isArray(c.semana)?c.semana:[]).slice(0,SEM_MAX).map(s=>calStr(s,30)).filter(Boolean),era:calStr(c.era,12)};
  }
  return {modo:'harptos'};
}
const calIgual=(a,b)=>JSON.stringify(calNorm(a))===JSON.stringify(calNorm(b));

/* ---- motor de un calendario: todo lo que depende de cómo se cuentan los años, los meses y los días ---- */
const MOTORES=new Map();
function motor(cfg){
  cfg=calNorm(cfg);const clave=JSON.stringify(cfg);
  if(MOTORES.has(clave))return MOTORES.get(clave);
  let MESES,FIESTAS,bis,diasMes,antes,semana,era,nombre,anioMedio,sem;
  if(cfg.modo==='gregoriano'){
    MESES=MESES_G;FIESTAS=[];nombre='Calendario gregoriano';era='';semana=SEMANA_G;anioMedio=365.2425;
    bis=a=>mod(a,4)===0&&(mod(a,100)!==0||mod(a,400)===0);
    diasMes=(m,a)=>m===2?(bis(a)?29:28):(MESES_G[m-1]||[0,0,0,0])[3];
    // días de los años anteriores a «a» (el año 0 es bisiesto); para a≤0 es negativo
    antes=a=>a>0?365*a+Math.floor((a-1)/4)-Math.floor((a-1)/100)+Math.floor((a-1)/400)+1:-(365*-a+Math.floor(-a/4)-Math.floor(-a/100)+Math.floor(-a/400))||0;
    sem=dia=>mod(dia+5,7);   // el 1 de enero del año 0 (proléptico) fue sábado
  }else if(cfg.modo==='propio'){
    const D=cfg.meses.reduce((s,m)=>s+m.d,0);let off=0;
    MESES=cfg.meses.map(m=>{const e=ESTACIONES[Math.min(3,Math.floor(off*4/D))];off+=m.d;return [m.n,m.n,e,m.d];});
    FIESTAS=[];nombre='Calendario propio';era=cfg.era;semana=cfg.semana;anioMedio=D;
    bis=()=>false;diasMes=m=>(cfg.meses[m-1]||{d:0}).d;antes=a=>a*D||0;
    sem=semana.length?dia=>mod(dia,semana.length):null;
  }else{
    MESES=MESES_H;FIESTAS=FIESTAS_H;nombre='Calendario de Harptos';era='DR';semana=[];anioMedio=365.25;
    bis=a=>mod(a,4)===0;diasMes=m=>m>=1&&m<=12?30:0;
    antes=a=>a>0?365*a+Math.floor((a-1)/4)+1:-(365*-a+Math.floor(-a/4))||0;   // el año 0 es bisiesto
    sem=null;
  }
  const tramos=a=>{const t=[];MESES.forEach((m,i)=>{t.push({mes:i+1,n:diasMes(i+1,a)});for(const f of FIESTAS)if(f.tras===i+1&&(!f.bisiesto||bis(a)))t.push({fiesta:f,n:1});});return t;};
  const diasAnio=a=>tramos(a).reduce((s,t)=>s+t.n,0);
  const diasMesMax=Math.max(...MESES.map((m,i)=>diasMes(i+1,4)),...MESES.map((m,i)=>diasMes(i+1,1)));
  const e={cfg,modo:cfg.modo,MESES,FIESTAS,bis,diasMes,antes,semana,era,nombre,anioMedio,tramos,diasAnio,diasMesMax,
    sem:sem?dia=>semana[sem(dia)]||'':()=>''};
  MOTORES.set(clave,e);return e;
}
let E=motor(null);
/* el calendario activo de la campaña (lo fija quien carga el reloj: usarCalendario(reloj.cal)); sin configuración, Harptos */
function usarCalendario(cfg){E=motor(cfg);return E.cfg;}
const calendario=()=>E.cfg;

/* ---- fechas del reloj ---- */
/* día absoluto (0 = el 1.º del primer mes del año 0) → fecha */
function fechaE(X,dia){
  dia=Math.floor(dia);let a=Math.floor(dia/X.anioMedio);while(X.antes(a)>dia)a--;while(X.antes(a+1)<=dia)a++;
  let r=dia-X.antes(a);
  for(const t of X.tramos(a)){
    if(r<t.n){
      if(t.fiesta)return {anio:a,fiesta:t.fiesta.k,nombre:t.fiesta.n,estacion:t.fiesta.est,dia:1,decena:0};
      const m=X.MESES[t.mes-1],o={anio:a,mes:t.mes,dia:r+1,decena:X.modo==='harptos'?Math.floor(r/10)+1:0,nombre:m[1],estacion:m[2]},s=X.sem(dia);
      if(s)o.sem=s;
      return o;
    }
    r-=t.n;
  }
  return null;
}
/* {anio,mes,dia} o {anio,fiesta} → día absoluto */
function aDiaE(X,f){
  let r=X.antes(f.anio);
  for(const t of X.tramos(f.anio)){
    if(f.fiesta&&t.fiesta&&t.fiesta.k===f.fiesta)return r;
    if(!f.fiesta&&t.mes===f.mes)return r+Math.min(t.n,Math.max(1,f.dia|0))-1;
    r+=t.n;
  }
  return NaN;
}
const fecha=dia=>fechaE(E,dia);
const aDia=f=>aDiaE(E,f);
const bis=a=>E.bis(a);
const diasAnio=a=>E.diasAnio(a);
const diasMes=(m,a)=>E.diasMes(m,a);
const diasMesMax=()=>E.diasMesMax;
const eraSuf=()=>E.era?' '+E.era:'';
/* «1 de Martillo, 1492 DR», «Pleno Invierno, 1491 DR»; con semana, «Sábado 1 de enero, 2026» */
function texto(f){
  const pre=f.sem?cap(f.sem)+' ':'';
  return pre+(f.fiesta?`${f.nombre}, ${f.anio}${eraSuf()}`:`${f.dia} de ${f.nombre}, ${f.anio}${eraSuf()}`);
}
const p2=n=>String(n).padStart(2,'0');
function hora(min){const m=((Math.floor(min)%1440)+1440)%1440;return p2(Math.floor(m/60))+':'+p2(m%60);}
function norm(o){
  o=o&&typeof o==='object'?o:{};
  const n=v=>Number.isFinite(+v)?Math.max(0,Math.floor(+v)):0;
  const r={min:n(o.min),inicio:n(o.inicio),ult:o.ult==null||o.ult===''?null:n(o.ult),
    clima:typeof o.clima==='string'?o.clima.slice(0,200):'',
    log:(Array.isArray(o.log)?o.log:[]).slice(-60).map(x=>({m:n(x&&x.m),q:String(x&&x.q||'').slice(0,60),d:Number.isFinite(+(x&&x.d))?Math.trunc(+x.d):0}))};   // d negativo = retroceso
  const cal=calNorm(o.cal);if(cal.modo!=='harptos')r.cal=cal;   // solo si no es Harptos: los relojes de siempre no cambian
  return r;
}
/* reloj nuevo en esa fecha (la hora, por defecto las 8). «cal» (opcional) es el calendario en el que se entiende la fecha y se queda en el reloj */
function nuevo(anio,mes,dia,h,cal){
  const X=cal===undefined?E:motor(cal),t=aDiaE(X,{anio,mes,dia})*1440+(h==null?8:h)*60,o={min:t,inicio:t};
  if(cal!==undefined)o.cal=cal;
  return norm(o);
}
/* suma tiempo (minutos) con un motivo; «largo» marca el inicio de un descanso largo */
function sumar(r,min,motivo,largo){
  min=Math.floor(+min);const s=norm(r);if(!Number.isFinite(min)||min<=0)return s;
  if(largo)s.ult=s.min;s.min+=min;s.log.push({m:s.min,q:String(motivo||'').slice(0,60),d:min});s.log=s.log.slice(-60);return s;
}
/* retrocede el reloj (minutos) con un motivo. Tope: no pasa de la fecha y hora de inicio de la campaña (r.inicio); si piden más, retrocede hasta ahí.
   Si el retroceso deshace el comienzo del último descanso largo, el reloj lo olvida (vuelve a estar disponible). Pasa por el mismo camino que sumar
   (devuelve el reloj nuevo; quien llama lo guarda igual con relPon) y apunta el movimiento en el registro con la duración en negativo */
function restar(r,min,motivo){
  min=Math.floor(+min);const s=norm(r);if(!Number.isFinite(min)||min<=0)return s;
  const q=Math.min(min,Math.max(0,s.min-s.inicio));if(q<=0)return s;
  s.min-=q;if(s.ult!=null&&s.ult>=s.min)s.ult=null;
  s.log.push({m:s.min,q:String(motivo||'Retroceso').slice(0,60),d:-q});s.log=s.log.slice(-60);return s;
}
/* cuántos minutos se pueden retroceder hoy (hasta el inicio de la campaña) */
const puedeRestar=r=>{const s=norm(r);return Math.max(0,s.min-s.inicio);};
const corto=r=>sumar(r,60,'Descanso corto');
const largo=r=>sumar(r,480,'Descanso largo',true);
/* ¿cuándo puede empezar el siguiente descanso largo? (24 h después de que empezara el anterior) */
function proximoLargo(r){const s=norm(r);return s.ult==null?null:s.ult+1440;}
const puedeLargo=r=>{const p=proximoLargo(r);return p==null||norm(r).min>=p;};
function desc(min){min=Math.floor(min);const d=Math.floor(min/1440),h=Math.floor(min%1440/60),m=min%60;return [d&&d+' d',h&&h+' h',m&&m+' min'].filter(Boolean).join(' ')||'0';}
// clima por estación: tabla d20 (la tirada la pone quien llama)
const CLIMA={
  invierno:['Ventisca','Ventisca','Nevada fuerte','Nevada fuerte','Nevada','Nevada','Nieve ligera','Frío intenso y despejado','Frío intenso y despejado','Gris y frío','Gris y frío','Niebla helada','Nublado y frío','Nublado y frío','Cielo despejado y frío','Cielo despejado y frío','Aguanieve','Aguanieve','Helada con viento fuerte','Día soleado y gélido'],
  primavera:['Tormenta con granizo','Tormenta','Lluvia fuerte','Lluvia fuerte','Lluvia','Lluvia','Llovizna','Llovizna','Niebla matinal','Nublado','Nublado','Fresco y despejado','Fresco y despejado','Templado y soleado','Templado y soleado','Templado y soleado','Viento fuerte','Viento fuerte','Arcoíris tras la lluvia','Día radiante'],
  verano:['Tormenta violenta','Tormenta eléctrica','Tormenta eléctrica','Chaparrón','Chaparrón','Bochorno y nubes de tormenta','Bochorno','Calor sofocante','Calor sofocante','Soleado y caluroso','Soleado y caluroso','Soleado','Soleado','Despejado y agradable','Despejado y agradable','Despejado y agradable','Brisa fresca','Brisa fresca','Neblina de calor','Ola de calor'],
  otoño:['Tormenta de otoño','Tormenta de otoño','Lluvia fuerte','Lluvia fuerte','Lluvia','Lluvia','Llovizna','Llovizna','Niebla espesa','Niebla espesa','Nublado','Nublado','Nublado y ventoso','Fresco y despejado','Fresco y despejado','Fresco y despejado','Viento fuerte','Viento fuerte','Primeras heladas','Día dorado y soleado']
};
const clima=(est,d20)=>{const t=CLIMA[est]||CLIMA.primavera;return t[Math.min(19,Math.max(0,(d20|0)-1))];};
/* ---- Fecha del mundo (La Crónica: sesiones y eventos de la campaña) ----
   Forma: {a,m,d} (día d del mes m, año a; cuántos meses y días tiene cada uno lo dice el calendario de la campaña: en Harptos, de 1 a 30 y 12 meses) o
   {a,f} (una fiesta: f = clave de las fiestas del calendario, solo Harptos; el Escudo-encuentro solo en años bisiestos). El año puede ser negativo
   (trasfondo antiguo): de -9999 a 9999. El día absoluto es el mismo que el del reloj (0 = el 1.º del primer mes del año 0) y vale también para años
   negativos. Lo que no es una fecha válida (null, mes que no existe, fiesta que no toca…) se ordena al final. */
const FM_MIN=-9999,FM_MAX=9999;
const fmEnt=v=>typeof v==='number'?v:typeof v==='string'&&/^\s*-?\d+\s*$/.test(v)?+v:NaN;
function fmNorm(x){
  if(!x||typeof x!=='object')return null;
  const a=fmEnt(x.a);if(!Number.isInteger(a)||a<FM_MIN||a>FM_MAX)return null;
  if(x.f!=null&&x.f!==''){const f=E.FIESTAS.find(y=>y.k===x.f);return f&&(!f.bisiesto||E.bis(a))?{a,f:f.k}:null;}
  const m=fmEnt(x.m),d=fmEnt(x.d);
  return Number.isInteger(m)&&m>=1&&m<=E.MESES.length&&Number.isInteger(d)&&d>=1&&d<=E.diasMes(m,a)?{a,m,d}:null;
}
const fmValida=x=>fmNorm(x)!==null;
/* fecha del mundo → día absoluto (NaN si no es válida) */
function fmDia(x){
  const f=fmNorm(x);if(!f)return NaN;
  let r=E.antes(f.a);
  for(const t of E.tramos(f.a)){if(f.f?t.fiesta&&t.fiesta.k===f.f:t.mes===f.m)return r+(f.f?0:f.d-1);r+=t.n;}
  return NaN;
}
/* día absoluto → fecha del mundo (null fuera de rango) */
function fmDeDia(n){
  n=Math.floor(+n);if(!Number.isFinite(n))return null;
  let a=Math.floor(n/E.anioMedio);while(E.antes(a)>n)a--;while(E.antes(a+1)<=n)a++;
  if(a<FM_MIN||a>FM_MAX)return null;
  let r=n-E.antes(a);
  for(const t of E.tramos(a)){if(r<t.n)return t.fiesta?{a,f:t.fiesta.k}:{a,m:t.mes,d:r+1};r-=t.n;}
  return null;
}
/* la fecha del mundo que marca el reloj de la campaña (estado de camp-reloj-v1), o null sin reloj */
const fmDeReloj=r=>r&&typeof r==='object'?fmDeDia(Math.floor(norm(r).min/1440)):null;
/* -1, 0 o 1; las no válidas van detrás de las válidas (y empatan entre sí) */
function fmCmp(a,b){const x=fmDia(a),y=fmDia(b),vx=!Number.isNaN(x),vy=!Number.isNaN(y);if(!vx||!vy)return vx===vy?0:vx?-1:1;return x<y?-1:x>y?1:0;}
const fmIgual=(a,b)=>fmValida(a)&&fmCmp(a,b)===0;
/* copia ordenada por fecha del mundo (estable); «de» saca la fecha de cada elemento */
const fmOrdenar=(lista,de)=>{de=typeof de==='function'?de:(x=>x);return (Array.isArray(lista)?lista:[]).slice().sort((p,q)=>fmCmp(de(p),de(q)));};
/* días de a a b (negativo si b es anterior); null si alguna no es válida */
const fmEntre=(a,b)=>{const x=fmDia(a),y=fmDia(b);return Number.isNaN(x)||Number.isNaN(y)?null:y-x;};
/* ¿es un rango válido? inicio válido y, si hay fin, válido y no anterior al inicio */
const fmRangoOk=(ini,fin)=>fmValida(ini)&&(fin==null||(fmValida(fin)&&fmCmp(fin,ini)>=0));
const fmNombre=f=>f.f?E.FIESTAS.find(y=>y.k===f.f).n:E.MESES[f.m-1][1];
const fmSinEra=f=>(f.f?fmNombre(f):f.d+' de '+fmNombre(f))+', '+f.a;
/* «2 de Mirtul, 1492 DR» / «Pleno Verano, 1492 DR»; '' si no es válida */
function fmTexto(x){const f=fmNorm(x);return f?fmSinEra(f)+eraSuf():'';}
/* «2 Mirtul» / «Pleno Verano» (sin año) */
function fmCorta(x){const f=fmNorm(x);return f?(f.f?fmNombre(f):f.d+' '+fmNombre(f)):'';}
/* rango legible: «1 de Ches, 1470 – 20 de Eleint, 1478 DR», «13 Kythorn – 2 de Flamerule, 1492 DR», «2–3 de Mirtul, 1492 DR» */
function fmRango(a,b){
  const x=fmNorm(a),y=fmNorm(b);if(!x)return '';
  if(!y||fmCmp(x,y)===0)return fmTexto(x);
  if(x.a!==y.a)return fmSinEra(x)+' – '+fmTexto(y);
  if(x.f||y.f||x.m!==y.m)return fmCorta(x)+' – '+fmTexto(y);
  return x.d+'–'+fmTexto(y);
}
/* las fiestas que hay en el año a (el Escudo-encuentro solo en bisiestos), para elegirlas como fecha */
const fmFiestas=a=>E.FIESTAS.filter(f=>!f.bisiesto||E.bis(fmEnt(a)));
/* quita la era del final de un texto de fecha («… 1492 DR» → «… 1492»); sin era (gregoriano), lo deja igual */
const quitaEra=t=>{const s=eraSuf(),x=String(t==null?'':t);return s&&x.endsWith(s)?x.slice(0,-s.length):x;};
const API={CLIMA,quitaEra,bis,diasAnio,diasMes,diasMesMax,fecha,aDia,texto,hora,norm,nuevo,sumar,restar,puedeRestar,corto,largo,proximoLargo,puedeLargo,desc,clima,
  fmNorm,fmValida,fmDia,fmDeDia,fmDeReloj,fmCmp,fmIgual,fmOrdenar,fmEntre,fmRangoOk,fmTexto,fmCorta,fmRango,fmFiestas,
  calNorm,calIgual,usarCalendario,calendario,era:()=>E.era,semana:()=>E.semana.slice(),nombreCalendario:()=>E.nombre,
  /* lo que enseña un calendario cualquiera (no solo el activo): sus meses [inglés, nombre, estación, días], el día más largo, la era y el nombre; para el formulario del reloj */
  infoCalendario:cfg=>{const X=motor(cfg);return {modo:X.modo,meses:X.MESES,diasMesMax:X.diasMesMax,era:X.era,nombre:X.nombre,semana:X.semana.slice()};},
  LIMITES:{meses:MES_MAX,dias:DIA_MAX,semana:SEM_MAX}};
Object.defineProperty(API,'MESES',{get:()=>E.MESES,enumerable:true});     // los del calendario activo: [nombre en inglés, nombre, estación, días]
Object.defineProperty(API,'FIESTAS',{get:()=>E.FIESTAS,enumerable:true}); // las del calendario activo (solo Harptos tiene)
g.Harptos=API;
})(typeof window!=='undefined'?window:globalThis);
