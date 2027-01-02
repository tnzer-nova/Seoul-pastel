// Séoul Pastel — service worker v3
// But : les corrections des fiches conseils doivent arriver toutes seules
// sur le téléphone, sans réinstallation. Les données notées par
// l'utilisatrice vivent dans le localStorage du navigateur : ce fichier
// ne les lit pas, ne les déplace pas et ne les efface pas.
const CACHE = 'seoul-pastel-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isPage = request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');

  if (isPage) {
    // Réseau d'abord : une version corrigée publiée sur GitHub Pages
    // remplace l'ancienne dès l'ouverture suivante avec connexion.
    // Hors ligne, la dernière copie en cache prend le relais.
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Autres fichiers (icône, manifest) : cache d'abord, rafraîchi en fond.
  event.respondWith(
    caches.match(request).then(hit => {
      const refresh = fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => hit);
      return hit || refresh;
    })
  );
});
