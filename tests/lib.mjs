// Utilidades comunes de los tests: rutas, lectura de archivos y scripts de la página.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {test} from 'node:test';

export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const read=f=>readFileSync(path.join(ROOT,f),'utf8');
export const json=f=>JSON.parse(read(f));
export const exists=f=>existsSync(path.join(ROOT,f));
// index.html tal cual está en disco: con sus <link rel="stylesheet" href="css/…">, sus <script src="js/…"> clásicos y el módulo js/entrada.js.
export const PAGE_RAW=read('index.html');
/* index.html entra por js/entrada.js (único <script type="module">), que en la web baja la cuenta y después carga idioma.js (clásico) y js/main.js con
   import() dinámico. Por http (los tests, sin cuenta) la entrada solo hace eso. incrustar() la sustituye por lo mismo en etiquetas: así PAGE y PAGE_NAV
   quedan como antes y el tail de paginaTest (otro módulo) corre DESPUÉS de la interfaz, cosa que un import() dinámico no garantiza. Quien cargue
   PAGE_RAW tal cual puede esperar a la interfaz con «await window.__ENTRADA.lista». */
export const ENTRADA_TAG='<script type="module" src="js/entrada.js"></script>';
export const ENTRADA_EQUIV='<script src="js/idioma.js"></script>\n<script type="module" src="js/main.js"></script>';
/* Grafo estático de un módulo ES de js/ (ruta desde la raíz): sus «import … from '…'» e «import '…'» (relativos), recursivo, sin el propio módulo.
   Orden: el de los import de cada archivo, sin repetir y cada uno en su ÚLTIMA aparición (js/main.js empieza por el último de la «cadena» de
   evaluación y luego los lista todos en el orden de siempre; ver su cabecera); lo que importa un módulo va detrás de los que ya estaban. */
export function grafoModulos(f){
  const imps=g=>{const l=[...read(g).matchAll(/^\s*import\s+(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/gm)].map(m=>path.posix.normalize(path.posix.join(path.posix.dirname(g),m[1])));return l.filter((x,i)=>l.lastIndexOf(x)===i);};
  const out=[];
  for(let cola=[f];cola.length;){const g=cola.shift();for(const x of imps(g))if(x!==f&&!out.includes(x)){out.push(x);cola.push(x);}}
  return out;
}
/* ¿Es un módulo de la interfaz (los de las zonas js/<zona>/)? No lo son las plantillas de HTML (js/plantillas/ y js/<zona>/plantilla-*.js) ni solo-app. */
export const esModuloUI=f=>/^js\/[a-z-]+\//.test(f)&&!/^js\/(plantillas|solo-app)\//.test(f)&&!/\/plantilla[-.][^/]*$/.test(f);
// Código de la interfaz (los 77 módulos de las zonas js/<zona>/) concatenado tal cual, en el orden de js/main.js: para los tests de texto
export const UI_MODULOS=grafoModulos('js/main.js').filter(esModuloUI);
export const UI_TEXTO=UI_MODULOS.map(read).join('');
/* La página «re-incrustada»: cada <link rel="stylesheet" href="css/…"> pasa a <style>CONTENIDO</style> y cada <script … src="js/…"></script> clásico
   a <script …>CONTENIDO</script> (sin el src, conservando el resto de atributos, p. ej. el id). Así los tests que buscan en el CSS o en
   los bloques de script siguen viendo todo el código de la página, esté en index.html o en archivos aparte.
   Los módulos (<script type="module" src="js/main.js">) NO se incrustan: llevan import/export y en línea no valen. Con conModulos (solo para
   buscar texto, PAGE) la etiqueta se cambia por UN <script> con UI_TEXTO, como era antes la interfaz; sin él (PAGE_NAV) se deja tal cual. */
/* Plantillas de js/plantillas/ (el HTML de las vistas, el combate y las ventanas, que index.html ya no lleva): el texto de cada una. */
/* ruta de una plantilla: la que importa js/plantillas/inyectar.js (la del combate vive en js/combate/, con su zona) */
export const rutaPlantilla=n=>{const inj=read('js/plantillas/inyectar.js'),v=new RegExp("'"+n+"':(\\w+)").exec(inj);if(!v)throw new Error('plantilla sin registrar en inyectar.js: '+n);const i=new RegExp('import '+v[1]+" from '([^']+)'").exec(inj);return path.posix.normalize(path.posix.join('js/plantillas',i[1]));};
export const plantilla=n=>{const t=read(rutaPlantilla(n)),i=t.indexOf('export default String.raw`'),j=t.lastIndexOf('`;');if(i<0||j<i)throw new Error('plantilla mal formada: '+n);return t.slice(i+'export default String.raw`'.length,j);};
/* El HTML de index.html con las plantillas puestas en su sitio (como queda en la página ya arrancada). */
export const conPlantillas=html=>html.replace(/(<(section|main|dialog)\b[^>]*\bdata-plantilla="([^"]+)"[^>]*>)(<\/\2>)/g,(m,abre,tag,n,cierra)=>abre+plantilla(n)+cierra);
export const INDEX_COMPLETO=conPlantillas(PAGE_RAW);
export function incrustar(html,{conModulos=true}={}){
  if(conModulos)html=conPlantillas(html);   // solo para buscar texto (PAGE); PAGE_NAV las deja vacías y las rellena js/plantillas/inyectar.js, como en la app
  html=html.replace(ENTRADA_TAG,()=>ENTRADA_EQUIV);   // la entrada, como lo que hace por http (ver ENTRADA_TAG)
  // el contenido se pasa por función: así un «$&» o «$1» del código no se interpreta como patrón de reemplazo
  html=html.replace(/<link\b[^>]*>/g,tag=>{
    const h=/\bhref="(css\/[^"]+)"/.exec(tag);
    return h&&/\brel="stylesheet"/.test(tag)&&exists(h[1])?'<style>'+read(h[1])+'</style>':tag;   // si falta el archivo se deja el <link>: lo avisa tests/archivos-externos.test.mjs
  });
  // el código de la interfaz va en muchos módulos que, en el orden de main.js, eran UN solo <script>: para buscar texto se re-incrustan juntos como
  // uno, así los tests que buscan anclas o funciones en él no dependen de en qué archivo cae cada una (NO es ejecutable: lleva import/export)
  if(conModulos)html=html.replace(/<script type="module" src="js\/main\.js"><\/script>/,()=>'<script>'+UI_TEXTO+'</script>');
  return html.replace(/<script\b([^>]*)>\s*<\/script>/g,(tag,attrs)=>{
    const s=/\s+src="(js\/[^"]+)"/.exec(attrs);
    return s&&!/\btype="module"/.test(attrs)&&exists(s[1])?'<script'+attrs.replace(s[0],'')+'>'+read(s[1])+'</script>':tag;
  });
}
// PAGE: para los tests de TEXTO (regex/indexOf sobre el CSS y el código); su <script> de la interfaz no se puede ejecutar.
export const PAGE=incrustar(PAGE_RAW);
// PAGE_NAV: para los tests de NAVEGADOR: CSS y scripts clásicos incrustados, la interfaz como módulo (js/main.js, que el servidor del test debe servir).
export const PAGE_NAV=incrustar(PAGE_RAW,{conModulos:false});
/* Servidor de los tests de navegador: tipo MIME por extensión (mime(ruta)). Los módulos ES (js/main.js y todo lo que importa) solo se cargan si
   llegan con un tipo de JavaScript: con application/octet-stream el navegador los rechaza y la interfaz no arranca. */
export const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
export const mime=f=>MIME[path.extname(f).toLowerCase()]||'application/octet-stream';
/* Página de un test de navegador: paginaTest(head,tail[,pagina]) = EXPONER + head + PAGE_NAV + tail (con el tail como módulo). Por qué así:
   - La interfaz son módulos ES (<script type="module" src="js/main.js">), que se ejecutan DIFERIDOS: al acabar de leer la página y en orden de documento
     entre módulos. Un <script> clásico al final (como eran los tail) correría ANTES que la interfaz, sin sus funciones ni su estado; por eso el tail se
     convierte en <script type="module">: va detrás de main.js y corre con todo ya evaluado. Es estricto y de ámbito propio (lo que tenga que leer otro
     script, en window) y admite await de nivel superior.
   - Los nombres de los módulos no son globales: con window.__HDM_EXPONER=true puesto ANTES de cargar (EXPONER), js/exponer-tests.js los expone en window
     con acceso vivo, así el tail sigue usando render(), state, PJC… por su nombre. Solo las «let» con _set_NOMBRE se pueden asignar desde fuera; asignar
     a una función (toast=…) no la cambia dentro de los módulos (y en un módulo estricto lanza error): se observa su efecto en el DOM o en Store.
   - El head sigue siendo clásico y corre antes que la página (localStorage, sustitutos de fetch, recogida de errores). ACCESO_JS y MANUAL_JS se pegan
     dentro del tail y valen igual en un módulo. */
/* Dentro de un marco (iframe) se quita navigator.locks ANTES de que cargue el SDK de la cuenta: con el cerrojo del navegador, supabase-js tarda ~14 s reales
   en terminar su arranque (el acceso obligatorio tarda ese tiempo en abrirse; en una ventana normal, 0,3 s), y los marcos de los tests (320/390 px y demás)
   se rendían antes («el marco de 390 px no terminó») según el ritmo de la máquina. Sin cerrojo usa el suyo en memoria y arranca en el acto. */
export const EXPONER="<script>window.__HDM_EXPONER=true;if(self!==top)try{Object.defineProperty(navigator,'locks',{value:undefined});}catch(e){}</script>";
export const aModulo=tail=>tail.replace(/<script>/g,'<script type="module">');
export const paginaTest=(head='',tail='',pagina=PAGE_NAV)=>EXPONER+head+pagina+aModulo(tail);
// Scripts en línea de la página (con los externos de js/ ya incrustados)
export const SCRIPTS=[...PAGE.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);

/* Script de página para los tests de navegador: el acceso obligatorio (#acctmodal) se abre cuando termina de arrancar el SDK de la cuenta (red y mensajes
   entre procesos, en tiempo REAL), y con el reloj virtual ninguna espera con temporizadores lo espera de forma fiable: unos 50 ms reales pueden ser 20 s virtuales
   (y sin temporizadores el presupuesto se agota antes de que llegue). Con un fetch pendiente, en cambio, el reloj virtual avanza a ritmo real: por eso
   `await window.__acEsperar()` sondea con fetch al servidor del test (un 404 rápido) hasta que el acceso se abre. Y si se abre, un observador lo cierra (y la
   intro) en el acto, una sola vez, para que no quede la página inerte ni se pierda el foco. Vuelve también si ya estaba abierto o ya se cerró. */
export const ACCESO_JS="(()=>{const a=document.getElementById('acctmodal');if(!a||window.__acObs)return;window.__acEsperar=async()=>{for(let n=0;n<10000&&!window.__acVisto&&!a.open;n++)await fetch('/__acwait').catch(()=>{});document.documentElement.classList.remove('cargando');};window.__acObs=new MutationObserver(()=>{if(a.open&&!a.hidden){window.__acVisto=true;a.hidden=true;document.documentElement.classList.remove('cargando');syncModalOpen();const it=document.getElementById('intro');if(it)it.hidden=true;window.__acObs.disconnect();}});window.__acObs.observe(a,{attributes:true,attributeFilter:['open','hidden']});})();";

// Idiomas de la interfaz (además del español, que es el texto original)
export const UI_LANGS=[];   // la interfaz es solo en español

/* Test de navegador: la página se carga en Edge/Chrome sin cabeza y el flujo se sondea en tiempo virtual, así que con la máquina cargada
   (varios navegadores a la vez) una espera puede quedarse corta. Se reintenta hasta 2 veces; un fallo real falla las 2, y si pasa
   tras reintentar se avisa en la salida para que se vea cuánto se está tapando. */
export function testNav(name,opts,fn){
  if(opts&&opts.manual&&!existsSync(path.join(ROOT,'datos/privado/libros/manual-del-jugador-2024.json')))opts={...opts,skip:'falta datos/privado/libros/manual-del-jugador-2024.json (no va en git)'};
  return test(name,opts,async t=>{
    let ultimo,primero;
    for(let n=1;n<=((opts&&opts.intentos)||2);n++){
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
