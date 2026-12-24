/* Junta varios fotogramas WebP (los que da canvas.toBlob) en un WebP animado, que cualquier <img> sabe mover. Puro: bytes que entran, bytes que salen.
   webpAnimado([{d: Uint8Array, ms}…], ancho, alto) → Uint8Array. Todos los fotogramas miden lo mismo y cada uno sustituye al anterior entero */
const txt=(b,i)=>String.fromCharCode(b[i],b[i+1],b[i+2],b[i+3]),u32=(b,i)=>(b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24)>>>0;
const n24=v=>[v&255,v>>8&255,v>>16&255],n32=v=>[...n24(v),v>>>24&255];
// los trozos con la imagen de un WebP quieto: su transparencia (ALPH) y sus píxeles (VP8 o VP8L)
function trozos(b){
  if(b.length<20||txt(b,0)!=='RIFF'||txt(b,8)!=='WEBP')throw new Error('no es un WebP');
  const r=[];for(let i=12;i+8<=b.length;){const t=txt(b,i),n=u32(b,i+4),f=i+8+n+(n&1);if(t==='ALPH'||t==='VP8 '||t==='VP8L')r.push(b.subarray(i,Math.min(b.length,f)));i=f;}
  if(!r.length)throw new Error('WebP sin imagen');return r;
}
function junta(P){let n=0;for(const p of P)n+=p.length;const r=new Uint8Array(n);let i=0;for(const p of P){r.set(p,i);i+=p.length;}return r;}
const trozo=(id,...P)=>{const d=junta(P);return junta([Uint8Array.from([...id].map(c=>c.charCodeAt(0))),n32(d.length),d,new Uint8Array(d.length&1)]);};
function webpAnimado(F,w,h){
  const cab=trozo('VP8X',[0x12,0,0,0,...n24(w-1),...n24(h-1)]),anim=trozo('ANIM',[0,0,0,0,0,0]);   // animado y con transparencia; sin fin
  const cu=junta([Uint8Array.from([87,69,66,80]),cab,anim,...F.map(f=>trozo('ANMF',[0,0,0,0,0,0,...n24(w-1),...n24(h-1),...n24(Math.max(20,Math.round(f.ms))),2],...trozos(f.d)))]);
  return junta([Uint8Array.from([82,73,70,70]),n32(cu.length),cu]);
}
export {webpAnimado};
