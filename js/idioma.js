
/* ---------- idioma ----------
   La página se escribe en español. En inglés, un observador traduce al vuelo los textos de la interfaz (nodos de texto
   completos y los atributos placeholder, title y aria-label) con este diccionario; los datos (criaturas, conjuros,
   compendio) vienen de los módulos. # = cualquier número. */
const LANGS={es:'Español'};   // la app es solo en español (se quitaron los demás idiomas)
let LANG='es';try{const l=JSON.parse(Store.get('combat-prefs-v1')||'{}').lang;if(l in LANGS)LANG=l;}catch(e){}
document.documentElement.lang=LANG;
let I18N={},I18N_RX=[];
const I18N_AFX=/^([\s\p{Extended_Pictographic}\uFE0F\u200D←→▶◀✕›‹·•↗+−–-]*)(.*?)([\s→▶↗…:·×]*)$/su;
function T1(t){
  if(t in I18N)return I18N[t];
  if(/\d/.test(t))for(const[rx,v]of I18N_RX){const m=t.match(rx);if(m){const c=m.slice(1),n=(v.match(/#/g)||[]).length;let i=c.length-n;return v.replace(/#/g,()=>c[i++]);}}
  return null;
}
function T(s){
  if(LANG==='es'||!s)return s;
  const t=String(s).trim();if(!t||!/[a-zñáéíóúü]/i.test(t))return s;
  let r=T1(t);
  if(r==null){const m=t.match(I18N_AFX);if(m&&(m[1]||m[3])&&m[2]){const x=T1(m[2]);if(x!=null)r=m[1]+x+m[3];}}
  if(r==null)return s;
  const a=String(s).match(/^\s*/)[0],b=String(s).match(/\s*$/)[0];return a+r+b;
}
const I18N_SKIP='script,style,textarea,code,pre,.u,.noi18n,.changelog';
const I18N_ATTR=['placeholder','title','aria-label'];
function i18nEl(el){for(const a of I18N_ATTR){const v=el.getAttribute(a);if(v){const t=T(v);if(t!==v)el.setAttribute(a,t);}}}
function i18nIn(root){
  if(LANG==='es')return;
  const base=root.nodeType===3?root.parentElement:root;
  if(!base||(root.nodeType===3?base:base.parentElement)?.closest?.(I18N_SKIP))return;
  if(root.nodeType===3){const t=T(root.data);if(t!==root.data)root.data=t;return;}
  i18nEl(root);if(root.matches(I18N_SKIP))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>{if(n.nodeType===1&&n.matches(I18N_SKIP)){i18nEl(n);return NodeFilter.FILTER_REJECT;}return NodeFilter.FILTER_ACCEPT;}});
  for(let n;(n=w.nextNode());){if(n.nodeType===1)i18nEl(n);else{const t=T(n.data);if(t!==n.data)n.data=t;}}
}
function i18nStart(dict){
  I18N=dict;
  I18N_RX=Object.keys(dict).filter(k=>k.includes('#')).map(k=>[new RegExp('^'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/#/g,'(\\d+)')+'$'),dict[k]]);
  document.title=document.title.replace('Herramientas del Máster',T('Herramientas del Máster'));
  new MutationObserver(ms=>{for(const m of ms){
    if(m.type==='childList'){for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)i18nIn(n);}
    else if(m.type==='characterData')i18nIn(m.target);
    else if(m.target.parentElement&&!m.target.parentElement.closest(I18N_SKIP))i18nEl(m.target);
  }}).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:I18N_ATTR});
  i18nIn(document.body);
}
// El diccionario se pide de forma síncrona: es un archivo pequeño y así todo el código puede usar T() desde el arranque.
// El historial de cambios de cada idioma va aparte, en i18n/changelog.<idioma>.html.
function loadDone(sigueMapa){const el=document.getElementById('loading');if(!el)return;el.classList.add('out');if(!sigueMapa)document.documentElement.classList.remove('cargando');setTimeout(()=>el.remove(),260);}
const whenReady=f=>document.readyState==='loading'?addEventListener('DOMContentLoaded',f):f();
/* En la web con sesión guardada, la pantalla de carga se mantiene hasta que acaba el arranque (acSignedIn: sesión, datos de la cuenta y campaña abierta),
   que puede acabar en una recarga: así se ve una sola carga continua y no tres «minicargas» seguidas. Si algo se cuelga, a los 15 s se quita igual. */
const loadHold=()=>{try{return document.documentElement.classList.contains('gate-web')||!!(WEB_NUBE&&SB_STORED());}catch{return false;}};   // con el acceso obligatorio (html.gate-web, que pone sbInit) la carga sigue hasta saber si hay sesión: entonces entra la app o sale la intro del acceso, siempre sobre el mapa
whenReady(()=>requestAnimationFrame(()=>{if(loadHold())setTimeout(loadDone,15000);else loadDone();}));
// Idioma de los datos (la herramienta es solo en español)
const DATA_LANG='es';
