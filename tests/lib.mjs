// Utilidades comunes de los tests: rutas, lectura de archivos y scripts de la página.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {test} from 'node:test';

export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const read=f=>readFileSync(path.join(ROOT,f),'utf8');
export const json=f=>JSON.parse(read(f));
export const exists=f=>existsSync(path.join(ROOT,f));
// index.html tal cual está en disco: con sus <link rel="stylesheet" href="css/…"> y <script src="js/…"> externos.
export const PAGE_RAW=read('index.html');
// La página «re-incrustada»: cada <link rel="stylesheet" href="css/…"> pasa a <style>CONTENIDO</style> y cada <script … src="js/…"></script>
// a <script …>CONTENIDO</script> (sin el src, conservando el resto de atributos, p. ej. el id). Así los tests que buscan en el CSS o en
// los bloques de script siguen viendo todo el código de la página, esté en index.html o en archivos aparte.
export function incrustar(html){
  // el contenido se pasa por función: así un «$&» o «$1» del código no se interpreta como patrón de reemplazo
  html=html.replace(/<link\b[^>]*>/g,tag=>{
    const h=/\bhref="(css\/[^"]+)"/.exec(tag);
    return h&&/\brel="stylesheet"/.test(tag)&&exists(h[1])?'<style>'+read(h[1])+'</style>':tag;   // si falta el archivo se deja el <link>: lo avisa tests/archivos-externos.test.mjs
  });
  // el código de la interfaz (js/vistas/ y js/servicios/) va en muchos archivos que, en el orden de index.html, eran UN solo <script>: se re-incrustan
  // juntos como uno, así los tests que buscan anclas o funciones en él no dependen de en qué archivo cae cada una (si falta alguno, se deja tal cual)
  html=html.replace(/(?:<script src="js\/(?:vistas|servicios)\/[^"]+"><\/script>\n?)+/g,run=>{
    const fs_=[...run.matchAll(/src="(js\/[^"]+)"/g)].map(m=>m[1]);
    return fs_.every(exists)?'<script>'+fs_.map(read).join('')+'</script>'+(run.endsWith('\n')?'\n':''):run;
  });
  return html.replace(/<script\b([^>]*)>\s*<\/script>/g,(tag,attrs)=>{
    const s=/\s+src="(js\/[^"]+)"/.exec(attrs);
    return s&&exists(s[1])?'<script'+attrs.replace(s[0],'')+'>'+read(s[1])+'</script>':tag;
  });
}
export const PAGE=incrustar(PAGE_RAW);
// Scripts en línea de la página (con los externos de js/ ya incrustados)
export const SCRIPTS=[...PAGE.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);

/* Script de página para los tests de navegador: el acceso obligatorio (#acctmodal) se abre cuando termina de arrancar el SDK de la cuenta (red y mensajes
   entre procesos, en tiempo REAL), y con el reloj virtual ninguna espera con temporizadores lo espera de forma fiable: unos 50 ms reales pueden ser 20 s virtuales
   (y sin temporizadores el presupuesto se agota antes de que llegue). Con un fetch pendiente, en cambio, el reloj virtual avanza a ritmo real: por eso
   `await window.__acEsperar()` sondea con fetch al servidor del test (un 404 rápido) hasta que el acceso se abre. Y si se abre, un observador lo cierra (y la
   intro) en el acto, una sola vez, para que no quede la página inerte ni se pierda el foco. Vuelve también si ya estaba abierto o ya se cerró. */
export const ACCESO_JS="(()=>{const a=document.getElementById('acctmodal');if(!a||window.__acObs)return;window.__acEsperar=async()=>{for(let n=0;n<10000&&!window.__acVisto&&!a.open;n++)await fetch('/__acwait').catch(()=>{});};window.__acObs=new MutationObserver(()=>{if(a.open&&!a.hidden){window.__acVisto=true;a.hidden=true;syncModalOpen();const it=document.getElementById('intro');if(it)it.hidden=true;window.__acObs.disconnect();}});window.__acObs.observe(a,{attributes:true,attributeFilter:['open','hidden']});})();";

// Idiomas de la interfaz (además del español, que es el texto original)
export const UI_LANGS=[];   // la interfaz es solo en español

/* Test de navegador: la página se carga en Edge/Chrome sin cabeza y el flujo se sondea en tiempo virtual, así que con la máquina cargada
   (varios navegadores a la vez) una espera puede quedarse corta. Se reintenta hasta 3 veces; un fallo real falla las 3, y si pasa
   tras reintentar se avisa en la salida para que se vea cuánto se está tapando. */
export function testNav(name,opts,fn){
  if(opts&&opts.manual&&!existsSync(path.join(ROOT,'datos/privado/libros/manual-del-jugador-2024.json')))opts={...opts,skip:'falta datos/privado/libros/manual-del-jugador-2024.json (no va en git)'};
  return test(name,opts,async t=>{
    let ultimo,primero;
    for(let n=1;n<=3;n++){
      try{
        await fn(t);
        if(n>1){const m=String(primero&&primero.message).split(String.fromCharCode(10)).slice(0,6).join(' | ').slice(0,300);console.warn('⚠ INTERMITENTE: «'+name+'» pasó en el intento '+n+'. Fallo anterior: '+m);}
        return;
      }catch(e){ultimo=e;primero=primero||e;}
    }
    throw ultimo;
  });
}

/* Script de página para los tests de navegador que necesitan contenido: instala el Manual del Jugador como módulo, igual que «Añadir mi copia».
   Es el único contenido de la herramienta (no hay datos de serie); el archivo no va en git, así que esos tests se saltan si falta (opción manual:true en testNav). */
export const MANUAL_JS="importModule(await (await fetch('datos/privado/libros/manual-del-jugador-2024.json')).text(),'manual-del-jugador-2024.json','mdj');await new Promise(r=>setTimeout(r,1500));";
