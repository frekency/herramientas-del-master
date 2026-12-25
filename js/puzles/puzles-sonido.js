/* Los sonidos de los puzles, hechos en el momento (sin archivos): el toque de piedra, el fallo, quedarse sin intentos, resolverlo y lo que se abre. Es una hoja: no importa nada.
   Suenan en la app del máster, una vez, venga el toque de donde venga: el ordenador es el mismo que lleva las ventanas de la mesa. pzSuena(qué, volumen de 0 a 1, qué se abre) */
let ctx=null,sale=null,ultimo=0;
const hay=()=>{try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;}catch{return null;}};
function nota(hz,t,dur,vol,tipo='sine',a=hz){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=tipo;o.frequency.setValueAtTime(hz,t);if(a!==hz)o.frequency.exponentialRampToValueAtTime(a,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(sale);o.start(t);o.stop(t+dur+.05);
}
function ruido(t,dur,f0,f1,vol,q=1,tipo='bandpass'){
  const n=ctx.sampleRate*dur|0,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.linearRampToValueAtTime(f1,t+dur);g.gain.value=vol;s.connect(f).connect(g).connect(sale);s.start(t);
}
const campana=(hz,t,vol)=>{nota(hz,t,1.3,vol);nota(hz*2.01,t,.8,vol*.35);nota(hz*3.9,t,.3,vol*.15);},golpe=(t,vol)=>{nota(110,t,.22,vol,'sine',48);ruido(t,.09,700,200,vol*.8);};
const crujido=(t,dur)=>{for(let i=0;i<14;i++)ruido(t+dur*i/14+Math.random()*.03,.05,500+i*45,900,.3,7);ruido(t,dur,160,90,.35,.8,'lowpass');};
const ABRE={puerta:t=>{golpe(t-.12,.45);crujido(t,1.3);},trampilla:t=>{golpe(t-.12,.4);crujido(t,.8);golpe(t+1.1,.7);},reja:t=>{for(let i=0;i<11;i++){nota(1900+(i%3)*260,t+i*.125,.07,.05,'square');ruido(t+i*.125,.05,2600,1800,.22,4);}ruido(t,1.4,140,100,.4,.8,'lowpass');golpe(t+1.45,.6);},
  cofre:t=>{nota(1500,t-.12,.05,.12,'square');crujido(t,.6);for(let i=0;i<9;i++)nota(2100+Math.random()*1700,t+.75+i*.06,.22,.05,'triangle');}};
const SON={
  toque:t=>{golpe(t,.3);},
  fallo:t=>{golpe(t,.5);nota(196,t+.03,.28,.16,'triangle');nota(139,t+.2,.5,.18,'triangle');},
  fin:t=>{golpe(t,.7);[220,185,147,98].forEach((h,i)=>nota(h,t+.1+i*.24,.75,.2,'triangle'));nota(49,t+.8,1.8,.4,'sine',36);ruido(t+.8,1.7,150,60,.6,.7,'lowpass');},
  listo:t=>{golpe(t,.3);[523.25,659.25,783.99,1046.5].forEach((h,i)=>campana(h,t+.08+i*.12,.17));campana(1318.5,t+.62,.12);},
};
function pzSuena(q,vol=1,abre=''){
  if(!(vol>0)||!SON[q]||q==='toque'&&performance.now()-ultimo<60||!hay())return;ultimo=performance.now();
  try{sale=ctx.createGain();sale.gain.value=Math.min(1,vol)*.8;sale.connect(ctx.destination);const t=ctx.currentTime+.01;SON[q](t);if(q==='listo'&&ABRE[abre])ABRE[abre](t+1.5);}catch(e){console.warn('puzles: sin sonido',e);}   // 1,5 s: cuando la hoja empieza a moverse (css/puzles/puzle.css)
}
export {pzSuena};
