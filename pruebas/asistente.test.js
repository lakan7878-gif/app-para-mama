import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoInicial, procesar, tocar } from '../docs/js/asistente.js';
import { pendientes, entregadas, sumar, ganado, cobrado } from '../docs/js/cuentas.js';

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
  assert.deepEqual(charla('llegó la señora Marta con un pantalón para hacerle la basta y una blusa blanca para cambiarle los botones', 'el pantalón 4 mil', '3500').lista, ['Señora Marta|pantalón|hacer la basta|4000', 'Señora Marta|blusa blanca|cambiar los botones|3500']);
  assert.deepEqual(charla('llegó la señora Marta con un pantalón para basta y una blusa para achicar', '4 mil y 3500').lista, ['Señora Marta|pantalón|hacer la basta|4000', 'Señora Marta|blusa|achicar|3500']);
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
  const raras = ['hola', 'cambia el nombre', 'cambia el nombre a', 'te equivocaste', 'las tres cosas', '15 mil por todo', 'desde cuándo', 'corregir algo', 'el precio', 'ayer', 'hace', 'llegó el', '', '   ', '¿?', 'y', 'de', 'la', '$', '5', 'señora', 'la señora', 'entregué', 'precio', 'todas', 'sí', 'no', 'un', 'con con con', 'mil', 'cada uno', 'para el', 'para el 99', 'de la señora', 'el', 'borra', 'color', 'para'];
  const inicios = [[], ['llegó Ana con una falda para basta y una blusa para achicar, 3 mil'], ['llegó Ana con una falda para basta y una blusa para achicar 3 mil las dos', 'corregir algo'], ['anota una costura'], ['señora Juanita trajo un polerón verde'], ['la señora Juanita trajo un arreglo de cierre'], ['llegó Ana con una falda para basta'],
    ['llegó Ana con una falda para basta 3 mil', 'llegó Ana con un pantalón para basta 3 mil', 'entregué lo de Ana'], ['llegó Ana con una falda para basta 3 mil', 'borra lo de Ana'], ['llegó Ana con una falda para basta 3 mil', 'llegó Eva con una falda para basta 3 mil', 'entregué una costura']];
  for (const i of inicios) for (const x of raras) for (const y of raras) {
    const { r } = charla(...i, x, y);
    assert.ok(r.texto && r.habla && !/undefined|null|NaN/.test(r.texto + r.habla), `${i} / ${x} / ${y}: ${r.texto}`);
  }
});

// ---------- Nombres completos ----------

const cliente = (...frases) => pendientes(charla(...frases).e).map((c) => c.cliente);

test('guarda de quién es amigo, hija o vecina', () => {
  for (const [dicho, nombre] of [
    ['el amigo del señor Claudio', 'Amigo del señor Claudio'],
    ['un amigo de don Claudio', 'Amigo de don Claudio'],
    ['la hija de la señora Rosa', 'Hija de la señora Rosa'],
    ['la mamá de la Javiera', 'Mamá de la Javiera'],
    ['la amiga de mi hermana', 'Amiga de mi hermana'],
    ['la vecina del frente', 'Vecina del frente'],
    ['Pedro el amigo de don Claudio', 'Pedro, amigo de don Claudio'],
  ]) assert.deepEqual(cliente(`llegó ${dicho} con un pantalón para basta 5 mil`), [nombre]);
  assert.deepEqual(cliente('anota un pantalón para basta', 'es del amigo del señor Claudio'), ['Amigo del señor Claudio']);
  assert.deepEqual(cliente('anota un pantalón para basta', 'de la señora que vende pan en la feria'), ['Señora que vende pan en la feria']);
});

test('el señor Claudio, su amigo y el amigo de otro no se confunden', () => {
  const base = ['llegó el señor Claudio con una camisa para achicar 3 mil', 'llegó el amigo del señor Claudio con un pantalón para basta 4 mil', 'llegó el amigo de don Pedro con una chaqueta para achicar 9 mil'];
  assert.match(charla(...base, 'cuánto me debe el señor Claudio').r.texto, /\$3\.000/);
  assert.match(charla(...base, 'cuánto me debe el amigo del señor Claudio').r.texto, /\$4\.000/);
  assert.deepEqual(cliente(...base, 'entregué lo del amigo del señor Claudio'), ['Señor Claudio', 'Amigo de don Pedro']);
});

test('si otra persona viene a buscarla, confirma de quién era', () => {
  const frases = ['llegó la señora Rosa con un abrigo para achicar 9 mil', 'vino el marido de la señora Rosa a buscar el abrigo'];
  assert.match(charla(...frases).r.texto, /¿Entregaste el abrigo de la señora Rosa\?/);
  assert.deepEqual(charla(...frases, 'sí').lista, []);
});

// ---------- Un precio por varias prendas ----------

const TRES = 'el amigo del señor Claudio trajo 2 pantalones y un polerón para achicar';
const suma = (...frases) => sumar(pendientes(charla(...frases).e));

test('15 mil por las tres cosas son 15 mil, no 30 mil', () => {
  for (const f of ['son 15.000 pesos las 3 cosas', '15 mil', 'quince mil por todo', '15.000 en total', 'todo junto 15 mil']) assert.equal(suma(TRES, f), 15000, f);
  assert.equal(suma(`${TRES}, son 15 mil las tres cosas`), 15000);
  assert.match(charla(TRES, '15 mil las 3 cosas', 'cuánto me debe el amigo del señor Claudio').r.texto, /son \$15\.000/);
});

test('se puede arreglar después si quedó cobrando cada una', () => {
  const mal = [TRES, 'los pantalones 15 mil y el polerón 15 mil'];
  assert.equal(suma(...mal), 30000);
  for (const f of ['no, son 15.000 las 3 cosas', 'son 15 mil en total, no cada uno', 'lo del amigo del señor Claudio son 15 mil por todo']) assert.equal(suma(...mal, f), 15000, f);
  assert.equal(suma(...mal, 'llegó la señora Ana con una falda para basta 2 mil', 'lo del amigo del señor Claudio son 15 mil por todo'), 17000);
});

test('no adivina si el precio final es por todo o por la última prenda', () => {
  const f = 'la señora Marta trajo un pantalón para basta y una blusa para achicar 6 mil';
  assert.match(charla(f).r.texto, /¿Los \$6\.000 son por todo, o solo por la blusa\?/);
  assert.equal(suma(f, 'por todo'), 6000);
  assert.deepEqual(charla(f, 'solo por la blusa', '4 mil').lista, ['Señora Marta|pantalón|hacer la basta|4000', 'Señora Marta|blusa|achicar|6000']);
  assert.equal(suma(f, 'cada una'), 12000);
});

test('al sacar una prenda del precio por todo, las demás quedan con el resto', () => {
  const { e, r } = charla(TRES, '15 mil', 'el polerón son 5 mil');
  assert.equal(sumar(pendientes(e)), 15000);
  assert.match(r.texto, /polerón .* queda en \$5\.000\. Los 2 pantalones quedan en \$10\.000/);
});

test('si entrega solo una parte, el total se gana al entregar lo último', () => {
  const uno = charla(TRES, '15 mil', 'entregué los pantalones');
  assert.match(uno.r.texto, /Todavía te queda el polerón/);
  assert.equal(sumar(pendientes(uno.e)), 15000);
  assert.equal(cobrado(uno.e, ganado(uno.e, hoy)), 0);
  const dos = charla(TRES, '15 mil', 'entregué los pantalones', 'entregué el polerón');
  assert.equal(cobrado(dos.e, ganado(dos.e, hoy)), 15000);
  const todo = charla(TRES, '15 mil', 'entregué todo lo del amigo del señor Claudio');
  assert.match(todo.r.texto, /Son \$15\.000/);
});

test('si se borra una prenda, el precio por todo queda en la otra', () => {
  const { e } = charla(TRES, '15 mil', 'borra el polerón', 'sí');
  assert.deepEqual(e.costuras.map((c) => [c.precio, c.junto]), [[15000, null]]);
});

test('deshacer el precio no borra la costura', () => {
  assert.equal(charla(TRES, '15 mil', 'deshacer').lista.length, 2);
  assert.equal(suma(TRES, '15 mil', 'deshacer'), 0);
  assert.equal(charla(TRES, 'deshacer').lista.length, 0);
});

// ---------- Corregir ----------

test('corrige el nombre hablando', () => {
  const base = ['llegó un amigo con un pantalón para basta', '5 mil'];
  for (const f of ['cambia el nombre de amigo a amigo de don Claudio', 'cambia el nombre a amigo de don Claudio', 'no, es amigo de don Claudio', 'el nombre es amigo de don Claudio', 'ponle amigo de don Claudio', 'te equivocaste, es amigo de don Claudio', 'cámbiale el nombre al amigo por amigo de don Claudio']) {
    assert.deepEqual(charla(...base, f).lista, ['Amigo de don Claudio|pantalón|hacer la basta|5000'], f);
  }
  assert.deepEqual(charla(...base, 'cámbiale el nombre al amigo', 'amigo de don Claudio').lista, ['Amigo de don Claudio|pantalón|hacer la basta|5000']);
  assert.deepEqual(charla('llegó un amigo con un pantalón para basta', 'es el amigo de don Claudio', '5 mil').lista, ['Amigo de don Claudio|pantalón|hacer la basta|5000']);
});

test('corrige prenda, arreglo, precio y fecha', () => {
  const base = ['llegó la señora Ana con una falda para basta', '3 mil'];
  assert.deepEqual(charla(...base, 'te equivocaste', 'la prenda', 'un vestido rojo').lista, ['Señora Ana|vestido rojo|hacer la basta|3000']);
  assert.deepEqual(charla(...base, 'está mal el arreglo', 'cambiar el cierre').lista, ['Señora Ana|falda|cambiar el cierre|3000']);
  assert.deepEqual(charla(...base, 'cambia el precio a 8 mil').lista, ['Señora Ana|falda|hacer la basta|8000']);
  assert.deepEqual(charla(...base, 'no, son 4 mil').lista, ['Señora Ana|falda|hacer la basta|4000']);
  assert.deepEqual(charla('llegó la señora Ana con una falda para basta', 'no, no es una falda, es un vestido', '3 mil').lista, ['Señora Ana|vestido|hacer la basta|3000']);
  assert.equal(charla(...base, 'cambia la fecha de entrega al viernes').e.costuras[0].para, '2027-01-01');
});

test('corrige una costura que no es la última', () => {
  const base = ['llegó la señora Ana con una falda para basta 3 mil', 'llegó la señora Eva con un pantalón para basta 2 mil'];
  assert.deepEqual(cliente(...base, 'cambia el nombre de la señora Ana a Ana María'), ['Ana María', 'Señora Eva']);
  assert.deepEqual(charla(...base, 'corrige lo de la señora Ana', 'el precio', '9 mil').lista[0], 'Señora Ana|falda|hacer la basta|9000');
});

test('"cambiar el cierre" es un arreglo, no una corrección', () => {
  assert.deepEqual(charla('llegó la señora Ana con una falda para basta 3 mil', 'cambiar el cierre de un polerón de la señora Eva 4 mil').lista.at(-1), 'Señora Eva|polerón|cambiar el cierre|4000');
});

// ---------- Desde cuándo ----------

test('guarda y dice desde cuándo tiene la costura', () => {
  const dia = (...f) => charla(...f).e.costuras[0].llego.slice(0, 10);
  assert.equal(dia('ayer llegó la señora Ana con una falda para basta 3 mil'), '2026-12-28');
  assert.equal(dia('llegó la señora Ana hace 5 días con una falda para basta 3 mil'), '2026-12-24');
  assert.equal(dia('llegó el lunes la señora Ana con una falda para basta 3 mil para el viernes'), '2026-12-28');
  assert.equal(dia('llegó la señora Ana con una falda para basta 3 mil', 'no, llegó hace 3 días'), '2026-12-26');
  const base = ['llegó la señora Ana hace 5 días con una falda para basta 3 mil', 'llegó la señora Eva con un pantalón para basta 2 mil'];
  assert.match(charla(...base, 'desde cuándo tengo la falda de la señora Ana').r.texto, /llegó el jueves 24 de diciembre, hace 5 días/);
  assert.match(charla(...base, 'cuándo llegó lo de la señora Eva').r.texto, /llegó hoy/);
  assert.match(charla(...base, 'cuál es la más antigua').r.texto, /falda de la señora Ana/);
  assert.match(charla(...base, 'qué llegó hoy').r.texto, /Hoy llegó 1 costura\. Pantalón de la señora Eva/);
});

// ---------- Conversación ----------

test('contesta cuando le conversan', () => {
  for (const [f, re] of [['hola, ¿cómo estás?', /Hola.*[Bb]ien/], ['buenos días', /Buenos días/], ['gracias', /De nada|gusto/], ['chao', /Chao|Hasta luego/], ['cuéntame un chiste', /\?/], ['estoy cansada', /cansa|trabajado/], ['qué día es hoy', /martes 29 de diciembre/]]) {
    const { r, lista } = charla(f);
    assert.match(r.texto, re, f);
    assert.deepEqual(lista, []);
  }
  assert.match(charla('hola, ¿cómo estás?', 'bien, ¿y tú?').r.texto, /alegro/);
  assert.match(charla('hola, llegó la señora Ana con una falda para basta 3 mil').r.texto, /^¡Hola! Listo, anoté/);
});

test('si le conversan en medio de una pregunta, contesta y sigue', () => {
  const { r, e } = charla('anota una costura', 'hola, ¿cómo estás?');
  assert.match(r.texto, /bien.*nombre, por favor\?/i);
  assert.equal(e.pend.campo, 'cliente');
  assert.deepEqual(charla('anota una costura', 'hola, ¿cómo estás?', 'la señora Ana', 'un vestido', 'gracias', 'la basta', 'hola', '5 mil').lista, ['Señora Ana|vestido|hacer la basta|5000']);
});

test('lo que no es de costuras no queda anotado', () => {
  for (const f of ['¿cómo se hace una torta?', '¿qué me recomiendas para comer?', 'me duele la espalda', 'estoy un poco cansada']) assert.equal(charla(f).e.pend, null, f);
});

test('"no, gracias" al precio sigue siendo un no', () => {
  const { r, e } = charla('llegó la señora Ana con una falda para basta', 'no, gracias');
  assert.match(r.texto, /sin precio/);
  assert.equal(e.pend, null);
});

// ---------- A mano ----------

test('editar a mano: nombre largo, y un solo precio para las que quedaron separadas', () => {
  const { e } = charla(TRES, 'los pantalones 15 mil y el polerón 15 mil');
  const [c] = e.costuras;
  const datos = { precio: 15000, porTodo: true, cliente: c.cliente, prenda: c.prenda, arreglo: c.arreglo, desde: '2026-12-20', para: null };
  const junto = tocar.editar(e, c.id, datos).estado;
  assert.equal(sumar(pendientes(junto)), 15000);
  assert.equal(junto.costuras[0].llego.slice(0, 10), '2026-12-20');
  const aparte = tocar.editar(junto, c.id, { ...datos, porTodo: false, precio: 9000 }).estado;
  assert.deepEqual(aparte.costuras.map((x) => x.precio), [9000, 6000]);

  const renombrada = tocar.editar(e, c.id, { ...datos, porTodo: false, cliente: 'Amigo de don Claudio' });
  assert.match(renombrada.respuesta.texto, /también a lo otro del amigo del señor Claudio: el polerón\?/);
  assert.deepEqual(procesar(renombrada.estado, 'sí', hoy).estado.costuras.map((x) => x.cliente), ['Amigo de don Claudio', 'Amigo de don Claudio']);
});

test('lo guardado por la versión anterior sigue sirviendo', () => {
  const viejo = { costuras: [{ id: 1, cliente: 'Amigo', prenda: 'pantalón', arreglo: 'hacer la basta', precio: 15000, para: null, llego: hoy.toISOString(), entregada: null }], sig: 2, pend: null, previo: null, ultima: 1 };
  assert.equal(sumar(pendientes(viejo)), 15000);
  assert.equal(procesar(viejo, 'cambia el nombre de amigo a amigo de don Claudio', hoy).estado.costuras[0].cliente, 'Amigo de don Claudio');
});

// ---------- Deudas ----------

const deudas = (e) => e.deudas.map((d) => `${d.persona}|${d.monto}|${d.desde}`);

test('anota quién debe, cuánto y desde cuándo, con referencias largas', () => {
  const casos = {
    'la señora Maggie, vecina del frente, me debe 20 mil pesos': 'Señora Maggie, vecina del frente|20000|2026-12-29',
    'señora Maggie vecina al frente 20 mil deuda': 'Señora Maggie, vecina al frente|20000|2026-12-29',
    'el amigo de don Claudio me debe 15 mil desde el 3 de diciembre': 'Amigo de don Claudio|15000|2026-12-03',
    'el vecino de la señora Rosa me debe 8 lucas hace dos semanas': 'Vecino de la señora Rosa|8000|2026-12-15',
    'anota que me debe 15 mil pesos el primo de la Paola desde el 20 de octubre': 'Primo de la Paola|15000|2026-10-20',
    'la señora que vende pan me debe 5 mil': 'Señora que vende pan|5000|2026-12-29',
    'Rosa del kiosco me debe 3 mil': 'Rosa del kiosco|3000|2026-12-29',
    'el hijo de la señora Carmen quedó debiendo 4 mil el viernes': 'Hijo de la señora Carmen|4000|2026-12-25',
  };
  for (const [frase, esperado] of Object.entries(casos)) {
    const { e, lista } = charla(frase);
    assert.deepEqual(deudas(e), [esperado], frase);
    assert.deepEqual(lista, []);
  }
});

test('pregunta lo que falta de la deuda y se puede corregir', () => {
  const { e } = charla('anota una deuda', 'es de la señora Maggie', '12 mil', 'no, son 15 mil', 'desde el lunes');
  assert.deepEqual(deudas(e), ['Señora Maggie|15000|2026-12-28']);
  assert.match(charla('la señora Rosa me debe plata').r.texto, /¿Cuánto te debe la señora Rosa\?/);
});

test('un pago descuenta, el pago completo borra la deuda y deshacer la devuelve', () => {
  const debe = 'la señora Ana me debe 10 mil';
  assert.deepEqual(deudas(charla(debe, 'la señora Ana me pagó 4 mil').e), ['Señora Ana|6000|2026-12-29']);
  assert.deepEqual(deudas(charla(debe, 'la señora Ana me pagó 4 mil', 'no, eran 3 mil').e), ['Señora Ana|7000|2026-12-29']);
  assert.deepEqual(deudas(charla(debe, 'la señora Ana me pagó todo').e), []);
  assert.deepEqual(deudas(charla(debe, 'la señora Ana me pagó', 'sí').e), []);
  assert.deepEqual(deudas(charla(debe, 'la señora Ana me pagó todo', 'deshacer').e), ['Señora Ana|10000|2026-12-29']);
});

test('si ya debía, pregunta si se suma o es el total', () => {
  const debe = ['la señora Ana me debe 10 mil', 'la señora Ana me debe 5 mil'];
  assert.match(charla(...debe).r.texto, /ya te debía \$10\.000/);
  assert.deepEqual(deudas(charla(...debe, 'súmale').e), ['Señora Ana|15000|2026-12-29']);
  assert.deepEqual(deudas(charla(...debe, 'en total').e), ['Señora Ana|5000|2026-12-29']);
});

test('dice quién debe y cuánto', () => {
  const debe = ['la señora Ana me debe 10 mil', 'don Luis me debe 5 mil desde ayer'];
  assert.match(charla(...debe, 'quién me debe plata').r.texto, /\$15\.000 entre 2 personas/);
  assert.match(charla(...debe, 'cuánto me debe don Luis').r.texto, /Don Luis te debe \$5\.000 desde ayer/);
  assert.match(charla('quién me debe plata').r.texto, /Nadie/);
});

test('al entregar se puede decir que quedó debiendo', () => {
  const llega = 'llegó la señora Claudia con un polerón gris para cambiar el cierre 5 mil';
  for (const frases of [['entregué el polerón de la señora Claudia', 'quedó debiendo'], ['entregué el polerón de la señora Claudia y quedó debiendo'], ['entregué el polerón de la señora Claudia pero no me pagó']]) {
    const { e, lista } = charla(llega, ...frases);
    assert.deepEqual(deudas(e), ['Señora Claudia|5000|2026-12-29']);
    assert.deepEqual(lista, []);
  }
});

test('hablar de una deuda no bota la costura que se estaba anotando', () => {
  const { e, lista } = charla('llegó la señora Ana con un pantalón', 'la señora Rosa me debe 5 mil', 'para basta', '3 mil');
  assert.deepEqual(lista, ['Señora Ana|pantalón|hacer la basta|3000']);
  assert.deepEqual(deudas(e), ['Señora Rosa|5000|2026-12-29']);
});

test('"debe quedar" y "me pagó" sin deuda no anotan deudas', () => {
  const { e, lista } = charla('llegó la señora Ana con un pantalón que debe quedar más corto', 'para basta', '4 mil');
  assert.deepEqual(lista, ['Señora Ana|pantalón|hacer la basta|4000']);
  assert.deepEqual(e.deudas, []);
  assert.deepEqual(charla('la señora Ana me pagó 5 mil').e.deudas, []);
});

test('lo guardado antes de que existieran las deudas sigue sirviendo', () => {
  const { e } = charla('llegó la señora Ana con una falda para basta 3 mil');
  delete e.deudas;
  e.previo = [];
  assert.equal(procesar(e, 'quién me debe plata', hoy).estado.deudas.length, 0);
  assert.equal(procesar(e, 'deshacer', hoy).estado.costuras.length, 0);
});
