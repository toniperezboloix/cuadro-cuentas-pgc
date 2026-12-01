// Búsqueda por número, nombre o descripción, sin distinguir tildes ni mayúsculas.
import { normalizar } from './texto.js';

export function buscar(cuentas, consulta, { soloPymes = false } = {}) {
  const q = normalizar(consulta);
  if (!q) return [];
  const terminos = q.split(/\s+/);
  const esNumero = /^\d+$/.test(q);

  return cuentas
    .filter((c) => !soloPymes || c.pymes)
    .map((c) => {
      if (esNumero) return c.numero.startsWith(q) ? { c, puntos: 100 - c.numero.length } : null;
      const nombre = normalizar(c.nombre);
      const desc = normalizar(c.descripcion);
      if (!terminos.every((t) => nombre.includes(t) || desc.includes(t))) return null;
      const enNombre = terminos.filter((t) => nombre.includes(t)).length;
      return { c, puntos: enNombre * 10 + (nombre.startsWith(terminos[0]) ? 5 : 0) };
    })
    .filter(Boolean)
    .sort((a, b) => b.puntos - a.puntos || a.c.numero.localeCompare(b.c.numero))
    .map((r) => r.c);
}
