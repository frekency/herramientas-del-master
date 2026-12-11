/* Personajes y campañas (modelo sin copia). Puro: sin DOM, sin almacenamiento y sin leer el estado de la aplicación.
   Un personaje se UNE a una campaña (o a un one-shot) sin copiarse y solo puede estar en una a la vez: la ficha lleva origen:'campana',
   campana (id local) y campanaR (uuid remoto, si la campaña lo tiene). Una ficha libre es origen:'libre'. Ver Ficha.unir / Ficha.quitar.

   Personajes.repartir(todas, campActiva) → {PJC, PJ, PJX}
     - PJC: unidas a la campaña activa (por id local o remoto); PJ: libres; PJX: unidas a otra campaña (o a una que no se sabe cuál).
     - campActiva: {l, r} o un id suelto (vale como local o remoto). Sin campaña activa, toda ficha unida va a PJX.
     - Conserva el orden de entrada y no copia las fichas.
   Personajes.desdeFormatoAntiguo(fichas, campLocalId) → fichas
     - Las fichas de la lista antigua de campaña (camp-fichas-v1, una por campaña) sin campanaR (ni el campo, o vacío: Ficha.norm lo pone a '')
       se entienden unidas a la campaña dada: origen:'campana' y campana = campLocalId. Las que tienen campanaR se dejan como están.
     - Devuelve copias superficiales; no toca la lista original. Lo que no es un objeto se descarta. */
window.Personajes=(()=>{
const txt=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const cid=c=>c&&typeof c==='object'?{l:txt(c.l,40),r:txt(c.r,60)}:{l:txt(c,40),r:txt(c,60)};
const unida=f=>f.origen==='campana';
const enCampana=(f,c)=>unida(f)&&!!((c.l&&f.campana===c.l)||(c.r&&f.campanaR===c.r));
function repartir(todas,campActiva){
  const c=cid(campActiva),PJC=[],PJ=[],PJX=[];
  for(const f of Array.isArray(todas)?todas:[]){
    if(!f||typeof f!=='object')continue;
    if(!unida(f))PJ.push(f);else if(enCampana(f,c))PJC.push(f);else PJX.push(f);
  }
  return {PJC,PJ,PJX};
}
function desdeFormatoAntiguo(fichas,campLocalId){
  const l=txt(campLocalId,40);
  return (Array.isArray(fichas)?fichas:[]).filter(f=>f&&typeof f==='object').map(f=>txt(f.campanaR,60)?f:{...f,origen:'campana',campana:l||txt(f.campana,40)});
}
return {repartir,desdeFormatoAntiguo};
})();
