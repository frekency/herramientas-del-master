// Número de versión coherente en todos los sitios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read,PAGE} from './lib.mjs';

const V=read('VERSION').trim(),[MA,MI]=V.split('.'),SHORT=`v${MA}.${MI}`;
test(`versión ${V} igual en VERSION, CHANGELOG.md, menú y changelog de la página`,()=>{
  assert.match(V,/^\d+\.\d+\.\d+$/);
  assert.equal(read('CHANGELOG.md').match(/^## \[(\d+\.\d+\.\d+)\]/m)?.[1],V,'CHANGELOG.md no empieza por esta versión');
  assert.match(PAGE,new RegExp(`class="navver"[^>]*>${SHORT.replace('.','\.')}<`),'versión de Preferencias (Novedades)');
  const pref=PAGE.match(/<section class="mm-prefs" id="mm-prefs"[\s\S]*?<\/section>/)[0];   // tanda 3b: Preferencias, sección de la página Cuenta (antes el diálogo #prefmodal)
  assert.match(pref,new RegExp(`Novedades · <a href="#cambios" class="navver"[^>]*>${SHORT.replace('.','\.')}<`),'la versión va en Preferencias, en «Novedades»');
  assert.equal(PAGE.match(/<li><h3>(v\d+\.\d+(?:\.\d+)?) </)?.[1],SHORT,'primera entrada del changelog de la página');
});
