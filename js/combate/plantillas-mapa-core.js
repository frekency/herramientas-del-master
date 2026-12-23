window.PlantillasMapa=(()=>{
/* Mapas de la propia app para el mapa táctico: un tablero de ajedrez, cuadrículas lisas y suelos genéricos. Los dibuja este archivo: no hay imágenes que descargar ni que guardar en la
   Galería. El mapa guarda solo cuál es, en su campo opcional `plant` (js/combate/mapas-tacticos-core.js), y `src` devuelve el dibujo como cualquier otra imagen de mapa.
   Las de tamaño fijo (`fija`) traen sus casillas y su marco: {w, h, casilla, offx, offy}, en píxeles; en las demás se eligen las columnas y las filas y el dibujo las llena.
   El dibujo es siempre el mismo (azar con semilla): en la app, en la ventana de mesa y en otro dispositivo se ve igual. */
const PX=70,LADO=2048;
const LISTA=[
  {id:'ajedrez',n:'Tablero de ajedrez',d:'8 × 8 casillas, centrado y con marco',fija:{w:8*PX+80,h:8*PX+80,casilla:PX,offx:40,offy:40},cuad:false},
  {id:'blanco',n:'Cuadrícula en blanco',d:'Llena la ventana de mesa',cuad:true},
  {id:'pizarra',n:'Cuadrícula oscura',d:'Llena la ventana de mesa',cuad:true},
  {id:'hierba',n:'Hierba',d:'Campo abierto',cuad:true},
  {id:'losas',n:'Losas de piedra',d:'Mazmorra o castillo',cuad:true},
  {id:'madera',n:'Suelo de madera',d:'Taberna, casa o barco',cuad:true},
  {id:'arena',n:'Arena',d:'Desierto, playa o circo',cuad:true},
];
const de=id=>LISTA.find(p=>p.id===id)||null;
function azar(s){return ()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const tono=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;
// manchas suaves: quitan la sensación de color plano sin estorbar a las fichas
function manchas(x,W,H,c,R,n,cols,a){
  for(let i=0;i<n;i++){const r=c*(1+R()*2.5),px=R()*W,py=R()*H,g=x.createRadialGradient(px,py,0,px,py,r),k=cols[Math.floor(R()*cols.length)];
    g.addColorStop(0,`rgb(${k}/${a})`);g.addColorStop(1,`rgb(${k}/0)`);x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r);}
}
/* cada dibujo recibe el lienzo, su ancho y alto, lo que mide una casilla en él (c), las columnas y filas y el azar */
const DIBUJA={
  ajedrez(x,W,H,c,cols,filas,R,m){   // la casilla de abajo a la derecha es clara, como manda el reglamento
    x.fillStyle='#4a2d18';x.fillRect(0,0,W,H);
    x.strokeStyle='#c9a263';x.lineWidth=m*.04;x.strokeRect(m*.8,m*.8,W-m*1.6,H-m*1.6);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){const cl=(i+j)%2===0;x.fillStyle=cl?tono(37,52,76+R()*3):tono(24,42,30+R()*3);x.fillRect(m+i*c,m+j*c,c+.5,c+.5);}
  },
  blanco(x,W,H){x.fillStyle='#fff';x.fillRect(0,0,W,H);},
  pizarra(x,W,H){x.fillStyle='#1d2126';x.fillRect(0,0,W,H);},
  hierba(x,W,H,c,cols,filas,R){
    x.fillStyle='#5f7f3c';x.fillRect(0,0,W,H);
    manchas(x,W,H,c,R,Math.min(400,cols*filas/2),['120 150 70','70 100 45','140 150 80'],.28);
    x.lineWidth=Math.max(1,c*.025);x.lineCap='round';
    for(let i=0,n=Math.min(9000,cols*filas*7);i<n;i++){const px=R()*W,py=R()*H,l=c*(.06+R()*.1);x.strokeStyle=R()<.5?'rgb(40 65 25/.35)':'rgb(170 195 105/.35)';x.beginPath();x.moveTo(px,py);x.lineTo(px+(R()-.5)*l,py-l);x.stroke();}
  },
  losas(x,W,H,c,cols,filas,R){
    x.fillStyle='#45433f';x.fillRect(0,0,W,H);const b=Math.max(1,c*.03);
    for(let j=0;j<filas;j++)for(let i=0;i<cols;i++){x.fillStyle=tono(38,5+R()*4,50+R()*11);x.fillRect(i*c+b,j*c+b,c-2*b,c-2*b);
      if(R()<.13){let px=(i+R())*c,py=j*c+b;x.strokeStyle='rgb(40 38 34/.5)';x.lineWidth=Math.max(1,c*.02);x.beginPath();x.moveTo(px,py);   // una grieta, sin salirse de su losa
        for(let k=0;k<3;k++){px=Math.min((i+1)*c-b,Math.max(i*c+b,px+(R()-.5)*c*.4));py+=c*.22;x.lineTo(px,py);}x.stroke();}}
    manchas(x,W,H,c,R,Math.min(250,cols*filas/4),['30 28 24','200 190 170'],.13);
  },
  madera(x,W,H,c,cols,filas,R){
    const a=c/2;x.lineWidth=Math.max(1,c*.02);
    for(let j=0;j*a<H;j++){let px=-R()*4*c;
      while(px<W){const l=c*(3+Math.floor(R()*3)),y=j*a;x.fillStyle=tono(27+R()*4,38,38+R()*9);x.fillRect(px,y,l,a);
        x.strokeStyle='rgb(50 28 12/.22)';for(let k=0;k<2;k++){const v=y+a*(.2+R()*.6);x.beginPath();x.moveTo(px+c*.1,v);x.quadraticCurveTo(px+l/2,v+(R()-.5)*a*.35,px+l-c*.1,v);x.stroke();}
        x.strokeStyle='rgb(35 18 8/.75)';x.strokeRect(px,y,l,a);px+=l;}}
  },
  arena(x,W,H,c,cols,filas,R){
    x.fillStyle='#d3b67e';x.fillRect(0,0,W,H);
    manchas(x,W,H,c,R,Math.min(400,cols*filas/2),['235 212 160','180 145 90','200 165 110'],.3);
    for(let i=0,n=Math.min(9000,cols*filas*7);i<n;i++){x.fillStyle=R()<.5?'rgb(120 90 50/.35)':'rgb(255 240 205/.45)';const g=Math.max(1,c*(.015+R()*.025));x.fillRect(R()*W,R()*H,g,g);}
  },
};
const hechas=new Map();
function hace(id,cols,filas,lado,cuad){   // cuad: con la cuadrícula dibujada (solo en las miniaturas: en el mapa va aparte y se puede quitar)
  const p=de(id);if(!p)return '';
  const k=[id,p.fija?0:cols,p.fija?0:filas,lado].join('|');if(hechas.has(k))return hechas.get(k);
  const an=p.fija?p.fija.w:cols*PX,al=p.fija?p.fija.h:filas*PX,e=Math.min(p.fija?2:1,lado/Math.max(an,al));
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(an*e));cv.height=Math.max(1,Math.round(al*e));
  DIBUJA[id](cv.getContext('2d'),cv.width,cv.height,cv.width*PX/an,cols,filas,azar(7),p.fija?p.fija.offx*e:0);
  if(cuad&&!p.fija){const x=cv.getContext('2d'),c=cv.width/cols;x.fillStyle=id==='pizarra'?'rgb(255 255 255/.4)':'rgb(0 0 0/.35)';for(let i=1;i<cols;i++)x.fillRect(Math.round(i*c),0,1,cv.height);for(let j=1;j<filas;j++)x.fillRect(0,Math.round(j*c),cv.width,1);}
  const s=cv.toDataURL('image/webp',.88);if(hechas.size>24)hechas.clear();hechas.set(k,s);return s;
}
/* el dibujo del mapa `m`, listo para una <img> ('' si no lleva plantilla), y su miniatura para elegirla */
const src=m=>m&&m.plant?hace(m.plant,m.cols,m.filas,LADO):'';
const mini=id=>hace(id,8,6,240,true);
return {LISTA,de,src,mini};
})();
