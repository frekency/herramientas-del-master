window.CuadDibujo=(()=>{
/* La cuadrícula que un mapa ya trae DIBUJADA en su imagen: encontrarla para que las casillas de la app sean esas mismas. Puro: recibe los píxeles, no toca el DOM ni el `state`.
   Lo usa la sección «Mapas» (js/mapas/gestor-mapas.js) al traer un mapa, con «Detectar la del dibujo» y al marcar un cuadro a mano.

   Cómo: 1) por cada columna (y cada fila) de píxeles, cuánto destaca como línea fina: más oscura que lo que tiene a los dos lados, o más clara. 2) con esos dos perfiles se prueban todos los
   tamaños de casilla, como un peine: gana el que cae sobre líneas a la vez a lo ancho y a lo alto. Un peine del doble también cae siempre sobre líneas, y por eso puntúa más tener más púas.
   3) se afina con el centro de cada línea. Solo vale una cuadrícula recta y de cuadros iguales: girada, en perspectiva o de hexágonos, no la encuentra (devuelve null).
   Medidas en píxeles de la imagen: {casilla, offx, offy}, las mismas de campos.cuadricula (Notas) y de MapasTacticos.normMapa */
const MIN=12,LINEAS=7;   // la casilla más pequeña que se busca y las líneas que hacen falta en cada sentido
// de los píxeles RGBA de un lienzo a su luminosidad
function gris(px,w,h){const d=new Uint8Array(w*h);for(let i=0,j=0;i<d.length;i++,j+=4)d[i]=(px[j]*77+px[j+1]*150+px[j+2]*29)>>8;return d;}
/* cuánto destaca como línea cada columna (o cada fila), entre 0 y 1,5. Cada píxel aporta poco (tope): una pared negra no pesa como una línea entera */
function perfil(d,w,h,fila,signo){
  const N=fila?h:w,M=fila?w:h,pi=fila?w:1,pj=fila?1:w,r=new Float32Array(N),s=Math.max(1,Math.floor(M/1200));
  for(let i=4;i<N-4;i++){let t=0,n=0;
    for(let j=0,k=i*pi;j<M;j+=s,k+=s*pj){const a=d[k]*signo,b=Math.min(d[k-2*pi]*signo,d[k-3*pi]*signo),c=Math.min(d[k+2*pi]*signo,d[k+3*pi]*signo),v=Math.min(b,c)-a;t+=v>14?14:v<-6?-6:v;n++;}
    r[i]=t/n;}
  const o=new Float32Array(N),v=[];   // sin lo que destaca toda la zona (una trama, un sombreado)
  for(let i=0;i<N;i++){v.length=0;for(let t=Math.max(0,i-12);t<=Math.min(N-1,i+12);t++)v.push(r[t]);v.sort((a,b)=>a-b);o[i]=Math.max(0,r[i]-v[v.length>>1]);}
  const m=Math.max(.35,Float32Array.from(o).sort()[Math.floor(N*.985)]);   // con menos de eso no hay líneas: es ruido
  return o.map(x=>Math.min(x/m,1.5));
}
// el mejor sitio para un peine de paso p: {f: dónde empieza, v: cuánto cae sobre líneas y no fuera de ellas}
function peine(r,p,media,f0=0,f1=p){
  let v=0,f=0;for(let a=f0;a<f1;a+=.5){let t=0,n=0;for(let x=a;x<r.length;x+=p){const i=Math.round(x);if(i<1||i>=r.length-1)continue;t+=r[i];n++;}if(n&&t/n>v){v=t/n;f=a;}}
  return {f,v:v-media};
}
const media=r=>{let t=0;for(let i=1;i<r.length-1;i++)t+=r[i];return t/r.length;};
const dec=v=>Math.round(v*100)/100;
/* el centro de cada línea (con decimales) y la recta que mejor pasa por todas: paso y comienzo exactos */
function afinaEje(r,p,f){
  let S=0,Sx=0,Sy=0,Sxx=0,Sxy=0;const R=Math.max(1,Math.min(3,Math.round(p*.06)));
  for(let k=0,x=f;x<r.length;k++,x=f+k*p){const c=Math.round(x);let t=0,q=0;for(let i=Math.max(0,c-R);i<=Math.min(r.length-1,c+R);i++){t+=r[i];q+=r[i]*i;}if(t<.25)continue;S+=t;Sx+=t*k;Sy+=q;Sxx+=t*k*k;Sxy+=q*k;}
  const D=S*Sxx-Sx*Sx;if(D<=1e-6)return {p,f};const b=(S*Sxy-Sx*Sy)/D;return Math.abs(b-p)<p*.03?{p:b,f:(Sy-b*Sx)/S}:{p,f};
}
function remata(P,p,fx,fy){
  const a=afinaEje(P.x,p,fx),b=afinaEje(P.y,p,fy),nx=P.x.length/a.p,ny=P.y.length/b.p,c=(a.p*nx+b.p*ny)/(nx+ny);   // cuadros iguales a lo ancho y a lo alto
  const en=(q,l)=>{const k=Math.floor(l/q.p/2);return ((q.f+k*q.p-k*c)%c+c)%c;};   // se cuadra en el centro de la imagen: el error se reparte a los dos lados
  const m=x=>{const q=dec(x);return q<2||q>c-2?0:q;};   // a ras del borde es que empieza en él
  return {casilla:dec(c),offx:m(en(a,P.x.length)),offy:m(en(b,P.y.length))};
}
const holgado=r=>r.map((v,i)=>Math.max(v,r[i-1]||0,r[i+1]||0));   // vale caer a un píxel de la línea
const perfiles=(d,w,h)=>[1,-1].map(s=>{const x=perfil(d,w,h,false,s),y=perfil(d,w,h,true,s);return {x,y,X:holgado(x),Y:holgado(y)};});   // líneas oscuras y líneas claras
/* todo lo que se ha medido, de mejor a peor: [{p, z, v, fx, fy, P}]. z ordena (cuenta las púas); v, entre 0 y 1, dice cuánto fiarse */
function candidatos(d,w,h,Q){
  const R=[],max=Math.min(400,Math.min(w,h)/LINEAS);
  for(const P of Q){const mx=media(P.X),my=media(P.Y);
    for(let p=MIN;p<=max;p+=1.6*p/Math.max(w,h)){const a=peine(P.X,p,mx),b=peine(P.Y,p,my);R.push({p,z:(a.v-mx*.6)*Math.sqrt(w/p)+(b.v-my*.6)*Math.sqrt(h/p),v:Math.min(a.v,b.v),fx:a.f,fy:b.f,P});}}
  return R.sort((a,b)=>b.z-a.z);
}
/* Un suelo de losas de media casilla con la cuadrícula dibujada encima: las juntas (oscuras) ganan con la mitad del tamaño y la cuadrícula (clara, o al revés) cae solo en una de cada dos.
   m: lo encontrado; P: el perfil contrario. Se mira justo encima de cada línea, que a los lados está el halo de una cuadrícula normal. Devuelve la del doble, o null si no pasa eso */
function doble(P,m){
  const p=2*m.casilla,en=(r,o)=>{let t=0,n=0;for(let x=o;x<r.length-1;x+=p){const i=Math.round(x);if(i<1)continue;t+=r[i];n++;}return t/n;};
  const eje=(r,o)=>{const a=en(r,o),b=en(r,o+m.casilla);return Math.max(a,b)>.4&&Math.abs(a-b)>.2?(a>b?o:o+m.casilla):null;},x=eje(P.X,m.offx),y=eje(P.Y,m.offy);
  return x==null||y==null?null:remata(P,p,x,y);
}
/* la cuadrícula del dibujo, o null si no la hay o no está clara */
function detecta(d,w,h){
  if(Math.min(w,h)<MIN*LINEAS*2)return null;
  const Q=perfiles(d,w,h),c=candidatos(d,w,h,Q)[0];if(!c||c.v<fiable(Math.min(w,h)/c.p))return null;
  const m=remata(c.P,c.p,c.fx,c.fy);return Math.min(w,h)/m.casilla>=LINEAS*2&&doble(Q.find(P=>P!==c.P),m)||m;
}
const fiable=n=>Math.max(.5,.4+.95/Math.sqrt(n));   // cuantas menos líneas, más fácil es que un dibujo cualquiera caiga sobre ellas por azar: se pide más
/* el máster ha marcado UN cuadro del dibujo, a pulso: {casilla, x, y}, con su esquina. Se encaja en las líneas que haya cerca de ahí; si no se ven, vale lo marcado */
function encaja(d,w,h,m){
  let B=null;const cerca=(r,p,mm,o)=>{const f=((o-.25*p)%p+p)%p;return peine(r,p,mm,f,f+.5*p);};
  for(const P of perfiles(d,w,h)){const mx=media(P.X),my=media(P.Y);
    for(let p=m.casilla*.88;p<=m.casilla*1.12;p+=1.2*p/Math.max(w,h)){const a=cerca(P.X,p,mx,m.x),b=cerca(P.Y,p,my,m.y),v=Math.min(a.v,b.v);if(!B||a.v+b.v>B.z)B={z:a.v+b.v,v,p,fx:a.f,fy:b.f,P};}}
  if(B&&B.v>=.25)return {...remata(B.P,B.p,B.fx,B.fy),segura:true};
  const c=dec(m.casilla);return {casilla:c,offx:dec((m.x%c+c)%c),offy:dec((m.y%c+c)%c),segura:false};
}
return {gris,detecta,encaja};
})();
