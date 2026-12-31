/**
 * LUMI AGENDA – novidades.js (v4.6)
 * O pop-up de novidade do painel. Aparece só para a dona que já tinha
 * configurado o studio e precisa responder perguntas que não existiam antes.
 *
 * Como funciona:
 *   - cada novidade fica na LISTA, com a arte, os textos e as perguntas que faltam;
 *   - "Responder agora" abre só essas perguntas, e as respostas já valem na hora;
 *   - "Agora não" esconde até o dia seguinte;
 *   - respondeu, não aparece mais (fica anotado na coluna novidades da aba Config).
 * Para criar outra novidade no futuro, é só pôr mais um item na LISTA.
 * Este arquivo carrega ANTES do painel.js e conversa com ele por window.LumiPainel.
 */
window.LumiNovidades = (function () {
  'use strict';
  const L = () => window.LumiPainel, $ = id => L().$(id), e = t => L().esc(t);
  const LS = { ler: k => { try { return localStorage.getItem(k) || ''; } catch (x) { return ''; } }, por: (k, v) => { try { localStorage.setItem(k, v); } catch (x) { /* sem espaço */ } } };
  const cfg = () => (L().me() || {}).config || {};
  const vista = id => String(cfg().novidades || '').split(',').indexOf(id) >= 0;
  let aberta = false, tentativas = 0;

  // ---------- As novidades ----------
  const faltaSinal = c => L().sim(c.sinal_ligado) && L().pode('sinal_pix') && !c.sinal_perde_cancelar;
  const faltaLimite = c => L().sim(c.cancelamento_ligado) && !vista('limite46') && !String(c.remarcacoes_max || '').trim();
  const LISTA = [{
    id: 'regras46',
    // As perguntas que faltam para este studio (vazio = não mostra)
    perguntas: c => !('sinal_perde_cancelar' in c) ? [] :   // servidor antigo: ainda não sabe guardar
      (faltaSinal(c) ? ['sinalCancela', 'sinalFalta'].concat(L().sim(c.cancelamento_ligado) ? ['sinalRem'] : []) : []).concat(faltaLimite(c) ? ['remarcar'] : []),
    arte: c => arteRegras(faltaSinal(c) ? L().brl(c.sinal_valor).replace(/,00$/, '') : ''),
    titulo: c => faltaSinal(c) ? 'O sinal agora segue as suas regras' : 'Você escolhe quantas vezes a cliente remarca',
    texto: c => faltaSinal(c) ? 'Você decide o que acontece quando a cliente:' : 'Quem remarca toda hora atrapalha a sua agenda. Agora dá para colocar um limite no link.',
    pontos: c => faltaSinal(c) ? [['cancela', 'cancela o horário'], ['falta', 'falta sem avisar'], ['remarca', 'remarca vezes demais']] : []
  }];

  // ---------- A arte ----------
  const ICONES = {
    cancela: '<path d="M4 9h16M8 3v3M16 3v3M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 12.5l4 4M14 12.5l-4 4"/>',
    falta: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    remarca: '<path d="M19.5 11A7.7 7.7 0 0 0 5.6 7.8L4 10M4 5.5V10h4.5M4.5 13a7.7 7.7 0 0 0 13.9 3.2L20 14M20 18.5V14h-4.5"/>'
  };
  const ic = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES[k] + '</svg>';
  /** Calendário com a volta da remarcação e, na frente, o cartão do sinal com o selo de confirmado. */
  function arteRegras(valor) {
    const dias = [];
    for (let l = 0; l < 3; l++) for (let c = 0; c < 5; c++) {
      const de = l === 0 && c === 1, para = l === 1 && c === 3;
      dias.push('<rect x="' + (c * 25) + '" y="' + (l * 22) + '" width="18" height="15" rx="4.5" fill="' + (para ? '#d9a53a' : de ? 'none' : '#ece7dc') + '"' + (de ? ' stroke="#b9b1a2" stroke-width="1.5" stroke-dasharray="3 2.5"' : '') + '/>');
    }
    return '<svg class="nv-arte" viewBox="0 0 412 206" role="img" aria-label="Calendário com um horário remarcado' + (valor ? ' e o sinal de ' + e(valor) + ' garantido' : '') + '">' +
      '<defs><radialGradient id="nvLuz" cx="78%" cy="8%" r="95%"><stop offset="0" stop-color="#6d5322"/><stop offset=".55" stop-color="#231f26"/><stop offset="1" stop-color="#17151c"/></radialGradient>' +
      '<linearGradient id="nvOuro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7d77f"/><stop offset="1" stop-color="#d9a53a"/></linearGradient></defs>' +
      '<rect width="412" height="206" fill="url(#nvLuz)"/>' +
      '<g fill="none" stroke="#f1c75e" stroke-opacity=".16"><circle cx="330" cy="26" r="62"/><circle cx="330" cy="26" r="96"/><circle cx="330" cy="26" r="132"/></g>' +
      // calendário
      '<g class="nv-cal"><g transform="translate(' + (valor ? 54 : 122) + ' 36) rotate(-5 80 66)"><rect x="3" y="6" width="164" height="136" rx="18" fill="#000" opacity=".28"/><rect width="164" height="136" rx="18" fill="#fffdf8"/>' +
      '<path d="M0 34V18A18 18 0 0 1 18 0h128a18 18 0 0 1 18 18v16z" fill="url(#nvOuro)"/><rect x="38" y="-7" width="7" height="20" rx="3.5" fill="#17151c"/><rect x="119" y="-7" width="7" height="20" rx="3.5" fill="#17151c"/>' +
      '<g transform="translate(23 52)">' + dias.join('') + '<path class="nv-volta" d="M36 4C52-8 74-2 82 18" fill="none" stroke="#17151c" stroke-width="2.6" stroke-linecap="round"/><path d="M76 13.5l6.5 6 4-8" fill="none" stroke="#17151c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>' +
      // cartão do sinal
      (valor ? '<g class="nv-car"><g transform="translate(206 88) rotate(6 76 40)"><rect x="3" y="7" width="156" height="82" rx="18" fill="#000" opacity=".32"/><rect width="156" height="82" rx="18" fill="#221f29" stroke="#f1c75e" stroke-opacity=".55" stroke-width="1.5"/>' +
      '<text x="20" y="31" font-family="Inter,sans-serif" font-size="12.5" font-weight="500" fill="#cfc9d6">Sinal pago</text><text x="20" y="60" font-family="Outfit,sans-serif" font-size="27" font-weight="700" fill="#f7d77f" letter-spacing="-.5">' + e(valor) + '</text></g></g>'
        : '<g class="nv-car"><g transform="translate(258 104)"><rect x="2" y="5" width="66" height="46" rx="15" fill="#000" opacity=".32"/><rect width="66" height="46" rx="15" fill="#221f29" stroke="#f1c75e" stroke-opacity=".55" stroke-width="1.5"/><text x="33" y="32" text-anchor="middle" font-family="Outfit,sans-serif" font-size="24" font-weight="700" fill="#f7d77f">2x</text></g></g>') +
      '<g class="nv-ok"><g transform="translate(' + (valor ? '352 92' : '322 100') + ')"><circle r="19" fill="#17151c"/><circle r="15.5" fill="#43d394"/><path d="M-6.5 .5l4.5 4.5 8.5-9" fill="none" stroke="#0c2a1c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></g>' +
      // brilhos
      '<g fill="#f7d77f"><path class="nv-b b1" d="M384 142l2.6 7.4 7.4 2.6-7.4 2.6-2.6 7.4-2.6-7.4-7.4-2.6 7.4-2.6z"/><path class="nv-b b2" d="M34 150l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z"/><path class="nv-b b3" d="M262 34l1.7 4.8 4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8-4.8-1.7 4.8-1.7z"/></g></svg>';
  }

  function estilo() {
    if (document.getElementById('nvCss')) return;
    const s = document.createElement('style'); s.id = 'nvCss';
    s.textContent = '.sheet.centro{align-items:center;padding:16px}.sheet.centro .in{border-radius:24px;max-width:460px;padding:24px}.sheet.centro .in::before{display:none}' +
      '.nv-pop{margin:-24px;overflow:hidden;border-radius:24px}.nv-topo{position:relative;background:#17151c;line-height:0}.nv-arte{display:block;width:100%;height:auto}' +
      '.nv-selo{position:absolute;left:24px;bottom:-14px;box-shadow:0 0 0 4px var(--card);padding:6px 12px;border-radius:99px;background:#f1c75e;color:#17151c;font:700 12.5px/1.2 Inter,sans-serif}' +
      '.nv-x{position:absolute;right:12px;top:12px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;cursor:pointer}.nv-x svg{width:20px;height:20px}' +
      '.nv-c{padding:32px 24px 22px}.nv-c h3{font-size:24px;line-height:1.18;letter-spacing:-.02em;margin:0;text-wrap:balance}.nv-c>p{margin:8px 0 0;color:var(--mute);font-size:15.5px;line-height:1.5}' +
      '.nv-l{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}.nv-l li{display:flex;align-items:center;gap:12px;font-size:15.5px;font-weight:500}.nv-l i{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--gbr);color:var(--ink)}.nv-l svg{width:21px;height:21px}' +
      '.nv-c .go{width:100%;margin-top:20px}.nv-c .lnk{display:block;width:100%;margin-top:4px}.nv-c .nv-tempo{text-align:center;font-size:14px;margin-top:10px}' +
      '@media (prefers-reduced-motion:no-preference){.nv-cal{animation:nvSobe .6s cubic-bezier(.2,.8,.2,1) both}.nv-car{animation:nvSobe .6s .14s cubic-bezier(.2,.8,.2,1) both}.nv-ok{animation:nvPop .45s .5s cubic-bezier(.3,1.6,.5,1) both;transform-box:fill-box;transform-origin:center}' +
      '.nv-volta{stroke-dasharray:80;animation:nvRisco .7s .45s ease-out both}.nv-b{transform-box:fill-box;transform-origin:center;animation:nvBrilho 2.8s ease-in-out infinite}.nv-b.b2{animation-delay:.9s}.nv-b.b3{animation-delay:1.7s}}' +
      '@keyframes nvSobe{from{opacity:0;transform:translateY(18px)}}@keyframes nvPop{from{opacity:0;transform:scale(.3)}}@keyframes nvRisco{from{stroke-dashoffset:80}}@keyframes nvBrilho{50%{opacity:.25;transform:scale(.7)}}';
    document.head.append(s);
  }

  /** A novidade que ainda falta responder, com as perguntas dela. */
  function pendente() {
    const c = cfg();
    if (!L().me() || !L().sim(c.configurado)) return null;
    for (const n of LISTA) { const q = n.perguntas(c); if (q.length) return { n: n, q: q }; }
    return null;
  }
  function aoAbrir() {
    if (aberta) return;
    const p = pendente();
    if (!p || LS.ler('lumi_novidade_depois') === p.n.id + L().hoje()) return;
    // Outra janela aberta (mensalidade, foto, atendimento): espera ela fechar
    if ($('vApp').hidden || !$('sheet').hidden || !$('carregando').hidden || document.querySelector('dialog[open],.jan:not([hidden])')) { if (tentativas++ < 12) setTimeout(aoAbrir, 5000); return; }
    aberta = true;
    mostrar(p);
  }
  function mostrar(p) {
    const c = cfg(), n = p.n, pts = n.pontos(c), qt = p.q.length;
    estilo();
    L().abrirSheet('<div class="nv-pop"><div class="nv-topo">' + n.arte(c) + '<span class="nv-selo">Novidade no Lumi</span><button type="button" class="nv-x" data-depois aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="nv-c"><h3>' + e(n.titulo(c)) + '</h3><p>' + e(n.texto(c)) + '</p>' +
      (pts.length ? '<ul class="nv-l">' + pts.map(x => '<li><i>' + ic(x[0]) + '</i>' + e(x[1]) + '</li>').join('') + '</ul>' : '') +
      '<button type="button" class="go" data-ir>Responder agora</button><p class="nv-tempo">' + (qt === 1 ? '1 pergunta' : qt + ' perguntas') + ' de um toque, menos de 1 minuto</p>' +
      '<button type="button" class="lnk" data-depois>Agora não</button></div></div>');
    $('sheetIn').querySelectorAll('[data-depois]').forEach(b => { b.onclick = () => { LS.por('lumi_novidade_depois', n.id + L().hoje()); L().fecharSheet(); }; });
    $('sheetIn').querySelector('[data-ir]').onclick = () => { L().fecharSheet(); L().responderNovidade(p.q); };
  }
  return { aoAbrir: aoAbrir, pendente: pendente };
})();
