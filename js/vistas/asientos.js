// Modo asientos: configuración, repaso pendiente y estadísticas.
import { GRUPOS, todasLasCuentas } from '../datos.js';
import { leer, guardar } from '../almacen.js';
import { escaparHtml } from '../texto.js';
import { construirOperaciones, filtrarOperaciones } from '../asientos/operaciones.js';
import { cargarRepaso, resumenRepaso, PREGUNTAS_HASTA_REPASO } from '../juego/repaso.js';
import { cargarEstadisticas, borrarProgreso } from '../juego/estadisticas.js';
import { panelEstadisticas } from './juego-estadisticas.js';
import { iniciarPractica } from './asientos-partida.js';

const CONFIG_INICIAL = { respuesta: 'fichas', grupos: [1, 2, 3, 4, 5, 6, 7] };

function cargarConfig() {
  const c = leer('asientos:config', null);
  if (!c || typeof c !== 'object') return { ...CONFIG_INICIAL, grupos: [...CONFIG_INICIAL.grupos] };
  return {
    respuesta: c.respuesta === 'escrita' ? 'escrita' : 'fichas',
    grupos: Array.isArray(c.grupos) ? c.grupos.filter((g) => g >= 1 && g <= 9) : [...CONFIG_INICIAL.grupos],
  };
}

function opcion(nombre, valor, actual, texto) {
  return `<label class="flex-1">
    <input type="radio" name="${nombre}" value="${valor}" ${actual === valor ? 'checked' : ''} class="peer sr-only">
    <span class="block text-center rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-checked:text-indigo-800 cursor-pointer">${texto}</span>
  </label>`;
}

function formulario(config) {
  const grupos = GRUPOS.map((g) => `<label title="${escaparHtml(g.nombre)}">
      <input type="checkbox" name="grupo" value="${g.numero}" ${config.grupos.includes(g.numero) ? 'checked' : ''} class="peer sr-only">
      <span class="num block w-9 text-center rounded-lg border border-slate-300 bg-white py-2 font-mono peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-checked:text-indigo-800 cursor-pointer">${g.numero}</span>
    </label>`).join('');
  return `<form data-config class="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <div><p class="text-sm font-semibold mb-1">Cómo pones las cuentas</p><div class="flex gap-2">
      ${opcion('respuesta', 'fichas', config.respuesta, 'Eligiendo de una lista')}
      ${opcion('respuesta', 'escrita', config.respuesta, 'Escribiendo el número')}
    </div></div>
    <div><p class="text-sm font-semibold mb-1">Grupos (de la ficha de la que sale el ejemplo)</p><div class="flex flex-wrap gap-1.5">${grupos}</div></div>
    <p data-disponibles class="text-sm text-slate-600"></p>
    <button class="w-full rounded-lg bg-indigo-600 text-white py-3 font-medium disabled:opacity-40">Empezar</button>
  </form>`;
}

function leerFormulario(form) {
  const datos = new FormData(form);
  return { respuesta: datos.get('respuesta'), grupos: datos.getAll('grupo').map(Number) };
}

export async function vistaAsientos(_params, estado) {
  const cuentas = await todasLasCuentas();
  const ops = construirOperaciones(cuentas);
  const textos = new Map(ops.map((o) => [o.id, { nombre: o.operacion }]));

  const html = `<h1 class="text-xl font-bold mb-1">Asientos</h1>
    <p class="text-sm text-slate-600 mb-3">Lee la operación y haz el asiento: cuentas al debe y al haber, con sus importes. Las operaciones salen de una en una hasta que pulses «Terminar». Lo que falles vuelve al cabo de ${PREGUNTAS_HASTA_REPASO} asientos y, si entonces lo aciertas, queda dominado. Con «Solo PYMES» (arriba) solo salen asientos cuyas cuentas existen todas en el PGC PYMES.</p>
    <div data-asientos>${formulario(cargarConfig())}</div>
    <section class="mt-5">
      <h2 class="text-lg font-bold mb-2">Estadísticas</h2>
      <div data-estadisticas></div>
      <button type="button" data-borrar class="mt-3 text-sm text-rose-700 underline">Borrar progreso de asientos</button>
    </section>`;

  function montar(app) {
    const zona = app.querySelector('[data-asientos]');
    const zonaEst = app.querySelector('[data-estadisticas]');
    const pintarEstadisticas = () => {
      zonaEst.innerHTML = panelEstadisticas(cargarEstadisticas('asientos:estadisticas'), textos)
        .replace('Todavía no has respondido ninguna pregunta.', 'Todavía no has hecho ningún asiento.')
        .replace('Las que más fallas', 'Los que más fallas');
    };

    function actualizarDisponibles() {
      const form = zona.querySelector('[data-config]');
      if (!form) return;
      const pool = filtrarOperaciones(ops, { ...leerFormulario(form), soloPymes: estado.soloPymes });
      const r = resumenRepaso(cargarRepaso('asientos:repaso'), new Set(pool.map((o) => o.id)));
      form.querySelector('[data-disponibles]').textContent = pool.length
        ? `${pool.length} operaciones en juego. Asientos en repaso: ${r.pendientes} (${r.listas} ya toca repasarlos).`
        : 'No hay operaciones con estos filtros: marca algún grupo o quita «Solo PYMES».';
      form.querySelector('button').disabled = pool.length === 0;
    }

    function mostrarConfig() {
      zona.innerHTML = formulario(cargarConfig());
      actualizarDisponibles();
      pintarEstadisticas();
    }

    zona.addEventListener('change', (ev) => {
      if (!ev.target.closest('[data-config]')) return;
      guardar('asientos:config', leerFormulario(ev.target.form));
      actualizarDisponibles();
    });
    zona.addEventListener('submit', (ev) => {
      if (!ev.target.matches('[data-config]')) return;
      ev.preventDefault();
      const cfg = leerFormulario(ev.target);
      guardar('asientos:config', cfg);
      const pool = filtrarOperaciones(ops, { ...cfg, soloPymes: estado.soloPymes });
      if (!pool.length) return;
      const practica = document.createElement('div');
      zona.replaceChildren(practica);
      iniciarPractica(practica, { pool, cuentas, config: cfg, alTerminar: mostrarConfig, alResponder: pintarEstadisticas });
    });

    const borrar = app.querySelector('[data-borrar]');
    borrar.addEventListener('click', () => {
      if (borrar.dataset.confirmar) {
        borrarProgreso('asientos');
        delete borrar.dataset.confirmar;
        borrar.textContent = 'Borrar progreso de asientos';
        pintarEstadisticas();
        actualizarDisponibles();
      } else {
        borrar.dataset.confirmar = '1';
        borrar.textContent = '¿Seguro? Pulsa otra vez para borrar las estadísticas y el repaso de asientos';
      }
    });

    actualizarDisponibles();
    pintarEstadisticas();
  }

  return { html, montar };
}
