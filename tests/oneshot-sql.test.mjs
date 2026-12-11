// Comprobaciones estáticas de los one-shots y las campañas cerradas (supabase/oneshot.sql), mismas reglas que campanas.sql.
// El comportamiento real se prueba aplicando el SQL en PostgreSQL con roles de Supabase.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';

const sql=read('supabase/oneshot.sql');
const fn=n=>(sql.match(new RegExp(`create or replace function public\\.${n}\\([\\s\\S]*?\\bend \\$\\$;`))||[''])[0];   // cabecera y cuerpo completos

test('oneshot: campanas gana tipo, estado y fecha de cierre, con valores por defecto y checks',()=>{
  assert.match(sql,/add column if not exists tipo\s+text not null default 'campana' check \(tipo in \('campana','oneshot'\)\)/);
  assert.match(sql,/add column if not exists estado text not null default 'abierta' check \(estado in \('abierta','cerrada'\)\)/);
  assert.match(sql,/add column if not exists cerrada timestamptz/);
});

test('oneshot: las funciones security definer fijan search_path y no se abren a todo el mundo',()=>{
  const fns=[...sql.matchAll(/create or replace function public\.(\w+)\(([^)]*)\)[\s\S]*?\$\$;?/g)];
  assert.ok(fns.length>=4);
  for(const m of fns){
    assert.match(m[0],/set search_path = ''/,`${m[1]} sin search_path`);
    if(/returns trigger/.test(m[0]))continue;
    assert.match(sql,new RegExp(`revoke all on function public\\.${m[1]}\\(`),`${m[1]} sin revoke`);
  }
  assert.doesNotMatch(sql,/grant execute on function[^;]*\banon\b/,'nada se abre a anon');
});

test('oneshot: campana_abierta() sigue el patrón de rol_en()/es_miembro()',()=>{
  const f=fn('campana_abierta');
  assert.match(f,/campana_abierta\(cid uuid\) returns boolean/);
  assert.match(f,/stable security definer set search_path = ''/);
  assert.match(f,/estado = 'abierta'/);
  assert.match(sql,/grant execute on function public\.campana_abierta\(uuid\) to authenticated;/);
});

test('oneshot: el disparador pone y borra la fecha de cierre y el límite de 20 cuenta solo las abiertas',()=>{
  const f=fn('proteger_campana');
  assert.match(f,/new\.estado <> 'cerrada' then\s+new\.cerrada := null/,'al reabrir no borra la fecha');
  assert.match(f,/new\.cerrada := now\(\)/,'al cerrar no pone la fecha');
  assert.match(f,/new\.master_id := old\.master_id; new\.creado := old\.creado/,'se pierde la protección de dueño y fecha');
  // Toda cuenta de 20 filtra por abiertas; el tope sin filtro es el de 200 en total
  for(const m of f.matchAll(/\(select count\(\*\) from public\.campanas where ([^)]*)\) >= (\d+)/g)){
    if(m[2]==='20')assert.match(m[1],/estado = 'abierta'/,'el límite de 20 cuenta también las cerradas');
    else assert.equal(m[2],'200');
  }
  assert.ok(f.includes('20 campañas abiertas'),'sin límite de 20 campañas abiertas');
  assert.ok(f.includes('200 campañas en total'),'sin tope total: se podría llenar la base de datos cerrando campañas');
  assert.match(sql,/create trigger proteger_campana before insert or update on public\.campanas/);
});

test('oneshot: unirse_campana() conserva firma y permisos y rechaza las campañas cerradas',()=>{
  const f=fn('unirse_campana');
  assert.match(f,/unirse_campana\(c text\) returns uuid/);
  assert.match(f,/security definer set search_path = ''/);
  assert.match(f,/estado = 'cerrada'[\s\S]*?'El one-shot ya ha terminado'[\s\S]*?'La campaña está cerrada'/);
  assert.ok(f.includes("'La campaña está completa'"),'se pierde el límite de 30 miembros');
  assert.match(sql,/revoke all on function public\.unirse_campana\(text\) from public;/);
  assert.match(sql,/grant execute on function public\.unirse_campana\(text\) to authenticated;/);
});

test('oneshot: cerrar_campana() solo la usa el máster',()=>{
  const f=fn('cerrar_campana');
  assert.match(f,/cerrar_campana\(cid uuid, cerrar boolean default true\)/);
  assert.match(f,/master_id = auth\.uid\(\)/);
  assert.match(f,/raise exception 'Solo el máster/);
  assert.doesNotMatch(f,/security definer/,'corre con los permisos de quien llama: la RLS hace de segunda barrera');
  assert.match(sql,/grant execute on function public\.cerrar_campana\(uuid, boolean\) to authenticated;/);
});

test('oneshot: no redefine políticas ni toca datos_campana (se reescribe en otras tandas)',()=>{
  assert.doesNotMatch(sql,/create policy/);
  assert.doesNotMatch(sql,/on public\.datos_campana/);
});
