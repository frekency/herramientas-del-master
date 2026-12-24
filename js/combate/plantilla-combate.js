/* Plantilla «combate»: el contenido de <main class="wrap"> de index.html (ahí queda solo la etiqueta, con data-plantilla="combate"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <section id="cbizq" style="min-width:0">
    <div class="mtbar" id="mtbar" hidden><div class="mtlist" id="mtlist" role="tablist" aria-label="Mapas tácticos"></div><button type="button" class="btn sm mtnew" id="mtnew" data-tac="nuevo">+ <span class="mtnw">Combate</span></button><button type="button" class="btn sm mtnew" id="mtnewp" data-tac="nuevaper">+ <span class="mtnw">Persecución</span></button><span class="sr-only" id="mtlive" aria-live="polite"></span></div>
    <header class="cb-cab cb-solo"><span class="cb-emblema" aria-hidden="true"><svg class="ic"><use id="cbemb" href="#i-sword"/></svg></span><div class="cb-cabt"><p class="cb-rotulo noi18n" id="cbrot"></p><h2 class="cb-titulo noi18n" id="cbtit"></h2></div></header>
    <div class="cb-scroll" id="cbscroll">
    <div class="evbar" id="evbar" hidden></div>
    <div id="endsum" hidden></div>
    <div class="cb-banda"><div class="cb-turnos cb-solo" id="cbturnos"><p class="cb-rotulo noi18n"><span>Turnos</span><span id="cbronda"></span><span class="cb-tot" id="cbtot"></span></p><p class="cb-quien noi18n" id="cbquien"></p><p class="cb-sig noi18n" id="cbsig"></p></div><div class="rail" id="rail" role="group" aria-label="Orden de iniciativa" hidden></div></div>
    <div class="listhead">
      <h2>Orden de iniciativa</h2>
      <div class="tools">
        <button type="button" class="btn primary cb-solo cb-mas" data-act="addquick" aria-label="Añadir criatura" title="Añadir criatura (página «Añadir criatura»)">+<span class="cb-mt"> Criatura</span></button>
        <button class="btn" data-act="rollnpc" title="Tira d20 + bonificador para las criaturas que no son jugadores y aún no tienen iniciativa (las que ya la tienen se respetan; el diálogo permite volver a tirarla para todas)"><svg class="ic" aria-hidden="true"><use href="#i-d20"/></svg> <span class="cb-bl"><span class="cb-lg">Tirar iniciativa PNJ</span><span class="cb-sh">Iniciativa PNJ</span></span></button>
        <button class="btn" data-act="partyadd" title="Mete en el combate a los personajes del grupo que aún no están"><svg class="ic" aria-hidden="true"><use href="#i-shield"/></svg> <span class="cb-bl"><span class="cb-lg">Añadir el grupo</span><span class="cb-sh">Grupo</span></span></button>
        <button type="button" class="btn" data-act="encpick" aria-haspopup="dialog" title="Cargar un encuentro guardado en este mapa táctico"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> <span class="cb-bl"><span class="cb-lg">Cargar encuentro</span><span class="cb-sh">Encuentro</span></span></button>
        <button class="btn" data-act="sort" aria-label="Ordenar por iniciativa" title="Ordenar por iniciativa"><svg class="ic" aria-hidden="true"><use href="#i-sort"/></svg></button>
        <button type="button" class="btn" data-act="selmodo" aria-pressed="false" aria-label="Quitar varias criaturas" title="Quitar varias criaturas" hidden><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button>
      </div>
    </div>
    <div class="selbar" id="selbar" role="group" aria-label="Quitar varias criaturas" hidden></div>
    <ol class="list" id="list"></ol>
    <section class="huidas" id="huidas" aria-label="Han huido del combate" hidden></section>
    <div class="per-pag" id="perpag" hidden></div>
    <div class="cb-finales cb-solo" id="cbfinales"></div>
    </div>
    <footer class="cb-pie cb-solo"><button type="button" class="btn ghost" data-act="cbpaso" data-d="-1" aria-label="Página anterior" title="Página anterior"><svg class="ic" aria-hidden="true"><use href="#i-prev"/></svg></button><p id="cbpn" aria-live="polite">página 1 de 7</p><button type="button" class="btn ghost" data-act="cbpaso" data-d="1" aria-label="Página siguiente" title="Página siguiente"><svg class="ic" aria-hidden="true"><use href="#i-next"/></svg></button></footer>
  </section>

  <aside class="side">
    <button type="button" class="btn sm mp-ficha-x" data-mpf="cerrar" aria-label="Cerrar la ficha" title="Cerrar la ficha: vuelve el mapa entero">✕</button>
    <div class="cb-portada cb-solo"><span class="cb-emblema" aria-hidden="true"><svg class="ic"><use href="#i-sword"/></svg></span><h3 class="noi18n" id="cbptit"></h3><p class="cb-lema" id="cbplema"></p><p id="cbptxt"></p><div class="xe-mapas" id="xe-mapas" hidden></div><div id="cbpenc" hidden><button type="button" class="btn" data-act="addquick" title="Empieza este mapa táctico vacío y añade sus criaturas en la página «Añadir criatura»"><svg class="ic" aria-hidden="true"><use href="#i-plusc"/></svg> Crear encuentro</button><button type="button" class="btn" data-tac="perqui" title="Convierte este mapa táctico vacío en una persecución (reglas del DMG 2024): presas, perseguidores, distancia y complicaciones"><svg class="ic" aria-hidden="true"><use href="#i-wind"/></svg> Crear persecución</button><button type="button" class="btn primary" data-act="encpick" aria-haspopup="dialog" title="Cargar un encuentro guardado en este mapa táctico"><svg class="ic" aria-hidden="true"><use href="#i-box"/></svg> Cargar encuentro</button><button type="button" class="btn" id="cbpret" data-act="retomar" hidden><svg class="ic" aria-hidden="true"><use href="#i-next"/></svg> <span class="noi18n" id="cbpretl">Retomar</span></button></div><div class="inline"><button type="button" class="btn" data-act="rollnpc" title="Tira d20 + bonificador para las criaturas que no son jugadores y aún no tienen iniciativa (las que ya la tienen se respetan; el diálogo permite volver a tirarla para todas)"><svg class="ic" aria-hidden="true"><use href="#i-d20"/></svg> Tirar iniciativa PNJ</button></div></div>
    <div class="panel per-lado" id="perlado" hidden></div>
    <div class="panel" id="curpanel" hidden>
      <h2 id="curtitle" data-act="sheetfold">Ficha del turno</h2>
      <div id="cursb"></div>
    </div>

    <form class="panel" id="addform" data-cbp="anadir" autocomplete="off">
      <h2>Añadir criatura</h2>
      <div class="addgrid">
        <label class="f full sugg-wrap">Nombre o búsqueda en el bestiario<input id="a-name" required placeholder="Goblin, ogro, liche…" role="combobox" aria-autocomplete="list"><ul class="sugg" id="sugg" hidden></ul></label>
        <div class="full" id="a-linked" hidden></div>
        <label class="f full">Bando<select id="a-fac"></select></label>
        <label class="f">Iniciativa<input id="a-init" placeholder="vacío = tirar"></label>
        <label class="f">Bonif. inic.<input id="a-bonus" type="number" value="0"></label>
        <label class="f">PG<input id="a-hp" placeholder="7 o 2d6"></label>
        <label class="f">CA<input id="a-ac" type="number" placeholder="15"></label>
        <label class="f">Cantidad<input id="a-qty" type="number" min="1" max="20" value="1"></label>
        <div style="display:flex;align-items:flex-end"><button class="btn primary" style="width:100%;justify-content:center" type="submit">Añadir</button></div>
      </div>
      <p class="hint">Escribe para buscar en tus manuales (también vale el nombre en inglés) y en tus criaturas: se rellenan PG, CA e iniciativa y la ficha queda vinculada. PG acepta dados (2d6+2).</p>
    </form>

    <div class="panel cfg" id="encpanel" data-cbp="encuentros">
      <h2>Encuentros guardados</h2>
      <div class="inline"><input id="enc-name" class="txt" placeholder="Emboscada en el camino" aria-label="Nombre del encuentro" style="flex:1 1 150px"><button class="btn" data-act="encsave">Guardar el actual</button></div>
      <label class="opts" style="flex-direction:row;gap:8px;font-size:13px"><input type="checkbox" id="enc-replace" checked> Al cargar, sustituir a los que no son jugadores</label>
      <ul class="enclist" id="enclist"></ul>
      <p class="hint">Guarda las criaturas que no son jugadores con sus PG máximos, CA, bando y ficha. Al cargarlas se tira su iniciativa.</p>
    </div>

    <div class="panel cfg" id="peropc" data-cbp="peropc" hidden></div>

    <div class="panel cfg" id="mappanel" data-cbp="mapa">
      <h2>Mapa</h2>
      <div class="mp-cuerpo">
      <div class="mp-franja">
      <p class="hint mp-vacio" id="mpvacio">Este mapa táctico no tiene mapa todavía. Sube una imagen (o pega un enlace, o elige una de la campaña) y las criaturas se colocan en su cuadrícula; usa una plantilla de la app (ajedrez, cuadrícula en blanco, hierba…), o solo la cuadrícula, sin imagen.</p>
      <div class="mp-acts" id="mpacts">
        <button type="button" class="btn" data-mpa="subir" title="Sube una imagen: se guarda en la Galería de la campaña y el mapa la usa"><svg class="ic" aria-hidden="true"><use href="#i-image"/></svg> <span data-mpt="subir">Subir imagen</span></button>
        <button type="button" class="btn" data-mpa="enlace" title="Usa una imagen de internet por su enlace https"><svg class="ic" aria-hidden="true"><use href="#i-chain"/></svg> Enlace</button>
        <button type="button" class="btn" data-mpa="campana" title="Elige un mapa de la Galería o el de un lugar «Apto como mapa de combate»"><svg class="ic" aria-hidden="true"><use href="#i-book"/></svg> De la campaña</button>
        <button type="button" class="btn" data-mpa="plantillas" id="mp-plantillas" title="Mapas de la propia app: tablero de ajedrez, cuadrícula en blanco y suelos genéricos">Plantillas</button>
        <button type="button" class="btn" data-mpa="traer" id="mp-traer" hidden title="La imagen que ya tienes puesta o preparada en una ventana de mesa pasa a ser el mapa de este combate, y los dos quedan enlazados">Usar el de la mesa</button>
        <button type="button" class="btn" data-mpa="sinimg" id="mp-sinimg" title="Un tablero en blanco con su cuadrícula">Solo cuadrícula</button>
        <button type="button" class="btn ghost" data-mpa="quitaimg" id="mp-quitaimg" hidden>Quitar la imagen</button>
        <button type="button" class="btn ghost danger" data-mpa="quitar" id="mp-quitar" hidden>Quitar el mapa</button>
        <input type="file" id="mp-file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" hidden>
      </div>
      <p class="hint mp-lugar" id="xe-escena" hidden>Escena <a class="noi18n" href="#campana"></a></p>
      <p class="hint mp-lugar" id="mplugar" hidden>Imagen del lugar <b class="noi18n"></b>. <a href="#mapa">Ver en Consultar mapa</a></p>
      <div class="mp-tools" id="mptools" role="group" aria-label="Herramientas del mapa" hidden>
        <span class="mp-fase" id="mpfase" title="Explorar y combatir son dos momentos del mismo mapa"></span>
        <button type="button" class="btn sm primary" data-mpx="inicia" id="mp-inicia" title="Empieza el combate con las fichas elegidas o, sin elegir ninguna, con las que se ven. Elige varias arrastrando sobre el fondo, o con Mayús y clic">Iniciar combate</button>
        <button type="button" class="btn sm primary" data-xe="vuelve" id="xe-vuelve" hidden></button>
        <button type="button" class="btn sm" data-xe="explora" id="xe-explora" hidden title="Pasa este mapa a Exploración: sin iniciativa ni turnos, hasta que salte un combate">Explorar este mapa</button>
        <button type="button" class="btn sm" data-xe="grupo" id="xe-grupo" hidden title="Trae a este mapa a los personajes del grupo">Traer al grupo</button>
        <button type="button" class="btn sm" data-xe="encuentros" id="xe-encs" aria-haspopup="dialog" hidden title="Los encuentros de la escena: sus enemigos entran en este mapa, o el grupo pasa al mapa donde ocurren">Encuentro…</button>
        <button type="button" class="btn sm" data-mpa="zmenos" aria-label="Alejar" title="Alejar">−</button>
        <button type="button" class="btn sm" data-mpa="zajusta" title="Ajustar el mapa a la vista (a doble página, entero a lo ancho y a lo alto)"><span id="mpzoom">100 %</span></button>
        <button type="button" class="btn sm" data-mpa="zmas" aria-label="Acercar" title="Acercar">+</button>
        <button type="button" class="btn sm" data-mpa="colocar" id="mp-colocar" title="Pone a las criaturas sin casilla en las primeras casillas libres">Colocar a todas</button>
        <button type="button" class="btn sm" data-mpx="niebla" id="mp-niebla" aria-pressed="false" aria-controls="mpniebla" title="Niebla de guerra: los jugadores solo ven lo que descubren sus personajes o lo que tú destapas">Niebla</button>
        <button type="button" class="btn sm" data-mpx="efectos" id="mp-efectos" aria-pressed="false" aria-controls="mpefec" title="Marca casillas que arden, con humo, hielo, telarañas… Los jugadores lo ven en la mesa">Efectos</button>
        <button type="button" class="btn sm" data-mpx="plano" id="mp-planob" title="Abre este mapa en la sección «Mapas» para cambiar sus habitaciones, paredes, puertas, ventanas, luces y objetos">Paredes y luces</button>
        <button type="button" class="btn sm" data-mpx="oculta" id="mp-oculta" aria-pressed="false" title="Oculta a los jugadores las fichas elegidas, o las vuelve a mostrar. Tú las sigues viendo, medio transparentes y con un ojo tachado">Ocultar</button>
        <button type="button" class="btn sm" data-mpx="nombres" id="mp-nombres" aria-haspopup="dialog" title="Qué fichas llevan su nombre debajo, aquí y en la ventana de la mesa">Nombres</button>
        <button type="button" class="btn sm" data-mpx="rango" id="mp-rangob" aria-pressed="true" title="Con una ficha elegida, hasta dónde llega con su velocidad y con la acción de Correr. Solo lo ves tú">Alcance</button>
        <button type="button" class="btn sm" id="mp-verb" aria-pressed="true" title="Con una ficha elegida, lo que ve ahora: en amarillo, con luz; en malva, en penumbra; en azul, a oscuras por su visión en la oscuridad. Solo lo ves tú">Visión</button>
        <button type="button" class="btn sm" data-mpx="monturas" id="mp-monturas" aria-haspopup="dialog" title="Saca al mapa las monturas de los personajes y los transportes del grupo, para subirse y moverse en ellos">Monturas…</button>
        <button type="button" class="btn sm" data-mpa="medir" id="mp-medir" aria-pressed="false" aria-controls="mpmedir" title="Mide ataques y conjuros sobre el tablero: cuadrado, círculo, cono, línea y triángulo">Medir áreas</button>
        <button type="button" class="btn sm" data-mpa="mesa" id="mp-mesa" aria-pressed="false" hidden title="Enseña este mapa en la ventana de mesa de los jugadores: solo las fichas visibles y las mediciones de las capas visibles">Mostrar en la mesa</button>
        <button type="button" class="btn sm" data-mpa="real" id="mp-real" aria-pressed="false" hidden title="Cada casilla mide 2,5 cm en la ventana de mesa, para poner miniaturas encima. Quítalo para que el mapa se ajuste a la ventana y siga tu zoom">Tamaño real</button>
        <button type="button" class="btn sm mp-pliego-solo" data-mpa="lado" id="mp-lado" aria-pressed="true" aria-controls="mplado" title="Enseña u oculta el panel de la derecha (medidas, capas, cuadrícula y salidas): oculto, el tablero ocupa todo el ancho">Panel</button>
        <button type="button" class="btn sm mp-pliego-solo" data-mpa="ficha" id="mp-ficha" aria-pressed="false" title="Abre la ficha de la criatura elegida en el tablero (o, si no hay ninguna, la del turno) sobre el lado derecho del mapa">Ficha</button>
      </div>
      <div class="mp-tools mp-nieblas nou" id="mpniebla" role="group" aria-label="Niebla de guerra" hidden>
        <button type="button" class="btn sm" data-mpx="herr" data-h="destapa" aria-pressed="false" title="Arrastra un rectángulo sobre el mapa para enseñar esa zona. Esc o clic derecho, dejarlo">Destapar zona</button>
        <button type="button" class="btn sm" data-mpx="herr" data-h="tapa" aria-pressed="false" title="Arrastra un rectángulo sobre el mapa para volver a taparlo. Esc o clic derecho, dejarlo">Tapar zona</button>
        <button type="button" class="btn sm ghost" data-mpx="todo">Destapar todo</button>
        <button type="button" class="btn sm ghost" data-mpx="nada">Tapar todo</button>
        <label class="mp-vision">Cada personaje descubre<select id="mp-vision">${[0,1,2,3,4,6,8,12,16,24,200].map(n=>`<option value="${n}">${n===200?'Todo lo que alcance la vista':n?`${String(n*1.5).replace('.',',')} m`:'Nada, lo hago yo'}</option>`).join('')}</select></label>
      </div>
      <div class="mp-tools mp-nieblas mp-efectos nou" id="mpefec" role="group" aria-label="Efectos en las casillas" hidden>
        <div class="mp-paleta" role="group" aria-label="Elige un efecto y pulsa casillas, o arrastra un rectángulo">${window.MapaVivo.EFECTOS.map(e=>`<button type="button" class="btn sm" data-mpx="herr" data-h="fx-${e.id}" aria-pressed="false" aria-label="${e.n}" title="${e.n}: pulsa casillas o arrastra un rectángulo. Esc o clic derecho, dejarlo"><svg viewBox="-.5 -.5 1 1" aria-hidden="true">${e.i}</svg></button>`).join('')}</div>
        <button type="button" class="btn sm" data-mpx="herr" data-h="fxborra" aria-pressed="false" title="Pulsa casillas o arrastra un rectángulo para quitarles los efectos">Quitar</button>
        <details class="mp-fx-mas"><summary id="mpfxmas">Más</summary><div>
          <ul class="mp-fx-lista" id="mpfxlista" aria-label="Los efectos de este mapa"></ul>
          <label class="chk mp-anima"><input type="checkbox" id="mp-anima"> Animar el mapa</label>
          <label class="chk mp-anima" title="Los objetos con sonido se oyen en este equipo, más alto cuanto más cerca está un personaje"><input type="checkbox" id="mp-suena"> Oír los objetos</label>
        </div></details>
      </div>
      <div class="mp-medir nou" id="mpmedir" role="group" aria-label="Medir áreas: forma" hidden>
        <div class="mp-formas" role="group" aria-label="Elige una forma y pulsa en el tablero">
          <button type="button" class="btn sm" data-forma="cuadrado" aria-pressed="false" aria-label="Cuadrado" title="Cuadrado"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16"/></svg></button><button type="button" class="btn sm" data-forma="circulo" aria-pressed="false" aria-label="Círculo" title="Círculo"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/></svg></button><button type="button" class="btn sm" data-forma="cono" aria-pressed="false" aria-label="Cono" title="Cono"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12L17.4 4.6A15 15 0 0 1 17.4 19.4Z"/></svg></button><button type="button" class="btn sm" data-forma="linea" aria-pressed="false" aria-label="Línea" title="Línea"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="9.5" width="19" height="5"/></svg></button><button type="button" class="btn sm" data-forma="triangulo" aria-pressed="false" aria-label="Triángulo" title="Triángulo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5L21 20H3Z"/></svg></button>
        </div>
        <button type="button" class="btn sm" data-mpm="colocar" id="mpa-colocar" aria-pressed="false" title="Con «Colocar» activo, pulsa en el tablero para poner el origen y arrastra para darle dirección y tamaño">Colocar</button>
      </div>
      </div>
      <div class="mp-vista" id="mpvista" hidden tabindex="-1"></div>
      <div class="mp-lado" id="mplado">
      <div class="mp-medir-op nou" id="mpmedirop" role="group" aria-label="Medir áreas: medidas, color y duración" hidden>
        <p class="mp-editando" id="mpa-editando" hidden><span>Editando: <b></b></span><button type="button" class="btn sm" data-mpm="listo">Listo</button></p>
        <p class="hint mp-aviso" id="mpa-aviso" role="status" hidden></p>
        <p class="hint mp-medir-estado" id="mpa-estado" aria-live="polite"></p>
        <div class="mp-medir-campos">
          <label class="f" data-para="cuadrado">Lado (m)<input type="number" id="mpa-lado" min="0" max="300" step="1.5" value="3" inputmode="decimal"></label>
          <label class="f" data-para="cuadrado">Origen<select id="mpa-anclaje"><option value="esquina">En una esquina</option><option value="centro">En el centro</option></select></label>
          <label class="f" data-para="circulo">Radio (m)<input type="number" id="mpa-radio" min="0" max="300" step="1.5" value="6" inputmode="decimal"></label>
          <label class="f" data-para="cono linea">Longitud (m)<input type="number" id="mpa-longitud" min="0" max="300" step="1.5" value="9" inputmode="decimal"></label>
          <label class="f" data-para="cono">Ángulo (°)<input type="number" id="mpa-angulo" min="1" max="360" step="1" value="90" inputmode="numeric"></label>
          <label class="f" data-para="linea">Grosor (m)<input type="number" id="mpa-grosor" min="0" max="300" step="0.75" value="1.5" inputmode="decimal"></label>
          <label class="f" data-para="triangulo">Se marca con<select id="mpa-modo"><option value="base">Base y altura</option><option value="vertices">Tres vértices</option></select></label>
          <label class="f" data-para="triangulo" data-modo="base">Base (m)<input type="number" id="mpa-base" min="0" max="300" step="1.5" value="6" inputmode="decimal"></label>
          <label class="f" data-para="triangulo" data-modo="base">Altura (m)<input type="number" id="mpa-altura" min="0" max="300" step="1.5" value="6" inputmode="decimal"></label>
          <label class="f" data-para="cuadrado cono linea triangulo" data-modo="base">Dirección (°, 0 = norte)<input type="number" id="mpa-dir" min="0" max="359" step="15" value="90" inputmode="numeric"></label>
        </div>
        <div class="mp-medir-fila">
          <div class="mp-colores" role="group" aria-label="Color"><span id="mpa-colores"></span><input type="color" id="mpa-color" value="#c0392b" aria-label="Otro color" title="Otro color"></div>
          <div class="mp-dur" role="radiogroup" aria-label="Duración">
            <label class="chk"><input type="radio" name="mpa-dur" id="mpa-fijo" value="fijo" checked> Fija</label>
            <span class="mp-dur-t"><label class="chk"><input type="radio" name="mpa-dur" id="mpa-temporal" value="temporal"> Desaparece tras</label>
            <input type="number" id="mpa-segundos" min="1" max="600" step="1" value="5" inputmode="numeric" aria-label="Segundos"> s</span>
          </div>
          <label class="chk"><input type="checkbox" id="mpa-iman" checked> Magnético</label>
        </div>
        <div class="mp-acts">
          <button type="button" class="btn sm" data-mpm="efecto" id="mpa-efecto" aria-haspopup="dialog" hidden title="Para lo que dura en el sitio: las casillas de la forma elegida quedan ardiendo, heladas, con humo… o solo marcadas, y se guardan con el combate">Dejar un efecto en sus casillas…</button>
          <button type="button" class="btn sm ghost" data-mpm="borrar" id="mpa-borrar" disabled>Borrar la elegida</button>
          <button type="button" class="btn sm ghost danger" data-mpm="todas" id="mpa-todas" disabled>Borrar todas</button>
        </div>
        <details class="mp-ayuda"><summary>Cómo se usa</summary><p class="hint">Elige una forma sobre el tablero, pulsa para poner el origen y arrastra para darle dirección y tamaño (o suelta sin arrastrar y vale el tamaño escrito). Las asas de la elegida la mueven, la giran y la estiran. Clic derecho (o mantener pulsado) sobre una forma abre su menú; Supr la borra y Esc deja de colocar. Las mediciones son de esta sesión: no se guardan con el combate. Si lo que mides se queda en el sitio (un muro de fuego, una telaraña), «Dejar un efecto en sus casillas» lo guarda.</p></details>
      </div>
      <div class="mp-bandeja" id="mpbandeja" hidden></div>
      <details class="mp-cfg mp-luv nou" id="mpluv" open hidden>
        <summary>Luz y visión</summary>
        <div id="mpluvc"></div>
      </details>
      <details class="mp-cfg mp-capas nou" id="mpcapas" hidden>
        <summary>Capas <span id="mpcapasn"></span></summary>
        <ul class="mp-capas-lista" id="mpcapaslista" aria-label="Capas, de arriba abajo"></ul>
        <div class="mp-acts"><button type="button" class="btn" data-mpk="nueva" id="mpk-nueva">+ Nueva capa</button></div>
        <details class="mp-ayuda"><summary>Cómo se usa</summary><p class="hint">Lo que mides va a la capa activa (la resaltada; púlsala para elegir otra). El ojo la oculta en el tablero y en la mesa sin borrar nada; el candado impide tocar lo que tiene. En «⋯», subir o bajar (la de arriba de la lista se dibuja encima), renombrar (o doble clic en el nombre) y borrar.</p></details>
      </details>
      <details class="mp-cfg mp-ele nou" id="mpele" hidden>
        <summary>Leyenda <span id="mpelen"></span></summary>
        <div id="mpeleley"><label class="chk"><input type="checkbox" data-leyquien="yo"> Ver la leyenda en mi mapa</label><label class="chk"><input type="checkbox" data-leyquien="mesa"> Los jugadores ven la leyenda</label><label class="f">Dónde va<select id="mp-leyenda">${window.Plano.ESQUINAS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label></div>
        <ul class="mp-ele-lista" id="mpelelista" aria-label="Lo que hay en el mapa"></ul>
        <div class="mp-acts"><button type="button" class="btn" data-mpx="plano">Añadir o cambiar objetos…</button></div>
        <details class="mp-ayuda"><summary>Cómo se usa</summary><p class="hint">El ojo decide si los jugadores lo ven: con el ojo tachado solo lo ves tú, con un marco rojo a rayas. Pulsa un nombre y se señala en el mapa. Clic derecho sobre un objeto, o clic en su ojo tachado, cambia solo ese. La leyenda que ven los jugadores nunca nombra lo oculto ni lo que tapa la niebla.</p></details>
      </details>
      <details class="mp-cfg" id="mpcfg" hidden>
        <summary>Cuadrícula y tablero</summary>
        <div class="mp-campos">
          <label class="f">Casilla (px de la imagen)<input type="number" data-mpc="casilla" min="8" max="400" step="1" inputmode="decimal"></label>
          <label class="f">Desplazar ← → (px)<input type="number" data-mpc="offx" min="0" step="1" inputmode="decimal"></label>
          <label class="f">Desplazar ↑ ↓ (px)<input type="number" data-mpc="offy" min="0" step="1" inputmode="decimal"></label>
          <label class="f">Columnas<input type="number" data-mpc="cols" min="1" max="200" step="1" inputmode="numeric"></label>
          <label class="f">Filas<input type="number" data-mpc="filas" min="1" max="200" step="1" inputmode="numeric"></label>
        </div>
        <label class="chk"><input type="checkbox" data-mpc="cuad"> Mostrar la cuadrícula</label>
        <p class="hint nou" id="mpmedidas"></p>
      </details>
      <details class="mp-cfg mp-sal" id="mpsal" hidden>
        <summary>Salidas <span id="mpsaln"></span></summary>
        <p class="hint">Una salida lleva a otro mapa táctico: las criaturas que pasen por ella conservan sus PG, estados e iniciativa y llegan a la cuadrícula del mapa de destino, junto a su salida de vuelta si la tiene. Eliges su casilla (o una zona de varias) y el mapa al que lleva.</p>
        <ul class="mp-salidas" id="mpsalidas"></ul>
        <div class="mp-acts"><button type="button" class="btn" data-mpa="salida" id="mp-salida" title="Define una salida de este mapa: nombre, casilla o zona y mapa de destino (existente o nuevo)">+ Salida</button></div>
      </details>
      </div>
      </div>
    </div>

    <div class="panel cfg" data-cbp="bandos">
      <h2>Bandos</h2>
      <div id="flist" style="display:flex;flex-direction:column;gap:6px"></div>
      <div class="inline"><button class="btn" data-act="addfac">+ Nuevo bando</button></div>
      <p class="hint">Marca «PJ» en los bandos de jugadores: no se les tira iniciativa y a 0 PG hacen salvaciones contra muerte.</p>
    </div>

    <div class="panel cfg" data-cbp="opciones">
      <h2>Opciones</h2>
      <div class="opts">
        <label><input type="checkbox" id="o-skip"> Saltar criaturas no PJ a 0 PG</label>
        <label><input type="checkbox" id="o-dur"> Restar duración de estados al inicio del turno de la criatura</label>
        <label class="optsel">Vida de las criaturas <select id="o-hpmode"><option value="media">PG medios del manual</option><option value="tirada">Tirar los dados de golpe</option><option value="minmedia">Tirar, con la media como mínimo</option><option value="maxima">Vida máxima</option></select></label>
        <label class="optsel">Iniciativa de las criaturas <select id="o-inimode"><option value="tirada">Tirar d20 por cada una</option><option value="grupo">Una tirada por tipo de criatura</option><option value="fija">Fija (10 + bonificador)</option></select></label>
        <label><input type="checkbox" id="o-recharge"> Tirar recargas automáticamente al inicio de su turno</label>
        <label><input type="checkbox" id="o-rotate"> Poner arriba a quien tiene el turno (la lista va rotando)</label>
      </div>
      <div class="inline">
        <button class="btn danger" data-act="newenc" data-confirm>Nuevo encuentro</button>
      </div>
      <p class="hint">«Nuevo encuentro» quita a todos menos a los PJ y reinicia rondas. Tus criaturas del bestiario no se borran.</p>
    </div>

    <button type="button" class="btn ghost mesatoggle" data-act="cfgtoggle"><span class="m-show">Mostrar encuentros, bandos y opciones</span><span class="m-hide">Ocultar encuentros, bandos y opciones</span></button>
    <div class="panel logpanel" data-cbp="registro">
      <h2>Registro</h2>
      <ul class="log" id="log"></ul>
    </div>
  </aside>
  <div class="cb-acciones cb-solo" id="cbacc" role="group" aria-label="Turno del combate"><div class="cb-acc-izq" id="cbacc-izq"></div><div class="cb-acc-cen" id="cbacc-cen"></div><div class="cb-acc-der" id="cbacc-der"></div></div>
  <div class="cb-paginas cb-solo lgus" id="cbpags" role="tablist" aria-label="Páginas del libro" aria-orientation="vertical"><button type="button" role="tab" class="cb-pag lgu" id="cbp-iniciativa" data-act="cbpag" data-p="iniciativa" aria-selected="true" aria-controls="cbizq" tabindex="0"><span class="cb-tela"><svg class="ic cb-ico" aria-hidden="true"><use href="#i-sword"/></svg><span class="cb-tx">Iniciativa</span></span></button><button type="button" role="tab" class="cb-pag lgu" id="cbp-mapa" data-act="cbpag" data-p="mapa" aria-selected="false" aria-controls="cbizq" tabindex="-1"><span class="cb-tela"><svg class="ic cb-ico" aria-hidden="true"><use href="#i-map"/></svg><span class="cb-tx">Mapa</span></span></button><button type="button" role="tab" class="cb-pag lgu" id="cbp-registro" data-act="cbpag" data-p="registro" aria-selected="false" aria-controls="cbizq" tabindex="-1"><span class="cb-tela"><svg class="ic cb-ico" aria-hidden="true"><use href="#i-hourglass"/></svg><span class="cb-tx">Registro</span></span></button><button type="button" role="tab" class="cb-pag lgu" id="cbp-opciones" data-act="cbpag" data-p="opciones" aria-selected="false" aria-controls="cbizq" tabindex="-1"><span class="cb-tela"><svg class="ic cb-ico" aria-hidden="true"><use href="#i-d20"/></svg><span class="cb-tx">Opciones</span></span></button><button type="button" role="tab" class="cb-pag lgu" id="cbp-bandos" data-act="cbpag" data-p="bandos" aria-selected="false" aria-controls="cbizq" tabindex="-1"><span class="cb-tela"><svg class="ic cb-ico" aria-hidden="true"><use href="#i-people"/></svg><span class="cb-tx">Bandos</span></span></button><button type="button" role="tab" class="cb-pag lgu" id="cbp-anadir" data-act="cbpag" data-p="anadir" aria-selected="false" aria-controls="cbizq" tabindex="-1"><span class="cb-tela"><svg class="ic cb-ico" aria-hidden="true"><use href="#i-plusc"/></svg><span class="cb-tx">Añadir criatura</span></span></button></div>
  <div class="cb-cuero" aria-hidden="true"></div><span class="cb-cantonera cb-c1" aria-hidden="true"></span><span class="cb-cantonera cb-c2" aria-hidden="true"></span><span class="cb-cantonera cb-c3" aria-hidden="true"></span><span class="cb-cantonera cb-c4" aria-hidden="true"></span><div class="cb-lomo" aria-hidden="true"><span>Combate</span></div>
`;
