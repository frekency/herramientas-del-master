/* Dar a un móvil su clave propia por un canal que comparten todos los jugadores (el del código QR de la mesa).
   El móvil y la app cruzan sus claves públicas (ECDH P-256) y con la que sale de las dos se cifra el secreto: quien también tenga el QR ve pasar el mensaje, pero no puede abrirlo.
   Lo usan js/mando/jugador.js y js/solo-app/moviles.js. Hoja: solo depende del cifrado de canal.js. */
import {cifra,descifra} from './canal.js';
const CURVA={name:'ECDH',namedCurve:'P-256'};
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const valePub=s=>typeof s==='string'&&/^[A-Za-z0-9+/]{80,96}={0,2}$/.test(s);
async function parLlaves(){
  const k=await crypto.subtle.generateKey(CURVA,false,['deriveBits']);
  return {pub:b64(await crypto.subtle.exportKey('raw',k.publicKey)),priv:k.privateKey};
}
async function comun(priv,pub){
  const otra=await crypto.subtle.importKey('raw',de64(pub),CURVA,false,[]);
  const bits=await crypto.subtle.deriveBits({name:'ECDH',public:otra},priv,256);
  return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bits),'AES-GCM',false,['encrypt','decrypt']);
}
/* la app: cierra «obj» para quien tenga la clave privada de «pub». Devuelve {pk, x}, lo que viaja */
async function cierraPara(pub,obj){const p=await parLlaves();return {pk:p.pub,x:await cifra(await comun(p.priv,pub),obj)};}
const abreCon=async(par,{pk,x})=>descifra(await comun(par.priv,pk),x);
export {valePub,parLlaves,cierraPara,abreCon};
