/* Plantilla «vista-conjuros»: el contenido de <section class="vpage" id="view-conjuros"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-conjuros"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Compendio</h2><span class="pcsub" id="vs-count"></span></div>
  <div class="cmtabs" role="tablist" aria-label="Apartados del compendio" data-cmnav></div>
  <!-- Libro de conjuros (C2): la misma carcasa que los libros de #view-compendio (clases gk-, data-gk*), alrededor de los nodos de siempre
       de esta vista (.modline, .bfilters con #vs-q y sus filtros, #vs-list), sin moverlos de vista. Los ids propios de la carcasa llevan
       «-conjuros» (#gk-indice-conjuros, #gk-ent-conjuros, #gk-libros-conjuros); el JS los busca por su clase dentro del libro visible -->
  <div class="gk-libro" data-gklibro="conjuros">
    <div class="gk-cintas lgus lgus-az" role="tablist" aria-label="Índice alfabético" data-gkcintas></div>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-gklomo>Libro de conjuros</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <div class="gk-cab"><div class="gk-cabin" data-gkcab></div><div class="gk-cambia">
          <button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros-conjuros" title="Cambiar de libro"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg><span class="gk-cambia-t">Cambiar de libro</span></button>
          <div class="gk-menu" id="gk-libros-conjuros" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista></ul></nav><a class="gk-menu-e" href="#inicio"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg> Estantería</a></div>
        </div></div>
  <div class="bfilters">
    <input id="vs-q" placeholder="Buscar por nombre (también en inglés)" aria-label="Buscar conjuro">
          <button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az-conjuros" title="Ir a la letra" aria-label="Ir a la letra"><span data-gkazl>A–Z</span><span class="gk-az-i" aria-hidden="true">▾</span></button>
          <div class="gk-az" id="gk-az-conjuros" role="group" aria-label="Ir a la letra" hidden></div>
          <button type="button" class="btn gk-filtros-b" data-gkfiltros aria-expanded="false" aria-controls="gk-filtros-conjuros" title="Filtros"><svg class="ic" aria-hidden="true"><use href="#i-funnel"/></svg><span class="gk-filtros-t">Filtros</span><span class="gk-filtros-n" data-gkfn></span></button>
    <button type="button" class="btn" data-act="itnew" data-ty="conjuros" title="+ Nuevo conjuro">+ Nuevo conjuro</button>
          <div class="gk-filtros" id="gk-filtros-conjuros" role="group" aria-label="Filtros del índice" hidden>
    <label class="gk-fl"><span>Nivel</span><select id="vs-lv" aria-label="Nivel"><option value="">Cualquier nivel</option><option value="0">Truco</option><option value="1">Nivel 1</option><option value="2">Nivel 2</option><option value="3">Nivel 3</option><option value="4">Nivel 4</option><option value="5">Nivel 5</option><option value="6">Nivel 6</option><option value="7">Nivel 7</option><option value="8">Nivel 8</option><option value="9">Nivel 9</option></select></label>
    <label class="gk-fl"><span>Clase</span><select id="vs-cls" aria-label="Clase"><option value="">Cualquier clase</option></select></label>
    <label class="gk-fl"><span>Escuela</span><select id="vs-sch" aria-label="Escuela"></select></label>
    <label class="gk-fl"><span>Fuente</span><select id="vs-fu" aria-label="Fuente"><option value="">Todas las fuentes</option></select></label>
    <label class="gk-fl"><span>Orden</span><select id="vs-sort" aria-label="Orden" data-gknocuenta><option value="name">Orden: nombre</option><option value="lv">Orden: nivel</option><option value="sch">Orden: escuela</option></select></label>
    <label class="chk"><input type="checkbox" id="vs-conc"> Concentración</label>
    <label class="chk"><input type="checkbox" id="vs-rit"> Ritual</label>
            <label class="chk"><input type="checkbox" id="gk-marcados-conjuros" data-gkmarcados> Solo marcados</label>
            <button type="button" class="btn gk-limpia" data-gklimpia>Limpiar filtros</button>
  <p class="modline">Fuentes activas: <span id="bk-count"></span> · <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Gestionar módulos</a></p>
          </div>
  </div>
        <div class="gk-chips" data-gkchips hidden></div>
        <div class="gk-estado">
        <p class="gk-cuenta" data-gkcuenta aria-live="polite"></p>
        </div>
        <div class="gk-cuerpo" id="gk-indice-conjuros" role="tabpanel">
  <div class="vlist" id="vs-list"></div>
        </div>
        <a class="btn gk-volver" data-gkvolver href="#compendio/conjuros">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Entrada abierta">
        <button type="button" class="gk-marca" data-gkmarca hidden aria-pressed="false" aria-label="Marcapáginas" title="Marcar con marcapáginas"><span aria-hidden="true">☆</span></button>
        <div class="gk-scroll" id="gk-ent-conjuros" tabindex="-1"></div>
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
