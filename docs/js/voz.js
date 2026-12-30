// Micrófono y voz del teléfono.
const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;
export const puedeOir = Boolean(Reconocedor);
const puedeHablar = 'speechSynthesis' in window;

let actual = null;

// Algunos Android repiten el texto acumulado en cada resultado; aquí se junta sin duplicar.
export function juntar(trozos) {
  let texto = '';
  for (const t of trozos.map((x) => x.trim()).filter(Boolean)) {
    if (t.toLowerCase().startsWith(texto.toLowerCase())) texto = t;
    else if (!texto.toLowerCase().endsWith(t.toLowerCase())) texto += ` ${t}`;
  }
  return texto.trim();
}

// Devuelve { texto } o { error }. `alOir` recibe lo que va entendiendo mientras se habla.
export function escuchar(alOir) {
  dejarDeEscuchar();
  return new Promise((listo) => {
    const rec = new Reconocedor();
    rec.lang = 'es-CL';
    rec.interimResults = true;
    rec.continuous = false;
    let texto = '';
    let error = null;
    actual = rec;
    rec.onresult = (ev) => {
      texto = juntar([...ev.results].map((r) => r[0].transcript));
      alOir(texto);
    };
    rec.onerror = (ev) => { error = ev.error; };
    rec.onend = () => {
      if (actual === rec) actual = null;
      // Si alcanzó a entender algo, eso vale más que el error.
      listo(texto ? { texto } : { error: error ?? 'no-speech' });
    };
    try {
      rec.start();
    } catch {
      actual = null;
      listo({ error: 'aborted' });
    }
  });
}

// Termina de escuchar y usa lo que alcanzó a oír.
export const terminarDeEscuchar = () => actual?.stop();
export function dejarDeEscuchar() {
  const rec = actual;
  actual = null;
  if (rec) {
    rec.onresult = null;
    rec.abort();
  }
}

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
export const callar = () => puedeHablar && speechSynthesis.cancel();
