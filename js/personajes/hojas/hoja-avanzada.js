/* La hoja avanzada de un personaje: muchas páginas A4 con marco de papel rasgado, sobre pergamino a color o sobre blanco. Se carga al pedirla (pdf-personaje.js).
   Cada hoja es una sección {id, nombre, on (marcada de salida), hay(D), paginas(D,op) → [{html, cls}]}; las que no proceden (hay → false) ni se ofrecen ni salen. D: hojaDatos(f). */
import {hojaDatos} from './hoja-datos.js';
import {cierraMedidor,medidor,paginaHTML} from './hoja-paginas.js';
import {PERSONAJE} from './avanzada-personaje.js';
import {CONTENIDO,EQUIPO} from './avanzada-contenido.js';
import {CARTAS,hojasSueltas} from './avanzada-cartas.js';

const SECCIONES=[...PERSONAJE,...CONTENIDO,...CARTAS,...EQUIPO];
const BASE=new URL('../../../css/personajes/hoja-avanzada/',import.meta.url);
const FUENTES=[['HA Alegreya','alegreya','400 900','normal'],['HA Alegreya','alegreya-cursiva','400 900','italic'],['HA Charm','charm','400','normal'],['HA Germania','germania-one','400','normal']];
const pide=async(n,como)=>{const r=await fetch(new URL(n,BASE));if(!r.ok)throw new Error(n+': '+r.status);return como==='texto'?r.text():r.arrayBuffer();};
const data=(b,mime)=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return 'data:'+mime+';base64,'+btoa(s);};
/* El CSS entero, con las fuentes y las texturas dentro: así la vista previa y el PDF no dependen de ningún archivo. {fuentes, css} */
let recursos=null;
function cargaRecursos(){
  return recursos||(recursos=(async()=>{
    const [hojas,letras,papel,cuero]=await Promise.all([Promise.all(['base','personaje','contenido','cartas'].map(n=>pide(n+'.css','texto'))),Promise.all(FUENTES.map(f=>pide(f[1]+'.woff2'))),pide('papel.jpg'),pide('cuero.jpg')]);
    const fuentes=FUENTES.map((f,i)=>'@font-face{font-family:"'+f[0]+'";font-weight:'+f[2]+';font-style:'+f[3]+';src:url('+data(letras[i],'font/woff2')+') format("woff2")}').join('\n');
    if(!document.getElementById('ha-fuentes')){const s=document.createElement('style');s.id='ha-fuentes';s.textContent=fuentes;document.head.append(s);}   // en una raíz sombra los @font-face no valen: van en la página
    await Promise.all(['400 9pt','700 9pt','italic 400 9pt'].map(x=>document.fonts.load(x+' "HA Alegreya"')).concat(['HA Charm','HA Germania'].map(x=>document.fonts.load('9pt "'+x+'"'))));
    return {fuentes,css:hojas.join('\n')+'\n.ha.pergamino{--ha-papel:url('+data(papel,'image/jpeg')+');--ha-cuero:url('+data(cuero,'image/jpeg')+')}'};
  })().catch(e=>{recursos=null;throw e;}));
}
/* qué hojas tiene este personaje: [{id, nombre, on}] */
const seccionesDe=D=>SECCIONES.filter(s=>s.hay(D)).map(({id,nombre,on})=>({id,nombre,on}));
/* → {cuerpo (HTML de <div class="ha">), css, fuentes, n (páginas), secs}. op: {fondo:'pergamino'|'blanco', fuera:Set de ids que no se quieren (o de los que se quieren con «dentro»), soloPreparados} */
async function hojaAvanzada(f,op={}){
  const R=await cargaRecursos(),D=hojaDatos(f),fondo=op.fondo==='blanco'?'blanco':'pergamino',P=[],secs=seccionesDe(D);
  medidor(R.css,fondo);
  try{for(const s of SECCIONES)if(s.hay(D)&&(op.elegidas?op.elegidas.has(s.id):s.on))P.push(...await s.paginas(D,op));}finally{cierraMedidor();}
  return {cuerpo:'<div class="ha '+fondo+'">'+P.map((p,i)=>paginaHTML(p,i,D.nombre)).join('')+'</div>',css:R.css,fuentes:R.fuentes,n:P.length,secs};
}
/* Las cartas de conjuro aparte, para recortar: lo mismo que hojaAvanzada, sin marco ni pergamino en la página. op: {fondo (el de las cartas), tam:'naipe'|'grande', soloPreparados} */
async function hojaCartas(f,op={}){
  const R=await cargaRecursos(),fondo=op.fondo==='blanco'?'blanco':'pergamino';let H=[];
  medidor(R.css,fondo);try{H=hojasSueltas(hojaDatos(f),op);}finally{cierraMedidor();}
  return {cuerpo:'<div class="ha '+fondo+'">'+H.join('')+'</div>',css:R.css,fuentes:R.fuentes,n:H.length};
}
export {hojaCartas,SECCIONES,cargaRecursos,hojaAvanzada,seccionesDe};
