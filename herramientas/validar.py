# Valida un data/grupo-N.json: campos, nombres literales del PGC, asientos cuadrados y cuentas relacionadas.
# Uso: pdftotext -layout PGC.pdf pgc.txt && python3 -I herramientas/validar.py data/grupo-1.json pgc.txt
import json, re, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
pgc = open(sys.argv[2], encoding='utf-8').read()
norm = re.sub(r'\s+', ' ', pgc)
nums_all = set(re.findall(r'^\s+(\d{3,5})\.', pgc, re.M))
errs = []
nums = [c['numero'] for c in d['cuentas']]
if len(nums) != len(set(nums)): errs.append('duplicados')
campos = ['numero','nombre','subgrupo','descripcion','naturaleza','destino','seCarga','seAbona','ejemplo','relacionadas','pymes']
for c in d['cuentas']:
    for f in campos:
        if f not in c: errs.append(f"{c['numero']}: falta {f}")
    if c['nombre'] not in norm: errs.append(f"{c['numero']}: nombre no literal: {c['nombre']}")
    a = c['ejemplo']['asiento']
    deb = round(sum(l.get('debe',0) for l in a),2); hab = round(sum(l.get('haber',0) for l in a),2)
    if deb != hab: errs.append(f"{c['numero']}: asiento descuadrado {deb} != {hab}")
    if not any(l['cuenta'] == c['numero'] or l['cuenta'].startswith(c['numero']) for l in a):
        errs.append(f"{c['numero']}: la cuenta no aparece en su ejemplo")
    for l in a:
        if l['nombre'] not in norm: errs.append(f"{c['numero']}: nombre en asiento no literal: {l['cuenta']} {l['nombre']}")
    for r in c['relacionadas']:
        if r not in nums_all: errs.append(f"{c['numero']}: relacionada inexistente {r}")
        if r == c['numero']: errs.append(f"{c['numero']}: se relaciona consigo misma")
print('\n'.join(errs) or 'OK')
print(len(nums), 'cuentas;', sum(c['pymes'] for c in d['cuentas']), 'en PYMES')
