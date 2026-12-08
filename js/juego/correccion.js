// Corrección de respuestas del juego.
import { normalizar } from '../texto.js';

/** Normaliza un nombre para compararlo: sin tildes, mayúsculas, comillas ni signos. */
export function limpiarNombre(texto) {
  return normalizar(texto)
    .replace(/[«»"'“”‘’.,;:()/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Distancia de edición (Levenshtein) para tolerar erratas pequeñas al escribir nombres largos. */
function distancia(a, b) {
  const fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let previo = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, previo + (a[i - 1] === b[j - 1] ? 0 : 1));
      previo = temp;
    }
  }
  return fila[b.length];
}

/** Errores de tecleo permitidos: uno por cada 15 letras (los nombres cortos, como «Mercaderías A», deben ser exactos). */
function tolerancia(nombre) {
  return Math.floor(nombre.length / 15);
}

/**
 * Corrige una respuesta. Devuelve 'acierto', 'parcial' o 'fallo'.
 * - nombre→número: acierto si el número coincide; parcial si coinciden las dos primeras cifras (subgrupo).
 * - número→nombre: acierto si el nombre coincide (sin tildes, mayúsculas ni signos, con erratas mínimas).
 */
export function corregir(cuenta, respuesta, modo) {
  if (modo === 'nombre-numero') {
    const num = String(respuesta ?? '').replace(/\D/g, '');
    if (!num) return 'fallo';
    if (num === cuenta.numero) return 'acierto';
    return num.slice(0, 2) === cuenta.subgrupo && num.length >= 2 ? 'parcial' : 'fallo';
  }
  const dada = limpiarNombre(respuesta);
  const buena = limpiarNombre(cuenta.nombre);
  if (!dada) return 'fallo';
  if (dada === buena) return 'acierto';
  return distancia(dada, buena) <= tolerancia(buena) ? 'acierto' : 'fallo';
}

/** Puntos de cada resultado (el acierto parcial vale medio punto). */
export const PUNTOS = { acierto: 1, parcial: 0.5, fallo: 0 };
