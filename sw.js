// Guarda la agenda en el móvil para que abra también sin cobertura. Solo guarda la página, nunca los datos.
const CAJA = "agenda-9bae9e46f0", PIEZAS = ["./", "index.html", "estilo.css", "web.js", "calculo.js", "hoja.js", "pantallas.js", "app.js", "manifest.webmanifest", "icono-192.png"];
addEventListener("install", e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(PIEZAS.map(p => new Request(p, { cache: "reload" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("agenda-") && x !== CAJA).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CAJA).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)));
});
