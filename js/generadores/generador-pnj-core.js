/* El generador de PNJ (window.GenPNJ): puro, sin DOM ni almacenamiento. Cada dato sale de una categoría de tablas (TablasCat): valen las de los módulos, las propias y las de la app.
   GenPNJ.generar(op, amb, previo?, fijos?) → {nombre, especie, genero, edad, oficio, actitud, aspecto, personalidad, gesto, quiere, secreto, lleva}
   - op: lo que elige el máster; vacío = al azar. {especie, genero: 'f'|'m'|'nb', edad: clave de EDADES, estilo: clave de estilos(), ambiente: clave de ambientes(), oficio, actitud, sin: [datos que no quiere]}
   - amb: {tablas, tira: t => texto (tira en la tabla), azar: () => [0, 1), especies: [nombres], usados: [nombres ya puestos], actitudes: [las de la campaña]}
   - crudo: cada dato como lo dio la tabla («Herrer{o/a}»), para ponerlo en el otro género.
   - previo y fijos: los datos de `fijos` se conservan de `previo`.
   GenPNJ.otro(dato, pnj, op, amb) → el PNJ con ese dato cambiado («quien» cambia especie, género y edad). */
window.GenPNJ=(()=>{
  const TC=window.TablasCat,fold=TC.fold;
  const CAMPOS=[['oficio','Oficio o papel','pnj-oficio'],['aspecto','Aspecto','pnj-aspecto'],['personalidad','Personalidad','pnj-personalidad'],['gesto','Voz y manías','pnj-gesto'],
    ['quiere','Qué quiere','pnj-quiere'],['secreto','Secreto','pnj-secreto'],['lleva','Lleva encima','pnj-lleva'],['actitud','Actitud hacia el grupo','pnj-actitud']];
  const CAT=Object.fromEntries(CAMPOS.map(c=>[c[0],c[2]]));CAT.nombre='pnj-nombre';
  const GENEROS=[['f','Mujer'],['m','Hombre'],['nb','No binario']];
  const EDADES=[['nino','En la infancia'],['joven','Joven'],['media','De mediana edad'],['mayor','De edad avanzada'],['anciano','En la ancianidad']],EDAD_P=[['joven',.35],['media',.4],['mayor',.18],['anciano',.07]];
  const ESPECIES=['Humano','Elfo','Enano','Mediano','Gnomo','Semiorco','Semielfo','Tiefling','Dracónido'];
  const elige=(l,az)=>l.length?l[Math.min(l.length-1,Math.floor(az()*l.length))]:undefined;
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

  /* los estilos de nombre que dan las tablas que hay: [{k, t, g, f, m, apellido, nino, virtud, todo}], cada parte con sus tablas */
  function estilos(tablas){
    const M=new Map();
    for(const t of TC.enCat(tablas,'pnj-nombre')){const p=TC.partesNombre(t);if(!M.has(p.k))M.set(p.k,{k:p.k,t:p.t,g:p.g,f:[],m:[],apellido:[],nino:[],virtud:[],todo:[]});M.get(p.k)[p.parte].push(t);}
    return [...M.values()].filter(e=>e.f.length||e.m.length||e.todo.length||e.nino.length||e.virtud.length);   // solo apellidos no da un nombre
  }
  /* los ambientes de los oficios: «Oficios: puerto» → Puerto. Una tabla de oficios sin ambiente vale para todos */
  const ambDe=t=>{const m=/^oficios?\s*:\s*(.+)$/i.exec(String(t.n).trim());return m?{k:fold(m[1]),t:cap(m[1])}:null;};
  function ambientes(tablas){const M=new Map();for(const t of TC.enCat(tablas,'pnj-oficio')){const a=ambDe(t);if(a&&a.k!=='infancia')M.set(a.k,a.t);}return [...M].map(([k,t])=>({k,t}));}

  /* qué estilos van con cada especie: los de su pueblo (o, para los humanos, los de las culturas) y los que le suenan de la Guía del DM */
  const AFIN={draconido:['guturales'],orco:['guturales','monosilabos'],semiorco:['guturales','monosilabos'],goliat:['guturales','monosilabos'],elfo:['poeticos'],semielfo:['poeticos','comunes'],aasimar:['poeticos'],gnomo:['extravagantes'],mediano:['comunes','extravagantes'],enano:['comunes'],tiefling:['siniestros']};
  function estilosDe(especie,E){
    const f=fold(especie),p=['semielfo','semiorco',...Object.keys(AFIN)].find(k=>f.includes(k)),nombres=p?AFIN[p]:['comunes','corrientes'];
    const propios=p?E.filter(e=>e.k===p||(p==='orco'&&e.k==='semiorco')||(p==='semielfo'&&e.k==='elfo')):[...E.filter(e=>e.g==='pueblo'&&f.includes(e.k)),...(/humano|^$/.test(f)?E.filter(e=>e.g==='cultura'):[])];
    const suena=E.filter(e=>nombres.includes(e.k.slice(2))&&e.k.startsWith('e:'));
    const grupos=[propios,suena].filter(g=>g.length),corr=E.filter(e=>e.k==='e:corrientes');
    return grupos.length?grupos:corr.length?[corr]:E.length?[E]:[];
  }
  function tiraNombre(lista,amb){const t=elige(lista,amb.azar);if(!t)return '';for(let i=0;i<8;i++){const n=TC.limpiaNombre(amb.tira(t));if(n)return n;}return '';}
  function nombre(p,op,amb){
    const E=estilos(amb.tablas),usados=new Set((amb.usados||[]).map(fold)),fijo=op.estilo&&E.find(e=>e.k===op.estilo);let n='';
    for(let i=0;i<12;i++){
      const g=fijo?null:elige(estilosDe(p.especie,E),amb.azar),e=fijo||(g&&elige(g,amb.azar));if(!e)return '';
      const pila=p.genero==='f'?e.f:p.genero==='m'?e.m:[...e.f,...e.m],entero=e.todo.length&&(!pila.length||amb.azar()<.5);
      if(entero)n=tiraNombre(e.todo,amb);
      else{
        const l=p.edad==='nino'&&e.nino.length?e.nino:e.virtud.length&&(!pila.length||amb.azar()<.25)?e.virtud:pila.length?pila:[...e.f,...e.m,...e.nino];
        const ap=e.apellido.length?tiraNombre(e.apellido,amb).replace(/^(De|Del|De la) /,x=>x.toLowerCase()):'';
        n=[tiraNombre(l,amb),ap].filter(Boolean).join(' ');
      }
      if(n&&!usados.has(fold(n)))return n;
    }
    return n;
  }
  /* la actitud, con los nombres de la ficha del PNJ (Aliado, Amistoso, Neutral, Receloso, Hostil), diga lo que diga la tabla */
  const ACT=[[/^alia/,'Aliado'],[/^(amist|amable)/,'Amistoso'],[/^(neutr|indif)/,'Neutral'],[/^(recel|desconf)/,'Receloso'],[/^host/,'Hostil']];
  const actitud=s=>{const f=fold(s),a=ACT.find(x=>x[0].test(f));return a?a[1]:'';};
  function dato(k,p,op,amb){
    if((op.sin||[]).includes(k))return '';
    if(k==='nombre')return nombre(p,op,amb);
    if(k==='oficio'&&op.oficio)return op.oficio;if(k==='actitud'&&op.actitud)return op.actitud;
    let l=TC.enCat(amb.tablas,CAT[k]);
    if(k==='oficio'){const inf=l.filter(t=>(ambDe(t)||{}).k==='infancia');l=l.filter(t=>!inf.includes(t));
      if(p.edad==='nino'&&inf.length)l=inf;else if(op.ambiente){const x=l.filter(t=>(ambDe(t)||{}).k===op.ambiente);if(x.length)l=x;}}
    for(let i=0;i<8&&l.length;i++){
      const crudo=cap(String(amb.tira(elige(l,amb.azar))||'').replace(/\s+/g,' ').trim()),v=k==='actitud'?actitud(crudo):TC.genero(crudo,p.genero);
      if(v&&(v!==p[k]||i>5)){p.crudo[k]=crudo;return v;}   // al cambiar uno, que cambie
    }
    return '';
  }
  function quien(p,op,amb){
    const antes=p.genero;
    p.especie=op.especie||elige(amb.especies&&amb.especies.length?amb.especies:ESPECIES,amb.azar);
    const g=amb.azar();p.genero=op.genero||(g<.47?'f':g<.94?'m':'nb');
    let a=amb.azar();p.edad=op.edad||(EDAD_P.find(([,w])=>(a-=w)<0)||EDAD_P[0])[0];
    if(antes&&antes!==p.genero)for(const [k,c] of Object.entries(p.crudo))if(p[k]===TC.genero(c,antes))p[k]=TC.genero(c,p.genero);   // «Herrero» pasa a «Herrera», salvo lo que haya escrito el máster
  }
  function generar(op,amb,previo,fijos){
    op=op||{};const fijo=k=>!!previo&&(fijos||[]).includes(k),p={crudo:{}};
    if(fijo('quien')){p.especie=previo.especie;p.genero=previo.genero;p.edad=previo.edad;}else quien(p,op,amb);
    for(const k of ['nombre',...CAMPOS.map(c=>c[0])]){p[k]=fijo(k)?previo[k]:dato(k,p,op,amb);if(fijo(k)&&previo.crudo&&previo.crudo[k])p.crudo[k]=previo.crudo[k];}
    return p;
  }
  function otro(k,p,op,amb){
    const r={...p,crudo:{...p.crudo}};op={...op,...(k==='oficio'?{oficio:''}:k==='actitud'?{actitud:''}:{}),sin:(op.sin||[]).filter(x=>x!==k)};   // el dado de un dato es para cambiarlo, aunque se hubiera pedido uno concreto
    if(k==='quien')quien(r,op,amb);else r[k]=dato(k,r,op,{...amb,usados:k==='nombre'?[...(amb.usados||[]),p.nombre]:amb.usados});
    return r;
  }
  const txt=(L,k)=>(L.find(x=>x[0]===k)||[,''])[1];
  const lineaQuien=p=>[p.especie,txt(GENEROS,p.genero).toLowerCase(),txt(EDADES,p.edad).toLowerCase()].filter(Boolean).join(', ');
  const punto=s=>s&&!/[.!?…]$/.test(s)?s+'.':s;
  /* lo que se guarda en la nota del PNJ de la campaña (Notas, tipo «npc») */
  function nota(p,extra){
    return {tipo:'npc',nombre:p.nombre,texto:p.personalidad?'**Personalidad:** '+punto(p.personalidad):'',
      campos:{rol:p.oficio||'',lugar:(extra&&extra.lugar)||'',actitud:p.actitud||'',aspecto:[punto(lineaQuien(p)),punto(p.aspecto||''),punto(p.gesto||'')].filter(Boolean).join(' '),quiere:p.quiere||'',secreto:p.secreto||'',equipo:p.lleva||''}};
  }
  const texto=p=>[p.nombre,lineaQuien(p),...CAMPOS.filter(c=>p[c[0]]).map(c=>c[1]+': '+p[c[0]])].filter(Boolean).join('\n');
  return {CAMPOS,CAT,GENEROS,EDADES,ESPECIES,estilos,ambientes,generar,otro,actitud,lineaQuien,nota,texto};
})();
