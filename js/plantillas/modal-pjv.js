/* Plantilla «modal-pjv»: el contenido de <dialog class="modal" id="pjvmodal" aria-labelledby="pjv-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-pjv"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(1100px,100%)">
    <div class="mhead"><h2 id="pjv-h"></h2><button type="button" class="btn ghost" data-act="pjvcerrar" aria-label="Cerrar">✕</button></div>
    <div class="mbody" id="pjv-body"></div>
    <div class="mfoot"><button type="button" class="btn" data-act="pjvcerrar">Cerrar</button><button type="button" class="btn primary" data-act="pjvreclamar">Reclamar este personaje</button></div>
  </div>
`;
