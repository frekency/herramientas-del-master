// Preparación global de la suite (node --test --test-global-setup=tests/preparar-navegador.mjs): abre un solo Edge para todos los tests de navegador
// y deja su dirección de DevTools en HDM_CDP, que heredan los procesos de cada archivo (ver tests/edge-compartido.mjs). Sin Edge ni Chrome no hace nada.
import {BROWSER, lanzaEdge, cierraEdge} from './edge-compartido.mjs';

let edge = null;
export async function globalSetup() {
  if (!BROWSER || process.env.HDM_EDGE_PROPIO === '1') return;
  edge = await lanzaEdge();
  process.env.HDM_CDP = edge.ws;
}
export async function globalTeardown() {
  cierraEdge(edge);
}
