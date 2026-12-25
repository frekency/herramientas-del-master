/* «Anteriormente en…»: el guion de la apertura de una sesión, en datos. Módulo ES puro: sin DOM, sin almacenamiento y sin nada de la interfaz.
   Entra SOLO lo publicado (lo que ya ha leído un jugador; quien llama lo saca de scPub, nunca de las notas del máster) y sale una lista de pasos:
     {k:'titulo'|'texto'|'ruta'|'cierre', cab, t, nid}   cab: el rótulo pequeño (el capítulo); t: lo que se lee; nid: la nota cuya imagen va de fondo ('' = ninguna)
   Está pensado para un minuto largo: el último capítulo casi entero y, si sobra tiempo, unas pinceladas de los dos anteriores. El máster lo repasa antes de ponerlo. */
const PRESUPUESTO=44000,MAX_CAPS=3,MAX_T=240,JUNTA=150,MIN_MS=4500,MAX_MS=14000;
const plano=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* lo que está en pantalla un texto: lo que se tarda en leerlo en voz alta, sin prisa */
const dura=t=>Math.round(Math.min(MAX_MS,Math.max(MIN_MS,2600+String(t||'').length*58)));
const DURA_K={titulo:5500,ruta:9000,cierre:5000};
const duraPaso=p=>p.k==='texto'?dura(p.t):DURA_K[p.k]||MIN_MS;
const total=L=>L.reduce((s,p)=>s+duraPaso(p),0);

/* Markdown → párrafos en texto liso. Los títulos no se leen: son apartados */
function parrafos(md){
  return String(md==null?'':md).replace(/\r/g,'').split('\n').filter(l=>!/^\s*(#{1,6}\s|:::|([-*_])(\s*\2){2,}\s*$)/.test(l)).map(l=>l
    .replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g,'$2').replace(/\[\[([^\]]*)\]\]/g,'$1').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1')
    .replace(/^\s*(?:>\s?|[-*+]\s+|\d+[.)]\s+)/,'').replace(/(\*\*|__|~~|`)(.+?)\1/g,'$2').replace(/(^|[^\w*])\*([^*\s][^*]*)\*/g,'$1$2').replace(/\s+/g,' ').trim()).filter(Boolean);
}
/* un párrafo en golpes de lectura: frases enteras, juntando las cortas; una frase larguísima se parte por una coma o un espacio */
function golpes(p){
  const F=p.split(/(?<=[.!?…]["»”)]?)\s+(?=["«“(¿¡—]*[\p{Lu}\d])/u),out=[];
  for(let f of F){
    while(f.length>MAX_T){
      const z=f.slice(0,MAX_T);let c=Math.max(z.lastIndexOf('; '),z.lastIndexOf(', '),z.lastIndexOf(': '));if(c<MAX_T/3)c=z.lastIndexOf(' ');
      if(c<1)c=MAX_T-2;
      out.push(f.slice(0,c).trim()+'…');f=f.slice(c+1).trim();
    }
    const u=out.length-1;
    if(u>=0&&!out[u].endsWith('…')&&out[u].length+f.length<JUNTA)out[u]+=' '+f;else if(f)out.push(f);
  }
  return out;
}
/* lo que se puede contar de un capítulo: su resumen o, sin él, lo que se publicó de sus escenas */
function deCapitulo(c){
  const r=parrafos(c.publico).flatMap(golpes);
  return r.length?r:(c.escenas||[]).filter(e=>e&&e.t).flatMap(e=>golpes(parrafos(e.r?e.t+': '+e.r:e.t).join(' ')));
}
/* de una lista de golpes, los que caben en ms repartidos por toda ella: siempre el último (donde se quedó la historia) y, si hay sitio, el primero */
function reparte(L,ms){
  const cabe=I=>I.reduce((s,i)=>s+dura(L[i]),0)<=ms;
  for(let n=L.length;n>1;n--){const I=[...new Set(Array.from({length:n},(_,i)=>Math.round(i*(L.length-1)/(n-1))))];if(cabe(I))return I.map(i=>L[i]);}
  return L.length&&dura(L[L.length-1])<=ms?[L[L.length-1]]:[];
}
/* la nota cuya imagen pega con un texto: la del nombre más largo que aparece en él entero. imgs: [{nid, n}] */
function imagenDe(t,imgs){
  const s=' '+plano(t).replace(/[^\p{L}\p{N}]+/gu,' ')+' ';let m=null;
  for(const i of imgs||[]){const n=plano(i.n).replace(/[^\p{L}\p{N}]+/gu,' ').trim();if(n.length>2&&s.includes(' '+n+' ')&&(!m||n.length>m.l))m={l:n.length,nid:i.nid};}
  return m?m.nid:'';
}
/* o: {campana, caps (de CronicaDatos.libro, con el resumen sin fragmentos reservados), imgs:[{nid, n}], fondo (nid o ''), ruta (¿hay recorrido que enseñar?)} → los pasos, o [] si no hay nada publicado */
function guion(o){
  const caps=(o.caps||[]).slice(-MAX_CAPS).map(c=>({c,L:deCapitulo(c)})).filter(x=>x.L.length);if(!caps.length)return [];
  let q=PRESUPUESTO;const el=[];
  for(let i=caps.length-1;i>=0&&q>=MIN_MS;i--){
    const ult=i===caps.length-1;let L=reparte(caps[i].L,ult?q:Math.min(q,15000));
    if(!L.length&&ult)L=[caps[i].L[caps[i].L.length-1]];
    q-=L.reduce((s,t)=>s+dura(t),0);if(L.length)el.unshift({c:caps[i].c,L});
  }
  const P=[{k:'titulo',cab:'Anteriormente en',t:String(o.campana||'').trim()||'nuestra campaña',nid:o.fondo||''}];
  let antes=o.fondo||'';
  for(const {c,L} of el){
    const cab='Capítulo '+c.n+(c.nombre?' · '+c.nombre:'');
    const lug=(c.escenas||[]).map(e=>imagenDe(e.lugar||'',o.imgs)).filter(Boolean);
    L.forEach((t,i)=>{const nid=imagenDe(t,o.imgs)||lug[Math.min(lug.length-1,Math.floor(i*lug.length/L.length))]||antes;antes=nid;P.push({k:'texto',cab,t,nid});});
  }
  if(o.ruta)P.push({k:'ruta',cab:'El camino recorrido',t:'',nid:''});
  P.push({k:'cierre',cab:'',t:'Y ahora…',nid:antes});
  return P;
}
/* el trozo del mapa que encuadra una ruta: rectángulo de proporción ar (ancho/alto) con aire alrededor, sin salirse de la imagen de w×h píxeles.
   pts en píxeles. Devuelve {x, y, w, h}; si el mapa es más estrecho que la proporción, se queda con lo que hay */
function encuadre(pts,w,h,ar=16/9){
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  let W=Math.max((x1-x0)*1.5,w*.3),H=Math.max((y1-y0)*1.6,h*.3);
  if(W/H<ar)W=H*ar;else H=W/ar;
  const k=Math.min(1,w/W,h/H);W*=k;H*=k;   // si no cabe, el mayor de esa proporción que quepa
  const mete=(c,l,t)=>Math.max(0,Math.min(t-l,c-l/2));
  return {x:mete((x0+x1)/2,W,w),y:mete((y0+y1)/2,H,h),w:W,h:H};
}
export {PRESUPUESTO,dura,duraPaso,total,parrafos,golpes,deCapitulo,reparte,imagenDe,guion,encuadre};
