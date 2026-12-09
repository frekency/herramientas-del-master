
/* PWA: solo en la web (no en la app de escritorio) y con http(s). Si falla, la app funciona igual. */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.__AppShell){addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{});}catch(e){}});}
