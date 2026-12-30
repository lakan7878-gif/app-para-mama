// El asistente: recibe lo que se dijo, actualiza las costuras y decide qué contestar o preguntar.
// No toca la pantalla ni el micrófono, así se puede probar solo.
import { entender, respuestaLibre, rasgosArreglo, rasgosPrenda, mismaPersona, nombresDe, aFecha, cantidadDe } from './entender.js';
import { mayuscula, sinTildes } from './texto.js';

export const estadoInicial = () => ({ costuras: [], sig: 1, pend: null, previo: null, ultima: null });
export const pendientes = (e) => e.costuras.filter((c) => !c.entregada);
export const entregadas = (e) => e.costuras.filter((c) => c.entregada);
export const sumar = (cs) => cs.reduce((t, c) => t + (c.precio ?? 0), 0);

// ---------- Cómo se dicen las cosas ----------

export const plata = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const paraHablar = (t) => t.replace(/\$(\d+(?:\.\d{3})*)/g, (_, n) => `${n.replace(/\./g, '')} pesos`);

const minuscula = (s) => s[0].toLowerCase() + s.slice(1);
const DE_ELLA = /^(Señora|Señorita|Vecina|Tía|Prima|Hermana|Cuñada|Comadre|Suegra|Profesora|Doctora|Amiga|Hija|Nieta|Sobrina|Nuera|Mamá|Madrina)(?= |$)/;
const DE_EL = /^(Señor|Joven|Vecino|Tío|Primo|Hermano|Cuñado|Compadre|Profesor|Doctor|Amigo|Hijo|Nieto|Sobrino|Yerno)(?= |$)/;
export function deQuien(cliente) {
  if (cliente === SIN_NOMBRE) return 'sin nombre';
  if (DE_ELLA.test(cliente)) return `de la ${minuscula(cliente)}`;
  if (DE_EL.test(cliente)) return `del ${minuscula(cliente)}`;
  if (/^(Don|Doña) /.test(cliente)) return `de ${minuscula(cliente)}`;
  return `de ${cliente}`;
}
const quien = (cliente) => deQuien(cliente).replace(/^de la /, 'la ').replace(/^del /, 'el ').replace(/^de /, '');

const conArticulo = (prenda) => {
  const { femenina, plural } = rasgosPrenda(prenda);
  return `${plural ? (femenina ? 'las' : 'los') : femenina ? 'la' : 'el'} ${prenda}`;
};
const a = (frase) => (frase.startsWith('el ') ? `al ${frase.slice(3)}` : `a ${frase}`);

const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const leerDia = (f) => {
  const [y, m, d] = f.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const diasHasta = (f, ahora) =>
  Math.round((leerDia(f) - new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())) / 864e5);
export function decirFecha(f, ahora) {
  const n = diasHasta(f, ahora);
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  const d = leerDia(f);
  return `el ${DIA[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()]}`;
}

const contar = (n) => (n === 1 ? '1 costura' : `${n} costuras`);
const unir = (xs, y = 'y') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${y} ${xs.at(-1)}`);
const describir = (c) => `${c.prenda} ${deQuien(c.cliente)}, ${c.arreglo}`;
const describirSinCliente = (c) => `${c.prenda}, ${c.arreglo}`;

export const SIN_NOMBRE = 'Sin nombre';

function decir(e, texto, extra = {}) {
  return { estado: e, respuesta: { texto, habla: paraHablar(extra.habla ?? texto), opciones: extra.opciones ?? [], escuchar: Boolean(e.pend), resalta: extra.resalta ?? [], hecho: extra.hecho ?? null } };
}

// ---------- Cambios sobre las costuras ----------

function guardarPrevio(e) {
  e.previo = structuredClone(e.costuras);
}

const buscarId = (e, id) => e.costuras.find((c) => c.id === id);

function anotar(e, borrador, ahora) {
  guardarPrevio(e);
  const nuevas = borrador.piezas.map((p) => ({
    id: e.sig++,
    cliente: borrador.cliente,
    prenda: p.prenda,
    arreglo: p.arreglo,
    precio: p.precio ?? null,
    para: borrador.fecha ?? null,
    llego: ahora.toISOString(),
    entregada: null,
  }));
  e.costuras.push(...nuevas);
  e.ultima = nuevas.at(-1).id;

  const cuando = borrador.fecha ? ` Para ${decirFecha(borrador.fecha, ahora)}.` : '';
  const detalle = nuevas.length === 1
    ? describir(nuevas[0]) + (nuevas[0].precio !== null ? `, ${plata(nuevas[0].precio)}` : '')
    : `${contar(nuevas.length)} ${deQuien(borrador.cliente)}: ` +
      nuevas.map((c) => describirSinCliente(c) + (c.precio !== null ? `, ${plata(c.precio)}` : '')).join('; ');
  const texto = `Listo, anoté ${detalle}.${cuando}`;
  const sinPrecio = nuevas.filter((c) => c.precio === null).map((c) => c.id);
  const extra = { resalta: nuevas.map((c) => c.id), hecho: 'anotada' };
  if (!sinPrecio.length) {
    e.pend = null;
    return decir(e, texto, extra);
  }
  return preguntarPrecio(e, sinPrecio, { antes: texto, varias: nuevas.length > 1, ...extra });
}

function preguntarPrecio(e, ids, { antes = '', varias = false, alEntregar = false, resalta = ids, hecho = null } = {}) {
  e.pend = { tipo: 'precio', ids, alEntregar };
  const c = buscarId(e, ids[0]);
  const pregunta = alEntregar
    ? varias ? `¿Cuánto cobraste por ${conArticulo(c.prenda)}?` : '¿Cuánto cobraste?'
    : varias ? `¿Qué precio le pones ${a(conArticulo(c.prenda))}?` : '¿Qué precio le pones?';
  return decir(e, [antes, pregunta].filter(Boolean).join(' '), { opciones: [{ texto: alEntregar ? 'No anotar precio' : 'Sin precio por ahora', dice: 'sin precio' }], resalta, hecho });
}

function entregar(e, ids, ahora, precio = null) {
  guardarPrevio(e);
  const cs = ids.map((id) => buscarId(e, id));
  for (const c of cs) {
    c.entregada = ahora.toISOString();
    if (precio !== null && cs.length === 1) c.precio = precio;
  }
  e.pend = null;
  e.ultima = null;
  const total = sumar(cs);
  const { femenina, plural } = rasgosPrenda(cs[0].prenda);
  const queda = `queda${plural ? 'n' : ''} entregad${femenina ? 'a' : 'o'}${plural ? 's' : ''}`;
  const texto = cs.length === 1
    ? `Listo, ${queda} ${conArticulo(cs[0].prenda)} ${deQuien(cs[0].cliente)}.`
    : `Listo, quedan entregadas ${contar(cs.length)}: ${unir(cs.map((c) => `${c.prenda} ${deQuien(c.cliente)}`))}.`;
  const sinPrecio = cs.filter((c) => c.precio === null).map((c) => c.id);
  if (sinPrecio.length) return preguntarPrecio(e, sinPrecio, { antes: texto, varias: cs.length > 1, alEntregar: true, resalta: [], hecho: 'entregada' });
  return decir(e, `${texto} Son ${plata(total)}.`, { hecho: 'entregada' });
}

function ponerPrecio(e, ids, valor) {
  guardarPrevio(e);
  for (const id of ids) buscarId(e, id).precio = valor;
  e.pend = null;
  const c = buscarId(e, ids[0]);
  return decir(e, `Listo, ${conArticulo(c.prenda)} ${deQuien(c.cliente)} queda en ${plata(valor)}.`, { resalta: ids, hecho: 'precio' });
}

function borrar(e, ids) {
  guardarPrevio(e);
  const c = buscarId(e, ids[0]);
  e.costuras = e.costuras.filter((x) => !ids.includes(x.id));
  e.pend = null;
  e.ultima = null;
  return decir(e, ids.length === 1 ? `Listo, borré ${conArticulo(c.prenda)} ${deQuien(c.cliente)}.` : `Listo, borré ${contar(ids.length)}.`, { hecho: 'borrada' });
}

const SI_NO = [{ texto: 'Sí', dice: 'sí' }, { texto: 'No', dice: 'no' }];

function confirmar(e, accion, ids, pregunta, datos = {}) {
  e.pend = { tipo: 'confirmar', accion, ids, ...datos };
  return decir(e, pregunta, { opciones: SI_NO, resalta: ids });
}

function hacer(e, accion, ids, ahora, precio) {
  if (accion === 'entregar') return entregar(e, ids, ahora, precio);
  if (accion === 'precio') return precio !== null && precio !== undefined ? ponerPrecio(e, ids, precio) : preguntarPrecio(e, ids, { varias: true });
  const cs = ids.map((id) => buscarId(e, id));
  return confirmar(e, 'borrar', ids, cs.length === 1 ? `¿Borro ${conArticulo(cs[0].prenda)} ${deQuien(cs[0].cliente)}?` : `¿Borro ${contar(cs.length)} ${deQuien(cs[0].cliente)}?`);
}

// ---------- Encontrar de qué costura está hablando ----------

function calza(costura, pieza) {
  let pista = true;
  if (pieza.prenda) {
    const x = rasgosPrenda(pieza.prenda);
    const y = rasgosPrenda(costura.prenda);
    if (x.base !== y.base) return false;
    if (x.colores.length && y.colores.length && !x.colores.some((k) => y.colores.includes(k))) return false;
  }
  if (pieza.arreglo) {
    const x = rasgosArreglo(pieza.arreglo);
    const y = rasgosArreglo(costura.arreglo);
    pista = x.partes.length ? x.partes.some((p) => y.partes.includes(p)) : x.accion !== null && x.accion === y.accion;
  }
  return pista;
}

function buscar(cs, r) {
  let grupo = cs;
  if (r.cliente) {
    grupo = cs.filter((c) => mismaPersona(r.cliente, c.cliente));
    if (!grupo.length) return { grupo: [], falla: 'cliente' };
  }
  if (!r.piezas.length) return { grupo };
  const porPieza = r.piezas.map((p) => {
    const exactas = grupo.filter((c) => calza(c, p));
    if (exactas.length) return exactas;
    // Si dijo prenda y arreglo pero solo calza uno de los dos, igual sirve de pista.
    return p.prenda && p.arreglo ? grupo.filter((c) => calza(c, { prenda: p.prenda }) || calza(c, { arreglo: p.arreglo })) : [];
  });
  const juntas = [...new Set(porPieza.flat())];
  if (!juntas.length) return { grupo: r.cliente ? grupo : [], falla: 'detalle' };
  return { grupo: juntas, todasClaras: porPieza.length > 1 && porPieza.every((x) => x.length === 1) };
}

const VERBO = { entregar: 'entregaste', precio: 'quieres ponerle precio', borrar: 'quieres borrar' };

function clientasDe(cs, max = 4) {
  return [...new Set(cs.map((c) => c.cliente))].slice(0, max).map((c) => ({ texto: c, dice: c }));
}

function sobreCostura(e, accion, r, ahora) {
  const cs = pendientes(e);
  if (!cs.length) {
    e.pend = null;
    return decir(e, 'No tienes costuras pendientes en la lista.');
  }
  const sinPistas = !r.cliente && !r.piezas.length;
  if (sinPistas) {
    if (cs.length === 1) {
      if (accion === 'entregar') return confirmar(e, accion, [cs[0].id], `¿Entregaste ${conArticulo(cs[0].prenda)} ${deQuien(cs[0].cliente)}?`, { precio: r.precio });
      return hacer(e, accion, [cs[0].id], ahora, r.precio);
    }
    e.pend = { tipo: 'quien', accion, precio: r.precio };
    return decir(e, accion === 'entregar' ? '¿De quién era la costura que entregaste?' : '¿De quién es la costura?', { opciones: clientasDe(cs) });
  }

  const { grupo, falla, todasClaras } = buscar(cs, r);
  if (falla === 'cliente') {
    e.pend = { tipo: 'quien', accion, precio: r.precio };
    return decir(e, `No tengo costuras pendientes ${deQuien(r.cliente)}. ¿De quién ${accion === 'entregar' ? 'era' : 'es'}?`, { opciones: clientasDe(cs) });
  }
  if (!grupo.length) {
    e.pend = { tipo: 'quien', accion, precio: r.precio };
    return decir(e, `No encontré esa costura en la lista. ¿De quién ${accion === 'entregar' ? 'era' : 'es'}?`, { opciones: clientasDe(cs) });
  }
  const ids = grupo.map((c) => c.id);
  if (grupo.length === 1) {
    if (falla === 'detalle') return confirmar(e, accion, ids, `${mayuscula(deQuien(grupo[0].cliente))} solo tengo ${conArticulo(grupo[0].prenda)}, ${grupo[0].arreglo}. ¿Es esa?`, { precio: r.precio });
    return hacer(e, accion, ids, ahora, r.precio);
  }
  if (r.todas || todasClaras) return hacer(e, accion, ids, ahora, r.precio);
  return preguntarCual(e, accion, ids, r.precio);
}

function preguntarCual(e, accion, ids, precio, antes = '') {
  const cs = ids.map((id) => buscarId(e, id));
  const unaPersona = cs.every((c) => c.cliente === cs[0].cliente);
  e.pend = { tipo: 'elegir', accion, ids, precio };
  const nombrar = unaPersona ? describirSinCliente : describir;
  const inicio = unaPersona ? `${mayuscula(quien(cs[0].cliente))} tiene ${cs.length}` : `Encontré ${cs.length}`;
  const detalle = cs.slice(0, 5).map((c, i) => `${i + 1}, ${nombrar(c)}`).join('. ');
  const pregunta = accion === 'entregar' ? '¿Cuál entregaste?' : accion === 'precio' ? '¿A cuál le pongo el precio?' : '¿Cuál borro?';
  const opciones = cs.slice(0, 5).map((c, i) => ({ texto: mayuscula(nombrar(c)), dice: `la ${i + 1}` }));
  if (accion !== 'precio') opciones.push({ texto: 'Todas', dice: 'todas' });
  return decir(e, [antes, `${inicio}. ${pregunta}`].filter(Boolean).join(' '), { habla: [antes, `${inicio}: ${detalle}. ${pregunta}`].filter(Boolean).join(' '), opciones, resalta: ids });
}

// ---------- Costura a medio anotar ----------

function preguntarFaltante(e, borrador, antes = '') {
  const falta = !borrador.cliente
    ? { campo: 'cliente', i: 0 }
    : borrador.piezas.map((p, i) => (!p.prenda ? { campo: 'prenda', i } : !p.arreglo ? { campo: 'arreglo', i } : null)).find(Boolean);
  if (!falta) return null;
  e.pend = { tipo: 'falta', ...falta, borrador };
  const p = borrador.piezas[falta.i];
  let texto;
  let opciones;
  if (falta.campo === 'cliente') {
    const algo = p.prenda ? conArticulo(p.prenda) : p.arreglo ? `el trabajo de ${p.arreglo}` : 'la costura';
    texto = `¿De quién es ${algo}? ¿Me podrías decir el nombre, por favor?`;
    opciones = clientasDe([...e.costuras].reverse().filter((c) => c.cliente !== SIN_NOMBRE), 3);
  } else if (falta.campo === 'prenda') {
    texto = `${p.arreglo ? `${mayuscula(p.arreglo)}, ${deQuien(borrador.cliente)}` : mayuscula(quien(borrador.cliente))}. ¿Me podrías mencionar qué prenda es, por favor?`;
    opciones = ['Pantalón', 'Vestido', 'Falda', 'Chaqueta'].map((x) => ({ texto: x, dice: x }));
  } else {
    texto = `${mayuscula(p.prenda)} ${deQuien(borrador.cliente)}. ¿Me podrías mencionar qué hay que arreglarle, por favor?`;
    opciones = ['Hacer la basta', 'Cambiar el cierre', 'Achicar la cintura'].map((x) => ({ texto: x, dice: x }));
  }
  return decir(e, [antes, texto].filter(Boolean).join(' '), { opciones });
}

const seguirAnotando = (e, borrador, ahora, antes) => preguntarFaltante(e, borrador, antes) ?? anotar(e, borrador, ahora);

const piezaVacia = () => ({ prenda: null, arreglo: null, precio: null });

function empezarAnotacion(e, r, ahora, antes) {
  const borrador = { cliente: r.cliente, piezas: r.piezas.length ? r.piezas : [{ ...piezaVacia(), precio: r.precio }], fecha: r.fecha };
  return seguirAnotando(e, borrador, ahora, antes);
}

function responderFaltante(e, r, ahora) {
  const { campo, i, borrador } = e.pend;
  const p = borrador.piezas[i];
  if (r.cancela || r.tipo === 'deshacer') {
    e.pend = null;
    return decir(e, 'Ya, no anoté nada.');
  }
  if (r.tipo === 'consulta' || r.tipo === 'ayuda') {
    const pend = e.pend;
    const { respuesta } = r.tipo === 'ayuda' ? ayuda(e) : consultar(e, r, ahora);
    e.pend = pend;
    return preguntarFaltante(e, borrador, respuesta.texto);
  }
  const otraPersona = r.cliente && borrador.cliente && !mismaPersona(r.cliente, borrador.cliente);
  if (r.tipo === 'entrega' || r.tipo === 'borrar' || (r.tipo === 'llegada' && otraPersona)) {
    e.pend = null;
    const aviso = borrador.cliente ? `Lo ${deQuien(borrador.cliente)} quedó sin anotar porque faltaban datos.` : 'La costura anterior quedó sin anotar porque faltaban datos.';
    const res = nuevaOrden(e, r, ahora);
    res.respuesta.texto = `${aviso} ${res.respuesta.texto}`;
    res.respuesta.habla = `${aviso} ${res.respuesta.habla}`;
    return res;
  }

  const corrige = r.no || r.tipo === 'llegada';
  if (r.cliente && (!borrador.cliente || corrige)) borrador.cliente = r.cliente;
  if (r.fecha) borrador.fecha = r.fecha;
  if (r.piezas.length > 1 && borrador.piezas.length === 1) {
    borrador.piezas = r.piezas.map((x) => ({ prenda: x.prenda, arreglo: x.arreglo ?? p.arreglo, precio: x.precio }));
  } else if (r.piezas.length) {
    const x = r.piezas[0];
    if (x.prenda && (!p.prenda || corrige)) p.prenda = x.prenda;
    if (x.arreglo && (!p.arreglo || corrige)) {
      p.arreglo = x.arreglo;
      // "a los dos la basta": sirve para todas las prendas que faltaban.
      if (r.todas || /\b(los|las) (dos|tres|cuatro)\b/.test(sinTildes(r.texto))) for (const q of borrador.piezas) q.arreglo ??= x.arreglo;
    }
    if (x.precio !== null) p.precio = x.precio;
  }
  if (r.precio !== null && !r.piezas.length) p.precio = r.precio;

  const falta = campo === 'cliente' ? !borrador.cliente : borrador.piezas[i] === p && !p[campo];
  if (falta) {
    if (r.noSabe) {
      if (campo === 'cliente') borrador.cliente = SIN_NOMBRE;
      else p[campo] = campo === 'prenda' ? 'prenda' : 'por definir';
    } else {
      const trajoOtraCosa = campo === 'arreglo'
        ? r.precio !== null || r.vaga && !r.prendas.length && r.ps.length < 3 || (r.prendas.length && rasgosPrenda(r.prendas[0].texto).base === rasgosPrenda(p.prenda).base)
        : r.piezas.length || r.precio !== null || (campo === 'prenda' && r.vaga);
      const libre = trajoOtraCosa ? null : respuestaLibre(r.texto, campo);
      if (libre && campo === 'cliente') borrador.cliente = libre;
      else if (libre) p[campo] = libre;
    }
  }
  return seguirAnotando(e, borrador, ahora);
}

// ---------- Respuestas a otras preguntas ----------

const esOrdenNueva = (r) =>
  ['entrega', 'consulta', 'borrar', 'deshacer', 'ayuda'].includes(r.tipo) || (r.tipo === 'llegada' && Boolean(r.cliente || r.prendas.length || (r.precio === null && /costura/.test(r.texto))));

// ¿Está hablando de otra cosa en vez de contestar? Repetir la misma acción ("sí, entregué esa") cuenta como contestar.
const cambioDeTema = (r, accion) => esOrdenNueva(r) && !(r.tipo === 'entrega' && accion === 'entregar') && !(r.tipo === 'borrar' && accion === 'borrar');

function corregirUltima(e, r, ids) {
  const cs = ids.map((id) => buscarId(e, id)).filter(Boolean);
  const c = cs[0];
  if (!c) return false;
  const x = r.piezas[0];
  if (!r.cliente && !x?.prenda && !x?.arreglo && !r.fecha) return false;
  if (r.cliente) c.cliente = r.cliente;
  if (x?.prenda) c.prenda = x.prenda;
  if (x?.arreglo) c.arreglo = x.arreglo;
  if (r.fecha) c.para = r.fecha;
  return c;
}

function responderPrecio(e, r, ahora) {
  const { ids, alEntregar } = e.pend;
  const c = buscarId(e, ids[0]);
  // Un precio que viene con otra costura es para esa otra, no para la que se estaba preguntando.
  const deOtra = r.cliente && !r.no && !mismaPersona(r.cliente, c.cliente) && (r.precio !== null || r.tipo !== 'datos');
  if (esOrdenNueva(r) || deOtra) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  if (r.precio !== null && r.prendas.length && !r.no && !calza(c, { prenda: r.prendas[0].texto })) {
    const nombrada = ids.find((id) => calza(buscarId(e, id), { prenda: r.prendas[0].texto }));
    if (!nombrada) return sobreCostura(e, 'precio', r, ahora);
    ids.splice(0, ids.length, nombrada, ...ids.filter((id) => id !== nombrada));
    return responderPrecio(e, { ...r, prendas: [] }, ahora);
  }
  const resto = ids.slice(1);
  if (r.precio !== null && r.cadaUno) {
    const cs = ids.map((id) => buscarId(e, id));
    for (const x of cs) x.precio = r.precio * cantidadDe(x.prenda);
    e.pend = null;
    return decir(e, `Listo, a ${plata(r.precio)} cada una, son ${plata(sumar(cs))} en total.`, { resalta: alEntregar ? [] : ids, hecho: 'precio' });
  }
  const gratis = /\bgratis\b/.test(r.texto.toLowerCase());
  if (r.precio !== null || gratis) {
    c.precio = r.precio ?? 0;
    const texto = alEntregar ? `Anotado, ${plata(c.precio)}.` : `Listo, ${conArticulo(c.prenda)} queda en ${plata(c.precio)}.`;
    if (resto.length) return preguntarPrecio(e, resto, { antes: texto, varias: true, alEntregar });
    e.pend = null;
    return decir(e, texto, { resalta: alEntregar ? [] : ids, hecho: 'precio' });
  }
  // "No, es un pantalón azul": está corrigiendo lo recién anotado.
  const corregida = !alEntregar && corregirUltima(e, r, ids);
  if (corregida) return preguntarPrecio(e, ids, { antes: `Corregido: ${describir(corregida)}.`, varias: false });

  const despues = r.no || r.cancela || r.noSabe || /\b(sin precio|despues|mas tarde|mas rato|todavia|aun no|nada|luego|ninguno)\b/.test(sinTildes(r.texto));
  if (despues || e.pend.repetida) {
    e.pend = null;
    return decir(e, alEntregar ? 'Ya, queda sin precio.' : 'Ya, queda sin precio. Se lo puedes poner cuando quieras.', { resalta: alEntregar ? [] : ids });
  }
  const res = preguntarPrecio(e, ids, { antes: 'No te entendí el precio.', varias: ids.length > 1, alEntregar });
  e.pend.repetida = true;
  return res;
}

const ORDINALES = [/\b(primer[oa]?|un[oa]|1)\b/, /\b(segund[oa]|dos|2)\b/, /\b(tercer[oa]?|tres|3)\b/, /\b(cuart[oa]|cuatro|4)\b/, /\b(quint[oa]|cinco|5)\b/];

function responderCual(e, r, ahora) {
  const { ids, accion } = e.pend;
  const precio = e.pend.precio ?? r.precio ?? null;
  const t = sinTildes(r.texto);
  const cuantas = ['', '', 'dos', 'tres', 'cuatro', 'cinco'][ids.length];
  if (cambioDeTema(r, accion)) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  if (r.todas || (cuantas && new RegExp(`\\b(las|los) (${cuantas}|${ids.length})\\b`).test(t))) return hacer(e, accion, ids, ahora, precio);
  if (r.cancela || r.no || /\bninguna?\b/.test(t)) {
    e.pend = null;
    return decir(e, 'Ya, no cambié nada.');
  }
  const cs = ids.map((id) => buscarId(e, id));
  if (r.piezas.length || r.cliente) {
    const { grupo, falla } = buscar(cs, r);
    if (!falla && grupo.length === 1) return hacer(e, accion, [grupo[0].id], ahora, precio);
    if (!falla && grupo.length < cs.length) return preguntarCual(e, accion, grupo.map((c) => c.id), precio);
    if (falla && r.cliente) return sobreCostura(e, accion, r, ahora);
  } else {
    if (/\bultim[oa]\b/.test(t)) return hacer(e, accion, [ids.at(-1)], ahora, precio);
    const elegidas = ids.filter((_, i) => ORDINALES[i]?.test(t));
    if (elegidas.length) return hacer(e, accion, elegidas, ahora, precio);
    // También sirve nombrar solo el color: "la gris".
    const porColor = cs.filter((c) => r.ps.some((p) => p.n.length > 3 && sinTildes(c.prenda).split(' ').some((w) => w === p.n || w.replace(/[ao]s?$/, '') === p.n.replace(/[ao]s?$/, ''))));
    if (porColor.length === 1) return hacer(e, accion, [porColor[0].id], ahora, precio);
  }
  return preguntarCual(e, accion, ids, precio, 'No te entendí cuál.');
}

function responderQuien(e, r, ahora) {
  const { accion, precio } = e.pend;
  if (r.cancela || (r.no && !r.cliente && !r.piezas.length)) {
    e.pend = null;
    return decir(e, 'Ya, no cambié nada.');
  }
  if (cambioDeTema(r, accion)) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  if (!r.cliente && !r.piezas.length) r.cliente = respuestaLibre(r.texto, 'cliente');
  r.precio ??= precio ?? null;
  return sobreCostura(e, accion, r, ahora);
}

function responderConfirmacion(e, r, ahora) {
  const { accion, ids, precio } = e.pend;
  if (cambioDeTema(r, accion)) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  // "No, la de la señora Rosa": sigue con lo mismo, pero sobre otra costura.
  const nombraOtra = (r.cliente || r.piezas.length) && !buscar(ids.map((id) => buscarId(e, id)), r).grupo.length;
  if (nombraOtra || (r.no && (r.cliente || r.piezas.length))) return sobreCostura(e, accion, { ...r, precio: r.precio ?? precio ?? null }, ahora);
  if (r.si || (r.tipo === 'entrega' && accion === 'entregar') || (r.tipo === 'borrar' && accion === 'borrar')) {
    if (accion === 'borrar') return borrar(e, ids);
    return hacer(e, accion, ids, ahora, precio ?? r.precio ?? null);
  }
  if (!r.no && !r.cancela) return decir(e, '¿Sí o no?', { opciones: SI_NO, resalta: ids });
  e.pend = null;
  return decir(e, 'Ya, no cambié nada.');
}

// ---------- Consultas ----------

function leerLista(cs, ahora, conCliente = true) {
  const primeras = cs.slice(0, 5).map((c) => {
    const base = conCliente ? describir(c) : describirSinCliente(c);
    const precio = c.precio === null ? 'sin precio' : plata(c.precio);
    return `${base}, ${precio}${c.para ? `, para ${decirFecha(c.para, ahora)}` : ''}`;
  });
  const mas = cs.length > 5 ? ` Y ${cs.length - 5} más que puedes ver en la pantalla.` : '';
  return `${primeras.join('. ')}.${mas}`;
}

export const ordenar = (cs) =>
  [...cs].sort((x, y) => (x.para ?? '9999').localeCompare(y.para ?? '9999') || x.llego.localeCompare(y.llego));

export function ganado(e, ahora, periodo = 'mes') {
  const inicio = periodo === 'hoy'
    ? new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
    : periodo === 'semana'
      ? new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7))
      : periodo === 'año' ? new Date(ahora.getFullYear(), 0, 1) : new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  return entregadas(e).filter((c) => new Date(c.entregada) >= inicio);
}

function consultar(e, r, ahora) {
  e.pend = null;
  const t = sinTildes(r.texto);
  const cs = ordenar(pendientes(e));

  if (/\b(gane|ganado|ganando|gano|junte|juntado|hice|cobre|cobrado|vendi|entregue|entregado|entregadas|entregados)\b/.test(t)) {
    const periodo = /\bhoy\b/.test(t) ? 'hoy' : /\bsemana\b/.test(t) ? 'semana' : /\bano\b/.test(t) ? 'año' : 'mes';
    const hechas = ganado(e, ahora, periodo);
    const cuando = { hoy: 'Hoy', semana: 'Esta semana', mes: 'Este mes', año: 'Este año' }[periodo];
    if (!hechas.length) return decir(e, `${cuando} todavía no has entregado costuras.`);
    return decir(e, `${cuando} has entregado ${contar(hechas.length)} y has ganado ${plata(sumar(hechas))}.`);
  }

  if (!cs.length) return decir(e, 'No tienes costuras pendientes. ¡Todo al día!');

  if (r.cliente) {
    const suyas = cs.filter((c) => mismaPersona(r.cliente, c.cliente));
    if (!suyas.length) return decir(e, `No tengo costuras pendientes ${deQuien(r.cliente)}.`);
    const sinPrecio = suyas.filter((c) => c.precio === null).length;
    const texto = `${mayuscula(quien(suyas[0].cliente))} tiene ${contar(suyas.length)}${sumar(suyas) ? `, son ${plata(sumar(suyas))}` : ''}.`;
    return decir(e, texto + (sinPrecio && sumar(suyas) ? ` Falta el precio de ${sinPrecio}.` : ''), { habla: `${texto} ${leerLista(suyas, ahora, false)}`, resalta: suyas.map((c) => c.id) });
  }

  const estaSemana = /\besta semana\b/.test(t);
  if (r.fecha || estaSemana || /\b(atrasad\w*|vencid\w*)\b/.test(t)) {
    const atrasadas = /\b(atrasad\w*|vencid\w*)\b/.test(t);
    const hoy = aFecha(ahora);
    const elegidas = cs.filter((c) => c.para && (atrasadas ? c.para < hoy : estaSemana ? diasHasta(c.para, ahora) <= (7 - ahora.getDay()) % 7 : c.para === r.fecha || (r.fecha === hoy && c.para < hoy)));
    const cuando = atrasadas ? 'atrasadas' : estaSemana ? 'para esta semana' : `para ${decirFecha(r.fecha, ahora)}`;
    if (!elegidas.length) return decir(e, `No tienes costuras ${cuando}.`);
    const texto = `Tienes ${contar(elegidas.length)} ${cuando}.`;
    return decir(e, texto, { habla: `${texto} ${leerLista(elegidas, ahora)}`, resalta: elegidas.map((c) => c.id) });
  }

  const total = sumar(cs);
  const sinPrecio = cs.filter((c) => c.precio === null).length;
  const texto = `Tienes ${contar(cs.length)} por hacer${total ? `, son ${plata(total)}` : ''}.` +
    (sinPrecio && total ? ` ${sinPrecio === 1 ? 'Hay 1 sin precio' : `Hay ${sinPrecio} sin precio`}.` : '');
  const soloPlata = /\bcuant[oa]\b/.test(t) && !/\bcuantas\b/.test(t);
  return decir(e, texto, { habla: soloPlata ? texto : `${texto} ${leerLista(cs, ahora)}` });
}

function ayuda(e) {
  return decir(e, 'Cuéntame qué costura llegó, cuál entregaste, o pregúntame qué tienes pendiente. Por ejemplo: llegó la señora Claudia con un pantalón para hacerle la basta.');
}

function deshacer(e) {
  if (!e.previo) return decir(e, 'No hay nada que deshacer.');
  e.costuras = e.previo;
  e.previo = null;
  e.pend = null;
  e.ultima = null;
  return decir(e, 'Listo, lo dejé como estaba antes.', { hecho: 'deshecho' });
}

// ---------- Orden nueva ----------

function nuevaOrden(e, r, ahora) {
  const hayDatos = r.cliente || r.piezas.length;
  switch (r.tipo) {
    case 'nada': return decir(e, 'No te escuché. Toca el botón y háblame de nuevo.');
    case 'deshacer': return deshacer(e);
    case 'ayuda': return ayuda(e);
    case 'consulta': return consultar(e, r, ahora);
    case 'borrar': return sobreCostura(e, 'borrar', r, ahora);
    case 'entrega': return sobreCostura(e, 'entregar', r, ahora);
    case 'llegada': return empezarAnotacion(e, r, ahora);
  }

  // "No, era un pantalón" justo después de anotar.
  if (e.ultima && hayDatos && (r.no || /^(corrige|corregir|era)\b/.test(sinTildes(r.texto)))) {
    const antes = structuredClone(e.costuras);
    const c = corregirUltima(e, r, [e.ultima]);
    if (c) {
      e.previo = antes;
      if (r.precio !== null) c.precio = r.precio;
      return decir(e, `Corregido: ${describir(c)}${c.precio !== null ? `, ${plata(c.precio)}` : ''}.`, { resalta: [c.id], hecho: 'anotada' });
    }
  }

  if (r.tipo === 'precio') {
    const completa = r.cliente && r.piezas[0]?.prenda && r.piezas[0]?.arreglo;
    const { grupo, falla } = buscar(pendientes(e), r);
    if (completa && (falla || !grupo.length)) return empezarAnotacion(e, r, ahora);
    if (!hayDatos && e.ultima && r.precio !== null && buscarId(e, e.ultima)) return ponerPrecio(e, [e.ultima], r.precio);
    return sobreCostura(e, 'precio', r, ahora);
  }

  if (r.cliente && !r.piezas.length && r.precio === null) {
    if (pendientes(e).some((c) => mismaPersona(r.cliente, c.cliente))) return consultar(e, r, ahora);
  }
  if (hayDatos) return empezarAnotacion(e, r, ahora);
  if (r.precio !== null && e.ultima && buscarId(e, e.ultima)?.precio === null) return ponerPrecio(e, [e.ultima], r.precio);
  if (/\bgracias\b/.test(sinTildes(r.texto))) return decir(e, 'De nada. Aquí estoy cuando me necesites.');
  if (r.cancela || r.no) return decir(e, 'Ya.');
  return decir(e, 'No te entendí bien. Puedes decirme, por ejemplo: llegó la señora Claudia con un pantalón para hacerle la basta.');
}

// ---------- Puerta de entrada ----------

export function procesar(estado, texto, ahora = new Date()) {
  const e = structuredClone(estado);
  const conocidos = [...new Set(e.costuras.flatMap((c) => nombresDe(c.cliente)))];
  const pregunta = e.pend ? (e.pend.tipo === 'falta' ? e.pend.campo : e.pend.tipo) : null;
  const r = entender(texto, { hoy: ahora, conocidos, pregunta });
  if (r.tipo === 'nada') {
    const res = decir(e, 'No te escuché. Toca el botón y háblame de nuevo.');
    return res;
  }
  if (e.pend && r.tipo === 'deshacer' && e.pend.tipo !== 'falta') return deshacer(e);
  switch (e.pend?.tipo) {
    case 'falta': return responderFaltante(e, r, ahora);
    case 'precio': return responderPrecio(e, r, ahora);
    case 'elegir': return responderCual(e, r, ahora);
    case 'quien': return responderQuien(e, r, ahora);
    case 'confirmar': return responderConfirmacion(e, r, ahora);
    default: return nuevaOrden(e, r, ahora);
  }
}

// Lo mismo, pero tocando la pantalla en vez de hablar.
export const tocar = {
  // `cambios`: lo que se haya editado en la misma pantalla antes de entregar.
  entregar(estado, id, ahora = new Date(), cambios = {}) {
    const e = structuredClone(estado);
    const antes = structuredClone(e.costuras);
    Object.assign(buscarId(e, id), cambios);
    const res = entregar(e, [id], ahora);
    res.estado.previo = antes;
    return res;
  },
  borrar(estado, id) {
    return borrar(structuredClone(estado), [id]);
  },
  devolver(estado, id) {
    const e = structuredClone(estado);
    guardarPrevio(e);
    const c = buscarId(e, id);
    c.entregada = null;
    e.pend = null;
    return decir(e, `Listo, ${conArticulo(c.prenda)} ${deQuien(c.cliente)} está de nuevo por hacer.`, { resalta: [id], hecho: 'devuelta' });
  },
  editar(estado, id, cambios) {
    const e = structuredClone(estado);
    guardarPrevio(e);
    Object.assign(buscarId(e, id), cambios);
    if (e.pend?.ids?.includes(id)) e.pend = null;
    return decir(e, 'Listo, guardé los cambios.', { resalta: [id], hecho: 'editada' });
  },
  soltarPregunta(estado) {
    const e = structuredClone(estado);
    const habia = e.pend?.tipo;
    e.pend = null;
    return decir(e, habia === 'falta' ? 'Ya, no anoté nada.' : 'Ya, no cambié nada.');
  },
};
