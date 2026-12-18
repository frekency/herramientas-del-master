/* Service worker de la web (PWA). Primero la red y, si no hay conexión, la última copia guardada:
   así las actualizaciones llegan siempre y la app abre sin conexión con lo que ya se haya visitado.
   Solo guarda peticiones GET del propio sitio; nada de otros dominios (cuentas, nube). */
const VERSION='1.160.0';
const CACHE='hdm-'+VERSION;
// Archivos de la página separados de index.html: los css/ y los js/. JS_PRECARGA va en el orden de index.html (scripts clásicos y js/entrada.js), lo que
// carga la entrada (idioma.js, su hoja de claves y js/main.js) y, justo detrás de js/main.js, los módulos que importa en el orden de sus import (sin
// repetir: cada uno en su última aparición). Si añades un archivo, va aquí.
const CSS_PRECARGA=['css/base.css','css/grupos-encuentros.css','css/vistas-y-movil.css','css/campana.css','css/relaciones.css','css/impresion-y-creador.css','css/personaje.css','css/estudio-mesa.css','css/modo-app.css','css/limpio-y-portada.css','css/grimorio-anillos.css','css/portada-trasera-y-movil.css','css/estilo-cuero.css','css/libro-campana.css','css/libro-diario.css','css/libro-personajes.css','css/libro-creador.css','css/libro-compendio.css','css/libro-mesa-master.css','css/combate/libro-combate.css','css/ficha-completa-y-dados.css','css/cronica.css','css/libro-carcasa.css','css/libro-placa.css'];
const JS_PRECARGA=['js/core/store.js','js/core/ev-core.js','js/combate/mapas-tacticos-core.js','js/combate/partida-core.js','js/combate/persecucion-core.js','js/core/sync-core.js','js/core/enc-core.js','js/core/ficha-core.js','js/core/grupos-core.js','js/core/copia-core.js','js/core/bloqueo-core.js','js/core/capa.js','js/core/reloj-core.js','js/core/notas-core.js','js/core/relaciones-core.js','js/core/sesion-io-core.js','js/core/cambios-core.js','js/core/fondo-mapa-core.js','js/core/cronica-datos-core.js','js/combate/registro-combate-core.js','js/core/personajes-core.js','js/core/tiradas-core.js','js/entrada.js','js/servicios/claves-cuenta.js','js/idioma.js','js/main.js','js/plantillas/inyectar.js','js/combate/plantilla.js','js/plantillas/modal-acct.js','js/plantillas/modal-aud.js','js/plantillas/modal-best.js','js/plantillas/modal-del.js','js/plantillas/modal-edit.js','js/plantillas/modal-io.js','js/plantillas/modal-it.js','js/plantillas/modal-jug.js','js/plantillas/modal-lanz.js','js/plantillas/modal-lockscr.js','js/plantillas/modal-pal.js','js/plantillas/modal-pc.js','js/plantillas/modal-pj.js','js/plantillas/modal-pjv.js','js/plantillas/modal-qr.js','js/plantillas/modal-ses.js','js/plantillas/vista-armas.js','js/plantillas/vista-campana.js','js/plantillas/vista-compendio.js','js/plantillas/vista-conjuros.js','js/plantillas/vista-criaturas.js','js/plantillas/vista-diario.js','js/plantillas/vista-encuentros.js','js/plantillas/vista-ficha.js','js/plantillas/vista-homebrew.js','js/plantillas/vista-inicio.js','js/plantillas/vista-jugadores.js','js/plantillas/vista-mesa-master.js','js/plantillas/vista-personajes.js','js/plantillas/vista-referencia.js','js/servicios/utilidades-iniciales.js','js/servicios/bestiario-datos.js','js/combate/estado-combate.js','js/combate/combate.js','js/vistas/ficha-criatura.js','js/servicios/dados-bandeja.js','js/servicios/historial-tiradas.js','js/combate/combate-render.js','js/vistas/mesa-estudio.js','js/vistas/mesa-estudio-inspector.js','js/vistas/mesa-estudio-acciones.js','js/combate/combate-iniciativa.js','js/vistas/bestiario.js','js/vistas/compendio-dar.js','js/vistas/editor-criatura.js','js/combate/combate-acciones.js','js/combate/mapas-tacticos.js','js/servicios/modulos.js','js/servicios/conjuros-datos.js','js/vistas/grupos-campana.js','js/vistas/tablas.js','js/vistas/modulos-pantalla.js','js/vistas/compendio.js','js/vistas/compendio-libros.js','js/vistas/inventario.js','js/vistas/acciones.js','js/vistas/paginas.js','js/vistas/portada-estanteria.js','js/vistas/portada-catalogo.js','js/vistas/portada-barra-y-vida.js','js/vistas/compendio-criaturas.js','js/vistas/compendio-conjuros.js','js/vistas/libro-hoja.js','js/vistas/libro-transiciones.js','js/vistas/compendio-rutas.js','js/vistas/jugador.js','js/vistas/paleta-comandos.js','js/vistas/relaciones.js','js/vistas/crear-nota.js','js/vistas/grafo-relaciones.js','js/vistas/relaciones-editor.js','js/vistas/campana-datos.js','js/vistas/personajes-motor.js','js/vistas/diario-datos.js','js/vistas/diario-libro.js','js/vistas/diario-acciones.js','js/vistas/personajes.js','js/vistas/creador-personaje.js','js/vistas/creador-metodo.js','js/vistas/ficha-completa.js','js/vistas/ficha-inventario.js','js/vistas/ficha-ventanas.js','js/vistas/eventos.js','js/vistas/campana.js','js/vistas/sesion-en-juego.js','js/vistas/reglas.js','js/vistas/crear-contenido.js','js/servicios/impresion.js','js/servicios/copias.js','js/servicios/sesiones-y-reloj.js','js/servicios/descansos-bloqueo-y-aspecto.js','js/vistas/grimorio-ficha.js','js/servicios/campanas-cuentas-y-sincronizacion.js','js/servicios/personajes-sync.js','js/servicios/control-versiones.js','js/servicios/invitaciones-y-acceso.js','js/servicios/datos-personales.js','js/servicios/marcas.js','js/servicios/catalogo-comunidad.js','js/vistas/cronica.js','js/combate/combate-cronica.js','js/combate/partida-encuentro.js','js/servicios/menu-escritorio.js','js/servicios/menu-contextual.js','js/vistas/mesa-master.js','js/servicios/arranque.js','js/puente.js','js/exponer-tests.js','js/pwa.js'];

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
