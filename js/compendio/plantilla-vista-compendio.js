/* Plantilla «vista-compendio»: el contenido de <section class="vpage" id="view-compendio"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-compendio"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Compendio</h2><span class="pcsub" id="cm-count"></span></div>
  <div class="cmtabs" role="tablist" aria-label="Apartados del compendio" data-cmnav></div>
  <!-- Libros del compendio (C1): solo presentación. Cada apartado es un libro con su estilo (data-gklibro, motor LIBROS_CM): cubierta con
       cantoneras y lomo, cintas A–Z (las pinta gkCintas en [data-gkcintas]), página izquierda = índice (los nodos de siempre: .modline,
       .bfilters con #cm-q y los filtros, #cm-list) y derecha = la entrada abierta (#gk-ent, con bOtherView). Sin el estilo, las envolturas
       son display:contents y se ve la lista de siempre -->
  <div class="gk-libro" data-gklibro="">
    <div class="gk-cintas lgus lgus-az" role="tablist" aria-label="Índice alfabético" data-gkcintas></div>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-gklomo>Compendio</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <!-- cabecera: emblema y título (los pinta gkTrasLista en [data-gkcab]) y «Cambiar de libro», que sustituye a la barra de apartados
             de encima (oculta en el libro): la lista de [data-gklibros-lista] la pinta renderCmNav con los mismos apartados y enlaces -->
        <div class="gk-cab"><div class="gk-cabin" data-gkcab></div><div class="gk-cambia">
          <button type="button" class="btn gk-cambia-b" data-gklibros aria-expanded="false" aria-controls="gk-libros" title="Cambiar de libro"><svg class="ic" aria-hidden="true"><use href="#i-books"/></svg><span class="gk-cambia-t">Cambiar de libro</span></button>
          <div class="gk-menu" id="gk-libros" tabindex="-1" hidden><nav aria-label="Libros del compendio"><ul class="gk-menu-l" data-gklibros-lista></ul></nav><a class="gk-menu-e" href="#inicio"><svg class="ic" aria-hidden="true"><use href="#i-home"/></svg> Estantería</a></div>
        </div></div>
        <!-- índice compacto (C2): una fila con la búsqueda, «Filtros · N» (desplegable [data-gkfiltros] con los filtros de siempre, sus ids y
             oyentes; al final, .modline con sus enlaces) y «+ Nuevo»; en estrecho, «A–Z» ([data-gkaz]) con la rejilla de letras en vez de
             las cintas; chips de los filtros activos; y una línea pequeña con la cuenta -->
        <div class="bfilters">
          <input id="cm-q" placeholder="Buscar por nombre" aria-label="Buscar en el compendio">
          <button type="button" class="btn gk-az-b" data-gkaz aria-haspopup="true" aria-expanded="false" aria-controls="gk-az" title="Ir a la letra" aria-label="Ir a la letra"><span data-gkazl>A–Z</span><span class="gk-az-i" aria-hidden="true">▾</span></button>
          <div class="gk-az" id="gk-az" role="group" aria-label="Ir a la letra" hidden></div>
          <button type="button" class="btn gk-filtros-b" data-gkfiltros aria-expanded="false" aria-controls="gk-filtros" title="Filtros"><svg class="ic" aria-hidden="true"><use href="#i-funnel"/></svg><span class="gk-filtros-t">Filtros</span><span class="gk-filtros-n" data-gkfn></span></button>
          <button type="button" class="btn" id="cm-new" data-act="itnew">+ Nuevo</button>
          <div class="gk-filtros" id="gk-filtros" role="group" aria-label="Filtros del índice" hidden>
            <label class="gk-fl"><span data-gkfl="cm-f1">Filtro</span><select id="cm-f1" aria-label="Filtro"></select></label>
            <label class="gk-fl"><span data-gkfl="cm-f2">Filtro</span><select id="cm-f2" aria-label="Filtro"></select></label>
            <label class="gk-fl"><span>Módulo</span><select id="cm-fu" aria-label="Módulo"></select></label>
            <label class="chk"><input type="checkbox" id="gk-marcados" data-gkmarcados> Solo marcados</label>
            <button type="button" class="btn gk-limpia" data-gklimpia>Limpiar filtros</button>
        <p class="modline"><a href="#referencia">Referencia rápida</a> · Contenido de los módulos activos · <a href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Gestionar módulos</a></p>
          </div>
        </div>
        <div class="gk-chips" data-gkchips hidden></div>
        <div class="gk-estado">
        <p class="gk-cuenta" data-gkcuenta aria-live="polite"></p>
        </div>
        <div class="gk-cuerpo" id="gk-indice" role="tabpanel">
          <div class="vlist" id="cm-list"></div>
        </div>
        <a class="btn gk-volver" data-gkvolver href="#compendio">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Entrada abierta">
        <button type="button" class="gk-marca" data-gkmarca hidden aria-pressed="false" aria-label="Marcapáginas" title="Marcar con marcapáginas"><span aria-hidden="true">☆</span></button>
        <div class="gk-scroll" id="gk-ent" tabindex="-1"></div>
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
