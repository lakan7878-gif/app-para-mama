// Pantalla: une el micrófono, el asistente y lo guardado en el teléfono.
import { procesar, tocar, estadoInicial, companeras } from './asistente.js';
import { pendientes, entregadas, sumar, cobrado, yaCobrada, delConjunto, ordenar } from './cuentas.js';
import { plata, contar, contarPrendas, decirFecha, decirLlegada, decirDesde, diaDeLlegada, diasHasta, deQuien } from './frases.js';
import { colorDe, aFecha } from './entender.js';
import { tocarDeuda, totalDeudas, ordenarDeudas } from './deudas.js';
import { foto } from './respuesta.js';
import { mayuscula } from './texto.js';
import * as voz from './voz.js';

const $ = (id) => document.getElementById(id);
const CLAVE = 'mis-costuras';

// ---------- Guardado en el teléfono ----------

function leer() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE));
    if (Array.isArray(d?.estado?.costuras)) return d;
  } catch { /* nada guardado todavía */ }
  return null;
}
const guardado = leer();
let estado = { ...estadoInicial(), ...guardado?.estado };
let respuesta = null;
let ajustes = { voz: true, ...guardado?.ajustes };
const VISTAS = ['pendientes', 'entregadas', 'deudas'];
let vista = 'pendientes';

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ estado, ajustes, respuesta: estado.pend ? respuesta : null }));
    return true;
  } catch {
    return false;
  }
}

// ---------- Dibujar ----------

function el(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos.filter((h) => h !== null));
  return e;
}

const SVG = 'http://www.w3.org/2000/svg';
// Cuadrado cortado con tijera zigzag.
const ZIGZAG = (() => {
  const [a, b, n] = [5, 47, 7];
  const p = (b - a) / n;
  const pts = [];
  const lado = (f) => { for (let i = 0; i < n; i++) pts.push(f(i * p, 0), f(i * p + p / 2, 3.4)); };
  lado((t, s) => [a + t, a - s]);
  lado((t, s) => [b + s, a + t]);
  lado((t, s) => [b - t, b + s]);
  lado((t, s) => [a - s, b - t]);
  return `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
})();
function retazo(prenda) {
  const color = colorDe(prenda);
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 52 52');
  svg.setAttribute('aria-hidden', 'true');
  const claro = color && parseInt(color.slice(1, 3), 16) + parseInt(color.slice(3, 5), 16) + parseInt(color.slice(5, 7), 16) > 560;
  svg.setAttribute('class', `retazo${color ? (claro ? ' claro' : '') : ' sin-color'}`);
  for (const [clase, d, relleno] of [['', ZIGZAG, color ?? '#e3e8f1'], ['hilos', 'M8 18L18 8M8 30L30 8M8 42L42 8M14 46L46 14M26 46L46 26M38 46L46 38', 'none']]) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', relleno);
    if (clase) path.setAttribute('class', clase);
    svg.append(path);
  }
  return svg;
}

function fila(c, ahora) {
  const datos = [el('span', { className: 'llego', textContent: `Llegó ${decirLlegada(c, ahora, { corta: true })}` })];
  if (c.entregada) datos.push(el('span', { className: 'para', textContent: `Entregada ${decirFecha(aFecha(new Date(c.entregada)), ahora)}` }));
  else if (c.para) {
    const n = diasHasta(c.para, ahora);
    datos.push(el('span', { className: `para${n <= 1 ? ' apura' : ''}`, textContent: n < 0 ? `Atrasada, era para ${decirFecha(c.para, ahora)}` : `Para ${decirFecha(c.para, ahora)}` }));
  }
  const boton = el('button', { type: 'button', className: `costura${respuesta?.resalta.includes(c.id) ? ' resalta' : ''}` },
    retazo(c.prenda),
    el('span', { className: 'prenda', textContent: mayuscula(c.prenda) }),
    c.junto ? null : el('span', { className: `precio${c.precio === null ? ' falta' : ''}`, textContent: c.precio === null ? 'Sin precio' : plata(c.precio) }),
    el('span', { className: 'arreglo', textContent: mayuscula(c.arreglo) }),
    el('span', { className: 'cliente', textContent: c.cliente }),
    ...datos);
  boton.addEventListener('click', () => abrirDetalle(c.id));
  return el('li', {}, boton);
}

// Las prendas que van en un solo precio se muestran cosidas juntas, con el precio una sola vez.
function filas(cs, ahora) {
  const salida = [];
  const vistos = new Set();
  for (const c of cs) {
    if (!c.junto) salida.push(fila(c, ahora));
    else if (!vistos.has(c.junto.id)) {
      vistos.add(c.junto.id);
      const aqui = cs.filter((x) => x.junto?.id === c.junto.id);
      const todas = delConjunto(estado, c);
      const seCuenta = !c.entregada || aqui.some((x) => yaCobrada(estado, x));
      const faltan = todas.length - aqui.length;
      const texto = !faltan ? `Las ${contarPrendas(todas)} juntas` : c.entregada && !seCuenta ? `Precio por ${contarPrendas(todas)}, se cuenta al entregar el resto` : `Por ${contarPrendas(todas)}, contando lo ya entregado`;
      salida.push(el('li', { className: 'juntas' },
        el('ul', {}, ...aqui.map((x) => fila(x, ahora))),
        el('p', { className: 'por-todo' }, el('span', { textContent: texto }), el('strong', { textContent: plata(c.junto.total) }))));
    }
  }
  return el('ul', { className: 'costuras' }, ...salida);
}

function filaDeuda(d, ahora) {
  const boton = el('button', { type: 'button', className: `deuda${respuesta?.resalta.includes(d.id) ? ' resalta' : ''}` },
    el('span', { className: 'persona', textContent: d.persona }),
    el('span', { className: 'precio', textContent: plata(d.monto) }),
    el('span', { className: 'llego', textContent: `Debe desde ${decirDesde(d.desde, ahora, { corta: true })}` }));
  boton.addEventListener('click', () => abrirDeuda(d.id));
  return el('li', {}, boton);
}
const contarDeudas = (n) => (n === 1 ? '1 deuda' : `${n} deudas`);
function anotarDeuda() {
  const b = el('button', { type: 'button', className: 'secundario agregar', textContent: 'Anotar una deuda' });
  b.addEventListener('click', () => abrirDeuda(null));
  return b;
}

const total = (monto, titulo) => el('div', { className: 'total' }, el('span', { textContent: titulo }), el('strong', { textContent: plata(monto) }));

function pintarLista() {
  const ahora = new Date();
  const cs = pendientes(estado);
  $('tab-pendientes').textContent = cs.length ? `Por hacer (${cs.length})` : 'Por hacer';
  $('tab-deudas').textContent = estado.deudas.length ? `Deudas (${estado.deudas.length})` : 'Deudas';
  for (const v of VISTAS) $(`tab-${v}`).setAttribute('aria-selected', String(v === vista));
  $('contenido').setAttribute('aria-labelledby', `tab-${vista}`);

  const partes = [];
  if (vista === 'pendientes') {
    if (cs.length) partes.push(total(sumar(cs), contar(cs.length)), filas(ordenar(cs), ahora));
    else partes.push(el('div', { className: 'vacio' },
      el('p', { textContent: 'No hay costuras por hacer.' }),
      el('p', {}, 'Toca el botón amarillo y di, por ejemplo: ', el('q', { textContent: 'Llegó la señora Claudia con un pantalón para hacerle la basta' }))));
  } else if (vista === 'deudas') {
    const ds = ordenarDeudas(estado.deudas);
    if (ds.length) partes.push(total(totalDeudas(estado), 'Te deben en total'), el('ul', { className: 'costuras' }, ...ds.map((d) => filaDeuda(d, ahora))), anotarDeuda());
    else partes.push(el('div', { className: 'vacio' },
      el('p', { textContent: 'Nadie te debe plata.' }),
      el('p', {}, 'Toca el botón amarillo y di, por ejemplo: ', el('q', { textContent: 'La señora Maggie, vecina del frente, me debe 20 mil pesos desde el lunes' }))), anotarDeuda());
  } else {
    const hechas = entregadas(estado).sort((a, b) => b.entregada.localeCompare(a.entregada));
    if (!hechas.length) partes.push(el('div', { className: 'vacio' }, el('p', { textContent: 'Aquí van quedando las costuras que entregas y lo que ganaste cada mes.' })));
    const meses = Map.groupBy ? Map.groupBy(hechas, (c) => mesDe(c)) : agrupar(hechas);
    for (const [mes, lista] of meses) partes.push(total(cobrado(estado, lista), `${mes}, ${contar(lista.length)}`), filas(lista, ahora));
  }
  $('contenido').replaceChildren(...partes);
}
const mesDe = (c) => {
  const d = new Date(c.entregada);
  return mayuscula(d.toLocaleDateString('es-CL', { month: 'long' })) + (d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`);
};
function agrupar(cs) {
  const m = new Map();
  for (const c of cs) m.set(mesDe(c), [...(m.get(mesDe(c)) ?? []), c]);
  return m;
}

function pintarFrase(texto, escuchado = null) {
  $('frase').textContent = texto;
  $('dicho').scrollTop = 0;
  $('frase').classList.toggle('larga', texto.length > 95);
  $('escuchado').hidden = !escuchado;
  $('escuchado').textContent = escuchado ? `Te escuché: “${escuchado}”` : '';
}

const INICIO = [
  { texto: 'Llegó una costura', dice: 'anota una costura' },
  { texto: 'Entregué una costura', dice: 'entregué una costura' },
  { texto: '¿Qué tengo pendiente?', dice: 'qué tengo pendiente' },
];
const INICIO_DEUDAS = [
  { texto: 'Alguien me debe', dice: 'anota una deuda' },
  { texto: 'Me pagaron', dice: 'me pagaron una deuda' },
  { texto: '¿Quién me debe?', dice: 'quién me debe plata' },
];
function pintarOpciones(opciones, porVoz = true) {
  const lista = [...opciones];
  let alInicio = false;
  // Al preguntar el precio la costura ya quedó anotada: ahí no hay nada que cancelar, pero sí se puede deshacer.
  if (estado.pend && estado.pend.tipo !== 'precio') lista.push({ texto: 'Cancelar', cancelar: true });
  else if (estado.previo && (estado.pend || (respuesta?.hecho && respuesta.hecho !== 'deshecho'))) lista.push({ texto: 'Deshacer', dice: 'deshacer' });
  else if (!lista.length) alInicio = Boolean(lista.push(...(vista === 'deudas' ? INICIO_DEUDAS : INICIO)));
  // Siempre a mano para arreglar lo que quedó mal: una se abre para escribir, con varias pregunta cuál.
  if (['anotada', 'precio', 'corregida', 'deuda'].includes(respuesta?.hecho) && (!estado.pend || estado.pend.tipo === 'precio') && respuesta.resalta.length) {
    const [id, ...mas] = respuesta.resalta;
    lista.push(mas.length ? { texto: 'Corregir', dice: 'corregir algo' } : { texto: 'Corregir', editar: id });
  }
  $('opciones').classList.toggle('en-fila', alInicio);
  $('opciones').classList.toggle('anchas', !alInicio && lista.some((o) => o.texto.length > 26));
  $('opciones').replaceChildren(...lista.map((o) => {
    const b = el('button', { type: 'button', textContent: o.texto });
    b.addEventListener('click', () => (o.hacer ? o.hacer() : o.editar ? abrirPorId(o.editar) : o.cancelar ? responder(tocar.soltarPregunta(estado), { seguir: false }) : atender(o.dice, { seguir: porVoz })));
    return b;
  }));
}

function saludo() {
  const ahora = new Date();
  const h = ahora.getHours();
  const hola = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  const cs = pendientes(estado).filter((c) => c.para);
  const atrasadas = cs.filter((c) => diasHasta(c.para, ahora) < 0).length;
  const hoy = cs.filter((c) => diasHasta(c.para, ahora) === 0).length;
  if (hoy) return `${hola}. Hoy tienes que entregar ${contar(hoy)}.`;
  if (atrasadas) return `${hola}. Tienes ${contar(atrasadas)} ${atrasadas === 1 ? 'atrasada' : 'atrasadas'}.`;
  return `${hola}. ¿Qué anotamos?`;
}

function modo(m) {
  document.body.dataset.modo = m;
  $('hablar-texto').textContent = {
    quieto: estado.pend ? 'Toca para responder' : 'Toca y habla',
    abriendo: 'Abriendo micrófono…',
    escuchando: 'Toca cuando termines',
    pensando: 'Un momento…',
    hablando: 'Toca para responder',
  }[m];
}

// ---------- Conversación ----------

let turno = 0; // Cada acción nueva deja sin efecto lo que estaba en curso.

async function responder(resultado, { escuchado = null, seguir = true } = {}) {
  const mio = ++turno;
  voz.dejarDeEscuchar();
  ({ estado, respuesta } = resultado);
  if (respuesta.vista) vista = respuesta.vista;
  else if (respuesta.resalta.length || (respuesta.hecho && respuesta.hecho !== 'entregada')) vista = 'pendientes';
  const bien = guardar();
  if (!bien) respuesta = { ...respuesta, texto: `${respuesta.texto} Pero no pude guardarlo: el teléfono no tiene espacio.` };
  pintarFrase(respuesta.texto, escuchado);
  pintarOpciones(respuesta.opciones, seguir);
  pintarLista();
  if (respuesta.resalta.length) document.querySelector('.resalta')?.scrollIntoView({ block: 'nearest' });
  else if (respuesta.vista) $('lista').scrollTop = 0;
  if (ajustes.voz) {
    modo('hablando');
    await voz.hablar(respuesta.habla);
    if (mio !== turno) return;
  }
  modo('quieto');
  if (respuesta.escuchar && seguir && voz.puedeOir) oir({ siguiendo: true });
}

const atender = (texto, op = {}) => responder(procesar(estado, texto), op);

const ERRORES = {
  'not-allowed': 'El teléfono no me deja usar el micrófono. Hay que darle permiso a Chrome.',
  'service-not-allowed': 'El teléfono no me deja usar el reconocimiento de voz de Google.',
  'language-not-supported': 'El reconocimiento de voz de este teléfono no tiene español.',
  'audio-capture': 'No pude abrir el micrófono. Puede que otra aplicación lo esté usando.',
  'no-arranca': 'El reconocimiento de voz de este teléfono no parte.',
  network: 'Sin internet no puedo entender la voz.',
  'no-speech': 'No alcancé a oír nada. Toca el botón, habla, y tócalo otra vez cuando termines.',
};
const DICTAR = { texto: 'Dictar con el teclado', hacer: dictarConTeclado };
const REVISAR = { texto: 'Revisar el micrófono', hacer: abrirRevision };
let sinOir = 0; // Veces seguidas que no se oyó nada.

async function oir({ siguiendo = false } = {}) {
  if (!voz.puedeOir) {
    pintarFrase('Este navegador no reconoce la voz. Abre la aplicación con Chrome, o dicta con el micrófono del teclado.');
    pintarOpciones([DICTAR]);
    return;
  }
  const mio = ++turno;
  voz.callar();
  mostrarEscribir(false);
  modo('abriendo');
  const pregunta = respuesta?.texto;
  if (!estado.pend) {
    respuesta = null; // Así no queda a mano el "Deshacer" de lo anterior mientras se habla de otra cosa.
    pintarFrase('Habla con calma. Cuando termines, toca el botón.');
    pintarOpciones([{ texto: 'Cancelar', hacer: () => { turno++; voz.dejarDeEscuchar(); alReposo(); } }]);
  } else if (!siguiendo) pintarOpciones(respuesta?.opciones ?? []);

  const { texto, error } = await voz.escuchar({
    alAbrir: () => mio === turno && document.body.dataset.modo === 'abriendo' && modo('escuchando'),
    alSonar: () => mio === turno && !estado.pend && $('frase').textContent.startsWith('Habla con calma') && pintarFrase('Te estoy oyendo…'),
    alOir: (t) => mio === turno && pintarFrase(t),
  });
  if (mio !== turno) return;
  if (texto) {
    sinOir = 0;
    return atender(texto, { escuchado: texto });
  }
  modo('quieto');
  const falla = error ?? 'no-speech';
  if (falla === 'no-speech') sinOir++;
  // Si hay una pregunta esperando, se dice qué pasó sin perder la pregunta.
  pintarFrase([ERRORES[falla] ?? `La voz falló (${falla}).`, estado.pend ? pregunta : null].filter(Boolean).join(' '));
  pintarOpciones([...(estado.pend ? respuesta?.opciones ?? [] : []), ...(falla !== 'no-speech' || sinOir > 1 ? [DICTAR, REVISAR] : [])]);
}

function alReposo() {
  modo('quieto');
  pintarFrase(estado.pend ? respuesta.texto : saludo());
  pintarOpciones(estado.pend ? respuesta.opciones : []);
}

$('hablar').addEventListener('click', () => {
  const m = document.body.dataset.modo;
  if (m === 'escuchando' || m === 'abriendo') {
    modo('pensando');
    voz.terminarDeEscuchar();
  } else if (m !== 'pensando') oir();
});

// El micrófono del teclado de Android es otro camino, y sirve aunque falle el de Chrome.
function dictarConTeclado() {
  mostrarEscribir(true);
  pintarFrase('Toca el micrófono del teclado, habla, y después toca Enviar.');
}

function mostrarEscribir(ver, enfocar = true) {
  $('escribir').hidden = !ver;
  $('abrir-escribir').setAttribute('aria-expanded', String(ver));
  if (ver && enfocar) $('texto').focus();
}
$('abrir-escribir').addEventListener('click', () => mostrarEscribir($('escribir').hidden));
$('escribir').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const texto = $('texto').value.trim();
  if (!texto) return;
  $('texto').value = '';
  atender(texto, { seguir: false });
});

// ---------- Pestañas ----------

for (const v of VISTAS) {
  $(`tab-${v}`).addEventListener('click', () => {
    vista = v;
    pintarLista();
    if ($('opciones').classList.contains('en-fila')) pintarOpciones([]);
    $('lista').scrollTop = 0;
  });
}

// ---------- Ver y cambiar una costura ----------

let abierta = null;
const soloNumero = (s) => {
  const n = s.replace(/\D/g, '').slice(0, 8);
  return n ? Number(n) : null;
};

// Mientras se escribe, el asistente se calla.
function silencio() {
  turno++;
  voz.dejarDeEscuchar();
  voz.callar();
  if (document.body.dataset.modo === 'hablando') modo('quieto');
  else if (document.body.dataset.modo !== 'quieto') alReposo();
}
const abrirPorId = (id) => (estado.deudas.some((d) => d.id === id) ? abrirDeuda(id) : abrirDetalle(id));

function abrirDetalle(id) {
  silencio();
  const c = estado.costuras.find((x) => x.id === id);
  const juntas = c.junto ? delConjunto(estado, c) : companeras(estado, c);
  abierta = id;
  $('detalle-titulo').textContent = `${mayuscula(c.prenda)} ${deQuien(c.cliente)}`;
  $('detalle-llego').textContent = c.entregada ? '' : `En tu taller desde ${decirLlegada(c, new Date())}`;
  $('d-precio').value = c.junto ? plata(c.junto.total).slice(1) : c.precio === null ? '' : plata(c.precio).slice(1);
  $('d-junto-fila').hidden = juntas.length < 2;
  $('d-junto').checked = Boolean(c.junto);
  $('d-junto-texto').textContent = `Es un solo precio por las ${contarPrendas(juntas)} juntas: ${juntas.map((x) => x.prenda).join(', ')}`;
  $('d-cliente').value = c.cliente;
  $('d-prenda').value = c.prenda;
  $('d-arreglo').value = c.arreglo;
  $('d-llego').value = diaDeLlegada(c);
  $('d-llego').max = aFecha(new Date());
  $('d-para').value = c.para ?? '';
  $('d-entregar').hidden = Boolean(c.entregada);
  $('d-devolver').hidden = !c.entregada;
  $('d-borrar').classList.remove('seguro');
  $('d-borrar').textContent = 'Borrar costura';
  $('detalle').showModal();
  $('detalle').scrollTop = 0;
  $('detalle-titulo').focus?.();
}
const cambios = () => ({
  precio: soloNumero($('d-precio').value),
  porTodo: !$('d-junto-fila').hidden && $('d-junto').checked,
  cliente: $('d-cliente').value.trim(),
  prenda: $('d-prenda').value.trim(),
  arreglo: $('d-arreglo').value.trim(),
  desde: $('d-llego').value || null,
  para: $('d-para').value || null,
});
for (const campo of ['d-precio', 'q-monto', 'q-pago']) {
  $(campo).addEventListener('input', () => {
    const n = soloNumero($(campo).value);
    $(campo).value = n === null ? '' : plata(n).slice(1);
  });
}
$('detalle-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  $('detalle').close();
  const eraEntregada = estado.costuras.find((c) => c.id === abierta).entregada;
  responder(tocar.editar(estado, abierta, cambios()), { seguir: false });
  if (eraEntregada) { vista = 'entregadas'; pintarLista(); }
});
$('d-entregar').addEventListener('click', () => {
  if (!$('detalle-form').reportValidity()) return;
  $('detalle').close();
  responder(tocar.entregar(estado, abierta, new Date(), cambios()));
});
$('d-devolver').addEventListener('click', () => {
  $('detalle').close();
  responder(tocar.devolver(estado, abierta));
});
// Borrar pide un segundo toque.
function borrarCon(boton, hacer) {
  boton.addEventListener('click', () => {
    if (boton.classList.contains('seguro')) return hacer();
    boton.classList.add('seguro');
    boton.textContent = '¿Segura? Toca otra vez para borrar';
  });
}
borrarCon($('d-borrar'), () => {
  $('detalle').close();
  responder(tocar.borrar(estado, abierta));
});

// ---------- Anotar, ver y cambiar una deuda ----------

function abrirDeuda(id) {
  silencio();
  const d = estado.deudas.find((x) => x.id === id);
  abierta = d ? id : null;
  $('deuda-titulo').textContent = d ? `Deuda ${deQuien(d.persona)}` : 'Anotar una deuda';
  $('deuda-desde').textContent = d ? `Debe desde ${decirDesde(d.desde, new Date())}` : '';
  $('q-persona').value = d?.persona ?? '';
  $('q-monto').value = d ? plata(d.monto).slice(1) : '';
  $('q-desde').value = d?.desde ?? aFecha(new Date());
  $('q-desde').max = aFecha(new Date());
  $('q-pago').value = '';
  $('q-pagos').hidden = !d;
  $('q-borrar').hidden = !d;
  $('q-borrar').classList.remove('seguro');
  $('q-borrar').textContent = 'Borrar deuda';
  $('q-guardar').textContent = d ? 'Guardar cambios' : 'Anotar deuda';
  $('q-guardar').className = d ? 'secundario' : 'principal';
  $('deuda').showModal();
  $('deuda').scrollTop = 0;
}
$('deuda-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const datos = { persona: mayuscula($('q-persona').value.trim().replace(/\s+/g, ' ')), monto: soloNumero($('q-monto').value), desde: $('q-desde').value };
  if (!datos.persona || !datos.monto) return $(datos.persona ? 'q-monto' : 'q-persona').focus();
  $('deuda').close();
  responder(tocarDeuda.guardar(estado, abierta, datos), { seguir: false });
});
$('q-todo').addEventListener('click', () => {
  $('deuda').close();
  responder(tocarDeuda.pagar(estado, abierta, null), { seguir: false });
});
$('q-descontar').addEventListener('click', () => {
  const pago = soloNumero($('q-pago').value);
  if (!pago) return $('q-pago').focus();
  $('deuda').close();
  responder(tocarDeuda.pagar(estado, abierta, pago), { seguir: false });
});
borrarCon($('q-borrar'), () => {
  $('deuda').close();
  responder(tocarDeuda.borrar(estado, abierta), { seguir: false });
});

for (const d of document.querySelectorAll('.hoja')) {
  d.querySelector('[data-cerrar]').addEventListener('click', () => d.close());
  d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
}

// ---------- Más ----------

$('abrir-mas').addEventListener('click', () => {
  $('con-voz').checked = ajustes.voz;
  $('aviso-respaldo').textContent = '';
  $('mas').showModal();
  $('mas').scrollTop = 0;
});
$('con-voz').addEventListener('change', (ev) => {
  ajustes = { ...ajustes, voz: ev.target.checked };
  if (!ajustes.voz) voz.callar();
  guardar();
});

// ---------- Revisar el micrófono ----------

let informe = '';
function abrirRevision() {
  turno++;
  voz.dejarDeEscuchar();
  voz.callar();
  alReposo();
  if ($('mas').open) $('mas').close();
  $('revision-texto').textContent = 'Voy a probar el micrófono en dos partes. Toca Empezar y habla cuando te lo pida.';
  $('revision-detalle').textContent = '';
  $('revision-empezar').hidden = false;
  $('revision-mandar').hidden = true;
  $('revision').showModal();
}
$('revisar').addEventListener('click', abrirRevision);
$('revision').addEventListener('close', () => voz.dejarDeEscuchar());

$('revision-empezar').addEventListener('click', async () => {
  const decir = (t) => { $('revision-texto').textContent = t; };
  $('revision-empezar').hidden = true;
  $('revision-mandar').hidden = true;
  $('revision-detalle').textContent = '';

  decir('Primera parte. Di en voz alta: uno, dos, tres, cuatro, cinco.');
  const sonido = navigator.mediaDevices ? await voz.medirSonido(4000) : { error: 'sin mediaDevices' };
  if (!$('revision').open) return;

  let oido = { texto: '', error: 'sin reconocimiento' };
  if (voz.puedeOir && !sonido.error) {
    decir('Segunda parte. Di en voz alta: buenos días, hoy llegó una costura.');
    const corte = setTimeout(voz.terminarDeEscuchar, 9000);
    oido = await voz.escuchar({ alOir: (t) => decir(`Entendí: ${t}`), silencio: 9000 });
    clearTimeout(corte);
    if (!$('revision').open) return;
  }

  decir(conclusion(sonido, oido));
  const permiso = await navigator.permissions?.query({ name: 'microphone' }).then((p) => p.state, () => '?');
  informe = [
    `Micrófono: ${sonido.error ?? `nivel ${sonido.nivel} de 100`}. Permiso: ${permiso ?? '?'}.`,
    `Voz: ${oido.texto ? `entendió “${oido.texto}”` : oido.error}.`,
    ...voz.verRegistro(),
    `Instalada: ${matchMedia('(display-mode: standalone)').matches ? 'sí' : 'no'}. Internet: ${navigator.onLine ? 'sí' : 'no'}.`,
    navigator.userAgent,
  ].join('\n');
  $('revision-detalle').textContent = informe;
  $('revision-empezar').hidden = false;
  $('revision-mandar').hidden = false;
});

function conclusion(sonido, oido) {
  if (oido.texto) return `Todo bien. Entendí: “${oido.texto}”.`;
  if (sonido.error === 'NotAllowedError') return 'El micrófono está bloqueado. En los ajustes del teléfono entra a Aplicaciones, Chrome, Permisos, Micrófono, y elige Permitir. Después cierra la aplicación y ábrela de nuevo.';
  if (sonido.error) return 'El teléfono no pudo abrir el micrófono. Cierra otras aplicaciones que lo usen, como una llamada o una grabadora, y prueba otra vez.';
  if (sonido.nivel < 2) return 'El micrófono abre, pero no entra sonido. Revisa que nada lo tape y que ninguna otra aplicación lo esté usando.';
  if (oido.error === 'network') return 'El micrófono funciona, pero no hubo conexión con el servicio de voz de Google. Revisa internet.';
  return 'El micrófono funciona, pero el reconocimiento de voz de Google no respondió. En Play Store actualiza las aplicaciones Google y Servicios de voz de Google, y en sus permisos activa el micrófono. Mientras tanto puedes dictar con el micrófono del teclado.';
}

$('revision-mandar').addEventListener('click', async () => {
  try {
    if (navigator.share) await navigator.share({ title: 'Revisión del micrófono', text: informe });
    else {
      await navigator.clipboard.writeText(informe);
      $('revision-texto').textContent = 'Resultado copiado.';
    }
  } catch { /* cerró el menú de compartir */ }
});

let instalador = null;
window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  instalador = ev;
  $('instalar').hidden = false;
});
$('instalar').addEventListener('click', async () => {
  await instalador?.prompt();
  instalador = null;
  $('instalar').hidden = true;
});

$('respaldar').addEventListener('click', async () => {
  const dia = new Date().toLocaleDateString('sv-SE');
  // Extensión .txt porque WhatsApp y otras aplicaciones no aceptan compartir .json.
  const archivo = new File([JSON.stringify({ app: CLAVE, fecha: dia, costuras: estado.costuras, deudas: estado.deudas, sig: estado.sig })], `costuras-${dia}.txt`, { type: 'text/plain' });
  try {
    if (navigator.canShare?.({ files: [archivo] })) await navigator.share({ files: [archivo], title: 'Respaldo de mis costuras' });
    else {
      const url = URL.createObjectURL(archivo);
      el('a', { href: url, download: archivo.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    $('aviso-respaldo').textContent = 'Respaldo listo.';
  } catch (e) {
    if (e.name !== 'AbortError') $('aviso-respaldo').textContent = 'No se pudo mandar el respaldo. Intenta otra vez.';
  }
});
$('recuperar').addEventListener('click', () => $('archivo').click());
$('archivo').addEventListener('change', async (ev) => {
  const [archivo] = ev.target.files;
  ev.target.value = '';
  if (!archivo) return;
  let costuras;
  let deudas;
  try {
    ({ costuras, deudas } = limpiarRespaldo(JSON.parse(await archivo.text())));
  } catch {
    $('aviso-respaldo').textContent = 'Ese archivo no es un respaldo de Mis costuras. Busca uno que se llame “costuras” con una fecha.';
    return;
  }
  const cuenta = (cs, ds) => `${contar(cs.length)}${ds.length ? ` y ${contarDeudas(ds.length)}` : ''}`;
  if ((estado.costuras.length || estado.deudas.length) && !confirm(`El respaldo tiene ${cuenta(costuras, deudas)}. Va a reemplazar lo que hay ahora: ${cuenta(estado.costuras, estado.deudas)}. ¿Seguir?`)) return;
  const previo = foto(estado);
  const listo = `Listo, recuperé ${cuenta(costuras, deudas)}.`;
  $('mas').close();
  responder({
    estado: { ...estadoInicial(), costuras, deudas, sig: Math.max(0, ...deudas.map((d) => d.id), ...costuras.flatMap((c) => [c.id, c.junto?.id ?? 0])) + 1, previo },
    respuesta: { texto: listo, habla: listo, opciones: [], escuchar: false, resalta: [], hecho: 'recuperado' },
  }, { seguir: false });
});
function limpiarRespaldo(d) {
  if (d?.app !== CLAVE || !Array.isArray(d.costuras)) throw new Error('no es un respaldo');
  const costuras = d.costuras.map((c, i) => {
    if (![c.cliente, c.prenda, c.arreglo, c.llego].every((x) => typeof x === 'string')) throw new Error('respaldo dañado');
    return {
      id: i + 1, cliente: c.cliente, prenda: c.prenda, arreglo: c.arreglo,
      precio: Number.isFinite(c.precio) ? c.precio : null,
      junto: Number.isInteger(c.junto?.id) && Number.isFinite(c.junto.total) ? { id: c.junto.id, total: c.junto.total } : null,
      para: /^\d{4}-\d\d-\d\d$/.test(c.para) ? c.para : null,
      llego: c.llego, entregada: typeof c.entregada === 'string' ? c.entregada : null,
    };
  });
  // Los respaldos de antes no traen deudas. Los números no se repiten con los de las costuras.
  const desde = Math.max(0, ...costuras.flatMap((c) => [c.id, c.junto?.id ?? 0]));
  const deudas = (d.deudas ?? []).map((x, i) => {
    if (typeof x.persona !== 'string' || !Number.isFinite(x.monto) || !/^\d{4}-\d\d-\d\d$/.test(x.desde)) throw new Error('respaldo dañado');
    return { id: desde + i + 1, persona: x.persona, monto: x.monto, desde: x.desde };
  });
  return { costuras, deudas };
}

// ---------- Partida ----------

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    turno++;
    voz.dejarDeEscuchar();
    voz.callar();
    if (document.body.dataset.modo !== 'quieto') alReposo();
  } else {
    // Por si la lista cambió en otra pestaña, o pasó la medianoche.
    const d = leer();
    if (d) estado = { ...estadoInicial(), ...d.estado };
    if (!estado.pend && !respuesta?.hecho) pintarFrase(saludo());
    pintarLista();
  }
});

if (estado.pend && guardado?.respuesta) {
  respuesta = guardado.respuesta;
  pintarFrase(respuesta.texto);
} else {
  estado.pend = null;
  pintarFrase(saludo());
}
pintarOpciones(respuesta?.opciones ?? []);
pintarLista();
modo('quieto');

navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
