/**
 * LUMI AGENDA – modelos/lumi-site.js                  Etapa 4 + Beta
 * Ajudas usadas pelos 3 modelos do plano Completo (Delicado, Luxo e
 * Moderno) para preencher o site com os dados reais do studio:
 * nome, foto, serviços, fotos dos trabalhos, horários, endereço e cor.
 * O agendamento em si continua com o agenda.js (o mesmo do Básico).
 * Você não precisa mudar nada aqui.
 */
window.LumiSite = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pad = n => String(n).padStart(2, '0');
  const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  const soDig = v => String(v || '').replace(/\D/g, '');
  const linhas = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';
  const PREFIXOS = /^(studio|estúdio|estudio|espaço|espaco|atelier|ateliê|salão|salao|clínica|clinica|barbearia)\s+/i;

  /** "Rosé Studio" -> 'Rosé <i>Studio</i>' (a última palavra fica na cor de destaque). */
  function logo(nome) {
    const p = String(nome || 'Agenda').trim().split(/\s+/);
    if (p.length < 2) return esc(p[0]);
    return esc(p.slice(0, -1).join(' ')) + ' <i>' + esc(p[p.length - 1]) + '</i>';
  }

  /** Palavra gigante dos modelos Luxo e Moderno: "Atelier Aurum" -> "AURUM". */
  function palavra(nome) {
    const limpo = String(nome || '').trim().replace(PREFIXOS, '');
    return (limpo.split(/\s+/)[0] || limpo || 'LUMI').toUpperCase();
  }

  /** Ajusta o tamanho da palavra gigante para nomes compridos. */
  function encaixarPalavra(el, maxVw, maxPx) {
    if (!el) return;
    const n = Math.max(el.textContent.length, 4);
    const vw = Math.min(maxVw, Math.round(108 / n * 10) / 10);
    el.style.fontSize = 'clamp(64px,' + vw + 'vw,' + maxPx + 'px)';
  }

  /** Aplica a paleta escolhida pela dona (ou a primeira, se não tiver escolha). */
  function aplicarPaleta(paletas, chave) {
    const p = paletas[chave] || paletas[Object.keys(paletas)[0]];
    const R = document.documentElement;
    Object.keys(p.v).forEach(k => R.style.setProperty(k, p.v[k]));
    R.dataset.cor = paletas[chave] ? chave : '';   // para ajustes finos no CSS de cada modelo
    if (window.LumiAzul) LumiAzul.site(R.dataset.cor === 'petroleo', (window.LUMI_TEMA || {}).modelo);   // enfeites do azul-petróleo
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc && p.tema) tc.content = p.tema;
  }

  /** Foto guardada no Google Drive: se um endereço falhar, tenta o outro. */
  function img(url, alt, extra) {
    if (!url) return '';
    return '<img src="' + esc(url) + '" alt="' + esc(alt || '') + '" decoding="async" ' + (extra || 'loading="lazy"') + ' onerror="LumiSite.trocarLink(this)">';
  }
  function trocarLink(el) {
    const m = String(el.src).match(/\/d\/([\w-]+)/);
    if (m && el.dataset.tentou !== '1') { el.dataset.tentou = '1'; el.src = 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1600'; }
    else { el.style.visibility = 'hidden'; }
  }

  /** Desenho de cílios (o mesmo dos protótipos), usado quando ainda não há foto. */
  function svgCilios() {
    return '<svg viewBox="0 0 300 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M30 170 Q150 110 270 170" stroke-width="6"/><g stroke-width="4.2"><path d="M49.2 161.2 Q23.4 147.6 16.5 134.1"/><path d="M63.6 155.6 Q35.1 138.1 30.9 120.7"/><path d="M78.0 150.8 Q47.6 129.5 47.1 108.2"/><path d="M92.4 146.9 Q61.3 122.0 65.0 97.1"/><path d="M106.8 143.9 Q76.1 115.8 84.6 87.8"/><path d="M121.2 141.7 Q92.1 111.3 105.6 80.8"/><path d="M135.6 140.4 Q109.2 108.5 127.5 76.5"/><path d="M150.0 140.0 Q127.2 107.5 150.0 75.0"/><path d="M164.4 140.4 Q190.8 108.5 172.5 76.5"/><path d="M178.8 141.7 Q207.9 111.3 194.4 80.8"/><path d="M193.2 143.9 Q223.9 115.8 215.4 87.8"/><path d="M207.6 146.9 Q238.7 122.0 235.0 97.1"/><path d="M222.0 150.8 Q252.4 129.5 252.9 108.2"/><path d="M236.4 155.6 Q264.9 138.1 269.1 120.7"/><path d="M250.8 161.2 Q276.6 147.6 283.5 134.1"/></g></g></svg>';
  }
  function svgSobrancelha() {
    return '<svg viewBox="0 0 300 220" aria-hidden="true"><path d="M40 150 Q132.4 72 260 116 Q139 98 40 164Z" fill="currentColor"/><circle cx="70" cy="200" r="6" fill="currentColor" opacity=".7"/><circle cx="130" cy="214" r="4" fill="currentColor" opacity=".7"/><circle cx="190" cy="208" r="6" fill="currentColor" opacity=".7"/><circle cx="250" cy="190" r="4" fill="currentColor" opacity=".7"/></svg>';
  }
  const ehSobrancelha = s => /sobrancelh|brow|henna|design/i.test((s.categoria || '') + ' ' + s.nome);

  /** Categorias dos serviços, na ordem em que aparecem. */
  function categorias(servicos) {
    const vistas = [];
    servicos.forEach(s => { const c = String(s.categoria || '').trim(); if (c && vistas.indexOf(c) < 0) vistas.push(c); });
    return vistas;
  }
  const chaveCat = c => String(c || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '-');

  /** "cílios e sobrancelhas" a partir das categorias (ou dos serviços). */
  function especialidades(servicos) {
    let cats = categorias(servicos).map(c => c.toLowerCase());
    if (!cats.length) return '';
    // "depilação facial, depilação corporal e depilação a laser" vira "depilação facial, corporal e a laser"
    const ja = {};
    cats = cats.map(c => { const p = c.split(' ')[0], r = p.length < c.length && ja[p] ? c.slice(p.length + 1) : c; ja[p] = true; return r; });
    return cats.length === 1 ? cats[0] : cats.slice(0, -1).join(', ') + ' e ' + cats[cats.length - 1];
  }

  /** Tabela de horários (segunda a domingo) a partir do expediente da agenda. */
  function horarios(tbody, disp) {
    if (!tbody) return;
    const caixa = tbody.closest('table') && tbody.closest('table').parentElement;
    if (caixa) caixa.hidden = !disp;          // agenda pausada: não mostra horários
    if (!disp) return;
    const nm = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const hrs = (disp && disp.horarios) || {};
    tbody.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i => {
      const b = hrs[i] || hrs[String(i)] || [];
      return '<tr><td>' + nm[i] + '</td><td>' + (b.length ? b.map(x => hm(x[0]) + ' às ' + hm(x[1])).join(', ') : 'Fechado') + '</td></tr>';
    }).join('');
  }

  /** Links de WhatsApp, mapa e Instagram. */
  function links(e, cfg) {
    const insta = String((cfg && cfg.instagram) || e.instagram || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
    return {
      wa: e.whatsapp ? 'https://wa.me/' + soDig(e.whatsapp) : '',
      mapa: e.endereco ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.endereco) : '',
      insta: insta ? 'https://www.instagram.com/' + encodeURIComponent(insta) + '/' : ''
    };
  }

  /** Esconde um elemento (e o link do menu que aponta para ele). */
  function esconder(id) {
    const el = $(id); if (el) el.hidden = true;
    document.querySelectorAll('a[href="#' + id + '"]').forEach(a => { a.hidden = true; });
  }

  // ---------------------------------------------------------------
  // Beta · Vitrine "Últimos atendimentos" (antes/depois + comentário)
  // v4 mídias: aparece já com o 1º atendimento autorizado, com ou sem nota
  // (o servidor já manda no máximo as 10 últimas).
  // ---------------------------------------------------------------
  const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.5 6 .9-4.35 4.2 1 6-5.35-2.8-5.35 2.8 1-6L3.3 9.6l6-.9z"/></svg>';
  let vitrineTimer = null;

  function cssVitrine() {
    if (document.getElementById('lumiVitrineCss')) return;
    const st = document.createElement('style'); st.id = 'lumiVitrineCss';
    st.textContent = '.vt-wrap{position:relative;margin-top:clamp(20px,3vw,34px)}'
      + '.vt-track{display:grid;grid-auto-flow:column;grid-auto-columns:min(86%,380px);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:4px 2px 14px;scrollbar-width:none;overscroll-behavior-x:contain}'
      + '.vt-track::-webkit-scrollbar{display:none}'
      + '.vt-card{scroll-snap-align:start;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r,20px);overflow:hidden;display:flex;flex-direction:column}'
      + '.vt-fotos{display:grid;grid-template-columns:1fr 1fr;gap:2px;background:var(--line);aspect-ratio:8/5}'
      + '.vt-fotos.um{grid-template-columns:1fr}'
      + '.vt-fotos figure{margin:0;position:relative;overflow:hidden;background:var(--off,#eee)}'
      + '.vt-fotos img{width:100%;height:100%;object-fit:cover;display:block}'
      + '.vt-fotos figcaption{position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.6);color:#fff;font:600 11px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:5px 8px;border-radius:99px}'
      + '.vt-txt{padding:16px 18px 18px;display:grid;gap:8px;flex:1;align-content:start}'
      + '.vt-est{display:flex;gap:2px}.vt-est svg{width:16px;height:16px;fill:#e2a72e}.vt-est svg.off{fill:none;stroke:#c9c3b8;stroke-width:1.5}'
      + '.vt-txt q{font-size:15px;line-height:1.5;quotes:"\\201C" "\\201D"}'
      + '.vt-txt small{color:var(--mute);font-size:13px}.vt-txt small b{color:var(--ink);font-weight:600}'
      + '.vt-nav[hidden]{display:none}.vt-nav{display:flex;gap:8px;justify-content:flex-end;margin-top:4px}'
      + '.vt-nav button{width:44px;height:44px;border-radius:var(--rp,99px);border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-size:20px;line-height:1;cursor:pointer}'
      + '.dark .vt-card,.dark .vt-nav button{background:rgba(255,255,255,.06);color:inherit;border-color:rgba(255,255,255,.14)}.dark .vt-txt small b{color:inherit}.dark .vt-fotos{background:rgba(255,255,255,.14)}'
      + '@media (min-width:1000px){.vt-track{grid-auto-columns:calc((100% - 32px)/3)}}'
      + '@media (prefers-reduced-motion:reduce){.vt-track{scroll-behavior:auto}}';
    document.head.appendChild(st);
  }

  function estrelas(media) {
    const n = Math.round(Number(media) || 0);
    let h = ''; for (let i = 1; i <= 5; i++) h += i <= n ? ESTRELA : ESTRELA.replace('<svg', '<svg class="off"');
    return '<div class="vt-est" aria-label="Nota ' + String(media).replace('.', ',') + ' de 5">' + h + '</div>';
  }

  /**
   * Coloca a vitrine logo antes da seção de agendamento.
   * op.classe: classes da seção (ex.: 'sec light')
   * op.titulo: HTML do título no estilo do modelo
   */
  function vitrine(d, op) {
    const lista = (d && d.vitrine) || [];
    const semNome = !!(d && d.estudio && d.estudio.nicho === 'depilacao');   // v4.1.1: na depilação o nome da cliente não aparece
    const velha = $('vitrine'); if (velha) velha.remove();
    clearInterval(vitrineTimer);
    if (!lista.length) return;
    const alvo = $('agendar') && $('agendar').closest('section'); if (!alvo) return;
    cssVitrine();
    const cards = lista.map(v => {
      const fotos = [['antes', 'Antes'], ['depois', 'Depois']].filter(f => v[f[0]]);
      return '<article class="vt-card">'
        + (fotos.length ? '<div class="vt-fotos' + (fotos.length === 1 ? ' um' : '') + '">' + fotos.map(f => '<figure>' + img(v[f[0]], f[1] + ' · ' + (v.servico || '')) + '<figcaption>' + f[1] + '</figcaption></figure>').join('') + '</div>' : '')
        + '<div class="vt-txt">' + (v.media ? estrelas(v.media) : '')   // sem nota = a cliente ainda não avaliou
        + (v.comentario ? '<q>' + esc(v.comentario) + '</q>' : '')
        + '<small><b>' + esc(!semNome && v.nome || 'Cliente') + '</b>' + (v.servico ? ' · ' + esc(v.servico) : '') + '</small></div></article>';
    }).join('');
    const sec = document.createElement('section');
    sec.id = 'vitrine'; sec.className = op && op.classe || 'sec';
    sec.setAttribute('aria-label', 'Últimos atendimentos');
    sec.innerHTML = '<div class="in">' + ((op && op.titulo) || '<h2>Últimos atendimentos</h2>')
      + '<div class="vt-wrap"><div class="vt-track" id="vtTrack" tabindex="0">' + cards + '</div>'
      + '<div class="vt-nav"' + (lista.length > 1 ? '' : ' hidden') + '><button type="button" id="vtAnt" aria-label="Anterior">‹</button><button type="button" id="vtProx" aria-label="Próximo">›</button></div></div></div>';
    alvo.before(sec);
    const tr = $('vtTrack');
    const passo = () => { const c = tr.querySelector('.vt-card'); return c ? c.getBoundingClientRect().width + 16 : 300; };
    const andar = dir => {
      const fim = tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 8;
      if (dir > 0 && fim) tr.scrollTo({ left: 0 }); else tr.scrollBy({ left: dir * passo() });
    };
    $('vtAnt').addEventListener('click', () => andar(-1));
    $('vtProx').addEventListener('click', () => andar(1));
    // Passa sozinho a cada 5 s; para quando a pessoa encosta ou se o celular pede menos movimento
    let pausa = false;
    ['pointerenter', 'touchstart', 'focusin'].forEach(ev => tr.addEventListener(ev, () => { pausa = true; }, { passive: true }));
    ['pointerleave', 'focusout'].forEach(ev => tr.addEventListener(ev, () => { pausa = false; }));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      vitrineTimer = setInterval(() => { if (!pausa && !document.hidden) andar(1); }, 5000);
    }
  }

  return { $, esc, hm, brl, dur, linhas, primeiroNome, logo, palavra, encaixarPalavra, aplicarPaleta, img, trocarLink,
    svgCilios, svgSobrancelha, ehSobrancelha, categorias, chaveCat, especialidades, horarios, links, esconder, vitrine };
})();
