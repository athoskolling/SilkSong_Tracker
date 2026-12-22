// sw.js: keeps a copy of the site on the device, so the guide opens without a connection. Progress is already
// local (ADR 0001); this does the same for the pages. Registered by js/offline.js.
//
// It must sit at the root: a service worker only sees requests at or below its own folder.
//
// The rule is "network first": with a connection every page, script and data file comes from the server exactly
// as before, and the copy is only refreshed. So a new version of the site is never held back by an old copy, which
// is the usual way a service worker goes wrong. Only pictures and fonts come from the copy first (they are
// refreshed in the background).
//
// To take the offline copy away again: replace this file with one that deletes its caches and calls
// self.registration.unregister(), and leave that published. Deleting the file alone leaves old copies in place.

// Other sites under the same github.io address share one cache storage, so only names that start like this
// are ever touched. Raise the number when a file leaves SHELL, so its old copy goes too.
const PREFIX = 'silksong-guide-';
const CACHE = `${PREFIX}v2`;
const SLOW_MS = 5000; // after this long the copy answers instead of a connection that hangs

// Everything a page needs to open. tests/offline.test.js checks this list against the repository.
// Pictures are not here (1.7 MB of icons): each is kept once it has been seen, and a missing one hides itself.
const SHELL = [
  'account.html',
  'builds.html',
  'endings.html',
  'goal.html',
  'index.html',
  'region.html',
  'rosaries.html',
  'route.html',
  'trackers.html',
  'manifest.webmanifest',
  'css/account.css',
  'css/base.css',
  'css/components.css',
  'css/goal.css',
  'css/trackers.css',
  'css/fonts/AlegreyaSans-400.woff2',
  'css/fonts/AlegreyaSans-500.woff2',
  'css/fonts/AlegreyaSans-700.woff2',
  'css/fonts/GrenzeGotisch-VF.woff2',
  'js/account-page.js',
  'js/boot-guard.js',
  'js/builds-page.js',
  'js/builds.js',
  'js/data.js',
  'js/endings-page.js',
  'js/endings.js',
  'js/entry-view.js',
  'js/firebase-config.js',
  'js/firebase-emulator.js',
  'js/firebase.js',
  'js/goal-dock.js',
  'js/goal-page.js',
  'js/icons.js',
  'js/main.js',
  'js/offline.js',
  'js/progress.js',
  'js/render.js',
  'js/requirements.js',
  'js/reveal.js',
  'js/rosaries-page.js',
  'js/search-box.js',
  'js/search.js',
  'js/trackers-page.js',
  'js/view-prefs.js',
  'data/regions.json',
  'data/items.json',
  'data/endings.json',
  'img/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // 'reload' skips the browser's own cache, so the first copy is the published version, not a stale one.
      await cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })));
      await self.skipWaiting(); // safe because of network first: an open page keeps getting files from the server
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })()
  );
});

// Copies are kept without the query string: region.html?id=... is one file for every Region, and an email
// sign-in link must never be written down.
function keyFor(request) {
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  return url.href;
}

async function fetchAndKeep(request, key) {
  const response = await fetch(request);
  if (response.ok && response.type === 'basic' && !response.redirected) {
    const copy = response.clone();
    // Not awaited, and a full disk is not an error for the page.
    caches.open(CACHE).then((cache) => cache.put(key, copy)).catch(() => {});
  }
  return response;
}

async function networkFirst(request, key) {
  const network = fetchAndKeep(request, key);
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS));
  try {
    const answer = await Promise.race([network, slow]);
    if (answer) return answer;
  } catch {
    // no connection: the copy below
  }
  const copy = await caches.match(key, { cacheName: CACHE });
  return copy || network; // no copy: whatever the network says, an error included
}

async function copyFirst(request, key) {
  const copy = await caches.match(key, { cacheName: CACHE });
  const network = fetchAndKeep(request, key);
  if (!copy) return network;
  network.catch(() => {});
  return copy;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Other addresses (sign-in, the cloud copy of Progress) are none of its business.
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const pictureOrFont = request.destination === 'image' || request.destination === 'font';
  event.respondWith((pictureOrFont ? copyFirst : networkFirst)(request, keyFor(request)));
});
