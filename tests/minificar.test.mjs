// tools/minificar.mjs: minifica css/ y js/ de una carpeta copiada sin romper lo que otros archivos esperan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {minificaCarpeta, cargaEsbuild} from '../tools/minificar.mjs';

const hay = !!cargaEsbuild();

test('minificar: el script clásico conserva sus globales, el módulo sus exportaciones, y todo pesa menos', {skip: hay ? false : 'esbuild no está instalado'}, () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'hdm-min-'));
  try {
    mkdirSync(path.join(d, 'js/core'), {recursive: true}); mkdirSync(path.join(d, 'js/vistas'), {recursive: true}); mkdirSync(path.join(d, 'css'));
    const clasico = '/* global usado por otros archivos */\nfunction sumaGlobal(a, b) {\n  const resultado = a + b;   // comentario\n  return resultado;\n}\nconst CONSTANTE_GLOBAL = 7;\nvar variableGlobal = 3;\n';
    const modulo = "import {sumaLocal} from './otro.js';\nconst interno = 5;\nexport function usaInterno(valorLargo) {\n  const parcial = valorLargo * interno;\n  return sumaLocal(parcial, 1);\n}\nexport const NOMBRE_EXPORTADO = 'x';\n";
    const css = '/* comentario */\n.caja   {\n  color : #ff0000 ;\n  margin : 0 0 0 0 ;\n}\n';
    writeFileSync(path.join(d, 'js/core/clasico.js'), clasico);
    writeFileSync(path.join(d, 'js/vistas/modulo.js'), modulo);
    writeFileSync(path.join(d, 'css/a.css'), css);
    const r = minificaCarpeta(d);
    assert.deepEqual(r.avisos, []);
    assert.equal(r.minificados, 3);
    assert.ok(r.despues < r.antes);
    const c = readFileSync(path.join(d, 'js/core/clasico.js'), 'utf8');
    for (const n of ['sumaGlobal', 'CONSTANTE_GLOBAL', 'variableGlobal']) assert.ok(c.includes(n), `el global «${n}» sigue con su nombre`);
    assert.ok(!c.includes('resultado') && !c.includes('comentario'), 'los locales se acortan y el comentario se va');
    const m = readFileSync(path.join(d, 'js/vistas/modulo.js'), 'utf8');
    assert.ok(/export\s*\{[^}]*\busaInterno\b/.test(m) || m.includes('export function usaInterno'), 'usaInterno sigue exportándose con su nombre');
    assert.ok(m.includes('NOMBRE_EXPORTADO') && /['"]\.\/otro\.js['"]/.test(m), 'la otra exportación y la ruta del import no cambian');
    assert.ok(!m.includes('valorLargo'), 'los parámetros se acortan');
    assert.ok(readFileSync(path.join(d, 'css/a.css'), 'utf8').length < css.length);
  } finally { rmSync(d, {recursive: true, force: true}); }
});

test('minificar: un archivo que no se puede analizar se deja como estaba y se avisa', {skip: hay ? false : 'esbuild no está instalado'}, () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'hdm-min-'));
  try {
    mkdirSync(path.join(d, 'js'));
    const roto = 'function (((';
    writeFileSync(path.join(d, 'js/roto.js'), roto);
    const r = minificaCarpeta(d);
    assert.equal(readFileSync(path.join(d, 'js/roto.js'), 'utf8'), roto);
    assert.equal(r.avisos.length, 1);
    assert.match(r.avisos[0], /js\/roto\.js/);
  } finally { rmSync(d, {recursive: true, force: true}); }
});
