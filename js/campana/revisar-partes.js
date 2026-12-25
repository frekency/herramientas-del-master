/* «Revisar»: lo que no depende de la interfaz. Módulo ES puro.
   Un texto se parte por sus fragmentos reservados («:::para Nombre» … «:::»): las líneas de marca no viajan y cada trozo vuelve a su sitio, así que lo reservado a un jugador no puede acabar en
   lo que leen todos. Lo que se comprueba aquí se comprueba sin fiarse de la IA. */
const FIJA=/^\s*:::/;
/* texto → [{fijo, t}] (fijo: marcas y líneas en blanco, que no se tocan). Unidas con saltos de línea dan el texto exacto */
function trocea(texto){
  const R=[];
  for(const l of String(texto==null?'':texto).replace(/\r\n?/g,'\n').split('\n')){const fijo=FIJA.test(l),u=R[R.length-1];if(!fijo&&u&&!u.fijo)u.t+='\n'+l;else R.push({fijo,t:l});}
  return R.flatMap(p=>{   // el aire de los bordes de cada trozo también se queda como está
    if(p.fijo)return [p];if(!p.t.trim())return [{fijo:true,t:p.t}];
    const [,a,m,z]=/^((?:[^\S\n]*\n)*)([\s\S]*?)((?:\n[^\S\n]*)*)$/.exec(p.t);
    return [...(a?[{fijo:true,t:a.slice(0,-1)}]:[]),{fijo:false,t:m},...(z?[{fijo:true,t:z.slice(1)}]:[])];
  });
}
const pide=T=>T.filter(p=>!p.fijo).map(p=>p.t);
/* las partes revisadas en su sitio; null si no cuadran o si alguna trae una marca de fragmento que no estaba */
function junta(T,partes){
  if(!Array.isArray(partes)||partes.length!==pide(T).length||!partes.every(p=>typeof p==='string'&&p.trim()&&!p.split('\n').some(l=>FIJA.test(l))))return null;
  let i=0;return T.map(p=>p.fijo?p.t:partes[i++].replace(/\r\n?/g,'\n').trim()).join('\n');
}
const enlaces=t=>[...String(t).matchAll(/\[\[([^\]|]*)(?:\|[^\]]*)?\]\]/g)].map(m=>m[1].trim());
const resta=(A,B)=>{const b=B.slice();return A.filter(x=>{const i=b.indexOf(x);if(i<0)return true;b.splice(i,1);return false;});};
/* qué conviene mirar antes de aceptar: {faltan, sobran: enlaces; largo: cambia mucho de tamaño} */
function avisos(antes,despues){
  const a=enlaces(antes),d=enlaces(despues),n=antes.trim().length,m=despues.trim().length;
  return {faltan:[...new Set(resta(a,d))],sobran:[...new Set(resta(d,a))],largo:n>=200&&(m<n*.6||m>n*1.7)};
}
/* las diferencias por palabras: [{k:'='|'-'|'+', t}]. Con textos muy largos y muy distintos, solo antes y después */
function diferencias(antes,despues){
  const P=s=>s.match(/\s+|[^\s]+/g)||[],A=P(antes),B=P(despues),R=[],mete=(k,t)=>{const u=R[R.length-1];if(!t)return;if(u&&u.k===k)u.t+=t;else R.push({k,t});};
  let i=0,fa=A.length,fb=B.length;while(i<fa&&i<fb&&A[i]===B[i])i++;const ini=i;while(fa>ini&&fb>ini&&A[fa-1]===B[fb-1]){fa--;fb--;}
  mete('=',A.slice(0,ini).join(''));
  const a=A.slice(ini,fa),b=B.slice(ini,fb),w=b.length+1;
  if(a.length*b.length>9e6){mete('-',a.join(''));mete('+',b.join(''));}
  else{
    const M=new Uint16Array((a.length+1)*w);
    for(let x=a.length-1;x>=0;x--)for(let y=b.length-1;y>=0;y--)M[x*w+y]=a[x]===b[y]?M[(x+1)*w+y+1]+1:Math.max(M[(x+1)*w+y],M[x*w+y+1]);
    let x=0,y=0;while(x<a.length||y<b.length){
      if(x<a.length&&y<b.length&&a[x]===b[y]){mete('=',a[x]);x++;y++;}
      else if(x<a.length&&(y>=b.length||M[(x+1)*w+y]>=M[x*w+y+1]))mete('-',a[x++]);
      else mete('+',b[y++]);
    }
  }
  mete('=',A.slice(fa).join(''));return R;
}
export {trocea,pide,junta,enlaces,avisos,diferencias};
