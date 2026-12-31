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
 *
 * v8 (beta): recebe os avisos de novo agendamento (Firebase) e mostra
 * a notificação no celular da dona. Tocar no aviso abre o painel.
 */
const CACHE = 'lumi-v70';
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
  // v4.7: uma cópia só por página, sem o final do endereço (?s=..., ?t=...). Antes ficava uma para cada link
  // aberto, os códigos dos links iam junto, e com internet lenta podia abrir a mais velha delas.
  const u = new URL(req.url), chave = u.origin + u.pathname;
  const daRede = fetch(req).then(resp => resp.redirected ? resp : guardar(chave, resp));
  ev.waitUntil(daRede.catch(() => {}));
  return caches.match(chave).then(guardado => {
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

// ---------------------------------------------------------------
// Avisos no celular (Firebase Cloud Messaging)
// O Firebase entrega o aviso aqui. Sempre mostramos a notificação
// (o iPhone exige isso para continuar mandando avisos).
// ---------------------------------------------------------------
self.addEventListener('push', ev => {
  let p = {};
  try { p = ev.data ? ev.data.json() : {}; } catch (e) { p = { data: { corpo: ev.data ? ev.data.text() : '' } }; }
  const d = p.data || {}, n = p.notification || {};
  const titulo = d.titulo || n.title || 'Lumi Agenda';
  const corpo = d.corpo || n.body || 'Você tem uma novidade na agenda.';
  const link = d.link || (p.fcmOptions && p.fcmOptions.link) || n.click_action || new URL('painel/', self.registration.scope).href;
  ev.waitUntil(self.registration.showNotification(titulo, {
    body: corpo,
    icon: new URL('icones/lumi-192.png?v=2', self.registration.scope).href,
    badge: new URL('icones/lumi-192.png?v=2', self.registration.scope).href,
    tag: d.tag || 'lumi-' + Date.now(),
    data: { link: link }
  }));
});

self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const link = (ev.notification.data && ev.notification.data.link) || new URL('painel/', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
    const painel = lista.find(c => c.url.indexOf('/painel/') >= 0);
    if (painel) { painel.focus(); if ('navigate' in painel) return painel.navigate(link).catch(() => {}); return; }
    return self.clients.openWindow(link);
  }));
});
