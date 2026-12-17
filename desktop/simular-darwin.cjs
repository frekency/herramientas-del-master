'use strict';
// Solo para las pruebas: hace que Node crea estar en macOS (o en otra plataforma con SIMULAR_PLATAFORMA). Se carga con «node --require ./simular-darwin.cjs --test …».
// Así una prueba de la app de escritorio que solo falla en Mac (un Electron simulado al que le falta algo que main.js usa únicamente allí, como Menu.buildFromTemplate)
// salta en el ordenador de cualquiera y no solo en el compilador de Mac de GitHub, que es donde se descubrió que la 1.155 y la 1.156 no compilaban.
Object.defineProperty(process, 'platform', { value: process.env.SIMULAR_PLATAFORMA || 'darwin' });
