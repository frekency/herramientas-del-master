
/* Cambios del personaje: la puerta única por la que entra cualquier cambio a una ficha (glosario: GLOSSARY.md).
   Recibe el resultado de una operación de Ficha, aplica los permisos si toca (jugador en ficha de campaña), sustituye la ficha en su lista
   y lanza los efectos en orden: arreglo → persistir → combate → mesa → pantalla. Cada efecto se intenta aunque falle el anterior.
   Puro: no sabe guardar, pintar ni traducir; lo hace con sus piezas. Los avisos salen en español y es la pieza avisar quien los traduce.
   aplicar({res,lista,id,via,origen,efectos,yaPuesto}) → {ok,avisos,propuestos}
   · yaPuesto:true: quien llama ya cambió la ficha; no hay res, ni permisos, ni poner: solo efectos.
   · efectos: subconjunto de EFECTOS (por defecto todos), siempre en el orden canónico. origen:'combate' quita combate (evita el eco). */
window.Cambios=(()=>{
const EFECTOS=['arreglo','persistir','combate','mesa','pantalla'];
const FALLO={arreglo:'No se pudo poner al día la ficha',persistir:'No se pudo guardar',combate:'No se pudo actualizar el combate',mesa:'No se pudo enviar a la mesa',pantalla:'No se pudo repintar la hoja'};
function crear(p){
  function aplicar(c){
    c=c||{};
    const avisos=[];let propuestos=[];
    const avisa=t=>{avisos.push(t);try{p.avisar(t);}catch{}};
    const pide=Array.isArray(c.efectos)?c.efectos:EFECTOS;
    const toca=EFECTOS.filter(e=>pide.includes(e)&&!(e==='combate'&&c.origen==='combate'));
    const efecto=(e,hojaCambio)=>{try{if(e==='pantalla')p.pantalla({lista:c.lista,id:c.id,hojaCambio});else p[e]();}catch{avisa(FALLO[e]);}};
    const lanzar=()=>{for(const e of toca)efecto(e,true);};
    if(c.yaPuesto){lanzar();return {ok:true,avisos,propuestos};}
    const res=c.res||{};
    if(!res.ok){let t='';try{t=p.textoError?p.textoError(res.error):'';}catch{}avisa(t||'No se ha podido');return {ok:false,avisos,propuestos};}
    const real=p.obtener(c.lista,c.id);
    if(!real)return {ok:false,avisos,propuestos};
    let nueva=res.f;
    const unida=c.lista==='campana'||real.origen==='campana'||!!real.campana;   // ficha de la lista de campaña (formato antiguo) o unida a una campaña (sin copia)
    if(unida&&p.rol()!=='dm'){   // el jugador: cada cambio pasa por los permisos de la campaña
      const r=p.Ficha.cambiar(real,res.f,p.ctx(),p.politicas(),c.via);
      if(!r.ok){avisa('El máster tiene bloqueado ese cambio');if(toca.includes('pantalla'))efecto('pantalla',false);return {ok:false,avisos,propuestos};}
      nueva=r.f;propuestos=r.propuestos||[];
      if(propuestos.length)avisa('Propuesto: el máster tiene que aprobarlo');
    }
    p.poner(c.lista,c.id,nueva);
    lanzar();
    return {ok:true,avisos,propuestos};
  }
  return {aplicar};
}
return {EFECTOS,crear};
})();
