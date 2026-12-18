import '../compendio/ficha-criatura.js';
import {$,esc,sgn} from '../nucleo/utilidades-iniciales.js';
import {histAbre,tiradaDeDados} from './historial-tiradas.js';
import {catD100,catDado3D} from '../portada/portada-catalogo.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
/* ---------- bandeja de dados ----------
   Cada tirada del usuario (pruebas, salvaciones, habilidades e iniciativa de la hoja; ataque, prueba, daño y PG de las fichas; salvación
   contra muerte; d20 y d100 rápidos) se lanza en una bandeja que aparece en el centro de la pantalla con dados 3D de verdad (dice-box v1.1.4,
   MIT, vendor/dice-box; la misma configuración que desktop/mesa.html) y, cuando paran, el total sale en grande encima; ~3 s después se
   va la bandeja y el cartel se queda solo con una barra que baja hasta que se va él (10 s en total; clic fuera, ✕ o Esc lo quitan antes,
   un clic dentro no). El resultado lo manda la física: llega por onRollComplete. dice-box (3,2 MB) se importa la primera vez que se tira,
   nunca al arrancar. Sin 3D (abierta como file://, donde ni se intenta el import; sin WebGL; fallo de carga, de init o de tirada; tope de
   carga, que deja el 3D apagado para las siguientes; dados que dice-box no tiene o demasiados) la bandeja sale igual con dados dibujados
   (dadosDibuja: los poliedros de catDado3D, lanzados desde un borde con rebotes): se tira con Math.random y el resultado sale al pararse,
   ~1,6-2,3 s. Con «menos movimiento» no hay bandeja: sale solo el resultado grande, en el acto. window.__dadosAnimMs fija la espera de los
   dados dibujados (tests). Con la preferencia apagada (PREFS.bandejaDados===false) los llamadores hacen lo de siempre: aviso síncrono.
   Tiradas solapadas: un clic repetido en el MISMO botón mientras sus dados ruedan se ignora (resuelve null); otra tirada distinta sustituye a
   la anterior, que se cancela (resuelve null: no apunta nada); cerrar la bandeja (✕ o Esc) antes de que paren también la cancela.
   window.__dadosMotor ({roll(notas)→Promise<grupos de dice-box>}) sustituye el motor (tests). */
const DADOS_RES_MS=10000,DADOS_BANDEJA_MS=3000,DADOS_MAX_3D=30,DADOS_TOPE_CARGA=4000,DADOS_TOPE_TIRADA=10000,DADOS_LADOS=[2,4,6,8,10,12,20,100];
const DADOS_ENTRA_MS=250,DADOS_DIB_MS=1300,DADOS_DIB_PASO=60,DADOS_DIB_MAX=12;   // dados dibujados: entrada del panel, lanzamiento (+0-250 ms al azar) y desfase entre dados
const DADOS_COLORES={negro:'#26262b'};   // p.color: dados de otro color que el rojo de siempre (3D: themeColor de dice-box; dibujados: relleno del poliedro)
const DB={motorP:null,sin3d:false,gl:null,pend:null,cierreT:0,salidaT:0,resT:0,banT:0,resFin:0,resQueda:0,pausa:{h:false,f:false},resEv:null,tam:''};
/* el cartel dura DADOS_RES_MS desde que aparece y la bandeja se va DADOS_BANDEJA_MS después de aparecer él; los tests los fijan con
   window.__dadosResMs y window.__dadosBandejaMs (como __dadosAnimMs) */
const dadosResMs=()=>window.__dadosResMs!=null?Math.max(0,+window.__dadosResMs||0):DADOS_RES_MS;
const dadosBandejaMs=()=>window.__dadosBandejaMs!=null?Math.max(0,+window.__dadosBandejaMs||0):DADOS_BANDEJA_MS;
function dadosBandejaOn(){return PREFS.bandejaDados!==false;}
function dadosMenosMov(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);}
function dados3dPosible(){
  if(dadosMenosMov())return false;
  if(window.__dadosMotor)return true;
  if(DB.sin3d)return false;
  if(location.protocol==='file:'){DB.sin3d=true;return false;}   // file://: el import de /vendor y los módulos de dice-box no funcionan; ni se intenta
  if(DB.gl==null){try{const c=document.createElement('canvas');DB.gl=!!(c.getContext('webgl2')||c.getContext('webgl'));}catch{DB.gl=false;}}
  return DB.gl;
}
function dadosNodos(){
  let b=$('#dbandeja');
  if(!b){
    b=document.createElement('div');b.id='dbandeja';b.className='dbandeja';b.setAttribute('popover','manual');
    b.innerHTML='<div class="dbandeja-p"><div class="dbandeja-c" id="dbandeja-c" aria-hidden="true"></div><div class="dbandeja-dib" aria-hidden="true"></div><button type="button" class="dbandeja-x" aria-label="'+esc(T('Cerrar la bandeja de dados'))+'">✕</button></div>';
    b.querySelector('.dbandeja-x').addEventListener('click',()=>dadosCierra());
    const r=document.createElement('div');r.id='dresul';r.className='dresul';r.setAttribute('popover','manual');r.setAttribute('role','status');r.setAttribute('aria-live','polite');
    r.innerHTML='<button type="button" class="dresul-x" aria-label="'+esc(T('Cerrar el resultado'))+'">✕</button><b class="dresul-n"></b><ul class="dresul-lista"></ul><span class="dresul-l"></span>'
      +'<button type="button" class="dresul-hist"><svg class="ic" aria-hidden="true"><use href="#i-d20"/></svg>'+esc(T('Ver historial'))+'</button><span class="dresul-barra" aria-hidden="true"></span>';
    // un clic dentro del cartel ya no lo cierra (se lee y se pulsa «Ver historial»); el de fuera, sí (escucha de captura junto a la de Esc)
    r.querySelector('.dresul-x').addEventListener('click',e=>{e.stopPropagation();dadosCierra();});
    r.querySelector('.dresul-hist').addEventListener('click',e=>{e.stopPropagation();histDesdeCartel();});
    r.addEventListener('pointerenter',()=>dadosPausa('h',true));r.addEventListener('pointerleave',()=>dadosPausa('h',false));
    r.addEventListener('focusin',()=>dadosPausa('f',true));r.addEventListener('focusout',e=>{if(!r.contains(e.relatedTarget))dadosPausa('f',false);});
    document.body.append(b,r);
  }
  return {b,r:$('#dresul')};
}
/* dice-box, una sola vez: el import dinámico solo llega con la primera tirada. assetPath empieza por «/» (dice-box lo pega a location.origin) */
function dadosMotor(){
  if(window.__dadosMotor)return Promise.resolve(window.__dadosMotor);
  if(!DB.motorP)DB.motorP=(async()=>{
    const {default:DiceBox}=await import('/vendor/dice-box/dice-box.es.min.js');
    const bx=new DiceBox({container:'#dbandeja-c',assetPath:'/vendor/dice-box/assets/',scale:6,theme:'default',themeColor:'#8c1c1c',offscreen:true,throwForce:6,spinForce:4,gravity:2});
    let fin=null;bx.onRollComplete=r=>{const f=fin;fin=null;if(f)f(r);};
    await bx.init();
    return {roll:n=>new Promise(res=>{fin=res;try{bx.clear();}catch{}bx.roll(n);}),clear(){try{bx.clear();}catch{}},resize(){dispatchEvent(new Event('resize'));}};   // dice-box no tiene resize público: escucha el de la ventana
  })().catch(e=>{DB.motorP=null;DB.sin3d=true;throw e;});
  return DB.motorP;
}
/* valores de cada grupo a partir de lo que devuelve onRollComplete; null si no cuadra (se tira entonces sin física) */
function dadosLee(g,r){
  if(!Array.isArray(r)||r.length<g.length)return null;
  const out=[];
  for(let i=0;i<g.length;i++){const x=g[i],gr=r[i]||{};let v;
    if(x.sides===100){if(x.qty!==1)return null;let n=Math.round(+gr.value);if(n===0)n=100;v=[n];}   // dice-box junta él las dos piezas del d100
    else v=Object.values(gr.rolls||{}).map(d=>x.sides===2?(+d.value>3?2:1):+d.value);   // el d2 no tiene dado propio: cae un d6 (1-3 → 1, 4-6 → 2)
    if(v.length!==x.qty||v.some(n=>!Number.isInteger(n)||n<1||n>x.sides))return null;
    out.push(v);}
  return out;
}
/* total y desglose: «d20: 14 + 3 − 4 cansancio», «d20: 14 / 9 → 14 + 3» (ventaja), «2d6: 4 + 5 + 3», «d12: 5 + 5 + 2 (Furia)» (p.extras [{v,o}]: bonos con su
   origen, que se suman al total y no se doblan con crítico). p.cuenta(R) puede cambiar lo que quiera */
function dadosCuenta(p,g,vals){
  const mod=+p.mod||0,pen=Math.min(0,+p.pen||0),es20=g.length===1&&g[0].sides===20&&(g[0].qty===1||g[0].qty===2&&!!p.elige);
  let base,det;
  if(es20&&g[0].qty===2){const [a,b]=vals[0];base=p.elige==='min'?Math.min(a,b):Math.max(a,b);det='d20: '+a+' / '+b+' → '+base;}
  else{base=vals.flat().reduce((s,n)=>s+n,0);det=g.map((x,i)=>(x.qty>1?x.qty:'')+'d'+x.sides+': '+vals[i].join(' + ')).join(' · ');}
  if(mod)det+=' '+(mod<0?'−':'+')+' '+Math.abs(mod);
  const ext=(Array.isArray(p.extras)?p.extras:[]).filter(e=>e&&+e.v);   // bonos con origen tras el modificador: «d12: 5 + 5 + 2 (Furia)»
  for(const e of ext)det+=' '+(+e.v<0?'−':'+')+' '+Math.abs(+e.v)+(e.o?' ('+e.o+')':'');
  if(pen)det+=' − '+(-pen)+' '+T('cansancio');
  const R={vals,total:base+mod+ext.reduce((s,e)=>s+(+e.v),0)+pen,base,nat20:es20&&base===20,nat1:es20&&base===1,det,notas:[]};
  if(R.nat20)R.notas.push(T('Natural 20'));else if(R.nat1)R.notas.push(T('Pifia'));
  if(p.porCriatura){const L=typeof p.porCriatura==='function'?p.porCriatura(R):p.porCriatura;
    if(Array.isArray(L)&&L.length){R.lista=L.map(x=>({etq:String(x.etq??''),val:String(x.val??''),det:x.det?String(x.det):''}));R.sinSuma=true;}}
  if(p.cuenta)Object.assign(R,p.cuenta(R)||{});
  return R;
}
/* lo que se lee en el cartel antes del desglose: «Personaje · etiqueta» (p.quien va aparte para el historial de tiradas);
   p.hoja: la tirada sale de la hoja del personaje, cuyo nombre ya está en pantalla, y el cartel enseña solo la etiqueta */
function dadosEtq(p){return p.quien?p.quien+(p.etq?' · '+p.etq:''):p.etq||'';}
function dadosMuestra(R,p){
  const {r}=dadosNodos();
  try{r.hidePopover();}catch{}try{r.showPopover();}catch{}   // vuelve a subirlo a la capa superior: por encima de un diálogo abierto después
  clearTimeout(DB.resT);r.classList.remove('ve','nat20','nat1','sale','pausa');void r.offsetWidth;   // quitar y volver a poner .ve reinicia la barra
  r.classList.toggle('nat20',!!R.nat20);r.classList.toggle('nat1',!!R.nat1);
  /* tirada masiva con un resultado por criatura (R.lista): sin total gigante (la suma de dados de criaturas distintas no significa nada), una fila por criatura */
  const L=Array.isArray(R.lista)&&R.lista.length?R.lista:null,ul=r.querySelector('.dresul-lista');
  r.classList.toggle('lista',!!L);
  r.querySelector('.dresul-n').textContent=L?'':String(R.total);
  ul.replaceChildren(...(L||[]).map(x=>{const li=document.createElement('li'),q=document.createElement('span'),v=document.createElement('b');
    q.className='dresul-q';q.textContent=x.etq;v.textContent=x.val;li.append(q,v);
    if(x.det){const d=document.createElement('small');d.textContent=x.det;li.append(d);}
    return li;}));
  const l=r.querySelector('.dresul-l'),et=p.hoja?p.etq||'':dadosEtq(p);l.textContent=L?et:(et?et+' · ':'')+R.det;
  for(const n of R.notas||[]){const s=document.createElement('span');s.className='dresul-nota';s.textContent=n;l.append(' · ',s);}
  // por fases: el cartel dura ms (la barra baja en ese tiempo) y la bandeja se va antes, a los dadosBandejaMs(), y lo deja solo.
  // resEv: el clic que lo ha abierto en el acto (sin 3D ni con «menos movimiento») no cuenta como clic fuera
  const ms=dadosResMs();r.style.setProperty('--dresul-ms',ms+'ms');DB.pausa={h:false,f:false};DB.resFin=Date.now()+ms;DB.resEv=window.event||null;
  r.classList.add('ve');
  clearTimeout(DB.cierreT);DB.cierreT=setTimeout(dadosCierra,ms);
  clearTimeout(DB.banT);DB.banT=setTimeout(dadosSaleBandeja,dadosBandejaMs());
}
/* pausa del cartel con el ratón encima (k 'h') o el foco dentro (k 'f'): la barra se para (.pausa) y el cierre espera lo que le quedaba */
function dadosPausa(k,v){
  DB.pausa[k]=v;const r=$('#dresul');if(!r||!r.classList.contains('ve')||r.classList.contains('sale'))return;
  const p=DB.pausa.h||DB.pausa.f;if(p===r.classList.contains('pausa'))return;
  r.classList.toggle('pausa',p);
  if(p){clearTimeout(DB.cierreT);DB.resQueda=Math.max(0,DB.resFin-Date.now());}
  else{DB.resFin=Date.now()+DB.resQueda;clearTimeout(DB.cierreT);DB.cierreT=setTimeout(dadosCierra,DB.resQueda);}
}
/* «Ver historial» del cartel: sin el cierre automático, cartel y bandeja se van con fundido y se abre el historial (diálogo modal, que queda
   en la capa superior por encima del cartel mientras este se desvanece) */
function histDesdeCartel(){clearTimeout(DB.cierreT);clearTimeout(DB.banT);dadosCierra();histAbre();}
function dadosAbreBandeja(b){
  clearTimeout(DB.salidaT);
  try{b.hidePopover();}catch{}try{b.showPopover();}catch{}
  void b.offsetWidth;b.classList.add('abierta');   // aparece en el centro con fundido y una ligera escala (transition)
}
function dadosSaleBandeja(){
  const b=$('#dbandeja');if(!b)return;b.classList.remove('abierta');clearTimeout(DB.salidaT);
  DB.salidaT=setTimeout(()=>{if(b.classList.contains('abierta'))return;try{b.hidePopover();}catch{}
    b.classList.remove('dibuja');const d=b.querySelector('.dbandeja-dib');if(d)d.replaceChildren();
    if(DB.motorP)DB.motorP.then(m=>{if(!b.classList.contains('abierta')&&m.clear)m.clear();},()=>{});},300);
}
/* fundido: el cartel se va con un fundido (a la vez que la bandeja); sin él (otra tirada), en el acto */
function dadosQuitaResultado(fundido){
  const r=$('#dresul');if(!r)return;clearTimeout(DB.resT);
  const quita=()=>{r.classList.remove('ve','nat20','nat1','sale','pausa','lista');try{r.hidePopover();}catch{}};
  if(!fundido||!r.classList.contains('ve')||dadosMenosMov()){quita();return;}
  r.classList.add('sale');DB.resT=setTimeout(quita,260);
}
/* ✕, Esc, clic fuera del cartel o fin del tiempo: cartel y bandeja se van a la vez (si la bandeja sigue); si los dados aún ruedan, la tirada se cancela */
function dadosCierra(){clearTimeout(DB.cierreT);clearTimeout(DB.banT);if(DB.pend)DB.pend.fin(null);dadosQuitaResultado(true);dadosSaleBandeja();}
/* Esc con la bandeja o el resultado a la vista: los cierra a ellos primero (aunque haya un diálogo abierto debajo, que no se cierra);
   en cuanto no están, el siguiente Esc pasa al diálogo como siempre */
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;const r=$('#dresul'),b=$('#dbandeja');
  if(!(r&&r.classList.contains('ve')&&!r.classList.contains('sale'))&&!(b&&b.classList.contains('abierta')))return;
  e.preventDefault();e.stopPropagation();dadosCierra();
},true);
/* clic fuera del cartel (en la bandeja, en la app, en otro botón de tirada…) con el cartel a la vista: se van él y la bandeja. En captura,
   antes que nadie: el clic que lanza otra tirada cierra primero el cartel anterior y luego empieza la nueva, sin pisarse; el propio clic
   que acaba de abrir el cartel en el acto (DB.resEv) no lo cierra */
document.addEventListener('click',e=>{
  const r=$('#dresul');if(!r||!r.classList.contains('ve')||r.classList.contains('sale')||e===DB.resEv)return;
  if(e.target instanceof Element&&e.target.closest('#dresul'))return;
  dadosCierra();
},true);
/* Dados dibujados (sin 3D): un poliedro de catDado3D por dado con su etiqueta («d20»), como mucho DADOS_DIB_MAX y un «+N»; el d100 son
   sus dos d10. entra: si hay que esperar a que entre el panel. Devuelve cuánto hay que esperar hasta que paran (ms) */
function dadosDibuja(g,vals,entra,col=''){
  const b=dadosNodos().b,d=b.querySelector('.dbandeja-dib'),L=[];let tot=0;
  g.forEach((x,i)=>vals[i].forEach(v=>{
    const ps=x.sides===100?catD100(v):[{c:x.sides,t:String(v)}];tot+=ps.length;
    for(const q of ps)if(L.length<DADOS_DIB_MAX)L.push({x:col?{...q,col}:q,et:'d'+x.sides});}));
  const k=L.length,dw=k<=1?50:k===2?40:k<=4?33:k<=6?27:k<=9?22:18;   // lado de cada dado en cqmin del fieltro
  d.style.setProperty('--dw',dw+'cqmin');
  d.classList.remove('rodando');
  d.innerHTML=L.map((o,i)=>'<div class="ddado">'+catDado3D(o.x,{i})+'<span class="ddado-et">'+esc(o.et)+'</span></div>').join('')
    +(tot>k?'<span class="ddado-mas">+'+(tot-k)+'</span>':'');
  b.classList.add('dibuja');
  // el lanzamiento: cada dado entra volando desde el borde izquierdo o derecho (.ddado), cae desde arriba y rebota tres veces cada vez más
  // bajo (.cat-d3p), con su sombra (.cat-d3s), mientras gira hasta su cara (cat-gira, CSS); duraciones y lados al azar, uno tras otro
  const W=d.clientWidth||480,ent=entra?DADOS_ENTRA_MS:0,cae='cubic-bezier(.55,.05,.9,.6)',sube='cubic-bezier(.1,.5,.4,1)';let fin=0;
  d.querySelectorAll('.ddado').forEach((el,i)=>{
    const dur=DADOS_DIB_MS+Math.floor(Math.random()*250),ret=ent+Math.min(i,8)*DADOS_DIB_PASO,o={duration:dur,delay:ret,fill:'backwards'};
    fin=Math.max(fin,ret+dur);
    const dado=el.querySelector('.cat-dado');dado.style.setProperty('--cat-dur',dur+'ms');dado.style.setProperty('--cat-ret',ret+'ms');
    if(!el.animate)return;
    const lado=Math.random()<.5?-1:1,x0=lado*(W*(.55+Math.random()*.25)),h=dado.offsetHeight||80,y0=-(h*(.8+Math.random()*.7)),gi=-lado*(60+Math.random()*120);
    el.animate([{translate:x0+'px 0',rotate:gi+'deg',opacity:0},{opacity:1,offset:.08},{translate:x0*.4+'px 0',rotate:gi*.35+'deg',offset:.34},
      {translate:x0*.14+'px 0',rotate:gi*.12+'deg',offset:.58},{translate:x0*.04+'px 0',rotate:gi*.03+'deg',offset:.78},{translate:'0 0',rotate:'0deg',opacity:1}],
      {...o,easing:'cubic-bezier(.25,.6,.35,1)'});
    const p=dado.querySelector('.cat-d3p'),s=dado.querySelector('.cat-d3s'),et=el.querySelector('.ddado-et');
    if(p)p.animate([{translate:'0 '+y0+'px',easing:cae},{translate:'0 0',offset:.34,easing:sube},{translate:'0 '+(-h*.38)+'px',offset:.46,easing:cae},
      {translate:'0 0',offset:.58,easing:sube},{translate:'0 '+(-h*.15)+'px',offset:.68,easing:cae},{translate:'0 0',offset:.78,easing:sube},
      {translate:'0 '+(-h*.05)+'px',offset:.86,easing:cae},{translate:'0 0',offset:.93},{translate:'0 0'}],o);
    if(s)s.animate([{opacity:.15,scale:.45},{opacity:1,scale:1,offset:.34},{opacity:.55,scale:.75,offset:.46},{opacity:1,scale:1,offset:.58},
      {opacity:.8,scale:.9,offset:.68},{opacity:1,scale:1,offset:.78},{opacity:1,scale:1}],o);
    if(et)et.animate([{opacity:0},{opacity:0,offset:.85},{opacity:1}],o);});
  void d.offsetWidth;d.classList.add('rodando');   // el giro (CSS) arranca a la vez
  if(window.__dadosAnimMs!=null)return Math.max(0,+window.__dadosAnimMs||0);
  return fin+80;
}
/* La tirada. p: {grupos:[{qty,sides}], mod, extras ([{v,o}]: bonos con origen), pen (≤ 0, cansancio), elige ('max'|'min': 2d20 con ventaja o desventaja), quien (personaje o
   criatura, opcional), etq, tipo ('d20'|'daño'|'otra', para el historial; por defecto según los dados), marcas, boton, cuenta(R),
   color ('negro': todos los dados de esta tirada de ese color, distintos del rojo de siempre), porCriatura (R=>[{etq,val,det?}] o la lista misma: tirada masiva con un resultado por criatura; el cartel enseña una fila por criatura, sin total
   ni suma, en el orden dado, y la tirada no se apunta en el historial; R.lista y R.sinSuma lo dicen)}.
   Resuelve {vals (por grupo), total, base, nat20, nat1, det, notas, fisica} cuando paran los dados (los 3D o los dibujados; en el acto con
   «menos movimiento»), o null si se cancela. Solo la tirada que se resuelve queda en el historial de tiradas (tiradaDeDados, en cierra) */
function dadosBandeja(p){
  const g=(p.grupos||[]).filter(x=>x.qty>0&&x.sides>0);
  if(DB.pend&&p.boton&&DB.pend.boton===p.boton)return Promise.resolve(null);   // el mismo botón mientras sus dados ruedan
  if(DB.pend)DB.pend.fin(null);   // otra tirada: sustituye a la anterior
  clearTimeout(DB.cierreT);clearTimeout(DB.banT);dadosQuitaResultado();   // banT: que la salida de la bandeja de la tirada anterior no se lleve esta
  const azar=()=>g.map(x=>Array.from({length:x.qty},()=>1+Math.floor(Math.random()*x.sides)));
  const cierra=(vals,fisica)=>{const R=dadosCuenta(p,g,vals);R.fisica=fisica;dadosMuestra(R,p);if(!R.sinSuma)tiradaDeDados(p,g,R);return R;};   // una tirada masiva por criatura no tiene un total que apuntar
  const n=g.reduce((s,x)=>s+x.qty,0),dadoCol=DADOS_COLORES[p.color]||'';   // dados de otro color (p.color), p. ej. la salvación contra muerte en negro
  if(!n||dadosMenosMov()){dadosSaleBandeja();return Promise.resolve(cierra(azar(),false));}   // «menos movimiento»: sin bandeja, en el acto
  const con3d=n<=DADOS_MAX_3D&&g.every(x=>DADOS_LADOS.includes(x.sides))&&dados3dPosible();
  return new Promise(res=>{
    const pe={boton:p.boton||null,t:0,fin:v=>{if(DB.pend!==pe)return;DB.pend=null;clearTimeout(pe.t);res(v);}};
    DB.pend=pe;
    const b=dadosNodos().b,yaAbierta=b.classList.contains('abierta')&&b.matches(':popover-open');
    dadosAbreBandeja(b);
    // sin física: se lanzan los dados dibujados y, al pararse, el resultado (Math.random); entra: si el panel acaba de empezar a aparecer
    const sinFisica=entra=>{if(DB.pend!==pe||pe.dib)return;pe.dib=true;clearTimeout(pe.t);const vals=azar(),ms=dadosDibuja(g,vals,entra,dadoCol);
      pe.t=setTimeout(()=>{if(DB.pend===pe)pe.fin(cierra(vals,false));},ms);};
    if(!con3d){sinFisica(!yaAbierta);return;}
    b.classList.remove('dibuja');b.querySelector('.dbandeja-dib').replaceChildren();
    pe.t=setTimeout(()=>{DB.sin3d=true;sinFisica(false);},DADOS_TOPE_CARGA);   // carga colgada: esta y las siguientes, dibujados
    const sinFisica3d=()=>sinFisica(false);
    dadosMotor().then(m=>{
      if(DB.pend!==pe||pe.dib)return;   // cancelada, o ya ruedan los dibujados (tope de carga)
      const c=$('#dbandeja-c'),k=c.clientWidth+'x'+c.clientHeight;if(k!==DB.tam){DB.tam=k;if(m.resize)m.resize();}
      clearTimeout(pe.t);pe.t=setTimeout(sinFisica3d,DADOS_TOPE_TIRADA);
      return Promise.resolve(m.roll(g.map(x=>dadoCol?{qty:x.qty,sides:x.sides===2?6:x.sides,themeColor:dadoCol}:x.qty+'d'+(x.sides===2?6:x.sides)))).then(r=>{
        if(DB.pend!==pe||pe.dib)return;   // cancelada, o ya se pasó a los dibujados (tope de tirada)
        const vals=dadosLee(g,r);if(!vals){sinFisica3d();return;}
        pe.fin(cierra(vals,true));});
    }).catch(e=>{console.warn('dadosBandeja',e);sinFisica3d();});
  });
}
/* «2d6+3» como la entiende roll(): {n (doblado con crítico), d, k}; null si no son dados */
function dadosExpr(expr,crit=false){
  const t=String(expr??'').replace(/\s/g,'').replace(/−/g,'-').toLowerCase(),m=t.match(/^(\d*)[dw](\d+)([+-]\d+)?$/);
  if(!m)return null;let n=+(m[1]||1);if(crit)n*=2;return {n:Math.min(n,200),d:+m[2],k:+(m[3]||0)};
}
/* el mismo {v,txt} que roll(), con los dados que cayeron en la bandeja */
function dadosTxt(x,rs){const s=rs.reduce((a,b)=>a+b,0),k=x.k;return {v:Math.max(0,s+k),txt:`${x.n}d${x.d}${k?sgn(k):''} → [${rs.join(', ')}]${k?sgn(k):''} = ${s+k}`};}

export {DADOS_RES_MS,DADOS_BANDEJA_MS,DADOS_MAX_3D,DADOS_TOPE_CARGA,DADOS_TOPE_TIRADA,DADOS_LADOS,DADOS_ENTRA_MS,DADOS_DIB_MS,DADOS_DIB_PASO,DADOS_DIB_MAX,DB,dadosResMs,dadosBandejaMs,dadosBandejaOn,dadosMenosMov,dados3dPosible,dadosNodos,dadosMotor,dadosLee,dadosCuenta,dadosEtq,dadosMuestra,dadosPausa,histDesdeCartel,dadosAbreBandeja,dadosSaleBandeja,dadosQuitaResultado,dadosCierra,dadosDibuja,dadosBandeja,dadosExpr,dadosTxt};
