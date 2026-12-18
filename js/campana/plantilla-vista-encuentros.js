/* Plantilla «vista-encuentros»: el contenido de <section class="vpage" id="view-encuentros"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-encuentros"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Campaña</h2></div>
  <!-- Libro de campaña (A2): Encuentros es un apartado de Jugar y se ve dentro del mismo libro (cuero, lomo, cintas y dos páginas). Mismos ids y data-* -->
  <div class="gc-libro">
    <div class="gc-cuero" aria-hidden="true"><i class="gc-cantonera gc-c1"></i><i class="gc-cantonera gc-c2"></i><i class="gc-cantonera gc-c3"></i><i class="gc-cantonera gc-c4"></i></div>
    <div class="gc-lomo" aria-hidden="true"><span data-gclomo>Libro de campaña</span></div>
    <div class="epgrid gc-pliego">
      <aside class="epside gc-pagina gc-izq" aria-label="Índice de encuentros">
        <nav class="cptabs" data-cptabs aria-label="Secciones de la campaña"></nav>
        <p class="gc-resumen noi18n" data-gcresumen hidden></p>
        <div class="bfilters"><button type="button" class="btn primary gc-nuevo" data-act="encnew">+ Nuevo encuentro</button></div>
        <div class="gc-cuerpo"><ul id="ep-list" class="eplist"></ul></div>
      </aside>
      <div class="gc-pagina gc-der">
        <div id="ep-det" class="epdet gc-scroll"></div>
        <span class="gc-esquina" aria-hidden="true"></span>
      </div>
    </div>
  </div>
`;
