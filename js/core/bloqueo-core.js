
/* Bloqueo de pantalla (app de escritorio): el PIN nunca se guarda en claro, solo su huella con sal. Puro: sin DOM ni almacenamiento. */
window.Bloqueo=(()=>{
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex=h=>new Uint8Array((h.match(/../g)||[]).map(x=>parseInt(x,16)));
const MINUTOS=[0,1,2,5,10,15,30,60];   // autobloqueo tras tantos minutos sin usar la app; 0 = nunca
const validar=p=>typeof p==='string'&&/^\S{4,16}$/.test(p);   // de 4 a 16 caracteres, sin espacios
async function derivar(pin,sal,it){const k=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:it},k,256));}
const aj={iteraciones:150000};   // las pruebas lo bajan para ir deprisa
async function crear(pin){if(!validar(pin))return null;const sal=crypto.getRandomValues(new Uint8Array(16)),it=aj.iteraciones;return {v:1,sal:hex(sal),it,hash:await derivar(pin,sal,it)};}
async function verificar(pin,reg){if(!reg||typeof reg.sal!=='string'||typeof reg.hash!=='string'||typeof pin!=='string'||pin.length>64)return false;try{return await derivar(pin,unhex(reg.sal),reg.it>0&&reg.it<=1e6?reg.it:150000)===reg.hash;}catch{return false;}}
const tocaBloquear=(ahora,ultima,min)=>MINUTOS.includes(min)&&min>0&&ahora-ultima>=min*60000;
const espera=fallos=>fallos<3?0:Math.min(300,5*2**(fallos-3));   // segundos de espera tras fallar: 3 fallos → 5 s, 4 → 10 s…
return {aj,MINUTOS,validar,crear,verificar,tocaBloquear,espera};
})();
