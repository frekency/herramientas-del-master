// Estaba en js/vistas/jugador.js: un temporizador de 0 ms se dispara en cuanto el hilo queda libre, y entre archivos eso puede pasar antes de que carguen los demás; aquí, al final, equivale a lo de siempre (sale al acabar el script)
setTimeout(()=>{tokBoot();try{safeApply();}catch(e){}try{imCarga();}catch(e){}try{navRev();}catch(e){}},0);
sbInit();
let grEntra=false;try{grEntra=grIrCampana();}catch(e){console.warn('grIrCampana',e);}   // tras cambiar de campaña desde su lomo, se entra en ella
showView();
if(grEntra)requestAnimationFrame(()=>{try{libroAbre();}catch(e){console.warn('libroAbre',e);}});   // y su tapa se abre (la del libro de antes se cerró al recargar)
