// Menús nativos de la app de escritorio (plantillas puras): clic derecho en campos de texto y atajos de zoom.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const M=createRequire(import.meta.url)('./menus.js');
const etq=t=>t.map(x=>x.label||x.type);

test('en un campo de texto: sugerencias del corrector, añadir al diccionario y portapapeles',()=>{
  const llamadas=[];
  const t=M.plantillaContextual({isEditable:true,misspelledWord:'holaa',dictionarySuggestions:['hola','holas','a','b','c','d'],editFlags:{canCopy:true,canPaste:true}},
    {reemplazar:s=>llamadas.push(['r',s]),diccionario:w=>llamadas.push(['d',w])});
  assert.deepEqual(etq(t).slice(0,M.MAX_SUGERENCIAS),['hola','holas','a','b','c']);
  assert.ok(etq(t).includes('Añadir al diccionario')&&etq(t).includes('Pegar')&&etq(t).includes('Seleccionar todo'));
  t[0].click();t.find(x=>x.label==='Añadir al diccionario').click();
  assert.deepEqual(llamadas,[['r','hola'],['d','holaa']]);
  assert.equal(t.find(x=>x.label==='Cortar').enabled,false,'sin selección no se puede cortar');
  assert.equal(t.find(x=>x.label==='Pegar').enabled,true);
});
test('sin nada que ofrecer no hay menú: el clic derecho queda libre para la propia página',()=>{
  assert.deepEqual(M.plantillaContextual({},{}),[]);
  assert.deepEqual(M.plantillaContextual({selectionText:'  '},{}),[]);
  assert.deepEqual(M.plantillaContextual({linkURL:'javascript:alert(1)'},{}),[],'solo enlaces http(s)');
});
test('texto seleccionado fuera de un campo: solo copiar; enlace web: abrir y copiar',()=>{
  assert.deepEqual(etq(M.plantillaContextual({selectionText:'goblin'},{})),['Copiar']);
  assert.deepEqual(etq(M.plantillaContextual({linkURL:'https://example.com/x'},{})),['Abrir enlace en el navegador','Copiar dirección del enlace']);
});
test('teclas de zoom: Ctrl o Cmd con «+», «-» y «0», también por código de tecla; el resto no',()=>{
  const k=(o)=>M.teclaZoom({type:'keyDown',...o});
  assert.equal(k({control:true,key:'+',code:'BracketRight'}),1);
  assert.equal(k({meta:true,key:'=',code:'Equal'}),1);
  assert.equal(k({control:true,key:'-',code:'Slash'}),-1);
  assert.equal(k({control:true,key:'0',code:'Digit0'}),0);
  assert.equal(k({control:true,key:'a',code:'KeyA'}),null);
  assert.equal(k({key:'+',code:'Equal'}),null,'sin Ctrl ni Cmd no es zoom');
  assert.equal(k({control:true,alt:true,key:'-'}),null);
  assert.equal(M.teclaZoom({type:'keyUp',control:true,key:'+'}),null);
});
