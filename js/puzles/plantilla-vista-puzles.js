/* Plantilla «vista-puzles»: el contenido de <section class="vpage" id="view-puzles"> de index.html (js/plantillas/inyectar.js la rellena al arrancar).
   La carcasa común de los libros con la tela del Generador de mapas. Izquierda: qué puzle crear y los guardados, o los ajustes del elegido; derecha: el tablero, para probarlo y enseñarlo (js/puzles/puzles.js).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Puzles</h2></div>
  <div class="gk-libro gm-libro pzl-libro" data-gklibro="puzles">
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span>Puzles</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq gm-izq" role="region" aria-label="Los puzles y sus ajustes">
        <div class="gk-cab"><div class="gk-cabin"><span class="gk-emblema"><svg class="ic" aria-hidden="true"><use href="#i-puzle"/></svg></span><div class="gk-cabt"><p class="gk-rotulo">Mesa del máster</p><h2 class="gk-titulo">Puzles</h2></div></div></div>
        <div class="gk-cuerpo gm-opciones" data-pzl-izq></div>
        <div class="gm-pie" data-pzl-pieizq hidden></div>
      </div>
      <div class="gk-pagina gk-der gm-der" role="region" aria-label="El tablero">
        <div class="pzl-tablero" data-pzl-tablero></div>
        <p class="pzl-estado" data-pzl-estado aria-live="polite"></p>
        <div class="gm-pie pzl-pie" data-pzl-pie></div>
      </div>
    </div>
  </div>
`;
