// Entiende lo que se dice: qué se quiere hacer, de quién es, qué prenda, qué arreglo, precio y fecha.
// Todo ocurre en el teléfono, sin servicios externos.
import { palabras, leerNumero, mismoNombre, mayuscula, singular, sinTildes } from './texto.js';

const lista = (s) => new Set(s.trim().split(/\s+/));

// ---------- Vocabulario ----------

const PRENDAS_M = lista(`poleron pantalon jean yin pitillo vestido abrigo chaleco sueter sweater suéter short buzo delantal
  uniforme jumper terno traje cojin mantel bolso pijama enterito body poncho plumon gorro polar cortaviento top peto
  blazer veston vestone smoking bikini sosten calzon calzoncillo boxer disfraz chal cotona canguro cubrecama corbatin
  overol mameluco banador cinturon guante calcetin panuelo velo faldon mono impermeable chaqueton cardigan bolero
  cubreplumon individual cobertor saco tutu leotardo cortinaje jardinero cuadro banderin`);
const PRENDAS_F = lista(`polera falda chaqueta blusa camisa parka casaca calza cortina sabana funda mochila cartera bata
  jardinera corbata manta frazada toalla pollera almohada bufanda bermuda pechera capa camiseta tunica mascarilla
  servilleta zapatilla bota correa toga sotana guayabera carpa hamaca bandera cortineta minifalda guagua faja media
  panty malla banana estola pashmina remera campera`);
const esPrenda = (n) => PRENDAS_M.has(n) || PRENDAS_F.has(n) || PRENDAS_M.has(singular(n)) || PRENDAS_F.has(singular(n));

const COLORES = lista(`gris negro negra blanco blanca azul celeste verde rojo roja rosado rosada rosa amarillo amarilla
  naranjo naranja anaranjado cafe beige crema morado morada lila violeta burdeo burdeos vino fucsia calipso turquesa
  dorado dorada plateado plateada mostaza marengo marron crudo caqui kaki coral salmon petroleo palo`);
const DETALLES = lista(`marino marina oscuro oscura claro clara fuerte rey floreado floreada estampado estampada rayado rayada
  cuadrille escoces escocesa largo larga corto corta chico chica grande nuevo nueva viejo vieja escolar deportivo
  deportiva elasticado elasticada delgado delgada grueso gruesa sin polar jean bebe matrimonial ingles inglesa
  electrico pastel agua musgo oliva militar institucional clarito oscurito tejido tejida ancho ancha blue skinny`);
const MATERIALES = lista(`mezclilla cuero cuerina lana algodon seda lino gasa polar tela cotele gabardina tul encaje raso saten
  jeans vestir colegio novia fiesta trabajo nina nino mujer hombre dama varon bebe guagua huaso cueca china gala noche
  bano dormir invierno verano gimnasia deporte lycra licra pluma plumas punto hilo franela terciopelo matrimonio
  primera comunion graduacion licenciatura futbol cocina`);

const esColor = (n) => COLORES.has(n) || COLORES.has(singular(n));
const esDetalle = (n) => DETALLES.has(n) || DETALLES.has(singular(n));
const esMaterial = (n) => MATERIALES.has(n) || MATERIALES.has(singular(n));

const PARTES_M = lista(`cierre tiro boton elastico ruedo costado bolsillo cuello hombro forro largo puno broche velcro
  entrepierna escote tirante hoyo hoyito tajo ojal canesu gancho cordon borde bajo parche zurcido bordado dobladillo
  resorte ribete vivo vuelo pliegue marrueco pasador encaje relleno lado ancho talle busto hilo remache brazo poto taco
  basta_`);
const PARTES_F = lista(`basta bastilla cintura manga pinza pretina costura entrepierna pierna rodilla cadera espalda sisa hebilla
  etiqueta rotura capucha huincha solapa charretera hombrera insignia trabilla cremallera punta blonda tabla presilla
  cinta aplicacion caida copa barba`);
const esParte = (n) => PARTES_M.has(n) || PARTES_F.has(n) || PARTES_M.has(singular(n)) || PARTES_F.has(singular(n));
// Trabajos que se entienden con solo nombrarlos.
const TRABAJO_SOLO = lista('basta bastilla dobladillo parche zurcido bordado ruedo pinza ojal');

// "arreglar", "hacer"… no dicen nada por sí solos: falta saber qué parte.
const VAGAS = lista(`arreglar cambiar poner coser hacer sacar quitar meter tomar pegar soltar subir bajar reparar componer
  colocar reemplazar modificar cortar abrir cerrar unir reforzar adaptar`);
const PRECISAS = lista(`achicar agrandar acortar alargar entallar angostar ensanchar ajustar parchar zurcir remendar forrar
  bordar tenir planchar descoser hilvanar entubar apretar confeccionar encoger recoger lavar limpiar rellenar renovar
  desmanchar ribetear hacer_pitillo`);
const CON_ENIE = { tenir: 'teñir' };

const FORMAS = {
  arreglo: 'arreglar', arreglos: 'arreglar', arregle: 'arreglar', arregla: 'arreglar', cambio: 'cambiar', cambios: 'cambiar',
  cambie: 'cambiar', ponga: 'poner', pongo: 'poner', haga: 'hacer', hago: 'hacer', achique: 'achicar', agrande: 'agrandar',
  acorte: 'acortar', alargue: 'alargar', suba: 'subir', subo: 'subir', baje: 'bajar', suelte: 'soltar', entalle: 'entallar',
  angoste: 'angostar', ensanche: 'ensanchar', ajuste: 'ajustar', ajustes: 'ajustar', zurza: 'zurcir', remiende: 'remendar',
  pegue: 'pegar', saque: 'sacar', quite: 'quitar', meta: 'meter', tome: 'tomar', forre: 'forrar', tina: 'tenir',
  planche: 'planchar', repare: 'reparar', reparacion: 'reparar', componga: 'componer', compostura: 'componer',
  refuerce: 'reforzar', entube: 'entubar', apriete: 'apretar', confeccion: 'confeccionar', confeccione: 'confeccionar',
  coloque: 'colocar', reemplace: 'reemplazar', limpie: 'limpiar', lave: 'lavar',
};
const DANOS = {
  roto: 'roto', rota: 'roto', rotos: 'roto', rotas: 'roto', descosido: 'descosido', descosida: 'descosido',
  descosidos: 'descosido', descosidas: 'descosido', rajado: 'rajado', rajada: 'rajado', gastado: 'gastado', gastada: 'gastado',
  quemado: 'quemado', quemada: 'quemado', suelto: 'suelto', suelta: 'suelto', sueltos: 'suelto',
};
const MALO = lista('malo mala malos malas roto rota rotos rotas descosido descosida suelto suelta sueltos quebrado quebrada gastado gastada');

function accion(n) {
  if (FORMAS[n]) return FORMAS[n];
  const m = n.match(/^(.+?[aei]r)(?:se)?(?:les?|las?|los?|se)?$/);
  if (!m) return null;
  return VAGAS.has(m[1]) || PRECISAS.has(m[1]) ? m[1] : null;
}

const TITULOS = {
  senora: 'Señora', sra: 'Señora', senor: 'Señor', sr: 'Señor', senorita: 'Señorita', srta: 'Señorita', don: 'Don',
  dona: 'Doña', caballero: 'Señor', joven: 'Joven', cliente: '', clienta: '',
  vecina: 'Vecina', vecino: 'Vecino', tia: 'Tía', tio: 'Tío', prima: 'Prima', primo: 'Primo', hermana: 'Hermana',
  hermano: 'Hermano', cunada: 'Cuñada', cunado: 'Cuñado', comadre: 'Comadre', compadre: 'Compadre', suegra: 'Suegra',
  profesora: 'Profesora', profesor: 'Profesor', profe: 'Profe', doctora: 'Doctora', doctor: 'Doctor', amiga: 'Amiga',
  amigo: 'Amigo', hija: 'Hija', hijo: 'Hijo', nieta: 'Nieta', nieto: 'Nieto', sobrina: 'Sobrina', sobrino: 'Sobrino',
  nuera: 'Nuera', yerno: 'Yerno', mama: 'Mamá', madrina: 'Madrina',
};
// Estos necesitan un nombre después; los demás ("la vecina") sirven solos.
const TITULO_PIDE_NOMBRE = lista('senora sra senor sr senorita srta don dona caballero joven cliente clienta');

const NOMBRES = lista(`claudia juana juanita maria marta martita rosa rosita ana anita carmen carmencita luisa lucia patricia paty pati
  gloria sonia sandra silvia monica veronica vero carolina caro daniela andrea paola pamela lorena marcela alejandra ale
  francisca fran camila javiera constanza coni catalina cata valentina sofia isabel isabella antonia florencia emilia
  martina fernanda gabriela gaby natalia nati tamara barbara karen karina katherine catherine yasna yessica jessica jenny
  jennifer nancy elizabeth elisabeth eliana elena helena elsa elba ester esther eva evelyn fabiola gladys graciela
  hilda ines ingrid irene irma jacqueline jeannette janet yaneth jimena ximena julia juliana laura leonor lidia
  liliana loreto lucy luz magdalena marcia margarita mariana marisol maritza mercedes miriam myriam mirta nelly nelida
  nora norma olga olivia pilar priscila raquel rebeca regina roxana rosario ruth sara silvana soledad susana teresa
  tere trinidad ursula vanessa victoria viviana yolanda zoila blanca violeta amanda agustina josefa josefina ignacia
  macarena rocio romina viviana cecilia ceci cristina cristi eugenia beatriz berta bernarda adriana aida alicia amalia
  amelia angela angelica aurora consuelo delia digna dina doris edith elvira emma erika estela filomena flor francesca
  genoveva georgina guillermina hortensia iris isidora clara clarita clotilde dolores domitila
  juan jose pedro pablo luis carlos jorge mario manuel francisco pancho miguel antonio ricardo roberto eduardo fernando
  sergio hector victor hugo rodrigo cristian christian marcelo andres daniel diego felipe sebastian nicolas matias
  ignacio javier alejandro gonzalo mauricio claudio patricio raul ramon rafael oscar omar pepe tito enrique ernesto
  esteban gabriel gustavo guillermo ivan jaime joaquin julio leonardo lorenzo lucas marcos martin nelson osvaldo rene
  ruben samuel santiago segundo tomas vicente walter bastian benjamin cristobal maximiliano alberto alfredo alvaro
  arturo cesar david edgardo emilio fabian joel german gilda jacinta yuri`);

const LLEGADA = lista(`llego llega llegaron trajo traje trae traen trajeron dejo dejaron recibi anota anotar anotame anote agrega
  agregar agregame registra registrar ingresa ingresar encargo mando mandaron`);
const ENTREGA = lista(`entregue entregado entregada entregados entregadas entrega entregamos entregale retiro retiraron`);
const PRECIO = lista(`precio precios vale valen valdria cuesta cuestan cobro cobra cobrar cobre cobrarle cobrale cobramos sale salen valor
  ponle pagar paga pago cobrarla`);

// Palabras que nunca son nombre de persona ni parte de un arreglo.
const COMUNES = lista(`a al ante con de del desde donde e el ella ellas ello ellos en entre es esa esas ese eso esos esta estaba estan este
  esto estos fue ha hacia hasta hay he la las le les lo los mas me mi mis muy ni no nos o para pero por porque pues que
  quien se si sin sobre son soy su sus tambien te tengo ti tiene tienen todo toda todos todas tu un una unas uno unos
  va van viene vino vinieron voy y ya yo cual cuales cuando cuanto cuanta cuantos cuantas como hoy ayer ahora manana recien aqui aca ahi
  alla alli otro otra otros otras nuevo nueva nuevos nuevas costura costuras trabajo trabajos arreglo prenda prendas
  ropa cosa cosas encargo pedido bolsa favor gracias bueno buena listo lista listos listas quiere queria necesita dijo
  pidio seria era eran sera ser estar tener tiene falta faltan debe deben hola oye asistente mira okay ok bien
  peso pesos mil luca lucas dia dias semana semanas mes meses ano anos lunes martes miercoles jueves viernes sabado
  domingo enero febrero marzo abril mayo junio julio_ agosto septiembre octubre noviembre diciembre proximo proxima
  pasado urgente apurado rato temprano tarde noche atras adelante abajo arriba dentro afuera color colores par
  paso pasa buscar retirar llevo lleva llevaron borra borrar borrame elimina eliminar quita anotado pendiente
  pendientes entregar entrego entregarlo entregarla entregarle segun igual solo solamente nada algo alguien
  hoy cancelar cancela olvidalo dejalo deshacer deshace dos tres cuatro cinco seis siete ocho nueve diez primera
  primero segunda segundo_ tercera ultima ultimo ambas ambos cada misma mismo parece creo digo osea entonces despues
  antes luego dile dime cambia cambiale corrige corregir ponle ponerle le senora nombre llama llamaba gusta cuenta plata`);

const esVerbo = (p) => /ó$/.test(p.crudo) || LLEGADA.has(p.n) || ENTREGA.has(p.n) || PRECIO.has(p.n);
const comun = (p) =>
  COMUNES.has(p.n) || esVerbo(p) || accion(p.n) || esPrenda(p.n) || esParte(p.n) || p.n in DANOS || p.n in TITULOS ||
  MALO.has(p.n) || /^\d+$/.test(p.n) || p.n === '$';

// ---------- Fechas ----------

const DIAS = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const MESES = {
  enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5, julio: 6, agosto: 7, septiembre: 8, setiembre: 8, octubre: 9,
  noviembre: 10, diciembre: 11,
};
export const aFecha = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const masDias = (hoy, n) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);

function leerFecha(ps, i, hoy) {
  const n = ps[i]?.n;
  if (n === 'hoy') return { fecha: aFecha(hoy), fin: i + 1 };
  if (n === 'pasado' && ps[i + 1]?.n === 'manana') return { fecha: aFecha(masDias(hoy, 2)), fin: i + 2 };
  if (n === 'manana') return { fecha: aFecha(masDias(hoy, 1)), fin: i + 1 };
  if (n in DIAS) {
    let fin = i + 1;
    // "viernes 15": manda el número.
    const num = leerNumero(ps, fin);
    if (num && num.valor <= 31 && !num.plata) {
      const f = leerFecha(ps, fin, hoy);
      if (f) return f;
    }
    if (/^proxim[oa]$/.test(ps[fin]?.n)) fin++;
    const salto = (DIAS[n] - hoy.getDay() + 7) % 7 || 7;
    return { fecha: aFecha(masDias(hoy, salto)), fin };
  }
  const num = n === 'primero' ? { valor: 1, fin: i + 1 } : leerNumero(ps, i);
  if (!num || num.plata) return null;
  const sig = ps[num.fin]?.n;
  if (/^dias?$/.test(sig)) return { fecha: aFecha(masDias(hoy, num.valor)), fin: num.fin + 1, plazo: true };
  if (/^semanas?$/.test(sig)) return { fecha: aFecha(masDias(hoy, num.valor * 7)), fin: num.fin + 1, plazo: true };
  if (num.valor < 1 || num.valor > 31) return null;
  let fin = num.fin;
  let mes = null;
  if (sig === 'de' && ps[fin + 1]?.n in MESES) {
    mes = MESES[ps[fin + 1].n];
    fin += 2;
  } else if (sig === 'mil' || sig === 'peso' || sig === 'pesos') return null;
  let d = new Date(hoy.getFullYear(), mes ?? hoy.getMonth(), num.valor);
  if (d < masDias(hoy, 0)) {
    d = mes === null
      ? new Date(hoy.getFullYear(), hoy.getMonth() + 1, num.valor)
      : new Date(hoy.getFullYear() + 1, mes, num.valor);
  }
  return { fecha: aFecha(d), fin };
}

const ANTES_DE_FECHA = lista(`para entregar entregarla entregarlo entregarle entrego buscar buscarla buscarlo retirar retirarla retirarlo
  necesita quiere`);
const RELLENO_FECHA = lista('el la este esta proximo proxima dia entregar entregarla entregarlo tener tenerlo tenerla en');

function buscarFecha(ps, uso, hoy) {
  for (let i = 0; i < ps.length; i++) {
    if (!ANTES_DE_FECHA.has(ps[i].n)) continue;
    let j = i + 1;
    while (j < ps.length && RELLENO_FECHA.has(ps[j].n)) j++;
    if (j >= ps.length) continue;
    const esDia = ps[j].n in DIAS || /^(hoy|manana|pasado)$/.test(ps[j].n);
    const conArticulo = /^(el|dia|en)$/.test(ps[j - 1].n);
    if (!esDia && !conArticulo) continue;
    const f = leerFecha(ps, j, hoy);
    if (!f || (ps[j - 1].n === 'en' && !esDia && !f.plazo)) continue;
    for (let k = i; k < f.fin; k++) uso[k] = 'fecha';
    return f.fecha;
  }
  return null;
}

// ---------- Precio ----------

function buscarPrecios(ps, uso, soloPrecio) {
  const precios = [];
  for (let i = 0; i < ps.length; i++) {
    if (uso[i]) continue;
    const num = leerNumero(ps, i);
    if (!num) continue;
    let { valor, fin } = num;
    const pesos = /^pesos?$/.test(ps[fin]?.n);
    let k = i - 1;
    while (k >= 0 && /^(en|a|de|son|por|es|unos|unas|como|cuesta|\$|le|la|lo|el|seria|serian|seran)$/.test(ps[k].n)) k--;
    const anunciado = k >= 0 && PRECIO.has(ps[k].n);
    const suelto = valor >= 500 && !(ps[fin] && (esPrenda(ps[fin].n) || esParte(ps[fin].n)));
    // "un pantalón" no es un precio; "uno" tampoco, salvo que se esté preguntando el precio.
    const articulo = fin === i + 1 && /^(un|una|uno)$/.test(ps[i].n);
    const signo = ps[i - 1]?.n === '$';
    if (valor > 0 && !(articulo && !pesos) && (num.plata || pesos || signo || anunciado || suelto || soloPrecio)) {
      // "me cobra cinco" quiere decir cinco mil.
      if (valor < 100) valor *= 1000;
      if (pesos) fin++;
      for (let j = signo ? i - 1 : i; j < fin; j++) uso[j] = 'precio';
      precios.push({ valor, pos: i });
    }
    i = Math.max(i, fin - 1);
  }
  return precios;
}

// ---------- Clienta ----------

function nombreDesde(ps, uso, i) {
  // Junta "Claudia", "María José Pérez"… hasta topar con una palabra que ya no es nombre.
  const partes = [];
  let j = i;
  while (j < ps.length && partes.length < 3 && !uso[j]) {
    const p = ps[j];
    if (j > i && p.corte) break;
    if (NOMBRES.has(p.n) ? false : comun(p)) break;
    if (partes.length && !NOMBRES.has(p.n) && (esColor(p.n) || esDetalle(p.n))) break;
    partes.push(mayuscula(p.crudo.toLowerCase()));
    j++;
  }
  return { partes, fin: j };
}

function buscarCliente(ps, uso, conocidos, permitirSuelto) {
  for (let i = 0; i < ps.length; i++) {
    if (uso[i] || !(ps[i].n in TITULOS)) continue;
    const titulo = TITULOS[ps[i].n];
    const { partes, fin } = nombreDesde(ps, uso, i + 1);
    let ultimo = fin;
    let lugar = '';
    // "la señora del almacén", "la vecina de la esquina"
    if (/^(de|del)$/.test(ps[fin]?.n) && !uso[fin]) {
      let j = fin + 1;
      while (/^(la|el|los|las)$/.test(ps[j]?.n)) j++;
      const p = ps[j];
      if (p && !uso[j] && !comun(p) && !esColor(p.n) && !esMaterial(p.n) && !NOMBRES.has(p.n)) {
        lugar = ps.slice(fin, j + 1).map((x) => x.crudo.toLowerCase()).join(' ');
        ultimo = j + 1;
      }
    }
    const vacio = !partes.length && !lugar;
    for (let k = i; k < ultimo; k++) uso[k] = 'cliente';
    if (vacio && TITULO_PIDE_NOMBRE.has(ps[i].n)) continue;
    const nombre = [titulo, ...partes, lugar].filter(Boolean).join(' ');
    return mayuscula(nombre);
  }

  if (!permitirSuelto) return null;
  let mejor = null;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (uso[i] || p.n.length < 3) continue;
    const conocido = conocidos.some((c) => c === p.n);
    const deLista = NOMBRES.has(p.n);
    if (comun(p) && !deLista) continue;
    const color = esColor(p.n) || esDetalle(p.n) || esMaterial(p.n);
    const antes = ps[i - 1];
    const { partes, fin } = nombreDesde(ps, uso, i);
    if (!partes.length) continue;
    const despues = ps[fin];
    const junto = /^(de|a|la|el|donde|para)$/.test(antes?.n);
    const verboDespues = despues && !despues.corte && (LLEGADA.has(despues.n) || /^(vino|paso|me|se|quiere|retiro)$/.test(despues.n));
    const verboAntes = antes && /^(llego|vino|paso|vinieron)$/.test(antes.n);
    let puntos = 0;
    if (deLista || conocido) puntos += 3;
    if (i > 0 && /^\p{Lu}/u.test(p.crudo) && !p.corte) puntos += 2;
    if (junto) puntos += 1;
    if (verboDespues || verboAntes) puntos += 2;
    if (color && !junto && !verboDespues && !verboAntes) puntos = 0;
    if (puntos >= 2 && (!mejor || puntos > mejor.puntos)) mejor = { puntos, i, fin, partes };
    i = Math.max(i, fin - 1);
  }
  if (!mejor) return null;
  for (let k = mejor.i; k < mejor.fin; k++) uso[k] = 'cliente';
  return mejor.partes.join(' ');
}

// ---------- Prendas ----------

const CANTIDADES = lista('un una unos unas dos tres cuatro cinco seis siete ocho nueve diez');

function finDescripcion(ps, uso, desde) {
  let j = desde;
  let ultimo = desde;
  while (j < ps.length && !uso[j]) {
    const p = ps[j];
    if (p.corte && !esColor(p.n)) break;
    // "un polerón rosa trajo…" es color; "el polerón Rosa Pérez" no lo consideramos.
    if (esColor(p.n) || esDetalle(p.n)) {
      j++;
      ultimo = j;
    } else if (p.n === 'color' && ps[j + 1] && !comun(ps[j + 1])) {
      j += 2;
      ultimo = j;
    } else if (p.n === 'de' && ps[j + 1]?.n === 'color' && ps[j + 2]) {
      j += 3;
      ultimo = j;
    } else if (p.n === 'de' && esMaterial(ps[j + 1]?.n ?? '')) {
      j += 2;
      ultimo = j;
    } else if (/^(y|con)$/.test(p.n) && esColor(ps[j + 1]?.n ?? '') && esColor(ps[j - 1]?.n ?? '')) {
      j += 2;
      ultimo = j;
    } else if (p.n === 'a' && /^(rayas|cuadros|cuadritos|lunares)$/.test(ps[j + 1]?.n)) {
      j += 2;
      ultimo = j;
    } else break;
  }
  return ultimo;
}

function tomarPrenda(ps, uso, i) {
  const fin = finDescripcion(ps, uso, i + 1);
  let inicio = i;
  let cantidad = '';
  const antes = ps[i - 1];
  if (antes && !uso[i - 1]) {
    if (CANTIDADES.has(antes.n) && !/^un[ao]?s?$/.test(antes.n)) cantidad = String(leerNumero(ps, i - 1)?.valor ?? '');
    else if (/^\d{1,2}$/.test(antes.n)) cantidad = antes.n;
    if (cantidad) inicio = i - 1;
  }
  for (let k = inicio; k < fin; k++) uso[k] = 'prenda';
  const texto = ps.slice(i, fin).map((p) => p.crudo.toLowerCase());
  return { texto: [cantidad, ...texto].filter(Boolean).join(' '), pos: i };
}

function buscarPrendas(ps, uso) {
  const prendas = [];
  for (let i = 0; i < ps.length; i++) {
    if (uso[i] || !esPrenda(ps[i].n)) continue;
    // "me traje un pantalón": ahí "traje" es verbo.
    if (ps[i].n === 'traje' && ps.some((p, k) => k > i && esPrenda(p.n)) && !/^(un|el|del|dos)$/.test(ps[i - 1]?.n)) continue;
    // "blue jeans", "traje de baño" quedan como una sola prenda.
    prendas.push(tomarPrenda(ps, uso, i));
  }
  return prendas;
}

// "trajo un cubrepiano": prenda que no conocemos, pero viene después de "un/una".
const GENERICAS = lista('costura costuras trabajo trabajos arreglo arreglos prenda prendas ropa cosa cosas encargo pedido bolsa');
function prendaDesconocida(ps, uso) {
  for (let i = 1; i < ps.length; i++) {
    if (uso[i] || !CANTIDADES.has(ps[i - 1].n) || uso[i - 1]) continue;
    const p = ps[i];
    if (GENERICAS.has(p.n) || comun(p) || p.n.length < 3) continue;
    return tomarPrenda(ps, uso, i);
  }
  return null;
}

// ---------- Arreglos ----------

const FIN_ARREGLO = lista(`para porque que pero es son esta estan ya ella el_ me gracias quiere necesita viene tiene dijo cuesta vale
  entregado entregada urgente hay se cobro precio sale trajo dejo llego pesos`);
const SOBRA_AL_FINAL = lista('de del a al un una unos unas el la los las y e en con le les lo por su sus mi o ese esa este esta');
const ARTICULOS = lista('el la los las un una unos unas su sus');

function buscarArreglos(ps, uso) {
  const arreglos = [];
  let vaga = false;

  const extender = (i) => {
    let j = i + 1;
    while (j < ps.length && !uso[j]) {
      const p = ps[j];
      if (p.corte && j > i + 1) break;
      if (FIN_ARREGLO.has(p.n)) break;
      if (accion(p.n) && !(esParte(p.n))) break;
      if (p.n === 'y') {
        let k = j + 1;
        while (ARTICULOS.has(ps[k]?.n)) k++;
        if (uso[k] || !ps[k] || !esParte(ps[k].n)) break;
      }
      j++;
    }
    while (j > i + 1 && SOBRA_AL_FINAL.has(ps[j - 1].n)) j--;
    return j;
  };
  const trozo = (a, b) => ps.slice(a, b).map((p) => p.crudo.toLowerCase()).join(' ');

  for (let i = 0; i < ps.length; i++) {
    if (uso[i]) continue;
    const verbo = accion(ps[i].n);
    if (verbo) {
      const fin = extender(i);
      const resto = trozo(i + 1, fin);
      const solo = PRECISAS.has(verbo);
      // "hacerle un vestido", "confeccionar cortinas": la prenda se hace nueva.
      let sig = i + 1;
      while (ARTICULOS.has(ps[sig]?.n)) sig++;
      const desdeCero = verbo === 'hacer' && !resto && uso[sig] === 'prenda';
      const sinNada = !resto || GENERICAS.has(sinTildes(resto).replace(/^(el|la|un|una|unos|unas|los|las) /, ''));
      if (sinNada && !solo && !desdeCero) {
        vaga = true;
        uso[i] = 'arreglo';
        continue;
      }
      // Se respeta "arreglo de cierre" tal como lo dijo; "arreglarle el cierre" queda "arreglar el cierre".
      const sustantivo = /^(arreglos?|cambios?|ajustes?|reparacion|compostura|confeccion)$/.test(ps[i].n) && /^(de|del)\b/.test(resto);
      const nombreVerbo = desdeCero ? 'confeccionar' : CON_ENIE[verbo] ?? verbo;
      const texto = [sustantivo ? ps[i].crudo.toLowerCase() : nombreVerbo, sinNada ? '' : resto].filter(Boolean).join(' ');
      for (let k = i; k < fin; k++) uso[k] = 'arreglo';
      arreglos.push({ texto, pos: i, ...rasgosArreglo(texto) });
      i = fin - 1;
    } else if (ps[i].n in DANOS && !esParte(ps[i - 1]?.n ?? '')) {
      const fin = extender(i);
      const texto = `arreglar lo ${DANOS[ps[i].n]}${fin > i + 1 ? ' ' + trozo(i + 1, fin) : ''}`;
      for (let k = i; k < fin; k++) uso[k] = 'arreglo';
      arreglos.push({ texto, pos: i, ...rasgosArreglo(texto) });
      i = fin - 1;
    }
  }

  // Partes nombradas sin verbo: "el cierre", "para basta", "tiro de cintura".
  for (let i = 0; i < ps.length; i++) {
    if (uso[i] || !esParte(ps[i].n) || GENERICAS.has(ps[i].n)) continue;
    const art = ps[i - 1];
    const conArticulo = art && ARTICULOS.has(art.n) && !uso[i - 1];
    let fin = i + 1;
    while (fin < ps.length && !uso[fin]) {
      if (MALO.has(ps[fin].n)) { fin++; break; }
      let k = fin;
      while (/^(de|del|la|el|los|las|y)$/.test(ps[k]?.n) && !uso[k]) k++;
      if (k > fin && k < ps.length && !uso[k] && esParte(ps[k].n)) fin = k + 1;
      else break;
    }
    // "con cierre" describe la prenda; "para cierre", "el cierre" o "basta" sí son trabajo.
    const esTrabajo = conArticulo || ps[i].corte || TRABAJO_SOLO.has(singular(ps[i].n)) || /^(para|por)$/.test(art?.n);
    if (arreglos.length && !esTrabajo) { i = fin - 1; continue; }
    const n = singular(ps[i].n);
    const plural = ps[i].n !== n;
    const femenina = PARTES_F.has(n);
    const articulo = plural ? (femenina ? 'las' : 'los') : femenina ? 'la' : 'el';
    let cuerpo = trozo(i, fin).replace(/ (malo|mala|malos|malas)$/, '');
    const texto = `${TRABAJO_SOLO.has(n) ? 'hacer' : 'arreglar'} ${articulo} ${cuerpo}`;
    for (let k = conArticulo ? i - 1 : i; k < fin; k++) uso[k] = 'arreglo';
    arreglos.push({ texto, pos: i, ...rasgosArreglo(texto) });
    i = fin - 1;
  }

  arreglos.sort((a, b) => a.pos - b.pos);
  return { arreglos: sinRepetir(arreglos), vaga };
}

// Si dice "arreglarle el cierre, hacer el cierre", es un solo arreglo.
function sinRepetir(arreglos) {
  const generico = (a) => /^(hacer|arreglar|reparar|componer)$/.test(a.accion);
  const salida = [];
  for (const a of arreglos) {
    const k = salida.findIndex(
      (b) => a.partes.length && a.partes.join() === b.partes.join() && (generico(a) || generico(b) || a.accion === b.accion),
    );
    if (k < 0) salida.push(a);
    else if (generico(salida[k]) && !generico(a)) salida[k] = { ...a, pos: salida[k].pos };
  }
  return salida;
}

// ---------- Rasgos para comparar con lo guardado ----------

export function rasgosArreglo(texto) {
  const ps = palabras(texto);
  return {
    accion: ps.map((p) => accion(p.n)).find(Boolean) ?? null,
    partes: [...new Set(ps.filter((p) => esParte(p.n)).map((p) => singular(p.n)))].sort(),
  };
}

export function rasgosPrenda(texto) {
  const ps = palabras(texto).filter((p) => !/^\d+$/.test(p.n) && !CANTIDADES.has(p.n));
  const base = ps.find((p) => esPrenda(p.n)) ?? ps[0];
  const n = base ? singular(base.n) : '';
  return {
    base: n === 'yin' ? 'jean' : n,
    colores: ps.filter((p) => esColor(p.n)).map((p) => singular(p.n).replace(/a$/, 'o')),
    femenina: PRENDAS_F.has(n) || (!PRENDAS_M.has(n) && /a$/.test(n)),
    plural: /^\d/.test(texto) || (base ? base.n !== n && /s$/.test(base.n) : false),
  };
}

export const nombresDe = (cliente) =>
  palabras(cliente).filter((p) => !(p.n in TITULOS && TITULO_PIDE_NOMBRE.has(p.n)) && !/^(de|del|la|el|los|las)$/.test(p.n)).map((p) => p.n);

export function mismaPersona(dicho, guardado) {
  const a = nombresDe(dicho);
  const b = nombresDe(guardado);
  if (!a.length || !b.length) return sinTildes(dicho) === sinTildes(guardado);
  return a.every((x) => b.some((y) => mismoNombre(x, y))) || b.every((y) => a.some((x) => mismoNombre(x, y)));
}

// ---------- Qué quiere hacer ----------

const hay = (ps, re) => re.test(' ' + ps.map((p) => p.n).join(' ') + ' ');

const PREGUNTA_CLARA = / (cuanto|cuanta|cuantas|cuantos|cuales|quien|quienes|que costuras?|que trabajos?|que prendas?) /;
const PREGUNTA_LEVE = / (cual|leeme|leelas|muestrame|lee|que tengo|que hay|que me falta|que falta|que tiene|que trajo|que dejo|que debo|que me queda|que queda|que arreglos?) /;

function intencion(ps, pregunta) {
  if (!ps.length) return 'nada';
  if (hay(ps, / (deshacer|deshace|deshaz|me equivoque|vuelve atras|volver atras) /)) return 'deshacer';
  if (hay(ps, / (ayuda|ayudame|que puedo decir|que puedo hacer|como funciona|como te uso) /)) return 'ayuda';

  const llegada = ps.some((p) => LLEGADA.has(p.n) && p.n !== 'traje') || hay(ps, / (vino con|a dejar|me traje) /);
  // En "trajo una costura que hay que arreglar" no se está preguntando nada:
  // con verbo de llegada, solo es pregunta si parte preguntando o si dice "qué trajo".
  const alInicio = PREGUNTA_CLARA.test(` ${ps.slice(0, 3).map((p) => p.n).join(' ')} `) || PREGUNTA_LEVE.test(` ${ps.slice(0, 2).map((p) => p.n).join(' ')} `);
  const queTrajo = ps.some((p, i) => p.crudo.toLowerCase() === 'qué' && (LLEGADA.has(ps[i + 1]?.n) || LLEGADA.has(ps[i + 2]?.n)));
  const consulta = llegada ? alInicio || queTrajo : PREGUNTA_CLARA.test(` ${ps.map((p) => p.n).join(' ')} `) || (!pregunta && hay(ps, PREGUNTA_LEVE));
  if (consulta) return 'consulta';
  // "llegó la señora Claudia a buscar su polerón" es entrega; "…lo pasa a buscar el viernes", no.
  if (hay(ps, / (vino|vinieron|paso|pasaron|llego|llegaron)( (?!con |viene |pasa |vuelve |para )\S+){0,5} a (buscar|retirar)\S* /)) return 'entrega';

  if (hay(ps, / (borra|borrar|borrame|borralo|borrala|elimina|eliminar|eliminala|eliminalo) /) || /^(quita|saca|cancela)$/.test(ps[0].n)) return 'borrar';
  if (llegada) return 'llegada';
  if (hay(ps, / (vino por|(se|me)( l[aeo]s?)? llevo|se( l[ao]s?)? llevaron|acabo de entregar|voy a entregar) /)) return 'entrega';
  if (hay(ps, / (hay que|tengo que|para) (entregar|hacer)\S* /) && !ps.some((p) => /^(entregue|entregad[oa]s?)$/.test(p.n))) return pregunta || !hay(ps, / tengo que /) ? 'datos' : 'consulta';
  if (ps.some((p, i) => ENTREGA.has(p.n) && !/^(para|fecha|dia)$/.test(ps[i - 1]?.n))) return 'entrega';
  if (hay(ps, / (pendientes?|mis costuras|lista de costuras|la lista|las costuras) /) && !pregunta) return 'consulta';
  if (ps.some((p) => PRECIO.has(p.n))) return 'precio';
  return 'datos';
}

// ---------- Todo junto ----------

// `opciones.conocidos`: nombres ya guardados. `opciones.pregunta`: lo que el asistente acaba de preguntar.
export function entender(texto, { hoy = new Date(), conocidos = [], pregunta = null } = {}) {
  const ps = palabras(texto);
  const uso = new Array(ps.length).fill(null);
  const tipo = intencion(ps, pregunta);

  const fecha = buscarFecha(ps, uso, hoy);
  const precios = buscarPrecios(ps, uso, pregunta === 'precio');
  let cliente = buscarCliente(ps, uso, conocidos, false);
  const prendas = buscarPrendas(ps, uso);
  if (!cliente) cliente = buscarCliente(ps, uso, conocidos, true);
  const { arreglos, vaga } = buscarArreglos(ps, uso);
  if (!prendas.length && (tipo === 'llegada' || tipo === 'datos') && pregunta !== 'precio') {
    const otra = prendaDesconocida(ps, uso);
    if (otra) prendas.push(otra);
  }

  const cadaUno = hay(ps, / cada un[oa] /);
  const n = ps.map((p) => p.n);
  return {
    tipo,
    texto,
    ps,
    cliente,
    prendas,
    arreglos,
    vaga,
    precios,
    precio: precios.length ? precios.at(-1).valor : null,
    fecha,
    piezas: armarPiezas(prendas, arreglos, precios, cadaUno),
    cadaUno,
    todas: hay(ps, / (todo|todas|todos|ambas|ambos) /),
    si: /^(si|sip|ya|claro|dale|correcto|exacto|obvio|bueno|ok|okay|eso|esa|ese)$/.test(n[0] ?? ''),
    no: /^(no|nop|nones)$/.test(n[0] ?? ''),
    cancela: hay(ps, / (cancelar|cancela|cancelalo|olvidalo|olvidate|dejalo|dejala|no importa|nada mas) /) && ps.length <= 5,
    noSabe: hay(ps, / (no se|no lo se|no me acuerdo|no me dijo|ni idea) /),
  };
}

const unir = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);

export const cantidadDe = (prenda) => Number(prenda.match(/^\d+(?= )/)?.[0] ?? 1);

// Reparte arreglos y precios entre las prendas según el orden en que se dijeron.
function armarPiezas(prendas, arreglos, precios, cadaUno) {
  if (!prendas.length) {
    if (!arreglos.length) return [];
    return [{ prenda: null, arreglo: unir(arreglos.map((a) => a.texto)), precio: precios.at(-1)?.valor ?? null }];
  }
  const piezas = prendas.map((p) => ({ prenda: p.texto, pos: p.pos, arreglos: [], precio: null }));
  if (piezas.length === 1) {
    piezas[0].arreglos = arreglos.map((a) => a.texto);
    piezas[0].precio = precios.at(-1)?.valor ?? null;
  } else if (arreglos.length) {
    const arregloPrimero = arreglos[0].pos < piezas[0].pos;
    for (const a of arreglos) {
      if (arregloPrimero) {
        const sig = piezas.find((p) => p.pos > a.pos) ?? piezas.at(-1);
        sig.arreglos.push(a.texto);
      } else {
        const k = piezas.findLastIndex((p) => p.pos < a.pos);
        piezas[k].arreglos.push(a.texto);
        // "un pantalón y una falda para hacerles la basta": vale para las dos.
        for (let j = k - 1; j >= 0 && !piezas[j].arreglos.length; j--) piezas[j].comparte = k;
      }
    }
    for (const p of piezas) if (p.comparte !== undefined && !p.arreglos.length) p.arreglos = [...piezas[p.comparte].arreglos];
    if (arregloPrimero) {
      for (let j = 1; j < piezas.length; j++) if (!piezas[j].arreglos.length) piezas[j].arreglos = [...piezas[j - 1].arreglos];
    }
  }
  if (piezas.length > 1 && precios.length === piezas.length) piezas.forEach((p, k) => (p.precio = precios[k].valor));
  // "tres pantalones a 3 mil cada uno": se guarda el total de lo que hay que cobrar.
  if (cadaUno && precios.length === 1) for (const p of piezas) p.precio = precios[0].valor * cantidadDe(p.prenda);
  return piezas.map((p) => ({ prenda: p.prenda, arreglo: p.arreglos.length ? unir(p.arreglos) : null, precio: p.precio }));
}

// Lo que queda de una respuesta corta después de sacar el relleno: "es un cubrepiano" → "cubrepiano".
export function respuestaLibre(texto, campo) {
  const ps = palabras(texto);
  const relleno = campo === 'cliente'
    ? /^(es|era|seria|son|de|del|la|el|una|un|a|mi|se|llama|para|que|nombre|su|eh|em|este|bueno|ah|trajo|lo)$/
    : campo === 'prenda'
      ? /^(es|era|seria|son|un|una|unos|unas|la|el|trajo|de|se|trata|eh|em|bueno|ah|que|lo)$/
      : /^(es|era|seria|son|hay|tengo|que|quiere|para|por|eh|em|bueno|ah|le|se|trata|lo|de)$/;
  let i = 0;
  while (i < ps.length && relleno.test(ps[i].n) && !/^queden?$/.test(ps[i + 1]?.n)) i++;
  const resto = ps.slice(i).map((p) => p.crudo.toLowerCase());
  while (resto.length && /^(gracias|po|favor|por|ya)$/.test(sinTildes(resto.at(-1)))) resto.pop();
  if (!resto.length) return null;
  return campo === 'cliente' ? resto.slice(0, 4).map((w) => (/^(de|del|la|el|los|las)$/.test(w) ? w : mayuscula(w))).join(' ') : resto.join(' ');
}

export const COLOR_TELA = {
  gris: '#8e949c', negro: '#23242a', blanco: '#ffffff', azul: '#2f56b0', celeste: '#8cc3ec', verde: '#2f8a4e', rojo: '#c92a2f',
  rosado: '#f09ab8', rosa: '#f09ab8', amarillo: '#f3cf3a', naranjo: '#ec7f26', naranja: '#ec7f26', anaranjado: '#ec7f26',
  cafe: '#744a2c', beige: '#dcc7a1', crema: '#f2e6c8', morado: '#6d3f9e', lila: '#b99adb', violeta: '#7a48b5', burdeo: '#6e1a2e',
  burdeos: '#6e1a2e', vino: '#6e1a2e', fucsia: '#d92a82', calipso: '#1fb2bd', turquesa: '#25b5a8', dorado: '#c79a35',
  plateado: '#c3c8cf', mostaza: '#cf9a1f', marengo: '#4c5157', marron: '#744a2c', crudo: '#ece2cc', caqui: '#a4996b', kaki: '#a4996b',
  coral: '#f2705c', salmon: '#f29a83', petroleo: '#1c5364',
};

// Color para el retazo de tela que se muestra junto a cada costura.
export function colorDe(prenda) {
  const ps = palabras(prenda);
  const k = ps.findIndex((p) => COLOR_TELA[p.n] || COLOR_TELA[p.n.replace(/a$/, 'o')]);
  if (k < 0) return ps.some((p) => /^(mezclilla|jeans?|yin)$/.test(p.n)) ? '#4a6a94' : null;
  const color = COLOR_TELA[ps[k].n] ?? COLOR_TELA[ps[k].n.replace(/a$/, 'o')];
  const tono = ps[k + 1]?.n ?? '';
  if (/^(marino|oscur)/.test(tono)) return mezclar(color, '#0c0f1c', 0.5);
  if (/^clar/.test(tono)) return mezclar(color, '#ffffff', 0.45);
  return color;
}

function mezclar(a, b, t) {
  const c = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [c(a), c(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
