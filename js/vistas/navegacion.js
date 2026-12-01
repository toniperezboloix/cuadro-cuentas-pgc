// Navegación grupo > subgrupo > cuenta.
import { GRUPOS, cargarGrupo, buscarSubgrupo } from '../datos.js';
import { escaparHtml } from '../texto.js';
import { migas, filaCuenta, lista, aviso } from './componentes.js';

export async function vistaInicio(_params, { soloPymes }) {
  const datos = await Promise.all(GRUPOS.map((g) => cargarGrupo(g.numero)));
  const filas = GRUPOS.map((g, i) => {
    const disponible = Boolean(datos[i]);
    const total = disponible ? datos[i].cuentas.filter((c) => !soloPymes || c.pymes).length : 0;
    return `<li>
      <${disponible ? `a href="#grupo-${g.numero}"` : 'div'} class="flex items-center gap-3 px-3 py-3 ${disponible ? 'hover:bg-indigo-50' : 'opacity-50'}">
        <span class="num font-mono font-bold text-lg text-indigo-700 w-6">${g.numero}</span>
        <span class="flex-1">${escaparHtml(g.nombre)}</span>
        <span class="text-xs text-slate-500">${disponible ? `${total} cuentas` : 'Próximamente'}</span>
      </${disponible ? 'a' : 'div'}>
    </li>`;
  }).join('');
  return `<h1 class="text-xl font-bold mb-3">Cuadro de cuentas</h1>${lista(filas)}`;
}

export async function vistaGrupo({ id }, { soloPymes }) {
  const grupo = await cargarGrupo(Number(id));
  if (!grupo) return aviso('Este grupo todavía no está disponible.');
  const filas = grupo.subgrupos
    .filter((s) => !soloPymes || s.pymes)
    .map((s) => {
      const n = grupo.cuentas.filter((c) => c.subgrupo === s.numero && (!soloPymes || c.pymes)).length;
      return `<li><a href="#subgrupo-${s.numero}" class="flex items-center gap-3 px-3 py-3 hover:bg-indigo-50">
        <span class="num font-mono font-semibold text-indigo-700 w-8">${s.numero}</span>
        <span class="flex-1">${escaparHtml(s.nombre)}</span>
        <span class="text-xs text-slate-500">${n}</span>
      </a></li>`;
    }).join('');
  return `${migas([{ texto: 'Inicio', href: '#inicio' }, { texto: `Grupo ${grupo.grupo}` }])}
    <h1 class="text-xl font-bold">Grupo ${grupo.grupo}. ${escaparHtml(grupo.nombre)}</h1>
    <p class="text-sm text-slate-600 my-3">${escaparHtml(grupo.descripcion)}</p>
    ${lista(filas)}`;
}

export async function vistaSubgrupo({ id }, { soloPymes }) {
  const res = await buscarSubgrupo(id);
  if (!res) return aviso('Subgrupo no encontrado.');
  const { grupo, subgrupo } = res;
  const cuentas = grupo.cuentas.filter((c) => c.subgrupo === subgrupo.numero && (!soloPymes || c.pymes));
  return `${migas([{ texto: 'Inicio', href: '#inicio' }, { texto: `Grupo ${grupo.grupo}`, href: `#grupo-${grupo.grupo}` }, { texto: subgrupo.numero }])}
    <h1 class="text-xl font-bold mb-3">${subgrupo.numero}. ${escaparHtml(subgrupo.nombre)}</h1>
    ${cuentas.length ? lista(cuentas.map(filaCuenta).join('')) : aviso('No hay cuentas de este subgrupo en el PGC PYMES.')}`;
}
