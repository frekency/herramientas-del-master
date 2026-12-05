// Inventario de controles del compendio (fase 3, tanda C1): el libro del compendio cambió el aspecto de #view-compendio (carcasa .gk-*,
// cintas A–Z, índice a la izquierda y entrada abierta a la derecha), pero tiene que ofrecer los MISMOS controles que antes. Como el estilo
// grimorio-compendio no tiene interruptor, no se compara «encendido contra apagado»: se compara contra una foto de los controles de antes del
// libro (tests/fixtures/compendio-controles.json, sacada una vez de `git show b1093cd:index.html`: las vistas #view-compendio y #view-ficha,
// las funciones del compendio y los oyentes de #cm-…). Cada elemento de la foto tiene que seguir en el index.html actual; se admiten
// controles nuevos (superconjunto). La ficha suelta (#view-ficha, #fc-body, #fc-crumbs) sigue: la usan criaturas, conjuros, armas y el
// compendio sin el estilo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ROOT,PAGE} from './lib.mjs';

const FOTO=JSON.parse(readFileSync(path.join(ROOT,'tests','fixtures','compendio-controles.json'),'utf8'));
const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// cómo se busca cada categoría en el index.html actual (marcado o plantillas JS)
const ESTA={
  'data-act':v=>PAGE.includes('data-act="'+v+'"')||PAGE.includes("data-act='"+v+"'"),
  'atributos':v=>new RegExp('\\b'+escRe(v)+'(?=[=\\s>"\'/])').test(PAGE),
  'ids':v=>PAGE.includes('id="'+v+'"')||PAGE.includes("'#"+v)||PAGE.includes("'"+v+"'"),
  'clases':v=>new RegExp('class="(?:[^"]* )?'+escRe(v)+'[ "]').test(PAGE),
  'funciones':v=>new RegExp('(?:^|\\n)(?:async )?(?:function '+escRe(v)+'\\(|const '+escRe(v)+'\\s*=)').test(PAGE)
};

test('la foto de controles de antes del libro del compendio está completa',()=>{
  assert.deepEqual(Object.keys(FOTO.categorias).sort(),Object.keys(ESTA).sort(),'categorías de la foto');
  for(const [k,c] of Object.entries(FOTO.categorias)){
    assert.ok(c.origen&&Array.isArray(c.valores)&&c.valores.length>0,'categoría vacía o sin origen: '+k);
    assert.deepEqual(c.valores,[...new Set(c.valores)].sort((x,y)=>x.localeCompare(y,'es')),'la lista de '+k+' va ordenada y sin repetidos');
  }
});

for(const [k,c] of Object.entries(FOTO.categorias))
  test('compendio: siguen todos los '+k+' de antes del libro ('+c.valores.length+')',()=>{
    const faltan=c.valores.filter(v=>!ESTA[k](v));
    assert.deepEqual(faltan,[],'faltan en index.html '+faltan.length+' '+k+' que el compendio tenía antes del libro: '+faltan.join(', '));
  });

test('los nodos de siempre siguen dentro de #view-compendio (el libro los envuelve, no los mueve de vista)',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-compendio"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista del compendio');
  const v=PAGE.slice(i,j);
  for(const s of ['id="cm-count"','data-cmnav','class="modline"','id="cm-q"','id="cm-f1"','id="cm-f2"','id="cm-fu"','id="cm-new"','data-act="itnew"','id="cm-list"'])
    assert.ok(v.includes(s),'«'+s+'» ya no está en #view-compendio');
  assert.ok(v.indexOf('id="cm-q"')<v.indexOf('id="cm-list"'),'el buscador va antes que la lista');
});

test('la entrada del libro es la ficha real (renderFicha → bOtherView, con giveBar e itBar)',()=>{
  assert.match(PAGE,/function renderFicha\(tab,slug,el=\$\('#fc-body'\),migas=\$\('#fc-crumbs'\)\)/,'renderFicha sigue pintando en #fc-body por defecto');
  assert.match(PAGE,/el\.innerHTML=tab==='criaturas'\?crActions\(x\)\+sbHTML\(x,null\):bOtherView\(tab\+':'\+x\.n,false\);/,'la ficha sale de bOtherView (o de crActions + sbHTML)');
  assert.match(PAGE,/return `\$\{giveBar\(ty,x\.n\)\}\$\{itBar\(ty,x\)\}/,'bOtherView sigue empezando por giveBar e itBar');
  assert.match(PAGE,/renderFicha\(tab,slug,el,null\)/,'el libro pinta la entrada con renderFicha en su página derecha');
});
