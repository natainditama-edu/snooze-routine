self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  try {
    const payload = event.data.json();
    const title = payload.title || "SnoozeRoutine";
    const options = {
      body: payload.body || "Waktunya istirahat malam.",
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      vibrate: [120, 60, 120],
    };

    event.waitUntil(self.registration.showNotification(title, options));
  } catch {
    // Ignore malformed push payload
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow("/");
      }

      return undefined;
    }),
  );
});
