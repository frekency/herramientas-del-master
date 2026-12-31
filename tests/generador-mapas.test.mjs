// Generador de mapas procedurales (js/mapas/generador-mapas-*.js): núcleo puro, sin navegador. Mazmorra (construida y cueva), asentamiento
// (aldea, pueblo, ciudad), campamento, casillas cuadradas de 1,5 / 3 / 6 m y dibujo en SVG. Todo en metros.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const ARCHIVOS=['js/mapas/generador-mapas-core.js','js/mapas/generador-mapas-mazmorra-core.js','js/mapas/generador-mapas-exterior-core.js','js/mapas/generador-mapas-render-core.js'];
const GM=new Function('window',ARCHIVOS.map(read).join(';\n')+';return window.GenMapas;')({});
const G=GM.geo;
const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const conexoPorLados=(m,ini,pasa)=>{
  const W=m.ancho,visto=new Set([ini]),q=[ini];
  while(q.length){
    const c=q.pop(),x=c%W,y=(c-x)/W;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=m.alto)continue;
      const n=ny*W+nx;if(!m.celdas[n]||visto.has(n)||!pasa(c,n))continue;
      visto.add(n);q.push(n);
    }
  }
  return visto;
};

test('mazmorra construida: determinista, salas separadas, todas conectadas por sus aberturas y casillas de 1,5 m que cuadran con el trazado',()=>{
  const variantes=[{},{salas:25,ancho:70,alto:50},{salas:5,tamMin:6,tamMax:12},{bucles:1},{bucles:0,puertas:0},{ancho:16,alto:12,salas:30}];
  for(const pv of variantes)for(let s=1;s<=6;s++){
    const m=GM.generar('mazmorra',pv,s),W=m.ancho,et=`mazmorra ${s} ${JSON.stringify(pv)}`;
    assert.ok(igual(m,GM.generar('mazmorra',pv,s)),et+': no es determinista');
    assert.ok(m.salas.length>=Math.min(2,m.params.salas),et+`: solo ${m.salas.length} salas`);
    for(let i=0;i<m.salas.length;i++)for(let j=i+1;j<m.salas.length;j++){
      const a=m.salas[i],b=m.salas[j];
      assert.ok(!(a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+2&&a.y+a.h+2>b.y),et+`: salas ${i} y ${j} demasiado juntas`);
    }
    // entre sala y pasillo solo se pasa por una abertura
    const ab=new Set(m.aberturas.map(a=>{const i1=a.y1*W+a.x1,i2=a.y2*W+a.x2;return Math.min(i1,i2)+'-'+Math.max(i1,i2);}));
    const visto=conexoPorLados(m,m.salas[0].y*W+m.salas[0].x,(c,n)=>m.celdas[n]===m.celdas[c]||ab.has(Math.min(c,n)+'-'+Math.max(c,n)));
    assert.deepEqual(m.salas.filter(r=>!visto.has(r.y*W+r.x)).map(r=>r.id),[],et+': salas sin conexión');
    for(const a of m.aberturas)assert.ok(Math.abs(a.x1-a.x2)+Math.abs(a.y1-a.y2)===1&&m.celdas[a.y1*W+a.x1]===2&&m.celdas[a.y2*W+a.x2]===1,et+': abertura mal puesta');
    if(s<=2){
      const T=GM.rejilla(m,1.5),c=T.cuenta;
      assert.equal((c.sala||0)+(c.pasillo||0)+(c.puerta||0)+(c['puerta secreta']||0)+(c.columna||0),m.celdas.filter(Boolean).length,et+': las casillas de 1,5 m no cuadran con el trazado');
      const svg=GM.svg(m,{rejilla:T});
      assert.ok(svg.startsWith('<svg')&&svg.endsWith('</svg>'),et+': SVG roto');
    }
  }
});

test('cueva: sin puertas, todo el suelo accesible, cámaras conectadas por galerías, número y escaleras dentro de su cámara',()=>{
  const variantes=[{},{salas:25,ancho:70,alto:50},{salas:4,tamMin:8,tamMax:14},{bucles:1},{bucles:0,columnas:false},{ancho:16,alto:12,salas:30}];
  for(const pv of variantes)for(let s=1;s<=5;s++){
    const p={...pv,estilo:'cueva'},m=GM.generar('mazmorra',p,s),W=m.ancho,et=`cueva ${s} ${JSON.stringify(pv)}`;
    if(s<=2)assert.ok(igual(m,GM.generar('mazmorra',p,s)),et+': no es determinista');
    assert.ok(m.estilo==='cueva'&&m.aberturas.length===0,et+': tiene puertas o no se marca como cueva');
    assert.ok(m.salas.length>=1,et+': sin cámaras');
    if((!pv.ancho||pv.ancho>=48)&&!pv.tamMax)assert.ok(m.salas.length>=3,et+`: solo ${m.salas.length} cámaras`);
    const suelo=[];m.celdas.forEach((c,i)=>c&&suelo.push(i));
    assert.equal(conexoPorLados(m,suelo[0],()=>true).size,suelo.length,et+': casillas de suelo inaccesibles');
    const pa=m.salas.map((_,i)=>i),raiz=i=>(pa[i]===i?i:(pa[i]=raiz(pa[i])));
    for(const c of m.conexiones)pa[raiz(c.a)]=raiz(c.b);
    assert.equal(new Set(m.salas.map(x=>raiz(x.id))).size,1,et+': el grafo de cámaras no es conexo');
    if(m.salas.length>1)assert.ok(m.celdas.some(c=>c===2),et+': varias cámaras y ninguna galería');
    for(const sa of m.salas)assert.equal(m.sala[sa.etiqueta.y*W+sa.etiqueta.x],sa.id,et+`: el número de la cámara ${sa.id} cae fuera`);
    for(const id of [m.entrada,m.salida]){const e=m.salas[id].escalera;assert.ok(e&&m.sala[e.y*W+e.x]===id&&m.sala[e.y*W+e.x+1]===id,et+`: escalera de la cámara ${id} mal puesta`);}
    for(const c of m.columnas)assert.ok(m.celdas[c.y*W+c.x]!==0,et+': estalagmita en la roca');
    if(s<=2){
      const T=GM.rejilla(m,1.5);
      assert.ok((T.cuenta.sala||0)+(T.cuenta.pasillo||0)+(T.cuenta.estalagmita||0)===suelo.length&&!T.cuenta.puerta,et+': las casillas no cuadran con el trazado');
      const svg=GM.svg(m,{rejilla:T});
      assert.ok(svg.startsWith('<svg')&&svg.endsWith('</svg>')&&svg.includes('clip-rule="evenodd"'),et+': SVG roto');
    }
  }
});

test('asentamiento: determinista, edificios sin pisarse ni pisar calles, río ni muralla, y el río no pasa por la plaza',()=>{
  for(const escala of ['aldea','pueblo','ciudad'])for(const trama of ['organica','cuadricula'])for(const extra of [{},{rio:true,muralla:true,plaza:false},{rio:true,camino:false,densidad:1}]){
    if(escala==='ciudad'&&extra.densidad)continue;
    const pv={escala,trama,...extra},m=GM.generar('asentamiento',pv,1),et=`${escala}/${trama} ${JSON.stringify(extra)}`;
    assert.ok(igual(m,GM.generar('asentamiento',pv,1)),et+': no es determinista');
    assert.ok(m.edificios.length<=m.params.edificios,et+': más edificios que el máximo');
    assert.ok(m.edificios.length>=m.params.edificios*0.35||(escala==='aldea'&&m.edificios.length>=8),et+`: pocos edificios (${m.edificios.length}/${m.params.edificios})`);
    assert.ok(m.calles.length>=2,et+': sin calles');
    const esq=m.edificios.map(e=>G.esquinas(e));
    for(let i=0;i<esq.length;i++)for(let j=i+1;j<esq.length;j++)assert.ok(!G.solapanConvexos(esq[i],esq[j]),et+`: edificios ${i} y ${j} se pisan`);
    for(let i=0;i<esq.length;i++){
      const [x0,y0,x1,y1]=G.caja(esq[i]);
      for(const c of m.calles)for(let q=1;q<c.puntos.length;q++){
        const [ax,ay]=c.puntos[q-1],[bx,by]=c.puntos[q];
        if(Math.max(ax,bx)<x0-c.ancho||Math.min(ax,bx)>x1+c.ancho||Math.max(ay,by)<y0-c.ancho||Math.min(ay,by)>y1+c.ancho)continue;
        assert.ok(G.distSegPoli(ax,ay,bx,by,esq[i])>=c.ancho/2-0.01,et+`: edificio ${i} sobre una calle`);
      }
    }
    if(m.rio){
      for(let i=0;i<esq.length;i++)for(let q=1;q<m.rio.puntos.length;q++){
        const [ax,ay]=m.rio.puntos[q-1],[bx,by]=m.rio.puntos[q];
        assert.ok(G.distSegPoli(ax,ay,bx,by,esq[i])>=m.rio.ancho/2,et+`: edificio ${i} en el río`);
      }
      if(m.plaza){let d=Infinity;for(let q=1;q<m.rio.puntos.length;q++)d=Math.min(d,G.distPtoSeg(m.plaza.x,m.plaza.y,...m.rio.puntos[q-1],...m.rio.puntos[q]));assert.ok(d>m.plaza.r+m.rio.ancho/2,et+': el río pasa por la plaza');}
    }
    if(m.muralla)for(const e of esq){const d=G.dentroPoli(e[0][0],e[0][1],m.muralla.puntos);assert.ok(e.every(([x,y])=>G.dentroPoli(x,y,m.muralla.puntos)===d),et+': edificio a caballo de la muralla');}
    if(!Object.keys(extra).length){
      const T=GM.rejilla(m,3);
      assert.ok(T.cuenta.edificio>0&&T.cuenta.calle>0,et+': casillas sin edificios o calles');
      assert.ok(GM.svg(m,{rejilla:T}).startsWith('<svg'),et+': SVG roto');
    }
  }
});

test('tinta: el mismo mapa a pluma, en todos los tipos, determinista y sin los colores de los otros estilos',()=>{
  for(const [t,p] of [['mazmorra',{}],['mazmorra',{estilo:'cueva'}],['asentamiento',{escala:'aldea'}],['campamento',{}]]){
    const m=GM.generar(t,p,'pluma'),a=GM.svg(m,{estilo:'tinta',rejilla:true}),c=[...new Set(a.match(/#[0-9a-f]{6}/g))];
    assert.equal(a,GM.svg(m,{estilo:'tinta',rejilla:true}),t+': no es determinista');assert.notEqual(a,GM.svg(m,{rejilla:true}));assert.doesNotMatch(a,/NaN|undefined|Infinity/);
    for(const x of c){const [r,g,b]=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));assert.ok(Math.max(r,g,b)-Math.min(r,g,b)<30,t+': '+x+' no es de tinta');}
  }
});
test('asentamiento ilustrado: el mismo modelo con otro dibujo, un tejado por edificio y determinista',()=>{
  for(const escala of ['aldea','ciudad']){
    const pv={escala,rio:true,muralla:escala==='ciudad'},m=GM.generar('asentamiento',pv,1),antes=JSON.stringify(m);
    const a=GM.svg(m,{}),b=GM.svg(m,{estilo:'ilustrado'}),c=GM.svg(m,{estilo:'ilustrado',rejilla:true,casilla_m:3});
    assert.ok(JSON.stringify(m)===antes&&JSON.stringify(GM.generar('asentamiento',pv,1))===antes,escala+': dibujar cambia el modelo');
    assert.ok(b.startsWith('<svg')&&b.endsWith('</svg>')&&c.length>b.length&&b!==a,escala+': SVG roto o igual al esquemático');
    assert.equal((b.match(/stroke="#21170f" stroke-width=".22" stroke-linejoin/g)||[]).length,m.edificios.length,escala+': no dibuja un tejado por edificio');
    assert.equal(b,GM.svg(m,{estilo:'ilustrado'}),escala+': el dibujo no es determinista');
  }
  const k=GM.generar('campamento',{},1);
  for(const x of [k,GM.generar('mazmorra',{},1),GM.generar('mazmorra',{estilo:'cueva'},1)]){const a=GM.svg(x,{estilo:'ilustrado'});assert.notEqual(a,GM.svg(x,{}),x.tipo+': el tema moderno es otro dibujo');assert.equal(a,GM.svg(x,{estilo:'ilustrado'}));assert.doesNotMatch(a,/NaN|undefined/);}
});

test('campamento: la hoguera en el centro exacto y en la casilla central con 1,5, 3 y 6 m; el río lejos del claro y de borde a borde',()=>{
  const combos=[{}];
  for(const terreno of ['llano','elevado'])for(const alrededor of ['bosque','parcial','despejado'])for(const rio of ['si','no'])combos.push({terreno,alrededor,rio});
  for(const pv of combos)for(let s=1;s<=3;s++){
    const m=GM.generar('campamento',pv,s),et=`campamento ${s} ${JSON.stringify(pv)}`;
    if(s===1)assert.ok(igual(m,GM.generar('campamento',pv,s)),et+': no es determinista');
    assert.ok(m.fogata.x===m.ancho/2&&m.fogata.y===m.alto/2,et+': la hoguera no está en el centro exacto');
    assert.ok(m.tiendas.length>=1&&m.asientos.length>=2&&m.lena,et+': faltan tiendas, asientos o leña');
    if(pv.terreno)assert.ok(m.params.terreno===pv.terreno&&m.params.alrededor===pv.alrededor&&m.params.rio===(pv.rio==='si'),et+': no respeta los parámetros');
    assert.equal(m.curvas.length>0,m.params.terreno==='elevado',et+': curvas de nivel sin terreno elevado (o al revés)');
    if(m.params.alrededor==='despejado')assert.equal(m.arboles.length,0,et+': árboles en terreno despejado');
    if(m.params.alrededor==='bosque')assert.ok(m.arboles.length>250,et+`: bosque poco denso (${m.arboles.length})`);
    if(m.params.alrededor==='parcial')assert.ok(m.arboles.length>20&&m.arboles.length<400,et+`: parcial con ${m.arboles.length} árboles`);
    if(m.rio){
      let d=Infinity;
      for(const [px,py] of m.claro.puntos)for(let q=1;q<m.rio.puntos.length;q++)d=Math.min(d,G.distPtoSeg(px,py,...m.rio.puntos[q-1],...m.rio.puntos[q]));
      assert.ok(d-m.rio.ancho/2>3,et+`: el río corta o roza el claro (${d.toFixed(1)} m)`);
      const fuera=([x,y])=>x<0||y<0||x>m.ancho||y>m.alto;
      assert.ok(fuera(m.rio.puntos[0])&&fuera(m.rio.puntos[m.rio.puntos.length-1]),et+': el río no cruza de borde a borde');
    }else assert.equal(m.params.rio,false,et+': dice río y no hay');
    assert.ok(m.arboles.every(a=>Math.hypot(a.x-m.centro.x,a.y-m.centro.y)>=m.claro.r*0.85),et+': árbol dentro del claro');
    for(const L of GM.CASILLAS_M){
      const T=GM.rejilla(m,L);
      assert.ok(T.central&&T.central.x===m.fogata.x&&T.central.y===m.fogata.y&&T.central.t==='fogata',et+` ${L} m: la casilla central no es la hoguera`);
      assert.equal(T.cuenta.fogata,1,et+` ${L} m: no hay una sola casilla de hoguera`);
    }
  }
  // cambiar el número de tiendas no mueve el río ni los árboles
  const a=GM.generar('campamento',{terreno:'llano',alrededor:'bosque',rio:'si',tiendas:3},'x'),b=GM.generar('campamento',{terreno:'llano',alrededor:'bosque',rio:'si',tiendas:6},'x');
  assert.ok(igual(a.rio,b.rio)&&igual(a.arboles,b.arboles),'las tiendas cambian el río o los árboles');
  // «auto» lo decide la semilla; los parámetros por defecto lo dicen
  assert.deepEqual(GM.parametros('campamento'),{terreno:'auto',alrededor:'auto',rio:'auto',tiendas:0,ancho:49,alto:49});
  const vistos={terreno:new Set(),rio:new Set()};
  for(let s=1;s<=12;s++){const m=GM.generar('campamento',{},s);vistos.terreno.add(m.params.terreno);vistos.rio.add(m.params.rio);}
  assert.ok(vistos.terreno.size===2&&vistos.rio.size===2,'«auto» no reparte los terrenos o el río');
});

test('tamaño a elegir: los metros del mapa, todo dentro y la rejilla cubre el mapa entero',()=>{
  for(const escala of ['aldea','pueblo','ciudad']){
    const E=GM.tipos.asentamiento.ESCALAS[escala],m=GM.generar('asentamiento',{escala},'t');
    assert.ok(m.ancho===E.tam&&m.alto===E.tam&&E.tam%1.5===0,`${escala}: por defecto no mide ${E.tam} m`);
    assert.ok(igual(GM.generar('asentamiento',{escala,ancho:E.tam/1.5,alto:E.tam/1.5},'t'),m),`${escala}: dar el tamaño por defecto cambia el mapa`);
    assert.deepEqual(GM.metros(m),{ancho:E.tam,alto:E.tam});
  }
  for(const [ancho,alto] of [[120,300],[500,200],[60,60]])for(const escala of ['aldea','pueblo','ciudad']){
    const p={escala,trama:ancho===120?'cuadricula':'organica',ancho,alto,rio:escala==='pueblo',muralla:escala==='ciudad'},m=GM.generar('asentamiento',p,1),W=ancho*1.5,H=alto*1.5,et=`${escala} ${ancho}×${alto}`;
    assert.ok(m.ancho===W&&m.alto===H,et+`: mide ${m.ancho}×${m.alto} m`);
    assert.ok(m.edificios.every(e=>G.esquinas(e).every(([x,y])=>x>=0&&y>=0&&x<=W&&y<=H)),et+': edificios fuera del mapa');
    assert.ok(m.arboles.every(a=>a.x>=0&&a.y>=0&&a.x<=W&&a.y<=H),et+': árboles fuera del mapa');
    assert.ok(Math.abs(m.centro.x-W/2)<1e-9&&Math.abs(m.centro.y-H/2)<1e-9,et+': el centro no está en medio');
    const xs=m.contorno.map(c=>c[0]),ys=m.contorno.map(c=>c[1]),rx=(Math.max(...xs)-Math.min(...xs))/W,ry=(Math.max(...ys)-Math.min(...ys))/H;
    assert.ok(Math.abs(rx-ry)/Math.max(rx,ry)<0.35,et+': el casco no sigue la forma del mapa');
    const T=GM.rejilla(m,1.5);
    assert.ok(T.ancho===W&&T.alto===H&&T.cols===ancho&&T.filas===alto&&T.celdas.length===ancho*alto,et+': la rejilla no cubre el mapa');
  }
  const def=GM.generar('campamento',{},'t');
  assert.ok(def.ancho===73.5&&def.alto===73.5&&igual(GM.generar('campamento',{ancho:49,alto:49},'t'),def),'campamento: el de siempre no es 49 × 49 o dar 49 × 49 cambia el mapa');
  for(const [ancho,alto] of [[21,21],[31,71],[121,41],[50,50]])for(let s=1;s<=2;s++){
    const p={ancho,alto,rio:'si',alrededor:s===1?'bosque':'parcial',terreno:s===1?'elevado':'llano'},m=GM.generar('campamento',p,s),et=`campamento ${ancho}×${alto} ${s}`;
    const W=(ancho%2?ancho:ancho+1)*1.5,H=(alto%2?alto:alto+1)*1.5;
    assert.ok(m.ancho===W&&m.alto===H,et+`: mide ${m.ancho}×${m.alto} m (esperado ${W}×${H})`);
    for(const L of GM.CASILLAS_M){const T=GM.rejilla(m,L);assert.ok(T.central&&T.central.t==='fogata'&&T.cuenta.fogata===1,et+` ${L} m: la casilla central no es la hoguera`);}
    assert.ok(m.claro.puntos.every(([x,y])=>x>0&&y>0&&x<W&&y<H),et+': el claro se sale del mapa');
    if(m.rio){let d=Infinity;for(let i=1;i<m.rio.puntos.length;i++)d=Math.min(d,G.distPtoSeg(m.centro.x,m.centro.y,...m.rio.puntos[i-1],...m.rio.puntos[i]));assert.ok(d-m.rio.ancho/2>m.claro.r*1.1+3,et+': el río toca el claro');}
    if(m.params.alrededor==='bosque'&&Math.min(W,H)>45)assert.ok([m.arboles.some(a=>a.x<W*0.25),m.arboles.some(a=>a.x>W*0.75),m.arboles.some(a=>a.y<H*0.25),m.arboles.some(a=>a.y>H*0.75)].every(Boolean),et+': el bosque no llega a todos los lados');
    let cruces=0;
    for(let i=6;i<m.curvas.length;i++)for(let k=0;k<96;k++){const a=m.curvas[i-1].puntos[k],b=m.curvas[i].puntos[k];if(Math.hypot(b[0]-m.centro.x,b[1]-m.centro.y)<=Math.hypot(a[0]-m.centro.x,a[1]-m.centro.y))cruces++;}
    assert.equal(cruces,0,et+': curvas de nivel cruzadas');
  }
});

test('casillas cuadradas de 1,5, 3 o 6 m: cubren el mapa sin sobrar, cada punto cae en su casilla y otra medida vuelve a 1,5 m',()=>{
  const mapas=[GM.generar('mazmorra',{},3),GM.generar('mazmorra',{estilo:'cueva',ancho:31,alto:23},3),GM.generar('campamento',{ancho:31,alto:25},3),GM.generar('asentamiento',{escala:'aldea',ancho:61,alto:47},3)];
  for(const m of mapas)for(const L of GM.CASILLAS_M){
    const T=GM.rejilla(m,L),{ancho,alto}=GM.metros(m),et=`${m.tipo} ${L} m`;
    assert.ok(T.casilla_m===L&&T.ancho===ancho&&T.alto===alto,et+': medidas de la rejilla');
    assert.equal(T.celdas.length,T.cols*T.filas,et+': no es un rectángulo de cols × filas');
    assert.ok(T.x0<=1e-9&&T.y0<=1e-9&&T.x0+T.cols*L>=ancho-1e-9&&T.y0+T.filas*L>=alto-1e-9,et+': la rejilla no cubre el mapa');
    assert.ok(T.x0>-L+1e-9&&T.y0>-L+1e-9&&T.x0+(T.cols-1)*L<ancho-1e-9&&T.y0+(T.filas-1)*L<alto-1e-9,et+': sobra una fila o columna fuera del mapa');
    assert.ok(T.celdas.every((c,i)=>c.col===i%T.cols&&c.fila===Math.floor(i/T.cols)&&Math.abs(c.x-(T.x0+(c.col+0.5)*L))<1e-9&&Math.abs(c.y-(T.y0+(c.fila+0.5)*L))<1e-9),et+': col, fila y centro no cuadran');
    for(let i=0;i<200;i++){
      const x=(i*7.31)%ancho,y=(i*3.77)%alto,k=T.celdaEn(x,y);
      assert.ok(Math.abs(x-k.x)<=L/2+1e-9&&Math.abs(y-k.y)<=L/2+1e-9,et+`: (${x}, ${y}) no cae en su casilla`);
    }
  }
  const m=mapas[0];
  for(const v of [2,0,'x',undefined,null])assert.equal(GM.rejilla(m,v).casilla_m,1.5,'medida no válida: '+v);
  assert.deepEqual([GM.rejilla(m,1.5).cols,GM.rejilla(m,3).cols,GM.rejilla(m,6).cols],[48,24,12],'una mazmorra de 72 m: 48, 24 y 12 columnas');
  assert.deepEqual(GM.metros(m),{ancho:72,alto:54});
  assert.throws(()=>GM.generar('hex',{},1),/desconocido/);
});

test('medidas para guardar el mapa como imagen con cuadrícula: píxeles del SVG, casilla y desplazamiento de la primera línea',()=>{
  for(const [tipo,p] of [['mazmorra',{}],['campamento',{}],['asentamiento',{escala:'aldea'}]])for(const L of GM.CASILLAS_M){
    const m=GM.generar(tipo,p,5),et=`${tipo} ${L} m`;
    const op={rejilla:true,casilla_m:L,casillaPx:20,pie:false},M=GM.medidas(m,op),T=GM.rejilla(m,L),svg=GM.svg(m,op);
    assert.ok(M.anchoM===T.ancho&&M.altoM===T.alto&&M.cols===T.cols&&M.filas===T.filas&&M.casilla_m===L,et+': medidas en metros');
    assert.ok(Math.abs(M.cuadricula.casilla-20)<1e-9&&Math.abs(M.pxPorM*L-20)<1e-9,et+': la casilla no mide 20 px');
    assert.ok(M.altoPx===M.mapaPx&&M.cuadricula.h===M.altoPx&&M.cuadricula.w===M.anchoPx,et+': sin pie, la imagen es justo el mapa');
    assert.ok(svg.includes(`width="${M.anchoPx}" height="${M.altoPx}"`),et+': el SVG no mide lo que dicen las medidas');
    // la primera línea de la cuadrícula: offx px desde el borde, dentro de una casilla
    const off=((T.x0%L)+L)%L;
    assert.ok(M.cuadricula.offx>=0&&M.cuadricula.offx<M.cuadricula.casilla&&Math.abs(M.cuadricula.offx-Math.round(off*M.pxPorM*100)/100)<1e-9,et+': desplazamiento de la cuadrícula');
    if(tipo!=='campamento')assert.ok(M.cuadricula.offx===0&&M.cuadricula.offy===0,et+': la rejilla debería empezar en la esquina');
    const conPie=GM.medidas(m,{casilla_m:L,anchoPx:900});
    assert.ok(conPie.anchoPx===900&&conPie.altoPx>conPie.mapaPx,et+': con pie, la franja suma al alto');
  }
  // campamento de 49 casillas: con 3 m la rejilla se centra en la hoguera y la primera línea cae a 2,25 m del borde
  const k=GM.medidas(GM.generar('campamento',{},1),{casilla_m:3,casillaPx:20,pie:false});
  assert.deepEqual([k.cols,k.filas,k.cuadricula.offx,k.cuadricula.offy],[25,25,15,15]);
});

test('SVG: la rejilla es una capa encima, la rosa va en la franja del pie con el norte arriba, todo en metros y sin pie no hay franja',()=>{
  const mapas=[GM.generar('mazmorra',{},2),GM.generar('mazmorra',{estilo:'cueva'},2),GM.generar('campamento',{},2),GM.generar('asentamiento',{escala:'aldea'},2),GM.generar('asentamiento',{escala:'pueblo',ancho:400,alto:150},2)];
  const rosaDe=s=>(s.match(/<g class="mp-rosa".*?<\/g>(?=<\/svg>)/)||[''])[0];
  for(const m of mapas)for(const estilo of ['esquematico','ilustrado','tinta'])for(const L of [null,1.5,6]){
    const op={estilo,rejilla:!!L,casilla_m:L||undefined},et=`${m.tipo} ${m.params.estilo||m.escala||''} ${estilo} ${L||'sin rejilla'}`;
    const con=GM.svg(m,op),sin=GM.svg(m,{...op,rosa:false});
    assert.equal((con.match(/class="mp-rosa"/g)||[]).length,1,et+': activa por defecto, debe haber una rosa');
    assert.equal(con,GM.svg(m,{...op,rosa:true}),et+': rosa:true no es lo de por defecto');
    assert.ok(!sin.includes('mp-rosa')&&sin===con.replace(rosaDe(con),''),et+': quitar la rosa cambia algo más que ella');
    const Lz=GM.lienzo(m),g=rosaDe(con);
    const letras=Object.fromEntries([...g.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"[^>]*>(\w+)<\/text>/g)].map(t=>[t[3],{x:+t[1],y:+t[2]}]));
    assert.ok(['N','E','S','O'].every(k=>letras[k])&&letras.N.y<letras.E.y&&letras.S.y>letras.E.y&&letras.E.x>letras.O.x,et+': letras de la rosa ausentes o mal orientadas');
    assert.ok([...g.matchAll(/(?:cy|y)="([-\d.]+)"/g)].map(v=>+v[1]).every(y=>y>Lz.mapa&&y<Lz.alto),et+': la rosa tapa el mapa');
    if(estilo==='ilustrado')assert.equal((g.match(/<path d="M[^"]*Z"/g)||[]).length,16,et+': en ilustrado faltan las puntas intermedias');
    // la barra de escala y el pie, en metros
    assert.match(con,/>\d+ m<\/text>/,et+': la barra de escala no va en metros');
    assert.ok(!/pies|\bft\b/.test(con),et+': aparecen pies');
    if(L){
      assert.ok(con.includes(`casillas de ${String(L).replace('.',',')} m`),et+': el pie no dice la casilla');
      const quita=s=>s.replace(/<g class="mp-rejilla"[^>]*>.*?<\/g>/,'').replace(/ · casillas de [\d,]+ m/,'');
      assert.equal(quita(con),GM.svg(m,{estilo}),et+': la rejilla cambia el dibujo del mapa');
    }
    const sinPie=GM.svg(m,{...op,pie:false});
    assert.ok(!sinPie.includes('mp-rosa')&&!sinPie.includes('semilla «')&&sinPie.includes(`viewBox="0 0 ${Lz.ancho} ${Lz.mapa}"`),et+': sin pie sigue la franja');
  }
  // los id internos llevan el prefijo pedido (varios SVG en una página)
  const m=mapas[3],a=GM.svg(m,{estilo:'ilustrado',prefijo:'gm2'});
  assert.ok(a.includes('id="gm2-marco"')&&a.includes('url(#gm2-i-difuso)')&&!a.includes('id="mp-'),'el prefijo no llega a los id');
  assert.ok(GM.svg(m,{prefijo:'"><x'}).includes('id="mp-marco"'),'un prefijo no válido se ignora');
});

test('tema Pintado: el mismo dibujo con la misma semilla, sin tocar el modelo; encima van los números y el nombre, y sin su imagen sale el Moderno',async()=>{
  const A=await import('../vendor/battlemat-atlas/atlas.min.js'),antes=globalThis.window;globalThis.window={GenMapas:GM};
  try{
    const {svgPintado}=await import('../js/mapas/generador-mapas-pintado.js');
    for(const [t,P] of [['mazmorra',{}],['mazmorra',{estilo:'cueva'}],['campamento',{rio:'si',terreno:'elevado',ancho:25,alto:25}],['campamento',{rio:'no',alrededor:'despejado',ancho:15,alto:15}],['asentamiento',{escala:'aldea',muralla:true,rio:true}],['asentamiento',{escala:'pueblo'}]])for(const s of [1,2]){
      const m=GM.generar(t,P,s),j=JSON.stringify(m),et=t+' '+JSON.stringify(P)+' '+s,d=svgPintado(m,A);
      assert.ok(d.startsWith('<svg')&&d.trimEnd().endsWith('</svg>'),et);assert.doesNotMatch(d,/NaN|undefined/,et);assert.equal(d,svgPintado(m,A),et+': no es determinista');assert.equal(JSON.stringify(m),j,et+': cambia el modelo');
      const F='data:image/jpeg;base64,AAAA',v=GM.svg(m,{estilo:'pintado',fondo:F});
      assert.equal(v.split(F).length,2,et);if(t==='mazmorra')assert.ok((v.match(/font-size="1.32"/g)||[]).length===m.salas.length,et+': los números de sala');if(t==='asentamiento')assert.ok(v.includes(' edificios</text>'),et);
      assert.equal(GM.svg(m,{estilo:'pintado'}),GM.svg(m,{estilo:'ilustrado'}),et+': sin imagen');
    }
  }finally{if(antes===undefined)delete globalThis.window;else globalThis.window=antes;}
});
