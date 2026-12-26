// Hors ligne : on prend le réseau en premier (donc toujours la dernière version), sinon la copie gardée
const C = 'tourbillon-1', F = ['./', 'style.css', 'temps.js', 'montre.js', 'appli.js', 'lib/three-gsap.js', 'modele/mouvement.glb', 'modele/ombres.webp', 'modele/lune.webp', 'modele/secours.webp', 'polices/mona.woff2', 'logo.svg', 'appli.webmanifest', 'icones/180.png'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tourbillon-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => { const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; const nav = r.mode === 'navigate';
  e.respondWith(fetch(r).then(x => { if (x.ok && !nav) { const k = x.clone(); caches.open(C).then(c => c.put(r, k)); } return x; }).catch(() => caches.match(nav ? './' : r, { ignoreSearch: true }).then(x => x || Response.error()))); });
