#!/usr/bin/env python
"""Erratas del OCR en el módulo privado de la Guía del Dungeon Master 2024 (2026-12-22).

Solo uso personal. Uso: python tools/erratas-gdm.py [<modulo.json>] [--escribir] [--informe <archivo>]
El PDF no tiene capa de texto y el módulo salió del OCR (`ocr-dmg2024.json`), mucho más sucio que el del Manual del Jugador.
Las reglas son mecánicas y están pensadas para no tocar lo que ya está bien (idempotente):
  1. Palabras partidas por el guion de fin de línea («carac- terística», «conmo- Ción», «recuer- Clos»).
  2. Letras confundidas: «EI» → «El», dados («Id6», «IdlO», «d2()», «2dl()») → «1d6», «1d10», «d20», «2d10»,
     «I» suelta → «1», «0» como conjunción → «o», «O» como cero → «0», «10» como pronombre → «lo».
  3. Restos de maqueta: cabeceras de página, avisos de copyright y pies de ilustración en mayúsculas.
  4. Títulos de apartado en mayúsculas pegados al texto («PUERTAS DE LA CIUDAD Cada puerta…») → <h4>.
  5. Erratas sueltas comprobadas a mano (ver FIJAS).
Sin --escribir solo cuenta los cambios; con --informe vuelca cada cambio (antes → después) para revisarlo.
"""
import json, os, re, sys, collections

sys.stdout.reconfigure(encoding='utf-8')
AQUI = os.path.dirname(os.path.abspath(__file__))
LIBROS = os.path.join(AQUI, '..', 'datos', 'privado', 'libros')
args = [a for a in sys.argv[1:] if not a.startswith('--')]
RUTA = args[0] if args and args[0].endswith('.json') else os.path.join(LIBROS, 'guia-del-master-2024.json')
ESCRIBIR = '--escribir' in sys.argv
INFORME = sys.argv[sys.argv.index('--informe') + 1] if '--informe' in sys.argv else None

LOG = collections.defaultdict(list)
L = 'a-záéíóúüñ'
U = 'A-ZÁÉÍÓÚÜÑ'

# ---------- vocabulario (para validar las uniones de palabras partidas) ----------
def vocabulario():
    voc = collections.Counter()
    for f in ('manual-del-jugador-2024.json', 'guia-de-xanathar-para-todo.json', 'caldero-de-tasha-para-todo.json', 'guia-del-master-2024.json'):
        p = os.path.join(LIBROS, f)
        if os.path.exists(p):
            voc.update(w.lower() for w in re.findall(rf'[{L}{U}]+', open(p, encoding='utf-8').read()))
    return voc

VOC = vocabulario()


def sub(regla, pat, rep, s, flags=0):
    def f(m):
        r = rep(m) if callable(rep) else m.expand(rep)
        if r != m.group(0):
            LOG[regla].append((s[max(0, m.start() - 35):m.start()] + '«' + m.group(0) + '»' + s[m.end():m.end() + 35], r))
        return r
    return re.sub(pat, f, s, flags=flags)


# ---------- 1. guiones de fin de línea ----------
FRAG = {'C': 'c', 'S': 's', 'I': 'l', 'Cl': 'd'}

def une(m):
    a, b = m.group(1), m.group(2)
    cands = [a + b]
    if b[:2] == 'Cl':
        cands.insert(0, a + 'd' + b[2:])
    if b[0] in FRAG:
        cands.append(a + FRAG[b[0]] + b[1:])
    for c in cands:
        if (c.lower() == c or c[0].isupper() and c[1:] == c[1:].lower()) and VOC[c.lower()] >= 1:
            return c
    LOG['guion-dudoso'].append((m.group(0), ''))
    return m.group(0)

def guiones(s):
    s = sub('guion', rf'\b([{L}]{{2,}})- ((?:Cl|[CSI])?[{L}]{{1,}})\b', une, s)
    s = sub('guion', rf'\b([{U}][{L}]+)- ([{L}]{{2,}})\b', une, s)
    return s


# ---------- 2. letras confundidas ----------
DADOS = {'2', '3', '4', '6', '8', '10', '12', '20', '100'}

def dado(m):
    a, b = m.group(1), m.group(2)
    if not a and not re.search(r'[0-9()]', b):
        return m.group(0)
    a2 = a.replace('I', '1').replace('l', '1').replace('O', '0')
    b2 = b.replace('()', '0').replace('I', '1').replace('l', '1').replace('O', '0').replace('o', '0')
    if not b2.isdigit() or b2 not in DADOS or (a2 and not a2.isdigit()):
        return m.group(0)
    return f'{a2}d{b2}'

UNIDADES_10 = r'(?:po|pp|pc|pe|pl|m|km|kg|g|l|cm|minutos?|horas?|días?|semanas?|meses|años|asaltos?|cargas?|veces|gemas|puntos|unidades|niveles|automáticamente|x|%|PX|casillas|personas|criaturas|monedas|objetos|dosis|metros|kilómetros|habitantes|lugares|hombres|jugadores|soldados|turnos|pies)'

def letras(s):
    s = sub('EI', r'\bEI\b(?=\s+[' + U + r']{2,}\b)', 'EL', s)
    s = sub('EI', r'\bEI\b', 'El', s)
    s = sub('dado', r'(?<![\w])([0-9IlO]{0,2})d((?:[0-9IlOo]|\(\)){1,4})(?![a-wyzA-Z0-9(])', dado, s)
    s = sub('dado', r'\bd4, \(16, d8\b', 'd4, d6, d8', s)
    s = sub('I', r'\bI nfrecuente\b', 'Infrecuente', s)
    s = sub('I', r'(?<![\w.])I(?= (?:[' + L + r']|\d))(?! nfre)', '1', s)
    s = sub('I', r'(?<=[+–-] )I\b', '1', s)
    s = sub('l', r'\b(un|de|nivel|cada|\+|y|o|entre|es|sale|sacas) l\b(?=[\s,.;)<])', r'\1 1', s)
    s = sub('mas', r'\b(\d+d\d+) (\d+) (cargas|años)\b', r'\1 + \2 \3', s)
    s = sub('l', r'\(l (carga|minuto|hora)', r'(1 \1', s)
    s = sub('cero', r'(?<=\d)((?:\(\))+)', lambda m: '0' * (len(m.group(1)) // 2), s)
    s = sub('cero', r'\b(a|con|tiene|tienes|tenga|tendrá|causar|es|valor de|entre ese máximo y) O(?=[\s.,;:)<"]|$)', r'\1 0', s)
    s = sub('cero', r'\bO (de daño|PX|puntos de golpe)\b', r'0 \1', s)
    s = sub('o', r'(?<=[\w)]) 0(?= [0-9' + L + U + r'(])(?! (?:m|kg|po|km|cm)\b)', lambda m: m.group(0) if re.search(r'\ba$', s[:m.start()]) else ' o', s)
    def lo(m):
        antes, despues = m.group(1), m.group(2)
        if re.fullmatch(UNIDADES_10, despues) or antes in ('CD', 'x', 'de', 'De', 'DE', 'cada', 'hasta', 'durante', 'Duran', 'tiene', 'Tiene', 'cuestan', 'cuesta', 'obtendrás', 'un', 'los', 'unos', 'sola', 'vaca', 'menos', 'tras', 'pasados', 'requiere', 'entrenamiento', 'lleva', 'llevará', 'dura', 'tardan', 'con', 'gastar', 'Sufre', 'siguientes', 'y', 'o', 'Id', 'a', 'A', 'es', 'son') and despues not in ('que', 'largo', 'contrario', 'más', 'normal', 'general', 'demás', 'mismo', 'lejos', 'alto', 'siguiente', 'bastante', 'posible', 'cual', 'mejor', 'suficiente', 'sucedido', 'propio', 'único', 'poco', 'bien', 'tanto', 'conocido', 'acordado', 'planeado', 'explicado'):
            return m.group(0)
        if despues in ('de', 'en', 'y', 'e', 'ni', 'o', 'al', 'po') and antes not in ('todo', 'Todo', 'por', 'Por'):
            return m.group(0)
        return f'{antes} lo '
    s = sub('lo', rf'\b(\w+) 10 (?=([{L}]+)\b)', lo, s)
    s = sub('lo', r'(?<=[.:;] )10 (que|más|mismo|siguiente)\b', r'Lo \1', s)
    s = sub('lo', r'(?<=, )10 (que|más|mismo|siguiente)\b', r'lo \1', s)
    return s


# ---------- 5. erratas sueltas ----------
FIJAS = [
    ('yun ', 'y un '), (' enforma ', ' en forma '), ('serjusta', 'ser justa'), (' rn2 ', ' m2 '), ('0,8 rn2', '0,8 m2'), ('II (2d10)', '11 (2d10)'),
    ('0,5 1 de aceite', '0,5 l de aceite'), ('tú 10 agarréis', 'tú lo agarréis'), 
    ('sucediclo', 'sucedido'), ('deberán Superar', 'deberán superar'), ('todas Sus cargas', 'todas sus cargas'), ('titán Se invoca', 'titán se invoca'),
    ('Las Criaturas y objetos', 'Las criaturas y objetos'), ('al Siguiente amanecer', 'al siguiente amanecer'), ('o a Otro plano', 'o a otro plano'),
    ('nluy raro', 'muy raro'), ('durante 1 llora', 'durante 1 hora'), ('recupera 1d6 1 cargas', 'recupera 1d6 + 1 cargas'),
    ('Piedra loun', 'Piedra Ioun'), ('piedra loun', 'piedra Ioun'), ('Poción deforma', 'Poción de forma'), ('poción deforma', 'poción de forma'),
    ('conmo- Ción', 'conmoción'), ('conven- Cerlas', 'convencerlas'), ('desin- tegrador', 'desintegrador'), ('arro- Ilo', 'arroyo'), ('mue- Iles', 'muelles'),
]

def fijas(s):
    s = sub('pegada', r'\b(al|del|el|es|algún|ningún|no|un|cada|tu|su|ser|otro)j(ugador\w*|ugar\w*|ust[oa]s?|uego\w*)\b', r'\1 j\2', s)
    for a, b in FIJAS:
        if a in s:
            LOG['fija'].append((a, b)); s = s.replace(a, b)
    return s


def limpia(s):
    if not isinstance(s, str) or not s:
        return s
    for f in (guiones, letras, fijas, letras):
        s = f(s)
    return s


def recorre(v):
    if isinstance(v, str):
        return limpia(v)
    if isinstance(v, list):
        return [recorre(x) for x in v]
    if isinstance(v, dict):
        return {limpia(k) if isinstance(k, str) else k: (v[k] if k in ('dudas', 'tok', 'img', 'pg', 'k', 'cat', 'en') else recorre(x)) for k, x in v.items()}
    return v


# ---------- 3 y 4. maqueta: cabeceras, pies de ilustración y títulos en mayúsculas ----------
SIGLAS = {'PNJ', 'DM', 'PX', 'CD', 'CA', 'PG', 'VD', 'D&amp;D', 'D&D', 'MM'}
CONTINUA = {'DE', 'DEL', 'Y', 'SEGÚN', 'SU', 'POR', 'EN', 'LOS', 'LAS', 'ALEATORIOS', 'PARA', 'CON'}
# Párrafos en mayúsculas que son pies de ilustración, rótulos de mapa o cabeceras de tabla sueltas (cotejados con el libro).
PIES = {'PuEOES SEMBRAR UNA CAMPAÑA FLORECIENTE CON ESMERO', 'ZuGGTMOY, LA REINA DEMONIO', 'UN Río SUPONE UN OBSTÁCULO', "UNA EMOCIONANTÉ PERSECUCIóN SE ACERCA'",
        'ENORME', 'ESCALERAS SECRETA', 'CORNISA ESCALERA', 'CORTINA', 'EN SUELO', 'ESCALERAS', 'FEÉRICOS', 'NIVELES', 'INSTRUMENTOS INFRECUENTES DE INSTRUMENTOS',
        'OBJETOS ARCANOS OBJETOS ARCANOS', 'INFRECUENTES OBJETOS ARCANOS COMUNES', 'DEBLA MISMA FORMA QUE', 'LA CONVERSACIÓN OE CON UN ESPEJO MÁGICO',
        'LA TIAMAT CONDUCE UNA AM A', 'CALLES OE SUS HABITANTES SE APARTAN OE', 'COBERTURA MEDIA COBERTURA EN CASILLAS Y HEXÁGONOS', 'ALINEAMIENTO PERSONALIDAD'}
TITULO_FIJO = {'OCU DAR VIDA A UN LUGAR': 'Dar vida a un lugar', 'LA OE OROPEL': 'La Ciudad de Oropel', 'AVENTURAS EN ELABISMO': 'Aventuras en el Abismo',
               'VE CNA': 'Vecna', 'EXITO PAGANDO UN PRECIO': 'Éxito pagando un precio', 'PASO I: DESCRIBE LA SITUACIÓN': 'Paso 1: describe la situación',
               'AVENTURAS EN LOS PLANOS PARAELEMENTALES LOS': 'Aventuras en los planos paraelementales', "DRIZZT DO'URDEN": "Drizzt Do'Urden", 'ORDENES': 'Órdenes', 'ARBOREA': 'Arbórea'}
CAPMAY = collections.Counter()
MINUS = collections.Counter()


def mayusculas(w):
    le = [c for c in w if c.isalpha()]
    return bool(le) and all(c.isupper() for c in le)


PARTICULAS = {'de', 'del', 'la', 'el', 'los', 'las', 'y', 'e', 'o', 'u', 'a', 'en', 'von', 'van', 'do'}
GLOSARIO = [False]

def frase(h):
    if h in TITULO_FIJO:
        return TITULO_FIJO[h]
    if GLOSARIO[0]:  # apéndice A: cada apartado es un nombre propio («Valle del Viento Helado», «Costa de la Espada, la»)
        ws = [w.lower() for w in h.split()]
        return ' '.join(w if (w.strip(',') in PARTICULAS and i) else w[:1].upper() + w[1:] for i, w in enumerate(ws))
    out = []
    for i, w in enumerate(h.split()):
        if w in SIGLAS or (re.fullmatch(r'[IVX]+', w) and len(w) > 1):
            out.append(w); continue
        lw = 'de' if w.lower() == 'oe' else w.lower()
        c = lw[:1].upper() + lw[1:]
        out.append(c if i == 0 or CAPMAY[c] > MINUS[lw] else lw)
    return ' '.join(out)


TIT = rf'((?:\d+: )?(?:[{U}][{U}0-9\'’,:—-]*|Y|A|O|E|U)(?: (?:[{U}][{U}0-9\'’,:()—-]*|Y|A|O|E|U|\d+—\d+:?)){{0,8}})'

def titulos(d):
    def f(mm):
        pre, h = mm.group(1), mm.group(2)
        ws = h.split()
        letras = len(re.sub(rf'[^{L}{U}]', '', h))
        if letras < 5 or all(w in SIGLAS for w in ws) or (len(ws) == 1 and len(ws[0]) < 4):
            return mm.group(0)
        if h in PIES:
            LOG['pie'].append((h, '')); return mm.group(0)[:len(pre)] if pre else ''
        t = frase(h.rstrip(':'))
        LOG['titulo'].append((h, t))
        return ('' if pre in ('<p>', '') else '</p>') + f'<h4>{t}</h4><p>'
    d = re.sub(rf'(^|<p>|(?<=[.!?"”)]) )' + TIT + rf' (?=[{U}¿][{L}])', f, d)
    return d.replace('<p></p>', '')


def parrafos(d):
    def f(mm):
        txt = mm.group(1); ws = txt.split()
        if not ws or txt in PIES:
            if txt in PIES: LOG['pie'].append((txt, ''))
            return '' if ws else mm.group(0)
        if sum(mayusculas(w) for w in ws) / len(ws) < 0.75 or all(w in SIGLAS for w in ws):
            return mm.group(0)
        if len(ws) <= 8 and not re.search(r'[.!?]$', txt) and not re.search(r'\d', txt) and len(re.sub(r'\W', '', txt)) >= 5:
            t = frase(txt); LOG['titulo'].append((txt, t)); return f'<h4>{t}</h4>'
        if len(ws) >= 4:
            LOG['pie'].append((txt, '')); return ''
        return mm.group(0)
    return re.sub(r'<p>([^<]*)</p>', f, d)


def une_titulos(x):
    """Títulos partidos en dos líneas: «<h4>Tiempo y precio</h4><h4>de fabricación…</h4>» y la continuación del nombre al principio del texto."""
    d = x['d']
    m0 = re.match(r'<h4>([^<]+)</h4>', d)
    if m0 and m0.group(1).split()[0].upper() in CONTINUA:
        x['n'] = x['n'] + ' ' + m0.group(1)[0].lower() + m0.group(1)[1:]
        LOG['nombre'].append((m0.group(1), x['n'])); d = d[m0.end():]
    def junta(mm):
        a, b = mm.group(1), mm.group(2)
        if b.split()[0].upper() not in CONTINUA or a.lower().endswith(b.lower()):
            return mm.group(0)
        return f'<h4>{a} {b[0].lower()}{b[1:]}</h4>'
    d = re.sub(r'<h4>([^<]+)</h4><h4>([^<]+)</h4>', junta, d)
    x['d'] = d


CABECERAS = [r'\s*\b\d{1,3} S? ?CAP[ÍI]TULO \d+ [|I1l] [A-ZÁÉÍÓÚ]+(?: GRAN CIUDADELA)?', r'\s*AP[ÉE]NDICE A [I|1l] GLOSARIO DE CONOCIMIENTOS']

def maqueta(m):
    corpus = ' '.join(x.get('d', '') for s in ('objetos', 'reglas') for x in m[s])
    CAPMAY.update(re.findall(rf'(?<=[{L},] )([{U}][{L}]+)', corpus)); MINUS.update(re.findall(rf'\b[{L}]+\b', corpus))
    for s in ('reglas', 'objetos'):
        for x in m[s]:
            d = x['d']
            for c in CABECERAS:
                d = sub('cabecera', c, '', d)
            if s == 'objetos':  # el título del objeto siguiente quedó pegado al final
                d = sub('cola', rf'(?:\s(?:[{U}0-9+,\'’-]{{2,}}|OE|Y|DE))+(?=</p>$)', lambda mm: mm.group(0) if len(re.sub(rf'[^{U}]', '', mm.group(0))) < 4 else '', d)
                def resto(mm):
                    le = re.sub(rf'[^{L}{U}]', '', mm.group(1))
                    return '' if len(le) >= 3 and sum(c.isupper() for c in le) / len(le) >= 0.6 else mm.group(0)
                d = sub('cola', r'(?<=[.!?)]) ([^<.!?]{1,40})(?=</p>$)', resto, d)
            GLOSARIO[0] = s == 'reglas' and x.get('pg', '').isdigit() and 354 <= int(x['pg']) <= 362
            x['d'] = parrafos(titulos(d))
            une_titulos(x)


# ---------- 5b. arreglos por entrada (cotejados con las páginas del libro) ----------
OBJETOS_SIN_TITULO = {  # (página, comienzo del texto) → campos
    ('232', 'Mientras lleves puesto este anillo, puedes utilizar'): {'n': 'Anillo de invisibilidad'},
    ('239', '0 legendaria (+3) '): {'n': 'Armadura +1, +2 o +3', 't': 'Armadura (ligera, media o pesada)', 'r': 'rara (+1), muy rara (+2) o legendaria (+3)', 'quita': '0 legendaria (+3) '},
    ('239', 'o legendaria (+3) '): {'n': 'Armadura +1, +2 o +3', 't': 'Armadura (ligera, media o pesada)', 'r': 'rara (+1), muy rara (+2) o legendaria (+3)', 'quita': 'o legendaria (+3) '},
    ('246', 'druida, hechicero o mago) Mientras empuñes este bastón, tendrás resistencia al daño de fuego'): {'n': 'Bastón de fuego'},
    ('258', 'Esta delicada prenda se ha fabricado con seda negra'): {'n': 'Capa arácnida'},
    ('258', 'Mientras lleves esta capa, proyectará mágicamente'): {'n': 'Capa de desplazamiento'},
    ('258', 'Esta capa tiene 3 cargas'): {'n': 'Capa de invisibilidad'},
    ('258', 'Mientras lleves esta capa, podrás respirar bajo el agua'): {'n': 'Capa de la mantarraya'},
    ('258', 'Mientras lleves esta capa, puedes usar una acción adicional para modificar'): {'n': 'Capa de muchas modas'},
    ('259', 'Mientras lleves esta capa, tendrás ventaja en las pruebas de Destreza (Sigilo). En una zona'): {'n': 'Capa de murciélago'},
    ('259', 'Mientras lleves esta capa, obtienes un bonificador de +1'): {'n': 'Capa de protección'},
    ('259', '<b><i>Esta capa tiene un ligero aroma a azufre.</i></b> '): {'n': 'Capa del charlatán', 'quita': '<b><i>Esta capa tiene un ligero aroma a azufre.</i></b> ', 'pon': 'Esta capa tiene un ligero aroma a azufre. '},
    ('259', 'Mientras lleves esta capa, las pruebas de Sabiduría (Percepción)'): {'n': 'Capa élfica'},
    ('259', 'Mientras lleves esta capa, podrás usar una acción adicional para hacer que ondee'): {'n': 'Capa ondulante'},
    ('290', 'Esta llave con una interrogación'): {'n': 'Llave misteriosa'},
    ('305', 'Infrecuente Cuando bebas esta poción'): {'n': 'Poción de fuerza de gigante'},
    ('320', '(requiere sintonización por parte de un lanzador de conjuros) Mientras sostengas esta varita, obtendrás'): {'n': 'Varita del mago de guerra +1, +2 o +3', 't': 'Varita', 's': 'requiere sintonización por parte de un lanzador de conjuros', 'quita': '(requiere sintonización por parte de un lanzador de conjuros) '},
    ('238', '0 muy rara (+3) Tienes un bonificador'): {'n': 'Arma +1, +2 o +3', 't': 'Arma (cualquiera sencilla o marcial)', 'r': 'infrecuente (+1), rara (+2) o muy rara (+3)', 'quita': '0 muy rara (+3) '},
    ('238', 'o muy rara (+3) Tienes un bonificador'): {'n': 'Arma +1, +2 o +3', 't': 'Arma (cualquiera sencilla o marcial)', 'r': 'infrecuente (+1), rara (+2) o muy rara (+3)', 'quita': 'o muy rara (+3) '},
    ('296', 'o muy rara (+3) Tienes un bonificador'): {'n': 'Munición +1, +2 o +3', 't': 'Arma (cualquier munición)', 'r': 'infrecuente (+1), rara (+2) o muy rara (+3)', 'quita': 'o muy rara (+3) '},
    ('317', '(requiere sintonización por parte de un brujo) '): {'s': 'requiere sintonización por parte de un brujo', 'quita': '(requiere sintonización por parte de un brujo) '},
    ('265', 'o legendario (hierro) '): {'r': 'raro (plata o latón), muy raro (bronce) o legendario (hierro)', 'quita': 'o legendario (hierro) '},
}
OBJ_FIJAS = {'Escudo +1, +2 0 +3': {'n': 'Escudo +1, +2 o +3'}, 'Cinturón de fuerza de gigante': {'t': 'Objeto maravilloso'},
             'Util bolsita de especias de heward': {'n': 'Útil bolsita de especias de Heward'}}
NOMBRES_PROPIOS = {'kwalish': 'Kwalish', 'bilarro': 'Bilarro', 'ehlonna': 'Ehlonna', 'valhalla': 'Valhalla', 'iggwilv': 'Iggwilv', 'baba yaga': 'Baba Yaga',
                   'kas': 'Kas', 'quaal': 'Quaal', 'daern': 'Daern', 'heward': 'Heward', 'nolzur': 'Nolzur', 'vecna': 'Vecna', 'keoghtom': 'Keoghtom',
                   'orcus': 'Orcus', 'rayos x': 'rayos X', 'greyhawk': 'Greyhawk', 'falcongrís': 'Falcongrís', 'keolandia': 'Keolandia', 'aqueronte': 'Aqueronte',
                   'lolth': 'Lolth', 'othur': 'Othur', 'sallavarian': 'Sallavarian', 'pnj': 'PNJ', 'dm': 'DM', 'mm': 'MM'}

REGLAS_FUERA = {  # fichas fotocopiables, avisos de copyright y rótulos de mapas: no tienen texto del libro
    ('Expectativas al jugar', '14'), ('Deseos y expectativas del jugador', '14'), ('Planificador de viaje', '37'), ('O aldea', '56'),
    ('Valor en po del objeto más caro a la venta:', '56'), ('Nombre del pnj:', '91'), ('Nombre del PNJ:', '91'), ('Número de la sesión: título de la sesión/aventura:', '128'),
    ('Objetos mágicos', '130'), ('Conflictos de la campaña', '132'), ('De las bestias', '175'), ('Nombre del bastión: nombre del personaje:', '353'),
    ('Instalaciones básicas', '353'), ('366 apéndice b i mapas', '366'), ('368 apéndice b i mapas', '368'), ('370 apéndice b i mapas', '370'),
}
REGLAS_NOMBRE = {  # (nombre, página) → (nombre nuevo, texto que sobra al principio)
    ('Característlcas, pruebas de característica y tiradas de salvación', '28'): ('Características, pruebas de característica y tiradas de salvación', ''),
    ('¿los jugadores deben registrar', '40'): ('¿Los jugadores deben registrar las raciones?', 'LAS RACIONES? '),
    ('L: elige las características', '59'): ('1: elige las características', ''),
    ('Yggdrasil, elarbol del mundo', '178'): ('Yggdrasil, el árbol del mundo', ''),
    ('Valor de objetos mágicos según', '217'): ('Valor de objetos mágicos según su rareza', 'SU RAREZA '),
    ('Frecuencia de', '333'): ('Frecuencia de los turnos de bastión', 'LOS TURNOS DE BASTIÓN '),
    ('Objetos mágicos', '326'): ('Objetos mágicos aleatorios', 'ALEATORIOS '),
    ('De objetos mágicos', '221'): ('Tiempo y precio de fabricación de objetos mágicos', ''),
    ('De objetos mágicos', '222'): ('Rasgos especiales de objetos mágicos', ''),
    ('Del objeto mágico', '222'): ('Creador o destinatario del objeto mágico', ''),
    ('Captar la atención', '26'): ('Captar la atención de los jugadores', 'DE LOS JUGADORES '),
    ('Objetos mágicos concedidos', '217'): ('Objetos mágicos concedidos según el nivel', 'SEGÚN EL NIVEL '),
    ('Objetos mágicos concedidos según el nivel', '218'): ('Tabla de objetos mágicos concedidos según el nivel', ''),
    ('Página del mm:', '91'): ('Secretos de PNJ (continuación)', ''),
    ('La muerte debe serjusta', '79'): ('La muerte debe ser justa', ''),
}
CAPITULARES = [  # la letra capital de cada capítulo no salió en el OCR
    ('<p>ONFORME A LOS FUNDAMENTOS EXPLICADOS en', '<p>Conforme a los fundamentos explicados en'),
    ('<p>IENTRAS QUE LOS CAPíTULOS 1 Y 2 SE centran', '<p>Mientras que los capítulos 1 y 2 se centran'),
    ('<p>A CREES TUS PROPIAS AVENTURAS O RECURRAS a', '<p>Ya crees tus propias aventuras o recurras a'),
    ('<p>I LOS ENCUENTROS SON LA PIEDRA ANGULAR DE las', '<p>Si los encuentros son la piedra angular de las'),
    ('<p>OS MUNDOS DE FORMAN PARTE DE UN inmenso', '<p>Los mundos de D&amp;D forman parte de un inmenso'),
    ('<p>N BASTIÓN ES UN LUGAR QUE PERTENECE a', '<p>Un bastión es un lugar que pertenece a'),
    ('<p>TIEMPO TRANSCURRIDO (DÍAS/HORAS) llenes permiso para fotocopiar esta página para uso personal.</p>', ''),
    (' Los SAGR ROS OE RAO SON</p>', '</p>'), ('<p><b><i>Y \'ESTIVALE VELONA.</i></b> una entidad', '<p>una entidad'),
    (' RASGOS ESPECIALES</p>', '</p>'), (' Daño de relámpago 2d6 3 2d4 4</li>', '</li>'), ('<p>hechicero o mago) 2 Este bastón tiene 20 cargas', '<p>hechicero o mago) Este bastón tiene 20 cargas'),
    ('Un instrunlento de los bardos', 'Un instrumento de los bardos'), ('Infrecuente Cuando bebas esta poción', 'Cuando bebas esta poción'),
]


def nombre_propio(n):
    for a, b in NOMBRES_PROPIOS.items():
        n = re.sub(rf'(?<![{L}{U}]){re.escape(a)}(?![{L}{U}])', b, n, flags=re.I)
    n = re.sub(r'^¿([a-záéíóú])', lambda mm: '¿' + mm.group(1).upper(), n)
    return n


def separa_tablero(m):
    """El Tablero de espiritismo (p. 311) quedó pegado al final del Sombrero de múltiples conjuros, tras su tabla."""
    if any(o['n'] == 'Tablero de espiritismo' for o in m['objetos']):
        return
    for x in m['objetos']:
        corte = ' Objeto maravilloso, muy raro Este tablero ornamentado'
        if x['n'] == 'Sombrero de múltiples conjuros' and corte in x['d']:
            antes, despues = x['d'].split(corte, 1)
            i = antes.find(' 1d100 Efecto ')
            if i > 0:  # la tabla en línea está ya en tablas: «Sombrero de múltiples conjuros: conjuro desconocido»
                antes = antes[:i]
            x['d'] = antes.rstrip() + '</p>'
            texto = 'Este tablero ornamentado' + despues.split(' Conjuro Coste en cargas')[0]
            texto = texto.replace('"Sí" y "NO"', '"Sí" y "No"').replace('</p>', '')
            sitio = next((i for i, o in enumerate(m['objetos']) if o['n'].startswith('Talismán')), len(m['objetos']))
            m['objetos'].insert(sitio, {'n': 'Tablero de espiritismo', 't': 'Objeto maravilloso', 'r': 'muy raro', 's': '', 'k': 'magico',
                                 'd': f'<p>{texto}</p><p><i>Augurio</i>: 1 carga. <i>Comunión</i>: 3 cargas.</p>', 'pg': '311',
                                 'pend': True, 'dudas': ['texto leído de un escaneado con OCR: compruébalo con el libro']})
            LOG['objeto'].append(('separado del Sombrero de múltiples conjuros', 'Tablero de espiritismo'))
            return


def por_entrada(m):
    separa_tablero(m)
    for x in m['objetos']:
        d = re.sub(r'^<p>', '', x['d'])
        for (pg, ini), campos in OBJETOS_SIN_TITULO.items():
            if x.get('pg') == pg and d.startswith(ini):
                for k, v in campos.items():
                    if k in ('n', 't', 'r', 's'):
                        x[k] = v
                if 'quita' in campos:
                    x['d'] = '<p>' + campos.get('pon', '') + d[len(campos['quita']):]
                if any(q for q in x.get('dudas', []) if 'no se halló el título' in q):
                    LOG['objeto'].append((ini[:40], x['n']))
                x['dudas'] = [q for q in x.get('dudas', []) if 'no se halló el título' not in q]
        for k, v in OBJ_FIJAS.get(x['n'], {}).items():
            x[k] = v
        # «(requiere sintonización por parte de un bardo,» partido entre la rareza y el texto
        r = x.get('r', '')
        if '(requiere sintonización' in r and ')' not in r.split('(requiere sintonización')[1]:
            mm = re.match(r'<p>([^)]*)\)\s*', x['d'])
            if mm:
                antes, sint = r.split('(requiere sintonización', 1)
                x['r'] = antes.strip()
                x['s'] = ('requiere sintonización' + sint + ' ' + mm.group(1)).replace('  ', ' ').strip()
                x['d'] = '<p>' + x['d'][mm.end():]
                LOG['sintonizacion'].append((x['n'], x['s']))
        if x.get('r', '').endswith('(requiere sintonización') or x.get('r', '').endswith('(requiere sintonización)'):
            x['r'] = x['r'].split(' (requiere')[0]; x['s'] = 'requiere sintonización'
        x['n'] = nombre_propio(x['n'])
    fuera = [x for x in m['reglas'] if (x['n'], x.get('pg')) in REGLAS_FUERA]
    for x in fuera:
        LOG['regla-fuera'].append((x['n'], x.get('pg')))
    m['reglas'] = [x for x in m['reglas'] if (x['n'], x.get('pg')) not in REGLAS_FUERA]
    for x in m['reglas']:
        k = (x['n'], x.get('pg'))
        if k in REGLAS_NOMBRE:
            nuevo, sobra = REGLAS_NOMBRE[k]
            x['n'] = nuevo
            if sobra and x['d'].startswith('<p>' + sobra):
                x['d'] = '<p>' + x['d'][len(sobra) + 3:]
            LOG['regla-nombre'].append((k[0], nuevo))
        x['n'] = nombre_propio(x['n'])
    # Vademécum de Greyhawk: las pp. 162 y 164 se cortaron por un pie de ilustración y por la cabecera de página
    vad = next((x for x in m['reglas'] if x['n'] == 'Vademécum de Greyhawk'), None)
    sobras = [x for x in m['reglas'] if x['n'] in ('Jornaoa*9e álegres procesiones', '164 capítulo 5 1 Greyhawk', '164 capítulo 5 1 greyhawk')]
    if vad and sobras:
        for x in sobras:
            vad['d'] += x['d']; LOG['regla-unida'].append((x['n'], vad['n']))
        m['reglas'] = [x for x in m['reglas'] if x not in sobras]
    glo = next((x for x in m['reglas'] if x['n'] == 'Glosario de conocimientos'), None)
    ap = next((x for x in m['reglas'] if x['n'] == 'Apéndice a' and x.get('pg') == '354'), None)
    if glo and ap:
        glo['d'] = re.sub(r'</p>$', ' ', glo['d']) + re.sub(r'^<p>', '', ap['d']); m['reglas'].remove(ap); LOG['regla-unida'].append(('Apéndice a', glo['n']))
    for s in ('reglas', 'objetos'):
        for x in m[s]:
            for a, b in CAPITULARES:
                if a in x['d']:
                    x['d'] = x['d'].replace(a, b); LOG['capitular'].append((a[:50], b[:50]))


def main():
    m = json.load(open(RUTA, encoding='utf-8'))
    for sec in ('objetos', 'reglas', 'tablas'):
        m[sec] = [recorre(x) for x in m[sec]]
    por_entrada(m)
    maqueta(m)
    for k, v in LOG.items():
        print(f'{k}: {len(v)}')
    print('total', sum(len(v) for v in LOG.values()))
    if INFORME:
        with open(INFORME, 'w', encoding='utf-8') as f:
            for k, v in LOG.items():
                f.write(f'===== {k} ({len(v)})\n')
                for a, b in v:
                    f.write(f'{a}  →  {b}\n'.replace('\n', ' ') + '\n')
    if ESCRIBIR:
        with open(RUTA, 'w', encoding='utf-8') as f:
            json.dump(m, f, ensure_ascii=False, indent=1)
        print('escrito', RUTA)


if __name__ == '__main__':
    main()
