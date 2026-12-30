import test from 'node:test';
import assert from 'node:assert/strict';

// Un reconocedor de mentira: cada sesión sigue un guion [demora, evento, dato].
let guiones = [];
let creados = [];
const resultado = (x, confidence = 0.9) => (x.listo ? Object.assign([{ transcript: x.listo, confidence }], { isFinal: true }) : Object.assign([{ transcript: x, confidence }], { isFinal: false }));
class Falso {
  start() {
    creados.push(this);
    this.guion = guiones.shift() ?? [[0, 'start'], [5, 'error', 'no-speech'], [6, 'end']];
    this.relojes = this.guion.map(([ms, tipo, dato]) => setTimeout(() => this.emitir(tipo, dato), ms));
  }
  emitir(tipo, dato) {
    // Un texto suelto es un avance; { listo: '…' } es definitivo.
    if (tipo === 'result') this.onresult?.({ results: [].concat(dato).map((x) => resultado(x)) });
    else this[`on${tipo}`]?.({ error: dato });
  }
  stop() {
    this.relojes.forEach(clearTimeout);
    setTimeout(() => {
      if (this.alParar) this.emitir('result', this.alParar);
      this.emitir('end');
    }, 5);
  }
  abort() { this.relojes.forEach(clearTimeout); }
}
globalThis.window = { webkitSpeechRecognition: Falso };
const voz = await import('../docs/js/voz.js');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const preparar = (...g) => { guiones = g; creados = []; };

test('sigue escuchando después de una pausa y junta todo hasta que se toca el botón', async () => {
  preparar([[0, 'start'], [5, 'result', 'llegó la señora Claudia'], [10, 'end']], [[0, 'start'], [5, 'result', 'con un polerón gris'], [900, 'end']]);
  const oido = [];
  const p = voz.escuchar({ alOir: (t) => oido.push(t) });
  await espera(350);
  voz.terminarDeEscuchar();
  assert.deepEqual(await p, { texto: 'llegó la señora Claudia con un polerón gris', error: null });
  assert.equal(oido.at(-1), 'llegó la señora Claudia con un polerón gris');
  assert.equal(creados.length, 2);
});

test('de corrido no se cierra en las pausas: el micrófono se abre una sola vez', async () => {
  preparar([[0, 'start'], [5, 'result', [{ listo: 'llegó la señora Claudia' }]], [400, 'result', [{ listo: 'llegó la señora Claudia' }, { listo: 'con un polerón gris' }]]]);
  const p = voz.escuchar();
  await espera(450);
  voz.terminarDeEscuchar();
  assert.equal((await p).texto, 'llegó la señora Claudia con un polerón gris');
  assert.equal(creados.length, 1);
  assert.equal(creados[0].continuous, true);
});

test('de corrido, el límite de silencio igual se respeta', async () => {
  preparar([[0, 'start'], [5, 'result', 'cinco mil']]);
  assert.deepEqual(await voz.escuchar({ silencio: 150 }), { texto: 'cinco mil', error: null });
});

test('usa lo que llega justo después de tocar para terminar', async () => {
  preparar([[0, 'start'], [5, 'result', 'cinco']]);
  const p = voz.escuchar();
  await espera(20);
  creados[0].alParar = 'cinco mil';
  voz.terminarDeEscuchar();
  assert.equal((await p).texto, 'cinco mil');
});

test('se puede terminar justo mientras se está reabriendo', async () => {
  preparar([[0, 'start'], [5, 'result', 'cinco mil'], [10, 'end']]);
  const p = voz.escuchar();
  await espera(60);
  voz.terminarDeEscuchar();
  assert.deepEqual(await p, { texto: 'cinco mil', error: null });
});

test('un silencio largo termina solo, sin inventar texto', async () => {
  preparar();
  assert.deepEqual(await voz.escuchar({ silencio: 300 }), { texto: '', error: 'no-speech' });
});

test('una falla grave se informa y no insiste', async () => {
  for (const falla of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network']) {
    preparar([[0, 'error', falla], [1, 'end']], [[0, 'error', falla], [1, 'end']]);
    assert.deepEqual(await voz.escuchar(), { texto: '', error: falla });
    // Si la falla puede ser del modo de corrido, prueba una sola vez más de la otra forma.
    assert.ok(creados.length <= 2);
  }
});

test('si nunca alcanza a abrir, lo dice en vez de quedarse pegado', async () => {
  const nada = [[1, 'end']];
  preparar(nada, nada, nada, nada);
  assert.equal((await voz.escuchar()).error, 'no-arranca');
});

test('no duplica cuando Android repite lo acumulado', () => {
  const juntar = (...xs) => voz.juntar(xs.map((x) => resultado(x)));
  // Chrome viejo: los avances vienen como definitivos, con confianza 0.
  const viejo = (...xs) => voz.juntar(xs.map((x) => resultado({ listo: x }, 0)));
  assert.equal(juntar('llegó', 'llegó la', 'llegó la señora'), 'llegó la señora');
  assert.equal(viejo('llegó', 'llego la', 'llegó la señora Claudia', 'con', 'con un', 'con un polerón gris'), 'llegó la señora Claudia con un polerón gris');
  assert.equal(viejo('llegó la señora', 'llegó la señora Claudia', 'llegó la señora Claudia con un polerón'), 'llegó la señora Claudia con un polerón');
  assert.equal(voz.juntar([resultado({ listo: 'yego la señora' }, 0), resultado({ listo: 'llegó la señora Ana' })]), 'llegó la señora Ana');
  // Chrome nuevo: cada frase llega definitiva y la última va en avance.
  assert.equal(juntar({ listo: 'llegó la señora Claudia' }, { listo: 'con un polerón gris' }, 'para cambiar'), 'llegó la señora Claudia con un polerón gris para cambiar');
  assert.equal(juntar({ listo: 'cinco mil' }, { listo: 'para el viernes' }), 'cinco mil para el viernes');
  assert.equal(juntar({ listo: 'la falda es de la señora Ana' }, { listo: 'la blusa es de la señora Eva' }), 'la falda es de la señora Ana la blusa es de la señora Eva');
});

test('cancelar bota lo oído y no responde', async () => {
  preparar([[0, 'start'], [5, 'result', 'algo']]);
  let respondio = false;
  voz.escuchar().then(() => { respondio = true; });
  await espera(20);
  voz.dejarDeEscuchar();
  await espera(50);
  assert.equal(respondio, false);
});

// Al final, porque el idioma que resulta queda elegido.
test('si el teléfono no tiene español de Chile, prueba con otro español', async () => {
  preparar([[0, 'error', 'language-not-supported'], [1, 'end']], [[0, 'start'], [5, 'result', 'hola']]);
  const p = voz.escuchar();
  await espera(40);
  voz.terminarDeEscuchar();
  assert.equal((await p).texto, 'hola');
  assert.deepEqual(creados.map((r) => r.lang), ['es-CL', 'es-US']);
});

// También al final: después de esto se escucha frase por frase.
test('si de corrido oye voz pero no entiende nada, vuelve al modo anterior', async () => {
  const mudo = [[0, 'start'], [1, 'speechstart']];
  preparar(mudo, mudo, mudo);
  for (let i = 0; i < 3; i++) {
    const p = voz.escuchar();
    await espera(20);
    voz.terminarDeEscuchar();
    await p;
  }
  assert.equal(creados.at(-1).continuous, false);
});
