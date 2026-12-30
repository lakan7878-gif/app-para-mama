// Deja la aplicación guardada en el teléfono para que abra aunque no haya internet.
// Con internet usa siempre la versión más nueva.
const CAJA = 'mis-costuras-1';
const ARCHIVOS = ['./', 'estilo.css', 'manifest.webmanifest', 'js/app.js', 'js/asistente.js', 'js/charla.js', 'js/cuentas.js', 'js/deudas.js', 'js/entender.js', 'js/frases.js', 'js/respuesta.js', 'js/texto.js', 'js/voz.js',
  'iconos/icono-192.png', 'iconos/icono-512.png'];

self.addEventListener('install', (ev) => {
  self.skipWaiting();
  ev.waitUntil(caches.open(CAJA).then((c) => c.addAll(ARCHIVOS)));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mis-costuras-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  ev.respondWith(responder(request));
});
async function responder(request) {
  const caja = await caches.open(CAJA);
  const guardado = await caja.match(request, { ignoreSearch: true });
  // no-cache: pregunta siempre si hay algo nuevo, para no mezclar archivos de dos versiones.
  const red = fetch(request, { cache: 'no-cache' }).then((r) => {
    if (r.ok) caja.put(request, r.clone());
    return r;
  });
  if (!guardado) return red;
  // Con señal mala no se queda esperando: a los 3 segundos abre lo guardado.
  const espera = new Promise((listo) => setTimeout(() => listo(guardado), 3000));
  return Promise.race([red.catch(() => guardado), espera]);
}
