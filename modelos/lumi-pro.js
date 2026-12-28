/**
 * LUMI AGENDA – modelos/lumi-pro.js                 Modelos Pro (beta)
 * Ajudas extras dos modelos novos (Aurora, Editorial e Essencial):
 * ícones por tipo de serviço (cílios, unhas, cabelo, estética...),
 * nome do studio dividido em duas partes, nota média das avaliações
 * e a animação suave que mostra cada parte ao rolar a página.
 * Funciona junto com o lumi-site.js. Você não precisa mudar nada aqui.
 */
window.LumiPro = (function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Ícones (traço fino, ficam nítidos em qualquer tela)
  // ---------------------------------------------------------------
  const G = '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">';
  const ICONES = {
    cilios: G + '<path d="M3.5 10q8.5 8 17 0"/><path d="M6 12.6 4.4 15.2M9 14.2l-.8 3M12 14.8v3.2M15 14.2l.8 3M18 12.6l1.6 2.6"/></g>',
    sobrancelha: G + '<path d="M3 14.5c3.2-4.6 9.6-6.4 18-3.4-6.4-.9-11.8.5-18 5.2z"/><path d="M6 19.5h.01M10 20.5h.01M14 20h.01M18 19h.01"/></g>',
    unhas: G + '<path d="M8.5 21V11.5a3.5 3.5 0 0 1 7 0V21"/><path d="M10 11.2c0-2.4.8-5.6 2-8.2 1.2 2.6 2 5.8 2 8.2"/><path d="M8.5 16h7"/></g>',
    cabelo: G + '<path d="M5 21c-.6-5 .2-9.4 2.4-12.6C9.4 5.6 12 4.5 14.4 5c3.3.7 5 3.8 4.6 8.2-.3 3-.1 5.6.6 7.8"/><path d="M8 21c.6-4.4 2-7.6 4.6-9.6M12 21c.3-3 1-5.2 2.5-6.8"/></g>',
    maquiagem: G + '<path d="M8 21h8M9 21v-7h6v7"/><path d="M10 14V8.6L14 5v9"/></g>',
    depilacao: G + '<path d="M12 3c3.5 4.2 5.5 7.6 5.5 10.4a5.5 5.5 0 0 1-11 0C6.5 10.6 8.5 7.2 12 3z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4"/></g>',
    estetica: G + '<path d="M12 21c-4.5 0-8-3.4-8-8.6C4 7.5 7.7 3.5 12 3c4.3.5 8 4.5 8 9.4 0 5.2-3.5 8.6-8 8.6z"/><path d="M9 11h.01M15 11h.01M9.5 15c1.4 1.2 3.6 1.2 5 0"/></g>',
    massagem: G + '<path d="M4 19c2.5-1 5-1.4 8-1.4s5.5.4 8 1.4"/><circle cx="12" cy="6.5" r="2.5"/><path d="M7 14.5c1.4-2.2 3-3.3 5-3.3s3.6 1.1 5 3.3"/></g>',
    barba: G + '<path d="M5 8v3.5c0 4.4 3 8.5 7 8.5s7-4.1 7-8.5V8"/><path d="M8.5 13.5c1-.8 2.2-1.2 3.5-1.2s2.5.4 3.5 1.2"/><path d="M10 16.5h4"/></g>',
    tatuagem: G + '<path d="M15.5 3.5l5 5-9.5 9.5H6v-5z"/><path d="M4 20l2-2M13 6l5 5"/></g>',
    brilho: G + '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 16v4M16.5 18h4"/></g>',
    // ícones de apoio
    relogio: G + '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></g>',
    pin: G + '<path d="M12 21s-6.8-6-6.8-11a6.8 6.8 0 0 1 13.6 0c0 5-6.8 11-6.8 11z"/><circle cx="12" cy="10" r="2.5"/></g>',
    cal: G + '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></g>',
    check: G + '<path d="M5 12.5l4.2 4.2L19 7"/></g>',
    seta: G + '<path d="M5 12h14M13 6l6 6-6 6"/></g>',
    estrela: '<path d="M12 3.2l2.7 5.5 6 .9-4.35 4.2 1 6-5.35-2.8-5.35 2.8 1-6L3.3 9.6l6-.9z" fill="currentColor"/>',
    escudo: G + '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></g>',
    raio: G + '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/></g>',
    whats: G + '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2.1-2.1l.8-1-1-2z"/></g>',
    insta: G + '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/></g>',
    coracao: G + '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/></g>',
    camera: G + '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.6"/><path d="M8.5 7l1.4-2.6h4.2L15.5 7"/></g>',
    pessoa: G + '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.8 3.7-5.8 7.5-5.8s6.9 2 7.5 5.8"/></g>'
  };

  /** <svg> de um ícone. */
  function icone(nome, classe) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (classe ? ' class="' + classe + '"' : '') + '>' + (ICONES[nome] || ICONES.brilho) + '</svg>';
  }

  /** Descobre o tipo do serviço pelo nome ou pela categoria. */
  const TIPOS = [
    ['sobrancelha', /sobrancelh|brow|henna|micropig|nanoblad|design\b/],
    ['cilios', /c[ií]lio|lash|volume|fio a fio|lifting|rimel/],
    ['unhas', /unha|manicure|pedicure|gel|fibra|esmalt|nail|alongamento de unha|spa dos p/],
    ['barba', /barba|barbear|bigode/],
    ['cabelo', /cabel|corte|escova|progressiva|mecha|luzes|color|hidrata|penteado|tran[cç]a|botox capilar|hair/],
    ['maquiagem', /maqui|make|makeup|noiva/],
    ['depilacao', /depila|cera|laser|virilha|axila|bu[cç]o/],
    ['massagem', /massag|drenag|relax|modelad|reflexo|bem-estar|spa\b/],
    ['tatuagem', /tatu|tattoo|piercing/],
    ['estetica', /est[eé]tic|limpeza|pele|facial|peeling|dermap|microagulh|harmoniz|skin|corporal/]
  ];
  function tipo(texto) {
    const t = String(texto || '').toLowerCase();
    for (let i = 0; i < TIPOS.length; i++) if (TIPOS[i][1].test(t)) return TIPOS[i][0];
    return 'brilho';
  }
  const tipoServico = s => { const c = tipo(s && s.categoria); return c !== 'brilho' ? c : tipo(s && s.nome); };

  // ---------------------------------------------------------------
  // 2. Nome do studio
  // ---------------------------------------------------------------
  // "Allana Ribeiro Beauty Studio" -> ['Allana Ribeiro', 'Beauty Studio']
  // "Studio Bella Cílios"          -> ['Bella Cílios', 'Studio']
  const APOIO = /^(beauty studio|lash studio|brow studio|nail studio|nail designer|lash designer|hair studio|lash bar|nail bar|beauty|studio|estúdio|estudio|lash|lashes|brows?|nails?|designer|espaço|espaco|atelier|ateliê|salão|salao|clínica|clinica|estética|estetica|esteticista|depilação|depilacao|beleza|spa|barbearia|hair)$/i;
  function partirNome(nome) {
    const p = String(nome || '').trim().split(/\s+/).filter(Boolean), n = p.length;
    for (let k = Math.min(2, n - 1); k >= 1; k--) { const ini = p.slice(0, k).join(' '); if (APOIO.test(ini)) return [p.slice(k).join(' '), ini]; }
    for (let k = Math.min(2, n - 1); k >= 1; k--) { const fim = p.slice(n - k).join(' '); if (APOIO.test(fim)) return [p.slice(0, n - k).join(' '), fim]; }
    return [p.join(' '), ''];
  }
  function iniciais(txt) {
    const w = String(txt || '').split(/\s+/).filter(x => x && !/^(de|da|do|das|dos|e|&)$/i.test(x));
    return ((w[0] || 'L').charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase();
  }

  /**
   * Frase do topo com uma parte em itálico colorido.
   * A dona pode marcar a parte com *asteriscos* ("Seu olhar, *do seu jeito*").
   * Sem asteriscos, o itálico vai nas últimas palavras.
   */
  function fraseComDestaque(frase, esc) {
    const f = String(frase || '').trim();
    if (!f) return '';
    if (/\*[^*]+\*/.test(f)) return esc(f).replace(/\*([^*]+)\*/, '<em>$1</em>');
    const p = f.split(/\s+/);
    if (p.length < 3) return '<em>' + esc(f) + '</em>';
    const k = p.length >= 6 ? 2 : 1;
    let fim = p.slice(-k).join(' '), pont = '';
    const m = fim.match(/[.!?…]+$/); if (m) { pont = m[0]; fim = fim.slice(0, -pont.length); }
    return esc(p.slice(0, -k).join(' ')) + ' <em>' + esc(fim) + '</em>' + esc(pont);
  }

  // ---------------------------------------------------------------
  // 3. Números para os selos (só aparecem quando existem de verdade)
  // ---------------------------------------------------------------
  function nota(d) {
    const v = ((d && d.vitrine) || []).filter(x => Number(x.media) > 0);   // v4 mídias: antes e depois sem nota não entra na média
    if (!v.length) return null;
    const m = v.reduce((t, x) => t + (Number(x.media) || 0), 0) / v.length;
    return { media: m.toFixed(1).replace('.', ','), qtd: v.length };
  }
  function faixaPreco(servicos) {
    const p = (servicos || []).map(s => Number(s.preco) || 0).filter(x => x > 0);
    return p.length ? Math.min.apply(null, p) : 0;
  }

  // ---------------------------------------------------------------
  // 4. Animação suave ao rolar (desligada se o celular pede menos movimento)
  // ---------------------------------------------------------------
  function revelar(seletor) {
    const els = document.querySelectorAll(seletor || '.rv');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach(e => e.classList.add('vis')); return;
    }
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (x.isIntersecting) { x.target.classList.add('vis'); io.unobserve(x.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(e => io.observe(e));
  }

  /** Filtro de categorias (botões em pílula) para a lista de serviços. */
  function filtro(caixa, lista, aoTrocar) {
    if (!caixa) return;
    caixa.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-cat]'); if (!b) return;
      caixa.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      const c = b.dataset.cat;
      lista.querySelectorAll('[data-cat]').forEach(el => { el.hidden = c !== '*' && el.dataset.cat !== c; });
      if (aoTrocar) aoTrocar(c);
    });
  }

  /** Primeiro nome sem título: "Dra. Júlia Prado" -> "Júlia". */
  function primeiroNome(n) {
    const p = String(n || '').trim().split(/\s+/).filter(x => !/^(dra?|prof(a|ª)?|sra?|srta)\.?$/i.test(x));
    return p[0] || '';
  }

  /** Diminui o título do topo quando a frase é comprida. */
  function encaixarFrase(el, curto, longo) {
    if (!el) return;
    const n = el.textContent.trim().length;
    if (n > 34) el.style.fontSize = n > 52 ? longo : curto;
  }

  return { icone, tipo, tipoServico, partirNome, iniciais, fraseComDestaque, nota, faixaPreco, revelar, filtro, primeiroNome, encaixarFrase };
})();
