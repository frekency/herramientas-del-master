
/* Reloj de campaña con el calendario de Harptos (Reinos Olvidados): 12 meses de 30 días (3 decenas), 5 fiestas entre meses
   y el Escudo-encuentro cada 4 años (año divisible entre 4). El tiempo es un número de minutos desde el 1.º de Martillo del año 0 DR. */
(function(g){
const MESES=[['Hammer','Martillo','invierno'],['Alturiak','Alturiak','invierno'],['Ches','Ches','primavera'],['Tarsakh','Tarsakh','primavera'],['Mirtul','Mirtul','primavera'],['Kythorn','Kythorn','verano'],['Flamerule','Flamerule','verano'],['Eleasis','Eleasis','verano'],['Eleint','Eleint','otoño'],['Marpenoth','Marpenoth','otoño'],['Uktar','Uktar','otoño'],['Nightal','Nightal','invierno']];
// fiestas: «tras» = mes (1-12) después del cual caen; «est» = estación en la que cuentan
const FIESTAS=[{k:'midwinter',n:'Pleno Invierno',tras:1,est:'invierno'},{k:'greengrass',n:'Hierba Verde',tras:2,est:'primavera'},{k:'midsummer',n:'Pleno Verano',tras:7,est:'verano'},{k:'shieldmeet',n:'Escudo-encuentro',tras:7,est:'verano',bisiesto:true},{k:'highharvest',n:'Alta Cosecha',tras:9,est:'otoño'},{k:'moon',n:'Fiesta de la Luna',tras:11,est:'otoño'}];
const bis=a=>a%4===0;
const diasAnio=a=>bis(a)?366:365;
const antes=a=>a<=0?0:365*a+Math.floor((a-1)/4)+1;   // días de todos los años anteriores a «a» (el año 0 es bisiesto)
function tramos(a){
  const t=[];
  MESES.forEach((m,i)=>{t.push({mes:i+1,n:30});for(const f of FIESTAS)if(f.tras===i+1&&(!f.bisiesto||bis(a)))t.push({fiesta:f,n:1});});
  return t;
}
/* día absoluto (0 = 1 de Martillo del año 0) → fecha */
function fecha(dia){
  dia=Math.floor(dia);let a=Math.floor(dia/365.25);while(antes(a)>dia)a--;while(antes(a+1)<=dia)a++;
  let r=dia-antes(a);
  for(const t of tramos(a)){
    if(r<t.n){
      if(t.fiesta)return {anio:a,fiesta:t.fiesta.k,nombre:t.fiesta.n,estacion:t.fiesta.est,dia:1,decena:0};
      const m=MESES[t.mes-1];
      return {anio:a,mes:t.mes,dia:r+1,decena:Math.floor(r/10)+1,nombre:m[1],estacion:m[2]};
    }
    r-=t.n;
  }
  return null;
}
/* {anio,mes,dia} o {anio,fiesta} → día absoluto */
function aDia(f){
  let r=antes(f.anio);
  for(const t of tramos(f.anio)){
    if(f.fiesta&&t.fiesta&&t.fiesta.k===f.fiesta)return r;
    if(!f.fiesta&&t.mes===f.mes)return r+Math.min(30,Math.max(1,f.dia|0))-1;
    r+=t.n;
  }
  return NaN;
}
const p2=n=>String(n).padStart(2,'0');
function texto(f){return f.fiesta?`${f.nombre}, ${f.anio} DR`:`${f.dia} de ${f.nombre}, ${f.anio} DR`;}
function hora(min){const m=((Math.floor(min)%1440)+1440)%1440;return p2(Math.floor(m/60))+':'+p2(m%60);}
function norm(o){
  o=o&&typeof o==='object'?o:{};
  const n=v=>Number.isFinite(+v)?Math.max(0,Math.floor(+v)):0;
  return {min:n(o.min),inicio:n(o.inicio),ult:o.ult==null||o.ult===''?null:n(o.ult),
    clima:typeof o.clima==='string'?o.clima.slice(0,200):'',
    log:(Array.isArray(o.log)?o.log:[]).slice(-60).map(x=>({m:n(x&&x.m),q:String(x&&x.q||'').slice(0,60),d:n(x&&x.d)}))};
}
const nuevo=(anio,mes,dia,h)=>{const d=aDia({anio,mes,dia});return norm({min:d*1440+(h==null?8:h)*60,inicio:d*1440+(h==null?8:h)*60});};
/* suma tiempo (minutos) con un motivo; «largo» marca el inicio de un descanso largo */
function sumar(r,min,motivo,largo){
  min=Math.floor(+min);const s=norm(r);if(!Number.isFinite(min)||min<=0)return s;
  if(largo)s.ult=s.min;s.min+=min;s.log.push({m:s.min,q:String(motivo||'').slice(0,60),d:min});s.log=s.log.slice(-60);return s;
}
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
   Forma: {a,m,d} (día d de 1 a 30 del mes m de 1 a 12, año a) o {a,f} (una fiesta: f = clave de FIESTAS; el Escudo-encuentro solo en años
   bisiestos). El año puede ser negativo (trasfondo antiguo): de -9999 a 9999. El día absoluto es el mismo que el del reloj (0 = 1 de Martillo
   del año 0 DR) y vale también para años negativos. Lo que no es una fecha válida (null, mes 13, fiesta que no toca…) se ordena al final. */
const FM_MIN=-9999,FM_MAX=9999;
const fmEnt=v=>typeof v==='number'?v:typeof v==='string'&&/^\s*-?\d+\s*$/.test(v)?+v:NaN;
const fmAntes=a=>a>0?antes(a):-(365*-a+Math.floor(-a/4));   // días de los años anteriores a «a»; para a≤0, negativo (de a a -1)
function fmNorm(x){
  if(!x||typeof x!=='object')return null;
  const a=fmEnt(x.a);if(!Number.isInteger(a)||a<FM_MIN||a>FM_MAX)return null;
  if(x.f!=null&&x.f!==''){const f=FIESTAS.find(y=>y.k===x.f);return f&&(!f.bisiesto||bis(a))?{a,f:f.k}:null;}
  const m=fmEnt(x.m),d=fmEnt(x.d);
  return Number.isInteger(m)&&m>=1&&m<=12&&Number.isInteger(d)&&d>=1&&d<=30?{a,m,d}:null;
}
const fmValida=x=>fmNorm(x)!==null;
/* fecha del mundo → día absoluto (NaN si no es válida) */
function fmDia(x){
  const f=fmNorm(x);if(!f)return NaN;
  let r=fmAntes(f.a);
  for(const t of tramos(f.a)){if(f.f?t.fiesta&&t.fiesta.k===f.f:t.mes===f.m)return r+(f.f?0:f.d-1);r+=t.n;}
  return NaN;
}
/* día absoluto → fecha del mundo (null fuera de rango) */
function fmDeDia(n){
  n=Math.floor(+n);if(!Number.isFinite(n))return null;
  let a=Math.floor(n/365.25);while(fmAntes(a)>n)a--;while(fmAntes(a+1)<=n)a++;
  if(a<FM_MIN||a>FM_MAX)return null;
  let r=n-fmAntes(a);
  for(const t of tramos(a)){if(r<t.n)return t.fiesta?{a,f:t.fiesta.k}:{a,m:t.mes,d:r+1};r-=t.n;}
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
const fmNombre=f=>f.f?FIESTAS.find(y=>y.k===f.f).n:MESES[f.m-1][1];
/* «2 de Mirtul, 1492 DR» / «Pleno Verano, 1492 DR»; '' si no es válida */
function fmTexto(x){const f=fmNorm(x);return f?(f.f?fmNombre(f):f.d+' de '+fmNombre(f))+', '+f.a+' DR':'';}
/* «2 Mirtul» / «Pleno Verano» (sin año) */
function fmCorta(x){const f=fmNorm(x);return f?(f.f?fmNombre(f):f.d+' '+fmNombre(f)):'';}
/* rango legible: «1 de Ches, 1470 – 20 de Eleint, 1478 DR», «13 Kythorn – 2 de Flamerule, 1492 DR», «2–3 de Mirtul, 1492 DR» */
function fmRango(a,b){
  const x=fmNorm(a),y=fmNorm(b);if(!x)return '';
  if(!y||fmCmp(x,y)===0)return fmTexto(x);
  if(x.a!==y.a)return fmTexto(x).replace(/ DR$/,'')+' – '+fmTexto(y);
  if(x.f||y.f||x.m!==y.m)return fmCorta(x)+' – '+fmTexto(y);
  return x.d+'–'+fmTexto(y);
}
/* las fiestas que hay en el año a (el Escudo-encuentro solo en bisiestos), para elegirlas como fecha */
const fmFiestas=a=>FIESTAS.filter(f=>!f.bisiesto||bis(fmEnt(a)));
g.Harptos={MESES,FIESTAS,CLIMA,bis,diasAnio,fecha,aDia,texto,hora,norm,nuevo,sumar,corto,largo,proximoLargo,puedeLargo,desc,clima,
  fmNorm,fmValida,fmDia,fmDeDia,fmDeReloj,fmCmp,fmIgual,fmOrdenar,fmEntre,fmRangoOk,fmTexto,fmCorta,fmRango,fmFiestas};
})(typeof window!=='undefined'?window:globalThis);
