/**
 * LUMI AGENDA – sw.js (service worker)                      Beta · v2.2
 * Deixa os sites instaláveis no celular como app (PWA) e mais rápidos.
 *
 * Como ele guarda os arquivos:
 *  - Páginas (HTML): busca a versão nova na internet. Se a internet
 *    demorar mais de 3 segundos, mostra a cópia guardada na hora (e a
 *    nova fica guardada para a próxima vez). Sem internet: cópia ou
 *    tela amigável.
 *  - JS, CSS, ícones e fontes: abre NA HORA com a cópia guardada e
 *    atualiza a cópia por trás. Por isso, quando você trocar um arquivo
 *    JS ou CSS, mude também o ?v=... dele no HTML (ex.: ?v=beta3 → ?v=beta4).
 *  - Pedidos para a API (Google) e fotos: nunca passam por aqui.
 */
const CACHE = 'lumi-v5';
const ESPERA_HTML_MS = 3000;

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

  // Fontes do Google: quase nunca mudam, então a cópia guardada vale
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    ev.respondWith(guardadoPrimeiro(req, ev));
    return;
  }
  if (url.origin !== self.location.origin) return;   // API e fotos seguem direto

  if (req.mode === 'navigate') ev.respondWith(paginaRapida(req, ev));
  else ev.respondWith(guardadoPrimeiro(req, ev));
});

function guardar(req, resp) {
  if (resp && (resp.ok || resp.type === 'opaque')) {
    const copia = resp.clone();
    caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {});
  }
  return resp;
}

/** Cópia guardada na hora + atualização por trás (se não tiver cópia, busca na internet). */
function guardadoPrimeiro(req, ev) {
  return caches.match(req).then(guardado => {
    const daRede = fetch(req).then(resp => guardar(req, resp));
    if (guardado) {
      ev.waitUntil(daRede.catch(() => {}));
      return guardado;
    }
    return daRede.catch(() => new Response('', { status: 503 }));
  });
}

/** Página: internet primeiro, mas sem esperar mais de 3 s se já houver cópia. */
function paginaRapida(req, ev) {
  const daRede = fetch(req).then(resp => guardar(req, resp));
  ev.waitUntil(daRede.catch(() => {}));
  return caches.match(req, { ignoreSearch: true }).then(guardado => {
    if (!guardado) return daRede.catch(() => semInternet(req));
    const espera = new Promise(ok => setTimeout(() => ok(guardado), ESPERA_HTML_MS));
    return Promise.race([daRede.catch(() => guardado), espera]);
  });
}

function semInternet(req) {
  if (req.mode !== 'navigate') return new Response('', { status: 503 });
  const html = '<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Sem internet</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f3ee;color:#1d1b22;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px">' +
    '<div><p style="font-size:40px;margin:0">📶</p><h1 style="font-size:22px;margin:8px 0">Sem internet</h1>' +
    '<p style="color:#6c6874;margin:0 0 18px">Confira a conexão e tente de novo.</p>' +
    '<button onclick="location.reload()" style="min-height:48px;padding:0 22px;border-radius:14px;border:0;background:#1d1b22;color:#fff;font:600 16px system-ui">Tentar de novo</button></div></body></html>';
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
