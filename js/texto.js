// Utilidades de texto: normalizar para búsquedas, escapar HTML y formatear importes.

/** Quita tildes, pasa a minúsculas y recorta espacios. */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 4200 -> "4.200,00" (Intl en es-ES no agrupa los números de 4 cifras). */
export function importe(n) {
  if (typeof n !== 'number') return '';
  const [entero, decimales] = Math.abs(n).toFixed(2).split('.');
  const conPuntos = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}${conPuntos},${decimales}`;
}
