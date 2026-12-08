// Piezas de interfaz reutilizables.
import { escaparHtml } from '../texto.js';

export function migas(items) {
  return `<nav class="text-sm text-slate-500 mb-3" aria-label="Ruta">${items
    .map((i) => (i.href ? `<a class="text-indigo-700" href="${i.href}">${escaparHtml(i.texto)}</a>` : escaparHtml(i.texto)))
    .join(' <span aria-hidden="true">›</span> ')}</nav>`;
}

export function etiquetaPymes(enPymes) {
  return enPymes
    ? '<span class="text-[11px] font-medium rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5">PYMES</span>'
    : '<span class="text-[11px] font-medium rounded bg-slate-200 text-slate-600 px-1.5 py-0.5">Solo PGC</span>';
}

export function filaCuenta(c) {
  const sangria = c.numero.length > 4 ? 'pl-10' : c.numero.length > 3 ? 'pl-6' : '';
  return `<li>
    <a href="#cuenta-${c.numero}" class="flex items-start gap-3 px-3 py-3 ${sangria} hover:bg-indigo-50">
      <span class="num font-mono font-semibold text-indigo-700 w-14 shrink-0">${c.numero}</span>
      <span class="flex-1">${escaparHtml(c.nombre)}</span>
      ${c.pymes ? '' : etiquetaPymes(false)}
    </a>
  </li>`;
}

export function lista(contenidoLi) {
  return `<ul class="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">${contenidoLi}</ul>`;
}

export function aviso(texto) {
  return `<p class="rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm px-3 py-2">${escaparHtml(texto)}</p>`;
}
