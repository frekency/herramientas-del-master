/* Plantilla «vista-minijuegos»: el contenido de <section class="vpage" id="view-minijuegos"> de index.html (js/plantillas/inyectar.js la rellena al arrancar).
   La carcasa común de los libros con la tela del Generador de mapas. Izquierda: los minijuegos, los propios y los de la app; derecha: el elegido, para jugarlo o editarlo (js/generadores/minijuegos.js).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Minijuegos</h2></div>
  <div class="gk-libro gm-libro mj-libro" data-gklibro="minijuegos">
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span>Minijuegos</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq gm-izq" role="region" aria-label="Los minijuegos">
        <div class="gk-cab"><div class="gk-cabin"><span class="gk-emblema"><svg class="ic" aria-hidden="true"><use href="#i-cup"/></svg></span><div class="gk-cabt"><p class="gk-rotulo">Mesa del máster</p><h2 class="gk-titulo">Minijuegos</h2></div></div></div>
        <div class="gk-cuerpo gm-opciones" data-mj-lista></div>
        <div class="gm-pie"><button type="button" class="gm-b gm-prim" data-mj="nuevo"><svg class="ic" aria-hidden="true"><use href="#i-plusc"/></svg>Nuevo minijuego</button></div>
      </div>
      <div class="gk-pagina gk-der gm-der" role="region" aria-label="El minijuego elegido">
        <div class="mj-hoja" data-mj-hoja tabindex="-1"></div>
        <div class="gm-pie mj-pie" data-mj-pie></div>
      </div>
    </div>
  </div>
`;
