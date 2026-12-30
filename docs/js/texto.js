// Herramientas básicas de texto: palabras, números hablados y parecido entre nombres.

export const sinTildes = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const mayuscula = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Separa en palabras. `crudo` conserva tildes y mayúsculas, `n` sirve para comparar,
// `corte` dice si antes de la palabra había una coma o un punto.
export function palabras(texto) {
  const limpio = texto.replace(/(\d)[.,\s](?=\d{3}(?!\d))/g, '$1');
  const salida = [];
  const re = /[\p{L}\p{N}]+|\$/gu;
  let fin = 0;
  let m;
  while ((m = re.exec(limpio))) {
    const entre = limpio.slice(fin, m.index);
    salida.push({ crudo: m[0], n: sinTildes(m[0]), corte: /[,.;:!?¿¡]/.test(entre) });
    fin = m.index + m[0].length;
  }
  return salida;
}

const UNIDADES = { uno: 1, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
const DIECES = {
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23,
  veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
};
const CIENTOS = {
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900,
};

// Lee un número (en cifras o en palabras) desde la palabra i.
// Entiende "5000", "5 mil", "cinco mil quinientos", "diez lucas", "luca y media".
export function leerNumero(ps, i) {
  let total = 0;
  let parcial = 0;
  let algo = false;
  let j = i;
  while (j < ps.length) {
    if (j > i && ps[j].corte) break;
    const n = ps[j].n;
    if (/^\d+$/.test(n)) {
      const d = Number(n);
      if (parcial !== 0) break;
      if (total !== 0 && d >= 1000) break;
      parcial = d;
    } else if (n in CIENTOS && parcial === 0) {
      parcial = CIENTOS[n];
    } else if (n in DIECES && parcial % 100 === 0) {
      parcial += DIECES[n];
    } else if (n in UNIDADES && parcial % 10 === 0 && (parcial % 100 === 0 || ps[j - 1]?.n === 'y')) {
      parcial += UNIDADES[n];
    } else if (n === 'y' && algo && parcial % 100 >= 30 && parcial % 10 === 0 && ps[j + 1]?.n in UNIDADES) {
      j++;
      continue;
    } else if (n === 'mil' && total === 0) {
      total = (parcial || 1) * 1000;
      parcial = 0;
    } else if (n === 'luca' || n === 'lucas') {
      total += (parcial || 1) * 1000;
      parcial = 0;
      j++;
      if (ps[j]?.n === 'y' && ps[j + 1]?.n === 'media') {
        total += 500;
        j += 2;
      }
      return { valor: total, fin: j, plata: true };
    } else break;
    algo = true;
    j++;
  }
  return algo ? { valor: total + parcial, fin: j, plata: false } : null;
}

// Así suenan igual "Yaneth" y "Janet", "Cristina" y "Christina", "Baldez" y "Valdés".
const sonido = (s) =>
  sinTildes(s)
    .replace(/ch/g, 'x').replace(/h/g, '').replace(/^xr/, 'cr').replace(/v/g, 'b')
    .replace(/qu|k/g, 'c').replace(/ce/g, 'se').replace(/ci/g, 'si').replace(/z/g, 's')
    .replace(/ll|^j|^g(?=[ei])/g, 'y').replace(/(.)\1/g, '$1');

function distancia(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return fila[b.length];
}

export function mismoNombre(a, b) {
  const x = sonido(a);
  const y = sonido(b);
  if (x === y) return true;
  // Que "Mario" y "María", o "Claudio" y "Claudia", no se confundan.
  if (/[oa]$/.test(x) && /[oa]$/.test(y) && x.at(-1) !== y.at(-1)) return false;
  return Math.min(x.length, y.length) >= 5 && distancia(x, y) <= 1;
}

export const singular = (n) => {
  if (n.length < 4 || !n.endsWith('s')) return n;
  if (/ces$/.test(n)) return n.slice(0, -3) + 'z';
  // "pantalones" → "pantalon", pero "cierres" → "cierre" y "verdes" → "verde".
  if (/[aeiou][nlrs]es$/.test(n)) return n.slice(0, -2);
  return /[aeiou]s$/.test(n) ? n.slice(0, -1) : n;
};
