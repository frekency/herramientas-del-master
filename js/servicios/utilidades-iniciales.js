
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
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sgn=n=>(n>=0?'+':'')+n;
const mod=s=>Math.floor((s-10)/2);
const crNum=c=>{c=String(c??'');if(c.includes('/')){const[a,b]=c.split('/');return a/b;}return parseFloat(c)||0;};
const tr=(m,k)=>LANG==='es'?(m[k]||k):(m[k]&&I18N[m[k]])||k;

export {COND,CLABEL,SIZE,TYPE,DMG,AB,SECS,KEY,BKEY,$,uid,ic,esc,sgn,mod,crNum,tr};
