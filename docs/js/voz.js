// Micrófono y voz del teléfono.
const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;
export const puedeOir = Boolean(Reconocedor);
const puedeHablar = 'speechSynthesis' in window;

// Algunos Android repiten el texto acumulado en cada resultado; aquí se junta sin duplicar.
export function juntar(trozos) {
  let texto = '';
  for (const t of trozos.map((x) => x.trim()).filter(Boolean)) {
    if (t.toLowerCase().startsWith(texto.toLowerCase())) texto = t;
    else if (!texto.toLowerCase().endsWith(t.toLowerCase())) texto += ` ${t}`;
  }
  return texto.trim();
}

// Lo que fue pasando con el micrófono la última vez. Sirve para saber por qué falló en un teléfono que no tenemos a mano.
let registro = [];
let inicio = 0;
const apuntar = (que) => registro.push(`${((Date.now() - inicio) / 1000).toFixed(1)}s ${que}`);
export const verRegistro = () => [...registro];

// Fallas que no se arreglan insistiendo. Las demás ("no-speech", "aborted") son un silencio o un corte pasajero.
const GRAVES = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported', 'no-arranca']);
const IDIOMAS = ['es-CL', 'es-US', 'es-ES'];
let idioma = 0;

let sesion = null;

// Escucha hasta que se llame a terminarDeEscuchar(). El teléfono corta solo en cada silencio:
// cuando eso pasa se vuelve a abrir y se sigue juntando lo dicho.
// Devuelve { texto, error }: puede traer las dos cosas si algo falló después de alcanzar a oír.
export function escuchar({ alOir = () => {}, alAbrir = () => {}, alSonar = () => {}, silencio = 20000 } = {}) {
  dejarDeEscuchar();
  registro = [];
  inicio = Date.now();
  return new Promise((listo) => {
    let dicho = '';
    let ultimoAviso = Date.now();
    let fallidas = 0;
    let cierre = null;
    const yo = { rec: null, terminando: false, reabrir: null };
    sesion = yo;

    const acabar = (error = null) => {
      if (sesion !== yo) return;
      sesion = null;
      clearTimeout(cierre);
      clearTimeout(yo.reabrir);
      apuntar(`fin: ${error ?? 'bien'}${dicho ? ', con texto' : ', sin texto'}`);
      listo({ texto: dicho, error });
    };
    yo.terminar = () => {
      if (yo.terminando) return;
      yo.terminando = true;
      apuntar('tocó para terminar');
      if (!yo.rec) return acabar(dicho ? null : 'no-speech');
      // Si el teléfono nunca avisa que cerró, se usa lo que ya había entendido.
      cierre = setTimeout(() => acabar(dicho ? null : 'no-speech'), 4000);
      try { yo.rec.stop(); } catch { acabar(dicho ? null : 'no-speech'); }
    };

    const abrir = () => {
      if (sesion !== yo) return;
      const rec = new Reconocedor();
      yo.rec = rec;
      rec.lang = IDIOMAS[idioma];
      rec.interimResults = true;
      // En Android "continuous" entrega los avances como definitivos y duplica palabras: mejor reabrir.
      rec.continuous = false;
      const antes = dicho;
      let abrio = false;
      let error = null;
      rec.onaudiostart = rec.onstart = () => {
        if (!abrio) apuntar(`micrófono abierto (${rec.lang})`);
        abrio = true;
        alAbrir();
      };
      rec.onsoundstart = () => apuntar('hay sonido');
      rec.onspeechstart = () => {
        apuntar('hay voz');
        ultimoAviso = Date.now();
        alSonar();
      };
      rec.onresult = (ev) => {
        const parte = juntar([...ev.results].map((r) => r[0].transcript));
        if (!parte) return;
        if (dicho === antes) apuntar('entendió palabras');
        ultimoAviso = Date.now();
        dicho = `${antes} ${parte}`.trim();
        alOir(dicho);
      };
      rec.onnomatch = () => apuntar('oyó pero no entendió');
      rec.onerror = (ev) => {
        error = ev.error;
        apuntar(`error: ${ev.error}${ev.message ? ` (${ev.message})` : ''}`);
      };
      rec.onend = () => {
        if (sesion !== yo || yo.rec !== rec) return;
        yo.rec = null;
        if (error === 'language-not-supported' && idioma < IDIOMAS.length - 1) {
          idioma++;
          return abrir();
        }
        if (yo.terminando) return acabar(dicho ? null : GRAVES.has(error) ? error : 'no-speech');
        if (GRAVES.has(error)) return acabar(error);
        fallidas = abrio ? 0 : fallidas + 1;
        if (fallidas >= 3) return acabar('no-arranca');
        if (Date.now() - ultimoAviso > silencio) return acabar(dicho ? null : 'no-speech');
        // Un respiro: Android necesita soltar el micrófono antes de volver a tomarlo.
        yo.reabrir = setTimeout(abrir, 250);
      };
      try {
        rec.start();
      } catch (e) {
        apuntar(`no partió: ${e.name}`);
        yo.rec = null;
        acabar('no-arranca');
      }
    };
    abrir();
  });
}

// "Ya terminé de hablar": usa todo lo que alcanzó a oír.
export const terminarDeEscuchar = () => sesion?.terminar();

// Corta y bota lo oído.
export function dejarDeEscuchar() {
  const { rec, reabrir } = sesion ?? {};
  sesion = null;
  clearTimeout(reabrir);
  if (rec) {
    rec.onresult = rec.onend = rec.onerror = null;
    try { rec.abort(); } catch { /* ya estaba cerrado */ }
  }
}

// ---------- Revisión del micrófono ----------

// Mide si entra sonido, sin pasar por el reconocimiento de voz.
export async function medirSonido(ms = 3000) {
  let flujo;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    return { error: e.name };
  }
  const audio = new AudioContext();
  try {
    await audio.resume();
    const medidor = audio.createAnalyser();
    audio.createMediaStreamSource(flujo).connect(medidor);
    const onda = new Float32Array(medidor.fftSize);
    let maximo = 0;
    for (const fin = Date.now() + ms; Date.now() < fin;) {
      await new Promise((r) => setTimeout(r, 60));
      medidor.getFloatTimeDomainData(onda);
      for (const v of onda) maximo = Math.max(maximo, Math.abs(v));
    }
    return { nivel: Math.round(maximo * 100) };
  } finally {
    // Hay que soltarlo antes de reconocer voz: en Android no pueden usarlo los dos a la vez.
    flujo.getTracks().forEach((t) => t.stop());
    await audio.close();
  }
}

// ---------- Voz del asistente ----------

function mejorVoz() {
  const voces = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang));
  for (const pais of ['CL', '419', 'US', 'MX', 'AR', 'CO', 'PE']) {
    const v = voces.find((x) => x.lang.replace('_', '-').toUpperCase().endsWith(`-${pais}`));
    if (v) return v;
  }
  return voces[0] ?? null;
}
if (puedeHablar) speechSynthesis.getVoices(); // En Android la lista se carga recién al pedirla.

export function hablar(texto) {
  if (!puedeHablar) return Promise.resolve();
  speechSynthesis.cancel();
  return new Promise((listo) => {
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-CL';
    const voz = mejorVoz();
    if (voz) {
      u.voice = voz;
      u.lang = voz.lang;
    }
    u.rate = 0.95;
    // Hay teléfonos que no avisan cuando terminan de hablar: con el límite no se queda pegado.
    const limite = setTimeout(listo, 3000 + texto.length * 110);
    u.onend = u.onerror = () => {
      clearTimeout(limite);
      listo();
    };
    speechSynthesis.speak(u);
  });
}
export const callar = () => puedeHablar && speechSynthesis.speaking && speechSynthesis.cancel();
