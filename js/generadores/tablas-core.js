/* Tablas aleatorias por categorías: de qué trata cada una (window.TablasCat). Puro: sin DOM, sin almacenamiento y sin azar propio.
   Una tabla es {n, rows, mode, fmt, cols, cells, tema?} (js/compendio/tablas.js). Su categoría es `tema` si la lleva; si no, sale de su nombre (REGLAS: la primera que encaja).
   Los generadores y el panel «Tirar en una tabla» piden tablas por categoría: una tabla nueva entra en juego con solo ponérsela.
   Las de nombres dicen además de quién son: «Nombres: <pueblo o estilo>, <femenino | masculino | familia>» (partesNombre). */
window.TablasCat=(()=>{
  const CATS=[
    ['pnj-nombre','PNJ: nombres'],['pnj-oficio','PNJ: oficios'],['pnj-aspecto','PNJ: aspecto'],['pnj-personalidad','PNJ: personalidad'],['pnj-gesto','PNJ: voz y manías'],
    ['pnj-quiere','PNJ: qué quiere'],['pnj-secreto','PNJ: secretos'],['pnj-lleva','PNJ: lo que lleva encima'],['pnj-actitud','PNJ: actitud'],
    ['lugar-nombre','Nombres de lugares'],['asentamiento','Asentamientos'],['botin','Botín'],['objeto','Objetos mágicos: rasgos y efectos'],
    ['aventura','Aventuras y ganchos'],['encuentro','Encuentros'],['monstruo','Monstruos'],['mazmorra','Mazmorras'],['viaje','Viaje y clima'],['planos','Planos y magia desatada'],
    ['complicacion','Complicaciones'],['bastion','Bastiones'],['patron','Patrones del grupo'],['personaje','Pasado del personaje'],['otras','Otras']];
  const NOMBRE=Object.fromEntries(CATS);
  const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
  const REGLAS=[
    [/^nombres? de (tabernas?|posadas?|lugar|asentamientos?|pueblos?|aldeas?|ciudad|tiendas?|barcos?|calles?)/,'lugar-nombre'],
    [/^nombres?\b|^apellidos?\b/,'pnj-nombre'],
    [/^(oficios?|profesion|ocupacion)/,'pnj-oficio'],
    [/^aspecto de pnj|^apariencia de pnj/,'pnj-aspecto'],
    [/^actitud inicial/,'pnj-actitud'],
    [/^bagatelas|^baratijas/,'pnj-lleva'],
    [/^(botin|tesoro|loot|saqueo|piedras preciosas|obras de arte)|^(armamento|instrumentos|objetos arcanos|reliquias) (comun|infrecuente|raro|raras|muy rar|legendari)/,'botin'],
    [/^objetos magicos aleatorios|objeto (magico|consciente)$|^propiedades (beneficiosas|perjudiciales)|^miscibilidad|^cristales de esencia|^dientes de dahlver|^tatuaje absorbente|^elixir|^baraja|^bolsa de|^varita|^alfombra/,'objeto'],
    [/^complicaciones|^rivales de ejemplo/,'complicacion'],
    [/^encuentros?\b|encuentros en la|exploracion de la mina/,'encuentro'],
    [/^(clima|terreno de viaje)/,'viaje'],
    [/mazmorra|^grados de preservacion/,'mazmorra'],
    [/^(rasgos distintivos|asentamientos?|elementos llamativos|calamidades|lideres locales|tiendas al azar)/,'asentamiento'],
    [/^(sucesos de bastion|todo va bien|huesped|sala de juegos)/,'bastion'],
    [/^(situaciones|ganchos|vinculos entre aventuras|aventuras para)/,'aventura'],
    [/monstruos|^(automatas|bestias|celestiales|cienos|dragones|elementales|aberraciones|infernales|feericos|gigantes|monstruosidades|humanoides|muertos vivientes|plantas)$|demonios invocados/,'monstruo'],
    [/astral|psiquic|etere|de eter|paramo sombrio|parajes feericos|^efectos (de|infestados)|^llaves de caminos|^magia salvaje/,'planos'],
    [/^(tipos? de (academia|aristocratas|fuerzas|gremio|ordenes|sindicatos|soberanos)|contacto|misiones|ser antiguo|comandante|origen del grupo)/,'patron'],
    [/^tirada de salvacion/,'otras']];
  // las de personaje de Xanathar y Tasha se reconocen por sus títulos exactos (muchos, una sola palabra que en otra tabla no diría nada)
  const PERSONAJE=new Set(('totems personales|tatuajes|supersticiones|obras definitivas|instrumentos|verguenzas|actitudes del patron|condiciones especiales|marcas vinculantes|recuerdos|secretos|templos|articulos atesorados|aspectos guia|mentores|visiones del mundo|patrias|enemigos jurados|signos heraldicos|instructores|estilos caracteristicos|es arcanos|reacciones|marcas sobrenaturales|signos de hechiceria|peculiaridades del hechicero sombrio|libros de conjuros|ambiciones|exentricidades|excentricidades|monasterios|iconos monasticos|maestros|objetivo personal|simbolos|nemeses|tentaciones|nmpaneros placeres culposos|adversarios|benefactores|lugar de nacimiento|padres|padres de semielfo|padres de semiorco|padres de tiefling|cantidad de hermanos|padre ausente|familia|acolito|hogar de infancia|animador|artesano gremial|ermitano|charlatan|erudito|criminal|heroe del pueblo|uerfano|huerfano|soldado|marinero|barbaro|noble|bardo|salvaje|brujo|clerigo|druida|explorador|mago|guerrero|monje|hechicero|paladin|picaro|eventos de la vida por edad|eventos de la vida|beneficios|aventuras|astigo|castigo|asu ntos arcanos|asuntos arcanos|delito|eventos sobrenaturales|cosas raras|uerra|guerra|tragedias|causa de la muerte|ocupacion|raza|origen de la bestia|tipo de genio|recipiente del genio|mapa de estrellas|apariencia del enjambre|regalos del feywild|manifestaciones del orden|origenes aberrantes|mascara misericordiosa|temas magicos|inversion extraplanar|almas del tarokka').split('|'));
  function auto(n){const f=fold(n);if(PERSONAJE.has(f)||/«clase»/.test(f))return 'personaje';const r=REGLAS.find(x=>x[0].test(f));return r?r[1]:'otras';}
  const de=t=>t&&NOMBRE[t.tema]?t.tema:auto(t&&t.n);
  const nombre=t=>NOMBRE[de(t)];
  const enCat=(tablas,cat)=>(tablas||[]).filter(t=>t&&de(t)===cat);

  /* ---- las tablas de nombres ---- */
  const PUEBLOS=[['draconido','Dracónido'],['semielfo','Semielfo'],['elfo','Elfo'],['enano','Enano'],['gnomo','Gnomo'],['mediano','Mediano'],['semiorco','Semiorco'],['orco','Orco'],['tiefling','Tiefling'],['goliat','Goliat'],['aasimar','Aasimar']];
  const CULTURAS=[['arabe','Árabe'],['celta','Celta'],['chino','Chino'],['egipcio','Egipcio'],['eslavo','Eslavo'],['espanol','Español'],['frances','Francés'],['germano','Germano'],['griego','Griego'],['indio','Indio'],['ingles','Inglés'],['japones','Japonés'],['mesoamericano','Mesoamericano'],['niger-congo','Níger-Congo'],['nordico','Nórdico']];
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  /* {k: clave del estilo, t: cómo se llama, g: 'pueblo' | 'cultura' | 'estilo', parte: 'f' | 'm' | 'apellido' | 'nino' | 'virtud' | 'todo'}. Los títulos leídos con OCR traen
     restos («Nombres: 9-0 xanaphia elfo, adulto masculino»): se busca el pueblo dentro */
  function partesNombre(t){
    const f=fold(t&&t.n).replace(/ \(copia\)( \d+)?$/,''),parte=/\b(clan|familia|apellidos?)\b/.test(f)?'apellido':/\bvirtud(es)?\b/.test(f)?'virtud':/\bnin[oa]s?\b/.test(f)?'nino':/femenin|\bmujer(es)?\b/.test(f)?'f':/masculin|\bhombres?\b/.test(f)?'m':'todo';
    const esta=([k])=>new RegExp('(^|[^a-z])'+k+'s?($|[^a-z])').test(f),p=PUEBLOS.find(esta);if(p)return {k:p[0],t:p[1],g:'pueblo',parte};
    const c=CULTURAS.find(esta);if(c)return {k:c[0],t:c[1],g:'cultura',parte};
    const n=String(t&&t.n||''),m=/^(?:nombres?|apellidos?)(?: de pnj)?\s*(?::|de(?=\s))\s*(.+)$/i.exec(n.trim()),r=((m?m[1]:n).split(',')[0]||n).trim();
    return {k:'e:'+fold(r),t:cap(r),g:'estilo',parte};
  }
  /* Una celda de nombre sin los restos del OCR: el título de la columna pegado («Zanna Nombre»), el de la tabla siguiente en mayúsculas y la «I» leída como «l» («lldrex» → «Ildrex»).
     Vacía si no queda un nombre */
  function limpiaNombre(s){
    let x=String(s??'').replace(/\s+/g,' ').trim().replace(/\s+Nombre$/,'').replace(/\b[A-ZÁÉÍÓÚÑ]{4,}(,?\s+[A-ZÁÉÍÓÚÑ]{4,})*\b/g,' ').replace(/\s+/g,' ').trim().replace(/^[,.\s]+|[,.\s]+$/g,'');
    if(/^l[a-záéíóúñ]/.test(x))x='I'+x.slice(1);
    return cap(x);
  }
  /* «Herrer{o/a}» según el género: 'm' → Herrero, 'f' → Herrera; sin género (o no binario), «Herrero/a» */
  const genero=(s,g)=>String(s??'').replace(/\{([^{}/@]*)\/([^{}/@]*)\}/g,(m,a,b)=>g==='m'?a:g==='f'?b:a+'/'+b);
  /* al tirar en «cualquiera de la categoría», lo raro y lo caro salen menos: «Armamento legendario» o «Obras de arte de 7500 po» no pueden salir tanto como unas monedas */
  const peso=t=>{const n=fold(t&&t.n),po=/ de (\d+) p[op]\b/.exec(n),v=po?+po[1]:0;
    return /legendari/.test(n)||v>=2500?.02:/muy rar/.test(n)||v>=1000?.05:/\brar[oa]s?\b/.test(n)||v>=500?.15:/infrecuente/.test(n)||v>=100?.4:1;};
  const alguna=(l,az=Math.random)=>{let r=az()*l.reduce((a,t)=>a+peso(t),0);for(const t of l)if((r-=peso(t))<0)return t;return l[l.length-1];};
  return {peso,alguna,CATS,NOMBRE,fold,auto,de,nombre,enCat,partesNombre,limpiaNombre,genero};
})();
