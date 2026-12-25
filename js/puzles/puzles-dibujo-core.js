/* El dibujo de los puzles (window.PuzlesDibujo): de la vista de un puzle (Puzles.vista, js/puzles/puzles-core.js) a su tablero. El mismo en el libro #puzles, en la ventana de mesa y en los
   dispositivos (desktop/mesa.html lo carga suelto: solo necesita Puzles). El aspecto y los cuatro temas, en css/puzles/puzle.css.
   - PuzlesDibujo.pinta(v, {manda}) → el elemento. v: la vista y, si es una imagen, su src. manda: se puede tocar (cada zona lleva data-z, foco y nombre).
   - PuzlesDibujo.anima(nuevo, viejo): lo que se ha movido va de donde estaba a donde está; un fallo tiembla y al resolverlo se ilumina. Con «menos movimiento», nada.
   - PuzlesDibujo.engancha(caja, fn): fn(zona, elemento .pz) al tocar una zona, con el ratón, el dedo o el teclado.
   Lo que se mueve lleva data-mk (quién es) y su sitio en style.transform: «translate(…) rotate(…)». */
window.PuzlesDibujo=(()=>{
  const P=window.Puzles,E={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'},esc=s=>String(s??'').replace(/[&<>"']/g,c=>E[c]),r1=n=>Math.round(n*10)/10,rango=n=>Array.from({length:n},(_,i)=>i);
  const quieto=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let num=0;
  // siempre los mismos números para la misma semilla: las piedras no cambian de forma al repintar
  const azar=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/2**32;};
  const pon=(x,y,g=0)=>`style="transform:translate(${r1(x)}px,${r1(y)}px) rotate(${g}deg)"`;

  /* un símbolo tallado, centrado en (x, y) y de alto h: runas y dibujos, por su trazo; letras y números, con su letra */
  function glifo(s,x,y,h){
    const t=P.trazo(s);
    if(t){const k=h/100,g=c=>`<path class="${c}" d="${t}"/>`;return `<g class="pz-g" transform="translate(${r1(x-30*k)} ${r1(y-50*k)}) scale(${r1(k*100)/100})">${g('ha')}${g('hu')}${g('tr')}</g>`;}
    const f=h*[1.08,.88,.66,.5][Math.min(3,s.length-1)],g=c=>`<text class="${c}" x="${r1(x)}" y="${r1(y+f*.35)}" font-size="${r1(f)}" text-anchor="middle">${esc(s)}</text>`;
    return `<g class="pz-g pz-gt">${g('ha')}${g('hu')}${g('tr')}</g>`;
  }
  /* una losa de piedra: esquinas matadas y cantos un poco irregulares */
  function losa(x,y,w,h,sem=1,cl=''){
    const z=azar(sem*7919+13),j=()=>(z()-.5)*w*.025,c=Math.min(w,h)*.13;
    const d=(a,b,i)=>'M'+[[c,0],[w-c,0],[w,c],[w,h-c],[w-c,h],[c,h],[0,h-c],[0,c]].map(([p,q])=>r1(x+a+p+(p>w/2?-i:i)+j())+' '+r1(y+b+q+(q>h/2?-i:i)+j())).join('L')+'Z';
    return `<g class="pz-l ${cl}"><path class="so" d="${d(0,h*.045,0)}"/><path class="ca" d="${d(0,0,0)}"/><path class="fr" d="${d(0,0,Math.min(w,h)*.06)}"/></g>`;
  }
  const zona=(m,z,n,cl,dentro,mas='')=>`<g class="pz-z ${cl}"${m?` data-z="${z}" role="button" tabindex="0" aria-label="${esc(n)}"`:''}${mas}>${dentro}</g>`;
  const nom=(N,s)=>N&&N.get(s)||'',pie=(t,x,y,w)=>t?`<text class="pz-no" x="${r1(x)}" y="${r1(y)}" font-size="${r1(Math.min(17,w/(t.length*.56)))}" text-anchor="middle">${esc(t)}</text>`:'';
  // una losa con su símbolo y, si se pide, su nombre debajo
  const ficha=(s,x,y,w,h,sem,cl,N)=>{const n=nom(N,s);return '<g>'+losa(x,y,w,h,sem,cl)+(s?glifo(s,x+w/2,y+h*(n?.42:.5),h*(n?.5:.56))+pie(n,x+w/2,y+h*.87,w*.86):'')+'</g>';};
  const flecha=(x,y,k,g)=>`<path class="pz-f" transform="translate(${r1(x)} ${r1(y)}) rotate(${g}) scale(${k})" d="M-14 8L0 -8L14 8"/>`;

  /* ---------- la imagen de la app cuando el máster no pone ninguna: un sello con sus runas ---------- */
  function sello(W,H,s){
    const z=azar(s+1),de=(L,n)=>{L=[...L];const r=[];while(r.length<n)r.push(L.splice(Math.floor(z()*L.length),1)[0]);return r;},D=de(P.paleta('simbolos'),5),U=de(P.paleta('runas'),12),x=W/2,y=H/2,R=Math.min(W,H)*.44,e=Math.min(W,H)*.2,tono=Math.floor(z()*360);
    const c=(r,w)=>`<circle cx="${x}" cy="${y}" r="${r1(r)}" stroke-width="${w}"/>`,dib=(t,a,b,h,g=0,w=5)=>`<path d="${P.trazo(t)}" stroke-width="${w}" transform="translate(${r1(a)} ${r1(b)}) rotate(${g}) scale(${r1(h)/100}) translate(-30 -50)"/>`;
    const puntas=rango(8).map(i=>{const a=i*Math.PI/4+z()*.2;return `M${x} ${y}L${r1(x+Math.cos(a)*Math.max(W,H))} ${r1(y+Math.sin(a)*Math.max(W,H))}`;}).join('');
    return `<rect width="${W}" height="${H}" fill="hsl(${tono} 32% 17%)"/>${rango(6).map(i=>`<circle cx="${r1(z()*W)}" cy="${r1(z()*H)}" r="${r1(H*(.2+z()*.25))}" fill="hsl(${(tono+i*24)%360} 46% ${24+i*3}%)" opacity=".5"/>`).join('')}
      <g fill="none" stroke="#e6c987" stroke-linecap="round" stroke-linejoin="round"><path d="${puntas}" stroke-width="2" opacity=".45"/><g fill="hsl(${tono} 36% 13%)">${c(R,7)}</g>${c(R*.8,3)}${c(R*.46,5)}
      ${U.map((t,i)=>dib(t,x+Math.sin(i*Math.PI/6)*R*.9,y-Math.cos(i*Math.PI/6)*R*.9,R*.14,i*30,8)).join('')}
      ${rango(6).map(i=>`<path d="M${r1(x+Math.sin(i*Math.PI/3)*R*.46)} ${r1(y-Math.cos(i*Math.PI/3)*R*.46)}L${r1(x+Math.sin(i*Math.PI/3+.52)*R*.8)} ${r1(y-Math.cos(i*Math.PI/3+.52)*R*.8)}L${r1(x+Math.sin(i*Math.PI/3+1.047)*R*.46)} ${r1(y-Math.cos(i*Math.PI/3+1.047)*R*.46)}" stroke-width="3"/>`).join('')}
      ${dib(D[4],x,y,R*.6,0,6)}${[[e*.6,e*.62],[W-e*.6,e*.62],[e*.6,H-e*.62],[W-e*.6,H-e*.62]].map(([a,b],i)=>dib(D[i],a,b,e*.8,0,6)).join('')}<rect x="6" y="6" width="${W-12}" height="${H-12}" stroke-width="5"/></g>`;
  }

  /* ---------- los tableros: [ancho, alto, dibujo] ---------- */
  const DIB={
    piezas(d,m,v){
      const H=600,W=Math.round(H*d.ar),cw=W/d.c,ch=H/d.f,id='pzi'+(++num),sin=d.img&&!v.src,n=d.c*d.f,hueco=v.ok?-1:3;
      const im=sin?`<rect width="${W}" height="${H}" fill="var(--pz-losa)"/>`:d.img?`<image href="${esc(v.src)}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`:sello(W,H,d.s);
      const hx=d.hueco>=0?d.o.indexOf(d.hueco):-1,vale=i=>hx<0||i%d.c===hx%d.c||Math.floor(i/d.c)===Math.floor(hx/d.c);   // la deslizante: solo se tocan las que están en línea con el hueco
      const L=rango(n).filter(i=>i!==hx).map(i=>{const p=d.o[i],x=(i%d.c+.5)*cw,y=(Math.floor(i/d.c)+.5)*ch,sel=d.sel===i&&!v.ok,w=cw-hueco,h=ch-hueco;
        return `<g data-mk="p${p}" ${pon(x,y,d.g[i]*90)}>`+zona(m&&!v.ok&&vale(i),'c'+i,`Hueco ${i+1}, pieza ${p+1}`+(sel?', elegida':''),'pz-p'+(sel?' sel':''),
          `<svg x="${r1(-w/2)}" y="${r1(-h/2)}" width="${r1(w)}" height="${r1(h)}" viewBox="${r1(p%d.c*cw+hueco/2)} ${r1(Math.floor(p/d.c)*ch+hueco/2)} ${r1(w)} ${r1(h)}"><use href="#${id}"/></svg>${sin?glifo(String(p+1),0,0,ch*.45):''}<rect class="mc" x="${r1(-w/2)}" y="${r1(-h/2)}" width="${r1(w)}" height="${r1(h)}"/>`)+'</g>';});
      if(d.sel>=0)L.push(L.splice(d.sel,1)[0]);   // la elegida, encima
      return [W+24,H+24,`<defs><g id="${id}">${im}</g></defs><g transform="translate(12 12)"><rect class="pz-marco" x="-8" y="-8" width="${W+16}" height="${H+16}"/>${L.join('')}</g>`];
    },
    serie(d,m,v,N){
      const w=104,h=136,g=14,n=d.L.length,W=Math.max(n*(w+g)-g,d.O.length*(w+22)-22),x0=(W-n*(w+g)+g)/2,o0=(W-d.O.length*(w+22)+22)/2;let k=0;
      const fila=d.L.map((s,i)=>{const x=x0+i*(w+g),falta=d.H.includes(i);if(!falta)return ficha(s,x,0,w,h,i+1,'',N);k++;
        const dib=(s?ficha(s,x,0,w,h,i+1,'pues'+(v.ok?' on':''),N):`<rect class="pz-h" x="${x+4}" y="4" width="${w-8}" height="${h-8}" rx="12"/><text class="pz-q" x="${x+w/2}" y="${h*.64}" font-size="58" text-anchor="middle">?</text>`);
        return s&&!v.ok?zona(m,'h'+i,`Hueco ${k}: ${P.nombre(s)}. Vaciar`,'pz-pu'+(d.mal?' mal':''),dib):dib;}).join('');
      const ops=v.ok?'':d.O.map((s,i)=>zona(m,'o'+i,P.nombre(s),'pz-o',ficha(s,o0+i*(w+22),h+58,w,h*.88,i+31,'',N))).join('');
      return [W+20,v.ok?h+24:h*1.88+82,`<g transform="translate(10 8)">${fila}${ops&&`<path class="pz-r" d="M${W*.2} ${h+30}H${W*.8}"/>`}${ops}</g>`];
    },
    orden(d,m,v,N){
      const n=d.L.length,c=n<=5?n:n<=10?Math.ceil(n/2):Math.ceil(n/3),w=138,h=158,g=18,W=c*(w+g)-g,f=Math.ceil(n/c),H=f*(h+g)-g;
      const L=d.L.map((s,i)=>{const fi=Math.floor(i/c),en=Math.min(c,n-fi*c),x=(W-en*(w+g)+g)/2+(i%c)*(w+g),y=fi*(h+g),k=d.on.indexOf(i);
        return zona(m&&!v.ok,'s'+i,P.nombre(s)+(k>=0?', '+(k+1)+'.ª':''),k>=0?'pu':'',ficha(s,x,y,w,h,i+1,k>=0?'on':'',N)+(k>=0?`<circle class="pz-c" cx="${x+w-20}" cy="${y+20}" r="17"/><text class="pz-cn" x="${x+w-20}" y="${y+27}" font-size="20" text-anchor="middle">${k+1}</text>`:''));}).join('');
      const p=rango(d.n).map(i=>`<circle class="pz-pu2${i<d.on.length?' on':''}" cx="${r1(W/2+(i-(d.n-1)/2)*34)}" cy="${H+34}" r="9"/>`).join('');
      return [W+20,H+60,`<g transform="translate(10 8)" class="${d.mal?'mal':''}">${L}${p}</g>`];
    },
    codigo(d,m,v,N){
      const n=d.V.length,w=124,h=150,g=16,W=n*(w+g)-g,H=h+(v.ok?16:210),T=d.T,tw=n*40+116,lado=d.ayuda?tw+46:0;
      const R=d.V.map((s,i)=>{const x=i*(w+g),y=v.ok?0:62,b=(z,yy,gr,t)=>zona(m,z+i,`Rueda ${i+1}: ${t}`,'pz-b',`<rect class="bo" x="${x+14}" y="${yy}" width="${w-28}" height="48" rx="10"/>`+flecha(x+w/2,yy+24,1,gr));
        return (v.ok?'':b('u',0,0,'símbolo siguiente'))+ficha(s,x,y,w,h,i+1,v.ok?'on':'',N)+(v.ok?'':b('d',y+h+14,180,'símbolo anterior'));}).join('');
      const pr=v.ok?'':zona(m,'ok','Probar la combinación','pz-b pz-prueba',`<rect class="bo" x="${W/2-104}" y="${h+142}" width="208" height="58" rx="12"/><text x="${W/2}" y="${h+180}" font-size="25" text-anchor="middle">Probar</text>`);
      const his=!d.ayuda?'':`<g transform="translate(${W+46} 0)"><text class="pz-ti" x="0" y="20" font-size="20">Intentos</text>${T.length?T.map((t,i)=>{const y=52+i*46,a=t[n],c=t[n+1];
        return `<g class="pz-t${i===T.length-1?' ult':''}">${t.slice(0,n).map((s,j)=>glifo(s,18+j*40,y,30)).join('')}<circle class="si" cx="${n*40+20}" cy="${y}" r="8"/><text x="${n*40+34}" y="${y+7}" font-size="20">${a}</text><circle class="ca2" cx="${n*40+72}" cy="${y}" r="7"/><text x="${n*40+86}" y="${y+7}" font-size="20">${c}</text></g>`;}).join('')
        :`<text class="pz-no" x="0" y="58" font-size="18">Aún ninguno</text>`}<g transform="translate(0 ${H-32})"><circle class="si" cx="8" cy="-6" r="7"/><text class="pz-no" x="22" y="0" font-size="16">en su sitio</text><circle class="ca2" cx="8" cy="18" r="6"/><text class="pz-no" x="22" y="24" font-size="16">en otro sitio</text></g></g>`;
      const alto=Math.max(H,d.ayuda?52+T.length*46+(v.ok?64:0):0);
      return [W+lado+20,alto+16,`<g transform="translate(10 8)"><g class="${d.mal?'mal':''}">${R}</g>${pr}${d.ayuda&&v.ok&&H<alto?his.replace(`translate(0 ${H-32})`,`translate(0 ${alto-32})`):his}</g>`];
    },
    anillos(d,m,v,N){
      const n=d.A.length,S=8,g=58,r0=64,R=r0+g*n,c=R+34,pt=(r,a)=>[r1(c+Math.sin(a)*r),r1(c-Math.cos(a)*r)],T=Math.PI*2;
      const media=(a,b,s)=>{const [x1,y1]=pt(a,0),[x2,y2]=pt(a,T/2),[x3,y3]=pt(b,T/2),[x4,y4]=pt(b,0);return `M${x1} ${y1}A${a} ${a} 0 0 ${s} ${x2} ${y2}L${x3} ${y3}A${b} ${b} 0 0 ${1-s} ${x4} ${y4}Z`;};
      const an=d.A.map((L,i)=>{const e=R-i*g,b=e-g,me=(e+b)/2;
        const dib=L.map((s,j)=>`<g transform="rotate(${j*45} 0 0) translate(0 ${-me})">${glifo(s,0,0,g*.7)}</g>`).join(''),ra=rango(S).map(j=>`<path class="pz-ra" d="M0 ${-b-3}V${-e+3}" transform="rotate(${j*45+22.5})"/>`).join('');
        const gira=(k,s,t)=>zona(m&&!v.ok,k+i,`Anillo ${i+1} desde fuera: girar ${t}`,'pz-gi',`<path class="pz-me" d="${media(e-1,b+1,s)}"/>`+(v.ok?'':(()=>{const a=s?.36:-.36,[x,y]=pt(me,a);return flecha(x,y,.5,s?110:-110);})()));
        return `<circle class="pz-an${i%2?' par':''}" cx="${c}" cy="${c}" r="${r1(e)}"/><g transform="translate(${c} ${c})"><g data-mk="a${i}" ${pon(0,0,d.g[i]*45)}>${ra}${dib}</g></g>${gira('l',0,'a la izquierda')}${gira('r',1,'a la derecha')}`;}).join('');
      const [ax,ay]=pt(R+6,-.27),[bx,by]=pt(R+6,.27),cu=`M${c-24} ${c-r0+6}L${ax} ${ay}A${R+6} ${R+6} 0 0 1 ${bx} ${by}L${c+24} ${c-r0+6}Z`,marca=`<path class="pz-ml" d="${cu}"/><path class="pz-mr" d="${cu}"/><path class="pz-mf" d="M${c-17} 2H${c+17}L${c} 28Z"/>`;
      const le=N?[...new Set(d.A.flat())]:[],col=le.length>12?2:1,por=Math.ceil(le.length/col),alto=c*2,paso=Math.min(62,(alto-20)/Math.max(1,por)),lw=le.length?col*190+20:0;
      const ley=le.map((s,i)=>{const x=alto+26+Math.floor(i/por)*190,y=(alto-por*paso)/2+(i%por+.5)*paso;return glifo(s,x+18,y,paso*.62)+`<text class="pz-no" x="${x+48}" y="${r1(y+6)}" font-size="19">${esc(nom(N,s))}</text>`;}).join('');
      return [alto+lw,alto,`${an}<circle class="pz-nu" cx="${c}" cy="${c}" r="${r0}"/>${glifo('*0',c,c,58)}${marca}${ley}`];
    },
    /* una puerta de tablones con sus cerrojos, que entran en el marco de la derecha, y las palancas debajo */
    palancas(d,m,v){
      const n=d.p.length,b=d.c.length,W=Math.max(620,n*104+40),pw=330,ph=b*62+40,px=(W-pw)/2-20,y0=ph+36;
      const cer=d.c.map((on,i)=>{const y=52+i*62;return `<rect class="pz-gui" x="${px+pw-118}" y="${y-17}" width="76" height="34" rx="5"/><g data-mk="c${i}" ${pon(px+pw-(on?88:34),y)}><rect class="pz-cer${on?' on':''}" x="-60" y="-10" width="120" height="20" rx="5"/><circle class="pz-cer${on?' on':''}" cx="-34" cy="0" r="15"/></g>`;}).join('');
      const pal=d.p.map((on,i)=>{const x=W/2+(i-(n-1)/2)*104;return zona(m,'p'+i,`Palanca ${i+1}: ${on?'abajo':'arriba'}`,'pz-b',`<rect class="bo" x="${x-44}" y="${y0}" width="88" height="142" rx="10"/><rect class="pz-ran" x="${x-7}" y="${y0+20}" width="14" height="84" rx="7"/><g data-mk="p${i}" ${pon(x,y0+(on?98:28))}><rect class="pz-man" x="-30" y="-13" width="60" height="26" rx="13"/></g><text class="pz-no" x="${x}" y="${y0+134}" font-size="18" text-anchor="middle">${i+1}</text>`);}).join('');
      return [W+20,y0+156,`<g transform="translate(10 8)"><rect class="pz-mad2" x="${px+pw}" y="0" width="58" height="${ph}"/><rect class="pz-mad" x="${px}" y="0" width="${pw}" height="${ph}"/><path class="pz-tab" d="${rango(4).map(i=>`M${px+pw*(i+1)/5} 3V${ph-3}`).join('')}"/><path class="pz-her" d="M${px} 34H${px+118}M${px} ${ph-34}H${px+118}"/>${cer}${d.c.map((on,i)=>`<circle class="pz-pu2${on?' on':''}" cx="${px+pw+29}" cy="${52+i*62}" r="9"/>`).join('')}${pal}</g>`];
    },
    /* la cerradura por dentro: los pernos, cada uno en su cámara, y el pestillo a la derecha */
    ganzua(d,m,v){
      const w=88,W=d.n*w+48,H=300,li=150;
      const per=rango(d.n).map(i=>{const x=24+i*w+w/2,on=d.on.includes(i);return zona(m,'s'+i,`Perno ${i+1}${on?', en su sitio':''}`,on?'pu':'',`<rect class="pz-cam" x="${x-25}" y="20" width="50" height="236" rx="6"/><path class="pz-mue" d="M${x-14} 24${rango(on?6:8).map(k=>`l${k%2?-28:28} ${on?5:10}`).join('')}"/><g data-mk="s${i}" ${pon(x,on?li-52:li)}><path class="pz-per${on?' on':''}" d="M-20 -46H20V28L0 50L-20 28Z"/></g><text class="pz-no" x="${x}" y="286" font-size="19" text-anchor="middle">${i+1}</text>`);}).join('');
      return [W+150,H+16,`<g transform="translate(10 8)" class="${d.mal?'mal':''}"><g data-mk="pes" ${pon(v.ok?W-90:W-10,H/2)}><rect class="pz-cer${v.ok?' on':''}" x="0" y="-34" width="110" height="68" rx="6"/></g><g class="pz-l"><rect class="ca" width="${W}" height="${H}" rx="16"/><rect class="fr" x="8" y="8" width="${W-16}" height="${H-16}" rx="11"/></g><path class="pz-lin" d="M14 ${li+2}H${W-14}"/>${per}</g>`];
    },
    canal(d,m,v){
      const w=104,W=d.c*w,H=d.f*w,x0=74,bra=(mk,cl)=>`<path class="${cl}" d="${[[1,'V-53'],[2,'H53'],[4,'V53'],[8,'H-53']].filter(([b])=>mk&b).map(([,p])=>'M0 0'+p).join('')}"/>`;
      const L=d.M.map((mk,i)=>{const x=x0+(i%d.c+.5)*w,y=(Math.floor(i/d.c)+.5)*w;return zona(m,'c'+i,`Fila ${Math.floor(i/d.c)+1}, canal ${i%d.c+1}${d.w[i]?', con agua':''}: girar`,'',losa(x-w/2+3,y-w/2+3,w-6,w-6,i+1)+`<g data-mk="t${i}" ${pon(x,y,d.g[i]*90)}>${bra(mk,'pz-cau')}${d.w[i]?bra(mk,'pz-agu')+'<circle class="pz-agc" r="13"/>':''}</g>`);}).join('');
      const ye=(d.en+.5)*w,ys=(d.sa+.5)*w;
      return [W+x0*2+20,H+20,`<g transform="translate(10 8)"><path class="pz-cau" d="M4 ${ye}H${x0}M${x0+W} ${ys}H${x0*2+W-4}"/><path class="pz-agu" d="M4 ${ye}H${x0}${v.ok?`M${x0+W} ${ys}H${x0*2+W-4}`:''}"/>${L}<path class="pz-mf" d="M14 ${ye-34}l24 12l-24 12zM${x0+W+30} ${ys-34}l24 12l-24 12z"/></g>`];
    },
    balanza(d,m,v){
      const W=720,cx=W/2,br=210,g=d.k*4,ra=g*Math.PI/180,dy=Math.sin(ra)*br,dx=Math.cos(ra)*br,n=d.n,pw=Math.min(92,(W-10)/n-8),en=d.on.map((o,i)=>o?i:-1).filter(i=>i>=0),y0=352;
      const pla=(x,y,cl)=>`<path class="pz-cue" d="M${x} ${y}l-74 118M${x} ${y}l74 118"/><path class="pz-pla ${cl}" d="M${x-96} ${y+118}H${x+96}Q${x+70} ${y+158} ${x} ${y+158}T${x-96} ${y+118}Z"/>`;
      const lx=cx-dx,ly=86-dy,rx=cx+dx,ry=86+dy,txt=(x,y,t,f)=>`<text x="${r1(x)}" y="${r1(y)}" font-size="${f}" text-anchor="middle" class="pz-pes">${t}</text>`;
      // las piedras: las puestas, amontonadas en su platillo (el derecho); las demás, en su sitio
      const pie=rango(n).map(i=>{const k=en.indexOf(i),s=k>=0,x=s?rx+((k%4)-(Math.min(4,en.length-Math.floor(k/4)*4)-1)/2)*44:cx+(i-(n-1)/2)*(pw+8),y=s?ry+98-Math.floor(k/4)*40:y0+44,e=s?.5:pw/92;
        return zona(m,'c'+i,`Piedra ${i+1}${d.pes?', pesa '+d.pes[i]:''}: ${s?'en la balanza, quitar':'poner en la balanza'}`,s?'pu':'',`<g data-mk="b${i}" ${pon(x,y)}><g transform="scale(${e})"><path class="pz-pie${s?' on':''}" d="M-40 30Q-48 -8 -26 -28Q0 -44 28 -27Q48 -6 40 30Q0 42 -40 30Z"/>${d.pes?txt(0,14,d.pes[i],s?44:36):''}</g></g>`);}).join('');
      return [W+20,y0+112,`<g transform="translate(10 8)"><path class="pz-pil" d="M${cx-10} 86H${cx+10}L${cx+18} 300H${cx+80}V322H${cx-80}V300H${cx-18}Z"/><path class="pz-bra" d="M${r1(lx)} ${r1(ly)}L${r1(rx)} ${r1(ry)}"/><circle class="pz-pu2${d.k?'':' on'}" cx="${cx}" cy="86" r="16"/>${pla(r1(lx),r1(ly),'')}${pla(r1(rx),r1(ry),'')}<path class="pz-pie fijo" transform="translate(${r1(lx)} ${r1(ly+82)}) scale(1.35 1.1)" d="M-40 30L-30 -28H30L40 30Z"/>${d.obj?txt(lx,ly+100,d.obj,40):glifo('*9',lx,ly+82,46)}<path class="pz-r" d="M20 ${y0-14}H${W-20}"/>${pie}</g>`];
    },
    parejas(d,m,v,N){
      const n=d.L.length,c=n<=8?4:n<=12?4:n<=16?6:6,f=Math.ceil(n/c),w=112,h=126,g=14,W=c*(w+g)-g;
      return [W+20,f*(h+g)+10,`<g transform="translate(10 8)" class="${d.mal?'pz-tra':''}">${d.L.map((s,i)=>{const fi=Math.floor(i/c),en=Math.min(c,n-fi*c),x=(W-en*(w+g)+g)/2+i%c*(w+g),y=fi*(h+g),ya=d.ya[i];
        return zona(m&&!ya,'c'+i,`Losa ${i+1}: ${s?P.nombre(s):'tapada'}`,!ya&&s&&d.mal?'mal':'',`<g data-vu="${i}|${esc(s)}">${s?ficha(s,x,y,w,h,i+1,ya?'on':'pues',N):losa(x,y,w,h,i+1,'off')+`<path class="pz-dor" d="M${x+w/2} ${y+h*.24}L${x+w*.74} ${y+h/2}L${x+w/2} ${y+h*.76}L${x+w*.26} ${y+h/2}Z"/>`}</g>`);}).join('')}</g>`];
    },
    desliza(d,m,v){
      const n=d.c*d.f,ok=v.ok,r=DIB.piezas({...d,g:Array(n).fill(0),sel:-1,hueco:ok?-1:n-1},m,v);return r;
    },
    luces(d,m,v){
      const w=118,g=12,W=d.n*(w+g)-g;
      return [W+20,W+24,`<g transform="translate(10 8)">${d.on.map((o,i)=>{const x=i%d.n*(w+g),y=Math.floor(i/d.n)*(w+g);
        return zona(m&&!v.ok,'c'+i,`Fila ${Math.floor(i/d.n)+1}, losa ${i%d.n+1}: ${o?'encendida':'apagada'}`,'',losa(x,y,w,w,i+1,o?'on':'off')+glifo(d.S,x+w/2,y+w/2,w*.58)+(o?`<circle class="pz-br" cx="${x+w/2}" cy="${y+w/2}" r="${w*.4}"/>`:''));}).join('')}</g>`];
    },
  };

  /* ---------- lo que se abre al resolverlo (Puzles.ABRE): la hoja (.pz-ho) queda abierta; puzle.css la anima desde cerrada ---------- */
  const luz=(id,a,b)=>`<radialGradient id="${id}" cx=".5" cy=".62" r=".75"><stop offset="0" stop-color="#fff3cf"/><stop offset=".4" stop-color="#f3c469"/><stop offset="1" stop-color="#5a3310"/></radialGradient>`;
  const ABRE={
    puerta:id=>{const hoja=(x,cl)=>`<g class="pz-ho ${cl}"><rect class="pz-mad" x="${x}" y="66" width="130" height="334"/><path class="pz-tab" d="M${x+43} 69V397M${x+87} 69V397"/><path class="pz-her" d="M${x} 120H${x+130}M${x} 340H${x+130}"/><circle class="pz-ani" cx="${cl==='iz'?x+112:x+18}" cy="232" r="13"/></g>`;
      return `<path class="pz-pi" d="M40 412V190Q40 20 200 20T360 190V412Z"/><clipPath id="${id}c"><path d="M70 400V190Q70 50 200 50T330 190V400Z"/></clipPath><g clip-path="url(#${id}c)"><rect x="70" y="40" width="260" height="362" fill="url(#${id})"/><path class="pz-esc" d="M130 400L165 300H235L270 400ZM165 300L180 250H220L235 300Z"/>${hoja(70,'iz')}${hoja(200,'de')}</g>`;},
    trampilla:id=>`<path class="pz-pi" d="M20 400L90 90H310L380 400Z"/><path class="pz-tab2" d="M66 196H334M44 294H356M146 90L120 400M254 90L280 400"/><path fill="#0b0806" d="M88 350L122 160H278L312 350Z"/><path fill="url(#${id})" opacity=".85" d="M100 350L130 172H270L300 350Z"/><path class="pz-esc" d="M112 330H288L282 300H118ZM122 288H278L272 258H128ZM132 248H268L262 222H138ZM142 214H258L254 192H146Z"/><g class="pz-ho ta"><path class="pz-mad" d="M88 350L122 160H278L312 350Z"/><path class="pz-tab" d="M144 350L160 160M200 350V160M256 350L240 160"/><path class="pz-her" d="M96 306H304M116 196H284"/><circle class="pz-ani" cx="200" cy="318" r="15"/></g>`,
    reja:id=>`<path class="pz-pi" d="M40 412V190Q40 20 200 20T360 190V412Z"/><clipPath id="${id}c"><path d="M70 400V190Q70 50 200 50T330 190V400Z"/></clipPath><g clip-path="url(#${id}c)"><rect x="70" y="40" width="260" height="362" fill="url(#${id})"/><path class="pz-esc" d="M130 400L165 300H235L270 400ZM165 300L180 250H220L235 300Z"/><g class="pz-ho re"><path class="pz-rej" d="M96 20V384M148 20V384M200 20V384M252 20V384M304 20V384M70 110H330M70 200H330M70 290H330"/><path class="pz-pun" d="${[96,148,200,252,304].map(x=>`M${x-11} 376H${x+11}L${x} 402Z`).join('')}"/></g></g>`,
    cofre:id=>`<g class="pz-bri"><radialGradient id="${id}b"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#f3b545" stop-opacity="0"/></radialGradient><ellipse cx="200" cy="196" rx="230" ry="170" fill="url(#${id}b)"/></g><path class="pz-oro" d="M84 246Q120 196 160 222Q200 176 240 218Q286 194 316 246Z"/><rect class="pz-mad" x="60" y="240" width="280" height="150" rx="8"/><path class="pz-tab" d="M60 290H340M60 340H340"/><path class="pz-her" d="M96 240V390M304 240V390"/><rect class="pz-ani2" x="176" y="228" width="48" height="60" rx="6"/><circle cx="200" cy="254" r="7" fill="#1a120a"/><path d="M200 254V274" stroke="#1a120a" stroke-width="6"/><g class="pz-ho co"><path class="pz-mad" d="M60 240V206Q60 130 140 130H260Q340 130 340 206V240Z"/><path class="pz-tab" d="M60 206H340"/><path class="pz-her" d="M96 240V160M304 240V160"/></g>`,
  };
  /* los intentos que quedan: con sus velas si son pocas, y siempre con su número */
  function intentos([q,max,fallos]){
    const t=q===0?(fallos?'Sin más intentos':'Sin más toques'):(q===1?'Queda 1 ':'Quedan '+q+' ')+(fallos?'intento':'toque')+(q===1?'':'s');
    return `<p class="pz-in${q===0?' cero':q===1?' uno':''}">${max<=8?`<svg viewBox="0 0 ${max*22} 34" aria-hidden="true">${rango(max).map(i=>`<g class="pz-ve${i<q?' on':''}" transform="translate(${i*22+11} 0)"><rect x="-5" y="15" width="10" height="17" rx="2"/>${i<q?'<path d="M0 1Q6 8 3 12Q0 15 -3 12Q-6 8 0 1Z"/>':''}</g>`).join('')}</svg>`:''}<span>${t}</span></p>`;
  }

  function pinta(v,{manda=false}={}){
    const e=document.createElement('div'),d=v.d||{},N=Array.isArray(d.N)?new Map(d.N):null,fin=v.ok||!!d.K,[w,h,s]=DIB[v.k](d,manda&&!fin,v,N),ab=v.ok&&ABRE[d.P],id='pza'+(++num);
    e.className='pz pz-'+(/^[a-z]+$/.test(v.tema)?v.tema:'piedra')+' pz-t-'+v.k+(v.ok?' ok':'')+(d.K?' ko':'')+(ab?' abre':'')+(manda&&!fin?' manda':'')+(v.fondo===false?' libre':'');
    e.innerHTML=(v.n||v.t?`<div class="pz-cab">${v.n?`<h2>${esc(v.n)}</h2>`:''}${v.t?`<p>${esc(v.t)}</p>`:''}</div>`:'')+(d.I&&!v.ok?intentos(d.I):'')
      +`<div class="pz-m"><svg class="pz-d" viewBox="0 0 ${r1(w)} ${r1(h)}" ${manda?'role="group"':'role="img"'} aria-label="${esc(v.n||'Puzle')}">${s}</svg>${ab?`<svg class="pz-ab" viewBox="0 0 400 420" aria-hidden="true"><defs>${luz(id)}</defs>${ab(id)}</svg>`:''}</div>`+(fin?`<p class="pz-fin" role="status">${esc(v.fin||(v.ok?'¡Resuelto!':'Se acabaron los intentos.'))}</p>`:'');
    e._v=v;return e;
  }
  /* de «translate(…) rotate(…)» a [x, y, giro] */
  const donde=e=>(e.style.transform.match(/-?[\d.]+(?=px|deg)/g)||[0,0,0]).map(Number);
  function anima(nuevo,viejo){
    const a=nuevo._v,b=viejo&&viejo._v;if(!b||b.k!==a.k||quieto())return;
    const antes=new Map([...viejo.querySelectorAll('[data-mk]')].map(e=>[e.dataset.mk,donde(e)]));
    for(const e of nuevo.querySelectorAll('[data-mk]')){
      const o=antes.get(e.dataset.mk);if(!o)continue;const [x,y,g]=donde(e),giro=((g-o[2])%360+540)%360-180;   // por el camino corto
      if(x===o[0]&&y===o[1]&&!giro)continue;
      e.parentNode.append(e);
      e.animate([{transform:`translate(${o[0]}px,${o[1]}px) rotate(${g-giro}deg)`},{transform:`translate(${x}px,${y}px) rotate(${g}deg)`}],{duration:380,easing:'cubic-bezier(.3,.9,.3,1)'});
    }
    if(a.d.mal&&JSON.stringify(a.d)!==JSON.stringify(b.d))nuevo.classList.add('tiembla');
    // las losas que se vuelven
    const cara=new Map([...viejo.querySelectorAll('[data-vu]')].map(e=>e.dataset.vu.split('|')));
    for(const e of nuevo.querySelectorAll('[data-vu]')){const [i,s]=e.dataset.vu.split('|');if(cara.has(i)&&cara.get(i)!==s)e.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:240,easing:'ease-out'});}
    if(a.ok&&!b.ok)nuevo.classList.add('gana');
    if(a.d.K&&!b.d.K)nuevo.classList.add('pierde');
  }
  function engancha(caja,fn){
    const va=e=>{const z=e.target.closest&&e.target.closest('[data-z]');if(z)fn(z.dataset.z,z.closest('.pz'),e);return z;};
    caja.addEventListener('click',va);
    caja.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-z]')){e.preventDefault();e.stopPropagation();if(!e.repeat)va(e);}});
  }
  /* el foco, a la misma zona del tablero nuevo. Hay que preguntarlo antes de quitar el viejo */
  const foco=viejo=>{const a=document.activeElement,z=a&&viejo&&viejo.contains(a)&&a.dataset&&a.dataset.z;return nuevo=>{if(!z)return;const e=nuevo.querySelector(`[data-z="${z}"]`);if(e)e.focus({preventScroll:true});};};
  return {pinta,anima,engancha,foco};
})();
