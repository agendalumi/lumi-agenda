/**
 * LUMI AGENDA – agenda.js
 * Motor da página de agendamento da cliente final.
 * Ele busca os dados reais na API (Apps Script) e faz tudo funcionar:
 * dias, horários livres, serviços que cabem, cupom, agendar, ticket,
 * cancelar e remarcar. O visual fica no index.html.
 *
 * ÚNICA COISA QUE VOCÊ MUDA AQUI: a linha LUMI_API logo abaixo.
 */
const LUMI_API = 'https://script.google.com/macros/s/AKfycbyPGXuS5AKQG5_d9nW4BufqYPvdptlnyi8Oi2pvlagY2pfqDOXYFjHv3XUiSxHIuAFGuA/exec';   // a URL que termina em /exec

(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Ajustes do modelo (cada modelo de site pode mudar estes)
  // ---------------------------------------------------------------
  const TEMA = Object.assign({
    botao: 'btn',          // classe dos botões do ticket
    tituloTicket: 'h3',    // etiqueta do título do ticket
    brilho: true,          // bolinha dourada no topo do ticket
    classeCodigo: 'code',  // classe do código no ticket
    aoCarregar: null,      // função que o modelo usa para preencher nome, cores etc.
    rolar: null            // função que o modelo usa para rolar a tela até o painel
  }, window.LUMI_TEMA || {});

  // ---------------------------------------------------------------
  // 2. Pequenas ajudas
  // ---------------------------------------------------------------
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pad = n => String(n).padStart(2, '0');
  const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const paraMin = h => { const p = String(h).split(':'); return (+p[0]) * 60 + (+p[1]); };
  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  const soDig = v => String(v || '').replace(/\D/g, '');

  // Datas sempre como texto "AAAA-MM-DD", no fuso do studio (quem diz o "hoje" é a API)
  const utc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const somaDias = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
  const diaSemana = s => new Date(utc(s)).getUTCDay();
  const dataObj = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const fmtDia = s => dataObj(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtCurto = s => dataObj(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  const fmtDM = s => dataObj(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const semana = s => dataObj(s).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

  // Qual studio? Vem no link: .../?s=nome-do-studio
  const params = new URLSearchParams(location.search);
  let SLUG = (params.get('s') || '').trim().toLowerCase();
  if (!SLUG && location.protocol === 'file:') SLUG = 'studio-teste'; // teste no computador
  const CODIGO_LINK = (params.get('c') || '').trim().toUpperCase();
  const ENDERECO_PAGINA = location.href.split('?')[0].split('#')[0];

  // ---------------------------------------------------------------
  // 3. Conversa com a API
  // ---------------------------------------------------------------
  async function api(acao, dados) {
    let r;
    try {
      r = await fetch(LUMI_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ acao: acao, s: SLUG }, dados || {}))
      });
    } catch (e) {
      throw new Error('Sem conexão. Confira a internet e tente de novo.');
    }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('O sistema não respondeu direito. Tente de novo.'); }
    if (!j.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.');
    return j;
  }

  async function apiGet(acao) {
    let r;
    try { r = await fetch(LUMI_API + '?acao=' + acao + '&s=' + encodeURIComponent(SLUG)); }
    catch (e) { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
    const j = await r.json();
    if (!j.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.');
    return j;
  }

  // ---------------------------------------------------------------
  // 4. Estado da tela
  // ---------------------------------------------------------------
  const D = { estudio: {}, config: {}, servicos: [], disp: null, recebidoEm: 0 };
  const st = {
    modo: 'agendar',   // agendar | gerenciar | remarcar
    step: 0, date: null, t: null, sv: null,
    desc: 0, cupom: '',
    ag: null,          // agendamento encontrado (cancelar/remarcar)
    ticket: null, tituloTicket: '',
    enviando: false
  };
  let ocup = {};       // { 'AAAA-MM-DD': Set(minutos ocupados) }

  const STEP = () => D.disp.passo_min || 30;
  const GAP = () => D.disp.intervalo_min || 0;
  const agoraMin = () => D.disp.agora_min + Math.floor((Date.now() - D.recebidoEm) / 60000);
  const blocos = k => D.disp.horarios[diaSemana(k)] || D.disp.horarios[String(diaSemana(k))] || [];

  function montarOcupados() {
    ocup = {};
    Object.keys(D.disp.ocupados || {}).forEach(k => { ocup[k] = new Set(D.disp.ocupados[k]); });
    // Ao remarcar, o horário antigo da própria cliente conta como livre
    if (st.modo === 'remarcar' && st.ag && ocup[st.ag.data]) {
      const t0 = paraMin(st.ag.hora), n = Math.ceil((st.ag.duracao_min + GAP()) / STEP());
      for (let i = 0; i < n; i++) ocup[st.ag.data].delete(t0 + i * STEP());
    }
  }

  // Mesmas regras do protótipo e da API
  const ocupado = (k, t) => !!(ocup[k] && ocup[k].has(t));
  const passou = (k, t) => k < D.disp.hoje || (k === D.disp.hoje && t <= agoraMin() + 60);
  const slots = k => blocos(k).flatMap(([a, b]) => { const r = []; for (let t = a; t + STEP() <= b; t += STEP()) if (!passou(k, t)) r.push({ t: t, busy: ocupado(k, t) }); return r; });
  function cabe(k, t, m) {
    const n = Math.ceil((m + GAP()) / STEP()), bl = blocos(k).find(([a, b]) => t >= a && t < b);
    if (!bl || t + n * STEP() > bl[1] + GAP()) return false;
    for (let i = 0; i < n; i++) { const x = t + i * STEP(); if (x >= bl[1]) break; if (ocupado(k, x) || passou(k, x)) return false; }
    return true;
  }
  // Ao remarcar, só vale horário onde o serviço inteiro cabe
  const livre = (k, s) => !s.busy && (st.modo !== 'remarcar' || cabe(k, s.t, st.ag.duracao_min));
  const dias = () => { const r = []; for (let i = 0; i < D.disp.janela_dias; i++) r.push(somaDias(D.disp.hoje, i)); return r; };

  // ---------------------------------------------------------------
  // 5. Desenhar a tela
  // ---------------------------------------------------------------
  function drawDays() {
    let html = '';
    dias().forEach((k, i) => {
      const free = slots(k).filter(s => livre(k, s)).length, closed = !blocos(k).length;
      const lab = closed ? 'fechado' : free ? free + (free > 1 ? ' livres' : ' livre') : 'lotado';
      html += `<button class="day${!free ? ' full' : ''}${st.date === k ? ' sel' : ''}" data-k="${k}" ${!free ? 'disabled' : ''}><small>${i === 0 ? 'hoje' : semana(k)}</small><b>${+k.slice(8, 10)}</b><i>${lab}</i></button>`;
    });
    $('days').innerHTML = html;
    $('mon').textContent = dataObj(st.date || D.disp.hoje).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  function drawTimes() {
    const el = $('times');
    if (!st.date) { $('dayTitle').textContent = ''; el.innerHTML = '<div class="empty" style="grid-column:1/-1">Escolha um dia acima para ver os horários.</div>'; return; }
    $('dayTitle').textContent = fmtDia(st.date);
    const sl = slots(st.date).filter(s => livre(st.date, s) || (D.config.mostrar_ocupados && s.busy));
    if (!sl.some(s => livre(st.date, s))) { el.innerHTML = '<div class="empty" style="grid-column:1/-1">Sem horários livres neste dia.</div>'; return; }
    let html = '', lastP = '';
    for (const s of sl) {
      const p = s.t < 720 ? 'Manhã' : s.t < 1080 ? 'Tarde' : 'Noite';
      if (p !== lastP) { html += `<div class="per">${p}</div>`; lastP = p; }
      html += !livre(st.date, s)
        ? `<button class="tm busy" disabled aria-label="${hm(s.t)} ocupado">${hm(s.t)}</button>`
        : `<button class="tm${st.t === s.t ? ' sel' : ''}" data-t="${s.t}">${hm(s.t)}</button>`;
    }
    el.innerHTML = html;
  }

  function drawSvcs() {
    if (!st.date || st.t == null) return;
    $('when').textContent = fmtDia(st.date) + ', às ' + hm(st.t);
    $('svcs').innerHTML = D.servicos.map(s => {
      const ok = cabe(st.date, st.t, s.duracao_min);
      return `<button class="sv${st.sv === s.id ? ' sel' : ''}" data-id="${esc(s.id)}" ${ok ? '' : 'disabled'}><b>${esc(s.nome)}</b><span>${dur(s.duracao_min)}${ok ? '' : ' · <span class="no">não cabe às ' + hm(st.t) + '</span>'}</span><em>${brl(s.preco)}</em></button>`;
    }).join('');
  }

  const svc = () => D.servicos.find(s => s.id === st.sv);
  const total = () => { const s = svc(); return s ? Math.round(s.preco * (1 - st.desc / 100) * 100) / 100 : 0; };
  const maxStep = () => st.t == null ? 0 : !st.sv ? 1 : 2;

  function drawSum() {
    const s = svc(), tk = st.ticket;
    let rows, tot;
    if (st.step === 3 && tk) {
      rows = [['Dia', fmtCurto(tk.data)], ['Horário', tk.hora], ['Serviço', tk.servico], ['Duração', dur(tk.duracao_min)]];
      if (tk.desconto_pct) rows.push(['Desconto', tk.desconto_pct + '%']);
      tot = brl(tk.valor_final);
    } else if (st.modo === 'gerenciar') {
      const a = st.ag;
      rows = [['Dia', a ? fmtCurto(a.data) : '—'], ['Horário', a ? a.hora : '—'], ['Serviço', a ? a.servico : '—'], ['Duração', a ? dur(a.duracao_min) : '—']];
      tot = a ? brl(a.valor_final) : '—';
    } else if (st.modo === 'remarcar') {
      rows = [['Dia', st.date ? fmtCurto(st.date) : '—'], ['Horário', st.t != null ? hm(st.t) : '—'], ['Serviço', st.ag.servico], ['Duração', dur(st.ag.duracao_min)]];
      tot = brl(st.ag.valor_final);
    } else {
      rows = [['Dia', st.date ? fmtCurto(st.date) : '—'], ['Horário', st.t != null ? hm(st.t) : '—'], ['Serviço', s ? s.nome : '—'], ['Duração', s ? dur(s.duracao_min) : '—']];
      if (st.desc) rows.push(['Desconto', st.desc + '%']);
      tot = s ? brl(total()) : '—';
    }
    $('lst').innerHTML = rows.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('') + `<div class="tot"><span>Total</span><b>${tot}</b></div>`;

    const info = $('info'), go = $('go');
    if (st.step === 3) info.innerHTML = '<b>' + esc(st.tituloTicket) + '</b>Seu ticket está acima.';
    else if (st.modo === 'gerenciar') info.innerHTML = '<b>Cancelar ou remarcar</b>Busque pelo código do ticket.';
    else if (!st.date) info.innerHTML = '<b>Escolha um dia</b>Os horários livres aparecem em verde.';
    else if (st.t == null) info.innerHTML = '<b>' + esc(fmtDia(st.date)) + '</b>' + (st.modo === 'remarcar' ? 'Escolha o novo horário.' : 'Agora escolha um horário.');
    else info.innerHTML = `<b>${esc(fmtDM(st.date))} às ${hm(st.t)}</b>` + (st.modo === 'remarcar' ? esc(st.ag.servico) : s ? esc(s.nome) + ' · ' + brl(total()) : 'Escolha o serviço.');

    if (st.enviando) { go.disabled = true; return; }
    if (st.step === 3) { go.textContent = 'Novo agendamento'; go.disabled = false; }
    else if (st.modo === 'gerenciar') { go.textContent = 'Voltar para agendar'; go.disabled = false; }
    else if (st.modo === 'remarcar') { go.textContent = 'Confirmar novo horário'; go.disabled = st.t == null; }
    else { go.textContent = st.step === 2 ? 'Confirmar agendamento' : 'Continuar'; go.disabled = (st.step === 0 && st.t == null) || (st.step === 1 && !st.sv); }

    const steps = $('steps');
    steps.style.display = st.modo === 'agendar' ? '' : 'none';
    steps.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === st.step); b.classList.toggle('ok', i < st.step); b.disabled = st.step === 3 ? i !== 3 : i > maxStep(); });
    const ger = $('gerenciar'); if (ger) ger.style.display = D.config.cancelamento_ligado && st.modo === 'agendar' && st.step !== 3 ? '' : 'none';
  }

  function telas() { return document.querySelectorAll('#bkPanel .scr'); }
  function show(n, semRolar) {
    st.step = n;
    telas().forEach((s, i) => s.classList.toggle('on', i === n));
    if (n === 1) drawSvcs();
    drawSum();
    if (semRolar) return;
    if (typeof TEMA.rolar === 'function') return TEMA.rolar($('bkPanel'));
    const p = $('bkPanel').getBoundingClientRect();
    if (p.top < 0 || p.top > innerHeight * .5) window.scrollBy({ top: p.top - 90, behavior: 'smooth' });
  }

  // ---------------------------------------------------------------
  // 6. Ticket
  // ---------------------------------------------------------------
  function linkGerenciar(codigo) { return ENDERECO_PAGINA + '?s=' + encodeURIComponent(SLUG) + '&c=' + encodeURIComponent(codigo); }

  function htmlTicket(tk, titulo, extra, semBotoes) {
    const B = TEMA.botao, H = TEMA.tituloTicket;
    const ini = dataObj(tk.data); ini.setHours(0, paraMin(tk.hora));
    const fim = new Date(ini.getTime() + tk.duracao_min * 60000);
    const cal = x => x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00';
    const quando = fmtDia(tk.data) + ' às ' + tk.hora;
    const studio = tk.studio || {};
    const podeGerenciar = D.config.cancelamento_ligado;
    let msg = `Olá! ${/remarcado/i.test(titulo) ? 'Acabei de remarcar' : 'Acabei de agendar'} pelo link:\n${tk.servico}\n${quando}\nNome: ${tk.cliente_nome}\nCódigo: ${tk.codigo}`;
    if (podeGerenciar) msg += `\nCancelar ou remarcar: ${linkGerenciar(tk.codigo)}`;
    const gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(tk.servico + ' · ' + studio.nome)
      + '&dates=' + cal(ini) + '/' + cal(fim) + '&ctz=America/Sao_Paulo&location=' + encodeURIComponent(studio.endereco || '')
      + '&details=' + encodeURIComponent('Código ' + tk.codigo);
    const valor = brl(tk.valor_final) + (tk.desconto_pct ? ' (' + tk.desconto_pct + '% off)' : '');
    const regras = (tk.regras || []).map(r => '<li>' + esc(r) + '</li>').join('');
    let acts = '';
    if (!semBotoes) {
      acts = `<div class="acts"><a class="${B} wa" href="https://wa.me/${esc(studio.whatsapp)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Enviar no WhatsApp do studio</a><a class="${B}" href="${gcal}" target="_blank" rel="noopener">Salvar no calendário</a>`
        + (studio.endereco ? `<a class="${B}" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(studio.endereco)}" target="_blank" rel="noopener">Ver endereço no mapa</a>` : '')
        + (podeGerenciar ? `<a class="${B}" href="${linkGerenciar(tk.codigo)}">Cancelar ou remarcar</a>` : '') + '</div>';
    }
    return `<div class="tk-top">${TEMA.brilho ? '<span class="glow"></span>' : ''}<small>${esc(titulo)}</small><${H}>${esc(dataObj(tk.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }))} · ${esc(tk.hora)}</${H}><p>${esc(tk.servico)}</p></div><div class="tear"></div><div class="tk-body">
      <div class="tk-row"><span>Cliente</span><b>${esc(tk.cliente_nome)}</b></div><div class="tk-row"><span>Quando</span><b>${esc(quando)}</b></div><div class="tk-row"><span>Duração</span><b>${dur(tk.duracao_min)}</b></div><div class="tk-row"><span>Valor</span><b>${valor}</b></div><div class="tk-row"><span>Código</span><b class="${TEMA.classeCodigo}">${esc(tk.codigo)}</b></div>
      ${extra || ''}${acts}
      ${regras ? `<div class="rules"><b>Regras e cuidados</b><ul>${regras}</ul></div>` : ''}</div>`;
  }

  function mostrarTicket(tk, titulo) {
    st.ticket = tk; st.tituloTicket = titulo;
    $('ticket').innerHTML = htmlTicket(tk, titulo);
    st.modo = 'agendar';
    show(3);
  }

  // ---------------------------------------------------------------
  // 7. Ações
  // ---------------------------------------------------------------
  async function atualizarDisp() {
    try {
      const r = await apiGet('disponibilidade');
      D.disp = r.disponibilidade; D.recebidoEm = Date.now();
      montarOcupados();
      if (st.date && dias().indexOf(st.date) < 0) { st.date = null; st.t = null; st.sv = null; }
      if (st.date && st.t != null && !slots(st.date).some(s => s.t === st.t && livre(st.date, s))) { st.t = null; st.sv = null; }
      drawDays(); drawTimes(); if (st.step === 1) drawSvcs(); drawSum();
    } catch (e) { /* sem internet: fica com os dados que já tem */ }
  }

  function primeiroDiaLivre() { return dias().find(k => slots(k).some(s => livre(k, s))) || null; }

  function reset() {
    st.modo = 'agendar'; st.date = primeiroDiaLivre(); st.t = null; st.sv = null; st.desc = 0; st.cupom = ''; st.ag = null; st.ticket = null;
    $('f').reset(); $('cupMsg').textContent = ''; $('ferr').textContent = '';
    textoDica(false);
    montarOcupados(); drawDays(); drawTimes(); show(0);
    if (location.search.indexOf('c=') >= 0 && history.replaceState) history.replaceState(null, '', ENDERECO_PAGINA + '?s=' + encodeURIComponent(SLUG));
  }

  let dicaOriginal = null;
  function textoDica(remarcando) {
    const h = document.querySelector('#bkPanel .scr .hint'); if (!h) return;
    if (dicaOriginal == null) dicaOriginal = h.textContent;
    h.textContent = remarcando ? 'Escolha o novo dia e horário para ' + st.ag.servico + '.' : dicaOriginal;
  }

  async function confirmarAgendamento() {
    const nome = $('nome').value.trim().replace(/\s+/g, ' '), fone = soDig($('fone').value), nasc = $('nasc').value, er = $('ferr');
    if (nome.split(' ').length < 2) return er.textContent = 'Escreva nome e sobrenome.';
    if (fone.length < 10) return er.textContent = 'Confira o WhatsApp com DDD.';
    if (!nasc) return er.textContent = 'Informe a data de nascimento.';
    if (!$('lgpd').checked) return er.textContent = 'Marque a concordância para continuar.';
    er.textContent = '';
    st.enviando = true; $('go').textContent = 'Confirmando...'; drawSum();
    try {
      const r = await api('agendar', { data: st.date, hora: hm(st.t), id_servico: st.sv, nome: nome, whatsapp: fone, nascimento: nasc, cupom: st.cupom, aceite_lgpd: true });
      st.enviando = false;
      mostrarTicket(r.ticket, 'Agendamento confirmado');
      atualizarDisp();
    } catch (e) {
      st.enviando = false;
      er.textContent = e.message;
      if (/ocupado|não cabe|livre/i.test(e.message)) { er.textContent += ' Toque em "1. Dia e horário" para escolher de novo.'; await atualizarDisp(); }
      drawSum();
    }
  }

  async function confirmarRemarcacao() {
    st.enviando = true; $('go').textContent = 'Remarcando...'; drawSum();
    try {
      const r = await api('remarcar', { codigo: st.ag.codigo, whatsapp: st.ag.whatsapp, data: st.date, hora: hm(st.t) });
      st.enviando = false;
      textoDica(false);
      mostrarTicket(r.ticket, 'Agendamento remarcado');
      st.ag = null; atualizarDisp();
    } catch (e) {
      st.enviando = false;
      $('info').innerHTML = '<b>Não deu certo</b>' + esc(e.message);
      const t = $('times'); t.insertAdjacentHTML('afterbegin', `<div class="empty" style="grid-column:1/-1">${esc(e.message)}</div>`);
      $('go').textContent = 'Confirmar novo horário'; $('go').disabled = st.t == null;
      atualizarDisp();
    }
  }

  // Tela "Cancelar ou remarcar"
  function abrirGerenciar(codigo) {
    st.modo = 'gerenciar'; st.ag = null;
    $('bCod').value = codigo || ''; $('berr').textContent = ''; $('bRes').innerHTML = '';
    $('fb').style.display = '';
    show(4);
    (codigo ? $('bFone') : $('bCod')).focus({ preventScroll: true });
  }

  const NOMES_STATUS = { confirmado: 'Confirmado', cancelado: 'Cancelado', concluido: 'Concluído', faltou: 'Não compareceu' };

  async function buscarAgendamento(ev) {
    ev.preventDefault();
    const cod = $('bCod').value.trim().toUpperCase(), w = soDig($('bFone').value), er = $('berr'), bt = $('bBusca');
    if (!cod) return er.textContent = 'Digite o código do ticket (ex.: LM-AB12).';
    if (w.length < 10) return er.textContent = 'Digite o WhatsApp com DDD.';
    er.textContent = ''; bt.disabled = true; bt.textContent = 'Buscando...';
    try {
      const r = await api('buscarAgendamento', { codigo: cod, whatsapp: w });
      st.ag = Object.assign({}, r.ticket, { whatsapp: w });
      desenharEncontrado(r.ticket, r.status, r.pode_alterar);
      drawSum();
    } catch (e) { er.textContent = e.message; }
    bt.disabled = false; bt.textContent = 'Buscar agendamento';
  }

  function desenharEncontrado(tk, status, pode) {
    const B = TEMA.botao;
    let extra = `<div class="tk-row"><span>Situação</span><b>${esc(NOMES_STATUS[status] || status)}</b></div>`;
    if (status === 'confirmado' && pode) {
      extra += `<div class="acts"><button type="button" class="${B}" id="bRem">Remarcar</button><button type="button" class="${B}" id="bCan">Cancelar agendamento</button></div><p class="err" id="gerr" role="alert"></p>`;
    } else if (status === 'confirmado') {
      const motivo = D.config.cancelamento_ligado
        ? 'O prazo para cancelar ou remarcar pelo link é de ' + D.config.prazo_cancelar_horas + ' h antes. Fale direto com o studio.'
        : 'Para cancelar ou remarcar, fale direto com o studio.';
      extra += `<p class="hint">${esc(motivo)}</p><div class="acts"><a class="${B} wa" href="https://wa.me/${esc(D.estudio.whatsapp)}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a></div>`;
    }
    $('fb').style.display = 'none';
    $('bRes').innerHTML = `<div class="ticket">${htmlTicket(tk, 'Seu agendamento', extra, true)}</div><button type="button" class="again" id="bOutro">Buscar outro código</button>`;
  }

  async function cancelar(bt) {
    if (!bt.dataset.confirmar) {
      bt.dataset.confirmar = '1';
      bt.textContent = 'Toque de novo para confirmar o cancelamento';
      return;
    }
    bt.disabled = true; bt.textContent = 'Cancelando...';
    try {
      await api('cancelar', { codigo: st.ag.codigo, whatsapp: st.ag.whatsapp });
      $('bRes').innerHTML = `<div class="ticket"><div class="tk-top"><small>Pronto</small><${TEMA.tituloTicket}>Agendamento cancelado</${TEMA.tituloTicket}><p>${esc(st.ag.servico)} · ${esc(fmtDia(st.ag.data))} às ${esc(st.ag.hora)}</p></div><div class="tk-body"><p class="hint">O horário foi liberado. Se quiser, é só escolher outro.</p></div></div><button type="button" class="again" id="bNovo">Fazer um novo agendamento</button>`;
      st.ag = null; atualizarDisp();
    } catch (e) {
      $('gerr').textContent = e.message; bt.disabled = false; bt.textContent = 'Cancelar agendamento'; delete bt.dataset.confirmar;
    }
  }

  function iniciarRemarcacao() {
    st.modo = 'remarcar'; st.t = null; st.sv = null;
    montarOcupados();
    st.date = primeiroDiaLivre();
    textoDica(true);
    drawDays(); drawTimes(); show(0);
  }

  // ---------------------------------------------------------------
  // 8. Cliques e digitação
  // ---------------------------------------------------------------
  function ligarEventos() {
    $('days').addEventListener('click', e => { const b = e.target.closest('.day'); if (!b || b.disabled) return; st.date = b.dataset.k; st.t = null; st.sv = null; drawDays(); drawTimes(); drawSum(); });
    $('times').addEventListener('click', e => { const b = e.target.closest('.tm'); if (!b || b.disabled) return; st.t = +b.dataset.t; st.sv = null; drawTimes(); drawSum(); });
    $('svcs').addEventListener('click', e => { const b = e.target.closest('.sv'); if (!b || b.disabled) return; st.sv = b.dataset.id; drawSvcs(); drawSum(); });
    $('pv').addEventListener('click', () => $('days').scrollBy({ left: -320, behavior: 'smooth' }));
    $('nx').addEventListener('click', () => $('days').scrollBy({ left: 320, behavior: 'smooth' }));
    $('days').addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('days').scrollBy({ left: 160 }); if (e.key === 'ArrowLeft') $('days').scrollBy({ left: -160 }); });
    $('steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) show(+b.dataset.s); });
    const mascara = e => { const v = e.target.value.replace(/\D/g, '').slice(0, 11); e.target.value = v.length > 6 ? `(${v.slice(0, 2)}) ${v.slice(2, v.length - 4)}-${v.slice(-4)}` : v.length > 2 ? `(${v.slice(0, 2)}) ${v.slice(2)}` : v; };
    $('fone').addEventListener('input', mascara);
    $('bFone').addEventListener('input', mascara);
    $('cupom').addEventListener('input', () => { if (st.cupom) { st.cupom = ''; st.desc = 0; $('cupMsg').textContent = ''; drawSum(); } });
    $('aplica').addEventListener('click', async () => {
      const c = $('cupom').value.trim().toUpperCase(), m = $('cupMsg'), bt = $('aplica');
      if (!c) { m.className = 'err'; m.textContent = 'Digite um cupom.'; return; }
      bt.disabled = true; m.className = 'ok-msg okm'; m.textContent = 'Conferindo...';
      try {
        const r = await api('validarCupom', { codigo: c });
        st.cupom = r.codigo; st.desc = r.desconto_pct;
        m.className = 'ok-msg okm'; m.textContent = 'Cupom aplicado: ' + st.desc + '% de desconto.';
      } catch (e) { st.cupom = ''; st.desc = 0; m.className = 'err'; m.textContent = e.message; }
      bt.disabled = false; drawSum();
    });
    $('go').addEventListener('click', () => {
      if (st.enviando) return;
      if (st.step === 3) return reset();
      if (st.modo === 'gerenciar') return reset();
      if (st.modo === 'remarcar') return confirmarRemarcacao();
      if (st.step === 0) return show(1);
      if (st.step === 1) return show(2);
      confirmarAgendamento();
    });
    $('again').addEventListener('click', reset);
    const ger = $('gerenciar'); if (ger) ger.addEventListener('click', () => abrirGerenciar(''));
    $('fb').addEventListener('submit', buscarAgendamento);
    $('bRes').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'bCan') cancelar(b);
      if (b.id === 'bRem') iniciarRemarcacao();
      if (b.id === 'bOutro') abrirGerenciar('');
      if (b.id === 'bNovo') reset();
    });
    // Voltou para a aba depois de um tempo? Atualiza os horários.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && D.disp && Date.now() - D.recebidoEm > 120000) atualizarDisp(); });
  }

  // ---------------------------------------------------------------
  // 9. Carregando, bloqueado ou erro
  // ---------------------------------------------------------------
  const css = document.createElement('style');
  css.textContent = '.lumi-estado #steps,.lumi-estado #bkPanel .scr,.lumi-estado #sum,.lumi-estado .sum,.lumi-estado #gerenciar{display:none!important}#estado{display:none}.lumi-estado #estado{display:block}#estado .acts{max-width:360px;margin:14px auto 0}';
  document.head.appendChild(css);

  function estado(titulo, texto, whats) {
    document.body.classList.add('lumi-estado');
    $('estado').innerHTML = '<b>' + esc(titulo) + '</b><br>' + esc(texto)
      + (whats ? `<div class="acts"><a class="${TEMA.botao} wa" href="https://wa.me/${esc(whats)}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a></div>` : '');
  }

  async function iniciar() {
    estado('Carregando a agenda...', 'Só um instante.');
    if (/COLE_AQUI/.test(LUMI_API)) return estado('Falta a URL da API', 'Abra o arquivo agenda.js e cole a URL da API na linha LUMI_API.');
    if (!SLUG) return estado('Link incompleto', 'Peça ao studio o link de agendamento completo.');
    let r;
    try { r = await apiGet('pagina'); }
    catch (e) {
      return estado('Não foi possível abrir a agenda', /não encontrado/i.test(e.message) ? 'Este link de agendamento não existe. Confira com o studio.' : e.message);
    }
    if (r.bloqueado) {
      document.title = (r.estudio && r.estudio.nome_studio ? r.estudio.nome_studio + ' · ' : '') + 'Agenda indisponível';
      if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar({ estudio: r.estudio || {}, config: {}, servicos: [], galeria: [], disponibilidade: null });
      const w = r.estudio && r.estudio.whatsapp ? soDig(r.estudio.whatsapp) : '';
      return estado('Agenda indisponível no momento', 'Fale direto com o studio.', w ? (w.length <= 11 ? '55' + w : w) : '');
    }
    D.estudio = r.estudio; D.config = r.config; D.servicos = r.servicos || []; D.disp = r.disponibilidade; D.recebidoEm = Date.now();
    document.title = 'Agendar · ' + D.estudio.nome_studio;
    if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar(r);
    const cb = $('cupBox'); if (cb) cb.style.display = D.config.cupom_ligado ? '' : 'none';
    document.body.classList.remove('lumi-estado');
    ligarEventos();
    montarOcupados();
    st.date = primeiroDiaLivre();
    drawDays(); drawTimes();
    if (CODIGO_LINK) abrirGerenciar(CODIGO_LINK); else show(0, true);
  }

  iniciar();
})();
