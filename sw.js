/**
 * LUMI AGENDA – sw.js (service worker)                      Etapa 4
 * Deixa os sites instaláveis no celular como app (PWA).
 * Regra de ouro: SEMPRE busca a versão nova na internet. A cópia
 * guardada só é usada quando o celular está sem internet, para a
 * pessoa ver uma tela amigável em vez de erro.
 * Ele não mexe nos pedidos para a API (Google), nas fontes nem nas fotos.
 */
const CACHE = 'lumi-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // API, fontes e fotos seguem direto

  ev.respondWith(
    fetch(req)
      .then(resp => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(guardado => guardado || semInternet(req)))
  );
});

function semInternet(req) {
  if (req.mode !== 'navigate') return new Response('', { status: 503 });
  const html = '<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Sem internet</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f3ee;color:#1d1b22;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px">' +
    '<div><p style="font-size:40px;margin:0">📶</p><h1 style="font-size:22px;margin:8px 0">Sem internet</h1>' +
    '<p style="color:#6c6874;margin:0 0 18px">Confira a conexão e tente de novo.</p>' +
    '<button onclick="location.reload()" style="min-height:48px;padding:0 22px;border-radius:14px;border:0;background:#1d1b22;color:#fff;font:600 16px system-ui">Tentar de novo</button></div></body></html>';
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
