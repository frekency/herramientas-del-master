/* El tema «Pintado» del Generador de mapas: el mismo modelo que los demás temas (window.GenMapas), dibujado con las piezas de Battlemat Atlas
   (vendor/battlemat-atlas, licencia MIT), que se cargan la primera vez que hacen falta.
   Su dibujo es muy pesado para tenerlo vivo en la página (varios MB de SVG con filtros), así que se pasa a un lienzo y lo demás (cuadrícula, números, nombre y pie) lo
   pone encima GenMapas.svg con {estilo:'pintado', fondo: la imagen}.
     svgPintado(modelo, atlas)  → el SVG del mapa entero, sin nada de eso. Determinista: la misma semilla, el mismo dibujo
     pintado(modelo)            → promesa de un lienzo de como mucho LADO píxeles de lado. Guarda el último
   En la mazmorra y el campamento, una casilla de Atlas es una de 1,5 m; en el asentamiento, una celda de su plano son 9 m. */
const LADO=3072,CELDA_CIUDAD=9;
const GM=()=>window.GenMapas;
const grados=a=>a*180/Math.PI;

/* ---------- mazmorra ---------- */
function mazmorra(m,A){
  const W=m.ancho,H=m.alto,at=(x,y)=>x<0||y<0||x>=W||y>=H?0:m.celdas[y*W+x],r=A.rng(GM().azar.semillaNum(m.semilla)),{paint:P}=A;
  if(m.estilo==='cueva')return cueva(m,A,r);
  // el suelo, en tiras por filas, y las paredes: entre suelo y roca, y entre sala y pasillo donde no hay abertura (las secretas llevan pared)
  const rooms=[];for(let y=0;y<H;y++)for(let x=0;x<W;){if(!at(x,y)){x++;continue;}let b=x;while(b<W&&at(b,y))b++;rooms.push([x,y,b-x,1]);x=b;}
  const abre=new Set(m.aberturas.filter(a=>a.tipo!=='secreta').map(a=>[Math.min(a.x1,a.x2),Math.min(a.y1,a.y2),a.x1!==a.x2?'v':'h'].join())),L={v:new Map(),h:new Map()};
  const pared=(o,fija,k)=>{const M=L[o];if(!M.has(fija))M.set(fija,[]);M.get(fija).push(k);};
  for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){const c=at(x,y);
    if(at(x+1,y)!==c&&!abre.has([x,y,'v'].join()))pared('v',x+1,y);
    if(at(x,y+1)!==c&&!abre.has([x,y,'h'].join()))pared('h',y+1,x);}
  const edges=[];for(const o of ['v','h'])for(const [fija,ks] of L[o]){ks.sort((a,b)=>a-b);let a=ks[0],b=a;
    const cierra=()=>edges.push(o==='v'?{start:{x:fija,y:a},end:{x:fija,y:b+1}}:{start:{x:a,y:fija},end:{x:b+1,y:fija}});
    for(const k of ks.slice(1)){if(k!==b+1){cierra();a=k;}b=k;}cierra();}
  let doors='',over='';
  for(const a of m.aberturas)if(a.tipo==='puerta'){const v=a.x1!==a.x2;doors+=P.door(Math.max(a.x1,a.x2),Math.max(a.y1,a.y2),v,1);}
  for(const c of m.columnas)over+=P.pillar(c.x+.5,c.y+.5);
  for(const id of new Set([m.entrada,m.salida]))if(id>=0){const s=m.salas[id];over+=P.stairs(s.x,s.y+s.h-2,2,1,'e');}
  return P.stoneMap({plan:{cols:W,rows:H,rooms,isFloor:(x,y)=>!!at(x,y),edges},seed:Math.floor(r()*1e6),doors,over});
}
function cueva(m,A,r){
  const {paint:P}=A,C=P.CELL,K=GM().CASILLA_TRAZADO,W=m.ancho*C,H=m.alto*C,f=n=>Math.round(n*10)/10,todo=`<rect width="${W}" height="${H}"`;
  const d=GM().contornoCueva(m).map(a=>a.map(([x,y],i)=>(i?'L':'M')+f(x/K*C)+' '+f(y/K*C)).join('')+'Z').join('');
  let suelo='',encima='';
  for(let y=0;y<m.alto;y++)for(let x=0;x<m.ancho;x++){if(!m.celdas[y*m.ancho+x])continue;
    const q=r();if(q<.1)suelo+=P.rubble(x+.2+r()*.6,y+.2+r()*.6,r,2+Math.floor(r()*4),.22);
    else if(q<.2)suelo+=`<ellipse cx="${f((x+r())*C)}" cy="${f((y+r())*C)}" rx="${f(20+r()*45)}" ry="${f(14+r()*30)}" fill="#1d1610" opacity="${f(.1+r()*.15)||.1}" filter="url(#soft)"/>`;}
  for(const c of m.columnas)encima+=P.boulder(c.x+.5,c.y+.5,.36+r()*.1,r,{hue:28,sat:10,light:52});
  for(const id of new Set([m.entrada,m.salida]))if(id>=0){const s=m.salas[id];if(s.escalera)encima+=P.stairs(s.escalera.x,s.escalera.y,2,1,'e');}
  return A.hoja(m.ancho,m.alto,`<clipPath id="suelo"><path d="${d}" clip-rule="evenodd"/></clipPath>
  ${todo} fill="#121116"/>${todo} filter="url(#rock)"/>
  <path d="${d}" filter="url(#softer)" fill="none" stroke="#57493f" stroke-width="120" opacity=".55"/>
  <g filter="url(#wobble)" fill="none" stroke-linejoin="round"><path d="${d}" stroke="#0c0a09" stroke-width="58"/><path d="${d}" stroke="#4d443d" stroke-width="46"/><path d="${d}" stroke="#62574d" stroke-width="30" stroke-dasharray="70 34 40 22" opacity=".8"/></g>
  ${todo} filter="url(#grain)" opacity=".35"/>
  <path d="${d}" fill="#83705a" fill-rule="evenodd"/>
  <g clip-path="url(#suelo)">${todo} filter="url(#mottle)" opacity=".5"/>${todo} filter="url(#light)" opacity=".16"/>${todo} filter="url(#grain)" opacity=".55"/>
    ${suelo}<path d="${d}" filter="url(#soft)" fill="none" stroke="#000" stroke-width="46" opacity=".6"/></g>
  <path d="${d}" fill="none" stroke="#0a0807" stroke-width="12" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8b7c6c" stroke-width="3.5" stroke-linejoin="round" opacity=".7"/>
  ${encima}${todo} fill="url(#vignette)"/>`);
}

/* ---------- campamento ---------- */
const BOSQUES=[['broadleaf','broadleaf','oak'],['fir','fir','broadleaf'],['broadleaf','birch','broadleaf']];
function campamento(m,A){
  const {paint:P}=A,K=GM().CASILLA_TRAZADO,s=GM().azar.semillaNum(m.semilla),e=l=>l.map(([x,y])=>[x/K,y/K]),L=[];
  const pon=(kind,o,x={})=>L.push({kind,x:o.x/K,y:o.y/K,...('r' in o?{r:o.r/K}:{}),seed:A.seedAt(o.x,o.y,s%9973),...x});
  // el otero: cada curva, un escalón de sombra hacia fuera
  for(const c of m.curvas)L.push({kind:'contour',line:e([...c.puntos,c.puntos[0]])});
  L.push({kind:'road',line:e(m.sendero.puntos),width:m.sendero.ancho/K,seed:s%983});
  const debajo=L.splice(0);
  if(m.rio)L.push({kind:'pool',area:e(banda(m.rio.puntos,m.rio.ancho)),seed:s%991});
  pon('fire',{x:m.fogata.x,y:m.fogata.y},{lit:true});
  const C=m.centro,TELAS=['#b7a37a','#a89a86','#9c9a6c','#a9896a'];
  for(const [i,t] of m.tiendas.entries())
    if(t.tipo==='tienda')pon('tent',{x:t.x,y:t.y},{tent:'ridge',w:t.h/K,d:t.w/K,color:TELAS[(s+i)%4],worn:.3,turn:grados(Math.atan2(C.y-t.y,C.x-t.x))-90});   // la boca, hacia el fuego
    else pon('bedroll',{x:t.x,y:t.y},{turn:grados(t.ang)});
  for(const a of m.asientos)if(a.tipo==='tronco')pon('log',{x:a.x,y:a.y,r:a.w/2},{turn:grados(a.ang)});else pon('boulder',{x:a.x,y:a.y,r:a.w/2},{hue:34,sat:8,light:54});
  if(m.lena)for(const k of [-1,0,1])pon('log',{x:m.lena.x-Math.sin(m.lena.ang)*k*.3,y:m.lena.y+Math.cos(m.lena.ang)*k*.3,r:.6},{turn:grados(m.lena.ang)});
  for(const [i,b] of m.bultos.entries())if(i%3)pon('sack',{x:b.x,y:b.y},{turn:(s+i*70)%360});else pon('barrel',b);
  for(const q of m.rocas)pon('boulder',q,{hue:34,sat:8,light:50});
  for(const [i,q] of m.matas.entries())pon(i%3?'fern':'heath',q);
  const B=BOSQUES[s%3];for(const [i,a] of m.arboles.entries())pon('tree',a,{tree:B[A.seedAt(a.x,a.y,i)%3]});
  return P.fieldMap({cols:m.ancho/K,rows:m.alto/K,ground:'grass',seed:s%9973,body:P.scene(debajo)+claro(e(m.claro.puntos),m,P,A.rng(s+1))+P.scene(L)});
}
// el claro: tierra pisada, que se deshace en la hierba por el borde, con alguna piedrecita
function claro(p,m,P,r){
  const C=P.CELL,K=GM().CASILLA_TRAZADO,todo=`<rect width="${m.ancho/K*C}" height="${m.alto/K*C}"`,d=p.map(([x,y],i)=>(i?'L':'M')+Math.round(x*C)+' '+Math.round(y*C)).join('')+'Z';
  const X=p.map(q=>q[0]),Y=p.map(q=>q[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0;let g='';
  for(let i=0;i<w*h/7;i++){const x=x0+r()*w,y=y0+r()*h;if(GM().geo.dentroPoli(x,y,p))g+=P.rubble(x,y,r,1+Math.floor(r()*3),.16);}
  return `<mask id="claro"><path d="${d}" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round" filter="url(#wobble)"/></mask><path d="${d}" fill="#6b5534" stroke="#6b5534" stroke-width="60" stroke-linejoin="round" filter="url(#softer)" opacity=".6"/>
  <path d="${d}" fill="#86693f" stroke="#86693f" stroke-width="16" stroke-linejoin="round" filter="url(#wobble)" opacity=".92"/><g mask="url(#claro)">${todo} filter="url(#mottle)" opacity=".3"/>${todo} filter="url(#grain)" opacity=".4"/></g>${g}`;
}
// el contorno de una línea con ese ancho
function banda(p,ancho){
  const a=[],b=[];p.forEach(([x,y],i)=>{const [ax,ay]=p[Math.max(0,i-1)],[bx,by]=p[Math.min(p.length-1,i+1)],l=Math.hypot(bx-ax,by-ay)||1,u=-(by-ay)/l*ancho/2,v=(bx-ax)/l*ancho/2;a.push([x+u,y+v]);b.unshift([x-u,y-v]);});
  return [...a,...b];
}

/* ---------- asentamiento ---------- */
const TEJADOS=[['terracotta',.5],['shingle',.72],['slate',.88],['thatch',1]],TEJADOS_ALDEA=[['thatch',.55],['shingle',.85],['terracotta',1]];
function asentamiento(m,A){
  const U=CELDA_CIUDAD,C=50,s=GM().azar.semillaNum(m.semilla),r=A.rng(s),e=l=>l.map(([x,y])=>[x/U,y/U]),f=n=>Math.round(n*10)/10,G=GM().geo;
  const T=[],marca=(p,svg,alto,ex={})=>{const X=p.map(q=>q[0]),Y=p.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);return {marks:[{x:(x0+x1)/2,y:y1,w:x1-x0,h:y1-y0,svg,shade:A.shadeOf([p],alto),...ex}]};};
  const linea=(p,cierra)=>p.map(([x,y],i)=>(i?'L':'M')+f(x*C)+' '+f(y*C)).join('')+(cierra?'Z':''),trazo=(d,w,c,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"${x}/>`;
  const tono=m.escala==='aldea'?'earth':'cobbles',piso=A.PAVED[tono],TINTA='#231a12';
  // el casco, algo más pisado; los campos
  T.push({land:`<path d="${linea(e(m.contorno),true)}" fill="#dccfa9" opacity=".45"/>`});
  for(const c of m.campos)T.push(A.fields(e(G.esquinas(c)),{size:4,seed:Math.floor(r()*1e6)}));
  if(m.rio)T.push(A.canal(e(m.rio.puntos),{width:m.rio.ancho/U,banks:'earth',bend:true,seed:s%997}));
  // las calles y la plaza, de una vez: primero todos los bordes y luego todos los suelos, para que se junten sin costuras
  const calles=m.calles.map(c=>({l:e(c.puntos),w:c.ancho/U*C})),pz=m.plaza,plaza=pz&&(pz.forma==='circulo'?Array.from({length:40},(_,i)=>[(pz.x+pz.r*Math.cos(i/40*2*Math.PI))/U,(pz.y+pz.r*Math.sin(i/40*2*Math.PI))/U]):e(G.esquinas({x:pz.x,y:pz.y,w:pz.r*2,h:pz.r*2,ang:pz.ang})));
  T.push({ways:calles.map(c=>trazo(linea(c.l),c.w+2.4,tono==='earth'?'#a58955':TINTA)).join('')+(plaza?trazo(linea(plaza,true),2.6,TINTA):'')
    +calles.map(c=>trazo(linea(c.l),c.w,piso.fill)).join('')+calles.map((c,i)=>A.paving(c.l,c.w/C,{kind:tono,seed:i+1})).join('')
    +(plaza?`<path d="${linea(plaza,true)}" fill="${A.PAVED.flags.fill}"/><g opacity=".55">${losas(plaza,C,A.PAVED.flags.ink,f)}</g>`:'')});
  for(const p of m.puentes)T.push(A.bridge(p.x/U,p.y/U,grados(p.ang),{length:p.largo/U,width:p.ancho/U,kind:m.escala==='ciudad'?'stone':'timber'}));
  if(m.muralla){const w=m.muralla,p=e(w.puntos);
    if(w.tipo==='muralla'){
      T.push(A.wall(p,{closed:true,width:w.grosor/U,towers:false,gates:w.puertas.map(q=>({at:[q.x/U,q.y/U],width:q.ancho/U})),cover:'slate'}));
      for(const [x,y] of w.torres)T.push(A.turret(x/U,y/U,2.9/U));
    }else{   // empalizada: postes a lo largo del trazado, abierta en las puertas
      let n='';const c=[...p,p[0]];
      for(let i=0;i+1<c.length;i++){const [a,b]=[c[i],c[i+1]],k=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.11));
        for(let j=0;j<k;j++){const x=a[0]+(b[0]-a[0])*j/k,y=a[1]+(b[1]-a[1])*j/k;if(w.puertas.some(q=>Math.hypot(q.x/U-x,q.y/U-y)<q.ancho/U/2))continue;n+=`<circle cx="${f(x*C)}" cy="${f(y*C)}" r="3.4"/>`;}}
      T.push({ways:`<g fill="${TINTA}" opacity=".3" transform="translate(3 4)">${n}</g><g fill="#9a7348" stroke="${TINTA}" stroke-width="1.1">${n}</g>`});
      for(const q of w.puertas)for(const k of [-1,1])T.push(A.turret((q.x+Math.cos(q.ang)*k*(q.ancho/2+1))/U,(q.y+Math.sin(q.ang)*k*(q.ancho/2+1))/U,.17,{kind:'square',cover:'shingle',turn:grados(q.ang)}));
    }}
  // los edificios: su planta exacta (es la de las paredes del plano), con el caballete a lo largo
  const cubre=m.escala==='aldea'?TEJADOS_ALDEA:TEJADOS;
  for(const b of m.edificios){const E=e(G.esquinas(b)),[a0,b0,c0,d0]=E,z=r(),templo=b.tipo==='templo',cover=templo?'slate':cubre.find(q=>z<=q[1])[0],seed=Math.floor(r()*1e9);
    let svg=A.roof([c0,d0,a0,b0],{cover,shape:templo||r()<.78?'gabled':'hipped',seed});
    const x=b.x/U,y=b.y/U,L=Math.max(b.w,b.h)/U/2,S=Math.min(b.w,b.h)/U/2,g=b.w>=b.h?b.ang:b.ang+Math.PI/2;
    if(templo)svg+=A.dome(x+Math.cos(g)*(L-S*.75),y+Math.sin(g)*(L-S*.75),S*.58,{cover:'copper'});
    else if(r()<.7){const k=(r()<.5?-1:1)*L*.55,q=S*.3;svg+=A.chimney(x+Math.cos(g)*k-Math.sin(g)*q,y+Math.sin(g)*k+Math.cos(g)*q,b.ang,.1);}
    T.push(marca(E,svg,templo?.55:.26));}
  for(const p of m.puestos)T.push(A.stall(p.x/U,p.y/U,{turn:grados(p.ang),w:p.w/U,d:p.h/U,seed:Math.floor(r()*1e6)}));
  if(m.pozo)T.push(m.pozo.tipo==='fuente'?A.fountain(m.pozo.x/U,m.pozo.y/U,.36):A.well(m.pozo.x/U,m.pozo.y/U,{size:.3}));
  for(const a of m.arboles)T.push(A.tree(a.x/U,a.y/U,a.r*1.15/U,{kind:r()<.3?'fir':'oak',seed:Math.floor(r()*1e9)}));
  return A.townMap({cols:m.ancho/U,rows:m.alto/U,parts:T,ground:'meadow',frame:false,aged:false,seed:s%997});
}
// las losas de la plaza: hiladas a media losa, recortadas a ojo (solo las que caen enteras dentro)
function losas(p,C,tinta,f){
  const X=p.map(q=>q[0]),Y=p.map(q=>q[1]),D=(x,y)=>GM().geo.dentroPoli(x,y,p),P=.24;let d='',j=0;
  for(let y=Math.min(...Y);y<Math.max(...Y);y+=P,j++)for(let x=Math.min(...X)+(j%2)*P*.7;x<Math.max(...X);x+=P*1.4)if([[0,0],[P*1.4,0],[0,P],[P*1.4,P]].every(([u,v])=>D(x+u,y+v)))d+=`M${f(x*C)} ${f(y*C)}h${f(P*1.4*C)}v${f(P*C)}`;
  return `<path d="${d}" fill="none" stroke="${tinta}" stroke-width=".9"/>`;
}

/* ---------- a un lienzo ---------- */
const svgPintado=(m,A)=>({mazmorra,asentamiento,campamento})[m.tipo](m,A);
let atlas=null,ult={m:null,p:null};
const carga=()=>atlas||(atlas=import('/vendor/battlemat-atlas/atlas.min.js').catch(e=>{atlas=null;throw e;}));   // si falla (sin red), se vuelve a intentar
function pintado(m){
  if(ult.m===m)return ult.p;
  const p=(async()=>{
    const svg=svgPintado(m,await carga()),{ancho,alto}=GM().metros(m),k=LADO/Math.max(ancho,alto),u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try{const im=new Image();await new Promise((ok,ko)=>{im.onload=ok;im.onerror=()=>ko(new Error('svg'));im.src=u;});const c=document.createElement('canvas');c.width=Math.round(ancho*k);c.height=Math.round(alto*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c;}
    finally{URL.revokeObjectURL(u);}
  })();
  ult={m,p};p.catch(()=>{if(ult.p===p)ult={m:null,p:null};});return p;
}
export {svgPintado,pintado,LADO};
