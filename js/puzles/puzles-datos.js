/* Los puzles guardados del máster: en las preferencias de su cuenta (PREFS.puzles), así sirven para todas sus campañas y no hace falta ninguna tabla nueva.
   Es una hoja (no importa nada): la usan la mesa (js/mesa/mesa-estudio.js), que se evalúa antes, y el libro (js/puzles/puzles.js), que la conecta a las preferencias con pzConecta.
   Cada cambio avisa con el suceso «hdm-puzle» ({id, paso}; paso, si se ha jugado: lo que da Puzles.paso, 'toque', 'fallo', 'fin' o 'listo'). */
const MAX_PUZLES=40;
let A=null,crudo=null,cache=[],tg=0;
/* a: {lee() → PREFS.puzles, pon(valor), guarda()} */
function pzConecta(a){A=a;crudo=null;avisa({});}
const avisa=detail=>document.dispatchEvent(new CustomEvent('hdm-puzle',{detail}));
function pzLista(){
  const s=A&&A.lee();if(!s)return crudo===null?cache:(crudo=null,cache=[]);   // sin conectar, o preferencias sin puzles
  if(s!==crudo){crudo=s;const v=new Set();cache=(s.v===1&&Array.isArray(s.l)?s.l:[]).map(window.Puzles.norm).filter(p=>p&&!v.has(p.id)&&v.add(p.id)).slice(0,MAX_PUZLES);}
  return cache;
}
const pzDe=id=>id?pzLista().find(p=>p.id===id)||null:null;
const pzNombre=p=>window.Puzles.titulo(p);
function pon(l,detail,ms){
  if(!A)return false;
  cache=l;crudo={v:1,l};A.pon(crudo);clearTimeout(tg);tg=setTimeout(pzGuardaYa,ms);avisa(detail);return true;
}
function pzGuardaYa(){if(!tg)return;clearTimeout(tg);tg=0;if(A)A.guarda();}
/* guarda un puzle, nuevo (el primero de la lista) o cambiado */
function pzPon(p,detail){
  const l=pzLista(),i=l.findIndex(x=>x.id===p.id);if(i<0&&l.length>=MAX_PUZLES)return false;
  return pon(i<0?[p,...l]:l.map(x=>x.id===p.id?p:x),{id:p.id,...detail},600);
}
const pzQuita=id=>pon(pzLista().filter(p=>p.id!==id),{id},600);
/* tocar una zona del tablero, venga de donde venga: el libro, una ventana de mesa o un dispositivo. false si no hace nada */
function pzToca(id,z){const p=pzDe(id),n=p&&window.Puzles.toca(p,z);return !!n&&pon(pzLista().map(x=>x.id===id?n:x),{id,paso:window.Puzles.paso(p,n)},1500);}
if(typeof addEventListener==='function')addEventListener('pagehide',pzGuardaYa);
export {MAX_PUZLES,pzConecta,pzDe,pzGuardaYa,pzLista,pzNombre,pzPon,pzQuita,pzToca};
