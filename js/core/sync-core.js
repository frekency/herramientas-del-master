
window.Sincro=(()=>{
/* Motor de sincronización por elemento. Puro: no toca red ni almacenamiento; decide qué subir y qué bajar.
   Local:  {items:{clave:{valor,bv,mod,dirty,del}}}     bv = versión del servidor desde la que se editó (0 = nunca subido)
   Remoto: {clave:{valor,version,actualizado,borrado}}                   version la pone el servidor, no el reloj del dispositivo
   Regla: lo que no se ha tocado en local sigue al servidor. Si se tocó en local y el servidor no se movió, se sube. Si se movieron los dos,
   gana el último que guarda: lo local se sube sobre la versión de la cuenta (salvo las claves que opts.localGana excluye, donde sigue mandando
   la cuenta: vetadas, de solo lectura para ese usuario o campaña cerrada). Lo pendiente se sube en cuanto vuelve internet.
   Excepción: un BORRADO local (del) no gana a una cuenta que se movió y sigue viva: se queda lo ajeno y el borrado se pierde (los borrados que
   genera la detección por ausencia en memoria no pueden pisar una edición hecha en otro dispositivo). El borrado sí se sube si la cuenta no se
   movió; si los dos borraron, nada. Una edición local frente a un borrado de la cuenta sigue restaurando la fila.
   opts.noEscribe(clave): claves que este usuario no puede escribir nunca (p. ej. un jugador fuera de su diario): no se suben ni siquiera sin
   conflicto; baja lo que haya en la cuenta o, si no hay nada, la edición queda solo aquí sin marcarse pendiente. */
const CLAVE=/^[a-z0-9][a-z0-9._:-]{0,79}$/,MAX_VALOR=1900000;
const vacio=()=>({items:{}});
const copia=l=>({items:Object.fromEntries(Object.entries(l.items).map(([k,v])=>[k,{...v}]))});
/* Tamaño en BYTES UTF-8 del JSON (no en caracteres): la base lo comprueba con octet_length(valor::text) (supabase/campanas.sql, personajes.sql), y un texto con
   acentos, emojis o escrituras no latinas pesa más bytes que caracteres. Además el texto de un jsonb lleva un espacio tras cada «,» y cada «:» fuera de las
   cadenas ({"a": 1, "b": [1, 2]}) y JSON.stringify no: se suma ese byte por cada uno. MAX_VALOR sigue siendo el mismo número (la base corta en 2.000.000) */
const UTF8=new TextEncoder();
const tam=v=>{try{const s=JSON.stringify(v);if(typeof s!=='string')return Infinity;
  let extra=0,en=false;   // en: dentro de una cadena (las comas y los dos puntos de ahí no cuentan)
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);
    if(en){if(c===92)i++;else if(c===34)en=false;}   // 92 = \ (salta el carácter escapado), 34 = "
    else if(c===34)en=true;else if(c===44||c===58)extra++;}   // 44 = , y 58 = :
  return UTF8.encode(s).length+extra;}catch{return Infinity;}};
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
/* → {l, subir:[{clave,valor,borrado,base}], bajados:[], borrados:[], rechazadas:[{clave,motivo}], pisadas:[clave]}
   pisadas: claves donde se subió lo local sobre una versión viva y distinta de la cuenta (conflicto real, sin fundir): para avisar «gana el último que guarda»
   rechazadas: elementos que no caben (demasiado_grande): no se suben y siguen dirty; quien llama los cuenta aparte (no son «pendientes») y avisa */
function fusionar(local,remoto,ahora,opts){
  const inc=!!(opts&&opts.incremental);   // incremental: «no viene» significa «no ha cambiado»; completa: «no viene» significa «ya no existe»
  const noEsc=opts&&typeof opts.noEscribe==='function'?opts.noEscribe:null;
  const g=copia(norm(local)),R=remoto&&typeof remoto==='object'?remoto:{};
  const r={l:g,subir:[],bajados:[],borrados:[],rechazadas:[],pisadas:[]};
  const claves=new Set([...Object.keys(g.items),...Object.keys(R).filter(k=>CLAVE.test(k))]);
  const aplicarRemoto=(k,x)=>{if(x.borrado){if(g.items[k]){delete g.items[k];r.borrados.push(k);}}
    else{g.items[k]={valor:x.valor,bv:x.version,mod:x.actualizado||0,dirty:false,del:false};r.bajados.push(k);}};
  const subir=(k,it,base)=>{if(it.del){r.subir.push({clave:k,valor:null,borrado:true,base});return;}
    if(tam(it.valor)>MAX_VALOR){r.rechazadas.push({clave:k,motivo:'demasiado_grande'});return;}
    r.subir.push({clave:k,valor:it.valor,borrado:false,base});};
  for(const k of claves){
    const L=g.items[k],X=R[k];
    if(!L){if(X)aplicarRemoto(k,X);continue;}
    if(L.dirty&&noEsc&&noEsc(k)){   // no se puede escribir aquí: nada que subir, ni siquiera sin conflicto
      if(X)aplicarRemoto(k,X);else if(L.del)delete g.items[k];else L.dirty=false;
      continue;}
    if(!X){
      if(!L.dirty){if(L.bv>0&&!inc)delete g.items[k];continue;}
      if(L.del){if(inc&&L.bv>0)subir(k,L,L.bv);else delete g.items[k];continue;}
      subir(k,L,inc&&L.bv>0?L.bv:0);continue;                               // alta nueva (o edición sobre una versión que el servidor no ha movido)
    }
    if(!L.dirty){if(L.bv!==X.version||X.borrado)aplicarRemoto(k,X);continue;}
    if(L.bv===X.version){subir(k,L,X.version);continue;}             // el servidor no se ha movido: se sube lo mío
    // se movieron los dos
    if(L.del&&!X.borrado){aplicarRemoto(k,X);continue;}              // mi borrado no pisa lo que otro dispositivo editó: sobrevive lo ajeno (si los dos borraron, sigue el caso de más abajo)
    if(!X.borrado&&!L.del&&igual(L.valor,X.valor)){L.bv=X.version;L.dirty=false;L.mod=X.actualizado||L.mod;continue;}   // los dos llegaron al mismo contenido: no hay nada que decidir
    /* opts.fundir(clave, local, remoto) → valor fundido, o undefined si esa clave no se funde (D4: los diarios «dia:»). Lo fundido baja y,
       si no es lo que ya hay en la cuenta, se sube sobre su versión (si otro se adelanta, se vuelve a leer y a fundir) */
    const fu=opts&&typeof opts.fundir==='function'&&!X.borrado&&!L.del?opts.fundir(k,L.valor,X.valor):undefined;
    if(fu!==undefined){const sube=!igual(fu,X.valor);g.items[k]={valor:fu,bv:X.version,mod:sube?ahora:(X.actualizado||0),dirty:sube,del:false};r.bajados.push(k);if(sube)subir(k,g.items[k],X.version);continue;}
    /* Los dos se movieron y los contenidos difieren: gana el último que guarda, o sea, lo local, sobre la versión actual de la cuenta (si la cuenta
       lo tenía borrado y aquí se editó, se restaura; si aquí se borró y la cuenta se editó, ya se resolvió arriba: baja lo de la cuenta). Si otro dispositivo se adelanta otra vez, el
       servidor rechaza la escritura y la pasada siguiente vuelve a leer y a decidir. opts.localGana(clave, local, remoto) → false deja mandar a la
       cuenta en esa clave (vetada, de solo lectura, campaña cerrada…); sin ese predicado, siempre gana lo local. Si los dos la borraron, nada que subir */
    const gana=opts&&typeof opts.localGana==='function'?opts.localGana:null;
    if(!(X.borrado&&L.del)&&(!gana||gana(k,L,X))){L.bv=X.version;subir(k,L,X.version);
      if(!X.borrado&&!L.del&&!r.rechazadas.some(z=>z.clave===k))r.pisadas.push(k);   // pisa una versión viva y distinta de la cuenta (no una restauración de borrado): quien llama avisa tras confirmar la subida
      continue;}
    aplicarRemoto(k,X);                                               // sigue mandando la cuenta (Supabase) en lo que localGana excluye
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
