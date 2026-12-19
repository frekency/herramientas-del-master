// Registro del combate para La Crónica (js/combate/registro-combate-core.js): compresión de las líneas repetidas de una misma criatura, lo que se conserva,
// texto, huella del combate y resumen. Puro: sin DOM. Más: la escena de combate de la Crónica (campos cb, cbr y reg de Notas) y que nunca se publica.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,read} from './lib.mjs';

function cargar(ids){
  const window={};
  for(const id of ids){
    const m=PAGE.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'));
    assert.ok(m,'falta <script id="'+id+'"> en index.html');
    new Function('window',m[1])(window);
  }
  return window;
}
const W=cargar(['registro-combate-core','notas-core']);
const R=W.RegistroCombate,N=W.Notas;
/* el registro del combate como lo guarda la app: lo más nuevo primero. Cada línea: texto, o [texto, ronda] o {round} para las cabeceras de ronda */
const L=(...cron)=>cron.map(x=>typeof x==='string'?{r:1,msg:x,round:false}:x.round?{r:0,msg:x.round,round:true}:{r:x[1],msg:x[0],round:false}).reverse();
const msgs=l=>l.map(x=>x.msg);

test('diez golpes seguidos de 1 a la misma criatura pasan a una línea con el total y de cuánto a cuánto',()=>{
  const log=L({round:'Ronda 1'},'Turno de Guerrero goblin',...Array.from({length:10},(_,i)=>`Guerrero goblin recibe 1 de daño → ${9-i}/10`));
  assert.deepEqual(msgs(R.comprimir(log)),['Ronda 1','Turno de Guerrero goblin','Guerrero goblin recibe 10 de daño en total (10/10 → 0/10)']);
});
test('una sola línea de daño se queda como estaba; el orden del resultado es cronológico y el original no se toca',()=>{
  const log=L('Entra Aria (20/20 PG)','Goblin recibe 3 de daño (1d6 = 3) → 4/7');
  const copia=JSON.stringify(log);
  assert.deepEqual(msgs(R.comprimir(log)),['Entra Aria (20/20 PG)','Goblin recibe 3 de daño (1d6 = 3) → 4/7']);
  assert.equal(JSON.stringify(log),copia);
});
test('no junta criaturas distintas ni golpes separados por otra cosa, y conserva caídas, muertes, estados, salvaciones y tiradas',()=>{
  const log=L('Goblin recibe 2 de daño → 5/7','Orco recibe 2 de daño → 10/12','Goblin recibe 2 de daño → 3/7','Goblin recibe 3 de daño → 0/7','Goblin cae',
    'Aria · prueba de DES: 15 (d20 3 / 13 → 13 +2)','Borin recibe 4 de daño → 0/25','Borin cae inconsciente','Borin recibe 1 de daño → 0/25','Borin suma un fallo de salvación contra muerte',
    'Borin tira salvación contra muerte: 7 → fallo','Borin muere','Aria queda aturdido (2 rondas)');
  const r=msgs(R.comprimir(log));
  assert.deepEqual(r,['Goblin recibe 2 de daño → 5/7','Orco recibe 2 de daño → 10/12','Goblin recibe 5 de daño en total (5/7 → 0/7)','Goblin cae',
    'Aria · prueba de DES: 15 (d20 3 / 13 → 13 +2)','Borin recibe 4 de daño → 0/25','Borin cae inconsciente','Borin recibe 1 de daño → 0/25','Borin suma un fallo de salvación contra muerte',
    'Borin tira salvación contra muerte: 7 → fallo','Borin muere','Aria queda aturdido (2 rondas)']);
});
test('los PG temporales absorbidos se suman y el «de cuánto» cuenta solo los PG reales',()=>{
  const log=L('Aria recibe 5 de daño (5 a PG temporales) → 20/20','Aria recibe 6 de daño (2d4 = 6) (2 a PG temporales) → 16/20','Aria recibe 4 de daño → 12/20');
  assert.deepEqual(msgs(R.comprimir(log)),['Aria recibe 15 de daño en total (7 a PG temporales) (20/20 → 12/20)']);
});
test('las curas seguidas también se juntan; si la primera llegó al máximo no se inventa el punto de partida',()=>{
  assert.deepEqual(msgs(R.comprimir(L('Aria se cura 3 → 13/20','Aria se cura 2 → 15/20'))),['Aria se cura 5 en total (10/20 → 15/20)']);
  assert.deepEqual(msgs(R.comprimir(L('Aria se cura 8 → 20/20','Aria se cura 2 → 20/20'))),['Aria se cura 10 en total (hasta 20/20)']);
  assert.deepEqual(msgs(R.comprimir(L('Aria recibe 1 de daño → 19/20','Aria se cura 1 → 20/20'))),['Aria recibe 1 de daño → 19/20','Aria se cura 1 → 20/20'],'daño y cura no se mezclan');
});
test('un turno sin nada apuntado se quita; con vaciosTurnos se conserva',()=>{
  const log=L({round:'Ronda 1'},'Turno de Aria','Turno de Goblin','Goblin recibe 1 de daño → 6/7','Turno de Borin',{round:'Ronda 2'},'Turno de Aria','Fin del combate tras 2 rondas');
  assert.deepEqual(msgs(R.comprimir(log)),['Ronda 1','Turno de Goblin','Goblin recibe 1 de daño → 6/7','Ronda 2','Fin del combate tras 2 rondas']);
  assert.equal(R.comprimir(log,{vaciosTurnos:true}).length,8);
});
test('texto: las rondas llevan raya y el resto va una línea cada una; sin registro, vacío',()=>{
  assert.equal(R.texto(R.comprimir(L({round:'Ronda 1'},'Turno de Aria','Aria ataca'))),'— Ronda 1 —\nTurno de Aria\nAria ataca');
  assert.equal(R.texto(R.comprimir([])),'');assert.equal(R.texto(null),'');assert.deepEqual(R.comprimir(null),[]);
});
test('la huella no cambia mientras el combate sigue (solo salen líneas nuevas) y cambia con otro combate',()=>{
  const base=['Entra Aria (20/20 PG)','Entra Goblin (7/7 PG)','Aria tira iniciativa: 12',{round:'Ronda 1'}];
  const h1=R.huella(L(...base)),h2=R.huella(L(...base,'Turno de Aria','Goblin recibe 1 de daño → 6/7'));
  assert.equal(h1,h2);assert.match(h1,/^[0-9a-z]+$/);
  assert.notEqual(h1,R.huella(L('Entra Aria (20/20 PG)','Entra Lobo (11/11 PG)',{round:'Ronda 1'})));
});
test('resumen: bandos, duración, caídos y quién sigue en pie con sus PG',()=>{
  const t=R.resumen({nombre:'Camino del bosque',fecha:'11/12/2026',rondas:4,turnos:17,bandos:[
    {nombre:'Jugadores',criaturas:[{n:'Aria',hp:7,max:20,estado:'en pie'},{n:'Borin',hp:0,max:25,estado:'inconsciente'}]},
    {nombre:'Enemigos',criaturas:[{n:'Goblin',hp:0,max:7,estado:'caído'}]}]});
  assert.match(t,/^Combate en «Camino del bosque» · 11\/12\/2026\nDuración: 4 rondas y 17 turnos\./);
  assert.match(t,/- Jugadores: Aria, Borin\n- Enemigos: Goblin/);
  assert.match(t,/Caídos: Borin \(inconsciente\), Goblin \(caído\)\nEn pie: Aria \(7\/20 PG\)/);
  assert.match(R.resumen({rondas:1,turnos:1,bandos:[]}),/Duración: 1 ronda y 1 turno\./);
});
test('resumen: quien huyó del combate no es caído ni está en pie y sale en «Huyeron»; sin huidas el texto no cambia',()=>{
  const base={nombre:'Emboscada',fecha:'12/12/2026',rondas:3,turnos:9,bandos:[
    {nombre:'Jugadores',criaturas:[{n:'Aria',hp:7,max:20,estado:'en pie'}]},{nombre:'Enemigos',criaturas:[{n:'Goblin',hp:0,max:7,estado:'caído'}]}]};
  const sin=R.resumen(base);assert.ok(!/Huyeron/.test(sin));
  const t=R.resumen({...base,bandos:[...base.bandos,{nombre:'Cultistas',criaturas:[{n:'Jefe',hp:5,max:30,estado:'huyó'},{n:'Acólito',hp:9,max:9,estado:'huyó'}]}]});
  assert.match(t,/- Cultistas: Jefe, Acólito/,'participaron');
  assert.match(t,/Caídos: Goblin \(caído\)\nEn pie: Aria \(7\/20 PG\)\nHuyeron: Jefe \(5\/30 PG\), Acólito \(9\/9 PG\)$/);
  assert.equal(t.split('\n').filter(l=>!/Cultistas|Jefe|Acólito|Huyeron/.test(l)).join('\n'),sin,'lo demás es el texto de siempre');
});

/* ---- la escena de combate de la Crónica */
test('Notas conserva cb, cbr y reg en una escena de combate (con tope) y no añade esos campos a las demás',()=>{
  const s=N.norm({tipo:'sesion',nombre:'S',campos:{escenas:[{t:'Combate: Camino',tipo:'combate',cb:'m1|2026-12-11|abc',cbr:'Resumen',reg:'x'.repeat(50000)},{t:'Otra',tipo:'social'}]}});
  const [a,b]=s.campos.escenas;
  assert.equal(a.cb,'m1|2026-12-11|abc');assert.equal(a.cbr,'Resumen');assert.equal(a.reg.length,40000);assert.equal(a.pub,false);
  assert.ok(!('cb' in b)&&!('reg' in b)&&!('cbr' in b));
  assert.equal(N.norm({tipo:'sesion',campos:{auto:'combates'}}).campos.auto,'combates');
  assert.equal(N.norm({tipo:'sesion',campos:{}}).campos.auto,'');
});
test('la escena de un combate no sale nunca para los jugadores, aunque tenga la casilla «pub»',()=>{
  const f=read('js/cuenta/campanas-cuentas-y-sincronizacion.js');
  assert.match(f,/\(c\.escenas\|\|\[\]\)\.filter\(e=>e\.pub&&e\.t&&!e\.cb\)\.map\(/,'scPub deja fuera las escenas con cb');
  const e=read('js/campana/campana-datos.js');
  assert.match(e,/if\(e\.cb\)return cpEscCombate\(e,n,it,rows\.length\)/,'el editor da a esas escenas su propio bloque, sin «Mostrar el resumen a los jugadores»');
  const bloque=/function cpEscCombate[\s\S]*?\n}\n/.exec(e)[0];
  assert.ok(!/'pub'|Mostrar el resumen/.test(bloque),'el bloque del combate no ofrece publicar');
});

test('resumenPersecucion: nombre, fecha, duración, presas y perseguidores con en qué quedaron, y el resultado',()=>{
  const t=R.resumenPersecucion({nombre:'El mercado',fecha:'19/12/2026',rondas:3,resultado:'Alcanzan a la presa: fin de la persecución.',
    presas:[{n:'Lyra',estado:'alcanzada'},{n:'Tom',estado:'escapó'}],perseguidores:[{n:'Orco 1',estado:'sigue'}]});
  assert.equal(t,['Persecución en «El mercado» · 19/12/2026','Duración: 3 rondas.','','Presas: Lyra (alcanzada), Tom (escapó)','Perseguidores: Orco 1','','Resultado: Alcanzan a la presa: fin de la persecución.'].join('\n'));
  assert.match(R.resumenPersecucion({rondas:1,presas:[],perseguidores:[]}),/^Persecución\nDuración: 1 ronda\.\n\nPresas: nadie\nPerseguidores: nadie$/);
  assert.doesNotThrow(()=>R.resumenPersecucion(null));
});
