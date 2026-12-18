/* Puente con los scripts clásicos: los núcleos *-core.js, idioma.js y los de index.html no son módulos y llaman a estos nombres de la interfaz
   como globales (siempre comprobando antes que existan). Se exponen en window con un acceso vivo (get), así una «let» reasignada se ve al día.
   Lista sacada por análisis: si un script clásico empieza a usar otro nombre de la interfaz, añádelo aquí. */
import * as m_compendio_dar from './compendio/compendio-dar.js';
import * as m_campanas_cuentas_y_sincronizacion from './cuenta/campanas-cuentas-y-sincronizacion.js';
const PUENTE={SB_STORED:m_campanas_cuentas_y_sincronizacion,acBloqueado:m_campanas_cuentas_y_sincronizacion,syncModalOpen:m_compendio_dar};
for(const n of Object.keys(PUENTE))Object.defineProperty(window,n,{get:()=>PUENTE[n][n],configurable:true});
export const PUENTE_NOMBRES=new Set(Object.keys(PUENTE));
