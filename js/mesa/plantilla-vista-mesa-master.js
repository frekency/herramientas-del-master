/* Plantilla «vista-mesa-master»: el contenido de <section class="vpage" id="view-mesa-master"> de index.html (ahí queda solo la etiqueta, con data-plantilla="vista-mesa-master"; js/plantillas/inyectar.js la rellena al arrancar).
   Es HTML tal cual dentro de un literal sin procesar: no puede llevar comillas invertidas ni ${ }. */
export default String.raw`
  <div class="vhead"><h2 data-mmh>Mesa del máster</h2></div>
  <!-- Libro «Mesa del máster» («Mi mesa» para el jugador; tandas 1 y 2): la carcasa común de los libros del compendio (clases gk-) con su tela
       ([data-gklibro="mesa"], css/mesa/libro-mesa-master.css). Ruta #mesa-master[/<página>] (js/mesa/mesa-master.js). Página izquierda = índice
       por grupos ([data-mmindice]); derecha = la página elegida, con los nodos e ids de siempre:
       Sesión (solo máster; tanda 3): Pantalla del máster (lo que era #view-mesa, el estudio de la ventana de mesa: #ms-web, #ms-app…), a
       todo lo ancho y con sus propias dos páginas ([data-mmancha] en el libro: izquierda, la escena; derecha, la ventana elegida);
       Revisar (solo máster): Cambios de jugadores (lo que era #view-cambios-jugadores), Módulos (#view-modulos) y Revisión (#view-revision);
       Registro: Historial de tiradas (lo que era #histmodal) y Novedades (#view-cambios, con #changelog-full);
       Cuenta y ajustes: Cuenta y preferencias (el panel «me» que vivía en #acctmodal y, debajo, lo que era el diálogo #prefmodal). Las cintas ([data-mmcintas]) son una por página, por el
       borde derecho. El acceso con llave sigue en #acctmodal -->
  <div class="gk-libro mm-libro" data-gklibro="mesa">
    <nav class="gk-cintas mm-cintas lgus" aria-label="Páginas del libro" data-mmcintas></nav>
    <div class="gk-cuero" aria-hidden="true"><i class="gk-cantonera gk-c1"></i><i class="gk-cantonera gk-c2"></i><i class="gk-cantonera gk-c3"></i><i class="gk-cantonera gk-c4"></i></div>
    <div class="gk-lomo" aria-hidden="true"><span data-mmlomo>Mesa del máster</span></div>
    <div class="gk-pliego">
      <div class="gk-pagina gk-izq" role="region" aria-label="Índice del libro">
        <div class="gk-cab"><div class="gk-cabin"><span class="gk-emblema"><svg class="ic" aria-hidden="true"><use href="#i-sliders"/></svg></span><div class="gk-cabt"><p class="gk-rotulo">Índice</p><h2 class="gk-titulo" data-mmtit>Mesa del máster</h2></div></div></div>
        <nav class="gk-cuerpo mm-indice" aria-label="Páginas del libro" data-mmindice></nav>
        <a class="btn gk-volver" href="#mesa-master">← Volver al índice</a>
      </div>
      <div class="gk-pagina gk-der" role="region" aria-label="Página abierta" data-mmder>
        <div class="gk-scroll" id="mm-pag" tabindex="-1">
          <div class="gk-portadilla" data-mmporta><span class="gk-emblema gk-emblema-g"><svg class="ic" aria-hidden="true"><use href="#i-sliders"/></svg></span><p class="gk-rotulo">Sobre la mesa</p><h3 class="gk-portit" data-mmportit>Mesa del máster</h3><p class="gk-lema" data-mmlema>Tu cuenta, tus tiradas y lo nuevo de la app</p><p class="gk-ayuda">Elige una página en el índice o en las cintas.</p></div>
          <section class="mm-pag mm-ancha" id="mm-pantalla" data-mm="pantalla" aria-labelledby="mm-pt-h" hidden>
            <div class="mm-cabfila"><h3 class="mm-h" id="mm-pt-h">Pantalla del máster</h3><a class="btn sm mm-alindice" href="#mesa-master">← Índice</a></div>
            <p class="empty" id="ms-web" hidden>La ventana de mesa es una pantalla aparte para los jugadores (un monitor o una tele) y solo existe en la app de escritorio. Aquí podrás preparar escenas con imágenes, textos, el orden de iniciativa y cuentas atrás, y enviarlas con un botón.</p>
            <div class="ms" id="ms-app">
              <div class="ms-izq" id="ms-izq" data-tab="escena" role="region" aria-label="La escena">
                <div class="ms-bar" id="ms-bar"></div>
                <div class="ms-tabs" id="ms-tabs" role="group" aria-label="Qué se ve en esta página">
                  <button type="button" data-ms="tab" data-tab="escena" aria-pressed="true">Escena</button><button type="button" data-ms="tab" data-tab="imagenes" aria-pressed="false">Imágenes</button><button type="button" data-ms="tab" data-tab="dados" aria-pressed="false">Dados</button><button type="button" data-ms="tab" data-tab="tablas" aria-pressed="false">Tablas</button>
                </div>
                <div class="ms-panes">
                  <div class="ms-p ms-p-escena"><div id="ms-add"></div><div class="ms-insp" id="ms-insp"></div></div>
                  <div class="ms-p ms-p-imagenes" id="ms-lib"></div>
                  <div class="ms-p ms-p-dados" id="ms-dadosp"></div>
                  <div class="ms-p ms-p-tablas" id="ms-tablasp"></div>
                </div>
              </div>
              <div class="ms-der" role="region" aria-label="La ventana elegida">
                <div class="ms-vents" id="ms-vents" role="group" aria-label="Ventanas de la mesa"></div>
                <div class="ms-modo"><div class="ms-ver" id="ms-ver" role="group" aria-label="Qué enseña la vista previa"><button type="button" data-ms="ver" data-v="borrador" aria-pressed="true">Lo que preparo</button><button type="button" data-ms="ver" data-v="viva" aria-pressed="false">Lo que ven los jugadores</button></div><span class="ms-st" id="ms-st" role="status"></span></div>
                <div class="ms-hueco"><div class="ms-stage"><iframe id="ms-prev" title="Vista previa de la mesa" tabindex="-1"></iframe><div class="ms-ov" id="ms-ov"></div></div></div>
                <div class="ms-selb" id="ms-selb"></div>
                <div class="ms-under" id="ms-under"></div>
              </div>
            </div>
          </section>
          <section class="mm-pag" id="mm-cambios-jugadores" data-mm="cambios-jugadores" aria-labelledby="mm-cj-h" hidden>
            <h3 class="mm-h" id="mm-cj-h">Cambios de jugadores</h3>
            <p class="pcsub mm-sub" id="cj-count"></p>
            <p class="hint" style="display:block">Lo que los jugadores han cambiado en sus fichas y necesita tu visto bueno (según los permisos de cada campaña, en Personajes). Cada cambio dice qué valía antes y qué quedaría al aceptarlo; aceptar lo aplica a la ficha y rechazarlo lo descarta.</p>
            <div id="cj-lista"></div>
          </section>
          <section class="mm-pag" id="mm-revision" data-mm="revision" aria-labelledby="mm-rv-h" hidden>
            <h3 class="mm-h" id="mm-rv-h">Revisión</h3>
            <div class="inline mm-cabfila"><span class="pcsub mm-sub" id="rv-count"></span><button type="button" class="btn primary" data-act="rvmore">Otra muestra</button></div>
            <p class="hint" style="display:block">Lo que se importa de un manual (por ejemplo, leído de un PDF) llega con la etiqueta «Pendiente de revisar». Aquí salen al azar unos cuantos, de cualquier tipo, para que los compares con tu manual y los marques como revisados. También puedes revisarlos donde los uses: en un encuentro, en el bestiario o en el compendio.</p>
            <div class="bfilters"><label class="f">Cuántos<select id="rv-n" aria-label="Cuántos elementos"><option>3</option><option selected>5</option><option>10</option><option>20</option><option>50</option></select></label><label class="f">Categoría a revisar<select id="rv-ty" aria-label="Categoría a revisar"></select></label><label class="f">Orden<select id="rv-o" aria-label="Orden"><option value="azar">Al azar</option><option value="az">Por nombre (A–Z)</option><option value="pg">Por página del manual</option></select></label></div>
            <div class="bfilters rvexp"><label class="f">Manual corregido<select id="rv-mod" aria-label="Manual"></select></label><button type="button" class="btn" data-act="rvbajar" title="Descarga el manual con tus correcciones y lo ya revisado, en el mismo formato que se importa">Descargar manual corregido (JSON)</button></div>
            <div id="rv-list"></div>
          </section>
          <section class="mm-pag" id="mm-modulos" data-mm="modulos" aria-labelledby="mm-md-h" hidden>
  <h3 class="mm-h" id="mm-md-h">Módulos</h3><p class="pcsub mm-sub" id="md-count"></p>
  <p class="hint" style="display:block">Los módulos añaden contenido a la herramienta: criaturas, conjuros, tablas, objetos, dotes, clases, especies y trasfondos. Los eliges tú. Se guardan en tu cuenta.</p>
  <p class="hint" style="display:block">Tus jugadores solo ven los módulos que marques con «Lo ven los jugadores»; si no tocas nada, solo el Manual del Jugador. De esos módulos nunca les llegan las estadísticas de las criaturas, los objetos mágicos ni las tablas.</p>
  <div class="mdcamp" id="md-camp"></div>
  <h3 class="mdh">Oficiales · trae tu copia</h3>
  <p class="hint" style="display:block">Estos manuales no se pueden alojar aquí. Si tienes el tuyo, añade tu copia (un JSON con el formato de módulo o el CSV de tu hoja de conjuros): se guarda solo para ti y sustituye a las entradas equivalentes.</p>
  <input type="file" id="md-byofile" accept=".csv,.json,text/csv,application/json" hidden>
  <div class="mdgrid" id="md-byo"></div>
  <h3 class="mdh">Homebrew y otros</h3>
  <div class="inline">
    <label class="btn" for="md-file" tabindex="0">Cargar módulo</label><input type="file" id="md-file" accept=".csv,.json,text/csv,application/json" hidden>
    <form id="md-urlform" class="inline"><input id="md-url" type="url" placeholder="o pega un enlace a un módulo (.json)" aria-label="Enlace al módulo"><button class="btn">Importar</button></form>
  </div>
  <div class="mdgrid" id="md-hb"></div>
  <h3 class="mdh">Catálogo de la comunidad</h3>
  <p class="hint" style="display:block">Módulos homebrew publicados por otros usuarios, con su autor y su licencia. Añádelos a tus módulos con un clic. Solo se admite contenido propio o con licencia abierta: si ves un manual oficial, denúncialo.</p>
  <div id="md-cat"><div class="inline" id="cat-tools"><input id="cat-q" type="search" placeholder="Buscar por nombre, autor o descripción" aria-label="Buscar en el catálogo" style="flex:1 1 260px;max-width:420px"></div>
    <p class="hint" id="cat-msg" style="display:block"></p><div class="mdgrid" id="cat-grid"></div></div>
  <details class="mdexp" id="md-exp">
    <summary>Crear un módulo con tu contenido</summary>
    <div class="mdexp-b">
      <div class="mdform">
        <label class="f">Nombre<input id="mx-n" placeholder="Bestiario de las Marismas"></label>
        <label class="f">Abreviatura<input id="mx-ab" placeholder="BdM" maxlength="6"></label>
        <label class="f">Autor<input id="mx-autor"></label>
        <label class="f">Versión<input id="mx-ver" value="1.0"></label>
        <label class="f">Licencia<select id="mx-lic"><option>CC-BY-4.0</option><option>CC-BY-SA-4.0</option><option>CC0</option><option>Todos los derechos reservados</option></select></label>
        <label class="f wide">Descripción<input id="mx-desc"></label>
      </div>
      <div class="mxpick" id="mx-pick"></div>
      <label class="chk"><input type="checkbox" id="mx-own"> El contenido es mío o tiene licencia abierta</label>
      <div class="inline"><button type="button" class="btn primary" data-act="mdexport">Descargar módulo (.json)</button><button type="button" class="btn" data-act="catpub" id="mx-pub" hidden>Publicar en el catálogo</button></div>
    </div>
  </details>
      <details class="bkfmt">
        <summary>Formato del archivo de módulo (JSON)</summary>
        <p class="hint" style="display:block">Un objeto con los datos del módulo y, dentro, las listas de contenido que lleve (todas opcionales). Si importas otro con el mismo nombre lo sustituye. Si el nombre es el de un manual oficial («Manual del Jugador…») se asocia a su ficha. También valen el CSV de la hoja de conjuros y una lista de conjuros sin más.</p>
        <table class="fmtt"><tbody>
          <tr><td><code>modulo</code> · <code>abrev</code></td><td>Nombre del módulo y abreviatura para la columna Fuente (<code>"BdM"</code>). <code>libro</code> también vale como nombre</td></tr>
          <tr><td><code>autor</code> · <code>version</code> · <code>licencia</code> · <code>descripcion</code></td><td>Datos que se muestran en la ficha del módulo</td></tr>
          <tr><td><code>criaturas</code></td><td>Fichas con el mismo formato que exporta el bestiario (<code>n</code>, <code>ty</code>, <code>cr</code>, <code>ac</code>, <code>hp</code>, <code>hd</code>, <code>a</code>…)</td></tr>
          <tr><td><code>tablas</code></td><td><code>{"n":"Nombres","formato":"{Nombre} {Apellido}","modo":"columna","columnas":{"Nombre":[…],"Apellido":[…]}}</code>. Las filas son el dado</td></tr>
          <tr><td><code>objetos</code> · <code>dotes</code> · <code>clases</code> · <code>especies</code> · <code>trasfondos</code></td><td>Salen en 📚 Compendio. Cada entrada necesita <code>n</code> y su texto en <code>d</code> (admite <code>**negrita**</code>, <code>*cursiva*</code>, listas con «- » y dados como <code>2d6</code>). Opcionales: en objetos <code>t</code> (tipo), <code>r</code> (rareza), <code>s</code> (sintonización) y <code>precio</code>; en dotes <code>cat</code> y <code>req</code>; en clases <code>dado</code>, <code>principal</code>, <code>salvaciones</code> y <code>sub</code> (lista de subclases); en especies <code>tipo</code>, <code>tam</code> y <code>vel</code>; en trasfondos <code>car</code>, <code>dote</code> y <code>hab</code></td></tr>
          <tr><td colspan="2"><b>Cada conjuro</b> de <code>conjuros</code>:</td></tr>
          <tr><td><code>n</code></td><td>Nombre en español (obligatorio)</td></tr>
          <tr><td><code>en</code></td><td>Nombre en inglés: sirve para buscar y para sustituir al conjuro equivalente de otro manual</td></tr>
          <tr><td><code>lv</code></td><td>Nivel: <code>0</code> (o <code>"Truco"</code>) a <code>9</code></td></tr>
          <tr><td><code>sch</code></td><td>Escuela: Abjuración, Adivinación, Conjuración, Encantamiento, Evocación, Ilusionismo, Nigromancia o Transmutación</td></tr>
          <tr><td><code>cls</code></td><td>Clases: lista <code>["Mago","Brujo"]</code> o texto separado por comas</td></tr>
          <tr><td><code>ct</code> · <code>rg</code> · <code>comp</code> · <code>dur</code></td><td>Tiempo de lanzamiento, alcance, componentes y duración (texto). Si <code>comp</code> lleva paréntesis, la M sale en dorado (material con coste)</td></tr>
          <tr><td><code>conc</code> · <code>rit</code></td><td>Concentración y ritual: <code>true</code> o <code>false</code></td></tr>
          <tr><td><code>d</code></td><td>Descripción. Los dados (<code>8d6</code>) y las CD se convierten en botones de tirada</td></tr>
          <tr><td><code>fl</code> · <code>use</code> · <code>pg</code></td><td>Frase corta, uso (<code>"TdS DES"</code>, <code>"Ataque"</code>) y página (<code>249</code>, se muestra «XPHB p. 249»)</td></tr>
        </tbody></table>
        <pre class="fmtex" id="bk-example">{
  "modulo": "Bestiario de las Marismas",
  "abrev": "BdM",
  "autor": "Eduardo",
  "version": "1.0",
  "licencia": "CC-BY-4.0",
  "descripcion": "Criaturas, conjuros y tablas para una campaña de pantanos",
  "conjuros": [
    {
      "n": "Niebla de la ciénaga",
      "lv": 2,
      "sch": "Conjuración",
      "cls": ["Druida", "Mago"],
      "ct": "Acción",
      "rg": "36 m",
      "comp": "V, S",
      "dur": "Concentración, hasta 1 minuto",
      "conc": true,
      "d": "Una niebla pútrida llena una esfera de 6 m… 2d6 de daño de veneno…",
      "pg": 12
    }
  ],
  "tablas": [
    {
      "n": "Encuentros en la ciénaga",
      "formato": "{Quién} {Qué hace}",
      "columnas": {
        "Quién": ["{1d4} cocodrilos", "Una bruja del pantano", "{2d6} sapos gigantes"],
        "Qué hace": ["acecha bajo el agua", "pide un trato", "huye de algo peor"]
      }
    }
  ],
  "criaturas": []
}</pre>
        <div class="inline"><button type="button" class="btn sm" data-act="bkexample">Copiar ejemplo</button></div>
      </details>
          </section>
          <!-- tanda 4: lo que era el diálogo #campmodal (el gestor de campañas), como página del libro; mismos ids y oyentes (renderCamps:
               campPinta, scRemotas, scVcPinta, scInvPinta). El catálogo («Crear campaña», «Cambiar de campaña») trae aquí con campOpen -->
          <section class="mm-pag" id="mm-campanas" data-mm="campanas" aria-labelledby="camp-h" hidden>
            <h3 class="mm-h" id="camp-h" tabindex="-1">Campañas</h3>
            <p class="hint" style="display:block;margin:0">Cada campaña tiene su propio combate, grupo y encuentros. El bestiario, las tablas y los módulos son tuyos y valen para todas.</p>
            <ul class="camplist noi18n" id="camp-list"></ul>
            <div class="scrow" id="camp-sc"></div>
            <div class="scremote" id="camp-remote"></div>
            <div class="scconf" id="camp-vc"></div>
            <div class="scremote" id="camp-inv"></div>
            <form class="inline" id="camp-join" hidden><input class="txt noi18n" id="camp-code" maxlength="20" autocomplete="off" aria-label="Código de invitación" placeholder="Código de invitación" style="flex:1 1 200px"><button class="btn" type="submit">Unirme con un código</button></form>
            <p class="hint" id="camp-first" style="display:block;margin:0" hidden><b>Aún no tienes ninguna campaña.</b> Ponle nombre y pulsa «Crear campaña»; lo que ya tengas preparado pasa a ella.</p>
            <form class="inline" id="camp-form"><input class="txt noi18n" id="camp-new" maxlength="60" aria-label="Nueva campaña" style="flex:1 1 200px"><select id="camp-tipo" aria-label="Tipo" title="Un one-shot es una campaña de una sola sesión: al terminarla la cierras y queda de solo lectura para los jugadores"><option value="campana" selected>Campaña</option><option value="oneshot">One-shot</option></select><button class="btn primary" type="submit" id="camp-crear">Crear campaña</button></form>
          </section>
          <section class="mm-pag" id="mm-cuenta" data-mm="cuenta" aria-labelledby="mm-cuenta-h" hidden>
            <h3 class="mm-h" id="mm-cuenta-h">Cuenta y preferencias</h3>
            <div class="acpane mm-acme" id="mm-cuenta-me">
              <p style="margin:0">Has entrado como <b id="ac-user"></b> <span class="pcsub" id="ac-via"></span></p>
              <p class="pcsub" id="ac-sync" style="margin:0"></p>
              <p class="hint" style="display:block;margin:0">Tus personajes, criaturas, encuentros, tablas, módulos y el combate en curso se guardan en tu cuenta y te siguen a cualquier dispositivo donde entres.</p>
              <div class="inline"><button type="button" class="btn" data-act="acapis" id="ac-apis-btn" hidden>Claves de APIs</button><button type="button" class="btn" data-act="acsync">Sincronizar ahora</button><button type="button" class="btn" data-act="openio">Copias de seguridad</button><button type="button" class="btn danger" data-act="acout">Cerrar sesión</button></div>
              <section class="acpane" id="mm-calendario" aria-labelledby="cal-h">
                <h4 id="cal-h" style="margin:0">Calendario de partidas</h4>
                <p class="hint" style="display:block;margin:0">Un enlace con las próximas sesiones de tus campañas, para verlas en Google Calendar, iCloud, Outlook o cualquier calendario que se suscriba por dirección. Salen las que tienen fecha y se actualizan solas; sin hora, ocupan el día entero.</p>
                <div id="cal-cuerpo" style="display:grid;gap:10px"></div>
              </section>
            </div>
            <div class="acpane mm-acsin" id="mm-cuenta-sin" hidden>
              <p style="margin:0">No has entrado en tu cuenta.</p>
              <div class="inline"><button type="button" class="btn primary" data-act="acopen">Entrar</button></div>
            </div>
            <p class="acmsg" id="ac-msg-cuenta" aria-live="polite"></p>
            <!-- tanda 3b: lo que era el diálogo #prefmodal (Preferencias), desplegado en la página Cuenta; mismos ids y oyentes. Al abrir la página,
                 mmPinta rellena #pf-view, #pf-dist, #pf-peso y #pf-dados, refresca las actualizaciones (updRefresca) y el bloqueo (lkPrefs) -->
            <section class="mm-prefs" id="mm-prefs" aria-labelledby="pf-h">
              <h3 class="mm-h mm-prefs-h" id="pf-h" tabindex="-1">Preferencias</h3>
              <div class="pf-sel">
              <label class="f">Distancias<select id="pf-dist"><option value="all">Todas a la vez (metros · pies · casillas)</option><option value="m">Metros (5 pies = 1,5 m)</option><option value="ft">Pies</option><option value="sq">Casillas (1 casilla = 1,5 m = 5 pies)</option></select></label>
              <label class="f">Vista del combate<select id="pf-view"><option value="">Completa</option><option value="mini">Minimalista</option></select></label>
              <label class="f">Peso<select id="pf-peso"><option value="kg">Kilos (1 lb = 0,5 kg)</option><option value="lb">Libras</option></select></label>
              </div>
              <p class="hint" style="display:block;margin:0">Se aplica a todo lo que muestra la web: fichas, conjuros, objetos, tablas y tus módulos, escritos en la unidad que sea. Las distancias largas van en kilómetros o en millas (<span class="nou">1 milla = 1,5 km</span>). Al pasar el ratón por una medida convertida ves la original. Si entras con tu cuenta, tus preferencias se guardan en ella.</p>
              <div class="pf-cols">
              <div class="pf-izq">
              <div id="upd-box" style="display:grid;gap:8px">
                <h4 data-solo-app>Actualizaciones de la app</h4>
                <p class="pf-nov">Novedades · <a href="#cambios" class="navver" title="Historial de cambios">v1.178</a></p>
                <p class="pcsub" id="pf-arranque" hidden></p>
                <p class="pcsub" id="upd-msg" data-solo-app></p>
                <div class="inline" data-solo-app><button type="button" class="btn" data-act="updbuscar">Buscar actualizaciones</button><button type="button" class="btn primary" data-act="updinstalar" hidden>Reiniciar e instalar</button><button type="button" class="btn" data-act="updabrir" hidden>Ver la versión</button></div>
              </div>
              <div id="hs-app" hidden><div style="display:grid;gap:8px">
                <h4>Aplicación de escritorio</h4>
                <p class="hint" style="display:block;margin:0">También como aplicación de escritorio, con copia automática y actualizaciones:</p>
                <div class="inline"><a class="btn primary" id="hs-app-dl" href="#">Descargar</a><a id="hs-app-otros" href="#" target="_blank" rel="noopener">Otros sistemas y versiones</a></div>
              </div></div>
              <div id="pf-pantalla">
                <h4>Pantalla</h4>
                <p class="hint" style="display:block;margin:0">El modo seguro oculta los PG, la CA, las estadísticas y los ataques de las criaturas, para que puedas enseñar la pantalla a los jugadores. Se quita pulsando otra vez.</p>
                <div class="inline"><button type="button" class="btn" id="safe-btn" data-act="safetoggle" title="Modo seguro: oculta PG, CA, estadísticas y ataques de las criaturas (para enseñar la pantalla a los jugadores)" aria-pressed="false"><svg class="ic" aria-hidden="true"><use href="#i-eyeoff"/></svg> Modo seguro</button></div>
                <label class="chk"><input type="checkbox" role="switch" id="pf-dados"> Bandeja de dados 3D</label>
                <p class="hint" style="display:block;margin:0">Cada tirada entra en una bandeja con dados de verdad y el total sale en grande en el centro. Apagada, el resultado sale en el aviso de abajo.</p>
              </div>
              </div>
              <div id="pf-lock">
                <h4>Bloqueo de pantalla</h4>
                <p class="hint" style="display:block;margin:0">Tapa toda la aplicación, como un salvapantallas, hasta que pongas el PIN. Sirve para dejar la mesa un momento. Se bloquea con «Bloquear ahora» o con Ctrl+Mayús+L. Si olvidas el PIN, entra en la aplicación y pon otro aquí.</p>
                <p class="pcsub" id="lk-estado"></p>
                <div class="pf-par">
                <label class="f">Nuevo PIN<input id="lk-new" type="password" inputmode="numeric" maxlength="16" autocomplete="new-password"></label>
                <label class="f">Repite el PIN<input id="lk-new2" type="password" inputmode="numeric" maxlength="16" autocomplete="new-password"></label>
                </div>
                <div class="inline"><button type="button" class="btn primary" data-act="lkset">Guardar PIN</button><button type="button" class="btn danger" id="lk-quitar" data-act="lkclear" hidden>Quitar PIN</button><button type="button" class="btn" id="lock-btn" data-act="lock"><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg> Bloquear ahora</button></div>
                <div class="pf-par">
                <label class="f">Bloquear solo cuando pasa un rato sin usarla<select id="lk-auto"><option value="0">Nunca</option><option value="1">Tras 1 minuto</option><option value="2">Tras 2 minutos</option><option value="5">Tras 5 minutos</option><option value="10">Tras 10 minutos</option><option value="15">Tras 15 minutos</option><option value="30">Tras 30 minutos</option><option value="60">Tras 1 hora</option></select></label>
                <label class="f">Mensaje de la pantalla bloqueada<input id="lk-mm" maxlength="140" placeholder="Partida en pausa. Vuelvo enseguida."></label>
                </div>
              </div>
              </div>
            </section>
          </section>
          <section class="mm-pag" id="mm-historial" data-mm="historial" aria-labelledby="hist-h" aria-describedby="hist-nota" hidden>
            <h3 class="mm-h" id="hist-h">Historial de tiradas</h3>
            <div class="hist">
              <p class="hint hist-nota" id="hist-nota">Se guarda en tu cuenta, por campaña (últimas 200). Las tiradas públicas del máster las ven también sus jugadores.</p>
              <div class="hist-vis-fila" id="hist-vis" hidden>
                <span class="hist-vis-t" id="hist-vis-t">Tiradas</span>
                <span class="advsel" role="group" aria-labelledby="hist-vis-t"><button type="button" data-hist="modo" data-v="0" aria-pressed="true" class="on">Privadas</button><button type="button" data-hist="modo" data-v="1" aria-pressed="false">Públicas</button></span>
                <span class="hint hist-vis-n" id="hist-vis-n" aria-live="polite"></span>
              </div>
              <div class="hist-fil">
                <label class="f">Personaje<select id="hist-quien" class="noi18n"></select></label>
                <label class="f">Tipo<select id="hist-tipo"><option value="">Todas</option><option value="d20">d20</option><option value="daño">Daño</option></select></label>
                <span class="pcsub hist-n" id="hist-n" aria-live="polite"></span>
              </div>
              <div id="hist-lista"></div>
              <div class="inline mm-pie"><button type="button" class="btn danger" id="hist-borrar" data-act="histborrar">Borrar historial</button></div>
            </div>
          </section>
          <section class="mm-pag" id="mm-novedades" data-mm="novedades" aria-labelledby="mm-novedades-h" hidden>
            <h3 class="mm-h" id="mm-novedades-h">Novedades</h3>
            <p class="pcsub mm-sub" id="cl-count"></p>
  <ol class="changelog" id="changelog-full">
    <li><h3>v1.178 <span>1 ene 2027</span></h3><ul>
      <li><b>Planear viaje.</b> En «Consultar mapa», traza la ruta del grupo, compara caminos y calcula días, raciones y agua.</li>
      <li><b>Orientarse.</b> Si el grupo se pierde, anota la tirada o hazla en la app, y el viaje se recalcula.</li>
    </ul></li>
    <li><h3>v1.177 <span>31 dic 2026</span></h3><ul>
      <li><b>Mapas pintados.</b> El Generador de mapas estrena el tema «Pintado», con texturas, sombras y volumen.</li>
      <li><b>Objetos pintados.</b> Los objetos del mapa también lo tienen: se elige en «Mapas», en «Dibujo y leyenda».</li>
    </ul></li>
    <li><h3>v1.176 <span>25 dic 2026</span></h3><ul>
      <li><b>Entra sin contraseña.</b> Escribes tu correo, te llega un código y con él giras la llave.</li>
      <li><b>Cuentas de jugador.</b> Se crean con el correo del jugador, que entra con su propio código.</li>
    </ul></li>
    <li><h3>v1.175 <span>25 dic 2026</span></h3><ul>
      <li><b>Ejemplar único.</b> Marca la casilla al crear un objeto y la app te avisa si vas a darlo cuando ya lo tiene alguien.</li>
      <li><b>Fondo sin parpadeos.</b> En iPhone, iPad y pantallas táctiles, el mapa del fondo se queda quieto.</li>
    </ul></li>
    <li><h3>v1.174 <span>25 dic 2026</span></h3><ul>
      <li><b>Los jugadores, con su móvil.</b> Con un código QR cada uno ve su personaje y recibe notas solo para él.</li>
      <li><b>Pide tiradas y votos.</b> En la mesa, en su móvil o en secreto, y con relojes de progreso.</li>
      <li><b>Puzles, minijuegos y botín.</b> Todo listo para enseñarlo en la ventana de mesa.</li>
      <li><b>Mapas con vídeo.</b> Fondos animados y efectos con transparencia.</li>
      <li><b>Más espectáculo.</b> Presenta a un jefe, celebra la victoria y abre la sesión con «Anteriormente en…».</li>
      <li><b>Más PDF.</b> Hoja avanzada, cartas de conjuro, el tomo de la campaña y los libros del inventario.</li>
      <li><b>Calendario de partidas.</b> En «Cuenta», un enlace para tus próximas sesiones, que ahora pueden llevar hora.</li>
      <li><b>Mejor en el móvil.</b> Páginas a todo el ancho y botones para mover las fichas.</li>
      <li><b>Actualiza la app.</b> La web y la app de escritorio tienen que ser de la misma versión para que la mesa y los móviles funcionen bien.</li>
    </ul></li>
    <li><h3>v1.173 <span>25 dic 2026</span></h3><ul>
      <li><b>Las 13 clases, revisadas del 1 al 20.</b> Recursos, rasgos, conjuros y descansos corregidos con el Manual, también en las especies y los trasfondos.</li>
      <li><b>Páginas propias en la hoja.</b> Artífice, brujo y explorador tienen la suya.</li>
      <li><b>Reglas opcionales de Tasha.</b> Rasgos opcionales de clase y Linaje personalizado.</li>
      <li><b>Vuelve a importar los libros.</b> Manual, Tasha, Xanathar, «(2017)» y «(2020)» traen parte de estos cambios.</li>
    </ul></li>
    <li><h3>v1.172 <span>24 dic 2026</span></h3><ul>
      <li><b>Conjuros a nivel superior.</b> Pulsa «Lanzar» en la hoja o en el combate y elige el espacio: verás los dados de cada nivel y cuántos te quedan.</li>
      <li><b>Curaciones con su tirada.</b> Los conjuros que curan ya tiran sus dados, con tu modificador.</li>
      <li><b>Rituales.</b> Desde la hoja se lanzan sin gastar espacio.</li>
    </ul></li>
    <li><h3>v1.171 <span>24 dic 2026</span></h3><ul>
      <li><b>Objetos que alumbran, estorban y suenan.</b> Pulsa un objeto del mapa y elige «Luz, obstáculo y sonido…». Lo que suena se oye en tu equipo, más alto cuanto más cerca está un personaje.</li>
      <li><b>Letras y números.</b> Marca las salas del mapa: al poner uno, pasa solo al siguiente.</li>
      <li><b>Imágenes a tu medida.</b> Agranda y centra el dibujo de un objeto de internet sin cambiar las casillas que ocupa.</li>
      <li><b>Mapas más ordenados.</b> Los ajustes van en apartados que se pliegan, y desde la lista puedes quitar uno o todos los de un tipo.</li>
      <li><b>Más rápida.</b> La Crónica se abre mucho antes aunque tengas muchos capítulos.</li>
      <li><b>Actualiza la app.</b> La web y la app de escritorio tienen que ser de la misma versión para que la mesa se vea bien.</li>
    </ul></li>
    <li><h3>v1.170 <span>24 dic 2026</span></h3><ul>
      <li><b>Objetos de internet en tus mapas.</b> En «Mapas» › «Objeto» › «Añadir imagen o vídeo…», pega el enlace de un PNG, un GIF o un vídeo. Queda en tu catálogo, en su categoría, para todas las campañas, y los GIF se mueven también en la mesa.</li>
      <li><b>Copia opcional.</b> Guarda una versión reducida en tu cuenta por si el enlace deja de funcionar.</li>
      <li><b>Actualiza la app.</b> La web y la app de escritorio tienen que ser de la misma versión para que la mesa se vea bien.</li>
    </ul></li>
    <li><h3>v1.169 <span>24 dic 2026</span></h3><ul>
      <li><b>Mapas con movimiento.</b> Las hogueras y antorchas arden, los árboles se mecen y la luz parpadea con las llamas. Si prefieres un mapa quieto, se puede parar en cada uno.</li>
      <li><b>Efectos en casillas.</b> Fuego, humo, hielo, telarañas y más, con el botón «Efectos» o el clic derecho. Una zona medida también puede dejar un efecto en las casillas que toca.</li>
      <li><b>Pantalla de carga.</b> Una imagen con texto, animación y sonido para narrar un viaje. Al quitarla vuelve la escena que había.</li>
      <li><b>Actualiza la app.</b> La web y la app de escritorio tienen que ser de la misma versión para que la mesa se vea bien.</li>
    </ul></li>
    <li><h3>v1.168 <span>24 dic 2026</span></h3><ul>
      <li><b>Subclases completas en la hoja.</b> Sus recursos, conjuros, estados, ataques y bonos salen solos, también en las subclases de tus módulos. Para verlo, quita el módulo del manual y vuelve a importarlo.</li>
      <li><b>Artífice.</b> Si un módulo activo lo trae, se puede crear y subir de nivel como cualquier otra clase, con sus infusiones y especialidades.</li>
      <li><b>Repasa tus fichas.</b> Los PG, la iniciativa y algunas habilidades suman ahora lo que da la subclase: si lo habías añadido a mano, quítalo.</li>
    </ul></li>
    <li><h3>v1.167 <span>23 dic 2026</span></h3><ul>
      <li><b>Cada ficha ve hacia donde mira.</b> Gírala con su asa o con Q y E: lo que queda detrás se cubre de niebla. Una habitación cerrada no se ve hasta abrir la puerta o acercarse a una ventana.</li>
      <li><b>Visión y sentidos en las fichas.</b> Visión en la oscuridad, alcance y antorcha se ponen en el personaje o en la criatura, y salen ya puestos en el mapa.</li>
      <li><b>Muros y luces a tu gusto.</b> Muros por puntos o a mano alzada, para seguir una cueva, y que se puedan cruzar o no. Las luces tienen color y dirección, y puedes probar qué se ve desde cada sitio.</li>
      <li><b>Monturas y transportes en el mapa.</b> Con «Monturas…» salen con su CA y sus PG; los personajes suben y se mueven con ellos.</li>
      <li><b>Mapas clásicos o modernos.</b> Dos temas de dibujo, 74 objetos, leyenda sobre el mapa y objetos que solo ves tú. La cuadrícula que ya trae un mapa se detecta sola.</li>
      <li><b>Generador de PNJ y botín al azar.</b> En la Mesa del máster, con tus tablas o con las de la app.</li>
      <li><b>Pantallas para cada dispositivo.</b> Elige qué enseña cada móvil o iPad: turnos, ficha, notas, dados, sonido o una escena.</li>
    </ul></li>
    <li><h3>v1.166 <span>23 dic 2026</span></h3><ul>
      <li><b>Pestañas nuevas.</b> Todos los libros llevan las mismas pestañas por la derecha, con su icono y el nombre completo de la página que abren.</li>
      <li><b>Páginas a medida.</b> En el compendio, la campaña, la mesa, el combate y la ficha, el índice ocupa menos y deja más sitio al contenido. La Crónica aprovecha mejor cada página y necesita menos.</li>
      <li><b>Barra inferior más clara.</b> A la vista queda lo de cada sesión; el resto está en la flecha del d20 y en «Más». En la app sale en todas las pantallas.</li>
      <li><b>Combate más ancho.</b> Los encuentros guardados están debajo de «Añadir criatura» y los espacios de conjuro de la ficha se ven bien.</li>
      <li><b>El tablero vacío no ocupa sitio.</b> El libro se aparta al fijar la primera nota.</li>
    </ul></li>
    <li><h3>v1.165 <span>23 dic 2026</span></h3><ul>
      <li><b>Mapas.</b> Un libro nuevo en la Mesa del máster con todos los mapas de la campaña: tráelos del ordenador, de internet, de la app o del generador, y ponles habitaciones, paredes, puertas, ventanas, luces y objetos.</li>
      <li><b>Paredes y luz de verdad.</b> Las paredes y las puertas cerradas no se cruzan ni dejan ver; cada personaje ve según la luz, su visión en la oscuridad y la antorcha que lleve.</li>
      <li><b>Explorar.</b> Una pantalla sin turnos, con niebla de guerra. Si salta un combate, entran las criaturas que elijas y al acabar se vuelve donde se estaba. Los mapas se eligen al planificar cada escena.</li>
      <li><b>La Pantalla del máster, a dos páginas.</b> La app abre la ventana de mesa en el segundo monitor, los mapas salen con casillas de 2,5 cm reales y las ventanas abiertas se manejan desde cualquier pantalla.</li>
      <li><b>Ventanas en el móvil o el iPad.</b> Con un código QR, un dispositivo enseña la mesa a los jugadores o te deja llevar el combate, el grupo y el sonido.</li>
      <li><b>Importar y exportar campañas.</b> En Opciones de la campaña, en un archivo .json. Lo que creas con una campaña abierta queda en su propio módulo.</li>
    </ul></li>
    <li><h3>v1.164 <span>22 dic 2026</span></h3><ul>
      <li><b>Generador de mapas.</b> Un libro nuevo en la Mesa del máster: mazmorras (construidas o cuevas), aldeas, pueblos y ciudades (esquemáticas o ilustradas) y campamentos con la hoguera en el centro. Todo en metros, con casillas de 1,5 m; la misma semilla da el mismo mapa. Se guarda como lugar listo para el combate o se exporta en SVG y PNG.</li>
      <li><b>Medir áreas en el combate.</b> Cuadrado, círculo, cono, línea y triángulo sobre el tablero, en metros y con las casillas que cubren; magnético, color, duración y clic derecho para editarlas. Se organizan en capas y salen también en la mesa.</li>
      <li><b>Mapa a doble página.</b> El tablero del combate ocupa todo el libro; la ficha se abre en un cajón.</li>
      <li><b>La mesa sigue tu zoom.</b> Los jugadores ven la zona que estás mirando, y el nombre del mapa ya no sale salvo que lo pidas.</li>
    </ul></li>
    <li><h3>v1.163 <span>22 dic 2026</span></h3><ul>
      <li><b>v1.163.1 · Colores en las chinchetas.</b> Cada chincheta y su letrero admiten colores a elegir (fondo, icono y borde; letra, fondo y borde del letrero), con «Auto» para dejarlos como estaban.</li>
      <li><b>v1.163.0 · Consultar mapa.</b> Los lugares de la campaña, con o sin mapa propio y unos dentro de otros: se navega por sus chinchetas, se ve quién está en cada sitio y se recorre el viaje sesión a sesión, también desde La Crónica.</li>
      <li><b>Chinchetas a tu gusto.</b> Clic derecho para ponerlas; icono, tamaño y letrero personalizables. El máster decide qué lugares conocen los jugadores y tiene anotaciones que solo ve él.</li>
      <li><b>Mapas para el combate.</b> Un lugar puede llevar cuadrícula y abrirse como mapa táctico.</li>
      <li><b>Ficha del grupo.</b> Cada grupo tiene su nota con ubicación, estado, transporte e inventario común.</li>
      <li><b>Libros en el inventario.</b> Objetos en los que se escribe (con una pluma) y que se consultan desde la ficha.</li>
      <li><b>Fragmentos reservados del resumen.</b> El máster puede dejar partes del resumen de la sesión solo para algunos jugadores.</li>
      <li><b>Iconos redibujados</b> en toda la app.</li>
    </ul></li>
    <li><h3>v1.162 <span>19 dic 2026</span></h3><ul>
      <li><b>v1.162.0 · Persecuciones, mapa propio y huida en el combate.</b> Una persecución es ahora un tipo de mapa táctico con su pista y sus tiradas en la bandeja; cada mapa tiene su imagen, su cuadrícula y fichas arrastrables; las criaturas pueden huir o pasar por una salida a otro mapa.</li>
      <li><b>Sesión en pausa, reloj hacia atrás y calendario propio.</b> Pausa y reanuda la sesión; retrocede el reloj; elige Harptos, Gregoriano o un calendario tuyo.</li>
      <li><b>Marcapáginas en el compendio.</b> Marca conjuros, criaturas, reglas… con la cinta ☆ y filtra «Solo marcados»; te siguen entre dispositivos.</li>
      <li><b>Ctrl+K encuentra las criaturas del combate</b> y «Añadir conjuro» respeta el nivel que el personaje puede lanzar.</li>
      <li><b>Arreglos:</b> el resumen al terminar un combate, «Mostrar en la mesa» y «Terminar turno» de la persecución.</li>
    </ul></li>
    <li><h3>v1.161 <span>19 dic 2026</span></h3><ul>
      <li><b>v1.161.0 · La app pesa un 25 % menos.</b> La web y los instaladores de escritorio llevan el código minificado: se descarga y arranca antes (−29 % comprimido).</li>
      <li><b>«Ver como…» en la cabecera.</b> Un selector para ver la mesa como uno de tus jugadores, con «Volver a mi cuenta de DM».</li>
      <li><b>«Unir personaje» es una ventana.</b> Ya no es una vista aparte: se abre encima de donde estás.</li>
    </ul></li>
    <li><h3>v1.160 <span>18 dic 2026</span></h3><ul>
      <li><b>v1.160.0 · Un solo libro «Mesa del máster».</b> Cuenta y preferencias, Campañas, Historial de tiradas y Novedades son páginas del libro («Mi mesa» para el jugador), igual que, solo para el máster, Pantalla del máster, Cambios de jugadores, Módulos y Revisión. Índice por grupos: Sesión, Revisar, Registro y Cuenta y ajustes.</li>
      <li><b>Preferencias en la página Cuenta.</b> Todas desplegadas: distancias, vista del combate, peso, actualizaciones, modo seguro, bandeja de dados y bloqueo con PIN.</li>
      <li><b>Cabecera.</b> El acceso a la cuenta, la pastilla del combate en curso y los avisos de revisión y de cambios de jugadores se ven desde cualquier libro.</li>
      <li><b>Quitado el diseño antiguo.</b> Sin barra de secciones, portada de bloques, Utilidades ni ventanas de Cuenta, Historial, Preferencias y Campañas; las rutas viejas llevan a las páginas nuevas.</li>
    </ul></li>
    <li><h3>v1.159 <span>18 dic 2026</span></h3><ul>
      <li><b>v1.159.0 · Planificador de la sesión.</b> «Planificación» se divide en Guion, Escenas, Implicados y Pendientes. Las escenas se reordenan arrastrando el asa ⠿ o con Alt + flechas (Inicio y Fin también), y cada una lleva su propio identificador. Arreglado el desplegable «Añadir encuentro…» de la sesión, que no hacía nada.</li></ul></li>
    <li><h3>v1.158 <span>18 dic 2026</span></h3><ul>
      <li><b>v1.158.1 · Fuera el selector de campañas antiguo.</b> Desaparece el desplegable de campañas que seguía saliendo arriba a la derecha. La campaña se cambia desde el índice del libro, el botón de Campaña o «Campañas» en la portada.</li>
      <li><b>v1.158.0 · Barra de dados nueva y primera carga completa.</b> La barra baja deja solo el d20 y una flecha que despliega el resto hacia arriba, con el número de dados, desventaja · normal · ventaja y, para el máster, el botón de tiradas privadas o públicas. Tras iniciar sesión, la pantalla de carga espera a que esté todo cargado, y el teclado del móvil ya no tapa el acceso. Preferencias muestra el tiempo del último arranque.</li>
    </ul></li>
    <li><h3>v1.157 <span>17 dic 2026</span></h3><ul>
      <li><b>v1.157.1 · Compilación de Mac.</b> Arreglo de una prueba de la app de escritorio que fallaba solo en macOS y dejaba sin instalador de Mac las versiones desde la 1.155. Sin cambios en el programa.</li>
      <li><b>v1.157.0 · El teclado ya no tapa el acceso.</b> En el móvil, al tocar el correo o la contraseña de la pantalla de entrada, el libro se ajusta a lo que queda a la vista sobre el teclado y se desplaza hasta el campo y la llave. Además, la barra baja de la app de escritorio (la placa abajo, ocultable y con accesos rápidos), los avisos de confirmación del reloj y del tablero con el diálogo de la casa, y la primera sincronización de la sesión, que ya no avisa en falso de «has guardado sobre un cambio de otro dispositivo».</li>
    </ul></li>
    <li><h3>v1.156 <span>17 dic 2026</span></h3><ul>
      <li><b>v1.156.0 · Grafo de relaciones.</b> Un grafo con las notas, los personajes y el compendio que se relacionan, con filtros, búsqueda y ficha lateral. Los PNJ, lugares, misiones y demás notas llevan propiedades de relación («miembro de», «enemigo de»…) que se leen al revés desde el otro lado; los muertos salen atenuados y el anillo marca la actitud. El panel «Relacionadas» propone los nombres propios que aún no son nota, y al renombrar una nota se actualizan sus enlaces.</li>
    </ul></li>
    <li><h3>v1.155 <span>17 dic 2026</span></h3><ul>
      <li><b>v1.155.0 · Tablero del máster y menús de la app.</b> En la app de escritorio, una pizarra a la derecha del libro para dejar a mano fichas, listas y notas enlazadas; siempre a la vista, con su sitio reservado. Menú de Esc con zoom y pantalla completa, clic derecho propio en criaturas, personajes, conjuros y notas, y un fondo animado que ya no gasta procesador. La web queda como versión de consulta y preparación.</li>
    </ul></li>
    <li><h3>v1.154 <span>16 dic 2026</span></h3><ul>
      <li><b>v1.154.0 · La cuenta como única fuente.</b> La web y el escritorio trabajan siempre contra tu cuenta, sin copia local. Arranque sin doble carga, cambios que llegan a tus otros dispositivos al momento, aviso «No guardado» si no hay red y, ante una edición en dos sitios, se queda la última. El historial de tiradas va a la cuenta: el máster elige si cada tirada es pública (la ven sus jugadores) o privada.</li>
    </ul></li>
    <li><h3>v1.153 <span>13 dic 2026</span></h3><ul>
      <li><b>v1.153.0 · Pantalla completa y bloqueo con la carta viva.</b> La app de escritorio arranca a pantalla completa y sin barra de título (F11 entra y sale, Ctrl+Q cierra). El bloqueo de pantalla deja ver el mapa animado y también funciona en el navegador.</li>
    </ul></li>
    <li><h3>v1.152 <span>13 dic 2026</span></h3><ul>
      <li><b>v1.152.0 · Tira de turnos como rueda.</b> En el combate, quien tiene el turno está siempre en el centro del libro, resaltado y algo más grande, y las demás criaturas giran a su alrededor, más tenues cuanto más lejos del turno.</li>
    </ul></li>
    <li><h3>v1.151 <span>13 dic 2026</span></h3><ul>
      <li><b>v1.151.0 · Combate más despejado.</b> La banda de «Turnos» ya no lleva las píldoras de Enemigos, Jugadores y Aliados: los círculos de iniciativa son más grandes y ocupan todo el lado derecho.</li>
    </ul></li>
    <li><h3>v1.150 <span>13 dic 2026</span></h3><ul>
      <li><b>v1.150.0 · Bloqueo con el mapa vivo.</b> Al bloquear la pantalla, la aplicación se oculta y queda la carta de cartógrafo del fondo, con su ruta, su rosa y sus marcas en movimiento (si «Efectos» está encendido), y la placa del PIN encima.</li>
    </ul></li>
    <li><h3>v1.149 <span>13 dic 2026</span></h3><ul>
      <li><b>v1.149.0 · Retomar combates sin terminar.</b> Un combate empezado se guarda solo dentro de un encuentro y se puede retomar desde cualquier dispositivo: el que empiezas en el Mac lo retomas en la web. Al entrar en el mapa táctico vacío tienes «Crear encuentro», «Cargar encuentro» y «Retomar». En Campaña → Encuentros, los grupos «De la campaña» e «Individuales» (los de la campaña local), con la marca «en curso · ronda N».</li>
    </ul></li>
    <li><h3>v1.148 <span>13 dic 2026</span></h3><ul>
      <li><b>v1.148.0 · Quitar varias criaturas y combate compacto.</b> Un botón de papelera en la lista del combate permite marcar varias criaturas (todas, ninguna, caídas o por bando) y quitarlas de una vez, con un solo Deshacer. En portátiles pequeños el combate usa letras más pequeñas y filas más bajas: caben el doble de criaturas a la vista.</li>
    </ul></li>
    <li><h3>v1.147 <span>12 dic 2026</span></h3><ul>
      <li><b>v1.147.2 · Una sola carga al refrescar.</b> Con la sesión guardada, la segunda carga ya no vuelve a pedir los datos a la red: el dado gira sin cortes y la carta aparece desde el primer momento.</li>
      <li><b>v1.147.1 · Una sola carga al entrar.</b> En la web, el libro de acceso espera con «Cargando tus datos…» a que bajen los datos de la cuenta y la app se muestra una sola vez, ya con datos, sin la segunda carga con la app vacía.</li>
      <li><b>Una placa de latón en lugar de la cabecera.</b> En escritorio, «Inicio», el buscador y «Entrar» van en una placa sobre el borde superior del libro. En el catálogo el buscador filtra los libros; en los demás abre la paleta (Ctrl K).</li>
      <li><b>Borrar una campaña.</b> Nueva opción en Opciones del libro de campaña, solo para el máster, con confirmación y copia previa opcional. Los personajes se conservan y pasan a «Mis personajes», sin campaña.</li>
      <li><b>Todos los libros, iguales de tamaño y de acabado.</b> Ocupan el alto de la ventana, con las dos páginas del mismo ancho, el canal dorado central y el marco del catálogo. Si una página no cabe, una flecha avisa y avanza al pulsarla.</li>
      <li><b>Crear personaje, como libro.</b> El método, el paso a paso, el constructor rápido y los prefabricados van en un libro de dos páginas con cintas.</li>
      <li><b>Historial y pantalla completa, abajo a la derecha.</b> El aviso de descarga de la app de escritorio pasa a las Preferencias, y las pestañas de mapas del combate a cintas laterales.</li>
    </ul></li>
    <li><h3>v1.146 <span>11 dic 2026</span></h3><ul>
      <li><b>Dos roles: máster y jugador.</b> El máster crea cuentas de jugador y puede crear personajes y asignárselos; el jugador crea los suyos. El jugador ve sus personajes, sus campañas con su Crónica, el Compendio, unas preferencias básicas y el buscador.</li>
      <li><b>Módulos de la casa.</b> Lo que activa el máster (por ejemplo su Manual del Jugador) les llega a todos sus jugadores sin que añadan nada. Las criaturas se ven, pero sus estadísticas salen como «Contenido censurado».</li>
      <li><b>Personajes sin copia y one-shots.</b> Un personaje se une a una sola campaña o one-shot sin duplicarse, con el mismo progreso. Un one-shot es una campaña de una sola sesión que se cierra y se reabre; al cerrarla, los jugadores quedan en solo lectura.</li>
      <li><b>La Crónica, para quien juega.</b> El jugador solo ve la campaña si tiene un personaje unido; de sus compañeros ve nombre, retrato, clase y PG.</li>
      <li><b>El libro, como menú.</b> La portada va sin cabecera y el resto de pantallas tiene una barra de una fila con «Inicio». Grupo, Buscar, Ctrl K, el historial de tiradas, Efectos y la pantalla completa están ahora en el catálogo.</li>
    </ul></li>
    <li><h3>v1.145 <span>11 dic 2026</span></h3><ul>
      <li><b>Pantalla completa en móvil y tablet.</b> Nuevo botón en la barra de secciones, junto a «Entrar», para ver la app como una aplicación. Solo aparece con pantalla táctil y fuera de la app instalada; en el iPhone, donde Safari no permite la pantalla completa, explica cómo añadirla a la pantalla de inicio.</li>
    </ul></li>
    <li><h3>v1.144 <span>11 dic 2026</span></h3><ul>
      <li><b>El combate, un libro.</b> La pantalla de combate es ahora un libro de dos páginas (desde 681 px): el orden de iniciativa a la izquierda y la ficha de quien tiene el turno a la derecha, con el registro y las opciones en páginas finales. Se accede desde «Mapa táctico», en la Mesa del máster.</li>
      <li><b>Varios combates a la vez.</b> Cada mapa táctico es una cinta del libro con su propio combate; las criaturas que se pasan de uno a otro llevan la marca «De: mapa». Cada mapa puede seguir o fijar una ventana de la mesa de jugadores.</li>
      <li><b>Mandos al pie del libro.</b> «Empezar», «Siguiente», «Anterior», «Terminar» y deshacer están abajo; la ronda y el turno van en la cabecera de «Turnos», con círculos centrados, carrusel y el turno actual en grande. La barra superior es siempre una sola fila.</li>
      <li><b>Todas las tiradas por la bandeja.</b> La iniciativa de varias criaturas, los PG, las recargas, el dado de golpe, el 4d6 del creador y el clima se tiran de golpe en la bandeja, con un dado por criatura (sin sumar). «Tirar iniciativa PNJ» solo tira a quien aún no la tiene.</li>
      <li><b>Salvaciones contra muerte.</b> Se pueden tirar pulsando el rótulo (dado negro) o marcar a mano; con tres fallos, jugadores y aliados quedan «Muertos» y se saltan sus turnos. Los estados salen plegados.</li>
      <li><b>Encuentros y La Crónica.</b> «Cargar encuentro» en cada combate nuevo, nombres repetidos numerados y sin datos de ejemplo. Al terminar, el combate queda guardado en La Crónica como entrada oculta, solo para el máster, con su registro resumido.</li>
      <li><b>Persecuciones (reglas).</b> Base de las persecuciones del DMG 2024 (captura a 1 casilla, modo manual completo); su pantalla llegará en una próxima versión.</li></ul></li>
    <li><h3>v1.143 <span>10 dic 2026</span></h3><ul>
      <li><b>«Mostrar en La Crónica» en fichas compartidas.</b> La casilla y el bloque «Lo que ven los jugadores» se ven también en fichas compartidas con los jugadores (PNJ, lugares, tiendas, misiones), con un botón «Pasar a «Solo yo»». La ficha se repinta al cambiar «Quién puede verlo», así la casilla aparece sin cerrar y reabrir la ficha.</li></ul></li>
    <li><h3>v1.142 <span>10 dic 2026</span></h3><ul>
      <li><b>PNJ en La Crónica.</b> Cada PNJ puede mostrarse en La Crónica con su foto, nombre, estado actual (Vivo, Herido, Cautivo, Desaparecido, Muerto), si acompaña al grupo y el texto «Lo que ven los jugadores». Se activa con la casilla «Mostrar en La Crónica»; el resto de la ficha sigue siendo solo del máster.</li>
      <li><b>Markdown en lo público.</b> El bloque «Lo que ven los jugadores» de lugares, tiendas, misiones y puzzles admite Markdown (la descripción pública de las misiones también se pinta así en La Crónica).</li>
      <li><b>Atajos del combate.</b> Los atajos de turno (→, Espacio, n, ←, p) solo actúan en la pantalla de combate; ya no arrancan un combate en silencio ni abren «¿Entran también en el combate?» desde otras pantallas.</li></ul></li>
    <li><h3>v1.141 <span>10 dic 2026</span></h3><ul>
      <li><b>Portada cerrada de La Crónica.</b> El libro se ve primero cerrado, con tapa de cuero negro y plata, título, campaña, progreso de lectura y «N nuevos». Se abre con «Empezar a leer» o «Continuar donde lo dejé» y gira por el lomo (sin animación con «menos movimiento»). Las rutas a una cinta o capítulo y el enlace del diario lo abren directamente.</li>
      <li><b>Importar sesión.</b> Avisa si la fecha del mundo trae una fiesta que no existe o el Escudo-encuentro en un año no bisiesto (la sesión se importa sin esa fecha). El aviso de novedades de la portada ya no recalcula todo el libro al pintar la estantería.</li></ul></li>
    <li><h3>v1.140 <span>10 dic 2026</span></h3><ul>
      <li><b>La Crónica.</b> Un libro para los jugadores con un capítulo por sesión jugada (lo que el máster publica de cada una) y cintas de PNJ, Misiones, Próximas, Eventos y Línea del tiempo. El marcapáginas se guarda en la cuenta y te sigue en cualquier dispositivo.</li>
      <li><b>Eventos del máster.</b> En Preparar › Eventos, hitos de la campaña con su fecha del calendario del juego, para publicar o anunciar. Un límite anti-spoiler hace que el jugador no vea nada posterior a lo jugado.</li>
      <li><b>Fecha del mundo de la sesión.</b> Se apunta sola desde el reloj al empezar y al terminar, y se puede cambiar. Desde una escena, «Marcar como evento».</li>
      <li><b>Con el diario.</b> «Copiar a mi diario» en cada capítulo y «Leer en la Crónica» en el diario. El jugador la abre desde Campaña › Jugar y la portada le avisa de los capítulos sin leer.</li>
      <li><b>Importar sesión.</b> El formato acepta la fecha del mundo (<code>fechaMundo</code> y <code>fechaMundoFin</code>).</li></ul></li>
    <li><h3>v1.139 <span>9 dic 2026</span></h3><ul>
      <li><b>Bandeja de dados 3D.</b> Cada tirada de la hoja, las fichas y los d20/d100 rápidos se lanza en una bandeja en el centro de la pantalla con dados 3D y, al parar, el total sale en grande con su desglose («Natural 20», «Pifia», «− 4 cansancio»). Se apaga en Preferencias.</li>
      <li><b>Historial de tiradas.</b> Un botón flotante «Historial» (abajo a la izquierda, en todas las páginas) abre las tiradas de la campaña agrupadas por día, con quién tiró, el desglose y el total. Se filtra por personaje y tipo y se guarda solo en este dispositivo.</li>
      <li><b>Cansancio en la ficha.</b> Cada nivel resta 2 a toda tirada de d20 y 1,5 m a la velocidad, y el resultado lo muestra.</li>
      <li><b>Ventaja y desventaja en la hoja.</b> Selector «Desv. / Normal / Vent.» junto a los puntos de vida. Con la Furia, las pruebas y salvaciones de Fuerza van con ventaja solas, y su +2 de daño sale aparte con su origen.</li>
      <li><b>Importar una sesión desde un archivo .json.</b> En «+ Nueva sesión» se importa una sesión completa (escenas, PNJ, lugares, misiones, encuentros…) con una plantilla de ejemplo; solo añade, no pisa nada. También se puede pegar el resumen y copiar un prompt ya montado para Claude.</li>
      <li><b>Abrir la app con un clic.</b> <code>iniciar-app.bat</code> sirve la app en <code>localhost</code>, necesario para los dados 3D.</li>
      <li><b>Código separado en archivos.</b> Sin cambios visibles: la app ya no se puede abrir como archivo suelto, se usa la web, la app de escritorio o <code>iniciar-app.bat</code>.</li>
      <li><b>Corregido.</b> «Como jugador» se recuerda solo en su campaña, y el cansancio se aplica también en los ataques manuales y en la salvación contra muerte.</li></ul></li>
    <li><h3>v1.138 <span>6 dic 2026</span></h3><ul>
      <li><b>Diario del personaje como libro.</b> El diario es un libro burdeos con entradas por bloques, plantillas, marcas de colores como cintas en el lomo (hasta 12), entrada de sesión en dos páginas y resumen de sesión automático. Dos dispositivos que escriben a la vez no pierden nada, y las compras buscan el artículo en el compendio.</li>
      <li><b>Acceso como libro con llave.</b> La pantalla de entrada es un libro cerrado que se abre girando la llave.</li>
      <li><b>Personajes y Tablas como libros.</b> La lista de personajes es un libro con «El grupo» y su panel; las Tablas aleatorias viven en el Compendio.</li>
      <li><b>Borradores.</b> «Nuevo» no crea ni sube nada hasta que se escribe algo.</li></ul></li>
    <li><h3>v1.137 <span>6 dic 2026</span></h3><ul>
      <li><b>Portada «El catálogo».</b> La portada es un libro de cuero con cintas (Campañas, Personajes, Compendio y Mesa del máster), un índice con los títulos completos, búsqueda (tecla «/») y orden A–Z. En pantallas estrechas se pasa del índice al libro y vuelta.</li>
      <li><b>Libros.</b> Todos los libros comparten la misma cubierta y, al pasar de uno a otro, el primero se cierra y el siguiente se abre.</li>
      <li><b>Mesa del máster.</b> Combate y Pantalla del máster (la ventana de mesa) por separado. Dados rápidos en 3D sobre una bandeja: de 1d2 a 1d100, varios dados a la vez y modificador.</li>
      <li><b>Cambios de jugadores.</b> Página nueva con lo que han cambiado los jugadores en sus fichas, el antes → después de cada cambio y aceptar o rechazar por cambio o por personaje.</li>
      <li><b>Barra y portada.</b> La barra superior ocupa una sola fila a todo el ancho. La sesión en curso se ve en la nota «Hoy» de la portada, sin franja arriba.</li>
      <li><b>Corregido.</b> Al borrar la campaña local ya no aparece una campaña «Mi campaña» fantasma.</li></ul></li>
    <li><h3>v1.136 <span>5 dic 2026</span></h3><ul>
      <li><b>Libro de campaña.</b> La campaña es ahora un libro verde con cintas Resumen, Jugar, Preparar, Grupo y Opciones (Opciones solo para el máster). Grupo y Encuentros van dentro del mismo libro.</li>
      <li><b>Resumen y Opciones.</b> El Resumen muestra la fecha y la hora del mundo con un anillo de 24 h, estadísticas de sesiones y recuentos de preparación (el jugador solo ve lo publicado). En Opciones están la sesión en curso, los descansos y el reloj.</li>
      <li><b>Sesiones.</b> Lista con cabecera, resumen y estados, y vista previa de «Lo que ven los jugadores». «+ Nueva sesión» pide la fecha: tocar un día ya no crea sesiones y el calendario del libro se retira.</li>
      <li><b>Franjas.</b> La franja de la sesión desaparece con la sesión parada y pasa a Opciones; la del reloj solo se ve en Resumen y Opciones. Las cintas del libro ya no se montan entre sí y el libro no salta al cambiar de página.</li>
      <li><b>Libros del compendio.</b> Reglas, Objetos, Clases, Subclases, Rasgos, Especies, Trasfondos, Dotes y Tablas se muestran como libros con estilo propio, cintas A–Z, índice con filtros y paginador.</li>
      <li><b>Ficha a pantalla completa.</b> Botón «Pantalla completa» en Personajes, pensado para el iPad.</li></ul></li>
    <li><h3>v1.135 <span>4 dic 2026</span></h3><ul>
      <li><b>Nueva portada.</b> Una estantería de libros de cuero sobre la mesa de madera; los libros aparecen según hay contenido y se abren con una animación. El máster tiene su balda «Mesa del máster» con Jugar en mesa, dados rápidos, Módulos, Revisión, Preferencias, Cuenta y Novedades. En pantallas estrechas, los libros se apilan en torre.</li>
      <li><b>Un solo estilo.</b> Madera, cuero y papel en toda la app, con un único tema oscuro (al imprimir sigue saliendo en claro). El Grimorio, la Mesa arcana y los anillos de combate quedan siempre activos.</li>
      <li><b>Campañas y personajes.</b> Ya no se crea «Mi campaña» por defecto: la balda de campañas ofrece «Crear campaña». Si no tienes personajes, al entrar se abre directamente «Nuevo personaje».</li>
      <li><b>Preferencias.</b> Más ancha y en dos columnas, con Modo seguro, Bloquear y Novedades; las copias de seguridad pasan a Mi cuenta y desaparece el menú «Más».</li>
      <li><b>Móvil y lectura.</b> Barra superior solo con iconos y punto rojo en Campaña si hay un combate en curso. Mejor contraste, bordes de controles legibles y foco de latón.</li></ul></li>
    <li><h3>v1.134 <span>3 dic 2026</span></h3><ul>
      <li><b>Ficha como libro.</b> La hoja del personaje se muestra como un libro de dos páginas con cintas de pestañas, paleta de comandos y anillos de recurso, con interruptor de estilo.</li>
      <li><b>Inconsciente a 0 PG.</b> La hoja se sustituye por una página completa con las salvaciones contra muerte y los controles de PG. Desaparece al curarse o estabilizarse; si el personaje muere, el aviso pasa a la columna izquierda.</li>
      <li><b>Columna izquierda.</b> Recursos y huecos de conjuro alineados a la derecha, sello de «De campaña», retrato más grande, nombre de solo lectura (se edita en Notas › Identidad) y Descanso bajo Cansancio.</li>
      <li><b>Rasgos e inventario.</b> Los rasgos no llevan círculos de uso en pantalla (siguen en el PDF) y el inventario ocupa dos líneas por objeto, con más objetos por página.</li></ul></li>
    <li><h3>v1.133 <span>2 dic 2026</span></h3><ul>
      <li><b>Hoja del personaje en móvil.</b> Los PG, con Daño, Curar y Temporales, salen en la primera pantalla y su barra queda fija bajo la cabecera en Combate. Las casillas de espacios y salvaciones se pulsan mejor, los espacios se agrupan por nivel y las características ocupan menos.</li>
      <li><b>Hoja en escritorio.</b> La columna izquierda queda bajo la cabecera con el retrato pequeño; Statblock, Exportar e Imprimir pasan al menú «Hoja».</li>
      <li><b>Notas.</b> Notas y Diario a la vista; retrato, identidad, experiencia y personalidad plegados. Estados y resistencias se añaden desde un único «+ Añadir…».</li>
      <li><b>Configuración DM.</b> Ha caído, Retirar, la copia de origen y el jugador asignado salen de la hoja y viven aquí. Quitar un rasgo pide confirmación.</li></ul></li>
    <li><h3>v1.132 <span>1 dic 2026</span></h3><ul>
      <li><b>Subir de nivel, completo.</b> Ahora también pide idiomas (Explorador), herramientas (Maestro del combate), la maestría con armas que da la tabla y las competencias fijas de cada nivel. Las invocaciones del brujo que exigen un truco solo se ofrecen si lo tienes.</li>
      <li><b>Dotes al subir.</b> Solo se ofrecen las que cumples (requisitos leídos de su texto) y se aplican sus efectos: característica que sube, competencias, conjuros, pericias y maestrías.</li>
      <li><b>Dotes con efecto en la hoja.</b> Duro suma 2 PG por nivel, Veloz 3 m de velocidad y Alerta la competencia a la iniciativa, en la hoja, el combate, la hoja impresa y el creador.</li>
      <li><b>Especie.</b> El recurso del linaje se enlaza a su rasgo y lo que borras a mano no reaparece al subir. El Alto elfo puede cambiar su truco tras un descanso largo.</li>
      <li><b>Diario del personaje:</b> borrar una página con texto pide confirmación. <b>Maestrías:</b> el botón para dejarlo como está se llama «No cambiar nada y cerrar el aviso».</li></ul></li>
    <li><h3>v1.131 <span>30 nov 2026</span></h3><ul>
      <li><b>Subir de nivel guiado.</b> El diálogo detecta lo que da cada nivel de clase, subclase y especie; los PG se eligen entre tirada y valor fijo, y lo que se decide al subir es obligatorio antes de confirmar.</li>
      <li><b>Tres métodos para crear personaje.</b> Paso a paso, constructor rápido y prefabricados (12 fichas de nivel 1 con «Ver ficha»).</li>
      <li><b>Monturas</b> en la hoja, con capacidad, imagen e inventario propio con paso de objetos.</li>
      <li><b>Diario del personaje</b> como objeto del inventario y objetos propios con ataque, usos y contenedores.</li>
      <li><b>Campaña vista por el jugador</b> (Jugar y Grupo) y panel de descanso con crafteo.</li>
      <li><b>Notas del máster por personaje</b> en la sesión, solo para el máster.</li>
      <li><b>Hoja impresa con el diseño oficial de 2024.</b> Los rasgos de clase van por nombre y por nivel, y su texto completo en las páginas finales.</li></ul></li>
    <li><h3>v1.130 <span>27 nov 2026</span></h3><ul>
      <li><b>Salvaciones contra muerte.</b> A 0 PG se cae inconsciente: botón para tirar la salvación (éxitos y fallos, 1 y 20 naturales, crítico y muerte instantánea) con la regla desplegable.</li>
      <li><b>Personaje muerto.</b> Con tres fallos o cansancio 6 la ficha se bloquea; el máster anota la causa y puede devolverlo a la vida. El historial de muertes se conserva.</li>
      <li><b>Estados que te afectan.</b> El cansancio con sus penalizadores por nivel y cada estado marcado con lo que provoca.</li>
      <li><b>Creador por bloques.</b> Se pliegan al completarse, el pie dice qué falta, el equipo inicial se elige (A, B o C) y cada clase indica su manual de origen.</li>
      <li><b>Tarjetas de personaje</b> con token o icono de clase, barra de PG y color de clase.</li></ul></li>
    <li><h3>v1.129 <span>27 nov 2026</span></h3><ul>
      <li><b>Conjuros por niveles.</b> La lista de la ficha se agrupa en Trucos, Nivel I… sin elegir el nivel (lo da el compendio), con cabecera de columnas y fichas emergentes del compendio sobre el conjuro, Concentración y Ritual.</li>
      <li><b>Siempre preparados.</b> Los conjuros que da la especie, un rasgo o una dote no cuentan para los que eliges y dicen de dónde vienen. Bardo, hechicero y brujo cambian los preparados solo al subir de nivel.</li>
      <li><b>Automáticos mágicos.</b> En Combate, aparte de los físicos: trucos y conjuros preparados que hacen daño, con su tirada.</li>
      <li><b>Herramientas e instrumentos.</b> El creador pide elegir los que dan la clase y el trasfondo, con el listado y el cupo.</li>
      <li><b>PG temporales.</b> Botón «Temporales» junto a Daño y Curar: no se acumulan (vale el mayor) y se pueden quitar.</li>
      <li><b>Hoja.</b> Aptitud mágica como resumen (aptitud, CD y ataque), subespecie en la cabecera, papel que sigue el tema claro u oscuro y más aire entre secciones.</li></ul></li>
    <li><h3>v1.128 <span>26 nov 2026</span></h3><ul>
      <li><b>Armas, en el Compendio.</b> Sección nueva (Compendio › Armas) para cotejar con el manual las armas de los módulos activos: categoría (cuerpo a cuerpo o a distancia, sencillas o marciales), daño, propiedades con su alcance, maestría, peso y precio, ya rellenados desde el compendio. Marca cada arma como revisada, filtra por lo que falta o copia la tabla.</li>
    </ul></li>
    <li><h3>v1.127 <span>26 nov 2026</span></h3><ul>
      <li><b>Ficha del jugador rediseñada.</b> Resumen fijo con retrato (uno por estado, como la furia), vida, recursos y descansos; pestañas Combate, Rasgos, Conjuros, Inventario y Notas sobre la pantalla de cuero. CA y velocidad se calculan solos desde la clase y el equipo.</li>
      <li><b>Inventario con peso.</b> Mochila aparte de lo equipado, carga contra el límite, sintonía máxima de 3 y total de la bolsa. Los pesos salen del compendio.</li>
      <li><b>Rasgos por nivel.</b> Al crear, subir de nivel o elegir subclase se añaden los rasgos que tocan; las fichas anteriores los reciben solas. Especie, trasfondo y subclase quedan fijas una vez elegidas.</li>
      <li><b>Configuración DM.</b> Pestaña solo para el máster con el alta de recursos, rasgos y conjuros propios y el registro de cambios.</li></ul></li>
    <li><h3>v1.126 <span>26 nov 2026</span></h3><ul>
      <li><b>Módulos iguales en la web y en la app.</b> Se guardan en tu cuenta: lo que subes, cambias o quitas en un sitio aparece tal cual en el otro, con sus ilustraciones. Cada dispositivo vigila la cuenta y baja los cambios solo.</li></ul></li>
    <li><h3>v1.125 <span>26 nov 2026</span></h3><ul>
      <li><b>Asistente de personaje con tus módulos.</b> Especies, trasfondos y clases salen de los módulos activos, no solo de uno.</li>
      <li><b>Revisor de JSON.</b> Cada ficha tiene su cuadro de página editable y puedes ver todos los elementos, no solo los pendientes.</li>
      <li><b>Zona de la verdad.</b> Su descripción ya no arrastra un glosario entero.</li></ul></li>
    <li><h3>v1.124 <span>25 nov 2026</span></h3><ul>
      <li><b>La clase lo calcula casi todo.</b> Recursos (furia, inspiración, forma salvaje…), efectos de los rasgos con sus botones y subclases salen de los datos del compendio, para las 12 clases.</li>
      <li><b>Statblock de personaje.</b> Se genera desde la clase y el equipo equipado: CA, ataques, acciones, acciones adicionales, reacciones y conjuros, con el formato de una criatura.</li>
      <li><b>PNJ con clase de referencia.</b> Un PNJ puede llevar clase, nivel y equipo en vez de un statblock escrito a mano, y entra al combate con sus cifras.</li>
      <li><b>Tablas de clase.</b> Progresión revisada y estructurada para los 20 niveles.</li></ul></li>
    <li><h3>v1.123 <span>25 nov 2026</span></h3><ul>
      <li><b>Ficha al pasar el ratón.</b> Cualquier elemento del compendio enseña un resumen flotante al señalarlo; los listados ya no se despliegan y abren su página.</li></ul></li>
    <li><h3>v1.122 <span>25 nov 2026</span></h3><ul>
      <li><b>Clases en recuadros.</b> El compendio de clases es una cuadrícula con un recuadro por clase.</li>
      <li><b>Tablas de clase limpias.</b> Las tablas de conjuros se rehacen desde la lista de conjuros; las fichas tocadas llevan el aviso «Revisar».</li></ul></li>
    <li><h3>v1.121 <span>25 nov 2026</span></h3><ul>
      <li><b>Móvil revisado.</b> Nada se sale de la pantalla, el compendio se lee en fichas y todos los botones se pulsan bien con el dedo.</li>
      <li><b>Portada con movimiento y primeros pasos.</b> Las notas caen sobre el cuero, los títulos van a mano y una campaña vacía te propone por dónde empezar.</li></ul></li>
    <li><h3>v1.120 <span>25 nov 2026</span></h3><ul>
      <li><b>Portada «pantalla del máster».</b> Cuero con costura y pliegues y cuatro notas distintas clavadas, escritas a mano, en claro y oscuro.</li>
      <li><b>El resto, más sencillo.</b> Títulos en tinta, botones limpios y campos de formulario con línea inferior que se resaltan en amarillo al escribir.</li></ul></li>
    <li><h3>v1.119 <span>25 nov 2026</span></h3><ul>
      <li><b>Un solo estilo: «Limpio».</b> Los colores y adornos de Cuaderno con una sola tipografía, escala corta y títulos rectos. Se quitan los demás estilos.</li>
      <li><b>Manda siempre la cuenta.</b> Con internet todo se guarda en Supabase; sin conexión se guarda en local y se sube en cuanto vuelve. Se acaban los conflictos de datos y sus pantallas.</li></ul></li>
    <li><h3>v1.118 <span>25 nov 2026</span></h3><ul>
      <li><b>Reloj de campaña (Harptos).</b> Fecha y hora de la partida con el calendario de los Reinos Olvidados: descansos (+1 h y +8 h), viajes, días de cada sesión, aviso del siguiente descanso largo y clima según la estación.</li>
      <li><b>Diario del personaje.</b> Capítulos de su vida, solo para su jugador y el máster; nace con el trasfondo y el lugar de origen.</li>
      <li><b>Inventario desde el compendio.</b> Objetos con sintonización, usos y munición.</li></ul></li>
    <li><h3>v1.117 <span>24 nov 2026</span></h3><ul>
      <li><b>Jugadores (1.117.2).</b> El rol de máster o jugador en cada campaña lo decide la cuenta, no lo que haya quedado en el dispositivo: un jugador ya no ve criaturas, módulos ni combate aunque entre en el mismo navegador que el máster. Y crear la cuenta de un jugador vuelve a funcionar.</li>
      <li><b>Crear cuentas de jugador (1.117.1).</b> Si el enlace de la campaña en este dispositivo estaba desfasado, ya no falla con «no es tuya»: se enlaza a tu campaña de la nube.</li>
      <li><b>Sincronización sin conflictos manuales.</b> La cuenta manda: si algo cambia en dos sitios gana lo más reciente y la otra versión queda como copia recuperable. Sin conexión se trabaja en local y al volver la red sube todo solo. Se acabó el aviso que reaparecía.</li>
      <li><b>Referencia rápida</b> vuelve a verse con ese nombre en Compendio.</li>
    </ul></li>
    <li><h3>v1.116 <span>24 nov 2026</span></h3><ul>
      <li><b>Portada en cuadrícula 2×2 (1.116.2).</b> Cuatro tarjetas grandes con «¿Qué hacemos hoy?» y la campaña activa arriba; accesos rápidos compactos al pie. Se acabó el desbordamiento en la app de escritorio.</li>
      <li><b>Campañas y conflictos en el móvil (1.116.1).</b> Botón con la campaña activa en la portada y tarjeta «Campañas» en Utilidades, con el aviso de conflictos por resolver. Sin zoom de iOS al escribir. Barras del móvil más compactas.</li>
      <li><b>Instalable como app (PWA).</b> Con icono propio, a pantalla completa sin la barra del navegador y con apertura sin conexión de lo ya visitado. En el iPhone: Compartir, «Añadir a pantalla de inicio». Siempre se pide primero a la red, así las versiones nuevas llegan solas.</li>
    </ul></li>
    <li><h3>v1.115 <span>24 nov 2026</span></h3><ul>
      <li><b>Portada en el móvil (1.115.1).</b> Las tarjetas van en una columna sin huecos y con los accesos en dos columnas, las cuatro pestañas se reparten el ancho y la franja «Sin sesión activa» ya no ocupa una fila en la portada.</li>
      <li><b>Navegación en cuatro bloques.</b> Campaña, Personajes, Compendio y Utilidades, en la barra y en la portada. El combate y la ventana de mesa están dentro de Campaña; las tablas, los módulos y la revisión, en Utilidades (que también reúne preferencias, audio y cuenta). Cada tarjeta de la portada lleva accesos de un toque; con un combate en curso, una pastilla «Combate · R3 · turno» en la barra vuelve a él (atajos: C para el combate y 1 a 4 para los bloques). La cabecera del combate ocupa una sola fila las pestañas de Campaña pasan a tres segmentos (Jugar, Preparar y Grupo) y Utilidades usa un solo patrón de tarjetas.</li>
    </ul></li>
    <li><h3>v1.114 <span>24 nov 2026</span></h3><ul>
      <li><b>Mapas de combate en los Lugares.</b> En un lugar con mapa aparece la casilla «Apto como mapa de combate»: marcado, el mapa se ofrece en la lista de imágenes del estudio de la mesa para usarlo como fondo (o ficha) de la pantalla. El mapa del lugar se guarda ahora también en WebP y hasta 2048 px.</li>
    </ul></li>
    <li><h3>v1.113 <span>24 nov 2026</span></h3><ul>
      <li><b>Imágenes mejor comprimidas.</b> Al subir una imagen se guarda en WebP (≈30 % más pequeño que JPEG con la misma calidad) y hasta 2048 px en los mapas y handouts, en vez de 1600 px en JPEG. Si aún no cabe, baja la calidad hasta un mínimo y después reduce las dimensiones, no al revés. Conserva la transparencia. Se guarda igual que antes, así que vale en la web y en la app; un navegador sin WebP usa JPEG.</li>
    </ul></li>
    <li><h3>v1.112 <span>24 nov 2026</span></h3><ul>
      <li><b>Mesa: quitar ventanas.</b> Al estar en la ventana 2 o superior aparece «✕ Quitar ventana N»: pide confirmación, cierra la ventana, olvida su escena y vuelve a la 1 (la 1 no se puede quitar). El número queda libre para la próxima que añada.</li>
    </ul></li>
    <li><h3>v1.111 <span>24 nov 2026</span></h3><ul>
      <li><b>Capa de ambiente: mezcla.</b> Nuevo selector «Mezcla con la escena»: normal (respeta la transparencia del vídeo) o pantalla (aclara, ideal para luces, luciérnagas y rayos de sol). Comprobado en la app real que un webm VP9 con transparencia (lluvia) se reproduce en la ventana de mesa y deja ver la escena debajo.</li>
    </ul></li>
    <li><h3>v1.110 <span>24 nov 2026</span></h3><ul>
      <li><b>Creador de personajes: rasgos con elecciones.</b> Nuevo motor: los rasgos que piden decidir algo se resuelven en el propio rasgo, con marca «!» y «1 elección pendiente» hasta elegir, y bloquean «Siguiente» mientras falten. Primeros casos: <b>Druida</b> (Orden primigenia: Guardián o Naturalista) y <b>Elfo</b> (linaje élfico, aptitud mágica y Sentidos agudos). Los efectos (competencia, velocidad 10,5 m del elfo de los bosques) y los rasgos quedan en la hoja y en el desglose.</li>
    </ul></li>
    <li><h3>v1.109 <span>24 nov 2026</span></h3><ul>
      <li><b>Creador de personajes: idiomas.</b> En Origen se eligen los idiomas como dice el Manual del Jugador: común fijo y dos más de la tabla «Idiomas estándar»; el druida lleva además druídico, y el pícaro jerga de ladrones y un idioma más (estándar o inusual). Quedan en la hoja y en el resumen.</li>
    </ul></li>
    <li><h3>v1.108 <span>24 nov 2026</span></h3><ul>
      <li><b>Creador de personajes:</b> el alineamiento pasa a un paso final de <b>Detalles</b> junto con el nombre, los rasgos de personalidad, ideales, vínculos, defectos e historia (todo opcional y guardado en la hoja). El <b>Resumen</b> se muestra en bloques (características, habilidades, salvaciones, dotes, herramientas, equipo, especie, PG) y el desglose de dónde sale cada cosa queda plegado.</li>
    </ul></li>
    <li><h3>v1.107 <span>24 nov 2026</span></h3><ul>
      <li><b>Creador de personajes:</b> el reparto de los puntos del trasfondo ahora lista las características que ofrece, cada una con sus botones +2 y +1 (o «+1 a las tres»); al completar el reparto se bloquea el resto. Y hay un cuarto modo de características, la <b>tabla predefinida</b> del Manual del Jugador (conjunto estándar por clase), con «Ajustarlo a mano».</li>
    </ul></li>
    <li><h3>v1.106 <span>24 nov 2026</span></h3><ul>
      <li><b>Ambiente con imágenes y vídeos de verdad:</b> la capa de ambiente deja de dibujar lluvia, nieve o niebla con código y de generar sonidos. Ahora pone un vídeo o una imagen animada (mp4, webm, gif, webp…) en bucle y sin sonido, desde un enlace https o desde tu carpeta de ambientes, con la opacidad de la capa; y un sonido aparte (enlace, archivo o búsqueda en Freesound/Jamendo).</li>
      <li><b>Ambientes guardados:</b> cada ambiente (imagen o vídeo, sonido y volumen) se guarda con su nombre y se reutiliza en cualquier escena con «Usar». Solo se guardan enlaces y nombres de archivo.</li>
    </ul></li>
    <li><h3>v1.105 <span>24 nov 2026</span></h3><ul>
      <li><b>Claves de APIs en Tu cuenta:</b> una pestaña «Claves de APIs» guarda las de Freesound y Jamendo en un solo sitio (solo en este equipo). El buscador de sonidos de la capa de ambiente te lleva allí si falta la clave.</li>
      <li><b>Mapa sin parpadeo:</b> al mover una ficha la mesa ya no hace el fundido entre escenas, solo cambia lo que se mueve.</li>
      <li><b>Iniciativa horizontal como raíl de fichas</b> (el estilo de la Pantalla del máster): dial de ronda, fichas redondas con el color de bando y la del turno levantada. Al elegirla, la capa se coloca como franja arriba (o abajo) con la proporción correcta.</li>
    </ul></li>
    <li><h3>v1.104 <span>24 nov 2026</span></h3><ul>
      <li><b>Creador de personajes por pasos</b> (primer borrador), con los 5 pasos del Manual del Jugador: Clase → Origen (especie y trasfondo) → Características → Alineamiento → Detalles, más un Resumen final, con Siguiente y Atrás como en D&amp;D Beyond. Elige las habilidades de la clase, reparte los 3 puntos del trasfondo (+2/+1 o +1/+1/+1), asigna las características (conjunto estándar, 4d6 o compra de puntos) y al final ves de dónde sale cada cosa. La hoja nace con salvaciones, competencias, dote de origen, herramienta, velocidad y alineamiento, y el desglose queda en el registro.</li>
    </ul></li>
    <li><h3>v1.103 <span>24 nov 2026</span></h3><ul>
      <li><b>Buscar sonidos en Freesound y Jamendo</b> desde la capa de ambiente (origen «Enlace»). Hace falta tu propia clave gratuita de cada servicio: se pega una vez, se guarda solo en este equipo y la página nunca la vuelve a ver. En Freesound se puede limitar a CC0 (sin citar al autor). Cada resultado enseña autor, licencia y duración, se puede escuchar antes de elegirlo y, al usarlo, queda el crédito anotado en la capa.</li>
    </ul></li>
    <li><h3>v1.102 <span>24 nov 2026</span></h3><ul>
      <li><b>Sonido de ambiente con tu propio audio:</b> en la capa de ambiente, además del sonido generado, puedes usar un enlace https (un mp3 o una radio en directo; hay atajos a tres radios ambientales de SomaFM, que vive de donaciones y no tiene publicidad) o un archivo de tu carpeta de sonidos, que eliges una vez y se queda en tu equipo. Se repite en bucle, respeta el volumen y se silencia con el telón.</li>
    </ul></li>
    <li><h3>v1.101 <span>23 nov 2026</span></h3><ul>
      <li><b>v1.101.1:</b> la capa de ambiente enlaza a Tabletop Audio (grabaciones reales para rol) para usarlo en el navegador junto al sonido generado.</li>
      <li><b>Capa de ambiente</b> para la mesa: niebla, lluvia, nieve, tormenta (lluvia, rayos y truenos), noche (oscurece) y brasas, con intensidad regulable. Va encima de la escena y no recibe clics.</li>
      <li><b>Sonido de ambiente opcional:</b> se activa en la propia capa, con volumen y botón «Probar el sonido aquí» en la vista previa. Se genera en la ventana, sin archivos, y se silencia con el telón bajado.</li>
    </ul></li>
    <li><h3>v1.100 <span>23 nov 2026</span></h3><ul>
      <li><b>Mapa de combate:</b> nueva capa para la mesa con un color base (o un mapa de la galería) y una cuadrícula calibrada en centímetros reales: eliges lo que mide la pantalla (monitores y teles de la lista, o tu medida) y lo que mide una casilla (2,5 cm = 1 pulgada) y las casillas salen del tamaño justo. Encima van las fichas, que se arrastran en la vista previa encajando en las casillas (Mayús: libre). «Fichas del combate» pone una por criatura con su token y el color de su banda; también se pueden usar imágenes de la galería. Las fichas ocultas no llegan nunca a la ventana de los jugadores.</li>
      <li><b>Orden de iniciativa en horizontal</b> (tarjetas con token en fila) además del vertical, y con tokens de las criaturas en ambos. Solo se enseña si la escena lleva la capa; el botón «Mesa» del combate abre una escena con ella.</li>
      <li><b>Criaturas ocultas:</b> en el combate, «Ocultar a los jugadores». En la mesa sale «Enemigo oculto» (sin nombre, token ni estado) y su ficha del mapa desaparece hasta que la muestres. La mesa nunca recibe PG, CA ni debilidades.</li>
      <li><b>Proporción de la pantalla</b> por escena: 16:9, 21:9, 16:10, 4:3 o «toda la ventana», que se adapta a cualquier monitor o tele.</li>
      <li><b>Pruebas con la app real:</b> una prueba automática arranca Electron de verdad y comprueba ventanas, telón, mapa, dados 3D con su física, varias ventanas y «Cerrar mesa».</li>
    </ul></li>
    <li><h3>v1.99 <span>23 nov 2026</span></h3><ul>
      <li><b>v1.99.1 · Estudio de la mesa:</b> «Enviar a la mesa» abre siempre la ventana con el telón bajado (el texto del telón se escribe en la barra del estudio); quitados «Abrir la ventana» y el panel «Cuentas atrás y orden», y añadido «Cerrar mesa». Galería del estudio: título editable (✎), pregunta el título al subir, búsqueda por título y texto, y arte de criaturas del bestiario (si tienes la carpeta de imágenes) y de PNJ.</li>
      <li><b>Varias ventanas de mesa.</b> Abre hasta 8 ventanas (Ventana 1, 2, 3…), cada una con su propia escena: en el estudio hay una pestaña por ventana y «Enviar», «Limpiar», el telón y las tiradas de dados van a la ventana elegida. Las cuentas atrás y el orden de iniciativa se actualizan en todas. Lo que se enviaba antes desde el combate (imagen, aviso, orden) va a la ventana 1.</li>
      <li><b>Telón por ventana o en todas.</b> «Bajar el telón» actúa sobre la ventana seleccionada; «Telón en todas» baja o sube todas las abiertas. Cada ventana tiene también su botón en el panel de la mesa.</li>
    </ul></li>
    <li><h3>v1.98 <span>23 nov 2026</span></h3><ul>
      <li><b>v1.98.3 · Ventana de mesa:</b> quitadas las opciones «Mostrar el orden» y «Mostrar el orden automáticamente»: el orden sale de la capa de iniciativa de la escena y del combate activo.</li>
      <li><b>v1.98.3 · Telón:</b> «Bajar el telón» tapa la ventana de mesa con el d20 girando y un texto tuyo («Empezamos enseguida», «Ahora volvemos»…) mientras cambias cosas por debajo sin que se vea; «Subir el telón» lo retira. Está en el panel de la mesa y en el estudio.</li>
      <li><b>v1.98.3 · Dados:</b> añadido el d2 (dos caras). No hay dado de dos caras en el motor 3D: cae un d6 y cuenta 1 con 1-3 y 2 con 4-6.</li>
      <li><b>v1.98.2 · Tirar iniciativa PNJ:</b> ahora tira la iniciativa de todas las criaturas que no son personajes de jugador (también las que estén en la banda de los jugadores) y pregunta quién lleva la sorpresa: nadie, los jugadores o una o varias bandas. Quien sufre la sorpresa tira con desventaja. Al terminar, el orden se ajusta solo.</li>
      <li><b>v1.98.1 · Bandeja de dados:</b> tablero transparente (los dados caen sobre la escena), botón «Ocupar toda la ventana», los dados se retiran solos tras unos segundos (configurable) y la tirada se vacía al tirar. «Añadir a la escena» se ve ahora ordenado, con iconos.</li>
      <li><b>Mesa: tamaño proporcional.</b> Al arrastrar una esquina o escribir el ancho o el alto, la capa mantiene su proporción (Mayús para cambiarla libremente; casilla para desactivarlo).</li>
      <li><b>Mesa: la cuenta atrás se configura en su capa.</b> Nombre, minutos, iniciar, pausar y reiniciar están en la propia capa, y puedes elegir que desaparezca de la mesa al llegar a 0.</li>
      <li><b>Mesa: fondo de la escena.</b> Color liso, degradado (dos colores y ángulo) y una imagen de fondo de tu Galería.</li>
      <li><b>Mesa: «Probar».</b> La vista previa tira los dados y cuenta atrás de verdad, sin enviar nada a la mesa.</li>
    </ul></li>
    <li><h3>v1.97 <span>23 nov 2026</span></h3><ul>
      <li><b>Bandeja de dados en la mesa.</b> Nueva capa para las escenas de la ventana de mesa: un recuadro donde caen dados 3D con física real (los dados no pueden salir de él) y se enseña el resultado. Se tira desde el estudio de la mesa («Tirar en la bandeja»: 2d6+3, 1d20+1d4…, d2 a d100) y el resultado también te llega al panel. Tablero, color y tamaño de los dados se ajustan. Solo en la app de escritorio; usa dice-box (MIT).</li>
    </ul></li>
    <li><h3>v1.96 <span>23 nov 2026</span></h3><ul>
      <li><b>Subclases en el Compendio.</b> Pestaña propia «Subclases» (filtro por clase): cada una enseña su texto y los rasgos que da por nivel. Ya no se mezclan con los rasgos de clase.</li>
      <li><b>Tablas aleatorias</b> ya tiene su pestaña en la barra del Compendio (existía pero no salía).</li>
      <li>Las tablas de dados dentro de un objeto (p. ej. la ficha de pluma) tienen botón de tirada y dan la fila del rango; antes el dado de la cabecera cerraba la ficha.</li>
      <li>Las tablas del libro con rangos iguales seguidos se juntan en una fila (01-15, 16-35…) también con varias columnas.</li>
    </ul></li>
    <li><h3>v1.95 <span>23 nov 2026</span></h3><ul>
      <li>Los módulos cuya descripción viene en HTML (p. ej. leídos de un manual) ya no enseñan las etiquetas: se pasan a texto con negritas y párrafos.</li>
      <li><b>Nuevo jugador: elige el grupo.</b> Si hay más de un grupo de jugadores, el formulario deja elegir en cuál aparece (por defecto, el actual).</li>
      <li><b>Web: los módulos viven en tu cuenta.</b> El navegador solo guarda lo esencial; tus manuales y homebrew se guardan en Supabase (tabla <code>modulos_usuario</code>, troceados, solo tuyos) y se bajan al entrar. Hay que ejecutar <code>supabase/modulos_usuario.sql</code> una vez. En la app de escritorio siguen en el disco.</li>
    </ul></li>
    <li><h3>v1.94 <span>23 nov 2026</span></h3><ul>
      <li><b>La web ya admite los manuales completos.</b> Los módulos (varios MB) se guardan en IndexedDB en vez de sessionStorage, que se llenaba a los 5 MB y avisaba de «sin espacio». Al cerrar sesión se borran.</li>
    </ul></li>
    <li><h3>v1.93 <span>23 nov 2026</span></h3><ul>
      <li><b>Módulos compartidos con la campaña.</b> El contenido de los módulos que el máster tiene activos en su cuenta y en la campaña (conjuros, clases, rasgos, especies, dotes, trasfondos, reglas y objetos no mágicos) lo ven los jugadores en el compendio, en los conjuros y al crear su ficha. Sin criaturas, tablas ni objetos mágicos. Si el máster desactiva el módulo en la cuenta o en la campaña, el jugador deja de verlo en la siguiente sincronización.</li>
    </ul></li>
    <li><h3>v1.92 <span>23 nov 2026</span></h3><ul>
      <li><b>Tablas dentro de su objeto.</b> Una tabla de un módulo puede pertenecer a un objeto o a un rasgo (campo <code>rel</code>: <code>{"ty":"objetos","n":"Baraja de ilusiones"}</code>): sale incrustada en su ficha del compendio, con su botón de tirada, y y no se repite en la lista de tablas aleatorias.</li>
    </ul></li>
    <li><h3>v1.91 <span>23 nov 2026</span></h3><ul>
      <li><b>Tablas aleatorias en el Compendio.</b> Pestaña nueva con las tablas de los módulos (botón de tirada y filas agrupadas por rangos) y, como Homebrew, tus propias tablas de la herramienta Tablas.</li>
      <li><b>Tablas en la Revisión.</b> Las tablas de un manual entran como pendientes; «Corregir» crea una copia propia en Tablas y la del libro deja de salir pendiente.</li>
    </ul></li>
    <li><h3>v1.90 <span>23 nov 2026</span></h3><ul>
      <li><b>Ilustraciones en los módulos.</b> Conjuros, especies, trasfondos, dotes, clases, subclases y objetos de un módulo pueden traer su ilustración, que se ve en la ficha del compendio.</li>
      <li><b>Criaturas de otros manuales.</b> Espíritus, bestias invocadas, objetos animados y demás criaturas de los manuales del jugador, Tasha, Xanathar y la Guía del Máster, con su token.</li>
    </ul></li>
    <li><h3>v1.89 <span>22 nov 2026</span></h3><ul>
      <li><b>Etiquetas como en 5etools.</b> Los manuales oficiales se etiquetan XPHB, XDMG, XMM, XGE y TCE; las etiquetas antiguas se cambian solas.</li>
      <li><b>Filtro por módulo en el compendio</b>, con la sigla y el nombre del libro. Las tarjetas de módulo cuentan las subclases aparte y la ficha de cada clase las lista.</li>
      <li><b>Cada manual en su sitio.</b> Si cargas un archivo de otro libro en un manual oficial (la Guía del DM en el Manual del Jugador, por ejemplo), la app lo rechaza.</li>
      <li><b>Módulos: rasgos de clase y subclases.</b> Un módulo puede traer rasgos de clase y de subclase (con su clase, subclase y nivel) y aparecen en la pestaña «Rasgos de clase» del compendio y en la Revisión.</li>
      <li><b>Módulos que no se pierden entre dispositivos.</b> Si añades un módulo en la web con la app de escritorio abierta, al sincronizar se unen los dos cambios en vez de quedarse con uno solo.</li>
      <li><b>Conjuros pendientes de revisar.</b> Los conjuros de un módulo conservan la marca «pendiente de revisar» y sus dudas, así que ya entran en la sección Revisión como el resto.</li>
    </ul></li>
    <li><h3>v1.88 <span>22 nov 2026</span></h3><ul>
      <li><b>Nuevo jugador</b> ya no es la ficha de combate: pide el nombre del jugador, un nick y, si quieres, su correo, y puede crearle la cuenta en el momento (con contraseña provisional). Los personajes se le asignan después.</li>
    </ul></li>
    <li><h3>v1.87 <span>22 nov 2026</span></h3><ul>
      <li><b>Ver como jugador</b> (solo el DM): el botón «Ver como…» de la cabecera (o el de cada jugador en Jugadores) recarga la app como la vería esa persona, con su personaje, sin criaturas ni combate, y sin sincronizar mientras tanto. Una barra arriba permite pasar a otro jugador o «Volver a mi cuenta de DM».</li>
      <li><b>Los módulos ya no se pierden</b> (1.87.2): las imágenes de los manuales van a un almacén aparte (el del navegador se llenaba), volver a importar un manual no pisa lo que ya revisaste ni lo que añadiste, la cuenta no sustituye un módulo por otro con menos contenido, y si no queda espacio ahora avisa con un mensaje que no se pasa por alto.</li>
      <li><b>Página del manual</b> (1.87.1): cada elemento pendiente de revisar enseña su página, aunque no esté verificada, y se puede corregir ahí mismo.</li>
      <li><b>Revisión</b>: eliges la categoría del compendio que quieres revisar (se actualiza al momento), el orden (al azar, por nombre o por página del manual) y hasta 50 elementos. Nuevo botón para <b>descargar el manual corregido</b> en JSON.</li>
    </ul></li>
    <li><h3>v1.86 <span>22 nov 2026</span></h3><ul>
      <li><b>Qué ve el jugador del compendio</b>: solo lo que viene en el Manual del Jugador (sin criaturas ni objetos mágicos). Lo de la Guía del Máster, otros manuales y tus módulos propios queda oculto para quien juega.</li>
    </ul></li>
    <li><h3>v1.85 <span>22 nov 2026</span></h3><ul>
      <li><b>Avisos para el DM</b>: insignia en Personajes con los cambios por aprobar, línea en Inicio y una lista «Cambios de los jugadores» con lo que han tocado (con «Marcar como vistos»).</li>
      <li><b>Lo que ve un jugador</b>: sin Combate, Ventana de mesa, Tablas ni Módulos; en el compendio, sin criaturas ni objetos mágicos (ni en la búsqueda). Conjuros, clases, especies, trasfondos, dotes, equipo y reglas siguen a su alcance.</li>
    </ul></li>
    <li><h3>v1.84 <span>22 nov 2026</span></h3><ul>
      <li><b>Jugadores son personas, no personajes</b>: la sección ya no mete a nadie en el combate. Cada jugador muestra su cuenta («Sin cuenta» o su usuario) y el DM puede <b>crear la cuenta</b> con una contraseña provisional que el jugador cambia al entrar.</li>
      <li>«Añadir el grupo» y «Descanso largo» pasan a la pantalla de Combate. Los grupos y facciones se siguen definiendo en Jugadores.</li>
    </ul></li>
    <li><h3>v1.83 <span>22 nov 2026</span></h3><ul>
      <li><b>Cuentas de jugador</b>: el DM puede crear la cuenta de un jugador (usuario y contraseña provisional) con una función de Supabase; el jugador entra con su usuario y la app le obliga a cambiar la contraseña la primera vez. El botón en Jugadores llega en la siguiente versión.</li>
    </ul></li>
    <li><h3>v1.82 <span>22 nov 2026</span></h3><ul>
      <li><b>Solo el DM crea campañas</b>: las cuentas llevan una marca «DM» y la base de datos rechaza crear campañas a quien no la tenga. Quien no es DM se une con un código de invitación.</li>
    </ul></li>
    <li><h3>v1.81 <span>22 nov 2026</span></h3><ul>
      <li><b>Menú más claro</b>: tres grupos — <b>Preparar</b> (Campaña, Personajes), <b>Jugar</b> (Combate, Ventana de mesa, Tablas) y <b>Biblioteca</b> (Compendio, Referencia, Homebrew, Módulos y Revisión, que solo sale si hay algo pendiente). Audio, Modo seguro, Bloquear, Preferencias y la versión van juntos en <b>Más</b>.</li>
      <li><b>Arreglo</b> (1.81.2): la app de escritorio no arrancaba por un archivo que faltaba en el paquete.</li>
      <li><b>Arreglo</b>: el grupo «Jugadores» ya no se repite una y otra vez al sincronizar; los repetidos que tuvieras se funden en uno sin perder a nadie.</li>
      <li>En la barra de arriba solo quedan la campaña, Grupo y Buscar; Vista y Estilo se cambian en Preferencias.</li>
    </ul></li>
    <li><h3>v1.80 <span>22 nov 2026</span></h3><ul>
      <li><b>«Texto para los jugadores»</b> en la sesión y en cada escena: lo que tú les lees o les cuentas. Aparece bien visible en «En juego» («Lo que les cuentas») y <b>nunca se publica</b>.</li>
    </ul></li>
    <li><h3>v1.79 <span>22 nov 2026</span></h3><ul>
      <li><b>Sesión en juego</b>: nueva pestaña «En juego» en cada sesión. Empieza por la introducción y se avanza por las escenas con <b>Siguiente</b> y <b>Atrás</b> (cada escena muestra su plan, su lugar, su PNJ y sus encuentros). Puedes marcar escenas como hechas.</li>
      <li><b>Modo libre</b> para cuando los jugadores se salen del guion, con «Volver al guion».</li>
      <li><b>Añadir sobre la marcha</b>: PNJ, misión, encuentro, lugar o nota en cualquier momento; se guardan como notas y quedan enlazados a la sesión. Al iniciar una sesión se abre directamente en «En juego».</li>
      <li><b>Los jugadores solo ven el resumen cuando la sesión ha terminado.</b> Hasta entonces no reciben nada de la sesión (ni el texto «Para los jugadores» ni las escenas visibles). La pestaña «En juego» nunca se publica.</li>
    </ul></li>
    <li><h3>v1.78 <span>22 nov 2026</span></h3><ul>
      <li><b>Carpeta de imágenes</b> (app de escritorio, en Preferencias): elige una carpeta con <code>tok/</code> e <code>img/</code> y un <code>index.json</code>, con nombres en inglés (<code>adult-gold-dragon.webp</code>). Las criaturas sin imagen propia usan token y ambientación de esa carpeta, a tamaño completo. No se publica ni entra en las copias.</li>
    </ul></li>
    <li><h3>v1.77 <span>22 nov 2026</span></h3><ul>
    </ul></li>
    <li><h3>v1.76 <span>22 nov 2026</span></h3><ul>
      <li>Si la misma criatura está en varios manuales, <b>manda la ficha ya revisada</b> (si no hay, la primera) y las demás solo aportan su etiqueta. Una ficha revisada no la pisa otro manual.</li>
    </ul></li>
    <li><h3>v1.75 <span>22 nov 2026</span></h3><ul>
      <li>El Manual de Monstruos se etiqueta <b>XMM</b>.</li>
    </ul></li>
    <li><h3>v1.74 <span>22 nov 2026</span></h3><ul>
      <li>La etiqueta del manual en el bestiario usa la abreviatura del módulo (por ejemplo <b>XMM</b>) en vez del nombre entero.</li>
    </ul></li>
    <li><h3>v1.73 <span>22 nov 2026</span></h3><ul>
      <li><b>Modo seguro</b>: botón en el menú que oculta PG, CA, estadísticas y acciones de las criaturas (ficha, bestiario y combate; los enemigos solo muestran Ileso, Maltrecho o Caído). Para enseñar la pantalla a los jugadores. Siempre activo para quien entra como jugador.</li>
    </ul></li>
    <li><h3>v1.72 <span>22 nov 2026</span></h3><ul>
      <li><b>Ficha editable por criatura en el encuentro</b>: botón «Editar ficha» en los detalles de cada criatura. Cambia PG, CA, características, acciones… solo de esa criatura, sin tocar el compendio; «Volver al original» la restaura.</li>
      <li><b>Calculadora en el editor</b>: bonificador de competencia según el VD y botones para calcular PG (dados por tamaño + CON), iniciativa, salvaciones y percepción pasiva.</li>
      <li><b>Variables en las acciones</b>: escribe <code>{atq:FUE}</code>, <code>{dmg:2d8+FUE}</code>, <code>{cd:CAR}</code> o <code>{pb}</code> y se calculan con las características y el VD de la criatura.</li>
    </ul></li>
    <li><h3>v1.71 <span>22 nov 2026</span></h3><ul>
      <li><b>Tiradas de las criaturas parametrizables</b>: en las opciones del combate eliges cómo sale su vida (PG medios, tirar los dados, tirar con la media como mínimo o vida máxima) y su iniciativa (d20 por cada una, una tirada por tipo o fija 10 + bonificador).</li>
    </ul></li>
    <li><h3>v1.70 <span>22 nov 2026</span></h3><ul>
      <li><b>Revisión de lo importado</b>: sección nueva que muestra al azar unos cuantos elementos «Pendientes de revisar» de los manuales (criaturas, objetos, dotes, conjuros…) para compararlos con tu libro y marcarlos como revisados. También se revisan donde se usan: en un encuentro, en el bestiario o en el compendio.</li>
      <li><b>Etiquetas de fuente</b>: el bestiario muestra un badge con el manual de cada criatura (XPHB, XMM…) y, si varios manuales recogen una criatura, queda una sola ficha con todos los badges.</li>
      <li><b>Token e imagen de ambientación</b> en NPC y criaturas propias.</li>
    </ul></li>
    <li><h3>v1.69 <span>22 nov 2026</span></h3><ul>
      <li><b>Manuales por campaña</b>: en Módulos, «Manuales de esta campaña» permite elegir qué manuales (tus módulos activados) se aplican a la campaña. Lo que no marques no sale en sus criaturas, conjuros, compendio, referencia ni buscador. La selección es del DM, viaja con la campaña y los jugadores usan la misma.</li>
    </ul></li>
    <li><h3>v1.68 <span>22 nov 2026</span></h3><ul>
      <li><b>Homebrew para los jugadores</b>: las reglas homebrew que el DM tiene activas en una campaña llegan a los jugadores de esa campaña y les salen en la Referencia rápida (y en el Compendio), con su etiqueta Homebrew y junto a las de los manuales. Si el DM la desactiva, desaparece.</li>
      <li>Todo el contenido habla de <b>DM</b> (Dungeon Master): se acabaron «GM», «Game Master» y «director de juego» en el contenido en español.</li>
    </ul></li>
    <li><h3>v1.67 <span>22 nov 2026</span></h3><ul>
      <li><b>Homebrew por campaña</b>: cada regla homebrew se activa o se desactiva en la campaña actual. Las desactivadas no salen en la referencia rápida, el compendio ni el buscador de esa campaña, pero siguen en su sección. El ajuste viaja con la campaña.</li>
    </ul></li>
    <li><h3>v1.66 <span>22 nov 2026</span></h3><ul>
      <li><b>Reglas homebrew</b>: sección nueva con tus reglas de la casa. Cada una lleva la etiqueta <b>Homebrew</b> (en la sección, en el Compendio y en la referencia) y la categoría que elijas, o la propia categoría «Homebrew».</li>
      <li>Cada regla se puede <b>añadir o quitar de la Referencia rápida</b> con un botón o desde el editor.</li>
    </ul></li>
    <li><h3>v1.65 <span>22 nov 2026</span></h3><ul>
      <li><b>Rasgos de clase en el Compendio</b>: nueva pestaña con cada rasgo de las 12 clases, de sus subclases y las opciones (invocaciones, metamagia…), con su clase y nivel. Se filtran por clase y tipo, y también salen en el buscador (tecla B).</li>
      <li><b>Pergamino de conjuro</b>: el objeto mágico y el de equipo compartían nombre y uno tapaba al otro. El de equipo pasa a «Pergamino de conjuro (truco o nivel 1)».</li>
    </ul></li>
    <li><h3>v1.64 <span>22 nov 2026</span></h3><ul>
      <li><b>PNJ con estadísticas</b>: cada PNJ tiene su bloque básico (CA, PG, iniciativa, velocidad, seis características, ataques y notas). Una criatura vinculada sirve de punto de partida: se copia y se ajusta.</li>
      <li><b>Inventario del PNJ</b> y casilla <b>«Acompaña ahora al grupo»</b>: al empezar un combate se pregunta si los PNJ que acompañan entran con los jugadores.</li>
    </ul></li>
    <li><h3>v1.63 <span>21 nov 2026</span></h3><ul>
      <li><b>Intro en el acceso</b>: el d20 se dibuja y se rellena antes de mostrar el formulario de inicio de sesión. Una vez por sesión y se puede saltar con un clic.</li>
    </ul></li>
    <li><h3>v1.62 <span>21 nov 2026</span></h3><ul>
      <li><b>Ventanas nativas</b>: diálogos, bloqueo y avisos con el elemento estándar del navegador (foco, Esc y capa superior), y confirmaciones con el aspecto de la app en vez de los cuadros del navegador.</li>
    </ul></li>
    <li><h3>v1.61 <span>21 nov 2026</span></h3><ul>
      <li><b>Puzzles y juegos</b>: diseña eventos (juegos de taberna, puzzles, combinaciones) con reglas, solución, pistas y recompensa. Los jugadores ven solo las pistas dadas y, si quieres, pueden probar la respuesta desde su móvil.</li>
    </ul></li>
    <li><h3>v1.60 <span>21 nov 2026</span></h3><ul>
      <li><b>Sesiones con tres pestañas</b>: planificación, resumen del máster y resumen para los jugadores (lo único que ven ellos).</li>
    </ul></li>
    <li><h3>v1.59 <span>21 nov 2026</span></h3><ul>
      <li><b>Datos personales con control de versiones</b>: bestiario propio, tablas, módulos, preferencias, grupo, encuentros y fichas libres pasan por el mismo control que la campaña. Si cambian aquí y en la cuenta a la vez, no se pisa nada: eliges cuál es la correcta.</li>
    </ul></li>
    <li><h3>v1.58 <span>21 nov 2026</span></h3><ul>
      <li><b>Control de versiones de la campaña</b> (escritorio): los conflictos entre este dispositivo y la cuenta no se resuelven solos ni pisan nada; se ven en Campañas y eliges qué conservar.</li>
      <li><b>Subir todo / Descargar todo</b>, con la diferencia por delante y copias recuperables de lo que se sustituye.</li>
    </ul></li>
    <li><h3>v1.57 <span>21 nov 2026</span></h3><ul>
      <li><b>Acceso solo con cuenta</b> (web y escritorio): la primera vez se pide correo y contraseña; entra quien tenga invitación. Sin conexión, la copia local solo se ofrece donde ya se entró.</li>
      <li><b>Distancias</b> en metros, pies y casillas a la vez (opción «Todas a la vez» en Preferencias).</li>
      <li>Se quitan los demás idiomas, el acceso con Discord y las páginas legales.</li>
    </ul></li>
    <li><h3>v1.56 <span>21 nov 2026</span></h3><ul>
      <li><b>Tiendas con oro y descuentos</b>: oro disponible para comprar objetos y descuento, que puede activarse al completar una misión.</li>
      <li><b>PNJ</b>: actitud hacia los jugadores, eventos con ellos y cajas de texto más grandes.</li>
      <li>Mesa: el orden de iniciativa ya no se ve enorme con pocos combatientes.</li>
    </ul></li>
    <li><h3>v1.55 <span>21 nov 2026</span></h3><ul>
      <li><b>Subir imágenes desde el estudio de la mesa</b>: con el botón o arrastrando un archivo al lienzo; se guardan también en la Galería. Ctrl+Intro envía la escena.</li>
    </ul></li>

    <li><h3>v1.54 <span>21 nov 2026</span></h3><ul>
      <li><b>Estudio de la ventana de mesa</b> (escritorio): prepara la escena con vista previa y envíala cuando quieras. Capas de imagen, texto, orden de iniciativa y cuentas atrás que se arrastran y se redimensionan, zonas de imágenes que se rellenan con un clic, transiciones, modo «en vivo» y plantillas por campaña.</li>
      <li>El Inicio ya no repite las novedades: se ven al pulsar la versión.</li>
    </ul></li>

    <li><h3>v1.53 <span>21 nov 2026</span></h3><ul>
      <li><b>Galería de documentos</b> en Campaña: handouts, cartas, carteles e ilustraciones. Se ven a pantalla completa, se muestran en la ventana de mesa (escritorio) y se comparten con los jugadores cuando tú quieras. Un documento solo de texto se enseña como carta sobre pergamino.</li>
    </ul></li>
    <li><h3>v1.52 <span>21 nov 2026</span></h3><ul>
      <li><b>Encuentros de la campaña con aire de cuaderno</b>: el constructor es un folio con secciones separadas por filetes y la lista, un índice. Las nueve pestañas de Campaña caben en una fila.</li>
    </ul></li>
    <li><h3>v1.51 <span>21 nov 2026</span></h3><ul>
      <li><b>PNJ, lugares, tiendas y misiones: tú decides qué ven los jugadores</b>. Una descripción pública y, según el caso, el mapa, el inventario o los objetivos, sin abrir el resto de la ficha.</li>
      <li>PNJ con aspecto y voz, qué quiere y secreto. La lista marca lo que el jugador ve y el progreso de las misiones.</li>
    </ul></li>
    <li><h3>v1.50 <span>21 nov 2026</span></h3><ul>
      <li><b>Las escenas son capítulos</b>: cada una con su plan (solo máster), su resumen para los jugadores y sus encuentros.</li>
      <li><b>Mapas en los lugares</b>: sube un mapa, marca en él los lugares que contiene y navega de la región al pueblo y a la taberna.</li>
      <li><b>Vista previa de impresión</b> de la sesión y de las hojas de personaje. Los jugadores sin personaje ya no parecen un personaje.</li>
    </ul></li>
    <li><h3>v1.49 <span>21 nov 2026</span></h3><ul>
      <li><b>Campaña con aire de cuaderno</b>: pestañas como separadores, lista de notas en forma de índice y retratos como fotos pegadas.</li>
    </ul></li>
    <li><h3>v1.48 <span>21 nov 2026</span></h3><ul>
      <li><b>Escenas con ficha</b> en el plan de la sesión: tipo, lugar, PNJ y descripción, reordenables.</li>
      <li><b>Los jugadores ven lo que tú decidas</b>: un resumen y las escenas marcadas como visibles, sin enseñar el resto del plan.</li>
      <li>Un jugador ya solo lee lo compartido de la campaña (ejecuta supabase/jugadores.sql). Detalle de la sesión como un folio.</li>
    </ul></li>
    <li><h3>v1.47 <span>21 nov 2026</span></h3><ul>
      <li><b>Aspecto de papel y tinta por defecto</b>, también en la app de escritorio; el oscuro sigue en Preferencias.</li>
      <li><b>Portada en forma de índice</b>, con el combate o la sesión en curso arriba. En escritorio, la cabecera solo sale en el combate y «Buscar» (Ctrl K) está en la barra lateral.</li>
      <li>Estados vacíos más sobrios, rareza de los objetos con su color y otros detalles.</li>
    </ul></li>
    <li><h3>v1.46 <span>21 nov 2026</span></h3><ul>
      <li><b>Invitaciones a la campaña</b>: el máster crea un código y el jugador lo canjea en «Unirme con un código»; la campaña aparece con el rol de jugador.</li>
      <li>Botón de descarga de la app de escritorio en Inicio (solo en la web).</li>
      <li><b>Al lanzar un encuentro se elige qué jugadores entran</b>; el resto se añade después. <b>El combate se puede usar siempre</b>, sin necesidad de una sesión activa.</li>
    </ul></li>
    <li><h3>v1.45 <span>21 nov 2026</span></h3><ul>
      <li><b>Actualizaciones automáticas</b> de la app de escritorio: en Windows se descargan solas y se instalan al cerrar; en Mac y portable avisan. «Buscar actualizaciones» está en Preferencias.</li>
      <li><b>Copias de conflicto</b> en la campaña: la versión perdida cuando dos dispositivos editan lo mismo se puede recuperar o descartar.</li>
    </ul></li>
    <li><h3>v1.44 <span>20 nov 2026</span></h3><ul>
      <li><b>Grupos</b> en la campaña: jugadores, aliados, rivales… con criaturas, PNJ o personajes, y cada uno se lleva al combate como bando. Cada jugador lleva un personaje; si cae, elige otro.</li>
      <li>Un personaje metido en una campaña es una <b>copia con progreso propio</b>, enlazada a su versión base; en Personajes se ven las dos.</li>
      <li>El <b>combate usa la ficha</b> del personaje: PG, CA, iniciativa, espacios y conjuros, y todo lo que pasa en el combate vuelve a la ficha.</li>
      <li><b>Permisos y cambios propuestos</b> en los personajes de campaña: el máster decide qué cambia el jugador libre, con aprobación o nunca, y acepta o rechaza lo propuesto. La ficha suma monedas e inventario.</li>
      <li><b>Ficha completa</b>, todo opcional: habilidades, salvaciones, ataques, rasgos con usos, magia con niveles y preparados, defensas, idiomas y personalidad. Cada apartado respeta los permisos de la campaña.</li>
      <li><b>Bloqueo de pantalla</b> en la app de escritorio: candado o Ctrl+Mayús+L, PIN que se cambia en Preferencias y autobloqueo opcional.</li>
      <li><b>Sesiones de campaña</b>: se activa la que toca, y al finalizarla puedes dejar un resumen opcional en el diario. El calendario de sesiones permite planear las siguientes y, al finalizar, fijar la fecha de la próxima; se guardan la duración y las estadísticas. Se puede <b>imprimir la sesión</b> como cuaderno del máster y la hoja de personaje, en blanco o rellenada. Hay <b>copia de seguridad completa</b> en un archivo, con restauración y, en escritorio, copia automática al finalizar cada sesión. Hay un botón ♪ para guardar <b>enlaces de audio</b> y abrirlos en tu navegador. Puedes <b>entrar con correo y contraseña</b>.</li></ul></li>
    <li><h3>v1.43 <span>20 nov 2026</span></h3><ul>
      <li><b>Personajes</b>: fichas con descansos, subida de nivel guiada, recursos y exportación en varios idiomas; los de campaña tienen una sección solo para el máster.</li></ul></li>
    <li><h3>v1.42 <span>19 nov 2026</span></h3><ul>
      <li><b>Sincronización de campañas</b> con tu cuenta, por elemento y con copia local: funciona sin conexión y, si dos dispositivos tocan lo mismo, gana lo más reciente y lo otro queda guardado.</li></ul></li>
    <li><h3>v1.41 <span>19 nov 2026</span></h3><ul>
      <li><b>Cuentas atrás</b> sueltas para la ventana de mesa: una trampa, un puzle o una decisión con límite de tiempo. Se muestran encima de lo que haya en pantalla.</li></ul></li>
    <li><h3>v1.40 <span>19 nov 2026</span></h3><ul>
      <li><b>Eventos de encuentro</b>: por ronda, por tiempo real o manuales, con aviso opcional, refuerzos, imagen para la mesa y reloj con pausa. El máster decide siempre si se disparan.</li></ul></li>
    <li><h3>v1.39 <span>19 nov 2026</span></h3><ul>
      <li><b>Encuentros</b> dentro de la Campaña: calculadora de dificultad (D&D 2024), generador aleatorio y edición de última hora antes de lanzarlos al combate.</li>
      <li>Panel de control de la ventana de mesa en la app de escritorio.</li></ul></li>
    <li><h3>v1.38 <span>19 nov 2026</span></h3><ul>
      <li><b>Ventana de mesa</b> en la app de escritorio: una segunda ventana para otro monitor con imágenes de la campaña y el orden de iniciativa simplificado, sin PG ni CA.</li>
      <li>Las sesiones enlazan encuentros guardados, cada elemento indica quién puede verlo y <b>Jugadores</b> pasa a ser una pestaña de Campaña.</li></ul></li>
    <li><h3>v1.37 <span>19 nov 2026</span></h3><ul>
      <li>Nueva sección <b>Campaña</b>: sesiones (para planificar), diario, PNJ, lugares, tiendas, misiones y notas, con texto en Markdown y enlaces <code>[[Nombre]]</code> entre ellos. Un PNJ puede usar la ficha de una criatura y añadirse al combate.</li>
      <li>Cada campaña tiene sus propias notas, que entran en la copia de seguridad.</li></ul></li>
    <li><h3>v1.36 <span>19 nov 2026</span></h3><ul>
      <li>Campañas: el combate, el grupo y los encuentros son de cada campaña, con selector en la barra y ventana para crearlas, abrirlas, renombrarlas y borrarlas.</li>
      <li>Corregido el diseño móvil: ahora se activa también fuera de claude.ai.</li></ul></li>
    <li><h3>v1.35 <span>4 nov 2026</span></h3><ul>
      <li>Más seguridad: los módulos del catálogo ya no pueden meter código en la página y un dato o una copia de seguridad mal formados ya no la dejan rota.</li></ul></li>
    <li><h3>v1.34 <span>4 nov 2026</span></h3><ul>
      <li>Los iconos de la referencia rápida también aparecen con los nombres de las reglas en inglés y francés.</li></ul></li>
    <li><h3>v1.33 <span>4 nov 2026</span></h3><ul>
      <li>La referencia rápida usa iconos dibujados en lugar de emojis: uno por categoría y uno propio para cada regla.</li>
      <li>Las tarjetas de la referencia se adaptan al estilo: entradas a mano en Cuaderno, índice de manual en Libro de reglas y fichas en Pantalla del máster.</li></ul></li>
    <li><h3>v1.32 <span>4 nov 2026</span></h3><ul>
      <li>Tres estilos nuevos: <b>Cuaderno</b> (el de serie), <b>Libro de reglas</b> y <b>Pantalla del máster</b>, junto a Clásico, Arcano y Taberna. Se eligen en Estilo o en ⚙ Preferencias; si ya tenías uno elegido, lo conservas.</li>
      <li><b>Cuaderno</b>: libreta con letra a mano y fluorescente en el turno. Los PG anteriores salen tachados, como harías en papel.</li>
      <li><b>Libro de reglas</b>: tinta, versalitas y rúbricas rojas, con la iniciativa como número en el margen. <b>Pantalla del máster</b>: un raíl de fichas con la del turno levantada; pulsa una para ir a esa criatura.</li>
      <li>Nuevo ajuste <b>Tema</b> en ⚙ Preferencias: automático, claro u oscuro. Cuaderno y Libro de reglas tienen las dos versiones.</li>
      <li>Iconos dibujados en lugar de emojis en el menú, la portada, los botones y el compendio.</li></ul></li>
    <li><h3>v1.31 <span>4 nov 2026</span></h3><ul>
      <li>Nuevo aspecto <b>«Tinta y cuero»</b> en el estilo Clásico: papel crema de día, cuero oscuro de noche y titulares en rojo, como un manual de rol. El estilo Pergamino se retira; si lo usabas, pasas a Clásico.</li>
      <li>En el <b>móvil y la tablet</b>: los botones del turno van abajo, las secciones se abren con ☰ y la lista gira para que quien tiene el turno salga primero. Una franja «Después» avisa de quién va luego, y la ficha del turno, plegable, queda justo debajo.</li>
      <li>Las confirmaciones salen en una ventanita junto al botón. Tras quitar una criatura, terminar o vaciar el combate aparece <b>«Deshacer»</b>, y al deshacer se indica qué se ha deshecho.</li>
      <li>Al terminar el combate, un <b>resumen</b>: rondas, caídos, quién sigue en pie y la vida del grupo, con botones de descanso largo y nuevo encuentro.</li>
      <li>Los botones − y + de la vida restan o suman 1 si el campo está vacío (o la última tirada, al hacer daño). Las criaturas por debajo de la mitad de vida muestran «Maltrecho».</li></ul></li>
    <li><h3>v1.30 <span>4 nov 2026</span></h3><ul>
      <li>La cuenta sirve para guardar lo tuyo: personajes, encuentros, tablas, criaturas y módulos. Sin cuenta todo funciona igual, pero se guarda solo en este navegador; un aviso en Combate, Jugadores y Tablas lo recuerda.</li>
    <li><h3>v1.29 <span>4 nov 2026</span></h3><ul>
      <li>La web empieza vacía: sin combate, personajes, encuentros ni tablas de ejemplo.</li>
      <li>Nuevo botón <b>Insertar datos de ejemplo</b> en la ventana de la cuenta (👤): añade dos personajes, un combate, un encuentro guardado y tres tablas, en tu idioma. Necesita un manual activado.</li>
      <li>Y otro para <b>eliminar los datos de ejemplo</b>: quita solo lo que se añadió como ejemplo, sin tocar lo tuyo.</li></ul></li>
    <li><h3>v1.28 <span>4 nov 2026</span></h3><ul>
      <li>Nuevos idiomas: <b>francés, portugués, italiano y alemán</b>, en ⚙ Preferencias. La interfaz y este historial están traducidos a todos los idiomas.</li>
    <li><h3>v1.27 <span>3 nov 2026</span></h3><ul>
      <li>Pantalla de carga breve al abrir la web, en tu idioma.</li>
</ul></li>
    <li><h3>v1.26 <span>3 nov 2026</span></h3><ul>
      <li><b>Idioma</b>: la web también está en inglés. Se elige en <b>⚙ Preferencias</b> (se guarda en tu cuenta). En inglés, la interfaz se traduce y las criaturas, los conjuros y el compendio salen de los módulos.</li>
      <li>Al cambiar de idioma, si usabas las unidades por defecto, pasan a las del idioma (pies y libras en inglés; metros y kilos en español).</li></ul></li>
    <li><h3>v1.25 <span>3 nov 2026</span></h3><ul>
      <li><b>Clonar y editar</b> y <b>+ Nuevo</b> en todo el compendio: conjuros, objetos, dotes, clases, especies, trasfondos y reglas (las criaturas ya lo tenían). Lo que creas va a tu módulo <b>«Mi contenido»</b>, que gana a los demás si un nombre coincide y puedes exportar o publicar.</li>
      <li>Las descripciones admiten tablas («| a | b |»); al clonar, sus tablas se conservan.</li></ul></li>
    <li><h3>v1.24 <span>3 nov 2026</span></h3><ul>
      <li><b>📋 Referencia rápida</b> (en Herramientas): las reglas de 2024 en tarjetas por categoría (acciones, turno y reacciones, estados, combate, daño, movimiento, visión, áreas, viajes…), cada una con su resumen. Al pulsarla se abre la regla completa.</li>
      <li>Nuevo apartado <b>📖 Reglas</b> en el Compendio: las 173 entradas del glosario y las secciones clave de «Cómo jugar», con categoría, filtros y su propia página. Las referencias entre reglas («Consulta también…») son enlaces.</li>
      <li>El buscador incluye las reglas y filtra por categoría en reglas, dotes y objetos.</li></ul></li>
    <li><h3>v1.23 <span>3 nov 2026</span></h3><ul>
      <li>Menú en dos partes: <b>Herramientas</b> (combate, jugadores y tablas) y <b>Consulta</b> (compendio y módulos). Criaturas y conjuros pasan a ser apartados del Compendio.</li>
      <li>Cada criatura, conjuro, objeto, dote, clase, especie y trasfondo tiene <b>su propia página</b> con enlace (botón ↗ en los listados). Las tablas desplegables se mantienen.</li>
      <li><b>⚙ Preferencias</b>: distancias en metros, pies o casillas, y peso en kilos o libras. Se convierten en toda la web, también en tus módulos, y se guardan en tu cuenta.</li></ul></li>
    <li><h3>v1.22 <span>3 nov 2026</span></h3><ul>
      <li>El botón 📖 Bestiario pasa a ser <b>🔎 Buscar</b> (tecla B): busca en criaturas, conjuros, objetos, dotes, clases, especies y trasfondos a la vez, o en uno solo.</li>
      <li>Herramientas del compendio: da objetos, dotes y conjuros a un personaje, aplícale una especie o un trasfondo (con sus rasgos y su dote), o crea un personaje de nivel 1 a partir de una clase. También desde las páginas Compendio y Conjuros.</li>
      <li>La ficha del personaje muestra sus objetos y lleva la cuenta de la sintonización (máximo 3). El formulario guarda especie, trasfondo y objetos.</li></ul></li>
    <li><h3>v1.21 <span>3 nov 2026</span></h3><ul>
      <li>Nueva página <b>📚 Compendio</b> con pestañas: objetos (258 objetos mágicos, armas, armaduras, herramientas y equipo de aventurero), dotes, clases (con sus tablas de rasgos, subclase y todos los rasgos por nivel), especies y trasfondos en español.</li>
      <li>Buscador y filtros por categoría, rareza y fuente. Al abrir una entrada, sus dados y CD se pueden tirar con un clic.</li>
      <li>Los objetos, dotes, clases, especies y trasfondos de tus módulos también salen en el compendio y sustituyen a los de otro módulo con el mismo nombre.</li></ul></li>
    <li><h3>v1.20 <span>3 nov 2026</span></h3><ul>
      <li>Páginas de condiciones del servicio y política de privacidad, enlazadas en el pie y en la ventana de cuenta.</li></ul></li>
    <li><h3>v1.19 <span>3 nov 2026</span></h3><ul>
      <li><b>Cuentas con Discord</b> (en la versión web): pulsa «👤 Entrar», entra con Discord y elige tu nombre de usuario la primera vez.</li>
      <li>Con la sesión iniciada, personajes, criaturas, encuentros, tablas, módulos y el combate en curso se guardan en tu cuenta y te siguen a cualquier dispositivo. Tus copias de los manuales siguen siendo solo tuyas.</li>
      <li><b>Catálogo de la comunidad</b> en 📦 Módulos: publica tus módulos homebrew (con autor y licencia), añade los de otros con un clic, actualízalos cuando haya versión nueva y denuncia lo que no sea legítimo.</li></ul></li>
    <li><h3>v1.18 <span>3 nov 2026</span></h3><ul>
      <li>Nueva página <b>📦 Módulos</b>: el contenido llega por módulos que cada uno activa. <b>Nada viene activado de serie</b>.</li>
      <li>Dos apartados: oficiales «trae tu copia» (Manual del Jugador, Guía del Máster, Manual de Monstruos, Xanathar, Tasha: subes tu archivo y queda asociado al libro) y homebrew.</li>
      <li>Un módulo puede traer criaturas, conjuros y tablas (y ya guarda objetos, clases, especies, dotes y trasfondos para el Compendio). Sus criaturas salen en el bestiario y sus tablas en 🎲 Tablas, de solo lectura y duplicables.</li>
      <li><b>Crear un módulo con tu contenido</b>: eliges tus criaturas y tablas, le pones nombre, autor y licencia y se descarga el JSON para compartirlo.</li>
      <li>Tus libros de conjuros cargados pasan solos a ser módulos.</li></ul></li>
    <li><h3>v1.17 <span>3 nov 2026</span></h3><ul>
      <li>La portada muestra solo las <b>últimas novedades</b>; el historial completo tiene su propia página (<code>#cambios</code>), enlazada desde «Ver historial completo» y desde el número de versión del menú.</li></ul></li>
    <li><h3>v1.16 <span>3 nov 2026</span></h3><ul>
      <li>Nueva sección <b>🎲 Tablas aleatorias</b>: el número de filas es el dado (80 filas = d80), con tantas columnas como quieras. Se tira una vez por columna (o una para toda la fila) y el resultado se une con tu formato, p. ej. <code>{Nombre} {Apellido}</code>.</li>
      <li>Fórmulas dentro de las celdas y del formato: <code>{1d4} po</code> se tira al salir; <code>{@Otra tabla}</code> tira en otra tabla.</li>
      <li>Rellenar una columna pegando una lista, Intro para bajar de fila, duplicar tablas, tiradas ×5 y ×10 y tablas de ejemplo. Las tablas entran en la copia de seguridad.</li></ul></li>
    <li><h3>v1.15 <span>3 nov 2026</span></h3><ul>
      <li>Los libros quedan <b>registrados con su nombre</b> («Manual del Jugador 2024»): el panel 📚 los lista con sus conjuros y se pueden quitar uno a uno. Puedes tener varios a la vez.</li>
      <li>El JSON lleva <code>libro</code> y <code>abrev</code>; la columna Fuente muestra «XPHB p. 249» y la ficha el nombre completo. El filtro de fuente permite elegir cada libro.</li>
      <li>Lo que ya tuvieras cargado se migra solo al nuevo registro.</li></ul></li>
    <li><h3>v1.14 <span>3 nov 2026</span></h3><ul>
      <li>📚 Libros opcionales explica el formato del JSON con una tabla de campos y un ejemplo que se puede copiar.</li>
      <li>El importador JSON acepta la escuela escrita normal («Evocación»), el nivel «Truco», las clases como texto y sí/no en concentración y ritual.</li></ul></li>
    <li><h3>v1.13 <span>3 nov 2026</span></h3><ul>
      <li>Libros opcionales: en ✨ Conjuros puedes añadir los conjuros de tus manuales desde un archivo (CSV o JSON) o un enlace. Se guardan solo en tu navegador y sustituyen al conjuro equivalente (también los de nombre genérico, como «Cofre oculto» → «Cofre oculto de Leomund»).</li>
      <li>Nueva columna y filtro «Fuente» en la tabla de conjuros.</li>
    <li><h3>v1.12 <span>3 nov 2026</span></h3><ul>
      <li>El listado de criaturas es ahora una tabla con columnas separadas: nombre, tipo, tamaño, VD, CA, PG (con sus dados) y manual de origen. Pulsa una fila para ver la ficha y añadirla al combate; los encabezados ordenan.</li>
      <li>Las criaturas propias tienen un campo «Manual» para anotar de dónde salen.</li></ul></li>
    <li><h3>v1.11 <span>3 nov 2026</span></h3><ul>
      <li>El listado de conjuros es ahora una tabla: nombre, nivel, escuela, ritual, concentración y componentes (V, S, M; la M en dorado indica coste en material). Pulsa una fila para ver la descripción y los encabezados para ordenar.</li>
      <li>Los conjuros vuelven a venir incluidos en el tracker.</li></ul></li>
    <li><h3>v1.10 <span>3 nov 2026</span></h3><ul>
      <li>Los jugadores tienen su propia página (#jugadores) en lugar de una ventana emergente. El botón 🛡 Grupo del combate lleva a ella.</li></ul></li>
    <li><h3>v1.9 <span>3 nov 2026</span></h3><ul>
      <li>Los conjuros vienen incluidos en el tracker: ya no hace falta cargar el CSV en cada navegador.</li>
      <li>La cabecera solo muestra «Iniciativa» y los controles de turno en el tracker de combate. En el resto de páginas pone «Herramientas del Máster» y lleva al inicio.</li></ul></li>
    <li><h3>v1.8 <span>3 nov 2026</span></h3><ul>
      <li><b>Página principal</b> con acceso a todas las herramientas y este historial de cambios.</li>
      <li>Enlace directo a la gestión de jugadores (#jugadores).</li></ul></li>
    <li><h3>v1.7 <span>3 nov 2026</span></h3><ul>
      <li><b>Grupo de jugadores</b> (🛡 Grupo): fichas de personaje con características, salvaciones, habilidades, ataques, acciones adicionales, reacciones y rasgos.</li>
      <li>Conjuros por personaje con espacios por nivel. «Lanzar» gasta el espacio más bajo disponible y, si el conjuro es de concentración, la pone en la criatura.</li>
      <li>Los PG actuales de cada personaje se conservan de un combate a otro. «Descanso largo» devuelve PG y espacios.</li>
      <li>Carga de conjuros desde un CSV propio, que se guarda solo en el navegador.</li>
      <li><b>Encuentros guardados</b>: guarda el combate actual con un nombre y vuelve a cargarlo cuando quieras.</li>
      <li>Páginas <b>Criaturas</b> y <b>Conjuros</b>, con búsqueda y filtros por VD, tipo, nivel, clase, escuela, concentración y ritual.</li>
      <li>Los dados sueltos (1d8 + 4, 8d6 de daño de fuego) también son botones de tirada.</li>
      <li>La copia de seguridad incluye ahora bestiario, grupo y encuentros.</li></ul></li>
    <li><h3>v1.6</h3><ul><li>Vista <b>Minimalista</b>, con solo lo que se usa en mesa. «⚙ Ajustes» muestra bandos y opciones.</li></ul></li>
    <li><h3>v1.5</h3><ul><li>Selector de <b>estilo</b>: Clásico, Arcano, Pergamino y Taberna.</li></ul></li>
    <li><h3>v1.4</h3><ul><li>Se pueden tirar las habilidades, los PG (dados de golpe) y la iniciativa desde la ficha. Los PG y la iniciativa tirados se aplican solo a esa criatura.</li></ul></li>
    <li><h3>v1.3</h3><ul><li>Bestiario en <b>español</b>. Se puede buscar por el nombre en inglés.</li></ul></li>
    <li><h3>v1.2</h3><ul><li><b>Bestiario</b> de 2024 con fichas completas y tiradas de ataque y daño (crítico, ventaja), recargas, usos al día y acciones y resistencias legendarias.</li>
      <li>Editor de criaturas propias: crear, clonar y editar.</li></ul></li>
    <li><h3>v1.0</h3><ul><li>Tracker de iniciativa con bandos, PG, PG temporales, estados con duración, salvaciones contra muerte, rondas, deshacer y registro.</li></ul></li>
  </ol>
          </section>
        </div>
        <span class="gk-esquina" aria-hidden="true"></span>
      </div>
    </div>
  </div>
`;
