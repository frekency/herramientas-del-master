// Cambios del personaje: la puerta única por la que entra cualquier cambio a una ficha (index.html, bloque cambios-core).
// Las piezas del mundo exterior (motor Ficha, guardado, mesa, combate, pantalla, avisos) son falsas y apuntan cada llamada en orden.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

/* El núcleo se carga en cada test (no al importar) para que, mientras el bloque no exista, cada test falle con un mensaje legible. */
function cargar(){
  const m=PAGE.match(/<script id="cambios-core">([\s\S]*?)<\/script>/);
  assert.ok(m,'falta <script id="cambios-core"> en index.html');
  const window={};new Function('window',m[1])(window);
  assert.ok(window.Cambios&&typeof window.Cambios.crear==='function','el bloque cambios-core no expone window.Cambios.crear');
  return window.Cambios;
}

/* Piezas falsas. registro guarda el nombre de cada llamada en orden; fallan[] lista las piezas que deben lanzar;
   cambiar es la respuesta de Ficha.cambiar (por defecto acepta la ficha tal cual, sin propuestas). */
function crearFalsas({rol='dm',fallan=[],cambiar=null,textoError=null}={}){
  const registro=[],avisos=[],puestos=[],pantallas=[],llamadasCambiar=[];
  const listas={
    campana:new Map([['c1',{id:'c1',nombre:'Aria',hp:10}]]),
    libre:new Map([['l1',{id:'l1',nombre:'Bram',hp:8}]]),
  };
  const efecto=(nombre,valor)=>(...args)=>{registro.push(nombre);if(fallan.includes(nombre))throw new Error('falla '+nombre);return typeof valor==='function'?valor(...args):valor;};
  const piezas={
    Ficha:{cambiar(real,f,ctx,pol,via){registro.push('cambiar');llamadasCambiar.push({real,f,ctx,pol,via});return cambiar?cambiar(real,f):{ok:true,f,propuestos:[]};}},
    rol:()=>rol,
    ctx:()=>({rol,quien:rol==='dm'?'Máster':'Jugador',ahora:0}),
    politicas:()=>({pg:'libre'}),
    obtener:(lista,id)=>(listas[lista]&&listas[lista].get(id))||null,
    poner:(lista,id,f)=>{registro.push('poner');puestos.push({lista,id,f});listas[lista].set(id,f);},
    arreglo:efecto('arreglo',false),
    persistir:efecto('persistir'),
    combate:efecto('combate'),
    mesa:efecto('mesa'),
    pantalla:efecto('pantalla',o=>{pantallas.push(o);}),
    avisar:t=>{registro.push('avisar');avisos.push(t);},
  };
  if(textoError)piezas.textoError=textoError;   // pieza opcional: sin ella, el aviso de error es «No se ha podido»
  return {piezas,registro,avisos,puestos,pantallas,listas,llamadasCambiar};
}
const EFECTOS=['arreglo','persistir','combate','mesa','pantalla'];
const soloEfectos=reg=>reg.filter(n=>EFECTOS.includes(n));
const nuevaCampana={id:'c1',nombre:'Aria',hp:5};
const nuevaLibre={id:'l1',nombre:'Bram',hp:3};

// (a) El máster, y cualquiera con una ficha libre, aplican el cambio directamente: no pasan por los permisos de la campaña.
test('el máster y la ficha libre no pasan por Ficha.cambiar',()=>{
  const C=cargar();
  const dm=crearFalsas({rol:'dm'});
  const r1=C.crear(dm.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.equal(r1.ok,true);assert.ok(!dm.registro.includes('cambiar'));
  assert.equal(dm.listas.campana.get('c1'),nuevaCampana);
  const jug=crearFalsas({rol:'jugador'});
  const r2=C.crear(jug.piezas).aplicar({res:{ok:true,f:nuevaLibre},lista:'libre',id:'l1',via:'pg',origen:'hoja'});
  assert.equal(r2.ok,true);assert.ok(!jug.registro.includes('cambiar'));
  assert.equal(jug.listas.libre.get('l1'),nuevaLibre);
});

// (b) Un jugador en una ficha de campaña: el cambio pasa por Ficha.cambiar (con la ficha real, ctx, políticas y via) y se guarda lo que devuelve.
test('jugador en campaña con cambio permitido: pasa por Ficha.cambiar y se guarda',()=>{
  const C=cargar();
  const aprobada={...nuevaCampana,marca:'cambiar'};
  const x=crearFalsas({rol:'jugador',cambiar:()=>({ok:true,f:aprobada,propuestos:[]})});
  const real=x.listas.campana.get('c1');
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.equal(r.ok,true);assert.deepEqual(r.propuestos,[]);assert.deepEqual(r.avisos,[]);
  assert.equal(x.llamadasCambiar.length,1);
  const ll=x.llamadasCambiar[0];
  assert.equal(ll.real,real);assert.equal(ll.f,nuevaCampana);assert.equal(ll.via,'pg');assert.equal(ll.ctx.rol,'jugador');assert.deepEqual(ll.pol,{pg:'libre'});
  assert.equal(x.listas.campana.get('c1'),aprobada);   // se guarda lo que devuelve Ficha.cambiar, no res.f
  assert.ok(x.registro.includes('persistir'));
});

// (c) Un jugador con un cambio que el máster tiene que aprobar: se avisa y se guarda la ficha con la propuesta pendiente.
test('jugador con cambio propuesto: aviso «Propuesto…» y propuestos en la respuesta',()=>{
  const C=cargar();
  const conPendiente={...nuevaCampana,pendientes:[{grupo:'pg'}]};
  const x=crearFalsas({rol:'jugador',cambiar:()=>({ok:true,f:conPendiente,propuestos:['pg']})});
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.equal(r.ok,true);assert.deepEqual(r.propuestos,['pg']);
  assert.ok(x.avisos.includes('Propuesto: el máster tiene que aprobarlo'));
  assert.ok(r.avisos.includes('Propuesto: el máster tiene que aprobarlo'));
  assert.equal(x.listas.campana.get('c1'),conPendiente);
  assert.ok(x.registro.includes('persistir'));
});

// (d) Un jugador con un cambio bloqueado: no se toca la ficha ni se guarda nada; solo se repinta la pantalla para deshacer lo que se veía.
test('jugador con cambio bloqueado: ok:false, sin guardar, solo pantalla',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'jugador',cambiar:()=>({ok:false,error:'bloqueado'})});
  const antes=x.listas.campana.get('c1');
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.equal(r.ok,false);
  assert.ok(x.avisos.includes('El máster tiene bloqueado ese cambio'));
  assert.equal(x.listas.campana.get('c1'),antes);assert.equal(x.puestos.length,0);
  assert.deepEqual(soloEfectos(x.registro),['pantalla']);
});

// (e) La operación de Ficha ya falló: se avisa y no se guarda ni se ejecuta ningún efecto.
test('res.ok:false: aviso y ningún efecto',()=>{
  const C=cargar();
  for(const rol of ['dm','jugador']){
    const x=crearFalsas({rol});
    const r=C.crear(x.piezas).aplicar({res:{ok:false,error:'sin-espacios'},lista:'campana',id:'c1',via:'conjuro',origen:'hoja'});
    assert.equal(r.ok,false);
    assert.equal(x.avisos.length,1);assert.equal(r.avisos.length,1);
    assert.deepEqual(soloEfectos(x.registro),[]);
    assert.ok(!x.registro.includes('cambiar'));assert.equal(x.puestos.length,0);
  }
});

// (f) Tras aplicar el cambio, los efectos van siempre en este orden; poner (sustituir la ficha) va antes que todos.
test('orden exacto de efectos: arreglo → persistir → combate → mesa → pantalla',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm'});
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.equal(r.ok,true);
  assert.deepEqual(x.registro,['poner',...EFECTOS]);
  assert.equal(x.pantallas.length,1);assert.equal(x.pantallas[0].lista,'campana');assert.equal(x.pantallas[0].id,'c1');
});

// (g) Si falla el guardado se avisa «No se pudo guardar», pero el resto de efectos se ejecutan y el cambio queda aplicado en memoria.
test('persistir lanza: aviso «No se pudo guardar», el resto sigue y el cambio queda aplicado',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm',fallan:['persistir']});
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.equal(r.ok,true);
  assert.ok(x.avisos.includes('No se pudo guardar'));assert.ok(r.avisos.includes('No se pudo guardar'));
  assert.deepEqual(soloEfectos(x.registro),EFECTOS);
  assert.equal(x.listas.campana.get('c1'),nuevaCampana);
});

// (h) Si falla la mesa, se avisa discretamente nombrando el paso y los demás efectos se ejecutan igual.
test('mesa lanza: aviso discreto con el nombre del paso y el resto de efectos se ejecutan',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm',fallan:['mesa']});
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaLibre},lista:'libre',id:'l1',via:'pg',origen:'hoja'});
  assert.equal(r.ok,true);
  assert.equal(r.avisos.length,1);assert.match(r.avisos[0],/mesa/i);
  assert.ok(!r.avisos.includes('No se pudo guardar'));
  assert.deepEqual(soloEfectos(x.registro),EFECTOS);
});

// (i) Un cambio que viene del combate no se devuelve al combate (evita el eco), pero sí se guarda, se envía a la mesa y se repinta.
test('origen combate: no se llama a combate, sí a persistir, mesa y pantalla',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm'});
  const r=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'combate'});
  assert.equal(r.ok,true);
  assert.deepEqual(soloEfectos(x.registro),['arreglo','persistir','mesa','pantalla']);
});

// (j) La ficha nueva sustituye a la vieja en su propia lista; la otra lista no se toca.
test('la ficha sustituida queda en su lista y la otra lista no se toca',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm'});
  const libreAntes=x.listas.libre.get('l1');
  C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.deepEqual(x.puestos,[{lista:'campana',id:'c1',f:nuevaCampana}]);
  assert.equal(x.listas.libre.get('l1'),libreAntes);
  const y=crearFalsas({rol:'dm'});
  const campAntes=y.listas.campana.get('c1');
  C.crear(y.piezas).aplicar({res:{ok:true,f:nuevaLibre},lista:'libre',id:'l1',via:'pg',origen:'hoja'});
  assert.deepEqual(y.puestos,[{lista:'libre',id:'l1',f:nuevaLibre}]);
  assert.equal(y.listas.campana.get('c1'),campAntes);
});

// (k) Si la ficha no existe (se borró, id equivocado o lista equivocada), no se aplica nada ni se ejecuta ningún efecto.
test('ficha inexistente: ok:false y ningún efecto',()=>{
  const C=cargar();
  for(const rol of ['dm','jugador']){
    const x=crearFalsas({rol});
    const r=C.crear(x.piezas).aplicar({res:{ok:true,f:{id:'zz'}},lista:'campana',id:'zz',via:'pg',origen:'hoja'});
    assert.equal(r.ok,false);
    assert.equal(x.puestos.length,0);assert.ok(!x.registro.includes('cambiar'));
    assert.deepEqual(soloEfectos(x.registro),[]);
    const r2=C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'libre',id:'c1',via:'pg',origen:'hoja'});   // existe, pero en la otra lista
    assert.equal(r2.ok,false);assert.equal(x.puestos.length,0);assert.deepEqual(soloEfectos(x.registro),[]);
  }
});

/* Ampliaciones de la tanda 1: cambios ya puestos por quien llama, efectos a elegir, pantalla con hojaCambio y textoError. */

// (l) yaPuesto: quien llama ya cambió la ficha; no hay permisos ni poner, solo los efectos (también para un jugador en campaña).
test('yaPuesto: sin Ficha.cambiar ni poner, solo efectos en orden',()=>{
  const C=cargar();
  for(const rol of ['dm','jugador']){
    const x=crearFalsas({rol});
    const antes=x.listas.campana.get('c1');
    const r=C.crear(x.piezas).aplicar({yaPuesto:true,lista:'campana',id:'c1',origen:'hoja'});
    assert.equal(r.ok,true);assert.deepEqual(r.avisos,[]);assert.deepEqual(r.propuestos,[]);
    assert.ok(!x.registro.includes('cambiar'));assert.equal(x.puestos.length,0);
    assert.deepEqual(x.registro,EFECTOS);
    assert.equal(x.listas.campana.get('c1'),antes);
  }
  const y=crearFalsas({rol:'dm'});   // sin lista ni id (guardar todo): también vale
  const r=C.crear(y.piezas).aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','mesa']});
  assert.equal(r.ok,true);assert.deepEqual(y.registro,['arreglo','persistir','mesa']);
});

// (m) efectos: solo se lanzan los pedidos, siempre en el orden canónico; origen combate sigue quitando combate.
test('efectos filtra y respeta el orden canónico',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm'});
  C.crear(x.piezas).aplicar({yaPuesto:true,origen:'hoja',efectos:['mesa','combate','arreglo','persistir']});
  assert.deepEqual(x.registro,['arreglo','persistir','combate','mesa']);
  const y=crearFalsas({rol:'dm'});
  C.crear(y.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja',efectos:['pantalla','persistir']});
  assert.deepEqual(y.registro,['poner','persistir','pantalla']);
  const z=crearFalsas({rol:'dm'});
  C.crear(z.piezas).aplicar({yaPuesto:true,origen:'combate',efectos:['combate','mesa','persistir']});
  assert.deepEqual(z.registro,['persistir','mesa']);
});

// (n) pantalla recibe hojaCambio: true cuando el cambio se aplicó; false cuando el máster lo tiene bloqueado (solo se deshace lo que se veía).
test('pantalla con hojaCambio:true al aplicar y hojaCambio:false si está bloqueado',()=>{
  const C=cargar();
  const x=crearFalsas({rol:'dm'});
  C.crear(x.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.deepEqual(x.pantallas,[{lista:'campana',id:'c1',hojaCambio:true}]);
  const y=crearFalsas({rol:'jugador',cambiar:()=>({ok:false,error:'bloqueado'})});
  C.crear(y.piezas).aplicar({res:{ok:true,f:nuevaCampana},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.deepEqual(y.pantallas,[{lista:'campana',id:'c1',hojaCambio:false}]);
});

// (o) res.ok:false: el aviso sale de textoError(res.error); si no da texto, «No se ha podido».
test('textoError da el texto del aviso de error y, sin texto, «No se ha podido»',()=>{
  const C=cargar();
  const pedidos=[];
  const x=crearFalsas({rol:'dm',textoError:c=>{pedidos.push(c);return 'No quedan espacios';}});
  const r=C.crear(x.piezas).aplicar({res:{ok:false,error:'sin-espacios'},lista:'campana',id:'c1',via:'conjuro',origen:'hoja'});
  assert.equal(r.ok,false);assert.deepEqual(pedidos,['sin-espacios']);
  assert.deepEqual(x.avisos,['No quedan espacios']);assert.deepEqual(r.avisos,['No quedan espacios']);
  const y=crearFalsas({rol:'dm',textoError:()=>undefined});
  const r2=C.crear(y.piezas).aplicar({res:{ok:false,error:'raro'},lista:'campana',id:'c1',via:'pg',origen:'hoja'});
  assert.deepEqual(y.avisos,['No se ha podido']);assert.deepEqual(r2.avisos,['No se ha podido']);
});

/* Tanda 2: el combate devuelve los PG a la ficha por la misma puerta, con el origen anotado. */

// (p) La llamada de save() del combate: yaPuesto, origen combate y solo arreglo → persistir → mesa (ni combate, ni pantalla, ni permisos, ni poner).
test('vuelta del combate a la ficha: solo arreglo → persistir → mesa',()=>{
  const C=cargar();
  for(const rol of ['dm','jugador']){
    const x=crearFalsas({rol});
    const r=C.crear(x.piezas).aplicar({yaPuesto:true,origen:'combate',efectos:['arreglo','persistir','mesa']});
    assert.equal(r.ok,true);assert.deepEqual(r.avisos,[]);assert.deepEqual(r.propuestos,[]);
    assert.deepEqual(x.registro,['arreglo','persistir','mesa']);
    assert.equal(x.puestos.length,0);assert.equal(x.llamadasCambiar.length,0);assert.equal(x.pantallas.length,0);
  }
  // y save() del combate la usa (una sola vez, al final) en lugar de pjGuardar
  const cuerpo=(PAGE.match(/\nfunction save\(\)\{([\s\S]*?)\n\}\n/)||[])[1];
  assert.ok(cuerpo,'no se encuentra function save() del combate en index.html');
  assert.ok(!/pjGuardar\(|pjSave\(|pjCommit\(/.test(cuerpo),'save() del combate no debe llamar a pjGuardar/pjSave/pjCommit');
  const llamadas=cuerpo.match(/cambiosPuerta\(\)\.aplicar\(\{yaPuesto:true,origen:'combate',efectos:\['arreglo','persistir','mesa'\]\}\)/g)||[];
  assert.equal(llamadas.length,1);
});

/* Tanda 3: los llamadores sueltos ya van a la puerta con su origen. */

// (q) Contrato para la tanda 4: fuera de los envoltorios, la única llamada a pjSave/pjGuardar que queda es la de pjRender.
// Se cuentan las llamadas (\bpjSave( / \bpjGuardar() sin las definiciones («function pjSave(»); las que queden deben estar todas en pjRender.
test('sin llamadas sueltas a pjSave/pjGuardar: solo queda la de pjRender',()=>{
  const llamadas=nombre=>PAGE.match(new RegExp('(?<!function )\\b'+nombre+'\\(','g'))||[];
  for(const nombre of ['pjSave','pjGuardar'])assert.equal((PAGE.match(new RegExp('\\bfunction '+nombre+'\\(','g'))||[]).length,1,'falta el envoltorio '+nombre+' (o está repetido)');
  const render=(PAGE.match(/\nfunction pjRender\(\)\{([\s\S]*?)\n\}\r?\n/)||[])[1];
  assert.ok(render,'no se encuentra function pjRender() en index.html');
  const enRender=nombre=>render.match(new RegExp('\\b'+nombre+'\\(','g'))||[];
  // excepciones esperadas: pjRender → pjGuardar() (1); ninguna a pjSave(). La tanda 4 las deja a 0.
  assert.deepEqual({pjSave:enRender('pjSave').length,pjGuardar:enRender('pjGuardar').length},{pjSave:0,pjGuardar:1});
  assert.equal(llamadas('pjSave').length,0,'quedan llamadas a pjSave() fuera de su envoltorio');
  assert.equal(llamadas('pjGuardar').length,1,'quedan llamadas a pjGuardar() fuera de su envoltorio y de pjRender');
  // pjCommit sigue siendo el envoltorio de la puerta (no se migra en esta tanda)
  assert.match(PAGE,/\nfunction pjCommit\(res,s,via\)\{return cambiosPuerta\(\)\.aplicar\(/);
});

/* Modelo sin copia: una ficha unida a una campaña (origen:'campana' o con campana) pasa por los permisos aunque no esté en la lista «campana». */

// (r) Jugador con una ficha unida guardada en otra lista: el cambio pasa por Ficha.cambiar; el máster sigue sin pasar.
test('ficha unida fuera de la lista campaña: el jugador pasa por los permisos, el máster no',()=>{
  const C=cargar();
  for(const unida of [{origen:'campana',campana:'c1'},{campana:'c1'}]){
    const x=crearFalsas({rol:'jugador',cambiar:()=>({ok:false,error:'bloqueado'})});
    x.listas.libre.set('u1',{id:'u1',nombre:'Cora',hp:9,...unida});
    const r=C.crear(x.piezas).aplicar({res:{ok:true,f:{id:'u1',nombre:'Cora',hp:4}},lista:'libre',id:'u1',via:'pg',origen:'hoja'});
    assert.equal(r.ok,false);assert.equal(x.llamadasCambiar.length,1);assert.equal(x.puestos.length,0);
    const dm=crearFalsas({rol:'dm'});
    dm.listas.libre.set('u1',{id:'u1',nombre:'Cora',hp:9,...unida});
    assert.equal(C.crear(dm.piezas).aplicar({res:{ok:true,f:{id:'u1',hp:4}},lista:'libre',id:'u1',via:'pg',origen:'hoja'}).ok,true);
    assert.equal(dm.llamadasCambiar.length,0);
  }
});
