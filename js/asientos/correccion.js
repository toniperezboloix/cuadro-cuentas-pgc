// Corrección de asientos: cuentas, lado (debe/haber) e importes.

/** Convierte lo que escribe el usuario en un número: admite «1.210,50», «1210,5», «1210.5» y «1.210». */
export function parsearImporte(texto) {
  let t = String(texto ?? '').replace(/[\s€]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

/** Suma importes por cuenta en un lado: { cuenta: importe }. */
function porCuenta(lineas) {
  const m = new Map();
  for (const l of lineas) m.set(l.cuenta, Math.round(((m.get(l.cuenta) ?? 0) + (l.importe ?? 0)) * 100) / 100);
  return m;
}

const igual = (a, b) => Math.abs(a - b) < 0.005;

/**
 * Compara el asiento del usuario con la solución.
 * lineas: [{ lado: 'debe'|'haber', cuenta, importe }]
 * Devuelve el resultado ('acierto', 'parcial' si cuentas y lados están bien pero falla algún importe, o 'fallo'),
 * una marca por línea del usuario ('bien', 'importe' o 'mal') y las líneas de la solución que faltan.
 */
export function corregirAsiento(asiento, lineas) {
  const sol = {
    debe: porCuenta(asiento.filter((l) => l.debe !== undefined).map((l) => ({ cuenta: l.cuenta, importe: l.debe }))),
    haber: porCuenta(asiento.filter((l) => l.haber !== undefined).map((l) => ({ cuenta: l.cuenta, importe: l.haber }))),
  };
  const usu = {
    debe: porCuenta(lineas.filter((l) => l.lado === 'debe')),
    haber: porCuenta(lineas.filter((l) => l.lado === 'haber')),
  };
  const marcas = [];
  for (const lado of ['debe', 'haber']) {
    for (const [cuenta, importe] of usu[lado]) {
      const esperado = sol[lado].get(cuenta);
      const estado = esperado === undefined ? 'mal' : igual(esperado, importe) ? 'bien' : 'importe';
      marcas.push({ lado, cuenta, importe, estado, esperado });
    }
  }
  const faltan = [];
  for (const lado of ['debe', 'haber']) {
    for (const [cuenta, importe] of sol[lado]) if (!usu[lado].has(cuenta)) faltan.push({ lado, cuenta, importe });
  }
  const cuentasBien = !faltan.length && marcas.every((m) => m.estado !== 'mal');
  const resultado = cuentasBien ? (marcas.every((m) => m.estado === 'bien') ? 'acierto' : 'parcial') : 'fallo';

  const suma = (lado) => [...usu[lado].values()].reduce((a, b) => a + b, 0);
  return { resultado, marcas, faltan, totalDebe: suma('debe'), totalHaber: suma('haber') };
}
