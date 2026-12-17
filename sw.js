/* Morning Start · este aviso viejo ya no se usa: se quita solo de los teléfonos que lo tenían. */
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
})()));
