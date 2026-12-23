/* Plantilla «modal-edit»: el contenido de <dialog class="modal" id="editmodal" aria-labelledby="ed-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-edit"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <form class="mbox" id="editform" autocomplete="off">
    <div class="mhead"><h2 id="ed-h">Editar criatura</h2><button type="button" class="btn ghost" data-act="closeedit" aria-label="Cerrar">✕</button></div>
    <div class="mbody">
      <div class="egrid">
        <label class="f w2">Nombre<input id="ed-n" required></label>
        <label class="f">Tamaño<select id="ed-sz"></select></label>
        <label class="f">Tipo<input id="ed-ty" list="types"></label>
        <label class="f w2">Alineamiento<input id="ed-al"></label>
        <label class="f">VD<input id="ed-cr" placeholder="1/4"></label>
        <label class="f">PX<input id="ed-xp" type="number"></label>
        <label class="f">CA<input id="ed-ac" type="number"></label>
        <label class="f">PG<input id="ed-hp" type="number"></label>
        <label class="f">Dados de golpe<input id="ed-hd" placeholder="3d6+3"></label>
        <label class="f">Iniciativa<input id="ed-in" type="number"></label>
        <label class="f w2">Velocidad<input id="ed-sp" placeholder="9 m, volar 18 m"></label>
        <label class="f w2">Manual<input id="ed-src" list="srcs" placeholder="Manual de Monstruos 2024"><datalist id="srcs"><option>Manual de Monstruos 2024</option><option>Guía del Máster 2024</option><option>Manual del Jugador 2024</option><option>Aventura propia</option></datalist></label>
      </div>
      <div class="edcalc" id="ed-calc" aria-live="polite">
        <div id="ed-calctxt" class="pcsub"></div>
        <div class="inline"><button type="button" class="btn sm" data-edcalc="hp">PG por dados y CON</button><button type="button" class="btn sm" data-edcalc="in">Iniciativa = DES</button><button type="button" class="btn sm" data-edcalc="sv">Salvaciones = modificador</button><button type="button" class="btn sm" data-edcalc="pp">Percepción pasiva</button></div>
      </div>
      <div class="sec-label" style="margin-top:12px">Imágenes</div>
      <div id="ed-imgs" class="edimgs"></div>
      <div id="ed-dest-caja"></div>
      <div class="sec-label" style="margin-top:12px">Características y salvaciones</div>
      <div class="egrid" id="ed-ab"></div>
      <div class="egrid" style="margin-top:8px">
        <label class="f w2">Habilidades<input id="ed-sk" placeholder="Sigilo +6, Percepción +4"></label>
        <label class="f w2">Sentidos<input id="ed-se" placeholder="visión en la oscuridad 18 m"></label>
        <label class="f">Percepción pasiva<input id="ed-pp" type="number"></label>
        <fieldset class="full visform"><legend>Visión y sentidos en el mapa</legend><div id="ed-vis"></div></fieldset>
        <label class="f w2">Idiomas<input id="ed-la"></label>
        <label class="f w2">Vulnerabilidades<input id="ed-vu"></label>
        <label class="f w2">Resistencias<input id="ed-re"></label>
        <label class="f w2">Inmunidades<input id="ed-im"></label>
      </div>
      <p class="hint" style="margin-top:12px">En los bloques de abajo, cada entrada empieza con una línea <b>### Nombre</b> (puedes añadir <b>(Recharge 5–6)</b> o <b>(3/Day)</b> al nombre). Escribe <b>Attack Roll: +4</b> o <b>Ataque: +4</b>, <b>5 (1d6 + 2)</b> y <b>DC 13</b> o <b>CD 13</b>, y en la ficha aparecerán como botones para tirar.</p>
      <div class="esec">
        <label class="f">Atributos<textarea id="ed-t" rows="6"></textarea></label>
        <label class="f">Acciones<textarea id="ed-a" rows="6"></textarea></label>
        <label class="f">Acciones adicionales<textarea id="ed-b" rows="4"></textarea></label>
        <label class="f">Reacciones<textarea id="ed-r" rows="4"></textarea></label>
        <label class="f">Acciones legendarias<textarea id="ed-l" rows="4"></textarea></label>
        <label class="f">Usos de acciones legendarias<input id="ed-lu" type="number" min="0" max="9" placeholder="3"></label>
      </div>
    </div>
    <div class="mfoot"><button type="button" class="btn" data-act="closeedit">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>
`;
