// offline.js: turns on the offline copy of the site (sw.js, at the repository root; docs/CONTRACTS.md section 6a).

// Pure. Service workers need https. On this computer it stays off, so a developer never sees an old copy of a
// file they just changed; add ?offline to try it. Never together with ?emulator: the sync rehearsal must
// see every request.
export function offlineAllowed(protocol, hostname, search) {
  const query = new URLSearchParams(search || '');
  if (['localhost', '127.0.0.1'].includes(hostname)) return query.has('offline') && !query.has('emulator');
  return protocol === 'https:';
}

export function startOffline() {
  if (!('serviceWorker' in navigator)) return;
  if (!offlineAllowed(location.protocol, location.hostname, location.search)) return;
  // The guide works without it, so a failure is a note for the console and nothing else.
  navigator.serviceWorker
    .register(new URL('../sw.js', import.meta.url))
    .catch((error) => console.warn('The offline copy is not available.', error));
}
