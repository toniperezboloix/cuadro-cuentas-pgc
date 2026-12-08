// Punto de entrada: enrutado por hash y estado global mínimo.
import { leer, guardar } from './almacen.js';
import { vistaInicio, vistaGrupo, vistaSubgrupo } from './vistas/navegacion.js';
import { vistaCuenta } from './vistas/ficha.js';
import { vistaBusqueda } from './vistas/busqueda.js';
import { vistaJuego } from './vistas/juego.js';
import { vistaAsientos } from './vistas/asientos.js';
import { aviso } from './vistas/componentes.js';

const estado = { soloPymes: leer('soloPymes', false) === true, busqueda: '' };

// Rutas con hash simple (#grupo-1, #cuenta-100…), compatible con cualquier alojamiento.
const RUTAS = [
  [/^(inicio)?$/, vistaInicio],
  [/^grupo-(?<id>\d)$/, vistaGrupo],
  [/^subgrupo-(?<id>\d{2})$/, vistaSubgrupo],
  [/^cuenta-(?<id>\d{3,5})$/, vistaCuenta],
  [/^juego$/, vistaJuego],
  [/^asientos$/, vistaAsientos],
];

const app = document.getElementById('app');
const input = document.getElementById('input-busqueda');
const filtro = document.getElementById('filtro-pymes');

async function render() {
  // La búsqueda se muestra sin cambiar el hash
  if (estado.busqueda) {
    app.innerHTML = await vistaBusqueda({ q: estado.busqueda }, estado);
    return;
  }
  const ruta = location.hash.slice(1);
  for (const [patron, vista] of RUTAS) {
    const m = ruta.match(patron);
    if (!m) continue;
    const params = Object.fromEntries(Object.entries(m.groups ?? {}).map(([k, v]) => [k, decodeURIComponent(v)]));
    try {
      // Una vista devuelve HTML o { html, montar } si necesita enganchar eventos tras pintarse
      const resultado = await vista(params, estado);
      app.innerHTML = typeof resultado === 'string' ? resultado : resultado.html;
      if (typeof resultado !== 'string') resultado.montar?.(app);
    } catch (e) {
      console.error(e);
      app.innerHTML = aviso('No se han podido cargar los datos. ¿Estás abriendo la app desde un servidor web?');
    }
    window.scrollTo(0, 0);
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
    estado.busqueda = input.value.trim();
    render();
  }, 200);
});
document.getElementById('form-busqueda').addEventListener('submit', (e) => e.preventDefault());

app.addEventListener('click', (e) => {
  const enlace = e.target.closest('a[href^="#"]');
  if (enlace && estado.busqueda && enlace.getAttribute('href') === location.hash) {
    estado.busqueda = '';
    input.value = '';
    render();
  }
});

window.addEventListener('hashchange', () => {
  // Al pulsar un resultado se sale del modo búsqueda
  estado.busqueda = '';
  input.value = '';
  render();
});
render();
