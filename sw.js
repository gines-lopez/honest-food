/* Service worker: la app abre sin conexión.
   Sirve siempre la copia guardada, que es instantánea, y la página pide
   refrescarla en segundo plano: lo nuevo se ve la siguiente vez que se abre.
   No hay número de versión que subir. addAll() baja todos los ficheros y solo
   los guarda si llegan todos, así que nunca se mezclan dos versiones.

   Si añades un fichero a la página, añádelo aquí; lo vigila tools/comprobar.mjs. */

const CACHE = 'honest-food';
const CACHE_FUENTES = 'honest-food-fuentes';
const FUENTES = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

const FICHEROS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/styles.css',
  'assets/favicon.svg',
  'assets/icono-32.png',
  'assets/icono-180.png',
  'assets/icono-192.png',
  'assets/icono-512.png',
  'assets/alimentos.js',
  'assets/recetas.js',
  'assets/almacenamiento.js',
  'assets/seguimiento.js',
  'assets/app.js',
  'assets/instalacion.js'
];

/* no-cache: pregunta siempre al servidor, sin fiarse de la caché HTTP. */
async function refrescar() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FICHEROS.map(f => new Request(f, { cache: 'no-cache' })));
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(refrescar());
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('message', e => {
  // Sin conexión falla, y no pasa nada: sigue valiendo la copia anterior.
  if (e.data === 'refrescar') e.waitUntil(refrescar().catch(() => {}));
});

async function propio(peticion) {
  const cache = await caches.open(CACHE);
  return (await cache.match(peticion, { ignoreSearch: true })) || fetch(peticion);
}

/* Las tipografías no cambian: se guardan la primera vez que pasan por aquí. */
async function fuente(peticion) {
  const cache = await caches.open(CACHE_FUENTES);
  const guardada = await cache.match(peticion);
  if (guardada) return guardada;
  const respuesta = await fetch(peticion);
  if (respuesta.ok) await cache.put(peticion, respuesta.clone());
  return respuesta;
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const { origin } = new URL(e.request.url);
  if (origin === self.location.origin) e.respondWith(propio(e.request));
  else if (FUENTES.includes(origin)) e.respondWith(fuente(e.request));
});
