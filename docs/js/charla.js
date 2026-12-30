// Conversación que no es de costuras: saludos, ánimo, agradecimientos, despedidas.
// Devuelve { texto, tema } o null si no es nada de esto. `tema: 'animo'` quiere decir que quedó preguntando cómo está.
import { palabras, mayuscula } from './texto.js';
import { diaCompleto } from './frases.js';

const ANIMO_PROPIO = /\b(estoy|toy|me siento|ando|amaneci|he estado)\b|^yo (muy |super |tambien )?(bien|mal|cansad[oa])\b/;

const CHISTES = [
  '¿Qué le dijo un botón a otro botón? Nos vemos en el ojal.',
  '¿Cuál es el colmo de una costurera? Perder el hilo de la conversación.',
  '¿Por qué el pantalón andaba triste? Porque tenía la basta por el suelo.',
  '¿Qué le dijo la aguja al hilo? Sígueme, que yo conozco el camino.',
];

export function conversar(texto, { ahora, vuelta = 0, tema = null, ocupado = false, saludoExtra = '' }) {
  const t = palabras(texto).map((p) => p.n).join(' ');
  const una = (...xs) => xs[vuelta % xs.length];
  const di = (texto) => ({ texto, tema: null });
  // Preguntas que no se confunden con las de costuras.
  const clara = (texto, tema = null) => ({ texto, tema, clara: true });
  // Si hay una pregunta pendiente no se hace otra encima.
  const yPregunta = (respuesta, pregunta) => (ocupado ? di(respuesta) : { texto: `${respuesta} ${pregunta}`, tema: 'animo' });
  const h = ahora.getHours();
  // Devuelve el mismo saludo que le dieron.
  const dicho = t.match(/\bbuen[oa]s (dias|tardes|noches)\b/)?.[0];
  const buenas = dicho ? mayuscula(dicho).replace('dias', 'días') : h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';

  if (/\bque hora (es|son)\b/.test(t)) {
    const hora = h % 12 || 12;
    return clara(`${hora === 1 ? 'Es la' : 'Son las'} ${hora}:${String(ahora.getMinutes()).padStart(2, '0')} de la ${h < 12 ? 'mañana' : h < 20 ? 'tarde' : 'noche'}.`);
  }
  if (/\b(que (dia|fecha) (es|estamos)|a cuanto estamos|en que dia estamos)\b/.test(t)) return clara(`Hoy es ${diaCompleto(ahora)}.`);
  if (/\b(chistes?|hazme reir)\b/.test(t) || (tema === 'chiste' && /\botro\b/.test(t))) return clara(una(...CHISTES), 'chiste');
  if (/\beres (una |un )?(persona|robot|real|maquina|humano|humana)\b/.test(t)) return clara('Soy un programa en tu teléfono, no una persona. Pero te ayudo con todo gusto.');
  if (/\b(como te llamas|quien eres|cual es tu nombre|que eres)\b/.test(t)) return clara('Soy tu asistente de costuras. Te ayudo a llevar lo que llega, lo que entregas y la plata.');
  if (/\bfeliz (ano|navidad|dia|cumpleanos)\b/.test(t)) return di('¡Muchas gracias, igualmente! Que lo pases muy lindo.');

  if (/\b(como (estas|esta|estay|andas|anda|te va|te ha ido|amaneciste|has estado|te sientes|va todo|van las cosas)|que tal|que cuentas|todo bien)\b/.test(t)) {
    return yPregunta((/^(hola|alo|buen)/.test(t) ? '¡Hola! ' : '') + una('Muy bien, gracias por preguntar.', 'Muy bien, aquí contigo.', 'Bien, con ganas de ayudarte.'), una('¿Y tú, cómo estás?', '¿Cómo va tu día?', '¿Y tú, qué tal?'));
  }

  // Cómo está ella: vale si lo cuenta ("estoy cansada") o si se le acaba de preguntar.
  if (tema === 'animo' || ANIMO_PROPIO.test(t) || /\bme duelen?\b|\btengo (sueno|frio|calor|hambre|pena)\b/.test(t)) {
    if (/\b(me duelen?|dolor|enferm[oa]|resfriad[oa]|con fiebre)\b/.test(t)) return clara('Pucha, lo siento. Cuídate, y si no se te pasa, que te vea un médico. Las costuras pueden esperar.');
    if (/\b(cansad[oa]|agotad[oa]|estresad[oa]|colapsad[oa]|sueno|mucha pega|harta pega|mucho trabajo)\b/.test(t)) return di(una('Te entiendo, coser cansa harto. Descansa un ratito, que yo te cuido la lista.', 'Se nota que has trabajado mucho. Tómate un tecito y después seguimos.'));
    if (/\b(triste|pena|sola|solita|mal|bajoneada|preocupad[oa]|nervios[oa]|aburrid[oa])\b/.test(t)) return di(una('Lo siento mucho. Ojalá el día se ponga mejor. Aquí te acompaño.', 'Pucha, qué pena. Si quieres te cuento un chiste, solo pídemelo.'));
    if (/\b(calor|frio|hambre)\b/.test(t)) return di('Haz una pausa y ponte cómoda. La lista no se mueve de aquí.');
    if (/\b(mas o menos|regular|ahi no mas|ahi vamos|aqui no mas)\b/.test(t)) return di('Vamos de a poquito. ¿Te ayudo con alguna costura?');
    if (/\b(bien|super|excelente|contenta?|feliz|tranquil[oa]|mejor|genial|aqui estamos|trabajando|cosiendo)\b/.test(t)) return di(una('¡Qué bueno, me alegro! ¿Anotamos algo?', 'Me alegro mucho. ¿En qué te ayudo?'));
  }

  if (/\b(chao|chau|adios|hasta (luego|manana|pronto)|nos vemos|me voy a (dormir|acostar)|que descanses)\b/.test(t)) return di(una('Chao, que te vaya muy bien. Aquí te guardo todo.', 'Hasta luego. Que descanses.'));
  if (/\b(gracias|te pasaste|eres un amor|que amable|muy amable|te quiero|bacan|buena onda|eres (\S+ )?(buen[oa]|sec[oa]|lind[oa]|simpatic[oa]|amoros[oa]|tiern[oa]))\b/.test(t)) return di(una('De nada, para eso estoy.', 'Con mucho gusto.', 'De nada. Cuando quieras.'));
  if (/\b(tont[oa]|inutil|no (me )?(entiendes|cachas|sirves|escuchas)|no entiendes nada|mal[oa] asistente)\b/.test(t)) return di('Perdona, a veces me cuesta. Dime qué quedó mal y lo corrijo. Por ejemplo: cambia el nombre, o cambia el precio.');
  if (/^(oye |ya |bueno )?(hola|holi|alo|buenas|buenos dias|buen dia)\b/.test(t)) return yPregunta(`¡Hola! ${buenas}.${saludoExtra}`, una('¿Cómo estás?', '¿Cómo va todo?'));
  return null;
}
