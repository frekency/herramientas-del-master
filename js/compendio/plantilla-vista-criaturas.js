/* Plantilla «vista-criaturas»: el contenido de <section class="vpage" id="view-criaturas"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-criaturas"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Compendio</h2><span class="pcsub" id="vc-count"></span></div>
  <div class="cmtabs" role="tablist" aria-label="Apartados del compendio" data-cmnav></div>
  <!-- Bestiario (C3): la misma carcasa que los libros de #view-compendio y #view-conjuros (clases gk-, data-gk*), alrededor de los nodos de
       siempre de esta vista (.bfilters con #vc-q y sus filtros, #vc-list), sin moverlos de vista. Los ids propios de la carcasa llevan
       «-criaturas» (#gk-indice-criaturas, #gk-ent-criaturas, #gk-libros-criaturas, #gk-az-criaturas, #gk-filtros-criaturas) -->
  <div class="gk-libro" data-gklibro="criaturas">
    <div class="gk-cintas lgus lgus-az" role="tablist" aria-label="Índice alfabético" data-gkcintas></div>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-gklomo>Bestiario</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <div class="gk-cab"><div class="gk-cabin" data-gkcab></div><div class="gk-cambia">
          <button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros-criaturas" title="Cambiar de libro"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg><span class="gk-cambia-t">Cambiar de libro</span></button>
          <div class="gk-menu" id="gk-libros-criaturas" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista></ul></nav><a class="gk-menu-e" href="#inicio"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg> Estantería</a></div>
        </div></div>
  <div class="bfilters">
    <input id="vc-q" placeholder="Buscar por nombre (también en inglés)" aria-label="Buscar criatura">
          <button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az-criaturas" title="Ir a la letra" aria-label="Ir a la letra"><span data-gkazl>A–Z</span><span class="gk-az-i" aria-hidden="true">▾</span></button>
          <div class="gk-az" id="gk-az-criaturas" role="group" aria-label="Ir a la letra" hidden></div>
          <button type="button" class="btn gk-filtros-b" data-gkfiltros aria-expanded="false" aria-controls="gk-filtros-criaturas" title="Filtros"><svg class="ic" aria-hidden="true"><use href="#i-funnel"/></svg><span class="gk-filtros-t">Filtros</span><span class="gk-filtros-n" data-gkfn></span></button>
    <button type="button" class="btn" data-act="newtpl" title="+ Nueva criatura">+ Nueva criatura</button>
          <div class="gk-filtros" id="gk-filtros-criaturas" role="group" aria-label="Filtros del índice" hidden>
    <label class="gk-fl"><span>Origen</span><select id="vc-src" aria-label="Origen"><option value="">Todas</option><option value="mod">Módulos</option><option value="my">Mías</option></select></label>
    <label class="gk-fl"><span>Valor de desafío</span><select id="vc-cr" aria-label="Valor de desafío"><option value="">Cualquier VD</option><option value="0-1">VD 0–1</option><option value="2-4">VD 2–4</option><option value="5-10">VD 5–10</option><option value="11-16">VD 11–16</option><option value="17-30">VD 17+</option></select></label>
    <label class="gk-fl"><span>Tipo</span><select id="vc-ty" aria-label="Tipo"><option value="">Cualquier tipo</option></select></label>
    <label class="gk-fl"><span>Orden</span><select id="vc-sort" aria-label="Orden" data-gknocuenta><option value="name">Orden: nombre</option><option value="cr">Orden: VD</option><option value="ac">Orden: CA</option><option value="hp">Orden: PG</option><option value="ty">Orden: tipo</option></select></label>
            <label class="chk"><input type="checkbox" id="gk-marcados-criaturas" data-gkmarcados> Solo marcados</label>
            <button type="button" class="btn gk-limpia" data-gklimpia>Limpiar filtros</button>
          </div>
  </div>
        <div class="gk-chips" data-gkchips hidden></div>
        <div class="gk-estado">
        <p class="gk-cuenta" data-gkcuenta aria-live="polite"></p>
        </div>
        <div class="gk-cuerpo" id="gk-indice-criaturas" role="tabpanel">
  <div class="vlist" id="vc-list"></div>
        </div>
        <a class="btn gk-volver" data-gkvolver href="#compendio/criaturas">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Entrada abierta">
        <button type="button" class="gk-marca" data-gkmarca hidden aria-pressed="false" aria-label="Marcapáginas" title="Marcar con marcapáginas"><span aria-hidden="true">☆</span></button>
        <div class="gk-scroll" id="gk-ent-criaturas" tabindex="-1"></div>
        <nav class="gk-pie" data-gkpie aria-label="Entradas del índice" hidden>
          <button type="button" class="btn gk-pag-b" data-gkmv="-1" aria-label="Entrada anterior">‹</button>
          <p class="gk-pager-t" data-gkpager></p>
          <button type="button" class="btn gk-pag-b" data-gkmv="1" aria-label="Entrada siguiente">›</button>
        </nav>
        <p class="sr-only" data-gkaviso aria-live="polite"></p>
        <span class="gk-esquina" aria-hidden="true"></span>
      </div>
    </div>
  </div>
`;
