#!/usr/bin/env python
"""Vuelca al módulo privado de la Guía del Dungeon Master 2024 las tablas rehechas a mano (2026-12-22).

Uso: python tools/tablas-gdm.py [<modulo.json>] [--escribir]

Lee tools/tablas-gdm.txt (el formato se explica en su cabecera) y, para cada bloque, sustituye la
tabla que tenía ese nombre en el módulo (o crea una nueva). Las órdenes de un bloque:
  @igual                 conserva las celdas de la tabla de origen (solo cambia nombre, modo o formato)
  @solo A=B, C           conserva solo esas columnas; «A=B» renombra la columna A a B
  @rangos 1-2,3,4-9...   reparte los resultados distintos de la tabla de origen, en orden, en esos rangos
  @pon 1-8 | a | b       pone esos valores en esas filas
  @une Otra tabla        rellena las filas vacías con las de otra tabla del módulo
  @copia Nombre          copia las celdas de un bloque anterior de este archivo
  @fija viejo => nuevo   reemplaza texto en todas las celdas
  @objeto Nombre         enlaza la tabla al objeto mágico de ese nombre
Además limpia en todas las tablas restos del OCR (corno, 0C, «x» de multiplicar...).
Se puede volver a pasar: busca cada tabla por su nombre antiguo o por el nuevo.
"""
import json, re, sys

sys.stdout.reconfigure(encoding='utf-8')
args = [a for a in sys.argv[1:] if not a.startswith('--')]
RUTA = args[0] if args else 'datos/privado/libros/guia-del-master-2024.json'
DATOS = 'tools/tablas-gdm.txt'
CAT = 'Guía del Master'
AVISOS = []


def rango(s):
    a, _, b = s.strip().partition('-')
    a = int(a); b = int(b) if b else a
    if b < a:
        raise ValueError(f'rango al revés: {s}')
    return a, b


def lee_bloques():
    bloques, cur = [], None
    for num, linea in enumerate(open(DATOS, encoding='utf-8'), 1):
        linea = linea.rstrip('\n')
        if not linea.strip() or linea.startswith('#'):
            continue
        if linea.startswith('== '):
            partes = [p.strip() for p in linea[3:].split(' | ')]
            nombre, _, viejo = partes[0].partition(' <- ')
            cur = {'n': nombre.strip(), 'viejo': viejo.strip() or None, 'pg': partes[1], 'modo': partes[2],
                   'formato': partes[3] if len(partes) > 3 else None, 'ordenes': [], 'filas': [], 'cols': None,
                   'dado': None, 'linea': num}
            bloques.append(cur)
        elif linea.startswith('-- '):
            bloques.append({'borra': linea[3:].strip(), 'linea': num})
        elif linea.startswith('@'):
            orden, _, resto = linea[1:].partition(' ')
            cur['ordenes'].append((orden, resto))
        elif cur['cols'] is None:
            partes = [p.strip() for p in linea.split(' | ')]
            cur['dado'] = int(re.fullmatch(r'1d(\d+)', partes[0]).group(1))
            cur['cols'] = partes[1:]
        else:
            partes = [p.strip() for p in linea.split(' | ')]
            cur['filas'].append((rango(partes[0]), partes[1:]))
    return bloques


def filas_de(tabla):
    """Celdas de una tabla del módulo como lista de filas (tuplas)."""
    cols = list(tabla['columnas'])
    n = max((len(v) for v in tabla['columnas'].values()), default=0)
    return cols, [tuple((tabla['columnas'][c] + [''] * n)[k] for c in cols) for k in range(n)]


def expande(filas, dado, ncols, donde):
    out = [None] * dado
    for (a, b), vals in filas:
        if len(vals) != ncols:
            raise ValueError(f'{donde}: la fila {a}-{b} tiene {len(vals)} valores y hay {ncols} columnas')
        for k in range(a, b + 1):
            if k > dado:
                raise ValueError(f'{donde}: la fila {k} pasa del dado d{dado}')
            if out[k - 1] is not None:
                raise ValueError(f'{donde}: la fila {k} está repetida')
            out[k - 1] = tuple(vals)
    falta = [k + 1 for k, v in enumerate(out) if v is None]
    if falta:
        raise ValueError(f'{donde}: faltan las filas {falta[:6]}')
    return out


def construye(b, origen, hechos, todas):
    donde = f'{DATOS}:{b["linea"]} «{b["n"]}»'
    if b['cols'] is not None and b['filas']:
        return b['cols'], expande(b['filas'], b['dado'], len(b['cols']), donde)
    copia = next((r for o, r in b['ordenes'] if o == 'copia'), None)
    if copia:
        return hechos[copia]
    if origen is None:
        raise ValueError(f'{donde}: no está en el módulo «{b["viejo"]}»')
    cols, filas = filas_de(origen)
    for orden, resto in b['ordenes']:
        if orden == 'solo':
            pares = [p.strip().partition('=') for p in resto.split(',')]
            idx = [cols.index(a if a in cols else c) for a, _, c in pares]  # en la segunda pasada ya está renombrada
            cols = [c or a for a, _, c in pares]
            filas = [tuple(f[i] for i in idx) for f in filas]
        elif orden == 'une':
            otra = todas.get(resto.strip())
            if otra is None:
                continue
            _, filas2 = filas_de(otra)
            filas = [f if any(f) or k >= len(filas2) else filas2[k][:len(cols)] for k, f in enumerate(filas)]
        elif orden == 'rangos':
            rangos = [rango(r) for r in resto.split(',')]
            distintos, previa = [], None
            for f in filas:
                if any(f) and f != previa:
                    distintos.append(f)
                previa = f
            if len(distintos) != len(rangos):
                raise ValueError(f'{donde}: hay {len(distintos)} resultados distintos y {len(rangos)} rangos')
            filas = expande(list(zip(rangos, distintos)), rangos[-1][1], len(cols), donde)
        elif orden == 'pon':
            r, *vals = [p.strip() for p in resto.split(' | ')]
            a, z = rango(r)
            if len(vals) != len(cols):
                raise ValueError(f'{donde}: @pon {r} tiene {len(vals)} valores y hay {len(cols)} columnas')
            filas = list(filas) + [tuple([''] * len(cols))] * max(0, z - len(filas))
            for k in range(a, z + 1):
                filas[k - 1] = tuple(vals)
    if b['cols'] is not None:
        cols = b['cols']
    return cols, list(filas)


GLOBAL = [
    (r'\s*CAP[ÍI]TULO \d+ [|1I] [A-ZÁÉÍÓÚÑ ]+ \d+\s*$', ''), (r'\bcorno\b', 'como'), (r'(\d) ?[0o]C\b', r'\1 °C'), (r'(\d) oc\b', r'\1 °C'), (r'—(?=\d+ °C)', '−'), (r'(?<=\d)—(?=\d)', '-'),
    (r'(?<=[\dd)])\s*x\s*(?=\d)', ' × '), (r'\bpc\)', 'po'), (r'\bloun\b', 'Ioun'), (r'\bdeforma\b', 'de forma'),
    (r'(?<=[a-záéíóúñ,] )(Objeto|Otro|Otra|Sin|Sus|Se|Lo|Como)\b', lambda m: m.group(1).lower()),
    (r'(?<=[a-záéíóúñ] )LO\b', 'lo'), (r'^(LO|NO) ', lambda m: m.group(1).capitalize() + ' '), (r'(?<=\. )(LO|NO) ', lambda m: m.group(1).capitalize() + ' '),
    (r'(?<=[.:] )([a-záéíóúñ])', lambda m: m.group(1).upper()), (r'\bdjinrls\b', 'djinns'), (r'\s{2,}', ' '),
]


def limpia(s):
    if not isinstance(s, str):
        return s
    for a, b in GLOBAL:
        s = re.sub(a, b, s)
    return s.strip()


def main():
    m = json.load(open(RUTA, encoding='utf-8'))
    tablas = m['tablas']
    todas = {t['n']: t for t in tablas}
    bloques = lee_bloques()
    hechos, nuevas, borrar, usadas = {}, [], set(), set()
    for b in bloques:
        if 'borra' in b:
            borrar.add(b['borra'])
            continue
        origen = todas.get(b['viejo']) if b['viejo'] else None
        if origen is None:
            origen = todas.get(b['n'])  # segunda pasada: ya tiene el nombre nuevo
        cols, filas = construye(b, origen, hechos, todas)
        fijas = [r.split(' => ') for o, r in b['ordenes'] if o == 'fija']
        for viejo, nuevo in fijas:
            filas2 = [tuple(c.replace(viejo, nuevo) for c in f) for f in filas]
            if filas2 == filas and not any(nuevo in c for f in filas for c in f):
                AVISOS.append(f'«{b["n"]}»: no aparece «{viejo}»')
            filas = filas2
        hechos[b['n']] = (cols, filas)
        t = {'n': b['n'], 'cat': (origen or {}).get('cat', CAT),
             'columnas': {c: [limpia(f[i]) for f in filas] for i, c in enumerate(cols)},
             'modo': b['modo'], 'pg': b['pg']}
        if b['formato']:
            t['formato'] = b['formato']
        obj = next((r for o, r in b['ordenes'] if o == 'objeto'), None)
        if obj:
            t['rel'] = {'ty': 'objetos', 'n': obj}
        elif origen and origen.get('rel'):
            t['rel'] = origen['rel']
        if origen is not None:
            usadas.add(id(origen))
            origen.clear(); origen.update(t)
        else:
            nuevas.append(t)
    m['tablas'] = [t for t in tablas if t['n'] not in borrar] + nuevas
    sin_revisar = []
    for t in m['tablas']:
        for c in t['columnas']:
            t['columnas'][c] = [limpia(v) for v in t['columnas'][c]]
        if id(t) not in usadas and t not in nuevas:
            sin_revisar.append(t['n'])
    objetos = {o['n'].lower(): o['n'] for o in m.get('objetos', [])}
    for t in m['tablas']:
        r = t.get('rel')
        if r and r.get('ty') == 'objetos':
            if r['n'].lower() in objetos:
                r['n'] = objetos[r['n'].lower()]
            else:
                AVISOS.append(f'«{t["n"]}» enlaza a un objeto que no existe: «{r["n"]}»')
    m['tablas'].sort(key=lambda t: int(t['pg']))
    nombres = [t['n'] for t in m['tablas']]
    repes = {n for n in nombres if nombres.count(n) > 1}
    if repes:
        AVISOS.append(f'nombres repetidos: {sorted(repes)}')
    print(f'{len(m["tablas"])} tablas: {len(usadas)} rehechas, {len(nuevas)} nuevas, {len(borrar)} borradas')
    if sin_revisar:
        print('Sin bloque en el archivo (solo limpieza general):', ', '.join(sin_revisar))
    for a in AVISOS:
        print('AVISO', a)
    if '--escribir' in sys.argv:
        json.dump(m, open(RUTA, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        print('Escrito', RUTA)


main()
