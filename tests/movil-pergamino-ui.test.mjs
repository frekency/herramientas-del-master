// El móvil (hasta 680 px): cada libro es un pergamino a todo el ancho, la cabecera es una sola fila baja, ninguna pantalla se sale de lado y las filas
// que se deslizan llevan su flecha (data-tira, js/libro/tiras.js). A 900 px o más, el libro de dos páginas no cambia. Cada ancho es un marco dentro de la página.
// Necesita Edge o Chrome (variable BROWSER para indicar otro); si no hay ninguno, el test se salta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {ROOT,read,mime,paginaTest,testNav,ACCESO_JS} from './lib.mjs';
import {BROWSER,volcarDom} from './edge-compartido.mjs';

const head=`<script>window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));</script>`;
const TAIL=`<script>
(async()=>{
  const R={c:[]},W=innerWidth,wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>R.c.push([W+': '+n,!!v,x===undefined?'':String(x)]),q=s=>document.querySelector(s);
  const go=async h=>{location.hash=h;await wait(500);};
  const cabe=n=>ok(n+' no se sale de lado',document.documentElement.scrollWidth<=W,document.documentElement.scrollWidth);
  try{
    await wait(1000);${ACCESO_JS}await window.__acEsperar?.();const ac=q('#acctmodal');if(ac&&!ac.hidden){ac.hidden=true;syncModalOpen();}
    PREFS.efectos=false;
    Store.campaigns.create('La primera');if(!pjCargado)pjLoad();
    PJ.push(Ficha.norm({id:'p1',nombre:'Lyra Velamar de Aguasprofundas',niveles:[{c:'mago',hp:6},{c:'mago',hp:4}],origen:'campana'}));
    await go('#inicio');cabe('la portada');
    for(const h of ['#campana/preparar/npc','#jugadores','#personajes','#diario','#compendio/criaturas','#mesa-master/cuenta','#combate']){await go(h);cabe(h);}
    await go('#campana/preparar/npc');
    const ap=q('.gc-apartados'),bar=q('.bar').getBoundingClientRect();
    if(W<=680){
      ok('la cabecera, una fila baja',bar.height>40&&bar.height<=64,bar.height);
      ok('la cubierta es un pergamino con sus rollos',/svg/.test(getComputedStyle(q('.gc-cuero')).backgroundImage));
      await go('#personajes/p1');await wait(9500);   // sin el Manual, la hoja se repinta cada segundo hasta ocho veces
      const {tirasMide}=await import('/js/libro/tiras.js');tirasMide();   // con tiempo virtual los fotogramas no llegan a su hora
      const t=q('#pj-body .pjtabs'),n=q('#pj-body .pjname'),h=q('#pj-body .pjhoja').getBoundingClientRect(),r=n&&n.getBoundingClientRect();
      ok('el nombre, dentro de la hoja',r&&r.right<=h.right-10&&n.scrollWidth<=n.clientWidth+1,r&&r.right);
      ok('las pestañas que no caben llevan la flecha a la derecha',t.scrollWidth>t.clientWidth&&/der/.test(t.dataset.tira),t.dataset.tira);
      ok('y se pinta',getComputedStyle(t,'::after').opacity==='1');
      t.style.scrollBehavior='auto';t.style.scrollSnapType='none';t.scrollLeft=9999;tirasMide();
      ok('al llegar al final, la flecha pasa a la izquierda',t.dataset.tira==='izq',t.dataset.tira+' '+t.scrollLeft+' de '+(t.scrollWidth-t.clientWidth));
      ok('sin botones flotantes encima del texto',[...document.querySelectorAll('.histfab')].every(b=>getComputedStyle(b).display==='none'));
      ok('el historial, en la cabecera',getComputedStyle(q('#histbtn')).display!=='none');
    }else{
      ok('dos páginas, sin pergamino',!getComputedStyle(document.documentElement).getPropertyValue('--pg-hoja')&&q('.gc-der').getBoundingClientRect().left>q('.gc-izq').getBoundingClientRect().left+200);
    }
  }catch(e){R.c.push([W+': sin excepciones',false,e.stack]);}
  R.err=window.__err;parent.postMessage(JSON.stringify(R),'*');
})();
</script>`;

testNav('móvil: pergamino, cabecera baja y tiras con flecha a 320, 360, 600 y 1100 px',{skip:!BROWSER&&'sin Edge ni Chrome',timeout:180000},async()=>{
  const pag=paginaTest(head,TAIL);
  const marco=w=>`<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe src="/index.html" style="border:0;width:${w}px;height:800px"></iframe><script>addEventListener('message',e=>{const p=document.createElement('pre');p.id='R';p.textContent=e.data;document.body.append(p);});</script>`;
  const srv=http.createServer((rq,rs)=>{
    const u=decodeURIComponent(rq.url.split('?')[0]),m=/^\/marco-(\d+)$/.exec(u);
    if(m||u==='/index.html'){rs.writeHead(200,{'content-type':'text/html; charset=utf-8'});return rs.end(m?marco(m[1]):pag);}
    const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!existsSync(f)||u.endsWith('/')){rs.writeHead(404);return rs.end();}
    rs.writeHead(200,{'content-type':mime(f)});rs.end(readFileSync(f));});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  try{
    for(const w of [320,360,600,1100]){
      const dom=await volcarDom(`http://127.0.0.1:${srv.address().port}/marco-${w}`,{presupuesto:26000,ancho:1200,alto:820,ocultarBarras:true});
      const x=/<pre id="R">([\s\S]*?)<\/pre>/.exec(dom);assert.ok(x,w+' px: la página no ha terminado');
      const R=JSON.parse(x[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));
      assert.deepEqual(R.c.filter(c=>!c[1]),[],w+' px');assert.deepEqual(R.err,[],w+' px: errores');assert.ok(R.c.length>8);
    }
  }finally{srv.close();}
});

test('las tiras y el pergamino están enlazados donde toca',()=>{
  const i=read('index.html'),m=read('mando.html');
  assert.ok(i.indexOf('css/libro/pergamino.css')>i.indexOf('css/libro/libro-placa.css'),'el pergamino va detrás de las hojas de los libros');
  assert.ok(i.includes('css/libro/tiras.css')&&m.includes('css/libro/tiras.css'),'la app y la página de los dispositivos');
  assert.match(read('js/mando/mando.js'),/import '\.\.\/libro\/tiras\.js'/);
  assert.match(read('js/mando/pintar.js'),/a\.name!=='data-tira'/,'el repintado de un dispositivo no quita la flecha');
});
