// Pasa la suite (node --test, 4 archivos a la vez) y, si alguna prueba falla, vuelve a pasar SOLO las que fallaron, de una en una y sin carga.
// Por qué: casi todas las pruebas de navegador (Edge o Chrome sin cabeza) miden tiempos y, con cuatro a la vez, cada pasada deja intermitente una distinta
// (que pasa sola en 4 s y falla en 13 s en la suite) y el hook de push cancelaba subidas por ruido. Con esto, una prueba tiene que pasar en solitario para
// darse por buena: un fallo real falla también sola y la suite no pasa. No se relaja ninguna comprobación. Las que se salvan así se listan con un aviso.
// Uso: node tools/pasar-tests.mjs [carpeta de pruebas, por defecto tests/]   ·   lo llaman «npm test» y .githooks/pre-push
import {spawn} from 'node:child_process';

const DIR=process.argv[2]||'tests/';
const corre=args=>new Promise(ok=>{
  const p=spawn(process.execPath,args,{stdio:['ignore','pipe','pipe']});let out='';
  const vuelca=d=>{process.stdout.write(d);out+=d;};
  p.stdout.on('data',vuelca);p.stderr.on('data',vuelca);
  p.on('close',c=>ok({c,out}));
});
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

const a=await corre(['--test','--test-concurrency=4',DIR]);
if(a.c===0)process.exit(0);

// los nombres de las pruebas de primer nivel que fallaron (sin sangría: «✖ nombre (123.4ms)»), sin repetir
const nombres=[...new Set(a.out.split(/\r?\n/).map(l=>l.match(/^✖ (.+?) \(\d+(?:\.\d+)?ms\)$/)).filter(Boolean).map(m=>m[1]))];
if(!nombres.length){console.log('\nLa suite falló pero no se pudo saber qué prueba: no se sube nada.');process.exit(1);}
console.log('\n── Volviendo a pasar en solitario las '+nombres.length+' prueba(s) que fallaron con carga ──');
for(const n of nombres)console.log('   · '+n);
const b=await corre(['--test','--test-concurrency=1',...nombres.flatMap(n=>['--test-name-pattern','^'+esc(n)+'$']),DIR]);
if(b.c===0){
  console.log('\n⚠ Pasaron en solitario (intermitentes con carga, no fallos del cambio):');for(const n of nombres)console.log('   · '+n);
  process.exit(0);
}
console.log('\nHay pruebas que fallan también en solitario: no se sube nada.');
process.exit(1);
