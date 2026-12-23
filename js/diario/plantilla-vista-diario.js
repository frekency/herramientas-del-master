/* Plantilla «vista-diario»: el contenido de <section class="vpage" id="view-diario"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-diario"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2 data-gdtit>Diario</h2><button type="button" class="gd-cerrar" data-gd="cerrar" id="gd-cerrar" aria-keyshortcuts="Escape">Cerrar el libro</button></div>
  <div class="gd-libro" data-gdvista="diario" data-gdmodo="indice" data-gdlado="izq">
    <div class="gd-cintas lgus" role="tablist" aria-label="Secciones del diario" data-gdcintas></div>
    <nav class="gd-solapas" aria-label="Marcas: filtrar el índice (se combinan)" data-gdsolapas></nav>
    <div class="gd-cuero" aria-hidden="true"><span class="gd-cantonera gd-c1"></span><span class="gd-cantonera gd-c2"></span><span class="gd-cantonera gd-c3"></span><span class="gd-cantonera gd-c4"></span></div>
    <div class="gd-pliego" id="gd-pliego" role="tabpanel">
      <section class="gd-pagina gd-izq" id="gd-izq" aria-label="Índice del diario"><div class="gd-int"></div></section>
      <section class="gd-pagina gd-der" id="gd-der" aria-label="Portadilla del diario"><div class="gd-int"></div><span class="gd-esquina" aria-hidden="true"></span></section>
    </div>
  </div>
  <div class="gd-bloqueo" data-gdbloqueo hidden></div>
`;
