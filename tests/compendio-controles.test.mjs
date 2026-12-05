// Inventario de controles del compendio (fase 3, tanda C1): el libro del compendio cambió el aspecto de #view-compendio (carcasa .gk-*,
// cintas A–Z, índice a la izquierda y entrada abierta a la derecha), pero tiene que ofrecer los MISMOS controles que antes. Como el estilo
// grimorio-compendio no tiene interruptor, no se compara «encendido contra apagado»: se compara contra una foto de los controles de antes del
// libro (tests/fixtures/compendio-controles.json, sacada una vez de `git show b1093cd:index.html`: las vistas #view-compendio y #view-ficha,
// las funciones del compendio y los oyentes de #cm-…). Cada elemento de la foto tiene que seguir en el index.html actual; se admiten
// controles nuevos (superconjunto). La ficha suelta (#view-ficha, #fc-body, #fc-crumbs) sigue: la usan criaturas, conjuros, armas y el
// compendio sin el estilo. Tanda C2: la foto incluye también los controles de Conjuros de antes de su libro (`git show 5da0ff4:index.html`).
// Tanda C3: y los del Bestiario de antes del suyo (`git show 1c53be9:index.html`: #view-criaturas, renderCreatureView, crActions, sbHTML,
// searchBest, crBadges, crSrc, crSrcAb, allBest, tkey y los oyentes de #vc-…). No se retiró ninguno.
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

test('los nodos de siempre siguen dentro de #view-conjuros (tanda C2: el libro de conjuros los envuelve, no los mueve de vista)',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-conjuros"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista de conjuros');
  const v=PAGE.slice(i,j);
  for(const s of ['id="vs-count"','data-cmnav','class="modline"','id="bk-count"','id="vs-q"','id="vs-lv"','id="vs-cls"','id="vs-sch"','id="vs-fu"','id="vs-sort"','id="vs-conc"','id="vs-rit"','data-act="itnew" data-ty="conjuros"','id="vs-list"'])
    assert.ok(v.includes(s),'«'+s+'» ya no está en #view-conjuros');
  assert.ok(v.indexOf('id="vs-q"')<v.indexOf('id="vs-list"'),'el buscador va antes que la lista');
  // los mismos oyentes: el buscador con su respiro y los demás filtros en el acto (vsFiltra = renderSpellView y la lista arriba)
  assert.match(PAGE,/for\(const id of \['#vs-lv','#vs-cls','#vs-sch','#vs-fu','#vs-conc','#vs-rit','#vs-sort'\]\)\$\(id\)\.addEventListener\('input',vsFiltra\);/);
  assert.match(PAGE,/if\(h\)\{\$\('#vs-sort'\)\.value=h\.dataset\.vsort;renderSpellView\(\);return;\}/,'las cabeceras data-vsort siguen ordenando');
});

test('los nodos de siempre siguen dentro de #view-criaturas (tanda C3: el Bestiario los envuelve, no los mueve de vista)',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-criaturas"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista de criaturas');
  const v=PAGE.slice(i,j);
  for(const s of ['id="vc-count"','data-cmnav','id="vc-q"','id="vc-src"','id="vc-cr"','id="vc-ty"','id="vc-sort"','data-act="newtpl"','id="vc-list"'])
    assert.ok(v.includes(s),'«'+s+'» ya no está en #view-criaturas');
  assert.ok(v.indexOf('id="vc-q"')<v.indexOf('id="vc-list"'),'el buscador va antes que la lista');
  // los mismos oyentes: el buscador con su respiro y los demás filtros en el acto (vcFiltra = renderCreatureView y la lista arriba)
  assert.match(PAGE,/for\(const id of \['#vc-src','#vc-cr','#vc-ty','#vc-sort'\]\)\$\(id\)\.addEventListener\('input',vcFiltra\);/);
  assert.match(PAGE,/if\(h\)\{\$\('#vc-sort'\)\.value=h\.dataset\.csort;renderCreatureView\(\);return;\}/,'las cabeceras data-csort siguen ordenando');
  assert.match(PAGE,/hvGo\(e,\(\)=>'criaturas',\(\)=>VC_RES\);/,'una fila abre su criatura');
  // crActions: los mismos controles (bando, cantidad, añadir, clonar, editar y borrar) que usa el oyente de data-act
  const f=PAGE.match(/\nfunction crActions\(m\)\{[\s\S]*?\n\}\n/);assert.ok(f,'falta crActions');
  for(const s of ['class="bactions" data-k=','<select class="bv-fac"','<input class="bv-qty"','data-act="badd"','data-act="bclone"','data-act="bedit"','data-act="bdel" data-confirm'])assert.ok(f[0].includes(s),'crActions sin '+s);
  assert.match(PAGE,/case 'badd':\{const bar=b\.closest\('\.bactions'\),m=tpl\(bar\.dataset\.k\);/,'«Añadir al combate» lee la barra de siempre');
});

test('la entrada del libro es la ficha real (renderFicha → bOtherView, con giveBar e itBar)',()=>{
  assert.match(PAGE,/function renderFicha\(tab,slug,el=\$\('#fc-body'\),migas=\$\('#fc-crumbs'\)\)/,'renderFicha sigue pintando en #fc-body por defecto');
  assert.match(PAGE,/el\.innerHTML=tab==='criaturas'\?crActions\(x\)\+sbHTML\(x,null\):bOtherView\(tab\+':'\+x\.n,false\);/,'la ficha sale de bOtherView (o de crActions + sbHTML)');
  assert.match(PAGE,/return `\$\{giveBar\(ty,x\.n\)\}\$\{itBar\(ty,x\)\}/,'bOtherView sigue empezando por giveBar e itBar');
  assert.match(PAGE,/renderFicha\(tab,slug,el,null\)/,'el libro pinta la entrada con renderFicha en su página derecha');
});
