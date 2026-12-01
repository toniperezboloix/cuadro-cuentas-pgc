// Acceso a localStorage siempre protegido con try/catch (modo privado, cuota llena, etc.).

const PREFIJO = 'cuadro-pgc:';

export function leer(clave, porDefecto = null) {
  try {
    const valor = localStorage.getItem(PREFIJO + clave);
    return valor === null ? porDefecto : JSON.parse(valor);
  } catch {
    return porDefecto;
  }
}

export function guardar(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}
