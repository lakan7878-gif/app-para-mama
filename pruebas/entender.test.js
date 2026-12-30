import test from 'node:test';
import assert from 'node:assert/strict';
import { entender, mismaPersona, colorDe } from '../docs/js/entender.js';

const hoy = new Date(2026, 11, 29, 10); // martes 29 de diciembre de 2026
// frase | tipo | clienta | "prenda>arreglo>precio; …" | fecha
const casos = `
llegó señora Claudia con una costura que hay que arreglarle el cierre, hacer el cierre, y de un polerón gris | llegada | Señora Claudia | polerón gris>arreglar el cierre>
llegó señora claudia con una costura que hay que arreglarle el cierre hacer el cierre y de un polerón gris | llegada | Señora Claudia | polerón gris>arreglar el cierre>
entrega de la señora Claudia de arreglo de cierre entregado | entrega | Señora Claudia | >arreglo de cierre>
señora Juanita trajo un polerón verde | llegada | Señora Juanita | polerón verde>>
la señora Juanita trajo un arreglo de tiro de cintura | llegada | Señora Juanita | >arreglo de tiro de cintura>
llegó la señora Rosa con un pantalón negro para hacerle la basta 5000 pesos | llegada | Señora Rosa | pantalón negro>hacer la basta>5000
llegó doña Rosa Pérez con dos pantalones de mezclilla para acortar, son diez lucas, para el viernes | llegada | Doña Rosa Pérez | 2 pantalones de mezclilla>acortar>10000 | 2027-01-01
Claudia trajo una falda azul marino para achicar la cintura cinco mil quinientos | llegada | Claudia | falda azul marino>achicar la cintura>5500
trajo Yasna un vestido de novia para entallar para el 15 de enero | llegada | Yasna | vestido de novia>entallar> | 2027-01-15
don Juan me dejó un pantalón y una camisa para cambiarle los botones | llegada | Don Juan | pantalón>cambiar los botones>; camisa>cambiar los botones>
la señora Marta trajo un pantalón para hacerle la basta y una blusa blanca para cambiarle los botones | llegada | Señora Marta | pantalón>hacer la basta>; blusa blanca>cambiar los botones>
la señora Marta trajo hacerle la basta a un pantalón y cambiar el cierre de una falda | llegada | Señora Marta | pantalón>hacer la basta>; falda>cambiar el cierre>
me trajo la señora Teresa tres pantalones de colegio para subirle la basta a 3 mil cada uno | llegada | Señora Teresa | 3 pantalones de colegio>subir la basta>9000
la señora Yaneth trajo una falda y una blusa para acortar a 4 mil cada una | llegada | Señora Yaneth | falda>acortar>4000; blusa>acortar>4000
la señora Marta trajo un pantalón para basta y una blusa para achicar | llegada | Señora Marta | pantalón>hacer la basta>; blusa>achicar>
la señora Marta trajo una casaca con cierre para acortar las mangas | llegada | Señora Marta | casaca>acortar las mangas>
llegó una señora con un pantalón para basta | llegada | | pantalón>hacer la basta>
señora María José trajo un cubrepiano para coserle el borde | llegada | Señora María José | cubrepiano>coser el borde>
la señora Carmen trajo unas cortinas blancas, subirle el ruedo, 12.000 | llegada | Señora Carmen | cortinas blancas>subir el ruedo>12000
la señora Elena dejó una parka roja para cambiarle el cierre por uno negro | llegada | Señora Elena | parka roja>cambiar el cierre por uno negro>
la señora Sonia trajo un abrigo negro hay que cambiarle el forro me va a pagar 25.000 pesos lo necesita para el 10 de enero | llegada | Señora Sonia | abrigo negro>cambiar el forro>25000 | 2027-01-10
vino la señora Claudia a dejar un pantalón para la basta lo viene a buscar el viernes | llegada | Señora Claudia | pantalón>hacer la basta> | 2027-01-01
llegó Ana con una falda para basta pasa a buscar mañana | llegada | Ana | falda>hacer la basta> | 2026-12-30
llegó la señora Blanca con una blusa celeste para pegarle los botones | llegada | Señora Blanca | blusa celeste>pegar los botones>
la señora del almacén trajo un delantal para ponerle bolsillos | llegada | Señora del almacén | delantal>poner bolsillos>
la señora Claudia dejó un pantalón pero no sé cuánto cobrarle | llegada | Señora Claudia | pantalón>>
la señora Rosa quiere que le haga un vestido rojo para el sábado | datos | Señora Rosa | vestido rojo>confeccionar> | 2027-01-02
don José trajo un pantalón para arreglar | llegada | Don José | pantalón>>
llegó recién una falda | llegada | | falda>>
anota una costura | llegada | |
ya entregué el pantalón de la señora Rosa | entrega | Señora Rosa | pantalón>>
la señora Claudia vino a buscar el polerón gris | entrega | Señora Claudia | polerón gris>>
llegó la señora Claudia a buscar su polerón | entrega | Señora Claudia | polerón>>
don José ya se llevó su pantalón | entrega | Don José | pantalón>>
la señora Claudia retiró su polerón me pagó cinco mil pesos | entrega | Señora Claudia | polerón>>5000
entregué el pantalón y la falda de la señora Yaneth | entrega | Señora Yaneth | pantalón>>; falda>>
la señora Claudia se llevó todo | entrega | Señora Claudia |
el pantalón de la señora Claudia vale ocho mil | precio | Señora Claudia | pantalón>>8000
qué costuras tengo pendientes | consulta | |
qué trajo la señora Claudia | consulta | Señora Claudia |
cuánto me debe la señora Claudia | consulta | Señora Claudia |
qué tengo que entregar mañana | consulta | | | 2026-12-30
borra la costura de la señora Juanita | borrar | Señora Juanita |
me equivoqué | deshacer | |
`.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));

for (const [frase, tipo, cliente, piezas = '', fecha = ''] of casos) {
  test(frase, () => {
    const r = entender(frase, { hoy });
    assert.equal(r.tipo, tipo);
    assert.equal(r.cliente ?? '', cliente ?? '');
    assert.equal(r.piezas.map((p) => `${p.prenda ?? ''}>${p.arreglo ?? ''}>${p.precio ?? ''}`).join('; '), piezas);
    assert.equal(r.fecha ?? '', fecha);
  });
}

test('precios hablados y escritos', () => {
  const precio = (t) => entender(t, { hoy, pregunta: 'precio' }).precio;
  assert.equal(precio('cinco mil'), 5000);
  assert.equal(precio('5.000 pesos'), 5000);
  assert.equal(precio('$12.500'), 12500);
  assert.equal(precio('5 mil 500'), 5500);
  assert.equal(precio('siete lucas y media'), 7500);
  assert.equal(precio('una luca'), 1000);
  assert.equal(precio('treinta y cinco mil'), 35000);
  assert.equal(precio('cinco'), 5000);
  assert.equal(precio('no sé'), null);
});

test('reconoce a la misma persona aunque el teléfono escriba distinto el nombre', () => {
  assert.ok(mismaPersona('señora Claudia', 'Claudia'));
  assert.ok(mismaPersona('Señora Janet', 'Señora Yaneth'));
  assert.ok(mismaPersona('Señora Claudia', 'Señora Claudia Pérez'));
  assert.ok(!mismaPersona('Señora Claudia', 'Señora Carla'));
  assert.ok(!mismaPersona('Don Mario', 'Señora María'));
});

test('el retazo toma el color de la prenda', () => {
  assert.equal(colorDe('polerón gris'), '#8e949c');
  assert.equal(colorDe('blusa blanca'), '#ffffff');
  assert.equal(colorDe('pantalón'), null);
});
