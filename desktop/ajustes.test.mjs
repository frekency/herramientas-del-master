// Ajustes de la app de escritorio (zoom, pantalla encendida y ventana de mesa al iniciar): límites del zoom, normalización y lectura/escritura en disco.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const A=createRequire(import.meta.url)('./ajustes.js'),atajos=createRequire(import.meta.url)('./atajos.js').normaliza(null);

test('el zoom sube y baja de 10 en 10, vuelve al 100 % y no sale de sus límites',()=>{
  assert.equal(A.pasoZoom(1,1),1.1);
  assert.equal(A.pasoZoom(1,-1),0.9);
  assert.equal(A.pasoZoom(1.7,0),1);
  assert.equal(A.pasoZoom(A.ZOOM_MAX,1),A.ZOOM_MAX);
  assert.equal(A.pasoZoom(A.ZOOM_MIN,-1),A.ZOOM_MIN);
  assert.equal(A.pasoZoom(0.7+0.1,1),0.9,'sin errores de coma flotante');
});
test('el zoom se limita a lo que cabe: la página no baja de 900 px de ancho',()=>{
  assert.equal(A.zoomQueCabe(1,1920),1);
  assert.equal(A.zoomQueCabe(1.5,1920),1.5);
  for(const ancho of [884,900,1280])assert.ok(ancho/A.zoomQueCabe(2,ancho)>=900,'con '+ancho+' px');
  assert.equal(A.zoomQueCabe(1.2,0),1.2,'sin ancho conocido, el zoom pedido');
});
test('normaliza ajustes dañados o ajenos a los valores por defecto',()=>{
  assert.deepEqual(A.normaliza(null),{zoom:1,despierto:false,mesa:true,anchos:{},atajos});
  assert.deepEqual(A.normaliza({zoom:'x',despierto:1}),{zoom:1,despierto:false,mesa:true,anchos:{},atajos});
  assert.deepEqual(A.normaliza({zoom:9,despierto:true,mesa:false,anchos:{'A|1x1':54.4,b:'x',c:9999}}),{zoom:A.ZOOM_MAX,despierto:true,mesa:false,anchos:{'A|1x1':54.4},atajos});
});
test('guarda y lee el archivo; sin archivo o roto, valores por defecto',()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'hdm-aj-')),f=path.join(d,'ajustes.json');
  try{
    assert.deepEqual(A.leer(f),A.DEFECTO);
    A.guardar(f,{zoom:1.3,despierto:true,mesa:false});
    assert.deepEqual(A.leer(f),{zoom:1.3,despierto:true,mesa:false,anchos:{},atajos});
    fs.writeFileSync(f,'{roto');
    assert.deepEqual(A.leer(f),A.DEFECTO);
  }finally{fs.rmSync(d,{recursive:true,force:true});}
});
