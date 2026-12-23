/* Plantilla «vista-homebrew»: el contenido de <section class="vpage" id="view-homebrew"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-homebrew"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Reglas homebrew</h2><span class="pcsub" id="hb-count"></span></div>
  <!-- Homebrew (C5): la misma carcasa que los libros del compendio alrededor de los nodos de siempre (#hb-q, #hb-cat, «+ Nueva regla», la
       .modline con #hb-camp y #hb-body), sin moverlos de vista. Ruta propia: #homebrew y #homebrew/<regla>; la página derecha es la regla con
       sus acciones de siempre (hbcamp, hbref, itedit, itdel). «+ Nueva regla» pasa de la cabecera (oculta en el libro) a la fila de búsqueda.
       Los ids propios de la carcasa llevan «-homebrew» -->
  <div class="gk-libro" data-gklibro="homebrew">
    <div class="gk-cintas lgus lgus-az" role="tablist" aria-label="Índice alfabético" data-gkcintas></div>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-gklomo>Reglas de la casa</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <div class="gk-cab"><div class="gk-cabin" data-gkcab></div><div class="gk-cambia">
          <button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros-homebrew" title="Cambiar de libro"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg><span class="gk-cambia-t">Cambiar de libro</span></button>
          <div class="gk-menu" id="gk-libros-homebrew" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista></ul></nav><a class="gk-menu-e" href="#inicio"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg> Estantería</a></div>
        </div></div>
  <div class="bfilters"><input id="hb-q" placeholder="Filtrar por nombre o texto" aria-label="Filtrar reglas homebrew">
          <button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az-homebrew" title="Ir a la letra" aria-label="Ir a la letra"><span data-gkazl>A–Z</span><span class="gk-az-i" aria-hidden="true">▾</span></button>
          <div class="gk-az" id="gk-az-homebrew" role="group" aria-label="Ir a la letra" hidden></div>
          <button type="button" class="btn gk-filtros-b" data-gkfiltros aria-expanded="false" aria-controls="gk-filtros-homebrew" title="Filtros"><svg class="ic" aria-hidden="true"><use href="#i-funnel"/></svg><span class="gk-filtros-t">Filtros</span><span class="gk-filtros-n" data-gkfn></span></button>
    <button type="button" class="btn primary" data-act="itnew" data-ty="reglas" title="+ Nueva regla">+ Nueva regla</button>
          <div class="gk-filtros" id="gk-filtros-homebrew" role="group" aria-label="Filtros del índice" hidden>
    <label class="gk-fl"><span>Categoría</span><select id="hb-cat" aria-label="Categoría"></select></label>
            <label class="chk"><input type="checkbox" id="gk-marcados-homebrew" data-gkmarcados> Solo marcados</label>
            <button type="button" class="btn gk-limpia" data-gklimpia>Limpiar filtros</button>
  <p class="modline">Tus reglas de la casa. Cada una lleva la etiqueta <span class="hbtag">Homebrew</span> y puede tener la categoría que quieras. Elige en qué campañas está activa cada una (el ajuste es de la campaña actual: <b id="hb-camp"></b>) y cuáles quieres ver en la <a href="#referencia"><svg class="ic" aria-hidden="true"><use href="#i-list"/></svg> Referencia rápida</a>. Si le pones el mismo nombre que una regla de un manual, la tuya la sustituye.</p>
          </div>
  </div>
        <div class="gk-chips" data-gkchips hidden></div>
        <div class="gk-estado">
        <p class="gk-cuenta" data-gkcuenta aria-live="polite"></p>
        </div>
        <div class="gk-cuerpo" id="gk-indice-homebrew" role="tabpanel">
  <div id="hb-body"></div>
        </div>
        <a class="btn gk-volver" data-gkvolver href="#homebrew">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Entrada abierta">
        <button type="button" class="gk-marca" data-gkmarca hidden aria-pressed="false" aria-label="Marcapáginas" title="Marcar con marcapáginas"><span aria-hidden="true">☆</span></button>
        <div class="gk-scroll" id="gk-ent-homebrew" tabindex="-1"></div>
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
