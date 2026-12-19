/* Registro del combate para La Crónica. Puro: sin DOM, sin almacenamiento y sin leer el estado de la aplicación.
   Convierte el registro de un combate (state.log: lo más nuevo primero, líneas {r, msg, round}) en un texto legible y más corto, sin tocar el original.

   RegistroCombate.comprimir(log, {vaciosTurnos}) → líneas [{r, msg, round}] de la más antigua a la más reciente:
     - varias líneas seguidas «X recibe N de daño … → a/m» de la misma criatura pasan a una: «X recibe T de daño en total (b/m → a/m)» (con los PG
       temporales absorbidos si los hubo). Lo mismo con «X se cura N … → a/m» («X se cura T en total (b/m → a/m)»).
     - solo se juntan líneas SEGUIDAS: entre dos golpes, un «cae inconsciente», «muere», un estado, una salvación contra muerte, una tirada o un turno
       de otra criatura impiden juntarlos, y esas líneas se conservan tal cual.
     - un «Turno de X» sin nada apuntado hasta el siguiente turno, ronda o «Fin del combate» se quita (vaciosTurnos:true lo conserva).
   RegistroCombate.texto(lineas) → texto: las rondas como «— Ronda 2 —» y el resto, una línea cada una.
   RegistroCombate.huella(log) → texto corto que identifica al combate (sale de sus primeras líneas, que no cambian mientras dura).
   RegistroCombate.resumen(datos) → texto del resumen. datos = {nombre, fecha, rondas, turnos, bandos:[{nombre, criaturas:[{n, hp, max, estado}]}]}
     (estado: 'en pie', 'caído', 'inconsciente', 'estable', 'muerto' o 'huyó'). Quien huyó del combate no cuenta como caído ni en pie: sale en su propia línea «Huyeron: …»
     (solo si hubo alguna; el texto del resumen de siempre no cambia).
   RegistroCombate.resumenPersecucion(datos) → texto del resumen de una PERSECUCIÓN. datos = {nombre, fecha, rondas, resultado, presas:[{n, estado}], perseguidores:[{n, estado}]}
     (estado: 'sigue', 'alcanzada', 'escapó', 'agotada', 'abandonó'). El registro de una persecución usa las mismas líneas {r, msg, round} que el del combate. */
window.RegistroCombate=(()=>{
'use strict';
const num=v=>Number.isFinite(+v)?+v:0;
const DANO=/^(.+?) recibe (\d+) de daño(.*) → (\d+)\/(\d+)$/,CURA=/^(.+?) se cura (\d+)(.*) → (\d+)\/(\d+)$/,TURNO=/^Turno de /,FIN=/^Fin del combate/;
const absorbido=resto=>{const m=/\((\d+) a PG temporales\)/.exec(resto||'');return m?+m[1]:0;};
function lee(l){
  if(!l||l.round)return null;
  let m=DANO.exec(l.msg);
  if(m)return {k:'dano',n:m[1],cant:+m[2],abs:absorbido(m[3]),des:+m[4],max:+m[5],antes:+m[4]+(+m[2])-absorbido(m[3])};
  m=CURA.exec(l.msg);
  if(m)return {k:'cura',n:m[1],cant:+m[2],des:+m[4],max:+m[5],antes:+m[4]<+m[5]?+m[4]-(+m[2]):null};
  return null;
}
function junta(grupo){
  const p=grupo[0],u=grupo[grupo.length-1],a=lee(p),z=lee(u);
  if(grupo.length===1)return p;
  const total=grupo.reduce((s,l)=>s+lee(l).cant,0);
  if(a.k==='dano'){
    const abs=grupo.reduce((s,l)=>s+lee(l).abs,0);
    return {r:p.r,round:false,msg:a.n+' recibe '+total+' de daño en total'+(abs?' ('+abs+' a PG temporales)':'')+' ('+a.antes+'/'+z.max+' → '+z.des+'/'+z.max+')'};
  }
  return {r:p.r,round:false,msg:a.n+' se cura '+total+' en total ('+(a.antes!=null?a.antes+'/'+z.max+' → ':'hasta ')+z.des+'/'+z.max+')'};
}
function comprimir(log,op){
  op=op||{};
  const cron=(Array.isArray(log)?log:[]).filter(l=>l&&typeof l.msg==='string').map(l=>({r:num(l.r),msg:l.msg,round:!!l.round})).reverse();
  const out=[];
  for(let i=0;i<cron.length;){
    const a=lee(cron[i]);
    if(!a){out.push(cron[i]);i++;continue;}
    const g=[cron[i]];
    for(let j=i+1;j<cron.length;j++){const b=lee(cron[j]);if(b&&b.k===a.k&&b.n===a.n)g.push(cron[j]);else break;}
    out.push(junta(g));i+=g.length;
  }
  if(op.vaciosTurnos)return out;
  return out.filter((l,i)=>!(TURNO.test(l.msg)&&!l.round&&(i===out.length-1||out[i+1].round||TURNO.test(out[i+1].msg)||FIN.test(out[i+1].msg))));
}
const texto=lineas=>(Array.isArray(lineas)?lineas:[]).map(l=>l.round?'— '+l.msg+' —':l.msg).join('\n');
function huella(log){
  const cron=(Array.isArray(log)?log:[]).filter(l=>l&&typeof l.msg==='string').map(l=>l.msg).reverse().slice(0,4).join('\n');
  let h=5381;for(let i=0;i<cron.length;i++)h=(Math.imul(h,33)^cron.charCodeAt(i))>>>0;
  return h.toString(36);
}
function resumen(d){
  d=d&&typeof d==='object'?d:{};
  const pl=(n,a,b)=>n+' '+(n===1?a:b),lista=a=>a.length?a.join(', '):'nadie';
  const bandos=Array.isArray(d.bandos)?d.bandos:[],todas=bandos.flatMap(b=>(b.criaturas||[]).map(c=>({...c,bando:b.nombre})));
  const det=c=>c.estado==='en pie'?c.n+' ('+num(c.hp)+'/'+num(c.max)+' PG)':c.n+' ('+c.estado+')';
  const o=['Combate'+(d.nombre?' en «'+d.nombre+'»':'')+(d.fecha?' · '+d.fecha:''),
    'Duración: '+pl(num(d.rondas),'ronda','rondas')+' y '+pl(num(d.turnos),'turno','turnos')+'.'];
  if(bandos.length){o.push('','Participaron:');for(const b of bandos)o.push('- '+b.nombre+': '+lista((b.criaturas||[]).map(c=>c.n)));}
  const caidos=todas.filter(c=>c.estado!=='en pie'&&c.estado!=='huyó'),pie=todas.filter(c=>c.estado==='en pie'),huyeron=todas.filter(c=>c.estado==='huyó');
  o.push('','Caídos: '+lista(caidos.map(det)),'En pie: '+lista(pie.map(det)));
  if(huyeron.length)o.push('Huyeron: '+lista(huyeron.map(c=>c.n+' ('+num(c.hp)+'/'+num(c.max)+' PG)')));
  return o.join('\n');
}
function resumenPersecucion(d){
  d=d&&typeof d==='object'?d:{};
  const pl=(n,a,b)=>n+' '+(n===1?a:b),lista=a=>a.length?a.join(', '):'nadie';
  const det=c=>c.estado&&c.estado!=='sigue'?c.n+' ('+c.estado+')':c.n;
  const pr=Array.isArray(d.presas)?d.presas:[],pe=Array.isArray(d.perseguidores)?d.perseguidores:[];
  const o=['Persecución'+(d.nombre?' en «'+d.nombre+'»':'')+(d.fecha?' · '+d.fecha:''),'Duración: '+pl(num(d.rondas),'ronda','rondas')+'.','',
    'Presas: '+lista(pr.map(det)),'Perseguidores: '+lista(pe.map(det))];
  if(d.resultado)o.push('','Resultado: '+d.resultado);
  return o.join('\n');
}
return {comprimir,texto,huella,resumen,resumenPersecucion};
})();
