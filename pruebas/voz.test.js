import test from 'node:test';
import assert from 'node:assert/strict';

// Un reconocedor de mentira: cada sesión sigue un guion [demora, evento, dato].
let guiones = [];
let creados = [];
class Falso {
  start() {
    creados.push(this);
    this.guion = guiones.shift() ?? [[0, 'start'], [5, 'error', 'no-speech'], [6, 'end']];
    this.relojes = this.guion.map(([ms, tipo, dato]) => setTimeout(() => this.emitir(tipo, dato), ms));
  }
  emitir(tipo, dato) {
    if (tipo === 'result') this.onresult?.({ results: [].concat(dato).map((transcript) => [{ transcript }]) });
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
    preparar([[0, 'error', falla], [1, 'end']]);
    assert.deepEqual(await voz.escuchar(), { texto: '', error: falla });
    assert.equal(creados.length, 1);
  }
});

test('si nunca alcanza a abrir, lo dice en vez de quedarse pegado', async () => {
  const nada = [[1, 'end']];
  preparar(nada, nada, nada, nada);
  assert.equal((await voz.escuchar()).error, 'no-arranca');
});

test('no duplica cuando Android repite lo acumulado', () => {
  assert.equal(voz.juntar(['llegó', 'llegó la', 'llegó la señora']), 'llegó la señora');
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
