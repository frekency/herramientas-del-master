# Glosario

Términos del proyecto tal como se usan en el código (`index.html`) y en las conversaciones.

## Dominio

- **Ficha / hoja**: los datos de un personaje (la *ficha*) y su pantalla (la *hoja*). El motor puro que opera sobre la ficha es `Ficha` (bloque `ficha-core`); cada operación devuelve `{ok:true,f}` con la ficha nueva o `{ok:false,error}`.
- **Ficha libre (`PJ`)**: personaje que no pertenece a ninguna campaña. Lo cambia quien lo tiene, sin permisos.
- **Ficha de campaña (`PJC`)**: personaje de la campaña. El máster la cambia directamente; el jugador pasa por `Ficha.cambiar` con las políticas de la campaña (libre, con aprobación o bloqueado por grupo).
- **Máster (DM) y jugador**: el rol (`PJROL`, `'dm'` o `'jugador'`). El máster ve la ficha aprobada; el jugador ve esa ficha con sus propuestas puestas (`Ficha.vista`).
- **Mesa (ventana de mesa)**: la ventana que se enseña a los jugadores. `mesaGrupoSend()` le envía el estado del grupo si está abierta.
- **Combate (`state.creatures`)**: la lista de criaturas del combate. Las que tienen `fid` están ligadas a una ficha de campaña: `pjAlCombate()` copia de la ficha a la criatura nombre, PG, temporales, CA e iniciativa, y `save()` del combate devuelve PG y temporales a la ficha (`Ficha.fijarPG`).
- **Arreglo (`pjSyncRec`)**: poner las fichas al día antes de guardar (recursos, especie, rasgos, diario). Devuelve si cambió algo.
- **`Store`**: el transporte de guardado (almacenamiento local y sincronización). Guarda `PJ` y `PJC`; si falla se avisa «No se pudo guardar».

## Cambios del personaje

> Diseño acordado el 2026-12-04. Implementado en las tandas 1-4: la puerta existe y nada guarda una ficha fuera de ella. `pjCommit` es el adaptador oficial de la hoja hacia la puerta (recibe el resultado de una operación de `Ficha`); `pjAlCombate` es la pieza que actualiza el combate.

- **Cambios del personaje** (bloque `cambios-core`, objeto `Cambios`): la puerta única por la que entra cualquier cambio a una ficha. Recibe el resultado de una operación de `Ficha`, aplica los permisos si toca, sustituye la ficha en su lista y lanza los efectos en orden. No calcula reglas (eso es `Ficha`) ni sabe pintar ni guardar: lo hace a través de sus piezas.
- **Efecto**: lo que pasa después de aplicar un cambio, siempre en este orden: arreglo → guardar (persistir) → combate → mesa → pantalla. Cada efecto se intenta aunque falle el anterior; un fallo se avisa pero no deshace el cambio.
- **Origen**: de dónde viene el cambio (lista cerrada: `hoja` cambios desde la ficha y puesta al día de las fichas, `combate`, `grupo` pantalla de Grupo, `sesion` panel de sesión, `diario`, `campana` sincronización y borrado de campaña, `creacion` asistente, importar, duplicar o copiar a la campaña). No es lo mismo que `via`, el texto que ya usa `Ficha.cambiar` (p. ej. `'subida'`). Sirve para evitar el eco: un cambio que viene del combate no se devuelve al combate.
- **Propuesto**: cambio de un jugador que el máster tiene que aprobar; se guarda como pendiente y se avisa «Propuesto: el máster tiene que aprobarlo».

## Vocabulario de arquitectura

- **Módulo**: un bloque con una responsabilidad y una interfaz (aquí, un `<script id="…-core">` que expone un objeto global).
- **Interfaz**: lo que un módulo ofrece a quien lo usa; todo lo demás es su interior.
- **Profundo / superficial**: profundo = interfaz pequeña que esconde mucho trabajo; superficial = interfaz casi tan grande como lo que hace.
- **Costura (seam)**: punto donde se puede cambiar una pieza por otra sin tocar el código que la usa.
- **Adaptador (pieza)**: implementación concreta de una costura (la real en la página, una falsa en los tests).
- **Leverage**: cuánto consigue quien llama por cada cosa que tiene que saber de la interfaz.
- **Locality**: que lo que cambia junto viva junto, para que un arreglo se haga en un solo sitio.
- **Puerta**: interfaz única de entrada; si algo no pasa por ella, es un fallo de diseño.
