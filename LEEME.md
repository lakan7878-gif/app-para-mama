# Mis costuras

**La aplicación está en https://lakan7878-gif.github.io/app-para-mama/**

Aplicación de celular para que una costurera lleve sus trabajos hablando: anota lo que llega, pone precios, entrega y lleva la cuenta de lo ganado.

## Ponerla en el teléfono (Android)

El micrófono solo funciona en páginas con dirección segura (`https`), así que primero hay que publicarla. Es gratis y se hace una sola vez.

1. Abre **GitHub Desktop** → *File* → *Add local repository* → elige esta carpeta → *Add repository*.
2. Aprieta **Publish repository**. Desmarca *Keep this code private*. Lo público es solo el programa; las costuras nunca salen del teléfono.
3. En github.com, entra al repositorio → *Settings* → *Pages*. En *Source* elige *Deploy from a branch*, rama `main`, carpeta `/docs`, y *Save*.
4. A los pocos minutos aparece ahí mismo la dirección, parecida a `https://tu-usuario.github.io/nombre-del-repositorio/`.
5. En el teléfono, abre esa dirección con **Chrome**. Toca los tres puntitos → *Agregar a pantalla principal* → *Instalar*.
6. Abre el ícono, toca el botón amarillo y **permite el micrófono**.

Para actualizarla después, publica los cambios con GitHub Desktop: el teléfono toma la versión nueva solo.

## Cómo se habla

Se toca el botón una vez para empezar y otra vez para terminar. Se puede hablar con pausas: la aplicación no corta hasta que se toca el botón, o hasta que pasa un minuto en silencio.

El sonido que se oye al empezar y al terminar lo hace el servicio de voz de Google del teléfono, y una página no puede silenciarlo. La aplicación deja el micrófono abierto de corrido para que no suene en cada pausa; si aun así suena mientras se habla, hay que actualizar Chrome y *Servicios de voz de Google* en Play Store.

Si no entiende la voz, en *Más → Revisar el micrófono* hay una prueba que dice qué está fallando. Mientras tanto se puede tocar *Escribir* y dictar con el micrófono del teclado.

## Qué se le puede decir

| Para | Ejemplo |
|---|---|
| Anotar | Llegó la señora Claudia con un polerón gris para cambiarle el cierre, cinco mil pesos, para el viernes |
| Entregar | Entregué el polerón de la señora Claudia |
| Precio | La costura de la señora Claudia vale seis mil. Son quince mil por las tres cosas |
| Preguntar | ¿Qué tengo pendiente? ¿Qué tengo para mañana? ¿Desde cuándo tengo la falda? ¿Qué llegó ayer? ¿Cuánto gané este mes? |
| Deudas | La señora Maggie, vecina del frente, me debe 20 mil desde el lunes. La señora Maggie me pagó 5 mil. La señora Maggie me pagó todo. ¿Quién me debe plata? ¿Cuánto me debe la señora Maggie? |
| Corregir | No, es un vestido rojo. Cambia el nombre de amigo a amigo de don Claudio. Te equivocaste |
| Conversar | Hola, ¿cómo estás? Estoy cansada. Cuéntame un chiste |
| Arrepentirse | Deshacer |

Si falta la persona, la prenda o el arreglo, el asistente lo pregunta. El precio es opcional.

También se puede corregir escribiendo: se toca la costura en la lista (o el botón *Corregir*), se cambia lo que haga falta y se toca *Guardar cambios*.

**Un precio por varias prendas.** “Quince mil por las tres cosas” se cuenta una sola vez, y las prendas se ven unidas en la lista. Si se entrega solo una parte, ese precio se suma a lo ganado cuando se entrega la última. Para juntar o separar prendas ya anotadas, está la casilla *Es un solo precio por las prendas juntas* al abrir la costura.

**Desde cuándo.** Cada costura guarda el día en que se anotó. Si llegó antes, se puede decir (“ayer llegó la señora Claudia…”) o cambiar en *Cuándo llegó*.

**Deudas.** En la pestaña *Deudas* está quién debe, cuánto en total y desde qué fecha. Tocando una deuda se puede cambiar todo, descontar un pago o borrarla. Al decir que entregó una costura, aparece el botón *Quedó debiendo*, que la anota sola con el precio de esa costura.

## Lo que hay que saber

- **Las costuras y las deudas se guardan solo en ese teléfono.** Si se pierde el teléfono o se borran los datos de Chrome, se pierden. En *Más → Mandar respaldo* se puede enviar una copia por WhatsApp, y con *Recuperar un respaldo* se vuelve a cargar.
- **La voz necesita internet**, porque Chrome manda el audio a Google para convertirlo en texto. Sin internet la aplicación abre igual y se puede anotar con *Escribir*.
- **En iPhone la voz puede fallar** cuando la aplicación está instalada en la pantalla de inicio. Está pensada para Android con Chrome.
- Al entregar una costura se da por pagada: lo ganado es la suma de lo entregado. Si alguien quedó debiendo, se anota en *Deudas*, y esa plata no se descuenta de lo ganado.

## Para quien programe

Sin dependencias ni compilación. Lo que se publica está en `docs/`.

- `docs/js/entender.js`: saca de la frase la persona, prenda, arreglo, precio y fecha. Arriba están las listas de palabras: si no reconoce una prenda o un arreglo, se agrega ahí.
- `docs/js/asistente.js`: qué anota, qué pregunta y qué contesta. `docs/js/charla.js`: saludos y conversación.
- `docs/js/cuentas.js`: las sumas y el precio por varias prendas. `docs/js/frases.js`: cómo se dicen nombres, precios y fechas.
- `docs/js/voz.js`: micrófono y voz. `docs/js/app.js`: la pantalla.

Pruebas: `npm test`. Para verla en el computador: `python -m http.server 8123 --directory docs` y abrir `http://localhost:8123` en Chrome.
