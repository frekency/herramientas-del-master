window.GenMapas=(()=>{
/* Generador de mapas procedurales: núcleo puro (sin DOM, sin Math.random ni la hora; misma semilla y parámetros → mismo mapa).
   Todo en METROS. Solo casillas CUADRADAS. Se reparte en cuatro scripts clásicos que se cargan en este orden:
     generador-mapas-core.js           este: azar determinista, geometría, casillas tácticas y la API
     generador-mapas-mazmorra-core.js  GenMapas.tipos.mazmorra (estilo 'construida' y 'cueva')
     generador-mapas-exterior-core.js  GenMapas.tipos.asentamiento (aldea, pueblo, ciudad) y GenMapas.tipos.campamento
     generador-mapas-render-core.js    añade svg, rosa, lienzo y COLORES

   API
   GenMapas.TIPOS                       ['mazmorra','asentamiento','campamento']
   GenMapas.CASILLAS_M                  [1.5, 3, 6]: lados de casilla táctica que se pueden elegir (1,5 m por defecto)
   GenMapas.CASILLA_TRAZADO             1.5: los tamaños de los parámetros (ancho, alto) van en casillas del TRAZADO, siempre de 1,5 m
                                        (no en las de la rejilla táctica): ancho 48 = 72 m.
   GenMapas.parametros(tipo, parcial)   → parámetros completos y acotados de ese tipo (los que faltan, por defecto). En el asentamiento los
                                        valores por defecto dependen de la escala: parametros('asentamiento', {escala:'ciudad'}).
     mazmorra     {ancho, alto, salas, tamMin, tamMax, bucles, puertas, secretas, columnas, estilo:'construida'|'cueva'}
     asentamiento {escala:'aldea'|'pueblo'|'ciudad', trama:'organica'|'cuadricula', edificios, densidad, plaza, muralla, rio, camino, ancho, alto}
     campamento   {terreno:'auto'|'llano'|'elevado', alrededor:'auto'|'bosque'|'parcial'|'despejado', rio:'auto'|'si'|'no',
                   tiendas (0 = auto, 1-8), ancho, alto (impares: la hoguera queda en la casilla central)}
   GenMapas.generar(tipo, parametros, semilla) → modelo (JSON puro: se puede guardar y volver a dibujar). modelo.tipo, modelo.semilla,
                                        modelo.params (ya resueltos). Ver cada generador para el resto de campos.
   GenMapas.metros(modelo)              → {ancho, alto}: el tamaño del mapa en metros (sin la franja del pie)
   GenMapas.rejilla(modelo, casilla_m)  → casillas cuadradas clasificadas:
       {casilla_m, ancho, alto (m), origen:{x,y} (centro de la casilla q=0,r=0), x0, y0 (esquina superior izquierda de la primera casilla;
        ≤ 0: en el campamento con casillas de 3 o 6 m la primera fila y columna asoman fuera del mapa), cols, filas,
        celdas:[{q, r, col, fila, x, y, t}] (x, y: centro en metros; col, fila desde 0; t: qué hay en el centro), central (la casilla que
        contiene el centro del mapa: en el campamento, la hoguera), cuenta:{tipo:n}, poligono(c), celdaEn(x,y)}
       Sale una casilla por cada cuadrado que pisa el mapa. Mazmorra y asentamiento alinean la rejilla con la esquina (0,0); el
       campamento, con su centro.
   GenMapas.medidas(modelo, opciones)   → lo que hace falta para guardar el dibujo como imagen con cuadrícula (mismas opciones que svg):
       {anchoM, altoM, casilla_m, cols, filas, pxPorM, anchoPx, altoPx (todo el SVG), mapaPx (alto del mapa sin la franja),
        cuadricula:{w, h, casilla, offx, offy} (en píxeles, como la cuadrícula de un lugar o el mapa propio del combate; vale tal cual
        con pie:false, que deja la imagen sin franja)}
   GenMapas.svg(modelo, opciones)       → cadena '<svg …>'. viewBox en metros. opciones:
       estilo    el tema: 'esquematico' (Pergamino, por defecto) | 'tinta' (Clásico) | 'ilustrado' (Moderno) | 'pintado' (Pintado, con `fondo`)
       fondo     solo con 'pintado': la dirección de su imagen, que hace js/mapas/generador-mapas-pintado.js. Sin ella, sale el Moderno
       rejilla   true: dibuja las casillas de casilla_m (o pasa el resultado de GenMapas.rejilla); falso u omitido: sin rejilla
       casilla_m 1.5 | 3 | 6 (por defecto 1.5)
       colorear  true: tiñe cada casilla con el color de su tipo (GenMapas.COLORES), para revisar la clasificación
       rosa      false: sin rosa de los vientos (por defecto, con ella en la franja del pie)
       pie       false: sin la franja de papel del pie (ni pie, ni barra de escala, ni rosa): el SVG es justo el mapa
       anchoPx   ancho del SVG en píxeles (por defecto 1200) · casillaPx: en su lugar, píxeles por casilla (anchoPx = casillaPx·anchoM/casilla_m)
       prefijo   prefijo de los id internos del SVG (por defecto 'mp'): cámbialo si hay varios SVG en la misma página
   GenMapas.rosa(cx, cy, r, {estilo, intermedias, clase}) → '<g …>' rosa de los vientos suelta (norte arriba)
   GenMapas.lienzo(modelo, opciones)    → {ancho, alto, mapa, franja} en metros (alto: mapa + franja del pie)
   GenMapas.COLORES                     color de cada tipo de casilla (leyenda)
   Las piezas internas (azar, geo) también se exponen para los generadores. */
const CASILLA_TRAZADO=1.5,CASILLAS_M=[1.5,3,6],TIPOS=['mazmorra','asentamiento','campamento'];
const tipos={};

/* ---------- azar determinista. semillaNum(s): texto o número → entero de 32 bits (FNV-1a sobre el texto).
   crear(s) → generador: sig() en [0,1), ent(a,b) entero en [a,b], rango(a,b) real, prob(p), elige(lista), mezcla(lista) (copia barajada),
   normal() (aprox. con suma de tres, en [-1,1]), hijo(etiqueta) (otro generador independiente: añadir un detalle no cambia lo demás) */
const fnv=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.codePointAt(0),16777619);return h>>>0;};
const semillaNum=s=>(typeof s==='number'&&Number.isFinite(s))?(s>>>0):fnv(s==null?'':s);
// mulberry32: rápido, 32 bits de estado, suficiente para mapas
const mulberry32=a=>()=>{
  a=(a+0x6D2B79F5)|0;
  let t=Math.imul(a^(a>>>15),1|a);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;
  return ((t^(t>>>14))>>>0)/4294967296;
};
const crear=s=>{
  const base=semillaNum(s),sig=mulberry32(base);
  return {
    semilla:base,
    sig,
    rango:(a,b)=>a+(b-a)*sig(),
    ent:(a,b)=>a+Math.floor(sig()*(b-a+1)),
    prob:p=>sig()<p,
    elige:l=>l[Math.floor(sig()*l.length)],
    mezcla:l=>{const o=l.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(sig()*(i+1));[o[i],o[j]]=[o[j],o[i]];}return o;},
    normal:()=>(sig()+sig()+sig()-1.5)/1.5,
    hijo:etiqueta=>crear(fnv(base+':'+etiqueta)),
  };
};
const azar={crear,semillaNum};

/* ---------- geometría 2D (metros). Puntos {x,y} o [x,y] según se indique; rectángulos orientados {x,y,w,h,ang} (centro, ancho a lo largo de
   ang, alto en perpendicular, ang en radianes) */
const distPtoSeg=(px,py,ax,ay,bx,by)=>{
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;
  t=t<0?0:t>1?1:t;
  return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
};
// proyección del punto sobre el segmento: {x,y,t}
const proyecta=(px,py,ax,ay,bx,by)=>{
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;
  t=t<0?0:t>1?1:t;
  return {x:ax+t*dx,y:ay+t*dy,t};
};
// cruce de los segmentos AB y CD: {x,y,t,u} (t a lo largo de AB, u de CD) o null
const cruce=(ax,ay,bx,by,cx,cy,dx,dy)=>{
  const rx=bx-ax,ry=by-ay,sx=dx-cx,sy=dy-cy,den=rx*sy-ry*sx;
  if(Math.abs(den)<1e-12)return null;
  const t=((cx-ax)*sy-(cy-ay)*sx)/den,u=((cx-ax)*ry-(cy-ay)*rx)/den;
  if(t<0||t>1||u<0||u>1)return null;
  return {x:ax+t*rx,y:ay+t*ry,t,u};
};
const distSegSeg=(ax,ay,bx,by,cx,cy,dx,dy)=>{
  if(cruce(ax,ay,bx,by,cx,cy,dx,dy))return 0;
  return Math.min(distPtoSeg(ax,ay,cx,cy,dx,dy),distPtoSeg(bx,by,cx,cy,dx,dy),distPtoSeg(cx,cy,ax,ay,bx,by),distPtoSeg(dx,dy,ax,ay,bx,by));
};
// esquinas de un rectángulo orientado (con margen opcional en cada lado)
const esquinas=(r,m=0)=>{
  const c=Math.cos(r.ang),s=Math.sin(r.ang),hw=r.w/2+m,hh=r.h/2+m;
  return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([u,v])=>[r.x+u*c-v*s,r.y+u*s+v*c]);
};
const dentroPoli=(x,y,poli)=>{
  let d=false;
  for(let i=0,j=poli.length-1;i<poli.length;j=i++){
    const [xi,yi]=poli[i],[xj,yj]=poli[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)d=!d;
  }
  return d;
};
// ¿se solapan dos polígonos convexos? (ejes separadores)
const solapanConvexos=(p,q)=>{
  for(const poli of [p,q])for(let i=0;i<poli.length;i++){
    const [x1,y1]=poli[i],[x2,y2]=poli[(i+1)%poli.length],nx=y1-y2,ny=x2-x1;
    let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
    for(const [x,y] of p){const v=x*nx+y*ny;if(v<a0)a0=v;if(v>a1)a1=v;}
    for(const [x,y] of q){const v=x*nx+y*ny;if(v<b0)b0=v;if(v>b1)b1=v;}
    if(a1<=b0||b1<=a0)return false;
  }
  return true;
};
// distancia de un segmento a un polígono (0 si lo corta o está dentro)
const distSegPoli=(ax,ay,bx,by,poli)=>{
  if(dentroPoli(ax,ay,poli)||dentroPoli(bx,by,poli))return 0;
  let m=Infinity;
  for(let i=0;i<poli.length;i++){
    const [x1,y1]=poli[i],[x2,y2]=poli[(i+1)%poli.length],d=distSegSeg(ax,ay,bx,by,x1,y1,x2,y2);
    if(d<m)m=d;
    if(!m)return 0;
  }
  return m;
};
const caja=pts=>{
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const [x,y] of pts){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y;}
  return [x0,y0,x1,y1];
};
const largoPoli=pts=>{let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return l;};
// punto y dirección a la distancia s a lo largo de una polilínea
const enPoli=(pts,s)=>{
  for(let i=1;i<pts.length;i++){
    const [ax,ay]=pts[i-1],[bx,by]=pts[i],l=Math.hypot(bx-ax,by-ay);
    if(s<=l||i===pts.length-1){
      const t=l?Math.min(1,Math.max(0,s/l)):0;
      return {x:ax+(bx-ax)*t,y:ay+(by-ay)*t,dx:l?(bx-ax)/l:1,dy:l?(by-ay)/l:0};
    }
    s-=l;
  }
  const [x,y]=pts[0]||[0,0];
  return {x,y,dx:1,dy:0};
};
/* índice espacial: mete objetos por su caja [x0,y0,x1,y1] y devuelve los que tocan una caja (sin repetidos). lado: celda del índice, en metros */
const indice=(lado=15)=>{
  const celdas=new Map(),clave=(i,j)=>i*100003+j;
  let marca=0;
  return {
    mete(obj,[x0,y0,x1,y1]){
      obj._m=0;
      for(let i=Math.floor(x0/lado);i<=Math.floor(x1/lado);i++)for(let j=Math.floor(y0/lado);j<=Math.floor(y1/lado);j++){
        const k=clave(i,j);let l=celdas.get(k);if(!l)celdas.set(k,l=[]);l.push(obj);
      }
    },
    busca([x0,y0,x1,y1]){
      const o=[];marca++;
      for(let i=Math.floor(x0/lado);i<=Math.floor(x1/lado);i++)for(let j=Math.floor(y0/lado);j<=Math.floor(y1/lado);j++){
        const l=celdas.get(clave(i,j));if(!l)continue;
        for(const ob of l)if(ob._m!==marca){ob._m=marca;o.push(ob);}
      }
      return o;
    },
  };
};
const geo={distPtoSeg,proyecta,cruce,distSegSeg,esquinas,dentroPoli,solapanConvexos,distSegPoli,caja,largoPoli,enPoli,indice};

/* ---------- API */
const gen=tipo=>{const g=tipos[tipo];if(!g)throw new Error('Tipo de mapa desconocido: '+tipo);return g;};
const parametros=(tipo,parcial)=>gen(tipo).normaliza(parcial);
const generar=(tipo,params,semilla)=>gen(tipo).generar(semilla==null?'':semilla,params);
const metros=m=>(m.tipo==='mazmorra'?{ancho:m.ancho*CASILLA_TRAZADO,alto:m.alto*CASILLA_TRAZADO}:{ancho:m.ancho,alto:m.alto});
const ladoValido=v=>(CASILLAS_M.includes(Number(v))?Number(v):CASILLAS_M[0]);

/* casillas cuadradas sobre el mapa, clasificadas por lo que hay en su centro (recortado al mapa: las del borde pueden tenerlo fuera).
   Los generadores no saben de rejillas: dan geometría en metros y tipoEn(modelo) → (x,y) → 'tipo'. El origen (centro de la casilla 0,0):
   en el campamento, el centro exacto del mapa (la hoguera llena la casilla central); en los demás, (L/2, L/2), que con 1,5 m cuadra con
   las casillas del trazado de la mazmorra */
function rejilla(m,casilla_m){
  const L=ladoValido(casilla_m),{ancho,alto}=metros(m),tipo=gen(m.tipo).tipoEn(m),e=1e-9;
  const ox=m.tipo==='campamento'?m.centro.x:L/2,oy=m.tipo==='campamento'?m.centro.y:L/2;
  // solo los cuadrados que pisan el mapa: centro a menos de L/2 de él
  const q0=Math.floor((-L/2-ox)/L+e)+1,q1=Math.ceil((ancho+L/2-ox)/L-e)-1;
  const r0=Math.floor((-L/2-oy)/L+e)+1,r1=Math.ceil((alto+L/2-oy)/L-e)-1;
  const celdas=[],cuenta={};
  for(let r=r0;r<=r1;r++)for(let q=q0;q<=q1;q++){
    const x=ox+q*L,y=oy+r*L,t=tipo(Math.min(ancho-1e-6,Math.max(0,x)),Math.min(alto-1e-6,Math.max(0,y)));
    cuenta[t]=(cuenta[t]||0)+1;
    celdas.push({q,r,col:q-q0,fila:r-r0,x,y,t});
  }
  const cols=q1-q0+1,filas=r1-r0+1,h=L/2;
  const celdaEn=(x,y)=>{const q=Math.round((x-ox)/L),r=Math.round((y-oy)/L);return {q,r,x:ox+q*L,y:oy+r*L};};
  const poligono=c=>[[c.x-h,c.y-h],[c.x+h,c.y-h],[c.x+h,c.y+h],[c.x-h,c.y+h]];
  const k=celdaEn(ancho/2,alto/2),central=celdas[(k.r-r0)*cols+(k.q-q0)]||null;
  return {casilla_m:L,ancho,alto,origen:{x:ox,y:oy},x0:ox+q0*L-h,y0:oy+r0*L-h,cols,filas,celdas,central,cuenta,poligono,celdaEn};
}

/* píxeles por metro del SVG: anchoPx (1200 por defecto) o casillaPx·anchoM/casilla_m */
const escalaPx=(m,op={})=>{
  const {ancho}=metros(m),L=ladoValido(op.casilla_m);
  const px=Number(op.casillaPx)>0?Number(op.casillaPx)*ancho/L:Number(op.anchoPx)>0?Number(op.anchoPx):1200;
  return px/ancho;
};
function medidas(m,op={}){
  const T=op.rejilla&&op.rejilla.celdas?op.rejilla:rejilla(m,op.casilla_m),k=escalaPx(m,{...op,casilla_m:T.casilla_m});
  const L=api.lienzo(m,op),r=v=>Math.round(v*100)/100,resto=v=>((v%T.casilla_m)+T.casilla_m)%T.casilla_m;
  return {
    anchoM:T.ancho,altoM:T.alto,casilla_m:T.casilla_m,cols:T.cols,filas:T.filas,pxPorM:k,
    anchoPx:r(L.ancho*k),altoPx:r(L.alto*k),mapaPx:r(L.mapa*k),
    cuadricula:{w:r(L.ancho*k),h:r(L.alto*k),casilla:r(T.casilla_m*k),offx:r(resto(T.x0)*k),offy:r(resto(T.y0)*k)},
  };
}

const api={TIPOS,CASILLAS_M,CASILLA_TRAZADO,tipos,azar,geo,parametros,generar,metros,rejilla,medidas,escalaPx};
return api;
})();
