// La carta de cartógrafo del fondo (index.html, bloque fondo-mapa-core, FondoMapa.construir) y su capa #fondo: sustituye a la mesa de
// madera en todas las páginas. Generador puro y determinista (misma semilla → mismo dibujo; cada campaña, su continente), sin NaN ni
// undefined, con los datos de la campaña escapados; #fondo es una capa fija bajo todo el contenido, quieta sin efectos y oculta al imprimir.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="fondo-mapa-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.FondoMapa;
const limpio=s=>!/NaN|undefined|Infinity|\[object /.test(s);

const COMPLETO={semilla:'c123',nombre:'La Costa de la Espada',fecha:'1 de Martillo de 1492 CV',
  lugares:[{nombre:'Neverwinter',clase:'ciudad'},{nombre:'Phandalin',clase:'pueblo',padre:'Neverwinter'},{nombre:'Cueva del Eco',clase:'mazmorra',padre:'Phandalin'},
    {nombre:'Castillo Cragmaw',clase:'castillo'},{nombre:'Costa de la Espada',clase:'región'},'Tresdel'],
  ruta:['Neverwinter','Phandalin','Ruinas de Thundertree'],
  grupo:{lugar:'Phandalin',miembros:[{nombre:'Aria',clase:'Maga',nivel:3},{nombre:'Borin',clase:'Guerrero',nivel:3}]},
  misiones:[{nombre:'Rescatar a Gundren',estado:'activa'},{nombre:'Limpiar la cueva',estado:'completada'},{nombre:'El dragón',estado:'fallida'},{nombre:'Sin estado'}],
  pjs:[{nombre:'Lyra Velamar',clase:'Maga',especie:'elfa',nivel:3,ca:12,pg:18,pgMax:20,car:{fue:8,des:14,con:12,int:17,sab:10,car:10}}]};

test('determinista: misma semilla → misma carta; otra semilla → otro continente',()=>{
  assert.equal(typeof F?.construir,'function','falta FondoMapa.construir');
  const a=F.construir({semilla:'local'});
  assert.equal(F.construir({semilla:'local'}),a,'la misma semilla no da la misma carta');
  assert.notEqual(F.construir({semilla:'c1abc'}),a,'dos campañas dan la misma carta');
  assert.equal(F.construir(COMPLETO),F.construir(structuredClone(COMPLETO)),'con datos, tampoco es determinista');
  // no depende del azar ni de la hora
  const fuente=PAGE.match(/<script id="fondo-mapa-core">([\s\S]*?)<\/script>/)[1].replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
  assert.ok(!/Math\.random|Date\.now|new Date|performance\.now/.test(fuente),'el generador usa azar o la hora');
});

test('sin datos dibuja «Tierras por descubrir», con el repertorio del prototipo y sin NaN ni undefined',()=>{
  for(const d of [undefined,null,{},{semilla:''},{semilla:0},'texto',[]]){
    const s=F.construir(d);
    assert.ok(limpio(s),'NaN/undefined con datos '+JSON.stringify(d));
    assert.match(s,/>Tierras por<\/text>[^]*?>descubrir<\/text>/,'falta el rótulo por defecto (en dos líneas) con '+JSON.stringify(d));
  }
  const s=F.construir({});
  assert.equal((s.match(/<svg /g)||[]).length,2,'dos SVG: lo quieto y lo que se mueve');
  assert.match(s,/^<svg class="fm-svg fm-base" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"[^>]*aria-hidden="true">/,'la base: viewBox 1600×1000 recortado a la ventana');
  assert.match(s,/<div class="fm-velo"><\/div><svg class="fm-svg fm-anim"/,'el velo, entre la base y la capa que se mueve');
  for(const [q,re] of [['curvas de nivel',/feTurbulence[^>]*baseFrequency="\.0032 \.0046"/],['rejilla',/<pattern id="fm-rejilla"/],['grano',/filter="url\(#fm-grano\)"/],
    ['costa',/<use href="#fm-t0"/],['ruta',/class="fm-ruta"/],['marca',/class="fm-marca"/],['rosa',/class="fm-rosa"/],['hoja de personaje',/>FUE</],['d20',/>20</],['cartela',/Carta de las tierras conocidas/]])
    assert.match(s,re,'falta '+q);
  // poblaciones de relleno, con nombre
  assert.ok((s.match(/<text x="[\d.]+" y="[\d.]+" font-size="1[79]"/g)||[]).length>=6,'faltan poblaciones con nombre');
  // ligero: sin miles de nodos
  assert.ok((s.match(/<[a-z]/g)||[]).length<600,'demasiados nodos');
});

test('con datos: cartela, lugares, ruta, grupo, misiones y hojas salen de la campaña, escapados',()=>{
  const s=F.construir(COMPLETO);
  assert.ok(limpio(s),'NaN/undefined con datos completos');
  for(const t of ['La Costa de la','Espada','1 de Martillo de 1492 CV','Neverwinter','Phandalin','Cueva del Eco','Castillo Cragmaw','Tresdel','Ruinas de Thundertree','Aria (Maga 3)','Rescatar a Gundren','Misiones','Lyra Velamar'])
    assert.ok(s.includes(t),'falta '+t);
  assert.ok(!s.includes('>Tierras por<'),'con nombre, la cartela no lleva el de relleno');
  assert.ok(!s.includes('Aria Vientoalto')&&!s.includes('Borin Yunquefuerte'),'con personajes no salen las hojas de muestra');
  assert.ok(s.includes('Costa de la Espada')&&!/<circle[^>]*\/><text[^>]*>Costa de la Espada</.test(s),'la región es un rótulo, sin punto');
  assert.match(s,/<path class="fm-ruta" d="M[\d. ]+Q/,'la ruta une los lugares de las sesiones');
  assert.ok((s.match(/class="fm-marca"/g)||[]).length===2,'la X del final de la ruta y la marca del grupo');
  // los textos de la campaña se escapan (es SVG que va por innerHTML)
  const x=F.construir({nombre:'<img src=x onerror=alert(1)>',lugares:[{nombre:'A & "B"'}],misiones:[{nombre:'<b>',estado:'activa'}],pjs:[{nombre:'</text><script>'}]});
  assert.ok(!/<img|<script|<b>/.test(x),'texto sin escapar');
  assert.ok(x.includes('A &amp; &quot;B&quot;'),'el nombre del lugar no se escapa bien');
});

/* Datos de una campaña de prueba: lo público y, mezclado, lo que nunca debe salir en el fondo (secretos, resúmenes, notas del máster…). */
const SECRETOS=['SECRETO-LUGAR','QUIERE-PNJ','SOLUCION-PUZZLE','RESPUESTA-PUZZLE','RESUMEN-PRIVADO','NOTA-DM','Guarida oculta','Paso escondido','Misión oculta','Escena privada','data:image'];
const IMG='data:image/png;base64,AAAA';
const CP=[
  {id:'l1',tipo:'lugar',nombre:'Puerto Ceniza',visibilidad:'jugadores',img:IMG,mapa:IMG,campos:{clase:'Ciudad portuaria',padre:'',secreto:'SECRETO-LUGAR',pines:[{x:1,y:1,l:'Paso escondido'}]}},
  {id:'l2',tipo:'lugar',nombre:'La posada del Cuervo',visibilidad:'jugadores',campos:{clase:'Posada',padre:'Puerto Ceniza'}},
  {id:'l3',tipo:'lugar',nombre:'Bosque Negro',visibilidad:'enlace',campos:{clase:'Bosque'}},
  {id:'l4',tipo:'lugar',nombre:'Guarida oculta',visibilidad:'dm',campos:{clase:'Mazmorra',publico:''}},
  {id:'l5',tipo:'lugar',nombre:'Torre del Faro',visibilidad:'dm',campos:{clase:'Torre',padre:'Guarida oculta',publico:'Se ve desde el puerto.'}},
  {id:'s1',tipo:'sesion',nombre:'Sesión 1',visibilidad:'dm',creado:1,campos:{estado:'jugada',fecha:'2026-01-10',resumen:'RESUMEN-PRIVADO',publico:'',
    escenas:[{t:'Llegada',lugar:'Puerto Ceniza',pub:true},{t:'Escena privada',lugar:'Paso escondido',pub:false}]}},
  {id:'s2',tipo:'sesion',nombre:'Sesión 2',visibilidad:'dm',creado:2,campos:{estado:'jugada',fecha:'2026-01-17',escenas:[{t:'El bosque',lugar:'Bosque Negro',pub:true}]}},
  {id:'s3',tipo:'sesion',nombre:'Sesión 3',visibilidad:'dm',creado:3,campos:{estado:'planeada',fecha:'2099-01-01',escenas:[{t:'Escena privada',lugar:'Paso escondido',pub:true}]}},
  {id:'m1',tipo:'mision',nombre:'Rescatar al herrero',visibilidad:'jugadores',campos:{estado:'activa'}},
  {id:'m2',tipo:'mision',nombre:'Misión oculta',visibilidad:'dm',campos:{estado:'activa'}},
  {id:'m3',tipo:'mision',nombre:'Ya resuelta',visibilidad:'jugadores',campos:{estado:'completada'}},
  {id:'m4',tipo:'mision',nombre:'Encargo del alcalde',visibilidad:'dm',campos:{estado:'activa',publico:'Algo le preocupa.',verobj:false}},
  {id:'n1',tipo:'npc',nombre:'Marta',visibilidad:'jugadores',campos:{quiere:'QUIERE-PNJ',secreto:'SECRETO-LUGAR',stats:{ca:12},ref:{c:'mago'}}},
  {id:'z1',tipo:'puzzle',nombre:'Acertijo',visibilidad:'dm',campos:{solucion:'SOLUCION-PUZZLE',respuesta:'RESPUESTA-PUZZLE'}}];
const PJC=[{id:'p1',nombre:'Lyra Velamar',especie:'Elfa',estado:'activo',niveles:[{c:'mago',hp:6},{c:'mago',hp:4},{c:'guerrero',hp:7}],hp:12,dm:['NOTA-DM'],ret:IMG},
  {id:'p2',nombre:'Caído',especie:'Enano',estado:'caido',niveles:[{c:'guerrero',hp:10}]}];
const CTX={semilla:'c9',nombre:'La Marca del Este',fecha:'12 de Mirtul, 1492 DR',clases:{mago:'Mago',guerrero:'Guerrero'}};

test('datosPublicos: lugares, ruta, grupo, misiones y personajes de la campaña, con lo que vería un jugador',()=>{
  assert.equal(typeof F.datosPublicos,'function','falta FondoMapa.datosPublicos');
  const d=F.datosPublicos(CP,PJC,CTX);
  assert.equal(d.semilla,'c9');assert.equal(d.nombre,'La Marca del Este');assert.equal(d.fecha,'12 de Mirtul, 1492 DR');
  assert.deepEqual(d.lugares.map(l=>l.nombre),['Puerto Ceniza','La posada del Cuervo','Bosque Negro','Torre del Faro'],'lugares visibles o publicados');
  assert.equal(d.lugares.find(l=>l.nombre==='La posada del Cuervo').padre,'Puerto Ceniza','«Dentro de» de un lugar visible');
  assert.equal(d.lugares.find(l=>l.nombre==='Torre del Faro').padre,'','un lugar solo publicado no dice dónde está (scPub no lo publica)');
  assert.deepEqual(d.ruta,['Puerto Ceniza','Bosque Negro'],'la ruta: escenas visibles de las sesiones jugadas, por fecha');
  assert.deepEqual(d.grupo,{lugar:'Bosque Negro'},'el grupo, en la última parada');
  assert.deepEqual(d.misiones,[{nombre:'Rescatar al herrero',estado:'activa'},{nombre:'Encargo del alcalde',estado:'pendiente'}],'misiones abiertas visibles (sin estado si no se enseña)');
  assert.deepEqual(d.pjs,[{nombre:'Lyra Velamar',clase:'Mago',especie:'Elfa',nivel:3}],'solo personajes activos: nombre, clase, especie y nivel');
  // sin nada, vacío y sin romperse
  for(const x of [undefined,null,[],'x',[null,1,{}]])assert.ok(limpio(JSON.stringify(F.datosPublicos(x,x,x))),'datosPublicos se rompe con '+JSON.stringify(x));
  const v=F.datosPublicos([],[],{});
  assert.ok(F.construir(v).includes('>Tierras por<'),'sin datos, «Tierras por descubrir»');
});

test('privacidad: el fondo nunca lleva secretos ni lo que es solo del máster, aunque quien mire sea el máster',()=>{
  const d=F.datosPublicos(CP,PJC,CTX),j=JSON.stringify(d);
  for(const t of SECRETOS)assert.ok(!j.includes(t),'el fondo filtra «'+t+'»');
  for(const k of ['secreto','quiere','solucion','respuesta','resumen','stats','dm','img','tok','mapa','pines','ref','hp','texto','publico'])
    assert.ok(!new RegExp('"'+k+'"').test(j),'el fondo lleva el campo '+k);
  const s=F.construir(d);
  for(const t of SECRETOS)assert.ok(!s.includes(t),'la carta enseña «'+t+'»');
  // la puerta de la app no mira el rol: siempre las reglas del jugador (solo jugSinPj quita todo al jugador sin personaje unido: B6)
  const fd=PAGE.match(/\nfunction fondoDatos\(\)\{([\s\S]*?)\n\}/)[1];
  assert.ok(!/rol\(\)|esJug\(|vista\(\)/.test(fd),'fondoDatos depende del rol');
  const fuente=PAGE.match(/function datosPublicos\(items,fichas,ctx\)\{([\s\S]*?)\n\}/)[1];
  assert.ok(!/\.(secreto|quiere|solucion|respuesta|resumen|stats|dm|img|tok|ref|texto)\b/.test(fuente),'datosPublicos lee campos privados');
});

test('con los datos de la campaña: nombre, fecha, lugares, grupo, misiones y hojas reales; determinista y escapado',()=>{
  const d=F.datosPublicos(CP,PJC,CTX),s=F.construir(d);
  assert.ok(limpio(s),'NaN/undefined con los datos de la campaña');
  assert.equal(F.construir(F.datosPublicos(structuredClone(CP),structuredClone(PJC),CTX)),s,'no es determinista');
  for(const t of ['La Marca del','Este','12 de Mirtul, 1492 DR','Puerto Ceniza','La posada del Cuervo','Bosque Negro','Torre del Faro','El grupo: Bosque Negro','Rescatar al herrero','Lyra Velamar','Mago · Elfa · nivel 3'])
    assert.ok(s.includes(t),'falta '+t);
  assert.ok(!s.includes('Aria Vientoalto'),'con personajes salen las hojas de muestra');
  assert.ok(!s.includes('Ya resuelta'),'sale una misión completada');
  assert.match(s,/<path class="fm-ruta" d="M[\d. ]+Q/,'falta la ruta');
  // símbolos por clase de lugar: bosque y montaña tienen el suyo
  const b=F.construir({lugares:[{nombre:'Arboleda',clase:'Bosque'},{nombre:'Cumbre',clase:'Montaña'}]});
  assert.match(b,/<path d="M-12 8L-5 -7L2 8Z"\/>/,'sin símbolo de bosque');assert.match(b,/<path d="M-13 8L-3 -11L3 -3L6 -7L13 8Z"/,'sin símbolo de montaña');
  // muchos lugares: 14 dibujados y el resto contado en la cartela
  const m=F.construir({nombre:'X',lugares:Array.from({length:20},(_,i)=>({nombre:'Lugar '+i}))});
  assert.ok(m.includes('y 6 lugares más'),'no cuenta los lugares que no caben');
  // los textos del usuario se escapan, también los que vienen de la campaña
  const e=F.construir(F.datosPublicos([{tipo:'lugar',nombre:'<img src=x onerror=alert(1)>',visibilidad:'jugadores',campos:{}}],[{nombre:'</text><script>',niveles:[]}],{nombre:'<b>Campaña</b>'}));
  assert.ok(!/<img|<script|<b>/.test(e),'texto sin escapar');
});
