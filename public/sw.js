/*global UVServiceWorker*/
importScripts("/uv/uv.bundle.js");
importScripts("/uv/uv.config.js");
importScripts("/uv/uv.sw.js");
importScripts("/controller/controller.sw.js");

const uv = new UVServiceWorker();

self.addEventListener("fetch", (event) => {
  event.respondWith(
    (async () => {
      if (
        self.$scramjetController &&
        self.$scramjetController.shouldRoute(event)
      ) {
        return await self.$scramjetController.route(event);
      }

      if (uv.route(event)) {
        return await uv.fetch(event);
      }

      return await fetch(event.request);
    })()
  );
});
