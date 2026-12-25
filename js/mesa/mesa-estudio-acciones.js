import './mesa-estudio-inspector.js';
import {$} from '../nucleo/utilidades-iniciales.js';
import {pzLista} from '../puzles/puzles-datos.js';
import {cTpl} from '../compendio/bestiario-datos.js';
import {state} from '../combate/estado-combate.js';
import {commit,fac,toast} from '../combate/combate.js';
import {tiradaRegistra} from '../dados/historial-tiradas.js';
import {esAmb,TAC,tacCaja,tacId,_set_CUL,_set_mesaIni,cuentaAct,cuentasMesa,CUL,cuSave,mesaEst,mesaTelon,mesaVent,MS,msCambio,msCapa,msCol,msCuenta,msCuentaSync,msEj,msEnviar,msEstado,msEstV,msId,msLimpiar,msNom,msNorm,msNormEsc,msNum,msPlSave,msPlSel,msQuitarVent,msSelC,msSnap,msVentana,msVentLista,msVer,msVivas,msVivo} from './mesa-estudio.js';
import {msATactico,msMapaEl,AMB_CAMPOS,ambLibGuarda,ambPrueba,MS_WEB_N,msAnade,msAudiosCarga,msBarra,msBiblio,msCriatura,msElegirImg,msPick,msPickFin,msGeo,msInsp,msMarco,msOv,msPonerImagen,msPonerPlantilla,msResPon,msSelecciona,msSubir,msTab,msTituloImg,msTokCampo,msTokNuevos,msWebBuscar,msWebParar} from './mesa-estudio-inspector.js';
import {fold} from '../compendio/conjuros-datos.js';
import {mesaAbre,mesaCierra,mesaEnvia} from './mesa-envio.js';
import {mtCrear,mtEnfocar,mtMesaVista,mtNombreLibre} from '../combate/mapas-tacticos.js';
import {mpColocarLibres,mpIrAlMapa} from '../combate/mapa-tactico.js';
/* Tirada en la bandeja de dados de la mesa (solo escritorio): la física se calcula en la ventana de los jugadores y el resultado vuelve aquí */
function msTirar(prueba){
  const S=window.__AppShell;if(!S||!S.mesa)return;
  const i=$('#ms-dn'),n=String(i.value||'').replace(/\s+/g,'').toLowerCase(),D='\\d{1,2}d(?:4|6|8|10|12|20|100|2)';MS.dn=i.value;
  if(!new RegExp('^'+D+'(?:[+-](?:'+D+'|\\d{1,3}))*$').test(n)||(n.match(/\d{1,2}d/g)||[]).reduce((t,x)=>t+parseInt(x,10),0)>20){toast(T('Escribe una tirada como 2d6+3 (dados d2, d4, d6, d8, d10, d12, d20 o d100; hasta 20 dados)'),5000);return;}
  if(prueba){const f=$('#ms-prev');
    if(!MS.capas.some(c=>c.visible&&c.tipo==='dados')){toast(T('Añade una bandeja de dados a la escena para probarla'),4000);return;}
    if(f&&f.contentWindow&&MS.listo){f.contentWindow.postMessage({tipo:'dados',notacion:n},location.origin);i.value='';MS.dn='';}return;}
  if(!msVivo()||!MS.capas.some(c=>c.visible&&c.tipo==='dados')){toast(T('Envía a la mesa una escena con una bandeja de dados para poder tirar'),5000);return;}
  mesaEnvia({tipo:'dados',notacion:n,ventana:MS.vent});i.value='';MS.dn='';
  const r=$('#ms-dres');if(r)r.textContent=T('Tirando…');
}
function mesaResultado(r){
  if(!r||!Number.isFinite(r.total))return;
  const det=(r.dados||[]).map((v,k)=>v<0?'− '+(-v):(k?'+ ':'')+v).join(' ')+(r.mod?(r.mod<0?' − ':' + ')+Math.abs(r.mod):'');
  const txt=(MS.etq?MS.etq+': ':'')+r.notacion+' = '+r.total+(det?' ('+det+')':'');MS.etq='';
  {const q=MS.tq||{},d=Array.isArray(r.dados)?r.dados:[],un20=/^1d20(?![0-9])/i.test(String(r.notacion||'').replace(/\s/g,''))&&d.length===1;MS.tq=null;   // historial de tiradas: la tirada de la ficha (MS.tq) o la que se escribió en el panel
    tiradaRegistra({quien:q.quien||'',etq:q.etq||String(r.notacion||''),det:String(r.notacion||'')+(det?' ('+det+')':''),total:r.total,nat20:un20&&d[0]===20,nat1:un20&&d[0]===1,
      tipo:q.tipo||(un20?'d20':'otra'),marcas:q.marcas||[]});}
  const e=$('#ms-dres');if(e)e.textContent=txt;
  toast(T('Dados')+': '+txt,5000);
}
/* un mapa a pantalla completa va al fondo, sobre lo que ya llene la escena: así no tapa el orden de iniciativa ni los textos */
function msAlFondo(c){const L=MS.capas.filter(x=>x!==c);let i=0;L.forEach((x,k)=>{if(x.w>=90&&x.h>=90&&['imagen','mapa'].includes(x.tipo))i=k+1;});L.splice(i,0,c);MS.capas=L;msOv();msInsp();msCambio();}
function msAct(a,b){
  const c=msSelC(),id=b.dataset.id;
  if(a==='enviar')msEnviar(false);
  else if(a==='limpiar')msLimpiar();
  else if(a==='abrirwin'){mesaAbre(MS.vent);}
  else if(a==='cerrarwin'){mesaCierra(MS.vent);if(MS.vent===1){_set_mesaIni(false);mesaEscIni=false;mesaEst.congelado=false;}msEstV().que='nada';msEstado();}
  else if(a==='ver')msVer(b.dataset.v);
  else if(a==='tab')msTab(b.dataset.tab);
  else if(a==='irimg'){if(c&&c.mapa)msPick('normal');else{msPickFin();msElegirImg();}}
  else if(a==='picktodo'){MS.pickTodo=!MS.pickTodo;msBiblio();}
  else if(a==='pickno'){msPickFin();msTab('escena');}
  else if(a==='disp')document.dispatchEvent(new CustomEvent('hdm-mando-nuevo'));
  else if(a==='qr')mesaAbre(MS.vent);
  else if(a==='vent')msVentana(+b.dataset.n);
  else if(a==='quitarwin')msQuitarVent();
  else if(a==='ventmas'){const L=msVentLista();let n=1;while(L.includes(n))n++;if(n<=8)msVentana(n);}
  else if(a==='add'){const t=b.dataset.t,n=msAnade(t,t==='texto'?{t:T('Escribe aquí el texto')}:t==='cuentas'?{nombre:T('Cuenta atrás'),min:5}:t==='puzle'?{pid:(pzLista()[0]||{}).id}:t==='botin'&&window.__Botin?{bid:window.__Botin.actual()}:undefined);if(n&&t==='cuentas'){msCuenta(n);msCambio();cuentasMesa();msInsp();}else if(n&&t==='nota')msPick('nota');else if(n&&(t==='retrato'||t==='carga'))msElegirImg();}
  else if(a==='elnota'&&c&&c.tipo==='nota')msPick('nota');
  else if(a==='crmas'){MS.crN+=60;msBiblio();}
  else if(a==='libt'){MS.libT=b.dataset.t;msBiblio();}
  else if(a==='mapael')msMapaEl(!MS.mapaEl);
  else if(a==='mapapon'){   // qué mapa se añade
    const v=b.dataset.v;let mt=v;msMapaEl(false);
    if(v==='normal'){const n=msAnade('imagen',{x:0,y:0,w:100,h:100});if(n){msAlFondo(n);msPick('normal');}return;}
    if(v==='nuevo'){const r=mtCrear(mtNombreLibre());if(!r||!r.ok){toast(T('No caben más mapas tácticos: cierra alguno en Combate'),5000);return;}mt=r.id;}
    const n=msAnade('mapa',{mt});if(n){msAlFondo(n);if(v==='nuevo')msPick('tac');}}
  else if(a==='atactico'&&c)msATactico(c);
  else if(a==='tacmt'&&c&&c.mt){c.mt=b.value;msOv();msInsp();msCambio();}
  else if(a==='tacimg'&&c&&c.mt)msPick('tac');
  else if(a==='taccuad'&&c&&c.mt){const k=tacId(c);commit(()=>{MapasTacticos.ponerMapa(state,k,{});},'Mapa sin imagen');mpColocarLibres(null,k);}
  else if(a==='taccoloca'&&c&&c.mt)mpColocarLibres(null,tacId(c));
  else if(a==='taczona'&&c&&c.mt)TAC.mueve(tacId(c),+b.dataset.x,+b.dataset.y,tacCaja(c,MS.vent,MS));
  else if(a==='tacir'&&c&&c.mt){mtEnfocar(tacId(c));mpIrAlMapa();}
  else if(a==='tacver'&&c&&c.mt){const k=tacId(c),q=b.dataset.k;if(q==='cuad')commit(()=>{MapasTacticos.ponerMapa(state,k,b.checked?{cuad:true,propia:false}:{cuad:false});},'Mapa: cuadrícula');else mtMesaVista(k,{[q]:b.checked});}
  else if((a==='cuplay'||a==='cureset')&&c&&c.tipo==='cuentas'){const q=msCuenta(c);if(q){cuentaAct(a==='cuplay'?'cplay':'creset',q.id);msInsp();}}
  else if(a==='telon')mesaTelon(MS.vent);
  else if(a==='telontodas')mesaTelon('todas');
  else if(a==='crimg')msCriatura(+b.dataset.k);
  else if(a==='imgtitulo')msTituloImg(b.dataset.id);
  else if(a==='mpant'){if(c&&c.tipo==='mapa'&&b.value!=='otra'){c.pantalla=+b.value;msInsp();msCambio();}}
  else if(a==='mapick'){msPick(b.dataset.modo);if(MS.pick==='token')toast(T('Elige una imagen de la lista para la ficha'),4000);}
  else if(a==='ambguarda'&&c&&esAmb(c)){
    const i=document.getElementById('ms-amb-n'),n=((i&&i.value)||'').trim().slice(0,60);
    if(!n){toast(T('Ponle un nombre al ambiente'));return;}
    if(!c.vsrc&&!c.visual&&!c.sonido){toast(T('El ambiente está vacío: elige una imagen, un vídeo o un sonido'));return;}
    const p={id:'a'+Date.now().toString(36),n,...Object.fromEntries(AMB_CAMPOS.map(k=>[k,c[k]]))},e=MS.amb.findIndex(x=>fold(x.n)===fold(n));
    if(e>=0){p.id=MS.amb[e].id;MS.amb[e]=p;}else if(MS.amb.length<100)MS.amb.push(p);
    ambLibGuarda();msInsp();toast(T('Ambiente guardado')+': '+n);}
  else if(a==='ambusa'&&c&&esAmb(c)){const p=(MS.amb||[]).find(x=>x.id===b.dataset.id);if(!p)return;Object.assign(c,msNorm({...c,...Object.fromEntries(AMB_CAMPOS.map(k=>[k,p[k]]))}));msInsp();msCambio();if(MS.ambOn)ambPrueba(true);}
  else if(a==='ambborra'){MS.amb=(MS.amb||[]).filter(x=>x.id!==b.dataset.id);ambLibGuarda();msInsp();}
  else if(a==='ambprueba'){ambPrueba(!MS.ambOn);msInsp();}
  else if(a==='inipos'&&c&&c.tipo==='iniciativa'&&MS_INI_H[b.dataset.v]){Object.assign(c,MS_INI_H[b.dataset.v]);msInsp();msCambio();}
  else if(a==='webprov'){msWebParar();MS.web.prov=b.dataset.p;MS.web.res=null;MS.web.est='';msInsp();}
  else if(a==='websearch')msWebBuscar();
  else if(a==='webpre'){const r=(MS.web.res||[])[+b.dataset.i];if(!r)return;const i=+b.dataset.i,mismo=MS.webSuena===i;msWebParar();if(!mismo){const au=new Audio(r.url);au.volume=.6;au.play().catch(()=>{});au.onended=()=>{MS.webSuena=-1;msInsp();};MS.webAud=au;MS.webSuena=i;}msInsp();}
  else if(a==='webusar'&&c&&esAmb(c)){const r=(MS.web.res||[])[+b.dataset.i];if(!r)return;msWebParar();c.fuente='url';c.url=r.url;c.credito=(r.n+' — '+(r.autor||'?')+(r.licencia?' ('+r.licencia+')':'')+' · '+MS_WEB_N[MS.web.prov]).slice(0,200);msInsp();msCambio();toast(T('Sonido elegido')+(r.licencia&&r.licencia!=='CC0'?'. '+T('Cita al autor si lo publicas'):''),5000);}
  else if(a==='audradio'&&c&&esAmb(c)){c.url=b.dataset.u;msInsp();msCambio();if(MS.ambOn)ambPrueba(true);}
  else if(a==='audcarpeta'){window.__AppShell.audios.elegir().then(()=>msAudiosCarga());}
  else if(a==='audrecarga')msAudiosCarga();
  else if(a==='mapquita'&&c){c.nid='';msInsp();msCambio();}
  else if(a==='mtokvacio'&&c&&c.tipo==='mapa')msTokNuevos(c,[{n:T('Ficha')}]);
  else if(a==='mtokcombate'&&c&&c.tipo==='mapa'){
    const ya=new Set(c.tokens.map(t=>t.cid)),tam={Tiny:0.5,Large:2,Huge:3,Gargantuan:4};
    const L=state.creatures.filter(k=>!ya.has(k.id)).map(k=>{const m=cTpl(k);return {cid:k.id,n:k.name,color:fac(k.factionId).color,tam:tam[m&&m.sz]||1};});
    if(!L.length)toast(T('No hay criaturas nuevas en el combate'));else msTokNuevos(c,L);}
  else if(a==='mtokdel'&&c&&c.tipo==='mapa'){c.tokens=c.tokens.filter(t=>t.id!==b.dataset.tid);msInsp();msCambio();}
  else if(a==='mtoknom'&&c&&c.tipo==='mapa'){const t=c.tokens.find(x=>x.id===b.dataset.tid);if(t){if(t.sinNom)delete t.sinNom;else t.sinNom=true;msInsp();msCambio();}}
  else if(a==='mtokvis'&&c&&c.tipo==='mapa'){const t=c.tokens.find(x=>x.id===b.dataset.tid);if(t){t.oculto=!t.oculto;msInsp();msCambio();}}
  else if(a==='tirar')msTirar();
  else if(a==='probar')msTirar(true);
  else if(a==='dadd'){const i=$('#ms-dn'),d=b.dataset.d,t=String(i.value||'').replace(/\s+/g,'').toLowerCase(),r=new RegExp('(^|[+-])(\\d{1,2})d'+d+'(?![0-9])');
    i.value=!t?'1d'+d:r.test(t)?t.replace(r,(m,pre,q)=>pre+Math.min(20,+q+1)+'d'+d):t+'+1d'+d;MS.dn=i.value;}
  else if(a==='dborrar'){$('#ms-dn').value='';MS.dn='';$('#ms-dn').focus();}
  else if(a==='img')msPonerImagen(id);
  else if(a==='plantmapa')msPonerPlantilla(b.dataset.k);
  else if(a==='sel')msSelecciona(id);
  else if(a==='vis'){const x=msCapa(id);if(x){x.visible=!x.visible;if(!x.visible&&MS.sel===x.id)MS.sel=null;msOv();msInsp();msCambio();}}
  else if(a==='subir'||a==='bajar'){const i=MS.capas.findIndex(x=>x.id===id),j=a==='subir'?i+1:i-1;if(i>=0&&j>=0&&j<MS.capas.length){[MS.capas[i],MS.capas[j]]=[MS.capas[j],MS.capas[i]];msOv();msInsp();msCambio();}}
  else if(a==='del'&&c){if(c.tipo==='cuentas'&&c.cid){_set_CUL(CUL.filter(x=>x.id!==c.cid));cuSave();}MS.capas=MS.capas.filter(x=>x!==c);MS.sel=null;msOv();msInsp();msCambio();}
  else if(a==='dup'&&c){const d=msNorm({...c,id:msId(),x:c.x+3,y:c.y+3});if(d&&MS.capas.length<40){MS.capas.splice(MS.capas.indexOf(c)+1,0,d);MS.sel=d.id;msOv();msInsp();msCambio();}}
  else if(a==='centrar'&&c){c.x=Math.round((100-c.w)/2*10)/10;c.y=Math.round((100-c.h)/2*10)/10;msGeo(c);msCambio();}
  else if(a==='llenar'&&c){c.x=0;c.y=0;c.w=100;c.h=100;msGeo(c);msCambio();}
  else if(a==='quitaimg'&&c){c.nid='';msOv();msInsp();msCambio();}
  else if(a==='llena'&&c){c.x=0;c.y=0;c.w=100;c.h=100;msGeo(c);msInsp();msCambio();}
  else if(a==='confondo'&&c){c.fondo=b.checked?(c.tipo==='dados'?'#1d3a2b':'#000000'):'';msInsp();msCambio();}
  else if(a==='nueva'){const vaciar=()=>{Object.assign(MS,msNormEsc({aspecto:MS.aspecto}),{sel:null});msBarra();msOv();msInsp();msCambio();};if(!MS.capas.length)vaciar();else Dlg.si(T('¿Vaciar la escena actual? Las plantillas guardadas no se tocan.'),{peligro:true,aceptar:T('Vaciar')}).then(ok=>{if(ok)vaciar();});}
  else if(a==='plcargar'||a==='plrapida'){
    const v=a==='plrapida'?b.dataset.v:($('#ms-pl')||{}).value||'';let e=null;
    if(v.startsWith('u:')){const p=MS.pl.find(x=>x.id===v.slice(2));e=p&&p.esc;if(p&&!e.nombre)e.nombre=p.nombre;}
    else if(v.startsWith('e:')){const x=msEj()[+v.slice(2)];e=x&&{nombre:x[0],aspecto:MS.aspecto,...x[1]};}   // la proporción es de la pantalla: un ejemplo no la cambia
    if(!e)return;
    const cargar=()=>{Object.assign(MS,msNormEsc(JSON.parse(JSON.stringify(e))));MS.sel=null;msBarra();msOv();msInsp();msCambio();toast(T('Plantilla cargada'));};
    if(!MS.capas.length)return cargar();
    Dlg.si(T('Cargar la plantilla sustituye la escena que tienes preparada. ¿Seguir?'),{aceptar:T('Cargar')}).then(ok=>{if(ok)cargar();});return;
  }
  else if(a==='plguardar'){
    const nombre=MS.nombre.trim();if(!nombre){toast(T('Ponle un nombre a la escena para guardarla'));return;}
    const esc=msNormEsc({...msSnap(),nombre});
    const ya=MS.pl.find(x=>x.nombre.toLowerCase()===nombre.toLowerCase());
    if(ya){ya.esc=esc;ya.nombre=nombre;}else{if(MS.pl.length>=50){toast(T('Demasiadas plantillas'));return;}MS.pl.unshift({id:msId(),nombre,esc});}
    msPlSave();msPlSel();const s=$('#ms-pl');if(s)s.value='u:'+(ya||MS.pl[0]).id;toast(T('Plantilla guardada'));
  }
  else if(a==='plborrar'){
    const v=($('#ms-pl')||{}).value||'';if(!v.startsWith('u:'))return toast(T('Solo se borran tus plantillas, no los ejemplos'));
    const p=MS.pl.find(x=>x.id===v.slice(2));if(!p)return;
    Dlg.si(T('¿Borrar la plantilla?')+' '+p.nombre,{peligro:true,aceptar:T('Borrar')}).then(ok=>{if(!ok)return;MS.pl=MS.pl.filter(x=>x!==p);msPlSave();msPlSel();toast(T('Plantilla borrada'));});
  }
}
(function msInit(){
  const v=$('#mm-pantalla');if(!v)return;   // la página «Pantalla del máster» del libro Mesa del máster (antes #view-mesa)
  v.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();msEnviar(false);}});
  v.addEventListener('keydown',e=>{if(e.target.id==='ms-dn'&&e.key==='Enter'){e.preventDefault();msTirar(!msVivo());}
    if(e.target.dataset&&e.target.dataset.web==='q'&&e.key==='Enter'){e.preventDefault();MS.web.q=e.target.value.slice(0,60);msWebBuscar();}});
  v.addEventListener('click',e=>{const b=e.target.closest('[data-ms]');if(b&&b.type!=='checkbox'&&b.tagName!=='SELECT')msAct(b.dataset.ms,b);});
  v.addEventListener('change',e=>{
    const t=e.target;
    if(t.dataset.msup!==undefined){msSubir(t.files[0]);t.value='';return;}
    if(['confondo','tacmt','tacver'].includes(t.dataset.ms))return msAct(t.dataset.ms,t);
    if(t.dataset.ms==='mpant')return msAct('mpant',t);
    if(t.dataset.web==='solo0'){MS.web.solo0=t.checked;return;}
    if(t.dataset.msg==='live'){MS.live=t.checked;if(MS.live&&msVivo())msEnviar(true);return;}
    if(t.dataset.msf&&(t.tagName==='SELECT'||t.type==='checkbox')){msCampo(t);msOv();msInsp();msCambio();if(['fuente','visual'].includes(t.dataset.msf)&&t.value==='archivo')msAudiosCarga();if(MS.ambOn&&['fuente','archivo'].includes(t.dataset.msf))ambPrueba(true);}
  });
  v.addEventListener('input',e=>{
    const t=e.target;
    if(t.id==='mp-tt'){try{Store.set('mesa-telon-t',t.value);}catch{}const S=window.__AppShell;
      for(const n of (mesaEst.abiertas||[]))if(mesaVent(n).telon&&S&&S.mesa)mesaEnvia({tipo:'telon',activo:true,texto:t.value||T('Empezamos enseguida'),ventana:n});return;}
    if(t.dataset.mt){msTokCampo(t);return;}
    if(t.dataset.web==='q'){MS.web.q=t.value.slice(0,60);return;}
    if(t.dataset.msq!==undefined){MS.q=t.value;msBiblio();return;}
    if(t.dataset.msg){const k=t.dataset.msg;if(k==='nombre')MS.nombre=t.value.slice(0,80);else if(k==='fondo')MS.fondo=msCol(t.value,'#0b0a09');else if(k==='fundido')MS.fundido=msNum(t.value,0,3000,400);else if(k==='fondo2')MS.fondo2=msCol(t.value,'#3a2a1a');else if(k==='ang')MS.ang=msNum(t.value,0,360,180);else if(k==='fnid'){MS.fnid=t.value;msBarra();}else if(k==='fajuste')MS.fajuste=t.value==='contener'?'contener':'cubrir';else if(k==='aspecto'){MS.aspecto=['16:9','auto','21:9','16:10','4:3'].includes(t.value)?t.value:'16:9';msMarco();}else if(k==='ftipo'){MS.fondo2=t.value==='degradado'?(MS.fondo2||'#3a2a1a'):'';msBarra();}else if(k==='prop')MS.prop=t.checked;if(k!=='live'){msResPon();msCambio();}return;}
    if(t.dataset.msf&&t.tagName!=='SELECT'&&t.type!=='checkbox'){const k0=t.dataset.msf,c0=msSelC();if(MS.prop&&c0&&(k0==='w'||k0==='h')){const r=c0.w/c0.h,v=msNum(t.value,1,200,c0[k0]),o=k0==='w'?'h':'w',nv=Math.round((k0==='w'?v/r:v*r)*10)/10;c0[o]=Math.min(200,Math.max(1,nv));const oi=document.querySelector('[data-msf="'+o+'"]');if(oi)oi.value=c0[o];}
      const c=msCampo(t);if(!c)return;if(c.tipo==='cuentas'&&(k0==='nombre'||k0==='min'))msCuentaSync(c,k0);if(['x','y','w','h'].includes(t.dataset.msf))msGeo(c);else if(t.dataset.msf==='titulo'||t.dataset.msf==='rot'||t.dataset.msf==='t'){const b=document.querySelector('#ms-ov .msb[data-id="'+c.id+'"] .msb-tag');if(b)b.textContent=msNom(c);}msCambio();}
  });
  v.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.msdet;if(k&&e.target.isConnected)MS.det[k]=e.target.open;},true);   // los renglones abiertos siguen así al repintar
  /* mirando lo que ven los jugadores, tocar la escena (en la página izquierda) vuelve al borrador, para ver lo que se está cambiando */
  {const izq=$('#ms-izq'),vuelve=e=>{if(MS.ver!=='viva'||!(e.target instanceof Element))return;const b=e.target.closest('[data-ms]'),d=e.target.dataset;
    if(e.type==='input'?d.msf||d.msg||d.mt:b&&!['tab','dadd','dborrar','tirar'].includes(b.dataset.ms))msVer('borrador');};
    izq.addEventListener('click',vuelve,true);izq.addEventListener('input',vuelve,true);}
  /* arrastrar y redimensionar con el puntero; con el teclado, las flechas mueven (Mayús: de 5 en 5) */
  let dr=null;
  const sn=(v,pts)=>{let m=0.5*Math.round(v*2),d=1.4;for(const p of pts){if(Math.abs(v-p)<d){d=Math.abs(v-p);m=p;}}return m;};
  $('#ms-ov').addEventListener('pointerdown',e=>{
    const b=e.target.closest('.msb');if(!b||e.button!==0)return;
    const c=msCapa(b.dataset.id);if(!c)return;
    if(MS.sel!==c.id)msSelecciona(c.id);
    dr={c,b,h:(e.target.closest('.msb-h')||{dataset:{}}).dataset.h||'move',sx:e.clientX,sy:e.clientY,x:c.x,y:c.y,w:c.w,hh:c.h,r:$('#ms-ov').getBoundingClientRect(),alt:e.altKey};
    try{b.setPointerCapture(e.pointerId);}catch{}
    e.preventDefault();
  });
  $('#ms-ov').addEventListener('pointermove',e=>{
    if(!dr)return;const {c,h,r}=dr,dx=(e.clientX-dr.sx)/r.width*100,dy=(e.clientY-dr.sy)/r.height*100,fr=!e.altKey;
    if(h==='move'){
      let x=dr.x+dx,y=dr.y+dy;
      if(fr){const ax=[sn(x,[0])-x,sn(x+c.w,[100])-(x+c.w),sn(x+c.w/2,[50])-(x+c.w/2)].sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
        const ay=[sn(y,[0])-y,sn(y+c.h,[100])-(y+c.h),sn(y+c.h/2,[50])-(y+c.h/2)].sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
        x+=Math.abs(ax)<1.4?ax:0;y+=Math.abs(ay)<1.4?ay:0;}
      c.x=Math.round(Math.min(150-c.w,Math.max(-50,x))*10)/10;c.y=Math.round(Math.min(150-c.h,Math.max(-50,y))*10)/10;
    }else{
      let x=dr.x,y=dr.y,w=dr.w,hh=dr.hh;
      if(h.includes('e'))w=dr.w+dx;if(h.includes('w')){w=dr.w-dx;x=dr.x+dx;}
      if(h.includes('s'))hh=dr.hh+dy;if(h.includes('n')){hh=dr.hh-dy;y=dr.y+dy;}
      const prop=MS.prop!==e.shiftKey;
      if(prop){const sw=w/dr.w,sh=hh/dr.hh;let s=Math.abs(sw-1)>=Math.abs(sh-1)?sw:sh;s=Math.max(s,3/dr.w,3/dr.hh);w=dr.w*s;hh=dr.hh*s;x=h.includes('w')?dr.x+dr.w-w:dr.x;y=h.includes('n')?dr.y+dr.hh-hh:dr.y;}
      if(fr&&!prop){if(h.includes('e'))w=sn(x+w,[100,50])-x;if(h.includes('s'))hh=sn(y+hh,[100,50])-y;if(h.includes('w')){const nx=sn(x,[0,50]);w+=x-nx;x=nx;}if(h.includes('n')){const ny=sn(y,[0,50]);hh+=y-ny;y=ny;}}
      if(w<3){if(h.includes('w'))x-=3-w;w=3;}if(hh<3){if(h.includes('n'))y-=3-hh;hh=3;}
      c.x=Math.round(x*10)/10;c.y=Math.round(y*10)/10;c.w=Math.round(w*10)/10;c.h=Math.round(hh*10)/10;
    }
    msGeo(c);
  });
  const fin=()=>{if(dr){dr=null;msCambio();}};
  $('#ms-ov').addEventListener('pointerup',fin);$('#ms-ov').addEventListener('pointercancel',fin);
  $('#ms-ov').addEventListener('keydown',e=>{
    const b=e.target.closest('.msb');if(!b)return;const c=msCapa(b.dataset.id);if(!c)return;
    const st=e.shiftKey?5:1,d={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
    if(d){e.preventDefault();c.x=Math.round((c.x+d[0])*10)/10;c.y=Math.round((c.y+d[1])*10)/10;msGeo(c);msCambio();}
    else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();msAct('del',b);}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();msSelecciona(c.id);}
  });
  $('#ms-ov').addEventListener('dragover',e=>{if([...(e.dataTransfer?e.dataTransfer.types:[])].includes('Files'))e.preventDefault();});
  $('#ms-ov').addEventListener('drop',e=>{const f=e.dataTransfer&&e.dataTransfer.files[0];if(f){e.preventDefault();msSubir(f);}});
  $('#ms-ov').addEventListener('click',e=>{if(e.target.id==='ms-ov'){MS.sel=null;document.querySelectorAll('#ms-ov .msb').forEach(b=>b.classList.remove('sel'));msInsp();}});
})();
function msCampo(t){
  const c=msSelC();if(!c)return null;const k=t.dataset.msf;
  const v=t.dataset.t==='n'?(t.value!==''&&Number.isFinite(+t.value)?+t.value:c[k]):t.type==='checkbox'?t.checked:t.value;
  const n=msNorm({...c,[k]:v});if(!n)return c;c[k]=n[k];
  if(c.tipo==='iniciativa'&&k==='orient')Object.assign(c,c.orient==='h'?MS_INI_H.arriba:MS_INI_V);   // cada disposición nace con su proporción
  if(c.tipo==='nota'&&k==='fondo')c.color='';   // la tinta que toca al fondo nuevo
  return c;
}
/* la iniciativa horizontal es una franja baja y ancha; la vertical, una columna */
const MS_INI_H={arriba:{x:2,y:2,w:96,h:20},abajo:{x:2,y:78,w:96,h:20}},MS_INI_V={x:3,y:4,w:28,h:92};
var mesaEscIni=false;
const mesaEscIniOn=()=>(mesaEscIni&&mesaEst.que==='escena')||msVivas().some(c=>c.visible&&(c.tipo==='iniciativa'||c.tipo==='turno'));   // en la ventana 1 o en la escena de cualquier otra
let lastTurnKey=null,lastTurnMapa=null;
export function _set_lastTurnKey(v){return lastTurnKey=v;}
export function _set_lastTurnMapa(v){return lastTurnMapa=v;}
export function _set_mesaEscIni(v){return mesaEscIni=v;}
export {msTirar,mesaResultado,msAct,msCampo,MS_INI_H,MS_INI_V,mesaEscIni,mesaEscIniOn,lastTurnKey,lastTurnMapa};
