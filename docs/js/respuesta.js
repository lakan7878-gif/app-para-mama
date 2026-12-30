// Lo que se contesta, y la foto de antes que usa "Deshacer".
import { paraHablar } from './frases.js';

export const SI_NO = [{ texto: 'Sí', dice: 'sí' }, { texto: 'No', dice: 'no' }];

// `vista`: la pestaña que conviene mostrar. `resalta`: ids de costuras o deudas.
export function decir(e, texto, extra = {}) {
  const { opciones = [], resalta = [], hecho = null, vista = null } = extra;
  // Se recuerda la pregunta (lo último que va entre signos) para retomarla después de una interrupción.
  if (e.pend && !e.pend.pregunta) e.pend.pregunta = { texto: texto.slice(Math.max(0, texto.lastIndexOf('¿'))), opciones, resalta, vista };
  return { estado: e, respuesta: { texto, habla: paraHablar(extra.habla ?? texto), opciones, escuchar: Boolean(e.pend), resalta, hecho, vista } };
}

export const foto = (e) => structuredClone({ costuras: e.costuras, deudas: e.deudas });
export function guardarPrevio(e) {
  e.previo = foto(e);
}
