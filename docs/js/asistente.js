// El asistente: recibe lo que se dijo, actualiza las costuras y decide qué contestar o preguntar.
// No toca la pantalla ni el micrófono, así se puede probar solo.
import { entender, respuestaLibre, rasgosArreglo, rasgosPrenda, mismaPersona, nombresDe, aFecha, cantidadDe, fechaEn, leerCambio, campoEn, reclama, nombreCompleto, preguntaLlegada, QUE_LLEGO } from './entender.js';
import { mayuscula, sinTildes } from './texto.js';
import { conversar } from './charla.js';
import { decir, foto, guardarPrevio, SI_NO } from './respuesta.js';
import { deDeudas, responderDeuda, corregirDeuda, totalDeudas } from './deudas.js';
import { pendientes, tienePrecio, delConjunto, sumar, cobrado, ganado, ordenar, revisarConjuntos, ponerTotal, ponerAparte } from './cuentas.js';
import {
  SIN_NOMBRE, plata, deQuien, quien, conArticulo, queda, quedaEntregada, contar, contarPrendas, unir,
  describir, describirSinCliente, decirFecha, diasHasta, diaDeLlegada, decirLlegada,
} from './frases.js';

// `ultimas`: ids de lo último que se anotó o cambió, para entender "no, era un pantalón".
// `tema`: si la conversación quedó en algo ("¿y tú, cómo estás?"). `vuelta`: para no repetir siempre la misma frase.
// `entregado`: { cliente, total } de la última entrega, y `ultimaDeuda` su id: para entender "quedó debiendo" o "no, son 15 mil".
export const estadoInicial = () => ({ costuras: [], deudas: [], sig: 1, pend: null, previo: null, ultimas: [], entregado: null, ultimaDeuda: null, tema: null, vuelta: 0 });

const a = (frase) => (frase.startsWith('el ') ? `al ${frase.slice(3)}` : `a ${frase}`);
const unaPersona = (cs) => cs.every((c) => c.cliente === cs[0].cliente);
const alMediodia = (fecha) => {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

// ---------- Cambios sobre las costuras ----------

const buscarId = (e, id) => e.costuras.find((c) => c.id === id);
const recientes = (e) => e.ultimas.map((id) => buscarId(e, id)).filter(Boolean);

function anotar(e, borrador, ahora) {
  guardarPrevio(e);
  const nuevas = borrador.piezas.map((p) => ({
    id: e.sig++,
    cliente: borrador.cliente,
    prenda: p.prenda,
    arreglo: p.arreglo,
    precio: p.precio ?? null,
    junto: null,
    para: borrador.fecha ?? null,
    llego: (borrador.desde ? alMediodia(borrador.desde) : ahora).toISOString(),
    entregada: null,
  }));
  e.costuras.push(...nuevas);
  e.entregado = null;
  e.ultimas = nuevas.map((c) => c.id);
  if (borrador.total) ponerTotal(e, nuevas, borrador.total);

  const cuando = (borrador.desde && borrador.desde !== aFecha(ahora) ? ` Llegó ${decirLlegada(nuevas[0], ahora)}.` : '') +
    (borrador.fecha ? ` Para ${decirFecha(borrador.fecha, ahora)}.` : '');
  const precio = (c) => (c.precio !== null ? `, ${plata(c.precio)}` : '');
  const detalle = nuevas.length === 1
    ? describir(nuevas[0]) + precio(nuevas[0])
    : `${contarPrendas(nuevas)} ${deQuien(borrador.cliente)}: ${nuevas.map((c) => describirSinCliente(c) + precio(c)).join('; ')}`;
  const porTodo = nuevas[0].junto ? ` Son ${plata(nuevas[0].junto.total)} por todo.` : '';
  const texto = `Listo, anoté ${detalle}.${porTodo}${cuando}`;
  const extra = { resalta: e.ultimas, hecho: 'anotada' };
  const sinPrecio = nuevas.filter((c) => !tienePrecio(c)).map((c) => c.id);
  e.pend = null;
  if (!sinPrecio.length) return decir(e, texto, extra);
  if (borrador.duda) return preguntarSiEsPorTodo(e, sinPrecio, borrador.duda, texto, extra);
  return preguntarPrecio(e, sinPrecio, { antes: texto, ...extra });
}

const SIN_PRECIO = { texto: 'Sin precio por ahora', dice: 'sin precio' };

// Con varias prendas de una persona pregunta de una vez, y acepta un precio por todo o el de cada una.
function preguntarPrecio(e, ids, { antes = '', varias = false, alEntregar = false, resalta = ids, hecho = null } = {}) {
  e.pend = { tipo: 'precio', ids, alEntregar };
  const cs = ids.map((id) => buscarId(e, id));
  const c = cs[0];
  let pregunta;
  if (cs.length > 1 && unaPersona(cs)) pregunta = `${alEntregar ? '¿Cuánto cobraste por todo?' : '¿Cuánto es por todo?'} También puedes decirme el precio de cada prenda.`;
  else if (varias || cs.length > 1) pregunta = alEntregar ? `¿Cuánto cobraste por ${conArticulo(c.prenda)}?` : `¿Qué precio le pones ${a(conArticulo(c.prenda))}?`;
  else pregunta = alEntregar ? '¿Cuánto cobraste?' : '¿Qué precio le pones?';
  return decir(e, [antes, pregunta].filter(Boolean).join(' '), { opciones: [alEntregar ? { texto: 'No anotar precio', dice: 'sin precio' } : SIN_PRECIO], resalta, hecho });
}

// "…un pantalón para basta y una blusa para achicar, 6 mil": ¿los 6 mil son de la blusa o de las dos?
function preguntarSiEsPorTodo(e, ids, valor, antes, extra) {
  e.pend = { tipo: 'precio', ids, alEntregar: false, duda: valor };
  const ultima = conArticulo(buscarId(e, ids.at(-1)).prenda);
  return decir(e, `${antes} ¿Los ${plata(valor)} son por todo, o solo por ${ultima}?`, {
    ...extra,
    opciones: [{ texto: 'Por todo', dice: 'por todo' }, { texto: `Solo por ${ultima}`, dice: `solo por ${ultima}` }, { texto: 'Cada prenda', dice: 'cada una' }],
  });
}

const QUEDO_DEBIENDO = { texto: 'Quedó debiendo', dice: 'quedó debiendo' };

function entregar(e, ids, ahora, precio = null, porTodo = false) {
  guardarPrevio(e);
  const cs = ids.map((id) => buscarId(e, id));
  if (precio !== null && cs.length === 1) {
    if (porTodo && cs[0].junto) ponerTotal(e, delConjunto(e, cs[0]), precio);
    else ponerAparte(e, cs[0], precio);
  } else if (precio !== null && unaPersona(cs)) ponerTotal(e, cs, precio);
  for (const c of cs) c.entregada = ahora.toISOString();
  e.entregado = unaPersona(cs) ? { cliente: cs[0].cliente, total: cobrado(e, cs), ids } : null;
  e.pend = null;
  e.ultimas = [];
  const texto = cs.length === 1
    ? `Listo, ${quedaEntregada(cs[0].prenda)} ${conArticulo(cs[0].prenda)} ${deQuien(cs[0].cliente)}.`
    : unaPersona(cs)
      ? `Listo, quedan entregadas ${contarPrendas(cs)} ${deQuien(cs[0].cliente)}: ${unir(cs.map((c) => c.prenda))}.`
      : `Listo, quedan entregadas ${contar(cs.length)}: ${unir(cs.map((c) => `${c.prenda} ${deQuien(c.cliente)}`))}.`;
  const sinPrecio = cs.filter((c) => !tienePrecio(c)).map((c) => c.id);
  if (sinPrecio.length) return preguntarPrecio(e, sinPrecio, { antes: texto, varias: cs.length > 1, alEntregar: true, resalta: [], hecho: 'entregada' });

  // Si el precio era por varias prendas y quedan algunas, se cobra cuando se vaya la última.
  const aMedias = cs.find((c) => c.junto && delConjunto(e, c).some((x) => !x.entregada));
  const faltan = aMedias ? delConjunto(e, aMedias).filter((x) => !x.entregada) : [];
  const total = cobrado(e, cs);
  return decir(e, [
    texto,
    total || !aMedias ? `Son ${plata(total)}.` : '',
    aMedias ? `Todavía te queda ${unir(faltan.map((x) => conArticulo(x.prenda)))}. Los ${plata(aMedias.junto.total)} son por todo, así que los cuento cuando entregues el resto.` : '',
  ].filter(Boolean).join(' '), { hecho: 'entregada', opciones: total && e.entregado ? [QUEDO_DEBIENDO] : [] });
}

const decirTotal = (cs, total) => `Listo, son ${plata(total)} por ${unir(cs.map((c) => conArticulo(c.prenda)))} ${deQuien(cs[0].cliente)}, todo junto.`;

function ponerPrecio(e, ids, valor) {
  guardarPrevio(e);
  e.pend = null;
  e.ultimas = ids;
  const cs = ids.map((id) => buscarId(e, id));
  if (cs.length > 1) {
    ponerTotal(e, cs, valor);
    return decir(e, decirTotal(cs, valor), { resalta: ids, hecho: 'precio' });
  }
  const [c] = cs;
  const otras = ponerAparte(e, c, valor);
  const resto = otras.length ? sumar(otras) : 0;
  const texto = `Listo, ${conArticulo(c.prenda)} ${deQuien(c.cliente)} ${queda(c.prenda)} en ${plata(valor)}.` +
    (otras.length ? ` ${mayuscula(unir(otras.map((x) => conArticulo(x.prenda))))} ${otras.length > 1 ? 'quedan' : queda(otras[0].prenda)} ${resto ? `en ${plata(resto)}` : 'sin precio'}.` : '');
  return decir(e, texto, { resalta: [c.id, ...otras.map((x) => x.id)], hecho: 'precio' });
}

function borrar(e, ids) {
  guardarPrevio(e);
  const c = buscarId(e, ids[0]);
  e.costuras = e.costuras.filter((x) => !ids.includes(x.id));
  revisarConjuntos(e);
  e.pend = null;
  e.ultimas = [];
  return decir(e, ids.length === 1 ? `Listo, borré ${conArticulo(c.prenda)} ${deQuien(c.cliente)}.` : `Listo, borré ${contar(ids.length)}.`, { hecho: 'borrada' });
}

// `dato`: el precio que se dijo, o { campo, valor } si se está corrigiendo algo.
function confirmar(e, accion, ids, pregunta, dato = null) {
  e.pend = { tipo: 'confirmar', accion, ids, dato };
  return decir(e, pregunta, { opciones: SI_NO, resalta: ids });
}

function hacer(e, accion, ids, ahora, dato, porTodo = false) {
  const cs = ids.map((id) => buscarId(e, id));
  if (accion === 'entregar') return entregar(e, ids, ahora, dato, porTodo);
  if (accion === 'precio') return dato !== null && dato !== undefined ? ponerPrecio(e, ids, dato) : preguntarPrecio(e, ids, { varias: true });
  if (accion === 'cambiar') return dato?.valor ? cambiarDato(e, cs, dato.campo, dato.valor, ahora) : preguntarCambio(e, ids, dato?.campo);
  return confirmar(e, 'borrar', ids, cs.length === 1 ? `¿Borro ${conArticulo(cs[0].prenda)} ${deQuien(cs[0].cliente)}?` : `¿Borro ${contar(cs.length)} ${deQuien(cs[0].cliente)}?`);
}

// ---------- Corregir lo anotado ----------

const PREGUNTA_CAMPO = {
  cliente: '¿Cómo le pongo? Dime el nombre completo.',
  prenda: '¿Qué prenda es?',
  arreglo: '¿Qué hay que hacerle?',
  precio: '¿Qué precio le pones?',
  fecha: '¿Para qué día es?',
};

function preguntarCambio(e, ids, campo = null, antes = '') {
  e.pend = { tipo: 'cambio', ids, campo };
  const c = buscarId(e, ids[0]);
  const deCual = ids.length === 1 ? `${mayuscula(conArticulo(c.prenda))} ${deQuien(c.cliente)}.` : `${mayuscula(quien(c.cliente))}.`;
  const escribir = { texto: 'Escribirlo yo', editar: ids[0] };
  if (campo) return decir(e, [antes || deCual, PREGUNTA_CAMPO[campo]].join(' '), { opciones: [escribir], resalta: ids });
  return decir(e, [antes, deCual, '¿Qué le cambio?'].filter(Boolean).join(' '), {
    opciones: [{ texto: 'De quién es', dice: 'el nombre' }, { texto: 'La prenda', dice: 'la prenda' }, { texto: 'El arreglo', dice: 'el arreglo' }, { texto: 'El precio', dice: 'el precio' }, escribir],
    resalta: ids,
  });
}

const conocidos = (e) => [...new Set([...e.costuras.map((c) => c.cliente), ...e.deudas.map((d) => d.persona)].flatMap(nombresDe))];

function leerValor(e, campo, texto, ahora) {
  if (!texto.trim()) return null;
  if (campo === 'fecha') return fechaEn(texto, ahora);
  const r = entender(texto, { hoy: ahora, conocidos: conocidos(e), pregunta: campo });
  if (campo === 'precio') return r.precio;
  if (campo === 'cliente') {
    return r.prendas.length ? r.cliente : nombreCompleto(r.cliente, texto);
  }
  return r.piezas[0]?.[campo] ?? respuestaLibre(texto, campo);
}

function cambiarDato(e, cs, campo, valor, ahora) {
  if (campo === 'precio') return ponerPrecio(e, cs.map((c) => c.id), valor);
  guardarPrevio(e);
  const antes = cs[0].cliente;
  const { ids: preguntaba, tipo } = e.pend ?? {};
  // El nombre y la fecha valen para todo lo que se anotó junto; la prenda y el arreglo, para una sola.
  const tocadas = campo === 'cliente' || campo === 'fecha' ? cs : cs.slice(0, 1);
  for (const c of tocadas) c[campo === 'fecha' ? 'para' : campo] = valor;
  e.ultimas = tocadas.map((c) => c.id);
  e.pend = null;
  const [c] = tocadas;
  const texto = campo === 'cliente' ? `Listo, ahora es ${deQuien(valor)}.`
    : campo === 'fecha' ? `Listo, ${conArticulo(c.prenda)} ${deQuien(c.cliente)} es para ${decirFecha(valor, ahora)}.`
      : `Corregido: ${describir(c)}.`;
  const extra = { resalta: e.ultimas, hecho: 'corregida' };
  // Si estaba preguntando el precio de lo mismo, sigue con eso.
  if (tipo === 'precio' && preguntaba.some((id) => e.ultimas.includes(id))) return preguntarPrecio(e, preguntaba, { antes: texto, ...extra });
  const otras = campo === 'cliente' ? pendientes(e).filter((x) => x.cliente === antes) : [];
  if (otras.length) return preguntarRenombrar(e, otras, antes, valor, texto, extra);
  return decir(e, texto, extra);
}

function preguntarRenombrar(e, otras, antes, valor, texto, extra) {
  e.pend = { tipo: 'confirmar', accion: 'cambiar', ids: otras.map((x) => x.id), dato: { campo: 'cliente', valor } };
  const cuales = unir(otras.slice(0, 3).map((x) => conArticulo(x.prenda)));
  return decir(e, `${texto} ¿Le cambio el nombre también a lo otro ${deQuien(antes)}: ${cuales}?`, { ...extra, opciones: SI_NO });
}

// ¿Nombra a alguien de la lista? "Amigo de don Claudio" dice más que "Amigo", así que ese es un nombre nuevo.
const yaEsta = (e, nombre) => pendientes(e).some((c) => mismaPersona(nombre, c.cliente) && nombresDe(nombre).length <= nombresDe(c.cliente).length);

// "cambia el nombre de amigo a amigo de don Claudio", "ponle otro precio", "el nombre está malo"
function pedirCambio(e, { campo, viejo, nuevo, dudoso }, ahora) {
  const cs = pendientes(e);
  const dicho = dudoso && campo === 'cliente' ? leerValor(e, 'cliente', nuevo, ahora) : null;
  if (dicho && yaEsta(e, dicho)) {
    // "cámbiale el nombre al amigo": dice a quién, falta el nombre nuevo. Si agrega algo ("a amigo de don Claudio"), es el nuevo.
    viejo = nuevo;
    nuevo = '';
  }
  const dato = { campo, valor: leerValor(e, campo, nuevo, ahora) };
  const r = entender(viejo, { hoy: ahora, conocidos: conocidos(e) });
  if (!r.cliente && !r.piezas.length && campo === 'cliente') r.cliente = respuestaLibre(viejo, 'cliente');
  if (!r.cliente && !r.piezas.length) {
    const ids = (recientes(e).length ? recientes(e) : cs.length === 1 ? cs : []).map((c) => c.id);
    if (ids.length === 1 || (ids.length && campo !== 'prenda' && campo !== 'arreglo')) return hacer(e, 'cambiar', ids, ahora, dato);
    if (ids.length) return preguntarCual(e, 'cambiar', ids, dato);
  }
  // Si hay varias de esa persona, el nombre se cambia en todas las que se anotaron juntas.
  if (campo === 'cliente' && r.cliente && !r.piezas.length) {
    const suyas = cs.filter((c) => mismaPersona(r.cliente, c.cliente));
    if (suyas.length && unaPersona(suyas) && suyas.every((c) => c.llego === suyas[0].llego)) return hacer(e, 'cambiar', suyas.map((c) => c.id), ahora, dato);
  }
  return sobreCostura(e, 'cambiar', r, ahora, dato);
}

function responderCambio(e, r, ahora) {
  const { ids, campo, repetida } = e.pend;
  const cs = ids.map((id) => buscarId(e, id));
  const soloNo = r.no && r.ps.length === 1;
  if (r.cancela || soloNo || (r.noSabe && !r.cliente)) {
    e.pend = null;
    return decir(e, 'Ya, no cambié nada.');
  }
  if (campo !== 'fecha' && (r.tipo === 'entrega' || r.tipo === 'borrar' || r.tipo === 'consulta' || (r.tipo === 'llegada' && r.cliente && r.prendas.length))) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  if (campo) {
    const valor = leerValor(e, campo, r.texto, ahora);
    if (valor !== null) return hacer(e, 'cambiar', ids, ahora, { campo, valor });
  } else {
    const nombrado = campoEn(r.texto);
    if (nombrado && !r.precio) return ids.length > 1 && /prenda|arreglo/.test(nombrado) ? preguntarCual(e, 'cambiar', ids, { campo: nombrado, valor: null }) : preguntarCambio(e, ids, nombrado);
    e.pend = null;
    if (r.precio !== null) return ponerPrecio(e, ids, r.precio);
    guardarPrevio(e);
    const tocadas = corregir(e, r, cs);
    if (tocadas) return decir(e, `Corregido: ${tocadas.map(describir).join('; ')}.`, { resalta: tocadas.map((c) => c.id), hecho: 'corregida' });
  }
  if (repetida) {
    e.pend = null;
    return decir(e, 'No te entendí, así que no cambié nada. También puedes tocar la costura en la lista y escribirlo.', { resalta: ids });
  }
  const res = preguntarCambio(e, ids, campo, 'No te entendí.');
  e.pend.repetida = true;
  return res;
}

// "No, es un pantalón azul", "es amigo de don Claudio": pone lo que se dijo en vez de lo anotado.
function corregir(e, r, cs) {
  // "No es una falda, es un vestido": vale lo último.
  const niega = / no (es|era|son|eran) /.test(` ${r.ps.map((p) => p.n).join(' ')} `);
  const x = niega ? r.piezas.at(-1) : r.piezas[0];
  if (!cs.length || (!r.cliente && !x?.prenda && !x?.arreglo && !r.fecha && !r.desde)) return null;
  for (const c of cs) {
    if (r.cliente) c.cliente = r.cliente;
    if (r.fecha) c.para = r.fecha;
    if (r.desde) c.llego = alMediodia(r.desde).toISOString();
  }
  if (!x?.prenda && !x?.arreglo) return cs;
  const c = (x.prenda && cs.find((k) => rasgosPrenda(k.prenda).base === rasgosPrenda(x.prenda).base)) || cs.at(-1);
  if (x.prenda) c.prenda = x.prenda;
  if (x.arreglo) c.arreglo = x.arreglo;
  return r.cliente || r.fecha || r.desde ? cs : [c];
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

function clientasDe(cs, max = 4) {
  return [...new Set(cs.map((c) => c.cliente))].slice(0, max).map((c) => ({ texto: c, dice: c }));
}

function sobreCostura(e, accion, r, ahora, dato = r.precio) {
  const cs = pendientes(e);
  if (!cs.length) {
    e.pend = null;
    return decir(e, 'No tienes costuras pendientes en la lista.');
  }
  const sinPistas = !r.cliente && !r.piezas.length;
  if (sinPistas) {
    if (cs.length === 1) {
      if (accion === 'entregar') return confirmar(e, accion, [cs[0].id], `¿Entregaste ${conArticulo(cs[0].prenda)} ${deQuien(cs[0].cliente)}?`, dato);
      return hacer(e, accion, [cs[0].id], ahora, dato);
    }
    e.pend = { tipo: 'quien', accion, dato };
    return decir(e, accion === 'entregar' ? '¿De quién era la costura que entregaste?' : '¿De quién es la costura?', { opciones: clientasDe(cs) });
  }

  const { grupo, falla, todasClaras } = buscar(cs, r);
  if (falla === 'cliente') {
    // "Vino el marido de la señora Rosa a buscar el pantalón": la costura es de la señora Rosa.
    const duena = accion === 'entregar' && r.cliente.match(/ (?:del?) (?:(?:la|el|los|las|mi|su) )?(.+)$/)?.[1];
    const suya = duena ? buscar(cs, { ...r, cliente: mayuscula(duena) }).grupo : [];
    if (suya.length === 1) return confirmar(e, accion, [suya[0].id], `No tengo nada ${deQuien(r.cliente)}. ¿Entregaste ${conArticulo(suya[0].prenda)} ${deQuien(suya[0].cliente)}?`, dato);
    if (suya.length) return preguntarCual(e, accion, suya.map((c) => c.id), dato);
    e.pend = { tipo: 'quien', accion, dato };
    return decir(e, `No tengo costuras pendientes ${deQuien(r.cliente)}. ¿De quién ${accion === 'entregar' ? 'era' : 'es'}?`, { opciones: clientasDe(cs) });
  }
  if (!grupo.length) {
    e.pend = { tipo: 'quien', accion, dato };
    return decir(e, `No encontré esa costura en la lista. ¿De quién ${accion === 'entregar' ? 'era' : 'es'}?`, { opciones: clientasDe(cs) });
  }
  const ids = grupo.map((c) => c.id);
  if (grupo.length === 1) {
    if (falla === 'detalle') return confirmar(e, accion, ids, `${mayuscula(deQuien(grupo[0].cliente))} solo tengo ${conArticulo(grupo[0].prenda)}, ${grupo[0].arreglo}. ¿Es esa?`, dato);
    return hacer(e, accion, ids, ahora, dato, r.porTodo);
  }
  const mismoPrecio = accion === 'precio' && grupo[0].junto && grupo.every((c) => c.junto?.id === grupo[0].junto.id);
  if (r.todas || r.porTodo || todasClaras || mismoPrecio) return hacer(e, accion, ids, ahora, r.cadaUno && accion === 'precio' ? null : dato, r.porTodo);
  return preguntarCual(e, accion, ids, dato);
}

function preguntarCual(e, accion, ids, dato, antes = '') {
  const cs = ids.map((id) => buscarId(e, id));
  const esUna = unaPersona(cs);
  e.pend = { tipo: 'elegir', accion, ids, dato };
  const nombrar = esUna ? describirSinCliente : describir;
  const inicio = esUna ? `${mayuscula(quien(cs[0].cliente))} tiene ${cs.length}` : `Encontré ${cs.length}`;
  const detalle = cs.slice(0, 5).map((c, i) => `${i + 1}, ${nombrar(c)}`).join('. ');
  const pregunta = accion === 'entregar' ? '¿Cuál entregaste?' : accion === 'precio' ? '¿A cuál le pongo el precio?' : accion === 'cambiar' ? '¿Cuál quieres cambiar?' : '¿Cuál borro?';
  const opciones = cs.slice(0, 5).map((c, i) => ({ texto: mayuscula(nombrar(c)), dice: `la ${i + 1}` }));
  if (accion === 'entregar' || accion === 'borrar' || dato?.campo === 'cliente') opciones.push({ texto: 'Todas', dice: 'todas' });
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
    const son = p.prenda && rasgosPrenda(p.prenda).plural ? 'son' : 'es';
    texto = `¿De quién ${son} ${algo}? ¿Me podrías decir el nombre, por favor?`;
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
  const borrador = { cliente: r.cliente, piezas: r.piezas.length ? r.piezas : [{ ...piezaVacia(), precio: r.precio }], fecha: r.fecha, desde: r.desde, total: r.total, duda: r.duda };
  return seguirAnotando(e, borrador, ahora, antes);
}

// Se habló de una deuda a la mitad de una costura: después se sigue con la costura.
function seguirCostura(e, borrador, res) {
  if (!borrador) return res;
  if (!e.pend) return preguntarFaltante(e, borrador, res.respuesta.texto);
  if (e.pend.tipo === 'deuda') e.pend.luego = borrador;
  return res;
}

function responderFaltante(e, r, ahora) {
  const { campo, i, borrador } = e.pend;
  if (r.deuda?.segura) {
    const pend = e.pend;
    const cliente = r.cliente ?? (r.deuda.accion === 'ver' ? null : borrador.cliente);
    const res = deDeudas(e, { ...r, cliente }, ahora);
    if (res) return seguirCostura(e, borrador, res);
    e.pend = pend;
  }
  const p = borrador.piezas[i];
  if (campo === 'cliente' && r.cliente && !r.piezas.length && r.precio === null && !r.fecha && !r.desde) r.cliente = nombreCompleto(r.cliente, r.texto);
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
  if (r.desde) borrador.desde = r.desde;
  if (r.total) borrador.total = r.total;
  if (r.duda) borrador.duda = r.duda;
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
  if (r.precio !== null && !r.piezas.length) {
    if (borrador.piezas.length > 1) borrador.total = r.precio;
    else p.precio = r.precio;
  }

  const falta = campo === 'cliente' ? !borrador.cliente : borrador.piezas[i] === p && !p[campo];
  if (falta) {
    if (r.noSabe) {
      if (campo === 'cliente') borrador.cliente = SIN_NOMBRE;
      else p[campo] = campo === 'prenda' ? 'prenda' : 'por definir';
    } else {
      const trajoOtraCosa = campo === 'arreglo'
        ? r.precio !== null || r.vaga && !r.prendas.length && r.ps.length < 3 || (r.prendas.length && rasgosPrenda(r.prendas[0].texto).base === rasgosPrenda(p.prenda).base)
        : r.piezas.length || r.precio !== null || (campo === 'prenda' && r.vaga);
      const libre = trajoOtraCosa || (r.si && r.ps.length === 1) ? null : respuestaLibre(r.texto, campo);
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

function responderPrecio(e, r, ahora) {
  const { ids, alEntregar, duda } = e.pend;
  const cs = ids.map((id) => buscarId(e, id));
  const c = cs[0];
  if (duda && r.precio === null && (r.porTodo || r.si || r.cadaUno || r.prendas.length === 1)) {
    r = { ...r, precio: duda, precios: [{ valor: duda }], porTodo: !r.cadaUno && !r.prendas.length };
  }
  // Un precio que viene con otra costura es para esa otra, no para la que se estaba preguntando.
  const deOtra = r.cliente && !r.no && !mismaPersona(r.cliente, c.cliente) && (r.precio !== null || r.tipo !== 'datos');
  if (esOrdenNueva(r) || deOtra) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  // Deshacer el precio no debe borrar la costura.
  const antes = foto(e);
  const listo = (texto) => {
    e.pend = null;
    if (!alEntregar) e.previo = antes;
    else if (e.entregado) e.entregado.total = cobrado(e, e.entregado.ids.map((id) => buscarId(e, id)).filter(Boolean));
    return decir(e, texto, { resalta: alEntregar ? [] : ids, hecho: 'precio', opciones: alEntregar && e.entregado?.total ? [QUEDO_DEBIENDO] : [] });
  };

  if (r.precio !== null && r.cadaUno) {
    for (const x of cs) x.precio = r.precio * cantidadDe(x.prenda);
    return listo(`Listo, a ${plata(r.precio)} cada una, son ${plata(sumar(cs))} en total.`);
  }

  // Precios por separado: "los pantalones 10 mil y el polerón 5 mil", o "la blusa 3 mil" y después la otra.
  const puestos = [];
  const conPrecio = r.piezas.filter((p) => p.prenda && p.precio !== null);
  const nombradas = r.prendas.map((p) => cs.find((x) => calza(x, { prenda: p.texto }))).filter(Boolean);
  if (conPrecio.length > 1) {
    for (const p of conPrecio) {
      const x = cs.find((k) => !puestos.includes(k) && calza(k, { prenda: p.prenda }));
      if (x) puestos.push(Object.assign(x, { precio: p.precio }));
    }
  } else if (!r.prendas.length && cs.length > 1 && r.precios.length === cs.length) {
    cs.forEach((x, i) => puestos.push(Object.assign(x, { precio: r.precios[i].valor })));
  } else if (r.precio !== null && r.prendas.length && !r.no) {
    if (!nombradas.length) return sobreCostura(e, 'precio', r, ahora);
    if (nombradas.length === 1 && cs.length > 1) puestos.push(Object.assign(nombradas[0], { precio: r.precio }));
  }
  if (puestos.length) {
    const texto = `${alEntregar ? 'Anotado' : 'Listo'}, ${unir(puestos.map((x) => `${conArticulo(x.prenda)} ${alEntregar ? 'en' : `${queda(x.prenda)} en`} ${plata(x.precio)}`))}.`;
    const resto = cs.filter((x) => !puestos.includes(x)).map((x) => x.id);
    return resto.length ? preguntarPrecio(e, resto, { antes: texto, varias: true, alEntregar }) : listo(texto);
  }

  const gratis = /\bgratis\b/.test(r.texto.toLowerCase());
  if (r.precio !== null || gratis) {
    const valor = r.precio ?? 0;
    if (cs.length > 1 && unaPersona(cs)) {
      ponerTotal(e, cs, valor);
      return listo(alEntregar ? `Anotado, ${plata(valor)} por todo.` : `Listo, son ${plata(valor)} por todo.`);
    }
    c.precio = valor;
    const texto = alEntregar ? `Anotado, ${plata(valor)}.` : `Listo, ${conArticulo(c.prenda)} ${queda(c.prenda)} en ${plata(valor)}.`;
    return cs.length > 1 ? preguntarPrecio(e, ids.slice(1), { antes: texto, varias: true, alEntregar }) : listo(texto);
  }
  // "No, es un pantalón azul": está corrigiendo lo recién anotado.
  const corregidas = !alEntregar && corregir(e, r, cs);
  if (corregidas) return preguntarPrecio(e, ids, { antes: `Corregido: ${corregidas.map(describir).join('; ')}.`, hecho: 'corregida' });

  const despues = r.no || r.cancela || r.noSabe || /\b(sin precio|despues|mas tarde|mas rato|todavia|aun no|nada|luego|ninguno)\b/.test(sinTildes(r.texto));
  if (despues || e.pend.repetida) {
    e.pend = null;
    const quedan = cs.length > 1 ? 'quedan' : 'queda';
    return decir(e, alEntregar ? `Ya, ${quedan} sin precio.` : `Ya, ${quedan} sin precio. Se lo puedes poner cuando quieras.`, { resalta: alEntregar ? [] : ids });
  }
  const res = duda
    ? preguntarSiEsPorTodo(e, ids, duda, 'No te entendí.', { resalta: ids })
    : preguntarPrecio(e, ids, { antes: 'No te entendí el precio.', alEntregar });
  e.pend.repetida = true;
  return res;
}

const ORDINALES = [/\b(primer[oa]?|un[oa]|1)\b/, /\b(segund[oa]|dos|2)\b/, /\b(tercer[oa]?|tres|3)\b/, /\b(cuart[oa]|cuatro|4)\b/, /\b(quint[oa]|cinco|5)\b/];

function responderCual(e, r, ahora) {
  const { ids, accion } = e.pend;
  const dato = e.pend.dato ?? (accion === 'cambiar' ? null : r.precio);
  const t = sinTildes(r.texto);
  const cuantas = ['', '', 'dos', 'tres', 'cuatro', 'cinco'][ids.length];
  if (cambioDeTema(r, accion)) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  if (r.todas || (cuantas && new RegExp(`\\b(las|los) (${cuantas}|${ids.length})\\b`).test(t))) return hacer(e, accion, ids, ahora, dato);
  if (r.cancela || r.no || /\bninguna?\b/.test(t)) {
    e.pend = null;
    return decir(e, 'Ya, no cambié nada.');
  }
  const cs = ids.map((id) => buscarId(e, id));
  if (r.piezas.length || r.cliente) {
    const { grupo, falla } = buscar(cs, r);
    if (!falla && grupo.length === 1) return hacer(e, accion, [grupo[0].id], ahora, dato);
    if (!falla && grupo.length < cs.length) return preguntarCual(e, accion, grupo.map((c) => c.id), dato);
    if (falla && r.cliente) return sobreCostura(e, accion, r, ahora, dato);
  } else {
    if (/\bultim[oa]\b/.test(t)) return hacer(e, accion, [ids.at(-1)], ahora, dato);
    const elegidas = ids.filter((_, i) => ORDINALES[i]?.test(t));
    if (elegidas.length) return hacer(e, accion, elegidas, ahora, dato);
    // También sirve nombrar solo el color: "la gris".
    const porColor = cs.filter((c) => r.ps.some((p) => p.n.length > 3 && sinTildes(c.prenda).split(' ').some((w) => w === p.n || w.replace(/[ao]s?$/, '') === p.n.replace(/[ao]s?$/, ''))));
    if (porColor.length === 1) return hacer(e, accion, [porColor[0].id], ahora, dato);
  }
  return preguntarCual(e, accion, ids, dato, 'No te entendí cuál.');
}

function responderQuien(e, r, ahora) {
  const { accion, dato } = e.pend;
  if (r.cancela || (r.no && !r.cliente && !r.piezas.length)) {
    e.pend = null;
    return decir(e, 'Ya, no cambié nada.');
  }
  if (cambioDeTema(r, accion)) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  if (!r.cliente && !r.piezas.length) r.cliente = respuestaLibre(r.texto, 'cliente');
  return sobreCostura(e, accion, r, ahora, accion === 'cambiar' ? dato : r.precio ?? dato);
}

function responderConfirmacion(e, r, ahora) {
  const { accion, ids, dato } = e.pend;
  if (cambioDeTema(r, accion)) {
    e.pend = null;
    return nuevaOrden(e, r, ahora);
  }
  // "No, la de la señora Rosa": sigue con lo mismo, pero sobre otra costura.
  const nombraOtra = (r.cliente || r.piezas.length) && !buscar(ids.map((id) => buscarId(e, id)), r).grupo.length;
  if (nombraOtra || (r.no && (r.cliente || r.piezas.length))) return sobreCostura(e, accion, r, ahora, accion === 'cambiar' ? dato : r.precio ?? dato);
  if (r.si || (r.tipo === 'entrega' && accion === 'entregar') || (r.tipo === 'borrar' && accion === 'borrar')) {
    if (accion === 'borrar') return borrar(e, ids);
    return hacer(e, accion, ids, ahora, dato ?? r.precio);
  }
  if (!r.no && !r.cancela) return decir(e, '¿Sí o no?', { opciones: SI_NO, resalta: ids });
  e.pend = null;
  return decir(e, accion === 'cambiar' ? 'Ya, lo dejo como está.' : 'Ya, no cambié nada.');
}

// ---------- Consultas ----------

function leerLista(cs, ahora, conCliente = true) {
  const primeras = cs.slice(0, 5).map((c) => {
    const base = conCliente ? describir(c) : describirSinCliente(c);
    // El precio por varias se dice una sola vez, después de la última.
    const juntas = c.junto ? cs.filter((x) => x.junto?.id === c.junto.id) : [];
    const precio = !juntas.length ? (c.precio === null ? ', sin precio' : `, ${plata(c.precio)}`) : juntas.at(-1) === c ? `, ${plata(c.junto.total)} por todo` : '';
    return `${base}${precio}${c.para ? `, para ${decirFecha(c.para, ahora)}` : ''}`;
  });
  const mas = cs.length > 5 ? ` Y ${cs.length - 5} más que puedes ver en la pantalla.` : '';
  return `${primeras.join('. ')}.${mas}`;
}

// "¿Desde cuándo tengo lo de la señora Claudia?", "¿qué llegó ayer?", "¿cuál es la más antigua?"
function consultarLlegada(e, r, t, ahora) {
  const cs = [...pendientes(e)].sort((x, y) => x.llego.localeCompare(y.llego));
  const llego = (c) => `${conArticulo(c.prenda)} ${deQuien(c.cliente)} llegó ${decirLlegada(c, ahora)}`;
  if (QUE_LLEGO.test(` ${r.ps.map((p) => p.n).join(' ')} `)) {
    const hoy = aFecha(ahora);
    const semana = / semana/.test(t);
    const dia = r.desde ?? hoy;
    const desde = semana ? aFecha(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7))) : dia;
    const suyas = e.costuras.filter((c) => diaDeLlegada(c) >= desde && diaDeLlegada(c) <= (semana ? hoy : dia));
    const cuando = semana ? 'Esta semana' : mayuscula(decirFecha(dia, ahora));
    if (!suyas.length) return decir(e, `${cuando} no anotaste costuras.`);
    const texto = `${cuando} ${suyas.length === 1 ? 'llegó' : 'llegaron'} ${contar(suyas.length)}.`;
    return decir(e, `${texto} ${mayuscula(unir(suyas.slice(0, 4).map((c) => `${c.prenda} ${deQuien(c.cliente)}`)))}${suyas.length > 4 ? ' y más' : ''}.`, { resalta: suyas.map((c) => c.id) });
  }
  if (!cs.length) return decir(e, 'No tienes costuras pendientes. ¡Todo al día!');
  let elegidas = cs;
  if (r.cliente || r.piezas.length) {
    const { grupo, falla } = buscar(cs, r);
    if (!grupo.length) return decir(e, r.cliente && falla === 'cliente' ? `No tengo costuras pendientes ${deQuien(r.cliente)}.` : 'No encontré esa costura en la lista.');
    elegidas = grupo;
  } else if (recientes(e).some((c) => !c.entregada) && !/ (mas|todas|costuras|cosas) /.test(` ${t} `)) elegidas = recientes(e);
  else return decir(e, `La que tienes hace más tiempo: ${llego(cs[0])}.`, { resalta: [cs[0].id] });
  if (elegidas.length > 1 && unaPersona(elegidas) && elegidas.every((c) => diaDeLlegada(c) === diaDeLlegada(elegidas[0]))) {
    return decir(e, `Lo ${deQuien(elegidas[0].cliente)} llegó ${decirLlegada(elegidas[0], ahora)}: ${unir(elegidas.map((c) => c.prenda))}.`, { resalta: elegidas.map((c) => c.id) });
  }
  return decir(e, `${elegidas.slice(0, 4).map((c) => mayuscula(llego(c))).join('. ')}.`, { resalta: elegidas.map((c) => c.id) });
}

function consultar(e, r, ahora) {
  e.pend = null;
  const t = sinTildes(r.texto);
  const cs = ordenar(pendientes(e));
  if (preguntaLlegada(r.ps)) return consultarLlegada(e, r, t, ahora);

  if (/\b(gane|ganado|ganando|gano|junte|juntado|hice|cobre|cobrado|vendi|entregue|entregado|entregadas|entregados)\b/.test(t)) {
    const periodo = /\bhoy\b/.test(t) ? 'hoy' : /\bsemana\b/.test(t) ? 'semana' : /\bano\b/.test(t) ? 'año' : 'mes';
    const hechas = ganado(e, ahora, periodo);
    const cuando = { hoy: 'Hoy', semana: 'Esta semana', mes: 'Este mes', año: 'Este año' }[periodo];
    if (!hechas.length) return decir(e, `${cuando} todavía no has entregado costuras.`);
    const aMedias = sumar(hechas.filter((c) => c.junto && delConjunto(e, c).some((x) => !x.entregada)));
    return decir(e, `${cuando} has entregado ${contar(hechas.length)} y has ganado ${plata(cobrado(e, hechas))}.` +
      (aMedias ? ` No conté ${plata(aMedias)} de un encargo que todavía no entregas completo.` : '') +
      (e.deudas.length ? ` Y en deudas todavía te deben ${plata(totalDeudas(e))}.` : ''));
  }

  if (!cs.length) return decir(e, 'No tienes costuras pendientes. ¡Todo al día!');

  if (r.cliente) {
    const suyas = cs.filter((c) => mismaPersona(r.cliente, c.cliente));
    if (!suyas.length) return decir(e, r.deuda ? `${mayuscula(quien(r.cliente))} no te debe nada, y no tiene costuras pendientes.` : `No tengo costuras pendientes ${deQuien(r.cliente)}.`);
    const sinPrecio = suyas.filter((c) => !tienePrecio(c)).length;
    const texto = `${mayuscula(quien(suyas[0].cliente))} tiene ${contar(suyas.length)}${sumar(suyas) ? `, son ${plata(sumar(suyas))}` : ''}.`;
    const mismoDia = suyas.every((c) => diaDeLlegada(c) === diaDeLlegada(suyas[0]));
    const desde = mismoDia ? ` ${suyas.length === 1 ? 'Llegó' : 'Llegaron'} ${decirLlegada(suyas[0], ahora)}.` : '';
    return decir(e, texto + (sinPrecio && sumar(suyas) ? ` Falta el precio de ${sinPrecio}.` : '') + desde, { habla: `${texto} ${leerLista(suyas, ahora, false)}${desde}`, resalta: suyas.map((c) => c.id) });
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
  const sinPrecio = cs.filter((c) => !tienePrecio(c)).length;
  const texto = `Tienes ${contar(cs.length)} por hacer${total ? `, son ${plata(total)}` : ''}.` +
    (sinPrecio && total ? ` ${sinPrecio === 1 ? 'Hay 1 sin precio' : `Hay ${sinPrecio} sin precio`}.` : '');
  const soloPlata = /\bcuant[oa]\b/.test(t) && !/\bcuantas\b/.test(t);
  return decir(e, texto, { habla: soloPlata ? texto : `${texto} ${leerLista(cs, ahora)}` });
}

function ayuda(e) {
  return decir(e, 'Cuéntame qué costura llegó, cuál entregaste, o pregúntame qué tienes pendiente y desde cuándo. Si algo quedó mal, dime por ejemplo: cambia el nombre, o cambia el precio.');
}

function deshacer(e) {
  if (!e.previo) return decir(e, 'No hay nada que deshacer.');
  const deDeuda = !Array.isArray(e.previo) && JSON.stringify(e.previo.costuras) === JSON.stringify(e.costuras);
  // Antes solo se guardaban las costuras.
  Object.assign(e, Array.isArray(e.previo) ? { costuras: e.previo } : e.previo);
  e.previo = null;
  e.pend = null;
  e.ultimas = [];
  e.entregado = null;
  return decir(e, 'Listo, lo dejé como estaba antes.', { hecho: 'deshecho', vista: deDeuda ? 'deudas' : 'pendientes' });
}

// ---------- Orden nueva ----------

function nuevaOrden(e, r, ahora) {
  const hayDatos = r.cliente || r.piezas.length;
  // "No, llegó hace tres días", "la falda de la señora Ana llegó el lunes": corrige la fecha de una que ya está.
  if (r.desde && !r.arreglos.length && r.precio === null && (r.tipo === 'llegada' || r.tipo === 'datos')) {
    const nombrada = hayDatos && r.prendas[0]?.pos <= 1 ? buscar(pendientes(e), r) : { grupo: [] };
    const cuales = hayDatos ? (nombrada.falla ? [] : nombrada.grupo) : recientes(e);
    if (cuales.length && (cuales.length === 1 || !hayDatos)) {
      guardarPrevio(e);
      for (const c of cuales) c.llego = alMediodia(r.desde).toISOString();
      return decir(e, `Corregido: ${unir(cuales.map((c) => conArticulo(c.prenda)))} ${deQuien(cuales[0].cliente)} llegó ${decirLlegada(cuales[0], ahora)}.`, { resalta: cuales.map((c) => c.id), hecho: 'corregida' });
    }
  }
  switch (r.tipo) {
    case 'nada': return decir(e, 'No te escuché. Toca el botón y háblame de nuevo.');
    case 'deshacer': return deshacer(e);
    case 'ayuda': return ayuda(e);
    case 'consulta': return consultar(e, r, ahora);
    case 'borrar': return sobreCostura(e, 'borrar', r, ahora);
    case 'entrega': return sobreCostura(e, 'entregar', r, ahora);
    case 'llegada': return empezarAnotacion(e, r, ahora);
  }

  // "No, era un pantalón", "es amigo de don Claudio", justo después de anotar.
  const completa = r.cliente && r.piezas[0]?.prenda && r.piezas[0]?.arreglo;
  const cs = recientes(e);
  if (r.precio !== null && r.porTodo && !r.prendas.length) {
    const juntas = deLasQueHabla(e, r);
    if (juntas) return ponerPrecio(e, juntas.map((c) => c.id), r.precio);
  }
  if (cs.length && (hayDatos || r.desde) && !completa && (r.no || /^(corrige|corregir|era|es|son|perdon|quise|digo|me equivoque)\b/.test(sinTildes(r.texto)))) {
    const antes = foto(e);
    const tocadas = corregir(e, r, cs);
    if (tocadas) {
      if (r.precio !== null) tocadas.length > 1 ? ponerTotal(e, tocadas, r.precio) : ponerAparte(e, tocadas[0], r.precio);
      e.previo = antes;
      const precio = tocadas.length === 1 && tocadas[0].precio !== null ? `, ${plata(tocadas[0].precio)}` : '';
      const llego = r.desde ? ` Llegó ${decirLlegada(tocadas[0], ahora)}.` : '';
      return decir(e, `Corregido: ${tocadas.map(describir).join('; ')}${precio}.${llego}`, { resalta: tocadas.map((c) => c.id), hecho: 'corregida' });
    }
  }

  if (r.tipo === 'precio') {
    const { grupo, falla } = buscar(pendientes(e), r);
    if (completa && (falla || !grupo.length)) return empezarAnotacion(e, r, ahora);
    if (!hayDatos && cs.length && r.precio !== null) return cs.length === 1 || unaPersona(cs) ? ponerPrecio(e, cs.map((c) => c.id), r.precio) : preguntarCual(e, 'precio', e.ultimas, r.precio);
    return sobreCostura(e, 'precio', r, ahora);
  }

  if (r.cliente && !r.piezas.length && r.precio === null) {
    if (pendientes(e).some((c) => mismaPersona(r.cliente, c.cliente))) return consultar(e, r, ahora);
  }
  // "El polerón son 5 mil": habla de uno que ya está en la lista.
  const unaNueva = /^un[oa]?s?$/.test(r.ps[r.prendas[0]?.pos - 1]?.n);
  if (r.precio !== null && r.prendas.length && !r.cliente && !r.arreglos.length && !unaNueva && buscar(pendientes(e), r).grupo.length) return sobreCostura(e, 'precio', r, ahora);
  if (hayDatos) return empezarAnotacion(e, r, ahora);
  if (r.precio !== null && cs.length && unaPersona(cs) && (r.no || cs.every((c) => !tienePrecio(c)))) return ponerPrecio(e, cs.map((c) => c.id), r.precio);
  if (r.cancela || r.no) return decir(e, 'Ya, no hay problema.');
  if (r.si) return decir(e, 'Ya. Dime no más qué anotamos.');
  return decir(e, [
    'No te entendí bien. Puedes decirme, por ejemplo: llegó la señora Claudia con un pantalón para hacerle la basta.',
    'Eso no lo entendí. Lo mío son las costuras: cuéntame qué llegó, qué entregaste, o pregúntame qué tienes pendiente.',
    'Perdona, no te seguí. ¿Me lo dices de otra forma?',
  ][e.vuelta % 3]);
}

// "Son 15 mil las tres cosas": busca de qué prendas habla, partiendo por lo último que se anotó.
function deLasQueHabla(e, r) {
  const cs = pendientes(e);
  const suyas = (nombre) => cs.filter((c) => mismaPersona(nombre, c.cliente));
  const ultimas = recientes(e).filter((c) => !c.entregada);
  const candidatas = r.cliente ? [suyas(r.cliente)] : [ultimas, ultimas.length ? suyas(ultimas[0].cliente) : [], cs];
  const sirven = candidatas.filter((g) => g.length > 1 && unaPersona(g));
  const calzan = (g) => r.cuantas === g.length || r.cuantas === g.reduce((t, c) => t + cantidadDe(c.prenda), 0);
  return (r.cuantas ? sirven.find(calzan) : null) ?? sirven[0] ?? null;
}

// ---------- Puerta de entrada ----------

export function procesar(estado, texto, ahora = new Date()) {
  const e = structuredClone({ ...estadoInicial(), ...estado });
  const { tema } = e;
  e.tema = null;
  e.vuelta++;
  const { pend } = e;
  const pregunta = !pend ? null
    : pend.tipo === 'falta' || pend.tipo === 'cambio' ? pend.campo
      : pend.tipo === 'deuda' ? { persona: 'cliente', cual: 'cliente', monto: 'precio', abono: 'precio' }[pend.falta] ?? 'deuda'
        : pend.tipo;
  const r = entender(texto, { hoy: ahora, conocidos: conocidos(e), pregunta });
  if (r.tipo === 'nada') return decir(e, 'No te escuché. Toca el botón y háblame de nuevo.');
  if (e.pend && r.tipo === 'deshacer' && e.pend.tipo !== 'falta') return deshacer(e);

  const charla = conversacion(e, r, ahora, tema);
  if (charla) return charla;

  const res = conDeudaAparte(e, r, ahora) ?? atenderOrden(e, r, ahora);
  // "Hola, llegó la señora Claudia…": también se saluda.
  if (/^(hola|buenos dias|buenas tardes|buenas noches|buenas)\b/.test(sinTildes(r.texto).trim())) {
    res.respuesta.texto = `¡Hola! ${res.respuesta.texto}`;
    res.respuesta.habla = `¡Hola! ${res.respuesta.habla}`;
  }
  return res;
}

// "Entregué la falda de la señora Ana y quedó debiendo 3 mil": son dos cosas en una frase.
function conDeudaAparte(e, r, ahora) {
  if (r.deuda?.accion !== 'anotar' || !['entrega', 'llegada'].includes(r.tipo)) return null;
  const partes = r.texto.match(/^(.+?)[\s,.;]+((?:y |pero )?(?:todavía |ya |aún )?(?:me |no )?(?:qued[oó]|dej[oó]|sigue|debe|me pag[oó]|ha pagado|me ha pagado)(?: me)?(?: debiendo)?(?=[\s,.]|$).*)$/iu);
  if (!partes) return null;
  const uno = entender(partes[1], { hoy: ahora, conocidos: conocidos(e) });
  const dos = entender(partes[2], { hoy: ahora, conocidos: conocidos(e) });
  if (!dos.deuda || !['entrega', 'llegada'].includes(uno.tipo) || !(uno.cliente || uno.prendas.length)) return null;
  const antes = foto(e);
  const primera = atenderOrden(e, uno, ahora);
  const pend = e.pend;
  const cliente = e.entregado?.cliente ?? (uno.tipo === 'llegada' ? uno.cliente : null);
  if (!cliente || (pend && dos.precio === null)) return primera;
  e.pend = null;
  const segunda = deDeudas(e, { ...dos, cliente: dos.cliente ?? cliente, tipo: 'datos', deuda: { ...dos.deuda, segura: true, suma: true } }, ahora);
  if (!segunda) return Object.assign(e, { pend }) && primera;
  // Si la costura dejó una pregunta (el precio), se sigue con esa.
  e.pend = pend ?? e.pend;
  e.previo = antes;
  const deuda = segunda.respuesta.texto;
  const textos = pend ? [deuda, primera.respuesta.texto.replace(/^Listo, anoté/, 'También anoté')] : [primera.respuesta.texto, deuda.replace(/^Listo, anoté/, 'Y anoté')];
  return decir(e, textos.join(' '), pend ? { ...primera.respuesta, habla: undefined } : { ...segunda.respuesta, habla: undefined });
}

function atenderOrden(e, r, ahora) {
  if (/\b(le|les) debo\b/.test(sinTildes(r.texto)) && r.precio !== null && !r.prendas.length) {
    return decir(e, 'Yo anoto lo que te deben a ti. Lo que debes tú todavía no lo sé llevar.');
  }
  const ultima = e.ultimaDeuda;
  e.ultimaDeuda = null;
  if (e.pend?.tipo === 'deuda') {
    const otra = r.deuda?.segura && r.cliente && (r.precio !== null || r.deuda.accion !== 'anotar');
    if (!otra && !(esOrdenNueva(r) && (r.prendas.length || r.tipo !== 'llegada') && r.tipo !== 'borrar')) {
      const { luego } = e.pend;
      return seguirCostura(e, luego, responderDeuda(e, r, ahora));
    }
    e.pend = null;
  }
  if (e.pend?.tipo !== 'falta') {
    const corregida = ultima && !e.pend && corregirDeuda(e, ultima, r, ahora);
    if (corregida) return corregida;
    const deuda = r.arreglos.length && r.tipo === 'llegada' ? null : deDeudas(e, r, ahora);
    if (deuda) return deuda;
  }
  const conDatos = r.prendas.length || r.arreglos.length || r.cliente;
  if (r.tipo !== 'llegada' && r.tipo !== 'consulta' && r.tipo !== 'deshacer') {
    const cambio = leerCambio(r.texto);
    const anotando = e.pend?.tipo === 'falta' ? e.pend.borrador : null;
    if (cambio && anotando) {
      const valor = leerValor(e, cambio.campo, cambio.nuevo, ahora);
      if (cambio.campo === 'cliente') {
        anotando.cliente = valor;
        return seguirAnotando(e, anotando, ahora);
      }
    } else if (cambio && e.pend?.tipo !== 'cambio' && (pendientes(e).length || recientes(e).length)) return pedirCambio(e, cambio, ahora);
    // "Te equivocaste", "eso quedó mal", "corrige lo de la señora Ana"
    if (!anotando && e.pend?.tipo !== 'cambio' && reclama(r.texto) && !r.prendas.length && !r.arreglos.length && r.precio === null) {
      const cs = recientes(e);
      const campo = campoEn(r.texto);
      // "Te equivocaste, es Juanita": ya dice cómo va.
      if (r.cliente && cs.length && !yaEsta(e, r.cliente)) return cambiarDato(e, cs, 'cliente', r.cliente, ahora);
      if (!r.cliente && cs.length) return preguntarCambio(e, cs.map((c) => c.id), campo, campo ? '' : 'Lo arreglamos.');
      return sobreCostura(e, 'cambiar', r, ahora, campo && { campo, valor: null });
    }
    // "Ponle amigo de don Claudio"
    if (!anotando && r.cliente && !r.piezas.length && r.precio === null && recientes(e).length && /^(ponle|ponlo|ponla|pon|cambialo|cambiala|cambiale) /.test(sinTildes(r.texto))) {
      return cambiarDato(e, recientes(e), 'cliente', r.cliente, ahora);
    }
    if (!anotando && conDatos && /^(quiero |me puedes |puedes |necesito )?(corrige|corregir|edita|editar|modifica|modificar|cambia|cambiar) (la costura|lo) (de|del)\b/.test(sinTildes(r.texto))) {
      return sobreCostura(e, 'cambiar', r, ahora, null);
    }
  }
  switch (e.pend?.tipo) {
    case 'falta': return responderFaltante(e, r, ahora);
    case 'precio': return responderPrecio(e, r, ahora);
    case 'elegir': return responderCual(e, r, ahora);
    case 'quien': return responderQuien(e, r, ahora);
    case 'confirmar': return responderConfirmacion(e, r, ahora);
    case 'cambio': return responderCambio(e, r, ahora);
    default: return nuevaOrden(e, r, ahora);
  }
}

// Saludos y conversación. Si había una pregunta esperando, contesta y la vuelve a hacer.
function conversacion(e, r, ahora, tema) {
  const deCosturas = ['llegada', 'entrega', 'borrar', 'deshacer', 'precio', 'ayuda'].includes(r.tipo) || r.prendas.some((p) => !p.desconocida) || r.cliente || r.precio !== null || r.deuda || reclama(r.texto);
  const contesta = e.pend && (r.si || r.no || r.noSabe || r.cancela || r.ps.length > 6);
  if (deCosturas || contesta) return null;
  const vencen = pendientes(e).filter((c) => c.para && c.para <= aFecha(ahora)).length;
  let charla = conversar(r.texto, { ahora, vuelta: e.vuelta, tema, ocupado: Boolean(e.pend), saludoExtra: vencen && !e.pend ? ` Hoy tienes que entregar ${contar(vencen)}.` : '' });
  if ((r.tipo === 'consulta' || r.arreglos.length) && !charla?.clara) charla = null;
  // Preguntas que no son de costuras: lo dice, en vez de anotarlas como nombre o prenda.
  if (!charla && r.tipo === 'datos' && !r.arreglos.length && /^(oye,? )?[¿¡]?(qué|cómo|dónde|por qué|cuál|quién|sabes|puedes|me puedes)(?= )/iu.test(r.texto.trim())) {
    charla = { texto: ['Eso no lo sé, perdona. Lo mío son las costuras.', 'Ahí no te puedo ayudar, yo solo sé de tus costuras.'][e.vuelta % 2], tema: null };
  }
  if (!charla) return null;
  e.tema = charla.tema;
  if (!e.pend) return decir(e, charla.texto);
  const { pregunta } = e.pend;
  return decir(e, [charla.texto, pregunta && `Volviendo a la ${e.pend.tipo === 'deuda' ? 'deuda' : 'costura'}: ${pregunta.texto}`].filter(Boolean).join(' '), pregunta ? { opciones: pregunta.opciones, resalta: pregunta.resalta, vista: pregunta.vista } : {});
}

// Lo mismo, pero tocando la pantalla en vez de hablar.
// Aplica lo editado a mano. `porTodo`: si el precio escrito es uno solo por varias prendas.
function aplicar(e, c, { precio, porTodo, desde, ...datos }) {
  const grupo = c.junto ? delConjunto(e, c) : companeras(e, c);
  Object.assign(c, datos);
  if (desde && desde !== diaDeLlegada(c)) c.llego = alMediodia(desde).toISOString();
  if (precio !== undefined) {
    if (porTodo && grupo.length > 1) {
      if (precio === null) for (const x of grupo) Object.assign(x, { precio: null, junto: null });
      else ponerTotal(e, grupo, precio);
    } else if (c.junto) ponerAparte(e, c, precio);
    else c.precio = precio;
  }
}

// Las prendas de la misma persona que podrían ir en un solo precio con esta.
export const companeras = (e, c) => e.costuras.filter((x) => x.id === c.id || (x.cliente === c.cliente && !x.junto && Boolean(x.entregada) === Boolean(c.entregada) && diaDeLlegada(x) === diaDeLlegada(c)));

export const tocar = {
  // `cambios`: lo que se haya editado en la misma pantalla antes de entregar.
  entregar(estado, id, ahora = new Date(), cambios = {}) {
    const e = structuredClone(estado);
    const antes = foto(e);
    aplicar(e, buscarId(e, id), cambios);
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
    const c = buscarId(e, id);
    const antes = c.cliente;
    aplicar(e, c, cambios);
    if (e.pend?.ids?.includes(id)) e.pend = null;
    e.ultimas = [id];
    const extra = { resalta: [id], hecho: 'editada' };
    const otras = !e.pend && c.cliente !== antes ? pendientes(e).filter((x) => x.cliente === antes) : [];
    if (otras.length) return preguntarRenombrar(e, otras, antes, c.cliente, 'Listo, guardé los cambios.', extra);
    return decir(e, 'Listo, guardé los cambios.', extra);
  },
  soltarPregunta(estado) {
    const e = structuredClone(estado);
    const { tipo: habia, luego } = e.pend ?? {};
    e.pend = null;
    if (luego) return preguntarFaltante(e, luego, 'Ya, no anoté la deuda.');
    return decir(e, habia === 'falta' ? 'Ya, no anoté nada.' : 'Ya, no cambié nada.');
  },
};
