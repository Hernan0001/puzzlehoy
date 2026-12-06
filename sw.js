const CACHE = "puzzlehoy-shell-v2";

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./og.png",
  "./seo.css",
  "./robots.txt",
  "./sitemap.xml",
  "./src/seo-home.mjs",
  "./sopa-de-letras/",
  "./sudoku/",
  "./bordado/",
  "./trama/",
  "./faroles/",
  "./acerca/",
  "./palabra-oculta/",
  "./en/",
  "./en/word-search/",
  "./en/sudoku/",
  "./en/stitch/",
  "./en/weave/",
  "./en/lanterns/",
  "./en/hidden-word/",
  "./en/about/",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function fromCache(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const url = new URL(request.url);
  if (url.pathname === "/" || url.pathname === "/index.html") {
    const shell = await caches.match("./index.html");
    if (shell) return shell;
  }
  const path = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  const page = await caches.match(path);
  if (page) return page;
  return null;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          fromCache(request).then(
            (cached) =>
              cached ||
              new Response("PuzzleHoy no está disponible sin conexión.", {
                status: 503,
                headers: { "Content-Type": "text/plain; charset=utf-8" },
              }),
          ),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetched;
    }),
  );
});
