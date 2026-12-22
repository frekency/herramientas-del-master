
/* Fondo de todas las páginas: una carta de cartógrafo dibujada en SVG (sustituye a la mesa de madera). Sale de las propuestas de
   prototipos/fondos-catalogo.html: la base de «Carta de cartógrafo» (mar, curvas de nivel, rejilla, rosa de los vientos y grano) con el
   continente de «Mapa del reino» encima (costa, montañas, bosques, ríos, camino y poblaciones), más hojas de personaje y dados de línea.
   Puro y determinista: no lee la página ni usa Math.random ni la hora; misma entrada → misma cadena. Todo va en un viewBox de 1600×1000
   que se recorta («slice») a la ventana. Los libros tapan el centro: lo que cuenta algo (cartela, rosa, poblaciones, hojas, dados,
   misiones) va en la corona que se ve, sobre todo la columna derecha (junto a las cintas de los libros) y la izquierda; el centro es
   terreno. Arriba manda la barra y abajo, bajo los libros, escribe la app (línea de la app de escritorio, pie legal, «Historial»): esas
   dos franjas son solo terreno y van veladas.

   FondoMapa.construir(datos, opciones) → cadena HTML para #fondo, en este orden: dos <svg class="fm-svg"> con una capa de CSS en medio:
     .fm-base  lo quieto (mar, tierras, relieve, poblaciones, cartela, hojas, dados y los filtros de curvas y grano)
     .fm-velo  oscurece arriba, abajo y los bordes (el texto de la app que cae encima sigue ≥ 4,5:1)
     .fm-anim  lo que puede moverse, sin filtros: la ruta (.fm-ruta), la rosa (.fm-rosa) y las marcas (.fm-marca); lo anima el CSS

   datos (todo opcional; vacío o ausente → «Tierras por descubrir», con nombres de relleno). Lo rellena fondoDatos() en la app:
     semilla  texto o número: el continente de la campaña (el id de la campaña activa). Misma semilla → mismo dibujo; sin ella, 'hdm'.
     nombre   texto: el rótulo de la cartela (columna derecha, hasta dos líneas). Por defecto «Tierras por descubrir».
     fecha    texto: la fecha del calendario (Harptos) bajo el nombre, o ''.
     lugares  [{nombre, clase, padre}] (o solo el nombre): las poblaciones del mapa (hasta 14; si no hay ninguna, ocho de relleno).
              clase es libre y elige el símbolo: ciudad|capital|puerto|metrópoli → ciudad; castillo|fortaleza|torre|alcázar → castillo;
              mazmorra|cueva|ruina|guarida|cripta|templo → mazmorra; bosque|selva|arboleda… → bosque; montaña|monte|pico|sierra|volcán
              → montaña; región|reino|comarca|provincia|tierra|país → rótulo de región (sin punto, en el centro); lo demás (aldea, posada,
              paraje…), pueblo. padre: el nombre de otro lugar; se dibuja cerca de él (y sus hijos, cerca de ellos). Cada lugar prefiere su
              sitio por hash(nombre) sobre los candidatos de la semilla, primero en la corona que se ve; los rótulos no se pisan ni entran
              en lo reservado. Los que no quepan entre los 14 se cuentan en la cartela («y N lugares más»).
     ruta     [nombre]: los lugares de las sesiones jugadas, en orden. Ruta punteada entre ellos y una X en el último (sin ruta, una de
              muestra). Los nombres que no estén en lugares se añaden como pueblos.
     grupo    {lugar, miembros:[{nombre, clase, nivel}]}: una marca que late en su lugar; «El grupo: <lugar>» y los miembros en la
              cartela (el lugar casi siempre cae bajo los libros: así se lee igual).
     misiones [{nombre, estado}]: estado pendiente|activa|completada|fallida. Hasta 4 (antes las activas), bajo la cartela.
     pjs      [{nombre, clase, especie, nivel, ca, pg, pgMax, car:{fue,des,con,int,sab,car}}]: hasta dos hojas en los márgenes; sin
              pjs, dos hojas de muestra.
   opciones: {id} prefijo de los ids internos del SVG (filtros, recortes, trazos; por defecto 'fm'), por si hubiera dos cartas en la página.

   FondoMapa.datosPublicos(items, fichas, ctx) → los datos de arriba sacados de la campaña, SIEMPRE con lo que vería un jugador, también
   si quien mira es el máster (el fondo se ve en pantallas compartidas y con «Ver como jugador»). Puro: items = notas de la campaña (CP),
   fichas = personajes de la campaña (PJC), ctx = {semilla, nombre, fecha, clases:{clave: nombre de la clase}}.
   Copia las reglas de scPub (lo que se publica por tipo): un lugar sale si es visible (visibilidad jugadores/enlace) o el máster le puso
   texto público o enseña su mapa (entonces sin «Dentro de», que no se publica); la ruta, de las escenas marcadas como visibles de las
   sesiones jugadas, por fecha; una misión, si es visible o tiene texto público u objetivos visibles (su estado solo si se enseña;
   completadas y fallidas no salen); de las fichas, solo las activas y solo nombre, clase, especie y nivel. Nunca lee textos, secretos,
   resúmenes, estadísticas, notas del máster ni imágenes: solo nombres, clases y estados. */
window.FondoMapa=(()=>{
'use strict';
const W=1600,H=1000;
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.codePointAt(0),16777619);return h>>>0;};   // FNV-1a de 32 bits
const f1=n=>Math.round(n*10)/10;
const limpia=(s,n)=>{s=String(s==null?'':s).replace(/\s+/g,' ').trim();return n&&s.length>n?s.slice(0,n-1).trimEnd()+'…':s;};
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const T=(s,n)=>esc(limpia(s,n));
const lista=v=>Array.isArray(v)?v.filter(x=>x!=null):[];
const num=v=>{const n=typeof v==='number'?v:parseFloat(v);return Number.isFinite(n)?n:null;};
const TINTA='#d4b06a',RUBRICA='#e0906a',CREMA='#f1e3bd',SOMBRA='#17110a',MAR='#1b2628',TIERRA='#3a2f21';
const RELLENO=['Alba Gris','Roca Hueca','Valdora','Puerto Ceniza','Villa Brezo','Colmillo','Torre del Cuervo','Paso Largo','Vado Hondo','Las Zarzas','Marjal','Peñaclara'];
const REGIONES=['Las Tierras Medias','Montes del Ocaso','Marca del Norte','Los Llanos Rotos','Valle Umbrío','Terra Ignota'];
const HOJAS=[{nombre:'Aria Vientoalto',clase:'Maga',especie:'elfa',nivel:7,ca:15,pg:38,pgMax:42,car:{fue:10,des:14,con:12,int:18,sab:14,car:12}},
  {nombre:'Borin Yunquefuerte',clase:'Guerrero',especie:'enano',nivel:5,ca:18,pg:44,pgMax:49,car:{fue:17,des:10,con:16,int:9,sab:12,car:8}}];
/* lo que tapa o reserva la corona (x0,y0,x1,y1): ahí no van poblaciones. Arriba manda la barra. Abajo, bajo los libros, la app escribe
   (la línea de la app de escritorio, el pie legal, «Historial»): esa franja es solo terreno. La columna derecha (de 1396 al borde, lo que
   se ve junto a las cintas a 1440 y a 1920 px) lleva, de arriba abajo, dados, una hoja, la cartela, las misiones y la rosa; la izquierda,
   un d20, la otra hoja y dos d6 */
const RESERVA=[[0,0,W,175],[0,790,W,H],[1396,130,W,H],[40,160,160,272],[-60,330,185,620],[0,640,170,790]];
const reservado=(x,y,m=0)=>RESERVA.some(([a,b,c,d])=>x>a-m&&x<c+m&&y>b-m&&y<d+m);
// qué se ve: 3 en las franjas de los lados, 1 cerca de ellas (se ve en el combate, cuya hoja es más estrecha, y en ventanas anchas); el centro (0) queda bajo los libros
const puntua=(x,y)=>x<240||x>1350?3:x<420||x>1180?1:0;
// corta un texto en líneas de hasta «max» letras (como mucho n; la última, con «…» si sobra)
const parte=(s,max,n)=>{const o=[];let l='';for(const p of s.split(' ')){if(!l)l=p;else if((l+' '+p).length<=max)l+=' '+p;else{o.push(l);l=p;}}if(l)o.push(l);
  const r=o.map(x=>x.length>max?x.slice(0,max-1)+'…':x);if(r.length>n){r.length=n;r[n-1]=(r[n-1].length>max-1?r[n-1].slice(0,max-1):r[n-1])+'…';}return r;};
const tipo=c=>{c=String(c||'').toLowerCase();
  return /regi[oó]n|reino|comarca|provincia|tierra|pa[ií]s/.test(c)?'region':/castillo|fortaleza|torre|alc[aá]zar|ciudadela|fuerte|basti[oó]n/.test(c)?'castillo':/ciudad|capital|puerto|metr[oó]poli/.test(c)?'ciudad'
    :/mazmorra|cueva|ruina|guarida|cripta|templo/.test(c)?'mazmorra':/bosque|selva|arboleda|floresta|espesura/.test(c)?'bosque':/monta[ñn]a|monte|pico|sierra|cordillera|volc[aá]n/.test(c)?'montana':'pueblo';};

/* dados de línea (del prototipo): d20 de frente (hexágono, triángulo y aristas) y d6 con sus puntos */
const d20=(x,y,r,rot,atr,t='')=>{
  const pt=(deg,rad)=>{const a=deg*Math.PI/180;return `${f1(x+rad*Math.cos(a))} ${f1(y+rad*Math.sin(a))}`;};
  let h='';for(let k=0;k<6;k++)h+=(k?'L':'M')+pt(k*60,r);h+='Z';
  const tri=`M${pt(-90,r*.55)}L${pt(30,r*.55)}L${pt(150,r*.55)}Z`;
  let li='';[-90,30,150].forEach(a=>{[a-30,a+30].forEach(u=>{li+=`M${pt(a,r*.55)}L${pt(u,r)}`;});});
  return `<g transform="rotate(${rot} ${x} ${y})"><g ${atr} stroke-linejoin="round" stroke-linecap="round"><path d="${h}"/><path d="${tri}"/><path d="${li}" fill="none"/></g>${t?`<text x="${x}" y="${f1(y+r*.17)}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="${f1(r*.42)}" fill="${TINTA}" stroke="none">${t}</text>`:''}</g>`;
};
const PIPS={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
const d6=(x,y,t,rot,n,c,w=1.8)=>`<g transform="rotate(${rot} ${x} ${y})"><rect x="${f1(x-t/2)}" y="${f1(y-t/2)}" width="${t}" height="${t}" rx="${f1(t*.2)}" fill="none" stroke="${c}" stroke-width="${w}"/>${PIPS[n].map(([a,b])=>`<circle cx="${f1(x+a*t*.25)}" cy="${f1(y+b*t*.25)}" r="${f1(t*.065)}" fill="${c}"/>`).join('')}</g>`;

/* hoja de personaje de línea (centrada en 0,0): nombre, clase, retrato, seis características, CA, PG y habilidades */
const modTxt=v=>{const n=num(v);if(n===null)return '—';const m=Math.floor((n-10)/2);return (m<0?'−':'+')+Math.abs(m);};
const hoja=(w,h,c,papel,p)=>{
  const x0=-w/2,y0=-h/2,m=w*.07,t=(x,y,tam,s,extra='')=>`<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(tam)}" fill="${c}" ${extra}>${s}</text>`;
  const car=p.car&&typeof p.car==='object'?p.car:{};
  const niv=num(p.nivel),sub=[limpia(p.clase,14),limpia(p.especie,12),niv!==null?'nivel '+niv:''].filter(Boolean).join(' · ');
  const ca=num(p.ca),pg=num(p.pg),pgm=num(p.pgMax);
  let o=`<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" fill="${papel}" stroke="${c}" stroke-width="1.8"/>`;
  o+=t(x0+m,y0+m+w*.08,w*.085,T(p.nombre,18)||'Aventurero','font-family="Georgia,serif" font-style="italic" font-weight="700"');
  o+=t(x0+m,y0+m+w*.15,w*.045,esc(sub),'font-family="Inter,system-ui,sans-serif" opacity=".8"');
  o+=`<circle cx="${f1(x0+w-m-w*.09)}" cy="${f1(y0+m+w*.08)}" r="${f1(w*.09)}" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M${f1(x0+w-m-w*.15)} ${f1(y0+m+w*.15)}q${f1(w*.06)} ${f1(-w*.1)} ${f1(w*.12)} 0" fill="none" stroke="${c}" stroke-width="1.3"/>`;
  o+=`<path d="M${f1(x0+m)} ${f1(y0+h*.2)}H${f1(x0+w-m)}" stroke="${c}" stroke-width="1.2" opacity=".7"/>`;
  [['FUE','fue'],['DES','des'],['CON','con'],['INT','int'],['SAB','sab'],['CAR','car']].forEach(([n,k],i)=>{
    const by=y0+h*.235+i*h*.118;
    o+=`<rect x="${f1(x0+m)}" y="${f1(by)}" width="${f1(w*.22)}" height="${f1(h*.105)}" rx="5" fill="none" stroke="${c}" stroke-width="1.5"/>`;
    o+=t(x0+m+w*.11,by+h*.036,w*.042,n,'text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700"');
    o+=t(x0+m+w*.11,by+h*.092,w*.08,modTxt(car[k]),'text-anchor="middle" font-family="Georgia,serif" font-weight="700"');
  });
  const cx=x0+m+w*.3,cw=w-2*m-w*.3;
  o+=`<path d="M${f1(cx+2)} ${f1(y0+h*.235)}h${f1(w*.13)}v${f1(h*.07)}q${f1(-w*.065)} ${f1(h*.05)} ${f1(-w*.13)} 0Z" fill="none" stroke="${c}" stroke-width="1.5"/>`+t(cx+w*.066+2,y0+h*.29,w*.07,ca===null?'—':String(ca),'text-anchor="middle" font-family="Georgia,serif" font-weight="700"');
  o+=`<rect x="${f1(cx+w*.17)}" y="${f1(y0+h*.235)}" width="${f1(cw-w*.17)}" height="${f1(h*.07)}" rx="4" fill="none" stroke="${c}" stroke-width="1.5"/>`+t(cx+w*.17+(cw-w*.17)/2,y0+h*.283,w*.05,'PG '+(pg===null?'—':pg+(pgm!==null?' / '+pgm:'')),'text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700"');
  for(let i=0;i<9;i++){const ly=y0+h*.35+i*h*.066;o+=`<circle cx="${f1(cx+5)}" cy="${f1(ly)}" r="${f1(w*.02)}" fill="${c}" fill-opacity="${i%3===0?.9:0}" stroke="${c}" stroke-width="1.1"/><path d="M${f1(cx+14)} ${f1(ly+4)}H${f1(cx+cw-w*(.04+(i%4)*.05))}" stroke="${c}" stroke-width="1" opacity=".55"/>`;}
  return o;
};

/* una tierra: contorno ondulado (armónicos con fases al azar) y su prueba de «dentro», con margen m */
const tierra=(R,cx,cy,rx,ry,fino,n)=>{
  const ph=Array.from({length:7},()=>R()*6.283);
  const radio=a=>1+.12*Math.sin(2*a+ph[0])+.09*Math.sin(3*a+ph[1])+.07*Math.sin(5*a+ph[2])+.05*Math.sin(8*a+ph[3])+fino*(Math.sin(17*a+ph[4])*.5+Math.sin(29*a+ph[5])*.35+Math.sin(43*a+ph[6])*.25);
  let d='';
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=radio(a);d+=(i?'L':'M')+f1(cx+rx*k*Math.cos(a))+' '+f1(cy+ry*k*Math.sin(a));}
  const dentro=(x,y,m=0)=>{const dx=(x-cx)/rx,dy=(y-cy)/ry;return Math.hypot(dx,dy)<radio(Math.atan2(dy,dx))-m;};
  return {d:d+'Z',dentro,cx,cy};
};

function construir(datos,opciones){
  const D=datos&&typeof datos==='object'?datos:{},O=opciones&&typeof opciones==='object'?opciones:{};
  const id=/^[a-z][\w-]{0,20}$/i.test(O.id||'')?O.id:'fm';
  const semilla=limpia(D.semilla,200)||'hdm';
  const R=mulberry(hash(semilla)),rr=(a,b)=>a+(b-a)*R(),ent=(a,b)=>Math.floor(rr(a,b+1));
  const baraja=arr=>{const o=arr.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[o[i],o[j]]=[o[j],o[i]];}return o;};

  // —— tierras: el continente, con la costa pasando por la corona, y dos islas en esquinas al azar ——
  const tierras=[tierra(R,800+rr(-40,40),490+rr(-25,25),rr(650,720),rr(400,450),.014,360)];
  baraja([[170,900],[1450,120],[150,130],[1460,910]]).slice(0,2).forEach(([x,y])=>tierras.push(tierra(R,x+rr(-40,40),y+rr(-30,30),rr(110,170),rr(70,110),.02,200)));
  const enTierra=(x,y,m=.05)=>tierras.some(t=>t.dentro(x,y,m));
  const alAzar=m=>{for(let i=0;i<3000;i++){const x=rr(0,W),y=rr(0,H);if(enTierra(x,y,m))return [x,y];}return [800,500];};

  // —— relieve: montañas (un trazo para el relleno, otro para la sombra y otro para el contorno), bosques y ríos ——
  const sierras=Array.from({length:8},()=>alAzar(.12));
  let montes='',sombras='';
  sierras.forEach(([sx,sy])=>{for(let i=0;i<12;i++){const x=sx+(R()+R()+R()-1.5)*130,y=sy+(R()+R()-1)*70,k=rr(.8,1.5);if(!enTierra(x,y,.05))continue;
    const w=13*k,h=20*k;montes+=`M${f1(x-w)} ${f1(y)}L${f1(x)} ${f1(y-h)}L${f1(x+w)} ${f1(y)}Z`;sombras+=`M${f1(x)} ${f1(y-h)}L${f1(x+w)} ${f1(y)}L${f1(x+w*.2)} ${f1(y)}Z`;}});
  let bosques='';
  Array.from({length:9},()=>alAzar(.1)).forEach(([bx,by])=>{for(let i=0;i<20;i++){const x=bx+(R()+R()-1)*130,y=by+(R()+R()-1)*80;if(!enTierra(x,y,.04))continue;const h=rr(11,17);
    bosques+=`M${f1(x)} ${f1(y-h)}L${f1(x+h*.36)} ${f1(y)}L${f1(x-h*.36)} ${f1(y)}Z`;}});
  let rios='';
  sierras.slice(0,6).forEach(([sx,sy])=>{const t=tierras.find(t=>t.dentro(sx,sy))||tierras[0];let a=Math.atan2(sy-t.cy,sx-t.cx)+rr(-.5,.5),x=sx,y=sy;rios+=`M${f1(x)} ${f1(y)}`;
    for(let i=0;i<90&&enTierra(x,y,-.02);i++){a+=rr(-.34,.34);x+=Math.cos(a)*14;y+=Math.sin(a)*14;rios+=`L${f1(x)} ${f1(y)}`;}});

  // —— lugares: los de la campaña (y los de la ruta y el grupo que falten) o, sin ninguno, ocho de relleno ——
  const norm=l=>typeof l==='string'?{nombre:l}:l&&typeof l==='object'?l:{};
  const clave=s=>limpia(s).toLowerCase();
  const lug=[],vistos=new Set();
  const mete=l=>{const n=limpia(l.nombre,24),k=clave(n);if(!n||vistos.has(k))return;vistos.add(k);lug.push({nombre:n,tipo:tipo(l.clase),padre:clave(l.padre)});};
  lista(D.lugares).map(norm).forEach(mete);
  const ruta=lista(D.ruta).map(x=>limpia(typeof x==='object'?x.nombre:x,24)).filter(Boolean);
  const G=D.grupo&&typeof D.grupo==='object'?D.grupo:null,gLugar=G?limpia(typeof G.lugar==='object'&&G.lugar?G.lugar.nombre:G.lugar,24):'';
  ruta.forEach(n=>mete({nombre:n}));if(gLugar)mete({nombre:gLugar});
  const regiones=lug.filter(l=>l.tipo==='region');
  let puntos=lug.filter(l=>l.tipo!=='region');
  const relleno=!puntos.length,total=puntos.length;
  if(relleno)puntos=baraja(RELLENO).slice(0,8).map((n,i)=>({nombre:n,tipo:i===2?'castillo':i===5?'mazmorra':i===0?'ciudad':'pueblo',padre:''}));
  else{const imp=new Set([...ruta.map(clave),clave(gLugar)]);puntos=[...puntos.filter(l=>imp.has(clave(l.nombre))),...puntos.filter(l=>!imp.has(clave(l.nombre)))].slice(0,14);}
  const mas=relleno?0:total-puntos.length;   // los que no caben: «y N lugares más» en la cartela

  /* sitios candidatos en tierra, cada uno con su número k de la semilla. Cada lugar los prefiere por lo que se ve (la corona) y, entre
     ellos, por hash(nombre) con k: su sitio no depende de los demás salvo que esté ocupado. Se reparten con un mínimo de separación, sin
     que el rótulo pise otro ni entre en lo reservado (si a la derecha no cabe, va a la izquierda), y los hijos cerca de su padre */
  const cand=[];
  for(let i=0;i<900;i++){const x=rr(30,W-30),y=rr(110,960),k=Math.floor(R()*4294967296);if(enTierra(x,y,.04)&&!reservado(x,y,12))cand.push({x,y,v:puntua(x,y),k});}
  const tamDe=l=>l.tipo==='ciudad'?19:17;
  const caja=(x,y,l,izq)=>{const largo=l.nombre.length*tamDe(l)*.5;return izq?[x-18-largo,y-12,x+14,y+12]:[x-14,y-12,x+18+largo,y+12];};
  const cajas=[];
  const choca=b=>b[0]<4||b[2]>W-4||cajas.some(([a,c,d,e])=>b[0]<d+4&&b[2]>a-4&&b[1]<e+4&&b[3]>c-4)||RESERVA.some(([a,c,d,e])=>b[0]<d&&b[2]>a&&b[1]<e&&b[3]>c);
  const lado=(c,l)=>!choca(caja(c.x,c.y,l,false))?false:!choca(caja(c.x,c.y,l,true))?true:null;   // false: rótulo a la derecha; true: a la izquierda; null: no cabe
  const pos=new Map(),izqs=new Map(),usados=[];
  const libre=(c,dmin)=>usados.every(([x,y])=>Math.hypot(c.x-x,c.y-y)>=dmin);
  const coloca=(l,cerca)=>{
    const h=hash(clave(l.nombre)),pref=c=>c.v+((Math.imul(h^c.k,2654435761)>>>0)/4294967296)*.9;
    const orden=cand.map(c=>({c,p:pref(c)})).sort((a,b)=>b.p-a.p).map(o=>o.c);
    const pruebas=[c=>libre(c,95),c=>libre(c,55)];
    if(cerca)pruebas.unshift(c=>{const d=Math.hypot(c.x-cerca[0],c.y-cerca[1]);return d>55&&d<170&&libre(c,55);});
    let c=null,iz=null;
    for(const t of pruebas){for(const o of orden)if(t(o)){const s=lado(o,l);if(s!==null){c=o;iz=s;break;}}if(c)break;}
    if(!c)c=orden.find(o=>libre(o,50))||null;   // sin hueco para el rótulo: el sitio más libre, aunque lo pise
    const p=c?[c.x,c.y]:alAzar(.08);
    if(iz===null)iz=p[0]+18+l.nombre.length*tamDe(l)*.5>W-8;
    usados.push(p);pos.set(clave(l.nombre),p);izqs.set(clave(l.nombre),iz);cajas.push(caja(p[0],p[1],l,iz));
  };
  // por niveles de «Dentro de»: primero los que no tienen padre (o no está en el mapa), luego sus hijos, sus nietos…; un ciclo se rompe por el primero
  {const hay=new Set(puntos.map(l=>clave(l.nombre)));let falta=puntos.slice();
   while(falta.length){const ya=falta.filter(l=>!l.padre||!hay.has(l.padre)||l.padre===clave(l.nombre)||pos.has(l.padre));
     (ya.length?ya:[falta[0]]).forEach(l=>coloca(l,l.padre?pos.get(l.padre):null));falta=falta.filter(l=>!pos.has(clave(l.nombre)));}}

  // camino: une los lugares de oeste a este (quieto y discreto)
  const orden=puntos.map(l=>pos.get(clave(l.nombre))).sort((a,b)=>a[0]-b[0]);
  let camino='';
  orden.forEach(([x,y],i)=>{if(!i){camino=`M${f1(x)} ${f1(y)}`;return;}const [px,py]=orden[i-1];camino+=`Q${f1((px+x)/2+rr(-60,60))} ${f1((py+y)/2+rr(-60,60))} ${f1(x)} ${f1(y)}`;});

  // símbolos y nombres de los lugares
  let pobl='',noms='';
  puntos.forEach(l=>{const [x,y]=pos.get(clave(l.nombre));const X=f1(x),Y=f1(y);
    if(l.tipo==='castillo')pobl+=`<g transform="translate(${X} ${Y})" fill="#e8d9b0" stroke="${SOMBRA}" stroke-width="1.2"><path d="M-13 8V-8h5v4h4v-4h6v4h4v-4h5V8Z"/><path d="M-4 8V0h8v8" fill="${SOMBRA}" stroke="none"/></g>`;
    else if(l.tipo==='mazmorra')pobl+=`<g transform="translate(${X} ${Y})"><path d="M-11 8L0 -11L11 8Z" fill="${SOMBRA}" stroke="#e8d9b0" stroke-width="1.5" stroke-linejoin="round"/><path d="M-3.5 8V3a3.5 3.5 0 0 1 7 0V8" fill="#e8d9b0"/></g>`;
    else if(l.tipo==='ciudad')pobl+=`<circle cx="${X}" cy="${Y}" r="8" fill="#e8d9b0" stroke="${SOMBRA}" stroke-width="1.6"/><circle cx="${X}" cy="${Y}" r="3" fill="${SOMBRA}"/><circle cx="${X}" cy="${Y}" r="14" fill="none" stroke="#e8d9b0" stroke-width="1" opacity=".55"/>`;
    else if(l.tipo==='bosque')pobl+=`<g transform="translate(${X} ${Y})" fill="#26382a" stroke="#e8d9b0" stroke-width="1.4" stroke-linejoin="round"><path d="M-12 8L-5 -7L2 8Z"/><path d="M-3 8L4 -11L11 8Z"/></g>`;
    else if(l.tipo==='montana')pobl+=`<g transform="translate(${X} ${Y})"><path d="M-13 8L-3 -11L3 -3L6 -7L13 8Z" fill="#2b2218" stroke="#e8d9b0" stroke-width="1.5" stroke-linejoin="round"/><path d="M-6.4 -4.6L-3 -11L.6 -6.2Z" fill="#e8d9b0"/></g>`;
    else pobl+=`<circle cx="${X}" cy="${Y}" r="5.5" fill="#e8d9b0" stroke="${SOMBRA}" stroke-width="1.6"/><circle cx="${X}" cy="${Y}" r="10" fill="none" stroke="#e8d9b0" stroke-width="1" opacity=".5"/>`;
    const tam=tamDe(l),izq=izqs.get(clave(l.nombre));
    noms+=`<text x="${f1(izq?x-18:x+18)}" y="${f1(y+5)}" font-size="${tam}"${izq?' text-anchor="end"':''}>${esc(l.nombre)}</text>`;
  });

  // rótulos: regiones en el centro (las de la campaña o dos de relleno) y mares en los bordes, si caen en el agua
  const SITIO_REG=[[620,300],[980,640],[1060,330],[560,620],[800,470]];
  const regs=(regiones.length?regiones.map(r=>r.nombre):baraja(REGIONES).slice(0,2)).slice(0,5);
  let rotulos=`<g font-family="Georgia,serif" font-style="italic" fill="#e0c88a" opacity=".4" letter-spacing="7" font-size="34" text-anchor="middle">`;
  regs.forEach((n,i)=>{const [x,y]=SITIO_REG[i],g=f1(rr(-6,6));rotulos+=`<text x="${x}" y="${y}" transform="rotate(${g} ${x} ${y})">${esc(limpia(n,26))}</text>`;});
  rotulos+='</g><g font-family="Georgia,serif" font-style="italic" fill="#a8c8d0" opacity=".36" letter-spacing="6" font-size="24" text-anchor="middle">';
  if(!enTierra(34,720,-.05))rotulos+='<text x="34" y="720" transform="rotate(-90 34 720)">Mare Incognitum</text>';
  if(!enTierra(1586,300,-.05))rotulos+='<text x="1586" y="300" transform="rotate(90 1586 300)">Mar de Niebla</text>';
  rotulos+='</g>';

  // hojas: las de los personajes de la campaña (con uno solo, una hoja, a la derecha, que es el lado que más se ve) o dos de muestra,
  // medio fuera por los lados
  const pjs=lista(D.pjs).filter(p=>typeof p==='object'&&limpia(p.nombre));
  const hj=(pjs.length?pjs:HOJAS).slice(0,2);
  const papel='rgb(214 190 140 / .12)';
  const hojas=`<g transform="translate(1540 410) rotate(6)" opacity=".72">${hoja(196,266,TINTA,papel,hj[0])}</g>`+(hj[1]?`<g transform="translate(64 472) rotate(-7)" opacity=".72">${hoja(200,272,TINTA,papel,hj[1])}</g>`:'');
  const C1=`stroke="${TINTA}" fill="none" stroke-width="2.4"`;
  const dados=`<g opacity=".78">${d20(1505,200,54,-12,C1,'20')}${d20(100,216,42,14,C1)}${d6(66,698,50,10,6,TINTA,2.2)}${d6(128,752,44,-18,ent(1,5),TINTA,2)}</g>`;

  // cartela (columna derecha, bajo las cintas de los libros): nombre, fecha y grupo
  const CX=1412,CW=184,CY=575,mid=CW/2;
  const nombre=limpia(D.nombre,40)||'Tierras por descubrir';
  const fecha=limpia(D.fecha,27);
  const miembros=G?lista(G.miembros).filter(m=>typeof m==='object'&&limpia(m.nombre)).map(m=>{const c=limpia(m.clase,12),n=num(m.nivel);return limpia(m.nombre,16)+(c||n!==null?' ('+[c,n!==null?n:''].filter(x=>x!=='').join(' ')+')':'');}):[];
  // pie: dónde está el grupo (su lugar casi siempre queda bajo los libros), cuántos lugares no caben y los miembros; como mucho cuatro líneas
  const pie=[...(gLugar?parte('El grupo: '+gLugar,30,2):[]),...(mas>0?['y '+mas+(mas===1?' lugar más':' lugares más')]:[]),...(miembros.length?parte(miembros.join(' · '),30,2):[])].slice(0,4);
  if(!pie.length)pie.push('Aquí hay dragones');
  const tl=parte(nombre,15,2),tamN=tl.some(l=>l.length>13)?18:20;
  let cy=30,dentro='';
  tl.forEach(l=>{dentro+=`<text x="${mid}" y="${cy}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="${tamN}" fill="#e8d4a4">${esc(l)}</text>`;cy+=tamN+4;});
  dentro+=`<path d="M38 ${cy-6}H${mid-10}M${mid+10} ${cy-6}H${CW-38}" stroke="${TINTA}" stroke-opacity=".5"/><path d="M${mid} ${cy-10}l4 4-4 4-4-4Z" fill="${TINTA}" fill-opacity=".6"/>`;cy+=13;
  dentro+=`<text x="${mid}" y="${cy}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="12.5" fill="${TINTA}" opacity=".88">${esc(fecha||'Carta de las tierras conocidas')}</text>`;cy+=16;
  pie.forEach(l=>{dentro+=`<text x="${mid}" y="${cy}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11" fill="${TINTA}" opacity=".75">${esc(l)}</text>`;cy+=14;});
  const CH=cy-4;
  const cartela=`<g transform="translate(${CX} ${CY})"><rect width="${CW}" height="${CH}" rx="6" fill="${SOMBRA}" fill-opacity=".82" stroke="${TINTA}" stroke-opacity=".55" stroke-width="1.6"/><rect x="5" y="5" width="${CW-10}" height="${CH-10}" rx="4" fill="none" stroke="${TINTA}" stroke-opacity=".3"/>${dentro}</g>`;

  // misiones (bajo la cartela, sobre la rosa, cuya «N» empieza en y≈806): las activas primero; tantas como quepan, hasta 4
  const EST={activa:0,pendiente:1,completada:2,fallida:3};
  const caben=Math.max(0,Math.min(4,Math.floor((806-(CY+CH+8)-24)/18)));
  const mis=lista(D.misiones).filter(m=>typeof m==='object'&&limpia(m.nombre)).map(m=>({n:limpia(m.nombre,23),e:limpia(m.estado).toLowerCase()})).map(m=>({...m,e:m.e in EST?m.e:'pendiente'}))
    .sort((a,b)=>EST[a.e]-EST[b.e]).slice(0,caben);
  let misiones='';
  if(mis.length){
    misiones=`<g transform="translate(${CX} ${CY+CH+8})"><rect width="${CW}" height="${24+mis.length*18}" rx="6" fill="${SOMBRA}" fill-opacity=".82" stroke="${TINTA}" stroke-opacity=".5" stroke-width="1.4"/><text x="12" y="18" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="14" fill="#e8d4a4">Misiones</text>`;
    mis.forEach((m,i)=>{const y=36+i*18,ic=m.e==='completada'?`<path d="M12 ${y-5}l4 4 6-7" fill="none" stroke="${TINTA}" stroke-width="1.8"/>`:m.e==='fallida'?`<path d="M12 ${y-9}l8 8M20 ${y-9}l-8 8" stroke="${RUBRICA}" stroke-width="1.8"/>`
      :`<circle cx="16" cy="${y-4}" r="4" fill="${m.e==='activa'?TINTA:'none'}" stroke="${TINTA}" stroke-width="1.4"/>`;
      misiones+=ic+`<text x="27" y="${y}" font-family="Inter,system-ui,sans-serif" font-size="12" fill="${TINTA}" opacity="${m.e==='activa'||m.e==='pendiente'?.9:.55}">${esc(m.n)}</text>`;});
    misiones+='</g>';
  }

  // —— lo que se mueve: ruta (la de la campaña o una de muestra), su X, la marca del grupo y la rosa ——
  const rp=(ruta.length?ruta:relleno?puntos.slice(0,4).map(l=>l.nombre):[]).map(n=>pos.get(clave(n))).filter(Boolean).filter((p,i,a)=>!i||p!==a[i-1]);
  let anim='';
  if(rp.length>1){let d=`M${f1(rp[0][0])} ${f1(rp[0][1])}`;rp.slice(1).forEach(([x,y],i)=>{const [px,py]=rp[i];d+=`Q${f1((px+x)/2+rr(-70,70))} ${f1((py+y)/2+rr(-70,70))} ${f1(x)} ${f1(y)}`;});
    anim+=`<path class="fm-ruta" d="${d}" fill="none" stroke="${RUBRICA}" stroke-width="2.6" stroke-dasharray="3 9" stroke-linecap="round" opacity=".72"/>`;}
  if(rp.length){const [x,y]=rp[rp.length-1];anim+=`<g class="fm-marca" stroke="${RUBRICA}" stroke-width="4" stroke-linecap="round"><path d="M${f1(x-11)} ${f1(y-11)}l22 22M${f1(x+11)} ${f1(y-11)}l-22 22"/></g>`;}
  const gp=gLugar&&pos.get(clave(gLugar));
  if(gp)anim+=`<g class="fm-marca" fill="none" stroke="${RUBRICA}"><circle cx="${f1(gp[0])}" cy="${f1(gp[1])}" r="19" stroke-width="2.2"/><circle cx="${f1(gp[0])}" cy="${f1(gp[1])}" r="27" stroke-width="1.2" stroke-dasharray="3 4"/></g>`;
  anim+=`<g transform="translate(1494 914)"><g class="fm-rosa" fill="none" stroke="${TINTA}" stroke-width="1.4" opacity=".55"><circle r="58"/><circle r="43" stroke-dasharray="2 5"/><path d="M0 -90L10 -10L90 0L10 10L0 90L-10 10L-90 0L-10 -10Z" fill="${TINTA}" fill-opacity=".18"/><path d="M0 -62L6 -6L62 0L6 6L0 62L-6 6L-62 0L-6 -6Z" transform="rotate(45)"/></g><text y="-98" text-anchor="middle" font-family="Georgia,serif" font-size="19" fill="${TINTA}" opacity=".6">N</text></g>`;

  // —— la base: mar, rejilla, costas, tierras, curvas de nivel, relieve, camino, lugares, rótulos, hojas, dados, cartela, misiones y grano ——
  const lineas=Array.from({length:46},(_,i)=>i%5===2?'1':'0').join(' ');
  const sc=ent(1,900),sg=ent(1,900);
  const defs=`<defs>`
    +`<filter id="${id}-curvas" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".0032 .0046" numOctaves="4" seed="${sc}"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .66  0 0 0 0 .4  3.4 0 0 0 -1.35"/><feComponentTransfer><feFuncA type="discrete" tableValues="${lineas}"/></feComponentTransfer></filter>`
    +`<filter id="${id}-grano" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${sg}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.35"/></filter>`
    +`<pattern id="${id}-rejilla" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="${TINTA}" stroke-width="1" opacity=".14"/></pattern>`
    +tierras.map((t,i)=>`<path id="${id}-t${i}" d="${t.d}"/>`).join('')+`</defs>`;
  let costas='';
  tierras.forEach((t,i)=>{[1.07,1.045,1.022].forEach((e,j)=>{costas+=`<use href="#${id}-t${i}" transform="translate(${f1(t.cx)} ${f1(t.cy)}) scale(${e}) translate(${f1(-t.cx)} ${f1(-t.cy)})" fill="none" stroke="${TINTA}" stroke-width="1.2" opacity="${[.1,.17,.26][j]}"/>`;});});
  const suelo=tierras.map((t,i)=>`<use href="#${id}-t${i}" fill="${TIERRA}" stroke="${TINTA}" stroke-width="2.2" stroke-opacity=".8" stroke-linejoin="round"/>`).join('');
  const base=`<rect width="${W}" height="${H}" fill="${MAR}"/>`+costas+suelo
    +`<rect width="${W}" height="${H}" filter="url(#${id}-curvas)" opacity=".42"/><rect width="${W}" height="${H}" fill="url(#${id}-rejilla)"/>`
    +`<path d="${rios}" fill="none" stroke="#6fa0b0" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/>`
    +`<path d="${bosques}" fill="#26382a" stroke="#7f9d68" stroke-width=".9" opacity=".8"/>`
    +`<path d="${montes}" fill="#2b2218" opacity=".85"/><path d="${sombras}" fill="${SOMBRA}" opacity=".5"/><path d="${montes}" fill="none" stroke="${TINTA}" stroke-width="1.1" stroke-linejoin="round" opacity=".7"/>`
    +`<path d="${camino}" fill="none" stroke="#a88a5a" stroke-width="1.6" stroke-dasharray="6 5" opacity=".5"/>`
    +pobl+`<g font-family="Georgia,serif" font-style="italic" fill="${CREMA}" stroke="${SOMBRA}" stroke-width="3" paint-order="stroke" opacity=".82">${noms}</g>`
    +rotulos+hojas+dados+cartela+misiones
    +`<rect width="${W}" height="${H}" filter="url(#${id}-grano)" opacity=".45"/>`;
  const svg=(cls,dentro)=>`<svg class="fm-svg ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">${dentro}</svg>`;
  return svg('fm-base',defs+base)+'<div class="fm-velo"></div>'+svg('fm-anim',anim);   // el velo, entre lo quieto y lo que se mueve: la rosa no se apaga
}

/* lo público de la campaña para la carta (contrato en la cabecera): siempre las reglas del jugador, también para el máster */
function datosPublicos(items,fichas,ctx){
  const X=ctx&&typeof ctx==='object'?ctx:{};
  const s=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim():'';
  const L=lista(items).filter(i=>typeof i==='object'&&i.campos&&typeof i.campos==='object'&&s(i.nombre));
  const abierto=i=>i.visibilidad==='jugadores'||i.visibilidad==='enlace';   // lo que el máster comparte entero (o la copia pública que recibe el jugador)
  // lugares: los que conocen los jugadores (compartidos, marcados como conocidos, con texto público o con el mapa a la vista)
  const lugares=[],ocultos=[];
  for(const i of L){if(i.tipo!=='lugar')continue;const c=i.campos,ab=abierto(i);
    if(!ab&&!c.conocido&&!s(c.publico)&&!(c.vermapa&&i.mapa)){ocultos.push(s(i.nombre).toLowerCase());continue;}
    lugares.push({nombre:s(i.nombre),clase:s(c.clase),padre:s(c.padre)});}
  {const hay=new Set(lugares.map(l=>l.nombre.toLowerCase()));lugares.forEach(l=>{if(l.padre&&!hay.has(l.padre.toLowerCase()))l.padre='';});}   // un padre que no se ve, no se nombra
  // ruta: los lugares de las escenas visibles de las sesiones jugadas, por fecha (y creación); sin repetir seguidos; las 12 últimas paradas
  const ses=L.filter(i=>i.tipo==='sesion'&&i.campos.estado==='jugada').map(i=>({f:s(i.campos.fecha),cr:Number.isFinite(+i.creado)?+i.creado:0,
    lug:(Array.isArray(i.campos.escenas)?i.campos.escenas:[]).filter(e=>e&&typeof e==='object'&&e.pub===true&&s(e.t)).map(e=>s(e.lugar)).filter(Boolean)}))
    .sort((a,b)=>a.f.localeCompare(b.f)||a.cr-b.cr);
  // una parada en un lugar que los jugadores no conocen no se dibuja (en La Crónica es «Lugar desconocido»): ni la nota ni un texto que la nombre
  const vistos=new Set(lugares.map(l=>l.nombre.toLowerCase())),calla=n=>{const k=n.toLowerCase();return k==='lugar desconocido'||(!vistos.has(k)&&ocultos.some(o=>o===k||(o.length>=3&&k.includes(o))));};
  const ruta=[];for(const x of ses)for(const n of x.lug)if(!calla(n)&&(!ruta.length||ruta[ruta.length-1].toLowerCase()!==n.toLowerCase()))ruta.push(n);
  ruta.splice(0,Math.max(0,ruta.length-12));
  // misiones: visibles, o con texto público u objetivos visibles; el estado solo si se enseña; completadas y fallidas no salen
  const misiones=[];
  for(const i of L){if(i.tipo!=='mision')continue;const c=i.campos,ab=abierto(i);
    if(!ab&&!s(c.publico)&&!c.verobj)continue;
    const e=ab||c.verobj?s(c.estado):'';if(e==='completada'||e==='fallida')continue;
    misiones.push({nombre:s(i.nombre),estado:e==='activa'?'activa':'pendiente'});}
  // personajes: los activos, solo nombre, clase (la de más niveles), especie y nivel
  const CL=X.clases&&typeof X.clases==='object'?X.clases:{};
  const pjs=lista(fichas).filter(f=>typeof f==='object'&&s(f.nombre)&&(!f.estado||f.estado==='activo')).slice(0,2).map(f=>{
    const nv=Array.isArray(f.niveles)?f.niveles.filter(n=>n&&typeof n==='object'):[],cu={};for(const n of nv)cu[n.c]=(cu[n.c]||0)+1;
    const c=Object.keys(cu).sort((a,b)=>cu[b]-cu[a])[0];
    return {nombre:s(f.nombre),clase:c&&Object.prototype.hasOwnProperty.call(CL,c)?s(CL[c]):'',especie:s(f.especie),nivel:nv.length||null};});
  return {semilla:X.semilla==null?'':String(X.semilla),nombre:s(X.nombre),fecha:s(X.fecha),lugares,ruta,grupo:ruta.length?{lugar:ruta[ruta.length-1]}:null,misiones,pjs};
}
return {construir,datosPublicos,hash};
})();
