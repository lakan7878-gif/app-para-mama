import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoInicial, procesar, pendientes, entregadas, tocar } from '../docs/js/asistente.js';

const hoy = new Date(2026, 11, 29, 10);
function charla(...frases) {
  let e = estadoInicial();
  let r;
  for (const f of frases) ({ estado: e, respuesta: r } = procesar(e, f, hoy));
  return { e, r, lista: pendientes(e).map((c) => `${c.cliente}|${c.prenda}|${c.arreglo}|${c.precio ?? ''}`) };
}

test('anota la costura, pregunta el precio y la entrega la saca de la lista', () => {
  const uno = charla('llegó señora Claudia con una costura que hay que arreglarle el cierre, hacer el cierre, y de un polerón gris');
  assert.deepEqual(uno.lista, ['Señora Claudia|polerón gris|arreglar el cierre|']);
  assert.match(uno.r.texto, /precio/);
  assert.ok(uno.r.escuchar);
  const { e, r, lista } = charla('llegó señora Claudia con una costura que hay que arreglarle el cierre, hacer el cierre, y de un polerón gris', 'cinco mil', 'entrega de la señora Claudia de arreglo de cierre entregado');
  assert.deepEqual(lista, []);
  assert.equal(entregadas(e)[0].precio, 5000);
  assert.match(r.texto, /\$5\.000/);
});

test('si falta el arreglo, lo pregunta', () => {
  const { r, lista } = charla('señora Juanita trajo un polerón verde');
  assert.deepEqual(lista, []);
  assert.match(r.texto, /¿Me podrías mencionar qué hay que arreglarle, por favor\?/);
  assert.deepEqual(charla('señora Juanita trajo un polerón verde', 'el cierre', 'no').lista, ['Señora Juanita|polerón verde|arreglar el cierre|']);
});

test('si falta la prenda, la pregunta', () => {
  const { r } = charla('la señora Juanita trajo un arreglo de tiro de cintura');
  assert.match(r.texto, /¿Me podrías mencionar qué prenda es, por favor\?/);
  assert.deepEqual(charla('la señora Juanita trajo un arreglo de tiro de cintura', 'es un pantalón café', '7 mil').lista, ['Señora Juanita|pantalón café|arreglo de tiro de cintura|7000']);
});

test('se puede anotar paso a paso', () => {
  assert.deepEqual(charla('anota una costura', 'es de la señora Rosa', 'un cubrepiano', 'que quede más corto', 'ocho mil').lista, ['Señora Rosa|cubrepiano|que quede más corto|8000']);
});

test('responder "no sé" no deja la pregunta pegada', () => {
  assert.deepEqual(charla('anota una costura', 'no sé', 'una blusa', 'no sé', 'después').lista, ['Sin nombre|blusa|por definir|']);
});

test('una respuesta que no viene al caso no se guarda como dato', () => {
  const { r, lista } = charla('señora Juanita trajo un polerón verde', 'cinco mil');
  assert.deepEqual(lista, []);
  assert.match(r.texto, /qué hay que arreglarle/);
  assert.deepEqual(charla('señora Juanita trajo un polerón verde', 'cinco mil', 'cambiarle el cierre').lista, ['Señora Juanita|polerón verde|cambiar el cierre|5000']);
});

test('con varias costuras de la misma persona, pregunta cuál', () => {
  const base = ['llegó la señora Marta con un pantalón negro para basta 4000', 'llegó la señora Marta con un pantalón azul para achicar 5000', 'entregué el pantalón de la señora Marta'];
  const { r, lista } = charla(...base);
  assert.equal(lista.length, 2);
  assert.match(r.texto, /¿Cuál entregaste\?/);
  for (const [dicho, queda] of [['el azul', 'negro'], ['la primera', 'azul'], ['la 2', 'negro'], ['el de la basta', 'azul']]) {
    const res = charla(...base, dicho);
    assert.equal(res.lista.length, 1, dicho);
    assert.match(res.lista[0], new RegExp(queda), dicho);
  }
  assert.equal(charla(...base, 'las dos').lista.length, 0);
  assert.equal(charla(...base, 'todas').lista.length, 0);
  assert.equal(charla(...base, 'ninguna').lista.length, 2);
});

test('no entrega a ciegas si la prenda no calza', () => {
  const base = ['llegó don Pedro con una chaqueta negra para cambiar el forro 20 mil', 'entregué el pantalón de don Pedro'];
  assert.match(charla(...base).r.texto, /solo tengo la chaqueta negra/);
  assert.equal(charla(...base).lista.length, 1);
  assert.equal(charla(...base, 'no').lista.length, 1);
  assert.equal(charla(...base, 'sí').lista.length, 0);
});

test('no entrega costuras de otra persona', () => {
  const { r, lista } = charla('llegó la señora Ana con una falda para basta 3 mil', 'entregué lo de la señora Carla');
  assert.equal(lista.length, 1);
  assert.match(r.texto, /No tengo costuras pendientes de la señora Carla/);
});

test('borrar pide confirmación y se puede deshacer', () => {
  const base = ['llegó la señora Ana con una falda para basta 3 mil', 'borra la costura de la señora Ana'];
  assert.equal(charla(...base).lista.length, 1);
  assert.equal(charla(...base, 'no').lista.length, 1);
  assert.equal(charla(...base, 'sí').lista.length, 0);
  assert.equal(charla(...base, 'sí', 'deshacer').lista.length, 1);
});

test('corrige lo recién anotado', () => {
  assert.deepEqual(charla('llegó la señora Ana con una falda para basta', 'no, es un vestido rojo', 'diez mil', 'no, era de la señora Eva').lista, ['Señora Eva|vestido rojo|hacer la basta|10000']);
});

test('varias prendas: pregunta el precio de cada una', () => {
  assert.deepEqual(charla('llegó la señora Marta con un pantalón para hacerle la basta y una blusa blanca para cambiarle los botones', '4 mil', '3500').lista, ['Señora Marta|pantalón|hacer la basta|4000', 'Señora Marta|blusa blanca|cambiar los botones|3500']);
});

test('precio por unidad se guarda como total', () => {
  assert.deepEqual(charla('la señora Teresa trajo 3 pantalones para basta', '3 mil cada uno').lista, ['Señora Teresa|3 pantalones|hacer la basta|9000']);
});

test('cambia el precio después', () => {
  assert.deepEqual(charla('llegó la señora Ana con una falda para basta', 'sin precio', 'la falda de la señora Ana vale 6 mil').lista, ['Señora Ana|falda|hacer la basta|6000']);
});

test('si interrumpe una anotación, avisa que quedó sin anotar', () => {
  const { r, lista } = charla('señora Juanita trajo un polerón verde', 'llegó la señora Ana con una falda para basta 3 mil');
  assert.equal(lista.length, 1);
  assert.match(r.texto, /Lo de la señora Juanita quedó sin anotar/);
});

test('consultas', () => {
  const base = ['llegó la señora Ana con una falda para basta 3 mil para el viernes', 'llegó don Luis con un terno para achicar 15 lucas para mañana'];
  assert.match(charla(...base, 'qué tengo pendiente').r.texto, /2 costuras por hacer, son \$18\.000/);
  assert.match(charla(...base, 'qué tengo para mañana').r.habla, /1 costura para mañana.*terno/);
  assert.match(charla(...base, 'cuánto me debe don Luis').r.texto, /\$15\.000/);
  assert.match(charla(...base, 'entregué el terno de don Luis', 'cuánto gané este mes').r.texto, /ganado \$15\.000/);
});

test('la voz lee los precios sin comerse el punto final', () => {
  const { r } = charla('llegó la señora Ana con una falda para basta 3 mil', 'qué tengo pendiente');
  assert.match(r.habla, /son 3000 pesos\. falda/);
});

test('por toque: entregar, devolver, editar y borrar', () => {
  let { e } = charla('llegó la señora Ana con una falda para basta 3 mil');
  const { id } = e.costuras[0];
  e = tocar.entregar(e, id, hoy).estado;
  assert.equal(pendientes(e).length, 0);
  e = tocar.devolver(e, id).estado;
  assert.equal(pendientes(e).length, 1);
  e = tocar.editar(e, id, { precio: 4500 }).estado;
  assert.equal(e.costuras[0].precio, 4500);
  assert.equal(tocar.borrar(e, id).estado.costuras.length, 0);
});

test('una costura nueva dicha mientras pregunta el precio no se pierde ni le pone su precio a la otra', () => {
  assert.deepEqual(
    charla('la señora Juanita trajo un polerón verde para cambiar el cierre', 'llegó la señora Marta con una falda escocesa para achicar la pretina 6 mil para hoy').lista,
    ['Señora Juanita|polerón verde|cambiar el cierre|', 'Señora Marta|falda escocesa|achicar la pretina|6000'],
  );
  assert.deepEqual(
    charla('llegó la señora Rosa con un pantalón para basta', 'sin precio', 'llegó la señora Ana con una falda para basta', 'el pantalón de la señora Rosa vale 5 mil').lista,
    ['Señora Rosa|pantalón|hacer la basta|5000', 'Señora Ana|falda|hacer la basta|'],
  );
});

test('al preguntar varios precios se puede contestar en otro orden', () => {
  assert.deepEqual(
    charla('la señora Marta trajo un pantalón para basta y una blusa para achicar', 'la blusa 3 mil', '4 mil').lista,
    ['Señora Marta|pantalón|hacer la basta|4000', 'Señora Marta|blusa|achicar|3000'],
  );
});

test('una costura nueva mientras pregunta cuál entregó no entrega nada', () => {
  const { lista } = charla('la señora Marta trajo un pantalón para basta 3 mil', 'la señora Marta trajo una blusa para achicar 3 mil', 'la señora Marta vino a buscar una costura', 'llegó la señora Marta con una blusa para teñir 5 mil');
  assert.equal(lista.length, 3);
});

test('"ya llegó…" no se toma como un sí al borrar', () => {
  const { lista } = charla('llegó la señora Ana con una falda para basta 3 mil', 'borra la costura de la señora Ana', 'ya llegó la señora Eva con un pantalón para basta 2 mil');
  assert.equal(lista.length, 2);
});

test('al confirmar puede decir que era otra', () => {
  const base = ['llegó la señora Ana con una falda para basta 3 mil', 'llegó la señora Eva con un pantalón para basta 2 mil', 'borra la costura de la señora Ana'];
  const { r, lista } = charla(...base, 'no, la de la señora Eva');
  assert.equal(lista.length, 2);
  assert.match(r.texto, /¿Borro el pantalón de la señora Eva\?/);
});

test('ninguna frase rara lo hace fallar', () => {
  const raras = ['', '   ', '¿?', 'y', 'de', 'la', '$', '5', 'señora', 'la señora', 'entregué', 'precio', 'todas', 'sí', 'no', 'un', 'con con con', 'mil', 'cada uno', 'para el', 'para el 99', 'de la señora', 'el', 'borra', 'color', 'para'];
  const inicios = [[], ['anota una costura'], ['señora Juanita trajo un polerón verde'], ['la señora Juanita trajo un arreglo de cierre'], ['llegó Ana con una falda para basta'],
    ['llegó Ana con una falda para basta 3 mil', 'llegó Ana con un pantalón para basta 3 mil', 'entregué lo de Ana'], ['llegó Ana con una falda para basta 3 mil', 'borra lo de Ana'], ['llegó Ana con una falda para basta 3 mil', 'llegó Eva con una falda para basta 3 mil', 'entregué una costura']];
  for (const i of inicios) for (const x of raras) for (const y of raras) {
    const { r } = charla(...i, x, y);
    assert.ok(r.texto && r.habla && !/undefined|null|NaN/.test(r.texto + r.habla), `${i} / ${x} / ${y}: ${r.texto}`);
  }
});
