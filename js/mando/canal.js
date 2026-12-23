/* El canal cifrado entre la app y un dispositivo (móvil, iPad…). Lo usan los dos lados: js/solo-app/mandos.js (la app) y js/mando/mando.js (mando.html).
   - Es un canal «broadcast» de Supabase Realtime: no hay tablas ni SQL y nada se guarda en el servidor.
   - El enlace del QR lleva un secreto de 128 bits detrás de «#» (el navegador nunca lo manda al servidor). De él salen, por separado, el nombre de la
     sala y la clave AES-GCM: quien no tenga el enlace no puede encontrar la sala, leer lo que pasa por ella ni colar una orden.
   - Un mensaje es un objeto JSON. Si no cabe en un envío se parte y se rejunta al llegar (TROZO).
   Hoja sin dependencias: no importa nada de la interfaz. */
const TROZO=180000;   // caracteres por envío: Realtime admite 256 KB por mensaje
const MAX_PARTES=60,PAUSA=70;   // pausa entre trozos, para no pasar del límite de mensajes por segundo
const aB64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
const deB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const url64=u=>aB64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const huella=async t=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));

const nuevoId=(n=9)=>url64(crypto.getRandomValues(new Uint8Array(n)));
const nuevoSecreto=()=>nuevoId(16);
const valeSecreto=s=>typeof s==='string'&&/^[\w-]{22}$/.test(s);
async function claves(secreto){
  const sala=[...(await huella('hdm-mando|sala|'+secreto)).slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('');
  return {sala:'hdm-mando-'+sala,clave:await crypto.subtle.importKey('raw',await huella('hdm-mando|clave|'+secreto),'AES-GCM',false,['encrypt','decrypt'])};
}
async function cifra(clave,obj){
  const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},clave,new TextEncoder().encode(JSON.stringify(obj))));
  const u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return aB64(u);
}
async function descifra(clave,t){
  const u=deB64(t);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},clave,u.subarray(12))));
}
/* junta los trozos de los mensajes partidos; devuelve el texto completo o null si aún faltan */
function juntador(){
  const P=new Map();
  return p=>{
    if(!p||typeof p.d!=='string'||p.d.length>TROZO||typeof p.i!=='string'||p.i.length>24||!Number.isInteger(p.n)||!Number.isInteger(p.p)||p.n<1||p.n>MAX_PARTES||p.p<0||p.p>=p.n)return null;
    if(p.n===1)return p.d;
    const ya=Date.now();for(const [k,x] of P)if(ya-x.t>30000)P.delete(k);
    let x=P.get(p.i);if(!x){if(P.size>=20)P.delete(P.keys().next().value);x={t:ya,n:p.n,l:new Map()};P.set(p.i,x);}
    if(x.n!==p.n)return null;
    x.l.set(p.p,p.d);if(x.l.size<x.n)return null;
    P.delete(p.i);let s='';for(let i=0;i<x.n;i++)s+=x.l.get(i);return s;
  };
}
/* Abre el canal. SB: cliente de supabase-js. soy: 'app' o 'movil'; cada lado solo escucha al otro. alLlegar(obj) recibe los mensajes ya descifrados y en orden.
   Devuelve {manda(obj), cierra(), vivo(), cola()}. Si el servidor cierra el canal, lo vuelve a abrir solo. */
async function abreCanal(SB,secreto,{soy,alLlegar,alEstado}){
  const {sala,clave}=await claves(secreto),junta=juntador();
  let ch=null,vivo=false,fin=false,env=Promise.resolve(),lee=Promise.resolve(),pend=0,tr=0,fallos=0;
  const estado=v=>{if(vivo===v)return;vivo=v;if(alEstado)alEstado(v);};
  const abre=()=>{
    clearTimeout(tr);tr=0;if(fin)return;
    const viejo=ch;ch=null;if(viejo)try{SB.removeChannel(viejo);}catch{}
    const c=SB.channel(sala,{config:{broadcast:{self:false,ack:false}}});ch=c;
    c.on('broadcast',{event:'m'},m=>{
      if(ch!==c)return;const t=junta(m&&m.payload);if(t===null)return;
      lee=lee.then(async()=>{let o=null;try{o=await descifra(clave,t);}catch{return;}   // no es nuestro o está dañado: se ignora
        if(!fin&&o&&typeof o==='object'&&o.de!==soy)try{alLlegar(o);}catch(e){console.warn('mando',e);}});
    }).subscribe(s=>{
      if(ch!==c||fin)return;
      if(s==='SUBSCRIBED'){fallos=0;estado(true);}
      else{estado(false);if(!tr)tr=setTimeout(abre,Math.min(15000,1000*2**fallos++));}   // CHANNEL_ERROR, TIMED_OUT, CLOSED
    });
  };
  abre();
  return {
    vivo:()=>vivo,cola:()=>pend,
    reabre(){estado(false);abre();},
    manda(o){
      if(fin||!vivo)return Promise.resolve(false);
      pend++;
      env=env.then(async()=>{
        const t=await cifra(clave,{...o,de:soy}),n=Math.ceil(t.length/TROZO),i=nuevoId(6);
        if(n>MAX_PARTES){console.warn('mando: mensaje demasiado grande',t.length);return false;}
        for(let p=0;p<n;p++){if(fin||!vivo||!ch)return false;await ch.send({type:'broadcast',event:'m',payload:{i,n,p,d:t.slice(p*TROZO,(p+1)*TROZO)}});if(p<n-1)await espera(PAUSA);}
        return true;
      }).catch(e=>{console.warn('mando: envío',e);return false;}).finally(()=>{pend--;});
      return env;
    },
    cierra(){fin=true;clearTimeout(tr);estado(false);const c=ch;ch=null;if(c)try{SB.removeChannel(c);}catch{}},
  };
}
export {TROZO,nuevoId,nuevoSecreto,valeSecreto,claves,cifra,descifra,juntador,abreCanal};
