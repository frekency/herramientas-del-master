/* Las cartas de conjuro: una por conjuro elegido, por nivel y nombre, para recortarlas. Van dentro del cuaderno (cuatro por página, de 82 × 114,5 mm: un naipe a 1,3) o aparte, en hojas limpias con marcas de corte,
   a ese tamaño o al de un naipe de verdad (63 × 88 mm, nueve por página), que entra en las fundas corrientes.
   El texto que no cabe baja de letra hasta 6,5 pt y, si aun así no cabe, sigue en otra carta con el mismo nombre: nunca se corta. */
import {esc} from '../../nucleo/utilidades-iniciales.js';
import {SCHOOLS} from '../../compendio/modulos.js';
import {azar,mide,trocea} from './hoja-paginas.js';

/* cls: la clase de la página, de la que sale el CSS de cada tamaño; pt: las letras que se prueban, de mayor a menor; w, h, col, fil y sep: medidas de la hoja suelta, en mm */
const TAM={grande:{cls:'ca-p',pt:[10.4,9.8,9.3,8.8,8.4,8,7.6,7.2,6.8,6.5],w:82,h:114.5,col:2,fil:2,sep:4},naipe:{cls:'ca-p ca-naipe',pt:[8.6,8.2,7.8,7.4,7.1,6.8,6.5],w:63,h:88,col:3,fil:3,sep:3}};
const HAB={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};

/* ---- los datos, limpios: el compendio los trae abreviados y de varias formas ---- */
const tiempo=t=>t.replace(/\b1 min(uto)?s?\b\.?/g,'1 minuto').replace(/\b(\d+) mins?\b\.?/g,'$1 minutos').replace(/\b1 h\b\.?/g,'1 hora').replace(/\b(\d+) h\b\.?/g,'$1 horas').replace(/\b1 dia\b/g,'1 día').replace(/\bdias\b/g,'días');
const duracion=t=>({'instant.':'Instantánea',disipado:'Hasta que sea disipado','disipado/activado':'Hasta disiparse o activarse'})[t.toLowerCase()]||tiempo(t);
/* «Reacción, cuando te acierta» → la casilla dice «Reacción» y lo demás va en la banda; los avisos que el compendio trae a medias («Reacción, alguien en») no se enseñan */
function lanzamiento(t){
  const [a,...b]=t.replace(/\s+o(?: un)? ritual\b/i,'').split(', '),x=b.join(', ').replace(/(\d)m\b/g,'$1 m');
  return [tiempo(a),/(?:^|\s)(?:en|dentro|de|a|con)$/.test(x)?'':x];
}
/* «45 m / 150 f / 30 cas» → metros y casillas; en los de kilómetros las casillas no dicen nada */
function alcance(t){
  const [m,...r]=t.split(/\s*\/\s*/),c=/^(\d+) cas/.exec(r[r.length-1]||'');
  return [m.replace(/(\d)[’'.](\d)/g,'$1,$2'),c&&!/km/.test(m)?c[1]+(c[1]==='1'?' casilla':' casillas'):''];
}
/* «V, S, M (300 po*)» → el asterisco es que el material se gasta */
function componentes(t){
  const q=/^(.*?)\s*\((.+)\)$/.exec(t);if(!q)return [t,''];
  return [q[1],q[2].replace(/^(\d+)\*$/,'$1 po*').replace('cadaver','cadáver').replace(/\s*\/\s*(?=\d)/g,' / ').replace(/\*/g,' (se gasta)')];
}
function tirada(c,mg){
  const u=c.use.toLowerCase();
  if(/^d20/.test(u))return 'Ataque de conjuro'+(mg?' '+(mg.atq<0?'':'+')+mg.atq:'');
  const h=HAB[(/^tds\s+(fue|des|con|int|sab|car)/.exec(u)||[])[1]];if(!h)return '';
  return /propia/.test(u)?'Tu salvación de '+h:mg?'CD '+mg.cd+' · '+h:'Salvación de '+h;
}
/* El texto del cuerpo y el de la banda de abajo. D trae en «sube» todo lo que hay desde «Con un espacio de nivel superior»: a la banda va solo ese párrafo, y lo que siga (el perfil de lo que se invoca) vuelve al cuerpo */
const CLAVE=/(?:<(?:b|i|em|strong)>)*(con un espacio de (?:conjuro de )?nivel superior|usar un espacio de conjuro de nivel superior|a niveles superiores|mejora de truco)\s*[.:]?\s*(?:<\/(?:b|i|em|strong)>)*\s*[.:]?\s*/i;
const cose=h=>h.replace(/([^.:!?…>])<\/p>\s*<p>(?=[a-záéíóúñ(])/g,'$1 ').replace(/([.;:]) • /g,'$1</p><p>• ');   // párrafos partidos a media frase y viñetas seguidas en un renglón
function textos(c){
  const s=cose(c.sube),q=/^<p>([\s\S]*?)<\/p>/.exec(s),k=q&&CLAVE.exec(q[1]);
  if(!k)return {cuerpo:cose(c.html+c.sube),sube:'',rotulo:''};
  const antes=q[1].slice(0,k.index).trim(),t=q[1].slice(k.index+k[0].length);
  return {cuerpo:cose(c.html+(antes?'<p>'+antes+'</p>':''))+s.slice(q[0].length),sube:t.charAt(0).toUpperCase()+t.slice(1),rotulo:/truco/i.test(k[1])?'Mejora de truco':'Con espacios de nivel superior'};
}

/* ---- la carta ---- */
/* el borde mordido de la primera y la última caja, como en la plantilla (w en mm) */
function mordisco(w,semilla,c){
  const r=azar(semilla);let x=0,d='M0 0';
  while(x<w-3){x+=.6+r()*1.9;d+='L'+x.toFixed(2)+' '+(r()*.45).toFixed(2);if(r()<.3){const h=.6+r()*.7;d+='l.35 '+(h*.7).toFixed(2)+'l.3 '+(h*.3).toFixed(2)+'l.3 '+(-h*.5).toFixed(2);x+=.95;}}
  return '<svg class="ca-md '+c+'" viewBox="0 0 '+w+' 2" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'L'+w+' 0Z"/></svg>';
}
const ARRIBA=mordisco(64,7,'ar'),ABAJO=mordisco(75.6,19,'ab');
const rombo=n=>'<svg class="ca-nv" viewBox="-6 -6 12 12" aria-hidden="true"><path class="ca-hx" d="M-5.2 0L-2.7 -4.4H2.7L5.2 0L2.7 4.4H-2.7Z"/><path class="ca-rb" d="M0 -5.7L5.7 0L0 5.7L-5.7 0Z"/><path class="ca-rf" d="M0 -4.8L4.8 0L0 4.8L-4.8 0Z"/><text y="1.75" text-anchor="middle">'+n+'</text></svg>';
const caja=(l,[v,s])=>'<div class="ca-cj'+((v+s).length>17?' l':'')+'"><b>'+(v?esc(v):'&nbsp;')+(s?' <small>'+esc(s)+'</small>':'')+'</b><small>'+l+'</small></div>';
/* o: {t:textos, pt, i, n (carta i de n), cuerpo (HTML), sube:si lleva la banda de abajo} */
function carta(c,mg,o){
  const [ct,cuando]=lanzamiento(c.ct),avisos=[c.conc&&'Concentración',c.rit&&'Ritual',tirada(c,mg),c.siempre&&'Siempre preparado'].filter(Boolean),nm=c.n.length;
  return '<article class="ca'+(o.i?' ca-sg':'')+'"><header class="ca-n"><div class="ca-nm'+(nm>34?' xs':nm>21?' s':'')+'">'+ARRIBA+'<h2>'+esc(c.n)+'</h2>'+(o.n>1?'<small>'+(o.i+1)+'/'+o.n+'</small>':'')+'</div>'+rombo(c.lv||c.ct||c.html?c.lv:'')+'</header>'
    +(o.i?'':'<div class="ca-f3">'+caja('T. Lanzamiento',[ct,''])+caja('Alcance',alcance(c.rg))+caja('Duración',[duracion(c.dur),''])+'</div><div class="ca-f2">'+caja('Escuela de magia',[SCHOOLS[c.esc]||c.esc,''])+caja('Componentes',componentes(c.comp))+'</div>')
    +'<div class="ca-bl">'+(!o.i&&(avisos.length||cuando)?'<p class="ca-av">'+avisos.map(a=>'<b>'+esc(a)+'</b>').join('')+(cuando?'<i>'+esc(cuando.charAt(0).toUpperCase()+cuando.slice(1))+'</i>':'')+'</p>':'')
    +'<div class="ca-tx ha-tx" style="font-size:'+o.pt+'pt">'+o.cuerpo+'</div>'+(o.sube?'<div class="ca-su" style="font-size:'+Math.min(o.pt,8.6)+'pt"><h3>'+o.t.rotulo+'</h3><p>'+o.t.sube+'</p></div>':'')+ABAJO+'</div></article>';
}
const RENGLONES='<div class="ca-rg">'+'<i></i>'.repeat(11)+'</div>';
/* las cartas de un conjuro: una, con la letra más grande que quepa, o las que hagan falta */
function cartasDe(c,mg,T){
  const K=T.pt,t=textos(c),pon=(pt,i,n,cuerpo,sube)=>carta(c,mg,{t,pt,i,n,cuerpo,sube});
  if(!t.cuerpo.trim())return [pon(K[Math.floor(K.length/2)],0,1,RENGLONES,!!t.sube)];
  const k=mide(K.map(pt=>pon(pt,0,1,t.cuerpo,!!t.sube)).join(''),'.ca-tx',T.cls).indexOf(true);
  if(k>=0)return [pon(K[k],0,1,t.cuerpo,!!t.sube)];
  /* en varias: las menos posibles y, con esas, la letra mayor. La banda de abajo va en la última; si no le queda sitio, el texto de esa carta se vuelve a repartir contando con ella */
  const parte=pt=>{
    const P=trocea(t.cuerpo,i=>pon(pt,i,9,'',false),'.ca-tx',T.cls),u=P.length-1;
    if(t.sube&&!mide(pon(pt,u,9,P[u],true),'.ca-tx',T.cls)[0])P.push(...trocea(P.pop(),i=>pon(pt,u+i,9,'',true),'.ca-tx',T.cls));
    if(t.sube&&P.length===u+1&&!mide(pon(pt,u,9,P[u],true),'.ca-tx',T.cls)[0])P.push('');
    return P;
  };
  let pt=K[K.length-1],P=parte(pt);
  for(const x of K){const Q=parte(x);if(Q.length<=P.length){pt=x;P=Q;break;}}
  return P.map((h,i)=>pon(pt,i,P.length,h,!!t.sube&&i===P.length-1));
}
const todas=(D,op,T)=>D.conjuros.filter(c=>!op.soloPreparados||c.prep||c.siempre).flatMap(c=>cartasDe(c,D.mg,T));   // hojaDatos ya las da por nivel y nombre
const enHojas=(L,n)=>Array.from({length:Math.ceil(L.length/n)},(_,i)=>L.slice(i*n,i*n+n).join(''));
const paginas=(D,op)=>enHojas(todas(D,op,TAM.grande),4).map(h=>({cls:TAM.grande.cls,html:'<div class="ca-4">'+h+'</div>'}));
const CARTAS=[{id:'cartas',nombre:'Cartas de conjuro',on:true,hay:D=>D.conjuros.length>0,paginas}];

/* ---- aparte: hojas A4 limpias, sin marco ni papel detrás ---- */
/* Las marcas de corte prolongan los cantos de las cartas por los márgenes y por los huecos entre ellas, sin tocarlas: con la regla de marca a marca se corta la hoja de lado a lado */
function marcas({w,h,col,fil,sep}){
  const cantos=(n,t,total)=>{const a=(total-n*t-(n-1)*sep)/2;return Array.from({length:n},(_,i)=>[a+i*(t+sep),a+i*(t+sep)+t]);},X=cantos(col,w,210),Y=cantos(fil,h,297);
  const libres=C=>[[C[0][0]-3,C[0][0]-.5],...C.slice(1).map((c,i)=>[C[i][1]+.5,c[0]-.5]),[C[C.length-1][1]+.5,C[C.length-1][1]+3]];
  const d=[...X.flat().flatMap(x=>libres(Y).map(([a,b])=>'M'+x+' '+a+'V'+b)),...Y.flat().flatMap(y=>libres(X).map(([a,b])=>'M'+a+' '+y+'H'+b))].join('');
  return '<svg class="ca-corte" viewBox="0 0 210 297" aria-hidden="true"><path d="'+d+'"/></svg>';
}
/* → [HTML de cada hoja]. op: {tam:'naipe'|'grande', soloPreparados} */
function hojasSueltas(D,op){
  const T=TAM[op.tam]||TAM.naipe,H=enHojas(todas(D,op,T),T.col*T.fil),M=marcas(T);
  return H.map((h,i)=>'<section class="ha-p ca-hoja '+T.cls+'">'+M+'<div class="ca-4">'+h+'</div><footer>'+esc(D.nombre)+' · Cartas de conjuro · '+(i+1)+'/'+H.length+'</footer></section>');
}
export {CARTAS,hojasSueltas};
