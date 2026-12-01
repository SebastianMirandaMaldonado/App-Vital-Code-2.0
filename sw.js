const CACHE="vital-code-2-v6";
const FILES=["./","./index.html","./styles.css","./app.js","./data/exercises.js","./data/orientation.js","./manifest.webmanifest","./assets/icon.svg","./assets/exercises/illustrations/postura.svg","./assets/exercises/illustrations/diafragma.svg","./assets/exercises/illustrations/relajacion.svg","./assets/exercises/illustrations/escaneo.svg","./assets/exercises/illustrations/cuadrada.svg"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener("fetch",e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
