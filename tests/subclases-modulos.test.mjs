// Subclases de otros manuales: el módulo trae su mecánica (rasgo «Subclase» → mec) y la hoja la une a la clase. Datos inventados: aquí no va contenido de ningún libro.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const clase={n:'Brujo',sub:['Vieja'],prog:{cols:[],filas:Array.from({length:20},(_,i)=>({rasgos:i===2?['Subclase de brujo']:[]}))},recursos:[],ef:{}};
const mec={
  rec:[{id:'dados',n:'Dados',nv:1,max:{pb:1,por:2},rec:'largo'},{id:'marca_a',n:'Marca A',nv:3,max:1,rec:'corto',rasgo:'Marca: A'}],
  ef:[{nv:1,n:'Forma',ef:[{t:'estado',id:'forma',n:'Forma',gasta:'dados',txt:'{x}',v:{x:{lv:{3:'1d6',5:'1d8'}}},ef:[{t:'cab',f:'int',min:1,sin:'media_escudo'},{t:'arma',n:'Garra',dano:'1d6',tipo:'cortante',ab:'fue'},{t:'atq',ab:'sab',sa:1,tipo:'fuerza',alc:3}]},
    {t:'resiste',tipos:['fuego'],eleg:{tipo:'a'}},{t:'resiste',tipos:['frío'],eleg:{tipo:'b'}}]}],
  niv:{3:[{pide:[{t:'opcion',id:'tipo',n:1,ops:[{v:'a',n:'A'},{v:'b',n:'B'}]}]}]},
  conj:[{l:['Uno']},{si:{eleg:{tipo:'a'}},l:['Dos']}]};
const datos={brujo:F.conSubclases(clase,[{sub:'Nueva',mec},{sub:'Vieja'}])};
const textos=[1,3,6].map(nv=>({tipo:'Rasgo de subclase',cls:'Brujo',sub:'Nueva',nv,n:'Rasgo '+nv,d:'x'}));
const ficha=(n,o={})=>F.norm({id:'a',nombre:'X',car:{fue:14,des:10,con:12,int:16,sab:18,car:16},niveles:Array.from({length:n},()=>({c:'brujo',hp:5})),...o});

test('la subclase del módulo se ofrece con las de la clase, sin repetir ni tocar los datos de origen',()=>{
  assert.deepEqual(datos.brujo.sub,['Vieja','Nueva']);assert.deepEqual(clase.sub,['Vieja']);assert.equal(clase.subrec,undefined);
  assert.ok(F.nivelDa(ficha(2),'brujo',datos,{},textos).pide.find(p=>p.t==='subclase').ops.includes('Nueva'));
});
test('al elegirla llegan también sus rasgos de niveles 1 y 2, y no los de más adelante',()=>{
  const nd=F.nivelDa(ficha(2),'brujo',datos,{subclase:'Nueva'},textos);
  assert.ok(nd.rasgos.includes('Rasgo 1')&&nd.rasgos.includes('Rasgo 3')&&!nd.rasgos.includes('Rasgo 6'));
  assert.ok(nd.pide.some(p=>p.id==='opcion:tipo'));
});
test('la lista ampliada depende de la opción elegida',()=>{
  assert.deepEqual(F.conjurosExtra(datos.brujo,'Nueva',{tipo:'a'}),['Uno','Dos']);
  assert.deepEqual(F.conjurosExtra(datos.brujo,'Nueva',{tipo:'b'}),['Uno']);assert.deepEqual(F.conjurosExtra(datos.brujo,'Vieja',{}),[]);
});
test('recursos por competencia y recursos ligados a un rasgo de la hoja',()=>{
  const r=o=>F.sincRecursos(ficha(5,{subclase:'Nueva',...o}),datos).recursos.map(x=>[x.n,x.max]);
  assert.deepEqual(r(),[['Dados',6]]);assert.deepEqual(r({rasgos:[{n:'Marca: A',txt:'x'}]}),[['Dados',6],['Marca A',1]]);
});
test('un estado activo suma a la CA, da su arma y cambia el golpe sin armas; la resistencia es la de la opción elegida',()=>{
  const f=F.sincRecursos(ficha(5,{subclase:'Nueva',eleg:{tipo:'b'}}),datos),d=F.derivados(f,datos),s0=F.statblock(f,datos,()=>null);
  assert.deepEqual(d.resiste.map(x=>x.tipos.join()),['frío']);assert.equal(d.estados[0].txt,'1d8');
  const g=F.activar(f,'forma',datos,{}).f,s=F.statblock(g,datos,()=>null),golpe=s.autos.find(a=>a.n==='Ataque sin armas');
  assert.equal(s.ca.v,s0.ca.v+3);assert.equal(s.autos.find(a=>a.n==='Garra').dano,'1d6+2');
  assert.deepEqual([golpe.ab,golpe.tipo,golpe.alc],['sab','fuerza','alcance 3 m']);assert.ok(!s0.autos.some(a=>a.n==='Garra'));
});
test('la competencia con un tipo de arma concreto vale para esa arma',()=>{
  const eq=n=>({n,arma:{cat:'marcial',dano:'1d8',tipo:'perforante',props:[],dist:false}}),inventario=[{id:'x',n:'Estoque',q:1,eq:true}];
  const sin=o=>F.statblock(ficha(1,{inventario,...o}),datos,eq).autos.find(a=>a.n==='Estoque').sinComp;
  assert.equal(sin(),true);assert.equal(sin({otras:{armas:['Estoque']}}),false);
});
test('los bonos fijos quedan guardados en la ficha: iniciativa, habilidades y PG, y se van con la subclase',()=>{
  const d={brujo:F.conSubclases(clase,[{sub:'Bonos',mec:{ef:[{nv:3,n:'B',ef:[{t:'bono',a:'ini',f:'sab'},{t:'bono',a:'pg',f:'lv'},{t:'bono',a:'hab',en:['persuasion'],f:'sab',min:1}]}],conj:[{cls:'Clérigo'}]}}])},f0=ficha(5),f=F.sincRecursos({...f0,subclase:'Bonos'},d);
  assert.deepEqual(f.bon,{ini:4,pg:5,hab:{persuasion:4}});
  assert.deepEqual([F.iniciativa(f)-F.iniciativa(f0),F.hpMax(f)-F.hpMax(f0),F.habBonus(f,'persuasion')-F.habBonus(f0,'persuasion')],[4,5,4]);
  assert.deepEqual(F.norm(JSON.parse(JSON.stringify(f))).bon,f.bon);assert.equal(F.sincRecursos({...f,subclase:''},d).bon,undefined);
  assert.deepEqual(F.listasExtra(d.brujo,'Bonos',{}),['Clérigo']);
});
test('un arma elegida como arma de monje usa Destreza y el dado de Artes marciales; una condición sin_dos_manos no toca las armas grandes',()=>{
  const ar=(n,dano,props)=>({n,arma:{cat:'sencilla',dano,tipo:'cortante',props,dist:false}}),eq=n=>n==='Sable'?ar(n,'1d4',[]):ar(n,'1d10',['dos_manos']);
  const inv={inventario:['Sable','Mandoble'].map((n,i)=>({id:'i'+i,n,q:1,eq:true}))},con=(ef,o)=>F.statblock(ficha(5,{subclase:'Z',...inv,...o}),{brujo:F.conSubclases(clase,[{sub:'Z',mec:{ef:[{nv:1,n:'Z',ef}]}}])},eq).autos;
  const k=con([{t:'artes',v:'1d8'},{t:'marciales',et:'Arma'}],{car:{fue:10,des:18,con:12,int:10,sab:10,car:10},rasgos:[{n:'Arma: Sable',txt:''}]});
  assert.equal(k.find(a=>a.n==='Sable').dano,'1d8+4');assert.equal(k.find(a=>a.n==='Mandoble').dano,'1d10');
  const h=con([{t:'atq',ab:'car',no:'dos_manos'}],{car:{fue:10,des:10,con:10,int:10,sab:10,car:18}});
  assert.equal(h.find(a=>a.n==='Sable').ab,'car');assert.equal(h.find(a=>a.n==='Mandoble').ab,'fue');
});
