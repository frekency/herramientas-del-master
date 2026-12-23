"""Coteja con el libro los conjuros del módulo del Manual del Jugador 2024 marcados «Pendiente de revisar».

Uso: python tools/conjuros_phb_libro.py "<ruta del PDF del Manual del Jugador 2024>" [--escribir]

Muchos de esos conjuros no venían del libro (eran traducciones propias desde 5etools, con «9 m / 30 pies»). Este script
lee la capa de texto del PDF escaneado (página del PDF = impresa + 2), recorta el texto de cada conjuro, limpia los
restos de maqueta (pies de ilustración, cabeceras, perfiles de criatura que siguen al conjuro) y erratas del OCR, y
sustituye el texto del módulo. Se revisó a mano el resultado de 2026-12-22 contra las imágenes de las páginas.
Sin --escribir solo muestra las diferencias. Al escribir, quita la marca `rev` de los conjuros cotejados.
"""
import json, os, re, sys, difflib, unicodedata
import pymupdf

sys.stdout.reconfigure(encoding='utf-8')
RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'datos', 'privado', 'libros', 'manual-del-jugador-2024.json')
OFFSET = 2
RENOMBRA = {'Fuente de la luz lunar': 'Fuente de luz lunar'}  # el libro lo llama así
CAMPOS = {'Fragmento mental': {'dur': '1 asalto'}}  # duración del libro
TIPOS = r'^(Bestia|Celestial|Constructo|Elemental|Feérico|Infernal|Muerto|Aberración|Planta|Monstruosidad)'
ESCUELA = r'^(Abjuración|Adivinación|Conjuración|Encantamiento|Evocación|Ilusión|Nigromancia|Transmutación) de nivel|^Truco de '
LIMPIA = [  # restos de maqueta y erratas del OCR vistas al cotejar
    (r' Los CONJUROS COMO RESPIRAR BAJO EL AGUA', ''), (r'(?:o , )?Esuocano conil ', ''), (r'\bola munición', 'o la munición'),
    (r'\b146 de daño', '1d6 de daño'), (r'batirse en duelo, Una', 'batirse en duelo. Una'), (r'de radio diámetro', 'de radio'),
    (r'\b(a|es|será) O(?=[ .,])', r'\1 0'), (r'^[.,]\s*', ''),
]


def U(s):
    return unicodedata.normalize('NFC', s).upper().strip().strip('“"')


def lineas(d, p, columnas):
    out = []
    if not 0 <= p + OFFSET - 1 < len(d):
        return out
    pg = d[p + OFFSET - 1]
    W, H = pg.rect.width, pg.rect.height
    clips = [pymupdf.Rect(0, 0, W / 2, H), pymupdf.Rect(W / 2, 0, W, H)] if columnas else [None]
    for clip in clips:
        for b in pg.get_text('dict', clip=clip)['blocks']:
            if b.get('type') != 0:
                continue
            L = [(''.join(s['text'] for s in l['spans']).strip(), l['bbox'][0]) for l in b['lines']]
            L = [x for x in L if x[0]]
            if not L:
                continue
            mn = min(x for _, x in L)
            out += [(t, x > mn + 6) for t, x in L]
    return out


def mayus(t):
    return t == t.upper() and re.search('[A-ZÁÉÍÓÚ]{3}', t)


def extrae(d, x, columnas):
    p = int(x['pg'])
    L = lineas(d, p, columnas) + lineas(d, p + 1, columnas) + lineas(d, p + 2, columnas)
    nom = U(RENOMBRA.get(x['n'], x['n']))
    i = next((i for i, (t, _) in enumerate(L) if U(t) == nom), None)
    if i is None:
        return ''
    j = i + 1
    while j < len(L) and not L[j][0].startswith('Duración'):
        j += 1
    j += 1
    paras, cur = [], ''
    while j < len(L):
        t, sangria = L[j]
        sig = L[j + 1][0] if j + 1 < len(L) else ''
        if mayus(t) and (re.search(r'de nivel( \d|$)|^Truco de', sig) or re.search(TIPOS, sig) or sig.startswith('Tiempo de lanz')):
            break
        if re.match(ESCUELA, t):
            break
        if mayus(t) or re.fullmatch(r'\d{3}( \d{3})?', t) or t.startswith('CAPÍTULO 7'):
            j += 1
            continue
        if (sangria or t.startswith('Con un espacio de conjuro de nivel superior') or t.startswith('Mejora de truco')) and cur and re.search(r'[.!?:”)]$', cur):
            paras.append(cur)
            cur = ''
        cur = cur[:-1] + t if cur.endswith('-') else (cur + ' ' + t).strip()
        j += 1
    if cur:
        paras.append(cur)
    txt = '\n'.join(paras)
    if x['n'].startswith('Invocar ') and 'en el perfil.' in txt:  # lo que sigue es el perfil de la criatura (va en criaturas)
        txt = txt[:txt.index('en el perfil.') + len('en el perfil.')]
    for a, b in LIMPIA:
        txt = re.sub(a, b, txt)
    return txt.strip()


def malo(t, x):
    return not t or len(t) < 0.6 * len(x['d']) or re.search(r'Tiempo de lanzamiento|Componentes:|de nivel\s*\n?\d \(', t)


def main():
    pdf = sys.argv[1]
    escribir = '--escribir' in sys.argv
    d = pymupdf.open(pdf)
    m = json.load(open(RUTA, encoding='utf-8'))
    n = 0
    for x in m['conjuros']:
        if x.get('rev') != 'Pendiente de revisar':
            continue
        t = extrae(d, x, False)
        if malo(t, x):
            t = extrae(d, x, True)  # páginas donde la capa de texto mezcla las dos columnas
        if malo(t, x):
            print('SIN TEXTO FIABLE:', x['n'])
            continue
        if not escribir:
            wa, wb = x['d'].split(), t.split()
            print(f"### {x['n']} ({difflib.SequenceMatcher(None, wa, wb, autojunk=False).ratio():.2f})")
            continue
        x['d'] = t
        x.update(CAMPOS.get(x['n'], {}))
        if x['n'] in RENOMBRA:
            x['n'] = RENOMBRA[x['n']]
        del x['rev']
        n += 1
    if escribir:
        open(RUTA, 'w', encoding='utf-8', newline='\n').write(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
        print(n, 'conjuros cotejados con el libro')


if __name__ == '__main__':
    main()
