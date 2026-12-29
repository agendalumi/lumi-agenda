/**
 * LUMI AGENDA – whatsapp.js (versão v4.1.3, 29/12/2026)
 * No iPad, faz os botões de WhatsApp abrirem o APLICATIVO.
 *
 * O problema: o Safari do iPad se apresenta aos sites como se fosse um
 * computador Mac. Aí o site do WhatsApp manda a pessoa para o WhatsApp Web,
 * mesmo com o aplicativo instalado.
 *
 * A solução: só no iPad, o toque num link de WhatsApp chama o aplicativo
 * direto (whatsapp://send). Se ele não abrir, aparece um aviso embaixo com
 * o caminho antigo, pelo site, para quem não tem o aplicativo.
 *
 * Vale para todos os botões da página, sem mudar nenhum deles.
 * No iPhone, no Android e no computador este arquivo não faz nada.
 */
(() => {
  'use strict';
  const nav = navigator;
  const ehIPad = /iPad/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  if (!ehIPad) return;

  const ESPERA_MS = 2000;
  let relogio = 0, aviso = null;

  /** Troca o link do site do WhatsApp pelo link do aplicativo. Outro link qualquer: ''. */
  function linkDoApp(endereco) {
    let u;
    try { u = new URL(endereco, location.href); } catch (e) { return ''; }
    let fone;
    if (u.hostname === 'wa.me') fone = u.pathname.replace(/^\//, '');
    else if (/^(api|web)\.whatsapp\.com$/.test(u.hostname) && /^\/send\/?$/.test(u.pathname)) fone = u.searchParams.get('phone') || '';
    else return '';
    if (/[^\d+]/.test(fone)) return '';   // wa.me/message/... e parecidos seguem pelo site
    const texto = u.searchParams.get('text') || '', partes = [];
    if (fone) partes.push('phone=' + fone.replace(/\D/g, ''));
    if (texto) partes.push('text=' + encodeURIComponent(texto));
    return 'whatsapp://send' + (partes.length ? '?' + partes.join('&') : '');
  }

  function fecharAviso() {
    clearTimeout(relogio);
    if (aviso) { aviso.remove(); aviso = null; }
  }

  function mostrarAviso(site) {
    fecharAviso();
    aviso = document.createElement('div');
    aviso.setAttribute('role', 'status');
    aviso.style.cssText = 'position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483647;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);display:flex;align-items:center;gap:12px;padding:8px 6px 8px 16px;border-radius:16px;background:#1d1b22;color:#fff;font:500 16px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)';
    const frase = document.createElement('span');
    frase.textContent = 'O WhatsApp não abriu?';
    const link = document.createElement('a');
    link.href = site; link.target = '_blank'; link.rel = 'noopener';
    link.dataset.zapSite = '';   // este link vai pelo site mesmo
    link.textContent = 'Abrir pelo site';
    link.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;white-space:nowrap;color:#fff;font-weight:700;text-decoration:underline';
    link.addEventListener('click', () => setTimeout(fecharAviso, 0));
    const fechar = document.createElement('button');
    fechar.type = 'button'; fechar.textContent = '×';
    fechar.setAttribute('aria-label', 'Fechar aviso');
    fechar.style.cssText = 'flex:none;width:44px;height:44px;border:0;background:none;color:#fff;font:400 26px/1 system-ui,sans-serif;cursor:pointer';
    fechar.addEventListener('click', fecharAviso);
    aviso.append(frase, link, fechar);
    document.body.appendChild(aviso);
    relogio = setTimeout(fecharAviso, 15000);   // some sozinho depois de um tempo
  }

  function abrirApp(app, site) {
    fecharAviso();
    relogio = setTimeout(() => mostrarAviso(site), ESPERA_MS);
    location.href = app;
  }

  // O aplicativo abriu e cobriu a página: o aviso não é mais preciso
  document.addEventListener('visibilitychange', () => { if (document.hidden) fecharAviso(); });

  // Botões que são links. Na janela e na descida do toque, para passar antes dos outros
  window.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || 'zapSite' in a.dataset || a.closest('[data-trava]')) return;   // item com cadeado: o painel explica
    const app = linkDoApp(a.href);
    if (!app) return;
    ev.preventDefault();
    abrirApp(app, a.href);
  }, true);

  // Botões que abrem o WhatsApp por código
  const abrirJanela = window.open;
  window.open = function (endereco) {
    const app = endereco ? linkDoApp(String(endereco)) : '';
    if (!app) return abrirJanela.apply(window, arguments);
    abrirApp(app, String(endereco));
    return null;
  };
})();
