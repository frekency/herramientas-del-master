// El tomo de la campaña y los libros sueltos en PDF: el documento (js/solo-app/tomo-core.js) y lo que hace el proceso principal con él (desktop/tomo.js).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {bloques,escrito,libro,romano,tomo} from '../js/solo-app/tomo-core.js';
const P=createRequire(import.meta.url)('../desktop/tomo.js');
const PNG='data:image/png;base64,iVBORw0KGgo=';
const base={tam:'a5',campana:'Barovia',caps:[{n:1,nombre:'La niebla',cuando:'1 de enero',publico:'Llegaron a [[Villa]].\n\n- Una llave'},{n:4,nombre:'',publico:'',escenas:[{t:'La puerta',r:'Cerrada'}]}]};

test('cada apartado tiene su sección y su línea en el índice, y lo vacío no sale',()=>{
  const {html,secs}=tomo(base);
  assert.deepEqual(secs,['portada','indice','cap1','cap4']);
  for(const s of secs)assert.equal(html.split('<section class="s').filter(x=>x.includes('id="'+s+'"')).length,1,s);
  assert.deepEqual([...html.matchAll(/\{\{p:(\w+)\}\}/g)].map(m=>m[1]),['cap1','cap4']);
  assert.match(html,/Capítulo IV/);assert.match(html,/Llegaron a Villa\./);assert.match(html,/La puerta/);
  assert.deepEqual([4,9,40,1994].map(romano),['IV','IX','XL','MCMXCIV']);
});
test('nada de lo escrito se cuela como HTML ni como CSS, y solo entran imágenes incrustadas',()=>{
  const mal='<img src=x onerror=1>"}</style><script>',h=tomo({...base,campana:mal,caps:[{n:1,nombre:mal,cuando:mal,publico:mal,escenas:[]}],pnj:[{n:mal,sub:mal,src:'https://malo/x.png',t:mal}],mapas:[{n:mal,src:PNG,w:10,h:10,pts:[{x:1,y:1,n:mal}]}]}).html;
  assert.ok(!h.includes('<img src=x')&&!h.includes('<script')&&!h.includes('malo/x.png'));
  assert.equal(h.split('</style>').length,2);assert.match(h,/default-src 'none'/);
  const l=libro({tam:'a4',titulo:mal,autor:mal,ents:[{t:mal,x:mal}]}).html;assert.ok(!l.includes('<img')&&!l.includes('<script'));
});
test('las marcas de fragmento reservado no se imprimen',()=>{
  assert.deepEqual(bloques('Uno\n:::r1:::\n> Dos').map(b=>[b.v,b.h]),[['p','Uno'],['cita','Dos']]);
});
test('un libro suelto: portada, índice si hay más de una entrada y cada una en su página; las canciones, en verso',()=>{
  const cancion='Ardió el molino una noche,\nardió con el trigo dentro,\ny el molinero cantaba.\n\nQue venga el agua.';
  assert.deepEqual(libro({titulo:'Cancionero',autor:'Lía',ents:[{t:'Balada',x:cancion},{t:'',x:'Nací en un carro.'}]}).secs,['portada','indice','e1','e2']);
  assert.deepEqual(libro({titulo:'Cancionero',ents:[{t:'Balada',x:cancion}]}).secs,['portada','e1']);
  assert.match(escrito(cancion),/^<div class="ve"><p>Ardió el molino una noche,<br>.*<\/p><p>Que venga el agua\.<\/p><\/div>$/);
  assert.match(escrito('Nací en un carro, y mi madre decía que eso explicaba muchas cosas de las que vinieron después.\nY es verdad.'),/^<div class="tx cap"><p>/);
  assert.equal(escrito('  '),'');
});
test('las páginas de un PDF y el nombre del archivo',()=>{
  assert.equal(P.paginas(Buffer.from('<</Type /Pages\n/Count 8 /Kids [1 0 R]>> <</Type /Pages\n/Count 19>>')),19);
  assert.equal(P.paginas(Buffer.from('nada')),0);
  assert.equal(P.nombreArchivo('Lía: ¿la "torre"?. '),'Lía ¿la torre.pdf');
  assert.equal(P.nombreArchivo('///'),'Crónica.pdf');
});
test('componer: cuenta cada apartado, pone las páginas en el índice, no deja archivos y va sin JavaScript',async()=>{
  const {html,secs}=tomo(base),puesto=[],fs=await import('node:fs');let solo='',cargado='',arch='',op=null,cerrada=false;
  class W{constructor(o){op=o;this.webContents={setWindowOpenHandler(){},insertCSS:async c=>{solo=/#(\w+)\)/.exec(c)[1];return 'k';},removeInsertedCSS:async()=>{solo='';},printToPDF:async()=>Buffer.from('/Type /Pages\n/Count '+({cap1:3}[solo]||1))};}
    async loadFile(f){arch=f;cargado=fs.readFileSync(f,'utf8');puesto.push(cargado);} isDestroyed(){return false;} destroy(){cerrada=true;}}
  await P.componer({html,secs},W);
  assert.match(cargado,/<b>3<\/b>[\s\S]*<b>6<\/b>/,'portada 1, índice 2, capítulo I en la 3 (tres páginas) y el siguiente en la 6');
  assert.ok(!cargado.includes('{{p:'));assert.equal(op.webPreferences.javascript,false);assert.equal(op.webPreferences.sandbox,true);assert.ok(cerrada);assert.ok(!fs.existsSync(arch));
  await assert.rejects(P.componer({html,secs:['x{}']},W));
});
