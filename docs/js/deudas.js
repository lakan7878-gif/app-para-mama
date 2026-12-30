// Las deudas: quién debe, cuánto en total y desde qué día. { id, persona, monto, desde: 'AAAA-MM-DD' }
import { aFecha, mismaPersona, nombresDe, soloRelacion, nombreCompleto, respuestaLibre, leerCambio, fechaEn, reclama } from './entender.js';
import { mayuscula, sinTildes } from './texto.js';
import { plata, quien, deQuien, contar, decirDesde } from './frases.js';
import { decir, guardarPrevio, SI_NO } from './respuesta.js';
import { pendientes, sumar } from './cuentas.js';

export const totalDeudas = (e) => e.deudas.reduce((t, d) => t + d.monto, 0);
export const ordenarDeudas = (ds) => [...ds].sort((x, y) => x.desde.localeCompare(y.desde) || x.id - y.id);
const buscarDeuda = (e, id) => e.deudas.find((d) => d.id === id);

// "Amigo de don Claudio" no es el "Amigo" que ya estaba; "Señora Maggie, vecina" sí es la "Señora Maggie".
export const deudasDe = (e, nombre) => {
  const iguales = e.deudas.filter((d) => d.persona === nombre);
  if (iguales.length) return iguales;
  return e.deudas.filter((d) => mismaPersona(nombre, d.persona) && !(soloRelacion(d.persona) && nombresDe(nombre).length > nombresDe(d.persona).length));
};

const di = (e, texto, extra = {}) => decir(e, texto, { vista: 'deudas', ...extra });
// "la señora Maggie, vecina del frente," — si el nombre trae coma, se cierra.
const quienEs = (persona) => quien(persona) + (persona.includes(',') ? ',' : '');
const decirDeuda = (d, ahora) => `${quienEs(d.persona)} te debe ${plata(d.monto)} desde ${decirDesde(d.desde, ahora)}`;
const personas = (ds) => ordenarDeudas(ds).slice(0, 5).map((d) => ({ texto: d.persona, dice: d.persona }));

function preguntar(e, falta, orden, texto, opciones = []) {
  e.pend = { tipo: 'deuda', falta, orden };
  return di(e, texto, { opciones, resalta: orden.id ? [orden.id] : [] });
}

// Punto de entrada: null si la frase no es de deudas.
export function deDeudas(e, r, ahora) {
  const { deuda } = r;
  if (!deuda) return null;
  const suyas = r.cliente ? deudasDe(e, r.cliente) : [];
  // "La señora Ana me pagó 5 mil" solo es un abono si ella debía algo.
  if (!deuda.segura && !suyas.length) {
    if (r.tipo === 'entrega' || r.tipo === 'llegada' || r.prendas.length || deuda.accion !== 'abonar') return null;
    const recien = e.entregado && (!r.cliente || mismaPersona(r.cliente, e.entregado.cliente)) ? e.entregado : null;
    if (recien && !deudasDe(e, recien.cliente).length) return r.precio === null && recien.total ? di(e, 'Perfecto, entonces no te debe nada.', { vista: null }) : null;
    if (recien) return seguir(e, { accion: 'abonar', persona: recien.cliente, monto: r.precio, desde: null, todo: deuda.todo }, ahora);
    if (r.cliente && !pendientes(e).some((c) => mismaPersona(r.cliente, c.cliente))) return di(e, `No tengo anotado que ${quienEs(r.cliente)} te deba plata.`, { vista: null });
    if (r.cliente || (!e.deudas.length && r.precio !== null)) return null;
  } else if (!deuda.segura && (r.tipo === 'entrega' || r.tipo === 'llegada')) return null;
  if (deuda.accion === 'ver') return verDeudas(e, r.cliente, ahora);
  const orden = { accion: deuda.accion, persona: r.cliente, monto: r.precio, desde: r.desde, suma: deuda.suma, fija: deuda.fija, todo: deuda.todo };
  // "Quedó debiendo", justo después de entregar: es esa persona y lo que costó.
  if (deuda.quedo && e.entregado && (!r.cliente || mismaPersona(r.cliente, e.entregado.cliente))) {
    orden.persona = e.entregado.cliente;
    const mitad = /\bla mitad\b/.test(sinTildes(r.texto));
    orden.monto ??= (mitad ? Math.round(e.entregado.total / 2) : e.entregado.total) || null;
    orden.suma = true;
  }
  return seguir(e, orden, ahora);
}

function verDeudas(e, persona, ahora) {
  e.pend = null;
  if (persona) {
    const suyas = deudasDe(e, persona);
    if (!suyas.length) return null;
    const cs = pendientes(e).filter((c) => mismaPersona(persona, c.cliente));
    const costuras = cs.length ? ` Además tiene ${contar(cs.length)} por hacer${sumar(cs) ? `, son ${plata(sumar(cs))}` : ''}.` : '';
    return di(e, `${suyas.map((d) => mayuscula(decirDeuda(d, ahora))).join('. ')}.${costuras}`, { resalta: suyas.map((d) => d.id) });
  }
  if (!e.deudas.length) return di(e, 'Nadie te debe plata en la lista.');
  const ds = ordenarDeudas(e.deudas);
  if (ds.length === 1) return di(e, `Solo una persona: ${decirDeuda(ds[0], ahora)}.`, { resalta: [ds[0].id] });
  const texto = `Te deben ${plata(totalDeudas(e))} entre ${ds.length} personas.`;
  const lista = ds.slice(0, 5).map((d) => `${quien(d.persona)}, ${plata(d.monto)} desde ${decirDesde(d.desde, ahora)}`).join('. ');
  return di(e, texto, { habla: `${texto} ${lista}.${ds.length > 5 ? ' Las demás están en la pantalla.' : ''}` });
}

// Completa lo que falta de la orden preguntando de a una cosa, y cuando está completa la hace.
function seguir(e, orden, ahora) {
  let d = orden.id ? buscarDeuda(e, orden.id) : null;
  if (!d && orden.persona) {
    const ds = deudasDe(e, orden.persona);
    if (ds.length > 1) return preguntar(e, 'cual', orden, `Tengo ${ds.length} deudas parecidas. ¿Cuál es?`, personas(ds));
    d = ds[0] ?? null;
  }
  if (!d && orden.accion !== 'anotar') {
    if (!e.deudas.length && !(orden.accion === 'fijar' && orden.persona)) {
      e.pend = null;
      return di(e, 'No tienes deudas anotadas.');
    }
    if (orden.persona && orden.accion === 'fijar') orden.accion = 'anotar';
    else if (orden.persona) return preguntar(e, 'persona', { ...orden, persona: null }, `No tengo anotado que ${quienEs(orden.persona)} te deba. ¿Quién es?`, personas(e.deudas));
    else if (e.deudas.length === 1) [d] = e.deudas;
    else return preguntar(e, 'persona', orden, { abonar: '¿Quién te pagó?', borrar: '¿La deuda de quién borro?', fijar: '¿La deuda de quién es?' }[orden.accion], personas(e.deudas));
  }
  if (!d && !orden.persona) return preguntar(e, 'persona', orden, '¿Quién te debe? Dime el nombre completo, por favor.');
  if (d) orden = { ...orden, id: d.id };

  switch (orden.accion) {
    case 'borrar': return preguntar(e, 'borrar', orden, `¿Borro la deuda ${deQuien(d.persona)}, de ${plata(d.monto)}?`, SI_NO);
    case 'abonar': return abonar(e, orden, d, ahora);
    case 'fijar': return orden.monto === null ? preguntar(e, 'monto', orden, `¿Cuánto te debe ${quien(d.persona)} en total?`) : poner(e, d, { monto: orden.monto, desde: orden.desde ?? d.desde }, ahora);
  }

  if (!d) {
    if (orden.monto === null) return preguntar(e, 'monto', orden, `¿Cuánto te debe ${quien(orden.persona)}?`);
    guardarPrevio(e);
    d = { id: e.sig++, persona: orden.persona, monto: orden.monto, desde: orden.desde ?? aFecha(ahora) };
    e.deudas.push(d);
    return hecho(e, d, `Listo, anoté que ${decirDeuda(d, ahora)}.`);
  }
  if (orden.monto === null) return verDeudas(e, d.persona, ahora);
  // Si ahora dio el nombre más completo, se queda con ese.
  const persona = nombresDe(orden.persona ?? '').length > nombresDe(d.persona).length ? orden.persona : d.persona;
  if (orden.suma) return poner(e, d, { persona, monto: d.monto + orden.monto, desde: orden.desde && orden.desde < d.desde ? orden.desde : d.desde }, ahora, `Le sumé ${plata(orden.monto)}. `);
  if (orden.fija || orden.monto === d.monto) return poner(e, d, { persona, monto: orden.monto, desde: orden.desde ?? d.desde }, ahora);
  return preguntar(e, 'sumar', orden, `${mayuscula(quienEs(d.persona))} ya te debía ${plata(d.monto)}. ¿Le sumo estos ${plata(orden.monto)}, o son ${plata(orden.monto)} en total?`, [
    { texto: `Sumar, quedan ${plata(d.monto + orden.monto)}`, dice: 'súmale' },
    { texto: `Son ${plata(orden.monto)} en total`, dice: 'en total' },
  ]);
}

function hecho(e, d, texto, { pago = 0, ...extra } = {}) {
  e.pend = null;
  e.entregado = null;
  e.ultimaDeuda = { id: d.id, pago };
  return di(e, texto, { resalta: [d.id], hecho: 'deuda', ...extra });
}

function poner(e, d, datos, ahora, antes = '') {
  guardarPrevio(e);
  Object.assign(d, datos);
  return hecho(e, d, `${antes || 'Listo, '}${antes ? mayuscula(decirDeuda(d, ahora)) : decirDeuda(d, ahora)}.`);
}

function abonar(e, orden, d, ahora) {
  if (orden.monto === null && !orden.todo) {
    return preguntar(e, 'abono', orden, `¿${mayuscula(quienEs(d.persona))} te pagó los ${plata(d.monto)} completos?`, [{ texto: 'Sí, todo', dice: 'todo' }, { texto: 'Solo una parte', dice: 'una parte' }]);
  }
  const pago = orden.todo && orden.monto === null ? d.monto : orden.monto;
  guardarPrevio(e);
  if (pago < d.monto) {
    d.monto -= pago;
    return hecho(e, d, `Listo, ${quienEs(d.persona)} pagó ${plata(pago)}. Le quedan ${plata(d.monto)} por pagar.`, { pago });
  }
  e.deudas = e.deudas.filter((x) => x !== d);
  e.pend = null;
  const sobra = pago - d.monto;
  return di(e, `Listo, ${quienEs(d.persona)} ya no te debe nada.${sobra ? ` Debía ${plata(d.monto)}, así que sobran ${plata(sobra)}.` : ''}`, { hecho: 'deuda-pagada' });
}

function quitar(e, d) {
  guardarPrevio(e);
  e.deudas = e.deudas.filter((x) => x !== d);
  e.pend = null;
  return di(e, `Listo, borré la deuda ${deQuien(d.persona)}.`, { hecho: 'deuda-borrada' });
}

// Respuesta a lo que se preguntó sobre una deuda.
export function responderDeuda(e, r, ahora) {
  const { falta, repetida } = e.pend;
  const orden = { ...e.pend.orden };
  const t = sinTildes(r.texto);
  const nada = () => {
    e.pend = null;
    return di(e, 'Ya, no cambié nada.');
  };
  if (r.cancela || r.noSabe) return nada();
  if (r.desde) orden.desde = r.desde;

  if (falta === 'borrar') {
    if (r.si || /\bborra/.test(t)) return quitar(e, buscarDeuda(e, orden.id));
    if (r.no) return nada();
  } else if (falta === 'sumar') {
    if (/\b(sum\w*|agreg\w*|mas|aparte|quedan)\b/.test(t)) return seguir(e, { ...orden, suma: true }, ahora);
    if (/\b(total|son|solo|solamente|cambia\w*)\b/.test(t)) return seguir(e, { ...orden, fija: true }, ahora);
    if (r.no) return nada();
  } else if (falta === 'abono') {
    if (r.precio !== null) return seguir(e, { ...orden, monto: r.precio }, ahora);
    if (r.si || r.porTodo || /\b(todo|complet\w*|entero)\b/.test(t)) return seguir(e, { ...orden, todo: true }, ahora);
    if (r.no || /\b(parte|poco|abono)\b/.test(t)) return preguntar(e, 'monto', orden, '¿Cuánto te pagó?');
  } else if (falta === 'monto') {
    if (r.precio !== null) return seguir(e, { ...orden, monto: r.precio }, ahora);
    if (r.no) return nada();
  } else {
    if (r.no && r.ps.length === 1) return nada();
    const persona = nombreCompleto(r.cliente, r.precio === null && !r.desde ? r.texto : '') ?? (r.precio === null ? respuestaLibre(r.texto, 'cliente') : null);
    if (persona && !(r.si && r.ps.length === 1)) return seguir(e, { ...orden, persona, monto: orden.monto ?? r.precio }, ahora);
  }
  if (repetida) return nada();
  const { pregunta } = e.pend;
  e.pend.repetida = true;
  return di(e, `No te entendí. ${pregunta.texto}`, { opciones: pregunta.opciones, resalta: pregunta.resalta });
}

// "No, son 15 mil", "es la vecina del frente", "desde el lunes", justo después de anotar una deuda.
// Si lo último fue un pago, lo que se corrige es el pago: cuánto fue o de quién.
export function corregirDeuda(e, { id, pago }, r, ahora) {
  const d = buscarDeuda(e, id);
  if (!d || r.prendas.length || r.arreglos.length) return null;
  const cambio = leerCambio(r.texto);
  if (cambio && ['cliente', 'precio', 'fecha'].includes(cambio.campo)) {
    if (cambio.viejo && !mismaPersona(cambio.viejo, d.persona)) return null;
    const valor = cambio.campo === 'cliente' ? respuestaLibre(cambio.nuevo, 'cliente') : cambio.campo === 'precio' ? r.precio : r.desde ?? fechaEn(cambio.nuevo, ahora);
    if (valor) return poner(e, d, { [{ cliente: 'persona', precio: 'monto', fecha: 'desde' }[cambio.campo]]: valor }, ahora);
  }
  const datos = {};
  if (r.cliente && !deudasDe(e, r.cliente).includes(d)) datos.persona = r.cliente;
  if (r.precio !== null) datos.monto = r.precio;
  if (r.desde) datos.desde = r.desde;
  const soloMonto = r.precio !== null && !r.cliente && r.ps.length <= 3;
  const corrige = r.no || soloMonto || /^(es|era|son|eran|perdon|digo|desde|me equivoque|te equivocaste)\b/.test(sinTildes(r.texto));
  if (corrige && pago && !r.deuda && (datos.persona || datos.monto)) {
    const antes = e.previo;
    d.monto += pago;
    const res = seguir(e, { accion: 'abonar', persona: datos.persona ?? d.persona, monto: datos.monto ?? pago, desde: null }, ahora);
    e.previo = antes;
    return res;
  }
  if (corrige && Object.keys(datos).length) return poner(e, d, datos, ahora);
  if (reclama(r.texto)) {
    e.ultimaDeuda = { id, pago };
    return di(e, 'Dime cómo va y lo cambio. Por ejemplo: son 15 mil, o es la señora Maggie.', { opciones: [{ texto: 'Escribirlo yo', editar: id }], resalta: [id] });
  }
  return null;
}

// ---------- Tocando la pantalla ----------

export const tocarDeuda = {
  // Sin `id` anota una nueva.
  guardar(estado, id, datos) {
    const e = structuredClone(estado);
    guardarPrevio(e);
    let d = buscarDeuda(e, id);
    if (!d) e.deudas.push(d = { id: e.sig++ });
    Object.assign(d, datos);
    return hecho(e, d, id ? 'Listo, guardé los cambios.' : `Listo, anoté la deuda ${deQuien(d.persona)}.`);
  },
  pagar(estado, id, monto, ahora = new Date()) {
    const e = structuredClone(estado);
    return abonar(e, { accion: 'abonar', monto, todo: monto === null }, buscarDeuda(e, id), ahora);
  },
  borrar(estado, id) {
    const e = structuredClone(estado);
    return quitar(e, buscarDeuda(e, id));
  },
};
