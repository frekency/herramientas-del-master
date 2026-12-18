/* Plantilla «modal-io»: el contenido de <dialog class="modal" id="iomodal" aria-labelledby="io-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-io"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(640px,100%)">
    <div class="mhead"><h2 id="io-h">Copias de seguridad</h2><button class="btn ghost" data-act="closeio" aria-label="Cerrar">✕</button></div>
    <div class="mbody" style="display:grid;gap:10px">
      <h3>Copia completa</h3>
      <p class="hint">Todo lo tuyo en un archivo: campañas con sus sesiones, diario, personajes, grupos, encuentros, tablas, módulos y preferencias. Guárdalo donde quieras y restáuralo en este u otro dispositivo. No incluye tu sesión de cuenta ni el PIN del bloqueo.</p>
      <div class="inline"><button type="button" class="btn primary" data-act="bkdl">Descargar copia completa</button><label class="btn">Restaurar desde un archivo…<input type="file" id="bk-file" accept=".json,application/json" hidden></label></div>
      <div id="bk-res"></div>
      <div id="im-box" style="display:grid;gap:8px">
        <h3>Carpeta de imágenes</h3>
        <p class="pcsub" id="im-solo" hidden><b>Solo disponible en la app de escritorio.</b> Aquí se ve, pero está bloqueado.</p>
        <p class="hint" style="display:block;margin:0">Carpeta con tus imágenes de criaturas: <b>tok/nombre-en-inglés.webp</b> (token) e <b>img/nombre-en-inglés.webp</b> (ambientación), por ejemplo <b>tok/adult-gold-dragon.webp</b>, más un <b>index.json</b>. Se usan a tamaño completo si la criatura no trae imagen propia. No se publican ni se incluyen en las copias.</p>
        <p class="pcsub noi18n" id="im-carpeta"></p>
        <div class="inline"><button type="button" class="btn" data-act="imcarpeta">Elegir carpeta…</button></div>
      </div>
      <h3>Solo criaturas, grupo, encuentros y tablas</h3>
      <p class="hint">Tus criaturas se guardan en tu cuenta. Copia el texto y guárdalo en un archivo como copia aparte, o pega aquí uno copiado antes para importarlas.</p>
      <label class="f">Datos<textarea id="io-text" rows="10"></textarea></label>
      <div class="inline">
        <button class="btn" data-act="iocopy">Copiar mis criaturas</button>
        <button class="btn primary" data-act="ioimport">Importar lo pegado</button>
      </div>
    </div>
  </div>
`;
