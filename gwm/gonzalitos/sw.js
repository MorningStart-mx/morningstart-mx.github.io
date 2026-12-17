/* GWM Gonzalitos · avisos con la app cerrada.
   No guarda copias de la app (siempre carga la versión más nueva) y borra copias viejas. */
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { t: e.data ? e.data.text() : 'GWM Gonzalitos' }; }
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // Si la app está abierta y a la vista, el aviso ya sale adentro con sonido.
    if (cl.some(c => c.visibilityState === 'visible' && c.focused)) return;
    await self.registration.showNotification(d.t || 'GWM Gonzalitos', {
      body: d.b || '', icon: 'recursos/img/icon-192.png', badge: 'recursos/img/icon-192.png', tag: 'gwm-' + (d.id || Date.now()),
      data: { tab: d.tab || '' }, vibrate: [120, 60, 120]
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const tab = (e.notification.data && e.notification.data.tab) || '';
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cl) { try { c.postMessage({ gwmTab: tab }); return c.focus(); } catch (x) {} }
    return self.clients.openWindow('./' + (tab ? '?tab=' + encodeURIComponent(tab) : ''));
  })());
});
