/* Plantilla «vista-jugadores»: el contenido de <section class="vpage" id="view-jugadores"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-jugadores"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Campaña</h2></div>
  <!-- Libro de campaña (A2): la cinta Grupo se ve dentro del mismo libro; a la izquierda, el índice (cintas, título, acciones y avisos) y a la
       derecha, los grupos (#grp-body). Mismos ids, data-* y botones -->
  <div class="gc-libro">
    <div class="gc-cuero" aria-hidden="true"><i class="gc-cantonera gc-c1"></i><i class="gc-cantonera gc-c2"></i><i class="gc-cantonera gc-c3"></i><i class="gc-cantonera gc-c4"></i></div>
    <div class="gc-lomo" aria-hidden="true"><span data-gclomo>Libro de campaña</span></div>
    <div class="gc-pliego">
      <div class="gc-pagina gc-izq gc-grpizq">
        <nav class="cptabs" data-cptabs aria-label="Secciones de la campaña"></nav>
        <div class="vhead"><h2>Jugadores</h2><span class="pcsub" id="vp-count"></span>
          <div class="inline" data-dmonly style="margin-left:auto">
            <button class="btn" data-act="pcnew">+ Nuevo jugador</button>
            <button class="btn" data-act="grpnew">+ Nuevo grupo</button>
            <button class="btn" data-act="openio">Copias de seguridad</button>
          </div>
        </div>
        <div class="inline" data-dmonly style="justify-content:flex-end"><a class="btn" href="#modulos"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Módulos</a><span class="spcount" id="spcount"></span></div>
        <p class="hint" data-dmonly>Un grupo es un bando: el de los jugadores (lo normal, uno solo), aliados, rivales… y luego se usa como facción en los encuentros. Los PG actuales de cada jugador se guardan solos: lo que pase en un combate se mantiene en el siguiente hasta que hagáis un descanso largo. Personajes y encuentros se guardan en tu cuenta.</p>
      </div>
      <div class="gc-pagina gc-der">
        <div class="gc-scroll gc-grpder" style="display:grid;gap:14px;align-content:start">
          <form id="grp-new" class="grpnew" data-dmonly hidden><label>Nombre<input id="grp-new-n" maxlength="40" required></label><label>Tipo<select id="grp-new-t"><option value="aliados">Aliados</option><option value="rivales" selected>Rivales</option><option value="neutral">Neutrales</option><option value="jugadores">Otro grupo de jugadores</option></select></label><button type="submit" class="btn primary">Crear</button><button type="button" class="btn ghost" data-act="grpnewx">Cancelar</button></form>
          <div id="grp-body"></div>
        </div>
        <span class="gc-esquina" aria-hidden="true"></span>
      </div>
    </div>
  </div>
`;
