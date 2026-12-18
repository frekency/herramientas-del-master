/* Plantilla «modal-lanz»: el contenido de <dialog class="modal" id="lanzmodal" aria-labelledby="lanz-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-lanz"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(460px,100%)">
    <div class="mhead"><h2 id="lanz-h">¿Quién entra al combate?</h2><button type="button" class="btn ghost" data-act="lanzclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody" style="display:grid;gap:12px">
      <div id="lanz-list" class="noi18n" style="display:grid;gap:6px"></div>
      <p class="hint" style="display:block;margin:0">Los que no marques podrás añadirlos más adelante, desde Jugadores o desde el propio combate.</p>
      <div class="inline"><button type="button" class="btn primary" data-act="lanzgo">Lanzar el encuentro</button><button type="button" class="btn" data-act="lanzclose">Cancelar</button></div>
    </div>
  </div>
`;
