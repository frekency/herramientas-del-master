// «Revisar»: partir y juntar el texto (js/campana/revisar-partes.js) y la función de Supabase «revisar-texto», ejecutada aquí con dobles de Supabase y de Anthropic.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
import {read} from './lib.mjs';
import {avisos,diferencias,junta,pide,trocea} from '../js/campana/revisar-partes.js';

test('partir y juntar deja el texto exacto, y las marcas de fragmento no viajan',()=>{
  for(const t of ['Hola','','\n\n','a\n\nb\n','\n  \nUno\n:::para Lía\nSecreto\n:::\n\nDos\n\n',':::para Lía\nx\n:::',':::para Lía\n:::\nfin'])assert.equal(junta(trocea(t),pide(trocea(t)).map(p=>p)),t.split('\n').map(l=>l).join('\n'),JSON.stringify(t));
  assert.deepEqual(pide(trocea('Uno\n:::para Lía\nSecreto\n:::\nDos')),['Uno','Secreto','Dos']);
});
test('una respuesta que no cuadra o que trae marcas no se usa',()=>{
  const T=trocea('Uno\n:::para Lía\nSecreto\n:::\nDos');
  assert.equal(junta(T,['A','B','C']),'A\n:::para Lía\nB\n:::\nC');
  for(const m of [['A','B'],['A','','C'],['A','B\n:::','C'],['A',1,'C'],null])assert.equal(junta(T,m),null);
});
test('avisa de los enlaces perdidos o inventados y de los cambios de tamaño',()=>{
  assert.deepEqual(avisos('Van a [[Villa]] y [[Cueva|la cueva]]','Van a [[Vila]] y [[Cueva|ella]]'),{faltan:['Villa'],sobran:['Vila'],largo:false});
  assert.equal(avisos('x'.repeat(300),'x'.repeat(100)).largo,true);
});
test('las diferencias reconstruyen los dos textos',()=>{
  const a='el grupo fue a la cueva i volvio',b='El grupo fue a la cueva y volvió.',D=diferencias(a,b);
  assert.equal(D.filter(x=>x.k!=='+').map(x=>x.t).join(''),a);assert.equal(D.filter(x=>x.k!=='-').map(x=>x.t).join(''),b);
  assert.deepEqual(diferencias('igual','igual'),[{k:'=',t:'igual'}]);
});

class APIError extends Error{constructor(s){super('texto privado');this.status=s;}}
function monta({env={ANTHROPIC_API_KEY:'k'},user={id:'u'},dm=true,ia}={}){
  let fn=null;const pedidos=[],reg=[];
  class Anthropic{constructor(o){this.o=o;this.messages={create:async p=>{pedidos.push({p,o:this.o});return ia(p);}};}}
  Anthropic.APIError=APIError;
  const src=stripTypeScriptTypes(read('supabase/functions/revisar-texto/index.ts').replace(/^import .*$/gm,''));
  new Function('Deno','createClient','Anthropic','console',src)({serve:f=>{fn=f;},env:{get:k=>env[k]}},()=>({auth:{getUser:async()=>({data:{user}})},rpc:async()=>({data:dm})}),Anthropic,{error:(...a)=>reg.push(a.join(' '))});
  return {pedidos,reg,llama:async(b,m='POST')=>{const r=await fn(new Request('http://x',{method:m,...(m==='POST'?{body:typeof b==='string'?b:JSON.stringify(b)}:{})}));return [r.status,m==='OPTIONS'?'':await r.json()];}};
}
const bien=partes=>({stop_reason:'end_turn',content:[{type:'thinking',thinking:''},{type:'text',text:JSON.stringify({partes})}]});
test('la función: sin sesión, sin marca DM o sin clave no llama a Claude',async()=>{
  for(const [o,s,c] of [[{user:null},401,'sesion'],[{dm:false},403,'dm'],[{dm:null},403,'dm'],[{env:{}},503,'sin-clave']]){
    const f=monta({...o,ia:()=>assert.fail('no debía llamar')}),[st,j]=await f.llama({partes:['a']});assert.deepEqual([st,j.codigo],[s,c]);}
});
test('la función: comprueba lo que recibe',async()=>{
  const f=monta({ia:()=>assert.fail('no debía llamar')});
  for(const b of ['{roto','null',{},{partes:[]},{partes:['a',2]},{partes:['  ']},{partes:Array(41).fill('a')}])assert.equal((await f.llama(b))[0],400,JSON.stringify(b));
  assert.deepEqual((await f.llama({partes:['a'.repeat(20001)]})).map(x=>x.codigo||x),[413,'largo']);
  assert.equal((await f.llama(null,'GET'))[0],405);assert.equal((await f.llama(null,'OPTIONS'))[0],200);
});
test('la función: devuelve las partes revisadas y el modelo se puede cambiar',async()=>{
  const f=monta({ia:()=>bien(['Hola.'])});assert.deepEqual(await f.llama({partes:['ola'],modo:'corregir'}),[200,{partes:['Hola.']}]);
  const {p,o}=f.pedidos[0];assert.equal(p.model,'claude-haiku-5-5');assert.equal(o.apiKey,'k');assert.match(p.system,/Corrige solo ortografía/);
  assert.ok(!('temperature' in p)&&p.messages.length===1&&p.messages[0].role==='user');assert.deepEqual(JSON.parse(p.messages[0].content),{partes:['ola']});
  const g=monta({env:{ANTHROPIC_API_KEY:'k',REVISAR_MODELO:'otro'},ia:()=>bien(['x'])});await g.llama({partes:['a'],modo:'constructor'});assert.equal(g.pedidos[0].p.model,'otro');assert.match(g.pedidos[0].p.system,/escrito en bruto/);
});
test('la función: una respuesta a medias, rechazada o descuadrada es un error, y el texto no queda en los registros',async()=>{
  const casos=[[()=>({stop_reason:'refusal',content:[]}),502,'rechazo'],[()=>({stop_reason:'max_tokens',content:[{type:'text',text:'{"par'}]}),502,'incompleta'],[()=>({...bien(['x']),stop_reason:'schema_enforcement_failed'}),502,'incompleta'],
    [()=>bien(['x','y']),502,'incompleta'],[()=>({stop_reason:'end_turn',content:[]}),502,'incompleta'],[()=>{throw new APIError(401);},502,'clave'],[()=>{throw new APIError(429);},503,'limite'],[()=>{throw new Error('texto privado');},502,'ia']];
  for(const [ia,s,c] of casos){const f=monta({ia}),[st,j]=await f.llama({partes:['texto privado']});assert.deepEqual([st,j.codigo],[s,c]);assert.ok(!f.reg.join().includes('texto privado')&&!JSON.stringify(j).includes('texto privado'));}
});
test('la clave solo está en el servidor',()=>{
  assert.doesNotMatch(read('js/campana/revisar-texto.js'),/ANTHROPIC_API_KEY|sk-ant|api\.anthropic/);assert.doesNotMatch(read('index.html'),/sk-ant|api\.anthropic/);
});
