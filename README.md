# Herramientas del Máster

Herramientas para dirigir partidas de D&D 2024: combate, campaña, personajes, compendio, mapas y La Crónica. Una sola base de código para la web y la app de escritorio (Electron, en `desktop/`), sin framework: HTML, CSS y JavaScript repartidos por zonas.

- **Versión personal:** https://claude.ai/artifact/N4KWLLNZUVYXCYNriSYwtP
- **Versión:** ver `VERSION` y `CHANGELOG.md`.

## Archivos
| Archivo | Qué es |
|---|---|
| `index.html` | El esqueleto de la página: enlaza los `css/` y los núcleos clásicos y entra por `js/entrada.js`. |
| `js/`, `css/` | El código, una carpeta por zona (combate, campaña, personajes…). Mapa y reglas para añadir archivos en `js/LEEME.md`. |
| `sw.js` | Service worker de la web. Sus listas de precarga las genera `npm run precarga`. |
| `desktop/` | La app de escritorio (Electron). |
| `supabase/` | Esquema, permisos (RLS) y funciones de la cuenta. |
| `datos/privado/libros/` | Tus libros en JSON listos para importar (p. ej. `manual-del-jugador-2024.json`, que reúne todo el Manual del Jugador 2024: clases, especies, trasfondos, dotes, objetos, conjuros y reglas). **Uso personal**: ignorado por git; no se publica ni se empaqueta. |
| `datos/privado/conjuros.json` | Conjuros generados a partir del CSV personal (manuales). **Uso personal**: no se publica en abierto ni se sube al repositorio (la carpeta `datos/privado/` está en `.gitignore`). |
| `tools/build_spells.py` | Convierte el CSV de conjuros a `datos/privado/conjuros.json`. |

## Web y app
Una sola base de código y dos versiones: la **app de escritorio** es la completa y la **web** es la de consulta y preparación de la campaña, sin lo que solo tiene sentido en la app (en la web ese contenido no se pinta ni se avisa de que falta).
- **En ejecución:** `esApp()` (en `js/nucleo/utilidades-iniciales.js`; la app expone `window.__AppShell`). En el HTML, el atributo `data-solo-app` lo oculta la web (`css/nucleo/modo-app.css`).
- **En la compilación:** lo que va en `js/solo-app/` y `css/solo-app/` lo lleva la app (`desktop/prepare.mjs` copia `js/` y `css/` enteros) y no la web. Se pide con `cargaSoloApp('nombre')`, nunca con un `import` estático. Ver `js/solo-app/LEEME.md`.
- **Compilar la web:** `node tools/compilar-web.mjs` genera `dist-web/` (sin solo-app, sin `desktop/`, `tests/`, `tools/`…) y avisa si algo de la web depende de la app. Para publicarla en Cloudflare: comando de compilación `npm install && node tools/compilar-web.mjs` (instala `esbuild`, que minifica `css/` y `js/`; con `--sin-minificar` se salta) y directorio de salida `dist-web`.

- **Primer contenido solo de la app: el tablero del máster** (`js/solo-app/tablero.js` y `css/solo-app/tablero.css`). En Combate, Campaña (con su Grupo y Encuentros) y la Ventana de mesa, el margen derecho del libro es una pizarra de notas (fichas del compendio y de personajes, listas, notas propias, el panel de la ventana de mesa) enlazables entre sí. Con notas, el libro va siempre pegado a la izquierda (`libroTableroPon` en `js/portada/portada-estanteria.js`) y la pizarra se acopla a su derecha o, si no cabe, se superpone. Se guarda en las preferencias de la cuenta (`PREFS.tablero`). Se fija con Mayús+Intro en la paleta, con «Fijar» en una ficha flotante o desde su bandeja; la tecla T lo oculta.

## Contenido y libros
- La página no trae reglas ni criaturas de serie: todo el contenido son módulos que se activan en 📚 Módulos.
- Los manuales (Manual del Jugador, etc.) se añaden por usuario desde 📚 Módulos, con un archivo JSON/CSV propio o un enlace. Se guardan solo en ese navegador, y un conjuro de un manual sustituye al de otro con el mismo nombre.

## Probarlo en local
```
npm run servir
```
(o doble clic en `iniciar-app.bat`). Hace falta una cuenta: los datos viven en ella, no en el navegador.

## Tests
Usan el ejecutor de tests de Node (`node --test`). Se lanzan con `npm test` o `npm run test:directo`. Los de navegador comparten un solo Edge abierto (`tests/edge-compartido.mjs`, que abre `tests/preparar-navegador.mjs` con `--test-global-setup`); cada test tiene su contexto aislado. Un archivo suelto (`node --test tests/x.test.mjs`) abre su propio Edge. Con `HDM_EDGE_PROPIO=1` se vuelve a un Edge por test. Antes, `npm install` (esbuild para minificar, ESLint para el linter).

`npm run lint` pasa ESLint por los módulos de `js/` (variables e importaciones sin usar, claves duplicadas, código inalcanzable…) y comprueba que la precarga de `sw.js` está al día.

| Archivo | Qué comprueba |
|---|---|
| `tests/datos.test.mjs` | Criaturas, conjuros y compendio en español: campos obligatorios, sin caracteres basura del PDF. |
| `tests/seguridad.test.mjs` | Sin secretos en git, clave publicable de Supabase, manuales fuera del repositorio, scripts externos con versión e integridad (SRI), RLS y límites en `supabase/schema.sql`. |
| `tests/navegador.test.mjs` | Abre la página en Edge o Chrome sin ventana con módulos, grupo, bestiario y copia de seguridad maliciosos (código en todos los campos) y con datos de tipos absurdos; recorre todas las vistas y comprueba que nada se ejecuta ni rompe la página. También prueba las tiradas y las rarezas en todos los idiomas. Se salta si no hay navegador (`BROWSER=ruta` para indicar otro). |

El hook `.githooks/pre-push` pasa los tests antes de cada `git push` y no deja subir si alguno falla. Se activa una vez por clon con `git config core.hooksPath .githooks`.

## Versionado
Versionado semántico. Cada cambio actualiza `VERSION`, `CHANGELOG.md`, el historial de la página principal y crea una etiqueta git `vX.Y.Z`.

## Licencias
Los manuales son contenido con copyright de Wizards of the Coast: se usan solo de forma personal y nunca se suben al repositorio ni se empaquetan en el instalador.
## Cuentas y catálogo (Supabase)

El acceso es **solo por invitación y sin contraseñas**: se escribe el correo, llega un código y con él se entra. La app (web y escritorio) pide la cuenta la primera vez en cada equipo y trabaja siempre con ella: los datos viven en la cuenta y hace falta conexión a internet para entrar.

1. En Supabase → **SQL Editor**, ejecuta `supabase/schema.sql` (se puede repetir sin problema).
2. En **Authentication → Sign In / Providers**, deja activo Email y **desactiva «Allow new users to sign up»**: solo recibe códigos quien ya tiene cuenta.
3. En **Authentication → Emails → SMTP Settings**, activa «Enable custom SMTP», porque el correo de Supabase solo escribe a los miembros de la organización. Con Gmail: servidor `smtp.gmail.com`, puerto `465`, tu dirección como usuario y remitente, y una contraseña de aplicación de tu cuenta de Google (pide tener la verificación en dos pasos). Sin esto no llega ningún código y nadie puede entrar en un equipo nuevo. Después comprueba en **Authentication → Rate Limits** que «Rate limit for sending emails» sea 30 por hora: con los 2 de serie, el tercero en pedir código se queda sin él.
4. En **Authentication → Emails → Templates → Magic link or OTP**, pega `supabase/emails/codigo.html` y pon de asunto `{{ .Token }} es tu código para entrar en Herramientas del Máster`. La plantilla de serie manda un enlace en vez del código, y con él no se entra.
5. Da de alta a cada persona con su correo. A un jugador, desde la app (Jugadores → «Nuevo jugador»), con la función `crear-jugador` de `supabase/README-funciones.md`. A otro máster, en **Authentication → Users → Add user → Create new user** con «Auto confirm user?» marcado (la contraseña que pide no se usa) y la marca de DM de `supabase/dm.sql`.
6. En Cloudflare, quita la protección de Access de la web (el acceso lo controla la propia app con Supabase).
7. En **Authentication → URL Configuration**, pon la dirección de Cloudflare (`https://herramientas-del-master.sotoaeduardo.workers.dev`) como Site URL y añádela (con `/**`) a Redirect URLs.
8. La URL y la clave publicable del proyecto están en `index.html` (`SB_URL`, `SB_KEY`). Nunca pongas ahí la clave `service_role`/secret.

Para ocultar un módulo del catálogo, pon `oculto = true` en la tabla `modulos_publicos`; las denuncias llegan a la tabla `denuncias`.
