/* Marcapáginas del compendio. Puro: sin DOM, sin almacenamiento y sin red; solo da forma, comprueba y alterna.
   Forma: {<libro>: [<slug de la entrada>, …]} (libro = la clave de LIBROS_CM: conjuros, criaturas, armas, referencia, homebrew, objetos, dotes…; slug = slugOf del
   nombre, el de la ruta #compendio/<libro>/<slug>). Solo se guarda la clave de la entrada: nada de su contenido. Tope de MAX marcapáginas por persona, en total
   (todos los libros juntos). El bloque vive en la cuenta, dentro de las preferencias (PREFS.marcasCompendio, que viajan a datos_usuario «preferencias»).
   Marcapaginas.norm(o) → objeto limpio (claves de libro y slugs válidos, sin repetidos, como mucho MAX en total; lo que sobra se descarta) ·
   tiene(m, libro, slug) · lista(m, libro) → slugs · cuantos(m, libro) · total(m) ·
   alterna(m, libro, slug) → {m, on, lleno}: m es el objeto nuevo (nunca se muta el que entra); on, si la entrada queda marcada; lleno, si se quiso marcar pero ya
   hay MAX (entonces m queda igual). Un libro o un slug que no valen no cambian nada. */
window.Marcapaginas=(()=>{
'use strict';
const MAX=200,LIBRO=/^[a-z][a-z0-9-]{0,29}$/,SLUG=/^[a-z0-9-]{1,120}$/;
const tiene_=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function norm(o){
  const r={};let n=0;
  if(!o||typeof o!=='object'||Array.isArray(o))return r;
  for(const k of Object.keys(o)){
    if(!LIBRO.test(k)||k in Object.prototype||!Array.isArray(o[k]))continue;
    const vistos=new Set(),l=[];
    for(const s of o[k]){
      if(n>=MAX)break;
      if(typeof s!=='string'||!SLUG.test(s)||vistos.has(s))continue;
      vistos.add(s);l.push(s);n++;
    }
    if(l.length)r[k]=l;
  }
  return r;
}
const lista=(m,libro)=>m&&typeof m==='object'&&tiene_(m,libro)&&Array.isArray(m[libro])?[...m[libro]]:[];
const tiene=(m,libro,slug)=>lista(m,libro).includes(slug);
const cuantos=(m,libro)=>lista(m,libro).length;
const total=m=>Object.keys(m||{}).reduce((s,k)=>s+cuantos(m,k),0);
function alterna(m,libro,slug){
  const b=norm(m);
  if(typeof libro!=='string'||typeof slug!=='string'||!LIBRO.test(libro)||libro in Object.prototype||!SLUG.test(slug))return {m:b,on:false,lleno:false};
  const l=lista(b,libro);
  if(l.includes(slug)){
    const r=l.filter(s=>s!==slug);
    if(r.length)b[libro]=r;else delete b[libro];
    return {m:b,on:false,lleno:false};
  }
  if(total(b)>=MAX)return {m:b,on:false,lleno:true};
  b[libro]=[...l,slug];
  return {m:b,on:true,lleno:false};
}
return {MAX,norm,tiene,lista,cuantos,total,alterna};
})();
