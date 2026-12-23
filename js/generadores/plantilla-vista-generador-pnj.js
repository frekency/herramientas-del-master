/* Plantilla «vista-generador-pnj»: el contenido de <section class="vpage" id="view-generador-pnj"> de index.html (js/plantillas/inyectar.js la rellena al arrancar).
   La carcasa común de los libros con la tela del Generador de mapas. Izquierda: qué PNJ se quiere y de qué tablas sale cada dato; derecha: el PNJ (js/generadores/generador-pnj.js).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Generador de PNJ</h2></div>
  <div class="gk-libro gm-libro gp-libro" data-gklibro="generador-pnj">
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span>Generador de PNJ</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq gm-izq" role="region" aria-label="Qué PNJ quieres">
        <div class="gk-cab"><div class="gk-cabin"><span class="gk-emblema"><svg class="ic" aria-hidden="true"><use href="#i-people"/></svg></span><div class="gk-cabt"><p class="gk-rotulo">Mesa del máster</p><h2 class="gk-titulo">Generador de PNJ</h2></div></div></div>
        <form class="gk-cuerpo gm-opciones" data-gp-form autocomplete="off">
          <p class="gm-sub">Rellena solo lo que ya sepas: el resto sale de las tablas.</p>
          <div class="gp-ops" data-gp-ops></div>
          <section class="gm-sec" aria-labelledby="gp-h-datos">
            <h3 class="gm-h" id="gp-h-datos">Datos y sus tablas</h3>
            <div data-gp-datos></div>
            <p class="gm-nota">Para añadir las tuyas, créalas en <a href="#compendio/tablas">Tablas aleatorias</a> con una categoría de PNJ. «Nombres: Goliat, femenino» u «Oficios: minas» aparecen solas como estilo y como ambiente.</p>
          </section>
        </form>
        <div class="gm-pie"><button type="button" class="gm-b gm-prim" data-gp="genera"><svg class="ic" aria-hidden="true"><use href="#i-d20"/></svg>Generar otro PNJ</button></div>
      </div>
      <div class="gk-pagina gk-der gm-der" role="region" aria-label="El PNJ">
        <div class="gp-ficha" data-gp-ficha></div>
        <div class="gm-pie gp-pie">
          <button type="button" class="gm-b gm-prim" data-gp="guarda">Guardar en la campaña</button>
          <button type="button" class="gm-b" data-gp="copia"><svg class="ic" aria-hidden="true"><use href="#i-copy"/></svg>Copiar</button>
        </div>
      </div>
    </div>
  </div>
`;
