// Las costuras y su plata. Cuando varias prendas van en un solo precio, cada una lleva
// `junto: { id, total }` y su `precio` queda en null: ese total se cuenta una sola vez.
export const pendientes = (e) => e.costuras.filter((c) => !c.entregada);
export const entregadas = (e) => e.costuras.filter((c) => c.entregada);
export const tienePrecio = (c) => c.precio !== null || Boolean(c.junto);
export const delConjunto = (e, c) => (c.junto ? e.costuras.filter((x) => x.junto?.id === c.junto.id) : [c]);

export function sumar(cs) {
  const contados = new Set();
  let total = 0;
  for (const c of cs) {
    if (!c.junto) total += c.precio ?? 0;
    else if (!contados.has(c.junto.id)) {
      contados.add(c.junto.id);
      total += c.junto.total;
    }
  }
  return total;
}

// Un precio por varias prendas se da por cobrado cuando se entrega la última.
export function yaCobrada(e, c) {
  if (!c.junto) return Boolean(c.entregada);
  const cs = delConjunto(e, c);
  return cs.every((x) => x.entregada) && cs.reduce((u, x) => (x.entregada >= u.entregada ? x : u)).id === c.id;
}
export const cobrado = (e, cs) => sumar(cs.filter((c) => yaCobrada(e, c)));

export function ganado(e, ahora, periodo = 'mes') {
  const inicio = periodo === 'hoy'
    ? new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
    : periodo === 'semana'
      ? new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7))
      : periodo === 'año' ? new Date(ahora.getFullYear(), 0, 1) : new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  return entregadas(e).filter((c) => new Date(c.entregada) >= inicio);
}

export const ordenar = (cs) =>
  [...cs].sort((x, y) => (x.para ?? '9999').localeCompare(y.para ?? '9999') || x.llego.localeCompare(y.llego));

// ---------- Cambiar precios ----------

// Si a un precio por todo le queda una sola prenda, ese precio pasa a ser de ella.
export function revisarConjuntos(e) {
  for (const c of e.costuras) {
    if (c.junto && delConjunto(e, c).length === 1) {
      c.precio = c.junto.total;
      c.junto = null;
    }
  }
}

export function ponerTotal(e, cs, total) {
  const junto = { id: e.sig++, total };
  for (const c of cs) {
    c.precio = null;
    c.junto = { ...junto };
  }
  revisarConjuntos(e);
}

// Le pone precio propio a una prenda. Si iba en un precio por todo, a las demás les queda el resto. Las devuelve.
export function ponerAparte(e, c, valor) {
  const otras = delConjunto(e, c).filter((x) => x !== c);
  const resto = c.junto ? c.junto.total - (valor ?? 0) : 0;
  c.junto = null;
  c.precio = valor;
  if (otras.length && resto > 0) ponerTotal(e, otras, resto);
  else for (const x of otras) x.junto = null;
  return otras;
}
