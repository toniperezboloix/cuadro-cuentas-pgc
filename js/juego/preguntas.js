// Selección de cuentas para preguntar y opciones del modo test.
import { listasParaRepasar, estaPendiente } from './repaso.js';

/** Cuentas que entran en el juego según los filtros. */
export function filtrarCuentas(cuentas, { grupos, cifras, soloPymes }) {
  return cuentas.filter(
    (c) =>
      grupos.includes(Number(c.numero[0])) &&
      (cifras === 'todas' || c.numero.length === 3) &&
      (!soloPymes || c.pymes),
  );
}

function alAzar(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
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
 * Elige la siguiente cuenta: primero un fallo al que ya le toca volver;
 * si no hay, una al azar que no esté esperando su repaso ni haya salido hace poco.
 */
export function siguienteCuenta(pool, repaso, recientes) {
  const porNumero = new Map(pool.map((c) => [c.numero, c]));
  const listas = listasParaRepasar(repaso, new Set(porNumero.keys()));
  if (listas.length) return { cuenta: porNumero.get(listas[0]), esRepaso: true };

  const libres = pool.filter((c) => !estaPendiente(repaso, c.numero));
  const sinRepetir = libres.filter((c) => !recientes.includes(c.numero));
  const candidatas = sinRepetir.length ? sinRepetir : libres.length ? libres : pool;
  return { cuenta: alAzar(candidatas), esRepaso: false };
}

/**
 * Cuatro opciones para el modo test. Las incorrectas salen, por este orden, del mismo subgrupo,
 * del mismo grupo y del resto, para que la buena no sea evidente.
 */
export function opcionesTest(cuenta, todas, modo, cantidad = 4) {
  const texto = (c) => (modo === 'nombre-numero' ? c.numero : c.nombre);
  const usados = new Set([texto(cuenta)]);
  const distractores = [];
  const mismaLongitud = (c) => c.numero.length === cuenta.numero.length;
  const niveles = [
    todas.filter((c) => c.subgrupo === cuenta.subgrupo && mismaLongitud(c)),
    todas.filter((c) => c.subgrupo === cuenta.subgrupo),
    todas.filter((c) => c.numero[0] === cuenta.numero[0] && mismaLongitud(c)),
    todas.filter(mismaLongitud),
  ];
  for (const nivel of niveles) {
    for (const c of barajar(nivel)) {
      if (distractores.length >= cantidad - 1) break;
      if (usados.has(texto(c))) continue;
      usados.add(texto(c));
      distractores.push(c);
    }
  }
  return barajar([cuenta, ...distractores]);
}
