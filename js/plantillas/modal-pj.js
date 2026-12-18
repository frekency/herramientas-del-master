/* Plantilla «modal-pj»: el contenido de <dialog class="modal" id="pjmodal" aria-labelledby="pjm-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-pj"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(560px,100%)">
    <div class="mhead"><h2 id="pjm-h"></h2><button type="button" class="btn ghost" data-act="pjclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody" id="pjm-body" style="display:grid;gap:12px"></div>
  </div>
`;
