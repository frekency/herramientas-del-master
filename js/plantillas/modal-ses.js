/* Plantilla «modal-ses»: el contenido de <dialog class="modal" id="sesmodal" aria-labelledby="ses-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-ses"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(520px,100%)">
    <div class="mhead"><h2 id="ses-h"></h2><button type="button" class="btn ghost" data-act="sesclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody" id="ses-body" style="display:grid;gap:12px"></div>
  </div>
`;
