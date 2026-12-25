// El enlace del calendario de partidas: el texto iCalendar (supabase/functions/calendario/ics.mjs) y las reglas de supabase/calendario.sql.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from './lib.mjs';
import {calendarioICS} from '../supabase/functions/calendario/ics.mjs';

const cargaNotas=()=>{const w={};new Function('window',read('js/notas/notas-core.js')+';window.Notas=window.Notas||(typeof Notas!=="undefined"?Notas:null)')(w);return w.Notas;};
const P={id:'c1-s1',campana:'La Costa',nombre:'Sesión 4',fecha:'2026-12-31',actualizado:'2026-12-20T10:11:12.345+00:00'};
const une=t=>t.replace(/\r\n /g,'');   // deshace el plegado de líneas

test('calendario: una partida es un evento de día completo, con identificador estable',()=>{
  const t=calendarioICS([P]);
  assert.ok(t.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')&&t.endsWith('END:VCALENDAR\r\n'));
  for(const l of ['UID:c1-s1@herramientas-del-master','DTSTAMP:20261220T101112Z','DTSTART;VALUE=DATE:20261231','DTEND;VALUE=DATE:20270101','SUMMARY:La Costa: Sesión 4'])
    assert.ok(t.includes('\r\n'+l+'\r\n'),l);
});
test('calendario: sin partidas sigue siendo un calendario válido',()=>{
  const t=calendarioICS([]);assert.match(t,/^BEGIN:VCALENDAR[\s\S]*END:VCALENDAR\r\n$/);assert.doesNotMatch(t,/VEVENT/);
});
test('calendario: un nombre no puede colar propiedades ni eventos',()=>{
  const t=une(calendarioICS([{...P,nombre:'a,b;c\\d\r\nEND:VEVENT\nX:1\rY'}]));
  assert.ok(t.includes('SUMMARY:La Costa: a\\,b\\;c\\\\d\\nEND:VEVENT\\nX:1\\nY\r\n'));
  assert.equal(t.match(/^END:VEVENT/gm).length,1);
});
test('calendario: las líneas no pasan de 75 bytes y no parten caracteres',()=>{
  const nombre='Ñandú 🐉 '.repeat(20).trim(),t=calendarioICS([{...P,nombre}]);
  for(const l of t.split('\r\n'))assert.ok(Buffer.byteLength(l)<=75,l);
  assert.ok(une(t).includes('SUMMARY:La Costa: '+nombre+'\r\n'));
});
test('calendario: una fecha que no existe se salta',()=>{
  assert.equal((calendarioICS([{...P,fecha:'2026-02-31'},{...P,fecha:''},P]).match(/BEGIN:VEVENT/g)||[]).length,1);
});

test('calendario: con hora, el instante sale en UTC según la zona y el horario de verano; una hora o zona rota, día completo',()=>{
  const ini=x=>/DTSTART[^\r]*/.exec(calendarioICS([{...P,...x}]))[0];
  assert.equal(ini({hora:'20:30',zona:'Europe/Madrid'}),'DTSTART:20261231T193000Z');
  assert.equal(ini({hora:'20:30',zona:'Europe/Madrid',fecha:'2027-07-01'}),'DTSTART:20270701T183000Z');
  assert.equal(ini({hora:'22:00',zona:'America/Mexico_City'}),'DTSTART:20270101T040000Z');
  assert.equal(ini({hora:'01:00',zona:'Europe/Madrid',fecha:'2027-03-28'}),'DTSTART:20270328T000000Z');
  assert.equal(ini({hora:'20:30',zona:'No/Existe'}),'DTSTART;VALUE=DATE:20261231');
  assert.equal(ini({hora:'25:99',zona:'Europe/Madrid'}),'DTSTART;VALUE=DATE:20261231');
});
test('sesión: la hora es opcional; sin ella los campos no existen y quitarla quita también la zona',()=>{
  const N=cargaNotas(),n=c=>N.norm({tipo:'sesion',nombre:'S',campos:{fecha:'2026-12-31',...c}}).campos;
  assert.ok(!('hora' in n({}))&&!('zona' in n({zona:'Europe/Madrid'})));
  assert.deepEqual([n({hora:'20:30',zona:'Europe/Madrid'}).hora,n({hora:'20:30',zona:'Europe/Madrid'}).zona],['20:30','Europe/Madrid']);
  assert.ok(!('hora' in n({hora:'24:00'})));
  const c=N.ponHora({},'09:05');assert.equal(c.hora,'09:05');assert.deepEqual({...N.ponHora(c,'')},{});
  assert.equal(N.horaTxt({hora:'20:30',zona:N.zonaAqui()}),'20:30');
});

test('calendario.sql: el token no lo elige la web y consultarlo es solo del servidor',()=>{
  const sql=read('supabase/calendario.sql');
  assert.match(sql,/enlaces_calendario enable row level security/);
  assert.doesNotMatch(sql,/for (insert|update|all)\b/);
  assert.match(sql,/revoke all on function public\.calendario_partidas\(text\) from public, anon, authenticated;/);
  assert.match(sql,/grant execute on function public\.calendario_partidas\(text\) to service_role;/);
  assert.equal((sql.match(/security definer set search_path = ''/g)||[]).length,2);
  assert.match(sql,/d\.clave like 'pub:%'/,'solo lo publicado para los jugadores');
});
