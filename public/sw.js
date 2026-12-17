/* Service worker de Roque : l'application reste utilisable hors connexion après le premier chargement.
   La liste des fichiers est injectée au build par scripts/check-build.mjs. */
const VERSION = '__VERSION__'
const ASSETS = '__ASSETS__'
const SHELL_CACHE = `roque-shell-${VERSION}`
// Les fichiers à nom haché ne changent jamais : on garde ce cache d'une version à l'autre, pour
// qu'une page encore ouverte sur l'ancienne version trouve toujours ses morceaux.
const ASSET_CACHE = 'roque-assets'
// Les scripts de modules sont demandés avec un en-tête Origin : sans ignoreVary, un serveur qui répond
// « Vary: Origin » rendrait le cache inutilisable hors connexion.
const MATCH = { ignoreVary: true }
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/sizes.json']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE)
      await shell.addAll(SHELL)
      // Écrans et données (≈ 300 Ko) : en arrière-plan ; un échec n'empêche pas l'installation.
      const assets = await caches.open(ASSET_CACHE)
      await Promise.all(
        (Array.isArray(ASSETS) ? ASSETS : []).map(async (url) => {
          if (await assets.match(url, MATCH)) return
          try {
            const res = await fetch(url)
            if (res.ok) await assets.put(url, res)
          } catch {
            /* sera récupéré à la première utilisation */
          }
        }),
      )
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('roque-shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function put(cacheName, request, response) {
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(cacheName)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // Jamais d'appel serveur en cache (l'application n'en fait pas, mais on garde la règle).
  if (url.pathname.startsWith('/api/')) return

  // Page : la version en cache tout de suite (connexion lente), mise à jour en arrière-plan.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const hit = await cache.match('/', MATCH)
        const network = fetch(request)
          .then((res) => put(SHELL_CACHE, '/', res))
          .catch(() => hit || Response.error())
        return hit || network
      }),
    )
    return
  }

  // Fichiers immuables : code haché, moteur, icônes.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/engine/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request.url, MATCH).then((hit) => hit || fetch(request).then((res) => put(ASSET_CACHE, request.url, res))),
    )
    return
  }

  // Le reste : cache d'abord, rafraîchi en arrière-plan.
  event.respondWith(
    caches.match(request.url, MATCH).then((hit) => {
      const network = fetch(request)
        .then((res) => put(SHELL_CACHE, request.url, res))
        .catch(() => hit || Response.error())
      return hit || network
    }),
  )
})
