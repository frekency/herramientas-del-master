// Importar una sesión completa desde un .json (index.html, bloque sesion-io-core). Puro: se prueba con notas-core y ev-core reales.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

function cargar(){
  const window={};
  for(const id of ['reloj-core','notas-core','ev-core','sesion-io-core']){   // el mismo orden que en index.html: Harptos antes que SesionIO
    const m=PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'));
    assert.ok(m,'falta <script id="'+id+'"> en index.html');
    new Function('window',m[1])(window);
  }
  assert.ok(window.SesionIO&&typeof window.SesionIO.analizar==='function','el bloque sesion-io-core no expone window.SesionIO.analizar');
  return window;
}
const bestiario={goblin:{tpl:'mod:goblin',hp:7,ac:15,ib:2},hobgoblin:{tpl:'mod:hobgoblin',hp:11,ac:18,ib:1}};
const ctxBase=(w,extra={})=>({items:[],presets:[],hoy:'2026-12-06',Notas:w.Notas,Eventos:w.Eventos,criatura:n=>bestiario[String(n).toLowerCase()]||null,...extra});
const minimo=(sesion={})=>({formato:'hdm-sesion',version:1,sesion:{nombre:'Prueba',fecha:'2026-12-12',...sesion}});

test('la plantilla de ejemplo se importa sin errores ni avisos y trae todo lo que promete',()=>{
  const w=cargar(),r=w.SesionIO.analizar(w.SesionIO.ejemplo(),ctxBase(w));
  assert.equal(r.ok,true,JSON.stringify(r.errores));
  assert.deepEqual(r.avisos,[]);
  assert.equal(r.sesion.tipo,'sesion');assert.equal(r.sesion.visibilidad,'dm');
  assert.equal(r.sesion.campos.estado,'planeada');assert.equal(r.sesion.campos.escenas.length,2);
  assert.deepEqual(r.items.map(i=>i.tipo).sort(),['lugar','lugar','mision','npc','sesion']);
  assert.equal(r.presets.length,1);
  const p=r.presets[0];
  assert.equal(p.n,'Emboscada goblin');assert.equal(p.items.length,5);   // 4 goblins + el jefe
  assert.deepEqual(p.items.slice(0,2).map(x=>x.name),['Goblin 1','Goblin 2']);
  assert.equal(p.items[0].tpl,'mod:goblin');assert.equal(p.items[0].maxHp,7);assert.equal(p.items[0].ac,15);assert.equal(p.items[0].initBonus,2);
  assert.equal(p.items[4].name,'Hobgoblin');assert.equal(p.items[4].notes,'El jefe de la banda');
  assert.equal(p.eventos.length,1);assert.equal(p.eventos[0].refuerzos[0].tpl,'mod:goblin');assert.equal(p.eventos[0].refuerzos[0].hp,7);
  /* la escena de combate y la sesión apuntan al id del preset */
  assert.deepEqual(r.sesion.campos.escenas[1].enc,[p.id]);assert.deepEqual(r.sesion.campos.encuentros,[p.id]);
});

test('cada texto de la sesión va a su campo',()=>{
  const w=cargar(),r=w.SesionIO.analizar(minimo({plan:'Plan',introduccion:'Intro',resumen:'Mío',resumenJugadores:'De ellos',estado:'jugada',escenas:[{titulo:'E1',tipo:'social',textoJugadores:'L',plan:'D',resumenJugadores:'R',mostrarResumen:true,hecha:true}]}),ctxBase(w));
  assert.equal(r.ok,true);const s=r.sesion;
  assert.equal(s.texto,'Plan');assert.equal(s.campos.lectura,'Intro');assert.equal(s.campos.resumen,'Mío');assert.equal(s.campos.publico,'De ellos');assert.equal(s.campos.estado,'jugada');
  assert.deepEqual(s.campos.escenas[0],{t:'E1',ok:true,tipo:'social',d:'D',r:'R',l:'L',enc:[],lugar:'',pnj:'',pub:true});
});

test('no se pisa nada: lo que ya existe se conserva y se enlaza, y la sesión siempre es nueva',()=>{
  const w=cargar(),N=w.Notas;
  const marta=N.norm({tipo:'npc',nombre:'Marta',texto:'La de siempre',campos:{rol:'Vieja'}}),ses=N.norm({tipo:'sesion',nombre:'Prueba',campos:{}});
  const pre={id:'enc1',n:'Emboscada',items:[{name:'Lobo',maxHp:11}]};
  const r=w.SesionIO.analizar({...minimo({escenas:[{titulo:'X',pnj:'marta',encuentros:['emboscada']}],encuentros:['EMBOSCADA']}),
    pnj:[{nombre:'Marta',texto:'Distinta'}],encuentros:[{nombre:'Emboscada',criaturas:[{nombre:'Goblin'}]}]},ctxBase(w,{items:[marta,ses],presets:[pre]}));
  assert.equal(r.ok,true,JSON.stringify(r.errores));
  assert.deepEqual(r.items.map(i=>i.tipo),['sesion']);          // Marta no se duplica
  assert.equal(r.presets.length,0);                             // el encuentro tampoco
  assert.deepEqual(r.resumen.existentes,[{tipo:'npc',nombre:'Marta'}]);assert.deepEqual(r.resumen.encuentrosExistentes,['Emboscada']);
  assert.deepEqual(r.sesion.campos.escenas[0].enc,['enc1']);assert.deepEqual(r.sesion.campos.encuentros,['enc1']);
  assert.ok(r.avisos.some(a=>/ya tenías una sesión llamada/.test(a)));
  assert.equal(marta.texto,'La de siempre');                    // el original, intacto
});

test('el archivo nunca fija los ids: los genera la aplicación',()=>{
  const w=cargar(),r=w.SesionIO.analizar({...minimo(),pnj:[{nombre:'Ana',id:'robado',campos:{}}]},ctxBase(w));
  assert.equal(r.ok,true);assert.ok(r.items.every(i=>i.id!=='robado'));
});

test('errores que impiden importar y no dejan nada a medias',()=>{
  const w=cargar(),a=(x,c)=>w.SesionIO.analizar(x,ctxBase(w,c));
  assert.match(a('{no es json').errores[0],/no es un JSON válido/);
  assert.match(a([]).errores[0],/objeto/);
  assert.ok(a({version:1,sesion:{}}).errores.some(e=>/formato/.test(e)));
  assert.ok(a({formato:'hdm-sesion',sesion:{}}).errores.some(e=>/version/.test(e)));
  assert.ok(a({formato:'hdm-sesion',version:9,sesion:{}}).errores.some(e=>/más nueva/.test(e)));
  assert.ok(a({formato:'hdm-sesion',version:1}).errores.some(e=>/sesion/.test(e)));
  assert.ok(a({...minimo(),pnj:[{texto:'sin nombre'}]}).errores.some(e=>/pnj\[0\].*nombre/.test(e)));
  assert.ok(a({...minimo(),lugares:{}}).errores.some(e=>/lista/.test(e)));
  assert.ok(a({...minimo(),encuentros:[{nombre:'Vacío',criaturas:[]}]}).errores.some(e=>/al menos una criatura/.test(e)));
  const r=a({...minimo(),pnj:[{texto:'x'}]});assert.equal(r.ok,false);assert.equal(r.items,undefined);
});

test('lo dudoso se importa pero avisa',()=>{
  const w=cargar(),r=w.SesionIO.analizar({...minimo({fecha:'12/12/2026',estado:'en curso',escenas:[{titulo:'E',tipo:'raro',lugar:'Nunca visto',pnj:'Nadie',encuentros:['Fantasma']}],rarisima:1}),
    lugares:[{nombre:'Sitio',campos:{inventado:1},img:'no es imagen'}],encuentros:[{nombre:'Mix',criaturas:[{nombre:'Dragón de pega'}]}]},ctxBase(w));
  assert.equal(r.ok,true,JSON.stringify(r.errores));
  const txt=r.avisos.join('\n');
  for(const rx of [/la fecha «12\/12\/2026»/,/estado «en curso»/,/tipo «raro»/,/lugar «Nunca visto»/,/PNJ «Nadie»/,/encuentro «Fantasma»/,/clave «rarisima»/,/«inventado» no existe/,/«img» no es una imagen/,/«Dragón de pega» no está en el bestiario/])
    assert.match(txt,rx);
  assert.equal(r.sesion.campos.fecha,'2026-12-06');assert.equal(r.sesion.campos.estado,'planeada');
  assert.equal(r.presets[0].items[0].maxHp,1);   // sin ficha ni PG: 1 PG, avisado
});

test('fecha del mundo con buena forma pero fuera del calendario de Harptos: avisa y la sesión entra sin esa fecha',()=>{
  const w=cargar(),a=s=>w.SesionIO.analizar(minimo(s),ctxBase(w));
  const r=a({fechaMundo:{a:1492,f:'xyz'},fechaMundoFin:{a:1491,f:'shieldmeet'}});
  assert.equal(r.ok,true,JSON.stringify(r.errores));
  assert.equal(r.sesion.campos.fm,null);assert.equal(r.sesion.campos.fmFin,null);
  assert.ok(r.items.includes(r.sesion));
  const txt=r.avisos.join('\n');
  assert.match(txt,/«fechaMundo» no existe en el calendario de Harptos \(no hay ninguna fiesta «xyz»\); la sesión se importa sin esa fecha/);
  assert.match(txt,/«fechaMundoFin» no existe en el calendario de Harptos \(el Escudo-encuentro solo cae en años bisiestos y 1491 no lo es\)/);
  /* las válidas, sin aviso: el Escudo-encuentro en bisiesto y una fiesta normal */
  const ok=a({fechaMundo:{a:1492,f:'shieldmeet'},fechaMundoFin:{a:1492,f:'midsummer'}});
  assert.deepEqual(ok.avisos,[]);assert.deepEqual(ok.sesion.campos.fm,{a:1492,f:'shieldmeet'});assert.deepEqual(ok.sesion.campos.fmFin,{a:1492,f:'midsummer'});
  /* sin Harptos (otro contexto) no rompe: solo valida la forma */
  const sinH=w.SesionIO.analizar(minimo({fechaMundo:{a:1492,f:'xyz'}}),ctxBase(w,{Harptos:{}}));
  assert.equal(sinH.ok,true);
});

test('las criaturas pueden fijar sus propios PG, CA, iniciativa, facción y color',()=>{
  const w=cargar(),r=w.SesionIO.analizar({...minimo(),encuentros:[{nombre:'E',criaturas:[{nombre:'Goblin',cantidad:2,pg:20,ca:9,iniciativa:-1,faccion:'Rojos',color:'#112233',notas:'n'},{nombre:'Goblin',cantidad:999,color:'rojo'}]}]},ctxBase(w));
  assert.equal(r.ok,true);const it=r.presets[0].items;
  assert.deepEqual(it[0],{tpl:'mod:goblin',name:'Goblin 1',fname:'Rojos',fcolor:'#112233',maxHp:20,ac:9,initBonus:-1,notes:'n'});
  assert.equal(it.length,2+40);                                   // cantidad tope 40
  assert.equal(it[2].fcolor,'#d0453c');assert.equal(it[2].fname,'Enemigos');
});

test('se respeta el límite de elementos de la campaña',()=>{
  const w=cargar(),lleno=Array.from({length:2000},(_,i)=>w.Notas.norm({tipo:'nota',nombre:'n'+i}));
  const r=w.SesionIO.analizar(minimo(),ctxBase(w,{items:lleno}));
  assert.equal(r.ok,false);assert.match(r.errores[0],/no tiene sitio/);
});

test('describir resume lo importado',()=>{
  const w=cargar(),r=w.SesionIO.analizar(w.SesionIO.ejemplo(),ctxBase(w)),t=w.SesionIO.describir(r.resumen).join('\n');
  assert.match(t,/Sesión «La emboscada del Camino Real» con 2 escenas/);assert.match(t,/1 PNJ nuevos/);assert.match(t,/2 lugares nuevos/);assert.match(t,/1 encuentro nuevo/);
});

test('el prompt para Claude lleva las reglas, el resumen y un formato que la propia herramienta entiende',()=>{
  const w=cargar(),t=w.SesionIO.prompt('  Los héroes llegan a Puerto Gris.  ');
  assert.match(t,/## Tu tarea/);assert.match(t,/## Reglas/);assert.match(t,/## Mi resumen\n\nLos héroes llegan a Puerto Gris\.$/);
  const m=t.match(/```json\n([\s\S]*?)\n```/);assert.ok(m,'falta el bloque json del formato');
  const f=JSON.parse(m[1]);assert.equal(f.formato,'hdm-sesion');assert.equal(f.version,1);
  /* ninguna clave del formato que se le pide a Claude puede ser desconocida para el importador (si no, avisaría de claves «que no existen») */
  const rellena=o=>{if(Array.isArray(o))o.forEach(rellena);else if(o&&typeof o==='object'){if('nombre' in o&&!o.nombre)o.nombre='X'+Math.random().toString(36).slice(2,6);if(o.fecha==='AAAA-MM-DD')o.fecha='2026-12-12';Object.values(o).forEach(rellena);}};
  rellena(f);
  const r=w.SesionIO.analizar(f,ctxBase(w));
  assert.equal(r.ok,true,JSON.stringify(r.errores));
  assert.deepEqual(r.avisos.filter(a=>/la clave «|no existe en «/.test(a)),[]);
  assert.equal(w.SesionIO.prompt('').endsWith('(escribe aquí tu resumen)'),true);
});

test('acepta la respuesta de un chat tal cual: con vallas de código y frases alrededor',()=>{
  const w=cargar(),json=JSON.stringify(minimo({nombre:'Con vallas'})),V='```';
  for(const txt of [V+'json\n'+json+'\n'+V,'Aquí tienes la sesión:\n\n'+V+'json\n'+json+'\n'+V+'\n\nDime si quieres cambios.',json]){
    const r=w.SesionIO.analizar(txt,ctxBase(w));assert.equal(r.ok,true,txt.slice(0,40));assert.equal(r.sesion.nombre,'Con vallas');
  }
  assert.match(w.SesionIO.analizar('no hay json aquí',ctxBase(w)).errores[0],/no es un JSON válido/);
  assert.match(w.SesionIO.analizar('Aquí {roto',ctxBase(w)).errores[0],/no es un JSON válido/);
});

test('«+ Nueva sesión» ofrece importar desde un archivo, solo al máster y sin tocar la barra del libro',()=>{
  assert.match(PAGE,/function cpSesNuevaHTML\(\)\{[\s\S]*?data-act="sesimport"/);
  assert.doesNotMatch(PAGE,/<div class="cpbar[^>]*>[^\n]*data-act="sesimport"/);   // un botón más en la barra descuadra el libro en ventanas bajas
  assert.match(PAGE,/case 'sesimport':if\(!esJug\(\)\)/);
  assert.match(PAGE,/case 'simcopia':simCopia\(\)/);
  assert.match(PAGE,/async function simImporta\(\)\{\s*if\(esJug\(\)\)return;/);
});
