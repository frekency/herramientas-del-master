/* Plantilla «vista-campana»: el contenido de <section class="vpage" id="view-campana"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-campana"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Campaña</h2></div>
  <!-- Libro de campaña (A1): solo presentación. Cubierta de cuero con cantoneras y lomo; las secciones son cintas (las pinta cpRenderTabs
       dentro de [data-cptabs]); la página izquierda es la lista (.cplist) y la derecha, la entrada abierta (#cp-det). Mismos ids y data-* -->
  <div class="gc-libro">
    <div class="gc-cuero" aria-hidden="true"><i class="gc-cantonera gc-c1"></i><i class="gc-cantonera gc-c2"></i><i class="gc-cantonera gc-c3"></i><i class="gc-cantonera gc-c4"></i></div>
    <div class="gc-lomo" aria-hidden="true"><span data-gclomo>Libro de campaña</span></div>
    <div class="cpgrid gc-pliego">
      <aside class="cplist gc-pagina gc-izq" aria-label="Índice de la campaña">
        <nav class="cptabs" data-cptabs aria-label="Secciones de la campaña"></nav>
        <p class="gc-resumen noi18n" data-gcresumen hidden></p>
        <div class="cpbar bfilters"><button type="button" class="btn primary gc-nuevo" data-act="cpnew">+ Nuevo</button><button type="button" class="btn gc-iniciar" data-act="sesstart" hidden>Iniciar sesión</button><button type="button" class="btn gc-lupa" data-gcbusca aria-expanded="false" aria-controls="cp-q" aria-label="Buscar en la campaña" title="Buscar en la campaña"><svg class="ic" aria-hidden="true"><use href="#i-search"/></svg></button><button type="button" class="btn gc-grafo" data-grafo aria-label="Grafo de relaciones" title="Grafo de relaciones (Alt+Mayús+G)"><svg class="ic" aria-hidden="true"><use href="#i-grafo"/></svg></button><input id="cp-q" type="search" placeholder="Buscar en la campaña" aria-label="Buscar en la campaña" hidden></div>
        <div class="gc-cuerpo">
          <ul class="cpul" id="cp-items"></ul>
        </div>
        <div class="gc-pie" data-gcpie hidden></div>
      </aside>
      <div class="gc-pagina gc-der">
        <section class="cpdet gc-scroll" id="cp-det" aria-live="polite"></section>
        <span class="gc-esquina" aria-hidden="true"></span>
      </div>
    </div>
  </div>
`;
