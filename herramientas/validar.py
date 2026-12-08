# Valida un data/grupo-N.json: campos, nombres literales del cuadro del PGC, asientos cuadrados y cuentas relacionadas.
# Uso: pdftotext -layout PGC.pdf pgc.txt && python3 -I herramientas/validar.py data/grupo-N.json pgc.txt
import json, re, sys

def cuadro(txt):
    """{numero: nombre} de la 4ª parte, resolviendo números sin punto y nombres partidos en dos líneas."""
    txt = txt[:txt.index('QUINTA PARTE')]
    lines = [l.strip() for l in txt.split('\n')]
    lines = [l for l in lines if l and not re.match(r'^(BOLETÍN|LEGISLACIÓN|Página \d)', l)]
    out = {}
    for i, l in enumerate(lines):
        m = re.match(r'^(\d{3,5})\.?\s+(\S.*)$', l)
        if m and not re.match(r'^\d', m.group(2)):
            out.setdefault(m.group(1), re.sub(r'\s+', ' ', m.group(2)).strip().rstrip('.'))
        elif re.match(r'^\d{3,5}\.$', l):
            out.setdefault(l[:-1], re.sub(r'\s+', ' ', lines[i-1] + ' ' + lines[i+1]).strip().rstrip('.'))
    return out

d = json.load(open(sys.argv[1], encoding='utf-8'))
pgc = open(sys.argv[2], encoding='utf-8').read()
norm = re.sub(r'\s+', ' ', pgc)
nombres = cuadro(pgc)
existe = set(nombres) | set(re.findall(r'^\s+(\d{3,5})\.', pgc, re.M))

def literal(n, nombre):
    return nombres.get(n) == nombre or nombre in norm

errs = []
nums = [c['numero'] for c in d['cuentas']]
if len(nums) != len(set(nums)): errs.append('duplicados')
campos = ['numero','nombre','subgrupo','descripcion','naturaleza','destino','seCarga','seAbona','ejemplo','relacionadas','pymes']
for c in d['cuentas']:
    for f in campos:
        if f not in c: errs.append(f"{c['numero']}: falta {f}")
    if not literal(c['numero'], c['nombre']): errs.append(f"{c['numero']}: nombre no literal: {c['nombre']}")
    a = c['ejemplo']['asiento']
    deb = round(sum(l.get('debe', 0) for l in a), 2); hab = round(sum(l.get('haber', 0) for l in a), 2)
    if deb != hab: errs.append(f"{c['numero']}: asiento descuadrado {deb} != {hab}")
    if not any(l['cuenta'].startswith(c['numero']) for l in a):
        errs.append(f"{c['numero']}: la cuenta no aparece en su ejemplo")
    for l in a:
        if not literal(l['cuenta'], l['nombre']): errs.append(f"{c['numero']}: nombre en asiento no literal: {l['cuenta']} {l['nombre']}")
    for r in c['relacionadas']:
        if r not in existe: errs.append(f"{c['numero']}: relacionada inexistente {r}")
        if r == c['numero']: errs.append(f"{c['numero']}: se relaciona consigo misma")
print('\n'.join(errs) or 'OK')
print(len(nums), 'cuentas;', sum(c['pymes'] for c in d['cuentas']), 'en PYMES')
