// Claves de la cuenta (js/cuenta/claves-cuenta.js) y entrada de la app (js/entrada.js), por texto.
// La hoja de claves tiene solo literales para que js/entrada.js la pueda importar sin arrastrar la cadena de módulos de la interfaz: aquí se comprueba
// que esos literales coinciden con las constantes de cada módulo y que la entrada usa lo mismo que sbInit (supabase-js, tope de espera).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read,grafoModulos} from './lib.mjs';

const HOJA=read('js/cuenta/claves-cuenta.js');
// la hoja, evaluada sin window (como en Node): solo literales
const H=new Function(HOJA.replace(/^export\s*\{[^}]*\};?\s*$/m,'')+';return {SYNC_KEYS,SPKEY,SB_URL,SB_KEY};')();
// constante de un módulo: const NOMBRE='valor' (también dentro de una declaración con varias)
const cte=(f,n)=>{const m=new RegExp('(?:const|,)\\s*'+n+"\\s*=\\s*'([^']+)'").exec(read(f));assert.ok(m,'no se encuentra '+n+' en '+f);return m[1];};

test('SYNC_KEYS de la hoja coincide con las constantes de cada módulo y no lleva módulos ni fichas',()=>{
  const k=f=>cte(...f);
  assert.deepEqual(H.SYNC_KEYS,{
    tracker:k(['js/nucleo/utilidades-iniciales.js','KEY']),bestiario:k(['js/nucleo/utilidades-iniciales.js','BKEY']),
    grupo:k(['js/compendio/modulos.js','PKEY']),encuentros:k(['js/compendio/modulos.js','EKEY']),
    tablas:k(['js/compendio/tablas.js','TKEY']),preferencias:k(['js/nucleo/impresion.js','PREFKEY']),
    tiradas:k(['js/dados/historial-tiradas.js','HISTKEY']),objetos:k(['js/mapas/objetos-propios.js','COPIASKEY'])});   // el historial de tiradas es un bloque de la cuenta (supabase/tiradas.sql admite la clave)
  // las dos que se quitan siguen siendo claves de sus módulos (la restricción de datos_usuario las admite)
  assert.match(HOJA,new RegExp("modulos:'"+cte('js/compendio/modulos.js','MKEY')+"'"));
  assert.match(HOJA,new RegExp("fichas:'"+cte('js/personajes/personajes-motor.js','PJKEY')+"'"));
});

test('SPKEY y SYNC_KEYS solo se definen en la hoja: la cuenta y los datos personales la importan',()=>{
  assert.equal(H.SPKEY,'combat-sync-v2');
  const cc=read('js/cuenta/campanas-cuentas-y-sincronizacion.js'),dp=read('js/cuenta/datos-personales.js');
  assert.match(cc,/import \{[^}]*\bSYNC_KEYS\b[^}]*\} from '\.\/claves-cuenta\.js'/);
  assert.match(cc,/export \{[^}]*\bSYNC_KEYS\b/,'campanas-cuentas-y-sincronizacion.js reexporta SYNC_KEYS');
  assert.match(dp,/import \{SPKEY\} from '\.\/claves-cuenta\.js'/);
  for(const [f,t] of [['campanas',cc],['datos-personales',dp]]){assert.doesNotMatch(t,/const SYNC_KEYS\s*=/,f);assert.doesNotMatch(t,/const SPKEY\s*=/,f);}
  assert.match(H.SB_KEY,/^sb_publishable_/);assert.match(H.SB_URL,/^https:\/\/[a-z0-9]+\.supabase\.co$/);
});

test('la hoja de claves no importa nada y la entrada solo importa la hoja (nada de la cadena de la interfaz)',()=>{
  assert.doesNotMatch(HOJA,/^\s*import\b/m);
  assert.deepEqual(grafoModulos('js/entrada.js'),['js/cuenta/claves-cuenta.js']);
  assert.doesNotMatch(read('js/entrada.js'),/import\((?!'\.\/main\.js'\))/,'la entrada solo importa js/main.js de forma dinámica');
});

test('la entrada carga el mismo supabase-js que sbInit, con integridad, y espera como mucho LA_TOPE',()=>{
  const cc=read('js/cuenta/campanas-cuentas-y-sincronizacion.js'),en=read('js/entrada.js');
  const sdk=t=>{const m=/\.src='(https:\/\/[^']*supabase-js[^']*)';s\.integrity='(sha384-[^']+)'/.exec(t);assert.ok(m,'sin supabase-js con integridad');return [m[1],m[2]];};
  assert.deepEqual(sdk(en),sdk(cc));
  const tope=t=>+(/const (?:LA_)?TOPE=(\d+)/.exec(t)||[])[1];
  assert.ok(tope(en)>0);assert.equal(tope(en),tope(cc));
  // un solo cliente: sbInit reutiliza el de la entrada
  assert.match(en,/window\.__SB=window\.supabase\.createClient\(/);
  assert.match(cc,/SB=window\.__SB\|\|window\.supabase\.createClient\(/);
});
