// Pasa la suite (node --test, 4 archivos a la vez) y, si alguna prueba falla, vuelve a pasar SOLO las que fallaron, de una en una y sin carga.
// Por qué: casi todas las pruebas de navegador (Edge o Chrome sin cabeza) miden tiempos y, con cuatro a la vez, cada pasada deja intermitente una distinta
// (que pasa sola en 4 s y falla en 13 s en la suite) y el hook de push cancelaba subidas por ruido. Con esto, una prueba tiene que pasar en solitario para
// darse por buena: un fallo real falla también sola y la suite no pasa. No se relaja ninguna comprobación. Las que se salvan así se listan con un aviso.
// Uso: node tools/pasar-tests.mjs [carpeta de pruebas, por defecto tests/]   ·   lo llaman «npm test» y .githooks/pre-push
import {spawn} from 'node:child_process';
import {readdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// un solo Edge para toda la pasada (tests/preparar-navegador.mjs y tests/edge-compartido.mjs): arrancar uno por test era la fase más lenta con carga
const PREPARAR='--test-global-setup='+fileURLToPath(new URL('../tests/preparar-navegador.mjs',import.meta.url));

const DIR=process.argv[2]||'tests/';
const corre=(args,tope=0)=>new Promise(ok=>{
  const p=spawn(process.execPath,args,{stdio:['ignore','pipe','pipe']});let out='',tm=0,vencio=false;
  const vuelca=d=>{process.stdout.write(d);out+=d;};
  p.stdout.on('data',vuelca);p.stderr.on('data',vuelca);
  if(tope)tm=setTimeout(()=>{vencio=true;p.kill();},tope);   // una pasada que se cuelga no deja el push esperando para siempre
  p.on('close',c=>{clearTimeout(tm);ok({c:vencio?1:c,out,tope:vencio});});
});

const a=await corre(['--test','--test-concurrency=4',PREPARAR,DIR]);
if(a.c===0)process.exit(0);

// los nombres de las pruebas de primer nivel que fallaron (sin sangría: «✖ nombre (123.4ms)»), sin repetir
const nombres=[...new Set(a.out.split(/\r?\n/).map(l=>l.match(/^✖ (.+?) \(\d+(?:\.\d+)?ms\)$/)).filter(Boolean).map(m=>m[1]))];
if(!nombres.length){console.log('\nLa suite falló pero no se pudo saber qué prueba: no se sube nada.');process.exit(1);}
// el archivo de cada una: el que contiene su título (se repiten archivos enteros, no nombres: con --test-name-pattern el código de arriba de TODOS los archivos
// se ejecuta igual y alguno, como servir.test.mjs, deja un servidor abierto que cierra una prueba que se salta, y la pasada se cuelga)
const carpeta=DIR.replace(/[\\/]+$/,'');
const archivos=readdirSync(carpeta).filter(f=>/\.test\.mjs$/.test(f)).map(f=>[path.join(carpeta,f),readFileSync(path.join(carpeta,f),'utf8')]);
const lista=new Set(),sinArchivo=[];
for(const n of nombres){const trozo=n.slice(0,40),hay=archivos.filter(([,t])=>t.includes(trozo));if(!hay.length)sinArchivo.push(n);for(const [f] of hay)lista.add(f);}
if(sinArchivo.length){console.log('\nNo encuentro el archivo de: '+sinArchivo.join(' | ')+'\nNo se sube nada.');process.exit(1);}
console.log('\n── Volviendo a pasar en solitario lo que falló con carga ('+nombres.length+' prueba(s) en '+lista.size+' archivo(s)) ──');
for(const n of nombres)console.log('   · '+n);
const b=await corre(['--test','--test-concurrency=1',PREPARAR,...lista],10*60*1000);
if(b.c===0){
  console.log('\n⚠ Pasaron en solitario (intermitentes con carga, no fallos del cambio):');for(const n of nombres)console.log('   · '+n);
  process.exit(0);
}
console.log('\nHay pruebas que fallan también en solitario'+(b.tope?' (o se colgaron: pasaron 10 minutos)':'')+': no se sube nada.');
process.exit(1);
