// Motor de sincronización (js/core/sync-core.js), conflictos: si se movieron los dos lados gana el último que guarda (lo local se sube sobre la versión
// de la cuenta), salvo donde opts.localGana lo excluye (ahí sigue mandando la cuenta) y salvo un borrado local frente a una cuenta que se movió y sigue
// viva (sobrevive lo ajeno). opts.noEscribe: claves que el usuario nunca puede escribir. Funciones puras: sin red ni almacén.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,read} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="sync-core">([\s\S]*?)<\/script>/)[1])(window);
const S=window.Sincro;

/* servidor simulado (misma semántica que Supabase: versión que sube el servidor, escritura condicional a la versión base, borrado lógico) */
function servidor(){
  const filas={};let reloj=1000;
  return {filas,
    leer:()=>Object.fromEntries(Object.entries(filas).map(([k,f])=>[k,{...f}])),
    escribir({clave,valor,borrado,base}){
      const f=filas[clave];
      if(!f){if(base!==0)return {ok:false};}else if(f.version!==base)return {ok:false};
      filas[clave]={valor:borrado?null:valor,version:(f?f.version:0)+1,actualizado:++reloj,borrado:!!borrado};
      return {ok:true,version:filas[clave].version};
    }};
}
const local=(clave,o)=>({items:{[clave]:{valor:{t:'mía'},bv:1,mod:5000,dirty:true,del:false,...o}}});
const nube=(o)=>({valor:{t:'nube'},version:2,actualizado:4000,borrado:false,...o});

test('conflicto: se sube lo local con base = versión de la cuenta, sin bajar nada',()=>{
  const r=S.fusionar(local('n'),{n:nube()},9000);
  assert.deepEqual(r.subir,[{clave:'n',valor:{t:'mía'},borrado:false,base:2}]);
  assert.deepEqual(r.bajados,[]);assert.deepEqual(r.borrados,[]);assert.deepEqual(r.rechazadas,[]);
  assert.deepEqual(r.l.items.n.valor,{t:'mía'});assert.equal(r.l.items.n.dirty,true);assert.equal(r.l.items.n.bv,2);
});

test('conflicto con localGana falso: sigue mandando la cuenta (baja lo remoto y no sube nada)',()=>{
  const llamadas=[];
  const r=S.fusionar(local('n'),{n:nube()},9000,{localGana:(k,L,X)=>{llamadas.push([k,L.valor.t,X.version]);return false;}});
  assert.deepEqual(r.subir,[]);assert.deepEqual(r.bajados,['n']);
  assert.deepEqual(r.l.items.n.valor,{t:'nube'});assert.equal(r.l.items.n.dirty,false);assert.equal(r.l.items.n.bv,2);
  assert.deepEqual(llamadas,[['n','mía',2]],'el predicado recibe clave, elemento local y remoto');
  // la misma clave excluida frente a un borrado de la cuenta: se quita de aquí
  const b=S.fusionar(local('n'),{n:nube({valor:null,borrado:true})},9000,{localGana:()=>false});
  assert.deepEqual(b.subir,[]);assert.deepEqual(b.borrados,['n']);assert.ok(!b.l.items.n);
});

test('localGana se decide por clave y solo cuando hay conflicto de verdad',()=>{
  const l={items:{
    a:{valor:{t:'a local'},bv:1,mod:1,dirty:true,del:false},        // conflicto, permitida
    b:{valor:{t:'b local'},bv:1,mod:1,dirty:true,del:false},        // conflicto, excluida (p. ej. vetada o de solo lectura)
    c:{valor:{t:'igual'},bv:1,mod:1,dirty:true,del:false},          // mismo contenido: nada que decidir
    d:{valor:{t:'d local'},bv:2,mod:1,dirty:true,del:false},        // la cuenta no se movió: se sube sin preguntar
    e:{valor:{t:'e vieja'},bv:1,mod:1,dirty:false,del:false}}};     // sin tocar aquí: sigue a la cuenta
  const remoto={a:nube({valor:{t:'a nube'}}),b:nube({valor:{t:'b nube'}}),c:nube({valor:{t:'igual'}}),d:nube({valor:{t:'d base'}}),e:nube({valor:{t:'e nueva'}})};
  const preguntadas=[];
  const r=S.fusionar(l,remoto,9000,{localGana:k=>{preguntadas.push(k);return k!=='b';}});
  assert.deepEqual(preguntadas.sort(),['a','b'],'solo se pregunta en los conflictos con contenidos distintos');
  assert.deepEqual(r.subir.map(u=>[u.clave,u.base]).sort(),[['a',2],['d',2]]);
  assert.equal(r.l.items.b.valor.t,'b nube');assert.equal(r.l.items.b.dirty,false);
  assert.equal(r.l.items.c.dirty,false);assert.equal(r.l.items.c.bv,2);
  assert.equal(r.l.items.e.valor.t,'e nueva');
});

test('remoto borrado y local editado: gana lo local y se sube como restauración sobre la versión del borrado',()=>{
  const r=S.fusionar(local('n'),{n:nube({valor:null,borrado:true,version:3})},9000);
  assert.deepEqual(r.subir,[{clave:'n',valor:{t:'mía'},borrado:false,base:3}]);
  assert.deepEqual(r.borrados,[]);assert.equal(r.l.items.n.bv,3);assert.equal(r.l.items.n.dirty,true);
  // de punta a punta con el servidor: la fila vuelve a existir
  const srv=servidor();srv.escribir({clave:'n',valor:{t:'v1'},base:0});srv.escribir({clave:'n',valor:{t:'v2'},base:1});srv.escribir({clave:'n',borrado:true,base:2});
  const x=srv.leer().n,f=S.fusionar(local('n',{bv:2}),{n:x},9000);
  const w=srv.escribir(f.subir[0]);assert.ok(w.ok);
  assert.equal(srv.filas.n.borrado,false);assert.deepEqual(srv.filas.n.valor,{t:'mía'});assert.equal(srv.filas.n.version,4);
});

test('local borrado y remoto editado: NO gana el borrado, sobrevive lo ajeno (el borrado por ausencia en memoria no pisa una edición de otro dispositivo)',()=>{
  const l={items:{n:{valor:{t:'vieja'},bv:1,mod:5000,dirty:true,del:true}}};
  const r=S.fusionar(l,{n:nube()},9000);
  assert.deepEqual(r.subir,[],'el borrado no se sube');
  assert.deepEqual(r.bajados,['n']);assert.equal(r.l.items.n.del,false);assert.deepEqual(r.l.items.n.valor,{t:'nube'});
  assert.equal(r.l.items.n.dirty,false);assert.equal(r.l.items.n.bv,2);
  // da igual lo que diga localGana: el borrado local nunca decide frente a una cuenta viva que se movió
  let preguntas=0;const g=S.fusionar(l,{n:nube()},9000,{localGana:()=>{preguntas++;return true;}});
  assert.deepEqual(g.subir,[]);assert.deepEqual(g.bajados,['n']);assert.equal(preguntas,0);
  // en lectura incremental pasa igual
  const i=S.fusionar(l,{n:nube()},9000,{incremental:true});
  assert.deepEqual(i.subir,[]);assert.deepEqual(i.bajados,['n']);
  // si los dos lados lo borraron no hay nada que subir
  const d=S.fusionar(l,{n:nube({valor:null,borrado:true})},9000);
  assert.deepEqual(d.subir,[]);assert.ok(!d.l.items.n);
});

test('local borrado y la cuenta no se movió: el borrado sí se sube; de punta a punta, la edición ajena sobrevive al borrado',()=>{
  const l={items:{n:{valor:{t:'vieja'},bv:2,mod:5000,dirty:true,del:true}}};
  const r=S.fusionar(l,{n:nube()},9000);   // la cuenta sigue en la versión 2 (la que vio el borrado)
  assert.deepEqual(r.subir,[{clave:'n',valor:null,borrado:true,base:2}]);assert.equal(r.l.items.n.del,true);
  // dos dispositivos: A borra por ausencia, B edita antes de que A suba. A vuelve a leer y se queda con lo de B; la fila no se borra
  const srv=servidor();srv.escribir({clave:'n',valor:{t:'v1'},base:0});
  const a=S.fusionar(S.vacio(),srv.leer(),1000).l;                                  // A baja v1
  const b=S.fusionar(S.vacio(),srv.leer(),1000).l;                                  // B también
  const ba=S.borrar(a,'n',2000).l;                                                 // A: ya no está en memoria
  const eb=S.editar(b,'n',{t:'editada en B'},2100).l;                              // B: edita
  const fb=S.fusionar(eb,srv.leer(),2200);srv.escribir(fb.subir[0]);                // B sube (la cuenta no se había movido)
  const fa=S.fusionar(ba,srv.leer(),2300);                                         // A: se movieron los dos
  assert.deepEqual(fa.subir,[]);assert.deepEqual(fa.l.items.n.valor,{t:'editada en B'});assert.equal(srv.filas.n.borrado,false);
});

test('opts.noEscribe: lo que este usuario no puede escribir no se sube ni sin conflicto (baja la cuenta o queda solo aquí, sin pendiente)',()=>{
  const sucio=(o)=>({valor:{t:'mía'},bv:2,mod:5000,dirty:true,del:false,...o});
  const noEscribe=k=>k.startsWith('x');
  const l={items:{x1:sucio(),x2:sucio({bv:0}),x3:sucio({del:true}),y1:sucio()}};
  // la cuenta no se movió en x1 (mismo bv): sin noEscribe se subiría
  const base=S.fusionar(l,{x1:nube(),y1:nube()},9000,{incremental:true});
  assert.deepEqual(base.subir.map(u=>u.clave).sort(),['x1','x2','x3','y1']);
  const r=S.fusionar(l,{x1:nube(),y1:nube()},9000,{incremental:true,noEscribe});
  assert.deepEqual(r.subir.map(u=>u.clave),['y1'],'solo se sube lo que sí se puede escribir');
  assert.deepEqual(r.l.items.x1.valor,{t:'nube'});assert.equal(r.l.items.x1.dirty,false);assert.ok(r.bajados.includes('x1'),'hay remoto: baja');
  assert.deepEqual(r.l.items.x2.valor,{t:'mía'});assert.equal(r.l.items.x2.dirty,false,'sin remoto: la edición queda aquí y no se marca pendiente');
  assert.ok(!r.l.items.x3,'un borrado que no se puede subir se descarta');
  assert.equal(S.pendientes(r.l),1,'solo y1 sigue pendiente');
  // lo que no está editado sigue a la cuenta como siempre, y noEscribe no se pregunta por claves sin editar
  const q=S.fusionar({items:{x4:{valor:1,bv:1,mod:1,dirty:false,del:false}}},{x4:nube({valor:2})},9000,{noEscribe:()=>true});
  assert.deepEqual(q.l.items.x4.valor,2);
});

test('rechazadas: lo que no cabe no se sube, sigue dirty y se informa con su clave (quien llama lo cuenta aparte)',()=>{
  const grande={t:'x'.repeat(S.MAX_VALOR+10)};
  const l={items:{g:{valor:grande,bv:0,mod:1,dirty:true,del:false},n:{valor:{t:'ok'},bv:0,mod:1,dirty:true,del:false}}};
  for(const remoto of [{},{g:nube({version:1})}]){
    const r=S.fusionar(l,remoto,9000);
    assert.deepEqual(r.rechazadas,[{clave:'g',motivo:'demasiado_grande'}],'con o sin conflicto');
    assert.deepEqual(r.subir.map(u=>u.clave),['n'],'lo demás sí se sube; lo grande no');
    assert.equal(r.l.items.g.dirty,true,'sigue dirty: por eso marcas.js lo excluye de los pendientes (SP/SC/PJS.grandes)');
  }
  // editar lo rechaza antes de entrar en el estado: la detección (scDetect, pjsDetectar, spRun) lo recoge con este error
  assert.equal(S.editar(S.vacio(),'g',grande,1).error,'demasiado_grande');
});

test('la fusión por entrada (fundir) y el mismo contenido siguen yendo antes que localGana',()=>{
  const l={items:{'dia:x':{valor:{v:1},bv:1,mod:1,dirty:true,del:false},n:{valor:{a:1,b:2},bv:1,mod:1,dirty:true,del:false}}};
  const remoto={'dia:x':nube({valor:{v:2}}),n:nube({valor:{b:2,a:1}})};
  let preguntas=0;
  const r=S.fusionar(l,remoto,9000,{fundir:(k,a,b)=>k.startsWith('dia:')?{v:a.v+b.v}:undefined,localGana:()=>{preguntas++;return false;}});
  assert.equal(preguntas,0);
  assert.deepEqual(r.l.items['dia:x'].valor,{v:3});assert.deepEqual(r.subir.map(u=>[u.clave,u.base,u.valor]),[['dia:x',2,{v:3}]]);
  assert.equal(r.l.items.n.dirty,false);assert.equal(r.l.items.n.bv,2);
});

test('lectura incremental: tras un conflicto sin poder subir, la pasada siguiente sube sobre la versión ya vista',()=>{
  const r1=S.fusionar(local('n'),{n:nube({version:5})},9000,{incremental:true});
  assert.equal(r1.l.items.n.bv,5);
  // la siguiente pasada no trae la fila (no ha cambiado): se sube con base 5, sin volver a decidir
  const r2=S.fusionar(r1.l,{},9100,{incremental:true});
  assert.deepEqual(r2.subir,[{clave:'n',valor:{t:'mía'},borrado:false,base:5}]);
});

test('dos dispositivos que editan lo mismo: el que guarda después se queda, los dos convergen y no hay bucle',()=>{
  const srv=servidor();
  const disp=()=>({l:S.vacio(),
    editar(k,v,t){this.l=S.editar(this.l,k,v,t).l;},
    borrar(k,t){this.l=S.borrar(this.l,k,t).l;},
    sync(t,opts){let pasadas=0;
      for(;pasadas<3;pasadas++){const r=S.fusionar(this.l,srv.leer(),t,opts);this.l=r.l;if(!r.subir.length)break;
        let rechazo=false;for(const u of r.subir){const w=srv.escribir(u);if(w.ok)this.l=S.confirmar(this.l,{clave:u.clave,version:w.version});else rechazo=true;}
        if(!rechazo)break;}
      return pasadas;},
    datos(){return S.vivos(this.l);}});
  const a=disp(),b=disp();
  a.editar('n',{t:'base'},1);a.sync(2);b.sync(3);
  a.editar('n',{t:'A'},10);b.editar('n',{t:'B'},11);
  a.sync(12);assert.equal(srv.filas.n.version,2);
  assert.equal(b.sync(13),0,'b sube de una vez sobre la versión de a (sin reintentos en caliente)');
  a.sync(14);
  assert.deepEqual(a.datos(),{n:{t:'B'}});assert.deepEqual(b.datos(),{n:{t:'B'}});
  assert.equal(S.pendientes(a.l)+S.pendientes(b.l),0);
  // si otro se adelanta entre la lectura y la escritura, la escritura se rechaza (versión base) y la pasada siguiente vuelve a leer y a decidir
  b.editar('n',{t:'B2'},20);a.editar('n',{t:'A2'},21);
  const rb=S.fusionar(b.l,srv.leer(),22);                 // b lee la versión 3...
  a.sync(23);assert.equal(srv.filas.n.version,4);          // ...a se adelanta (versión 4)...
  assert.equal(srv.escribir(rb.subir[0]).ok,false);        // ...y la escritura de b, con base 3, se rechaza: nada se pierde ni se sobrescribe a ciegas
  b.sync(24);a.sync(25);
  assert.deepEqual(a.datos(),b.datos());assert.deepEqual(a.datos(),{n:{t:'B2'}});
});

test('pisadas: solo las claves donde lo local se sube sobre una versión viva y distinta de la cuenta (aviso «gana el último que guarda»)',()=>{
  // conflicto con contenidos distintos y local ganando (sin predicado o con predicado que lo permite)
  const r=S.fusionar(local('n'),{n:nube()},9000);
  assert.deepEqual(r.pisadas,['n']);assert.deepEqual(r.subir.map(u=>u.clave),['n']);
  assert.deepEqual(S.fusionar(local('n'),{n:nube()},9000,{localGana:()=>true}).pisadas,['n']);
  // localGana falso: manda la cuenta, nada se pisa
  const c=S.fusionar(local('n'),{n:nube()},9000,{localGana:()=>false});
  assert.deepEqual(c.pisadas,[]);assert.deepEqual(c.subir,[]);
  // sin conflicto (la cuenta no se movió), mismo contenido, o clave sin editar: no se pisa nada
  assert.deepEqual(S.fusionar(local('n',{bv:2}),{n:nube()},9000).pisadas,[]);
  assert.deepEqual(S.fusionar(local('n',{valor:{t:'nube'}}),{n:nube()},9000).pisadas,[]);
  assert.deepEqual(S.fusionar(local('n',{dirty:false}),{n:nube()},9000).pisadas,[]);
  // sin remoto: alta nueva, tampoco
  assert.deepEqual(S.fusionar(local('n',{bv:0}),{},9000).pisadas,[]);
  // varias claves: solo las que pisan
  const l={items:{a:{valor:{t:'a local'},bv:1,mod:1,dirty:true,del:false},b:{valor:{t:'b local'},bv:1,mod:1,dirty:true,del:false},d:{valor:{t:'d local'},bv:2,mod:1,dirty:true,del:false}}};
  const m=S.fusionar(l,{a:nube({valor:{t:'a nube'}}),b:nube({valor:{t:'b nube'}}),d:nube({valor:{t:'d base'}})},9000,{localGana:k=>k!=='b'});
  assert.deepEqual(m.pisadas,['a'],'b la decide la cuenta y d no tuvo conflicto');
});

test('pisadas: vacío si se funde (dia:), si solo restaura un borrado de la cuenta o si el borrado local no gana',()=>{
  const fundir=(k,a,b)=>k.startsWith('dia:')?{v:a.v+b.v}:undefined;
  const l={items:{'dia:x':{valor:{v:1},bv:1,mod:1,dirty:true,del:false}}};
  const f=S.fusionar(l,{'dia:x':nube({valor:{v:2}})},9000,{fundir});
  assert.deepEqual(f.pisadas,[],'lo fundido no es una pisada');assert.equal(f.subir.length,1,'aunque se suba lo fundido');
  // restauración: la cuenta lo tenía borrado y aquí se editó → se sube, pero no pisa a nadie
  const r=S.fusionar(local('n'),{n:nube({valor:null,borrado:true,version:3})},9000);
  assert.equal(r.subir.length,1);assert.deepEqual(r.pisadas,[]);
  // borrado local frente a una edición ajena: sobrevive lo ajeno; los dos borraron: nada
  const b=S.fusionar({items:{n:{valor:{t:'vieja'},bv:1,mod:5000,dirty:true,del:true}}},{n:nube()},9000);
  assert.deepEqual(b.pisadas,[]);
  const d=S.fusionar({items:{n:{valor:{t:'vieja'},bv:1,mod:5000,dirty:true,del:true}}},{n:nube({valor:null,borrado:true})},9000);
  assert.deepEqual(d.pisadas,[]);
  // lo que no cabe en la cuenta no se sube y por tanto no se avisa
  const grande={t:'x'.repeat(S.MAX_VALOR+10)};
  assert.deepEqual(S.fusionar(local('n',{valor:grande}),{n:nube()},9000).pisadas,[]);
  assert.deepEqual(S.fusionar(S.vacio(),{},9000).pisadas,[],'siempre existe, aunque vacío');
});

test('el aviso de pisadas: un toast agrupado por pasada, tras confirmar la subida, sin avisar en login ni para dia:, con espera de 60 s',()=>{
  const cc=read('js/servicios/campanas-cuentas-y-sincronizacion.js'),dp=read('js/servicios/datos-personales.js'),pj=read('js/servicios/personajes-sync.js');
  assert.match(cc,/function scAvisoPisadas\(/);
  assert.match(cc,/Has guardado sobre un cambio hecho desde otro dispositivo: /,'texto del aviso en español, sin jerga');
  assert.match(cc,/PISADAS_ESPERA=60000/,'como mucho uno cada 60 s');
  assert.match(cc,/export \{[^}]*\bscAvisoPisadas\b/);
  // datos personales: tras confirmar (w.ok) se anota con su rótulo legible y no se avisa en el modo login
  assert.match(dp,/if\(w\.ok\)\{[^\n]*\n\s*if\(f\.pisadas\.includes\(u\.clave\)\)pis\.add\(spNombre\(u\.clave\)/);
  assert.match(dp,/if\(modo!=='login'\)scAvisoPisadas\(\[\.\.\.pis\]\)/);
  // campaña: tras confirmar, sin los diarios (dia:), un solo aviso por pasada que incluye lo de los personajes
  assert.match(cc,/f\.pisadas\.includes\(u\.clave\)&&!u\.clave\.startsWith\('dia:'\)\)pis\.add\(scNomPisada\(u\.clave\)\)/);
  assert.match(cc,/pjsRun\(manual,true\)[^\n]*pisadas/);
  assert.match(cc,/scAvisoPisadas\(\[\.\.\.pis\]\)/);
  // personajes: nombre de la ficha o «una ficha»; pjsRun avisa solo si no lo agrupa scRun
  assert.match(pj,/f\.pisadas\.includes\(k\)&&!u\.borrado[^\n]*'la ficha «'\+nom\+'»':'una ficha'/);
  assert.match(pj,/if\(!agrupa\)scAvisoPisadas\(res\.pisadas\)/);
});
