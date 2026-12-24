import {$} from '../nucleo/utilidades-iniciales.js';
import {PREFS} from '../nucleo/descansos-bloqueo-y-aspecto.js';
import {esJug} from '../nucleo/jugador.js';
import {state} from './estado-combate.js';
import {isPC} from './combate.js';
import {mtTam} from './mapas-tacticos.js';
import {mesaSonidoGen,mesaVent,mesaViva1,msApp} from '../mesa/mesa-estudio.js';
/* ---------- el sonido de los objetos del mapa ----------
   Suena en el equipo del máster mientras el mapa táctico está a la vista: en la página «Mapa» de Combate o Explorar, o en una ventana de la mesa. Qué suena y cuánto lo dice Plano.suenan: más alto
   cuanto más cerca está un personaje. Obedece al volumen general y al silencio de la mesa, y se calla con «Oír los objetos» (PREFS.mapaCallado).
   Los sonidos de la app (ObjetosMapa.SONIDOS) se hacen aquí, sin archivos: un bucle de unos segundos que casa por los extremos. Los demás son un <audio> con su enlace o su archivo.
   Mientras haya algo que oír, un reloj ajusta los volúmenes poco a poco: así entran y salen sin golpes y siguen a las fichas y al volumen general */
const HZ=22050,DURA=7,COLA=.5;
const RECETA={
  // un rumor grave y chasquidos sueltos, que dan la vuelta al bucle
  fuego(d,N,az){let g=0;for(let i=0;i<d.length;i++){g=g*.985+(az()*2-1)*.03;d[i]=g*1.1;}
    for(let k=0;k<70;k++){const a=az()*N|0,f=.1+az()*az()*.7,n=(60+az()*500)|0;for(let i=0;i<n;i++)d[(a+i)%N]+=(az()*2-1)*f*Math.exp(-5*i/n);}},
  // ruido filtrado que sube y baja, con burbujeo
  agua(d,N,az){let a=0,b=0;for(let i=0;i<d.length;i++){const t=i/N*Math.PI*2,r=az()*2-1;a+=(r-a)*(.16+.05*Math.sin(t*9)+.03*Math.sin(t*23));b+=(a-b)*.03;d[i]=(a-b)*(.75+.2*Math.sin(t*5));}},
  viento(d,N,az){let a=0,b=0;for(let i=0;i<d.length;i++){const t=i/N*Math.PI*2,s=.5+.3*Math.sin(t)+.2*Math.sin(t*3+1),c=.012+.05*s;a+=((az()*2-1)-a)*c;b+=(a-b)*c;d[i]=b*(1.2+2.4*s);}},
  goteo(d,N,az){for(const [t,f] of [[.3,1150],[1.9,870],[2.25,1420],[4.1,1010],[5.6,1240]]){const a=t*HZ|0;for(const [e,v] of [[0,.5],[.16,.16],[.33,.07]])for(let i=0;i<HZ*.12;i++){const s=i/HZ;d[(a+e*HZ+i|0)%N]+=v*Math.sin(Math.PI*2*f*(s+s*s*2.5))*Math.exp(-38*s)*Math.min(1,i/40);}}},
  // cada nota da un número entero de vueltas en el bucle: no se nota la costura
  zumbido(d,N){for(const [v,g,l] of [[385,.2,2],[387,.17,3],[770,.09,5],[1155,.05,4]])for(let i=0;i<d.length;i++){const t=i/N*Math.PI*2;d[i]+=g*Math.sin(t*v)*(.7+.3*Math.sin(t*l));}},
};
let ctx=null;const HECHOS=new Map();
function bucle(id){
  let b=HECHOS.get(id);if(b)return b;const N=HZ*DURA,F=HZ*COLA|0,d=new Float32Array(N+F);let s=7;
  RECETA[id](d,N,()=>{s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;return ((s^s>>>13)>>>0)/4294967296;});
  // lo que sobra se funde con el principio; lo que ya da la vuelta solo no lo necesita
  if(id!=='goteo'&&id!=='zumbido')for(let i=0;i<F;i++){const k=i/F;d[i]=d[i]*Math.sqrt(k)+d[N+i]*Math.sqrt(1-k);}
  b=ctx.createBuffer(1,N,HZ);b.copyToChannel(d.subarray(0,N),0);HECHOS.set(id,b);return b;
}
/* algo que suena: {v: a cuánto está, pon(v), sigue(), fin()} */
function voz(s){
  if(RECETA[s]){
    ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();const n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=bucle(s);n.loop=true;g.gain.value=0;n.connect(g).connect(ctx.destination);n.start();
    const sigue=()=>{if(ctx.state==='suspended')ctx.resume().catch(()=>{});};sigue();
    return {v:0,pon(v){this.v=v;g.gain.setTargetAtTime(v,ctx.currentTime,.05);},sigue,fin(){try{n.stop();}catch{}n.disconnect();g.disconnect();}};}
  const a=new Audio();a.loop=true;a.volume=0;a.src=s.startsWith('a:')?'/__audios/'+encodeURIComponent(s.slice(2)):s;
  const o={v:0,mal:false,pon(v){this.v=v;a.volume=Math.min(1,v);},sigue(){if(a.paused&&!o.mal)a.play().catch(()=>{});},fin(){a.onerror=null;a.pause();a.removeAttribute('src');a.load();}};
  a.onerror=()=>{o.mal=true;if(o.alFallar)o.alFallar();};o.sigue();return o;
}
/* ---------- el mapa en juego ---------- */
const V=new Map();let reloj=0;
const hay=()=>!esJug()&&!PREFS.mapaCallado&&!!state.mapa&&!!state.mapa.plano&&Plano.cosas(state.mapa.plano).some(e=>e.so);
const enMesa=()=>{if(msApp())for(let n=1;n<=8;n++){if(!mesaVent(n).abierta)continue;const E=mesaViva1(n);if(E&&E.capas.some(c=>c.visible&&c.tipo==='mapa'&&c.mt))return true;}return false;};
const aLaVista=()=>{const p=$('#mappanel');return !!p&&p.getClientRects().length>0||enMesa();};
const oidos=()=>state.creatures.filter(c=>c.pos&&isPC(c)).map(c=>{const t=mtTam(c)/2;return [c.pos.x+t,c.pos.y+t];});
function ajusta(){
  const si=hay(),q=new Map(),G=mesaSonidoGen(),k=G.mudo?0:G.vol/100;
  if(si&&aLaVista())for(const x of Plano.suenan(state.mapa.plano,oidos()))q.set(x.s,x.v*k);
  for(const [s,v] of q)if(v>0&&!V.has(s))try{V.set(s,voz(s));}catch(e){console.warn('sonidos del mapa',e);}
  for(const [s,x] of V){const v=q.get(s)||0,n=x.v+(v-x.v)*.3;if(!v&&n<.01){x.fin();V.delete(s);}else if(Math.abs(n-x.v)>.002)x.pon(n);}
  if(!si&&!V.size){clearInterval(reloj);reloj=0;}
}
// al pintar el tablero: si hay algo que oír, el reloj echa a andar (y se para solo)
function sonidosMapa(){if(!reloj&&hay())reloj=setInterval(ajusta,200);}
// el navegador no deja sonar nada hasta que se pulsa algo en la página
document.addEventListener('pointerdown',()=>{for(const x of V.values())x.sigue();});
/* ---------- escuchar uno suelto, antes de elegirlo ---------- */
let prueba=null;
function paraPrueba(){if(prueba){prueba.fin();prueba=null;}}
function pruebaSonido(so,alFallar){paraPrueba();prueba=voz(so.s);prueba.alFallar=alFallar;prueba.pon(so.v/100);}
const probando=()=>!!prueba,volPrueba=v=>{if(prueba)prueba.pon(v/100);};
// para los tests de navegador
const suenaAhora=()=>[...V.keys()];
export {sonidosMapa,pruebaSonido,paraPrueba,volPrueba,probando,suenaAhora};
