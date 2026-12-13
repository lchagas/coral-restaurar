// Service worker "leve": cada arquivo é baixado UMA vez e depois sai do próprio celular.
// - /assets/* (JS/CSS com hash no nome), ícones e logo: cache primeiro (não gasta internet nem o Netlify).
// - Página (index.html, ~1 KB): rede primeiro para pegar atualizações; sem internet, usa a cópia guardada.
// - Supabase (dados): sempre pela rede, nunca guardado aqui.
const VERSAO = 'coral-v4';
const ESSENCIAIS = ['/', '/manifest.webmanifest', '/favicon.png', '/simbolo.webp', '/icons/simbolo-96.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ESSENCIAIS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))));
  self.clients.claim();
});

const estatico = (url) => url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || /\.(webp|png|svg|webmanifest)$/.test(url.pathname);

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  if (estatico(url)) {
    e.respondWith(
      caches.match(e.request).then(
        (achou) =>
          achou ||
          fetch(e.request).then((r) => {
            if (r.ok) {
              const copia = r.clone();
              caches.open(VERSAO).then((c) => c.put(e.request, copia));
            }
            return r;
          }),
      ),
    );
    return;
  }

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          const copia = r.clone();
          caches.open(VERSAO).then((c) => c.put('/', copia));
          return r;
        })
        .catch(() => caches.match('/')),
    );
  }
});
