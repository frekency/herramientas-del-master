
/* Copia de seguridad completa: formato del archivo, qué claves entran y validación de lo que se restaura. Puro: sin DOM ni almacenamiento. */
window.Copia=(()=>{
  const FORMATO='herramientas-del-master/copia',MAX_TOTAL=5e7;
  /* nunca viajan: la sesión de la cuenta, el PIN del bloqueo, el vínculo de cada campaña con la nube y el índice de campañas (se trata aparte);
     tampoco la preferencia antigua del tema (combat-theme): el tema es oscuro y único, así que no se escribe y, en una copia antigua, se ignora;
     ni el estado de la sincronización de personajes (pj-sync-v1) ni la copia de lo que se ve de los compañeros (pj-companeros-v1): son de esta cuenta y dispositivo */
  const claveOk=k=>typeof k==='string'&&/^[A-Za-z0-9_.:-]{1,120}$/.test(k)&&!/^(sb-|__)/.test(k)&&!/(^|:)(camp-sync-v1|combat-sync-v[12]|pj-sync-v1|pj-companeros-v1|bloqueo-v1|combat-theme)$/.test(k)&&k!=='combat-campaigns-v1'&&k!=='__proto__';
  const idOk=i=>typeof i==='string'&&/^[A-Za-z0-9]{1,40}$/.test(i);
  /* de cada campaña: id, nombre, sinNombre («local» aún sin nombre, ver Store) y, si no son los de por defecto, tipo one-shot y estado cerrada */
  const campOk=c=>({id:c.id,nombre:String(c.nombre||'').slice(0,60),...(typeof c.sinNombre==='boolean'?{sinNombre:c.sinNombre}:{}),...(c.tipo==='oneshot'?{tipo:'oneshot'}:{}),...(c.estado==='cerrada'?{estado:'cerrada'}:{})});
  function empaquetar(datos,campanas,ahora,app){
    const d={};for(const [k,v] of Object.entries(datos||{}))if(claveOk(k)&&typeof v==='string')d[k]=v;
    return JSON.stringify({formato:FORMATO,v:1,creada:new Date(ahora).toISOString(),app:String(app||'').slice(0,20),campanas:(campanas||[]).filter(c=>c&&idOk(c.id)).map(campOk),datos:d});
  }
  function leer(texto){
    let o;try{o=JSON.parse(texto);}catch{return {ok:false,error:'json'};}
    if(!o||o.formato!==FORMATO||o.v!==1||!o.datos||typeof o.datos!=='object'||Array.isArray(o.datos))return {ok:false,error:'formato'};
    const datos=Object.create(null);let total=0;
    for(const [k,v] of Object.entries(o.datos)){if(!claveOk(k)||typeof v!=='string')continue;total+=v.length;if(total>MAX_TOTAL)return {ok:false,error:'grande'};datos[k]=v;}
    const campanas=(Array.isArray(o.campanas)?o.campanas:[]).filter(c=>c&&idOk(c.id)).slice(0,50).map(campOk);
    return {ok:true,datos:{...datos},campanas,creada:Date.parse(o.creada)||0,app:String(o.app||'').slice(0,20),claves:Object.keys(datos).length};
  }
  const nombre=(ahora,etiqueta)=>{const d=new Date(ahora),p=n=>String(n).padStart(2,'0');
    return 'hdm-copia-'+d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+(etiqueta?'-'+etiqueta:'')+'.json';};
  return {claveOk,empaquetar,leer,nombre};
})();
