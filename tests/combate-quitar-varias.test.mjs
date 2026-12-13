// «Quitar varias criaturas» del combate (index.html, bloque mapas-tacticos-core): MapasTacticos.quitarCriaturas calcula, sin tocar el mapa que recibe, la lista,
// el orden, de quién es el turno y qué criatura sigue desplegada tras quitar varias de una vez. Puro: sin DOM.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAGE} from './lib.mjs';

const window={};new Function('window',PAGE.match(/<script id="mapas-tacticos-core">([\s\S]*?)<\/script>/)[1])(window);
const M=window.MapasTacticos;

const cr=(id,extra={})=>({id,name:'C '+id,factionId:'en',init:10,initBonus:0,hp:10,maxHp:10,temp:0,ac:12,conds:[],notes:'',ds:0,df:0,tpl:null,used:{},uses:{},la:0,lr:0,...extra});
// cinco criaturas (a…e) en ese orden; el turno, por defecto, el de «c»
const mapa=(extra={})=>({creatures:['a','b','c','d','e'].map(i=>cr(i)),order:['a','b','c','d','e'],active:true,turnIdx:2,round:1,total:3,expanded:null,...extra});
const ids=l=>l.map(c=>c.id);

test('quitar una criatura anterior al turno: el turno sigue siendo de la misma y se reubica',()=>{
  const r=M.quitarCriaturas(mapa(),['a']);
  assert.deepEqual(r.order,['b','c','d','e']);assert.deepEqual(ids(r.creatures),['b','c','d','e']);
  assert.equal(r.turnIdx,1);assert.equal(r.order[r.turnIdx],'c');
  assert.deepEqual(ids(r.quitadas),['a']);
});

test('quitar varias anteriores y posteriores al turno: conserva a quien lo tiene',()=>{
  const r=M.quitarCriaturas(mapa(),['a','b','e']);
  assert.deepEqual(r.order,['c','d']);assert.equal(r.turnIdx,0);assert.equal(r.order[r.turnIdx],'c');
  assert.deepEqual(ids(r.quitadas),['a','b','e']);
});

test('quitar la del turno: el turno pasa a la siguiente que quede en su sitio',()=>{
  const r=M.quitarCriaturas(mapa(),['c']);
  assert.deepEqual(r.order,['a','b','d','e']);assert.equal(r.turnIdx,2);assert.equal(r.order[r.turnIdx],'d');
});

test('quitar la del turno y las siguientes seguidas: pasa a la primera que quede detrás',()=>{
  const r=M.quitarCriaturas(mapa(),['b','c','d']);
  assert.deepEqual(r.order,['a','e']);assert.equal(r.turnIdx,1);assert.equal(r.order[r.turnIdx],'e');
});

test('quitar la del turno y alguna anterior: sigue la siguiente que quede detrás de ella',()=>{
  const r=M.quitarCriaturas(mapa(),['a','c']);
  assert.deepEqual(r.order,['b','d','e']);assert.equal(r.order[r.turnIdx],'d');assert.equal(r.turnIdx,1);
});

test('quitar la última del orden con el turno en ella: el turno vuelve a la primera (0)',()=>{
  const r=M.quitarCriaturas(mapa({turnIdx:4}),['e']);
  assert.deepEqual(r.order,['a','b','c','d']);assert.equal(r.turnIdx,0);
  const s=M.quitarCriaturas(mapa({turnIdx:3}),['d','e']);   // el turno en la penúltima y se van las dos últimas: nadie queda detrás
  assert.deepEqual(s.order,['a','b','c']);assert.equal(s.turnIdx,0);
});

test('quitar la última del orden cuando el turno es de otra: no cambia quién tiene el turno',()=>{
  const r=M.quitarCriaturas(mapa({turnIdx:1}),['e']);
  assert.deepEqual(r.order,['a','b','c','d']);assert.equal(r.turnIdx,1);assert.equal(r.order[1],'b');
});

test('quitar todas: lista y orden vacíos, turnIdx 0 y todas en quitadas',()=>{
  const r=M.quitarCriaturas(mapa(),['a','b','c','d','e']);
  assert.deepEqual(r.creatures,[]);assert.deepEqual(r.order,[]);assert.equal(r.turnIdx,0);assert.equal(r.quitadas.length,5);
  const s=M.quitarCriaturas(mapa({active:false,turnIdx:4}),['a','b','c','d','e']);
  assert.equal(s.turnIdx,0);
});

test('quitar ninguna (lista vacía, no array o ids que no existen): nada cambia y quitadas queda vacío',()=>{
  const d=mapa();
  for(const x of [[],['zz'],['zz','yy'],null,undefined,'a']){
    const r=M.quitarCriaturas(d,x);
    assert.deepEqual(r.order,d.order,JSON.stringify(x));assert.deepEqual(ids(r.creatures),['a','b','c','d','e']);assert.equal(r.turnIdx,2);assert.deepEqual(r.quitadas,[]);}
});

test('ids inexistentes mezclados con los que sí están: solo se quitan estos; los repetidos cuentan una vez',()=>{
  const r=M.quitarCriaturas(mapa(),['zz','b','b','yy']);
  assert.deepEqual(r.order,['a','c','d','e']);assert.deepEqual(ids(r.quitadas),['b']);assert.equal(r.order[r.turnIdx],'c');
});

test('combate sin empezar: el turno no se mueve de sitio, solo se recorta al nuevo tamaño',()=>{
  const r=M.quitarCriaturas(mapa({active:false,turnIdx:0}),['a','b']);
  assert.deepEqual(r.order,['c','d','e']);assert.equal(r.turnIdx,0);
  const s=M.quitarCriaturas(mapa({active:false,turnIdx:4}),['d','e']);
  assert.deepEqual(s.order,['a','b','c']);assert.equal(s.turnIdx,2,'recortado al último');
  const t=M.quitarCriaturas(mapa({active:false,turnIdx:2}),['a']);
  assert.equal(t.turnIdx,2,'sin empezar no se reubica por quién tenía el turno');
});

test('expanded: se limpia si apuntaba a una quitada y se conserva si no',()=>{
  assert.equal(M.quitarCriaturas(mapa({expanded:'d'}),['a','d']).expanded,null);
  assert.equal(M.quitarCriaturas(mapa({expanded:'d'}),['a']).expanded,'d');
  assert.equal(M.quitarCriaturas(mapa({expanded:null}),['a']).expanded,null);
  assert.equal(M.quitarCriaturas(mapa({expanded:'zz'}),['a']).expanded,'zz','una criatura que ni existía no se toca');
});

test('es pura: no modifica el mapa que recibe y las criaturas quitadas son los mismos objetos',()=>{
  const d=mapa({expanded:'a'}),antes=JSON.stringify(d),obj=d.creatures[1];
  const r=M.quitarCriaturas(d,['a','b']);
  assert.equal(JSON.stringify(d),antes);
  assert.equal(r.quitadas[1],obj);
  assert.notEqual(r.creatures,d.creatures);assert.notEqual(r.order,d.order);
});

test('quitadas salen en el orden de iniciativa, no en el de la lista de criaturas; sirve también para un mapa dormido',()=>{
  const d=mapa({order:['e','d','c','b','a'],turnIdx:0});
  const r=M.quitarCriaturas(d,['a','e','c']);
  assert.deepEqual(ids(r.quitadas),['e','c','a']);
  assert.deepEqual(r.order,['d','b']);assert.equal(r.turnIdx,0);assert.equal(r.order[0],'d','el turno era de «e» (la primera): pasa a la primera que queda');
  const s=M.quitarCriaturas(M.vacio(),['a']);
  assert.deepEqual(s.order,[]);assert.equal(s.turnIdx,0);assert.deepEqual(s.quitadas,[]);
});

test('el turno en la anterior a un grupo de quitadas seguidas pasa a la primera que queda tras ellas',()=>{
  const d=mapa({turnIdx:3});
  const r=M.quitarCriaturas(d,['b','c','d']);   // el turno era de «d» (se va): pasa a «e»
  assert.deepEqual(r.order,['a','e']);assert.equal(r.order[r.turnIdx],'e');
});
