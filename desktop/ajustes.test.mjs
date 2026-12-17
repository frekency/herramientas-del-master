// Ajustes de la app de escritorio (zoom y pantalla encendida): límites del zoom, normalización y lectura/escritura en disco.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const A=createRequire(import.meta.url)('./ajustes.js');

test('el zoom sube y baja de 10 en 10, vuelve al 100 % y no sale de sus límites',()=>{
  assert.equal(A.pasoZoom(1,1),1.1);
  assert.equal(A.pasoZoom(1,-1),0.9);
  assert.equal(A.pasoZoom(1.7,0),1);
  assert.equal(A.pasoZoom(A.ZOOM_MAX,1),A.ZOOM_MAX);
  assert.equal(A.pasoZoom(A.ZOOM_MIN,-1),A.ZOOM_MIN);
  assert.equal(A.pasoZoom(0.7+0.1,1),0.9,'sin errores de coma flotante');
});
test('normaliza ajustes dañados o ajenos a los valores por defecto',()=>{
  assert.deepEqual(A.normaliza(null),{zoom:1,despierto:false});
  assert.deepEqual(A.normaliza({zoom:'x',despierto:1}),{zoom:1,despierto:false});
  assert.deepEqual(A.normaliza({zoom:9,despierto:true}),{zoom:A.ZOOM_MAX,despierto:true});
});
test('guarda y lee el archivo; sin archivo o roto, valores por defecto',()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'hdm-aj-')),f=path.join(d,'ajustes.json');
  try{
    assert.deepEqual(A.leer(f),A.DEFECTO);
    A.guardar(f,{zoom:1.3,despierto:true});
    assert.deepEqual(A.leer(f),{zoom:1.3,despierto:true});
    fs.writeFileSync(f,'{roto');
    assert.deepEqual(A.leer(f),A.DEFECTO);
  }finally{fs.rmSync(d,{recursive:true,force:true});}
});
