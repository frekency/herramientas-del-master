
window.Niebla=(()=>{
/* Niebla de guerra de un mapa táctico. Puro: no toca el DOM ni el `state`; ninguna función cambia la niebla que recibe, todas devuelven otra.
   {on, r, c, f, v}: on, si está puesta; r, las casillas que despeja a su alrededor el personaje de un jugador al colocarse (0: no despeja solo); c y f, las columnas y filas para las que
   se guardó; v, las casillas YA DESCUBIERTAS, un bit por casilla (fila a fila) en base64: un tablero de 200 × 200 son 6,7 KB. Vive en el campo opcional `niebla` del mapa
   (js/combate/mapas-tacticos-core.js) y viaja con él, también en la partida guardada. Descubrir es para siempre: lo explorado se sigue viendo hasta que el máster lo tapa.
   Sin plano (js/combate/plano-core.js) el círculo de visión atraviesa las paredes, porque la imagen no dice dónde están; con él, `suma` descubre justo lo que ven. */
const R=4,RMAX=200;
const int=(v,a,b,d)=>{v=Math.trunc(Number(v));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const bytes=(c,f)=>Math.ceil(c*f/8);
const cod=b=>{let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s);};
let ultV=null,ultB=null;   // la última leída: se pregunta por muchas fichas seguidas de la misma niebla
function lee(n){
  if(n.v===ultV&&ultB&&ultB.length===bytes(n.c,n.f))return ultB;
  const b=new Uint8Array(bytes(n.c,n.f));
  try{const s=atob(n.v);for(let i=0;i<b.length&&i<s.length;i++)b[i]=s.charCodeAt(i);}catch{}
  ultV=n.v;ultB=b;return b;
}
const con=(n,b)=>({...n,v:cod(b)});
const nueva=(c,f,o={})=>({on:o.on!==false,r:int(o.r,0,RMAX,R),c,f,v:cod(new Uint8Array(bytes(c,f)))});
const visto=(n,x,y)=>{if(x<0||y<0||x>=n.c||y>=n.f)return false;const i=y*n.c+x;return !!(lee(n)[i>>3]&(1<<(i&7)));};
/* saneada para un tablero de c×f casillas, o null si no es una niebla. Si el tablero cambió de tamaño (otra cuadrícula), conserva lo descubierto que coincide */
function norm(n,c,f){
  if(!n||typeof n!=='object'||Array.isArray(n)||typeof n.v!=='string')return null;
  const c0=int(n.c,1,200,c),f0=int(n.f,1,200,f),b={on:n.on!==false,r:int(n.r,0,RMAX,R),c:c0,f:f0,v:/^[A-Za-z0-9+/]*={0,2}$/.test(n.v)?n.v:''};
  if(c0===c&&f0===f)return b.v.length===Math.ceil(bytes(c,f)/3)*4?b:con(b,lee(b));
  return cambia(nueva(c,f,b),0,0,Math.min(c,c0)-1,Math.min(f,f0)-1,true,(x,y)=>visto(b,x,y));
}
// destapa (on) o tapa las casillas del rectángulo x0..x1, y0..y1 (las dos esquinas incluidas) que cumplan `si`
function cambia(n,x0,y0,x1,y1,on,si){
  const b=lee(n).slice(),X0=Math.max(0,Math.min(x0,x1)),X1=Math.min(n.c-1,Math.max(x0,x1)),Y0=Math.max(0,Math.min(y0,y1)),Y1=Math.min(n.f-1,Math.max(y0,y1));
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){if(si&&!si(x,y))continue;const i=y*n.c+x;if(on)b[i>>3]|=1<<(i&7);else b[i>>3]&=~(1<<(i&7));}
  return con(n,b);
}
const rect=(n,x0,y0,x1,y1,on=true)=>cambia(n,x0,y0,x1,y1,on);
const todo=(n,on)=>cambia(n,0,0,n.c-1,n.f-1,on);
// lo que ve una huella de tam×tam con la esquina en (x, y): las casillas a r o menos de ella
function circulo(n,x,y,tam=1,r=n.r){
  const d=(v,a)=>Math.max(a-v,0,v-(a+tam-1));
  return cambia(n,x-r,y-r,x+tam-1+r,y+tam-1+r,true,(i,j)=>Math.hypot(d(i,x),d(j,y))<=r+.3);
}
// descubre las casillas marcadas en `v` (una por casilla, 0 o 1)
const suma=(n,v)=>cambia(n,0,0,n.c-1,n.f-1,true,(x,y)=>v[y*n.c+x]);
// ¿la huella está tapada entera? (con una casilla a la vista ya se ve). Sin niebla puesta, nunca
function tapada(n,x,y,tam=1){
  if(!n||!n.on)return false;
  for(let j=0;j<tam;j++)for(let i=0;i<tam;i++)if(visto(n,x+i,y+j))return false;
  return true;
}
const descubiertas=n=>{let k=0;for(let y=0;y<n.f;y++)for(let x=0;x<n.c;x++)if(visto(n,x,y))k++;return k;};
return {R,RMAX,nueva,norm,visto,rect,todo,circulo,suma,tapada,descubiertas};
})();
