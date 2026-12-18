/* Plantilla «vista-personajes»: el contenido de <section class="vpage" id="view-personajes"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-personajes"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2>Personajes</h2><span class="pcsub noi18n" id="pj-count"></span>
    <div class="inline" style="margin-left:auto"><label class="pjver" id="pj-ver">Vista previa <select id="pj-rol"><option value="dm">Máster</option><option value="jugador">Como jugador</option></select></label><button type="button" class="btn" data-act="pjimport">Importar</button><button type="button" class="btn" data-act="pjprintblank">Hoja en blanco</button><button type="button" class="btn primary" data-act="pjnew">+ Nuevo personaje</button></div>
    <button type="button" class="btn ghost pjmaxb" id="pj-max" aria-pressed="false" title="Pantalla completa" hidden><svg class="ic pjmaxi-ent" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><svg class="ic pjmaxi-sal" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg><span class="pjmaxt">Pantalla completa</span></button></div>
  <div id="pj-body"></div>
`;
