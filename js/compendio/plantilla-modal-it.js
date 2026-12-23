/* Plantilla «modal-it»: el contenido de <dialog class="modal" id="itmodal" aria-labelledby="it-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-it"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <form class="mbox" id="itform" autocomplete="off" style="width:min(820px,100%)">
    <div class="mhead"><h2 id="it-h"></h2><button type="button" class="btn ghost" data-act="itclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody">
      <div class="egrid"><label class="f w2">Nombre<input id="it-n" required></label><span id="it-fields" style="display:contents"></span></div>
      <label class="f" style="margin-top:10px">Descripción<textarea id="it-d" rows="14"></textarea></label>
      <div id="it-dest-caja"></div>
      <p class="hint" style="display:block;margin-top:6px">Escribe <b>**negrita**</b>, <i>*cursiva*</i>, listas con «- » y tablas con «| a | b |». Los dados (2d6 + 3) y las medidas (9 m, 30 pies) se reconocen solos. <span id="it-note"></span></p>
    </div>
    <div class="mfoot"><button type="button" class="btn" data-act="itclose">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>
`;
