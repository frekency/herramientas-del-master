/* Plantilla «modal-best»: el contenido de <dialog class="modal" id="bestmodal" aria-labelledby="best-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-best"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox">
    <div class="mhead">
      <h2 id="best-h">Buscador</h2>
      <div class="inline">
        <button class="btn" data-act="newtpl">+ Nueva criatura</button>
        <button class="btn" data-act="openio">Copias de seguridad</button>
        <button class="btn ghost" data-act="closemodal" aria-label="Cerrar">✕</button>
      </div>
    </div>
    <div class="mbody">
      <div class="bgrid">
        <div style="min-width:0">
          <div class="cmtabs" role="tablist" aria-label="Qué buscar" id="b-ty"></div>
          <div class="bfilters">
            <input id="b-q" placeholder="Buscar en todo el compendio" aria-label="Buscar">
            <select id="b-src" aria-label="Origen"><option value="">Todas</option><option value="mod">Módulos</option><option value="my">Mías</option></select>
            <select id="b-cat" aria-label="Categoría" hidden></select><select id="b-cr" aria-label="Valor de desafío"><option value="">Cualquier VD</option><option value="0-1">VD 0–1</option><option value="2-4">VD 2–4</option><option value="5-10">VD 5–10</option><option value="11-16">VD 11–16</option><option value="17-30">VD 17+</option></select>
          </div>
          <p class="hint" id="b-count" style="margin-bottom:6px"></p>
          <ul class="blist" id="blist"></ul>
        </div>
        <div style="min-width:0" id="bview"></div>
      </div>
    </div>
  </div>
`;
