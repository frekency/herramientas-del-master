/* Service worker de la web (PWA). Primero la red y, si no hay conexión, la última copia guardada:
   así las actualizaciones llegan siempre y la app abre sin conexión con lo que ya se haya visitado.
   Solo guarda peticiones GET del propio sitio; nada de otros dominios (cuentas, nube). */
const VERSION='1.160.0';
const CACHE='hdm-'+VERSION;
// Archivos de la página separados de index.html: los css/ y los js/. JS_PRECARGA va en el orden de index.html (scripts clásicos y js/entrada.js), lo que
// carga la entrada (idioma.js, su hoja de claves y js/main.js) y, justo detrás de js/main.js, los módulos que importa en el orden de sus import (sin
// repetir: cada uno en su última aparición). Si añades un archivo, va aquí.
const CSS_PRECARGA=['css/nucleo/base.css','css/campana/grupos-encuentros.css','css/nucleo/vistas-y-movil.css','css/campana/campana.css','css/notas/relaciones.css','css/nucleo/impresion-y-creador.css','css/personajes/personaje.css','css/mesa/estudio-mesa.css','css/nucleo/modo-app.css','css/nucleo/limpio-y-portada.css','css/nucleo/grimorio-anillos.css','css/portada/portada-trasera-y-movil.css','css/nucleo/estilo-cuero.css','css/campana/libro-campana.css','css/diario/libro-diario.css','css/personajes/libro-personajes.css','css/personajes/libro-creador.css','css/compendio/libro-compendio.css','css/mesa/libro-mesa-master.css','css/combate/libro-combate.css','css/personajes/ficha-completa-y-dados.css','css/cronica/cronica.css','css/libro/libro-carcasa.css','css/libro/libro-placa.css'];
const JS_PRECARGA=['js/nucleo/store.js','js/campana/ev-core.js','js/combate/mapas-tacticos-core.js','js/combate/partida-core.js','js/combate/persecucion-core.js','js/cuenta/sync-core.js','js/campana/enc-core.js','js/personajes/ficha-core.js','js/campana/grupos-core.js','js/cuenta/copia-core.js','js/cuenta/bloqueo-core.js','js/nucleo/capa.js','js/campana/reloj-core.js','js/notas/notas-core.js','js/notas/relaciones-core.js','js/campana/sesion-io-core.js','js/personajes/cambios-core.js','js/nucleo/fondo-mapa-core.js','js/cronica/cronica-datos-core.js','js/combate/registro-combate-core.js','js/personajes/personajes-core.js','js/dados/tiradas-core.js','js/entrada.js','js/cuenta/claves-cuenta.js','js/idioma.js','js/main.js','js/plantillas/inyectar.js','js/combate/plantilla-combate.js','js/cuenta/plantilla-modal-acct.js','js/nucleo/plantilla-modal-aud.js','js/compendio/plantilla-modal-best.js','js/campana/plantilla-modal-del.js','js/compendio/plantilla-modal-edit.js','js/nucleo/plantilla-modal-io.js','js/compendio/plantilla-modal-it.js','js/campana/plantilla-modal-jug.js','js/campana/plantilla-modal-lanz.js','js/cuenta/plantilla-modal-lockscr.js','js/nucleo/plantilla-modal-pal.js','js/campana/plantilla-modal-pc.js','js/personajes/plantilla-modal-pj.js','js/personajes/plantilla-modal-pjv.js','js/compendio/plantilla-modal-qr.js','js/campana/plantilla-modal-ses.js','js/compendio/plantilla-vista-armas.js','js/campana/plantilla-vista-campana.js','js/compendio/plantilla-vista-compendio.js','js/compendio/plantilla-vista-conjuros.js','js/compendio/plantilla-vista-criaturas.js','js/diario/plantilla-vista-diario.js','js/campana/plantilla-vista-encuentros.js','js/compendio/plantilla-vista-ficha.js','js/compendio/plantilla-vista-homebrew.js','js/portada/plantilla-vista-inicio.js','js/campana/plantilla-vista-jugadores.js','js/mesa/plantilla-vista-mesa-master.js','js/personajes/plantilla-vista-personajes.js','js/compendio/plantilla-vista-referencia.js','js/nucleo/utilidades-iniciales.js','js/compendio/bestiario-datos.js','js/combate/estado-combate.js','js/combate/combate.js','js/compendio/ficha-criatura.js','js/dados/dados-bandeja.js','js/dados/historial-tiradas.js','js/combate/combate-render.js','js/mesa/mesa-estudio.js','js/mesa/mesa-estudio-inspector.js','js/mesa/mesa-estudio-acciones.js','js/combate/combate-iniciativa.js','js/compendio/bestiario.js','js/compendio/compendio-dar.js','js/compendio/editor-criatura.js','js/combate/combate-acciones.js','js/combate/mapas-tacticos.js','js/compendio/modulos.js','js/compendio/conjuros-datos.js','js/campana/grupos-campana.js','js/compendio/tablas.js','js/compendio/modulos-pantalla.js','js/compendio/compendio.js','js/compendio/compendio-libros.js','js/personajes/inventario.js','js/nucleo/acciones.js','js/nucleo/paginas.js','js/portada/portada-estanteria.js','js/portada/portada-catalogo.js','js/portada/portada-barra-y-vida.js','js/compendio/compendio-criaturas.js','js/compendio/compendio-conjuros.js','js/libro/libro-hoja.js','js/libro/libro-transiciones.js','js/compendio/compendio-rutas.js','js/nucleo/jugador.js','js/nucleo/paleta-comandos.js','js/notas/relaciones.js','js/notas/crear-nota.js','js/notas/grafo-relaciones.js','js/notas/relaciones-editor.js','js/campana/campana-datos.js','js/personajes/personajes-motor.js','js/diario/diario-datos.js','js/diario/diario-libro.js','js/diario/diario-acciones.js','js/personajes/personajes.js','js/personajes/creador-personaje.js','js/personajes/creador-metodo.js','js/personajes/ficha-completa.js','js/personajes/ficha-inventario.js','js/personajes/ficha-ventanas.js','js/campana/eventos.js','js/campana/campana.js','js/campana/sesion-en-juego.js','js/compendio/reglas.js','js/compendio/crear-contenido.js','js/nucleo/impresion.js','js/cuenta/copias.js','js/campana/sesiones-y-reloj.js','js/nucleo/descansos-bloqueo-y-aspecto.js','js/personajes/grimorio-ficha.js','js/cuenta/campanas-cuentas-y-sincronizacion.js','js/personajes/personajes-sync.js','js/cuenta/control-versiones.js','js/cuenta/invitaciones-y-acceso.js','js/cuenta/datos-personales.js','js/cuenta/marcas.js','js/cuenta/catalogo-comunidad.js','js/cronica/cronica.js','js/combate/combate-cronica.js','js/combate/partida-encuentro.js','js/nucleo/menu-escritorio.js','js/nucleo/menu-contextual.js','js/mesa/mesa-master.js','js/nucleo/arranque.js','js/puente.js','js/exponer-tests.js','js/pwa.js'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icons/icon-512.png',...CSS_PRECARGA,...JS_PRECARGA])).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hdm-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  e.respondWith((async()=>{
    try{
      const res=await fetch(r);
      if(res&&res.status===200&&res.type==='basic'){const c=await caches.open(CACHE);c.put(r,res.clone());}
      return res;
    }catch(err){
      const hit=await caches.match(r,{ignoreSearch:true});
      if(hit)return hit;
      if(r.mode==='navigate'){const idx=await caches.match('index.html');if(idx)return idx;}
      throw err;
    }
  })());
});
