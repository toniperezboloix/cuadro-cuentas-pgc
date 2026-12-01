// Punto de entrada: enrutado por hash y estado global mínimo.
import { leer, guardar } from './almacen.js';
import { vistaInicio, vistaGrupo, vistaSubgrupo } from './vistas/navegacion.js';
import { vistaCuenta } from './vistas/ficha.js';
import { vistaBusqueda } from './vistas/busqueda.js';
import { vistaJuego } from './vistas/juego.js';
import { aviso } from './vistas/componentes.js';

const estado = { soloPymes: leer('soloPymes', false) === true };

const RUTAS = [
  [/^\/$/, vistaInicio],
  [/^\/grupo\/(?<id>\d)$/, vistaGrupo],
  [/^\/subgrupo\/(?<id>\d{2})$/, vistaSubgrupo],
  [/^\/cuenta\/(?<id>\d{3,5})$/, vistaCuenta],
  [/^\/buscar\/(?<q>.+)$/, vistaBusqueda],
  [/^\/juego$/, vistaJuego],
];

const app = document.getElementById('app');
const input = document.getElementById('input-busqueda');
const filtro = document.getElementById('filtro-pymes');

async function render() {
  const ruta = location.hash.slice(1) || '/';
  for (const [patron, vista] of RUTAS) {
    const m = ruta.match(patron);
    if (!m) continue;
    const params = Object.fromEntries(Object.entries(m.groups ?? {}).map(([k, v]) => [k, decodeURIComponent(v)]));
    try {
      app.innerHTML = await vista(params, estado);
    } catch (e) {
      console.error(e);
      app.innerHTML = aviso('No se han podido cargar los datos. ¿Estás abriendo la app desde un servidor web?');
    }
    if (!ruta.startsWith('/buscar/')) window.scrollTo(0, 0);
    return;
  }
  app.innerHTML = aviso('Página no encontrada.');
}

filtro.checked = estado.soloPymes;
filtro.addEventListener('change', () => {
  estado.soloPymes = filtro.checked;
  guardar('soloPymes', estado.soloPymes);
  render();
});

let temporizador;
input.addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    const q = input.value.trim();
    if (q) location.hash = `#/buscar/${encodeURIComponent(q)}`;
    else if (location.hash.startsWith('#/buscar/')) location.hash = '#/';
  }, 200);
});
document.getElementById('form-busqueda').addEventListener('submit', (e) => e.preventDefault());

window.addEventListener('hashchange', render);
render();
