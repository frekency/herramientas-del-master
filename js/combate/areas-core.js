window.AreasTablero=(()=>{
/* Áreas de efecto para medir ataques y conjuros sobre el tablero del combate (la página «Mapa»). Puro: sin DOM; el reloj se inyecta.
   Solo cuadrícula. Todo en METROS, con el origen en la esquina superior izquierda de la casilla A1 (x a la derecha, y hacia abajo): una casilla mide 1,5 m (CASILLA_M), así que
   la interfaz convierte con la casilla del mapa en píxeles (aMetros / aPx). La dirección va en grados de brújula: 0 = norte (arriba), 90 = este, en el sentido del reloj.
   Es de la sesión de mesa: las formas viven en el almacén de capas (js/combate/capas-core.js) como elementos de la clase «medicion»; no se guardan en el combate ni en la nube.

   FORMAS
     cuadrado   {origen, lado, anclaje: 'esquina' | 'centro', dir}   alineado con la cuadrícula; con la esquina como origen crece hacia el cuadrante al que apunta dir
                                                                       (135° = hacia abajo a la derecha)
     circulo    {origen, radio}                                      la «esfera» de los conjuros
     cono       {origen, dir, longitud, angulo}                      sector circular de radio longitud y abertura angulo (90° por defecto)
     linea      {origen, dir, longitud, grosor}                      rectángulo que sale del origen hacia dir
     triangulo  {modo: 'base', origen, dir, base, altura}            origen = centro de la base; dir apunta al vértice opuesto
                {modo: 'vertices', puntos: [[x,y] ×3]}
   ÁREA (fórmula): lado², π·r², (angulo/360)·π·longitud², longitud·grosor, base·altura/2 (o la fórmula del cordón con 3 vértices).

   CORTE A CASILLAS (regla de las áreas en cuadrícula: cuenta la casilla si la forma cubre al menos la mitad de ella)
     Cada casilla del tablero se mide con una red fija de 8×8 puntos repartidos por igual dentro de ella; si al menos la mitad caen dentro de la forma, cuenta. Una casilla con
     sus cuatro esquinas dentro de una forma convexa cuenta sin medirla. Solo cuentan las casillas del tablero (cols × filas). Así el número de casillas ≈ área / 2,25 m².

   MAGNÉTICO: las esquinas de las casillas, como pide la regla de las áreas en cuadrícula; el círculo (origen y radio) va al CENTRO de la casilla o a una
     ESQUINA, lo que quede más cerca: centrado en una casilla sale «N casillas alrededor de esta»; centrado en una esquina, el área de los conjuros que nacen en un vértice.

   AreasTablero.area(f) · dentro(f, x, y) · caja(f) · poligono(f, n) · trazado(f) · asas(f) · estira(f, x, y) · mueve(f, dx, dy) · casillas(f, R) → {n, celdas: [{i, j}]}
   AreasTablero.rejilla(cols, filas) → R · iman(R, x, y, {centro}) · puntoMagnetico(tipo, R, p) · describe(f) · etiqueta(f, R) («Cono 9 m · 90° · 14 casillas»)
   AreasTablero.estado({ahora, capas, capa}) → {formas, forma(id), anade(f, {sustituir, capa}), cambia(id, c), cambiaDuracion(id, s), quita(id), borraTodas(), resta(f),
     purga(), opacidad(f), temporales()}
   AreasTablero.limpia(f) · convierte(f, tipo, params): solo los campos del tipo de forma, con los números acotados
   AreasTablero.svg(formas, R, {u, opacidad, seleccion, etiquetas, limites}) → las formas en SVG (u = metros por píxel de pantalla, para letras y bordes), con sus etiquetas encima
     (etiquetas:false, sin ellas) · placas(formas, R, {u, opacidad, limites}) → solo las etiquetas, en placas que no se salen de los límites ni se pisan ·
     placasCapas(C, R, ctx) → las de las capas visibles de un almacén, todas juntas · svgAsas(f, u) → las asas de la elegida */
const CASILLA_M=1.5,RAD=Math.PI/180,MAX_M=300;
const NOMBRES={cuadrado:'Cuadrado',circulo:'Círculo',cono:'Cono',linea:'Línea',triangulo:'Triángulo'};
const POR_DEFECTO={cuadrado:{lado:3,anclaje:'esquina',dir:135},circulo:{radio:6},cono:{longitud:9,angulo:90,dir:90},
  linea:{longitud:18,grosor:1.5,dir:90},triangulo:{modo:'base',base:6,altura:6,dir:90}};
const FUNDIDO=.6;   // segundos que tarda en desvanecerse una forma con duración (dentro de su duración)
const COLORES=[['#c0392b','Rojo'],['#e67e22','Naranja'],['#d4ac0d','Amarillo'],['#27ae60','Verde'],['#2e86c1','Azul'],['#8e44ad','Morado']];
const COLOR_DEF=COLORES[0][0];

const vec=dir=>[Math.sin(dir*RAD),-Math.cos(dir*RAD)];
const rumbo=(dx,dy)=>((Math.atan2(dx,-dy)/RAD)+360)%360;
const norm=a=>((a%360)+360)%360;
const fmt=n=>(Math.round(n*1000)/1000);
const metros=m=>(Math.round(m*100)/100).toString().replace('.',',')+' m';
const aMetros=(px,casilla)=>px/casilla*CASILLA_M;
const aPx=(m,casilla)=>m/CASILLA_M*casilla;
const colorOk=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);

/* ---------- geometría de cada forma */
function cuadradoCaja(f){
  const L=f.lado,ox=f.origen.x,oy=f.origen.y;
  if(f.anclaje==='centro')return {x:ox-L/2,y:oy-L/2,w:L,h:L};
  const [vx,vy]=vec(f.dir==null?135:f.dir);
  return {x:vx<0?ox-L:ox,y:vy<0?oy-L:oy,w:L,h:L};
}
function triVertices(f){
  if(f.modo==='vertices')return f.puntos.map(p=>[p[0],p[1]]);
  const [vx,vy]=vec(f.dir),nx=-vy,ny=vx,o=f.origen,b=f.base/2;
  return [[o.x+nx*b,o.y+ny*b],[o.x-nx*b,o.y-ny*b],[o.x+vx*f.altura,o.y+vy*f.altura]];
}
function lineaVertices(f){
  const [vx,vy]=vec(f.dir),nx=-vy,ny=vx,o=f.origen,w=f.grosor/2,L=f.longitud;
  return [[o.x+nx*w,o.y+ny*w],[o.x+vx*L+nx*w,o.y+vy*L+ny*w],[o.x+vx*L-nx*w,o.y+vy*L-ny*w],[o.x-nx*w,o.y-ny*w]];
}
const cordon=pts=>{let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};

function area(f){
  switch(f.tipo){
    case 'cuadrado':return f.lado*f.lado;
    case 'circulo':return Math.PI*f.radio*f.radio;
    case 'cono':return (Math.min(360,f.angulo)/360)*Math.PI*f.longitud*f.longitud;
    case 'linea':return f.longitud*f.grosor;
    case 'triangulo':return f.modo==='vertices'?Math.abs(cordon(f.puntos)):f.base*f.altura/2;
  }
  return 0;
}
// punto dentro de un polígono (regla par-impar)
function enPoligono(pts,x,y){
  let d=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [xi,yi]=pts[i],[xj,yj]=pts[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)d=!d;
  }
  return d;
}
function dentro(f,x,y){
  switch(f.tipo){
    case 'cuadrado':{const k=cuadradoCaja(f);return x>=k.x&&x<=k.x+k.w&&y>=k.y&&y<=k.y+k.h;}
    case 'circulo':return Math.hypot(x-f.origen.x,y-f.origen.y)<=f.radio;
    case 'cono':{
      const dx=x-f.origen.x,dy=y-f.origen.y,d=Math.hypot(dx,dy);
      if(d>f.longitud)return false;
      if(d===0)return true;
      return Math.abs(((rumbo(dx,dy)-f.dir+540)%360)-180)<=f.angulo/2;
    }
    case 'linea':return enPoligono(lineaVertices(f),x,y);
    case 'triangulo':return enPoligono(triVertices(f),x,y);
  }
  return false;
}
const convexa=f=>f.tipo!=='cono'||f.angulo<=180;

// contorno como polígono (los arcos, con n tramos por vuelta entera)
function poligono(f,n=128){
  switch(f.tipo){
    case 'cuadrado':{const k=cuadradoCaja(f);return [[k.x,k.y],[k.x+k.w,k.y],[k.x+k.w,k.y+k.h],[k.x,k.y+k.h]];}
    case 'circulo':return Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return [f.origen.x+f.radio*Math.cos(a),f.origen.y+f.radio*Math.sin(a)];});
    case 'cono':{
      const k=Math.max(2,Math.ceil(n*f.angulo/360)),pts=f.angulo>=360?[]:[[f.origen.x,f.origen.y]];
      for(let i=0;i<=k;i++){if(f.angulo>=360&&i===k)break;const [vx,vy]=vec(f.dir-f.angulo/2+f.angulo*i/k);pts.push([f.origen.x+vx*f.longitud,f.origen.y+vy*f.longitud]);}
      return pts;
    }
    case 'linea':return lineaVertices(f);
    case 'triangulo':return triVertices(f);
  }
  return [];
}
function caja(f){
  if(f.tipo==='circulo')return {x:f.origen.x-f.radio,y:f.origen.y-f.radio,w:2*f.radio,h:2*f.radio};
  if(f.tipo==='cono'&&f.angulo>=360){const L=f.longitud;return {x:f.origen.x-L,y:f.origen.y-L,w:2*L,h:2*L};}
  // el cono, con su arco fino (1°): la caja ajustada a la forma, no al círculo entero
  const p=poligono(f,f.tipo==='cono'?360:128),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
  return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
}
// trazado SVG exacto (con arcos); también vale para Path2D del lienzo
function trazado(f){
  const P=([x,y])=>`${fmt(x)} ${fmt(y)}`;
  if(f.tipo==='circulo'){const {x,y}=f.origen,r=f.radio;return `M${fmt(x-r)} ${fmt(y)}a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(2*r)} 0a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(-2*r)} 0Z`;}
  if(f.tipo==='cono'){
    const o=f.origen,L=f.longitud;
    if(f.angulo>=360)return trazado({tipo:'circulo',origen:o,radio:L});
    const [ax,ay]=vec(f.dir-f.angulo/2),[bx,by]=vec(f.dir+f.angulo/2);
    return `M${P([o.x,o.y])}L${P([o.x+ax*L,o.y+ay*L])}A${fmt(L)} ${fmt(L)} 0 ${f.angulo>180?1:0} 1 ${P([o.x+bx*L,o.y+by*L])}Z`;
  }
  return 'M'+poligono(f).map(P).join('L')+'Z';
}
// asas para manipular la forma: el origen (mueve toda la forma) y el tamaño y la dirección (o cada vértice del triángulo)
function asas(f){
  if(f.tipo==='triangulo'&&f.modo==='vertices')return f.puntos.map((p,i)=>({tipo:'vertice',i,x:p[0],y:p[1]}));
  const o={tipo:'origen',x:f.origen.x,y:f.origen.y};
  let fin;
  if(f.tipo==='cuadrado'){const k=cuadradoCaja(f),[vx,vy]=vec(f.dir==null?135:f.dir);fin={x:vx<0?k.x:k.x+k.w,y:vy<0?k.y:k.y+k.h};}
  else{
    const largo=f.tipo==='circulo'?f.radio:f.tipo==='triangulo'?f.altura:f.longitud,[vx,vy]=vec(f.dir==null?90:f.dir);
    fin={x:f.origen.x+vx*largo,y:f.origen.y+vy*largo};
  }
  return [o,{tipo:'tamano',...fin}];
}
// arrastrar el asa de tamaño hasta (x, y): nueva dirección y tamaño. Con «fijo», solo gira
function estira(f,x,y,{fijo=false}={}){
  const dx=x-f.origen.x,dy=y-f.origen.y,d=Math.hypot(dx,dy),g={...f};
  if(d>1e-9)g.dir=Math.round(rumbo(dx,dy)*10)/10;
  if(fijo)return g;
  if(f.tipo==='cuadrado')g.lado=f.anclaje==='centro'?2*Math.max(Math.abs(dx),Math.abs(dy)):Math.max(Math.abs(dx),Math.abs(dy));
  else if(f.tipo==='circulo')g.radio=d;
  else if(f.tipo==='triangulo')g.altura=d;
  else g.longitud=d;
  return g;
}
function mueve(f,dx,dy){
  if(f.tipo==='triangulo'&&f.modo==='vertices')return {...f,puntos:f.puntos.map(([x,y])=>[x+dx,y+dy])};
  return {...f,origen:{x:f.origen.x+dx,y:f.origen.y+dy}};
}
// tamaño principal de la forma (el que se escribe a mano)
const tamano=f=>(f.tipo==='cuadrado'?f.lado:f.tipo==='circulo'?f.radio:f.tipo==='triangulo'?(f.modo==='vertices'?null:f.altura):f.longitud);

/* ---------- la cuadrícula del tablero y el corte a casillas */
const rejilla=(cols,filas)=>({cols:Math.max(1,Math.trunc(cols)||1),filas:Math.max(1,Math.trunc(filas)||1),lado:CASILLA_M});
// red de 8×8 puntos de muestra dentro de una casilla, relativa a su esquina
const RED=[];for(let j=0;j<8;j++)for(let i=0;i<8;i++)RED.push([(i+.5)/8*CASILLA_M,(j+.5)/8*CASILLA_M]);
// fracción de la casilla (i, j) que cubre la forma
function cobertura(f,i,j){
  const x0=i*CASILLA_M,y0=j*CASILLA_M;let n=0;
  for(const [px,py] of RED)if(dentro(f,x0+px,y0+py))n++;
  return n/RED.length;
}
const cache=new Map();
const clave=(f,R)=>JSON.stringify([R.cols,R.filas,f.tipo,f.origen,f.lado,f.anclaje,f.dir,f.radio,f.longitud,f.angulo,f.grosor,f.modo,f.base,f.altura,f.puntos]);
function casillas(f,R){
  if(!R)return {n:null,celdas:[]};
  const k=clave(f,R);
  if(cache.has(k))return cache.get(k);
  const b=caja(f),L=CASILLA_M,celdas=[],cv=convexa(f);
  const i0=Math.max(0,Math.floor(b.x/L)),i1=Math.min(R.cols-1,Math.floor((b.x+b.w)/L)),j0=Math.max(0,Math.floor(b.y/L)),j1=Math.min(R.filas-1,Math.floor((b.y+b.h)/L));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const x=i*L,y=j*L;
    if(cv&&dentro(f,x,y)&&dentro(f,x+L,y)&&dentro(f,x,y+L)&&dentro(f,x+L,y+L)){celdas.push({i,j});continue;}
    if(cobertura(f,i,j)>=.5-1e-9)celdas.push({i,j});
  }
  const r={n:celdas.length,celdas};
  if(cache.size>400)cache.clear();
  cache.set(k,r);
  return r;
}
/* magnético: la esquina de casilla más cercana; con centro, lo más cercano entre esa esquina y el centro de la casilla que cae debajo */
function iman(R,x,y,{centro=false}={}){
  if(!R)return {x,y};
  const L=R.lado,e={x:Math.round(x/L)*L,y:Math.round(y/L)*L};
  if(!centro)return e;
  const c={x:(Math.floor(x/L)+.5)*L,y:(Math.floor(y/L)+.5)*L};
  return Math.hypot(c.x-x,c.y-y)<=Math.hypot(e.x-x,e.y-y)?c:e;
}
const alCentro=tipo=>tipo==='circulo';
const puntoMagnetico=(tipo,R,p)=>iman(R,p.x,p.y,{centro:alCentro(tipo)});

/* ---------- texto de la medida */
function describe(f){
  switch(f.tipo){
    case 'cuadrado':return `Cuadrado ${metros(f.lado)} de lado`;
    case 'circulo':return `Círculo de radio ${metros(f.radio)}`;
    case 'cono':return `Cono ${metros(f.longitud)} · ${Math.round(f.angulo)}°`;
    case 'linea':return `Línea ${metros(f.longitud)} × ${metros(f.grosor)}`;
    case 'triangulo':return f.modo==='vertices'?`Triángulo de ${metros(Math.abs(cordon(f.puntos)))}²`:`Triángulo base ${metros(f.base)} · altura ${metros(f.altura)}`;
  }
  return '';
}
const textoCasillas=n=>(n==null?'sin cuadrícula':`${n} ${n===1?'casilla':'casillas'}`);
const etiqueta=(f,R)=>`${describe(f)} · ${textoCasillas(casillas(f,R).n)}`;

/* ---------- campos de cada forma: al editarla (o cambiarla de forma) no quedan restos de la anterior; los números, acotados */
const CAMPOS={cuadrado:['origen','lado','anclaje','dir'],circulo:['origen','radio','dir'],cono:['origen','dir','longitud','angulo'],
  linea:['origen','dir','longitud','grosor'],triangulo:['modo','origen','dir','base','altura','puntos']};
const COMUNES=['id','tipo','color','duracion','creada'];
const n0=(v,a,b,d)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};
const coordM=v=>n0(v,-1e4,1e4,0);
function limpia(f){
  const campos=f.tipo==='triangulo'?(f.modo==='vertices'?['modo','puntos']:['modo','origen','dir','base','altura']):CAMPOS[f.tipo];
  if(!campos)throw new Error('Forma desconocida: '+f.tipo);
  const o={};
  for(const k of [...COMUNES,...campos])if(f[k]!==undefined)o[k]=f[k];
  if(o.origen)o.origen={x:coordM(o.origen.x),y:coordM(o.origen.y)};
  if(o.puntos)o.puntos=o.puntos.slice(0,3).map(p=>[coordM(p[0]),coordM(p[1])]);
  for(const k of ['lado','radio','longitud','grosor','base','altura'])if(k in o)o[k]=n0(o[k],0,MAX_M,0);
  if('angulo' in o)o.angulo=n0(o.angulo,1,360,90);
  if('dir' in o)o.dir=norm(n0(o.dir,-1e4,1e4,90));
  if('anclaje' in o&&o.anclaje!=='centro')o.anclaje='esquina';
  if('modo' in o&&o.modo!=='vertices')o.modo='base';
  if('color' in o&&!colorOk(o.color))o.color=COLOR_DEF;
  return o;
}
// un punto de referencia de cualquier forma (el origen, o el centro de los 3 vértices)
const ancla=f=>(f.tipo==='triangulo'&&f.modo==='vertices'
  ?{x:(f.puntos[0][0]+f.puntos[1][0]+f.puntos[2][0])/3,y:(f.puntos[0][1]+f.puntos[1][1]+f.puntos[2][1])/3}:{...f.origen});
// convertir una forma en otra (desde «Editar»): conserva su sitio, color y duración; los tamaños, los que se den
function convierte(f,tipo,params={}){
  const o=ancla(f),base={id:f.id,tipo,color:f.color,duracion:f.duracion,creada:f.creada,origen:o,dir:f.dir==null?90:f.dir,...POR_DEFECTO[tipo],...params};
  if(tipo==='triangulo'&&base.modo==='vertices')return limpia({...base,puntos:triVertices({...base,modo:'base'})});
  return limpia(base);
}

/* ---------- estado de las mediciones de la sesión, con su duración. Las formas viven en el almacén de capas como elementos de la clase «medicion», en la capa que se diga
   (la activa por defecto). El reloj (en ms) se inyecta para simularlo. */
function aForma(e){return {...e.datos,tipo:e.tipo,id:e.id};}
const CLASE={
  id:'medicion',nombre:'Mediciones',editor:'medir',
  describe:e=>describe(aForma(e)),
  // ctx: {R, u, opacidad, seleccion}
  dibuja:(elementos,ctx={})=>svg(elementos.map(aForma),ctx.R||null,ctx),
};
function estado({ahora=()=>Date.now(),capas=null,capa=null}={}){
  const C=capas||window.CapasTablero.crear();
  if(!C.clase(CLASE.id))C.defineClase(CLASE);
  const destino=()=>(typeof capa==='function'?capa():capa)||C.activa();
  let siguiente=1;
  const guarda=(f,id,enCapa)=>{const {id:_i,tipo,...datos}=limpia(f);return aForma(C.registra(enCapa,CLASE.id,tipo,datos,{id,visible:C.elemento(id)?C.elemento(id).visible:true}));};
  const E={
    capas:C,
    ahora,
    get formas(){return C.deClase(CLASE.id).map(aForma);},
    forma(id){const e=C.elemento(id);return e&&e.clase===CLASE.id?aForma(e):null;},
    // una forma nueva no borra las anteriores salvo que se pida (sustituir: quita la última que se puso)
    anade(f,{sustituir=false,capa:enCapa=destino()}={}){
      if(sustituir){const l=E.formas;if(l.length)C.quita(l.reduce((a,b)=>(C.elemento(b.id).orden>C.elemento(a.id).orden?b:a)).id);}
      let id=f.id;
      while(!id||C.elemento(id))id='a'+siguiente++;
      return guarda({color:COLOR_DEF,...f,creada:ahora(),duracion:Math.max(0,Number(f.duracion)||0)},id,enCapa);
    },
    // cambia la forma (también de tipo, con convierte): se guardan solo los campos de su tipo; la duración no se toca aquí
    cambia(id,cambios){
      const e=C.elemento(id);
      if(!e||e.clase!==CLASE.id)return null;
      const f=aForma(e);
      return guarda({...f,...cambios,id,creada:f.creada,duracion:f.duracion},id,e.capa);
    },
    // fija (0) o temporal (segundos, que cuentan desde ahora)
    cambiaDuracion(id,segundos){
      const e=C.elemento(id);
      if(!e||e.clase!==CLASE.id)return null;
      return guarda({...aForma(e),duracion:Math.max(0,Math.min(3600,Number(segundos)||0)),creada:ahora()},id,e.capa);
    },
    quita:id=>C.quita(id),
    borraTodas(){let n=0;for(const f of E.formas)n+=C.quita(f.id)?1:0;return n;},
    // segundos que le quedan (Infinity si es fija)
    resta(f,t=ahora()){return f.duracion?f.duracion-(t-f.creada)/1000:Infinity;},
    // quita las que ya han cumplido su tiempo; devuelve las quitadas
    purga(t=ahora()){const fuera=E.formas.filter(f=>E.resta(f,t)<=0);for(const f of fuera)C.quita(f.id);return fuera;},
    // 1 mientras dura; en el último tramo baja hasta 0 justo al cumplirse
    opacidad(f,t=ahora()){
      const r=E.resta(f,t);
      if(r===Infinity)return 1;
      const fade=Math.min(FUNDIDO,f.duracion/3);
      return Math.max(0,Math.min(1,r/fade));
    },
    temporales(){return E.formas.some(f=>f.duracion>0);},
  };
  return E;
}

/* ---------- dibujo. u = metros por píxel de pantalla (letras y bordes a tamaño fijo en pantalla) */
function svg(formas,R,{u=.05,opacidad=()=>1,seleccion=null,etiquetas=true,limites=null}={}){
  let o='';
  const L=CASILLA_M;
  for(const f of formas){
    const op=opacidad(f);
    if(op<=0)continue;
    const col=colorOk(f.color)?f.color:COLOR_DEF,cs=casillas(f,R),sel=f.id===seleccion;
    let celdas='',borde='';
    if(R&&cs.celdas.length){
      const dentroDe=new Set(cs.celdas.map(c=>c.i+','+c.j));
      for(const {i,j} of cs.celdas){
        const x=fmt(i*L),y=fmt(j*L),x1=fmt((i+1)*L),y1=fmt((j+1)*L);
        celdas+=`M${x} ${y}H${x1}V${y1}H${x}Z`;
        // contorno de la zona contada: los lados que no comparten con otra casilla contada
        if(!dentroDe.has(i+','+(j-1)))borde+=`M${x} ${y}H${x1}`;
        if(!dentroDe.has(i+','+(j+1)))borde+=`M${x} ${y1}H${x1}`;
        if(!dentroDe.has((i-1)+','+j))borde+=`M${x} ${y}V${y1}`;
        if(!dentroDe.has((i+1)+','+j))borde+=`M${x1} ${y}V${y1}`;
      }
    }
    o+=`<g class="mp-area" data-id="${f.id}" data-casillas="${cs.n==null?'':cs.n}" opacity="${fmt(op)}">`;
    if(celdas)o+=`<path class="mp-area-casillas" d="${celdas}" fill="${col}" fill-opacity=".16"/><path d="${borde}" fill="none" stroke="${col}" stroke-opacity=".6" stroke-width="${fmt(1.5*u)}" stroke-linecap="round"/>`;
    o+=`<path class="mp-area-forma" d="${trazado(f)}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="${fmt((sel?3:2)*u)}" stroke-linejoin="round"${sel?` stroke-dasharray="${fmt(8*u)} ${fmt(4*u)}"`:''}/>`;
    if(f.tipo!=='triangulo'||f.modo!=='vertices')o+=`<circle cx="${fmt(f.origen.x)}" cy="${fmt(f.origen.y)}" r="${fmt(3*u)}" fill="${col}"/>`;
    o+='</g>';
  }
  return etiquetas?o+placas(formas,R,{u,opacidad,limites}):o;
}
/* ---------- las etiquetas: una placa de papel con borde de tinta y el color de su forma, del mismo tamaño en pantalla con cualquier zoom (todo en `u`, metros por píxel),
   dentro de los límites del tablero (se desplaza hacia dentro) y sin pisarse: se prueba encima de la forma, debajo y en su centro, y si no, se apila por encima o por debajo
   de las ya puestas. El ancho del texto se estima por letra (no hay DOM en el núcleo); el texto va centrado en su hueco, así el error solo cambia el margen. */
const ANCHO_LETRA=c=>/[iljt.,:;'·|!í]/.test(c)?.3:/[ fr°()]/.test(c)?.36:/[mwMW]/.test(c)?.92:/[A-ZÁÉÍÓÚÑ0-9]/.test(c)?.66:.56;
const anchoTexto=(t,fs)=>{let w=0;for(const c of t)w+=ANCHO_LETRA(c);return w*fs;};
function placas(formas,R,{u=.05,opacidad=()=>1,limites=null}={}){
  const lim=limites||(R?{x:0,y:0,w:R.cols*CASILLA_M,h:R.filas*CASILLA_M}:null);
  const fs=12*u,h=fs*1.75,pad=7*u,mu=5*u,ma=2*u,sep=3*u,puestas=[];
  const choca=a=>puestas.some(b=>a.x<b.x+b.w+sep&&b.x<a.x+a.w+sep&&a.y<b.y+b.h+sep&&b.y<a.y+a.h+sep);
  const dentro=r=>{if(!lim)return r;const x=r.w>=lim.w-2*ma?lim.x+ma:Math.min(Math.max(r.x,lim.x+ma),lim.x+lim.w-r.w-ma),y=Math.min(Math.max(r.y,lim.y+ma),lim.y+lim.h-r.h-ma);return {...r,x,y};};
  let o='';
  for(const f of formas){
    const op=opacidad(f);
    if(op<=0)continue;
    const col=colorOk(f.color)?f.color:COLOR_DEF,etq=etiqueta(f,R),b=caja(f),w=anchoTexto(etq,fs)+2*pad+2*mu+6*u,x0=b.x+b.w/2-w/2;
    const arriba=b.y-h-4*u,abajo=b.y+b.h+4*u,pruebas=[arriba,abajo,b.y+b.h/2-h/2];
    for(let k=1;k<=12;k++)pruebas.push(arriba-k*(h+sep),abajo+k*(h+sep));
    if(lim){const fuera=y=>y<lim.y+ma||y+h>lim.y+lim.h-ma;pruebas.sort((a,b)=>fuera(a)-fuera(b));}   // primero los sitios que caben sin moverlos a lo alto (encima no cabe: debajo)
    let r=null;
    for(const y of pruebas){const c=dentro({x:x0,y,w,h});if(!choca(c)){r=c;break;}}
    if(!r)r=dentro({x:x0,y:arriba,w,h});
    puestas.push(r);
    const tx=r.x+pad+2*mu+6*u+(r.w-2*pad-2*mu-6*u)/2;
    o+=`<g class="mp-etq" data-id="${f.id}" opacity="${fmt(op)}" pointer-events="none">`
      +`<rect x="${fmt(r.x)}" y="${fmt(r.y)}" width="${fmt(r.w)}" height="${fmt(h)}" rx="${fmt(3*u)}" fill="#f8f1dc" fill-opacity=".95" stroke="#2a1c10" stroke-opacity=".85" stroke-width="${fmt(u)}"/>`
      +`<circle cx="${fmt(r.x+pad+mu)}" cy="${fmt(r.y+h/2)}" r="${fmt(mu)}" fill="${col}" stroke="#2a1c10" stroke-width="${fmt(.75*u)}"/>`
      +`<text x="${fmt(tx)}" y="${fmt(r.y+h/2+fs*.36)}" text-anchor="middle" font-size="${fmt(fs)}" font-family="Georgia,serif" font-weight="700" fill="#2a1c10">${etq}</text></g>`;
  }
  return o;
}
/* las etiquetas de todas las mediciones de las capas visibles de un almacén, juntas (para que no se pisen entre capas): van encima de todo, sobre las formas de cada capa
   dibujadas con `etiquetas:false` */
function placasCapas(C,R,ctx={}){
  const formas=C.capas().filter(c=>c.visible).flatMap(c=>C.lista(c.id).filter(e=>e.visible&&e.clase===CLASE.id).map(aForma));
  return placas(formas,R,ctx);
}
function svgAsas(f,u=.05){
  const col=colorOk(f.color)?f.color:COLOR_DEF;
  return asas(f).map(h=>`<circle class="mp-asa" data-asa="${h.tipo}" data-i="${h.i==null?'':h.i}" cx="${fmt(h.x)}" cy="${fmt(h.y)}" r="${fmt(9*u)}" fill="#fbf6e6" stroke="${col}" stroke-width="${fmt(2.5*u)}"/>`).join('');
}

return {placas,placasCapas,CASILLA_M,NOMBRES,POR_DEFECTO,FUNDIDO,COLORES,COLOR_DEF,CLASE,MAX_M,vec,rumbo,norm,area,dentro,poligono,caja,trazado,asas,estira,mueve,tamano,cordon,
  rejilla,cobertura,casillas,describe,textoCasillas,etiqueta,estado,svg,svgAsas,metros,aMetros,aPx,limpia,convierte,ancla,iman,puntoMagnetico,alCentro,aForma,colorOk};
})();
