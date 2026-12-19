// Reloj de campaña y calendario de Harptos (index.html, bloque reloj-core).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="reloj-core">([\s\S]*?)<\/script>/)[1])(window);
const H=window.Harptos;

test('el año tiene 365 días, 366 con Escudo-encuentro cada 4 años',()=>{
  assert.equal(H.diasAnio(1492),366);assert.equal(H.diasAnio(1491),365);
  assert.equal(H.aDia({anio:1493,mes:1,dia:1})-H.aDia({anio:1492,mes:1,dia:1}),366);
  assert.equal(H.aDia({anio:1492,mes:1,dia:1})-H.aDia({anio:1491,mes:1,dia:1}),365);
});
test('ida y vuelta fecha ↔ día para todo el año, bisiesto o no',()=>{
  for(const a of [1491,1492]){const ini=H.aDia({anio:a,mes:1,dia:1});
    for(let i=0;i<H.diasAnio(a);i++){const f=H.fecha(ini+i);assert.equal(f.anio,a);assert.equal(H.aDia(f),ini+i);}}
});
test('fiestas entre meses y fecha en texto',()=>{
  const f=H.fecha(H.aDia({anio:1491,mes:1,dia:30})+1);assert.equal(f.fiesta,'midwinter');assert.equal(H.texto(f),'Pleno Invierno, 1491 DR');
  const g=H.fecha(H.aDia({anio:1491,mes:1,dia:30})+2);assert.equal(g.mes,2);assert.equal(g.dia,1);
  assert.equal(H.texto(H.fecha(H.aDia({anio:1491,mes:3,dia:21}))),'21 de Ches, 1491 DR');
  assert.equal(H.fecha(H.aDia({anio:1492,mes:7,dia:30})+2).fiesta,'shieldmeet');
  assert.notEqual(H.fecha(H.aDia({anio:1491,mes:7,dia:30})+2).fiesta,'shieldmeet');
});
test('estaciones y decenas',()=>{
  assert.equal(H.fecha(H.aDia({anio:1491,mes:1,dia:1})).estacion,'invierno');
  assert.equal(H.fecha(H.aDia({anio:1491,mes:3,dia:15})).estacion,'primavera');
  assert.equal(H.fecha(H.aDia({anio:1491,mes:7,dia:15})).estacion,'verano');
  assert.equal(H.fecha(H.aDia({anio:1491,mes:10,dia:15})).estacion,'otoño');
  assert.equal(H.fecha(H.aDia({anio:1491,mes:5,dia:11})).decena,2);
  assert.equal(H.fecha(H.aDia({anio:1491,mes:3,dia:1})-1).fiesta,'greengrass');
});
test('descansos suman horas y el largo se puede repetir 24 h después',()=>{
  let r=H.nuevo(1491,3,1,8);const t0=r.min;
  r=H.corto(r);assert.equal(r.min,t0+60);
  assert.equal(H.puedeLargo(r),true);
  r=H.largo(r);assert.equal(r.min,t0+60+480);assert.equal(H.puedeLargo(r),false);
  assert.equal(H.proximoLargo(r),t0+60+1440);
  r=H.sumar(r,16*60,'Viaje');assert.equal(H.puedeLargo(r),true);
  assert.equal(r.log.length,3);
});
test('hora, duración y clima por estación',()=>{
  assert.equal(H.hora(8*60+5),'08:05');assert.equal(H.desc(1500),'1 d 1 h');
  assert.equal(H.clima('invierno',1),'Ventisca');assert.equal(H.clima('verano',20),'Ola de calor');
  for(const e of ['invierno','primavera','verano','otoño'])assert.equal(H.CLIMA[e].length,20);
});

/* ---- retroceso del reloj (restar) ---- */
// reloj en esa fecha y hora (empezó dos años antes, así que hay margen para retroceder); cuando() = su fecha y hora
const en=(a,m,d,h,cal)=>{const b=H.nuevo(a-2,1,1,0,cal);return H.sumar(b,H.aDia({anio:a,mes:m,dia:d})*1440+h*60-b.min,'Avance');};
const cuando=r=>({f:H.fecha(Math.floor(r.min/1440)),h:H.hora(r.min)});
test('restar: retrocede minutos, horas y días con motivo y lo apunta en negativo, sin tocar el original',()=>{
  const r=H.sumar(H.nuevo(1491,3,1,8),3*1440+5*60,'Viaje'),t=r.min;
  const q=H.restar(r,2*1440+30,'Corrección');
  assert.equal(q.min,t-2*1440-30);assert.equal(q.inicio,r.inicio);
  assert.deepEqual(q.log[q.log.length-1],{m:q.min,q:'Corrección',d:-(2*1440+30)});
  assert.equal(q.log.length,r.log.length+1);assert.equal(r.min,t);assert.equal(r.log.length,1);
  assert.equal(H.restar(q,60).log.at(-1).q,'Retroceso');   // motivo por defecto
  assert.equal(H.norm(q).log.at(-1).d,-(2*1440+30),'el registro conserva el signo al normalizar (se guarda y se sincroniza)');
});
test('restar: cantidades no válidas o cero no mueven nada; los minutos son enteros',()=>{
  const r=en(1491,3,10,8);
  for(const x of [0,-5,NaN,'abc',null,undefined])assert.equal(H.restar(r,x).min,r.min,String(x));
  assert.equal(H.restar(r,90.7).min,r.min-90);
});
test('restar cruza medianoche, fiestas, meses y años (calendario de Harptos)',()=>{
  // 00:00 del 1 de Ches de 1491: un minuto antes es la fiesta de Hierba Verde, a las 23:59
  let c=cuando(H.restar(en(1491,3,1,0),1));assert.equal(c.f.fiesta,'greengrass');assert.equal(c.h,'23:59');
  // 00:00 del 1 de Martillo de 1492: el último día del año anterior (30 de Nightal)
  c=cuando(H.restar(en(1492,1,1,0),1));assert.deepEqual([c.f.anio,c.f.mes,c.f.dia,c.h],[1491,12,30,'23:59']);
  // tras el Escudo-encuentro (año bisiesto) viene el 1 de Eleasis; en un año normal, Pleno Verano
  c=cuando(H.restar(en(1492,8,1,0),1440));assert.equal(c.f.fiesta,'shieldmeet');assert.equal(c.h,'00:00');
  c=cuando(H.restar(en(1491,8,1,0),1440));assert.equal(c.f.fiesta,'midsummer');
  // el mes anterior (sin fiesta de por medio) y horas que cambian de día
  c=cuando(H.restar(en(1491,4,1,12),1440));assert.deepEqual([c.f.mes,c.f.dia,c.h],[3,30,'12:00']);
  c=cuando(H.restar(en(1491,3,15,2),5*60));assert.deepEqual([c.f.mes,c.f.dia,c.h],[3,14,'21:00']);
  // días enteros hacia atrás cruzando un año bisiesto: 366 días antes del 1 de Martillo de 1493
  assert.equal(H.restar(en(1493,1,1,0),366*1440).min,en(1492,1,1,0).min);
});
test('restar tiene tope en la fecha de inicio de la campaña y puedeRestar dice cuánto cabe',()=>{
  const r=H.sumar(H.nuevo(1491,3,21,14),2*60+30,'Viaje');   // son las 16:30; empezó a las 14:00
  assert.equal(H.puedeRestar(r),150);
  const q=H.restar(r,5*60,'Corrección');
  assert.equal(q.min,r.inicio);assert.equal(q.log.at(-1).d,-150);assert.equal(H.hora(q.min),'14:00');
  assert.equal(H.puedeRestar(q),0);
  const z=H.restar(q,10);assert.equal(z.min,q.min);assert.equal(z.log.length,q.log.length,'sin nada que retroceder no se apunta nada');
  assert.equal(H.puedeRestar(null),0);
});
test('restar que deshace el comienzo del último descanso largo lo olvida; si no, lo conserva',()=>{
  const r=H.largo(H.nuevo(1491,3,1,8)),ini=r.ult;   // el descanso empezó a las 8:00 y ahora son las 16:00
  assert.equal(H.puedeLargo(r),false);
  const a=H.restar(r,480);assert.equal(a.ult,null);assert.equal(H.puedeLargo(a),true);
  const b=H.restar(r,60);assert.equal(b.ult,ini);assert.equal(H.puedeLargo(b),false);
  assert.equal(H.restar(H.sumar(r,120,'Viaje'),100).ult,ini);
});

/* ---- calendarios: Harptos (por defecto), gregoriano y propio, tras la misma capa ---- */
const usando=(cal,f)=>{H.usarCalendario(cal);try{f();}finally{H.usarCalendario(null);}};
const G={modo:'gregoriano'};
test('por defecto es Harptos y un reloj de siempre no cambia al normalizarse (compatibilidad con lo guardado)',()=>{
  assert.deepEqual(H.calendario(),{modo:'harptos'});assert.equal(H.era(),'DR');assert.equal(H.nombreCalendario(),'Calendario de Harptos');
  assert.equal(JSON.stringify(H.norm({min:1,inicio:1,ult:null,clima:'',log:[]})),'{"min":1,"inicio":1,"ult":null,"clima":"","log":[]}');
  assert.equal('cal' in H.norm({min:5}),false);assert.equal('cal' in H.norm({min:5,cal:{modo:'harptos'}}),false);
  assert.equal(H.MESES.length,12);assert.equal(H.FIESTAS.length,6);assert.equal(H.diasMesMax(),30);assert.equal(H.diasMes(12,1492),30);
  assert.equal(H.fmTexto({a:1492,m:5,d:2}),'2 de Mirtul, 1492 DR');
  assert.equal(H.quitaEra('Pleno Verano, 1492 DR'),'Pleno Verano, 1492');
});
test('calNorm: solo conoce tres modos y sanea el propio (meses, semana, era)',()=>{
  for(const x of [null,undefined,'gregoriano',5,{},{modo:'inventado'},{modo:'propio'},{modo:'propio',meses:[]},{modo:'propio',meses:[{n:'',d:3}]}])assert.deepEqual(H.calNorm(x),{modo:'harptos'},JSON.stringify(x));
  assert.deepEqual(H.calNorm({modo:'gregoriano',meses:[1]}),{modo:'gregoriano'});
  const p=H.calNorm({modo:'propio',meses:[{n:'  Alba ',d:'12'},{n:'Ocaso',d:9999},{n:'Sin días'},{n:'x'.repeat(80),d:0}],semana:[' Luna ','','Sol'],era:'  Era Nueva del Mundo '});
  assert.deepEqual(p.meses.map(m=>[m.n,m.d]),[['Alba',12],['Ocaso',400],['Sin días',30],['x'.repeat(40),30]]);
  assert.deepEqual(p.semana,['Luna','Sol']);assert.equal(p.era,'Era Nueva de');
  assert.equal(H.calNorm({modo:'propio',meses:Array.from({length:50},(_,i)=>({n:'M'+i,d:5}))}).meses.length,36);
  assert.equal(H.calIgual({modo:'propio',meses:[{n:'A',d:3}]},{modo:'propio',meses:[{n:'A',d:3}],basura:1}),true);assert.equal(H.calIgual(null,G),false);assert.equal(H.calIgual(undefined,{modo:'harptos'}),true);
});
test('un reloj guarda su calendario (solo si no es Harptos) y nuevo() no cambia el calendario activo',()=>{
  const r=H.nuevo(2026,1,1,8,G);
  assert.deepEqual(r.cal,G);assert.deepEqual(H.norm(JSON.parse(JSON.stringify(r))).cal,G);
  assert.deepEqual(H.sumar(r,60,'x').cal,G);assert.deepEqual(H.restar(H.sumar(r,60,'x'),30).cal,G);
  assert.equal(H.calendario().modo,'harptos','crear un reloj en otro calendario no cambia el activo');
  assert.equal(r.min,739982*1440+8*60,'1 de enero de 2026 (gregoriano) a las 8:00 = día 739982');
  assert.equal('cal' in H.nuevo(1492,1,1,8,{modo:'harptos'}),false);
});
test('gregoriano: años bisiestos (siglos solo si divisibles entre 400) y días de cada mes',()=>usando(G,()=>{
  assert.equal(H.era(),'');assert.equal(H.MESES.length,12);assert.equal(H.FIESTAS.length,0);assert.equal(H.diasMesMax(),31);
  for(const [a,n] of [[2023,365],[2024,366],[1900,365],[2000,366],[2100,365],[0,366],[-1,365],[-4,366],[-100,365],[-400,366]])assert.equal(H.diasAnio(a),n,'año '+a);
  assert.deepEqual([H.diasMes(2,2024),H.diasMes(2,2023),H.diasMes(2,1900),H.diasMes(2,2000),H.diasMes(4,2026),H.diasMes(12,2026)],[29,28,28,29,30,31]);
  assert.equal(H.bis(2024),true);assert.equal(H.bis(1900),false);assert.equal(H.bis(-4),true);
}));
test('gregoriano: ida y vuelta fecha ↔ día para años normales, bisiestos y negativos',()=>usando(G,()=>{
  for(const a of [-401,-100,-5,-4,-1,0,1,1900,2000,2023,2024,2100]){
    const ini=H.aDia({anio:a,mes:1,dia:1}),n=H.aDia({anio:a+1,mes:1,dia:1})-ini;
    assert.equal(n,H.diasAnio(a),'días del año '+a);
    for(let i=0;i<n;i++){const f=H.fecha(ini+i);assert.equal(f.anio,a);assert.equal(H.aDia(f),ini+i);assert.deepEqual(H.fmDeDia(ini+i),{a,m:f.mes,d:f.dia});}
  }
}));
test('gregoriano: fechas conocidas, día de la semana y texto',()=>usando(G,()=>{
  assert.equal(H.aDia({anio:2000,mes:1,dia:1}),730485);assert.equal(H.aDia({anio:2026,mes:1,dia:1}),739982);
  const f0=H.fecha(0);assert.deepEqual([f0.anio,f0.mes,f0.dia,f0.sem],[0,1,1,'sábado']);assert.equal(H.texto(f0),'Sábado 1 de enero, 0');
  assert.equal(H.fecha(730485).sem,'sábado');   // 1 de enero de 2000
  const j=H.fecha(739982);assert.equal(j.sem,'jueves');assert.equal(H.texto(j),'Jueves 1 de enero, 2026');   // 1 de enero de 2026
  assert.equal(H.fecha(739981).sem,'miércoles');   // 31 de diciembre de 2025
  assert.equal(H.fecha(H.aDia({anio:2024,mes:2,dia:29})).dia,29);
  assert.equal(H.fecha(H.aDia({anio:2024,mes:2,dia:29})+1).mes,3);assert.equal(H.fecha(H.aDia({anio:2023,mes:2,dia:28})+1).mes,3);
  for(const [m,e] of [[1,'invierno'],[2,'invierno'],[3,'primavera'],[5,'primavera'],[6,'verano'],[8,'verano'],[9,'otoño'],[11,'otoño'],[12,'invierno']])assert.equal(H.fecha(H.aDia({anio:2026,mes:m,dia:10})).estacion,e,'mes '+m);
  assert.equal(H.aDia({anio:2023,mes:2,dia:31}),H.aDia({anio:2023,mes:2,dia:28}),'un día de más se queda en el último del mes');
}));
test('gregoriano: restar cruza el cambio de año y de mes (y el 29 de febrero)',()=>usando(G,()=>{
  let c=cuando(H.restar(en(2026,1,1,0,G),1));assert.deepEqual([c.f.anio,c.f.mes,c.f.dia,c.f.sem,c.h],[2025,12,31,'miércoles','23:59']);
  c=cuando(H.restar(en(2024,3,1,0,G),1));assert.deepEqual([c.f.mes,c.f.dia,c.h],[2,29,'23:59']);
  c=cuando(H.restar(en(2023,3,1,0,G),1));assert.deepEqual([c.f.mes,c.f.dia,c.h],[2,28,'23:59']);
  c=cuando(H.restar(en(2026,5,1,6,G),7*60));assert.deepEqual([c.f.mes,c.f.dia,c.h],[4,30,'23:00']);
  const s=H.sumar(en(2024,2,28,23,G),60,'Viaje');assert.deepEqual([H.fecha(Math.floor(s.min/1440)).mes,H.fecha(Math.floor(s.min/1440)).dia,H.hora(s.min)],[2,29,'00:00']);
}));
test('gregoriano: la fecha del mundo (fm) se valida, se ordena y se escribe con este calendario',()=>usando(G,()=>{
  const F=(d,m,a)=>({a,m,d});
  assert.equal(H.fmValida(F(29,2,2024)),true);assert.equal(H.fmValida(F(29,2,2023)),false);assert.equal(H.fmValida(F(29,2,1900)),false);assert.equal(H.fmValida(F(29,2,2000)),true);
  assert.equal(H.fmValida(F(31,12,2026)),true);assert.equal(H.fmValida(F(31,4,2026)),false);assert.equal(H.fmValida(F(1,13,2026)),false);assert.equal(H.fmValida({a:2026,f:'midsummer'}),false,'no hay fiestas');
  assert.equal(H.fmDia(F(1,3,2024))-H.fmDia(F(28,2,2024)),2);assert.equal(H.fmDia(F(1,3,2023))-H.fmDia(F(28,2,2023)),1);
  assert.deepEqual(H.fmOrdenar([F(5,3,2026),F(31,12,2025),F(1,1,2026),null]),[F(31,12,2025),F(1,1,2026),F(5,3,2026),null]);
  assert.equal(H.fmTexto(F(5,3,2026)),'5 de marzo, 2026');assert.equal(H.fmCorta(F(5,3,2026)),'5 marzo');assert.equal(H.fmTexto(F(5,3,2026)).includes('DR'),false);
  assert.equal(H.fmRango(F(5,3,2026),F(7,3,2026)),'5–7 de marzo, 2026');
  assert.equal(H.fmRango(F(5,3,2026),F(7,4,2026)),'5 marzo – 7 de abril, 2026');
  assert.equal(H.fmRango(F(5,3,2025),F(7,4,2026)),'5 de marzo, 2025 – 7 de abril, 2026');
  assert.equal(H.fmEntre(F(1,1,2026),F(1,1,2027)),365);assert.equal(H.fmEntre(F(1,1,2024),F(1,1,2025)),366);
  assert.deepEqual(H.fmFiestas(2024),[]);
  const r=H.nuevo(2026,3,5,8,G);assert.deepEqual(H.fmDeReloj(r),F(5,3,2026));
  assert.equal(H.quitaEra('5 de marzo, 2026'),'5 de marzo, 2026');
}));
test('cambiar de calendario conserva los minutos y reinterpreta la fecha; volver a Harptos devuelve la de antes',()=>{
  const r=H.nuevo(1491,3,21,14),visto=H.texto(H.fecha(Math.floor(r.min/1440)));
  assert.equal(visto,'21 de Ches, 1491 DR');
  H.usarCalendario(G);
  try{
    const f=H.fecha(Math.floor(r.min/1440));assert.notEqual(H.texto(f),visto);assert.equal(f.anio,1491);   // mismos minutos, otra fecha (el calendario cuenta distinto)
    assert.equal(H.hora(r.min),'14:00');
  }finally{H.usarCalendario(null);}
  assert.equal(H.texto(H.fecha(Math.floor(r.min/1440))),visto);
  assert.equal(H.fmTexto({a:1491,m:3,d:21}),'21 de Ches, 1491 DR','las fechas guardadas en Harptos se leen igual con Harptos');
});
const P={modo:'propio',meses:[{n:'Primero',d:10},{n:'Segundo',d:20},{n:'Tercero',d:5}],semana:['Luna','Sol','Estrella'],era:'ER'};
test('propio: meses con sus días, semana propia, era y estaciones por cuartos del año',()=>usando(P,()=>{
  assert.equal(H.era(),'ER');assert.equal(H.nombreCalendario(),'Calendario propio');assert.deepEqual(H.semana(),['Luna','Sol','Estrella']);
  assert.deepEqual(H.MESES.map(m=>[m[1],m[3]]),[['Primero',10],['Segundo',20],['Tercero',5]]);assert.equal(H.FIESTAS.length,0);assert.equal(H.diasMesMax(),20);
  assert.equal(H.diasAnio(7),35);assert.equal(H.diasAnio(-3),35);assert.equal(H.bis(4),false);
  assert.equal(H.aDia({anio:7,mes:1,dia:1}),245);assert.equal(H.aDia({anio:-1,mes:1,dia:1}),-35);
  const f0=H.fecha(0);assert.deepEqual([f0.anio,f0.mes,f0.dia,f0.nombre,f0.sem,f0.estacion],[0,1,1,'Primero','Luna','invierno']);
  assert.equal(H.texto(H.fecha(10)),'Sol 1 de Segundo, 0 ER');
  const u=H.fecha(34);assert.deepEqual([u.anio,u.mes,u.dia,u.estacion],[0,3,5,'otoño']);assert.equal(H.fecha(10).estacion,'primavera');
  const n=H.fecha(35);assert.deepEqual([n.anio,n.mes,n.dia,n.sem],[1,1,1,'Estrella']);
  for(const a of [-3,0,1,6]){const ini=H.aDia({anio:a,mes:1,dia:1});for(let i=0;i<35;i++){const f=H.fecha(ini+i);assert.equal(f.anio,a);assert.equal(H.aDia(f),ini+i);}}
  assert.equal(H.aDia({anio:3,mes:2,dia:99}),H.aDia({anio:3,mes:2,dia:20}),'el día se queda en el último del mes');
}));
test('propio: la fecha del mundo se valida con sus meses y días, también en años negativos',()=>usando(P,()=>{
  const F=(d,m,a)=>({a,m,d});
  assert.equal(H.fmValida(F(20,2,1)),true);assert.equal(H.fmValida(F(21,2,1)),false);assert.equal(H.fmValida(F(5,3,1)),true);assert.equal(H.fmValida(F(6,3,1)),false);
  assert.equal(H.fmValida(F(1,4,1)),false);assert.equal(H.fmValida({a:1,f:'midsummer'}),false);
  assert.equal(H.fmDia(F(5,3,-1)),-1);assert.deepEqual(H.fmDeDia(-1),F(5,3,-1));assert.deepEqual(H.fmDeDia(35),F(1,1,1));
  assert.equal(H.fmTexto(F(5,3,3)),'5 de Tercero, 3 ER');assert.equal(H.fmRango(F(1,1,3),F(5,3,3)),'1 Primero – 5 de Tercero, 3 ER');
  assert.equal(H.fmEntre(F(1,1,1),F(1,1,2)),35);
  const r=H.restar(en(3,1,1,0,P),1);assert.deepEqual([H.fecha(Math.floor(r.min/1440)).mes,H.fecha(Math.floor(r.min/1440)).dia],[3,5]);   // medianoche del 1.º del año → último día del anterior
}));
test('propio sin semana ni era: la fecha sale sin día de la semana ni era',()=>usando({modo:'propio',meses:[{n:'Único',d:12}]},()=>{
  assert.equal(H.era(),'');assert.deepEqual(H.semana(),[]);assert.equal(H.texto(H.fecha(5)),'6 de Único, 0');assert.equal(H.fecha(5).sem,undefined);
  assert.equal(H.fecha(5).estacion,'invierno');
}));
test('infoCalendario describe cualquier calendario sin activarlo (para el formulario del reloj)',()=>{
  const g=H.infoCalendario(G),p=H.infoCalendario(P);
  assert.deepEqual([g.modo,g.meses.length,g.diasMesMax,g.era,g.semana.length],['gregoriano',12,31,'',7]);
  assert.deepEqual([p.modo,p.meses.length,p.diasMesMax,p.era],['propio',3,20,'ER']);
  assert.equal(H.infoCalendario(null).meses.length,12);assert.equal(H.calendario().modo,'harptos');
});
