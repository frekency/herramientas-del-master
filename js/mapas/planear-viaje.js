import {esc} from '../nucleo/utilidades-iniciales.js';
import {toast} from '../combate/combate.js';
import {CP,cpGet} from '../campana/campana-datos.js';
import {relLoad} from '../campana/sesiones-y-reloj.js';
import {grpNotasJugadores} from '../campana/grupos-campana.js';
import {PJC,pjCargado,pjLoad} from '../personajes/personajes-motor.js';
import {dadosBandeja,dadosBandejaOn,dadosCuenta} from '../dados/dados-bandeja.js';
import {tiradaDeDados} from '../dados/historial-tiradas.js';
/* ---------- Planear un viaje (solo máster), dentro de «Consultar mapa» ----------
   Se marca la ruta pulsando en el mapa; cada tramo lleva su terreno. De la distancia salen los días, las jornadas y los suministros (Viajes, js/campana/viaje-core.js).
   Las rutas que van del mismo sitio al mismo sitio son alternativas y se comparan: el camino, el atajo por el bosque…
   Las rutas viven en la nota del grupo de jugadores (campos.rutas, nunca publicadas) y la escala en la nota del lugar (campos.escala).
   M: lo que presta consultar-mapa.js {V, lam() la lámina abierta, svg, num, guarda, refresca, ruta (redibuja el trazo), encuadra(puntos), pant(punto) → píxeles, pinEn, pines(), nombre(id), XY} */
const COLOR={pradera:'#5d9a2f',bosque:'#1f6b3a',colina:'#a8782a',montana:'#6d6a75',pantano:'#6b7a2c',costa:'#d08a1e',desierto:'#d9a521',glacial:'#5aa7c9',infraoscuridad:'#6a3d8f',localidad:'#a8331f',acuatico:'#1f6fa8'};
function planCrea(M){
  const V=M.V,S={id:'',medir:null,viva:null,det:new Set(),ori:null,sec:true,guia:'',ayu:false};   // id: la ruta elegida; medir: los puntos de la escala que se está midiendo; viva: la ruta mientras se arrastra un punto; det: desplegables abiertos;
     // ori: el tramo que se resuelve {i, m: 'd6' falta el dado de perderse | 'dig' tirar en la app | 'fin' la app propone, v, tx}; sec, guia y ayu: lo elegido para tirar en la app
  const num=(n,d=1)=>n.toLocaleString('es',{maximumFractionDigits:d}),plu=(n,a,b)=>num(n)+' '+(n===1?a:b);
  const notas=()=>grpNotasJugadores().map(x=>x.n),todas=()=>notas().flatMap(n=>n.campos.rutas||[]),deMapa=()=>todas().filter(r=>r.mapa===V.en);
  const actual=()=>S.viva||deMapa().find(r=>r.id===S.id)||null;
  const escala=()=>{const it=cpGet(V.en),e=it&&it.campos.escala,l=M.lam();return e&&l&&e.w===l.naturalWidth&&e.h===l.naturalHeight?e:null;};   // con otra imagen, la escala ya no vale
  const sitio=(r,i)=>{const p=r.p[i];return p?p.id&&M.nombre(p.id)||p.l||(i?i===r.p.length-1?'Final':'Punto '+(i+1):'Salida'):'';};

  /* ---- guardar ---- */
  function pone(r){   // guarda una ruta (nueva o cambiada)
    const n=notas().find(x=>(x.campos.rutas||[]).some(y=>y.id===r.id))||notas()[0];if(!n){toast('Falta el grupo de jugadores');return false;}
    const l=n.campos.rutas||[],k=l.findIndex(x=>x.id===r.id);r=Viajes.normRuta(r);if(!r)return false;
    if(k<0&&l.length>=Viajes.MAX_RUTAS){toast('Ya hay '+Viajes.MAX_RUTAS+' rutas, el máximo. Borra alguna');return false;}
    n.campos.rutas=k<0?[...l,r]:l.map((x,i)=>i===k?r:x);S.id=r.id;M.guarda(n);return true;
  }
  const edita=f=>{S.ori=null;const r=actual();if(r&&pone(f(r)))M.refresca();};
  /* cuántos viajan: los del grupo y los PNJ que lo acompañan */
  const gente=()=>{const x=grpNotasJugadores()[0];return Math.max(1,(x?x.g.miembros.reduce((s,m)=>s+(m.cant||1),0):0)+CP.filter(i=>i.tipo==='npc'&&i.campos.acompana&&!(x&&x.g.miembros.some(m=>m.ref===i.id))).length);};
  function nueva(){
    const n=deMapa().length+1;return {id:Notas.uid(),n:'Ruta '+n,mapa:V.en,p:[],t:[],o:{per:gente()}};
  }
  /* un punto más: un lugar con chincheta o un punto suelto. La primera vez crea la ruta */
  function anade(id,[x,y]){
    const pin=id&&M.pinEn(id,V.en),q=pin?{x:pin.x,y:pin.y,id,l:M.nombre(id)}:{x,y},r=actual()||nueva(),u=r.p[r.p.length-1];
    if(u&&Math.hypot(u.x-q.x,u.y-q.y)<.05)return;
    if(r.p.length>=Viajes.MAX_PUNTOS){toast('Esta ruta ya tiene '+Viajes.MAX_PUNTOS+' puntos, el máximo');return;}
    if(pone(Viajes.pon(r,q)))M.refresca();
  }

  /* ---- el mapa: lo que llama consultar-mapa.js ---- */
  /* el punto de la ruta que hay bajo el puntero (píxeles), o -1 */
  function punto(x,y,r=16){
    const a=actual();if(!a||S.medir)return -1;let k=-1,d=r;
    a.p.forEach((p,i)=>{const [px,py]=M.pant(p),z=Math.hypot(px-x,py-y);if(z<=d){d=z;k=i;}});return k;
  }
  function toca(id,xy){
    if(S.medir){const p=id&&M.pinEn(id,V.en);if(S.medir.length<2){S.medir.push(p?{x:p.x,y:p.y}:{x:xy[0],y:xy[1]});M.refresca();if(S.medir.length===2){const i=document.querySelector('#view-mapa [data-plk="escd"]');if(i)i.focus();}}return;}
    anade(id,xy);
  }
  const arrastra=(i,[x,y])=>{const r=actual();if(r){S.viva=Viajes.mueve(r,i,{x,y});M.ruta();}};
  function suelta(i){
    const r=S.viva;S.viva=null;if(!r)return;
    const [x,y]=M.pant(r.p[i]),pin=M.pines().map(p=>[p,Math.hypot(M.pant(p)[0]-x,M.pant(p)[1]-y)]).filter(z=>z[1]<18).sort((a,b)=>a[1]-b[1])[0];   // cerca de una chincheta, se engancha a ella
    if(pone(pin?Viajes.mueve(r,i,{x:pin[0].x,y:pin[0].y,id:pin[0].id,l:M.nombre(pin[0].id)}):r))M.refresca();
  }
  /* el trazo: {html: los caminos, en píxeles de la imagen; ms: [[punto, html]] los rótulos, que no crecen con el zoom} */
  function dibujo(){
    const r=actual(),e=escala(),L=(a,b)=>{const p=M.XY(a),q=M.XY(b);return `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`;},ms=[];
    let h=deMapa().filter(x=>!r||x.id!==r.id).map(x=>x.p.slice(1).map((p,i)=>L(x.p[i],p)).join('')).filter(Boolean).map(d=>`<path class="pa o" d="${d}"/><path class="pa" d="${d}"/>`).join('');   // las demás, atenuadas
    if(r){
      const d=r.p.slice(1).map((p,i)=>L(r.p[i],p));
      h+=`<path class="o" d="${d.join('')}"/><path class="h" d="${d.join('')}"/>${d.map((x,i)=>`<path class="pt" style="stroke:${COLOR[r.t[i].t]}" d="${x}"/>`).join('')}`;
      const c=Viajes.calcula(r,e);if(c)for(const n of c.noches)ms.push([n,'<circle class="pn" r="5"/>']);   // dónde cae cada noche
      r.t.forEach((s,i)=>{if(!s.c&&s.ori>0){const a=r.p[i],b=r.p[i+1],t='Perdidos, '+pct(s.ori);ms.push([{x:(a.x+b.x)/2,y:(a.y+b.y)/2},`<rect class="mp-pl s" x="-62" y="-32" width="124" height="21" rx="10.5"/><text class="mt2" y="-17.5" text-anchor="middle">${t}</text>`]);}});
      r.p.forEach((p,i)=>ms.push([p,p.id?`<circle class="mr o" r="25"/><circle class="mr s" r="25"/><circle class="pp" cx="19" cy="-19" r="10"/><text class="mt2" x="19" y="-14.7" text-anchor="middle">${i+1}</text>`:`<circle class="pp" r="11"/><text class="mt2" y="4.3" text-anchor="middle">${i+1}</text>`]));
    }
    if(S.medir){if(S.medir.length===2)h+=`<path class="o" d="${L(...S.medir)}"/><path class="pm" d="${L(...S.medir)}"/>`;for(const p of S.medir)ms.push([p,'<circle class="pm" r="7"/>']);}
    return {html:h,ms};
  }

  /* ---- la página ---- */
  const btn=(a,t,x='',c='')=>`<button type="button" class="mp-b ${c}" data-mp="${a}"${x}>${t}</button>`;
  const campo=(k,t,v,at='')=>`<label class="mp-c">${t}<input type="number" inputmode="decimal" data-plk="${k}" value="${v}"${at}></label>`;
  const opcion=(k,t,r)=>{const [a,b]=Viajes.OPC[k];return campo('o.'+k,t,r.o[k],` min="${a}" max="${b}" step="${k==='kmh'?'.5':'1'}"`);};
  const lista=(k,t,l,v)=>`<label class="mp-c">${t}<select data-plk="${k}">${l.map(([a,b])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  const casilla=(k,on,t)=>`<label class="mp-chk"><input type="checkbox" data-plk="${k}"${on?' checked':''}><span>${t}</span></label>`;
  const det=(k,t,h)=>`<details class="mp-det mp-pldet" data-pld="${k}"${S.det.has(k)?' open':''}><summary>${t}</summary>${h}</details>`;
  const fechaTxt=d=>{const rl=relLoad();return rl&&window.Harptos?Harptos.fmTexto(Harptos.fmDeDia(Math.floor(rl.min/1440)+d)):'';};
  function escalaHTML(e){
    if(S.medir)return `<div class="mp-solo"><p role="status">${S.medir.length===2?'¿Cuántos kilómetros hay entre los dos puntos?':`Pulsa en el mapa ${S.medir.length?'el segundo punto':'dos puntos cuya distancia conozcas'}. Valen las chinchetas.`}</p>
      ${S.medir.length===2?`<div class="mp-plf">${campo('escd','Distancia en km','',' min="0.01" step="any"')}${btn('plescok','Guardar la escala','','pr')}</div>`:''}<div class="mp-fila">${btn('plescno','Cancelar')}</div></div>`;
    return e?`<p class="mp-sub">Este mapa mide ${num(e.km)} km de ancho. <button type="button" class="mp-plink" data-mp="plesc">Cambiar la escala</button></p>`
      :`<div class="mp-solo"><p>Falta la escala de este mapa para medir las distancias.</p><div class="mp-fila">${btn('plesc','Medir entre dos puntos','','pr')}</div>${campo('escw','O di cuántos km mide el mapa de ancho','',' min="0.01" step="any"')}</div>`;
  }
  /* las raciones que ya llevan los personajes de la campaña, sus monturas y el grupo */
  function llevan(){
    if(!pjCargado)pjLoad();const es=n=>/^raci[oó]n(es)?\b/i.test(String(n||'').trim()),suma=(l,q)=>(l||[]).reduce((s,i)=>s+(es(i.n)?Math.max(0,q(i)):0),0);
    return PJC.filter(f=>f.estado==='activo').reduce((s,f)=>s+suma(f.inventario,i=>+i.q||0)+(f.mnt||[]).reduce((t,m)=>t+suma(m.inv,i=>+i.q||0),0),0)+notas().reduce((s,n)=>s+suma(n.campos.inventario,i=>parseInt(i.c,10)||1),0);
  }
  const dias=c=>plu(c.dias,'día','días');
  /* si se han perdido: lo previsto frente a lo que hay ahora */
  function previsto(r,c){
    const v=Viajes.plan(r),p=v&&Viajes.calcula(v,escala());if(!p)return '';const mas=(a,t)=>a>0?num(a)+t:'',x=[mas(c.sum.rac-p.sum.rac,c.sum.rac-p.sum.rac===1?' ración':' raciones'),mas(c.sum.pienso-p.sum.pienso,' kg de pienso')].filter(Boolean).join(' y ');
    return `<p class="mp-plav"><b>Se han perdido.</b> Previsto: ${dias(p)} y ${num(p.km)} km.${x?' Hacen falta '+x+' más.':' Les bastan los mismos suministros.'}</p>`;
  }
  function resumen(r,c){
    const u=c.ultimas,sale=fechaTxt(0),par=c.jornadas.filter(j=>j.parada).length;
    return `<p class="mp-plgr"><b>${dias(c)}</b><span>${num(c.km)} km</span></p><p class="mp-sub">${par?plu(c.dias-par,'jornada','jornadas')+' de marcha y '+plu(par,'día parado','días parados')+'. ':''}El último día, ${num(u)} h de camino.${sale?` Si salen hoy, ${esc(sale)}, llegan el ${esc(fechaTxt(c.dias-1))}.`:''}</p>${previsto(r,c)}`;
  }
  /* la misma ruta o el mismo viaje, lado a lado: fila elegida y botones para cambiar */
  const tabla=(cab,filas)=>`<div class="mp-pltw"><table class="mp-plt"><thead><tr>${cab.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`;
  function alternativas(r,e){
    const l=deMapa().filter(x=>x.id===r.id||Viajes.mismas(r,x));if(l.length<2)return '';
    return `<h3>Alternativas</h3>${tabla(['Ruta','km','Días (de marcha)','Raciones','Terreno principal'],l.map(x=>{const c=Viajes.calcula(x,e);
      return `<tr${x.id===r.id?' class="on"':''}><th scope="row"><button type="button" class="mp-plink noi18n" data-mp="plver" data-id="${esc(x.id)}"${x.id===r.id?' aria-current="true"':''}>${esc(x.n)}</button></th>${c?`<td>${num(c.km)}</td><td>${c.dias} <small>(${num(c.marcha)})</small></td><td>${num(c.sum.rac)}</td><td>${c.terrenos[0].ter.n}</td>`:'<td colspan="4">Sin medir</td>'}</tr>`;}))}`;
  }
  function transporte(r,e){
    const o=r.o,agua=r.t.some(t=>t.t==='acuatico');
    const fila=([k,n])=>{const c=Viajes.calcula({...r,o:{...o,modo:k}},e);return `<tr${k===o.modo?' class="on"':''}><th scope="row"><button type="button" class="mp-plink" data-mp="plmodo" data-v="${k}" aria-pressed="${k===o.modo}">${n}</button></th>${c?`<td>${c.dias} <small>(${num(c.marcha)})</small></td><td>${num(c.sum.rac)}</td><td>${c.sum.pienso?num(c.sum.pienso)+' kg':'0'}</td>`:'<td colspan="3">Sin medir</td>'}</tr>`;};
    return `<h3>Transporte y ritmo</h3>${tabla(['Cómo van','Días (de marcha)','Raciones','Pienso'],Viajes.MODOS.filter(m=>!['aire','propio'].includes(m[0])||m[0]===o.modo||S.det.has('mas')).map(fila))}
      ${S.det.has('mas')?'':`<p><button type="button" class="mp-plink" data-mp="plmas">Más formas de viajar</button></p>`}
      ${o.modo==='montura'?'<p class="mp-sub">Un caballo por persona. Según el manual, galopan 1 hora al día al doble de distancia y luego descansan.</p>':o.modo==='carro'?`<div class="mp-plf">${lista('o.carro','Vehículo',Viajes.VEHICULOS.map(x=>[x[0],x[0]+(x[1]===1?' (1 animal)':` (${x[1]} animales)`)]),o.carro)}${opcion('veh','Cuántos',r)}</div>`:o.modo==='propio'?opcion('kmh','Velocidad en km/h',r):''}
      <div class="mp-plf">${o.modo==='aire'?'':lista('o.r','Ritmo',Viajes.RITMOS.map(x=>[x[0],x[1]]),o.r)}${opcion('h','Horas al día',r)}${opcion('per','Personas',r)}${opcion('ani','Animales de carga',r)}</div>
      ${agua?`<div class="mp-plf">${lista('o.barco','Barco',Viajes.BARCOS.map(x=>[x[0],`${x[0]} (${num(x[1],2)} km/h)`]),o.barco)}${opcion('hb','Horas de navegación',r)}</div>`:''}
      ${r.t.some(t=>t.t==='glacial')?casilla('o.nieve',o.nieve,'Llevan esquís o equipo para la nieve'):''}${o.modo==='aire'?'':casilla('o.lastre',o.lastre,'Alguien va a la mitad de su velocidad o menos')}
      ${o.modo==='aire'?'':`<p class="mp-sub">${{lento:'Lento: ventaja en Percepción y Supervivencia.',normal:'Normal: desventaja en Sigilo.',rapido:'Rápido: desventaja en Percepción, Supervivencia y Sigilo.'}[o.r]}</p>`}`;
  }
  function suministrosHTML(r,c){
    const s=c.sum,ya=llevan(),f=(t,v,x)=>`<tr><th scope="row">${t}</th><td>${v}</td><td>${x}</td></tr>`,lleno=s.cap&&s.kg>s.cap;
    return `<h3>Suministros</h3>${tabla(['Para '+plu(s.dias,'día','días'),'Cantidad','Peso y precio'],[
      f('Raciones',num(s.rac),`${num(s.racKg)} kg, ${num(s.racPo)} po`),f('Agua, personas',num(s.agua)+' l',`${num(s.agua)} kg`),
      ...(s.ani?[f('Pienso ('+plu(s.ani,'animal','animales')+')',num(s.pienso)+' kg',`${num(s.piensoPo,2)} po`),f('Agua, animales',num(s.aguaAni)+' l',`${num(s.aguaAni)} kg`)]:[])])}
      ${opcion('mar','Días de margen',r)}
      <p>Comida${s.ani?' y pienso':''}: <b>${num(s.kg)} kg</b>.${s.cap?` ${r.o.modo==='carro'?'Entre vehículos y animales de carga caben':'Los animales de carga llevan'} ${num(s.cap)} kg.`:''}${lleno?' <b class="mp-plav">No cabe todo.</b>':''} Si hay agua por el camino, basta con rellenar ${num(s.aguaDia)} l al día${s.cap&&!lleno&&s.kg+s.kgAgua>s.cap?'; llevarla toda no cabe':''}.</p>
      <p class="mp-sub">${ya?`Ya llevan ${plu(ya,'ración','raciones')} en sus fichas y en el inventario del grupo: ${ya>=s.rac?'tienen de sobra':'faltan '+num(s.rac-ya)}.`:'No llevan ninguna ración apuntada.'} Son cantidades teóricas, sin contar lo que forrajeen.</p>
      ${c.cans.length?`<p class="mp-plav">Más de 8 horas al día: cada jornada, salvación de Constitución CD ${c.cans.join(', ')} (una por hora de más) o 1 nivel de cansancio.</p>`:''}`;
  }
  /* quién lleva un objeto llamado «Mapa» (o «Mapa de…»), para que el máster sepa si cuenta; si es de esta zona lo decide él */
  function conMapa(){
    if(!pjCargado)pjLoad();const en=l=>(l||[]).find(i=>/^mapa(?! estelar)\b/i.test(String(i.n||'').trim())),r=[];
    for(const f of PJC)if(f.estado==='activo'){const i=en(f.inventario);if(i)r.push((f.nombre||'Sin nombre')+' («'+i.n+'»)');}
    for(const n of notas()){const i=en(n.campos.inventario);if(i)r.push(n.nombre+' («'+i.n+'»)');}
    return r;
  }
  const tirada=q=>`CD ${q.cd}${q.bon?`, +${q.bon} por el mapa`:''}${q.modo?`, con ${q.modo} por el ritmo`:''}`;
  /* quién puede guiar: los personajes activos, con su Supervivencia (pen: el cansancio); primero el mejor */
  function guias(){
    if(!pjCargado)pjLoad();const sup=f=>{try{return Ficha.habBonus(f,'supervivencia')||0;}catch{return 0;}};
    return PJC.filter(f=>f.estado==='activo').map(f=>({id:f.id,n:f.nombre||'Sin nombre',mod:sup(f),pen:Ficha.penTir(f)||0})).sort((a,b)=>b.mod+b.pen-a.mod-a.pen);
  }
  const sgn=n=>(n<0?'−':'+')+Math.abs(n),pct=v=>'+'+v*10+' %';
  /* un tramo: lo que hay que sacar y cómo fue. Lo normal es tirar en la mesa y apuntar aquí; «Tirar en la app» es la otra opción */
  function tramoOri(r,i,x){
    const s=r.t[i],u=S.ori&&S.ori.i===i?S.ori:null,at=` data-i="${i}"`,ho=s.ori!=null&&!u;let h='';
    if(ho)h=`<p><b${s.ori?' class="mp-plav"':''}>${s.ori?'Perdidos, '+pct(s.ori):'Superada'}</b></p><div class="mp-fila">${btn('plodes','Deshacer',at)}</div>`;
    else if(!u)h=`<div class="mp-fila">${btn('plosi','Superada',at)}${btn('plono','Se pierden',at)}${btn('plodig','Tirar en la app',at)}</div>`;
    else if(u.m==='d6')h=`<p>¿Qué sale en el 1d6?</p><div class="mp-fila mp-pld6">${[1,2,3,4,5,6].map(v=>btn('plod6',v,`${at} data-v="${v}" aria-label="${v}: el tramo se alarga un ${v*10} %"`)).join('')}${btn('plot6','Tirar en la app',at)}${btn('plono0','Cancelar',at)}</div>`;
    else if(u.m==='dig'){const g=guias();h=g.length?`<div class="mp-plf">${lista('guia','Quién guía',g.map(p=>[p.id,`${p.n} (${sgn(p.mod+p.pen)})`]),S.guia)}</div>${casilla('ayu',S.ayu,'Le ayudan (ventaja)')}${casilla('sec',S.sec,'En secreto: no sale en el historial de los jugadores')}<div class="mp-fila">${btn('plotir','Tirar',at,'pr')}${btn('plono0','Cancelar',at)}</div>`:`<p>No hay personajes activos en la campaña. Apunta el resultado a mano.</p><div class="mp-fila">${btn('plono0','Volver',at)}</div>`;}
    else h=`<p role="status">${esc(u.tx)}</p><div class="mp-fila">${btn('plofin',u.v?'Anotar: se pierden, '+pct(u.v):'Anotar: superada',at,'pr')}${u.v?btn('plosi','La doy por superada',at):btn('plono','Se pierden igualmente',at)}${btn('plono0','Descartar',at)}</div>`;
    return `<li><span class="noi18n">${esc(sitio(r,i))} → ${esc(sitio(r,i+1))}</span>: <b>${tirada(x)}</b>${ho?'':`<br>Superan con <b>${Viajes.necesitan(x)}</b>, sumando solo Supervivencia.`}${h}</li>`;
  }
  /* una tirada en la app: por la bandeja, o sin ella si está apagada. Devuelve {vals, total…} o null si se cancela */
  async function rueda(d){
    d={...d,priv:S.sec};if(dadosBandejaOn())return dadosBandeja(d);
    const v=d.grupos.map(g=>Array.from({length:g.qty},()=>1+Math.floor(Math.random()*g.sides))),R=dadosCuenta(d,d.grupos,v);tiradaDeDados(d,d.grupos,R);return {...R,vals:v};
  }
  const sigue=(id,i)=>V.plan&&S.id===id&&S.ori&&S.ori.i===i;   // mientras rodaban los dados se ha podido cerrar o cambiar de ruta
  async function tiraD6(b,i,tx=''){
    const id=S.id,R=await rueda({grupos:[{qty:1,sides:6}],etq:'Perdidos',boton:b});if(!R||!sigue(id,i))return;
    const v=R.vals[0][0];S.ori={i,m:'fin',v,tx:tx+`Sale un ${v}: el tramo se alarga un ${v*10} %.`};M.refresca();
  }
  async function tiraGuia(b,i){
    const r=actual(),x=r&&r.t[i]&&Viajes.orientarse(r.t[i],r.o),l=guias(),p=l.find(g=>g.id===S.guia)||l[0];if(!x||!p)return;
    const el=Viajes.conAyuda(x,S.ayu),id=r.id,R=await rueda({grupos:[{qty:el?2:1,sides:20}],elige:el,mod:p.mod+x.bon,pen:p.pen,quien:p.n,etq:'Orientarse',tipo:'d20',boton:b});if(!R||!sigue(id,i))return;
    const ds=R.vals[0],tot=(el?Math[el](...ds):ds[0])+p.mod+x.bon+p.pen,bien=tot>=x.cd,tx=`${p.n} saca ${tot} contra CD ${x.cd}: ${bien?'superada':'se pierden'}. `;
    if(bien){S.ori={i,m:'fin',v:0,tx};M.refresca();return;}
    S.ori={i,m:'d6'};M.refresca();await new Promise(k=>setTimeout(k,window.__dadosResMs!=null?0:1800));if(sigue(id,i)&&S.ori.m==='d6')await tiraD6(null,i,tx);   // un momento para leer el d20 antes de tirar cuánto se pierden; si entretanto lo apuntan a mano, no se tira
  }
  function orientarseHTML(r,e,c){
    const l=r.t.map((s,i)=>[i,Viajes.orientarse(s,r.o)]).filter(x=>x[1]),peor=Viajes.perdidos(r,e),q=conMapa();
    return `<h3>Orientarse</h3>${casilla('o.mapa',r.o.mapa,'Llevan un mapa preciso de la zona (+5)')}${q.length?`<p class="mp-sub">Tienen un mapa: <span class="noi18n">${esc(q.join(', '))}</span>.</p>`:''}
      ${l.length?`<p>Supervivencia en los tramos sin camino:</p><ul class="mp-plj">${l.map(([i,x])=>tramoOri(r,i,x)).join('')}</ul>
        <p class="mp-sub">Solo hay que tirar si pueden perderse: sin una referencia a la vista, de noche, con niebla… Si fallan, ese tramo se alarga 1d6 × 10 %.${peor?` En el peor caso, con lo que queda por tirar, serían ${dias(peor)} y ${plu(peor.sum.rac,'ración','raciones')}${peor.sum.rac>c.sum.rac?`, ${num(peor.sum.rac-c.sum.rac)} más`:''}.`:''}</p>`:'<p class="mp-sub">Siguen un camino todo el viaje: no hace falta tirar.</p>'}`;
  }
  function terrenosHTML(c){
    return `<h3>Terrenos</h3><div class="mp-plbar" aria-hidden="true">${c.terrenos.map(t=>`<i style="flex:${t.pc};background:${COLOR[t.ter.k]}"></i>`).join('')}</div>${tabla(['Terreno','km','Forrajear','Orientarse','Buscar'],c.terrenos.map(t=>`<tr><th scope="row"><i class="mp-plco" style="background:${COLOR[t.ter.k]}"></i>${t.ter.n}</th><td>${num(t.km)}</td><td>CD ${t.ter.forr}</td><td>CD ${t.ter.ori}</td><td>CD ${t.ter.bus}</td></tr>`))}`;
  }
  function tramosHTML(r,c){
    const pa=r.p.slice(1,-1);
    return r.t.map((s,i)=>{const t=c&&c.tramos[i],m=t&&t.ritmo;
      return `<fieldset class="mp-pltr"><legend><i class="mp-plco" style="background:${COLOR[s.t]}"></i><span class="noi18n">${esc(sitio(r,i))} → ${esc(sitio(r,i+1))}</span></legend>
        ${t?`<p class="mp-sub">${num(t.km)} km, ${plu(Math.round(t.dias*10)/10,'jornada','jornadas')}.${m&&m.frena?` Este terreno no deja pasar del ritmo ${Viajes.RITMOS[m.i][1].toLowerCase()}.`:''}</p>`:''}
        <div class="mp-plf">${lista('t.'+i+'.t','Terreno',Viajes.TERRENOS.map(x=>[x.k,x.n]),s.t)}${campo('t.'+i+'.km','km a mano',s.km||'',` min="0" step="any" placeholder="${t&&!t.mano?num(t.km):'Del mapa'}"`)}</div>
        ${s.t==='acuatico'?'':casilla('t.'+i+'.c',s.c,'Hay un buen camino')}
        ${i<pa.length?campo('p.'+(i+1)+'.d',`Días de parada en <span class="noi18n">${esc(sitio(r,i+1))}</span>`,r.p[i+1].d||0,' min="0" max="365" step="1"'):''}
        <div class="mp-fila">${btn('plparte','Partir el tramo',` data-i="${i}"`)}${i<pa.length?btn('plquita','Quitar el punto '+(i+2),` data-i="${i+1}"`):''}</div></fieldset>`;}).join('');
  }
  const jornadasHTML=(r,c)=>`<ol class="mp-plj">${c.jornadas.slice(0,120).map(j=>`<li><b>Día ${j.n}.</b> ${j.parada?`Parada en <span class="noi18n">${esc(sitio(r,j.parada))}</span>.`:`${num(j.km)} km por ${j.ter.map(k=>Viajes.terreno(k).n.toLowerCase()).join(', ')}${j.fin?`, hasta <span class="noi18n">${esc(sitio(r,j.fin))}</span>`:''}.`}</li>`).join('')}</ol>${c.jornadas.length>120?`<p class="mp-sub">Y ${c.jornadas.length-120} días más.</p>`:''}`;
  function html(){
    const r=actual(),e=escala(),l=deMapa(),c=r&&Viajes.calcula(r,e),pins=M.pines().map(p=>[p.id,M.nombre(p.id)]).sort((a,b)=>a[1].localeCompare(b[1]));
    return `<div class="mp-hoja nou"><button type="button" class="mp-x" data-mp="plan" aria-label="Cerrar el planificador">✕</button><h2>Planear un viaje</h2><p class="mp-sub">Solo lo ves tú.</p>
      ${escalaHTML(e)}
      ${l.length?`<div class="mp-plf">${lista('ruta','Ruta',[...(r?[]:[['','Ruta nueva']]),...l.map(x=>[x.id,x.n])],r?r.id:'')}</div>`:''}
      ${r?`<div class="mp-fila">${btn('plnueva','Nueva')}${r.p.length>1?btn('plalt','Crear alternativa'):''}${btn('plnom','Cambiar el nombre')}${btn('plborra','Borrar')}</div>`:''}
      ${!r||r.p.length<2?`<p role="status">${r&&r.p.length?'Ahora pulsa el siguiente punto: otro lugar o cualquier sitio del mapa.':'Pulsa en el mapa de dónde salen, los puntos por los que pasan y adónde llegan.'}</p>`:''}
      ${r&&r.p.length>1&&!c&&!S.medir?'<p role="status">Pon la escala del mapa, o los km de cada tramo a mano, para ver los días y los suministros.</p>':''}
      ${c?resumen(r,c)+alternativas(r,e):''}
      ${pins.length?`<div class="mp-plf">${lista('lugar','Añadir un lugar al final',[['','Elige un lugar…'],...pins],'')}</div>`:''}
      ${r&&r.p.length?`<p class="mp-sub">Arrastra un punto para moverlo.</p><div class="mp-fila">${btn('plult','Quitar el último punto')}${r.p.length>1?btn('plencu','Ver la ruta entera'):''}</div>`:''}
      ${c?transporte(r,e)+suministrosHTML(r,c)+orientarseHTML(r,e,c)+terrenosHTML(c):''}
      ${r&&r.t.length?det('tr','Tramos ('+r.t.length+')',tramosHTML(r,c)):''}${c?det('jo','Día a día',jornadasHTML(r,c)):''}
      ${c&&sitio(r,r.p.length-1)!=='Final'?`<div class="mp-fila">${btn('plsale','Poner al grupo en camino')}</div>`:''}</div>`;
  }
  function pagina(C){
    C.hidden=!V.plan;if(!V.plan){C.textContent='';return;}
    const f=document.activeElement,en=C.contains(f),fk=en&&(f.dataset.plk?`[data-plk="${f.dataset.plk}"]`:f.dataset.mp?`[data-mp="${f.dataset.mp}"]${f.dataset.v?`[data-v="${f.dataset.v}"]`:''}${f.dataset.i?`[data-i="${f.dataset.i}"]`:''}${f.dataset.id?`[data-id="${f.dataset.id}"]`:''}`:''),H=C.querySelector('.mp-hoja'),y=H?H.scrollTop:0;
    C.innerHTML=html();C.firstChild.scrollTop=y;if(en){const n=fk&&C.querySelector(fk);(n||C.querySelector('.mp-x')).focus({preventScroll:true});}   // se rehace entera: el foco y el desplazamiento se quedan donde estaban
  }
  const ponEscala=e=>{const it=cpGet(V.en);if(!it||!e){toast('Escribe una distancia mayor que cero');return;}it.campos.escala=e;S.medir=null;M.guarda(it);M.refresca();};
  /* un campo de la página */
  function cambia(t){
    const k=t.dataset.plk,v=t.type==='checkbox'?t.checked:t.value,l=M.lam();
    if(k==='escd')return;
    if(k==='guia'||k==='ayu'||k==='sec'){S[k]=v;return;}
    S.ori=null;   // cualquier otro cambio puede mover la CD o los tramos: se vuelve a empezar
    if(k==='escw'){if(+v>0&&l)ponEscala(Viajes.normEscala({w:l.naturalWidth,h:l.naturalHeight,km:+v}));return;}
    if(k==='ruta'){S.id=v;M.refresca();encuadra();return;}
    if(k==='lugar'){if(v)anade(v,[0,0]);return;}
    const [q,i,c]=k.split('.');
    if(q==='o')edita(r=>({...r,o:{...r.o,[i]:v}}));
    else if(q==='t')edita(r=>({...r,t:r.t.map((x,n)=>n===+i?{...x,[c]:c==='km'?+v||0:v}:x)}));
    else if(q==='p')edita(r=>({...r,p:r.p.map((x,n)=>n===+i?{...x,d:v}:x)}));
  }
  const encuadra=()=>{const r=actual();if(r&&r.p.length>1)M.encuadra(r.p);};
  function abre(){S.medir=S.viva=S.ori=null;if(!actual()){const l=deMapa();S.id=l.length?l[l.length-1].id:'';}}
  const resuelve=(i,v)=>{S.ori=null;edita(r=>Viajes.apunta(r,i,v));};
  const A={
    /* orientarse: a mano (superada, o se pierden y el número del 1d6) o en la app */
    plosi:b=>resuelve(+b.dataset.i,0),plono:b=>{S.ori={i:+b.dataset.i,m:'d6'};M.refresca();},plod6:b=>resuelve(+b.dataset.i,+b.dataset.v),plodes:b=>resuelve(+b.dataset.i,null),
    plono0:()=>{S.ori=null;M.refresca();},plofin:b=>resuelve(+b.dataset.i,S.ori?S.ori.v:null),plot6:b=>tiraD6(b,+b.dataset.i),plotir:b=>tiraGuia(b,+b.dataset.i),
    plodig:b=>{const g=guias();if(!g.some(p=>p.id===S.guia))S.guia=g.length?g[0].id:'';S.ori={i:+b.dataset.i,m:'dig'};M.refresca();},
    plesc:()=>{S.medir=[];M.refresca();},plescno:()=>{S.medir=null;M.refresca();},
    plescok:()=>{const i=document.querySelector('#view-mapa [data-plk="escd"]'),l=M.lam();if(i&&l&&S.medir)ponEscala(Viajes.escalaDe(...S.medir,+i.value,l.naturalWidth,l.naturalHeight));},
    plver:b=>{S.ori=null;S.id=b.dataset.id;M.refresca();encuadra();},plencu:encuadra,
    plnueva:()=>{S.ori=null;S.id='';S.medir=null;M.refresca();},
    /* la misma salida y llegada, con las mismas opciones, para trazar otro camino entre medias */
    plalt:()=>{const r=actual(),a=r.p[0],b=r.p[r.p.length-1],{km:_km,ori:_ori,...t}=r.t[0];if(pone({...r,id:Notas.uid(),n:'Ruta '+(deMapa().length+1),p:[a,b],t:[t]})){S.det.add('tr');M.refresca();toast('Alternativa creada en línea recta. Parte el tramo y arrastra el punto para darle forma');}},
    plnom:async()=>{const r=actual(),n=r&&await Dlg.texto('Nombre de la ruta',{valor:r.n,aceptar:'Guardar'});if(n&&n.trim())edita(x=>({...x,n:n.trim()}));},
    plborra:async()=>{const r=actual();if(!r||!await Dlg.si('¿Borrar la ruta «'+r.n+'»?',{aceptar:'Borrar',peligro:true}))return;
      for(const n of notas())if((n.campos.rutas||[]).some(x=>x.id===r.id)){n.campos.rutas=n.campos.rutas.filter(x=>x.id!==r.id);if(!n.campos.rutas.length)delete n.campos.rutas;M.guarda(n);}S.id='';abre();M.refresca();},
    plult:()=>edita(r=>Viajes.quita(r,r.p.length-1)),plquita:b=>edita(r=>Viajes.quita(r,+b.dataset.i)),
    plparte:b=>edita(r=>{const i=+b.dataset.i,p=r.p[i],q=r.p[i+1];return Viajes.parte(r,i,{x:(p.x+q.x)/2,y:(p.y+q.y)/2});}),
    plmodo:b=>edita(r=>({...r,o:{...r.o,modo:b.dataset.v}})),plmas:()=>{S.det.add('mas');M.refresca();},
    plsale:()=>{const r=actual(),n=r&&notas().find(x=>(x.campos.rutas||[]).some(y=>y.id===r.id));if(!n)return;n.campos.estado='viajando';n.campos.destino=sitio(r,r.p.length-1);M.guarda(n);M.refresca();toast(n.nombre+': viajando a '+n.campos.destino);}
  };
  return {A,abre,cambia,punto,toca,arrastra,suelta,dibujo,pagina,S,despliega:d=>S.det[d.open?'add':'delete'](d.dataset.pld),
    /* Esc: primero deja de medir; false si no había nada que dejar */
    escapa:()=>{if(!S.medir)return false;A.plescno();return true;},
    /* al quitar un mapa se van también sus rutas; cuantas: cuántas tiene */
    cuantas:id=>todas().filter(r=>r.mapa===id).length,
    olvida:id=>{for(const n of notas())if((n.campos.rutas||[]).some(r=>r.mapa===id)){n.campos.rutas=n.campos.rutas.filter(r=>r.mapa!==id);if(!n.campos.rutas.length)delete n.campos.rutas;n.editado=Date.now();}}};
}
export {planCrea};
