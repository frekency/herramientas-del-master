// Subir de nivel: lo que da y lo que pide cada nivel sale de los datos de la clase (x.prog, x.niv, x.subniv del compendio) y se decide antes de confirmar.
import {testM as test,MANUAL} from './manual.mjs';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const D=MANUAL;
const fold=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const datos=Object.fromEntries(D.clases.map(x=>[fold(x.n),x]));
const textos=D.rasgos;
const ficha=(c,n,extra={})=>F.norm({id:'a',nombre:'X',car:{fue:10,des:12,con:14,int:12,sab:16,car:10},niveles:Array.from({length:n},()=>({c,hp:6})),...extra});
const ids=nd=>nd.pide.map(p=>p.id);
const conjuros=(lv,cls)=>D.conjuros.filter(x=>x.lv===lv&&x.cls.includes(cls)).map(x=>x.n);
const bestias=(vd,vuelo)=>D.criaturas.filter(c=>F.formaValida(c,{vd,vuelo}));

test('Druida 2: da Forma salvaje y Encontrar familiar, y pide cuatro formas de bestia de VD 1/4 sin vuelo',()=>{
  const nd=F.nivelDa(ficha('druida',1),'druida',datos,{},textos);
  assert.equal(nd.nc,2);
  assert.ok(nd.rasgos.includes('Forma salvaje')&&nd.rasgos.includes('Compañero salvaje'));
  assert.deepEqual(nd.recursos.map(r=>[r.n,r.de,r.a]),[['Forma salvaje',0,2]]);
  assert.ok(nd.da.some(d=>d.t==='cj'&&d.l.some(([n])=>n==='Encontrar familiar')));
  const fo=nd.pide.find(p=>p.t==='formas');assert.equal(fo.n,4);assert.ok(!fo.opc&&fo.sug.includes('Lobo'),'obligatorias, con sugeridas');assert.equal(fo.vd,0.25);assert.ok(!fo.vuelo);
  assert.ok(ids(nd).includes('preparados'),'un conjuro preparado más, de la tabla');
});
test('formas: solo bestias, sin invocaciones ni enjambres, sin vuelo salvo desde el nivel 8',()=>{
  const l=bestias(0.25,0);assert.ok(l.length>20);
  for(const c of l){assert.ok(/beast|bestia/i.test(c.ty));assert.ok(F.crNum(c.cr)<=0.25);assert.ok(!/volar|fly/i.test(c.sp||''),c.n);}
  for(const n of ['Bestia de tierra firme','Bestia de los mares','Bestia del cielo','Insecto gigante','Espíritu bestial'])assert.ok(!l.some(c=>c.n===n),n);
  assert.ok(bestias(1,1).some(c=>/volar/.test(c.sp||'')),'con vuelo permitido entran las voladoras');
  assert.ok(!bestias(1,0).some(c=>/volar/.test(c.sp||'')));
});
test('formas: cupo y VD por nivel (4 → 6 → 8) y Círculo de la luna sube el VD',()=>{
  const f=ficha('druida',8);
  assert.deepEqual(F.formasTope(f,'druida',datos,2,''),{n:4,vd:0.25,vuelo:0});
  assert.deepEqual(F.formasTope(f,'druida',datos,4,''),{n:6,vd:0.5,vuelo:0});
  assert.deepEqual(F.formasTope(f,'druida',datos,8,''),{n:8,vd:1,vuelo:1});
  assert.equal(F.formasTope(f,'druida',datos,9,'Círculo de la luna').vd,3,'Luna: VD = nivel/3');
  assert.equal(F.formasTope(f,'druida',datos,3,'Círculo de la luna').vd,1);
});
test('subirNivel no deja subir hasta que está todo elegido y luego aplica las elecciones',()=>{
  const f=ficha('druida',1),fo=bestias(0.25,0).slice(0,4).map(c=>c.n),cj=conjuros(1,'Druida');
  const r0=F.subirNivel(f,{c:'druida',hp:5},{pick:{formas:fo.slice(0,3),preparados:[cj[0]]}},datos,textos);
  assert.equal(r0.ok,false);assert.equal(r0.error,'faltan_elecciones');assert.ok(r0.faltan.includes('formas'));
  const r=F.subirNivel(f,{c:'druida',hp:5},{pick:{formas:fo,preparados:[cj[0]]},lv:{[cj[0]]:1}},datos,textos);
  assert.ok(r.ok,r.error);
  const g=F.rasgosNivel(r.f,datos,textos);
  assert.deepEqual(g.formas,fo);
  assert.ok(g.conjuros.includes(cj[0])&&g.magia.prep.includes(cj[0]));
  assert.ok(g.magia.sp.includes('Encontrar familiar')&&g.conjuros.includes('Encontrar familiar'),'lo que da un rasgo va siempre preparado');
  assert.equal(g.magia.niv['Encontrar familiar'],1);
  assert.equal(g.recursos.find(r=>r.a==='druida:forma_salvaje').max,2);
});
test('Druida 3: subclase obligatoria; Círculo de la luna da sus conjuros y el de la tierra pide terreno',()=>{
  const f=ficha('druida',2),cj=conjuros(2,'Druida')[0]||conjuros(1,'Druida')[0];
  assert.ok(ids(F.nivelDa(f,'druida',datos,{},textos)).includes('subclase'));
  const luna=F.nivelDa(f,'druida',datos,{subclase:'Círculo de la luna'},textos);
  assert.deepEqual(luna.da.flatMap(d=>d.l.map(x=>x[0])).sort(),['Curar heridas','Rayo de luna','Voluta estelar']);
  const tierra=F.nivelDa(f,'druida',datos,{subclase:'Círculo de la tierra'},textos);
  assert.ok(ids(tierra).includes('opcion:terreno'));
  const polar=F.nivelDa(f,'druida',datos,{subclase:'Círculo de la tierra',eleg:{terreno:'polar'}},textos);
  assert.ok(polar.da.some(d=>d.l.some(([n])=>n==='Rayo de escarcha')));
  assert.deepEqual(F.nivelFalta(luna,{subclase:'Círculo de la luna',pick:{preparados:[cj]}}),[]);
  assert.deepEqual(F.nivelFalta(luna,{pick:{preparados:[cj]}}),['subclase']);
});
test('mejora de característica o dote en 4, 8, 12, 16 y 19 (guerrero también en 6 y 14, pícaro en 10)',()=>{
  const nv=(c,n)=>F.nivelDa(ficha(c,n-1),c,datos,{},textos).pide.some(p=>p.t==='mejora');
  for(const n of [4,8,12,16,19])assert.ok(nv('druida',n),'druida '+n);
  assert.ok(!nv('druida',5));assert.ok(nv('guerrero',6)&&nv('guerrero',14));assert.ok(nv('picaro',10));
});
test('lo que sube la tabla se lee de x.prog: trucos y conjuros nuevos con su nivel máximo',()=>{
  const nd=F.nivelDa(ficha('mago',4),'mago',datos,{},textos);   // nivel 5 de mago: espacios de nivel 3
  assert.equal(nd.pide.find(p=>p.id==='preparados').nivelMax,3);
  assert.ok(nd.espacios&&nd.espacios.despues[2]===2);
  assert.ok(nd.pide.some(p=>p.t==='libro'&&p.n===2),'el mago añade dos conjuros a su libro por nivel');
  assert.ok(nd.pide.find(p=>p.id==='preparados').desde==='libro');
});
test('caballero arcano y embaucador arcano lanzan conjuros desde el nivel 3 (un tercio)',()=>{
  for(const [c,sub] of [['guerrero','Caballero arcano'],['picaro','Embaucador arcano']]){
    const f=ficha(c,2),nd=F.nivelDa(f,c,datos,{subclase:sub},textos);
    assert.equal(nd.pide.find(p=>p.t==='truco').n,2);assert.equal(nd.pide.find(p=>p.t==='conjuro').n,3);
    assert.deepEqual(nd.espacios.despues.slice(0,2),[2,0]);
    const g=ficha(c,3,{subclase:sub});assert.deepEqual(F.espacios(g).slots.slice(0,2),[2,0]);assert.equal(F.magia(g).hab,'int');
    assert.deepEqual(F.espacios(ficha(c,7,{subclase:sub})).slots.slice(0,2),[4,2]);
    assert.deepEqual(F.espacios(ficha(c,13,{subclase:sub})).slots.slice(0,3),[4,3,2]);
    assert.equal(F.espacios(ficha(c,3)).nivelCaster,0,'sin esa subclase no lanza');
  }
});
test('brujo: las invocaciones salen del compendio y respetan su nivel mínimo',()=>{
  const nd=F.nivelDa(ficha('brujo',1),'brujo',datos,{},textos);
  const p=nd.pide.find(x=>x.t==='lista');assert.equal(p.n,2);assert.equal(p.et,'Invocación');
  assert.equal(p.meta['Castigo arcano'].min,5);assert.equal(p.meta['Castigo arcano'].req,'Pacto del filo');
  const r=F.subirNivel(ficha('brujo',1),{c:'brujo',hp:5},{pick:{lista:['Armadura de sombras','Vista del diablo'],preparados:[conjuros(1,'Brujo')[0]]},txt:{'Armadura de sombras':'<p>Puedes lanzar <i>armadura de mago</i> sobre ti.</p>'}},datos,textos);
  assert.ok(r.ok,r.error);assert.ok(r.f.rasgos.some(x=>x.n==='Invocación: Armadura de sombras'&&/armadura de mago/.test(x.txt)));
});
test('especie: el nivel 3 del Alto elfo se anuncia y deja el conjuro con su nivel y la aptitud elegida',()=>{
  let f=ficha('guerrero',2,{especie:'Elfo',lin:{v:{linaje:'alto',apt:'int'}}});
  const esp=D.especies.find(e=>e.n==='Elfo'),lvDe=n=>(D.conjuros.find(c=>c.n===n)||{}).lv;
  f=F.sincEspecie(f,esp,lvDe);
  const nd=F.nivelDa(f,'guerrero',datos,{subclase:'Campeón'},textos,esp);
  assert.ok(nd.especie.some(x=>x.cj.includes('Detectar magia')));
  const r=F.subirNivel(f,{c:'guerrero',hp:6},{subclase:'Campeón'},datos,textos);assert.ok(r.ok,r.error);
  const g=F.sincEspecie(F.rasgosNivel(r.f,datos,textos),esp,lvDe);
  assert.equal(g.magia.niv['Detectar magia'],1);assert.ok(g.magia.sp.includes('Detectar magia'));assert.equal(g.magia.hab,'int');
});
test('los datos del módulo traen x.niv y x.subniv validados (node tools/niveles-clase.mjs)',()=>{
  const dr=D.clases.find(c=>c.n==='Druida');
  assert.ok(dr.niv&&dr.niv[2]&&dr.subniv['Círculo de la luna']);
  for(const c of D.clases)for(const l of [...Object.values(c.niv||{}),...Object.values(c.subniv||{}).flatMap(o=>Object.values(o))])for(const e of l){
    for(const d of e.da||[])if(d.t==='cj')for(const [n,q] of d.l)assert.ok(D.conjuros.some(x=>x.n===n&&x.lv===q),c.n+': '+n);
  }
});

/* ---- Idiomas, herramientas, maestría con armas, competencias fijas y dotes al subir de nivel ---- */
const fuerte=(c,n,extra)=>ficha(c,n,{car:{fue:15,des:14,con:14,int:12,sab:16,car:10},...extra});
const armasMae=[...new Set(D.objetos.filter(x=>x.arma&&x.arma.mae).map(x=>x.n))];
test('Explorador 2: pide dos idiomas (Explorador hábil) y los anota en la hoja',()=>{
  const nd=F.nivelDa(ficha('explorador',1),'explorador',datos,{},textos);
  assert.ok(nd.pide.some(p=>p.t==='idioma'&&p.n===2));
  const cj=conjuros(1,'Explorador')[0];
  const r=F.subirNivel(ficha('explorador',1),{c:'explorador',hp:6},{pick:{estilo:['Defensa'],pericia:['percepcion'],idioma:['Elfo','Enano'],preparados:[cj]}},datos,textos);
  assert.ok(r.ok,r.error);assert.ok(r.f.otras.idiomas.includes('Elfo')&&r.f.otras.idiomas.includes('Enano'));
  assert.equal(F.subirNivel(ficha('explorador',1),{c:'explorador',hp:6},{pick:{estilo:['Defensa'],pericia:['percepcion'],idioma:['Elfo'],preparados:[cj]}},datos,textos).error,'faltan_elecciones');
});
test('Maestro del combate 3: herramienta de artesano y habilidad (Estudioso de la guerra)',()=>{
  const nd=F.nivelDa(ficha('guerrero',2),'guerrero',datos,{subclase:'Maestro del combate'},textos);
  assert.ok(nd.pide.some(p=>p.t==='herramienta'&&p.cat==='artesano'));
  const h=nd.pide.find(p=>p.t==='habilidad');assert.ok(h.de.includes('atletismo')&&!h.de.includes('arcanos'));
});
test('Conocimiento primigenio es de la clase: todos los bárbaros eligen habilidad en el 3',()=>{
  for(const sub of ['Senda del berserker','Senda del corazón salvaje','Senda del fanático']){
    const nd=F.nivelDa(ficha('barbaro',2),'barbaro',datos,{subclase:sub},textos);
    assert.equal(nd.pide.filter(p=>p.t==='habilidad').length,1,sub);
  }
});
test('maestría con armas: la columna de la tabla pide un tipo de arma más (bárbaro y guerrero, nivel 4) y se aplica sin pasar el cupo',()=>{
  for(const c of ['barbaro','guerrero']){
    const f=ficha(c,3,{subclase:c==='barbaro'?'Senda del corazón salvaje':'Campeón',maestrias:armasMae.slice(0,c==='barbaro'?2:3)});
    const nd=F.nivelDa(f,c,datos,{},textos),p=nd.pide.find(x=>x.t==='maestria');
    assert.ok(p&&p.n===1,c);assert.equal(p.melee,c==='barbaro');
    const r=F.subirNivel(f,{c,hp:6,mejora:{fue:2}},{pick:{maestria:[armasMae[10]]}},datos,textos);
    assert.ok(r.ok,r.error);assert.ok(r.f.maestrias.includes(armasMae[10]));assert.equal(r.f.maestrias.length,f.maestrias.length+1);
  }
});
test('competencias fijas del nivel: salvaciones, habilidades, armas, armaduras y herramientas',()=>{
  const g=(c,n,sub)=>F.rasgosNivel(ficha(c,n,sub?{subclase:sub}:{}),datos,textos);
  assert.ok(g('picaro',3,'Asesino').otras.herramientas.includes('Útiles de envenenador'));
  assert.deepEqual(g('picaro',15).salvac.filter(a=>['sab','car'].includes(a)).sort(),['car','sab']);
  assert.equal(g('monje',14).salvac.length,6);
  const v=g('bardo',3,'Colegio del valor');assert.ok(v.otras.armas.includes('Marciales')&&v.otras.armaduras.includes('Escudos'));
  const m=g('monje',3,'Guerrero de la misericordia');assert.equal(m.habil.medicina,1);assert.ok(m.otras.herramientas.includes('Útiles de herborista'));
  assert.ok(g('explorador',7,'Acechador en la penumbra').salvac.includes('sab'));
});
test('brujo: las invocaciones que piden un truco que cause daño llevan la marca en los datos',()=>{
  const p=F.nivelDa(ficha('brujo',1),'brujo',datos,{},textos).pide.find(x=>x.t==='lista');
  assert.equal(p.meta['Descarga agónica'].truco,'dano');assert.equal(p.meta['Descarga ahuyentadora'].truco,'ataque');assert.equal(p.meta['Lanza sobrenatural'].truco,'lejos');
});
test('dotes: requisitos y característica que sube salen del texto de la dote',()=>{
  const d=n=>D.dotes.find(x=>x.n===n);
  assert.deepEqual(F.doteLeer(d('Acechador')).ab,['des']);assert.deepEqual(F.doteLeer(d('Acechador')).req.car,['des']);
  assert.deepEqual(F.doteLeer(d('Lanzador ritual')).req.car,['int','sab','car']);
  assert.equal(F.doteLeer(d('Don de la velocidad')).tope,30);assert.equal(F.doteLeer(d('Don de la velocidad')).ab.length,6);
  assert.ok(F.doteLeer(d('Versado en un elemento')).rep&&F.doteLeer(d('Mejora de característica')).rep);
  const guerrero=fuerte('guerrero',3),mago=ficha('mago',3,{car:{fue:8,des:10,con:14,int:16,sab:10,car:10}});
  const el=(f,nv=4)=>F.dotesElegibles(f,D.dotes,datos,nv).map(x=>x.n);
  assert.ok(!el(guerrero).includes('Lanzador en combate')&&el(mago).includes('Lanzador en combate'),'pide lanzar conjuros');
  assert.ok(!el(mago).includes('Acechador')&&el(guerrero).includes('Acechador'),'Destreza 13');
  assert.ok(el(guerrero).includes('Alerta')&&!el(guerrero).includes('Don de la velocidad')&&!el(guerrero).includes('Mejora de característica'),'«u otra dote de tu elección»: también las de origen');
  assert.ok(el(guerrero).includes('Defensa')&&!el(mago).includes('Defensa'),'las de estilo de combate, solo si la clase da ese rasgo');
  assert.ok(el(fuerte('guerrero',18),19).includes('Don de la velocidad'),'los dones épicos desde el 19');
  const r=F.subirNivel(mago,{c:'mago',hp:5,mejora:{dote:'Acechador'}},{dotes:D.dotes,pick:{}},datos,textos);
  assert.equal(r.error,'dote_requisitos');assert.deepEqual(r.faltan,['Destreza 13']);
});
test('dotes: Resiliente sube la característica y da su salvación; no deja subir sin elegir',()=>{
  const f=fuerte('guerrero',3),dotes=D.dotes;
  const falta=F.subirNivel(f,{c:'guerrero',hp:6,mejora:{dote:'Resiliente'}},{dotes,pick:{maestria:[armasMae[0]]}},datos,textos);
  assert.equal(falta.error,'faltan_elecciones');assert.deepEqual(falta.faltan,['dote.car']);
  const r=F.subirNivel(f,{c:'guerrero',hp:6,mejora:{dote:'Resiliente'}},{dotes,pick:{'dote.car':['sab'],maestria:[armasMae[0]]}},datos,textos);
  assert.ok(r.ok,r.error);assert.equal(r.f.car.sab,17);assert.ok(r.f.salvac.includes('sab'));assert.ok(r.f.dotes.includes('Resiliente'));
});
test('dotes: Experto en habilidades, Influencia feérica y Maestro de armas',()=>{
  const dotes=D.dotes,m0=armasMae[0];
  const e=F.subirNivel(fuerte('guerrero',3,{habil:{atletismo:1}}),{c:'guerrero',hp:6,mejora:{dote:'Experto en habilidades'}},{dotes,pick:{'dote.car':['fue'],'dote.hab':['sigilo'],'dote.per':['atletismo'],maestria:[m0]}},datos,textos);
  assert.ok(e.ok,e.error);assert.equal(e.f.habil.sigilo,1);assert.equal(e.f.habil.atletismo,2);assert.equal(e.f.car.fue,16);
  const car={fue:15,des:14,con:14,int:12,sab:10,car:10},cj=conjuros(1,'Mago').find(n=>['adivinacion','encantamiento'].includes(String(D.conjuros.find(x=>x.n===n).sch).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()));
  const i=F.subirNivel(ficha('guerrero',3,{car}),{c:'guerrero',hp:6,mejora:{dote:'Influencia feérica'}},{dotes,pick:{'dote.car':['sab'],'dote.cj':[cj],maestria:[m0]},lv:{[cj]:1}},datos,textos);
  assert.ok(i.ok,i.error);assert.ok(i.f.conjuros.includes('Paso brumoso')&&i.f.magia.sp.includes('Paso brumoso')&&i.f.magia.sp.includes(cj));assert.equal(i.f.magia.hab,'sab','sin clase que lance conjuros, la aptitud es la que sube la dote');
  const base=fuerte('guerrero',3,{maestrias:armasMae.slice(1,4)});
  const w=F.subirNivel(base,{c:'guerrero',hp:6,mejora:{dote:'Maestro de armas'}},{dotes,pick:{'dote.car':['fue'],maestria:[m0],'dote.mae':[armasMae[9]]}},datos,textos);
  assert.ok(w.ok,w.error);assert.equal(w.f.maestrias.length,5);assert.ok(w.f.maestrias.includes(armasMae[9]));
  assert.equal(F.maestriaCupo(ficha('mago',3,{dotes:['Maestro de armas']}),datos),1,'la dote da una maestría aunque la clase no tenga');
});
test('dotes: Chef, Envenenador y Entrenamiento con armas marciales anotan sus competencias',()=>{
  const f=ficha('mago',5,{dotes:['Chef','Envenenador','Entrenamiento con armas marciales']});
  assert.ok(f.otras.herramientas.includes('Útiles de cocinero')&&f.otras.herramientas.includes('Útiles de envenenador'));assert.ok(f.otras.armas.includes('Marciales'));
});
test('especie: el recurso del linaje se enlaza al rasgo y lo borrado a mano no reaparece al subir',()=>{
  const esp=D.especies.find(e=>e.n==='Elfo'),lvDe=n=>(D.conjuros.find(c=>c.n===n)||{}).lv;
  const f=F.sincEspecie(ficha('guerrero',2,{especie:'Elfo',lin:{v:{linaje:'alto',apt:'int'}}}),esp,lvDe);
  const r=F.subirNivel(f,{c:'guerrero',hp:6},{subclase:'Campeón'},datos,textos);assert.ok(r.ok,r.error);
  const g=F.sincEspecie(F.rasgosNivel(r.f,datos,textos),esp,lvDe);
  assert.ok(g.rasgos.find(x=>x.n==='Linaje élfico: Alto elfo').r,'enlaza el recurso de este nivel (Detectar magia)');
  g.conjuros=g.conjuros.filter(c=>c!=='Detectar magia');g.magia.sp=g.magia.sp.filter(c=>c!=='Detectar magia');
  const r2=F.subirNivel(g,{c:'guerrero',hp:6,mejora:{fue:2}},{pick:{maestria:[armasMae[0]]}},datos,textos);assert.ok(r2.ok,r2.error);
  const g2=F.sincEspecie(F.rasgosNivel(r2.f,datos,textos),esp,lvDe);
  assert.ok(!g2.conjuros.includes('Detectar magia'),'lo quitado a mano no vuelve');assert.ok(g2.conjuros.includes('Prestidigitación'));
});

/* ---- Efectos de dotes en la hoja y truco del Alto elfo ---- */
test('dotes con efecto en la hoja: Duro suma 2 PG por nivel, Veloz 3 m de velocidad y Alerta la competencia a la iniciativa',()=>{
  const base=ficha('guerrero',5),conDuro=ficha('guerrero',5,{dotes:['Duro']});
  assert.equal(F.hpMax(conDuro),F.hpMax(base)+10,'2 por cada uno de los 5 niveles');
  assert.equal(F.iniciativa(ficha('guerrero',5,{dotes:['Alerta']})),F.iniciativa(base)+F.prof(base));
  assert.equal(F.velTxt(ficha('guerrero',5,{dotes:['Veloz'],vel:'9 m'})),'12 m');assert.equal(F.velTxt(ficha('guerrero',5,{vel:'9 m'})),'9 m');
  assert.equal(F.velTxt(ficha('guerrero',5,{dotes:['Veloz'],vel:'10,5 m'})),'13,5 m');
});
test('Alto elfo: tras el descanso largo se ofrece cambiar el truco del linaje y el cambio no se deshace al subir',()=>{
  const esp=D.especies.find(e=>e.n==='Elfo'),lvDe=n=>(D.conjuros.find(c=>c.n===n)||{}).lv;
  let f=F.sincEspecie(ficha('guerrero',3,{especie:'Elfo',lin:{v:{linaje:'alto',apt:'int'}}}),esp,lvDe);
  assert.ok(!F.decisiones(f,datos).some(d=>d.id==='truco-alto-elfo'),'antes del descanso no hay decisión');
  f=F.descansoLargo(f).f;
  assert.ok(F.decisiones(f,datos,'largo').some(d=>d.id==='truco-alto-elfo'));
  const cp=D.conjuros.find(c=>c.lv===0&&c.cls.includes('Mago')&&c.n!=='Prestidigitación').n;
  const r=F.trucoLinaje(f,cp);assert.ok(r.ok,r.error);
  assert.ok(r.f.conjuros.includes(cp)&&!r.f.conjuros.includes('Prestidigitación'));assert.ok(r.f.magia.sp.includes(cp));assert.equal(r.f.lin.v.truco,cp);
  assert.ok(!F.decisiones(r.f,datos,'largo').some(d=>d.id==='truco-alto-elfo'),'resuelta');
  const g=F.sincEspecie(r.f,esp,lvDe);assert.ok(!g.conjuros.includes('Prestidigitación'),'la especie no lo vuelve a añadir');
  assert.equal(F.trucoLinaje(ficha('guerrero',3),cp).error,'no_existe','solo el Alto elfo');
  assert.equal(F.trucoLinaje(r.f,cp).error,'ya_esta');
});
