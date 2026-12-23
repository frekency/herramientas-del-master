/* Plantilla «vista-referencia»: el contenido de <section class="vpage" id="view-referencia"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-referencia"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Referencia rápida</h2><span class="pcsub" id="qr-count"></span></div>
  <!-- Referencia rápida (C5): la misma carcasa que los libros del compendio (clases gk-, data-gk*), alrededor de los nodos de siempre de esta
       vista (#qr-q, #qr-cat, la .modline y #qr-body), sin moverlos de vista. Ruta propia: #referencia y #referencia/<regla> (la página derecha,
       en vez del diálogo #qrmodal, que sigue para la vista sin libro). Los ids propios de la carcasa llevan «-referencia» -->
  <div class="gk-libro" data-gklibro="referencia">
    <div class="gk-cintas lgus lgus-az" role="tablist" aria-label="Índice alfabético" data-gkcintas></div>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-gklomo>Referencia rápida</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <div class="gk-cab"><div class="gk-cabin" data-gkcab></div><div class="gk-cambia">
          <button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros-referencia" title="Cambiar de libro"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg><span class="gk-cambia-t">Cambiar de libro</span></button>
          <div class="gk-menu" id="gk-libros-referencia" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista></ul></nav><a class="gk-menu-e" href="#inicio"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg> Estantería</a></div>
        </div></div>
  <div class="bfilters"><input id="qr-q" placeholder="Filtrar por nombre o texto" aria-label="Filtrar reglas">
          <button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az-referencia" title="Ir a la letra" aria-label="Ir a la letra"><span data-gkazl>A–Z</span><span class="gk-az-i" aria-hidden="true">▾</span></button>
          <div class="gk-az" id="gk-az-referencia" role="group" aria-label="Ir a la letra" hidden></div>
          <button type="button" class="btn gk-filtros-b" data-gkfiltros aria-expanded="false" aria-controls="gk-filtros-referencia" title="Filtros"><svg class="ic" aria-hidden="true"><use href="#i-funnel"/></svg><span class="gk-filtros-t">Filtros</span><span class="gk-filtros-n" data-gkfn></span></button>
          <div class="gk-filtros" id="gk-filtros-referencia" role="group" aria-label="Filtros del índice" hidden>
    <label class="gk-fl"><span>Categoría</span><select id="qr-cat" aria-label="Categoría"></select></label>
            <label class="chk"><input type="checkbox" id="gk-marcados-referencia" data-gkmarcados> Solo marcados</label>
            <button type="button" class="btn gk-limpia" data-gklimpia>Limpiar filtros</button>
  <p class="modline">Reglas de 2024. Pulsa una regla para verla completa. Todas están también en <a href="#compendio/reglas"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg> Compendio › Reglas</a>, con su propia página.</p>
          </div>
  </div>
        <div class="gk-chips" data-gkchips hidden></div>
        <div class="gk-estado">
        <p class="gk-cuenta" data-gkcuenta aria-live="polite"></p>
        </div>
        <div class="gk-cuerpo" id="gk-indice-referencia" role="tabpanel">
  <div id="qr-body"></div>
        </div>
        <a class="btn gk-volver" data-gkvolver href="#referencia">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Entrada abierta">
        <button type="button" class="gk-marca" data-gkmarca hidden aria-pressed="false" aria-label="Marcapáginas" title="Marcar con marcapáginas"><span aria-hidden="true">☆</span></button>
        <div class="gk-scroll" id="gk-ent-referencia" tabindex="-1"></div>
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
