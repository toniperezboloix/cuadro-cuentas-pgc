// Estadísticas del juego: rachas, días seguidos, aciertos por grupo y cuentas más falladas.
import { leer, guardar } from '../almacen.js';

const CLAVE = 'juego:estadisticas'; // el modo asientos usa 'asientos:estadisticas'

function vacias() {
  return {
    respondidas: 0, aciertos: 0, parciales: 0, fallos: 0,
    racha: 0, mejorRacha: 0,
    ultimoDia: null, diasSeguidos: 0, mejorDiasSeguidos: 0,
    porGrupo: {}, fallosPorCuenta: {},
  };
}

export function cargarEstadisticas(clave = CLAVE) {
  const e = leer(clave, null);
  const est = e && typeof e.respondidas === 'number' ? { ...vacias(), ...e } : vacias();
  Object.defineProperty(est, 'clave', { value: clave, enumerable: false });
  return est;
}

/** Fecha local en formato AAAA-MM-DD. */
function hoy(fecha = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}`;
}

function ayer() {
  const f = new Date();
  f.setDate(f.getDate() - 1);
  return hoy(f);
}

/** Racha: aciertos completos seguidos (un fallo o un acierto parcial la cortan). */
export function registrarEnEstadisticas(est, cuenta, resultado) {
  est.respondidas += 1;
  if (resultado === 'acierto') est.aciertos += 1;
  else if (resultado === 'parcial') est.parciales += 1;
  else est.fallos += 1;

  est.racha = resultado === 'acierto' ? est.racha + 1 : 0;
  est.mejorRacha = Math.max(est.mejorRacha, est.racha);

  const dia = hoy();
  if (est.ultimoDia !== dia) {
    est.diasSeguidos = est.ultimoDia === ayer() ? est.diasSeguidos + 1 : 1;
    est.ultimoDia = dia;
    est.mejorDiasSeguidos = Math.max(est.mejorDiasSeguidos, est.diasSeguidos);
  }

  const g = cuenta.numero[0];
  const grupo = est.porGrupo[g] ?? { respondidas: 0, puntos: 0 };
  grupo.respondidas += 1;
  grupo.puntos += resultado === 'acierto' ? 1 : resultado === 'parcial' ? 0.5 : 0;
  est.porGrupo[g] = grupo;

  if (resultado !== 'acierto') est.fallosPorCuenta[cuenta.numero] = (est.fallosPorCuenta[cuenta.numero] ?? 0) + 1;

  guardar(est.clave ?? CLAVE, est);
}

/** Días seguidos vigentes: si el último día jugado no es hoy ni ayer, la racha de días ya se ha roto. */
export function diasSeguidosActuales(est) {
  return est.ultimoDia === hoy() || est.ultimoDia === ayer() ? est.diasSeguidos : 0;
}

export function masFalladas(est, n = 5) {
  return Object.entries(est.fallosPorCuenta)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n);
}

export function porcentaje(puntos, total) {
  return total ? Math.round((puntos / total) * 100) : 0;
}

/** Borra estadísticas y repaso de un modo ('juego' o 'asientos'). */
export function borrarProgreso(modo = 'juego') {
  guardar(`${modo}:estadisticas`, vacias());
  guardar(`${modo}:repaso`, { contador: 0, pendientes: {} });
}
