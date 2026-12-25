import './ficha-libro.js';
import {esJug} from '../nucleo/jugador.js';
import {compFind} from '../compendio/bestiario.js';
import {fold,PARTY} from '../compendio/conjuros-datos.js';
import {cpName} from '../campana/campana-datos.js';
import {grpNotasJugadores} from '../campana/grupos-campana.js';
import {PJ,PJC,pjCargado,pjLoad} from './personajes-motor.js';
/* ---------- ejemplares únicos ----------
   Un objeto propio con la casilla «Ejemplar único» (uni:true) solo debería tenerlo uno. No se impide darlo otra vez: se avisa al máster de quién lo tiene ya y él decide.
   El aviso es solo del máster: un jugador no tiene por qué enterarse de lo que llevan los demás. Se busca por nombre, como todo lo que relaciona el inventario con el compendio. */
const objUnico=n=>{const x=compFind('objetos',n);return !!(x&&x.uni);};
/* Quién lo tiene: personajes de la campaña y sin campaña (también en sus monturas), las tarjetas de Jugadores y el inventario de los grupos. Nombres sin repetir */
function unicoDuenos(n){
  if(!pjCargado)pjLoad();
  const k=fold(n),r=new Set(),en=l=>(l||[]).some(i=>i&&fold(i.n||'')===k);
  for(const f of [...PJC,...PJ])if(en(f.inventario)||(f.mnt||[]).some(m=>en(m.inv)))r.add(f.nombre||T('Sin nombre'));
  for(const p of PARTY)if(en(p.inv))r.add(p.n);
  for(const x of grpNotasJugadores())if(en(x.n.campos.inventario))r.add(cpName(x.n));
  return [...r];
}
/* El aviso antes de dar q unidades, o '' si no hace falta */
function unicoAviso(n,q=1){
  if(esJug()||!objUnico(n))return '';
  const d=unicoDuenos(n),t='«'+compFind('objetos',n).n+'» '+T('es un ejemplar único');
  return d.length?t+' '+T('y ya lo tiene')+': '+d.join(', ')+'.':q>1?t+' '+T('y vas a dar más de uno')+'.':'';
}
/* Hace da() ya mismo o, si el objeto es único y alguien lo tiene, solo cuando el máster lo confirma */
function unicoDa(n,q,da){
  const a=unicoAviso(n,q);if(!a){da();return;}
  Dlg.si(a+' '+T('¿Darlo igualmente?'),{aceptar:T('Darlo igualmente')}).then(si=>{if(si)da();});
}

export {objUnico,unicoDuenos,unicoAviso,unicoDa};
