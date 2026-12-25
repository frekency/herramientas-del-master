/* Los puzles de la mesa (window.Puzles): puro, sin DOM ni almacenamiento. El máster los prepara en su libro (js/puzles/puzles.js, #puzles) y se juegan en él, en una ventana de mesa o en un dispositivo.
   Un puzle: {id, t: tipo, n: nombre, txt: enunciado, auto: el enunciado lo puso el generador, fin: mensaje al resolverlo, clave: explicación para el máster, tema, dif, conj, ley, d: cómo es, e: cómo va, ok, mov,
   max: cuántos intentos hay (0, sin límite), fal: los gastados, ko: se han agotado, mko: el mensaje de entonces, abre: qué se abre al resolverlo (ABRE), son: con sonidos}
   Un intento es un fallo en los tipos en los que se falla (CON_FALLOS); en los demás, un toque.
   - Puzles.nuevo(tipo, op, azar) → un puzle nuevo con su solución al azar. op: {dif: 1 a 3, conj: de qué son los símbolos, …lo propio del tipo: c, f, gira, nid, ar, ayuda, final, une}
   - Puzles.toca(p, z) → el puzle tras tocar la zona z del dibujo («c3», «ok»…), o null si no hace nada. Nunca cambia el que recibe. Puzles.paso(antes, después) → qué ha pasado: 'toque', 'fallo', 'fin' (sin intentos) o 'listo'.
   - Puzles.vista(p) → lo que ven los jugadores: es lo ÚNICO que sale de la app. Ni la solución ni la clave.
   - Puzles.conSol(p, símbolos) y Puzles.conHueco(p, i): la solución escrita a mano. Puzles.reinicia(p), Puzles.resuelve(p), Puzles.norm(x) (lo guardado, saneado, o null).
   Un símbolo es un texto corto: una letra o un número tal cual, «#3» la runa 3 y «*5» el dibujo 5. Los trazos van en una caja de 60 × 100, para no depender de que el aparato tenga una letra con runas. */
window.Puzles=(()=>{
  const RUNAS=[['Fehu','ganado','M18 4V96M18 40L48 14M18 62L48 36'],['Uruz','uro','M14 96V6L46 30V96'],['Thurisaz','gigante','M18 4V96M18 26L44 50L18 74'],['Ansuz','palabra','M18 96V4L46 28M18 34L46 58'],
    ['Raidho','viaje','M16 96V4L44 26L16 48L46 96'],['Kenaz','antorcha','M44 10L16 50L44 90'],['Gebo','regalo','M10 10L50 90M50 10L10 90'],['Wunjo','alegría','M18 96V4L46 27L18 50'],
    ['Hagalaz','granizo','M12 4V96M48 4V96M12 36L48 62'],['Naudiz','necesidad','M30 4V96M12 36L48 62'],['Isa','hielo','M30 4V96'],['Jera','cosecha','M36 8L14 32L36 56M24 44L46 68L24 92'],
    ['Eihwaz','tejo','M12 74L30 94V6L48 26'],['Perthro','misterio','M48 10L32 26L14 4V96L32 74L48 90'],['Algiz','alce','M30 4V96M8 12L30 48L52 12'],['Sowilo','sol','M44 4L16 34L44 62L16 96'],
    ['Tiwaz','victoria','M30 4V96M8 30L30 4L52 30'],['Berkano','abedul','M16 50L44 27L16 4V96L44 73L16 50'],['Ehwaz','caballo','M10 96V6L30 32L50 6V96'],['Mannaz','humanidad','M10 96V4L50 46M50 96V4L10 46'],
    ['Laguz','agua','M18 96V4L46 30'],['Ingwaz','semilla','M30 14L52 50L30 86L8 50Z'],['Dagaz','día','M10 94V6L50 94V6Z'],['Othala','hogar','M10 96L48 42L30 10L12 42L50 96']];
  const DIBUJOS=[['sol','M44 50A14 14 0 1 1 16 50A14 14 0 1 1 44 50M30 29V19M30 71V81M9 50H1M51 50H59M16 36L9 29M44 36L51 29M16 64L9 71M44 64L51 71'],['luna','M42 22A30 30 0 1 0 42 78A36 36 0 0 1 42 22Z'],
    ['estrella','M30 24L46.5 74.7L3.4 43.3H56.6L13.5 74.7Z'],['ojo','M2 50Q30 20 58 50Q30 80 2 50ZM39 50A9 9 0 1 1 21 50A9 9 0 1 1 39 50'],['llama','M30 16C34 34 52 42 48 62C46 76 38 82 30 82C20 82 11 75 12 62C13 50 22 46 22 34C28 38 30 28 30 16Z'],
    ['gota','M30 18C40 36 50 48 50 60A20 20 0 0 1 10 60C10 48 20 36 30 18Z'],['montaña','M2 78L24 28L38 58L45 44L58 78Z'],['árbol','M30 86V64M30 16L50 42H40L56 64H4L20 42H10Z'],['espada','M24 62V26L30 14L36 26V62M12 62H48M30 62V86'],
    ['corona','M6 76V34L19 52L30 26L41 52L54 34V76Z'],['calavera','M14 62C3 50 8 20 30 20S57 50 46 62V76H14ZM27 46A5 5 0 1 1 17 46A5 5 0 1 1 27 46M43 46A5 5 0 1 1 33 46A5 5 0 1 1 43 46M25 76V67M35 76V67'],['serpiente','M56 22L46 30C38 14 14 20 16 36C18 52 46 44 46 62C46 80 18 82 8 68']];
  const TIPOS=[['piezas','Imagen en piezas','Una imagen desordenada: se tocan dos piezas y se cambian de sitio.'],['serie','Completar la serie','Una fila con huecos y las opciones debajo: hay que ver qué regla sigue.'],
    ['orden','Tocar en orden','Varias losas que hay que tocar en el orden correcto.'],['codigo','Combinación','Unas ruedas con símbolos: hay que dar con la combinación.'],
    ['anillos','Anillos giratorios','Anillos con símbolos que se giran hasta alinear los buenos bajo la marca.'],['luces','Encender las losas','Cada losa enciende o apaga las de al lado: tienen que quedar todas encendidas.'],
    ['palancas','Puerta con palancas','Cada palanca mueve varios cerrojos: hay que descorrerlos todos.'],['ganzua','Cerradura de pernos','Los pernos se empujan en su orden; con uno mal, caen todos.'],
    ['canal','Llevar el agua','Canales de piedra que se giran hasta unir la entrada con la salida.'],['balanza','Equilibrar la balanza','Piedras de distinto peso: hay que igualar el otro platillo.'],
    ['parejas','Encontrar las parejas','Losas boca abajo: se levantan de dos en dos.'],['desliza','Imagen deslizante','Falta una pieza, y las demás se deslizan hacia el hueco.']];
  const ABRE=[['','Nada, solo el mensaje'],['puerta','Una puerta'],['trampilla','Una trampilla'],['reja','Una reja'],['cofre','Un cofre']],CON_FALLOS=['serie','orden','codigo','ganzua','parejas'],MAX_INTENTOS=99;
  const CONJ=[['runas','Runas'],['simbolos','Dibujos'],['letras','Letras'],['numeros','Números']],TEMAS=[['piedra','Piedra y luz azul'],['laton','Latón y cuero'],['bosque','Bosque y musgo'],['infernal','Basalto y brasas']];
  const CON_CONJ=['serie','orden','codigo','anillos','parejas'],SECT=8,MAX_SOL={serie:10,orden:9,codigo:6,anillos:5},HIST=6;
  // cada palabra, con todas sus letras distintas, y su adivinanza
  const PALABRAS=[['LUNA','Crece y mengua, y de día apenas se deja ver.'],['FARO','No se mueve de su sitio y guía a los que viajan.'],['RAYO','Baja del cielo sin escalera y no se queda a cenar.'],['FUEGO','Come madera y muere si bebe.'],['TUMBA','Quien la encarga no la usa, y quien la usa no lo sabe.'],
    ['RELOJ','Anda todo el día sin moverse de la pared.'],['NOCHE','Llega sin que nadie la llame y se va cuando canta el gallo.'],['HIELO','Es agua que olvidó correr.'],['MIEDO','Crece en la oscuridad y mengua si lo miras de frente.'],['VIENTO','Silba sin labios y empuja sin manos.'],
    ['SOMBRA','Te sigue al sol y te abandona en la oscuridad.'],['NIEBLA','Cuanta más hay, menos ves.'],['TRUENO','Ruge en el cielo y siempre llega después de la luz.'],['DRAGON','Duerme sobre lo que nunca gasta.'],['CUERVO','Viste de luto y no ha perdido a nadie.'],['PIEDRA','Los siglos pasan por encima y ella ni se inmuta.']];

  /* ---------- utilidades ---------- */
  const clon=x=>JSON.parse(JSON.stringify(x)),igual=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]),rango=n=>Array.from({length:n},(_,i)=>i),mod=(n,m)=>((n%m)+m)%m;
  const R=azar=>{const n=k=>Math.min(k-1,Math.floor(azar()*k)),de=(a,b)=>a+n(b-a+1),uno=L=>L[n(L.length)],baraja=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=n(i+1);[L[i],L[j]]=[L[j],L[i]];}return L;};return {n,de,uno,baraja,saca:(L,k)=>baraja(L).slice(0,k)};};
  const nuevoId=azar=>'p'+Math.floor(azar()*36**8).toString(36).padStart(8,'0');
  const trazo=s=>{const m=/^([#*])(\d{1,2})$/.exec(s);return m?((m[1]==='#'?RUNAS:DIBUJOS)[+m[2]]||[]).at(-1)||'':'';};
  const nombre=s=>{const m=/^([#*])(\d{1,2})$/.exec(s),x=m&&(m[1]==='#'?RUNAS:DIBUJOS)[+m[2]];return x?m[1]==='#'?x[1]:x[0]:s;};
  const nombreLargo=s=>{const m=/^#(\d{1,2})$/.exec(s),x=m&&RUNAS[+m[1]];return x?x[0]+' ('+x[1]+')':nombre(s);};
  const LETRAS=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],paleta=c=>c==='runas'?RUNAS.map((_,i)=>'#'+i):c==='simbolos'?DIBUJOS.map((_,i)=>'*'+i):c==='letras'?LETRAS:rango(10).map(String);
  const cita=s=>'«'+nombre(s)+'»',lista=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' y '+L.at(-1);
  // el orden, contado por parejas sueltas: hay que encadenarlas. Sin símbolos repetidos, solo hay una manera
  const parejas=(sol,z)=>z.baraja(sol.slice(1).map((s,i)=>i%2?cita(s)+' va justo después de '+cita(sol[i]):cita(sol[i])+' va justo antes de '+cita(s))).join('; ')+'.';
  const relleno=(conj,sin,k,z)=>z.saca((conj==='numeros'?rango(60).map(i=>String(i+1)):paleta(conj)).filter(x=>!sin.includes(x)),k);

  /* ---------- cómo se inventa cada uno: {d, txt, clave} ---------- */
  function serieNumeros(dif,z){
    const L=(n,f)=>rango(n).map(f),a=z.de(1,9),k=z.de(2,6);
    const A=[()=>[L(6,i=>a+k*i),`Suma ${k} cada vez.`],()=>[L(6,i=>a+k*(6-i)),`Resta ${k} cada vez.`]],
      B=[()=>{const x=z.de(1,4);return [L(6,i=>x*2**i),'Cada número es el doble del anterior.'];},()=>{const x=z.de(0,3);return [L(6,i=>(i+1+x)**2),'Números al cuadrado, uno tras otro.'];},()=>{const s=z.de(4,8),r=z.de(1,3);return [L(8,i=>a+Math.ceil(i/2)*s-Math.floor(i/2)*r),`Suma ${s}, resta ${r}, y vuelta a empezar.`];}],
      C=[()=>{const r=[z.de(1,4),z.de(2,6)];while(r.length<8)r.push(r.at(-1)+r.at(-2));return [r,'Cada número es la suma de los dos anteriores.'];},()=>{const x=z.de(1,3);return [L(7,i=>a+x*i*(i+1)/2),`Lo que se suma crece de ${x} en ${x}.`];},()=>{const r=[z.de(1,4)];while(r.length<6)r.push(r.at(-1)*2+1);return [r,'El doble del anterior, más uno.'];},()=>{const b=z.de(20,40),s=z.de(2,4);return [L(8,i=>i%2?b-s*(i-1)/2:a+k*i/2),`Dos series mezcladas: una suma ${k} y la otra resta ${s}.`];}];
    const [s,c]=z.uno([A,B,C][dif-1])();return [s.map(String),c,4];
  }
  /* sin cruzar de la N a la O, donde unos cuentan la Ñ y otros no */
  function serieLetras(dif,z){
    if(dif===3){const s=rango(4).flatMap(i=>[LETRAS[i],LETRAS[25-i]]);return [s,'Dos series mezcladas: una va desde la A y la otra vuelve desde la Z.',4];}
    const k=dif===1?1:2,ini=z.n(14-k*5),s=rango(6).map(i=>LETRAS[ini+k*i]),atras=dif===2&&z.n(2)===1;if(atras)s.reverse();
    return [s,k===1?'El orden del abecedario.':'De dos en dos en el abecedario'+(atras?', hacia atrás.':'.'),3];
  }
  function serieDibujos(dif,conj,z){
    if(dif===3){const m=z.saca(paleta(conj),5);return [[...m,...m.slice(0,4).reverse()],'La segunda mitad es la primera en un espejo.',5];}
    const pat=z.uno(dif===1?['AB','ABC']:['AABB','ABAC','ABBC','ABCD']),S=z.saca(paleta(conj),4);
    return [rango(pat.length===3?9:8).map(i=>S[pat.charCodeAt(i%pat.length)-65]),`Se repite cada ${pat.length}.`,pat.length];
  }
  function opciones(sol,hue,conj,z){
    const b=[...new Set(hue.map(i=>sol[i]))],L=new Set(b);
    const cerca=conj==='numeros'?z.baraja(b.flatMap(x=>/^-?\d+$/.test(x)?[1,-1,2,-2,3,-3,5,10].map(k=>+x+k).filter(v=>v>0).map(String):[])):conj==='letras'?z.baraja(b.flatMap(x=>{const i=LETRAS.indexOf(x);return i<0?[]:[-2,-1,1,2].map(k=>LETRAS[i+k]).filter(Boolean);})):z.baraja([...new Set(sol)]);
    for(const x of [...cerca,...relleno(conj,sol,8,z)]){if(L.size>=6)break;L.add(x);}
    return z.baraja([...L]);
  }
  const barajaLosas=(L,z)=>{for(let i=0;i<20;i++){const b=z.baraja(L);if(!igual(b,L))return b;}return L;};
  function anillosDe(sol,conj,z){
    const A=[];
    for(const s of sol){const ant=A.at(-1)||[],x=conj==='numeros'?rango(60).map(i=>String(i+1)).filter(v=>v!==s&&!ant.includes(String(v/2))):paleta(conj).filter(v=>v!==s);
      A.push([s,...z.saca(x,SECT-1)]);}
    return A;
  }
  const giraA=(g,i,k,une)=>{const r=[...g];r[i]=mod(r[i]+k,SECT);if(une&&r.length>1){const j=(i+1)%r.length;r[j]=mod(r[j]-k,SECT);}return r;};
  function desalinea(n,une,z){
    let g=Array(n).fill(0);
    if(!une)return g.map(()=>z.de(1,SECT-1));
    for(let v=0;v<30&&(v<3||g.filter(x=>x).length<Math.min(2,n));v++)g=giraA(g,z.n(n),z.de(1,SECT-1),true);
    return g.some(x=>x)?g:giraA(g,0,1,true);
  }
  const vecinas=(i,n)=>[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([a,b])=>[i%n+a,Math.floor(i/n)+b]).filter(([x,y])=>x>=0&&y>=0&&x<n&&y<n).map(([x,y])=>y*n+x);
  const pulsa=(on,i,n)=>{const r=[...on];for(const j of vecinas(i,n))r[j]=r[j]?0:1;return r;};
  /* los canales: a qué lados se abre cada uno (1 arriba, 2 derecha, 4 abajo, 8 izquierda); girar es correr los bits. moja(): por dónde pasa el agua desde la entrada (izquierda) y si llega a la salida (derecha) */
  const LADOS=[[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]],rota=(m,k)=>{k=mod(k,4);return ((m<<k)|(m>>(4-k)))&15;};
  function moja(d,g){
    const M=d.m.map((m,i)=>rota(m,g[i])),w=M.map(()=>0),cola=[],ini=d.en*d.c;if(M[ini]&8){w[ini]=1;cola.push(ini);}
    while(cola.length){const i=cola.shift(),x=i%d.c,y=Math.floor(i/d.c);for(const [b,dx,dy,op] of LADOS){const X=x+dx,Y=y+dy,j=Y*d.c+X;if(!(M[i]&b)||X<0||Y<0||X>=d.c||Y>=d.f||w[j]||!(M[j]&op))continue;w[j]=1;cola.push(j);}}
    const s=d.sa*d.c+d.c-1;return {w,sale:!!w[s]&&!!(M[s]&2)};
  }
  /* un camino al azar de la entrada a la salida, sin cruzarse: [casillas] */
  function cauce(c,f,en,sa,z){
    let mejor=null;
    for(let v=0;v<60;v++){
      const vis=new Set([en*c]),pila=[[en*c]];let r=null;
      while(pila.length){const p=pila.at(-1),i=p.at(-1);if(i===sa*c+c-1){r=p;break;}
        const x=i%c,y=Math.floor(i/c),sig=z.baraja(LADOS).map(([,dx,dy])=>[x+dx,y+dy]).find(([X,Y])=>X>=0&&Y>=0&&X<c&&Y<f&&!vis.has(Y*c+X));
        if(!sig)pila.pop();else{const j=sig[1]*c+sig[0];vis.add(j);pila.push([...p,j]);}}
      if(r&&(!mejor||Math.abs(r.length-c*f*.6)<Math.abs(mejor.length-c*f*.6)))mejor=r;
    }
    return mejor;
  }
  /* deslizar la fila o la columna hasta el hueco (la pieza última); false si el hueco no está en línea */
  function desliza(o,i,c){
    const h=o.indexOf(o.length-1),X=i%c,Y=Math.floor(i/c),hx=h%c,hy=Math.floor(h/c);if(i===h||X!==hx&&Y!==hy)return false;
    const p=X===hx?Math.sign(Y-hy)*c:Math.sign(X-hx);for(let k=h;k!==i;k+=p)o[k]=o[k+p];o[i]=o.length-1;return true;
  }
  const inclina=(d,on)=>{const s=d.pes.reduce((t,p,i)=>t+(on[i]?p:0),0)-d.obj;return Math.sign(s)*Math.min(3,Math.ceil(Math.abs(s)/3));};
  function palabra(largo,z){const L=PALABRAS.filter(p=>largo(p[0].length));return z.uno(L);}
  /* la solución de un puzle de símbolos, con su pista. n: cuántos */
  function secreto(conj,n,z,de){
    if(conj==='letras'){const [w,a]=palabra(l=>l<=6&&Math.abs(l-Math.max(4,n))<=(n>5?1:0),z);return [[...w],a,'La palabra es '+w+'.'];}
    if(conj==='numeros'){
      if(de==='anillos'){const a=z.de(2,5);return [rango(n).map(i=>String(a*2**i)),'Bajo la marca, de fuera adentro, cada número es el doble del anterior.','Empieza en '+a+'.'];}
      const s=z.saca(paleta('numeros'),n);return [s,parejas(s,z),''];}
    const s=z.saca(paleta(conj),n);return [s,(de==='anillos'?'Bajo la marca, de fuera adentro: ':'')+parejas(s,z),''];
  }
  const HAZ={
    piezas(dif,conj,z,o){
      const g=o.gira===true,c=entero(o.c,2,8,[3,4,6][dif-1]),f=g?c:entero(o.f,2,6,[2,3,4][dif-1]),n=c*f;
      const q=z.baraja(rango(n)),ord=Array(n);q.forEach((x,i)=>{ord[x]=q[(i+1)%n];});   // un solo ciclo: ninguna pieza empieza en su sitio
      return {d:{c,f,gira:g,nid:texto(o.nid,80),ar:g?1:numero(o.ar,.4,2.6,1.5),s:z.n(1e6),io:ord,ig:ord.map(()=>g?z.n(4):0)},txt:'La imagen está rota en pedazos. Recomponedla.'+(g?' Algunas piezas están giradas.':''),clave:g?'Tocar la pieza elegida otra vez la gira un cuarto de vuelta.':''};},
    serie(dif,conj,z){
      const [sol,clave,desde]=conj==='numeros'?serieNumeros(dif,z):conj==='letras'?serieLetras(dif,z):serieDibujos(dif,conj,z),hue=z.saca(rango(sol.length).slice(desde-(sol.length<7?1:0)),dif===1?1:2).sort((a,b)=>a-b);
      return {d:{sol,hue,ops:opciones(sol,hue,conj,z)},txt:'¿Qué falta en la serie?',clave};},
    orden(dif,conj,z,o){
      const n=dif+3;let sol,txt,clave='',mas=[];
      if(conj==='numeros'){const pares=z.n(2)===0,baja=z.n(2)===1,num=rango(49).map(i=>i+1),L=z.saca(dif===1?num:num.filter(x=>(x%2===0)===pares),n).sort((a,b)=>baja?b-a:a-b);sol=L.map(String);
        if(dif>1)mas=z.saca(num.filter(x=>(x%2===0)!==pares),3).map(String);txt=(dif>1?'Solo los '+(pares?'pares':'impares')+', de ':'De ')+(baja?'mayor a menor.':'menor a mayor.');}
      else{[sol,txt,clave]=secreto(conj,n,z,'orden');if(dif===3)mas=relleno(conj,sol,2,z);if(mas.length&&conj!=='letras')txt+=' Lo demás no se toca.';}
      return {d:{sol,los:barajaLosas([...sol,...mas],z),final:o.final===true},txt,clave};},
    codigo(dif,conj,z,o){
      const [sol,pis,clave]=secreto(conj,dif+2,z,'codigo'),ayuda=o.ayuda!==false,abc=conj==='numeros'?paleta(conj):[...sol,...relleno(conj,sol,dif===3?4:3,z)].sort((a,b)=>orden(a)-orden(b));
      return {d:{sol,abc,ayuda,iv:arranque(sol,abc,z)},txt:conj==='letras'||!ayuda?pis:'Probad combinaciones: cada intento dice cuántos símbolos están en su sitio y cuántos están en otro.',clave};},
    anillos(dif,conj,z,o){
      const [sol,txt,clave]=secreto(conj,conj==='letras'?Math.min(5,dif+3):dif+2,z,'anillos'),s=sol.slice(0,MAX_SOL.anillos),une=typeof o.une==='boolean'?o.une:dif===3;
      return {d:{sol:s,ani:anillosDe(s,conj,z),une,ig:desalinea(s.length,une,z)},txt,clave};},
    luces(dif,conj,z){
      const n=dif+2;let on=Array(n*n).fill(1),pul=Array(n*n).fill(0);
      for(const i of z.saca(rango(n*n),n+z.n(n))){on=pulsa(on,i,n);pul[i]=1;}
      if(on.every(x=>x)){on=pulsa(on,0,n);pul[0]^=1;}
      return {d:{n,sim:z.uno(paleta('runas')),io:on,ip:pul},txt:'Cada losa despierta o duerme a las que la tocan. Encendedlas todas.',clave:''};},
    palancas(dif,conj,z){
      const n=dif+3,m=dif+2,lig=rango(n).map(()=>z.saca(rango(m),z.de(1,Math.min(3,m-1))).sort((a,b)=>a-b));let c=Array(m).fill(1),q=Array(n).fill(0);
      for(const i of z.baraja(rango(n))){if(q.filter(x=>x).length>=dif+1&&c.some(x=>!x))break;q[i]=1;for(const k of lig[i])c[k]^=1;}
      if(c.every(x=>x)){const i=q.indexOf(1);q[i]=0;for(const k of lig[i])c[k]^=1;}
      return {d:{n,m,lig,iq:q,ic:c},txt:'Cada palanca mueve varios cerrojos. Descorredlos todos.',clave:''};},
    ganzua(dif,conj,z){const n=dif+3;return {d:{sol:z.baraja(rango(n))},txt:'Los pernos se empujan en su orden. Si uno no toca, caen todos.',clave:''};},
    canal(dif,conj,z){
      const [c,f]=[[4,3],[5,4],[7,5]][dif-1],en=z.n(f),sa=z.n(f),cam=cauce(c,f,en,sa,z),m=Array(c*f).fill(0);
      cam.forEach((i,k)=>{const ant=k?cam[k-1]:-1,sig=cam[k+1]??-1,l=j=>j===i-c?1:j===i+c?4:j===i+1?2:8;m[i]=(k?l(ant):8)|(sig>=0?l(sig):2);});
      for(let i=0;i<m.length;i++)if(!m[i])m[i]=z.uno([5,3,3,7]);
      const d={c,f,en,sa,m,ig:m.map(()=>z.n(4))};d.ig[cam[0]]=m[cam[0]]===10?1:z.de(1,3);if(moja(d,d.ig).sale){d.ig=d.ig.map(()=>0);d.ig[cam[0]]=1;if(moja(d,d.ig).sale)d.ig[cam[0]]=2;}
      return {d,txt:'Girad los canales hasta llevar el agua a la salida.',clave:''};},
    balanza(dif,conj,z,o){
      const n=dif+4,pes=z.saca(rango([9,15,24][dif-1]).map(i=>i+1),n),sol=z.saca(rango(n),z.de(2,n-2)).sort((a,b)=>a-b);
      return {d:{pes,sol,obj:sol.reduce((t,i)=>t+pes[i],0),ver:o.ver!==false},txt:'Poned en el platillo las piedras justas para equilibrar la balanza.',clave:''};},
    parejas(dif,conj,z){const s=conj==='numeros'?z.saca(rango(60).map(i=>String(i+1)),dif*2+2):z.saca(paleta(conj),dif*2+2);return {d:{L:z.baraja([...s,...s])},txt:'Levantad las losas de dos en dos hasta emparejarlas todas.',clave:''};},
    desliza(dif,conj,z,o){
      const c=entero(o.c,2,6,[3,4,4][dif-1]),f=entero(o.f,2,5,[2,3,4][dif-1]),n=c*f,io=rango(n);let ant=-1;
      for(let v=0;v<n*20||igual(io,rango(n));v++){const h=io.indexOf(n-1),L=vecinas4(h,c,f).filter(i=>i!==ant),i=z.uno(L.length?L:vecinas4(h,c,f));ant=h;desliza(io,i,c);}
      return {d:{c,f,nid:texto(o.nid,80),ar:numero(o.ar,.4,2.6,1.5),s:z.n(1e6),io},txt:'Deslizad las piezas hacia el hueco hasta recomponer la imagen.',clave:''};},
  };
  const vecinas4=(i,c,f)=>LADOS.map(([,x,y])=>[i%c+x,Math.floor(i/c)+y]).filter(([x,y])=>x>=0&&y>=0&&x<c&&y<f).map(([x,y])=>y*c+x);
  const orden=s=>{const m=/^([#*])(\d+)$/.exec(s);return m?+m[2]:/^\d+$/.test(s)?+s:s.charCodeAt(0);};
  // las ruedas no empiezan ya acertadas, ni siquiera una
  const arranque=(sol,abc,z)=>sol.map(s=>{const L=rango(abc.length).filter(i=>abc[i]!==s);return L.length?z.uno(L):0;});

  /* ---------- cómo va ---------- */
  const INI={piezas:d=>({o:[...d.io],g:[...d.ig],sel:-1}),serie:d=>({v:d.hue.map(()=>''),mal:0}),orden:()=>({on:[],mal:0}),codigo:d=>({v:[...d.iv],his:[]}),anillos:d=>({g:[...d.ig]}),luces:d=>({on:[...d.io],pul:[...d.ip]}),
    palancas:d=>({p:d.iq.map(()=>0),c:[...d.ic],q:[...d.iq]}),ganzua:()=>({on:[],mal:0}),canal:d=>({g:[...d.ig]}),balanza:d=>({on:d.pes.map(()=>0)}),parejas:d=>({ya:d.L.map(()=>0),ab:[]}),desliza:d=>({o:[...d.io]})};
  const FIN={piezas:d=>({o:rango(d.c*d.f),g:Array(d.c*d.f).fill(0),sel:-1}),serie:d=>({v:d.hue.map(i=>d.sol[i]),mal:0}),orden:d=>({on:d.sol.map(s=>d.los.indexOf(s)),mal:0}),codigo:(d,e)=>({v:d.sol.map(s=>d.abc.indexOf(s)),his:e.his||[]}),anillos:d=>({g:d.sol.map(()=>0)}),luces:d=>({on:d.io.map(()=>1),pul:d.io.map(()=>0)}),
    palancas:(d,e)=>({p:e.p.map((x,i)=>x^e.q[i]),c:d.ic.map(()=>1),q:e.q.map(()=>0)}),ganzua:d=>({on:[...d.sol],mal:0}),canal:d=>({g:d.m.map(()=>0)}),balanza:d=>({on:d.pes.map((_,i)=>d.sol.includes(i)?1:0)}),parejas:d=>({ya:d.L.map(()=>1),ab:[]}),desliza:d=>({o:rango(d.c*d.f)})};
  const HECHO={piezas:(d,e)=>e.o.every((x,i)=>x===i)&&e.g.every(x=>!x),serie:(d,e)=>d.hue.length>0&&d.hue.every((i,k)=>e.v[k]===d.sol[i]),orden:(d,e)=>igual(e.on.map(i=>d.los[i]),d.sol),
    codigo:(d,e)=>e.v.every((x,i)=>d.abc[x]===d.sol[i])&&e.his.length>0&&igual(e.his.at(-1).slice(0,d.sol.length),d.sol),anillos:(d,e)=>e.g.every(x=>!x),luces:(d,e)=>e.on.every(x=>x),
    palancas:(d,e)=>e.c.every(x=>x),ganzua:(d,e)=>igual(e.on,d.sol),canal:(d,e)=>moja(d,e.g).sale,balanza:(d,e)=>d.pes.reduce((t,p,i)=>t+(e.on[i]?p:0),0)===d.obj,parejas:(d,e)=>e.ya.every(x=>x),desliza:(d,e)=>e.o.every((x,i)=>x===i)};
  const reinicia=p=>({...p,e:INI[p.t](p.d),ok:false,ko:false,mov:0,fal:0});
  const resuelve=p=>({...p,e:FIN[p.t](p.d,p.e),ok:true,ko:false});
  /* [cuántos en su sitio, cuántos en otro], como en el juego de adivinar la combinación: cada símbolo cuenta una vez */
  function compara(v,sol){let a=0;const x=[],y=[];v.forEach((s,i)=>{if(s===sol[i])a++;else{x.push(s);y.push(sol[i]);}});let c=0;for(const s of x){const i=y.indexOf(s);if(i>=0){c++;y.splice(i,1);}}return [a,c];}
  /* cada una cambia e y devuelve true, 'mal' si ha sido un fallo o false si ahí no pasa nada */
  const TOCA={
    piezas(d,e,k,i){if(k!=='c'||i>=e.o.length)return false;
      if(e.sel<0)e.sel=i;else if(e.sel===i){if(d.gira)e.g[i]=(e.g[i]+1)%4;else e.sel=-1;}
      else{const s=e.sel;[e.o[s],e.o[i]]=[e.o[i],e.o[s]];[e.g[s],e.g[i]]=[e.g[i],e.g[s]];e.sel=-1;}return true;},
    serie(d,e,k,i){if(k==='h'){const j=d.hue.indexOf(i);if(j<0||!e.v[j])return false;e.v[j]='';e.mal=0;return true;}
      if(k!=='o'||i>=d.ops.length)return false;if(e.mal){e.v=e.v.map(()=>'');e.mal=0;}const j=e.v.indexOf('');if(j<0)return false;e.v[j]=d.ops[i];
      if(!e.v.includes('')&&!HECHO.serie(d,e)){e.mal=1;return 'mal';}return true;},
    orden(d,e,k,i){if(k!=='s'||i>=d.los.length)return false;if(e.mal){e.mal=0;e.on=[];}if(e.on.includes(i))return false;
      if(!d.final&&d.los[i]!==d.sol[e.on.length]){e.on=[];e.mal=1;return 'mal';}
      e.on.push(i);if(d.final&&e.on.length===d.sol.length&&!HECHO.orden(d,e)){e.mal=1;return 'mal';}return true;},
    codigo(d,e,k,i){if(k==='ok'){const v=e.v.map(x=>d.abc[x]);e.his=[...e.his,[...v,...compara(v,d.sol)]].slice(-HIST);return HECHO.codigo(d,e)?true:'mal';}
      if(!['u','d'].includes(k)||i>=e.v.length)return false;e.v[i]=mod(e.v[i]+(k==='u'?1:-1),d.abc.length);return true;},
    anillos(d,e,k,i){if(!['r','l'].includes(k)||i>=e.g.length)return false;e.g=giraA(e.g,i,k==='r'?1:-1,d.une);return true;},
    luces(d,e,k,i){if(k!=='c'||i>=e.on.length)return false;e.on=pulsa(e.on,i,d.n);e.pul[i]^=1;return true;},
    palancas(d,e,k,i){if(k!=='p'||i>=d.n)return false;e.p[i]^=1;e.q[i]^=1;for(const x of d.lig[i])e.c[x]^=1;return true;},
    ganzua(d,e,k,i){if(k!=='s'||i>=d.sol.length||e.on.includes(i))return false;e.mal=0;if(d.sol[e.on.length]!==i){e.on=[];e.mal=1;return 'mal';}e.on.push(i);return true;},
    canal(d,e,k,i){if(k!=='c'||i>=d.m.length)return false;e.g[i]=(e.g[i]+1)%4;return true;},
    balanza(d,e,k,i){if(k!=='c'||i>=d.pes.length)return false;e.on[i]^=1;return true;},
    parejas(d,e,k,i){if(k!=='c'||i>=d.L.length||e.ya[i])return false;if(e.ab.length===2)e.ab=[];else if(e.ab.includes(i))return false;
      e.ab.push(i);if(e.ab.length<2)return true;const [a,b]=e.ab;if(d.L[a]!==d.L[b])return 'mal';e.ya[a]=e.ya[b]=1;e.ab=[];return true;},
    desliza(d,e,k,i){return k==='c'&&i<e.o.length&&desliza(e.o,i,d.c);},
  };
  const gasto=p=>CON_FALLOS.includes(p.t)?p.fal:p.mov;
  function toca(p,z){
    const m=/^(ok|[a-z])(\d{0,2})$/.exec(String(z));if(!m||p.ok||p.ko||m[1]!=='ok'&&!m[2])return null;
    const e=clon(p.e),r=TOCA[p.t](p.d,e,m[1],+m[2]||0);if(!r)return null;
    const n={...p,e,ok:HECHO[p.t](p.d,e),mov:Math.min(99999,p.mov+1),fal:Math.min(99999,p.fal+(r==='mal'?1:0))};n.ko=!n.ok&&n.max>0&&gasto(n)>=n.max;return n;
  }
  const paso=(a,b)=>b.ok?'listo':b.ko?'fin':b.fal>a.fal?'fallo':'toque';

  /* ---------- lo que ven los jugadores ---------- */
  /* los anillos salen contados desde como estaban al empezar: por dentro, el símbolo bueno es siempre el primero, y eso sería la solución */
  const VISTA={piezas:(d,e)=>({c:d.c,f:d.f,o:e.o,g:e.g,sel:e.sel,ar:d.ar,s:d.s,gira:d.gira,img:!!d.nid}),serie:(d,e)=>({L:d.sol.map((s,i)=>{const j=d.hue.indexOf(i);return j<0?s:e.v[j];}),H:d.hue,O:d.ops,mal:e.mal}),
    orden:(d,e)=>({L:d.los,on:e.on,n:d.sol.length,mal:e.mal}),codigo:(d,e)=>({V:e.v.map(i=>d.abc[i]),T:d.ayuda?e.his:[],ayuda:d.ayuda,mal:e.his.length&&!HECHO.codigo(d,e)&&igual(e.his.at(-1).slice(0,e.v.length),e.v.map(i=>d.abc[i]))?1:0}),
    anillos:(d,e)=>({A:d.ani.map((r,i)=>r.map((_,j)=>r[mod(j-d.ig[i],SECT)])),g:e.g.map((g,i)=>mod(g-d.ig[i],SECT))}),luces:(d,e)=>({n:d.n,on:e.on,S:d.sim}),
    palancas:(d,e)=>({p:e.p,c:e.c}),ganzua:(d,e)=>({n:d.sol.length,on:e.on,mal:e.mal}),
    canal:(d,e)=>({c:d.c,f:d.f,en:d.en,sa:d.sa,M:d.m.map((m,i)=>rota(m,d.ig[i])),g:e.g.map((g,i)=>mod(g-d.ig[i],4)),w:moja(d,e.g).w}),   // como los anillos: contado desde el principio
    balanza:(d,e)=>({n:d.pes.length,on:e.on,k:inclina(d,e.on),...(d.ver?{pes:d.pes,obj:d.obj}:{})}),   // sin pesos a la vista, ni siquiera llegan
    parejas:(d,e)=>({L:d.L.map((s,i)=>e.ya[i]||e.ab.includes(i)?s:''),ya:e.ya,mal:e.ab.length===2?1:0}),desliza:(d,e)=>({c:d.c,f:d.f,o:e.o,ar:d.ar,s:d.s,img:!!d.nid})};
  const simbolosDe=p=>[...new Set(p.t==='serie'?[...p.d.sol.filter((_,i)=>!p.d.hue.includes(i)),...p.d.ops]:p.t==='orden'?p.d.los:p.t==='codigo'?p.d.abc:p.t==='anillos'?p.d.ani.flat():p.t==='parejas'?paleta(p.conj):[])];
  function vista(p){
    const d=clon(VISTA[p.t](p.d,p.e));if(p.ley&&['runas','simbolos'].includes(p.conj))d.N=simbolosDe(p).map(s=>[s,nombre(s)]);
    if(p.ko)d.K=1;if(p.abre)d.P=p.abre;if(p.max)d.I=[Math.max(0,p.max-gasto(p)),p.max,CON_FALLOS.includes(p.t)?1:0];   // I: los que quedan, de cuántos, y si son fallos o toques
    return {k:p.t,n:p.n,t:p.txt,fin:p.ko?p.mko:p.fin,ok:p.ok,tema:p.tema,d};
  }
  /* la solución, para el máster: [{s: símbolos, t: texto}] */
  function solucion(p){
    const d=p.d;
    if(p.t==='luces'){const L=rango(d.n*d.n).filter(i=>p.e.pul[i]);return {s:[],t:p.ok?'Resuelto.':'Quedan por tocar: '+lista(L.map(i=>'fila '+(Math.floor(i/d.n)+1)+', losa '+(i%d.n+1)))+'.'};}
    if(p.t==='palancas'){const L=rango(d.n).filter(i=>p.e.q[i]);return {s:[],t:p.ok?'Resuelto.':'Quedan por mover: '+lista(L.map(i=>'palanca '+(i+1)))+'.'};}
    if(p.t==='ganzua')return {s:[],t:'De izquierda a derecha, los pernos se empujan en este orden: '+lista(d.sol.map(i=>String(i+1)))+'.'};
    if(p.t==='balanza')return {s:[],t:'Las piedras '+lista(d.sol.map(i=>(i+1)+'.ª'))+', que pesan '+lista(d.sol.map(i=>String(d.pes[i])))+': '+d.obj+' en total.'};
    if(p.t==='canal'){const w=moja(d,d.m.map(()=>0)).w,r=[];let i=d.en*d.c,de=8;for(let v=0;v<w.length&&i!==d.sa*d.c+d.c-1;v++){const l=LADOS.find(([b])=>b!==de&&d.m[i]&b);if(!l)break;r.push(['arriba','derecha','abajo','izquierda'][LADOS.indexOf(l)]);i+=l[2]*d.c+l[1];de=l[3];}return {s:[],t:'El camino desde la entrada: '+lista(r)+'.'};}
    if(p.t==='parejas')return {s:[],t:lista([...new Set(d.L)].map(s=>nombre(s)+' ('+d.L.map((x,i)=>x===s?i+1:0).filter(Boolean).join(' y ')+')'))+'. Las losas se cuentan por filas.'};
    if(p.t==='piezas'||p.t==='desliza')return {s:[],t:p.clave};
    return {s:p.t==='serie'?d.hue.map(i=>d.sol[i]):d.sol,t:[p.t==='anillos'?'De fuera adentro.':'',p.clave].filter(Boolean).join(' ')};
  }

  /* ---------- crear y cambiar ---------- */
  const texto=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').slice(0,n):'',numero=(v,a,b,d)=>{const n=Number(v);return v!==null&&v!==''&&Number.isFinite(n)?Math.min(b,Math.max(a,n)):d;},entero=(v,a,b,d)=>Math.trunc(numero(v,a,b,d));
  const esTipo=t=>TIPOS.some(x=>x[0]===t),simOk=s=>typeof s==='string'&&(/^[#*]/.test(s)?!!trazo(s):s.length>0&&s.length<=4&&!/[\s<>&]/.test(s));
  function nuevo(t,o={},azar=Math.random){
    if(!esTipo(t))t='piezas';const dif=[1,2,3].includes(o.dif)?o.dif:1,conj=CON_CONJ.includes(t)?CONJ.some(c=>c[0]===o.conj)?o.conj:'runas':'',r=HAZ[t](dif,conj,R(azar),o);
    return reinicia({id:nuevoId(azar),t,n:'',txt:r.txt,auto:true,fin:'',clave:r.clave||'',tema:TEMAS.some(x=>x[0]===o.tema)?o.tema:'piedra',dif,conj,ley:o.ley??(conj==='runas'&&!['serie','parejas'].includes(t)),max:0,mko:'',abre:['palancas','ganzua'].includes(t)?'puerta':'',son:true,d:r.d,e:null});
  }
  /* la solución, escrita por el máster. En «orden» y «anillos» no se puede repetir un símbolo (no se sabría cuál). Devuelve null si no vale */
  function conSol(p,L,azar=Math.random){
    const z=R(azar),sol=(Array.isArray(L)?L:[]).filter(simOk).slice(0,MAX_SOL[p.t]||0),d={...p.d,sol};if(sol.length<2||p.t==='orden'&&new Set(sol).size<sol.length)return null;
    if(p.t==='serie'){d.hue=p.d.hue.filter(i=>i<sol.length);if(!d.hue.length)d.hue=[sol.length-1];d.ops=opciones(sol,d.hue,p.conj,z);}
    else if(p.t==='orden')d.los=barajaLosas([...sol,...p.d.los.filter(s=>!p.d.sol.includes(s)&&!sol.includes(s))],z);
    else if(p.t==='codigo'){const dis=[...new Set(sol)];d.abc=p.conj==='numeros'&&sol.every(s=>/^\d$/.test(s))?paleta('numeros'):[...dis,...relleno(p.conj,dis,p.dif===3?4:3,z)].sort((a,b)=>orden(a)-orden(b));d.iv=arranque(sol,d.abc,z);}
    else if(p.t==='anillos'){d.ani=anillosDe(sol,p.conj,z);d.ig=desalinea(sol.length,d.une,z);}
    else return null;
    return reinicia({...p,d,clave:''});
  }
  function conHueco(p,i,azar=Math.random){
    if(p.t!=='serie'||!(i>=0&&i<p.d.sol.length))return null;const hue=(p.d.hue.includes(i)?p.d.hue.filter(x=>x!==i):[...p.d.hue,i]).sort((a,b)=>a-b);if(!hue.length||hue.length===p.d.sol.length)return null;
    return reinicia({...p,d:{...p.d,hue,ops:opciones(p.d.sol,hue,p.conj,R(azar))}});
  }

  /* ---------- lo guardado ---------- */
  const enteros=(L,n,a,b)=>Array.isArray(L)&&L.length===n&&L.every(x=>Number.isInteger(x)&&x>=a&&x<=b),permuta=(L,n)=>enteros(L,n,0,n-1)&&new Set(L).size===n,sims=(L,a,b)=>Array.isArray(L)&&L.length>=a&&L.length<=b&&L.every(simOk);
  const VALE={
    piezas:d=>Number.isInteger(d.c)&&Number.isInteger(d.f)&&d.c>=2&&d.c<=8&&d.f>=2&&d.f<=8&&permuta(d.io,d.c*d.f)&&enteros(d.ig,d.c*d.f,0,3)&&(!d.gira||d.c===d.f)&&{c:d.c,f:d.f,gira:d.gira===true,nid:texto(d.nid,80),ar:d.gira?1:numero(d.ar,.4,2.6,1.5),s:entero(d.s,0,1e6,1),io:d.io,ig:d.ig},
    serie:d=>sims(d.sol,2,10)&&sims(d.ops,1,12)&&Array.isArray(d.hue)&&d.hue.length>0&&enteros(d.hue,d.hue.length,0,d.sol.length-1)&&d.hue.every(i=>d.ops.includes(d.sol[i]))&&{sol:d.sol,hue:d.hue,ops:d.ops},
    orden:d=>sims(d.sol,2,9)&&sims(d.los,2,12)&&new Set(d.los).size===d.los.length&&d.sol.every(s=>d.los.includes(s))&&{sol:d.sol,los:d.los,final:d.final===true},
    codigo:d=>sims(d.sol,2,6)&&sims(d.abc,2,12)&&d.sol.every(s=>d.abc.includes(s))&&enteros(d.iv,d.sol.length,0,d.abc.length-1)&&{sol:d.sol,abc:d.abc,ayuda:d.ayuda!==false,iv:d.iv},
    anillos:d=>sims(d.sol,2,5)&&Array.isArray(d.ani)&&d.ani.length===d.sol.length&&d.ani.every((r,i)=>sims(r,SECT,SECT)&&r[0]===d.sol[i])&&enteros(d.ig,d.sol.length,0,SECT-1)&&{sol:d.sol,ani:d.ani,une:d.une===true,ig:d.ig},
    palancas:d=>Number.isInteger(d.n)&&d.n>=2&&d.n<=8&&Number.isInteger(d.m)&&d.m>=2&&d.m<=8&&Array.isArray(d.lig)&&d.lig.length===d.n&&d.lig.every(l=>Array.isArray(l)&&l.length<=d.m&&enteros(l,l.length,0,d.m-1))&&enteros(d.iq,d.n,0,1)&&enteros(d.ic,d.m,0,1)&&{n:d.n,m:d.m,lig:d.lig,iq:d.iq,ic:d.ic},
    ganzua:d=>Array.isArray(d.sol)&&d.sol.length>=2&&d.sol.length<=8&&permuta(d.sol,d.sol.length)&&{sol:d.sol},
    canal:d=>[d.c,d.f].every(Number.isInteger)&&d.c>=2&&d.c<=8&&d.f>=1&&d.f<=6&&enteros([d.en,d.sa],2,0,d.f-1)&&enteros(d.m,d.c*d.f,1,15)&&enteros(d.ig,d.c*d.f,0,3)&&moja(d,d.m.map(()=>0)).sale&&{c:d.c,f:d.f,en:d.en,sa:d.sa,m:d.m,ig:d.ig},
    balanza:d=>Array.isArray(d.pes)&&d.pes.length>=2&&d.pes.length<=9&&enteros(d.pes,d.pes.length,1,99)&&Array.isArray(d.sol)&&d.sol.length>0&&enteros(d.sol,d.sol.length,0,d.pes.length-1)&&d.obj===d.sol.reduce((t,i)=>t+d.pes[i],0)&&{pes:d.pes,sol:d.sol,obj:d.obj,ver:d.ver!==false},
    parejas:d=>sims(d.L,4,24)&&d.L.every(s=>d.L.filter(x=>x===s).length===2)&&{L:d.L},
    desliza:d=>Number.isInteger(d.c)&&Number.isInteger(d.f)&&d.c>=2&&d.c<=6&&d.f>=2&&d.f<=5&&permuta(d.io,d.c*d.f)&&{c:d.c,f:d.f,nid:texto(d.nid,80),ar:numero(d.ar,.4,2.6,1.5),s:entero(d.s,0,1e6,1),io:d.io},
    luces:d=>Number.isInteger(d.n)&&d.n>=2&&d.n<=6&&enteros(d.io,d.n**2,0,1)&&enteros(d.ip,d.n**2,0,1)&&simOk(d.sim)&&{n:d.n,sim:d.sim,io:d.io,ip:d.ip},
  };
  const VA={
    piezas:(d,e)=>permuta(e.o,d.c*d.f)&&enteros(e.g,d.c*d.f,0,3)&&{o:e.o,g:e.g,sel:entero(e.sel,-1,d.c*d.f-1,-1)},serie:(d,e)=>Array.isArray(e.v)&&e.v.length===d.hue.length&&e.v.every(s=>s===''||d.ops.includes(s))&&{v:e.v,mal:e.mal?1:0},
    orden:(d,e)=>Array.isArray(e.on)&&e.on.length<=d.sol.length&&enteros(e.on,e.on.length,0,d.los.length-1)&&{on:e.on,mal:e.mal?1:0},
    codigo:(d,e)=>enteros(e.v,d.sol.length,0,d.abc.length-1)&&Array.isArray(e.his)&&e.his.length<=HIST&&e.his.every(h=>Array.isArray(h)&&h.length===d.sol.length+2&&h.slice(0,-2).every(simOk)&&h.slice(-2).every(Number.isInteger))&&{v:e.v,his:e.his},
    anillos:(d,e)=>enteros(e.g,d.sol.length,0,SECT-1)&&{g:e.g},luces:(d,e)=>enteros(e.on,d.n**2,0,1)&&enteros(e.pul,d.n**2,0,1)&&{on:e.on,pul:e.pul},
    palancas:(d,e)=>enteros(e.p,d.n,0,1)&&enteros(e.q,d.n,0,1)&&enteros(e.c,d.m,0,1)&&{p:e.p,c:e.c,q:e.q},ganzua:(d,e)=>Array.isArray(e.on)&&enteros(e.on,e.on.length,0,d.sol.length-1)&&{on:e.on,mal:e.mal?1:0},
    canal:(d,e)=>enteros(e.g,d.m.length,0,3)&&{g:e.g},balanza:(d,e)=>enteros(e.on,d.pes.length,0,1)&&{on:e.on},desliza:(d,e)=>permuta(e.o,d.c*d.f)&&{o:e.o},
    parejas:(d,e)=>enteros(e.ya,d.L.length,0,1)&&Array.isArray(e.ab)&&e.ab.length<=2&&enteros(e.ab,e.ab.length,0,d.L.length-1)&&{ya:e.ya,ab:e.ab},
  };
  function norm(x){
    if(!x||typeof x!=='object'||!esTipo(x.t)||!/^[\w-]{1,40}$/.test(x.id||'')||!x.d||typeof x.d!=='object')return null;
    const d=VALE[x.t](x.d);if(!d)return null;
    const p={id:x.id,t:x.t,n:texto(x.n,80),txt:texto(x.txt,600),auto:x.auto===true,fin:texto(x.fin,200),clave:texto(x.clave,300),tema:TEMAS.some(t=>t[0]===x.tema)?x.tema:'piedra',dif:[1,2,3].includes(x.dif)?x.dif:1,
      conj:CON_CONJ.includes(x.t)?CONJ.some(c=>c[0]===x.conj)?x.conj:'runas':'',ley:x.ley===true,max:entero(x.max,0,MAX_INTENTOS,0),mko:texto(x.mko,200),abre:ABRE.some(a=>a[0]===x.abre)?x.abre:'',son:x.son!==false,
      d:clon(d),e:null,ok:false,ko:false,mov:entero(x.mov,0,99999,0),fal:entero(x.fal,0,99999,0)};
    const e=x.e&&typeof x.e==='object'&&VA[p.t](p.d,x.e);if(!e)return reinicia(p);
    p.e=clon(e);p.ok=x.ok===true||HECHO[p.t](p.d,p.e);p.ko=!p.ok&&p.max>0&&gasto(p)>=p.max;return p;
  }
  const titulo=p=>p.n||TIPOS.find(t=>t[0]===p.t)[1];
  return {TIPOS,CONJ,TEMAS,ABRE,CON_CONJ,CON_FALLOS,MAX_INTENTOS,MAX_SOL,SECT,trazo,nombre,nombreLargo,paleta,simOk,nuevo,toca,paso,vista,solucion,conSol,conHueco,reinicia,resuelve,norm,titulo,simbolosDe};
})();
