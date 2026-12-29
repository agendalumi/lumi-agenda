/**
 * LUMI AGENDA – whatsapp.js (versão v4.2.1, 29/12/2026)
 * Só no painel da dona e só no iPad: botão para copiar a mensagem do WhatsApp.
 *
 * Os botões de WhatsApp usam sempre o link normal do WhatsApp. Se houver um
 * aplicativo no iPad que atenda, ele pode abrir; se não, abre o WhatsApp Web.
 * Este arquivo NÃO chama o aplicativo por endereço próprio (whatsapp://):
 * quando nenhum aplicativo atende, o Safari mostra "endereço inválido".
 *
 * Depois do toque, aparece embaixo um aviso com "Copiar mensagem". Assim, se
 * o WhatsApp Web abrir sem a mensagem, é só voltar ao painel, copiar e colar.
 *
 * No iPhone, no Android e no computador este arquivo não faz nada.
 */
(() => {
  'use strict';
  const nav = navigator;
  const ehIPad = /iPad/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  if (!ehIPad) return;

  const FONTE = 'system-ui,-apple-system,sans-serif', DURA_MS = 20000;
  let relogio = 0, aviso = null;

  /** A mensagem que vai num link do WhatsApp. Outro link qualquer, ou sem mensagem: ''. */
  function mensagemDoLink(endereco) {
    try {
      const u = new URL(endereco, location.href);
      return /^(wa\.me|(api|web)\.whatsapp\.com)$/.test(u.hostname) ? u.searchParams.get('text') || '' : '';
    } catch (e) { return ''; }
  }

  function criar(tag, texto, estilo, aoTocar) {
    const el = document.createElement(tag);
    if (tag === 'button') el.type = 'button';
    el.textContent = texto;
    el.style.cssText = estilo;
    if (aoTocar) el.addEventListener('click', aoTocar);
    return el;
  }

  async function copiar(texto) {
    try { await nav.clipboard.writeText(texto); return true; } catch (e) { /* tenta do jeito antigo */ }
    const campo = criar('textarea', '', 'position:fixed;top:0;left:0;opacity:0;font-size:16px');
    campo.value = texto; campo.readOnly = true;
    document.body.appendChild(campo);
    campo.select(); campo.setSelectionRange(0, texto.length);
    let deu = false;
    try { deu = document.execCommand('copy'); } catch (e) { /* não deu */ }
    campo.remove();
    return deu;
  }

  function fecharAviso() {
    clearTimeout(relogio);
    if (aviso) { aviso.remove(); aviso = null; }
  }

  /** O tempo só conta com o painel na tela, para o aviso estar lá quando ela voltar. */
  function contarTempo() {
    clearTimeout(relogio);
    if (aviso && !document.hidden) relogio = setTimeout(fecharAviso, DURA_MS);
  }

  function mostrarAviso(texto) {
    fecharAviso();
    aviso = criar('div', '', 'position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483647;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);display:flex;align-items:center;gap:14px;padding:8px 6px 8px 16px;border-radius:16px;background:#1d1b22;color:#fff;box-shadow:0 8px 30px rgba(0,0,0,.3);font:500 16px/1.4 ' + FONTE);
    aviso.setAttribute('role', 'status');
    const frase = criar('span', 'A mensagem não apareceu?', '');
    const botao = criar('button', 'Copiar mensagem', 'min-height:44px;padding:0;border:0;background:none;color:#fff;cursor:pointer;text-decoration:underline;font:700 16px/1.2 ' + FONTE, async () => {
      const deu = await copiar(texto);
      frase.textContent = deu ? 'Copiada ✓ Agora cole na conversa.' : 'Não consegui copiar.';
      if (deu) botao.remove();
      contarTempo();
    });
    const fechar = criar('button', '×', 'flex:none;width:44px;height:44px;border:0;background:none;color:#fff;cursor:pointer;font:400 26px/1 ' + FONTE, fecharAviso);
    fechar.setAttribute('aria-label', 'Fechar aviso');
    aviso.append(frase, botao, fechar);
    document.body.appendChild(aviso);
    contarTempo();
  }
  document.addEventListener('visibilitychange', contarTempo);

  // Botões que são links: o link abre normalmente, aqui só aparece o aviso
  window.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || a.closest('[data-trava]')) return;   // item com cadeado: o painel explica
    const texto = mensagemDoLink(a.href);
    if (texto) mostrarAviso(texto);
  }, true);

  // Botões que abrem o WhatsApp por código
  const abrirJanela = window.open;
  window.open = function (endereco) {
    const texto = endereco ? mensagemDoLink(String(endereco)) : '';
    if (texto) mostrarAviso(texto);
    return abrirJanela.apply(window, arguments);
  };
})();
