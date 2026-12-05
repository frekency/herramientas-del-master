// Inventario de controles de la campaña (fase 4a, A4): el libro de campaña (tandas A1-A3) cambió el aspecto de #view-campana,
// #view-encuentros y #view-jugadores, pero tiene que ofrecer los MISMOS controles que antes. Como el estilo grimorio-campana ya no tiene
// interruptor, no se compara «encendido contra apagado»: se compara contra una foto de los controles de antes del libro
// (tests/fixtures/campana-controles.json, sacada una vez de `git show b1093cd:index.html`). Cada elemento de la foto tiene que seguir en el
// index.html actual; se admiten controles nuevos (superconjunto).
// En la tanda A7 el Sr. Soto pidió quitar el calendario del libro: se retiraron de la foto, a propósito, cpcaldia, cpcalmes y #cp-cal (lo
// dice la descripción de la foto); no es una pérdida accidental.
// La seguridad de rol (lo que el jugador no ve ni sube) ya la prueban campana-jugador-ui (sin «+ Nuevo», sin Preparar ni Encuentros, grupo en
// solo lectura) y notas-dm-sesion-ui (sin el bloque de notas del máster ni la clave dmn:); aquí solo se comprueba que, al meter Grupo en el
// libro, sus controles de máster siguen dentro de un data-dmonly.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT,PAGE} from './lib.mjs';

const FOTO=JSON.parse(readFileSync(path.join(ROOT,'tests','fixtures','campana-controles.json'),'utf8'));
const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// cómo se busca cada categoría en el index.html actual (marcado o plantillas JS)
const ESTA={
  'data-act':v=>PAGE.includes('data-act="'+v+'"')||PAGE.includes("data-act='"+v+"'"),
  'atributos':v=>new RegExp('\\b'+escRe(v)+'(?=[=\\s>"\'/])').test(PAGE),
  'atributos-valor':v=>PAGE.includes(v),
  'ids':v=>PAGE.includes('id="'+v+'"')||PAGE.includes("'#"+v)||PAGE.includes("'"+v+"'")
};

test('la foto de controles de antes del libro está completa',()=>{
  assert.deepEqual(Object.keys(FOTO.categorias).sort(),Object.keys(ESTA).sort(),'categorías de la foto');
  for(const [k,c] of Object.entries(FOTO.categorias)){
    assert.ok(c.origen&&Array.isArray(c.valores)&&c.valores.length>0,'categoría vacía o sin origen: '+k);
    assert.deepEqual(c.valores,[...new Set(c.valores)].sort((x,y)=>x.localeCompare(y,'es')),'la lista de '+k+' va ordenada y sin repetidos');
  }
});

for(const [k,c] of Object.entries(FOTO.categorias))
  test('campaña: siguen todos los '+k+' de antes del libro ('+c.valores.length+')',()=>{
    const faltan=c.valores.filter(v=>!ESTA[k](v));
    assert.deepEqual(faltan,[],'faltan en index.html '+faltan.length+' '+k+' que la campaña tenía antes del libro: '+faltan.join(', '));
  });

test('Grupo dentro del libro: los controles de máster siguen marcados data-dmonly',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-jugadores"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista de Grupo');
  const v=PAGE.slice(i,j);
  const bloque=v.match(/<div class="inline" data-dmonly[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(bloque,'falta el bloque de acciones de máster con data-dmonly');
  for(const a of ['pcnew','grpnew','openio'])assert.ok(bloque[1].includes('data-act="'+a+'"'),'«'+a+'» fuera del bloque data-dmonly');
  assert.match(v,/<form id="grp-new" [^>]*data-dmonly/,'el formulario de grupo nuevo es solo del máster');
  assert.match(v,/<a class="btn" href="#modulos">/,'sigue el acceso a Módulos');
  assert.match(v,/<div class="inline" data-dmonly[^>]*><a class="btn" href="#modulos">/,'Módulos es solo del máster');
  assert.match(v,/<p class="hint" data-dmonly>Un grupo es un bando/,'la explicación de grupos es solo del máster');
});

// A6: la franja de sesión (#sesbar) ya no se pinta dentro del libro; sus controles están en la cinta «Opciones» (gcOpcRender), con los mismos data-act
test('Opciones lleva los controles de la franja de sesión con los mismos data-act',()=>{
  const i=PAGE.indexOf('function gcOpcRender('),j=PAGE.indexOf('\nfunction ',i+10);
  assert.ok(i>0&&j>i,'falta gcOpcRender');
  const f=PAGE.slice(i,j);
  for(const a of ['sesstart','sesjuego','sesend','relcorto','rellargo','relabrir'])assert.ok(f.includes('data-act="'+a+'"'),'Opciones sin «'+a+'»');
  assert.match(PAGE,/const CP_GRUPOS=\[[^\n]*\['Opciones',\['opciones'\]\]\];/,'Opciones es un grupo (cinta) del máster');
  assert.match(PAGE,/const cpGrupos=\(\)=>esJug\(\)\?\[\['Resumen',\['resumen'\]\],\['Jugar',[^\n]*\['Grupo',\['jugadores'\]\]\]:CP_GRUPOS;/,'el jugador sigue con Jugar y Grupo (y, desde A8, Resumen delante)');
});
// A8: la barra del reloj (#relbar) tampoco se pinta dentro del libro. Sus data-act siguen todos: relcorto, rellargo y relabrir en Opciones
// (arriba) y en relRender; relsum, relclima y relinit en el diálogo del reloj (relModalHTML), que abre relabrir. No se retira ninguno.
test('los controles del reloj siguen con los mismos data-act',()=>{
  const cuerpo=n=>{const i=PAGE.indexOf('function '+n+'('),j=PAGE.indexOf('\nfunction ',i+10);assert.ok(i>0&&j>i,'falta '+n);return PAGE.slice(i,j);};
  const r=cuerpo('relRender'),m=cuerpo('relModalHTML');
  for(const a of ['relcorto','rellargo','relabrir'])assert.ok(r.includes('data-act="'+a+'"'),'relRender sin «'+a+'»');
  for(const a of ['relsum','relclima','relinit'])assert.ok(m.includes('data-act="'+a+'"'),'el diálogo del reloj sin «'+a+'»');
  assert.ok(PAGE.includes('<div id="relbar" class="sesbar" role="status" hidden></div>'),'sigue #relbar');
});
