window.ObjetosMapa=(()=>{
/* Los objetos que se ponen encima de un mapa (js/combate/plano-core.js los coloca; se eligen en la sección «Mapas») y su dibujo en los tres temas de mapa. Puro: no toca el DOM ni el `state`.
   - tinta (tema Clásico): a pluma, como los mapas de los manuales antiguos: el trazo tiembla un poco, lo oscuro va rayado y el relleno es papel. Es el de siempre si el plano no dice otra cosa
   - color (tema Moderno): las mismas figuras, limpias y con relleno plano
   - pintado (tema Pintado): con volumen, veta y sombra, ya hechos en js/combate/objetos-pintado-core.js, que se carga antes (lo genera tools/objetos-pintados.mjs). Sin él, salen los de color
   LISTA: {id, n, g, d, t?, s?, oc?, luz?, plano?}
     n, el nombre · g, su grupo (GRUPOS) · t, las casillas de lado con que nace (1) · s, [ancho, alto] de lo que tapa si es macizo (corta la vista y el paso) · oc, nace solo para el máster
     luz, la fuente que alumbra con su fuego (Plano.FUENTES)
     plano:true, está en el suelo y no hace sombra
     d: capas [clase, ...figuras] en un cuadro de 1×1 con el centro en (0, 0), de abajo arriba. Una figura es {p: [[x, y]…], c: cerrada}. Clases: f madera · p piedra · m metal · b tela o papel ·
        v planta · a agua · o fuego · r aviso · g oscuro (rayado) · k tinta maciza · l línea sin relleno
   Los mismos `id` están en el encargo para una IA de imágenes (iconos-para-ia.md, «Objetos de los mapas»): al añadir uno, añádelo allí y vuelve a pasar tools/objetos-pintados.mjs. */
const T=Math.PI*2,r3=v=>Math.round(v*1000)/1000;
/* ---------- las figuras ---------- */
const pares=a=>{const r=[];for(let i=0;i<a.length;i+=2)r.push([a[i],a[i+1]]);return r;};
const P=(...a)=>({p:pares(a),c:true}),L=(...a)=>({p:pares(a),c:false});
const Q=(w,h,x=0,y=0)=>P(x-w/2,y-h/2,x+w/2,y-h/2,x+w/2,y+h/2,x-w/2,y+h/2);
const arco=(r,a0,a1,x=0,y=0,ry=r)=>{const n=Math.max(4,Math.ceil(Math.abs(a1-a0)/T*32)),p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([x+r*Math.cos(a),y+ry*Math.sin(a)]);}return {p,c:false};};
const C=(r,x=0,y=0,ry=r)=>{const a=arco(r,0,T,x,y,ry);a.p.pop();return {p:a.p,c:true};};
// curva suave que pasa por los puntos (Catmull-Rom)
function curva(c,...a){
  const q=pares(a),n=q.length,p=[],en=i=>c?q[(i+n)%n]:q[Math.max(0,Math.min(n-1,i))];
  for(let i=0;i<(c?n:n-1);i++)for(let k=0;k<6;k++){const t=k/6,[A,B,D,F]=[en(i-1),en(i),en(i+1),en(i+2)];
    p.push([0,1].map(j=>.5*(2*B[j]+(D[j]-A[j])*t+(2*A[j]-5*B[j]+4*D[j]-F[j])*t*t+(3*B[j]-A[j]-3*D[j]+F[j])*t*t*t)));}
  if(!c)p.push(q[n-1]);return {p,c};
}
const mancha=(...a)=>curva(true,...a),onda=(...a)=>curva(false,...a);
// n radios de r0 a r1
const radios=(n,r0,r1,x=0,y=0,g=0)=>Array.from({length:n},(_,i)=>{const a=g+T*i/n,c=Math.cos(a),s=Math.sin(a);return L(x+r0*c,y+r0*s,x+r1*c,y+r1*s);});
const estrella=(n,R,r,x=0,y=0)=>({p:Array.from({length:n*2},(_,i)=>{const a=-T/4+T*i/(n*2),q=i%2?r:R;return [x+q*Math.cos(a),y+q*Math.sin(a)];}),c:true});
const azar=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^h>>>15,h|1);h^=h+Math.imul(h^h>>>7,h|61);return ((h^h>>>14)>>>0)/4294967296;};};
// piedrecitas o motas: n manchas de lado r entre dos radios
const motas=(s,n,r0,r1,r=.02)=>{const z=azar(s);return Array.from({length:n},()=>{const a=z()*T,d=r0+(r1-r0)*Math.sqrt(z()),q=r*(.5+z());return {p:[0,1,2,3,4].map(i=>[d*Math.cos(a)+q*Math.cos(T*i/5+z()*.7),d*Math.sin(a)+q*Math.sin(T*i/5+z()*.7)]),c:true};});};
const llama=(x=0,y=0,k=1)=>({...mancha(x,y-.2*k,x+.1*k,y-.03*k,x+.1*k,y+.1*k,x,y+.16*k,x-.1*k,y+.1*k,x-.09*k,y-.04*k),ll:[x,y,k]});   // ll: dónde arde, para animarla (js/combate/mapa-vivo-core.js)
const tonel=(x,y,r)=>[['f',C(r,x,y)],['l',C(r*.72,x,y),L(x-r*.6,y,x+r*.6,y),L(x-r*.5,y-r*.34,x+r*.5,y-r*.34),L(x-r*.5,y+r*.34,x+r*.5,y+r*.34)]];
const PI=Math.PI;
/* ---------- los objetos ---------- */
const GRUPOS=['Muebles','Construcción','Suelo y desniveles','Trampas y armas','Magia y culto','Exterior','Señales'];
const G=(g,L)=>L.map(([id,n,d,o])=>({id,n,g,d,...o}));
const LISTA=[
  ...G('Muebles',[
    ['mesa','Mesa',[['f',Q(.86,.56)],['l',L(-.43,-.09,.43,-.09),L(-.43,.09,.43,.09)]]],
    ['mesar','Mesa redonda',[['f',C(.4)],['l',C(.31),L(-.29,-.1,.29,-.1),L(-.29,.1,.29,.1)]]],
    ['silla','Silla',[['f',Q(.42,.42,0,.04)],['g',Q(.46,.1,0,-.2)]]],
    ['cama','Cama',[['f',Q(.6,.94)],['b',Q(.52,.62,0,.13),mancha(-.2,-.38,0,-.4,.2,-.38,.21,-.25,0,-.23,-.21,-.25)],['l',L(-.26,-.06,.26,-.06),onda(-.12,.02,-.09,.2,-.13,.42),onda(.1,.05,.13,.24,.09,.42)]]],
    ['litera','Litera',[['f',Q(.66,.98)],['b',Q(.52,.8,0,.03),mancha(-.19,-.3,0,-.32,.19,-.3,.2,-.18,0,-.16,-.2,-.18)],['l',L(-.26,-.02,.26,-.02),onda(-.1,.06,-.07,.2,-.11,.4)],['g',Q(.1,.1,-.3,-.45),Q(.1,.1,.3,-.45),Q(.1,.1,-.3,.45),Q(.1,.1,.3,.45)],['l',L(.33,.1,.46,.1),L(.33,.2,.46,.2),L(.33,.3,.46,.3),L(.46,.04,.46,.36)]]],
    ['cofre','Cofre',[['f',Q(.74,.5)],['l',L(-.37,-.06,.37,-.06),L(-.24,-.25,-.24,.25),L(.24,-.25,.24,.25)],['k',Q(.11,.14,0,-.02)]]],
    ['barril','Barril',tonel(0,0,.34)],
    ['barriles','Barriles',[...tonel(-.22,-.2,.21),...tonel(.23,-.14,.21),...tonel(-.02,.24,.21)]],
    ['caja','Caja',[['f',Q(.64,.64)],['l',Q(.48,.48),L(-.24,-.24,.24,.24),L(-.2,-.24,.24,.2),L(-.24,-.2,.2,.24)]]],
    ['estanteria','Estantería',[['f',Q(.96,.34)],['b',...[-.4,-.33,-.25,-.06,.02,.09,.3,.38].map((x,i)=>Q(.055,.18+i%3*.03,x,.02))],['l',L(-.16,-.17,-.16,.17),L(.2,-.17,.2,.17),L(-.48,-.12,.48,-.12)]],{s:[.96,.34]}],
    ['trono','Trono',[['p',Q(.8,.8)],['f',Q(.5,.46,0,.06)],['g',Q(.6,.13,0,-.23),Q(.1,.4,-.28,.05),Q(.1,.4,.28,.05)],['l',estrella(4,.13,.05,0,.06)]]],
    ['tapiz','Tapiz o cortina',[['l',onda(-.5,0,-.4,-.08,-.3,0,-.2,.08,-.1,0,0,-.08,.1,0,.2,.08,.3,0,.4,-.08,.5,0),L(-.5,-.13,.5,-.13)],['k',C(.03,-.42,-.13),C(.03,0,-.13),C(.03,.42,-.13)]]],
    ['hogar','Hogar o chimenea',[['p',P(-.46,-.26,.46,-.26,.46,.24,.28,.24,.28,-.08,-.28,-.08,-.28,.24,-.46,.24)],['l',L(-.46,-.05,-.28,-.05),L(.46,-.05,.28,-.05),L(-.2,-.26,-.2,-.08),L(.02,-.26,.02,-.08),L(.24,-.26,.24,-.08)],['g',Q(.56,.12,0,-.02)],['o',llama(-.08,.12,.6),llama(.09,.13,.5)]],{luz:'hoguera'}],
    ['antorcha','Antorcha de pared',[['m',Q(.26,.09,0,-.45)],['f',P(-.055,-.42,.055,-.42,.04,-.02,-.04,-.02)],['g',P(-.1,-.1,.1,-.1,.07,.06,-.07,.06)],['o',llama(0,-.04,.85)]],{luz:'antorcha'}],
    ['estufa','Estufa',[['m',Q(.62,.54,0,.08)],['l',C(.12,-.14,.08),C(.12,.14,.08),C(.05,-.14,.08),C(.05,.14,.08)],['g',C(.1,0,-.28)]]],
    ['forja','Forja',[['p',curva(true,-.46,.3,-.42,-.12,-.22,-.38,0,-.44,.22,-.38,.42,-.12,.46,.3,.2,.36,-.2,.36)],['l',L(-.42,-.1,-.24,-.02),L(-.21,-.37,-.13,-.2),L(.21,-.37,.13,-.2),L(.42,-.1,.24,-.02)],['g',C(.25,0,.04)],['o',llama(0,.05,.95)],['k',...motas('forja',14,.05,.2,.014)]],{luz:'antorcha'}],
    ['yunque','Yunque',[['f',C(.36)],['l',C(.29)],['m',P(-.34,0,-.12,-.13,.26,-.13,.26,.13,-.12,.13)],['l',L(-.1,-.13,-.1,.13)],['k',C(.025,.18,0)]]],
    ['letrina','Letrina',[['f',Q(.74,.52)],['k',C(.14,0,.02)],['l',C(.19,0,.02),L(-.37,-.17,.37,-.17)]]]]),
  ...G('Construcción',[
    ['columna','Columna o pilar',[['p',C(.4)],['g',C(.31)]],{s:[.6,.6]}],
    ['estatua','Estatua',[['p',C(.42)],['l',C(.35)],['k',estrella(5,.29,.12)]],{s:[.6,.6]}],
    ['escalera','Escalera',[['p',Q(.8,1)],['l',...[-.38,-.26,-.14,-.02,.1,.22,.34].map((y,i)=>L(-.4+i*.045,y,.4-i*.045,y))]]],
    ['caracol','Escalera de caracol',[['p',C(.46)],['l',...radios(12,.12,.46)],['g',{p:[[0,0],...arco(.46,-T/4,-T/12).p],c:true}],['k',C(.09)]]],
    ['escalones','Escalones toscos',[['p',curva(true,-.46,-.22,-.2,-.36,.14,-.33,.46,-.14,.4,.26,.1,.2,-.16,.18,-.42,.32)],['l',onda(-.3,-.31,-.27,-.05,-.29,.24),onda(-.13,-.36,-.1,-.08,-.12,.18),onda(.04,-.35,.05,-.08,.03,.19),onda(.21,-.3,.21,-.05,.19,.21),onda(.35,-.21,.34,0,.31,.24)]]],
    ['escalerilla','Escalerilla de mano',[['l',L(-.15,-.46,-.15,.46),L(.15,-.46,.15,.46),L(-.1,-.46,-.1,.46),L(.1,-.46,.1,.46)],['f',...[-.36,-.18,0,.18,.36].map(y=>Q(.36,.06,0,y))]]],
    ['almena','Almena',[['p',Q(1,.24,0,.06)],['g',Q(.26,.2,-.36,-.12),Q(.26,.2,0,-.12),Q(.26,.2,.36,-.12)]]],
    ['aspillera','Aspillera o saetera',[['g',P(-.5,-.2,-.06,-.2,-.2,.2,-.5,.2),P(.5,-.2,.06,-.2,.2,.2,.5,.2)],['l',L(-.06,-.2,.06,-.2)]]],
    ['ventanab','Ventana con barrotes',[['g',Q(.14,.24,-.43,0),Q(.14,.24,.43,0)],['b',Q(.72,.16)],['k',C(.04,-.24,0),C(.04,-.08,0),C(.04,.08,0),C(.04,.24,0)]]],
    ['verja','Verja o rastrillo',[['l',L(-.5,0,.5,0)],['k',...[-.4,-.24,-.08,.08,.24,.4].map(x=>C(.055,x,0))]]],
    ['puertarota','Puerta destrozada',[['g',Q(.14,.26,-.43,0),Q(.14,.26,.43,0)],['f',P(-.34,-.07,-.04,-.13,-.12,-.02,-.02,.06,-.32,.08),P(.32,.02,.1,-.18,.2,-.2,.36,-.08),P(0,.2,.2,.14,.23,.21,.05,.28)],['k',...motas('puerta',12,.06,.34,.018)]]],
    ['barandilla','Barandilla',[['f',Q(1,.09)],['g',Q(.13,.17,-.43,0),Q(.13,.17,0,0),Q(.13,.17,.43,0)]]],
    ['empalizada','Empalizada',[['f',...[-.42,-.25,-.08,.09,.26,.42].map((x,i)=>C(.085+i%2*.01,x,i%2*.02-.01))],['k',...[-.42,-.25,-.08,.09,.26,.42].map((x,i)=>C(.02,x,i%2*.02-.01))]],{s:[1,.18]}],
    ['valla','Valla',[['l',onda(-.5,.02,-.25,-.03,0,.02,.25,-.03,.5,.02),onda(-.5,.07,-.25,.03,0,.07,.25,.03,.5,.07)],['f',C(.065,-.38,.03),C(.065,0,.04),C(.065,.38,.03)]]],
    ['cercado','Cercado',[['b',Q(.9,.9)],['l',Q(.78,.78),L(-.39,-.2,-.45,-.2),L(.39,.2,.45,.2)],['f',C(.07,-.42,-.42),C(.07,.42,-.42),C(.07,.42,.42),C(.07,-.42,.42),C(.05,0,-.42),C(.05,0,.42),C(.05,-.42,0),C(.05,.42,0)]],{t:2,plano:true}],
    ['escombros','Escombros',[['p',mancha(-.3,-.2,-.12,-.3,.02,-.16,-.1,-.02,-.28,-.05),mancha(.08,-.26,.26,-.28,.33,-.12,.18,-.05),mancha(-.38,.1,-.22,.06,-.14,.2,-.28,.32),mancha(-.04,.08,.16,.04,.24,.2,.1,.32,-.06,.26),mancha(.28,.05,.4,.08,.38,.2,.28,.18)],['l',L(-.12,-.3,-.14,-.14,-.1,-.02),L(.16,.04,.1,.18,.1,.32)],['k',...motas('escombros',34,.12,.47,.02)]]]]),
  ...G('Suelo y desniveles',[
    ['tarima','Tarima',[['p',Q(.96,.96)],['l',Q(.8,.8),L(-.48,-.48,-.4,-.4),L(.48,-.48,.4,-.4),L(-.48,.48,-.4,.4),L(.48,.48,.4,.4)]],{t:2}],
    ['rampa','Rampa',[['g',Q(.6,.98)],['b',Q(.42,.98)],['l',L(0,-.36,0,.3)],['k',P(0,.42,-.09,.22,.09,.22)]],{plano:true}],
    ['cornisa','Cornisa de acantilado',[['p',curva(true,-.5,-.2,-.25,-.28,0,-.2,.25,-.27,.5,-.18,.5,.2,.28,.14,.02,.27,-.24,.16,-.5,.24)],['l',onda(-.4,-.22,-.37,0,-.4,.18),onda(-.26,-.27,-.22,-.05,-.27,.14),onda(-.1,-.24,-.12,0,-.09,.2),onda(.06,-.21,.09,.02,.05,.24),onda(.2,-.26,.18,-.04,.23,.13),onda(.36,-.24,.38,-.03,.35,.13)]],{plano:true}],
    ['socavon','Socavón',[['p',mancha(-.38,-.12,-.2,-.38,.12,-.36,.36,-.16,.38,.14,.16,.37,-.16,.35,-.36,.16)],['l',L(-.3,-.24,-.13,-.1),L(.02,-.38,.02,-.17),L(.33,-.2,.14,-.08),L(.36,.12,.16,.07),L(.05,.37,.03,.17),L(-.3,.26,-.12,.11),L(-.38,0,-.16,.01)],['k',mancha(-.15,-.06,-.02,-.17,.14,-.08,.16,.07,.02,.17,-.13,.1),...motas('socavon',36,.41,.5,.014)]],{plano:true}],
    ['pozo','Pozo abierto',[['g',Q(.94,.94)],['k',Q(.66,.66)],['l',L(-.47,-.47,-.33,-.33),L(.47,-.47,.33,-.33),L(-.47,.47,-.33,.33),L(.47,.47,.33,.33)]],{plano:true}],
    ['fuente','Fuente o pozo de agua',[['p',C(.44)],['l',...radios(12,.31,.44)],['a',C(.31)],['l',arco(.2,-2.6,-1.2),arco(.14,.4,1.9)]]],
    ['estanque','Estanque',[['p',C(.47)],['a',C(.38)],['l',arco(.29,-2.8,-1.5),arco(.29,.3,1.5),arco(.18,-1,.4),arco(.18,2,3.4)]],{t:2,plano:true}],
    ['agua','Charco',[['a',mancha(-.44,.02,-.34,-.24,-.05,-.33,.25,-.27,.44,-.03,.37,.24,.08,.35,-.24,.32)],['l',onda(-.24,-.08,-.12,-.13,0,-.08,.12,-.13),onda(-.05,.12,.07,.07,.18,.12,.28,.07)]],{plano:true}],
    ['trampilla','Trampilla',[['f',Q(.7,.7)],['l',Q(.58,.58),L(-.1,-.29,-.1,.29),L(.1,-.29,.1,.29)],['k',C(.045,.2,0)]],{plano:true}],
    ['trampillas','Trampilla secreta',[['b',C(.36)],['l',onda(.12,-.13,0,-.2,-.12,-.12,0,0,.12,.12,0,.2,-.12,.13)]],{oc:true,plano:true}],
    ['agujero','Agujero en el techo',[['l',...Array.from({length:16},(_,i)=>arco(.45,T*i/16,T*(i+.55)/16)),L(-.1,-.1,.1,.1),L(.1,-.1,-.1,.1)]],{plano:true}],
    ['estalagmita','Estalagmita',[['p',mancha(-.3,-.05,-.17,-.3,.1,-.34,.3,-.13,.32,.14,.1,.33,-.2,.28)],['l',mancha(-.14,-.02,-.02,-.15,.13,-.07,.13,.1,-.02,.13),L(-.3,-.05,-.14,-.02),L(.1,-.34,.05,-.13),L(.32,.14,.13,.08),L(-.2,.28,-.07,.12)],['k',C(.03)]],{s:[.5,.5]}],
    ['estalactita','Estalactita',[['b',mancha(-.24,0,-.1,-.3,.14,-.28,.26,-.02,.1,.3,-.12,.27)],['l',L(-.14,.02,-.04,-.14),L(.02,.16,.13,0)],['k',C(.04)]],{plano:true}]]),
  ...G('Trampas y armas',[
    ['foso','Trampa de pozo tapada',[['b',Q(.86,.86)],['l',Q(.76,.76),L(-.38,-.38,.38,.38),L(.38,-.38,-.38,.38)]],{oc:true,plano:true}],
    ['trampa','Trampa',[['r',Q(.7,.7)],['l',Q(.58,.58)],['k',P(-.17,-.2,.17,-.2,.17,-.12,.045,-.12,.045,.21,-.045,.21,-.045,-.12,-.17,-.12)]],{oc:true,plano:true}],
    ['polimorfia','Trampa de polimorfar',[['r',Q(.7,.7)],['l',Q(.58,.58)],['k',P(-.12,-.21,.05,-.21,.14,-.14,.14,-.04,.05,.03,-.04,.03,-.04,.21,-.12,.21)],['b',Q(.09,.09,.01,-.09)]],{oc:true,plano:true}],
    ['balista','Balista',[['f',Q(.12,.8,0,.04),P(-.2,.3,.2,.3,.16,.4,-.16,.4)],['l',onda(-.42,.02,-.3,-.17,0,-.24,.3,-.17,.42,.02),onda(-.4,.05,-.28,-.12,0,-.19,.28,-.12,.4,.05),L(-.42,.02,0,.22),L(.42,.02,0,.22)],['k',P(0,-.48,-.06,-.33,.06,-.33)]]],
    ['canon','Cañón',[['f',Q(.36,.4,0,.18)],['g',Q(.1,.26,-.25,.16),Q(.1,.26,.25,.16)],['m',P(-.09,-.44,.09,-.44,.13,.3,.07,.38,-.07,.38,-.13,.3)],['l',L(-.1,-.34,.1,-.34),L(-.12,.05,.12,.05)],['k',Q(.12,.04,0,-.43)]]]]),
  ...G('Magia y culto',[
    ['altar','Altar',[['p',Q(.92,.5)],['l',Q(.8,.38)],['k',C(.035,-.27,-.03),C(.035,.27,-.03)],['l',C(.08)]]],
    ['sarcofago','Sarcófago',[['p',P(-.23,-.46,.23,-.46,.29,-.24,.2,.46,-.2,.46,-.29,-.24)],['l',P(-.16,-.38,.16,-.38,.21,-.22,.13,.38,-.13,.38,-.21,-.22),C(.07,0,-.25),onda(-.13,.02,-.1,-.12,0,-.15,.1,-.12,.13,.02),L(-.08,-.02,-.05,.3,.05,.3,.08,-.02)]]],
    ['sepultura','Sepultura',[['b',mancha(-.24,-.2,0,-.28,.24,-.2,.27,.14,.2,.4,0,.45,-.2,.4,-.27,.14)],['p',{p:[[-.18,-.24],[-.18,-.38],...arco(.18,PI,T,0,-.38,.1).p,[.18,-.24]],c:true}],['l',L(-.12,0,-.04,.05),L(.06,-.06,.14,-.02),L(-.1,.2,0,.24),L(.05,.14,.14,.2),L(-.04,.36,.06,.33)]]],
    ['dolmen','Dolmen',[['g',mancha(-.44,-.18,-.3,-.26,-.2,-.1,-.24,.2,-.4,.22),mancha(.44,-.18,.3,-.26,.2,-.1,.24,.2,.4,.22)],['p',mancha(-.38,-.12,-.16,-.21,.16,-.19,.38,-.1,.37,.12,.1,.18,-.2,.17,-.37,.1)],['l',L(-.2,-.08,-.06,-.02,-.02,.1),L(.14,-.12,.2,0)]],{t:2,s:[.8,.36]}],
    ['brasero','Brasero',[['m',C(.28)],['l',L(-.2,-.2,-.36,-.36),L(.2,-.2,.36,-.36),L(-.2,.2,-.36,.36),L(.2,.2,.36,.36)],['g',C(.21)],['o',llama(0,.02,.95)]],{luz:'antorcha'}],
    ['vela','Vela',[['b',C(.13)],['o',llama(0,-.02,.5)],['l',...radios(8,.2,.3,0,0,.2)]],{luz:'vela'}],
    ['circulo','Círculo mágico',[['b',C(.47)],['l',C(.4),C(.27),...Array.from({length:12},(_,i)=>{const a=T*i/12,x=.335*Math.cos(a),y=.335*Math.sin(a);return i%3===0?C(.03,x,y):i%3===1?L(x-.03,y-.03,x+.03,y+.03,x+.03,y-.03):L(x,y-.04,x,y+.04,x+.03,y);}),estrella(4,.24,.08)]],{t:2,plano:true}],
    ['pentaculo','Pentáculo',[['b',C(.46)],['l',C(.4),{p:[0,2,4,1,3].map(i=>[.4*Math.cos(-T/4+T*i/5),.4*Math.sin(-T/4+T*i/5)]),c:true}]],{t:2,plano:true}],
    ['triangulo','Triángulo taumatúrgico',[['b',C(.46)],['l',{p:[0,1,2].map(i=>[.45*Math.cos(-T/4+T*i/3),.45*Math.sin(-T/4+T*i/3)]),c:true},C(.12,0,.02)]],{t:2,plano:true}]]),
  ...G('Exterior',[
    ['arbol','Árbol',[['v',mancha(-.14,-.45,.12,-.47,.27,-.34,.45,-.2,.43,.06,.46,.25,.26,.35,.1,.47,-.12,.42,-.32,.38,-.38,.18,-.47,0,-.38,-.22,-.28,-.36)],['l',onda(-.28,-.1,-.2,-.22,-.08,-.18),onda(.08,-.3,.2,-.26,.22,-.14),onda(.18,.08,.3,.1,.28,.22),onda(-.22,.3,-.13,.2,-.02,.27)],['k',C(.055)]],{s:[.36,.36],t:2}],
    ['hongos','Hongos',[['v',C(.25,-.17,-.14),C(.18,.24,-.22),C(.2,.16,.2),C(.12,-.22,.27)],['b',C(.05,-.23,-.2),C(.04,-.08,-.1),C(.03,-.2,-.03),C(.04,.22,-.26),C(.03,.3,-.17),C(.045,.12,.16),C(.03,.23,.24),C(.03,-.22,.26)],['k',...motas('hongos',7,.38,.48,.018)]]],
    ['noria','Noria o rueda de molino',[['f',C(.44)],['b',C(.3)],['l',...radios(12,.3,.44)],['f',...radios(4,0,.3).map(r=>{const [[x,y],[a,b]]=r.p,l=Math.hypot(a-x,b-y),u=-(b-y)/l*.035,v=(a-x)/l*.035;return P(x+u,y+v,a+u,b+v,a-u,b-v,x-u,y-v);})],['g',C(.09)],['k',C(.03)]],{s:[.8,.8],t:2}],
    ['arbusto','Arbusto',[['v',mancha(-.18,-.3,.04,-.36,.2,-.24,.36,-.12,.3,.1,.26,.26,.04,.3,-.18,.3,-.33,.14,-.34,-.1)],['l',onda(-.18,-.06,-.1,-.16,0,-.1),onda(.06,.06,.14,-.02,.22,.05),onda(-.12,.16,-.04,.09,.05,.16)]]],
    ['tocon','Tocón',[['f',mancha(-.24,-.12,-.08,-.27,.14,-.24,.27,-.06,.22,.17,.02,.27,-.19,.2)],['l',C(.15),C(.08),L(-.24,-.12,-.36,-.2),L(.22,.17,.34,.27),L(.02,.27,-.02,.38),L(.14,-.24,.22,-.34)],['k',C(.02)]]],
    ['roca','Roca',[['p',P(-.42,.1,-.26,-.3,.06,-.4,.38,-.18,.42,.2,.14,.4,-.24,.36)],['l',L(-.26,-.3,-.04,-.06,.38,-.18),L(-.04,-.06,.14,.4)],['g',P(-.04,-.06,.38,-.18,.42,.2,.14,.4)]],{s:[.64,.64]}],
    ['hoguera','Hoguera',[['p',...Array.from({length:9},(_,i)=>C(.075+i%2*.012,.35*Math.cos(T*i/9),.35*Math.sin(T*i/9)))],['f',P(-.23,-.16,-.17,-.22,.23,.16,.17,.22),P(.23,-.16,.17,-.22,-.23,.16,-.17,.22)],['o',llama(0,-.01,1)]],{luz:'hoguera'}],
    ['campamento','Campamento',[['f',P(-.45,-.3,-.3,-.45,-.24,-.39,-.39,-.24),P(.42,-.36,.46,-.28,.22,-.17,.18,-.25),P(-.12,.4,.24,.38,.24,.46,-.12,.48)],['p',...Array.from({length:7},(_,i)=>C(.045,.16*Math.cos(T*i/7),.03+.16*Math.sin(T*i/7)))],['o',llama(0,.03,.55)],['b',P(-.46,.02,-.3,.06,-.38,.4,-.46,.38),P(.32,.02,.47,-.02,.47,.32,.36,.34)]],{t:2,plano:true,luz:'hoguera'}],
    ['tienda','Tienda de campaña',[['b',P(-.4,-.34,.4,-.34,.46,.36,-.46,.36)],['g',P(0,-.34,.4,-.34,.46,.36,0,.36)],['l',L(0,-.42,0,.42),L(-.4,-.34,-.48,-.44),L(.4,-.34,.48,-.44),L(-.46,.36,-.5,.46),L(.46,.36,.5,.46)],['k',P(-.07,.36,0,.1,.07,.36)]],{t:2}],
    ['puesto','Puesto de mercado',[['b',Q(.92,.56,0,-.08)],['g',Q(.13,.56,-.33,-.08),Q(.13,.56,-.07,-.08),Q(.13,.56,.19,-.08),Q(.08,.56,.42,-.08)],['f',Q(.84,.16,0,.3)],['l',C(.04,-.28,.3),C(.04,-.17,.3),Q(.12,.08,.06,.3),C(.04,.28,.3)]],{t:2}],
    ['carreta','Carreta',[['f',Q(.46,.62,0,.12)],['l',L(-.12,-.19,-.12,.43),L(0,-.19,0,.43),L(.12,-.19,.12,.43),L(-.16,-.19,-.07,-.48),L(.16,-.19,.07,-.48),L(-.1,-.44,.1,-.44)],['g',Q(.09,.32,-.3,.14),Q(.09,.32,.3,.14)]],{t:2}],
    ['rail','Raíles',[['f',...[-.4,-.2,0,.2,.4].map(x=>Q(.08,.56,x,0))],['m',Q(1,.05,0,-.17),Q(1,.05,0,.17)]],{plano:true}],
    ['vagoneta','Vagoneta minera',[['f',...[-.4,.4].map(x=>Q(.08,.56,x,0))],['m',Q(1,.05,0,-.17),Q(1,.05,0,.17),Q(.62,.5)],['g',Q(.48,.36)],['p',...motas('vagon',9,0,.15,.06)]]]]),
  ...G('Señales',[
    ['marca','Marca',[['r',P(-.34,-.2,-.2,-.34,0,-.14,.2,-.34,.34,-.2,.14,0,.34,.2,.2,.34,0,.14,-.2,.34,-.34,.2,-.14,0)]],{plano:true}],
    ['letra','Letra o número',[],{plano:true}],['texto','Rótulo',[]]])];   // sin figuras: los escribe Plano (conTexto)
/* ---------- los estilos ---------- */
const ESTILOS=[{id:'tinta',n:'Clásico'},{id:'color',n:'Moderno'},{id:'pintado',n:'Pintado'}];
const camino=(p,c)=>p.map(([x,y],i)=>(i?'L':'M')+r3(x)+' '+r3(y)).join('')+(c?'z':'');
// el trazo a mano: la figura, partida en trocitos que se apartan un pelo de su sitio
function mano({p,c},z){
  const q=c?[...p,p[0]]:p,r=[];
  for(let i=0;i<q.length-1;i++){const [a,b]=[q[i],q[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.11));
    for(let k=0;k<n;k++)r.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  if(!c)r.push(q[q.length-1]);
  const X=p.map(q=>q[0]),Y=p.map(q=>q[1]),t=Math.min(.013,.05*Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y)));   // lo pequeño tiembla menos: si no, un punto sale dentado
  return {p:r.map(([x,y])=>[x+(z()-.5)*t,y+(z()-.5)*t]),c};
}
// el rayado en diagonal de una figura cerrada
function rayado({p},z,paso=.05){
  let a=Infinity,b=-Infinity;for(const [x,y] of p){a=Math.min(a,x+y);b=Math.max(b,x+y);}let d='';
  for(let s=a+paso*.6;s<b;s+=paso*(.85+z()*.3)){const X=[];
    p.forEach((q,i)=>{const w=p[(i+1)%p.length],m=q[0]+q[1]-s,n=w[0]+w[1]-s;if(m<0!==n<0){const t=m/(m-n);X.push(q[0]+(w[0]-q[0])*t);}});
    X.sort((u,v)=>u-v);for(let i=0;i+1<X.length;i+=2)d+=`M${r3(X[i])} ${r3(s-X[i])}L${r3(X[i+1])} ${r3(s-X[i+1])}`;}
  return d;
}
const HECHOS=new Map(),mapa=new Map(LISTA.map(e=>[e.id,e]));
/* ---------- los que añade el máster ----------
   Una imagen o un vídeo suyos: {id: 'u-…' (sale de su dirección), n, g, t, u: su dirección, v?: 1 si es un vídeo y su dirección no lo dice, z?, dx?, dy?}. La dirección (medioOk) es un enlace https o 'a:' y un
   archivo de la carpeta de ambientes de la app; direccion(u) la da lista para usar, o '' si aquí no se puede (la web no tiene esa carpeta). `t` es lo que ocupa, como en los demás; z, dx y dy solo cambian lo que se ve: cuántas veces ese
   hueco mide la imagen (1) y cuánto se aparta de su centro, en huecos (0). Se conocen por dos caminos: los de su catálogo (cuenta, js/mapas/objetos-propios.js), que mandan, y los que trae un
   mapa (registra, al sanear su plano). elemento(id) los da como a los demás, con propio:true y, si hay copia guardada, c: esa imagen. No tienen dibujo por capas: son una imagen (fuente) */
const ZOOM=4,ENLACE=/^https:\/\/[^\s"'<>\\]{4,480}$/,PROPIO=/^u-[a-z0-9]{1,16}$/,propios=new Map(),deMapas=new Map();
const LOCAL=/^a:(?!\.)(?!.*\.\.)[^\\/:*?"<>|\u0000-\u001f]{1,120}\.(?:mp4|webm|ogv|m4v|gif|webp|png|jpe?g|apng|avif)$/i,VIDEO=/\.(?:mp4|webm|ogv|m4v|mov)(?:[?#].*)?$/i;
const medioOk=u=>typeof u==='string'&&(ENLACE.test(u)||LOCAL.test(u)),direccion=u=>u.startsWith('a:')?window.__AppShell&&window.__AppShell.audios?'/__audios/'+encodeURIComponent(u.slice(2)):'':u;
const esVideo=o=>!!o&&!o.c&&(!!o.v||VIDEO.test(o.u||''));
const REPUESTO='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect x="8" y="14" width="80" height="68" rx="6" fill="#efe5ca" stroke="#22313d" stroke-width="5"/><circle cx="32" cy="37" r="8" fill="#22313d"/><path d="M14 74L42 48L56 62L68 50L82 66V76H14Z" fill="#22313d"/></svg>');
// lo que se enseña de un vídeo donde solo cabe un dibujo (la leyenda, el que se va a poner)
const CINE='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect x="8" y="18" width="80" height="60" rx="6" fill="#efe5ca" stroke="#22313d" stroke-width="5"/><path d="M39 34L62 48L39 62Z" fill="#22313d"/></svg>');
const idDe=u=>{let a=5381,b=52711;for(let i=0;i<u.length;i++){const c=u.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)^c;}return 'u-'+(a>>>0).toString(36)+(b>>>0).toString(36);};
function propioOk(o){
  if(!o||typeof o!=='object'||!PROPIO.test(o.id)||!medioOk(o.u))return null;const t=Number(o.t),en=(v,a,b,d)=>{v=Number(v??d);return Number.isFinite(v)?Math.round(Math.min(b,Math.max(a,v))*100)/100:d;},z=en(o.z,.25,ZOOM,1),dx=en(o.dx,-2,2,0),dy=en(o.dy,-2,2,0);
  return {id:o.id,n:String(o.n??'').replace(/[\u0000-\u001f\u007f<>&"]/g,' ').replace(/\s+/g,' ').trim().slice(0,40)||'Objeto',g:GRUPOS.includes(o.g)?o.g:GRUPOS[0],t:t>=.25&&t<=12?t:1,u:o.u,...(o.v?{v:1}:{}),...(z!==1?{z}:{}),...(dx?{dx}:{}),...(dy?{dy}:{}),...([1,2,3].includes(o.b)?{b:o.b}:{}),...(/^[a-z]{2,12}$/.test(o.lz)?{lz:o.lz}:{}),...(sonidoOk(o.so)?{so:sonidoOk(o.so)}:{})};
}
/* ---------- lo que hace un objeto, además de verse ----------
   El sonido: {s, v, r}. s, de dónde sale: uno de SONIDOS (los hace la app, js/combate/sonidos-mapa.js), un enlace https o 'a:' y el nombre de un archivo de la carpeta de sonidos del equipo;
   v, su volumen (5 a 100); r, a cuántas casillas se deja de oír. Uno del catálogo del máster guarda también con qué nace al ponerlo: b (qué corta: 0 nada, 1 el paso, 2 la vista, 3 las dos cosas),
   lz (la luz que da, Plano.FUENTES) y so (su sonido). Los que ya están en un mapa llevan lo suyo */
const SONIDOS=[{id:'fuego',n:'Fuego'},{id:'agua',n:'Agua que corre'},{id:'viento',n:'Viento'},{id:'goteo',n:'Goteo'},{id:'zumbido',n:'Zumbido mágico'}],ARCHIVO=/^a:[^\\/:*?"<>|\u0000-\u001f]{1,120}$/;
function sonidoOk(o){
  if(!o||typeof o!=='object'||typeof o.s!=='string'||!SONIDOS.some(x=>x.id===o.s)&&!ENLACE.test(o.s)&&!ARCHIVO.test(o.s))return null;
  const en=(v,a,b,d)=>{v=Math.round(Number(v??d));return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;};return {s:o.s,v:en(o.v,5,100,60),r:en(o.r,1,60,6)};
}
// lo que mide lo que tapa uno que corta el paso o la vista, en su cuadro de 1×1: lo de su dibujo; una imagen de internet, su hueco entero
const HUELLAS=new Map();
function huella(e){
  if(e.s)return e.s;if(e.propio||!e.d.length)return [.94,.94];let h=HUELLAS.get(e.id);
  if(!h){let w=0,a=0;for(const [,...F] of e.d)for(const f of F)for(const [x,y] of f.p){w=Math.max(w,Math.abs(x));a=Math.max(a,Math.abs(y));}HUELLAS.set(e.id,h=[r3(Math.max(.1,w*2)),r3(Math.max(.1,a*2))]);}
  return h;
}
const vivoP=(o,c)=>({...o,propio:true,d:[],...(c?{c}:{})}),COPIA=/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
function cuenta(L,copias={}){for(const [k,o] of propios)if(!deMapas.has(k))deMapas.set(k,o);propios.clear();   // el que se quita sigue valiendo para los mapas abiertos
  for(const o of L){const c=copias[o.id];propios.set(o.id,vivoP(o,typeof c==='string'&&COPIA.test(c)?c:''));}}
function registra(id,o){if(mapa.has(id))return;o=propioOk({...o,id});if(o)deMapas.set(id,vivoP(o));}
const elemento=k=>mapa.get(k)||propios.get(k)||deMapas.get(k)||null;
const fuente=x=>x.c||(esVideo(x)?CINE:direccion(x.u)||REPUESTO),atr=s=>s.replace(/&/g,'&amp;');
// la imagen de uno en SVG, sin deformarla: en su cuadro de 1×1, o más grande o pequeña si se ha ajustado. entera:true, siempre en el cuadro (el catálogo y la leyenda)
const imagen=(e,entera)=>{const z=entera?1:e.z||1,x=entera?0:e.dx||0,y=entera?0:e.dy||0;return `<image class="pl-img" data-k="${e.id}" href="${atr(fuente(e))}" x="${r3(x-z/2)}" y="${r3(y-z/2)}" width="${z}" height="${z}"/>`;};
/* el dibujo de un objeto en SVG, en su cuadro de 1×1: siempre el mismo para el mismo objeto y estilo. El color y el grosor los pone CSS. capas: '-o,l', sin esas clases; '+so', solo esas ('so', la
   sombra). Lo que queda no cambia de sitio: el dibujo se puede partir y mover por partes */
function dibujo(id,est='tinta',capas=''){
  const k=est+id+capas;if(HECHOS.has(k))return HECHOS.get(k);const e=elemento(id);if(!e)return '';
  const C=new Set(capas.slice(1).split(',')),si=c=>!capas||C.has(c)===(capas[0]==='+'),z=azar(id),tra=(c,d)=>d&&si(c==='ra'?'g':c)?`<path class="${c}" d="${d}"/>`:'';let o='';
  if(est==='pintado'){   // sus partes: la sombra, el cuerpo entero (lo de las demás clases, también las líneas) y el fuego
    const D=(window.ObjetosPintado||{})[id];if(!D)o=e.d.length?`<g class="ob-color">${dibujo(id,'color',capas)}</g>`:'';
    else for(const [c,s] of [['so',D.s],['f',D.c],['o',D.o]])if(s&&si(c))o+=`<g class="${c}">${s}</g>`;
  }else if(est==='color')o=e.d.map(([c,...F])=>tra(c,F.map(f=>camino(f.p,f.c)).join(''))).join('');
  else{
    const cuerpo=e.plano?null:e.d.find(([c])=>c!=='l'&&c!=='k');
    if(cuerpo)o+=tra('so',cuerpo.slice(1).map(f=>camino(f.p.map(([x,y])=>[x+.035,y+.045]),true)).join(''));
    for(const [c,...F] of e.d){const M=F.map(f=>mano(f,z));o+=tra(c,M.map(f=>camino(f.p,f.c)).join(''));if(c==='g')o+=tra('ra',M.map(f=>rayado(f,z)).join(''));}
  }
  HECHOS.set(k,o);return o;
}
/* cada estilo, con su clase en el grupo del objeto: ob-tinta, ob-color. El pintado (ob-pintado) trae sus colores puestos */
const CSS='.ob-color path,.ob-tinta path{stroke-linejoin:round;stroke-linecap:round}.ob-color path{stroke:#1d140a;stroke-width:.03}.ob-color .f{fill:#c08f55}.ob-color .p{fill:#b0a898}.ob-color .m{fill:#8f98a1}.ob-color .b{fill:#ece0c4}.ob-color .g{fill:#5b4630}.ob-color .v{fill:#6d9450}.ob-color .a{fill:#5f9dbd}'
  +'.ob-color .o{fill:#ec8a32}.ob-color .r{fill:#d9654f}.ob-color .k{fill:#1d140a;stroke-width:.01}.ob-color .l{fill:none;stroke-width:.022}'
  +'.ob-tinta path{stroke:#22313d;stroke-width:.032;fill:#fdfbf3}.ob-tinta .g{fill:#d5dce0}.ob-tinta .a{fill:#dfe8ec}.ob-tinta .k{fill:#22313d;stroke-width:.012}.ob-tinta .l{fill:none;stroke-width:.022}.ob-tinta .ra{fill:none;stroke-width:.017}.ob-tinta .so{fill:#22313d;fill-opacity:.34;stroke:none}';
return {SONIDOS,sonidoOk,huella,LISTA,GRUPOS,ESTILOS,elemento,dibujo,CSS,ZOOM,ENLACE,REPUESTO,medioOk,direccion,esVideo,idDe,propioOk,cuenta,registra,fuente,imagen};
})();
