// Las partidas que devuelve calendario_partidas() → el texto de un calendario iCalendar (RFC 5545). Puro: lo usan la función y los tests.
// Una sesión con hora dura 4 horas (la app no pregunta cuándo acaba) y va en UTC, que todos los calendarios pasan a su hora local.
// Sin hora, es un evento de día completo que no marca el día como ocupado.
const escapa = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[\u0000-\u001f\u007f]/g, '').replace(/([,;])/g, '\\$1');

// Cada línea, como mucho 75 bytes: el resto sigue en la siguiente, que empieza por un espacio. Sin partir un carácter
const enc = new TextEncoder();
function pliega(linea) {
  let out = '', n = 0;
  for (const c of linea) {
    const b = enc.encode(c).length;
    if (n + b > 75) { out += '\r\n '; n = 1; }
    out += c; n += b;
  }
  return out;
}

// «2026-12-31» → Date en UTC, o null si ese día no existe
function dia(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f ?? '')) return null;
  const d = new Date(f + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f ? d : null;
}
const compacta = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
const sello = (d) => d.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';

// Fecha y hora de pared en una zona → el instante, o null si la hora o la zona no valen
function instante(fecha, hora, zona) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora ?? '')) return null;
  const pared = Date.parse(`${fecha}T${hora}:00Z`);
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: zona || 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
    const desfase = (t) => {
      const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value]));
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t;
    };
    const t = pared - desfase(pared);
    return new Date(pared - desfase(t));   // otra vez, por si entre medias cambia la hora de verano
  } catch { return null; }
}

export function calendarioICS(partidas) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Herramientas del Master//Partidas//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Partidas de rol', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
  for (const p of partidas) {
    const d = dia(p.fecha);
    if (!d) continue;
    const cambio = new Date(p.actualizado ?? 0), titulo = [p.campana, p.nombre].filter(Boolean).join(': ') || 'Partida de rol';
    const ini = instante(p.fecha, p.hora, p.zona);
    L.push('BEGIN:VEVENT', 'UID:' + escapa(p.id) + '@herramientas-del-master', 'DTSTAMP:' + sello(isNaN(cambio.getTime()) ? new Date(0) : cambio),
      ...(ini ? ['DTSTART:' + sello(ini), 'DTEND:' + sello(new Date(ini.getTime() + 4 * 36e5))]
        : ['DTSTART;VALUE=DATE:' + compacta(d), 'DTEND;VALUE=DATE:' + compacta(new Date(d.getTime() + 864e5)), 'TRANSP:TRANSPARENT']),
      'SUMMARY:' + escapa(titulo), 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(pliega).join('\r\n') + '\r\n';
}
