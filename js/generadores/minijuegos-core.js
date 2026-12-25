/* Minijuegos: núcleo puro (window.Minijuegos), sin DOM ni dados. Un minijuego tiene normas, apuesta, premio, notas del máster y FASES; cada fase, el texto que se lee a los jugadores y sus
   tiradas. Una tirada dice qué dados, qué se suma (característica, salvación o habilidad), y cómo se resuelve:
     cd    contra una CD, que puede subir cada ronda; superarla da un acierto y fallarla, un fallo
     alta  todos tiran y la más alta se lleva el acierto (en empate, nadie)
     info  solo se enseña el resultado
   `pts`: si suma a la cuenta de aciertos y fallos; `ver`: si su nombre sale en la ventana de mesa.
   La partida lleva la ronda, la fase, los participantes y sus marcas: `meta` aciertos ganan y `tope` fallos eliminan (0 = no cuenta). Los minijuegos de la app (MODELOS) son originales.
   mesa() da las capas de la ventana de mesa: nunca salen las notas del máster ni los textos de éxito y fallo, y la CD solo si se pide. */
window.Minijuegos=(()=>{
  const CLASES=[['bebida','Bebida'],['cartas','Cartas'],['dados','Dados'],['fuerza','Fuerza'],['punteria','Puntería'],['ingenio','Ingenio'],['otro','Otro']];
  const MODOS=[['cd','Contra una CD'],['alta','Gana la más alta'],['info','Solo el resultado']];
  const MAX={juegos:80,fases:12,tiradas:8,gente:16,partidas:10,nombre:80,corto:200,texto:3000};
  const AB=['fue','des','con','int','sab','car'];
  const str=(v,n)=>String(v??'').replace(/\r\n?/g,'\n').slice(0,n);
  const ent=(v,a,b,d)=>{const n=Math.round(Number(v));return v===''||v==null||!Number.isFinite(n)?d:Math.min(b,Math.max(a,n));};
  const uid=()=>'m'+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-5);
  const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,40}$/.test(v);
  const de=(L,v,d)=>L.some(x=>x[0]===v)?v:d;
  /* «2d6+1»: {n, d, k}; null si no son dados */
  function dado(t){const m=/^(\d{0,2})d(\d{1,3})([+-]\d{1,2})?$/.exec(String(t??'').toLowerCase().replace(/\s/g,'').replace(/−/g,'-'));if(!m)return null;
    const n=+(m[1]||1),d=+m[2];return n>=1&&n<=20&&d>=2&&d<=100?{n,d,k:+(m[3]||0)}:null;}
  const dadoTxt=x=>(x.n>1?x.n:'1')+'d'+x.d+(x.k?(x.k<0?'-':'+')+Math.abs(x.k):'');
  const claveOk=h=>{const m=/^(car|salv|hab):([a-z]+)$/.exec(String(h||''));return !!m&&(m[1]==='hab'||AB.includes(m[2]));};

  function tirada(x){x=x&&typeof x==='object'?x:{};const d=dado(x.dados);
    return {id:idOk(x.id)?x.id:uid(),n:str(x.n,MAX.nombre),dados:d?dadoTxt(d):'1d20',h:claveOk(x.h)?x.h:'',modo:de(MODOS,x.modo,'cd'),cd:ent(x.cd,1,60,12),sube:ent(x.sube,0,20,0),pts:x.pts!==false,ver:x.ver!==false,ok:str(x.ok,500),no:str(x.no,500)};}
  function fase(x){x=x&&typeof x==='object'?x:{};return {id:idOk(x.id)?x.id:uid(),n:str(x.n,MAX.nombre),t:str(x.t,MAX.texto),tiradas:(Array.isArray(x.tiradas)?x.tiradas:[]).slice(0,MAX.tiradas).map(tirada)};}
  function norm(x){if(!x||typeof x!=='object'||Array.isArray(x))return null;
    const f=(Array.isArray(x.fases)?x.fases:[]).slice(0,MAX.fases).map(fase);
    return {id:idOk(x.id)?x.id:uid(),n:str(x.n,MAX.nombre).trim()||'Minijuego sin nombre',clase:de(CLASES,x.clase,'otro'),normas:str(x.normas,MAX.texto),apuesta:str(x.apuesta,MAX.corto),premio:str(x.premio,MAX.corto),
      master:str(x.master,MAX.texto),meta:ent(x.meta,0,20,0),tope:ent(x.tope,0,20,0),fases:f.length?f:[fase({n:'Primera fase'})]};}
  const lista=L=>{const v=new Set();return (Array.isArray(L)?L:[]).map(norm).filter(j=>j&&!v.has(j.id)&&v.add(j.id)).slice(0,MAX.juegos);};
  /* copia propia de un minijuego (de la app o mío): otros identificadores, para que no compartan partida */
  function copia(j,n){const c=JSON.parse(JSON.stringify(j));delete c.id;for(const f of c.fases){delete f.id;for(const t of f.tiradas)delete t.id;}if(n)c.n=n;return norm(c);}
  const claseN=k=>(CLASES.find(x=>x[0]===k)||CLASES[CLASES.length-1])[1];

  /* ---------- la partida ---------- */
  const persona=p=>({id:idOk(p.id)?p.id:uid(),n:str(p.n,MAX.nombre).trim()||'Sin nombre',pj:idOk(p.pj)?p.pj:'',mod:ent(p.mod,-10,30,0),v:p.v==='max'||p.v==='min'?p.v:'',ok:ent(p.ok,0,99,0),no:ent(p.no,0,99,0)});
  const nueva=(camp,gente)=>({camp:String(camp||''),ronda:1,fase:0,res:{},gente:(gente||[]).slice(0,MAX.gente).map(p=>persona({...p,ok:0,no:0}))});
  function partida(x,j){if(!x||typeof x!=='object')return null;
    const p={camp:str(x.camp,80),ronda:ent(x.ronda,1,99,1),fase:ent(x.fase,0,j.fases.length-1,0),gente:(Array.isArray(x.gente)?x.gente:[]).slice(0,MAX.gente).filter(y=>y&&typeof y==='object').map(persona),res:{}};
    const ids=new Set(j.fases.flatMap(f=>f.tiradas.map(t=>t.id))),qs=new Set(p.gente.map(y=>y.id));
    if(x.res&&typeof x.res==='object')for(const [k,r] of Object.entries(x.res)){if(!ids.has(k)||!r||typeof r!=='object')continue;
      const t={},pt={};for(const [q,n] of Object.entries(r.t||{}))if(qs.has(q)&&Number.isFinite(n))t[q]=n;for(const [q,n] of Object.entries(r.p||{}))if(qs.has(q)&&(n===1||n===-1))pt[q]=n;
      p.res[k]={r:ent(r.r,1,99,1),t,p:pt};}
    return p;}
  const cd=(t,ronda)=>t.cd+t.sube*(Math.max(1,ronda)-1);
  const fuera=(j,p)=>j.tope>0&&p.no>=j.tope;
  // los resultados de una tirada en la ronda que se juega: {id de participante: total}
  const deRonda=(P,t)=>P.res[t.id]&&P.res[t.id].r===P.ronda?P.res[t.id].t:{};
  /* cómo queda cada uno: {id: 1 acierto | -1 fallo | 0}. En «la más alta» no hay ganador hasta que han tirado todos los que siguen */
  function salen(j,P,t){
    const T=deRonda(P,t),ids=Object.keys(T),o={};for(const i of ids)o[i]=0;
    if(t.modo==='cd'){const c=cd(t,P.ronda);for(const i of ids)o[i]=T[i]>=c?1:-1;}
    else if(t.modo==='alta'&&ids.length>1&&P.gente.every(p=>Object.hasOwn(T,p.id)||fuera(j,p))){const m=Math.max(...Object.values(T)),g=ids.filter(i=>T[i]===m);if(g.length===1)o[g[0]]=1;}
    return o;}
  /* apunta unos totales ({id: total}). Repetir una tirada en la misma ronda cambia su marca, no suma otra */
  function apunta(j,P,t,tot){
    const suma=(m,s)=>{for(const p of P.gente){const v=m[p.id];if(v===1)p.ok=Math.max(0,p.ok+s);else if(v===-1)p.no=Math.max(0,p.no+s);}};
    let r=P.res[t.id];if(!r||r.r!==P.ronda)r=P.res[t.id]={r:P.ronda,t:{},p:{}};
    suma(r.p,-1);r.p={};Object.assign(r.t,tot);
    if(t.pts){const s=salen(j,P,t);for(const i of Object.keys(s))if(s[i])r.p[i]=s[i];suma(r.p,1);}
    return P;}
  function quita(P,id){P.gente=P.gente.filter(p=>p.id!==id);for(const r of Object.values(P.res)){delete r.t[id];delete r.p[id];}return P;}
  /* cómo va: {gana:[participantes], fin, txt} */
  function estado(j,P){
    const G=P.gente,nom=l=>l.map(p=>p.n).join(' y ');
    const m=j.meta?G.filter(p=>p.ok>=j.meta&&!fuera(j,p)):[];if(m.length)return {gana:m,fin:true,txt:(m.length>1?'Llegan a la vez: ':'Gana ')+nom(m)};
    if(j.tope&&G.length>1){const q=G.filter(p=>!fuera(j,p));if(q.length===1)return {gana:q,fin:true,txt:'Solo queda en pie '+q[0].n};if(!q.length)return {gana:[],fin:true,txt:'No queda nadie en pie'};}
    return {gana:[],fin:false,txt:''};}
  const reglaFin=j=>[j.meta?'Gana quien llegue a '+j.meta+(j.meta===1?' acierto':' aciertos'):'',j.tope?(j.tope===1?'Un fallo elimina':j.tope+' fallos eliminan'):''].filter(Boolean).join('. ');

  /* ---------- la ventana de mesa ---------- */
  const plano=s=>String(s||'').replace(/\*\*/g,'').replace(/\n{3,}/g,'\n\n').trim();
  /* el tamaño de letra (en % del alto) con el que un texto cabe en una caja de w × h, en % de un lienzo de 16:9 */
  function cabe(t,w,h,max=6.4,min=1.8){
    const an=w*16/9-2,L=String(t).split('\n');
    for(let s=max;s>min;s-=.2){const c=Math.max(1,Math.floor(an/(s*.53)));if(L.reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/c*1.06)),0)*s*1.22<=h)return Math.round(s*10)/10;}
    return min;}
  const marca=(j,p)=>[j.meta||!j.tope?p.ok+(j.meta?'/'+j.meta:'')+(p.ok===1&&!j.meta?' acierto':' aciertos'):'',j.tope?p.no+'/'+j.tope+' fallos':''].filter(Boolean).join(', ')+(fuera(j,p)?' (fuera)':'');
  const CAPA='minijuego-';
  /* o: {que:'normas'|'fase'|'marcador', cd, marcador, nomH(clave)} */
  function mesa(j,P,o){
    const F=j.fases[P.fase]||j.fases[0],gente=o.marcador&&o.que!=='marcador'&&P.gente.length>0,fin=estado(j,P);let tit=j.n,t='';
    if(o.que==='normas')t=[plano(j.normas),reglaFin(j)&&reglaFin(j)+'.',j.apuesta&&'Apuesta: '+j.apuesta,j.premio&&'Premio: '+j.premio].filter(Boolean).join('\n\n');
    else if(o.que==='marcador')t=['Ronda '+P.ronda,...P.gente.map(p=>p.n+': '+marca(j,p)),fin.txt].filter(Boolean).join('\n');
    else{tit=j.n+(F.n?' · '+F.n:'');
      t=[plano(F.t),F.tiradas.filter(x=>x.ver).map(x=>[x.n,o.nomH&&x.h?o.nomH(x.h):'',x.modo==='alta'?'gana la más alta':x.modo==='cd'&&o.cd?'CD '+cd(x,P.ronda):''].filter((v,i,l)=>v&&l.indexOf(v)===i).join(' · ')).filter(Boolean).join('\n')].filter(Boolean).join('\n\n');}
    const base={tipo:'texto',visible:true,op:1,x:8,w:84,fondo:'#14110d',fuente:'serif',alin:'centro',negrita:false,color:'#f1ece0'},hc=gente?53:73;
    t=(t||tit).slice(0,2000);
    const L=[{...base,id:CAPA+'titulo',y:6,h:14,t:tit,negrita:true,color:'#f2c46e',tam:cabe(tit,84,11,7.5,3)},{...base,id:CAPA+'texto',y:20,h:hc,t,tam:cabe(t,84,hc-4)}];
    if(gente){const m='Ronda '+P.ronda+' · '+(fin.txt||P.gente.map(p=>p.n+': '+marca(j,p)).join(' · '));L.push({...base,id:CAPA+'marcador',y:73,h:20,t:m.slice(0,2000),color:'#d2c4a4',tam:cabe(m,84,16,4.6)});}
    return L;}
  const esCapa=c=>!!c&&String(c.id||'').startsWith(CAPA);

  /* ---------- fuera de aquí: como nota de la campaña («Puzzles y juegos») y como texto ---------- */
  function lineaTirada(t,nomH){return [t.n||'Tirada',t.h&&nomH?nomH(t.h):'',t.dados==='1d20'?'':t.dados,t.modo==='cd'?'CD '+t.cd+(t.sube?' (+'+t.sube+' por ronda)':''):t.modo==='alta'?'gana la más alta':''].filter((v,i,l)=>v&&l.indexOf(v)===i).join(' · ');}
  function cuerpo(j,nomH,md){const b=s=>md?'**'+s+'**':s;
    return [j.normas,reglaFin(j)&&reglaFin(j)+'.',...j.fases.map((f,i)=>[b((i+1)+'. '+(f.n||'Fase')),f.t,...f.tiradas.flatMap(t=>['- '+lineaTirada(t,nomH),t.ok?'  - Si lo consigue: '+t.ok:'',t.no?'  - Si falla: '+t.no:''])].filter(Boolean).join('\n'))].filter(Boolean).join('\n\n');}
  const nota=(j,nomH)=>({tipo:'puzzle',nombre:j.n,campos:{estado:'pendiente',clase:'minijuego: '+claseN(j.clase).toLowerCase(),reglas:cuerpo(j,nomH,true),solucion:j.master,recompensa:[j.premio,j.apuesta&&'apuesta: '+j.apuesta].filter(Boolean).join('; ')}});
  const texto=(j,nomH)=>[j.n,j.apuesta&&'Apuesta: '+j.apuesta,j.premio&&'Premio: '+j.premio,cuerpo(j,nomH,false),j.master&&'Notas del máster: '+j.master].filter(Boolean).join('\n\n');

  /* ---------- los de la propia app ---------- */
  const T=(id,n,o)=>({id,n,...o}),MODELOS=[
    {id:'app:ultima-jarra',n:'La última jarra',clase:'bebida',apuesta:'1 po por cabeza',premio:'El bote y una ronda gratis',tope:3,
      normas:'Todos beben a la vez, una jarra por ronda. Cada ronda la bebida es más fuerte. Quien pierda el equilibrio, la compostura o la cena acumula un fallo.',
      master:'Es una competición amistosa: nadie sufre daño. Si quieres consecuencias, quien caiga puede pasar la siguiente hora con la condición de envenenado. Un tabernero tramposo puede aguar la jarra de su favorito.',
      fases:[{id:'jarra-1',n:'La apuesta',t:'El tabernero golpea la barra con una jarra vacía y pide silencio. Las monedas, al centro de la mesa.',tiradas:[
          T('jarra-t1','Calar a los rivales',{h:'hab:perspicacia',cd:12,pts:false,ok:'Sabe qué rival aguanta menos y cuál finge.',no:'Todos le parecen igual de sobrios.'})]},
        {id:'jarra-2',n:'¡Arriba!',t:'Las jarras suben, chocan y se vacían. Hay que dejarla boca abajo sin que caiga una gota.',tiradas:[
          T('jarra-t2','Aguantar la jarra',{h:'salv:con',cd:10,sube:2,ok:'Golpea la mesa con la jarra vacía y pide otra.',no:'La sala le da vueltas: un fallo.'})]},
        {id:'jarra-3',n:'Entre jarra y jarra',t:'Es el momento de presumir, cantar o distraer a los demás antes de la siguiente ronda.',tiradas:[
          T('jarra-t3','Tirar la jarra con disimulo',{h:'hab:juego',cd:15,pts:false,ver:false,ok:'Nadie lo ve: ventaja en la siguiente jarra.',no:'Lo pillan: la siguiente jarra es doble y la bebe con desventaja.'})]}]},
    {id:'app:cuervo-y-corona',n:'Cuervo y corona',clase:'cartas',apuesta:'5 po para entrar',premio:'Todo lo que haya en la mesa',meta:3,
      normas:'Se juega con una baraja de cuervos y coronas. En cada mano se reparte, se sube la apuesta y se descubren las cartas. Quien se lleva la mano suma un acierto.',
      master:'La partida se decide en «Descubrir las cartas». Las otras tiradas solo dan ventaja o desventaja, o meten en un lío. Pregunta a cada jugador cómo juega: con cabeza, con cara o con las mangas.',
      fases:[{id:'cuervo-1',n:'El reparto',t:'Cinco cartas boca abajo para cada uno. Nadie habla, pero todos miran.',tiradas:[
          T('cuervo-t1','Leer la mesa',{h:'hab:perspicacia',cd:13,pts:false,ok:'Reconoce el gesto de un rival: ventaja al descubrir las cartas.',no:'No saca nada en claro.'}),
          T('cuervo-t2','Guardarse una carta',{h:'hab:juego',cd:15,pts:false,ver:false,ok:'Ventaja al descubrir las cartas.',no:'Alguien lo ha visto y lo dirá en el peor momento.'})]},
        {id:'cuervo-2',n:'La subida',t:'Se puede subir la apuesta, igualarla o dejar las cartas y perder lo puesto.',tiradas:[
          T('cuervo-t3','Farolear',{h:'hab:engano',cd:14,pts:false,ok:'Un rival duda y descubre sus cartas con desventaja.',no:'Se le nota: descubre las suyas con desventaja.'})]},
        {id:'cuervo-3',n:'Descubrir las cartas',t:'Las cartas, sobre la mesa. La mejor mano se lleva la baza.',tiradas:[
          T('cuervo-t4','La mano',{h:'car:int',modo:'alta',ok:'Se lleva la baza.'})]}]},
    {id:'app:pulso',n:'El pulso del herrero',clase:'fuerza',apuesta:'Lo que se atrevan a poner',premio:'El doble de lo apostado',meta:2,
      normas:'Codo en la mesa y mano contra mano. Hay que ganar dos asaltos. Quien levanta el codo pierde el asalto.',
      master:'Pensado para dos. Añade al rival como participante con su modificador.',
      fases:[{id:'pulso-1',n:'Las miradas',t:'Los dos rivales se agarran la mano. La gente hace corro y se cruzan apuestas.',tiradas:[
          T('pulso-t1','Intimidar al rival',{h:'hab:intimidacion',cd:13,pts:false,ok:'El rival tira el primer asalto con desventaja.',no:'El rival se ríe y aprieta más.'})]},
        {id:'pulso-2',n:'El asalto',t:'¡Ya! Los brazos tiemblan y la mesa cruje.',tiradas:[T('pulso-t2','Empujar',{h:'hab:atletismo',modo:'alta',ok:'Dobla el brazo del rival y gana el asalto.'})]}]},
    {id:'app:cuchillos',n:'Cuchillos al barril',clase:'punteria',apuesta:'2 pp por lanzamiento',premio:'Un cuchillo bien equilibrado',meta:3,tope:3,
      normas:'Un cuchillo por ronda contra la tapa de un barril. Después de cada ronda, la raya se aleja un paso.',
      master:'Con viento, humo o bebida de por medio, desventaja.',
      fases:[{id:'cuchillo-1',n:'El lanzamiento',t:'Pie en la raya, respiración contenida. El barril tiene un ojo de buey pintado con tiza.',tiradas:[
          T('cuchillo-t1','Lanzar',{h:'car:des',cd:11,sube:1,ok:'Clavado.',no:'Rebota y alguien grita al fondo.'})]}]},
    {id:'app:huesos',n:'Los huesos del ahogado',clase:'dados',apuesta:'1 pp por tirada',premio:'El bote',meta:3,
      normas:'Cada uno agita el cubilete y lanza tres huesos. La suma más alta se lleva la ronda. Si empatan, el bote se queda para la siguiente.',
      master:'Aquí manda la suerte. Los dados cargados se notan con Investigación o Juego de manos (CD 14).',
      fases:[{id:'huesos-1',n:'El cubilete',t:'Los huesos suenan dentro del cubilete como dientes. Todos lo levantan a la vez.',tiradas:[
          T('huesos-t1','Lanzar los huesos',{dados:'3d6',modo:'alta',ok:'Se lleva la ronda.'})]}]},
    {id:'app:ratas',n:'La gran carrera de ratas',clase:'otro',apuesta:'5 pp a una rata',premio:'Cuatro veces lo apostado',meta:3,
      normas:'Cada uno apuesta por una rata y le pone nombre. La pista tiene tres tramos: la rata que gana más tramos se lleva la carrera.',
      master:'Añade como participantes las ratas de los rivales. Quien se gane a su rata o haga trampas tiene ventaja en el tramo siguiente.',
      fases:[{id:'ratas-1',n:'La elección',t:'Las jaulas se agitan sobre el mostrador. Hay una rata tuerta, otra con un lazo y otra que no para de mirar el queso.',tiradas:[
          T('ratas-t1','Ganarse a la rata',{h:'hab:animales',cd:12,pts:false,ok:'La rata lo sigue con la mirada: ventaja en el primer tramo.',no:'Le muerde un dedo.'})]},
        {id:'ratas-2',n:'La carrera',t:'¡Se abren las jaulas! Los gritos hacen temblar los vasos.',tiradas:[
          T('ratas-t2','Correr el tramo',{modo:'alta',ok:'Su rata gana el tramo.'}),
          T('ratas-t3','Soplar migas de queso',{h:'hab:juego',cd:14,pts:false,ver:false,ok:'Ventaja en el siguiente tramo.',no:'El corredor de apuestas lo ve y exige una explicación.'})]}]},
    {id:'app:acertijos',n:'Duelo de acertijos',clase:'ingenio',apuesta:'Una respuesta sincera',premio:'Un secreto del rival',meta:3,tope:3,
      normas:'Por turnos, uno plantea un acertijo y los demás lo responden. Acertar da un punto. Tres respuestas equivocadas y se acabó.',
      master:'Si un jugador propone o resuelve un acertijo de verdad, dale el acierto sin tirar. Sirve igual con un sabio de taberna que con una esfinge aburrida.',
      fases:[{id:'acertijos-1',n:'La pregunta',t:'Se hace el silencio. El rival entrelaza los dedos, sonríe y plantea su acertijo.',tiradas:[
          T('acertijos-t1','Leer una pista en su cara',{h:'hab:perspicacia',cd:14,pts:false,ok:'Ventaja en la respuesta.',no:'Su sonrisa no dice nada.'})]},
        {id:'acertijos-2',n:'La respuesta',t:'La arena cae en el reloj. Hay que contestar antes del último grano.',tiradas:[
          T('acertijos-t2','Responder',{h:'hab:investigacion',cd:12,sube:1,ok:'¡Correcto!',no:'El rival niega despacio con la cabeza.'})]}]},
    {id:'app:cerdo',n:'El cerdo engrasado',clase:'fuerza',apuesta:'La inscripción: 1 pp',premio:'El cerdo',meta:3,
      normas:'Un cerdo untado de grasa, un corral lleno de barro y todo el pueblo mirando. Gana quien consiga sujetarlo tres veces.',
      master:'Es para reírse: describe cada fallo. Quien falle por 5 o más acaba de bruces en el barro y tira la siguiente con desventaja.',
      fases:[{id:'cerdo-1',n:'Acorralarlo',t:'El cerdo sale disparado, chillando, entre las piernas de la gente.',tiradas:[
          T('cerdo-t1','Adivinar por dónde sale',{h:'hab:animales',cd:11,pts:false,ok:'Le corta el paso: ventaja para agarrarlo.',no:'El cerdo lo regatea.'})]},
        {id:'cerdo-2',n:'¡Agárralo!',t:'Ahí está, contra la valla. Ahora o nunca.',tiradas:[
          T('cerdo-t2','Sujetar al cerdo',{h:'hab:atletismo',cd:14,ok:'Lo levanta en brazos un momento.',no:'Se le escurre como un pez.'})]}]},
    {id:'app:baile',n:'El baile de la cosecha',clase:'otro',apuesta:'El orgullo',premio:'La corona de espigas y una ronda gratis',meta:3,tope:2,
      normas:'La música se acelera en cada ronda. Quien pierde el paso dos veces deja la pista. Gana quien enlace tres pasos perfectos o quede en pie.',
      master:'Bailar en pareja: los dos tiran y se quedan con la mejor. Impresionar al público puede abrir puertas en el pueblo.',
      fases:[{id:'baile-1',n:'Salir a la pista',t:'Suenan la gaita y el tambor. Alguien tiende la mano.',tiradas:[
          T('baile-t1','Meterse al público en el bolsillo',{h:'hab:interpretacion',cd:13,pts:false,ok:'Lo jalean: ventaja en el siguiente paso.',no:'Un silbido al fondo.'})]},
        {id:'baile-2',n:'Más deprisa',t:'El tambor aprieta. Vueltas, palmas y otra vuelta.',tiradas:[
          T('baile-t2','Seguir el ritmo',{h:'hab:acrobacias',cd:10,sube:1,ok:'Un paso perfecto.',no:'Pisa a su pareja.'})]}]}
  ].map(j=>Object.freeze({...norm(j),app:true}));
  return {CLASES,MODOS,MAX,MODELOS,uid,dado,norm,lista,copia,claseN,fase,tirada,persona,nueva,partida,cd,fuera,deRonda,salen,apunta,quita,estado,reglaFin,marca,cabe,mesa,esCapa,nota,texto,lineaTirada};
})();
