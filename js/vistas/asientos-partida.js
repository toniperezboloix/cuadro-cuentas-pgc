// Práctica libre de asientos: una operación detrás de otra hasta pulsar «Terminar».
import { escaparHtml, importe } from '../texto.js';
import { corregirAsiento } from '../asientos/correccion.js';
import { fichas } from '../asientos/operaciones.js';
import { cargarRepaso, registrarEnRepaso, resumenRepaso, listasParaRepasar, estaPendiente } from '../juego/repaso.js';
import { cargarEstadisticas, registrarEnEstadisticas } from '../juego/estadisticas.js';
import { editorFichas, editorEscrito, lineasFichas, lineasEscritas, totales } from './asientos-editor.js';

const RECIENTES = 15;
const coma = (n) => String(n).replace('.', ',');
const ESTILO = {
  acierto: { caja: 'bg-emerald-50 border-emerald-300 text-emerald-900', titulo: '¡Asiento correcto!' },
  parcial: { caja: 'bg-amber-50 border-amber-300 text-amber-900', titulo: 'Cuentas bien, pero falla algún importe (medio punto)' },
  fallo: { caja: 'bg-rose-50 border-rose-300 text-rose-900', titulo: 'El asiento no es correcto' },
};
const MARCA = {
  bien: 'bg-emerald-100 text-emerald-900',
  importe: 'bg-amber-100 text-amber-900',
  mal: 'bg-rose-100 text-rose-900',
  falta: 'bg-slate-100 text-slate-600',
};

function siguienteOperacion(pool, repaso, recientes) {
  const porId = new Map(pool.map((o) => [o.id, o]));
  const listas = listasParaRepasar(repaso, new Set(porId.keys()));
  if (listas.length) return { op: porId.get(listas[0]), esRepaso: true };
  const libres = pool.filter((o) => !estaPendiente(repaso, o.id));
  const sinRepetir = libres.filter((o) => !recientes.includes(o.id));
  const candidatas = sinRepetir.length ? sinRepetir : libres.length ? libres : pool;
  return { op: candidatas[Math.floor(Math.random() * candidatas.length)], esRepaso: false };
}

function tablaSolucion(asiento) {
  const filas = asiento.map((l) => `<tr class="border-t border-slate-200/60">
      <td class="py-1 pr-2 align-top"><a class="num font-mono text-indigo-700" href="#cuenta-${l.cuenta}" target="_blank" rel="noopener">${l.cuenta}</a></td>
      <td class="py-1 pr-2 text-sm">${escaparHtml(l.nombre)}</td>
      <td class="num py-1 pr-2 text-right text-sm">${l.debe !== undefined ? importe(l.debe) : ''}</td>
      <td class="num py-1 text-right text-sm">${l.haber !== undefined ? importe(l.haber) : ''}</td>
    </tr>`).join('');
  return `<table class="w-full mt-2"><thead><tr class="text-xs text-left">
    <th class="pr-2">Cta.</th><th class="pr-2">Nombre</th><th class="pr-2 text-right">Debe</th><th class="text-right">Haber</th>
  </tr></thead><tbody>${filas}</tbody></table>`;
}

function tuAsiento(correccion) {
  const lado = (l) => (l === 'debe' ? 'Debe' : 'Haber');
  const items = [
    ...correccion.marcas.map((m) => {
      const detalle = m.estado === 'importe' ? ` (era ${importe(m.esperado)})` : m.estado === 'mal' ? ' (no va en este lado)' : '';
      return `<li class="rounded px-2 py-1 ${MARCA[m.estado]}">${lado(m.lado)} · <span class="num font-mono">${m.cuenta}</span> · <span class="num">${importe(m.importe)}</span>${detalle}</li>`;
    }),
    ...correccion.faltan.map((f) => `<li class="rounded px-2 py-1 ${MARCA.falta}">Faltaba: ${lado(f.lado)} · <span class="num font-mono">${f.cuenta}</span> · <span class="num">${importe(f.importe)}</span></li>`),
  ];
  return items.length ? `<p class="text-sm font-semibold mt-3">Tu asiento</p><ul class="space-y-1 text-sm mt-1">${items.join('')}</ul>` : '';
}

export function iniciarPractica(raiz, { pool, cuentas, config, alTerminar, alResponder }) {
  const repaso = cargarRepaso('asientos:repaso');
  const est = cargarEstadisticas('asientos:estadisticas');
  const porNumero = new Map(cuentas.map((c) => [c.numero, c]));
  const idsPool = new Set(pool.map((o) => o.id));
  const sesion = { respondidas: 0, puntos: 0, aciertos: 0, parciales: 0, fallos: 0, racha: 0, mejorRacha: 0 };
  const recientes = [];
  let actual = null; // { op, esRepaso, modelo, respondida }

  const cabecera = () => `<div data-cabecera class="flex items-center justify-between text-xs text-slate-500 mb-3">
      <span>Sesión: <b class="num text-slate-800">${coma(sesion.puntos)}/${sesion.respondidas}</b> · racha <b class="num text-slate-800">${sesion.racha}</b></span>
      <span>Asientos en repaso: <b class="num text-slate-800">${resumenRepaso(repaso, idsPool).pendientes}</b></span>
    </div>`;

  const lineas = () => (config.respuesta === 'fichas' ? lineasFichas(actual.modelo) : lineasEscritas(actual.modelo));
  const pintarEditor = () => {
    raiz.querySelector('[data-editor]').innerHTML = config.respuesta === 'fichas'
      ? editorFichas(actual.modelo, porNumero)
      : editorEscrito(actual.modelo, porNumero);
  };

  function pintarOperacion() {
    const { op, esRepaso } = siguienteOperacion(pool, repaso, recientes);
    const modelo = config.respuesta === 'fichas'
      ? fichas(op, cuentas).map((c) => ({ cuenta: c.numero, lado: 'fuera', importe: '' }))
      : { debe: [{ cuenta: '', importe: '' }], haber: [{ cuenta: '', importe: '' }] };
    actual = { op, esRepaso, modelo, respondida: false };
    raiz.innerHTML = `${cabecera()}
      <div class="rounded-xl border border-slate-200 bg-white p-4 mb-3">
        ${esRepaso ? '<p class="text-xs font-medium text-amber-700 mb-2">Repaso de un fallo</p>' : ''}
        <p class="text-xs uppercase tracking-wide text-slate-500 mb-1">Haz el asiento</p>
        <p class="font-medium">${escaparHtml(op.operacion)}</p>
      </div>
      <div data-editor class="mb-3"></div>
      <button type="button" data-comprobar class="w-full rounded-lg bg-indigo-600 text-white py-3 font-medium">Comprobar</button>
      <div data-resultado></div>
      <div class="flex justify-between gap-2 mt-4">
        <button type="button" data-no-se class="text-sm text-slate-500 underline">No lo sé</button>
        <button type="button" data-terminar class="text-sm text-slate-700 underline">Terminar</button>
      </div>`;
    pintarEditor();
  }

  function comprobar(rendirse = false) {
    if (!actual || actual.respondida) return;
    actual.respondida = true;
    const { op } = actual;
    const correccion = corregirAsiento(op.asiento, rendirse ? [] : lineas());
    const final = rendirse ? 'fallo' : correccion.resultado;

    const { dominada } = registrarEnRepaso(repaso, op.id, final);
    registrarEnEstadisticas(est, { numero: op.id }, final);
    alResponder?.();
    sesion.respondidas += 1;
    sesion.puntos += final === 'acierto' ? 1 : final === 'parcial' ? 0.5 : 0;
    sesion[{ acierto: 'aciertos', parcial: 'parciales', fallo: 'fallos' }[final]] += 1;
    sesion.racha = final === 'acierto' ? sesion.racha + 1 : 0;
    sesion.mejorRacha = Math.max(sesion.mejorRacha, sesion.racha);
    recientes.push(op.id);
    if (recientes.length > RECIENTES) recientes.shift();

    raiz.querySelectorAll('[data-editor] input, [data-editor] button, [data-comprobar], [data-no-se]').forEach((el) => { el.disabled = true; });
    raiz.querySelector('[data-comprobar]').remove();
    raiz.querySelector('[data-no-se]').remove();
    const e = ESTILO[final];
    const nota = final === 'acierto'
      ? (dominada ? 'Lo tenías en repaso: ya lo das por dominado.' : '')
      : 'Volverá a salir dentro de 25 preguntas.';
    raiz.querySelector('[data-resultado]').innerHTML = `
      <div class="rounded-xl border ${e.caja} p-3">
        <p class="font-semibold">${e.titulo}</p>
        ${nota ? `<p class="text-sm mt-1">${nota}</p>` : ''}
        <p class="text-sm font-semibold mt-3">Asiento correcto</p>
        ${tablaSolucion(op.asiento)}
        ${rendirse ? '' : tuAsiento(correccion)}
        <a href="#cuenta-${op.numero}" target="_blank" rel="noopener" class="inline-block mt-2 text-sm text-indigo-700 underline">Ver la ficha de la ${op.numero}</a>
      </div>
      <button type="button" data-siguiente class="mt-3 w-full rounded-lg bg-indigo-600 text-white py-3 font-medium">Siguiente</button>`;
    raiz.querySelector('[data-siguiente]').focus();
    raiz.querySelector('[data-cabecera]').outerHTML = cabecera();
  }

  function terminar() {
    const pct = sesion.respondidas ? Math.round((sesion.puntos / sesion.respondidas) * 100) : 0;
    raiz.innerHTML = `<div class="rounded-xl border border-slate-200 bg-white p-4">
      <h2 class="text-lg font-bold mb-2">Resumen de la sesión</h2>
      <ul class="text-sm space-y-1">
        <li>Asientos: <b class="num">${sesion.respondidas}</b></li>
        <li>Correctos: <b class="num">${sesion.aciertos}</b> · con importes mal: <b class="num">${sesion.parciales}</b> · fallos: <b class="num">${sesion.fallos}</b></li>
        <li>Puntuación: <b class="num">${coma(sesion.puntos)} (${pct} %)</b></li>
        <li>Mejor racha de la sesión: <b class="num">${sesion.mejorRacha}</b></li>
      </ul>
      <button type="button" data-volver class="mt-4 w-full rounded-lg bg-indigo-600 text-white py-3 font-medium">Volver</button>
    </div>`;
  }

  const refrescarTotales = () => {
    const t = raiz.querySelector('[data-totales]');
    if (t) t.outerHTML = totales(lineas());
  };

  raiz.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!actual || actual.respondida) return;
    if (el.dataset.importeFicha !== undefined) actual.modelo[Number(el.dataset.importeFicha)].importe = el.value;
    else if (el.dataset.importeLinea !== undefined || el.dataset.cuenta !== undefined) {
      const [lado, i] = (el.dataset.importeLinea ?? el.dataset.cuenta).split(':');
      const linea = actual.modelo[lado][Number(i)];
      if (el.dataset.cuenta !== undefined) {
        linea.cuenta = el.value;
        raiz.querySelector(`[data-nombre="${lado}:${i}"]`).textContent = porNumero.get(el.value.trim())?.nombre ?? '';
      } else linea.importe = el.value;
    }
    refrescarTotales();
  });

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.ficha !== undefined) {
      const f = actual.modelo[Number(b.dataset.ficha)];
      f.lado = { fuera: 'debe', debe: 'haber', haber: 'fuera' }[f.lado];
      pintarEditor();
    } else if (b.dataset.anadir) {
      actual.modelo[b.dataset.anadir].push({ cuenta: '', importe: '' });
      pintarEditor();
      raiz.querySelector(`[data-cuenta="${b.dataset.anadir}:${actual.modelo[b.dataset.anadir].length - 1}"]`)?.focus();
    } else if (b.matches('[data-comprobar]')) comprobar();
    else if (b.matches('[data-no-se]')) comprobar(true);
    else if (b.matches('[data-siguiente]')) pintarOperacion();
    else if (b.matches('[data-terminar]')) terminar();
    else if (b.matches('[data-volver]')) alTerminar();
  });

  pintarOperacion();
}
