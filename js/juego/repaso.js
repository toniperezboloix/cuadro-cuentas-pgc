// Repaso de fallos por número de preguntas (no por días), guardado entre sesiones.
// Una cuenta fallada vuelve a salir al cabo de 25 preguntas; si entonces se acierta, queda dominada.
import { leer, guardar } from '../almacen.js';

export const PREGUNTAS_HASTA_REPASO = 25;
const CLAVE = 'juego:repaso'; // el modo asientos usa 'asientos:repaso'

/** Estado: { contador: preguntas respondidas en total, pendientes: { numero: pregunta en la que vuelve } } */
export function cargarRepaso(clave = CLAVE) {
  const r = leer(clave, null);
  const valido = r && typeof r.contador === 'number' && r.pendientes && typeof r.pendientes === 'object';
  const repaso = valido ? r : { contador: 0, pendientes: {} };
  Object.defineProperty(repaso, 'clave', { value: clave, enumerable: false });
  return repaso;
}

export function guardarRepaso(repaso) {
  guardar(repaso.clave ?? CLAVE, repaso);
}

export function estaPendiente(repaso, numero) {
  return Object.prototype.hasOwnProperty.call(repaso.pendientes, numero);
}

export function tocaRepasar(repaso, numero) {
  return estaPendiente(repaso, numero) && repaso.pendientes[numero] <= repaso.contador;
}

/** Cuentas pendientes que ya toca repasar, de la más antigua a la más reciente. */
export function listasParaRepasar(repaso, numerosPermitidos) {
  return Object.entries(repaso.pendientes)
    .filter(([numero, vuelve]) => vuelve <= repaso.contador && numerosPermitidos.has(numero))
    .sort((a, b) => a[1] - b[1])
    .map(([numero]) => numero);
}

/**
 * Registra una respuesta y avanza el contador.
 * Fallo o acierto parcial: la cuenta vuelve dentro de 25 preguntas.
 * Acierto cuando tocaba repasarla: queda dominada y sale del repaso.
 */
export function registrarEnRepaso(repaso, numero, resultado) {
  const tocaba = tocaRepasar(repaso, numero);
  repaso.contador += 1;
  if (resultado === 'acierto') {
    if (tocaba) delete repaso.pendientes[numero];
  } else {
    repaso.pendientes[numero] = repaso.contador + PREGUNTAS_HASTA_REPASO;
  }
  guardarRepaso(repaso);
  return { dominada: resultado === 'acierto' && tocaba };
}

export function resumenRepaso(repaso, numerosPermitidos) {
  const todas = Object.keys(repaso.pendientes);
  return {
    pendientes: todas.length,
    listas: listasParaRepasar(repaso, numerosPermitidos).length,
  };
}
