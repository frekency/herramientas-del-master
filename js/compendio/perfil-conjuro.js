/* El perfil de criatura que llevan algunos conjuros (Animar objetos, Hallar corcel, Insecto gigante, Invocar dragón…). En el compendio viene como texto corrido, con la tabla de características
   deshecha y varios datos en la misma línea: aquí se separa del texto del conjuro y se recompone como un perfil. Lo usan el Compendio (spellBody) y las hojas
   impresas (js/personajes/hojas/hoja-datos.js). Puro: sin DOM. */
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CAR=['Fue','Des','Con','Int','Sab','Car'],DATOS=['CA','PG','Velocidad','Habilidades','Vulnerabilidades','Resistencias','Inmunidades','Equipo','Sentidos','Idiomas','VD'],APARTADO=/^(Atributos|Acciones|Acciones adicionales|Reacciones|Acciones legendarias)$/;
const N='[+\\-−–]\\s?\\d+';
/* las seis características: «Fue 16 +3 +3» de seguido, o «Fue 18 Int 6» y, dos líneas después, «+4 +4 −2 −2» → {Fue:[18,'+4','+4'],…} */
function caracteristicas(L){
  const o={},cab=new RegExp('\\b('+CAR.join('|')+') (\\d+)(?: ('+N+') ('+N+'))?','g');let esperan=[];
  for(const l of L){
    const M=[...l.matchAll(cab)];
    if(M.length){esperan=[];for(const m of M){o[m[1]]=[m[2],m[3]||'',m[4]||''];if(!m[3])esperan.push(m[1]);}continue;}
    const n=l.match(new RegExp(N,'g'));if(n&&esperan.length&&n.length===2*esperan.length){esperan.forEach((c,i)=>{o[c][1]=n[2*i];o[c][2]=n[2*i+1];});esperan=[];}
  }
  return o;
}
/* → {texto (sin el perfil), perfil (HTML, '' si no lleva)}.  */
function separaPerfil(d,pinta=E){
  const no={texto:d,perfil:''},L=String(d||'').split('\n').map(l=>l.trim()).filter(Boolean),ca=L.findIndex(l=>/^CA: /.test(l));if(ca<2)return no;
  const P=L.slice(ca),fin=P.findIndex(l=>APARTADO.test(l)),cabeza=fin<0?P:P.slice(0,fin),resto=fin<0?[]:P.slice(fin);
  const c=caracteristicas(cabeza);if(CAR.some(k=>!c[k]||!c[k][1]))return no;
  const esNum=l=>/^MOD\.? SALV/i.test(l)||new RegExp('^('+CAR.join('|')+') \\d').test(l)||new RegExp('^(?:'+N+'\\s*)+$').test(l);
  const todo=cabeza.filter(l=>!esNum(l)).join(' '),dat=todo.split(new RegExp('(?:^|\\s)(?=(?:'+DATOS.join('|')+'): )')).filter(Boolean).map(t=>{const i=t.indexOf(': ');return [t.slice(0,i),t.slice(i+2).trim()];});
  const linea=ks=>dat.filter(([k])=>ks.includes(k)).map(([k,v])=>'<p><b>'+k+'</b> '+pinta(v)+'</p>').join('');
  const fila=ks=>'<tr>'+ks.map(k=>'<th>'+k+'</th><td>'+c[k][0]+'</td><td>'+E(c[k][1].replace(/\s/g,''))+'</td><td>'+E(c[k][2].replace(/\s/g,''))+'</td>').join('')+'</tr>';
  const partes=[];
  for(const l of resto){
    if(APARTADO.test(l)){partes.push('<h5>'+l+'</h5>');continue;}
    const m=/^([^.:]{2,90}?(?:\([^)]*\))?)\. (.+)$/.exec(l);
    if(m)partes.push('<p><b><i>'+pinta(m[1])+'.</i></b> '+pinta(m[2])+'</p>');else if(/<\/p>$/.test(partes[partes.length-1]||''))partes[partes.length-1]=partes[partes.length-1].replace(/<\/p>$/,' '+pinta(l)+'</p>');else partes.push('<p>'+pinta(l)+'</p>');   // una línea sin nombre de rasgo es la continuación de la anterior
  }
  return {texto:L.slice(0,ca-2).join('\n'),perfil:'<div class="cj-perfil"><h4>'+pinta(L[ca-2])+'</h4><p class="cj-ptipo"><i>'+pinta(L[ca-1])+'</i></p>'+linea(['CA','PG','Velocidad'])
    +'<table class="cj-pcar"><thead><tr>'+'<th></th><th></th><th>Mod.</th><th>Salv.</th>'.repeat(3)+'</tr></thead><tbody>'+fila(CAR.slice(0,3))+fila(CAR.slice(3))+'</tbody></table>'
    +linea(DATOS.slice(3))+partes.join('')+'</div>'};
}
export {separaPerfil};
