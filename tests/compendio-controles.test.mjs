// Inventario de controles del compendio (fase 3, tanda C1): el libro del compendio cambió el aspecto de #view-compendio (carcasa .gk-*,
// cintas A–Z, índice a la izquierda y entrada abierta a la derecha), pero tiene que ofrecer los MISMOS controles que antes. Como el estilo
// grimorio-compendio no tiene interruptor, no se compara «encendido contra apagado»: se compara contra una foto de los controles de antes del
// libro (tests/fixtures/compendio-controles.json, sacada una vez de `git show b1093cd:index.html`: las vistas #view-compendio y #view-ficha,
// las funciones del compendio y los oyentes de #cm-…). Cada elemento de la foto tiene que seguir en el index.html actual; se admiten
// controles nuevos (superconjunto). La ficha suelta (#view-ficha, #fc-body, #fc-crumbs) sigue: la usan criaturas, conjuros, armas y el
// compendio sin el estilo. Tanda C2: la foto incluye también los controles de Conjuros de antes de su libro (`git show 5da0ff4:index.html`).
// Tanda C3: y los del Bestiario de antes del suyo (`git show 1c53be9:index.html`: #view-criaturas, renderCreatureView, crActions, sbHTML,
// searchBest, crBadges, crSrc, crSrcAb, allBest, tkey y los oyentes de #vc-…). Tanda C4: y los de Armas de antes de la Armería
// (`git show ae743fe:index.html`: #view-armas, renderInv, invFila, invFiltradas, invCuenta, invAct, invArmas, invGrupo, invArmaPeso,
// INV_GRUPOS, INV_PROP, INV_EFECTO y los oyentes de #inv-…). Tanda C5: y los de Tablas (la herramienta #view-tablas), la Referencia rápida
// y Homebrew de antes de sus libros (`git show ae743fe:index.html`: #view-referencia, #view-homebrew, #view-tablas, #qrmodal, renderRef,
// renderHB, hbAct, openRule, ruleSum, ruleLinks, renderTables, tbAct, hbOn, hbSet, hbcLoad, QR_SECS, QR_ICON, HBKEY y los oyentes de #qr-…,
// #hb-… y #tb-…). No se retiró ninguno.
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

// D8: lo que se reubicó en un libro (FOTO.reubicados[categoría][valor] = [categoría, valor] del sustituto) cuenta si su sustituto está
const REUB=FOTO.reubicados||{};
const reubicado=(k,v)=>{const r=(REUB[k]||{})[v];return Array.isArray(r)&&!!ESTA[r[0]]&&ESTA[r[0]](r[1]);};
test('los reubicados de la foto son controles de la foto y su sustituto es de una categoría conocida',()=>{
  for(const [k,m] of Object.entries(REUB)){if(k==='nota')continue;
    assert.ok(FOTO.categorias[k],'categoría desconocida en reubicados: '+k);
    for(const [v,r] of Object.entries(m)){assert.ok(FOTO.categorias[k].valores.includes(v),'reubicado que no está en la foto: '+v);assert.ok(Array.isArray(r)&&r.length===2&&ESTA[r[0]],'sustituto mal escrito: '+v);}}
});

for(const [k,c] of Object.entries(FOTO.categorias))
  test('compendio: siguen todos los '+k+' de antes del libro ('+c.valores.length+')',()=>{
    const faltan=c.valores.filter(v=>!ESTA[k](v)&&!reubicado(k,v));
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

test('los nodos de siempre siguen dentro de #view-armas (tanda C4: la Armería los envuelve, no los mueve de vista)',()=>{
  const i=PAGE.indexOf('<section class="vpage" id="view-armas"'),j=PAGE.indexOf('</section>',i);
  assert.ok(i>0&&j>i,'falta la vista de armas');
  const v=PAGE.slice(i,j);
  for(const s of ['id="inv-count"','data-cmnav','class="bfilters"','id="inv-q"','id="inv-g"','id="inv-u"','id="inv-p"','id="inv-f"','class="modline"','data-act="invcopy"','id="inv-body"'])
    assert.ok(v.includes(s),'«'+s+'» ya no está en #view-armas');
  assert.ok(v.indexOf('id="inv-q"')<v.indexOf('id="inv-body"'),'el buscador va antes que la tabla');
  // los mismos oyentes: el buscador repinta al teclear, los filtros y la casilla «revisada» como siempre, y «Copiar tabla» por data-act
  assert.match(PAGE,/\$\('#inv-q'\)\.addEventListener\('input',renderInv\);/,'el buscador repinta al teclear');
  assert.match(PAGE,/if\(\$\('#inv-p'\)\.checked\)renderInv\(\);else\{tr\.classList\.toggle\('invhecha',t\.checked\);invCuenta\(\);\}/,'la casilla «revisada» como siempre');
  assert.match(PAGE,/hvGo\(e,\(\)=>'armas',\(\)=>INV_RES\);/,'con el libro, una fila abre su arma');
  const f=PAGE.match(/\nfunction renderInv\(\)\{[\s\S]*?\n\}\n/);assert.ok(f,'falta renderInv');
  for(const s of ['class="invh"','class="invsc"','class="invt"','class="invc"','class="invsrc"','class="invleg"'])assert.ok(f[0].includes(s),'renderInv sin '+s);
  assert.ok(f[0].includes("hecha&&'invhecha'"),'renderInv sigue marcando las filas revisadas con invhecha (clase montada en JS: no entra en la foto de clases)');
});

test('los nodos de siempre siguen dentro de #view-referencia y #view-homebrew (tanda C5: sus libros los envuelven, no los mueven de vista)',()=>{
  for(const [v,ns,q,body] of [['view-referencia',['id="qr-count"','id="qr-q"','id="qr-cat"','class="modline"','href="#compendio/reglas"','id="qr-body"'],'qr-q','qr-body'],
    ['view-homebrew',['id="hb-count"','id="hb-q"','id="hb-cat"','data-act="itnew" data-ty="reglas"','class="modline"','id="hb-camp"','href="#referencia"','id="hb-body"'],'hb-q','hb-body']]){
    const i=PAGE.indexOf('<section class="vpage" id="'+v+'"'),j=PAGE.indexOf('</section>',i);
    assert.ok(i>0&&j>i,'falta #'+v);
    const s=PAGE.slice(i,j);
    for(const x of ns)assert.ok(s.includes(x),'«'+x+'» ya no está en #'+v);
    assert.ok(s.indexOf('id="'+q+'"')<s.indexOf('id="'+body+'"'),'el buscador va antes que la lista');
  }
  // los mismos oyentes de siempre: buscador y categoría repintan al teclear; los botones de una regla propia van por data-act (hbAct)
  assert.match(PAGE,/for\(const id of \['#qr-q','#qr-cat'\]\)\$\(id\)\.addEventListener\('input',renderRef\);/);
  assert.match(PAGE,/for\(const id of \['#hb-q','#hb-cat'\]\)\$\(id\)\.addEventListener\('input',renderHB\);/);
  // el diálogo de la referencia sigue para la vista sin libro
  assert.ok(PAGE.includes('<dialog class="modal" id="qrmodal"'),'sigue #qrmodal');
});

test('D8: la herramienta de Tablas vive en su libro (#compendio/tablas) con todos sus controles; #view-tablas ya no existe',()=>{
  assert.ok(!PAGE.includes('id="view-tablas"'),'la pantalla #view-tablas se retiró');
  // la página derecha del libro (tbEntrada) pinta el editor (tbPintaMain) en #tb-main; los oyentes van delegados a document
  const f=PAGE.match(/\nfunction tbEntrada\(el,slug\)\{[\s\S]*?\n\}\n/);assert.ok(f,'falta tbEntrada');
  for(const s of ['data-act="tbdup"','data-act="tbdel" data-confirm','id="tb-main"','tbPintaMain(tb)'])assert.ok(f[0].includes(s),'tbEntrada sin '+s);
  const m=PAGE.match(/\nfunction tbPintaMain\(tb\)\{[\s\S]*?\n\}\n/);assert.ok(m,'falta tbPintaMain');
  for(const s of ['data-act="tbroll" data-k="1"','data-act="tbroll" data-k="5"','data-act="tbroll" data-k="10"','data-act="tbclearhist"','id="tb-res"','id="tb-n"','id="tb-rows"','id="tb-mode"','id="tb-fmt"','data-act="tbchip"','data-act="tbaddcol"','data-act="tbdelcol"','data-tbcol=','data-tbc=','id="tbf-col"','id="tbf-text"','id="tbf-fit"','data-act="tbfill"'])
    assert.ok(m[0].includes(s),'tbPintaMain sin '+s);
  assert.match(PAGE,/else if\(tab==='tablas'\)tbEntrada\(el,slug\);else renderFicha\(tab,slug,el,null\);/,'gkEntrada pinta la tabla con tbEntrada');
  assert.match(PAGE,/\$\('#cm-new'\)\.dataset\.act=cmTab==='tablas'\?'tbnew':'itnew';/,'«+ Nueva tabla» es el «+» del índice');
  assert.match(PAGE,/function tbAvisoLocal\(\)\{[\s\S]*?class="quietnote localwarn"[\s\S]*?data-act="acopen"[\s\S]*?data-act="lwhide"/,'el aviso sin cuenta (tbAvisoLocal)');
  assert.match(PAGE,/function tbPortadilla\(\)\{[\s\S]*?data-act="tbnew"[\s\S]*?tbAvisoLocal\(\)/,'la portadilla: nueva y el aviso sin cuenta');
  assert.ok(!/data-act="tbexamples"/.test(PAGE),'ya no hay tablas de ejemplo');
  for(const ev of ['input','change','keydown'])assert.ok(PAGE.includes("document.addEventListener('"+ev+"',e=>{\n  if(!tbDentro(e))return;"),'oyente de '+ev+' de #tb-main delegado');
});

test('la entrada del libro es la ficha real (renderFicha → bOtherView, con giveBar e itBar)',()=>{
  assert.match(PAGE,/function renderFicha\(tab,slug,el=\$\('#fc-body'\),migas=\$\('#fc-crumbs'\)\)/,'renderFicha sigue pintando en #fc-body por defecto');
  // el jugador ve la criatura censurada (crCensuraHTML), sin acciones; el máster, crActions + sbHTML
  assert.match(PAGE,/el\.innerHTML=tab==='criaturas'\?\(crCensurada\(x\)\?crCensuraHTML\(x\):crActions\(x\)\+sbHTML\(x,null\)\):bOtherView\(tab\+':'\+x\.n,false\);/,'la ficha sale de bOtherView (o de crActions + sbHTML, o censurada para el jugador)');
  assert.match(PAGE,/return `\$\{giveBar\(ty,x\.n\)\}\$\{itBar\(ty,x\)\}/,'bOtherView sigue empezando por giveBar e itBar');
  assert.match(PAGE,/renderFicha\(tab,slug,el,null\)/,'el libro pinta la entrada con renderFicha en su página derecha');
});
