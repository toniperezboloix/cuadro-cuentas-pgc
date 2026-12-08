// Juego: configuración de la partida, repaso pendiente y estadísticas.
import { GRUPOS, todasLasCuentas } from '../datos.js';
import { leer, guardar } from '../almacen.js';
import { filtrarCuentas } from '../juego/preguntas.js';
import { cargarRepaso, resumenRepaso, PREGUNTAS_HASTA_REPASO } from '../juego/repaso.js';
import { cargarEstadisticas, borrarProgreso } from '../juego/estadisticas.js';
import { panelEstadisticas } from './juego-estadisticas.js';
import { iniciarPartida } from './juego-partida.js';
import { escaparHtml } from '../texto.js';

const CONFIG_INICIAL = { modo: 'nombre-numero', respuesta: 'test', grupos: [1, 2, 3, 4, 5, 6, 7, 8, 9], cifras: '3' };

function cargarConfig() {
  const c = leer('juego:config', null);
  if (!c || typeof c !== 'object') return { ...CONFIG_INICIAL };
  return {
    modo: c.modo === 'numero-nombre' ? 'numero-nombre' : 'nombre-numero',
    respuesta: c.respuesta === 'escrita' ? 'escrita' : 'test',
    grupos: Array.isArray(c.grupos) ? c.grupos.filter((g) => g >= 1 && g <= 9) : [...CONFIG_INICIAL.grupos],
    cifras: c.cifras === 'todas' ? 'todas' : '3',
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
    <div><p class="text-sm font-semibold mb-1">Pregunta</p><div class="flex gap-2">
      ${opcion('modo', 'nombre-numero', config.modo, 'Nombre → número')}
      ${opcion('modo', 'numero-nombre', config.modo, 'Número → nombre')}
    </div></div>
    <div><p class="text-sm font-semibold mb-1">Respuesta</p><div class="flex gap-2">
      ${opcion('respuesta', 'test', config.respuesta, 'Tipo test')}
      ${opcion('respuesta', 'escrita', config.respuesta, 'Escrita')}
    </div></div>
    <div><p class="text-sm font-semibold mb-1">Cuentas</p><div class="flex gap-2">
      ${opcion('cifras', '3', config.cifras, 'Solo de 3 cifras')}
      ${opcion('cifras', 'todas', config.cifras, 'Todas')}
    </div></div>
    <div><p class="text-sm font-semibold mb-1">Grupos</p><div class="flex flex-wrap gap-1.5">${grupos}</div></div>
    <p data-disponibles class="text-sm text-slate-600"></p>
    <button class="w-full rounded-lg bg-indigo-600 text-white py-3 font-medium disabled:opacity-40">Empezar</button>
  </form>`;
}

export async function vistaJuego(_params, estado) {
  const todas = await todasLasCuentas();
  const porNumero = new Map(todas.map((c) => [c.numero, c]));
  const config = cargarConfig();

  const html = `<h1 class="text-xl font-bold mb-1">Juego</h1>
    <p class="text-sm text-slate-600 mb-3">Las preguntas salen de una en una hasta que pulses «Terminar». Lo que falles vuelve a salir al cabo de ${PREGUNTAS_HASTA_REPASO} preguntas y, si entonces lo aciertas, queda dominado. El filtro «Solo PYMES» de arriba también se aplica aquí.</p>
    <div data-juego>${formulario(config)}</div>
    <section class="mt-5">
      <h2 class="text-lg font-bold mb-2">Estadísticas</h2>
      <div data-estadisticas></div>
      <button type="button" data-borrar class="mt-3 text-sm text-rose-700 underline">Borrar progreso</button>
    </section>`;

  function montar(app) {
    const zona = app.querySelector('[data-juego]');
    const zonaEst = app.querySelector('[data-estadisticas]');
    const pintarEstadisticas = () => { zonaEst.innerHTML = panelEstadisticas(cargarEstadisticas(), porNumero); };

    function leerFormulario(form) {
      const datos = new FormData(form);
      return {
        modo: datos.get('modo'),
        respuesta: datos.get('respuesta'),
        cifras: datos.get('cifras'),
        grupos: datos.getAll('grupo').map(Number),
      };
    }

    function actualizarDisponibles() {
      const form = zona.querySelector('[data-config]');
      if (!form) return;
      const cfg = leerFormulario(form);
      const pool = filtrarCuentas(todas, { ...cfg, soloPymes: estado.soloPymes });
      const r = resumenRepaso(cargarRepaso(), new Set(pool.map((c) => c.numero)));
      form.querySelector('[data-disponibles]').textContent = pool.length
        ? `${pool.length} cuentas en juego. Fallos en repaso: ${r.pendientes} (${r.listas} ya toca repasarlos).`
        : 'No hay cuentas con estos filtros: marca algún grupo o quita «Solo PYMES».';
      form.querySelector('button').disabled = pool.length === 0;
    }

    function mostrarConfig() {
      zona.innerHTML = formulario(cargarConfig());
      actualizarDisponibles();
      pintarEstadisticas();
    }

    zona.addEventListener('change', (ev) => {
      if (!ev.target.closest('[data-config]')) return;
      guardar('juego:config', leerFormulario(ev.target.form));
      actualizarDisponibles();
    });
    zona.addEventListener('submit', (ev) => {
      if (!ev.target.matches('[data-config]')) return;
      ev.preventDefault();
      const cfg = leerFormulario(ev.target);
      guardar('juego:config', cfg);
      const pool = filtrarCuentas(todas, { ...cfg, soloPymes: estado.soloPymes });
      if (!pool.length) return;
      const partida = document.createElement('div');
      zona.replaceChildren(partida);
      iniciarPartida(partida, {
        pool, todas, config: cfg,
        alTerminar: mostrarConfig,
        alResponder: pintarEstadisticas,
      });
    });

    const borrar = app.querySelector('[data-borrar]');
    borrar.addEventListener('click', () => {
      // Confirmación en dos pasos, sin diálogos del navegador
      if (borrar.dataset.confirmar) {
        borrarProgreso();
        delete borrar.dataset.confirmar;
        borrar.textContent = 'Borrar progreso';
        pintarEstadisticas();
        actualizarDisponibles();
      } else {
        borrar.dataset.confirmar = '1';
        borrar.textContent = '¿Seguro? Pulsa otra vez para borrar estadísticas y repaso';
      }
    });

    actualizarDisponibles();
    pintarEstadisticas();
  }

  return { html, montar };
}
