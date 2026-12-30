// Cómo se dicen las cosas: precios, personas, prendas y fechas.
import { rasgosPrenda, cantidadDe, aFecha } from './entender.js';

export const SIN_NOMBRE = 'Sin nombre';

export const plata = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const paraHablar = (t) => t.replace(/\$(\d+(?:\.\d{3})*)/g, (_, n) => `${n.replace(/\./g, '')} pesos`);

const minuscula = (s) => s[0].toLowerCase() + s.slice(1);
const DE_ELLA = /^(Señora|Señorita|Vecina|Tía|Prima|Hermana|Cuñada|Comadre|Suegra|Profesora|Doctora|Amiga|Hija|Nieta|Sobrina|Nuera|Mamá|Madrina|Esposa|Polola|Abuela|Compañera|Conocida|Jefa|Dueña|Secretaria|Ahijada)(?= |$)/;
const DE_EL = /^(Señor|Joven|Vecino|Tío|Primo|Hermano|Cuñado|Compadre|Profesor|Doctor|Amigo|Hijo|Nieto|Sobrino|Yerno|Papá|Padrino|Esposo|Marido|Pololo|Abuelo|Compañero|Conocido|Jefe|Dueño|Ahijado)(?= |$)/;

// "Señora Claudia" → "de la señora Claudia"
export function deQuien(cliente) {
  if (cliente === SIN_NOMBRE) return 'sin nombre';
  if (DE_ELLA.test(cliente)) return `de la ${minuscula(cliente)}`;
  if (DE_EL.test(cliente)) return `del ${minuscula(cliente)}`;
  if (/^(Don|Doña) /.test(cliente)) return `de ${minuscula(cliente)}`;
  return `de ${cliente}`;
}
export const quien = (cliente) => deQuien(cliente).replace(/^de la /, 'la ').replace(/^del /, 'el ').replace(/^de /, '');

export const conArticulo = (prenda) => {
  const { femenina, plural } = rasgosPrenda(prenda);
  return `${plural ? (femenina ? 'las' : 'los') : femenina ? 'la' : 'el'} ${prenda}`;
};
export const queda = (prenda) => (rasgosPrenda(prenda).plural ? 'quedan' : 'queda');
export const quedaEntregada = (prenda) => {
  const { femenina, plural } = rasgosPrenda(prenda);
  return `queda${plural ? 'n' : ''} entregad${femenina ? 'a' : 'o'}${plural ? 's' : ''}`;
};

export const contar = (n) => (n === 1 ? '1 costura' : `${n} costuras`);
export const contarPrendas = (cs) => {
  const n = cs.reduce((t, c) => t + cantidadDe(c.prenda), 0);
  return n === 1 ? '1 prenda' : `${n} prendas`;
};
export const unir = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
export const describir = (c) => `${c.prenda} ${deQuien(c.cliente)}, ${c.arreglo}`;
export const describirSinCliente = (c) => `${c.prenda}, ${c.arreglo}`;

const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const leerDia = (f) => {
  const [y, m, d] = f.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const diasHasta = (f, ahora) =>
  Math.round((leerDia(f) - new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())) / 864e5);
export const diaCompleto = (d) => `${DIA[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()]}`;

export function decirFecha(f, ahora) {
  const n = diasHasta(f, ahora);
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  if (n === -1) return 'ayer';
  return `el ${diaCompleto(leerDia(f))}`;
}

// Día en que llegó la costura (`llego` guarda también la hora).
export const diaDeLlegada = (c) => aFecha(new Date(c.llego));
export const decirLlegada = (c, ahora, op) => decirDesde(diaDeLlegada(c), ahora, op);

// Una fecha que ya pasó, y hace cuánto: "el lunes 3 de diciembre, hace 26 días".
export function decirDesde(f, ahora, { corta = false } = {}) {
  const dias = -diasHasta(f, ahora);
  if (dias <= 1) return decirFecha(f, ahora);
  const d = leerDia(f);
  // En la lista, "hace 3 días" no se parte en dos líneas.
  const hace = dias < 60 ? `hace ${dias} días` : `hace ${Math.floor(dias / 30.4)} meses`;
  const año = dias > 300 ? ` de ${d.getFullYear()}` : '';
  return corta ? `el ${d.getDate()} de ${MES[d.getMonth()]}${año}, ${hace.replaceAll(' ', '\u00a0')}` : `${decirFecha(f, ahora)}${año}, ${hace}`;
}
