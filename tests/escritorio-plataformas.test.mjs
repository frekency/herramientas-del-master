// Las pruebas de la app de escritorio (desktop/, lo que corre «npm test» en el compilador de GitHub) también pasan en las plataformas que se compilan: Windows y Mac.
// La suite de la raíz no las ejecutaba y la 1.155 y la 1.156 se quedaron sin instalador de Mac porque una prueba solo fallaba allí (el Electron simulado no tenía
// Menu.buildFromTemplate, que main.js usa solo en macOS). Aquí se pasan con la plataforma simulada (desktop/simular-darwin.cjs), de modo que ese fallo salta en el
// hook de push y no en GitHub. Se pasan los mismos archivos que lista «test» de desktop/package.json.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {ROOT,json} from './lib.mjs';

const DESK=path.join(ROOT,'desktop');
const pk=json('desktop/package.json');
const ARCHIVOS=String(pk.scripts.test).replace(/^node --test\s+/,'').split(/\s+/).filter(Boolean);

function corre(plataforma){
  const args=[...(plataforma?['--require','./simular-darwin.cjs']:[]),'--test',...ARCHIVOS];
  const r=spawnSync(process.execPath,args,{cwd:DESK,encoding:'utf8',timeout:120000,env:{...process.env,SIMULAR_PLATAFORMA:plataforma||''}});
  const m=(r.stdout+r.stderr).match(/ℹ (pass|fail) \d+/g)||[];
  assert.equal(r.status,0,'fallan pruebas de desktop'+(plataforma?' simulando '+plataforma:'')+':\n'+(r.stdout+r.stderr).split('\n').filter(l=>/^✖|not ok|Error/.test(l)).slice(0,12).join('\n')+'\n'+m.join(' '));
}

test('desktop: la lista de pruebas del script «test» existe y «test:mac» pasa los mismos archivos',()=>{
  assert.ok(ARCHIVOS.length>=3,'archivos de prueba: '+ARCHIVOS.join(' '));
  assert.equal(String(pk.scripts['test:mac']).replace(/^node --require \.\/simular-darwin\.cjs --test\s+/,'').split(/\s+/).join(' '),ARCHIVOS.join(' '),'test y test:mac deben probar lo mismo');
});
test('desktop: las pruebas pasan en la plataforma del equipo',()=>corre(''));
test('desktop: las pruebas pasan simulando macOS (lo que solo se veía en el compilador de Mac)',()=>corre('darwin'));
