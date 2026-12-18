/* Plantilla «modal-qr»: el contenido de <dialog class="modal" id="qrmodal" aria-labelledby="qr-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-qr"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(720px,100%)">
    <div class="mhead"><h2 id="qr-h"></h2><button class="btn ghost" data-act="qrclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody" id="qr-mbody"></div>
  </div>
`;
