/* Los MOMENTOS del combate: qué merece un instante en la mesa y qué se dice de él. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Un momento es {tipo:'momento', q, n, sub, src}: q es 'jefe' (la presentación de una criatura), 'critico' o 'victoria'; n, el título; sub, la línea de debajo; src, un retrato.
   La ventana de la mesa lo enseña unos segundos por encima de lo que haya y no lo recuerda (desktop/mesa.html). Nunca lleva cifras de vida ni nada que los jugadores no vean. */
const QUE=['jefe','critico','victoria'];
/* lo que dura cada uno (ms), igual que en desktop/mesa.html */
const DURA={jefe:6000,critico:2200,victoria:5000};
const DEF={critico:true,victoria:true,herido:true};
const txt=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';

/* lo elegido por el máster: {critico, victoria, herido}, todo encendido si no se ha tocado */
function norm(p){const o=p&&typeof p==='object'?p:{};return Object.fromEntries(Object.keys(DEF).map(k=>[k,o[k]!==false]));}

/* «Strahd, señor de Barovia» → título «Strahd» y debajo «señor de Barovia»; sin coma, todo es el título */
function partes(nombre){
  const s=txt(nombre,200),i=s.indexOf(',');
  if(i<1||!s.slice(i+1).trim())return {n:s.replace(/,\s*$/,'').slice(0,80),sub:''};
  const sub=s.slice(i+1).trim();
  return {n:s.slice(0,i).trim().slice(0,80),sub:(sub[0].toUpperCase()+sub.slice(1)).slice(0,120)};
}
const jefe=(nombre,src='')=>({tipo:'momento',q:'jefe',...partes(nombre),src:typeof src==='string'?src:''});
const critico=quien=>({tipo:'momento',q:'critico',n:'¡Crítico!',sub:txt(quien,80),src:''});
const victoria=rondas=>({tipo:'momento',q:'victoria',n:'Victoria',sub:rondas>0?(rondas===1?'En una sola ronda':'En '+Math.trunc(rondas)+' rondas'):'',src:''});

/* ¿se acaba de ganar? antes y ahora son fotos del mismo combate: {id, activo, final, enemigos, enPie, aliados}
   (final: hay resumen de fin, así que lo ha terminado el máster y no un «Deshacer»; enemigos: los que hubo, caídos o huidos; enPie: los que siguen; aliados: los nuestros con vida) */
function gana(antes,ahora){
  return !!(antes&&ahora&&antes.id===ahora.id&&antes.activo&&!ahora.activo&&ahora.final&&ahora.enemigos>0&&ahora.enPie===0&&ahora.aliados>0);
}
/* malherida: a la mitad de su vida o menos, y todavía en pie. Es lo mismo que la ficha llama «Maltrecho» */
const herida=c=>!!c&&c.hp>0&&c.maxHp>0&&c.hp<=c.maxHp/2;

export {QUE,DURA,DEF,norm,partes,jefe,critico,victoria,gana,herida};
