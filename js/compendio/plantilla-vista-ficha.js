/* Plantilla «vista-ficha»: el contenido de <section class="vpage" id="view-ficha"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-ficha"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="cmtabs" role="tablist" aria-label="Apartados del compendio" data-cmnav></div>
  <p class="crumbs" id="fc-crumbs"></p>
  <div class="ficha" id="fc-body"></div>
`;
