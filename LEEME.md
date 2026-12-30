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

Se toca el botón una vez para empezar y otra vez para terminar. Se puede hablar con pausas: la aplicación no corta hasta que se toca el botón, o hasta que pasan 20 segundos en silencio.

Si no entiende la voz, en *Más → Revisar el micrófono* hay una prueba que dice qué está fallando. Mientras tanto se puede tocar *Escribir* y dictar con el micrófono del teclado.

## Qué se le puede decir

| Para | Ejemplo |
|---|---|
| Anotar | Llegó la señora Claudia con un polerón gris para cambiarle el cierre, cinco mil pesos, para el viernes |
| Entregar | Entregué el polerón de la señora Claudia |
| Precio | La costura de la señora Claudia vale seis mil |
| Preguntar | ¿Qué tengo pendiente? ¿Qué tengo para mañana? ¿Cuánto me debe la señora Claudia? ¿Cuánto gané este mes? |
| Corregir | No, es un vestido rojo |
| Arrepentirse | Deshacer |

Si falta la persona, la prenda o el arreglo, el asistente lo pregunta. El precio es opcional.

## Lo que hay que saber

- **Las costuras se guardan solo en ese teléfono.** Si se pierde el teléfono o se borran los datos de Chrome, se pierden. En *Más → Mandar respaldo* se puede enviar una copia por WhatsApp, y con *Recuperar un respaldo* se vuelve a cargar.
- **La voz necesita internet**, porque Chrome manda el audio a Google para convertirlo en texto. Sin internet la aplicación abre igual y se puede anotar con *Escribir*.
- **En iPhone la voz puede fallar** cuando la aplicación está instalada en la pantalla de inicio. Está pensada para Android con Chrome.
- Al entregar una costura se da por pagada: lo ganado es la suma de lo entregado. No lleva abonos ni deudas.

## Para quien programe

Sin dependencias ni compilación. Lo que se publica está en `docs/`.

- `docs/js/entender.js`: saca de la frase la persona, prenda, arreglo, precio y fecha. Arriba están las listas de palabras: si no reconoce una prenda o un arreglo, se agrega ahí.
- `docs/js/asistente.js`: la conversación, qué pregunta y qué contesta.
- `docs/js/voz.js`: micrófono y voz. `docs/js/app.js`: la pantalla.

Pruebas: `npm test`. Para verla en el computador: `python -m http.server 8123 --directory docs` y abrir `http://localhost:8123` en Chrome.
