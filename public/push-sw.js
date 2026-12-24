// Notificações do Pós-Crédito (carregado pelo service worker)
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { body: event.data && event.data.text() } }
  event.waitUntil(
    self.registration.showNotification(d.title || 'Pós-Crédito', {
      body: d.body || 'Você tem um novo aviso',
      icon: 'icon-192-v2.png',
      badge: 'badge-96.png',
      tag: d.tag,
      renotify: false,
      data: { url: d.url || './#/avisos' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data && event.notification.data.url
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          if (url && 'navigate' in c) c.navigate(url).catch(() => {})
          return c.focus()
        }
      }
      return self.clients.openWindow(url || './')
    }),
  )
})
