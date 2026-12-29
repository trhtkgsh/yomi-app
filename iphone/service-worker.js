/* Manifest version: 16mqUTRD */
// Keeps the app itself in the phone, so that it opens without a network. The texts are kept by yomi.js, with a progress that is seen.
self.importScripts('./service-worker-assets.js');
const NAME = 'yomi-app-' + self.assetsManifest.version;
const shell = self.assetsManifest.assets.filter(a => !a.url.startsWith('texts/') && a.url !== 'service-worker.js' && !a.url.endsWith('.map'));
const known = new Set(shell.map(a => new URL(a.url, self.registration.scope).href));
const manifest = new URL('service-worker-assets.js', self.registration.scope).href;

self.addEventListener('install', event => event.waitUntil((async () => {
    const cache = await caches.open(NAME);
    await cache.addAll([...shell.map(a => new Request(a.url, { integrity: a.hash, cache: 'no-cache' })), new Request(manifest, { cache: 'reload' })]);
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('yomi-app-') && name !== NAME) await caches.delete(name);
    await self.clients.claim();
})()));

self.addEventListener('message', event => { if (event.data === 'now') self.skipWaiting(); });

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const address = request.url.split('#')[0];
    // A page that is kept by itself, as the site of the maker in its frame, is not the page of the app.
    const page = request.mode === 'navigate' && address.startsWith(self.registration.scope) && !known.has(address);
    if (page || known.has(address) || address === manifest)
        event.respondWith(caches.open(NAME).then(cache => cache.match(page ? new URL('index.html', self.registration.scope).href : address)).then(kept => kept ?? fetch(request)));
});
