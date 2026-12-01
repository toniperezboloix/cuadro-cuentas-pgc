// Carga de los datos del cuadro de cuentas (un JSON por grupo en /data).

export const GRUPOS = [
  { numero: 1, nombre: 'Financiación básica' },
  { numero: 2, nombre: 'Activo no corriente' },
  { numero: 3, nombre: 'Existencias' },
  { numero: 4, nombre: 'Acreedores y deudores por operaciones comerciales' },
  { numero: 5, nombre: 'Cuentas financieras' },
  { numero: 6, nombre: 'Compras y gastos' },
  { numero: 7, nombre: 'Ventas e ingresos' },
  { numero: 8, nombre: 'Gastos imputados al patrimonio neto' },
  { numero: 9, nombre: 'Ingresos imputados al patrimonio neto' },
];

const cache = new Map();

/** Devuelve el JSON de un grupo o null si todavía no existe. */
export async function cargarGrupo(numero) {
  if (cache.has(numero)) return cache.get(numero);
  const promesa = fetch(`data/grupo-${numero}.json`)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  cache.set(numero, promesa);
  return promesa;
}

/** Carga todos los grupos disponibles. */
export async function cargarTodos() {
  const datos = await Promise.all(GRUPOS.map((g) => cargarGrupo(g.numero)));
  return datos.filter(Boolean);
}

/** Lista plana de todas las cuentas de los grupos cargados. */
export async function todasLasCuentas() {
  const grupos = await cargarTodos();
  return grupos.flatMap((g) => g.cuentas);
}

export async function buscarCuenta(numero) {
  const grupo = await cargarGrupo(Number(String(numero)[0]));
  return grupo?.cuentas.find((c) => c.numero === String(numero)) ?? null;
}

export async function buscarSubgrupo(numero) {
  const grupo = await cargarGrupo(Number(String(numero)[0]));
  const sub = grupo?.subgrupos.find((s) => s.numero === String(numero));
  return sub ? { grupo, subgrupo: sub } : null;
}
