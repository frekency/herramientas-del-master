/* Una app de escritorio de mentira para probar mando.html sin red (tests/mando-pagina.test.mjs): el cliente de Supabase vive en la propia página y el canal cifrado es el de verdad.
   APP.pide: las acciones recibidas; APP.hola: el último saludo; APP.D: los datos; APP.manda(p): cambia partes. ?modo=ver para el dispositivo de los jugadores. */
import {abreCanal} from '/js/mando/canal.js';
const L=new Set(),SB={channel(sala){return {sala,cb:null,on(_t,_f,cb){this.cb=cb;return this;},subscribe(f){L.add(this);queueMicrotask(()=>f('SUBSCRIBED'));return this;},
  async send(m){for(const x of L)if(x!==this&&x.sala===sala)x.cb({payload:JSON.parse(JSON.stringify(m.payload))});return 'ok';}};},removeChannel(c){L.delete(c);}};
window.supabase={createClient:()=>SB};
const Q=new URLSearchParams(location.search),modo=Q.get('modo')==='ver'?'ver':'master';
const TX='La puerta está cerrada con tres vueltas de llave y huele a sal y a cera quemada.\n\nQuien pegue la oreja oye respirar a alguien al otro lado, muy despacio, como si durmiera de pie.';
const cr=(id,n,pg,max,ini,o={})=>({id,n,pg,max,tmp:0,ca:14,ini,col:'#c0504d',oc:false,cae:pg<=0,mu:false,con:[],pj:false,ds:0,df:0,la:null,...o});
const tir=(id,quien,etq,det,total,o={})=>({id,quien,etq,det,total,nat20:false,nat1:false,t:1.76e12+id*1000,...o});
const NOTA={id:'n1',n:'La casa de la marea',tipo:'lugar',tn:'Lugar',img:'i1',sec:[{t:'',x:TX},{t:'Secretos',x:'El farero es un doppelgänger. <b>No</b> lo sabe nadie.\nLa llave está en el pozo.'},{t:'Tesoro',x:Array(8).fill(TX).join('\n\n')}]};
const D={
  combate:{act:true,ronda:3,turno:'c2',des:true,dlg:null,lista:[cr('p1','Lyra Vientonegro',31,38,21,{pj:true,col:'#5b9bd5',tmp:5,cas:'C4',and:null}),cr('c2','Capitán bandido',42,65,17,{con:[{k:'envenenado',t:'Envenenado',r:2}],la:[2,3]}),cr('c3','Bandido 1',0,11,12),cr('c4','Bandido 2',7,11,12,{oc:true}),cr('p2','Borin',9,44,8,{pj:true,col:'#70ad47'})]},
  cat:[['agotamiento','Agotamiento'],['asustado','Asustado'],['envenenado','Envenenado'],['derribado','Derribado']],
  ficha:{id:'c2',n:'Capitán bandido',pg:42,max:65,tmp:0,con:[],m:'Capitán bandido',sub:'Humanoide · mediano',ca:'15',vel:'9 m',ini:'+3',pen:0,ab:[['FUE',15,2,4],['DES',16,3,5],['CON',14,2,2],['INT',14,2,2],['SAB',11,0,2],['CAR',14,2,2]],lin:[['Habilidades','Atletismo +4, Engaño +4'],['VD','2']],la:null,lr:null,
    sec:[['Acciones',[{n:'Cimitarra',t:'Ataque cuerpo a cuerpo: +5 al ataque, alcance 1,5 m. Impacto: 6 (1d6 + 3) de daño cortante.',tag:'',dia:null,gas:null},{n:'Aliento',t:'Salvación de Constitución CD 13 o 4d6 de daño.',tag:'Recarga 5–6',dia:null,gas:false}]]],spc:null},
  grupo:{lista:[{id:'p1',n:'Lyra Vientonegro',col:'#5b9bd5',pg:31,max:38,tmp:5,cls:'Maga 5',ca:13,con:[],esp:[{lv:1,max:4,uso:1},{lv:2,max:3,uso:3},{lv:3,max:2,uso:0}],rec:[{id:'r',n:'Recuperación arcana',max:1,uso:0}]},{id:'p2',n:'Borin',col:'#70ad47',pg:9,max:44,tmp:0,cls:'Guerrero 5',ca:18,con:[{k:'derribado',t:'Derribado'}],esp:[],rec:[{id:'a',n:'Oleada de acción',max:1,uso:1},{id:'s',n:'Dados de superioridad',max:12,uso:3}]}]},
  escena:{v:3,mv:{l:[['p1','Lyra Vientonegro'],['c2','Capitán bandido']],sel:{id:'c2',cas:'F7',and:{t:'6 m de 9 m',pasa:false}}},vents:[{n:1,t:'La taberna',telon:false,disp:false},{n:3,t:'',telon:false,disp:true}],capas:[{id:'k1',tipo:'texto',n:'Título',on:true},{id:'k2',tipo:'imagen',n:'Retrato',on:false}],cu:[],pl:[{id:'e1',n:'La taberna'},{id:'e2',n:'El faro'}],bor:true},
  sonido:{vents:[{n:1,t:'La taberna',telon:false,esc:true,capas:[{id:'am',on:true,vis:true,vol:60,f:'lluvia.mp3'}]}],amb:[{id:'a1',n:'Tormenta'},{id:'a2',n:'Taberna'}],gen:{vol:80,mudo:false}},
  mesa:{tipo:'aviso',titulo:'La taberna del Tuerto',texto:'Llueve sobre Puerto Ceniza'},ini:null,cu:null,telon:null,grp:null,dado:null,
  ordenj:{act:true,ronda:3,lista:[{n:'Lyra Vientonegro',actual:false,caido:false,col:'#5b9bd5',tok:'i2'},{n:'Enemigo oculto',actual:true,caido:false,col:'#888888',tok:''},{n:'Bandido',actual:false,caido:true,col:'#c0504d',tok:''}]},
  arte:{a1:{id:'a1',n:'Ismark',tn:'PNJ',img:'i3',mini:'i4'},a2:{id:'a2',n:'',tn:'',img:'i5',mini:'i6'},a3:null},
  cuentas:[{id:'q1',n:'La marea sube',corre:true,queda:0,fin:Date.now()+754000,total:900000},{id:'q2',n:'La cuerda se quema',corre:false,queda:60000,fin:null,total:60000},{id:'q3',n:'El ritual',corre:true,queda:0,fin:Date.now()-1000,total:60000}],
  dados:{on:true,rueda:false,quien:[{id:'p1',n:'Lyra Vientonegro'},{id:'c2',n:'Capitán bandido'}],ult:[tir(9,'Lyra Vientonegro','Salvación de Destreza','[20] + 5',25,{nat20:true}),tir(8,'','Daño de bola de fuego','[6 5 4 1 3 2 6 6]',33),tir(7,'Borin','Ataque','[1] + 7',8,{nat1:true})]},
};
const bl=(...l)=>l.map((b,i)=>typeof b==='string'?{id:'b'+i,t:b}:{id:'b'+i,...b});
const PANT=modo==='ver'
  ?[{id:'v1',n:'Mesa',t:'ventana'},{id:'v2',n:'Partida',t:'bloques',bl:bl('orden',{t:'grupo',pg:true,esp:true,rec:true,ca:false},{t:'nota',nid:'n1'},{t:'arte',nids:['a1','a2','a3']},'dados','cuentas',{t:'texto',tx:'Nos vemos el jueves.\nTraed dados.'},'ficha')}]
  :[{id:'m1',n:'Combate',t:'bloques',bl:bl('turno','orden','ficha')},{id:'m2',n:'Grupo',t:'bloques',bl:bl({t:'grupo',pg:true,esp:true,rec:true,ca:true})},{id:'m3',n:'Ventana',t:'ventana'},{id:'m4',n:'Notas',t:'bloques',bl:bl('notas')},{id:'m5',n:'Arte',t:'bloques',bl:bl('galeria')},{id:'m6',n:'Dados',t:'bloques',bl:bl('dados')},{id:'m7',n:'Sonido',t:'bloques',bl:bl('sonido')},{id:'m8',n:'El faro',t:'escena'},{id:'m9',n:'Miscelánea',t:'bloques',bl:bl({t:'texto',w:2,tx:'Recordatorio: la contraseña del faro es «sal».'},{t:'arte',nids:['a1','a2','a3']},'cuentas','mesa',{t:'nota',nid:'n1'})}];
const TIPOS=[['npc','PNJ'],['lugar','Lugares'],['mision','Misiones'],['objeto','Objetos'],['handout','Imágenes y documentos']];
const FONDO=Array.from({length:95},(_,i)=>{const t=TIPOS[i%5];return {id:'n'+(i+1),n:i?t[1]+' número '+(i+1):NOTA.n,tipo:t[0],tn:t[1],mini:i%3?'i'+(20+i):''};});
const imagen=id=>{const n=+id.slice(1),h=n*47%360;return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="hsl(${h} 35% 30%)"/><circle cx="150" cy="140" r="70" fill="hsl(${h} 40% 65%)"/><path d="M40 400q110-230 220 0" fill="hsl(${h} 40% 50%)"/></svg>`);};
const QUE={turno:['combate','cat'],orden:modo==='ver'?['ordenj']:['combate','cat'],ficha:['ficha','combate','cat'],grupo:['grupo'],sonido:['sonido'],mesa:['escena'],nota:['notas'],notas:['notas'],arte:['arte','escena'],galeria:['escena'],dados:['dados'],cuentas:['cuentas'],texto:[]};
const MARCO=['mesa','ini','cu','telon','grp','dado'];
let env={},n=0,yo='',nv='';
const APP=window.APP={D,PANT,pide:[],hola:null,imgs:[],calla:false,s:'sesion-1',canal:null,falla:'',
  pon(todo){if(APP.calla||!yo)return;const p=PANT.find(x=>x.id===(APP.hola||{}).pag)||PANT[0],ks=p.t==='bloques'?p.bl.flatMap(b=>QUE[b.t]):p.t==='ventana'&&modo==='master'?['escena',...MARCO]:MARCO,o={},P={off:'',pant:PANT,pag:p.id};
    for(const k of new Set(ks))P[k]=k==='notas'?{n1:NOTA,...(nv?{[nv]:{...NOTA,id:nv}}:{})}:D[k];
    if(todo)env={};
    for(const k in P){const j=JSON.stringify(P[k]);if(todo||env[k]!==j){env[k]=j;o[k]=JSON.parse(j);}}
    if(Object.keys(o).length)n++;APP.canal.manda({t:'est',para:yo,s:APP.s,n,todo:!!todo,modo,vent:3,nombre:'iPad del máster',p:o});},
};
APP.canal=await abreCanal(SB,'AAAAAAAAAAAAAAAAAAAAAA',{soy:'app',alLlegar(o){
  if(APP.calla)return;
  if(o.t==='hola'){const nue=yo!==o.c;yo=o.c;nv=o.nv||'';APP.hola=o;APP.pon(nue||o.todo||o.s!==APP.s);}
  else if(o.t==='img'){APP.imgs.push(...o.ids);for(const id of o.ids)APP.canal.manda({t:'img',para:yo,s:APP.s,id,src:imagen(id)});}
  else if(o.t==='acc'){APP.pide.push(o.a);const a=o.a,r={t:'res',para:yo,s:APP.s,id:o.id,ok:a.k!==APP.falla,txt:''};
    if(a.k==='busca'){const l=FONDO.filter(x=>(!a.tipo||x.tipo===a.tipo)&&x.n.toLowerCase().includes(a.q.toLowerCase())&&(a.que!=='arte'||x.mini));r.dat={l:l.slice(a.de,a.de+40),mas:l.length>a.de+40,tipos:TIPOS};}
    APP.canal.manda(r);}}});
setInterval(()=>APP.pon(false),300);
