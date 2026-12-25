import '../personajes/inventario.js';
import {$,esc,uid} from './utilidades-iniciales.js';
import {allBest,safe,tkey,tpl} from '../compendio/bestiario-datos.js';
import {save,state} from '../combate/estado-combate.js';
import {commit,d20,log,toast,todasCriaturas} from '../combate/combate.js';
import {PJ_ADV,pjVentaja,sbHTML} from '../compendio/ficha-criatura.js';
import {dadosBandeja,dadosBandejaOn,dadosCuenta} from '../dados/dados-bandeja.js';
import {tiradaDeDados} from '../dados/historial-tiradas.js';
import {render} from '../combate/combate-render.js';
import {_set_mesaIni,mesaEst,mesaSendIni} from '../mesa/mesa-estudio.js';
import {msInsp} from '../mesa/mesa-estudio-inspector.js';
import {compFind,objPeso} from '../compendio/bestiario.js';
import {addFromTpl,gvAct,syncModalOpen} from '../compendio/compendio-dar.js';
import {undo} from '../combate/combate-acciones.js';
import {mesaFijaEnvia,mtFijaDe,mtMenuAbre,mtRetomar} from '../combate/mapas-tacticos.js';
import {xeAsegura} from '../combate/exploracion.js';
import {mods,modTable} from '../compendio/modulos.js';
import {_set_PARTY,fold,PARTY,PRESETS,presetsIndividuales,saveParty,savePresets,spLanza,SPELLS,spOpciones} from '../compendio/conjuros-datos.js';
import {_set_GRP,addPC,addPcInv,addPcSpell,grpAct,loadEncounter,openJug,pcInv,pcSpells,renderEnc,renderParty,renderPcInv,renderPcSpells,saveEncounter} from '../campana/grupos-campana.js';
import {_set_tbSel,saveTables,TABLES,tbAct,tbRoll} from '../compendio/tablas.js';
import {mdAct,renderRev,rvAct} from '../compendio/modulos-pantalla.js';
import {cmTb,compList} from '../compendio/compendio.js';
import {invAct} from '../personajes/inventario.js';
import {grIrCampanaMarca} from '../portada/portada-barra-y-vida.js';
import {libroCierra} from '../libro/libro-transiciones.js';
import {curView,safeApply} from '../compendio/compendio-rutas.js';
import {esJug,PJ_VISTO,pjAvisos,refreshCompView} from './jugador.js';
import {_set_campDelPend,_set_CP,anQuita,_set_cpBorr,_set_cpDirty,_set_cpEdit,_set_cpFocus,_set_cpPinArm,_set_cpTab,campDelPend,CP,cpCartaImg,cpEdit,cpEscAb,cpEscIdNuevo,cpEscKey,cpEscMueve,cpPlanVe,cpFirma,cpFlush,cpGet,cpPinArm,cpSel,cpSoon,cpTipo,cpToday,cpZoom} from '../campana/campana-datos.js';
import {_set_pjEdit,_set_pjModo,_set_pjRest,cambiosPuerta,PJ,PJC,pjCargado,pjDatosClase,pjLoad,pjLvl,pjRasgosNivel,pjRest,PJROL,pjSel,pjStatM,pjEq} from '../personajes/personajes-motor.js';
import {pjInvCont,pjInvCqAct} from '../diario/diario-datos.js';
import {cjRender,pjAbrirNuevo,pjCambiarEstado,pjCommit,pjCriterio,pjCtx,pjEntregar,pjGet,pjLiberarDeCampana,pjPoliticas,pjQuitar,pjRender,pjUnir} from '../personajes/personajes.js';
import {_set_PJW,pjwNuevo} from '../personajes/creador-personaje.js';
import {_set_pjMetodo,pjMetodo,pjRecBloq,PJV,pjVista,pjVistaCierra,pjwAct,pjwPrefab,pjwRapido} from '../personajes/creador-metodo.js';
import {_set_grTabElegida,_set_pjTab,PJ_ABIERTO,pjEspecieDe,pjFormasCupo,pjMaesCupo,pjPrepSoloNivel,pjTab,pjTabs} from '../personajes/ficha-completa.js';
import {_set_pjMontSel,objEsLibro,pjInvOrd,pjInvOrdSet,pjLlenaCont,pjPesoDe} from '../personajes/ficha-inventario.js';
import {pjLibroAcc} from '../personajes/ficha-libro.js';
import {_set_pjIncSalta,pjCerrar,pjDecAbrir,pjDecTope,pjExp,pjExportHTML,pjFin,pjImportHTML,pjLevelAbrir,pjLevelHTML,pjLvCand,pjLvND,pjLvSel,pjModal,pjReplicaComunes,pjmPinta,pjNuevaCopia,pjFaltanPool,pjGuardaPool,pjListaPide,pjN1Faltan,PJ_DEC_LISTA,pjRecEspHTML} from '../personajes/ficha-ventanas.js';
import {evCarta,evManual,evReloj} from '../campana/eventos.js';
import {_set_epDraft,_set_epEvHits,_set_epSel,cpRenderList,epAddMon,epDraft,epEvHits,epEvNuevo,epGenerar,epGuardar,epHits,epLanzar,epLanzarYa,epRender,epRenderDet,epRowFromMon,epSel,lanzGuardar} from '../campana/campana.js';
import {cpEvDesdeEscena,cpFmQuita,cpFmReloj,cpNew,cpRenderDet,juegoAct,juegoNotaPJ} from '../campana/sesion-en-juego.js';
import {hbAct} from '../compendio/reglas.js';
import {itAct} from '../compendio/crear-contenido.js';
import {campMarca,campModDe,campModSuelta} from '../compendio/modulo-campana.js';
import {prtGen,prtHoja,prtImprimir,prtOpciones,prtSesion,prtVista,prtVistaCierra} from './impresion.js';
import {audAnadir,audCarga,audGuarda,audRender,bkBajar} from '../cuenta/copias.js';
import {cpSesNuevaHTML,pjRelojPregunta,sesMundo,sesAbre,sesActuar,sesCierra,simCopia,simHTML,simImporta} from '../campana/sesiones-y-reloj.js';
import {cioAct} from '../campana/campana-io.js';
import {grEfecto,grEfectosPon,grFichaOn,lkBloquear,lkGuardar,lkGuardarPin,lkPrefs,PREFS,relActuar} from './descansos-bloqueo-y-aspecto.js';
import {_set_grPgVa,grIrClave,grPasaTab,grReparte,grVista,grVistaAbre,grVistaCierra,grVistaPuede,grVistaSale} from '../personajes/grimorio-ficha.js';
import {acOpen,campCerrar,campOpen,pzHash,pzNorm,renderCamps,SB,SB_USER,scRun,scSoltar,scVincular} from '../cuenta/campanas-cuentas-y-sincronizacion.js';
import {scForzar} from '../cuenta/control-versiones.js';
import {acAct,scInvCarga,scInvCrear,scTraer} from '../cuenta/invitaciones-y-acceso.js';
import {catAct} from '../cuenta/catalogo-comunidad.js';
import {grEstanteria} from '../portada/portada-estanteria.js';
import {PJS,pjsCargar} from '../personajes/personajes-sync.js';
import {partidasPendientes} from '../combate/partida-encuentro.js';   // va después en la cadena (js/main.js), pero ya está en la pila al evaluar este: solo se usa al pulsar
import {mesaEnvia} from '../mesa/mesa-envio.js';
/* Borrar una campaña: el personaje de un jugador que en la cuenta vuelve a él (ni es mío ni lo creé yo) sale de este dispositivo en vez de quedarse
   aquí como libre (el máster deja de poder leerlo). Misma regla que la sincronización de personajes para no borrar de la cuenta lo ajeno. */
/* Tirada suelta de la hoja (elixir, curación de un rasgo…): por la bandeja, o al azar si está apagada. → total, o null si se cancela */
function pjTiraDado(qty,caras,mod,quien,etq,boton){
  if(!dadosBandejaOn()){let t=mod||0;for(let i=0;i<qty;i++)t+=1+Math.floor(Math.random()*caras);return Promise.resolve(t);}
  return dadosBandeja({grupos:[{qty,sides:caras}],mod:mod||0,quien,etq,tipo:'otra',boton}).then(R=>R?R.vals[0].reduce((s,x)=>s+x,0)+(mod||0):null);
}
/* El texto de cada opción de clase del compendio (invocaciones, metamagia, infusiones…): {nombre: texto} */
function pjOpcTxt(){const o={};try{for(const r of compList('rasgos',true))if(r&&r.tipo==='Opción de clase')o[r.base||r.n]=r.d||'';}catch{}for(const x of pjReplicaComunes())if(!o[x.n])o[x.n]=x.d||'';return o;}
function campPjAjeno(f){
  const yo=SB_USER&&SB_USER.id;if(!yo||!f)return false;
  try{pjsCargar();}catch{return false;}
  const M=PJS.m[f.id];return !!M&&!!M.d&&M.d!==yo&&M.cp!==yo;
}
/* Resumen del diálogo de borrar campaña: qué se borra (lo que cuelga solo de la campaña, con cuántos hay) y qué se conserva (los personajes) */
function campBorrarResumenHTML(id,propia){
  const C=Store.campaigns,lee=k=>{try{return JSON.parse(C.readIn(id,k)||'null');}catch{return null;}},n=v=>Array.isArray(v)?v.length:0;
  const pl=(c,u,m)=>c+' '+T(c===1?u:m);
  if(id===C.active())try{cpFlush();}catch{}
  let notas=[];try{notas=Notas.cargar(C.readIn(id,'camp-notes-v1'));}catch{}
  const ses=notas.filter(x=>x.tipo==='sesion').length,dia=notas.filter(x=>x.tipo==='diario').length,prep=notas.length-ses-dia;
  const enc=n(lee('combat-presets-v1')),grp=n(lee('combat-party-v1')),grs=n(lee('camp-grupos-v1')),tr=lee('combat-tracker-v1');
  const comb=!!tr&&typeof tr==='object'&&((Array.isArray(tr.creatures)&&tr.creatures.length>0)||!!tr.active);
  const hb=lee('camp-homebrew-v1'),reglas=!!hb&&typeof hb==='object'&&Object.keys(hb).some(k=>k!=='v');
  const se=[];
  if(ses)se.push(pl(ses,'sesión','sesiones'));
  if(dia)se.push(pl(dia,'entrada del diario de campaña','entradas del diario de campaña'));
  if(prep)se.push(pl(prep,'nota de preparación (PNJ, lugares, misiones…)','notas de preparación (PNJ, lugares, misiones…)'));
  if(enc)se.push(pl(enc,'encuentro','encuentros'));
  if(comb)se.push(T('el combate en curso y sus mapas tácticos'));
  if(grp)se.push(pl(grp,'miembro del grupo','miembros del grupo'));
  if(grs)se.push(pl(grs,'grupo (aliados, rivales…)','grupos (aliados, rivales…)'));
  if(reglas)se.push(T('las reglas de la casa de la campaña'));
  se.push(T('el reloj, la configuración y las notas del máster sobre cada personaje'));
  const cu={ajenos:0};let pj=0;try{pj=pjLiberarDeCampana(id,{solo:true,ajeno:propia?campPjAjeno:null,cuenta:cu});}catch(e){console.error(e);}
  const aj=cu.ajenos;
  const co=[];
  co.push(pj?pl(pj,'personaje: pasa a «Mis personajes», sin campaña, con su ficha, su progreso y su diario','personajes: pasan a «Mis personajes», sin campaña, con su ficha, su progreso y su diario'):T('Los personajes no se borran nunca: si alguno estaba en esta campaña, pasa a «Mis personajes», sin campaña.'));
  if(aj)co.push(pl(aj,'personaje de un jugador: sigue siendo suyo, sin campaña (deja de verse aquí)','personajes de tus jugadores: siguen siendo suyos, sin campaña (dejan de verse aquí)'));
  if(propia)co.push(T('En la cuenta, los diarios de personaje se guardaban con la campaña: se conservan en los dispositivos donde ya estén.'));
  const li=a=>'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  return '<p><b>'+esc(T('Se borra para siempre'))+'</b></p>'+li(se)+'<p><b>'+esc(T('Se conserva'))+'</b></p>'+li(co);
}
function extraAct(act,b,c,e){
  if(act.startsWith('pj')&&act!=='pjtab'&&act!=='pjrevivir'&&act!=='pjmuertenota'&&b.closest&&b.closest('.pjsheet')&&pjSel){   // ficha de un personaje muerto: bloqueada
    const s=pjGet(pjSel);if(s&&Ficha.muerto(s.f)){toast(T('Personaje muerto: la ficha está bloqueada. Solo se puede ver el inventario.'));return;}}
  if(act.startsWith('rv')){rvAct(act,b);return;}
  if(act.startsWith('inv')){invAct(act);return;}
  if(act.startsWith('md')){mdAct(act,b);return;}
  if(act.startsWith('cat')){catAct(act,b);return;}
  if(act.startsWith('ac')){acAct(act,b);return;}
  if(act.startsWith('tb')){tbAct(act,b);return;}
  if(act.startsWith('gv')){gvAct(act,b);return;}
  if(act.startsWith('grp')){grpAct(act,b);return;}
  if(act==='hbref'||act==='hbcamp'){hbAct(act,b);return;}
  if(act.startsWith('it')){itAct(act,b);return;}
  const pcOf=()=>PARTY.find(x=>x.id===b.dataset.id);
  switch(act){
    case 'cmtbhtml':{   // tabla de dados (HTML): se tira el dado de su cabecera y sale la fila cuyo rango lo contiene
      const tb=b.closest('.inline')?.nextElementSibling,o=b.parentElement.querySelector('.cmtbres');if(!tb||!o)break;
      const die=+(tb.querySelector('th')?.textContent.match(/d(\d+)/)||[])[1];if(!die)break;
      const r=1+Math.floor(Math.random()*die);let res='';
      for(const tr of tb.querySelectorAll('tr')){if(!tr.querySelector('td'))continue;const tds=[...tr.children].map(c=>c.textContent.trim()),n=(tds[0].match(/\d+/g)||[]).map(Number);if(!n.length)continue;
        const a=n[0]||die,z=n.length>1?(n[n.length-1]||die):a;if(r>=a&&r<=z){res=tds.slice(1).filter(Boolean).join(' - ');break;}}
      o.textContent=r+' → '+(res||'(sin resultado)');break;}
    case 'cmtbroll':{const x=compList('tablas').find(t=>t.n===b.dataset.n);if(!x)break;const r=tbRoll(cmTb(x)),o=b.parentElement.querySelector('.cmtbres');if(o)o.textContent=r.text||'(vacío)';break;}
    case 'cmtbclone':{const md=mods().list.find(m=>m.id===b.dataset.mid),x=md&&(md.tablas||[]).find(t=>String(t.n)===b.dataset.n);if(!x)break;
      const tb=modTable(x,0,null);if(!tb)break;tb.id=uid();delete tb._mod;TABLES.push(campMarca(tb));saveTables();_set_tbSel(tb.id);
      toast(T('Copia propia creada en Tablas: corrígela allí y la del libro dejará de salir pendiente'));try{renderRev();}catch{}try{refreshCompView();}catch{}break;}
    case 'openparty':location.hash='jugadores';break;
    // el renglón «Efectos» del catálogo: lo mismo que el interruptor de la cabecera (grEfectosPon) y repinta la portada con el estado nuevo
    case 'grefectos':grEfectosPon(PREFS.efectos===false);if(b.closest&&b.closest('#gr-estanteria'))try{grEstanteria();}catch(err){console.warn('grEstanteria',err);}break;
    case 'gocombate':location.hash='#combate';break;
    case 'campopen':campOpen(b.dataset.grcamp);break;   // tanda 4: a la página «Campañas» del libro Mesa del máster
    case 'cfgtoggle':$('#cfgbtn').click();break;
    case 'sumclose':state.summary=null;save();render();break;
    case 'toastundo':$('#toast').classList.remove('show','act');undo();break;
    case 'pfopen':document.dispatchEvent(new CustomEvent('hdm-pfir'));break;   // tanda 3b: las Preferencias son una sección de la página Cuenta del libro Mesa del máster (pfIr, js/mesa/mesa-master.js: la página, desplazada hasta ellas y con el foco en su título; pfPinta las rellena)
    case 'qrclose':$('#qrmodal').hidden=true;syncModalOpen();break;
    case 'sesstart':case 'seshoy':case 'sesgo':case 'sesend':case 'sesfin':case 'sesini':case 'sespausa':case 'sesreanuda':sesActuar(act,b.dataset.id);break;
    case 'relabrir':case 'relcorto':case 'rellargo':case 'relsum':case 'relrest':case 'relcal':case 'relclima':case 'relinit':relActuar(act);break;
    case 'sesclose':sesCierra();break;
    case 'sesimport':if(!esJug())sesAbre('Importar sesión',simHTML());break;
    case 'simgo':simImporta();break;
    case 'cioexporta':case 'cioabre':case 'ciorevisa':case 'cioimporta':cioAct(act);break;   // importar y exportar la campaña (campana-io.js)
    case 'simcopia':simCopia();break;
    case 'simej':bkBajar(JSON.stringify(SesionIO.ejemplo(),null,2),'sesion-ejemplo.json');break;
    case 'simabrir':{sesCierra();location.hash=Notas.href({tipo:'sesion',id:b.dataset.id});break;}
    case 'pzprobar':{const bx=b.closest('.pzbox'),r=$('#pz-res'),v=pzNorm(($('#pz-in')||{}).value);if(!bx||!r)break;
      if(!v){r.className='pzres';r.textContent=T('Escribe algo para probar');break;}
      const ok=pzHash(v,bx.dataset.sal)===bx.dataset.hash;r.className='pzres '+(ok?'ok':'no');r.textContent=T(ok?'¡Correcto!':'No es eso. Inténtalo de nuevo');break;}
    case 'sesjuego':{_set_cpTab('juego');location.hash='#campana/sesion/'+b.dataset.id;if(curView()==='campana')cpRenderDet();break;}
    case 'jprev':case 'jnext':case 'jgo':case 'jadd':case 'jlugmover':case 'jlugno':juegoAct(act,b);break;
    case 'jnpj':case 'jnadd':case 'jndel':case 'jnficha':juegoNotaPJ(act,b);break;
    case 'cptab':{cpFlush();_set_cpTab(b.dataset.t);cpRenderDet();break;}
    case 'cpplan':cpPlanVe(b.dataset.p);break;   // partes del plan de la sesión (Guion, Escenas, Implicados, Pendientes): solo se muestra otro panel, sin repintar
    case 'sesprint':{const it=cpSel&&cpGet(cpSel);if(it&&it.tipo==='sesion'){cpFlush();
      prtVista('Imprimir la sesión',prtOpciones(it),()=>{const sel={};document.querySelectorAll('[data-prts]').forEach(c=>{sel[c.dataset.prts]=c.checked&&!c.disabled;});return prtSesion(it,sel,+($('#prts-n')||{}).value);});}break;}
    case 'sesprintgo':{const it=cpGet(b.dataset.id);if(!it)break;const sel={};document.querySelectorAll('[data-prts]').forEach(c=>{sel[c.dataset.prts]=c.checked&&!c.disabled;});
      const h=prtSesion(it,sel,+($('#prts-n')||{}).value);prtVistaCierra();sesCierra();if(!h){toast(T('No hay nada que imprimir'));break;}prtImprimir(h);break;}
    case 'pjprint':{const s=pjGet(pjSel);if(s){const h='<section class="prts">'+prtHoja(s.f)+'</section>';
      prtVista('Vista previa','<div class="inline"><button type="button" class="btn primary" data-act="prtvgo">'+esc(T('Imprimir'))+'</button><button type="button" class="btn ghost" data-act="prtvclose">'+esc(T('Cancelar'))+'</button></div>',()=>h);}break;}
    case 'prtvgo':{const h=prtGen&&prtGen();prtVistaCierra();if(h)prtImprimir(h);break;}
    case 'prtvclose':prtVistaCierra();break;
    case 'pjprintblank':prtImprimir('<section class="prts">'+prtHoja(null)+'</section>');break;
    case 'cpsesnueva':{   // A7: «Crear sesión» del diálogo «+ Nueva sesión» (sustituye al calendario): planeada en la fecha pedida, y se abre su entrada
      if(esJug())break;   // el jugador no planea sesiones
      const f=($('#ses-nf')||{}).value||'';if(!/^\d{4}-\d{2}-\d{2}$/.test(f)){toast(T('Indica la fecha de la sesión'));try{$('#ses-nf').focus();}catch{}break;}
      const nom=(($('#ses-nn')||{}).value||'').trim()||'Sesión '+(CP.filter(i=>i.tipo==='sesion').length+1);
      const it=cpNew('sesion',nom);it.campos.fecha=f;_set_cpDirty(true);cpFlush();sesCierra();_set_cpFocus(true);_set_cpEdit(true);location.hash=Notas.href(it);break;}
    case 'safetoggle':{try{Store.set('modo-seguro',Store.get('modo-seguro')==='1'?'':'1');}catch(e){}safeApply();toast(safe()?'Modo seguro activado: se ocultan PG, CA y estadísticas de las criaturas':'Modo seguro desactivado');break;}
    case 'lock':lkBloquear();break;
    case 'audopen':audRender();$('#audmodal').hidden=false;syncModalOpen();break;
    case 'audclose':$('#audmodal').hidden=true;syncModalOpen();try{const v=$('#mm-pantalla');if(v&&!v.closest('[hidden]'))msInsp();}catch{}break;   // la Pantalla del máster abierta (antes #view-mesa)
    case 'audadd':audAnadir();break;
    case 'audquitar':{const a=audCarga();a.splice(+b.dataset.i,1);audGuarda(a);audRender();break;}
    case 'lkset':lkGuardarPin();break;
    case 'lkclear':lkGuardar({pin:null,on:false});lkPrefs();toast(T('PIN quitado'));break;
    case 'cpnew':{if(cpTipo==='sesion'){if(!esJug())sesAbre('Nueva sesión',cpSesNuevaHTML());break;}   // A7: la sesión nueva pide su fecha
      const it=Notas.nuevo(cpTipo,'');if(!it)break;if(cpTipo==='diario')it.campos.fecha=cpToday();if(cpTipo==='evento')it.campos.fecha=sesMundo();_set_cpBorr({it,ini:cpFirma(it)});   // el evento nuevo empieza en la fecha del reloj (si lo hay)   // D6: borrador hasta que se escriba algo
      _set_cpFocus(true);_set_cpEdit(true);location.hash=Notas.href(it);break;}
    case 'cpencload':{const p=PRESETS.find(x=>x.id===b.dataset.id);if(p){xeAsegura('combate');loadEncounter(p);}break;}
    case 'cpencloadind':{if(esJug())break;const p=presetsIndividuales().find(x=>x.id===b.dataset.id);if(p){xeAsegura('combate');loadEncounter(p);}break;}   // un encuentro individual (de «local») desde Encuentros
    // retomar el combate sin terminar de un encuentro (de la campaña o individual): los mismos avisos que «Retomar» del combate; si sale, al combate
    case 'retomarid':{if(esJug())break;const x=partidasPendientes().find(y=>y.preset.id===b.dataset.id);
      if(!x){toast('Esa partida ya no existe',5000);break;}
      const r=mtRetomar(x);if(r.ok&&curView()!=='combate')location.hash=MapasTacticos.modo(state);break;}
    case 'epplantilla':{if(esJug())break;const p=PRESETS.find(x=>x.id===b.dataset.id);if(!p||!p.auto)break;   // el temporal se queda como encuentro a mano (con su partida, si la tiene)
      delete p.auto;savePresets();epRender();toast('«'+p.n+'» guardado como plantilla');break;}
    case 'mesaini':{if(!window.__AppShell)break;
      {const f=state.mapasTacticos.find(x=>x.id===state.mapaFoco);
        if(f&&f.mesa==='fija'){mesaFijaEnvia(f.id,true);toast(`Orden de «${f.nombre}» en la ventana ${f.ventana}`);break;}   /* mapa de mesa fija: abre y muestra solo su ventana */
        const o=mtFijaDe(1);if(o){toast(`La ventana 1 la tiene fijada «${o.nombre}»: cambia su ajuste de mesa o fija este mapa en otra ventana`,6000);break;}}
      _set_mesaIni(true);mesaEst.que='iniciativa';mesaEst.congelado=false;mesaSendIni(true);toast('Orden de iniciativa en la mesa');break;}
    case 'cpzoom':{const it=cpGet(cpSel);if(it&&it.img)cpZoom(it);break;}
    case 'cpmesa':{const it=cpGet(cpSel),src=it&&(it.img||(it.tipo==='handout'&&it.texto?cpCartaImg(it):''));if(!window.__AppShell||!src)break;_set_mesaIni(false);mesaEst.que='imagen';mesaEst.titulo=it.nombre;mesaEst.congelado=false;mesaEnvia({tipo:'imagen',src,titulo:it.nombre});toast('Mostrado en la mesa');break;}
    case 'cpmesaclear':{if(!window.__AppShell)break;_set_mesaIni(false);mesaEst.que='nada';mesaEst.congelado=false;mesaEnvia({tipo:'limpiar'});toast('Mesa limpia');break;}
    case 'encnew':location.hash='campana/encuentros';_set_epDraft({id:null,n:'',rows:[],eventos:[]});_set_epSel(null);epRender();break;
    case 'epadd':{const m=epHits[+b.dataset.i];if(m)epAddMon(m);break;}
    case 'eprm':epDraft.rows.splice(+b.dataset.i,1);epRenderDet();break;
    case 'epgen':epGenerar();break;
    case 'pjw':pjwAct(b);break;
    case 'msapis':acOpen('apis');break;
    case 'pjnew':pjAbrirNuevo();if(location.hash!=='#personajes')location.hash='personajes';pjRender();break;
    case 'pjcancel':_set_pjEdit(null);_set_PJW(null);_set_pjMetodo('');pjRender();break;
    case 'pjmet':_set_pjMetodo(b.dataset.v||'');if(pjMetodo==='std')_set_PJW(pjwNuevo());pjRender();window.scrollTo({top:0});break;
    case 'pjmetgo':pjwRapido();break;
    case 'pjprefab':pjwPrefab(+b.dataset.i);break;
    case 'pjvista':pjVista(+b.dataset.i);break;
    case 'pjvcerrar':pjVistaCierra();break;
    case 'pjvreclamar':{const i=PJV&&PJV.i;pjVistaCierra();if(i!=null)pjwPrefab(i);break;}
    case 'pjimport':_set_pjModo('importar');pjModal(T('Importar personaje'),pjImportHTML());break;
    case 'pjimpgo':{const txt=$('#pji-txt').value;let r=Ficha.importar(txt);
      if(!r.ok)r=Ficha.desdeRoliando(txt,n=>{const q=SPELLS[n.toLowerCase()];return q?{n:q.n,lv:q.lv}:null;});
      if(!r.ok){toast(T('El archivo no es una ficha válida'));break;}PJ.push(r.f);cambiosPuerta().aplicar({yaPuesto:true,origen:'creacion',efectos:['arreglo','persistir','combate','mesa']});pjCerrar();location.hash='personajes/'+r.f.id;
      toast(T('Personaje importado')+(r.avisos&&r.avisos.length?' · '+T('Sin importar')+': '+r.avisos.join(', '):''),r.avisos&&r.avisos.length?9000:undefined);break;}
    case 'pjclose':if(grVista&&b.closest('#grv'))grVistaCierra();else pjCerrar();break;   // en la página del Grimorio (encargo G), cerrar vuelve a la pestaña
    case 'pjlevel':pjLevelAbrir();break;
    case 'pjlvsug':{if(!pjLvl)break;const nd=pjLvND(),p=nd&&nd.pide.find(x=>x.id===b.dataset.id),s=pjGet(pjSel);if(!p||!s)break;const ok=new Set(pjLvCand(s.f,p).map(c=>c.v));pjLvl.pick[p.id]=(p.sug||[]).filter(n=>ok.has(n)).slice(0,p.n);pjmPinta(pjLevelHTML());break;}
    case 'pjlvroll':{if(!pjLvl)break;const L=pjLvl,d=Ficha.CLASES[L.c].d,pon=v=>{if(pjLvl!==L)return;L.pgm='dado';L.tirada=String(v);pjmPinta(pjLevelHTML());};   // la subida de nivel puede haberse cerrado mientras ruedan los dados
      if(!dadosBandejaOn()){pon(1+Math.floor(Math.random()*d));break;}
      const s=pjGet(pjSel);dadosBandeja({grupos:[{qty:1,sides:d}],quien:s?s.f.nombre:'',etq:T('dado de golpe'),tipo:'otra',boton:b}).then(R=>{if(R)pon(R.vals[0][0]);});break;}
    case 'pjlvgo':{const s=pjGet(pjSel);if(!s||!pjLvl)break;const L=pjLvl,op={c:L.c,hp:L.hp};
      const nd=pjLvND(),pide=nd?nd.pide.some(p=>p.t==='mejora'):([4,8,12,16,19].includes(Ficha.nivelClase(s.f,L.c)+1)||(Ficha.CLASES[L.c].mej||[]).includes(Ficha.nivelClase(s.f,L.c)+1));
      if(pide)op.mejora=L.modo==='dote'?{dote:L.dote}:L.modo==='2'?{[L.a1]:2}:(L.a1===L.a2?{[L.a1]:2}:{[L.a1]:1,[L.a2]:1});
      const sel={...pjLvSel(),lv:{},txt:pjOpcTxt()};for(const l of Object.values(sel.pick))for(const n of l){const q=SPELLS[String(n).toLowerCase()];if(q)sel.lv[n]=q.lv;}
      let dd=null,tx=[];try{dd=pjDatosClase();tx=compList('rasgos',true);}catch{}
      for(const p of nd?nd.pide:[])for(const o of p.mas||[])sel.txt[o.n]=o.d;
      const rs=Ficha.subirNivel(s.f,op,sel,dd,tx,s.lista==='campana'?{criterio:pjCriterio()}:null,pjCtx());
      if(!rs.ok&&rs.error==='faltan_elecciones'){toast(T('Faltan decisiones por completar'));break;}
      if(rs.ok&&(s.lista!=='campana'||PJROL==='dm'||pjPoliticas().datos!=='bloqueado')){rs.f=pjRasgosNivel(rs.f);const esp=pjEspecieDe(rs.f);if(esp)rs.f=Ficha.sincEspecie(rs.f,esp,n=>(SPELLS[String(n).toLowerCase()]||{}).lv);}   // los rasgos nuevos del nivel (no se añaden si el máster bloquea ese grupo al jugador: la subida no debe fallar)
      if(pjCommit(rs,s,'subida')){pjFin();toast(PJROL==='dm'||s.lista!=='campana'?T('¡Sube de nivel!'):T('Subida de nivel propuesta'));pjDecAbrir('nivel');}break;}
    case 'pjstat':{const s=pjGet(pjSel);if(s){const h=sbHTML(pjStatM(s.f),null,{compact:true});
      pjModal(T('Statblock'),'<p class="hint">'+esc(T('Generado desde la clase y lo que lleva equipado. Cambia el equipo o los efectos en la hoja y se actualiza.'))+'</p>'+h+'<div class="inline" style="margin-top:12px"><button type="button" class="btn primary" data-act="pjstatprint">'+esc(T('Imprimir'))+'</button></div>');}break;}
    case 'pjstatprint':{const s=pjGet(pjSel);if(s){const h='<section class="prts">'+sbHTML(pjStatM(s.f),null,{compact:true})+'</section>';
      pjCerrar();prtVista('Vista previa','<div class="inline"><button type="button" class="btn primary" data-act="prtvgo">'+esc(T('Imprimir'))+'</button><button type="button" class="btn ghost" data-act="prtvclose">'+esc(T('Cancelar'))+'</button></div>',()=>h);}break;}
    case 'pjexport':_set_pjModo('exportar');pjModal(T('Exportar personaje'),pjExportHTML());break;
    case 'pjcopy':{const x=$('#pjx-txt');if(x){navigator.clipboard.writeText(x.value).then(()=>toast(T('Copiado')),()=>{x.select();toast(T('Selecciona y copia con Ctrl+C'));});}break;}
    case 'pjdl':{const s=pjGet(pjSel);if(!s)break;const x=$('#pjx-txt').value,json=pjExp.formato==='json',a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([x],{type:json?'application/json':'text/markdown'}));a.download=(s.f.nombre.replace(/[^\w\- ]+/g,'').trim()||'personaje')+(json?'.json':'.md');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);break;}
    case 'pjtempquitar':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.fijarPG(s.f,s.f.hp,0),s);break;}
    case 'pjdano':case 'pjcura':case 'pjtemp':{const s=pjGet(pjSel);if(!s)break;const n=$('#pj-amt').value,c=pjCtx();
      if(b.dataset.act==='pjtemp'&&s.f.temp>0&&(parseInt(n,10)||0)<=s.f.temp){toast(T('Ya tienes más PG temporales; no se acumulan, te quedas con el mayor'));break;}   // regla: no se suman, vale el mayor
      if(b.dataset.act==='pjdano'){const r=Ficha.dano(s.f,n,c);
        if(r.ok&&pjCommit(r,s)){const g=r.f,antes=s.f;
          if(g.muerte.fa>=3&&antes.muerte.fa<3)toast(g.nombre+': '+T(antes.hp<=0?'ha recibido el tercer fallo: ha muerto':'ha muerto: el daño que sobra al llegar a 0 PG iguala o supera sus PG máximos (muerte instantánea)'),6000);
          else if(g.hp<=0&&antes.hp>0)toast(g.nombre+': '+T('cae inconsciente a 0 PG; empieza a tirar salvaciones contra muerte en su turno'),5200);
          else if(g.hp<=0&&antes.hp<=0)toast(g.nombre+': '+g.muerte.fa+'/3 '+T('fallos contra muerte'),4200);}
        else if(!r.ok)pjCommit(r,s);
        break;}
      pjCommit(b.dataset.act==='pjcura'?Ficha.curar(s.f,n,c):Ficha.temporales(s.f,n,c),s);break;}
    case 'pjsalvm':{const s=pjGet(pjSel);if(!s)break;
      if(dadosBandejaOn()){   // bandeja de dados: el d20 lo decide la física; el resultado y lo que pasa salen en grande, sin aviso abajo
        const id=pjSel,pen=Ficha.penTir(s.f)||0,r0=Ficha.salvMuerte(s.f,10,pjCtx(),pen);if(!r0.ok){pjCommit(r0,s);break;}   // no se puede tirar: el aviso de siempre, sin bandeja
        const V=pjVentaja(s.f,'salv:muerte',true);   // solo la ventaja de clase (Superviviente): dos d20 y el mayor; el selector de la hoja no cuenta aquí
        let r=null,s2=null;
        dadosBandeja({grupos:[{qty:V.elige?2:1,sides:20}],elige:V.elige,pen,quien:s.f.nombre,etq:T('salvación contra muerte'),tipo:'d20',boton:b,hoja:true,cuenta:R=>{const a=R.base;s2=pjGet(id);if(!s2)return {notas:[]};r=Ficha.salvMuerte(s2.f,a,pjCtx(),pen);
          const ns=[...V.notas,a===20?T('¡Natural 20! Recupera 1 PG y vuelve en sí'):a===1?T('Pifia: cuenta como 2 fallos'):a+pen>=10?T('Éxito'):T('Fallo')];
          if(r.ok){const m=r.f.muerte;if(r.f.hp<=0)ns.push(m.ex+'/3 '+T('éxitos')+', '+m.fa+'/3 '+T('fallos'));if(m.fa>=3)ns.push(T('ha muerto'));else if(m.ex>=3)ns.push(T('queda estable'));}
          return {notas:ns};}})
          .then(R=>{if(R&&r&&s2)pjCommit(r,s2);});
        break;}
      const V=pjVentaja(s.f,'salv:muerte',true),a1=d20(),a2=V.elige?d20():a1,a=Math.max(a1,a2),pen=Ficha.penTir(s.f)||0,r=Ficha.salvMuerte(s.f,a,pjCtx(),pen);   // el cansancio resta al total; los naturales 1 y 20 no cambian. V: Superviviente (el mayor de dos)
      if(!r.ok){pjCommit(r,s);break;}
      if(pjCommit(r,s)){{const p={pen,elige:V.elige,quien:s.f.nombre,etq:T('salvación contra muerte'),tipo:'d20'},gd=[{qty:V.elige?2:1,sides:20}];tiradaDeDados(p,gd,dadosCuenta(p,gd,[V.elige?[a1,a2]:[a]]));}   // historial de tiradas
        const g=r.f,m=g.muerte,res=a===20?T('¡Natural 20! Recupera 1 PG y vuelve en sí'):a===1?T('Pifia: cuenta como 2 fallos'):a+pen>=10?T('Éxito'):T('Fallo');
        toast(g.nombre+' · '+T('salvación contra muerte')+': d20 '+a+(pen?' − '+(-pen)+' = '+(a+pen):'')+' · '+res+(g.hp>0?'':' ('+m.ex+'/3 '+T('éxitos')+', '+m.fa+'/3 '+T('fallos')+')')+(m.fa>=3?' · '+T('ha muerto'):m.ex>=3?' · '+T('queda estable'):''),6000);}
      break;}
    case 'pjslot':{const s=pjGet(pjSel);if(s&&b.dataset.on!=='1'){toast(T('Se recupera al hacer el descanso'));break;}if(s)pjCommit(b.dataset.on==='1'?Ficha.usarSlot(s.f,+b.dataset.lv,pjCtx()):Ficha.devolverSlot(s.f,+b.dataset.lv,pjCtx()),s);break;}
    /* lanzar desde la hoja: se elige el espacio, se gasta y los dados del conjuro pasan a ser los de ese nivel */
    case 'pjsplanza':{const s=pjGet(pjSel);if(!s||Ficha.muerto(s.f))break;const n=b.dataset.sp,lv=+b.dataset.lv,sp=SPELLS[n.toLowerCase()],spc=Ficha.comoCombatiente(s.f).spc;
      const fin=(L,x)=>toast(s.f.nombre+' '+T('lanza')+' '+n+(x?' · '+T('sin gastar espacio'):L?' · '+T('espacio de nivel')+' '+L:' · '+T('como ritual'))+(sp&&sp.conc?' · '+T('concentración'):''));
      const op=b.dataset.rit?[]:spOpciones(sp,spc,lv,L=>{const g=pjGet(pjSel);if(!g||g.f.id!==s.f.id)return;const r=Ficha.lanzar(g.f,L,pjCtx());if(!r.ok){toast(T('Ya no queda ese espacio'));return;}spLanza(g.f.id,n,r.nivel);if(pjCommit(r,g))fin(r.nivel);});
      if(!b.dataset.rit)op.unshift(...Ficha.sinEspacio(s.f,n).filter(x=>!x.id||x.quedan>0).map(x=>({t:x.id?T('Sin gastar espacio')+' ('+x.quedan+'/'+x.max+')':T('A voluntad, sin gastar espacio'),titulo:x.n,fn:()=>{   // lo que dan la especie, una dote, la clase o una invocación
        const g=pjGet(pjSel);if(!g||g.f.id!==s.f.id)return;if(!x.id){spLanza(g.f.id,n,lv);fin(lv,1);return;}const r=Ficha.usarRecurso(g.f,x.id,pjCtx());if(r.ok)spLanza(g.f.id,n,lv);if(pjCommit(r,g))fin(lv,1);}})));
      if(sp&&sp.rit)op.push({t:T('Como ritual, sin gastar espacio'),titulo:T('Tarda 10 minutos más'),fn:()=>fin(0)});
      if(!op.length){toast(Ficha.sinEspacio(s.f,n).length?T('Ya has gastado su uso; se recupera al descansar'):T('No quedan espacios de nivel')+' '+lv+' '+T('o superior'));break;}
      mtMenuAbre(b,T('Lanzar')+' '+n,op);break;}
    case 'pjpact':{const s=pjGet(pjSel);if(s&&b.dataset.on!=='1'){toast(T('Se recupera al hacer el descanso'));break;}if(s)pjCommit(b.dataset.on==='1'?Ficha.usarPact(s.f,pjCtx()):Ficha.devolverPact(s.f,pjCtx()),s);break;}
    case 'pjrec':{const s=pjGet(pjSel);if(s&&b.dataset.on!=='1'&&pjRecBloq(s.f.recursos.find(x=>x.id===b.dataset.id))){toast(T('Se recupera al hacer el descanso'));break;}if(s)pjCommit(b.dataset.on==='1'?Ficha.usarRecurso(s.f,b.dataset.id,pjCtx()):Ficha.devolverRecurso(s.f,b.dataset.id,pjCtx()),s);break;}
    case 'pjrecdel':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.quitarRecurso(s.f,b.dataset.id,pjCtx()),s);break;}
    case 'pjmuertenota':{const s=pjGet(pjSel);if(!s||PJROL!=='dm')break;if(pjCommit(Ficha.notaMuerte(s.f,($('#pjmuerte-nota')||{}).value,pjCtx()),s))toast(T('Anotado en el historial de muertes'));break;}
    case 'pjrevivir':{const s=pjGet(pjSel);if(!s||PJROL!=='dm')break;const pg=b.dataset.pg==='mano'?($('#pjrev-pg')||{}).value:b.dataset.pg;
      if(pjCommit(Ficha.revivir(s.f,{pg,via:b.dataset.via},pjCtx()),s)){_set_pjTab('combate');pjRender();toast(s.f.nombre+': '+T('vuelve a la vida')+' ('+b.dataset.via+')',5000);}break;}
    case 'pjtab':{const sh=b.closest('.pjsheet');if(!sh||!pjTabs().some(x=>x[0]===b.dataset.t))break;if(grVista&&sh.dataset.grvista){grVistaSale(b);break;}/* con una página del Grimorio abierta (encargo G), la cinta sale de ella */const t0=pjTab;_set_pjTab(b.dataset.t);if(grFichaOn())_set_grTabElegida(true);
      grPasaTab(sh,b,t0,()=>{sh.dataset.tab=pjTab;sh.querySelectorAll('.pjtab').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.t===pjTab)));   // con efectos del Grimorio, la página se pasa (encargo F2); si no, en el acto
      _set_grPgVa(null);grReparte(sh);   // Grimorio (encargo H): la pestaña se reparte en páginas y se abre por la página 1
      if(b.dataset.open){PJ_ABIERTO.add(b.dataset.open);const d=sh.querySelector('[data-pjdet="'+b.dataset.open+'"]');if(d)d.open=true;grIrClave(sh,b.dataset.open);}   // el retrato abre su apartado plegado (con el Grimorio, su página)
      if(b.classList.contains('pjtab'))b.scrollIntoView({inline:'center',block:'nearest'});   // en móvil las pestañas se desplazan: la elegida queda a la vista
      if(b.classList.contains('pjfoto'))sh.querySelector('.pjmain')?.scrollIntoView({block:'start'});});break;}
    case 'pjincsalta':case 'pjincvuelve':{const s=pjGet(pjSel);if(!s||PJROL!=='dm')break;_set_pjIncSalta(b.dataset.act==='pjincsalta'?s.f.id:null);pjRender();break;}   // el máster sale de la página de «inconsciente» a la hoja de siempre y vuelve a ella
    case 'pjmuerte':{const s=pjGet(pjSel);if(!s)break;const k=b.dataset.k,n=+b.dataset.n;if(!['ex','fa'].includes(k))break;pjCommit(Ficha.editar(s.f,'muerte.'+k,s.f.muerte[k]===n?n-1:n,pjCtx()),s);break;}
    case 'pjadv':{const s=pjGet(pjSel);if(!s)break;const v=Math.max(-1,Math.min(1,+b.dataset.v|0));PJ_ADV[s.f.id]=v;   // ventaja de las tiradas de la hoja: solo en memoria; se marca en el sitio (sin repintar la hoja: no se pierde el foco)
      document.querySelectorAll('.pjadv [data-act="pjadv"]').forEach(x=>{const on=+x.dataset.v===v;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));});break;}
    case 'pjagot':{const s=pjGet(pjSel);if(!s)break;const n=+b.dataset.n;pjCommit(Ficha.editar(s.f,'agot',s.f.agot===n?n-1:n,pjCtx()),s);break;}
    case 'pjrasadd':{const s=pjGet(pjSel),n=$('#pjg-n');if(!s||!n||!n.value.trim())break;pjCommit(Ficha.rasgoAnadir(s.f,{n:n.value,txt:$('#pjg-t').value,max:$('#pjg-m').value,rec:$('#pjg-r').value}),s);break;}
    case 'pjretrm':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.retratoSet(s.f,b.dataset.k,b.dataset.t,''),s);break;}
    case 'pjact':{const s=pjGet(pjSel);if(!s)break;const dd=pjDatosClase()||{},e=Ficha.derivados(s.f,dd).estados.find(x=>x.id===b.dataset.id);
      if(!pjCommit(Ficha.activar(s.f,b.dataset.id,dd,pjCtx(),pjEq),s)||!e||!e.cura)break;
      const m=/^(\d+)d(\d+)$/.exec(e.cura.dado),id=s.f.id,pon=n=>{const g=pjGet(pjSel);if(!g||g.f.id!==id)return;n=Math.max(1,n);if(pjCommit(e.cura.temp?Ficha.temporales(g.f,n,pjCtx()):Ficha.curar(g.f,n,pjCtx()),g))toast(e.n+': +'+n+' '+T(e.cura.temp?'PG temporales':'PG'));};   // los PG que da el rasgo, con su tirada
      if(!m)pon(e.cura.mas);else pjTiraDado(+m[1],+m[2],e.cura.mas,s.f.nombre,e.n,b).then(n=>{if(n!=null)pon(n);});break;}
    case 'pjcambio':{const s=pjGet(pjSel),x=s&&Ficha.derivados(s.f,pjDatosClase()).cambios.find(q=>q.id===b.dataset.id);if(!x)break;   // cambiar usos de un rasgo por espacios o al revés
      const o=Ficha.cambioOpciones(s.f,x),hacer=v=>{const g=pjGet(pjSel);if(g&&g.f.id===s.f.id&&pjCommit(Ficha.intercambiar(g.f,x.id,v,pjDatosClase(),pjCtx()),g))toast(T(x.n));};
      if(!o.ops.length){toast(T(o.no));break;}
      if(o.ops[0]===0){hacer(0);break;}
      mtMenuAbre(b,T(x.n),o.ops.map(v=>({t:x.paga.esp?T('Gastar un espacio de nivel')+' '+v:x.paga.tabla?T('Espacio de nivel')+' '+v+' ('+x.paga.tabla.find(q=>q[0]===v)[1]+' '+T('puntos')+')':v+' '+T(v===1?'uso':'usos')+' → '+T('espacio de nivel')+' '+v*x.paga.por,fn:()=>hacer(v)})));break;}
    case 'pjrecesp':{const s=pjGet(pjSel);if(s)pjModal(T(b.dataset.id==='mago-recuperacion'?'Recuperación arcana':'Recuperación natural'),pjRecEspHTML(s.f,b.dataset.id));break;}
    case 'pjrecespok':{const s=pjGet(pjSel);if(!s)break;const n=[0,0,0,0,0];(b.closest('.pjdec-sus')||document).querySelectorAll('[data-pjre]').forEach(x=>{n[+x.dataset.pjre-1]=+x.value||0;});
      if(!n.some(Boolean)){toast(T('Elige qué espacios recuperas'));break;}
      const suelta=!b.closest('.pjdec');if(pjCommit(Ficha.recuperarEspacios(s.f,b.dataset.id,n,pjCtx()),s)){toast(T('Espacios de conjuro recuperados'));if(suelta)pjCerrar();}break;}
    case 'pjdcopc':{const s=pjGet(pjSel),v=($('#pjdo-'+b.dataset.id)||{}).value;if(!s||!v)break;let tx=[];try{tx=compList('rasgos',true);}catch{}
      if(pjCommit(Ficha.opcionCambiar(s.f,b.dataset.id,v,pjDatosClase()||{},tx),s))toast(T('Cambiado'));break;}
    case 'pjdcfalta':{const s=pjGet(pjSel),q=s&&Ficha.conjurosFaltan(s.f,pjDatosClase()||{});if(!q)break;const truco=b.dataset.k==='tr',v=($('#pjdf-'+b.dataset.k)?.value||'').trim(),sp=pjFaltanPool(s.f,q,truco).find(x=>fold(x.n)===fold(v));
      if(!sp){toast(T('Elige un conjuro de la lista'));break;}
      const r=Ficha.conjuroAnadir(s.f,sp.n,+sp.lv||0);if(r.ok&&!truco){const n=r.f.conjuros.find(x=>fold(x)===fold(sp.n));pjCommit(Ficha.conjuroPreparar(r.f,n,true),s);}else pjCommit(r,s);break;}
    case 'pjdes':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.desactivar(s.f,b.dataset.id,pjCtx(),pjDatosClase()),s);break;}
    case 'pjrecnew':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.nuevoRecurso(s.f,{n:$('#pjr-n').value,max:$('#pjr-m').value,rec:$('#pjr-r').value},pjCtx()),s);break;}
    case 'pjshort':_set_pjRest({dados:[]});if(grVistaPuede())grVistaAbre('corto',T('Descanso corto'),T('Gasta dados de golpe para recuperar puntos de golpe'),'[data-act="pjshort"]');else pjRender();break;   // Grimorio (encargo G): página del libro
    case 'pjshortcancel':_set_pjRest(null);if(grVista&&grVista.modo==='corto')grVistaCierra();else pjRender();break;
    case 'pjdado':{const c=b.dataset.c,v=Math.trunc(+($('#pjd-'+c)||{}).value);if(pjRest&&v>=1){pjRest.dados.push({c,v});pjRender();}break;}
    case 'pjshortdone':{const s=pjGet(pjSel);if(!s||!pjRest)break;const d=pjRest.dados;if(pjCommit(Ficha.descansoCorto(s.f,d,pjCtx()),s)){_set_pjRest(null);if(grVista&&grVista.modo==='corto')grVistaCierra();else pjRender();toast(T('Descanso corto terminado'));pjRelojPregunta(s.f,'corto').then(()=>pjDecAbrir('corto'));}break;}
    case 'pjlong':{const s=pjGet(pjSel);if(s&&pjCommit(Ficha.descansoLargo(s.f,pjCtx()),s)){toast(T('Descanso largo terminado'));grEfecto('lacre');pjRelojPregunta(s.f,'largo').then(()=>pjDecAbrir('largo'));}break;}
    case 'pjdecopen':pjDecAbrir();break;
    case 'pjdcsus':{const s=pjGet(pjSel);if(!s)break;const k=b.dataset.k,p=b.dataset.p,o=$('#pjdc-'+k+'-o')?.value,v=($('#pjdc-'+k+'-n')?.value||'').trim();
      if(!o||!v){toast(T('Elige el conjuro que sustituyes y el nuevo'));break;}
      const sp=SPELLS[v.toLowerCase()];if(!sp){toast(T('Elige un conjuro de la lista'));break;}
      if((p==='truco')!==!(+sp.lv)){toast(T(p==='truco'?'Tiene que ser un truco':'Tiene que ser un conjuro de nivel 1 o superior'));break;}
      if(p!=='truco'){const tope=pjDecTope(s.f);   // no entra un conjuro de un nivel que aún no puede lanzar
        if(+sp.lv>tope){toast(tope?T('Tu personaje solo puede lanzar conjuros hasta el nivel')+' '+tope:T('Tu personaje aún no puede lanzar conjuros de nivel 1 o superior'));break;}}
      pjCommit(Ficha.conjuroSustituir(s.f,o,sp.n,+sp.lv||0),s);break;}
    // ---- decisiones con su propia pantalla (ficha-ventanas.js) y lo propio de cada clase (ficha-clase.js)
    case 'pjdctf':{const s=pjGet(pjSel);if(s&&pjCommit(Ficha.trasfondoHab(s.f),s))toast(T('Habilidades anotadas'));break;}
    case 'pjdcn1':{const s=pjGet(pjSel),p=s&&pjN1Faltan(s.f).find(x=>x.id===b.dataset.id),campos=[...(b.closest('[data-n1]')||document).querySelectorAll('[data-n1v]')],v=campos.map(x=>x.value);if(!p)break;
      if(p.t==='grupo'){const pick={},lv={};for(const x of campos)(pick[x.dataset.n1v]=pick[x.dataset.n1v]||[]).push(x.value);for(const n of v){const q=SPELLS[String(n).toLowerCase()];if(q)lv[n]=q.lv;}
        if(v.some(x=>!x)||Object.values(pick).some(l=>new Set(l).size<l.length)){toast(T(v.some(x=>!x)?'Elige una opción':'Has elegido dos veces lo mismo'));break;}
        pjCommit(Ficha.doteElegir(s.f,p.id,{pick,lv},pjDatosClase()||{}),s,'subida');break;}
      if(v.some(x=>!x)||new Set(v).size<v.length){toast(T(v.some(x=>!x)?'Elige una opción':'Has elegido dos veces lo mismo'));break;}
      const lv={};for(const n of v){const q=SPELLS[String(n).toLowerCase()];if(q)lv[n]=q.lv;}
      pjCommit(Ficha.elegir(s.f,{pide:[p],da:[]},p.t==='opcion'?{eleg:{[p.oid]:v[0]}}:{pick:{[p.id]:v},lv,txt:pjOpcTxt()},pjDatosClase()||{}),s,'subida');break;}
    case 'pjdclista':{const s=pjGet(pjSel),id=b.dataset.id,et=PJ_DEC_LISTA[id],p=s&&pjListaPide(s.f,et),o=($('#pjds-'+id+'-o')||{}).value,n=($('#pjds-'+id+'-n')||{}).value;if(!p)break;if(!o||!n){toast(T('Elige la que sale y la que entra'));break;}
      if(((p.meta||{})[n]||{}).req===o){toast(T('La nueva necesita la que quieres quitar'));break;}
      const tx=pjOpcTxt(),mas=(p.mas||[]).find(x=>x.n===n);if(pjCommit(Ficha.opcionSustituir(s.f,et,o,n,mas?mas.d:tx[n]||tx[n.replace(/ \([^)]*\)$/,'')]||''),s,'subida'))toast(T('Cambiado'));break;}
    case 'pjdcpericia':{const s=pjGet(pjSel),o=($('#pjds-bardo-pericia-o')||{}).value,n=($('#pjds-bardo-pericia-n')||{}).value;if(!s)break;if(!o||!n){toast(T('Elige la que sale y la que entra'));break;}if(pjCommit(Ficha.periciaCambiar(s.f,o,n),s,'subida'))toast(T('Cambiado'));break;}
    case 'pjopcpon':{const s=pjGet(pjSel),v=($('#pjopc-n')||{}).value;if(!s)break;if(!v){toast(T('Elige una opción'));break;}const o=Ficha.opcionalesLibres(s.f,pjDatosClase()||{},compList('rasgos',true)).find(x=>x.n===v);if(o&&pjCommit(Ficha.opcionalPoner(s.f,o.n,o.d,pjDatosClase()||{}),s))toast(T('Añadido'));break;}
    case 'pjopcquita':{const s=pjGet(pjSel);if(s&&pjCommit(Ficha.opcionalQuitar(s.f,b.dataset.n,pjDatosClase()||{}),s))toast(T('Quitado'));break;}
    case 'pjarmapropia':{const s=pjGet(pjSel);if(s&&pjCommit(Ficha.armaPropia(s.f,($('#pjopc-arma')||{}).value||''),s))toast(T('Cambiado'));break;}
    case 'pjdcestilo':{const s=pjGet(pjSel),o=($('#pjds-'+b.dataset.id+'-o')||{}).value,n=($('#pjds-'+b.dataset.id+'-n')||{}).value;if(!s)break;if(!o||!n){toast(T('Elige la que sale y la que entra'));break;}pjCommit(Ficha.estiloSustituir(s.f,o,n),s,'subida');break;}
    case 'pjdcmem':{const s=pjGet(pjSel),o=($('#pjds-mago-memorizar-o')||{}).value,n=($('#pjds-mago-memorizar-n')||{}).value;if(!s)break;if(!o||!n){toast(T('Elige el conjuro que sustituyes y el nuevo'));break;}const r=Ficha.conjuroCambiarPrep(s.f,o,n);pjCommit(r.ok?Ficha.decisionCerrar(r.f,'mago-memorizar'):r,s);break;}
    case 'pjdcguarda':{const s=pjGet(pjSel),{id,k}=b.dataset,v=($('#pjdg-'+k)?.value||'').trim(),n=s&&pjGuardaPool(s.f,id,k).find(x=>fold(x)===fold(v));if(!s)break;if(!n){toast(T('Elige un conjuro de la lista'));break;}
      const sp=SPELLS[n.toLowerCase()];if(pjCommit(Ficha.conjuroCambiarElegido(s.f,id,k,n,sp?+sp.lv||0:0),s))toast(T('Cambiado'));break;}
    case 'pjdcarcanum':{const s=pjGet(pjSel),n=($('#pjda-'+b.dataset.i)||{}).value,sp=n&&SPELLS[n.toLowerCase()];if(!s)break;if(!sp){toast(T('Elige un conjuro de la lista'));break;}const r=Ficha.conjuroSustituir(s.f,b.dataset.n,sp.n,+sp.lv);pjCommit(r.ok?Ficha.decisionCerrar(r.f,'brujo-arcanum'):r,s);break;}
    case 'pjimbuir':{const s=pjGet(pjSel),i=b.dataset.i||'',v=($('#pjimb'+i)||{}).value||'',c=v.lastIndexOf('|');if(!s)break;if(c<0){toast(T('Elige la infusión y el objeto'));break;}
      const inf=v.slice(0,c),d=v.slice(c+1),x={inf,res:($('#pjimbr'+i)||{}).value||''};if(d.startsWith('id:'))x.id=d.slice(3);else if(d.startsWith('parte:'))x.parte=d.slice(6);else if(d==='crear')x.crear=1;
      else{const n=Ficha.imbuirEn(s.f,inf,pjEq).replica,o=compFind('objetos',n);x.replica=o?{n:o.n,s:o.s,peso:objPeso(o)}:{n};}
      const r=Ficha.imbuir(s.f,x,pjDatosClase()||{},pjEq);if(pjCommit(r,s))toast(inf+': '+T('objeto imbuido'));break;}
    case 'pjimbfin':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.imbuirFin(s.f,b.dataset.id),s);break;}
    case 'pjelixir':{const s=pjGet(pjSel);if(!s)break;const id=s.f.id;pjTiraDado(1,6,0,s.f.nombre,T('Elixir experimental'),b).then(n=>{const g=pjGet(pjSel);if(n==null||!g||g.f.id!==id)return;if(pjCommit(Ficha.elixirCrear(g.f,n-1,0,pjCtx()),g))toast(T('Elixir')+': '+Ficha.ELIXIRES[n-1][0]);});break;}
    case 'pjelixesp':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.elixirCrear(s.f,+($('#pjelix-k')||{}).value||0,+($('#pjelix-l')||{}).value||1,pjCtx()),s);break;}
    case 'pjelixbebe':{const s=pjGet(pjSel),i=s&&s.f.inventario.find(x=>x.id===b.dataset.id);if(i&&pjCommit(Ficha.invCantidad(s.f,i.id,i.q-1),s))toast(i.n+': '+i.nota,5000);break;}
    case 'pjalmacen':{const s=pjGet(pjSel),i=b.dataset.i||'',n=($('#pjalm-c'+i)||{}).value;if(!s)break;if(!n){toast(T('Elige un conjuro de la lista'));break;}if(pjCommit(Ficha.almacenar(s.f,n,($('#pjalm-o'+i)||{}).value||''),s))toast(T('Conjuro guardado'));break;}
    case 'pjcompa':{const s=pjGet(pjSel),id=b.dataset.id;if(!s)break;let q=null;if(id==='familiar'){const c=compFind('criaturas',($('#pjfam')||{}).value||'');if(!c){toast(T('Elige una forma'));break;}q={n:c.n,ca:c.ac,pg:c.hp,vel:c.sp,tam:1};}
      if(pjCommit(Ficha.companeroLlevar(s.f,id,q),s))toast(T('Está contigo: lo tienes también en Monturas'));break;}
    case 'pjcanon':{const s=pjGet(pjSel);if(s&&pjCommit(Ficha.canonCrear(s.f,+b.dataset.lv||0,pjCtx()),s))toast(T('Cañón creado: dura una hora'));break;}
    case 'pjpacto':{const s=pjGet(pjSel),v=b.dataset.fin?'':($('#pjpac')||{}).value||'',t=($('#pjpact')||{}).value||'';if(s)pjCommit(Ficha.pactoArma(s.f,v.startsWith('id:')?{id:v.slice(3),tipo:t}:v.startsWith('n:')?{n:v.slice(2),tipo:t}:{}),s);break;}
    case 'pjarcanum':{const s=pjGet(pjSel),q=s&&s.f.recursos.find(r=>r.a==='brujo:arcanum_'+b.dataset.lv);if(!q)break;if(q.uso>=q.max){toast(T('Ya lo has usado: vuelve tras un descanso largo'));break;}
      if(pjCommit(Ficha.usarRecurso(s.f,q.id,pjCtx()),s)){spLanza(s.f.id,b.dataset.sp,+b.dataset.lv);toast(s.f.nombre+' '+T('lanza')+' '+b.dataset.sp+' · '+T('Arcanum místico'));}break;}
    case 'pjdctl':{const s=pjGet(pjSel);if(!s)break;const v=($('#pjdc-'+b.dataset.k+'-n')?.value||'').trim(),sp=SPELLS[v.toLowerCase()];
      if(!v||!sp){toast(T('Elige un truco de la lista'));break;}
      if(+sp.lv||!(sp.cls||[]).some(c=>fold(c)==='mago')){toast(T('Tiene que ser un truco de mago'));break;}
      pjCommit(Ficha.trucoLinaje(s.f,sp.n),s);break;}
    case 'pjdecir':if(pjTabs().some(x=>x[0]===b.dataset.t)){if(grVista&&b.closest('#grv')){grVistaCierra(b.dataset.t);break;}_set_pjTab(b.dataset.t);pjCerrar();pjRender();}break;
    case 'pjtitrst':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.editar(s.f,'titulo','',pjCtx()),s);break;}   // vuelve el lema de la clase
    case 'pjdecmant':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.decisionCerrar(s.f,b.dataset.id),s);break;}
    case 'pjconceder':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.conceder(s.f,1,pjCtx()),s);break;}
    case 'pjunir':{const s=pjGet(pjSel);if(s&&s.lista==='libre')pjUnir(s.f.id,Store.campaigns.active());break;}   // une (sin copia) a la campaña activa: mismo id, la hoja sigue abierta
    case 'pjunirsel':{const s=pjGet(pjSel),c=($('#pjunir-c')||{}).value||'';if(!s||s.lista!=='libre')break;if(!c){toast(T('Elige una campaña'));break;}
      if(pjUnir(s.f.id,c)&&c!==Store.campaigns.active())location.hash='personajes';break;}   // unido a otra campaña: se ve en «Mis personajes» con su etiqueta
    case 'pjentregar':{const s=pjGet(pjSel);if(s&&s.lista==='libre')pjEntregar(s.f.id,($('#pjentregar-j')||{}).value||'');break;}   // pasa a ser de la cuenta de ese jugador (o vuelve a ser del máster), sin unirlo a ninguna campaña
    case 'pjquitar':{const id=b.dataset.id||pjSel;if(id)pjQuitar(id);break;}   // vuelve a «Mis personajes» (libre) con su progreso
    case 'pjdup':{const s=pjGet(pjSel);if(!s)break;const c=pjNuevaCopia(s.f,{nombre:s.f.nombre+' (2)',origen:'libre',campana:'',campanaR:'',base:'',jugador:'',estado:'activo',pendientes:[]});PJ.push(c);cambiosPuerta().aplicar({yaPuesto:true,origen:'creacion',efectos:['arreglo','persistir','combate','mesa']});location.hash='personajes/'+c.id;break;}   // el duplicado va a «Mis personajes», sin unir a ninguna campaña
    case 'pjdmadd':{const s=pjGet(pjSel);if(!s)break;const x=$('#pjdm-x');if(pjCommit(Ficha.dmAnotar(s.f,{tipo:$('#pjdm-t').value,txt:x.value},pjCtx()),s))toast(T('Anotado'));break;}
    case 'pjinvconj':{const s=pjGet(pjSel);if(!s)break;const it=s.f.inventario.find(y=>y.id===b.dataset.id),cx=it&&compFind('objetos',it.n),c=cx&&Array.isArray(cx.conj)&&cx.conj[+b.dataset.k];if(!c)break;
      if(cx.s&&!it.sin){toast(T('Hace falta sintonizar el objeto'));break;}
      if(c.c>0){if(!it.uso||it.ug+c.c>it.uso){toast(T('No quedan cargas suficientes'));break;}if(!pjCommit(Ficha.invUsar(s.f,it.id,c.c),s))break;}
      toast(T('Lanzas')+' '+c.n+(cx.cdc?' · '+T('CD')+' '+cx.cdc:'')+(cx.atc?' · '+T('ataque')+' +'+cx.atc:'')+(c.c?' ('+c.c+' '+T(c.c===1?'carga':'cargas')+')':''));break;}
    case 'pjinvuso':{const s=pjGet(pjSel);if(!s)break;let r=Ficha.invUsar(s.f,b.dataset.id,+b.dataset.d||1);
      const it=r.ok&&r.f.inventario.find(y=>y.id===b.dataset.id),co=it&&it.q===0&&compFind('objetos',it.n);
      if(co&&co.cons)r=Ficha.invQuitar(r.f,it.id)||r;   // lo que se gasta por cantidad (una bomba) desaparece del inventario al acabarse
      pjCommit(r,s);break;}
    case 'pjinvrec':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.invRecargar(s.f,b.dataset.id),s);break;}
    case 'pjinvcomp':{const s=pjGet(pjSel),c=$('#pji-c');if(!s||!c)break;const x=compFind('objetos',c.value);if(!x){toast(T('No está en el compendio'));break;}
      const mu=/munici/i.test((x.t||'')+' '+x.n)||/^(flecha|virote)$/i.test(x.n),cg=/(\d+)\s+cargas/i.exec(String(x.d||'').replace(/<[^>]+>/g,' '));
      const q0=Math.max(1,Math.min(99999,Math.floor(+$('#pji-q')?.value)||1));   // cantidad que se da (una bomba suele venir en varias)
      const ya=s.f.inventario.some(i=>i.n.toLowerCase()===String(x.n).toLowerCase()),r=Ficha.invAnadir(s.f,{n:x.n,q:q0,nota:[x.t,x.r].filter(Boolean).join(', ').slice(0,200),peso:objPeso(x)||0,sint:!!x.s,uso:x.uso!=null&&+x.uso>0?Math.min(999,+x.uso):cg?+cg[1]:0,rec:x.rec,mun:mu||!!x.cons,lib:objEsLibro(x),pag:x.pag});   // un libro es un ejemplar propio con su texto: nunca se suma a otro igual
      if(r.ok&&!ya&&Array.isArray(x.cont)&&x.cont.length&&q0===1)r.f=pjLlenaCont(r.f,x);   // un contenedor nuevo llega con lo que lleva dentro
      if(pjCommit(r,s))toast(T('Añadido')+': '+x.n);break;}
    case 'pjlibabrir':case 'pjlibsel':case 'pjlibnueva':case 'pjlibeditar':case 'pjlibcancelar':case 'pjlibpreborrar':case 'pjlibborrar':case 'pjlibguardar':pjLibroAcc(act,b);break;   // libros del inventario (ficha-libro.js)
    case 'diaabrir':{const id=b.dataset.id||pjSel;if(id)location.hash='#diario/'+encodeURIComponent(id);break;}   // el libro del diario (vista propia)
    case 'pjdmdel':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.dmQuitar(s.f,b.dataset.id,pjCtx()),s);break;}
    case 'pjspadd':{const s=pjGet(pjSel),v=$('#pj-spin')?.value.trim();if(!s||!v)break;const sp=SPELLS[v.toLowerCase()];if(!sp){toast(T('Ese conjuro no está en el compendio: elígelo de la lista (hace falta un módulo con conjuros)'));break;}
      const tope=Ficha.conjuroTope(s.f);   // un personaje que lanza conjuros no recibe uno de un nivel que aún no puede lanzar (si no lanza, sin tope)
      if(tope!==null&&(+sp.lv||0)>tope){toast(tope?T('Tu personaje solo puede lanzar conjuros hasta el nivel')+' '+tope:T('Tu personaje aún no puede lanzar conjuros de nivel 1 o superior'));break;}
      let r=Ficha.conjuroAnadir(s.f,sp.n,+sp.lv||0);if(r.ok&&(+sp.lv||0)>0&&pjPrepSoloNivel(r.f))r=Ficha.conjuroPreparar(r.f,sp.n,true);pjCommit(r,s);break;}
    case 'pjatqadd':{const s=pjGet(pjSel),n=$('#pja-n');if(!s||!n||!n.value.trim())break;pjCommit(Ficha.ataqueAnadir(s.f,{n:n.value,b:$('#pja-b').value,dano:$('#pja-d').value,tipo:$('#pja-t').value}),s);break;}
    case 'pjatqdel':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.ataqueQuitar(s.f,b.dataset.id),s);break;}
    case 'pjrasdel':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.rasgoQuitar(s.f,b.dataset.id),s);break;}
    case 'pjlistadd':{const s=pjGet(pjSel),i=$('#'+(b.dataset.i||'pjl-'+b.dataset.c+'-'+b.dataset.k));if(!s||!i||!i.value.trim())break;pjCommit(Ficha.listaAnadir(s.f,b.dataset.c,b.dataset.k,i.value),s);break;}
    case 'pjlistdel':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.listaQuitar(s.f,b.dataset.c,b.dataset.k,b.dataset.v),s);break;}
    case 'pjinvadd':{const s=pjGet(pjSel),n=$('#pji-n'),q=$('#pji-q');if(!s||!n)break;pjCommit(Ficha.invAnadir(s.f,{n:n.value,q:q.value}),s);break;}
    case 'pjinvdir':pjInvOrdSet(pjInvOrd.k,-pjInvOrd.d);pjRender();break;
    case 'pjinvstep':{const s=pjGet(pjSel);if(s){const it=s.f.inventario.find(x=>x.id===b.dataset.id);if(it)pjCommit(Ficha.invCantidad(s.f,b.dataset.id,it.q+Number(b.dataset.d)),s);}break;}
    case 'pjmaeadd':{const s=pjGet(pjSel),v=$('#'+(b.dataset.i||'pjmae-s'))?.value;if(!s||!v)break;if(!pjCommit(Ficha.maestriaSet(s.f,v,true,pjMaesCupo(s.f)),s))toast(T('Ya usas todas tus maestrías: solo se cambian una por otra tras un descanso largo'));break;}
    case 'pjformaadd':{const s=pjGet(pjSel),v=$('#pjfor-a'+(b.dataset.i||''))?.value;if(!s||!v){toast(T('Elige una forma'));break;}pjCommit(Ficha.formaAnadir(s.f,v,pjFormasCupo(s.f).n),s);break;}
    case 'pjformasus':{const s=pjGet(pjSel),sa=$('#pjfor-o'+(b.dataset.i||''))?.value,en=$('#pjfor-n'+(b.dataset.i||''))?.value;if(!s||!sa||!en){toast(T('Elige la forma que sale y la que entra'));break;}if(pjCommit(Ficha.formaSustituir(s.f,sa,en),s)){const t=pjGet(pjSel);if(t&&t.f.dec['druida-formas']){const r=Ficha.decisionCerrar(t.f,'druida-formas');if(r.ok)pjCommit(r,t);}}break;}
    case 'pjmaecamb':{const s=pjGet(pjSel),sa=$('#pjmae-o'+(b.dataset.i||''))?.value,en=$('#pjmae-n'+(b.dataset.i||''))?.value;if(!s||!sa||!en){toast(T('Elige la maestría que sale y la que entra'));break;}pjCommit(Ficha.maestriaCambiar(s.f,sa,en),s);break;}
    case 'pjinvcst':{const s=pjGet(pjSel);if(s){const it=s.f.inventario.find(x=>x.id===b.dataset.id),c=it&&pjInvCont(it);if(c)pjCommit(Ficha.invContenido(s.f,it.id,pjInvCqAct(it,c)+Number(b.dataset.d),c.cap),s);}break;}
    case 'pjinvdel':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.invQuitar(s.f,b.dataset.id),s);break;}
    case 'pjmontsel':{if(pjSel&&(pjGet(pjSel)||{f:{mnt:[]}}).f.mnt.some(x=>x.id===b.dataset.id)){_set_pjMontSel(b.dataset.id);pjRender();}break;}
    case 'pjmontadd':{const s=pjGet(pjSel);if(!s)break;const r=Ficha.monturaAnadir(s.f,{tipo:($('#pjm-t')||{}).value,nombre:($('#pjm-n')||{}).value});if(r.ok)_set_pjMontSel(r.f.mnt[r.f.mnt.length-1].id);pjCommit(r,s);break;}
    case 'pjmontnew':{const s=pjGet(pjSel);if(!s)break;const r=Ficha.monturaAnadir(s.f,{tipo:'',nombre:($('#pjm-pn')||{}).value,cap:($('#pjm-pc')||{}).value});if(r.ok)_set_pjMontSel(r.f.mnt[r.f.mnt.length-1].id);pjCommit(r,s);break;}
    case 'pjmontdel':{const s=pjGet(pjSel);if(s){_set_pjMontSel('');pjCommit(Ficha.monturaQuitar(s.f,b.dataset.id),s);}break;}
    case 'pjmontimgrm':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.monturaImg(s.f,b.dataset.id,''),s);break;}
    case 'pjmontpasar':{const s=pjGet(pjSel);if(!s)break;const qi=b.closest('li')&&b.closest('li').querySelector('.pjmq');
      pjCommit(Ficha.monturaPasar(s.f,b.dataset.mid,b.dataset.id,qi?qi.value:b.dataset.q,b.dataset.dir==='de'?'de':'a',{peso:pjPesoDe}),s);break;}
    case 'pjaceptar':case 'pjrechazar':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.resolver(s.f,b.dataset.id,act==='pjaceptar',pjCtx()),s);break;}
    case 'pjvisto':{try{Store.set(PJ_VISTO,String(Date.now()));}catch{}pjRender();pjAvisos();cjRender();break;}
    case 'cjaceptar':case 'cjrechazar':{const s=pjGet(b.dataset.f);if(s&&!esJug())pjCommit(Ficha.resolver(s.f,b.dataset.id,act==='cjaceptar',pjCtx()),s);cjRender();pjAvisos();break;}   // página Cambios de jugadores: la misma resolución que en la hoja
    case 'cjaceptartodo':case 'cjrechazartodo':{const s=pjGet(b.dataset.f);if(s&&!esJug())pjCommit(Ficha.resolverTodos(s.f,act==='cjaceptartodo',pjCtx()),s);cjRender();pjAvisos();break;}
    case 'pjaceptartodo':case 'pjrechazartodo':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.resolverTodos(s.f,act==='pjaceptartodo',pjCtx()),s);break;}
    case 'pjretirar':{const s=pjGet(pjSel);if(s)pjCommit(Ficha.retirar(s.real,b.dataset.id,pjCtx()),s);break;}
    case 'pjestado':pjCambiarEstado(pjSel,b.dataset.e);break;   // el estado (activo, caído, retirado) es de la ficha unida a esta campaña (la lógica, en personajes.js: también la usa el clic derecho)
    case 'pjircamp':{if(Store.campaigns.select(b.dataset.camp)){try{location.hash='personajes/'+b.dataset.id;}catch{}recarga();}break;}
    case 'pjdel':{const s=pjGet(pjSel);if(!s)break;const arr=s.lista==='campana'?PJC:PJ,i=arr.findIndex(x=>x.id===s.f.id);if(i>=0)arr.splice(i,1);cambiosPuerta().aplicar({yaPuesto:true,origen:'hoja',efectos:['arreglo','persistir','combate','mesa']});location.hash='personajes';toast(T('Personaje borrado'));break;}
    case 'epevnew':epDraft.eventos.push(epEvNuevo());epRenderDet();break;
    case 'epevrm':epDraft.eventos.splice(+b.dataset.i,1);epRenderDet();break;
    case 'epevadd':{const x=epDraft.eventos[+b.dataset.i],m=epEvHits.hits[+b.dataset.j];if(x&&m&&x.refuerzos.length<20){x.refuerzos.push(epRowFromMon(m));_set_epEvHits({i:-1,hits:[]});epRenderDet();}break;}
    case 'epevrfx':{const x=epDraft.eventos[+b.dataset.i];if(x){x.refuerzos.splice(+b.dataset.j,1);epRenderDet();}break;}
    case 'evdisparar':case 'evposponer':case 'evdescartar':evCarta(b);break;
    case 'evreloj':evReloj(b.dataset.op);break;
    case 'evmanual':evManual(b.dataset.id);break;
    case 'epsave':epGuardar(false);break;
    case 'eplaunch':epLanzar(false);break;
    case 'eplaunchsave':epLanzar(true);break;
    case 'lanzclose':$('#lanzmodal').hidden=true;syncModalOpen();break;
    case 'lanzgo':{const ids=[...document.querySelectorAll('#lanz-list input:checked')].map(i=>i.dataset.pid);$('#lanzmodal').hidden=true;syncModalOpen();epLanzarYa(lanzGuardar,ids);break;}
    case 'epdel':{const i=PRESETS.findIndex(x=>x.id===epSel);if(i>=0){const n=PRESETS[i].n;PRESETS.splice(i,1);savePresets();_set_epSel(null);_set_epDraft(null);location.hash='campana/encuentros';epRender();toast(T('Encuentro borrado')+': '+n);}break;}
    case 'cpmode':_set_cpEdit(!cpEdit);cpRenderDet();break;
    case 'cpadd':{const it=cpGet(cpSel);if(!it)break;const f=b.dataset.f;(it.campos[f]=it.campos[f]||[]).push(f==='inventario'?{n:'',p:'',c:''}:f==='escenas'?{id:cpEscIdNuevo(it.campos[f]),t:'',ok:false,tipo:'',d:'',r:'',enc:[],lugar:'',pnj:'',pub:false}:{t:'',ok:false});it.editado=Date.now();cpRenderDet();const ins=document.querySelectorAll('#cp-det [data-f="'+f+'"] '+(f==='escenas'?'.esct':'input[type="text"]'));if(ins.length)ins[f==='inventario'?ins.length-3:ins.length-1].focus();cpSoon();break;}
    case 'cpescencrm':{const it=cpGet(cpSel),l=it&&it.campos.escenas,e=l&&(l.find(x=>b.dataset.id&&x.id===b.dataset.id)||l[+b.dataset.i]);if(!e)break;e.enc.splice(+b.dataset.j,1);cpEscAb.add(cpEscKey(it,e));it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
    case 'cpescmv':{const it=cpGet(cpSel),l=it&&it.campos.escenas;if(!l)break;const i=b.dataset.id?l.findIndex(x=>x.id===b.dataset.id):+b.dataset.i;if(i<0||!l[i]||!l[i].id)break;cpEscMueve(l[i].id,i+ +b.dataset.d,b);break;}   // por id: guarda, repinta, devuelve el foco y lo anuncia (campana-datos.js)
    case 'cprm':{const it=cpGet(cpSel);if(!it)break;it.campos[b.dataset.f].splice(+b.dataset.i,1);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}   // las escenas abiertas van por id (cpEscAb): quitar una fila no cambia cuáles siguen abiertas
    case 'cpescev':cpEvDesdeEscena(+b.dataset.i);break;   // La Crónica: «Marcar como evento» / «Editar evento» en una escena
    case 'cpfmreloj':cpFmReloj(b.dataset.campo);break;   // selector de fecha del mundo: «Usar reloj» y «Quitar»
    case 'cpfmquita':cpFmQuita(b.dataset.campo);break;
    case 'cpdel':{const it=cpGet(cpSel);if(!it)break;_set_CP(CP.filter(x=>x!==it));_set_cpDirty(true);cpFlush();if(it.tipo==='lugar')anQuita(it.id);toast('Borrado');location.hash='#campana/'+it.tipo;break;}   // un lugar borrado se lleva las anotaciones de su mapa
    case 'cpcrlink':{const it=cpGet(cpSel),v=($('#cp-cr').value||'').trim().toLowerCase();const m=v&&allBest().find(x=>x.n.toLowerCase()===v||(x.en&&x.en.toLowerCase()===v));if(!it)break;if(!m){toast('No encuentro esa criatura');break;}it.campos.criatura=tkey(m);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
    case 'cpstcopy':{const it=cpGet(cpSel),m=it&&it.campos.criatura&&tpl(it.campos.criatura);if(!m)break;
      const nu=x=>{const y=parseInt(x,10);return Number.isFinite(y)?y:null;},lim=s=>String(s||'').replace(/\*+/g,'');
      it.campos.stats={ca:nu(m.ac),pg:nu(m.hp),bi:nu(m.in),vel:String(m.sp||''),ab:(m.ab||[]).slice(0,6).map(nu),ataques:(m.a||[]).map(a=>lim(a[0])+'. '+lim(a[1])).join('\n'),notas:[m.re&&'Resistencias: '+m.re,m.im&&'Inmunidades: '+m.im].filter(Boolean).join('. ')};
      it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();toast(T('Estadísticas copiadas. Ajústalas a tu PNJ'));break;}
    case 'cpcrunlink':{const it=cpGet(cpSel);if(!it)break;it.campos.criatura='';it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
    case 'cpmaprm':{const it=cpGet(cpSel);if(!it)break;delete it.mapa;delete it.campos.plano;it.campos.pines=[];it.editado=Date.now();_set_cpDirty(true);cpFlush();_set_cpPinArm('');cpRenderDet();break;}
    case 'cplugconoce':{   // «Ya lo conocen» del aviso «Lugar desconocido» (escenas de una sesión)
      const ids=String(b.dataset.ids||'').split(' ');for(const l of CP)if(l.tipo==='lugar'&&ids.includes(l.id)){l.campos.conocido=true;l.editado=Date.now();}
      _set_cpDirty(true);cpFlush();cpRenderDet();toast('Los jugadores ya conocen '+(ids.length>1?'esos lugares':'ese lugar'));break;}
    case 'cppinrm':{const it=cpGet(cpSel);if(!it)break;it.campos.pines.splice(+b.dataset.i,1);it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
    case 'cppinarm':{const it=cpGet(cpSel),inp=$('#cp-pinl');if(!it||!inp)break;const n=inp.value.trim();
      if(cpPinArm){_set_cpPinArm('');cpRenderDet();break;}
      if(!n){toast(T('Escribe o elige el lugar que vas a marcar'));inp.focus();break;}
      if(!Notas.porNombre(CP.filter(x=>x.tipo==='lugar'),n)){const l=cpNew('lugar',n);l.campos.padre=it.nombre;l.editado=Date.now();_set_cpDirty(true);cpFlush();}
      _set_cpPinArm(n);cpRenderDet();toast(T('Pulsa en el mapa donde está'));break;}
    case 'cptokrm':{const it=cpGet(cpSel);if(!it)break;delete it.tok;it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
    case 'cpsoloyo':{const it=cpGet(cpSel);if(!it||it.visibilidad==='dm')break;   // «Pasar a «Solo yo»» del bloque «Lo que ven los jugadores»: lo mismo que elegirlo en «Quién puede verlo»
      it.visibilidad='dm';it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();cpRenderList();
      const s=$('#cp-det [data-cpf="visibilidad"]');if(s)try{s.focus();}catch{}toast(T('Ficha en «Solo yo»: los jugadores solo ven lo de «Lo que ven los jugadores»'));break;}
    case 'cpimgrm':{const it=cpGet(cpSel);if(!it)break;it.img=null;it.editado=Date.now();_set_cpDirty(true);cpFlush();cpRenderDet();break;}
    case 'scvinc':scVincular(b.dataset.id);break;
    case 'campcerrar':case 'campreabrir':if(!b.disabled){b.disabled=true;campCerrar(act==='campcerrar').finally(()=>{b.disabled=false;});}break;   // Opciones › Estado (solo el máster)
    case 'sctraer':scTraer(b.dataset.id,b.dataset.n,false,b.dataset.rol);break;
    case 'scahora':scRun(true);break;
    case 'scinv':scInvCrear();break;
    case 'scinvcopia':{const c=b.dataset.c;try{navigator.clipboard.writeText(c).then(()=>toast(T('Código copiado')),()=>toast(c));}catch{toast(c);}break;}
    case 'scinvdel':{SB.from('invitaciones_campana').delete().eq('codigo',b.dataset.c).then(()=>scInvCarga());break;}
    case 'scforzar':scForzar(b.dataset.d);break;
    case 'campgo':if(Store.campaigns.select(b.dataset.id)){if(b.closest('#gr-estanteria')&&!b.hasAttribute('data-cat-solo'))grIrCampanaMarca(b.dataset.id);libroCierra(recarga);}break;   // desde la portada, tras recargar se entra en #campana («Cambiar a esta campaña», data-cat-solo, se queda en la portada)
    case 'campdel':{const C=Store.campaigns,id=b.dataset.id,c=C.list().find(x=>x.id===id);if(!c)break;
      const rid=C.remote(id),propia=!!rid&&C.rol(id)!=='jugador'&&!!SB_USER,borra=!rid||propia;   // borra: la campaña deja de existir (y sus personajes quedan libres)
      _set_campDelPend({id,rid,propia,borra,nombre:c.nombre||T('Sin campaña')});
      $('#del-txt').textContent=T(propia?'Se borrará también de tu cuenta y desaparecerá de todos tus dispositivos y de los de tus jugadores.':rid?'Se quitará de este dispositivo. Seguirá existiendo en la cuenta de su máster.':'Se borrará la campaña de este dispositivo.');
      const res=$('#del-res');res.innerHTML=borra?campBorrarResumenHTML(id,propia):'';res.hidden=!borra;$('#del-copia').hidden=!borra;
      $('#del-nom').textContent=c.nombre||T('Sin campaña');$('#del-in').value='';$('#del-in').placeholder=T('Escribe')+' «'+(c.nombre||T('Sin campaña'))+'»';$('#del-ok').disabled=true;$('#delmodal').hidden=false;syncModalOpen();setTimeout(()=>$('#del-in').focus(),30);break;}
    case 'delcancel':$('#delmodal').hidden=true;_set_campDelPend(null);syncModalOpen();break;
    case 'delok':{const p=campDelPend;if(!p||$('#del-in').value.trim()!==p.nombre.trim())break;
      const C=Store.campaigns;$('#del-ok').disabled=true;
      const fin=()=>{const was=C.active()===p.id,mdc=p.borra?campModDe(p.id):'';if(mdc)campModSuelta(mdc);$('#delmodal').hidden=true;_set_campDelPend(null);syncModalOpen();
        if(p.borra){try{const n=pjLiberarDeCampana(p.id,{ajeno:p.propia?campPjAjeno:null});if(n)toast(n===1?T('1 personaje ha pasado a Mis personajes, sin campaña'):n+' '+T('personajes han pasado a Mis personajes, sin campaña'),5000);}catch(e){console.error(e);}}   // los personajes nunca se borran con la campaña
        if(was&&location.hash.startsWith('#campana'))try{history.replaceState(null,'',location.pathname+location.search);}catch{}   // tras recargar, al inicio (el libro de esa campaña ya no existe)
        if(p.id===C.BASE){C.vaciar(p.id);toast(T('Campaña borrada'));recarga();return;}   // la local no sale de la lista: se queda vacía y sin nombre («Sin campaña» al recargar)
        if(C.remove(p.id)){toast(T('Campaña borrada'));if(was)recarga();else renderCamps();}};
      if(p.propia){SB.from('campanas').delete().eq('id',p.rid).then(({error})=>{if(error){toast(T('No se ha podido borrar de tu cuenta')+': '+error.message,6000);$('#del-ok').disabled=false;return;}fin();});break;}
      if(p.rid)scSoltar(p.rid);
      fin();break;}
    case 'bkexample':{const x=$('#bk-example').textContent;navigator.clipboard?.writeText(x).then(()=>toast('Ejemplo copiado')).catch(()=>toast('Selecciona el ejemplo y cópialo a mano'));break;}
    case 'pcnew':openJug(null);break;
    case 'pcedit':openJug(b.dataset.id);break;
    case 'jugclose':$('#jugmodal').hidden=true;syncModalOpen();break;
    case 'closepc':$('#pcmodal').hidden=true;syncModalOpen();break;
    case 'pcdel':{const p=pcOf();_set_PARTY(PARTY.filter(x=>x!==p));saveParty();renderParty();toast(`«${p.n}» borrado del grupo`);break;}
    case 'pcadd':{const p=pcOf();commit(()=>addPC(p));toast(`${p.n} añadido al combate`);break;}
    case 'partyadd':{let k=0;commit(()=>{for(const p of PARTY)if(addPC(p))k++;});toast(k?`${k} personajes añadidos al combate`:'Todo el grupo ya está en el combate');break;}
    case 'longrest':commit(()=>{for(const p of PARTY){p.cur=p.hp;p.temp=0;if(p.spc)p.spc.used=[];}
        if(!pjCargado)pjLoad();
        const cs=todasCriaturas();   // en todos los mapas tácticos: si no, save() devolvería a la ficha los PG viejos de los que no están en foco
        for(const c of cs)if(c.fid){const i=PJC.findIndex(x=>x.id===c.fid);if(i>=0){const r=Ficha.descansoLargo(PJC[i],pjCtx());if(r.ok)PJC[i]=r.f;}}   // el personaje descansa con las reglas de su ficha
        if(cs.some(c=>c.fid))cambiosPuerta().aplicar({yaPuesto:true,origen:'combate',efectos:['arreglo','persistir','mesa']});
        for(const c of cs)if(c.pcId){
          if(c.fid){const f=PJC.find(x=>x.id===c.fid);if(f){c.hp=f.hp;c.maxHp=Ficha.hpMax(f);}}
          else{const p=PARTY.find(x=>x.id===c.pcId);if(!p)continue;c.hp=p.hp;c.maxHp=p.hp;}
          c.temp=0;c.ds=0;c.df=0;c.conds=c.conds.filter(x=>x.key!=='inconsciente');}
        log('Descanso largo: el grupo recupera PG y espacios de conjuro');});
      saveParty();renderParty();toast('Descanso largo hecho');break;
    case 'pcspadd':addPcSpell();break;
    case 'pcsprm':pcSpells.splice(+b.dataset.i,1);renderPcSpells();break;
    case 'pcinvadd':addPcInv();break;
    case 'pcinvrm':{const it=pcInv[+b.dataset.i];if(it.q>1)it.q--;else pcInv.splice(+b.dataset.i,1);renderPcInv();break;}
    case 'slot':{const ref=b.closest('[data-pc]').dataset.pc,pf=PARTY.some(x=>x.id===ref)?null:PJC.find(x=>x.id===ref);
      if(pf){const lv=+b.dataset.lv,v=+b.dataset.v,ya=Ficha.comoCombatiente(pf).spc.used[lv-1]||0,r=Ficha.fijarEspacios(pf,lv,ya===v?v-1:v);if(r.ok){PJC[PJC.indexOf(pf)]=r.f;cambiosPuerta().aplicar({yaPuesto:true,origen:'combate',efectos:['arreglo','persistir','mesa']});render();}break;}   // los espacios no tocan nombre, PG, CA ni iniciativa: no hace falta pasar la ficha a la criatura
      const p=PARTY.find(x=>x.id===ref);if(!p?.spc)return;const i=+b.dataset.lv-1,v=+b.dataset.v;
      p.spc.used=p.spc.used||[];p.spc.used[i]=(p.spc.used[i]||0)===v?v-1:v;saveParty();render();break;}
    case 'cast':{e.preventDefault();const ref=b.closest('[data-pc]').dataset.pc,pf=PARTY.some(x=>x.id===ref)?null:PJC.find(x=>x.id===ref);
      const p=pf?{n:pf.nombre,spc:Ficha.comoCombatiente(pf).spc}:PARTY.find(x=>x.id===ref);if(!p?.spc)return;
      const name=b.dataset.sp,lv=+b.dataset.lv,sp=SPELLS[name.toLowerCase()],s=p.spc;
      const lanza=lvE=>{let L=0;   // lvE: el nivel del espacio elegido
      if(pf&&lv>0){const fv=PJC.find(x=>x.id===ref),r=fv?Ficha.lanzar(fv,lvE,pjCtx()):{ok:false};if(!r.ok){toast(`${p.n} no tiene espacios de nivel ${lvE} o superior`);return;}L=r.nivel;PJC[PJC.indexOf(fv)]=r.f;cambiosPuerta().aplicar({yaPuesto:true,origen:'combate',efectos:['arreglo','persistir','mesa']});}
      else if(lv>0){s.used=s.used||[];L=lvE;while(L<=9&&!((s.slots[L-1]||0)>(s.used[L-1]||0)))L++;
        if(L>9){toast(`${p.n} no tiene espacios de nivel ${lvE} o superior`);return;}s.used[L-1]=(s.used[L-1]||0)+1;saveParty();}
      if(L)spLanza(ref,name,L);
      commit(()=>{log(`${p.n} lanza ${name}${L?` (espacio de nivel ${L})`:''}`);
        if(sp?.conc&&c){const prev=c.conds.find(x=>x.key==='concentracion');c.conds=c.conds.filter(x=>x.key!=='concentracion');c.conds.push({key:'concentracion',rounds:null,sp:name});
          log(prev?.sp&&prev.sp!==name?`${p.n} deja de concentrarse en ${prev.sp} y se concentra en ${name}`:`${p.n} se concentra en ${name}`);}});
      toast(`${p.n} lanza ${name}${L?` · espacio de nivel ${L}`:''}${sp?.conc?' · concentración':''}`);};
      const op=spOpciones(sp,s,lv,lanza);if(op.length>1)mtMenuAbre(b,'Lanzar '+name,op);else lanza(lv);break;}   // con un solo nivel posible no hay nada que elegir
    case 'encsave':saveEncounter();break;
    case 'encload':loadEncounter(PRESETS[+b.dataset.i]);break;
    case 'encdel':{const p=PRESETS[+b.dataset.i];PRESETS.splice(+b.dataset.i,1);savePresets();renderEnc();toast(`«${p.n}» borrado`);break;}
    case 'vadd':{const m=tpl(b.dataset.k);const sel=b.closest('.vitem,.spdet').querySelector('select');addFromTpl(m,sel.value,1);toast(`${m.n} añadido al combate`);break;}
  }
}

export {extraAct};
