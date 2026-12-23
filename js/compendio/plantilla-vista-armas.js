/* Plantilla «vista-armas»: el contenido de <section class="vpage" id="view-armas"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-armas"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Compendio</h2><span class="pcsub" id="inv-count"></span></div>
  <div class="cmtabs" role="tablist" aria-label="Apartados del compendio" data-cmnav></div>
  <!-- Armería (C4): la misma carcasa que los demás libros (clases gk-, data-gk*), alrededor de los nodos de siempre de esta vista (#inv-q,
       los filtros #inv-g, #inv-u, #inv-p, #inv-f, «Copiar tabla» y #inv-body con sus tablas por categoría), sin moverlos de vista. Los ids
       propios de la carcasa llevan «-armas» (#gk-indice-armas, #gk-ent-armas, #gk-libros-armas, #gk-az-armas, #gk-filtros-armas) -->
  <div class="gk-libro" data-gklibro="armas">
    <div class="gk-cintas lgus lgus-az" role="tablist" aria-label="Índice alfabético" data-gkcintas></div>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-gklomo>Armería</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <div class="gk-cab"><div class="gk-cabin" data-gkcab></div><div class="gk-cambia">
          <button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros-armas" title="Cambiar de libro"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg><span class="gk-cambia-t">Cambiar de libro</span></button>
          <div class="gk-menu" id="gk-libros-armas" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista></ul></nav><a class="gk-menu-e" href="#inicio"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg> Estantería</a></div>
        </div></div>
  <div class="bfilters">
    <input id="inv-q" type="search" placeholder="Buscar por nombre, propiedad o maestría" aria-label="Buscar armas">
          <button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az-armas" title="Ir a la letra" aria-label="Ir a la letra"><span data-gkazl>A–Z</span><span class="gk-az-i" aria-hidden="true">▾</span></button>
          <div class="gk-az" id="gk-az-armas" role="group" aria-label="Ir a la letra" hidden></div>
          <button type="button" class="btn gk-filtros-b" data-gkfiltros aria-expanded="false" aria-controls="gk-filtros-armas" title="Filtros"><svg class="ic" aria-hidden="true"><use href="#i-funnel"/></svg><span class="gk-filtros-t">Filtros</span><span class="gk-filtros-n" data-gkfn></span></button>
    <button type="button" class="btn gk-copia" data-act="invcopy" title="Copia la tabla visible como texto separado por tabuladores, lista para pegar en una hoja de cálculo"><svg class="ic" aria-hidden="true"><use href="#i-copy"/></svg><span class="gk-copia-t">Copiar tabla</span></button>
          <div class="gk-filtros" id="gk-filtros-armas" role="group" aria-label="Filtros del índice" hidden>
    <label class="gk-fl"><span>Categoría</span><select id="inv-g" aria-label="Categoría"></select></label>
    <label class="gk-fl"><span>Módulo</span><select id="inv-u" aria-label="Módulo"></select></label>
    <label class="f invchk chk"><input type="checkbox" id="inv-p"> Solo sin revisar</label>
    <label class="f invchk chk"><input type="checkbox" id="inv-f"> Solo con datos que faltan</label>
            <label class="chk"><input type="checkbox" id="gk-marcados-armas" data-gkmarcados> Solo marcados</label>
            <button type="button" class="btn gk-limpia" data-gklimpia>Limpiar filtros</button>
  <p class="modline">Tabla de armas de los módulos activos, ordenada como en el manual. Compara cada fila con tu libro y marca la casilla cuando esté <b>revisada</b>; lo que falte en el compendio sale como <span class="invfalta">?</span>. Cada arma tiene además su <a href="#compendio/objetos">ficha en Objetos</a> · <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Gestionar módulos</a>.</p>
          </div>
  </div>
        <div class="gk-chips" data-gkchips hidden></div>
        <div class="gk-estado">
        <p class="gk-cuenta" data-gkcuenta aria-live="polite"></p>
        </div>
        <div class="gk-cuerpo" id="gk-indice-armas" role="tabpanel">
  <div id="inv-body"></div>
        </div>
        <a class="btn gk-volver" data-gkvolver href="#compendio/armas">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Entrada abierta">
        <button type="button" class="gk-marca" data-gkmarca hidden aria-pressed="false" aria-label="Marcapáginas" title="Marcar con marcapáginas"><span aria-hidden="true">☆</span></button>
        <div class="gk-scroll" id="gk-ent-armas" tabindex="-1"></div>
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
