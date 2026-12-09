
window.Sincro=(()=>{
/* Motor de sincronización por elemento. Puro: no toca red ni almacenamiento; decide qué subir y qué bajar.
   Local:  {items:{clave:{valor,bv,mod,dirty,del}}}     bv = versión del servidor desde la que se editó (0 = nunca subido)
   Remoto: {clave:{valor,version,actualizado,borrado}}                   version la pone el servidor, no el reloj del dispositivo
   Regla: lo que no se ha tocado en local sigue al servidor. Si se tocó en local y el servidor no se movió, se sube. Si ambos se movieron
   se movieron los dos, manda siempre la cuenta (Supabase). Lo editado sin conexión se sube en cuanto vuelve internet (si la cuenta no se movió). */
const CLAVE=/^[a-z0-9][a-z0-9._:-]{0,79}$/,MAX_VALOR=1900000;
const vacio=()=>({items:{}});
const copia=l=>({items:Object.fromEntries(Object.entries(l.items).map(([k,v])=>[k,{...v}]))});
const tam=v=>{try{return JSON.stringify(v).length;}catch{return Infinity;}};
const ord=v=>Array.isArray(v)?v.map(ord):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ord(v[k])])):v;
const igual=(a,b)=>{try{return JSON.stringify(ord(a))===JSON.stringify(ord(b));}catch{return false;}};   // mismo contenido, da igual el orden de las claves
function norm(l){
  const o=vacio();if(!l||typeof l!=='object')return o;
  for(const [k,v] of Object.entries(l.items||{})){if(!CLAVE.test(k)||!v||typeof v!=='object')continue;
    o.items[k]={valor:v.valor,bv:Math.max(0,Math.trunc(+v.bv)||0),mod:Math.max(0,+v.mod||0),dirty:!!v.dirty,del:!!v.del};}
  return o;
}
function editar(l,clave,valor,ahora){
  if(!CLAVE.test(clave))return {ok:false,error:'clave_invalida'};
  if(tam(valor)>MAX_VALOR)return {ok:false,error:'demasiado_grande'};
  const g=copia(l),p=g.items[clave];
  g.items[clave]={valor,bv:p?p.bv:0,mod:ahora,dirty:true,del:false};return {ok:true,l:g};
}
function borrar(l,clave,ahora){
  const g=copia(l),p=g.items[clave];if(!p)return {ok:true,l:g};
  if(p.bv===0)delete g.items[clave];                       // nunca llegó al servidor: basta con olvidarlo
  else g.items[clave]={...p,del:true,dirty:true,mod:ahora};
  return {ok:true,l:g};
}
const vivos=l=>Object.fromEntries(Object.entries(l.items).filter(([,v])=>!v.del).map(([k,v])=>[k,v.valor]));
/* → {l, subir:[{clave,valor,borrado,base}], bajados:[], borrados:[], rechazadas:[]} */
function fusionar(local,remoto,ahora,opts){
  const inc=!!(opts&&opts.incremental);   // incremental: «no viene» significa «no ha cambiado»; completa: «no viene» significa «ya no existe»
  const g=copia(norm(local)),R=remoto&&typeof remoto==='object'?remoto:{};
  const r={l:g,subir:[],bajados:[],borrados:[],rechazadas:[]};
  const claves=new Set([...Object.keys(g.items),...Object.keys(R).filter(k=>CLAVE.test(k))]);
  const aplicarRemoto=(k,x)=>{if(x.borrado){if(g.items[k]){delete g.items[k];r.borrados.push(k);}}
    else{g.items[k]={valor:x.valor,bv:x.version,mod:x.actualizado||0,dirty:false,del:false};r.bajados.push(k);}};
  const subir=(k,it,base)=>{if(it.del){r.subir.push({clave:k,valor:null,borrado:true,base});return;}
    if(tam(it.valor)>MAX_VALOR){r.rechazadas.push({clave:k,motivo:'demasiado_grande'});return;}
    r.subir.push({clave:k,valor:it.valor,borrado:false,base});};
  for(const k of claves){
    const L=g.items[k],X=R[k];
    if(!L){if(X)aplicarRemoto(k,X);continue;}
    if(!X){
      if(!L.dirty){if(L.bv>0&&!inc)delete g.items[k];continue;}
      if(L.del){if(inc&&L.bv>0)subir(k,L,L.bv);else delete g.items[k];continue;}
      subir(k,L,inc&&L.bv>0?L.bv:0);continue;                               // alta nueva (o edición sobre una versión que el servidor no ha movido)
    }
    if(!L.dirty){if(L.bv!==X.version||X.borrado)aplicarRemoto(k,X);continue;}
    if(L.bv===X.version){subir(k,L,X.version);continue;}             // el servidor no se ha movido: se sube lo mío
    // se movieron los dos
    if(!X.borrado&&!L.del&&igual(L.valor,X.valor)){L.bv=X.version;L.dirty=false;L.mod=X.actualizado||L.mod;continue;}   // los dos llegaron al mismo contenido: no hay nada que decidir
    /* opts.fundir(clave, local, remoto) → valor fundido, o undefined si esa clave no se funde (D4: los diarios «dia:»). Lo fundido baja y,
       si no es lo que ya hay en la cuenta, se sube sobre su versión (si otro se adelanta, se vuelve a leer y a fundir) */
    const fu=opts&&typeof opts.fundir==='function'&&!X.borrado&&!L.del?opts.fundir(k,L.valor,X.valor):undefined;
    if(fu!==undefined){const sube=!igual(fu,X.valor);g.items[k]={valor:fu,bv:X.version,mod:sube?ahora:(X.actualizado||0),dirty:sube,del:false};r.bajados.push(k);if(sube)subir(k,g.items[k],X.version);continue;}
    aplicarRemoto(k,X);                                               // manda la cuenta (Supabase)
  }
  return r;
}
/* el servidor aceptó la subida: res = {clave, version} */
function confirmar(l,res){
  const g=copia(l),p=g.items[res.clave];if(!p)return g;
  if(p.del)delete g.items[res.clave];else g.items[res.clave]={...p,bv:res.version,dirty:false};
  return g;
}
const pendientes=l=>Object.values(l.items).filter(v=>v.dirty).length;
return {CLAVE,MAX_VALOR,vacio,norm,editar,borrar,vivos,fusionar,confirmar,pendientes,igual};
})();
