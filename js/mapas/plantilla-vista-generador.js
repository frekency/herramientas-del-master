/* Plantilla «vista-generador»: el contenido de <section class="vpage" id="view-generador"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-generador"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Generador de mapas</h2></div>
  <!-- Libro «Generador de mapas» (solo máster; ruta #generador, js/mapas/generador-mapas.js): la carcasa común de los libros del compendio (clases gk-)
       con su tela ([data-gklibro="generador"], css/mapas/generador-mapas.css) y a todo lo ancho ([data-libro-pleno]: libroMide no le aplica la
       proporción 1:√2). Página izquierda: las opciones (tipo, semilla, parámetros de cada tipo y dibujo) y, al pie, Regenerar, Guardar como lugar…
       y Exportar. Derecha: la vista previa con zoom y arrastre, y debajo las medidas y los mandos del zoom. Los parámetros de cada panel llevan
       name = el del núcleo (GenMapas.parametros) -->
  <div class="gk-libro gm-libro nou" data-gklibro="generador" data-libro-pleno>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span>Generador de mapas</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq gm-izq" role="region" aria-label="Opciones del mapa">
        <div class="gk-cab"><div class="gk-cabin"><span class="gk-emblema"><svg class="ic" aria-hidden="true"><use href="#i-map"/></svg></span><div class="gk-cabt"><p class="gk-rotulo">Mesa del máster</p><h2 class="gk-titulo">Generador de mapas</h2></div></div></div>
        <form class="gk-cuerpo gm-opciones" data-gm-form novalidate autocomplete="off">
          <p class="gm-sub">Mapas tácticos con cuadrícula de 1,5 m. Misma semilla, mismo mapa.</p>
          <fieldset class="gm-seg gm-tipos"><legend class="gm-sr">Tipo de mapa</legend>
            <label><input type="radio" name="gm-tipo" value="mazmorra" checked><span>Mazmorra</span></label><label><input type="radio" name="gm-tipo" value="asentamiento"><span>Asentamiento</span></label><label><input type="radio" name="gm-tipo" value="campamento"><span>Campamento</span></label>
          </fieldset>
          <section class="gm-sec" aria-labelledby="gm-h-mapa">
            <h3 class="gm-h" id="gm-h-mapa">Mapa</h3>
            <div class="gm-campo"><label for="gm-semilla">Semilla</label>
              <div class="gm-semilla"><input type="text" id="gm-semilla" maxlength="40" spellcheck="false" enterkeyhint="go"><button type="button" class="gm-b gm-dado" data-gm="azar" aria-label="Otra semilla al azar" title="Otra semilla al azar"><svg class="ic" aria-hidden="true"><use href="#i-d20"/></svg></button></div>
            </div>
            <div class="gm-panel" data-gm-panel="mazmorra">
              <fieldset class="gm-seg"><legend class="gm-leyenda">Estilo</legend><label><input type="radio" name="estilo" value="construida" checked><span>Construida</span></label><label><input type="radio" name="estilo" value="cueva"><span>Cueva</span></label></fieldset>
              <label class="gm-rango"><span>Ancho <small>(casillas de 1,5 m)</small></span><input type="range" name="ancho" min="16" max="160" step="1" value="48" data-metros><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Alto <small>(casillas de 1,5 m)</small></span><input type="range" name="alto" min="12" max="120" step="1" value="36" data-metros><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span data-gm-txt="salas">Salas</span><input type="range" name="salas" min="2" max="40" step="1" value="12"><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Lado mínimo de sala <small>(casillas)</small></span><input type="range" name="tamMin" min="3" max="12" step="1" value="4"><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Lado máximo de sala <small>(casillas)</small></span><input type="range" name="tamMax" min="3" max="16" step="1" value="9"><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Bucles</span><input type="range" name="bucles" min="0" max="1" step="0.05" value="0.25" data-pct><output aria-hidden="true"></output></label>
              <label class="gm-rango" data-gm-solo="construida"><span>Puertas <small>(frente a arcos)</small></span><input type="range" name="puertas" min="0" max="1" step="0.05" value="0.7" data-pct><output aria-hidden="true"></output></label>
              <label class="gm-rango" data-gm-solo="construida"><span>Puertas secretas</span><input type="range" name="secretas" min="0" max="0.5" step="0.02" value="0.08" data-pct><output aria-hidden="true"></output></label>
              <label class="gm-chk"><input type="checkbox" name="columnas" checked><span data-gm-txt="columnas">Columnas</span></label>
            </div>
            <div class="gm-panel" data-gm-panel="asentamiento" hidden>
              <fieldset class="gm-seg"><legend class="gm-leyenda">Tamaño</legend><label><input type="radio" name="escala" value="aldea"><span>Aldea</span></label><label><input type="radio" name="escala" value="pueblo" checked><span>Pueblo</span></label><label><input type="radio" name="escala" value="ciudad"><span>Ciudad</span></label></fieldset>
              <label class="gm-campo"><span>Trama de las calles</span><select name="trama"><option value="organica">Orgánica</option><option value="cuadricula">En cuadrícula</option></select></label>
              <label class="gm-rango"><span>Ancho <small>(casillas de 1,5 m)</small></span><input type="range" name="ancho" min="40" max="700" step="1" value="284" data-metros><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Alto <small>(casillas de 1,5 m)</small></span><input type="range" name="alto" min="40" max="700" step="1" value="284" data-metros><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Máximo de edificios</span><input type="range" name="edificios" min="5" max="2000" step="5" value="170"><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Densidad</span><input type="range" name="densidad" min="0" max="1" step="0.01" value="0.62" data-pct><output aria-hidden="true"></output></label>
              <label class="gm-chk"><input type="checkbox" name="plaza" checked><span>Plaza central</span></label>
              <label class="gm-chk"><input type="checkbox" name="muralla"><span>Muralla o empalizada</span></label>
              <label class="gm-chk"><input type="checkbox" name="rio"><span>Río</span></label>
              <label class="gm-chk"><input type="checkbox" name="camino" checked><span>Caminos hasta el borde</span></label>
            </div>
            <div class="gm-panel" data-gm-panel="campamento" hidden>
              <label class="gm-campo"><span>Terreno</span><select name="terreno"><option value="auto">Según la semilla</option><option value="llano">Llano</option><option value="elevado">Elevado (en un otero)</option></select></label>
              <label class="gm-campo"><span>Alrededor</span><select name="alrededor"><option value="auto">Según la semilla</option><option value="bosque">Bosque denso</option><option value="parcial">Bosque en parte</option><option value="despejado">Despejado</option></select></label>
              <label class="gm-campo"><span>Río</span><select name="rio"><option value="auto">Según la semilla</option><option value="si">Sí</option><option value="no">No</option></select></label>
              <label class="gm-campo"><span>Tiendas</span><select name="tiendas"><option value="0">Según la semilla</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option></select></label>
              <label class="gm-rango"><span>Ancho <small>(casillas de 1,5 m)</small></span><input type="range" name="ancho" min="15" max="151" step="2" value="49" data-metros><output aria-hidden="true"></output></label>
              <label class="gm-rango"><span>Alto <small>(casillas de 1,5 m)</small></span><input type="range" name="alto" min="15" max="151" step="2" value="49" data-metros><output aria-hidden="true"></output></label>
            </div>
          </section>
          <section class="gm-sec" aria-labelledby="gm-h-dibujo">
            <h3 class="gm-h" id="gm-h-dibujo">Dibujo</h3>
            <fieldset class="gm-seg"><legend class="gm-leyenda">Casilla</legend><label><input type="radio" name="gm-casilla" value="1.5" checked><span>1,5 m</span></label><label><input type="radio" name="gm-casilla" value="3"><span>3 m</span></label><label><input type="radio" name="gm-casilla" value="6"><span>6 m</span></label></fieldset>
            <label class="gm-chk"><input type="checkbox" name="gm-rejilla" checked><span>Cuadrícula</span></label>
            <label class="gm-chk"><input type="checkbox" name="gm-rosa" checked><span>Rosa de los vientos</span></label>
            <fieldset class="gm-seg" data-gm-estilo><legend class="gm-leyenda">Tema</legend><label title="A pluma, como los mapas de los manuales antiguos"><input type="radio" name="gm-estilo" value="tinta"><span>Clásico</span></label><label title="A todo color"><input type="radio" name="gm-estilo" value="ilustrado"><span>Moderno</span></label><label title="Pintado a mano, con texturas y sombras. Tarda un poco más"><input type="radio" name="gm-estilo" value="pintado"><span>Pintado</span></label><label title="Tinta parda sobre papel envejecido"><input type="radio" name="gm-estilo" value="esquematico" checked><span>Pergamino</span></label></fieldset>
          </section>
        </form>
        <div class="gm-pie">
          <button type="button" class="gm-b gm-prim" data-gm="regenerar">Regenerar</button>
          <button type="button" class="gm-b" data-gm="guardar"><svg class="ic" aria-hidden="true"><use href="#i-map"/></svg>Guardar como lugar…</button>
          <button type="button" class="gm-b" data-gm="exportar"><svg class="ic" aria-hidden="true"><use href="#i-down"/></svg>Exportar…</button>
        </div>
      </div>
      <div class="gk-pagina gk-der gm-der" role="region" aria-label="Vista previa del mapa">
        <div class="gm-cabder"><p class="gk-rotulo">Vista previa</p><p class="gm-nombre" data-gm-nombre></p></div>
        <div class="gm-vista" data-gm-vista tabindex="0" role="img" aria-roledescription="mapa" aria-label="Vista previa del mapa: rueda o pellizco para acercar, arrastrar para moverse, + y − para el zoom y 0 para verlo entero"></div>
        <div class="gm-bajo">
          <p class="gm-medidas" data-gm-medidas aria-live="polite"></p>
          <div class="gm-zoom" role="group" aria-label="Zoom">
            <button type="button" class="gm-b" data-gm="menos" aria-label="Alejar" title="Alejar (−)">−</button>
            <button type="button" class="gm-b" data-gm="mas" aria-label="Acercar" title="Acercar (+)">+</button>
            <button type="button" class="gm-b" data-gm="ajustar" title="Ver el mapa entero (0)">Ajustar</button>
          </div>
        </div>
      </div>
    </div>
  </div>
`;
