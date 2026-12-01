// Ficha de una cuenta con todos sus campos.
import { buscarCuenta, buscarSubgrupo } from '../datos.js';
import { escaparHtml, importe } from '../texto.js';
import { migas, etiquetaPymes, aviso } from './componentes.js';

function listaMotivos(titulo, motivos, color) {
  return `<section class="bg-white rounded-xl border border-slate-200 p-3">
    <h2 class="font-semibold ${color} mb-1">${titulo}</h2>
    <ul class="list-disc pl-5 text-sm space-y-1">${motivos.map((m) => `<li>${escaparHtml(m)}</li>`).join('')}</ul>
  </section>`;
}

function tablaAsiento(asiento) {
  const filas = asiento.map((l) => `<tr class="border-t border-slate-100">
      <td class="py-1.5 pr-2 align-top"><a class="num font-mono text-indigo-700" href="#cuenta-${l.cuenta}">${l.cuenta}</a></td>
      <td class="py-1.5 pr-2 align-top ${l.haber ? 'pl-4' : ''}">${escaparHtml(l.nombre)}</td>
      <td class="py-1.5 text-right num align-top">${importe(l.debe)}</td>
      <td class="py-1.5 text-right num align-top">${importe(l.haber)}</td>
    </tr>`).join('');
  return `<div class="overflow-x-auto"><table class="w-full text-sm">
    <thead><tr class="text-left text-slate-500"><th class="font-medium">Cta.</th><th class="font-medium">Nombre</th>
    <th class="font-medium text-right">Debe</th><th class="font-medium text-right">Haber</th></tr></thead>
    <tbody>${filas}</tbody></table></div>`;
}

export async function vistaCuenta({ id }) {
  const c = await buscarCuenta(id);
  if (!c) return aviso(`La cuenta ${id} todavía no está cargada en la app.`);
  const { grupo, subgrupo } = await buscarSubgrupo(c.subgrupo);
  const relacionadas = c.relacionadas
    .map((n) => `<a href="#cuenta-${n}" class="num font-mono rounded bg-indigo-50 text-indigo-700 px-2 py-1 text-sm">${n}</a>`)
    .join(' ');

  return `${migas([
      { texto: 'Inicio', href: '#inicio' },
      { texto: `Grupo ${grupo.grupo}`, href: `#grupo-${grupo.grupo}` },
      { texto: subgrupo.numero, href: `#subgrupo-${subgrupo.numero}` },
      { texto: c.numero },
    ])}
    <article class="space-y-3">
      <header>
        <p class="num font-mono text-3xl font-bold text-indigo-700">${c.numero}</p>
        <h1 class="text-xl font-bold">${escaparHtml(c.nombre)}</h1>
        <div class="flex flex-wrap gap-2 mt-2 text-xs">
          ${etiquetaPymes(c.pymes)}
          <span class="rounded bg-sky-100 text-sky-800 px-1.5 py-0.5">${escaparHtml(c.naturaleza)}</span>
          <span class="rounded bg-violet-100 text-violet-800 px-1.5 py-0.5">${escaparHtml(c.destino)}</span>
        </div>
      </header>
      <p>${escaparHtml(c.descripcion)}</p>
      ${listaMotivos('Se carga (debe)', c.seCarga, 'text-rose-700')}
      ${listaMotivos('Se abona (haber)', c.seAbona, 'text-emerald-700')}
      <section class="bg-white rounded-xl border border-slate-200 p-3">
        <h2 class="font-semibold mb-1">Ejemplo</h2>
        <p class="text-sm mb-2">${escaparHtml(c.ejemplo.operacion)}</p>
        ${tablaAsiento(c.ejemplo.asiento)}
      </section>
      ${c.relacionadas.length ? `<section><h2 class="font-semibold mb-2">Cuentas relacionadas</h2><div class="flex flex-wrap gap-2">${relacionadas}</div></section>` : ''}
    </article>`;
}
