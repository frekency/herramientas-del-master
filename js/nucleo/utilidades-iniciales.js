
const COND=[['agarrado','Agarrado'],['apresado','Apresado'],['asustado','Asustado'],['aturdido','Aturdido'],['cegado','Cegado'],['derribado','Derribado'],['ensordecido','Ensordecido'],['envenenado','Envenenado'],['hechizado','Hechizado'],['incapacitado','Incapacitado'],['inconsciente','Inconsciente'],['invisible','Invisible'],['paralizado','Paralizado'],['petrificado','Petrificado'],['concentracion','Concentración'],['agotamiento','Agotamiento']];
const CLABEL=Object.fromEntries(COND);
const SIZE={Tiny:'Diminuto',Small:'Pequeño',Medium:'Mediano',Large:'Grande',Huge:'Enorme',Gargantuan:'Gargantuesco'};
const TYPE={Aberration:'Aberración',Beast:'Bestia',Celestial:'Celestial',Construct:'Constructo',Dragon:'Dragón',Elemental:'Elemental',Fey:'Feérico',Fiend:'Infernal',Giant:'Gigante',Humanoid:'Humanoide',Monstrosity:'Monstruosidad',Ooze:'Cieno',Plant:'Planta',Undead:'No muerto'};
const DMG={acid:'ácido',bludgeoning:'contundente',cold:'frío',fire:'fuego',force:'fuerza',lightning:'relámpago',necrotic:'necrótico',piercing:'perforante',poison:'veneno',psychic:'psíquico',radiant:'radiante',slashing:'cortante',thunder:'trueno'};
const AB=['FUE','DES','CON','INT','SAB','CAR'];
const SECS=[['t','Atributos'],['a','Acciones'],['b','Acciones adicionales'],['r','Reacciones'],['l','Acciones legendarias']];
const KEY='combat-tracker-v1', BKEY='combat-bestiary-v1';
const $=s=>document.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,9);
const ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const lgIco=n=>`<svg class="ic lgu-i" aria-hidden="true"><use href="#i-${n}"/></svg>`;   // el icono de una lengüeta de libro (css/libro/libro-lenguetas.css); en estrecho no sale
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sgn=n=>(n>=0?'+':'')+n;
const mod=s=>Math.floor((s-10)/2);
const crNum=c=>{c=String(c??'');if(c.includes('/')){const[a,b]=c.split('/');return a/b;}return parseFloat(c)||0;};
const tr=(m,k)=>LANG==='es'?(m[k]||k):(m[k]&&I18N[m[k]])||k;

/* ---------- app de escritorio y web ----------
   La app (desktop/, que expone window.__AppShell) es la versión completa; la web es la de consulta y preparación de la campaña, sin lo que solo tiene
   sentido en la app: en la web ese contenido no se pinta ni se avisa de que falta. Dos formas de hacerlo (ver README, «Web y app»):
   · en ejecución: esApp() (o, en el HTML, el atributo data-solo-app, que la web oculta: css/nucleo/modo-app.css);
   · en la compilación: lo que va en js/solo-app/ y css/solo-app/ lo lleva la app (desktop/prepare.mjs copia js/ y css/ enteros) y NO la web
     (tools/compilar-web.mjs). Esos archivos nunca se importan en estático desde fuera: se piden con cargaSoloApp(nombre), que en la web no hace nada. */
const esApp=()=>!!window.__AppShell;
const SOLO_APP={};
function cargaSoloApp(nombre,{css=false}={}){   // importa js/solo-app/<nombre>.js (y, con css:true, css/solo-app/<nombre>.css); en la web resuelve null sin pedir nada
  if(!esApp())return Promise.resolve(null);
  if(css&&!document.querySelector('link[data-solo-app="'+nombre+'"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='css/solo-app/'+nombre+'.css';l.dataset.soloApp=nombre;document.head.append(l);}
  return SOLO_APP[nombre]||(SOLO_APP[nombre]=import('../solo-app/'+nombre+'.js').catch(e=>{console.warn('solo-app/'+nombre+': no se pudo cargar',e);return null;}));
}

/* los módulos de solo-app pedidos hasta ahora (y su inicia(), que corre en el .then de quien los pidió, antes que cualquier espera registrada después): el arranque tras entrar espera a que estén listos (acTodoCargado) */
const soloAppListo=()=>Promise.allSettled(Object.values(SOLO_APP));

export {COND,CLABEL,SIZE,TYPE,DMG,AB,SECS,KEY,BKEY,$,uid,ic,lgIco,esc,sgn,mod,crNum,tr,esApp,cargaSoloApp,soloAppListo};
