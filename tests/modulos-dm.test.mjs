// Módulos de la casa por DM (supabase/modulos-dm.sql): lo que un DM tiene activado lo ven todos sus jugadores, solo lo público y sin escribir.
// Comprobaciones estáticas del SQL, de la función crear-jugador y del cliente (patrón de campanas.test.mjs y dm-sql.test.mjs).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const SQL=read('supabase/modulos-dm.sql');
const FN=read('supabase/functions/crear-jugador/index.ts');
const SYNC=read('js/cuenta/campanas-cuentas-y-sincronizacion.js');
const pol=n=>{const m=SQL.match(new RegExp(`create policy "${n}" on public\\.(\\w+)([\\s\\S]*?);\\n`));assert.ok(m,'falta la política «'+n+'»');return {tabla:m[1],txt:m[2]};};

test('modulos-dm.sql: las dos tablas, con RLS, claves y límites',()=>{
  const tablas=[...SQL.matchAll(/create table if not exists public\.(\w+)/g)].map(m=>m[1]).sort();
  assert.deepEqual(tablas,['jugadores_dm','modulos_dm']);
  for(const t of tablas)assert.match(SQL,new RegExp(`alter table public\\.${t} enable row level security`),`${t} sin RLS`);
  assert.match(SQL,/dm_id\s+uuid not null default auth\.uid\(\) references auth\.users on delete cascade/);
  assert.match(SQL,/nivel\s+text not null check \(nivel in \('publico','dm'\)\)/);
  assert.match(SQL,/primary key \(dm_id, id\)/);
  assert.match(SQL,/check \(octet_length\(datos::text\) < 2000000\)/,'menos de 2 MB por fila');
  assert.match(SQL,/>= 400 then\s+raise exception/,'como mucho 400 trozos por DM');
  // el upsert dispara el BEFORE INSERT aunque acabe actualizando: el límite solo cuenta trozos nuevos de verdad
  assert.match(SQL,/if tg_op = 'INSERT'\s+and not exists \(select 1 from public\.modulos_dm where dm_id = new\.dm_id and id = new\.id\)\s+and \(select count\(\*\) from public\.modulos_dm where dm_id = new\.dm_id\) >= 400 then/,'un DM con 400 trozos puede reescribir los suyos');
  // se puede volver a ejecutar: función con create or replace y trigger con drop if exists
  assert.match(SQL,/create or replace function public\.proteger_modulo_dm\(\)/);
  assert.match(SQL,/drop trigger if exists proteger_modulo_dm on public\.modulos_dm;\ncreate trigger proteger_modulo_dm before insert or update on public\.modulos_dm/);
  assert.match(SQL,/--\s+delete from public\.jugadores_dm\n--\s+where jugador_id = /,'cómo desvincular a mano a un jugador de un DM (comentado: no se ejecuta)');
  assert.match(SQL,/primary key \(jugador_id, dm_id\)/);
  assert.doesNotMatch(SQL,/user_metadata|raw_user_meta_data/,'los permisos no salen de los metadatos del usuario');
  assert.match(SQL,/revoke all on public\.modulos_dm from anon/);
  assert.match(SQL,/revoke all on public\.jugadores_dm from anon/);
});

test('modulos-dm.sql: el DM lee y escribe lo suyo; el jugador solo LEE lo público de sus DM',()=>{
  const dm=pol('el dm lo suyo');
  assert.equal(dm.tabla,'modulos_dm');
  assert.match(dm.txt,/for all to authenticated\s+using \(dm_id = \(select auth\.uid\(\)\) and public\.es_dm\(\)\)\s+with check \(dm_id = \(select auth\.uid\(\)\) and public\.es_dm\(\)\)/);
  const jug=pol('el jugador lee lo publico de sus dm');
  assert.equal(jug.tabla,'modulos_dm');
  assert.match(jug.txt,/for select to authenticated\s+using \(nivel = 'publico' and public\.es_jugador_de\(dm_id\)\)/);
  // ninguna otra política de modulos_dm: nadie más escribe
  const todas=[...SQL.matchAll(/create policy "([^"]+)" on public\.modulos_dm/g)].map(m=>m[1]).sort();
  assert.deepEqual(todas,['el dm lo suyo','el jugador lee lo publico de sus dm']);
  // jugadores_dm: solo lectura de las propias filas; nada de escritura desde la web
  const v=pol('ver mis vinculos');
  assert.equal(v.tabla,'jugadores_dm');
  assert.match(v.txt,/for select to authenticated\s+using \(jugador_id = \(select auth\.uid\(\)\) or dm_id = \(select auth\.uid\(\)\)\)/);
  assert.deepEqual([...SQL.matchAll(/create policy "([^"]+)" on public\.jugadores_dm/g)].map(m=>m[1]),['ver mis vinculos']);
  assert.doesNotMatch(SQL,/grant[^;]*(insert|update|delete)[^;]*on public\.jugadores_dm to authenticated/i);
});

test('modulos-dm.sql: es_jugador_de mira jugadores_dm y las campañas del DM (master_id), con search_path y sin abrirse a todos',()=>{
  const f=SQL.match(/create or replace function public\.es_jugador_de\(dm uuid\)[\s\S]*?end \$\$;/);assert.ok(f,'falta es_jugador_de');
  assert.match(f[0],/security definer set search_path = ''/);
  assert.match(f[0],/from public\.jugadores_dm where jugador_id = auth\.uid\(\) and dm_id = dm/);
  assert.match(f[0],/from public\.miembros_campana m join public\.campanas c on c\.id = m\.campana_id\s+where m\.user_id = auth\.uid\(\) and c\.master_id = dm/);
  assert.match(f[0],/from public\.dms where user_id = dm/,'el DM tiene que seguir teniendo la marca');
  assert.match(SQL,/revoke all on function public\.es_jugador_de\(uuid\) from public;/);
  assert.match(SQL,/grant execute on function public\.es_jugador_de\(uuid\) to authenticated;/);
  // las políticas no consultan miembros_campana directamente (recursión): lo hace la función
  for(const p of SQL.matchAll(/create policy[\s\S]*?;\n/g))assert.doesNotMatch(p[0],/from public\.miembros_campana/);
  assert.match(SQL,/delete from public\.datos_campana where clave like 'modc\.%';/,'se retira el canal anterior por campaña');
  assert.doesNotMatch(SQL,/@/,'ningún correo en un repositorio público');
});

test('crear-jugador liga al jugador nuevo con el DM que lo crea (jugadores_dm) y, si falla, lo dice en «aviso»',()=>{
  const iCrea=FN.indexOf('createUser'),iLiga=FN.indexOf("admin.from('jugadores_dm').insert({ jugador_id: nuevo.user.id, dm_id: u.user.id })");
  assert.ok(iCrea>0&&iLiga>iCrea,'inserta en jugadores_dm después de crear la cuenta, con la clave de servicio (admin) y el DM llamante');
  assert.match(FN,/if \(eDm\) \{[\s\S]*?aviso = aviso \?/);
  assert.match(FN,/\.\.\.\(aviso \? \{ aviso \} : \{\}\)/);
  assert.doesNotMatch(FN.slice(iLiga-200,iLiga+200),/user_metadata/);
});

test('cliente: el DM sube en trozos separados por nivel y retira lo que sobra; solo con la marca DM',()=>{
  assert.match(SYNC,/const mdmPuedeSubir=\(\)=>mdbOn\(\)&&MDB\.listo&&SB_DM===true&&!Store\.campaigns\.vista\(\);/);
  assert.match(SYNC,/if\(tam\+n>1400000\)vuelca\(\)/,'trozos de menos de 1,4 MB');
  assert.match(SYNC,/pre=\(nivel==='publico'\?'p\.':'d\.'\)\+mdbSlug\(md\.id\)\+'\.'\+t\+'\.'/,'id del trozo: <p|d>.<módulo>.<tipo>.<n>');
  assert.match(SYNC,/upsert\(\{dm_id:yo,id,nivel:v\.nivel,datos:v\.datos\},\{onConflict:'dm_id,id'\}\)/);
  assert.match(SYNC,/from\('modulos_dm'\)\.delete\(\)\.eq\('dm_id',yo\)\.in\('id',sobran/,'retira los trozos obsoletos');
  // un trozo rechazado no aborta: se retira lo que sobra ANTES de subir, cada trozo se intenta y al final se avisa del primer error
  const sub=SYNC.match(/async function mdmSubir\(\)\{[\s\S]*?\n\}/);assert.ok(sub,'falta mdmSubir');
  assert.ok(sub[0].indexOf(".delete().eq('dm_id',yo)")<sub[0].indexOf('.upsert('),'borra los sobrantes antes de subir');
  assert.match(sub[0],/if\(error\)\{err1=err1\|\|error;delete hs\[id\];continue;\}/,'sigue con los demás trozos');
  assert.match(sub[0],/if\(err1\)throw err1;/,'avisa del primer error al final');
  assert.doesNotMatch(sub[0],/\.limit\(/,'el índice no depende del máximo de 1000 filas de PostgREST');
  assert.match(SYNC,/if\(n>1400000\)\{console\.warn\([^\n]*continue;\}/,'un elemento que no cabe en un trozo se omite con aviso');
  // lo público: los tipos de MC_TIPOS sin objetos mágicos y las criaturas reducidas; lo demás, para el DM
  assert.match(SYNC,/const MC_TIPOS=\['conjuros','objetos','clases','rasgos','especies','dotes','trasfondos','reglas'\];/);
  assert.match(SYNC,/const vis=modJugG\(md\);/,'el DM decide módulo a módulo qué ven sus jugadores');
  assert.match(SYNC,/if\(!vis\)\{pon\('dm',/,'lo que el DM no deja ver no sale de su cuenta');
  assert.match(SYNC,/pon\('publico',md,t,items\.filter\(x=>x\.k!=='magico'\)/);
  assert.match(SYNC,/pon\('publico',md,t,items\.map\(x=>mdmReducida\(/);
  assert.match(SYNC,/pon\(MC_TIPOS\.includes\(t\)\?'publico':'dm'/,'tablas y tipos nuevos: solo para el DM');
  // se sube al cambiar los módulos (mdbSubirPronto) y al bajar la cuenta
  assert.match(SYNC,/function mdbSubirPronto\(\)\{[^\n]*mdmSubirPronto\(\);\}/);
  assert.doesNotMatch(SYNC,/mcPublicar|mcBajar|'modc\|'/,'el canal anterior por campaña ya no se usa');
});

test('cliente: de una criatura, al jugador solo le llega nombre, inglés, tipo, tamaño, token y página',()=>{
  const m=SYNC.match(/const mdmReducida=c=>\{const r=\{n:String\(c\.n\|\|''\)\};for\(const f of (\[[^\]]*\])\)/);assert.ok(m,'falta mdmReducida');
  const campos=JSON.parse(m[1].replace(/'/g,'"'));
  assert.deepEqual(campos,['en','ty','sz','pg','tok']);
  for(const no of ['ac','hp','cr','ab','sv','a','t','l','r','b','sp','sk','se','im','re','vu'])assert.ok(!campos.includes(no),no+' no es público');
  // el jugador lo vuelve a reducir al bajarlo y lo marca para verlo censurado
  assert.match(SYNC,/v\.t==='criaturas'\?v\.items\.filter\(c=>c&&c\.n\)\.map\(c=>\(\{\.\.\.mdmReducida\(c\),_cen:1\}\)\)/);
});

test('cliente: el jugador baja lo público de sus DM a IndexedDB (moddm|<dm>) y mcCompartidos lo suma',()=>{
  // el índice, por rangos (sin depender del máximo de 1000 de PostgREST) y sin las filas propias del DM
  assert.match(SYNC,/from\('modulos_dm'\)\.select\('dm_id,id,actualizado',\{count:'exact'\}\)\.eq\('nivel','publico'\)\.neq\('dm_id',yo\)\.order\('dm_id'\)\.order\('id'\)/);
  const pag=SYNC.match(/async function mdmPaginas\(q,max=\d+\)\{[\s\S]*?\n\}/);assert.ok(pag,'falta mdmPaginas');
  assert.match(pag[0],/q\(\)\.range\(out\.length,out\.length\+999\)/);
  assert.match(pag[0],/completo:total!=null&&out\.length===total/);
  const baj=SYNC.match(/async function mdmBajar\(\)\{[\s\S]*?\n\}/);assert.ok(baj,'falta mdmBajar');
  assert.doesNotMatch(baj[0],/\.limit\(/);
  assert.match(baj[0],/completo&&!por\[k\.slice\(6\)\]/,'con el índice cortado no se borra lo bajado de un DM');
  assert.match(baj[0],/if\(!completo\)for\(const id in prev\)if\(!\(id in horas\)\)filas\[id\]=prev\[id\];/,'ni sus trozos que no ha traído');
  assert.match(SYNC,/from\('modulos_dm'\)\.select\('id,datos,actualizado'\)\.eq\('dm_id',dm\)\.eq\('nivel','publico'\)\.in\('id'/);
  assert.match(SYNC,/const k='moddm\|'\+dm/);
  assert.match(SYNC,/await Promise\.race\(\[tokGuardar\(poner\)/);
  assert.match(SYNC,/MDM\.vig=setInterval\(\(\)=>\{if\(MARCAS\.ok\)return;if\(!document\.hidden\)mdmBajar\(\);\},60000\);/,'sin las marcas (supabase/marcas.sql), se refresca cada minuto');
  assert.match(SYNC,/if\(SB_DM\)mdmSubirPronto\(\);\n\s*if\(!\(await mdmBajar\(\)\)/,'al iniciar sesión (dmCarga)');
  const f=SYNC.match(/function mcCompartidos\(\)\{[\s\S]*?\n\}/);assert.ok(f);
  assert.match(f[0],/if\(Store\.campaigns\.vista\(\)\|\|!\(esJug\(\)\|\|SB_DM===false\)\)return \[\];/);
  assert.match(f[0],/const yo=SB_USER&&SB_USER\.id;if\(!yo\)return \[\];/,'sin sesión no se sabe de quién es lo bajado: nada');
  assert.match(f[0],/for\(const v of mdmEntradas\(\)\)/,'no recorre TOKC entero en cada llamada');
  assert.match(SYNC,/function mdmEntradas\(\)\{[\s\S]{0,300}?k\.startsWith\('moddm\|'\)/);
  assert.match(SYNC,/const firma=MDM\.ver\+'\|'\+TOKC\.size;/);
  assert.match(SYNC,/TOKC\.set\(k,\{\.\.\.v,lista:mdmLista\(v\.filas\)\}\);\n\s*MDM\.ver\+\+;/,'al bajar se invalida la caché');
  assert.match(f[0],/v\.u!==yo\|\|v\.dm===yo/,'lo bajado con otra cuenta no vale');
  // las criaturas compartidas entran en el bestiario (MODCR) y salen censuradas
  assert.match(read('js/compendio/modulos.js'),/MODCR=\[\.\.\.activeMods\(\),\.\.\.\(\(\)=>\{try\{return mcCompartidos\(\);\}catch\{return \[\];\}\}\)\(\)\]/);
  assert.match(read('js/compendio/bestiario-datos.js'),/const crCensurada=m=>\{try\{if\(Store\.campaigns\.rol\(\)==='jugador'\)return true;\}catch\{\}return !!\(m&&m\._cen\);\};/);
});
