// Juego de práctica: se desarrollará en la siguiente fase.
import { aviso } from './componentes.js';

export async function vistaJuego() {
  return `<h1 class="text-xl font-bold mb-3">Juego</h1>
    ${aviso('Próxima fase: modos nombre→número y número→nombre, respuesta escrita o tipo test, repaso de fallos y estadísticas.')}`;
}
