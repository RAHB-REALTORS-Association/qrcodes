// service-worker.js — offline support for the QR Code Generator.
//
// Strategy:
// - Precache the full app shell on install (all assets are same-origin;
//   there are no CDN dependencies).
// - Navigations: network-first with a cached-shell fallback, so deploys are
//   picked up as soon as the network allows and the app still works offline.
// - Static assets: stale-while-revalidate.
// - Bump CACHE_NAME whenever precached assets change to force old caches out.

const CACHE_NAME = "qr-code-generator-cache-v6";

const PRECACHE_URLS = [
	"./",
	"index.html",
	"manifest.json",
	"static/style.css",
	"static/js/main.js",
	"static/js/payloads.js",
	"static/js/vendor/qrcodegen.js",
	"static/favicon-16x16.png",
	"static/favicon-32x32.png",
	"static/favicon-48x48.png",
	"static/apple-touch-icon-180x180.png",
	"static/android-chrome-192x192.png",
	"static/android-chrome-512x512.png",
];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(PRECACHE_URLS))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const request = event.request;
	if (request.method !== "GET") return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// Navigations: network-first so new deploys replace the cached shell,
	// falling back to the cached app when offline.
	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request)
				.then((response) => {
					const copy = response.clone();
					caches.open(CACHE_NAME).then((cache) => cache.put("./", copy));
					return response;
				})
				.catch(() => caches.match("./").then((cached) => cached ?? caches.match("index.html"))),
		);
		return;
	}

	// Static assets: stale-while-revalidate.
	event.respondWith(
		caches.match(request).then((cached) => {
			const network = fetch(request)
				.then((response) => {
					if (response.ok) {
						const copy = response.clone();
						caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
					}
					return response;
				})
				.catch(() => cached);
			return cached ?? network;
		}),
	);
});