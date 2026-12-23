window.Sentidos=(()=>{
/* Los sentidos de una ficha y de la criatura que la usa en el mapa: visión en la oscuridad, ciega y verdadera, hasta dónde ve, cuánto abarca y qué luz lleva. Puro: no toca el DOM ni el `state`.
   Se configuran en la ficha (personajes, criaturas propias, monturas), en su campo opcional `vis`, para que el token salga ya preparado:
     vis: {osc, ciega, verd, alc, ang, luz}, todo opcional. Las distancias, en METROS
       osc, ciega, verd: visión en la oscuridad, ciega y verdadera. 0 es «ninguna» y manda sobre lo que diga el texto de la ficha; sin el campo, lo que diga el texto
       alc: hasta dónde llegan sus ojos (0, no ve con ellos; sin él, sin tope). La visión ciega y la verdadera no cuentan
       ang: cuántos grados abarca, de 30 a 360 (sin él, los del mapa: Plano.cono) · luz: el id de Plano.FUENTES que lleva encendida al salir al mapa
   En el mapa se mide en CASILLAS (1 casilla, 1,5 m). Lo que se cambia solo en ese token va en la criatura: `vosc`, `vciega`, `valc` (casillas), `vang` (grados); hacia dónde mira, en `dir`. */
const CASILLA=1.5,TOPE=1500;
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const n=(v,a,b)=>{if(v==null||v===''||typeof v==='boolean')return null;v=Number(v);return Number.isFinite(v)?Math.round(Math.min(b,Math.max(a,v))*100)/100:null;};
const cas=m=>Math.round(m/CASILLA);
const luzOk=k=>typeof k==='string'&&(window.Plano?!!window.Plano.fuente(k):/^[a-z]{1,20}$/.test(k));
// saneado, o null si no queda nada. Idempotente
function norm(v){
  if(!obj(v))return null;const r={};
  for(const k of ['osc','ciega','verd','alc']){const x=n(v[k],0,TOPE);if(x!==null)r[k]=x;}
  const a=n(v.ang,30,360);if(a!==null)r.ang=Math.round(a);if(luzOk(v.luz))r.luz=v.luz;
  return Object.keys(r).length?r:null;
}
/* lo que dice un texto («visión en la oscuridad 18 m», «vista ciega 30 pies»), en metros: de cada sentido, el mayor alcance que se lea, o 0 */
const RE=t=>new RegExp(t+'[^.;]{0,60}?(\\d+(?:[.,]\\d+)?)\\s*(m|pies)\\b','gi'),OSC=RE('visi[oó]n en la oscuridad'),CIEGA=RE('(?:visi[oó]n|vista) ciega'),VERD=RE('(?:visi[oó]n|vista) verdadera');
const alcance=(txt,re)=>{let v=0;for(const m of txt.matchAll(re)){const x=parseFloat(m[1].replace(',','.'));v=Math.max(v,/^p/i.test(m[2])?x*.3:x);}return Math.round(v*100)/100;};
const deTexto=txt=>{txt=String(txt??'');return {osc:alcance(txt,OSC),ciega:alcance(txt,CIEGA),verd:alcance(txt,VERD)};};
// lo que se lee en una plantilla: sus «Sentidos» y sus rasgos. Se guarda mientras el texto no cambie: se pregunta por cada ficha a cada pintado
const LEIDOS=new WeakMap();
function lee(m){
  const t=[m.se||'',...(Array.isArray(m.t)?m.t:[]).map(x=>Array.isArray(x)?x.join('. '):'')].join(' ; '),a=LEIDOS.get(m);if(a&&a.t===t)return a.r;
  const r=deTexto(t);LEIDOS.set(m,{t,r});return r;
}
/* los de una criatura, en casillas: {osc, ciega, alc?, ang?, dir?} (ciega, la mayor de la ciega y la verdadera). Manda lo del token, luego `vis` de su plantilla y luego su texto */
function de(c,plantilla){
  c=c||{};const m=obj(plantilla)?plantilla:null,v=m&&norm(m.vis)||{},x=m?lee(m):{osc:0,ciega:0,verd:0},num=k=>typeof c[k]==='number'&&c[k]>=0&&Number.isFinite(c[k]);
  const r={osc:num('vosc')?c.vosc:cas(v.osc??x.osc),ciega:num('vciega')?c.vciega:cas(Math.max(v.ciega??x.ciega,v.verd??x.verd))};
  const alc=num('valc')?c.valc:v.alc!=null?cas(v.alc):null,ang=num('vang')?Math.min(360,Math.max(30,c.vang)):v.ang??null;
  if(alc!==null)r.alc=alc;if(ang!==null)r.ang=ang;if(Number.isFinite(c.dir))r.dir=c.dir;return r;
}
// lo que se copia a la criatura al sacarla al combate: la luz que lleva encendida
const alSacar=m=>{const v=obj(m)?norm(m.vis):null;return v&&v.luz?{luz:v.luz}:{};};
return {CASILLA,norm,deTexto,de,alSacar};
})();
