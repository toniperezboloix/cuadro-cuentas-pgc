// Operaciones para practicar asientos: salen de los ejemplos de cada ficha.

/**
 * Una operación por ejemplo distinto. Se descartan los asientos que llevan la misma cuenta
 * en el debe y en el haber (variaciones de existencias), porque no se pueden montar con fichas.
 */
export function construirOperaciones(cuentas) {
  const pymes = new Map(cuentas.map((c) => [c.numero, c.pymes]));
  const vistos = new Set();
  const ops = [];
  for (const c of cuentas) {
    const { operacion, asiento } = c.ejemplo;
    if (vistos.has(operacion)) continue;
    vistos.add(operacion);
    const debe = new Set(asiento.filter((l) => l.debe !== undefined).map((l) => l.cuenta));
    if (asiento.some((l) => l.haber !== undefined && debe.has(l.cuenta))) continue;
    ops.push({
      id: c.numero, // número de la ficha de la que sale el ejemplo
      numero: c.numero,
      grupo: Number(c.numero[0]),
      operacion,
      asiento,
      pymes: asiento.every((l) => pymes.get(l.cuenta) === true),
    });
  }
  return ops;
}

export function filtrarOperaciones(ops, { grupos, soloPymes }) {
  return ops.filter((o) => grupos.includes(o.grupo) && (!soloPymes || o.pymes));
}

function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Fichas para montar el asiento: las cuentas buenas y otras parecidas
 * (mismo subgrupo y misma longitud primero, luego mismo grupo) hasta llegar a 8.
 */
export function fichas(op, cuentas, total = 8) {
  const buenas = [...new Set(op.asiento.map((l) => l.cuenta))];
  const elegidas = new Set(buenas);
  const porNumero = new Map(cuentas.map((c) => [c.numero, c]));
  const niveles = [
    (c, b) => c.numero.slice(0, 2) === b.slice(0, 2) && c.numero.length === b.length,
    (c, b) => c.numero[0] === b[0] && c.numero.length === b.length,
    (c, b) => c.numero.length === b.length,
  ];
  const objetivo = Math.max(total, buenas.length + 4);
  for (const nivel of niveles) {
    for (const c of barajar(cuentas)) {
      if (elegidas.size >= objetivo) break;
      if (elegidas.has(c.numero)) continue;
      if (buenas.some((b) => nivel(c, b))) elegidas.add(c.numero);
    }
  }
  return [...elegidas].map((n) => porNumero.get(n)).filter(Boolean).sort((a, b) => a.numero.localeCompare(b.numero));
}
