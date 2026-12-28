/* Added to the service worker: shows the daily note and opens the app when it is tapped. */
self.addEventListener('push', (event) => {
  let note = {};
  try {
    note = event.data.json();
  } catch {
    // The browser wants a visible notification for every push.
  }
  event.waitUntil(
    self.registration.showNotification(note.title || 'Müneccime', {
      body: note.body || 'Bugünün notu hazır.',
      icon: '/pwa-192x192.png',
      lang: 'tr',
      tag: 'gunun-notu',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => 'focus' in w);
      return open ? open.focus() : self.clients.openWindow('/');
    })
  );
});
