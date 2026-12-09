// Cansancio (reglas 2024) en la ficha: −2 × nivel a toda tirada de d20 y −1,5 m × nivel a la velocidad.
// La hoja enseña los modificadores NORMALES; el penalizador va en los botones de d20 (data-pen) y se resta al final de la tirada,
// a la vista en el desglose («d20: 14 + 3 − 4 cansancio»). La velocidad sí se muestra reducida. El daño, la pasiva y las CD no lo llevan.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="ficha-core">([\s\S]*?)<\/script>/)[1])(window);
const F=window.Ficha;
const base=(o={})=>F.norm({id:'a',nombre:'Lyra',car:{fue:8,des:14,con:14,int:16,sab:10,car:10},niveles:[{c:'mago',hp:6}],vel:'9 m',...o});
const sb=f=>F.statblock(f,{},()=>null,()=>null);
const sinArmas=f=>sb(f).autos.find(a=>a.n==='Ataque sin armas').b;
const todo=f=>({ini:F.iniciativa(f),sv:F.AB.map(a=>F.salvBonus(f,a)),hab:F.HABIL.map(([h])=>F.habBonus(f,h)),pas:F.pasiva(f,'percepcion'),mod:F.mod(f.car.des),
  atq:sinArmas(f),mg:F.magia(f),car:sb(f).car.map(c=>c.m),sbini:sb(f).ini.v,acc:sb(f).acciones.map(a=>a.t)});

test('cansancio 0: nada cambia y las ayudas no restan',()=>{
  const f=base();assert.equal(f.agot,0);
  assert.equal(F.penTir(f)+0,0);assert.equal(F.penVel(f)+0,0);
  assert.equal(F.iniciativa(f),2);assert.equal(F.mod(f.car.des),2);
  assert.equal(F.velTxt(f),'9 m');assert.equal(sb(f).vel,'9 m');
  assert.deepEqual(sb(f).car.map(c=>c.m),[-1,2,2,3,0,0]);
});

test('penTir y penVel: −2 y −1,5 m por nivel',()=>{
  assert.equal(F.penTir(base({agot:2})),-4);assert.equal(F.penVel(base({agot:2})),-3);
  assert.equal(F.penTir(base({agot:6})),-12);assert.equal(F.penVel(base({agot:1})),-1.5);
});

test('cansancio 2: iniciativa, salvaciones, habilidades, ataques, pruebas, ataque mágico, pasiva y CD se muestran igual que sin cansancio',()=>{
  const a=todo(base()),b=todo(base({agot:2}));
  assert.deepEqual(b,a);
  assert.equal(b.mg.cd,a.mg.cd);assert.equal(b.mg.atq,a.mg.atq);
});

test('cansancio 2: la velocidad de 9 m baja a 6 m (esa sí se muestra reducida)',()=>{
  const f=base({agot:2});
  assert.equal(F.velTxt(f),'6 m');assert.equal(sb(f).vel,'6 m');assert.equal(F.comoCombatiente(f).sp,'6 m');
  assert.equal(F.velTxt(base({agot:1})),'7,5 m');
});

test('la velocidad nunca baja de 0 (cansancio 6)',()=>{
  const f=base({agot:6,vel:'6 m'});
  assert.equal(F.velTxt(f),'0 m');assert.equal(sb(f).vel,'0 m');
});

test('ataques manuales: el statblock y la tarjeta de combate enseñan el bono guardado, sin restar el cansancio',()=>{
  const at=[{id:'x',n:'Garrote',b:5,dano:'1d4',tipo:'contundente'}];
  const txt=f=>sb(f).acciones.find(a=>a.n==='Garrote').t,cc=f=>F.comoCombatiente(f).a.find(a=>a[0]==='Garrote')[1];
  for(const agot of [0,2]){assert.match(txt(base({ataques:at,agot})),/Tirada de ataque: \+5/);assert.match(cc(base({ataques:at,agot})),/Ataque: \+5/);}
  assert.equal(base({ataques:at,agot:2}).ataques[0].b,5,'el bono guardado no cambia');
  const c0=F.comoCombatiente(base()),c2=F.comoCombatiente(base({agot:2}));
  assert.equal(c2.in,c0.in);assert.deepEqual(c2.sv,c0.sv);assert.equal(c2.pp,c0.pp);
});

test('salvación contra muerte: el cansancio resta al total; los naturales 1 y 20 no cambian',()=>{
  const a0=F.dano(base(),F.hpMax(base()),null).f,a2=F.dano(base({agot:2}),F.hpMax(base()),null).f;
  assert.equal(a0.hp,0);
  assert.equal(F.salvMuerte(a0,12).f.muerte.ex,1,'sin pen: 12 es éxito');
  assert.equal(F.salvMuerte(a0,12,null,0).f.muerte.ex,1,'pen 0: igual');
  {const r=F.salvMuerte(a2,12,null,F.penTir(a2)).f.muerte;assert.deepEqual([r.ex,r.fa],[0,1],'12 − 4 = 8: fallo');}
  assert.equal(F.salvMuerte(a2,14,null,F.penTir(a2)).f.muerte.ex,1,'14 − 4 = 10: éxito');
  {const g=F.salvMuerte(a2,20,null,-10).f;assert.deepEqual([g.hp,g.muerte.fa],[1,0],'20 natural: recupera 1 PG aunque el total no llegue');}
  assert.equal(F.salvMuerte(a2,1,null,F.penTir(a2)).f.muerte.fa,2,'1 natural: dos fallos');
});

test('penAttr: data-pen="-4" con cansancio 2 y nada sin cansancio',()=>{
  const src=PAGE.match(/function penAttr\(f\)\{[^\n]*\}/);assert.ok(src,'falta penAttr');
  const penAttr=new Function('Ficha','return '+src[0])(F);
  assert.equal(penAttr(base({agot:2})),' data-pen="-4"');
  assert.equal(penAttr(base()),'');assert.equal(penAttr(null),'');
});

test('los botones de d20 de la ficha llevan penAttr; los de daño no',()=>{
  assert.match(PAGE,/const pjTir=\(mod,lbl,f,k\)=>'<button type="button" class="rl pjrl" data-roll="pjchk" data-mod="'\+mod\+'"'\+penAttr\(f\)\+'/,'pjTir');
  const gr=PAGE.match(/function grHabHTML\(f\)\{([\s\S]*?)\n\}\n/);assert.ok(gr);assert.match(gr[1],/data-roll="pjchk" data-mod="'\+m\+'"'\+penAttr\(f\)/,'grHabHTML');
  assert.equal((PAGE.match(/pjTir\(Ficha\.iniciativa\(f\),T\('Iniciativa'\),f,'iniciativa'\)/g)||[]).length,2,'iniciativa de la hoja y del Grimorio (con su clave de ventaja)');
  assert.equal((PAGE.match(/data-roll="hit" data-mod="'\+[\w.]+\+'"'\+penAttr\(f\)/g)||[]).length,4,'ataques con arma, manuales, mágicos automáticos y de conjuro');
  assert.doesNotMatch(PAGE,/data-roll="dmg"[^>]*penAttr|penAttr\(f\)[^>]*data-roll="dmg"/,'el daño no lleva cansancio');
  assert.match(PAGE,/\.replace\(\/data-roll="\(\?:chk\|hit\)"\/g,x=>m\.pen<0\?x\+' data-pen="'\+m\.pen\+'"':x\)/,'sbHTML: la tarjeta de un PJ con cansancio');
  assert.match(PAGE,/ib=Ficha\.iniciativa\(f\)\+\(Ficha\.penTir\(f\)\|\|0\)/,'pjAlCombate: la iniciativa del combate lleva el cansancio');
});
