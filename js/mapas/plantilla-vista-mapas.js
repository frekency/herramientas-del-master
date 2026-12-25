/* Plantilla «vista-mapas»: el contenido de <section class="vpage" id="view-mapas"> de index.html (js/plantillas/inyectar.js la rellena al arrancar). La sección «Mapas» (js/mapas/gestor-mapas.js):
   la carcasa común de los libros del compendio con la tela del Generador de mapas. A la izquierda, la lista de mapas o los ajustes del abierto; a la derecha, el mapa y sus herramientas.
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Mapas</h2></div>
  <div class="gk-libro gm-libro nou" data-gklibro="mapas" data-libro-pleno>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span>Mapas</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq gm-izq" role="region" aria-label="Los mapas y sus ajustes">
        <div class="gk-cab"><div class="gk-cabin"><span class="gk-emblema"><svg class="ic" aria-hidden="true"><use href="#i-map"/></svg></span><div class="gk-cabt"><p class="gk-rotulo">Mesa del máster</p><h2 class="gk-titulo">Mapas</h2></div></div></div>
        <div class="gk-cuerpo gm-opciones" data-gs-izq></div>
        <div class="gm-pie" data-gs-pie></div>
        <input type="file" class="gs-file" accept="image/*,video/mp4,video/webm" multiple hidden>
      </div>
      <div class="gk-pagina gk-der gm-der" role="region" aria-label="El mapa" data-gs-der></div>
    </div>
  </div>
`;
