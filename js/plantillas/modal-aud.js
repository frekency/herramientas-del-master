/* Plantilla «modal-aud»: el contenido de <dialog class="modal" id="audmodal" aria-labelledby="aud-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-aud"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="mbox" style="width:min(560px,100%)">
    <div class="mhead"><h2 id="aud-h">Enlaces de audio</h2><button class="btn ghost" data-act="audclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody" style="display:grid;gap:10px">
      <p class="hint">Guarda aquí los enlaces de tu música y ambientes (YouTube, Spotify, una web…). Se abren en una pestaña aparte o en tu navegador, y la música suena allí; esta herramienta no la reproduce. Se guardan con la campaña.</p>
      <div id="aud-lista" style="display:grid;gap:6px"></div>
      <div class="inline"><input id="aud-nom" class="inp" maxlength="60" placeholder="Nombre (taberna, combate…)" aria-label="Nombre"><input id="aud-url" class="inp" maxlength="500" placeholder="https://…" aria-label="Enlace" inputmode="url"><button type="button" class="btn primary" data-act="audadd">Guardar</button></div>
    </div>
  </div>
`;
