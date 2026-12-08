// Partida libre: preguntas de una en una, sin fin, hasta pulsar «Terminar».
import { escaparHtml } from '../texto.js';
import { corregir, PUNTOS } from '../juego/correccion.js';
import { siguienteCuenta, opcionesTest } from '../juego/preguntas.js';
import { cargarRepaso, registrarEnRepaso, resumenRepaso } from '../juego/repaso.js';
import { cargarEstadisticas, registrarEnEstadisticas } from '../juego/estadisticas.js';

const RECIENTES = 15;
const coma = (n) => String(n).replace('.', ','); // cuentas que no se repiten al azar hasta pasadas estas preguntas

const ESTILO = {
  acierto: { caja: 'bg-emerald-50 border-emerald-300 text-emerald-900', titulo: '¡Correcto!' },
  parcial: { caja: 'bg-amber-50 border-amber-300 text-amber-900', titulo: 'Casi: has acertado el subgrupo (medio punto)' },
  fallo: { caja: 'bg-rose-50 border-rose-300 text-rose-900', titulo: 'Fallo' },
};

export function iniciarPartida(raiz, { pool, todas, config, alTerminar, alResponder }) {
  const repaso = cargarRepaso();
  const est = cargarEstadisticas();
  const numerosPool = new Set(pool.map((c) => c.numero));
  const sesion = { respondidas: 0, puntos: 0, aciertos: 0, parciales: 0, fallos: 0, racha: 0, mejorRacha: 0 };
  const recientes = [];
  let actual = null; // { cuenta, esRepaso, opciones, respondida }

  const pregunta = (c) =>
    config.modo === 'nombre-numero'
      ? `<p class="text-xs uppercase tracking-wide text-slate-500 mb-1">¿Qué número tiene?</p>
         <p class="text-lg font-semibold">${escaparHtml(c.nombre)}</p>`
      : `<p class="text-xs uppercase tracking-wide text-slate-500 mb-1">¿Cómo se llama la cuenta?</p>
         <p class="num font-mono text-3xl font-bold text-indigo-700">${c.numero}</p>`;

  function cabecera() {
    const r = resumenRepaso(repaso, numerosPool);
    return `<div data-cabecera class="flex items-center justify-between text-xs text-slate-500 mb-3">
      <span>Sesión: <b class="num text-slate-800">${coma(sesion.puntos)}/${sesion.respondidas}</b> · racha <b class="num text-slate-800">${sesion.racha}</b></span>
      <span>Fallos en repaso: <b class="num text-slate-800">${r.pendientes}</b></span>
    </div>`;
  }

  function zonaRespuesta() {
    if (config.respuesta === 'test') {
      return `<div class="grid gap-2" data-opciones>${actual.opciones
        .map((c, i) => `<button type="button" data-opcion="${i}"
          class="text-left rounded-lg border border-slate-300 bg-white px-3 py-3 hover:border-indigo-500">
          ${config.modo === 'nombre-numero' ? `<span class="num font-mono font-semibold">${c.numero}</span>` : escaparHtml(c.nombre)}
        </button>`).join('')}</div>`;
    }
    const numerico = config.modo === 'nombre-numero';
    return `<form data-escrita class="flex gap-2">
      <input name="respuesta" autocomplete="off" autocapitalize="off" spellcheck="false" ${numerico ? 'inputmode="numeric" pattern="[0-9]*"' : ''}
        placeholder="${numerico ? 'Número de la cuenta' : 'Nombre de la cuenta'}"
        class="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
      <button class="rounded-lg bg-indigo-600 text-white px-4 py-2 font-medium">Comprobar</button>
    </form>`;
  }

  function pintarPregunta() {
    const { cuenta, esRepaso } = siguienteCuenta(pool, repaso, recientes);
    actual = { cuenta, esRepaso, respondida: false, opciones: config.respuesta === 'test' ? opcionesTest(cuenta, todas, config.modo) : null };
    raiz.innerHTML = `${cabecera()}
      <div class="rounded-xl border border-slate-200 bg-white p-4 mb-3">
        ${esRepaso ? '<p class="text-xs font-medium text-amber-700 mb-2">Repaso de un fallo</p>' : ''}
        ${pregunta(cuenta)}
      </div>
      <div data-respuesta class="mb-3">${zonaRespuesta()}</div>
      <div data-resultado></div>
      <div class="flex justify-between gap-2 mt-4">
        <button type="button" data-no-se class="text-sm text-slate-500 underline">No lo sé</button>
        <button type="button" data-terminar class="text-sm text-slate-700 underline">Terminar</button>
      </div>`;
    raiz.querySelector('input[name="respuesta"]')?.focus();
  }

  /** Registra la respuesta. En el test se pasa el resultado ya decidido y la opción elegida. */
  function responder({ texto = null, resultado = null, indice = null }) {
    if (!actual || actual.respondida) return;
    actual.respondida = true;
    const { cuenta } = actual;
    const final = resultado ?? (texto === null ? 'fallo' : corregir(cuenta, texto, config.modo));

    const { dominada } = registrarEnRepaso(repaso, cuenta.numero, final);
    registrarEnEstadisticas(est, cuenta, final);
    alResponder?.();
    sesion.respondidas += 1;
    sesion.puntos += PUNTOS[final];
    sesion[{ acierto: 'aciertos', parcial: 'parciales', fallo: 'fallos' }[final]] += 1;
    sesion.racha = final === 'acierto' ? sesion.racha + 1 : 0;
    sesion.mejorRacha = Math.max(sesion.mejorRacha, sesion.racha);
    recientes.push(cuenta.numero);
    if (recientes.length > RECIENTES) recientes.shift();

    raiz.querySelectorAll('[data-respuesta] input, [data-respuesta] button').forEach((el) => { el.disabled = true; });
    if (actual.opciones) {
      raiz.querySelectorAll('[data-opcion]').forEach((boton) => {
        const c = actual.opciones[Number(boton.dataset.opcion)];
        if (c.numero === cuenta.numero) boton.classList.add('border-emerald-500', 'bg-emerald-50');
        else if (boton.dataset.opcion === indice) boton.classList.add('border-rose-500', 'bg-rose-50');
      });
    }
    const e = ESTILO[final];
    const nota = final === 'acierto'
      ? (dominada ? 'La tenías en repaso: ya la das por dominada.' : '')
      : 'Volverá a salir dentro de 25 preguntas.';
    raiz.querySelector('[data-resultado]').innerHTML = `
      <div class="rounded-xl border ${e.caja} p-3">
        <p class="font-semibold">${e.titulo}</p>
        <p class="mt-1"><span class="num font-mono font-semibold">${cuenta.numero}</span> ${escaparHtml(cuenta.nombre)}</p>
        ${texto !== null && final !== 'acierto' ? `<p class="text-sm mt-1">Has respondido: «${escaparHtml(texto)}»</p>` : ''}
        ${nota ? `<p class="text-sm mt-1">${nota}</p>` : ''}
        <a href="#cuenta-${cuenta.numero}" target="_blank" rel="noopener" class="text-sm text-indigo-700 underline">Ver la ficha</a>
      </div>
      <button type="button" data-siguiente class="mt-3 w-full rounded-lg bg-indigo-600 text-white py-3 font-medium">Siguiente</button>`;
    raiz.querySelector('[data-no-se]')?.remove();
    raiz.querySelector('[data-siguiente]').focus();
    raiz.querySelector('[data-cabecera]').outerHTML = cabecera();
  }

  function terminar() {
    const pct = sesion.respondidas ? Math.round((sesion.puntos / sesion.respondidas) * 100) : 0;
    raiz.innerHTML = `<div class="rounded-xl border border-slate-200 bg-white p-4">
      <h2 class="text-lg font-bold mb-2">Resumen de la sesión</h2>
      <ul class="text-sm space-y-1">
        <li>Preguntas: <b class="num">${sesion.respondidas}</b></li>
        <li>Aciertos: <b class="num">${sesion.aciertos}</b> · parciales: <b class="num">${sesion.parciales}</b> · fallos: <b class="num">${sesion.fallos}</b></li>
        <li>Puntuación: <b class="num">${coma(sesion.puntos)} (${pct} %)</b></li>
        <li>Mejor racha de la sesión: <b class="num">${sesion.mejorRacha}</b></li>
      </ul>
      <button type="button" data-volver class="mt-4 w-full rounded-lg bg-indigo-600 text-white py-3 font-medium">Volver al juego</button>
    </div>`;
  }

  raiz.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-escrita]')) return;
    ev.preventDefault();
    const valor = ev.target.respuesta.value;
    if (valor.trim()) responder({ texto: valor });
  });
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.opcion !== undefined) {
      // En el test no hay acierto parcial: o se elige la buena o es fallo
      const elegida = actual.opciones[Number(b.dataset.opcion)];
      responder({ resultado: elegida.numero === actual.cuenta.numero ? 'acierto' : 'fallo', indice: b.dataset.opcion });
    } else if (b.matches('[data-no-se]')) responder({});
    else if (b.matches('[data-siguiente]')) pintarPregunta();
    else if (b.matches('[data-terminar]')) terminar();
    else if (b.matches('[data-volver]')) alTerminar();
  });

  pintarPregunta();
}
