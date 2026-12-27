self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("NutriWise AI", {
      body: e.data.text(),
      icon: "/leaf.svg",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow("/"));
});
