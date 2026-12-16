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
// #hb-… y #tb-…). Retirados a propósito (ver la descripción de la foto): el aviso de «sin cuenta» (lwhide, localwarn, linkbtn).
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
