// Personajes con dueño que se unen a una campaña sin copiarse (supabase/personajes.sql).
// Comprobaciones estáticas del SQL (patrón de campanas.test.mjs y modulos-dm.test.mjs); el comportamiento real se prueba
// aplicando el SQL en PostgreSQL con roles de Supabase.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const SQL=read('supabase/personajes.sql');
// función completa: cabecera y cuerpo (plpgsql acaba en «end $$;», sql en «$$;» a principio de línea)
const fn=n=>{const m=SQL.match(new RegExp(`create or replace function public\\.${n}\\([\\s\\S]*?(?:\\bend \\$\\$;|\\n\\$\\$;)`));assert.ok(m,'falta la función '+n);return m[0];};
const pol=(n,t)=>{const m=SQL.match(new RegExp(`create policy "${n}" on public\\.${t}([\\s\\S]*?);\\n`));assert.ok(m,'falta la política «'+n+'» en '+t);return m[1];};
const politicas=t=>[...SQL.matchAll(new RegExp(`create policy "([^"]+)" on public\\.${t}\\b`,'g'))].map(m=>m[1]).sort();
const VISTA=(SQL.match(/create view public\.personajes_companeros[\s\S]*?;\n/)||[''])[0];

test('personajes.sql: se aplica después de oneshot.sql y modulos-dm.sql, sin migración y avisando de lo que elimina',()=>{
  const cab=SQL.slice(0,SQL.indexOf('create table'));
  assert.match(cab,/DESPUÉS de[\s\S]*?oneshot\.sql[\s\S]*?modulos-dm\.sql/);
  assert.match(cab,/No hay migración/);
  assert.match(cab,/La editan: el dueño, el máster[\s\S]*?y el DM que lo creó/,'la cabecera dice quién edita');
  for(const p of ['leer los de mi campaña','el master crea','el master edita todo, el jugador lo que se le abre','el master borra','el jugador crea su diario','el jugador edita su diario'])
    assert.ok(cab.includes('«'+p+'»'),'la cabecera no dice que se rehace «'+p+'»');
  assert.doesNotMatch(SQL,/insert into public\.personajes/,'nada de migrar datos');
  assert.doesNotMatch(SQL,/\r\n/,'finales de línea LF');
});

test('personajes.sql: la tabla, con RLS, dueño, campaña opcional, estado y límite de tamaño',()=>{
  const tablas=[...SQL.matchAll(/create table if not exists public\.(\w+)/g)].map(m=>m[1]);
  assert.deepEqual(tablas,['personajes']);
  assert.match(SQL,/alter table public\.personajes enable row level security/);
  assert.match(SQL,/id\s+text primary key check \(id ~ '\^\[a-z0-9\]/,'el id es el de la ficha y vale como clave «dia:<id>»');
  assert.match(SQL,/dueno_id\s+uuid not null references auth\.users on delete cascade/);
  assert.match(SQL,/creado_por\s+uuid not null default auth\.uid\(\),/,'creado_por sin cascada: borrar al DM no borra el personaje del jugador');
  assert.match(SQL,/campana_id\s+uuid references public\.campanas on delete set null/,'al borrar la campaña el personaje queda libre');
  assert.match(SQL,/estado\s+text not null default 'activo' check \(estado in \('activo','retirado'\)\)/);
  assert.match(SQL,/borrado\s+boolean not null default false/);
  assert.match(SQL,/version\s+integer not null default 1/);
  assert.match(SQL,/octet_length\(valor::text\) < 2000000/,'menos de 2 MB por ficha');
  assert.match(SQL,/revoke all on public\.personajes from anon/);
  assert.match(SQL,/grant select, insert, update, delete on public\.personajes to authenticated/);
});

test('personajes.sql: el disparador — una sola campaña, abierta, dueño miembro, creado_por fijo, dueño protegido y límite',()=>{
  const f=fn('proteger_personaje');
  assert.doesNotMatch(f,/security definer/,'corre como quien llama: si no, current_user deja de ser authenticated');
  assert.match(f,/set search_path = ''/);
  // de una campaña a otra nunca; la regla va antes de la salida para el editor SQL
  const iOtra=f.indexOf("raise exception 'El personaje ya está en otra campaña"),iSale=f.indexOf("if current_user not in ('authenticated','anon') then return new; end if;");
  assert.ok(iOtra>0&&iSale>iOtra,'la regla de una sola campaña vale también fuera de la web');
  assert.match(f,/old\.campana_id is not null and new\.campana_id is not null and new\.campana_id <> old\.campana_id/);
  // unir: campaña abierta y dueño miembro (o lo hace su máster)
  assert.match(f,/if not public\.campana_abierta\(new\.campana_id\) then\s+raise exception/);
  assert.match(f,/public\.rol_en\(new\.campana_id\) is distinct from 'master'\s+and not exists \(select 1 from public\.miembros_campana\s+where campana_id = new\.campana_id and user_id = new\.dueno_id\)/);
  assert.match(f,/unir := new\.campana_id is not null and \(old\.campana_id is null or new\.dueno_id <> old\.dueno_id\)/,'unir y cambiar de dueño estando unido pasan por las comprobaciones');
  // unir quien no es el dueño (el DM que lo creó): máster de la campaña de destino y dueño miembro de ella o jugador suyo
  assert.match(f,/if tg_op = 'UPDATE' and old\.dueno_id <> yo then\s+if public\.rol_en\(new\.campana_id\) is distinct from 'master' then\s+raise exception[\s\S]*?if not public\.es_mi_jugador\(new\.dueno_id\)\s+and not exists \(select 1 from public\.miembros_campana\s+where campana_id = new\.campana_id and user_id = new\.dueno_id\) then\s+raise exception/,'el DM creador solo une a una campaña suya y a un jugador suyo o de ella');
  assert.ok(f.indexOf("if tg_op = 'UPDATE' and old.dueno_id <> yo then")>f.indexOf('if unir then'),'esa comprobación va dentro de unir (tras la de campaña abierta)');
  // quitar: el dueño, o el máster de esa campaña con ella abierta (al DM creador no le basta haberlo creado)
  assert.match(f,/if old\.campana_id is not null and new\.campana_id is null and old\.dueno_id <> yo\s+and not \(public\.rol_en\(old\.campana_id\) = 'master' and public\.campana_abierta\(old\.campana_id\)\) then\s+raise exception/);
  // campos fijos
  assert.match(f,/new\.id := old\.id; new\.creado_por := old\.creado_por;/);
  assert.match(f,/new\.creado_por := yo;/,'creado_por lo pone la base de datos');
  assert.match(f,/new\.version := old\.version \+ 1;/);
  // estado: solo el máster
  assert.match(f,/new\.estado is distinct from old\.estado and public\.rol_en\(old\.campana_id\) is distinct from 'master' then\s+new\.estado := old\.estado;/);
  // dueño: el actual, o el DM que lo creó (a sí mismo o a un jugador suyo)
  assert.match(f,/if old\.dueno_id = yo then[\s\S]*?elsif old\.creado_por = yo and public\.es_dm\(\) then[\s\S]*?public\.es_mi_jugador\(new\.dueno_id\)[\s\S]*?else\s+raise exception/);
  // límite y upsert
  assert.equal((f.match(/\(select count\(\*\) from public\.personajes where dueno_id = new\.dueno_id\) >= 200 then/g)||[]).length,2,'límite de 200 al crear y al cambiar de dueño');
  assert.match(f,/if exists \(select 1 from public\.personajes where id = new\.id\) then return new; end if;/,'un upsert de uno que ya existe no devuelve el estado a activo');
  assert.match(SQL,/drop trigger if exists proteger_personaje on public\.personajes;\ncreate trigger proteger_personaje before insert or update on public\.personajes/);
});

test('personajes.sql: funciones definer con search_path, sin abrirse a todos y mirando solo al que llama',()=>{
  const fns=[...SQL.matchAll(/create or replace function public\.(\w+)\(([^)]*)\)[\s\S]*?\$\$/g)];
  assert.ok(fns.length>=8);
  for(const m of fns){
    assert.match(m[0],/set search_path = ''/,`${m[1]} sin search_path`);
    if(/returns trigger/.test(m[0]))continue;
    assert.match(SQL,new RegExp(`revoke all on function public\\.${m[1]}\\([^)]*\\) from public;`),`${m[1]} sin revoke`);
    assert.match(SQL,new RegExp(`grant execute on function public\\.${m[1]}\\([^)]*\\) to authenticated;`),`${m[1]} sin grant a authenticated`);
  }
  assert.doesNotMatch(SQL,/grant[^;]*\banon\b/,'nada se abre a anon');
  const def=fns.filter(m=>/security definer/.test(m[0])).map(m=>m[1]).sort();
  assert.deepEqual(def,['es_dueno_diario','es_mi_jugador','master_de_pj','tiene_pj_en']);
  const t=fn('tiene_pj_en');
  assert.match(t,/tiene_pj_en\(cid uuid\) returns boolean\s+language plpgsql stable security definer set search_path = ''/);
  assert.match(t,/campana_id = cid and dueno_id = auth\.uid\(\) and not borrado/);
  const mp=fn('master_de_pj');
  assert.match(mp,/master_de_pj\(pid text\) returns boolean/);
  assert.match(mp,/p\.id = pid and m\.user_id = auth\.uid\(\) and m\.rol = 'master'/);
  const mj=fn('es_mi_jugador');
  assert.match(mj,/from public\.dms where user_id = auth\.uid\(\)/,'solo un DM tiene jugadores');
  assert.match(mj,/from public\.jugadores_dm where jugador_id = j and dm_id = auth\.uid\(\)/);
  assert.match(mj,/where m\.user_id = j and c\.master_id = auth\.uid\(\)/);
  // es_dueno_diario: misma firma, ahora sobre personajes
  const d=fn('es_dueno_diario');
  assert.match(d,/es_dueno_diario\(cid uuid, k text\) returns boolean\s+language sql stable security definer set search_path = ''/);
  assert.match(d,/k like 'dia:%'/);
  assert.match(d,/from public\.personajes p\s+where p\.id = substr\(k, 5\)\s+and p\.campana_id = cid\s+and p\.dueno_id = \(select auth\.uid\(\)\)\s+and not p\.borrado/);
  assert.doesNotMatch(d,/fch:|perfiles|datos_campana/,'ya no se deduce de fch:/pj:');
  assert.match(SQL,/grant execute on function public\.es_dueno_diario\(uuid, text\) to authenticated;/);
});

test('personajes.sql: RLS — la ficha completa solo para dueño, creador y máster de su campaña',()=>{
  assert.deepEqual(politicas('personajes'),['borrar el dueno o quien lo creo','crear los mios o para mis jugadores','editar el dueno o el master','leer mis personajes y los de mis campañas']);
  const l=pol('leer mis personajes y los de mis campañas','personajes');
  assert.match(l,/for select to authenticated\s+using \(dueno_id = \(select auth\.uid\(\)\)\s+or creado_por = \(select auth\.uid\(\)\)\s+or public\.rol_en\(campana_id\) = 'master'\);?$/);
  assert.doesNotMatch(l,/tiene_pj_en|es_miembro|'jugador'/,'los compañeros no leen la ficha completa');
  const c=pol('crear los mios o para mis jugadores','personajes');
  assert.match(c,/for insert to authenticated\s+with check \(dueno_id = \(select auth\.uid\(\)\) or public\.es_mi_jugador\(dueno_id\)\)/);
  const e=pol('editar el dueno o el master','personajes');
  assert.match(e,/for update to authenticated\s+using \(dueno_id = \(select auth\.uid\(\)\)\s+or \(creado_por = \(select auth\.uid\(\)\) and public\.es_dm\(\)\)\s+or \(public\.rol_en\(campana_id\) = 'master' and public\.campana_abierta\(campana_id\)\)\)/,'el máster solo escribe con la campaña abierta; el DM que lo creó, siempre');
  assert.match(e,/with check \(dueno_id = \(select auth\.uid\(\)\)\s+or creado_por = \(select auth\.uid\(\)\)\s+or campana_id is null\s+or \(public\.rol_en\(campana_id\) = 'master' and public\.campana_abierta\(campana_id\)\)\)$/,'el with check admite al creador (y al DM que lo creó)');
  const b=pol('borrar el dueno o quien lo creo','personajes');
  assert.match(b,/for delete to authenticated\s+using \(dueno_id = \(select auth\.uid\(\)\)\s+or \(creado_por = \(select auth\.uid\(\)\) and public\.es_dm\(\)\)\)/);
});

test('personajes.sql: la vista de compañeros solo da nombre, retrato, clase, nivel y PG',()=>{
  assert.ok(VISTA,'falta la vista personajes_companeros');
  assert.match(SQL,/drop view if exists public\.personajes_companeros;\ncreate view/);
  assert.match(VISTA,/with \(security_barrier = true, security_invoker = false\)/);
  // columnas: exactamente estas, y la ficha nunca entera
  const sel=VISTA.match(/as\s+select ([\s\S]*?)\s+from public\.personajes p/);assert.ok(sel);
  assert.deepEqual(sel[1].split(/,\s*(?![^()]*\))/).map(s=>s.trim()),['p.id','p.campana_id','p.dueno_id','p.estado','public.resumen_companero(p.valor) as resumen']);
  assert.doesNotMatch(VISTA,/p\.\*|\bvalor\b(?!\))/,'la vista no expone valor');
  // filtro: unido, vivo, y yo soy el máster o tengo un personaje unido
  assert.match(VISTA,/where p\.campana_id is not null\s+and not p\.borrado\s+and \(public\.rol_en\(p\.campana_id\) = 'master'\s+or \(public\.rol_en\(p\.campana_id\) = 'jugador' and public\.tiene_pj_en\(p\.campana_id\)\)\)/);
  // el resumen: solo estas claves
  const r=fn('resumen_companero');
  assert.doesNotMatch(r,/security definer/);
  assert.match(r,/immutable/);
  const raiz=r.slice(r.lastIndexOf('select jsonb_build_object('));
  const claves=[...raiz.matchAll(/^\s{4}'(\w+)',/gm)].map(m=>m[1]);
  assert.deepEqual(claves,['nombre','ret','clases','nivel','pg']);
  assert.match(raiz,/'tok', public\.pj_imagen\(v->'ret'->'tok', 60000\)/);
  assert.match(raiz,/'img', public\.pj_imagen\(v->'ret'->'img', 260000\)/);
  assert.doesNotMatch(raiz,/'est'|v->'ret'\)|'car'[^>]|'inventario'|'notas'|'conjuros'|'dm'/,'nada más de la ficha');
  assert.match(raiz,/'cur',[\s\S]*?'max',\s+mx\.maximo,\s+'temp',/);
  // PG máximos como hpMax(): dado + mod. de Con (mínimo 1), pgn por nivel y Duro
  assert.match(r,/greatest\(1, hp \+ floor\(\(public\.pj_num\(v->'car'->'con', 1, 30, 10\) - 10\) \/ 2\.0\)::integer\)/);
  assert.match(r,/nivel \* public\.pj_num\(v->'pgn', 0, 5, 0\)/);
  assert.match(r,/lower\(btrim\(dt\.x #>> '\{\}'\)\) = 'duro'[\s\S]*?then 2 \* nivel/);
  // permisos: solo lectura (una vista simple sería actualizable con los permisos de su dueño)
  assert.match(SQL,/revoke all on public\.personajes_companeros from public, anon, authenticated;\ngrant select on public\.personajes_companeros to authenticated;/);
  assert.doesNotMatch(SQL,/grant[^;]*(insert|update|delete)[^;]*on public\.personajes_companeros/);
});

test('personajes.sql: datos_campana exige personaje unido para leer y campaña abierta para que escriba el jugador',()=>{
  assert.deepEqual(politicas('datos_campana'),['el jugador crea su diario','el jugador edita su diario','el master borra','el master crea','el master edita todo, el jugador lo que se le abre','leer los de mi campaña']);
  for(const n of politicas('datos_campana'))assert.match(SQL,new RegExp(`drop policy if exists "${n}" on public\\.datos_campana;\\ncreate policy "${n}"`),'«'+n+'» no se puede volver a ejecutar');
  const l=pol('leer los de mi campaña','datos_campana');
  assert.match(l,/public\.rol_en\(campana_id\) = 'master'\s+or \(public\.rol_en\(campana_id\) = 'jugador' and public\.tiene_pj_en\(campana_id\) and \(/,'sin personaje unido el jugador no lee nada');
  assert.doesNotMatch(l,/'fch:%'/,'las fichas ya no se leen de datos_campana');
  assert.match(l,/clave like 'hb:%'/,'las reglas homebrew del máster');
  for(const k of ["clave like 'pj:%'","clave like 'pub:%'","clave = 'cfg:permisos'","clave = 'cfg:reloj'","public.es_dueno_diario(campana_id, clave)"])assert.ok(l.includes(k),'falta '+k);
  assert.match(l,/clave like 'nota:%' and coalesce\(valor->>'visibilidad', 'dm'\) = any \(array\['jugadores','enlace'\]\)/);
  assert.match(l,/clave like 'grp:%' and coalesce\(valor->>'tipo', ''\) = 'jugadores'/);
  assert.doesNotMatch(l,/'enc:%'|'dmn:%'/,'encuentros y notas del DM, solo para el máster');
  // escritura del jugador: siempre con la campaña abierta
  const cd=pol('el jugador crea su diario','datos_campana'),ed=pol('el jugador edita su diario','datos_campana'),ab=pol('el master edita todo, el jugador lo que se le abre','datos_campana');
  assert.match(cd,/with check \(public\.rol_en\(campana_id\) = 'jugador' and public\.campana_abierta\(campana_id\)\s+and public\.es_dueno_diario\(campana_id, clave\)\)/);
  assert.equal((ed.match(/public\.rol_en\(campana_id\) = 'jugador' and public\.campana_abierta\(campana_id\)\s+and public\.es_dueno_diario\(campana_id, clave\)/g)||[]).length,2,'using y with check');
  assert.equal((ab.match(/editable_jugador\s+and public\.campana_abierta\(campana_id\) and public\.tiene_pj_en\(campana_id\)/g)||[]).length,2,'using y with check');
  // el máster escribe siempre (resumen de un one-shot cerrado)
  assert.match(pol('el master crea','datos_campana'),/with check \(public\.rol_en\(campana_id\) = 'master'\)$/);
  assert.match(pol('el master borra','datos_campana'),/using \(public\.rol_en\(campana_id\) = 'master'\)$/);
  assert.match(ab,/using \(public\.rol_en\(campana_id\) = 'master'\s+or/);
});

test('personajes.sql: ninguna política consulta miembros_campana directamente ni se abre a anon',()=>{
  const pols=[...SQL.matchAll(/create policy[\s\S]*?;\n/g)].map(m=>m[0]);
  assert.equal(pols.length,10);
  for(const p of pols){
    assert.doesNotMatch(p,/from public\.(miembros_campana|personajes)\b/,'una política consulta una tabla con RLS: usa las funciones');
    assert.doesNotMatch(p,/to[^;]*\banon\b/,'política abierta a anon');
  }
  assert.doesNotMatch(VISTA,/from public\.miembros_campana/);
});
