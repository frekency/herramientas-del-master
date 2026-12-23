// Tras entrar (o al abrir la app o la web con la sesión guardada), lo primero que se ve ya está todo cargado: la pantalla de carga no se quita hasta que
// han bajado la campaña abierta y los personajes, la lista de campañas, si la cuenta es DM y los módulos de la casa, los módulos de la cuenta y los
// módulos de la app de escritorio (tablero y barra baja). Es una comprobación del orden del arranque sobre el código (la prueba con la cuenta real no cabe
// en un test): si alguien vuelve a dejar algo para «después de enseñar la app», avisa aquí.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read,INDEX_COMPLETO} from './lib.mjs';

const ACC=read('js/cuenta/invitaciones-y-acceso.js'),CAMP=read('js/cuenta/campanas-cuentas-y-sincronizacion.js'),UTIL=read('js/nucleo/utilidades-iniciales.js'),ARR=read('js/nucleo/arranque.js');
const cuerpo=(src,nombre)=>{const i=src.indexOf('function '+nombre+'(');assert.ok(i>=0,'no está '+nombre);const j=src.indexOf('\n}\n',i);return src.slice(i,j>0?j:i+4000);};

test('acSignedIn espera a acTodoCargado antes de quitar la pantalla de carga (loadDone)',()=>{
  const f=cuerpo(ACC,'acSignedIn');
  assert.match(f,/!ARR\.recarga\)await acTodoCargado\(\)/,'sin recarga, espera a todo');
  assert.ok(f.indexOf('acTodoCargado()')<f.indexOf('loadDone()'),'loadDone va después de la espera');
});
test('acTodoCargado junta la campaña y los personajes, la sesión (DM y módulos), los módulos de solo-app, con un tope',()=>{
  const f=cuerpo(ACC,'acTodoCargado');
  for(const x of ['acPrimeraCampana()','soloAppListo()','AR_TAREAS.dm','AR_TAREAS.mdb','LA_TOPE','allSettled'])assert.ok(f.includes(x),'falta '+x);
});
test('acPrimeraCampana también espera sin campaña de la cuenta (los personajes bajan con scRun)',()=>{
  assert.ok(!/if\(!C\.remote\(C\.active\(\)\)\)return;/.test(cuerpo(ACC,'acPrimeraCampana')),'no sale antes de tiempo sin campaña remota');
});
test('con la cuenta recién bajada, la lista de campañas se espera antes de enseñar la app (no en un setTimeout posterior)',()=>{
  const f=cuerpo(ACC,'acSignedIn0'),i=f.indexOf('if(fresca){'),z=f.indexOf('const {data}=await SB.from(\'perfiles\')',i);
  const rama=f.slice(i,z);
  assert.ok(/await Promise\.race\(\[scRemotas\(true\)/.test(rama),'espera a scRemotas');
  assert.ok(!/setTimeout\(async\(\)=>\{try\{await scRemotas/.test(rama),'ya no se deja para después');
});
test('al abrirse la sesión, el arranque guarda las promesas de dmCarga y de la bajada de módulos para esperarlas',()=>{
  assert.match(CAMP,/AR_TAREAS\.dm=dmCarga\(\)/);
  assert.match(CAMP,/AR_TAREAS\.mdb=new Promise\(ok=>setTimeout\(\(\)=>\{mdbBajar\(\)\.then\(ok,ok\);\},0\)\)/);
  assert.match(CAMP,/export \{AR_TAREAS,/);
});
test('los módulos de solo-app (tablero, barra baja) se registran y se pueden esperar',()=>{
  assert.match(UTIL,/const soloAppListo=\(\)=>Promise\.allSettled\(Object\.values\(SOLO_APP\)\)/);
  assert.match(UTIL,/export \{[^}]*soloAppListo/);
  assert.match(ARR,/cargaSoloApp\('tablero'/);assert.match(ARR,/cargaSoloApp\('barra-baja'/);assert.match(ARR,/cargaSoloApp\('ventanas-mesa'/);
});

test('el arranque se mide: marcas hdm-* en la entrada y en cada parte, y el resumen sale en Preferencias',()=>{
  const ENT=read('js/entrada.js'),PAGE=INDEX_COMPLETO;
  for(const x of ["marca('hdm-cuenta')","marca('hdm-interfaz')"])assert.ok(ENT.includes(x),'entrada.js: falta '+x);
  const f=cuerpo(ACC,'acTodoCargado');
  for(const x of ["'hdm-dm'","'hdm-modulos'","'hdm-campana'","'hdm-app'","m('hdm-todo')","acTiempos(agotado)"])assert.ok(f.includes(x),'acTodoCargado: falta '+x);
  assert.ok(/window\.__TIEMPOS_ARRANQUE=t/.test(ACC)&&/getElementById\('pf-arranque'\)/.test(ACC),'acTiempos guarda y enseña los tiempos');
  assert.ok(/id="pf-arranque"[^>]*hidden/.test(PAGE),'Preferencias tiene su línea «Último arranque» (oculta hasta que haya datos)');
});
