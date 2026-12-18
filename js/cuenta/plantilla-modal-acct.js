/* Plantilla «modal-acct»: el contenido de <dialog class="modal" id="acctmodal" aria-labelledby="ac-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-acct"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="intro" id="intro" hidden role="img" aria-label="Cargando…">
    <!-- la intro es la ruta de A a B sobre la carta del fondo (#fondo), una sola vez; ver también #loading -->
    <svg class="ld-ruta" viewBox="0 0 1000 560" aria-hidden="true" focusable="false">
      <defs><path id="in-camino" d="M70 470C330 540 430 380 600 340S840 240 930 110"/></defs>
      <use href="#in-camino" class="ld-base"/>
      <path class="ld-avance" d="M70 470C330 540 430 380 600 340S840 240 930 110" pathLength="100"/>
      <g class="ld-a"><circle r="15"/><circle r="5"/></g>
      <g class="ld-b" transform="translate(930 110)"><path d="M-13 -13l26 26M13 -13l-26 26"/></g>
      <text class="ld-txt"><textPath href="#in-camino" startOffset="50%" text-anchor="middle"><tspan dy="-20">Cargando…</tspan></textPath></text>
      <g class="ld-viajero"><path transform="translate(-17 -17) scale(.72)" d="M24 3 43 14v20L24 45 5 34V14Z M24 3 13 30h22Z M5 14l8 16M43 14l-8 16M13 30l11 15 11-15"/>
        <animateMotion begin="indefinite" dur="3.2s" repeatCount="1" fill="freeze" calcMode="linear" keyPoints="0;1" keyTimes="0;1"><mpath href="#in-camino"/></animateMotion></g>
    </svg>
  </div>
  <!-- Acceso obligatorio (html.gate-web sin sesión): el libro cerrado con llave. laMonta() mete la .mbox en #la-hueco (la hoja de la tapa)
       y laDesmonta() la devuelve aquí debajo; fuera del acceso obligatorio el libro no se ve y el diálogo es el de siempre. -->
  <div class="la-raiz" id="libro-acceso" data-tapa="cerrada" data-llave="reposo">
    <div class="la-fondo" aria-hidden="true"></div><div class="la-vela" aria-hidden="true"></div>
    <p class="la-sr" id="la-estado" role="status" aria-live="polite"></p>
    <div class="la-escena">
      <div class="la-libro">
        <div class="la-base" aria-hidden="true"></div>
        <div class="la-hojas" aria-hidden="true">
          <p class="la-peq">La mesa te esperaba</p>
          <p class="la-saludo">Bienvenido,</p>
          <p class="la-nombre" id="la-nombre">viajero</p>
          <svg class="la-raya" viewBox="0 0 200 14" preserveAspectRatio="none" focusable="false"><path pathLength="1" d="M2 8 C 40 2, 70 13, 110 7 S 170 4, 198 8"/></svg>
          <p class="la-peq" id="la-pie">Abriendo el libro…</p>
        </div>
        <div class="la-tapa">
          <div class="la-cara la-frente" id="la-frente">
            <div class="la-lomo" aria-hidden="true"></div>
            <span class="la-escuadra a" aria-hidden="true"></span><span class="la-escuadra b" aria-hidden="true"></span>
            <div class="la-correa" aria-hidden="true">
              <div class="la-cierre">
                <svg viewBox="0 0 60 60" focusable="false">
                  <defs>
                    <radialGradient id="la-hierro" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#4d453d"/><stop offset="1" stop-color="#1c1713"/></radialGradient>
                    <radialGradient id="la-lat" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#f6e6b8"/><stop offset=".5" stop-color="#c79f55"/><stop offset="1" stop-color="#6b5630"/></radialGradient>
                  </defs>
                  <circle class="la-brillo" cx="30" cy="30" r="21" fill="#ffd88a"/>
                  <circle cx="30" cy="30" r="28" fill="url(#la-lat)" stroke="#4a3515" stroke-width="1"/>
                  <circle cx="30" cy="30" r="22" fill="url(#la-hierro)" stroke="#4a3515" stroke-width="1.2"/>
                  <circle cx="30" cy="30" r="22" fill="none" stroke="#fff3cf" stroke-opacity=".3" stroke-width=".7" transform="translate(0 .7)"/>
                  <path d="M30 22.5a4.6 4.6 0 0 1 2.2 8.7l1.6 9.3h-7.6l1.6-9.3A4.6 4.6 0 0 1 30 22.5z" fill="#0c0805" stroke="#a8863e" stroke-width=".8" stroke-opacity=".7"/>
                </svg>
                <i class="la-ojo" id="la-ojo"></i>
              </div>
            </div>
            <div class="la-contenido">
              <div class="la-medallon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M12 7.5l-5 8.5h10z"/><path d="M12 2.5v5M3.5 7.3L7 16M20.5 7.3L17 16M7 16l5 5.5 5-5.5"/></svg></div>
              <p class="la-titulo" aria-hidden="true"><small>Herramientas</small><span>del Máster</span></p>
              <i class="la-filete" aria-hidden="true"></i>
              <div class="la-hueco" id="la-hueco"></div>
            </div>
          </div>
          <div class="la-cara la-dorso" aria-hidden="true">
            <div class="la-exlibris">
              <p class="l1">Ex libris</p>
              <svg viewBox="0 0 24 24" focusable="false"><path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M12 7.5l-5 8.5h10z"/></svg>
              <p class="l2">Este libro pertenece a</p>
              <p class="l3" id="la-nombre2">viajero</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="mbox" style="width:min(440px,100%)">
    <div class="mhead"><h2 id="ac-h">Tu cuenta</h2><button class="btn ghost" data-act="acclose" aria-label="Cerrar">✕</button></div>
    <div class="mbody acbody">
      <form class="acpane" data-pane="in">
        <p style="margin:0">Entra para que tus personajes, criaturas, encuentros, tablas y módulos se guarden en tu cuenta y te sigan a cualquier dispositivo, y para poder publicar módulos en el catálogo.</p>
        <div class="la-solo la-enc">Solo con llave</div>
        <div class="la-solo la-pista">Escribe tu correo y tu contraseña, y gira la llave.</div>
        <label class="f">Correo o usuario<input id="ac-in-mail" type="text" autocomplete="username" required maxlength="120" autocapitalize="none" spellcheck="false"></label>
        <div class="acojo"><label class="f">Contraseña<input id="ac-in-pass" type="password" autocomplete="current-password" required maxlength="72"></label><button type="button" class="la-solo la-ver" data-act="acver" aria-controls="ac-in-pass" aria-pressed="false" aria-label="Mostrar contraseña"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="la-tachon" d="M4 4l16 16"/></svg></button></div>
        <button class="btn primary">Entrar</button>
        <div id="ac-sinred" hidden><p class="hint" style="display:block;margin:0 0 6px">Hace falta conexión a internet para entrar.</p><button type="button" class="btn" data-act="acreintentar">Reintentar</button></div>
        <div class="inline"><button type="button" class="btn ghost sm" data-act="acgo" data-to="signup">Crear una cuenta</button><button type="button" class="btn ghost sm" data-act="acgo" data-to="reset">Olvidé mi contraseña</button></div>
        <!-- la llave del libro: envía este formulario (solo se ve con el libro montado) -->
        <button type="submit" class="la-solo la-llave" id="la-llave" aria-label="Girar la llave para entrar">
          <span class="la-vuelo" aria-hidden="true">
            <svg viewBox="0 0 150 50" focusable="false">
              <defs><linearGradient id="la-bronce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e6b8"/><stop offset=".45" stop-color="#d4b06a"/><stop offset="1" stop-color="#8a6c33"/></linearGradient></defs>
              <g class="la-eje" fill="url(#la-bronce)" stroke="#4a3515" stroke-width=".8" stroke-linejoin="round"><rect x="35" y="19" width="9" height="12" rx="2"/><rect x="44" y="22.5" width="86" height="5" rx="1.5"/><path d="M108 27.5h7v9h-7zM118 27.5h9v6h-9z"/></g>
              <path d="M22 5a14 20 0 1 0 .01 0zM22 13a7 12 0 1 1-.01 0z" fill="url(#la-bronce)" fill-rule="evenodd" stroke="#4a3515" stroke-width=".9"/>
              <path d="M12 16q-2 9 0 18" fill="none" stroke="#fff3cf" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
            <i class="la-ancla" id="la-ancla"></i>
          </span>
          <span class="la-leyenda" aria-hidden="true">Girar la llave</span>
        </button>
      </form>
      <form class="acpane" data-pane="signup" hidden>
        <p style="margin:0">Crea tu cuenta con un correo y una contraseña. Te enviaremos un mensaje para confirmar el correo.</p>
        <label class="f">Nombre de usuario<input id="ac-su-user" autocomplete="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_.\-]{3,24}" title="De 3 a 24 letras, números, punto, guion o guion bajo"></label>
        <label class="f">Correo<input id="ac-su-mail" type="email" autocomplete="email" required maxlength="120"></label>
        <label class="f">Contraseña (mínimo 8 caracteres)<input id="ac-su-pass" type="password" autocomplete="new-password" required minlength="8" maxlength="72"></label>
        <label class="f">Repite la contraseña<input id="ac-su-pass2" type="password" autocomplete="new-password" required minlength="8" maxlength="72"></label>
        <button class="btn primary">Crear cuenta</button>
        <button type="button" class="btn ghost sm" data-act="acgo" data-to="in">← Ya tengo cuenta</button>
      </form>
      <form class="acpane" data-pane="reset" hidden>
        <p style="margin:0">Escribe tu correo y te enviaremos un enlace para elegir una contraseña nueva. El enlace se abre en el navegador.</p>
        <label class="f">Correo<input id="ac-rs-mail" type="email" autocomplete="email" required maxlength="120"></label>
        <button class="btn primary">Enviar el enlace</button>
        <button type="button" class="btn ghost sm" data-act="acgo" data-to="in">← Volver</button>
      </form>
      <form class="acpane" data-pane="newpass" hidden>
        <p style="margin:0">Elige tu contraseña nueva.</p>
        <label class="f">Contraseña nueva (mínimo 8 caracteres)<input id="ac-np-pass" type="password" autocomplete="new-password" required minlength="8" maxlength="72"></label>
        <label class="f">Repite la contraseña<input id="ac-np-pass2" type="password" autocomplete="new-password" required minlength="8" maxlength="72"></label>
        <button class="btn primary">Guardar contraseña</button>
        <button type="button" class="btn ghost sm" id="ac-np-volver" data-act="acgo" data-to="me">← Volver</button>
      </form>
      <form class="acpane" data-pane="name" hidden>
        <p style="margin:0">Elige tu nombre de usuario. Es el que firma los módulos que publiques.</p>
        <label class="f">Nombre de usuario<input id="ac-nm-user" autocomplete="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_.\-]{3,24}" title="De 3 a 24 letras, números, punto, guion o guion bajo"></label>
        <button class="btn primary">Guardar</button>
      </form>
      <div class="acpane" data-pane="apis" hidden>
        <p style="margin:0">Claves de servicios externos. Se guardan solo en este equipo (app de escritorio), no viajan con tu cuenta ni con las escenas.</p>
        <div id="ac-apis-body" class="acapis"></div>
        <div class="inline"><button type="button" class="btn ghost sm" data-act="acapisback">← Volver</button></div>
      </div>
      <!-- el panel «me» (la cuenta ya iniciada) es ahora la página «Cuenta y copias» del libro Mesa del máster (#mm-cuenta): acOpen y acPane
           llevan a #mesa-master/cuenta en vez de enseñarlo aquí -->
      <p class="acmsg" id="ac-msg" aria-live="polite"></p>
    </div>
  </div>
`;
