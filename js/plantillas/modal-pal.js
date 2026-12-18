/* Plantilla «modal-pal»: el contenido de <dialog class="modal pal" id="palmodal" aria-labelledby="pal-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-pal"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox pal-box">
    <div class="mhead"><h2 id="pal-h">Paleta de comandos</h2><button class="btn ghost" data-act="closemodal" aria-label="Cerrar">✕</button></div>
    <div class="mbody pal-body">
      <input id="pal-q" class="pal-q" type="text" role="combobox" aria-expanded="false" aria-controls="pal-list" aria-autocomplete="list" aria-labelledby="pal-h" autocomplete="off" spellcheck="false" placeholder="Busca una ficha, una página o escribe «daño goblin 2d6+3»">
      <p class="hint pal-n" id="pal-n" aria-live="polite"></p>
      <ul class="pal-list" id="pal-list" role="listbox" aria-label="Resultados"></ul>
      <p class="hint pal-ayuda">↑ ↓ para moverte · Intro para abrir (en el combate, la ficha sale en una ventana que puedes mover y cerrar) · <span data-solo-app>Mayús+Intro la fija en el tablero · </span>Esc para cerrar · la tecla B abre el buscador con filtros</p>
    </div>
  </div>
`;
