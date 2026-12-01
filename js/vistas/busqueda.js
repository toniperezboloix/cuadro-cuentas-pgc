// Resultados del buscador.
import { todasLasCuentas } from '../datos.js';
import { buscar } from '../buscador.js';
import { escaparHtml } from '../texto.js';
import { filaCuenta, lista, aviso } from './componentes.js';

export async function vistaBusqueda({ q }, { soloPymes }) {
  const cuentas = await todasLasCuentas();
  const resultados = buscar(cuentas, q, { soloPymes });
  const titulo = `<h1 class="text-lg font-bold mb-3">Resultados para «${escaparHtml(q)}» <span class="text-slate-500 font-normal">(${resultados.length})</span></h1>`;
  if (!resultados.length) return titulo + aviso('Sin resultados en los grupos cargados.');
  return titulo + lista(resultados.slice(0, 100).map(filaCuenta).join(''));
}
