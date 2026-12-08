// Editor del asiento: fichas (tocar para mandar al debe o al haber) o líneas escritas.
import { escaparHtml, importe } from '../texto.js';
import { parsearImporte } from '../asientos/correccion.js';

const LADOS = [['debe', 'Debe'], ['haber', 'Haber']];
const ETIQUETA_FICHA = { fuera: '', debe: 'Debe', haber: 'Haber' };

function campoImporte(valor, atributos) {
  return `<input ${atributos} value="${escaparHtml(valor)}" inputmode="decimal" autocomplete="off" placeholder="Importe"
    class="num w-28 shrink-0 rounded-lg border border-slate-300 px-2 py-2 text-right focus:outline-none focus:ring-2 focus:ring-indigo-500">`;
}

/** Modelo de fichas: [{ cuenta, lado: 'fuera'|'debe'|'haber', importe: texto }] */
export function editorFichas(modelo, porNumero) {
  const botones = modelo.map((f, i) => `<button type="button" data-ficha="${i}"
      class="flex items-start gap-2 w-full text-left rounded-lg border px-3 py-2 ${f.lado === 'fuera' ? 'border-slate-300 bg-white' : f.lado === 'debe' ? 'border-indigo-500 bg-indigo-50' : 'border-violet-500 bg-violet-50'}">
      <span class="num font-mono font-semibold text-indigo-700 w-12 shrink-0">${f.cuenta}</span>
      <span class="flex-1 text-sm">${escaparHtml(porNumero.get(f.cuenta)?.nombre ?? '')}</span>
      <span class="text-xs font-semibold w-10 text-right ${f.lado === 'debe' ? 'text-indigo-700' : 'text-violet-700'}">${ETIQUETA_FICHA[f.lado]}</span>
    </button>`).join('');
  const columnas = LADOS.map(([lado, titulo]) => {
    const lineas = modelo.map((f, i) => [f, i]).filter(([f]) => f.lado === lado)
      .map(([f, i]) => `<div class="flex items-center gap-2">
        <span class="num font-mono font-semibold flex-1">${f.cuenta}</span>
        ${campoImporte(f.importe, `data-importe-ficha="${i}"`)}
      </div>`).join('');
    return `<div><p class="text-sm font-semibold mb-1">${titulo}</p>
      <div class="space-y-1.5">${lineas || '<p class="text-xs text-slate-400">Toca una cuenta de la lista para ponerla aquí.</p>'}</div></div>`;
  }).join('');
  return `<p class="text-xs text-slate-500 mb-2">Toca cada cuenta: una vez la manda al Debe, dos al Haber y tres la quita.</p>
    <div class="space-y-1.5 mb-3">${botones}</div>
    <div class="grid gap-3 rounded-xl border border-slate-200 bg-white p-3">${columnas}${totales(lineasFichas(modelo))}</div>`;
}

/** Modelo escrito: { debe: [{ cuenta, importe }], haber: [...] } con textos tal como se teclean */
export function editorEscrito(modelo, porNumero) {
  const columnas = LADOS.map(([lado, titulo]) => {
    const lineas = modelo[lado].map((l, i) => `<div>
        <div class="flex items-center gap-2">
          <input data-cuenta="${lado}:${i}" value="${escaparHtml(l.cuenta)}" inputmode="numeric" autocomplete="off" placeholder="Cuenta"
            class="num font-mono flex-1 min-w-0 rounded-lg border border-slate-300 px-2 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          ${campoImporte(l.importe, `data-importe-linea="${lado}:${i}"`)}
        </div>
        <p data-nombre="${lado}:${i}" class="text-xs text-slate-500 mt-0.5 min-h-4">${escaparHtml(porNumero.get(l.cuenta.trim())?.nombre ?? '')}</p>
      </div>`).join('');
    return `<div><p class="text-sm font-semibold mb-1">${titulo}</p>
      <div class="space-y-1">${lineas}</div>
      <button type="button" data-anadir="${lado}" class="text-sm text-indigo-700 underline mt-1">+ Añadir línea al ${titulo.toLowerCase()}</button></div>`;
  }).join('');
  return `<div class="grid gap-3 rounded-xl border border-slate-200 bg-white p-3">${columnas}${totales(lineasEscritas(modelo))}</div>`;
}

export function lineasFichas(modelo) {
  return modelo.filter((f) => f.lado !== 'fuera').map((f) => ({ lado: f.lado, cuenta: f.cuenta, importe: parsearImporte(f.importe) }));
}

export function lineasEscritas(modelo) {
  return ['debe', 'haber'].flatMap((lado) => modelo[lado]
    .filter((l) => l.cuenta.trim())
    .map((l) => ({ lado, cuenta: l.cuenta.replace(/\D/g, ''), importe: parsearImporte(l.importe) })));
}

export function totales(lineas) {
  const suma = (lado) => lineas.filter((l) => l.lado === lado).reduce((a, l) => a + (l.importe ?? 0), 0);
  const d = suma('debe');
  const h = suma('haber');
  const cuadra = Math.abs(d - h) < 0.005;
  return `<p data-totales class="num text-xs ${cuadra ? 'text-slate-500' : 'text-amber-700'}">
    Total debe ${importe(d)} · total haber ${importe(h)}${cuadra ? '' : ' · no cuadra'}</p>`;
}
