/* Plantilla «modal-del»: el contenido de <dialog class="modal" id="delmodal" role="alertdialog" aria-labelledby="del-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-del"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(460px,100%)">
    <div class="mhead"><h2 id="del-h">Borrar campaña</h2><button class="btn ghost" data-act="delcancel" aria-label="Cerrar">✕</button></div>
    <div class="mbody" style="display:grid;gap:12px">
      <p style="margin:0">Vas a borrar la campaña <b id="del-nom" class="noi18n"></b>.</p>
      <p class="hint" id="del-txt" style="display:block;margin:0"></p>
      <div id="del-res" class="del-res noi18n" hidden></div>
      <p class="hint" id="del-copia" style="display:block;margin:0" hidden>No se puede deshacer. Si quieres guardarla por si acaso, <button type="button" class="btn sm" data-act="bkdl">descarga antes una copia</button> de todos tus datos.</p>
      <label class="f">Para confirmar, escribe el nombre de la campaña<input id="del-in" class="noi18n" autocomplete="off" maxlength="60"></label>
      <div class="inline"><button type="button" class="btn" data-act="delcancel">Cancelar</button><button type="button" class="btn danger" id="del-ok" data-act="delok" disabled>Borrar para siempre</button></div>
    </div>
  </div>
`;
