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
  nuera: 'Nuera', yerno: 'Yerno', mama: 'Mamá', papa: 'Papá', madrina: 'Madrina', padrino: 'Padrino', esposa: 'Esposa',
  esposo: 'Esposo', marido: 'Marido', polola: 'Polola', pololo: 'Pololo', abuela: 'Abuela', abuelo: 'Abuelo',
  companera: 'Compañera', companero: 'Compañero', conocida: 'Conocida', conocido: 'Conocido', jefa: 'Jefa', jefe: 'Jefe',
  duena: 'Dueña', dueno: 'Dueño', secretaria: 'Secretaria', ahijada: 'Ahijada', ahijado: 'Ahijado',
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
  pidio seria era eran holi alo buenas buenos buen dias tardes noches estas estoy toy tal chao chau adios feliz contenta contento cansada cansado mal chiste chistes tonto tonta sabes sabe cuentame habla hablas verdad sera ser estar tener tiene falta faltan debe deben hola oye asistente mira okay ok bien
  peso pesos mil luca lucas dia dias semana semanas mes meses ano anos lunes martes miercoles jueves viernes sabado
  domingo enero febrero marzo abril mayo junio julio_ agosto septiembre octubre noviembre diciembre proximo proxima
  pasado urgente apurado rato temprano tarde noche atras adelante abajo arriba dentro afuera color colores par
  paso pasa buscar retirar llevo lleva llevaron borra borrar borrame elimina eliminar quita anotado pendiente
  pendientes entregar entrego entregarlo entregarla entregarle segun igual solo solamente nada nadie algo alguien
  hoy cancelar cancela olvidalo dejalo deshacer deshace dos tres cuatro cinco seis siete ocho nueve diez primera
  primero segunda segundo_ tercera ultima ultimo ambas ambos cada misma mismo parece creo digo osea entonces despues
  antes luego dile dime parte hace anteayer antier perdon perdona equivocaste total junto juntos juntas cambia cambiale corrige corregir ponle ponerle le senora nombre llama llamaba gusta cuenta plata`);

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

// Día en que llegó, si no fue hoy: "llegó ayer", "la trajo hace tres días", "llegó el lunes".
// `deuda`: "quedó debiendo 4 mil el viernes", "me debe 5 mil del 20 de octubre" también son días que ya pasaron.
function buscarLlegada(ps, uso, hoy, deuda) {
  const marcar = (desde, fin, fecha) => {
    for (let k = desde; k < fin; k++) uso[k] = 'fecha';
    return aFecha(fecha);
  };
  for (let i = 0; i < ps.length; i++) {
    const n = ps[i].n;
    if (/^(anteayer|antier)$/.test(n)) return marcar(i, i + 1, masDias(hoy, -2));
    if (n === 'ayer') return ps[i - 2]?.n === 'antes' ? marcar(i - 2, i + 1, masDias(hoy, -2)) : marcar(i, i + 1, masDias(hoy, -1));
    if (n === 'hace') {
      const num = leerNumero(ps, i + 1);
      const unidad = num && ps[num.fin]?.n;
      if (/^dias?$/.test(unidad)) return marcar(i, num.fin + 1, masDias(hoy, -num.valor));
      if (/^semanas?$/.test(unidad)) return marcar(i, num.fin + 1, masDias(hoy, -7 * num.valor));
      if (/^mes(es)?$/.test(unidad)) return marcar(i, num.fin + 1, new Date(hoy.getFullYear(), hoy.getMonth() - num.valor, hoy.getDate()));
      if (/^anos?$/.test(unidad)) return marcar(i, num.fin + 1, new Date(hoy.getFullYear() - num.valor, hoy.getMonth(), hoy.getDate()));
    }
    if (/^(semana|mes|ano)$/.test(n) && ps[i + 1]?.n === 'pasad' + (n === 'semana' ? 'a' : 'o')) {
      return marcar(i, i + 2, n === 'semana' ? masDias(hoy, -7) : n === 'mes' ? new Date(hoy.getFullYear(), hoy.getMonth() - 1, hoy.getDate()) : new Date(hoy.getFullYear() - 1, hoy.getMonth(), hoy.getDate()));
    }
    if (n === 'desde' && ps[i + 1]?.n in MESES) {
      const mes = MESES[ps[i + 1].n];
      return marcar(i, i + 2, new Date(hoy.getFullYear() - (mes > hoy.getMonth()), mes, 1));
    }
    const ya = /^(llego|llegaron|trajo|trajeron|dejo|dejaron|vino|desde)$/.test(n) || deuda?.quedo;
    if ((ya && ps[i + 1]?.n === 'el') || (deuda && ps[i + 1]?.n === 'del')) {
      const f = leerFecha(ps, i + 2, hoy);
      if (!f || f.plazo) continue;
      // Llegó, así que ya pasó: el lunes o el 15 más recientes.
      const [y, m, d] = f.fecha.split('-').map(Number);
      let dia = new Date(y, m - 1, d);
      if (dia > hoy) dia = ps[i + 2].n in DIAS && f.fin === i + 3 ? masDias(dia, -7) : new Date(y, m - (ps[f.fin - 1].n in MESES ? 13 : 2), d);
      if (dia <= hoy) return marcar(i + 1, f.fin, dia);
    }
  }
  return null;
}

// Una fecha dicha sola: "el lunes", "al 15 de enero".
export function fechaEn(texto, hoy) {
  const ps = palabras(texto);
  for (let i = 0; i < ps.length; i++) {
    const f = leerFecha(ps, i, hoy);
    if (f) return f.fecha;
  }
  return null;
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

// "las tres cosas", "los dos": de cuántas prendas habla. "los 2 pantalones" no cuenta, porque nombra cuáles.
function buscarCuantas(ps) {
  for (let i = 0; i < ps.length - 1; i++) {
    if (!/^(las|los)$/.test(ps[i].n)) continue;
    const num = CANTIDADES.has(ps[i + 1].n) || /^\d{1,2}$/.test(ps[i + 1].n) ? leerNumero(ps, i + 1) : null;
    if (num && num.valor > 1 && !num.plata && num.valor <= 20 && !esPrenda(ps[num.fin]?.n ?? '')) return num.valor;
  }
  return null;
}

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
    const anunciado = k >= 0 && (PRECIO.has(ps[k].n) || DE_DEUDA.test(ps[k].n));
    const suelto = valor >= 500 && !(ps[fin] && (esPrenda(ps[fin].n) || esParte(ps[fin].n)));
    // "un pantalón" no es un precio; "uno" tampoco, salvo que se esté preguntando el precio.
    const articulo = fin === i + 1 && /^(un|una|uno)$/.test(ps[i].n);
    const signo = ps[i - 1]?.n === '$';
    // En "las 3 cosas" o "los 2 pantalones" el número está contando prendas.
    const cuenta = valor <= 20 && !num.plata && !pesos && !signo &&
      (/^(las|los)$/.test(ps[i - 1]?.n) || (ps[fin] && (GENERICAS.has(ps[fin].n) || esPrenda(ps[fin].n))));
    if (valor > 0 && !cuenta && !(articulo && !pesos) && (num.plata || pesos || signo || anunciado || suelto || soloPrecio)) {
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

const minuscula = (t) => t[0].toLowerCase() + t.slice(1);
const pareceNombre = (p) => NOMBRES.has(p.n) || (/^\p{Lu}/u.test(p.crudo) && !comun(p));

// Lee a la persona que parte en un título: "señora Claudia", "vecina del frente", "amigo del señor Claudio",
// "hija de la señora Rosa". Lo que viene después de "de" puede ser otra persona o un lugar.
// "vecina al frente", "el señor de la esquina"
const LUGAR = /^((de )?(al (frente|lado|fondo)|enfrente|a la vuelta)|de (la (esquina|vuelta)|arriba|abajo))(?= |$)/;
// "la señora Ana que hace dos días trajo…" es una fecha, no un oficio.
const haceTiempo = (ps, i) => ps[i].n === 'hace' && Boolean(leerNumero(ps, i + 1) || /^(mucho|poco|unos|unas|rato|tiempo|un|una)$/.test(ps[i + 1]?.n));
const DESCRIBE = /^(vende|vive|trabaja|atiende|arrienda|cuida|limpia|hace|estudia|canta|corta)$/;
const FIN_DE_DESCRIPCION = /^(me|te|le|les|con|debe|debia|para|pago|abono|quedo|dejo|trajo|llego|vino|quiere|ya|no|y|desde|hoy|ayer|\d+)$/;
function personaEn(ps, uso, i) {
  const esRelacion = !TITULO_PIDE_NOMBRE.has(ps[i].n);
  const { partes, fin } = nombreDesde(ps, uso, i + 1);
  let ultimo = fin;
  let cola = '';
  let conPersona = false;
  const lugar = !uso[fin] && ps.slice(fin, fin + 4).map((x) => x.n).join(' ').match(LUGAR);
  if (lugar) {
    ultimo = fin + lugar[0].split(' ').length;
    cola = ps.slice(fin, ultimo).map((x) => x.crudo.toLowerCase()).join(' ');
  } else if (/^(de|del)$/.test(ps[fin]?.n) && !uso[fin]) {
    let j = fin + 1;
    while (/^(la|el|los|las|mi|su)$/.test(ps[j]?.n)) j++;
    const p = ps[j];
    const enlace = ps.slice(fin, j).map((x) => x.crudo.toLowerCase()).join(' ');
    if (p && !uso[j]) {
      if (p.n in TITULOS && (esRelacion || !partes.length)) {
        const otra = personaEn(ps, uso, j);
        if (otra.texto) {
          cola = `${enlace} ${minuscula(otra.texto)}`;
          ultimo = otra.fin;
          conPersona = true;
        }
      } else if (pareceNombre(p) && (esRelacion || !partes.length)) {
        const nombre = nombreDesde(ps, uso, j);
        cola = `${enlace} ${nombre.partes.join(' ')}`;
        ultimo = nombre.fin;
        conPersona = true;
      } else if (!comun(p) && !esColor(p.n) && !esMaterial(p.n) && !NOMBRES.has(p.n)) {
        cola = `${enlace} ${p.crudo.toLowerCase()}`;
        ultimo = j + 1;
      }
    }
  }
  // "la señora que vende pan", "la vecina que vive al frente"
  if (!cola && ps[ultimo]?.n === 'que' && DESCRIBE.test(ps[ultimo + 1]?.n ?? '') && !uso[ultimo] && !haceTiempo(ps, ultimo + 1)) {
    let j = ultimo + 2;
    while (j < ps.length && j < ultimo + 7 && !uso[j] && !ps[j].corte && !FIN_DE_DESCRIPCION.test(ps[j].n)) j++;
    cola = ps.slice(ultimo, j).map((x) => x.crudo.toLowerCase()).join(' ');
    ultimo = j;
  }
  const vacia = !partes.length && !cola && !esRelacion;
  const texto = vacia ? '' : mayuscula([TITULOS[ps[i].n], ...partes, cola].filter(Boolean).join(' '));
  return { texto, fin: ultimo, conNombre: partes.length > 0, conPersona };
}

function buscarCliente(ps, uso, conocidos, permitirSuelto, conLugar = false) {
  for (let i = 0; i < ps.length; i++) {
    if (uso[i] || !(ps[i].n in TITULOS)) continue;
    let { texto, fin, conNombre, conPersona } = personaEn(ps, uso, i);
    let inicio = i;
    if (texto && conNombre && !conPersona) {
      // "señora Maggie, vecina del frente"
      let j = fin;
      while (/^(la|el|una|un|que|es)$/.test(ps[j]?.n) && !uso[j]) j++;
      if (ps[j] && !uso[j] && TITULOS[ps[j].n] && !TITULO_PIDE_NOMBRE.has(ps[j].n)) {
        const otra = personaEn(ps, uso, j);
        texto = `${texto}, ${minuscula(otra.texto)}`;
        fin = otra.fin;
      }
    }
    if (!conNombre && texto && !TITULO_PIDE_NOMBRE.has(ps[i].n)) {
      // "Pedro, el amigo de don Claudio" o "el amigo de don Claudio que se llama Pedro"
      let k = i - 1;
      while (/^(el|la|un|una)$/.test(ps[k]?.n)) k--;
      const nombre = [];
      // Al empezar la frase todo va con mayúscula: ahí un nombre desconocido necesita la coma.
      const esNombre = (p, m) => NOMBRES.has(p.n) || (pareceNombre(p) && (m > 0 || ps[m + 1].corte));
      while (k >= 0 && !uso[k] && esNombre(ps[k], k) && nombre.length < 3) nombre.unshift(ps[k--]);
      if (nombre.length) inicio = k + 1;
      else {
        let j = fin;
        while (/^(que|se)$/.test(ps[j]?.n)) j++;
        if (/^llam(a|ado|ada)$/.test(ps[j]?.n)) {
          const despues = nombreDesde(ps, uso, j + 1);
          if (despues.partes.length) {
            nombre.push(...ps.slice(j + 1, despues.fin));
            fin = despues.fin;
          }
        }
      }
      if (nombre.length) texto = `${nombre.map((p) => mayuscula(p.crudo.toLowerCase())).join(' ')}, ${minuscula(texto)}`;
    }
    for (let k = inicio; k < fin; k++) uso[k] = 'cliente';
    if (texto) return texto;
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
    let previa = i - 1;
    while (uso[previa] === 'fecha') previa--; // "llegó el lunes Rosa"
    const antes = ps[previa];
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
    if (color && !conLugar && !junto && !verboDespues && !verboAntes) puntos = 0;
    if (puntos >= 2 && (!mejor || puntos > mejor.puntos)) mejor = { puntos, i, fin, partes };
    i = Math.max(i, fin - 1);
  }
  if (!mejor) return null;
  // "la Juanita del almacén": al hablar de deudas no hay prendas con que confundirlo.
  let cola = '';
  const lugar = ps[mejor.fin + 1];
  if (conLugar && /^(de|del)$/.test(ps[mejor.fin]?.n) && lugar && !uso[mejor.fin + 1] && !comun(lugar) && !/^\d/.test(lugar.n)) {
    cola = ` ${ps[mejor.fin].n} ${pareceNombre(lugar) ? mayuscula(lugar.crudo) : lugar.crudo.toLowerCase()}`;
    mejor.fin += 2;
  }
  for (let k = mejor.i; k < mejor.fin; k++) uso[k] = 'cliente';
  return mejor.partes.join(' ') + cola;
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
  return { arreglos: sinRepetir(arreglos, uso), vaga };
}

// Si dice "arreglarle el cierre, hacer el cierre", es un solo arreglo.
function sinRepetir(arreglos, uso) {
  // "una falda para basta y un pantalón para basta": son dos trabajos, uno de cada prenda.
  const otraPrenda = (a, b) => {
    const varias = uso.filter((u, i) => u === 'prenda' && uso[i - 1] !== 'prenda').length > 1;
    return varias && uso.slice(Math.min(a.pos, b.pos), Math.max(a.pos, b.pos)).includes('prenda');
  };
  const generico = (a) => /^(hacer|arreglar|reparar|componer)$/.test(a.accion);
  const salida = [];
  for (const a of arreglos) {
    const k = salida.findIndex(
      (b) => a.partes.length && a.partes.join() === b.partes.join() && (generico(a) || generico(b) || a.accion === b.accion) && !otraPrenda(a, b),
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

// "Amigo del señor Claudio" → relación "amigo", y de quién: "claudio".
function partirPersona(texto) {
  const ps = palabras(texto);
  const corte = ps.findIndex((p, i) => i > 0 && /^(de|del)$/.test(p.n));
  const antes = corte < 0 ? ps : ps.slice(0, corte);
  const despues = corte < 0 ? [] : ps.slice(corte + 1);
  return {
    relacion: antes.filter((p) => p.n in TITULOS && !TITULO_PIDE_NOMBRE.has(p.n)).map((p) => p.n).join(' '),
    nombres: antes.filter((p) => !(p.n in TITULOS)).map((p) => p.n),
    de: despues.filter((p) => !TITULO_PIDE_NOMBRE.has(p.n) && !/^(de|del|la|el|los|las|mi|su)$/.test(p.n)).map((p) => p.n),
  };
}

// "Amigo de don Claudio", "Vecina del frente": no trae el nombre propio.
export const soloRelacion = (nombre) => !partirPersona(nombre).nombres.length;

export function mismaPersona(dicho, guardado) {
  const a = partirPersona(dicho);
  const b = partirPersona(guardado);
  const calzan = (x, y) => x.every((p) => y.some((q) => mismoNombre(p, q))) || y.every((q) => x.some((p) => mismoNombre(p, q)));
  const mismoDe = !a.de.length || !b.de.length || calzan(a.de, b.de);
  if (a.nombres.length && b.nombres.length) return mismoDe && calzan(a.nombres, b.nombres);
  // El señor Claudio y el amigo del señor Claudio son personas distintas.
  if (a.relacion !== b.relacion) return false;
  if (a.relacion) return mismoDe;
  return a.de.length && b.de.length ? mismoDe : sinTildes(dicho) === sinTildes(guardado);
}

// ---------- Qué quiere hacer ----------

const hay = (ps, re) => re.test(' ' + ps.map((p) => p.n).join(' ') + ' ');

const PREGUNTA_CLARA = / (cuanto|cuanta|cuantas|cuantos|cuales|quien|quienes|que costuras?|que trabajos?|que prendas?) /;
const PREGUNTA_LEVE = / (cual|leeme|leelas|muestrame|lee|que tengo|que hay|que me falta|que falta|que tiene|que trajo|que dejo|que debo|que me queda|que queda|que arreglos?) /;

// "¿desde cuándo tengo…?", "¿cuándo llegó…?", "¿qué llegó ayer?", "¿cuál es la más antigua?"
const DESDE_CUANDO = / (desde cuando|desde que (fecha|dia)|en que (fecha|dia)|hace cuanto|cuanto tiempo|(cuando|que dia|que fecha)( me)? (llego|trajo|trajeron|dejo|dejaron|vino)|mas antiguas?|mas viejas?) /;
export const QUE_LLEGO = /^ ((oye|dime|hola|y) )?(que|cuales?|cuantas?)( costuras?| cosas?| trabajos?| prendas?)?( me)? (llego|llegaron|trajeron|dejaron|anote|anotamos)( \S+)? (hoy|ayer|anteayer|semana) /;
export const preguntaLlegada = (ps) => hay(ps, DESDE_CUANDO) || hay(ps, QUE_LLEGO);

function intencion(ps, pregunta) {
  if (!ps.length) return 'nada';
  if (hay(ps, / (deshacer|deshace|deshaz|vuelve atras|volver atras) /) || (hay(ps, / me equivoque /) && ps.length <= 3)) return 'deshacer';
  if (preguntaLlegada(ps)) return 'consulta';
  if (hay(ps, / (ayuda|ayudame|que puedo decir|que puedo hacer|que puedes hacer|que sabes hacer|me puedes ayudar|para que sirves|como funciona|como te uso) /)) return 'ayuda';

  const llegada = ps.some((p) => LLEGADA.has(p.n) && p.n !== 'traje') || hay(ps, / (vino con|a dejar|me traje) /);
  // En "trajo una costura que hay que arreglar" no se está preguntando nada:
  // con verbo de llegada, solo es pregunta si parte preguntando o si dice "qué trajo".
  const alInicio = PREGUNTA_CLARA.test(` ${ps.slice(0, 3).map((p) => p.n).join(' ')} `) || PREGUNTA_LEVE.test(` ${ps.slice(0, 2).map((p) => p.n).join(' ')} `);
  const queTrajo = ps.some((p, i) => p.crudo.toLowerCase() === 'qué' && (LLEGADA.has(ps[i + 1]?.n) || LLEGADA.has(ps[i + 2]?.n)));
  const consulta = llegada ? alInicio || queTrajo : PREGUNTA_CLARA.test(` ${ps.map((p) => p.n).join(' ')} `) || (!pregunta && hay(ps, PREGUNTA_LEVE));
  if (consulta) return 'consulta';
  // "llegó la señora Claudia a buscar su polerón" es entrega; "…lo pasa a buscar el viernes", no.
  if (hay(ps, / (vino|vinieron|paso|pasaron|llego|llegaron)( (?!con |viene |pasa |vuelve |para )\S+){0,10} a (buscar|retirar)\S* /)) return 'entrega';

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

  const deuda = leerDeuda(ps);
  const desde = buscarLlegada(ps, uso, hoy, deuda);
  const fecha = buscarFecha(ps, uso, hoy);
  const precios = buscarPrecios(ps, uso, pregunta === 'precio');
  let cliente = buscarCliente(ps, uso, conocidos, false);
  const prendas = buscarPrendas(ps, uso);
  if (!cliente) cliente = buscarCliente(ps, uso, conocidos, true, Boolean(deuda));
  const { arreglos, vaga } = buscarArreglos(ps, uso);
  // Una palabra rara solo es una prenda si se está hablando de una costura ("cómo se hace una torta", no).
  if (!prendas.length && !deuda?.segura && (tipo === 'llegada' || (tipo === 'datos' && (pregunta || cliente || arreglos.length))) && pregunta !== 'precio') {
    const otra = prendaDesconocida(ps, uso);
    if (otra) prendas.push({ ...otra, desconocida: true });
  }

  const cadaUno = hay(ps, / cada un[oa] /) && !hay(ps, / no (son |es |era |eran )?(por |a )?cada un[oa] /);
  const cuantas = buscarCuantas(ps);
  // "por todo", "en total", "las tres cosas": un solo precio para todas las prendas.
  const porTodo = !cadaUno && (cuantas !== null || hay(ps, / (total|todo|juntos|juntas|por todas|por todos) /));
  const { piezas, total, duda } = armarPiezas(prendas, arreglos, precios, cadaUno, porTodo);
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
    desde,
    piezas,
    total,
    cadaUno,
    deuda,
    porTodo,
    cuantas,
    duda,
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
function armarPiezas(prendas, arreglos, precios, cadaUno, porTodo) {
  if (!prendas.length) {
    if (!arreglos.length) return { piezas: [], total: null, duda: null };
    return { piezas: [{ prenda: null, arreglo: unir(arreglos.map((a) => a.texto)), precio: precios.at(-1)?.valor ?? null }], total: null, duda: null };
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
  // Un solo precio para varias prendas. En medio de la frase es de la prenda recién nombrada;
  // al final no se sabe si es por todo o por la última, así que queda en duda para preguntarlo.
  let total = null;
  let duda = null;
  if (piezas.length > 1 && precios.length === 1 && !cadaUno) {
    const { valor, pos } = precios[0];
    const anterior = piezas.findLast((p) => p.pos < pos);
    if (porTodo || !anterior) total = valor;
    else if (anterior === piezas.at(-1)) duda = valor;
    else anterior.precio = valor;
  }
  return { piezas: piezas.map((p) => ({ prenda: p.prenda, arreglo: p.arreglos.length ? unir(p.arreglos) : null, precio: p.precio })), total, duda };
}

const CAMPOS = {
  nombre: 'cliente', nombres: 'cliente', clienta: 'cliente', cliente: 'cliente', persona: 'cliente', dueno: 'cliente', duena: 'cliente',
  prenda: 'prenda', arreglo: 'arreglo', trabajo: 'arreglo', precio: 'precio', valor: 'precio', monto: 'precio',
  fecha: 'fecha', dia: 'fecha', plazo: 'fecha',
};
const VERBO_CAMBIO = /^(cambi(a|e|o|ar|emos|ame|ale|ales|alo|ala|arle|aselo|asela)|corr(ige|egir|ija|igeme|igele|igelo|igela|egirle)|modific(a|ar|ale|arle)|edit(a|ar|ale|alo|arle)|actualiz(a|ar|ale)|pon(le|er|erle|ga|gale)?|arregl(ar?|ale|ame))$/;

// Entiende una corrección: qué dato cambiar, de cuál costura (`viejo`) y qué poner (`nuevo`).
export function leerCambio(texto) {
  const ps = palabras(texto);
  const chicas = /^(el|la|los|las|le|me|su|al|a|de|del|por|favor|ese|esa|este|esta)$/;
  let j = -1;
  const v = ps.findIndex((p) => VERBO_CAMBIO.test(p.n));
  if (v >= 0) {
    let k = v + 1;
    while (chicas.test(ps[k]?.n)) k++;
    if (ps[k]?.n in CAMPOS) j = k;
  }
  // "el nombre es…", "no, el nombre está malo"
  if (j < 0) {
    const k = ps.findIndex((p) => p.n in CAMPOS);
    const resto = ps.slice(k + 1).map((p) => p.n).join(' ');
    if (k >= 0 && k <= 3 && /^(no|perdon|oye|ya|el|la|su|y|es|que)$/.test(ps[0].n) && /(^| )(es|era|esta (mal|malo|mala|equivocad[oa])|quedo (mal|malo))( |$)/.test(resto)) j = k;
  }
  if (j < 0) return null;
  const campo = CAMPOS[ps[j].n];
  const resto = ps.slice(j + 1);
  const decir = (xs) => xs.map((p) => p.crudo).join(' ');
  const buscarUltimo = (re, desde = 0) => resto.findLastIndex((p, i) => i >= desde && re.test(p.n));
  let k = resto.findIndex((p, i) => (p.n === 'por' && resto[i + 1]?.n !== 'favor') || /^(pon|ponle|poner|ponerle|ponga)$/.test(p.n));
  if (k < 0) k = resto.findIndex((p) => /^(es|era|seria|sea)$/.test(p.n));
  if (k < 0) k = buscarUltimo(/^(a|al)$/, 1);
  if (k >= 0) return { campo, viejo: decir(resto.slice(0, k)), nuevo: decir(resto.slice(k + 1)) };
  if (/^(a|al|para)$/.test(resto[0]?.n)) return { campo, viejo: '', nuevo: decir(resto.slice(1)), dudoso: true };
  if (resto.some((p) => /^(mal|malo|mala|equivocad[oa])$/.test(p.n))) return { campo, viejo: '', nuevo: '' };
  return { campo, viejo: decir(resto), nuevo: '' };
}

// ¿Reclama que algo quedó mal, sin decir qué?
// ---------- Deudas ----------

const DE_DEUDA = /^(debe|deben|debia|debian|debiendo|deuda|abono|abonaron|preste|fie|sumale|agregale)$/;
// Qué se quiere hacer con una deuda. `segura`: habla de una deuda sin duda, no de un pago cualquiera.
function leerDeuda(ps) {
  // "no sé cuánto" no es una pregunta
  const t = ` ${ps.map((p) => p.n).join(' ')} `.replace(/ no (me )?(se|acuerdo) (de )?(quien|cuanto|cuando|desde cuando)(?= )/g, '');
  const tiene = (re) => re.test(t);
  // "debe estar listo el viernes" no es una deuda
  const debe = ps.some((p, i) => /^(debe|deben|debia|debian|debiendo|adeuda)$/.test(p.n) && ps[i + 1]?.n !== 'de' && (ps[i + 1]?.n === 'ayer' || !/(ar|er|ir)(l[aeo]s?|se)?$/.test(ps[i + 1]?.n ?? '')));
  const nombra = tiene(/ (deudas?|deudor(a|es|as)?|fiad[oa]s?) /);
  const presto = tiene(/ (le|les) (preste|fie) /);
  const noPago = tiene(/ no (me )?(ha |han )?(pago|pagado|pagaron|cancelo) /);
  const noDebe = tiene(/ (ya )?no (me )?(debe|deben) /);
  const abono = !noPago && (noDebe || tiene(/ (abono|abonaron|abonar) /) || tiene(/ (me|ya) (pago|pagaron|cancelo|cancelaron|devolvio) /) || (nombra && tiene(/ (pago|pagaron|cancelo|saldo|pagada) /)));
  const cuandoPaga = tiene(/ cuando (me )?(va a pagar|paga|pagara) /);
  if (!debe && !nombra && !presto && !noPago && !abono && !cuandoPaga) return null;

  const pregunta = tiene(/ (nadie|cuanto|cuanta|quien|quienes|cuales|cuantos|cuantas|desde cuando|desde que|hace cuanto|muestrame|leeme|lista de|mis (deudas|deudores)|que deudas|lo que me deben) /);
  const quedo = noPago || tiene(/ (quedo|quedaron|dejo|dejaron|quedando|sigue) (me )?debiendo /);
  const plata = ps.some((p) => /^\d+$|^(mil|lucas?|pesos)$/.test(p.n));
  const accion = tiene(/ (borra|borrar|borrame|elimina|eliminar|quita|quitar|saca|sacar) /) && nombra ? 'borrar'
    : pregunta || cuandoPaga ? 'ver'
      : abono ? 'abonar'
        : nombra && tiene(/ (cambia|cambiale|cambiar|corrige|corregir|modifica|es|son|era|eran) /) && !tiene(/ (anota|agrega|registra) /) ? 'fijar'
          : nombra && !debe && !plata && !tiene(/ (anota|anotar|anotame|agrega|agregar|agregame|registra|nueva|una|tengo una) /) ? 'ver' : 'anotar';
  return {
    accion,
    quedo,
    segura: debe || nombra || presto || (noPago && !plata) || tiene(/ (abono|abonaron|abonar) /),
    suma: quedo || presto || tiene(/ (mas|otros|otras|otro|tambien|ademas|sumale|agregale) /),
    fija: tiene(/ (en total|total|ahora) /),
    todo: abono && tiene(/ (todo|toda|completo|completa|lo que (me )?debia|la deuda|su deuda) /) && !plata,
  };
}

export const reclama = (texto) =>
  / (te equivocaste|esta (mal|malo|mala|equivocado)|quedo (mal|malo|mala)|anotaste mal|no es asi|no era asi|hay un error|corrige(lo|la)?|corregir(lo|la)?|(cambiar|corregir|editar|arreglar|modificar) algo|editar(lo|la)?) /
    .test(` ${palabras(texto).map((p) => p.n).join(' ')} `);

// Escribe el nombre completo tal como se dijo: "amigo de don Claudio, el del almacén".
function nombreLiteral(palabrasDichas) {
  let trasEnlace = false;
  let contando = false; // "la señora que vende pan en la feria"
  return mayuscula(palabrasDichas.map((w) => {
    const n = sinTildes(w);
    const enlace = /^(de|del|la|el|los|las|mi|su|que|y|en|al|a|con)$/.test(n);
    const minuscula = enlace || n in TITULOS || ((trasEnlace || contando) && !NOMBRES.has(n));
    contando ||= n === 'que';
    trasEnlace = enlace;
    return minuscula ? w : mayuscula(w);
  }).join(' '));
}

// Qué dato se nombra en una respuesta corta: "el precio", "la prenda".
export const campoEn = (texto) => {
  const ps = palabras(texto);
  return ps.length <= 5 ? CAMPOS[ps.find((p) => p.n in CAMPOS)?.n] ?? null : null;
};

// Si al reconocer el nombre quedaron palabras afuera ("la señora Ana que vive al frente"), se guarda tal como se dijo.
export function nombreCompleto(cliente, texto) {
  const literal = respuestaLibre(texto, 'cliente');
  const largo = (t) => t?.split(' ').length ?? 0;
  const cuentaOtraCosa = /\b(dijo|quiere|queria|necesita|trajo|vino|viene|paso|pasa)\b/.test(sinTildes(texto));
  return largo(literal) > largo(cliente) && !(cliente && cuentaOtraCosa) ? literal : cliente;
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
  return campo === 'cliente' ? nombreLiteral(resto.slice(0, 12)) : resto.join(' ');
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
