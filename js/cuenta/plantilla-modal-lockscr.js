/* Plantilla «modal-lockscr»: el contenido de <dialog id="lockscr" aria-labelledby="lk-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-lockscr"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="lkbox"><svg class="ic lkic" aria-hidden="true"><use href="#i-lock"/></svg><h2 id="lk-h">Pantalla bloqueada</h2><p id="lk-msg" class="noi18n"></p>
    <form id="lk-form" autocomplete="off"><input id="lk-pin" type="password" inputmode="numeric" maxlength="64" autocomplete="off" aria-label="PIN"><button type="submit" class="btn primary">Desbloquear</button></form>
    <p id="lk-err" role="alert"></p></div>
`;
