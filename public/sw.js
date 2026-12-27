// Minimal service worker: page-level `new Notification()` is not allowed on Android
// Chrome, so alerts are shown through the registration instead.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.includes("/app-orders") && "focus" in client) return client.focus();
      }
      const first = windows[0];
      if (first && "navigate" in first) {
        await first.navigate("/app-orders");
        return first.focus();
      }
      return self.clients.openWindow("/app-orders");
    })(),
  );
});
