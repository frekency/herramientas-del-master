/* Todo lo que va a las ventanas de mesa pasa por aquí. Una ventana (1 a 8) puede estar en un monitor (la abre Electron: window.__AppShell.mesa) o en un
   dispositivo (móvil, iPad…: se abre con un código QR, js/solo-app/mandos.js). El resto de la app no distingue: mesaEnvia, mesaAbre, mesaCierra y el aviso de
   ventanas abiertas (mesaAlEstado) juntan las dos clases.
   Además se recuerda lo último que se mandó a cada ventana (mesaUltimo), que es lo que enseñan los dispositivos.
   Hoja sin dependencias. */
const FIS=new Set(),DISP=new Set();   // ventanas abiertas en un monitor y en un dispositivo
const ULT=new Map();   // ventana → {mesa: lo que enseña, telon, ini: el orden de un mapa fijo en ella}
const COMUN={ini:null,cuentas:null,grupo:null};
let MED={};   // ventana → lo que mide de verdad su monitor: {nombre, w, h (píxeles), cm, alto, fuente: 'monitor' | 'mano' | ''} (desktop/monitores.js)
let version=0,avisa=null,alDado=null;
const shell=()=>window.__AppShell&&window.__AppShell.mesa||null;
const abiertas=()=>[...new Set([...FIS,...DISP])].sort((a,b)=>a-b);
const num=n=>Number.isInteger(n)&&n>=1&&n<=8?n:1;
const ult=n=>{let u=ULT.get(n);if(!u)ULT.set(n,u={mesa:{tipo:'limpiar'},telon:null,ini:null});return u;};
function apunta(p){   // el mismo reparto que hace desktop/main.js con las ventanas de los monitores
  const concreta=Number.isInteger(p.ventana),dest=p.ventana==='todas'?abiertas():[num(p.ventana)];
  version++;
  if(p.tipo==='cuentas')COMUN.cuentas=p;
  else if(p.tipo==='grupo')COMUN.grupo=p;
  else if(p.tipo==='telon')for(const n of dest)ult(n).telon=p;
  else if(p.tipo==='iniciativa'){
    if(concreta)ult(num(p.ventana)).ini=p;else COMUN.ini=p;
    if(p.abrir)ult(num(p.ventana)).mesa=p;}
  else if(!['dados','sonidogen','momento'].includes(p.tipo))for(const n of dest){const u=ult(n);u.mesa=p;if(p.tipo==='limpiar')u.ini=null;}
}
function mesaEnvia(p){
  const S=shell();if(!S||!p)return;
  apunta(p);
  if(p.ventana!=='todas'&&DISP.has(num(p.ventana))){   // solo para un dispositivo: Electron no debe abrir una ventana
    if((p.tipo==='dados'||p.tipo==='momento')&&alDado)alDado(num(p.ventana),p);
    return;}
  S.enviar(p);
}
function mesaAbre(n){
  if(DISP.has(num(n))){document.dispatchEvent(new CustomEvent('hdm-mando-qr',{detail:num(n)}));return;}
  const S=shell();if(S)S.abrir(n);
}
function mesaCierra(n){
  if(DISP.has(num(n))){document.dispatchEvent(new CustomEvent('hdm-mando-quita',{detail:num(n)}));return;}
  const S=shell();if(S)S.cerrar(n);
}
/* cb(ids) cada vez que se abre o se cierra una ventana, de la clase que sea */
function mesaAlEstado(cb){
  avisa=cb;const S=shell();
  if(S&&S.onMedidas)S.onMedidas(o=>{MED=o;document.dispatchEvent(new CustomEvent('hdm-mesa-medida'));});
  if(S&&S.onEstado)S.onEstado(ids=>{for(const n of FIS)if(!ids.includes(n))ult(n).telon=null;FIS.clear();ids.forEach(n=>FIS.add(n));version++;cb(abiertas());});
}
function mesaDispPon(n,on){
  if(on===DISP.has(n))return;
  if(on)DISP.add(n);else{DISP.delete(n);ULT.delete(n);}
  version++;if(avisa)avisa(abiertas());
}
const mesaEsDisp=n=>DISP.has(n);
const mesaEsMonitor=n=>FIS.has(n);
const mesaUltimo=n=>{const u=ult(n);return {...u,ini:u.ini||COMUN.ini,cuentas:COMUN.cuentas,grupo:COMUN.grupo};};
const mesaMedida=n=>!DISP.has(n)&&MED[n]||null;
const mesaVersion=()=>version;
const mesaAlDado=f=>{alDado=f;};
export {mesaEnvia,mesaAbre,mesaCierra,mesaAlEstado,mesaDispPon,mesaEsDisp,mesaEsMonitor,mesaUltimo,mesaMedida,mesaVersion,mesaAlDado};
