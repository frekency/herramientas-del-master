/* Plantilla «modal-pc»: el contenido de <dialog class="modal" id="pcmodal" aria-labelledby="pc-h"> de index.html (ahí queda solo la etiqueta, con data-plantilla="modal-pc"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <form class="mbox" id="pcform" autocomplete="off">
    <div class="mhead"><h2 id="pc-h">Personaje</h2><button type="button" class="btn ghost" data-act="closepc" aria-label="Cerrar">✕</button></div>
    <div class="mbody">
      <div class="egrid">
        <label class="f w2">Nombre<input id="pc-n" required></label>
        <label class="f">Jugador<input id="pc-jug"></label>
        <label class="f w2">Clase y nivel<input id="pc-cls" placeholder="Maga 5"></label>
        <label class="f">Especie<input id="pc-esp" list="cm-esp-dl"></label>
        <label class="f">Trasfondo<input id="pc-tf" list="cm-tf-dl"></label>
        <label class="f">CA<input id="pc-ac" type="number"></label>
        <label class="f">PG máx.<input id="pc-hp" type="number" min="1" required></label>
        <label class="f">PG actuales<input id="pc-cur" type="number" min="0"></label>
        <label class="f">Iniciativa<input id="pc-in" type="number"></label>
        <label class="f">Velocidad<input id="pc-sp" placeholder="9 m"></label>
        <label class="f">Percepción pasiva<input id="pc-pp" type="number"></label>
      </div>
      <div class="sec-label" style="margin-top:12px">Características y salvaciones</div>
      <div class="egrid" id="pc-ab"></div>
      <div class="egrid" style="margin-top:8px">
        <label class="f w2">Habilidades<input id="pc-sk" placeholder="Conocimiento arcano +7, Percepción +4"></label>
        <label class="f w2">Sentidos<input id="pc-se" placeholder="visión en la oscuridad 18 m"></label>
        <label class="f w2">Resistencias<input id="pc-re"></label>
        <fieldset class="full visform"><legend>Visión y sentidos en el mapa</legend><div id="pc-vis"></div></fieldset>
      </div>
      <p class="hint" style="margin-top:12px">Cada entrada empieza con <b>### Nombre</b>. Escribe <b>Ataque: +7</b>, los dados como <b>1d8 + 4 de daño cortante</b> y <b>CD 15</b>, y en la ficha aparecerán como botones para tirar.</p>
      <div class="esec">
        <label class="f">Ataques y acciones<textarea id="pc-a" rows="6" placeholder="### Espada larga&#10;Ataque: +7, alcance 1,5 m. Acierto: 1d8 + 4 de daño cortante."></textarea></label>
        <label class="f">Acciones adicionales<textarea id="pc-b" rows="4"></textarea></label>
        <label class="f">Reacciones<textarea id="pc-r" rows="4"></textarea></label>
        <label class="f">Rasgos<textarea id="pc-t" rows="4" placeholder="### Oleada de acción (1/día)&#10;Una acción adicional en tu turno."></textarea></label>
      </div>
      <div class="sec-label" style="margin-top:14px">Lanzamiento de conjuros</div>
      <div class="egrid">
        <label class="f">Aptitud<select id="pc-sab"><option value="">Sin conjuros</option><option>INT</option><option>SAB</option><option>CAR</option></select></label>
        <label class="f">CD de salvación<input id="pc-sdc" type="number"></label>
        <label class="f">Ataque de conjuro<input id="pc-satk" type="number"></label>
      </div>
      <div class="sec-label" style="margin-top:8px">Espacios por nivel</div>
      <div class="slotgrid" id="pc-slots"></div>
      <div class="inline" style="margin-top:10px"><input id="pc-spin" class="txt" list="spells-dl" placeholder="Busca un conjuro y pulsa Enter" aria-label="Añadir conjuro" style="flex:1 1 220px"><button type="button" class="btn" data-act="pcspadd">Añadir conjuro</button></div>
      <p class="hint" id="pc-sphint" style="margin-top:4px"></p>
      <div class="condgrid" id="pc-splist" style="margin-top:8px"></div>
      <div class="sec-label" style="margin-top:14px">Objetos</div>
      <div class="inline"><input id="pc-invin" class="txt" list="cm-obj-dl" placeholder="Busca un objeto y pulsa Enter" aria-label="Añadir objeto" style="flex:1 1 220px"><button type="button" class="btn" data-act="pcinvadd">Añadir objeto</button></div>
      <div class="condgrid" id="pc-invlist" style="margin-top:8px"></div>
    </div>
    <div class="mfoot"><button type="button" class="btn" data-act="closepc">Cancelar</button><button class="btn primary" type="submit">Guardar personaje</button></div>
  </form>
`;
