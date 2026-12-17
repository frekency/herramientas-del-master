# Solo app

Lo que va en `js/solo-app/` y `css/solo-app/` es **solo de la app de escritorio**: la lleva la app (`desktop/prepare.mjs` copia `js/` y `css/` enteros) y **no** la web (`tools/compilar-web.mjs` los deja fuera).

- Nunca se importa en estático desde fuera de esta carpeta: se pide con `cargaSoloApp('nombre')` (en `js/servicios/utilidades-iniciales.js`), que en la web no hace nada. Con `{css:true}` pide también `css/solo-app/nombre.css`.
- Los módulos de aquí sí pueden importar lo que necesiten del resto de `js/`.
- Para maquetación suelta de index.html: atributo `data-solo-app` (la web lo oculta con `css/modo-app.css`) o, para quitarla de verdad de la web, entre `<!--solo-app-->` y `<!--/solo-app-->`.
- La web es de consulta y preparación de la campaña: en ella lo de la app no se pinta ni se avisa de que falta.

## Lo que hay
- `tablero.js` (+ `css/solo-app/tablero.css`): el tablero del máster. Lo carga `js/servicios/arranque.js` con `cargaSoloApp('tablero',{css:true}).then(m=>m&&m.inicia())`. Expone `window.__Tablero` (fija, disponible, nueva, mesa, enlaza, estado…) para que la paleta y las ventanas flotantes (`js/vistas/paleta-comandos.js`) lo usen sin importarlo. Test: `tests/tablero-ui.test.mjs`.
- `barra-baja.js` (+ `css/solo-app/barra-baja.css`): la placa de latón (la propia `header.bar`) bajada al borde inferior, al 100 % del ancho, ocultable (pestaña de latón en el borde; se recuerda en `localStorage` `hdm-barra-baja-oculta`) y con accesos rápidos (secciones, Combate, dados (el d20 a la vista y una flecha que despliega hacia arriba d4–d100; indicador del número de dados; selector Desv./Normal/Vent. para un d20 suelto; interruptor Privadas/Públicas de las tiradas, solo máster de una campaña de la cuenta), Historial, Tablero, Ctrl K). Lo carga `js/servicios/arranque.js` con `cargaSoloApp('barra-baja',{css:true})`. Pone `html.barra-baja` (y `bb-oculta`); `--bb-alto` (56 px, 0 oculta) lo leen `libroMide` (portada-estanteria.js: el libro sube y acaba sobre la barra) y el tablero. Expone `window.__BarraBaja`. Solo actúa donde ya había placa (≥ 900 px y con libro abierto).
