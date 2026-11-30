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
  for(const n of ['Bestia de la tierra','Bestia del mar','Bestia del cielo','Insecto gigante','Espíritu bestial'])assert.ok(!l.some(c=>c.n===n),n);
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
