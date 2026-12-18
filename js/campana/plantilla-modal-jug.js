/* Plantilla «modal-jug»: el contenido de <dialog class="modal" id="jugmodal" aria-labelledby="jg-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-jug"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <form class="mbox" id="jugform" autocomplete="off" style="width:min(460px,100%)">
    <div class="mhead"><h2 id="jg-h">Nuevo jugador</h2><button type="button" class="btn ghost" data-act="jugclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody" style="display:grid;gap:12px">
      <label class="f">Nombre del jugador<input id="jg-n" required maxlength="60"></label>
      <label class="f">Nick o usuario <small class="pcsub">(opcional; con él entra a la app)</small><input id="jg-u" maxlength="24" autocapitalize="none" spellcheck="false"></label>
      <label class="f" id="jg-gw">Grupo <small class="pcsub">(donde aparece en Jugadores)</small><select id="jg-g"></select></label>
      <label class="f" id="jg-ew">Correo <small class="pcsub">(opcional; solo para crear su cuenta, no se guarda)</small><input id="jg-e" type="email" maxlength="120"></label>
      <label class="chk" id="jg-cw"><input type="checkbox" id="jg-c"> Crear su cuenta ahora (con contraseña provisional)</label>
      <p class="hint" style="display:block;margin:0" id="jg-hint">Un jugador es una persona de tu mesa. Sus personajes se crean y se le asignan después, en Personajes.</p>
    </div>
    <div class="mfoot"><button type="button" class="btn" data-act="jugclose">Cancelar</button><button class="btn primary" type="submit">Guardar jugador</button></div>
  </form>
`;
