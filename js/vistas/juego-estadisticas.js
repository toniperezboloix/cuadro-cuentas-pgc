// Panel de estadísticas del juego.
import { GRUPOS } from '../datos.js';
import { escaparHtml } from '../texto.js';
import { diasSeguidosActuales, masFalladas, porcentaje } from '../juego/estadisticas.js';

function dato(valor, etiqueta) {
  return `<div class="rounded-lg bg-slate-50 px-3 py-2">
    <div class="num text-lg font-bold text-slate-900">${valor}</div>
    <div class="text-xs text-slate-500">${etiqueta}</div>
  </div>`;
}

export function panelEstadisticas(est, cuentasPorNumero) {
  if (!est.respondidas) {
    return '<p class="text-sm text-slate-500">Todavía no has respondido ninguna pregunta.</p>';
  }
  const puntos = est.aciertos + est.parciales / 2;
  const grupos = GRUPOS.filter((g) => est.porGrupo[g.numero]?.respondidas)
    .map((g) => {
      const d = est.porGrupo[g.numero];
      const pct = porcentaje(d.puntos, d.respondidas);
      return `<li class="flex items-center gap-2 text-sm">
        <span class="num font-mono w-4 text-indigo-700">${g.numero}</span>
        <span class="flex-1 h-2 rounded bg-slate-200 overflow-hidden"><span class="block h-full bg-indigo-500" style="width:${pct}%"></span></span>
        <span class="num w-24 text-right text-slate-600">${pct} % de ${d.respondidas}</span>
      </li>`;
    }).join('');
  const falladas = masFalladas(est)
    .map(([numero, n]) => {
      const c = cuentasPorNumero.get(numero);
      return `<li><a href="#cuenta-${numero}" class="flex gap-2 py-1 text-sm hover:text-indigo-700">
        <span class="num font-mono text-indigo-700 w-14 shrink-0">${numero}</span>
        <span class="flex-1">${escaparHtml(c?.nombre ?? '')}</span>
        <span class="text-slate-500">${n}×</span>
      </a></li>`;
    }).join('');
  return `<div class="grid grid-cols-3 gap-2 mb-3">
      ${dato(`${porcentaje(puntos, est.respondidas)} %`, `aciertos de ${est.respondidas}`)}
      ${dato(est.racha, `racha (mejor ${est.mejorRacha})`)}
      ${dato(diasSeguidosActuales(est), `días seguidos (mejor ${est.mejorDiasSeguidos})`)}
    </div>
    ${grupos ? `<h3 class="text-sm font-semibold mb-1">Por grupo</h3><ul class="space-y-1 mb-3">${grupos}</ul>` : ''}
    ${falladas ? `<h3 class="text-sm font-semibold mb-1">Las que más fallas</h3><ul>${falladas}</ul>` : ''}`;
}
