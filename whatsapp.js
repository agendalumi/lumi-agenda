/**
 * LUMI AGENDA – whatsapp.js (versão v4.2.1, 29/12/2026)
 * Só no painel da dona e só no iPad: abre o WhatsApp certo.
 *
 * O problema: no iPad, os links normais podem cair no WhatsApp Web. E existem
 * dois aplicativos, WhatsApp e WhatsApp Business, cada um com o seu endereço.
 * Se o site chama um aplicativo que não atende, o Safari mostra "endereço
 * inválido". Por segurança, a Apple não deixa o site descobrir qual existe.
 *
 * A solução: na primeira vez, o painel pergunta qual WhatsApp ela usa no
 * iPad e guarda a resposta naquele aparelho. Dá para trocar no aviso que
 * aparece embaixo depois do toque.
 *
 * No iPhone, no Android e no computador este arquivo não faz nada.
 */
(() => {
  'use strict';
  const nav = navigator;
  const ehIPad = /iPad/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  if (!ehIPad) return;

  const CHAVE = 'lumi_whats_ipad', ESPERA_MS = 2000;
  const ENDERECO = { business: 'whatsapp-smb://send', normal: 'whatsapp://send' };   // o terceiro jeito é 'site'
  const FONTE = 'system-ui,-apple-system,sans-serif';
  let relogio = 0, aviso = null, memoria = '';
  const lerEscolha = () => { try { return localStorage.getItem(CHAVE) || memoria; } catch (e) { return memoria; } };
  const guardarEscolha = v => { memoria = v; try { localStorage.setItem(CHAVE, v); } catch (e) { /* vale só até fechar */ } };

  /** Lê um link do WhatsApp e devolve "?phone=...&text=...". Outro link qualquer: null. */
  function dadosDoLink(endereco) {
    let u;
    try { u = new URL(endereco, location.href); } catch (e) { return null; }
    let fone;
    if (u.hostname === 'wa.me') fone = u.pathname.replace(/^\//, '');
    else if (/^(api|web)\.whatsapp\.com$/.test(u.hostname) && /^\/send\/?$/.test(u.pathname)) fone = u.searchParams.get('phone') || '';
    else return null;
    if (/[^\d+]/.test(fone)) return null;   // wa.me/message/... e parecidos seguem pelo site
    const texto = u.searchParams.get('text') || '', partes = [];
    if (fone) partes.push('phone=' + fone.replace(/\D/g, ''));
    if (texto) partes.push('text=' + encodeURIComponent(texto));
    return partes.length ? '?' + partes.join('&') : '';
  }

  function criar(tag, texto, estilo, aoTocar) {
    const el = document.createElement(tag);
    if (tag === 'button') el.type = 'button';
    if (texto) el.textContent = texto;
    el.style.cssText = estilo;
    if (aoTocar) el.addEventListener('click', aoTocar);
    return el;
  }

  /** O caminho de sempre: o link do site do WhatsApp, em outra aba. Nunca dá erro. */
  function abrirSite(site) {
    const a = document.createElement('a');
    a.href = site; a.target = '_blank'; a.rel = 'noopener'; a.dataset.zapSite = '';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function abrir(site) {
    fecharAviso();
    const escolha = lerEscolha();
    if (!escolha) return perguntar(site);
    if (ENDERECO[escolha]) location.href = ENDERECO[escolha] + dadosDoLink(site);
    else abrirSite(site);
    relogio = setTimeout(() => mostrarAviso(site, !!ENDERECO[escolha]), ESPERA_MS);
  }

  /** Pergunta, uma vez só, qual WhatsApp ela usa neste iPad. */
  function perguntar(site) {
    const d = criar('dialog', '', 'box-sizing:border-box;width:min(420px,calc(100vw - 32px));padding:24px;border:0;border-radius:24px;background:#fff;color:#17151c;font:400 16px/1.5 ' + FONTE);
    const titulo = criar('h3', 'Qual WhatsApp você usa neste iPad?', 'margin:0 0 6px;color:#17151c;font:700 21px/1.25 ' + FONTE);
    titulo.id = 'zapTitulo'; d.setAttribute('aria-labelledby', 'zapTitulo');
    d.append(titulo, criar('p', 'Escolha um aplicativo que esteja instalado aqui. O painel guarda a resposta.', 'margin:0 0 16px;color:#5f5b67'));
    const botao = 'display:block;box-sizing:border-box;width:100%;min-height:52px;margin:0 0 10px;border-radius:99px;cursor:pointer;font:600 16px/1.2 ' + FONTE;
    [['business', 'WhatsApp Business'], ['normal', 'WhatsApp'], ['site', 'Nenhum, abrir pelo site']].forEach(([valor, nome]) =>
      d.append(criar('button', nome, botao + ';border:1px solid #d9d5de;background:#fff;color:#17151c', () => { guardarEscolha(valor); d.close(); abrir(site); })));
    d.append(criar('button', 'Agora não', botao + ';margin:0;min-height:44px;border:0;background:none;color:#5f5b67', () => d.close()));
    d.addEventListener('close', () => d.remove());
    document.body.appendChild(d);
    d.showModal();
  }

  function fecharAviso() {
    clearTimeout(relogio);
    if (aviso) { aviso.remove(); aviso = null; }
  }

  function mostrarAviso(site, foiApp) {
    fecharAviso();
    aviso = criar('div', '', 'position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483647;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);display:flex;align-items:center;gap:14px;padding:8px 6px 8px 16px;border-radius:16px;background:#1d1b22;color:#fff;box-shadow:0 8px 30px rgba(0,0,0,.3);font:500 16px/1.4 ' + FONTE);
    aviso.setAttribute('role', 'status');
    const link = 'min-height:44px;padding:0;border:0;background:none;color:#fff;cursor:pointer;text-decoration:underline;font:700 16px/1.2 ' + FONTE;
    aviso.append(criar('span', foiApp ? 'O WhatsApp não abriu?' : 'Abriu pelo site.', ''));
    if (foiApp) aviso.append(criar('button', 'Abrir pelo site', link, () => { fecharAviso(); abrirSite(site); }));
    aviso.append(criar('button', 'Trocar aplicativo', link, () => { fecharAviso(); perguntar(site); }));
    const fechar = criar('button', '×', 'flex:none;width:44px;height:44px;border:0;background:none;color:#fff;cursor:pointer;font:400 26px/1 ' + FONTE, fecharAviso);
    fechar.setAttribute('aria-label', 'Fechar aviso');
    aviso.append(fechar);
    document.body.appendChild(aviso);
    relogio = setTimeout(fecharAviso, 15000);   // some sozinho depois de um tempo
  }

  // O aplicativo abriu e cobriu o painel: o aviso não é mais preciso
  document.addEventListener('visibilitychange', () => { if (document.hidden && lerEscolha() !== 'site') fecharAviso(); });

  // Botões que são links. Na janela e na descida do toque, para passar antes dos outros
  window.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || 'zapSite' in a.dataset || a.closest('[data-trava]')) return;   // item com cadeado: o painel explica
    if (dadosDoLink(a.href) === null) return;
    ev.preventDefault();
    abrir(a.href);
  }, true);

  // Botões que abrem o WhatsApp por código
  const abrirJanela = window.open;
  window.open = function (endereco) {
    if (!endereco || dadosDoLink(String(endereco)) === null) return abrirJanela.apply(window, arguments);
    abrir(String(endereco));
    return null;
  };
})();
