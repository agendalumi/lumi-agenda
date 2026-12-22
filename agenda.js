/**
 * LUMI AGENDA – agenda.js (versão v3.4, 21/12/2026)
 * Motor da página de agendamento da cliente final.
 * Ele busca os dados reais na API (Apps Script) e faz tudo funcionar:
 * dias, horários livres, serviços que cabem, cupom, agendar, ticket,
 * cancelar e remarcar. O visual fica no index.html.
 *
 * v3.3: o link do lembrete (…/?s=studio&l=...) abre direto o agendamento
 * da cliente com os botões Confirmar presença, Remarcar e Cancelar.
 *
 * ÚNICA COISA QUE VOCÊ MUDA AQUI: a linha LUMI_API logo abaixo.
 *
 * Etapa 4: este mesmo arquivo também move os sites do plano Completo
 * (pastas delicado/, luxo/ e moderno/). O link do studio continua o
 * mesmo (…/?s=nome-do-studio): se o studio usa um modelo, a página
 * leva a cliente sozinha para o modelo certo, sem buscar tudo de novo.
 *
 * v3.2: o WhatsApp vem primeiro (quem já agendou não digita mais nada),
 * o sinal no Pix virou a etapa "4. Sinal" com Pix copia e cola e QR Code
 * (com o valor), o comprovante pode ser foto ou PDF, e tudo fica guardado
 * no aparelho: se a cliente sair para abrir o banco, volta de onde parou.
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
    rolar: null,           // função que o modelo usa para rolar a tela até o painel
    modelo: 'padrao',      // qual página é esta: padrao (Básico), delicado, luxo ou moderno
    raiz: './'             // caminho até a pasta principal do site ('../' dentro dos modelos)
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
  // Abriu pelo ícone instalado no celular (sem ?s=)? Usa o último studio visitado.
  if (!SLUG) { try { SLUG = localStorage.getItem('lumi_slug') || ''; } catch (e) { /* sem armazenamento */ } }
  if (!SLUG && location.protocol === 'file:') SLUG = 'studio-teste'; // teste no computador
  const CODIGO_LINK = (params.get('c') || '').trim().toUpperCase();
  // Voltou do Mercado Pago depois de pagar o sinal: .../?s=studio&pago=...
  let PAGO_LINK = (params.get('pago') || '').trim();
  // Veio pelo link do lembrete no WhatsApp: .../?s=studio&l=...
  const LEMBRETE_LINK = (params.get('l') || '').trim();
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
    if (!j.ok) { const er = new Error(j.erro || 'Algo deu errado. Tente de novo.'); er.tipo = j.tipo || ''; throw er; }
    return j;
  }

  async function apiGet(acao) {
    let r;
    try { r = await fetch(LUMI_API + '?acao=' + acao + '&s=' + encodeURIComponent(SLUG)); }
    catch (e) { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('O sistema não respondeu direito. Tente de novo.'); }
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
    comprovante: '',   // foto do comprovante do Pix do sinal (já reduzida)
    comprovanteNome: '',
    conhecida: null,   // v3.2: o WhatsApp já tem cadastro? null = ainda não sabemos
    forcarDados: false,// a cliente tocou em "Não é você?" e quer preencher nome e nascimento
    dadosOk: false,    // já passou pelos dados (libera a etapa do sinal)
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
      const t0 = paraMin(st.ag.hora), t1 = t0 + st.ag.duracao_min + GAP();
      [...ocup[st.ag.data]].forEach(t => { if (t + STEP() > t0 && t < t1) ocup[st.ag.data].delete(t); });
    }
  }

  // Mesmas regras do protótipo e da API
  const ocupado = (k, t) => !!(ocup[k] && ocup[k].has(t));
  const passou = (k, t) => k < D.disp.hoje || (k === D.disp.hoje && t <= agoraMin() + 60);
  const slots = k => blocos(k).flatMap(([a, b]) => { const r = []; for (let t = a; t + STEP() <= b; t += STEP()) if (!passou(k, t)) r.push({ t: t, busy: ocupado(k, t) }); return r; });
  function cabe(k, t, m) {
    const n = Math.ceil((m + GAP()) / STEP()), bl = blocos(k).find(([a, b]) => t >= a && t < b);
    if (!bl || t + m > bl[1]) return false;   // termina até o fim do expediente
    for (let i = 0; i < n; i++) { const x = t + i * STEP(); if (x >= bl[1]) break; if (ocupado(k, x) || passou(k, x)) return false; }
    return true;
  }
  // Ao remarcar, só vale horário onde o serviço inteiro cabe. Ao agendar, só fica verde o horário
  // em que cabe pelo menos o serviço mais curto (antes dava para escolher um horário sem nenhum serviço).
  const menorServico = () => D.servicos.length ? Math.min(...D.servicos.map(s => s.duracao_min)) : 0;
  const livre = (k, s) => !s.busy && cabe(k, s.t, st.modo === 'remarcar' ? st.ag.duracao_min : menorServico());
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
  const sinalMp = () => !!(D.config.sinal && D.config.sinal.modo === 'mp');
  const sinal = () => { const x = D.config.sinal; if (!x || !x.valor) return 0; return svc() ? Math.min(Number(x.valor), total()) : Number(x.valor); };
  // v3.2: sinal no Pix vira uma etapa própria (5), depois dos dados e antes do ticket
  const etapaSinal = () => !!(D.config.sinal && D.config.sinal.modo !== 'mp' && Number(D.config.sinal.valor) > 0 && (!svc() || total() > 0));   // cupom de 100%: não tem sinal
  const ORDEM = () => etapaSinal() ? [0, 1, 2, 5, 3] : [0, 1, 2, 3];
  const pos = n => ORDEM().indexOf(n);
  const maxStep = () => st.t == null ? 0 : !st.sv ? 1 : etapaSinal() && st.dadosOk ? 5 : 2;

  function drawSum() {
    const s = svc(), tk = st.ticket || (PIX && PIX.ticket);
    let rows, tot;
    if (st.step === 3 && tk) {
      rows = [['Dia', fmtCurto(tk.data)], ['Horário', tk.hora], ['Serviço', tk.servico], ['Duração', dur(tk.duracao_min)]];
      if (tk.desconto_pct) rows.push(['Desconto', tk.desconto_pct + '%']);
      if (PIX && tk.sinal) rows.push(['Sinal', brl(tk.sinal)]);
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
      if (s && sinal()) rows.push([sinalMp() ? 'Sinal' : 'Sinal no Pix', brl(sinal())]);
      tot = s ? brl(total()) : '—';
    }
    $('lst').innerHTML = rows.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('') + `<div class="tot"><span>Total</span><b>${tot}</b></div>`;

    const info = $('info'), go = $('go');
    if (st.step === 3) info.innerHTML = '<b>' + esc(st.tituloTicket) + '</b>' + (st.ticket ? 'Seu ticket está acima.' : '');
    else if (st.step === 5) info.innerHTML = '<b>Falta o sinal</b>' + brl(sinal()) + (st.comprovante ? ' · comprovante ✓' : ' no Pix');
    else if (st.modo === 'gerenciar') info.innerHTML = '<b>Cancelar ou remarcar</b>Busque pelo código do ticket.';
    else if (!st.date) info.innerHTML = '<b>Escolha um dia</b>Os horários livres aparecem em verde.';
    else if (st.t == null) info.innerHTML = '<b>' + esc(fmtDia(st.date)) + '</b>' + (st.modo === 'remarcar' ? 'Escolha o novo horário.' : 'Agora escolha um horário.');
    else info.innerHTML = `<b>${esc(fmtDM(st.date))} às ${hm(st.t)}</b>` + (st.modo === 'remarcar' ? esc(st.ag.servico) : s ? esc(s.nome) + ' · ' + brl(total()) : 'Escolha o serviço.');

    if (st.enviando) { go.disabled = true; return; }
    if (st.step === 3) { go.textContent = PIX ? 'Já paguei' : 'Novo agendamento'; go.disabled = false; }
    else if (st.modo === 'gerenciar') { go.textContent = 'Voltar para agendar'; go.disabled = false; }
    else if (st.modo === 'remarcar') { go.textContent = 'Confirmar novo horário'; go.disabled = st.t == null; }
    else {
      go.textContent = st.step === 5 ? 'Confirmar agendamento'
        : st.step === 2 ? (sinal() && sinalMp() ? 'Pagar sinal e confirmar' : etapaSinal() ? 'Ir para o sinal' : 'Confirmar agendamento') : 'Continuar';
      go.disabled = (st.step === 0 && st.t == null) || (st.step === 1 && !st.sv);
      // Cliente pausada: o botão vira o atalho do WhatsApp (nunca leva ao sinal)
      if (st.step === 2 && st.pausada) { go.textContent = 'Chamar no WhatsApp'; go.disabled = false; }
    }

    const steps = $('steps');
    steps.style.display = st.modo === 'agendar' ? '' : 'none';
    const agora = pos(st.step), limite = pos(maxStep());
    steps.querySelectorAll('button').forEach(b => {
      const n = +b.dataset.s, p = pos(n);
      b.classList.toggle('on', n === st.step); b.classList.toggle('ok', p < agora);
      b.disabled = st.step === 3 ? n !== 3 : p > limite;
    });
    guardarRascunhoLogo();
    const ger = $('gerenciar'); if (ger) ger.style.display = D.config.cancelamento_ligado && st.modo === 'agendar' && st.step !== 3 ? '' : 'none';
  }

  function telas() { return document.querySelectorAll('#bkPanel .scr'); }
  function show(n, semRolar) {
    st.step = n;
    telas().forEach((s, i) => s.classList.toggle('on', i === n));
    if (n === 1) drawSvcs();
    if (n === 2 || n === 5) desenharSinal();
    if (n === 2) prepararDados();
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
    if (tk.sinal) msg += tk.sinal_mp ? `\nSinal pago no Mercado Pago: ${brl(tk.sinal)}` : `\nSinal pago no Pix: ${brl(tk.sinal)} (comprovante enviado)`;
    if (podeGerenciar) msg += `\nCancelar ou remarcar: ${linkGerenciar(tk.codigo)}`;
    const gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(tk.servico + ' · ' + studio.nome)
      + '&dates=' + cal(ini) + '/' + cal(fim) + '&ctz=America/Sao_Paulo&location=' + encodeURIComponent(studio.endereco || '')
      + '&details=' + encodeURIComponent('Código ' + tk.codigo);
    const valor = brl(tk.valor_final) + (tk.desconto_pct ? ' (' + tk.desconto_pct + '% off)' : '');
    const regras = (tk.regras || []).map(r => '<li>' + esc(r) + '</li>').join('');
    let acts = '';
    if (!semBotoes) {
      acts = `<div class="acts"><a class="${B} wa" href="https://api.whatsapp.com/send?phone=${esc(studio.whatsapp)}&text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Enviar no WhatsApp do studio</a><a class="${B}" href="${gcal}" target="_blank" rel="noopener">Salvar no calendário</a>`
        + (studio.endereco ? `<a class="${B}" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(studio.endereco)}" target="_blank" rel="noopener">Ver endereço no mapa</a>` : '')
        + (podeGerenciar ? `<a class="${B}" href="${linkGerenciar(tk.codigo)}">Cancelar ou remarcar</a>` : '') + '</div>';
    }
    return `<div class="tk-top">${TEMA.brilho ? '<span class="glow"></span>' : ''}<small>${esc(titulo)}</small><${H}>${esc(dataObj(tk.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }))} · ${esc(tk.hora)}</${H}><p>${esc(tk.servico)}</p></div><div class="tear"></div><div class="tk-body">
      <div class="tk-row"><span>Cliente</span><b>${esc(tk.cliente_nome)}</b></div><div class="tk-row"><span>Quando</span><b>${esc(quando)}</b></div><div class="tk-row"><span>Duração</span><b>${dur(tk.duracao_min)}</b></div><div class="tk-row"><span>Valor</span><b>${valor}</b></div>${tk.sinal ? `<div class="tk-row"><span>${tk.sinal_mp ? 'Sinal pago' : 'Sinal pago no Pix'}</span><b>${brl(tk.sinal)}</b></div><div class="tk-row"><span>Pagar no dia</span><b>${brl(tk.restante)}</b></div>` : ''}<div class="tk-row"><span>Código</span><b class="${TEMA.classeCodigo}">${esc(tk.codigo)}</b></div>
      ${tk.aviso_falta && !semBotoes ? `<p class="lumi-aviso">${esc(tk.aviso_falta)}</p>` : ''}${extra || ''}${acts}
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
      aplicarDisp(r.disponibilidade);
    } catch (e) { /* sem internet: fica com os dados que já tem */ }
  }

  function aplicarDisp(disp) {
    D.disp = disp; D.recebidoEm = Date.now();
    montarOcupados();
    if (st.date && dias().indexOf(st.date) < 0) { st.date = null; st.t = null; st.sv = null; }
    if (st.date && st.t != null && !slots(st.date).some(s => s.t === st.t && livre(st.date, s))) { st.t = null; st.sv = null; }
    drawDays(); drawTimes(); if (st.step === 1) drawSvcs(); drawSum();
  }

  // ---------------------------------------------------------------
  // Cópia da página no aparelho (abre na hora e confere por trás)
  // Só vale no MESMO dia e por até 6 horas. Os horários são sempre
  // conferidos de novo, e o servidor confere outra vez ao agendar.
  // ---------------------------------------------------------------
  const CHAVE_LOCAL = 'lumi_pagina_' + SLUG;
  function salvarPagina(r) {
    try {
      if (r && r.ok && !r.bloqueado) localStorage.setItem(CHAVE_LOCAL, JSON.stringify({ em: Date.now(), r: r }));
      else localStorage.removeItem(CHAVE_LOCAL);
    } catch (e) { /* aparelho sem espaço: tudo bem */ }
  }
  function lerPagina() {
    try {
      const x = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null');
      if (!x || !x.r || !x.r.disponibilidade || x.r.bloqueado) return null;
      if (Date.now() - x.em > 6 * 3600e3 || x.r.disponibilidade.hoje !== hojeSP()) return null;
      return x;
    } catch (e) { return null; }
  }
  function hojeSP() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return ''; }
  }
  const partesFixas = r => JSON.stringify([r.estudio, r.config, r.servicos, r.galeria, r.vitrine]);
  /** Recarrega a página no máximo 1 vez a cada 30 s (nunca fica em loop). */
  function recarregarUmaVez() {
    try {
      const t = Number(sessionStorage.getItem('lumi_recarregou') || 0);
      if (Date.now() - t < 30000) return false;
      sessionStorage.setItem('lumi_recarregou', String(Date.now()));
    } catch (e) { return false; }
    location.reload();
    return true;
  }
  /** Depois de abrir com a cópia: busca a página nova e atualiza só o que mudou. */
  async function conferirPorTras(velha) {
    let r;
    try { r = await apiGet('pagina'); } catch (e) { return; }   // sem internet: fica com a cópia
    salvarPagina(r);
    if ((r.bloqueado || modeloDoStudio(r.estudio) !== modeloDoStudio(velha.estudio)) && recarregarUmaVez()) return;
    if (r.bloqueado) return;
    if (partesFixas(r) !== partesFixas(velha)) {
      // O studio mudou algo (serviço, preço, foto...). Se a cliente ainda não escolheu nada, recarrega já com o novo.
      if (st.modo === 'agendar' && st.step === 0 && st.t == null && !lerRascunho() && recarregarUmaVez()) return;
      D.estudio = r.estudio; D.config = r.config; D.servicos = r.servicos || [];
    }
    const nadaEscolhido = st.modo === 'agendar' && st.step === 0 && st.t == null;
    aplicarDisp(r.disponibilidade);
    if (nadaEscolhido) { st.date = primeiroDiaLivre(); drawDays(); drawTimes(); }
  }

  function primeiroDiaLivre() { return dias().find(k => slots(k).some(s => livre(k, s))) || null; }

  function reset() {
    pararPix();
    st.modo = 'agendar'; st.date = primeiroDiaLivre(); st.t = null; st.sv = null; st.desc = 0; st.cupom = ''; st.ag = null; st.ticket = null; st.comprovante = ''; st.comprovanteNome = '';
    st.conhecida = null; st.forcarDados = false; st.dadosOk = false;
    apagarRascunho();
    $('f').reset(); desenharSinal(); $('cupMsg').textContent = ''; $('ferr').textContent = ''; if ($('serr')) $('serr').textContent = '';
    preencherFoneGuardado();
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

  /**
   * Confere os dados da cliente (etapa 3). Quem já tem cadastro manda só o WhatsApp.
   * Devolve os dados prontos ou null (e mostra o erro na tela).
   */
  async function lerDados() {
    const er = $('ferr'), fone = soDig($('fone').value);
    if (fone.length < 10) { er.textContent = 'Confira o WhatsApp com DDD.'; return null; }
    if (st.conhecida === null && !st.forcarDados) await conferirCadastro(true);
    if (st.pausada) { er.innerHTML = 'Toque em <b>Chamar o studio no WhatsApp</b> para combinar o seu horário.'; desenharCadastro(); return null; }
    const curto = st.conhecida === true && !st.forcarDados;
    const nome = $('nome').value.trim().replace(/\s+/g, ' '), nasc = $('nasc').value;
    if (!curto) {
      if (nome.split(' ').length < 2) { er.textContent = 'Escreva nome e sobrenome.'; return null; }
      if (!nasc) { er.textContent = 'Informe a data de nascimento.'; return null; }
    }
    let email = '';
    if (sinalMp() && sinal() && $('sinalEmail')) {
      email = guardarEmail($('sinalEmail').value);
      if (!email) { er.textContent = 'Confira o seu e-mail. O Mercado Pago precisa dele para gerar o Pix.'; $('sinalEmail').focus(); return null; }
    }
    if (!$('lgpd').checked) { er.textContent = 'Marque a concordância para continuar.'; return null; }
    er.textContent = '';
    return { nome: curto ? '' : nome, whatsapp: fone, nascimento: curto ? '' : nasc, email: email };
  }

  /** Botão principal na etapa 3: com sinal no Pix vai para a etapa do sinal; sem sinal, já confirma. */
  async function seguirDosDados() {
    const dados = await lerDados();
    if (!dados) return;
    if (etapaSinal()) { st.dadosOk = true; return show(5); }
    confirmarAgendamento(dados);
  }

  // Número deste pedido: se a internet cair e ela tocar de novo, o sistema devolve o mesmo agendamento (não marca duas vezes)
  let PEDIDO = { chave: '', id: '' };
  function idDoPedido(whats) {
    const chave = [st.date, st.t, st.sv, whats].join('|');
    if (PEDIDO.chave !== chave) PEDIDO = { chave: chave, id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) };
    return PEDIDO.id;
  }

  async function confirmarAgendamento(dadosProntos) {
    const dados = dadosProntos || await lerDados();
    if (!dados) { if (st.step === 5) show(2); return; }
    const er = st.step === 5 && $('serr') ? $('serr') : $('ferr');
    if (sinal() && !sinalMp() && !st.comprovante) { er.textContent = 'Anexe o comprovante do Pix do sinal para confirmar.'; return; }
    er.textContent = '';
    st.enviando = true; $('go').textContent = 'Confirmando...'; drawSum();
    try {
      const r = await api('agendar', { data: st.date, hora: hm(st.t), id_servico: st.sv, nome: dados.nome, whatsapp: dados.whatsapp, nascimento: dados.nascimento, cupom: st.cupom, aceite_lgpd: true, comprovante: sinal() && !sinalMp() ? st.comprovante : '', email: dados.email || '', pedido: idDoPedido(dados.whatsapp) });
      PEDIDO = { chave: '', id: '' };
      guardarFone(dados.whatsapp);
      apagarRascunho();
      // Sinal pelo Mercado Pago: o horário fica guardado e a cliente vai pagar
      if (r.pagamento && (r.pagamento.url || r.pagamento.pix)) return irPagar(Object.assign({ ticket: r.ticket }, r.pagamento));
      st.enviando = false;
      mostrarTicket(r.ticket, 'Agendamento confirmado');
      atualizarDisp();
    } catch (e) {
      st.enviando = false;
      if (e.tipo === 'precisa_dados') {
        // O cadastro não estava completo: pede nome e nascimento
        st.conhecida = false; st.forcarDados = true; st.dadosOk = false;
        show(2); desenharCadastro(); $('ferr').textContent = e.message; drawSum(); return;
      }
      if (e.tipo === 'email_da_conta') { if ($('sinalEmail')) $('sinalEmail').focus(); }
      if (e.tipo === 'cliente_bloqueada') { st.pausada = true; show(2); desenharCadastro(); drawSum(); return; }
      if (e.tipo === 'limite_free') { er.innerHTML = esc(e.message) + ` <a href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Abrir o WhatsApp do studio</a>`; drawSum(); return; }
      er.textContent = e.message;
      if (/ocupado|não cabe|livre/i.test(e.message)) { er.textContent += ' Toque em "1. Dia e horário" para escolher de novo.'; await atualizarDisp(); }
      drawSum();
    }
  }

  async function confirmarRemarcacao() {
    st.enviando = true; $('go').textContent = 'Remarcando...'; drawSum();
    try {
      const r = await api('remarcar', Object.assign(chaveAg(), { data: st.date, hora: hm(st.t) }));
      st.enviando = false;
      textoDica(false);
      mostrarTicket(r.ticket, 'Agendamento remarcado');
      st.ag = null; atualizarDisp();
    } catch (e) {
      st.enviando = false;
      $('info').innerHTML = '<b>Não deu certo</b>' + esc(e.message);
      if (e.tipo === 'cliente_bloqueada') $('info').innerHTML += ` <a href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Abrir o WhatsApp</a>`;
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

  /** Como o servidor acha o agendamento dela: link do lembrete ou código + WhatsApp. */
  function chaveAg() { return st.ag.l ? { l: st.ag.l } : { codigo: st.ag.codigo, whatsapp: st.ag.whatsapp }; }

  /** Abriu pelo link do lembrete: já mostra o agendamento com Confirmar, Remarcar e Cancelar. */
  async function abrirLembrete() {
    st.modo = 'gerenciar'; st.ag = null;
    $('fb').style.display = 'none'; $('berr').textContent = '';
    $('bRes').innerHTML = '<p class="hint">Buscando o seu agendamento...</p>';
    show(4);
    try {
      const r = await api('lembrete', { l: LEMBRETE_LINK });
      st.ag = Object.assign({}, r.ticket, { l: LEMBRETE_LINK });
      desenharEncontrado(r.ticket, r.status, r.pode_alterar, r.presenca_em);
      drawSum();
    } catch (e) {
      $('bRes').innerHTML = '';
      $('fb').style.display = '';
      $('berr').textContent = e.message + ' Você também pode buscar pelo código do ticket.';
    }
  }

  async function confirmarPresenca(bt) {
    bt.disabled = true; bt.textContent = 'Confirmando...';
    try {
      const r = await api('confirmarPresenca', chaveAg());
      desenharEncontrado(r.ticket, 'confirmado', st.pode, r.presenca_em, true);
    } catch (e) { $('gerr').textContent = e.message; bt.disabled = false; bt.textContent = 'Confirmar presença'; }
  }

  const NOMES_STATUS = { confirmado: 'Confirmado', cancelado: 'Cancelado', concluido: 'Concluído', faltou: 'Não compareceu', aguardando_pagamento: 'Esperando o sinal', expirado: 'Sinal não pago a tempo' };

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

  function desenharEncontrado(tk, status, pode, presenca, acabouDeConfirmar) {
    const B = TEMA.botao;
    st.pode = pode;
    const nome = status === 'confirmado' && presenca ? 'Presença confirmada ✓' : (NOMES_STATUS[status] || status);
    let extra = `<div class="tk-row"><span>Situação</span><b>${esc(nome)}</b></div>`;
    if (acabouDeConfirmar) extra += `<p class="hint">Obrigada! O studio já sabe que você vem. 💛</p>`;
    const confirmar = status === 'confirmado' && st.ag && st.ag.l && !presenca;
    if (confirmar) extra += `<div class="acts"><button type="button" class="${B}" id="bConf">Confirmar presença</button></div>`;
    if (status === 'confirmado' && pode) {
      extra += `<div class="acts"><button type="button" class="${B}" id="bRem">Remarcar</button><button type="button" class="${B}" id="bCan">Cancelar agendamento</button></div><p class="err" id="gerr" role="alert"></p>`;
    } else if (status === 'confirmado') {
      const motivo = D.config.cancelamento_ligado
        ? 'O prazo para cancelar ou remarcar pelo link é de ' + D.config.prazo_cancelar_horas + ' h antes. Fale direto com o studio.'
        : 'Para cancelar ou remarcar, fale direto com o studio.';
      extra += `<p class="hint">${esc(motivo)}</p><div class="acts"><a class="${B} wa" href="https://wa.me/${esc(D.estudio.whatsapp)}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a></div>`;
      if (confirmar) extra += '<p class="err" id="gerr" role="alert"></p>';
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
      await api('cancelar', chaveAg());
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
  // 7b. Sinal (só aparece se o studio ligou o sinal)
  //  - Pix: etapa própria "4. Sinal", depois dos dados. A cliente copia a
  //    chave, paga no app do banco e anexa o comprovante (foto, print ou PDF).
  //  - Mercado Pago: aviso na etapa dos dados; ao confirmar, vai pagar lá.
  // ---------------------------------------------------------------
  function desenharSinal() {
    const box = $('sinalBox'); if (!box) return;
    const x = D.config.sinal, v = sinal();
    if (!x || !v) { box.style.display = 'none'; return; }
    box.style.display = '';
    $('sinalValor').textContent = brl(v);
    const s0 = svc();
    $('sinalResto').textContent = s0 ? 'O restante (' + brl(Math.max(0, total() - v)) + ') você paga no dia do atendimento.' : '';
    if (sinalMp()) return;
    $('sinalChave').textContent = x.pix;
    $('sinalTitular').textContent = 'Recebedor: ' + (x.titular || D.estudio.nome_studio);
    desenharQr();
    const prev = $('sinalPrevia'), txt = $('sinalAnexoTxt'), anexo = $('sinalAnexo');
    if (!st.comprovante) {
      prev.hidden = true; prev.removeAttribute('src'); $('sinalPdf').hidden = true;
      anexo.classList.remove('ok'); txt.textContent = '📎 Anexar comprovante do Pix'; $('sinalFoto').value = '';
    } else {
      const pdf = /^data:application\/pdf/.test(st.comprovante);
      if (pdf) { prev.hidden = true; $('sinalPdf').hidden = false; $('sinalPdf').textContent = '📄 ' + (st.comprovanteNome || 'comprovante.pdf'); }
      else { prev.src = st.comprovante; prev.hidden = false; $('sinalPdf').hidden = true; }
      anexo.classList.add('ok'); txt.textContent = '✓ Comprovante anexado (toque para trocar)';
    }
  }

  const CSS_SINAL = '.lumi-sinal{border:1.5px dashed var(--brand,#1d1b22);border-radius:14px;padding:14px;margin:4px 0 2px;display:grid;gap:10px;background:var(--card,#fff)}'
    + '.lumi-sinal>b{font-size:15px}.lumi-sinal p{margin:0;color:var(--mute,#6c6874);font-size:13px;line-height:1.45}'
    + '.lumi-sinal .chave{display:flex;gap:8px;align-items:center}.lumi-sinal .chave code{flex:1;min-width:0;overflow-wrap:anywhere;font:600 14px/1.3 ui-monospace,monospace;color:var(--ink,#1d1b22);background:var(--gbg,#e2f4ea);border-radius:10px;padding:10px 12px}'
    + '.lumi-sinal .chave button{border:0;border-radius:10px;background:var(--brand,#1d1b22);color:var(--onbrand,#fff);font-family:inherit;font-weight:600;font-size:14px;padding:10px 14px;cursor:pointer;flex:none}'
    + '.lumi-sinal .anexo{position:relative;overflow:hidden;display:flex!important;align-items:center;justify-content:center;min-height:54px;border-radius:12px;border:0;background:var(--brand,#1d1b22);color:var(--onbrand,#fff);font-family:inherit;font-weight:600!important;font-size:15px;padding:12px 14px;text-align:center;cursor:pointer;visibility:visible!important;opacity:1!important}'
    + '.lumi-sinal .anexo input{position:absolute;inset:0;width:100%!important;height:100%!important;opacity:0;cursor:pointer;margin:0;padding:0;border:0;font-size:0;display:block!important}'
    + '.lumi-sinal .anexo.ok{background:var(--green,#11804f);color:#fff}.lumi-sinal img{max-height:160px;max-width:100%;border-radius:10px;justify-self:start}'
    + '.lumi-sinal .pdf{font-size:14px;color:var(--ink,#1d1b22);background:var(--gbg,#e2f4ea);border-radius:10px;padding:10px 12px;margin:0}'
    + '.lumi-sinal .passos{margin:0;padding-left:20px;color:var(--mute,#6c6874);font-size:13px;line-height:1.6}'
    + '.lumi-sinal .copiacola{border:0;border-radius:12px;min-height:54px;background:var(--green,#11804f);color:#fff;font-family:inherit;font-weight:700;font-size:16px;padding:12px 14px;cursor:pointer}'
    + '.lumi-sinal .qr{display:grid;justify-items:center;gap:6px;text-align:center}.lumi-sinal .qr>div{width:190px;max-width:70%;background:#fff;border-radius:12px;padding:8px;line-height:0}.lumi-sinal .qr svg{width:100%;height:auto;display:block}'
    + '.lumi-email{margin-top:2px}.lumi-email input{width:100%;font-size:16px!important}'
    + '.lumi-pix{border-style:solid}.lumi-espera{display:flex;align-items:center;gap:10px;font-size:14px!important;color:var(--ink,#1d1b22)!important}'
    + '.lumi-roda{flex:none;width:18px;height:18px;border-radius:50%;border:2.5px solid var(--line,#ddd);border-top-color:var(--green,#11804f);animation:lumiRoda 1s linear infinite}@keyframes lumiRoda{to{transform:rotate(360deg)}}'
    + '.lumi-sinal details.outra summary{cursor:pointer;font-size:13px;color:var(--mute,#6c6874);padding:4px 0}.lumi-sinal details.outra .chave{margin-top:8px}'
    + '.lumi-aviso{margin:12px 0 4px;padding:12px 14px;border-radius:12px;background:var(--gbg);color:var(--ink);font-size:14px;line-height:1.5}'
    + '.lumi-cad{margin:-6px 0 0;font-size:13px;line-height:1.45;color:var(--mute,#6c6874)}.lumi-cad.ok{color:var(--green,#11804f);font-weight:600}'
    + '.lumi-pausa{margin:4px 0 0;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,currentColor 6%,transparent);color:inherit;font-size:14px}'
    + '.lumi-pausa-bt{display:flex;align-items:center;justify-content:center;margin-top:10px;min-height:46px;border-radius:12px;background:#25d366;color:#fff!important;font-weight:600;text-decoration:none}'
    + '.lumi-cad button{background:none;border:0;padding:0;margin-left:6px;color:inherit;font:inherit;font-weight:500;text-decoration:underline;cursor:pointer;min-height:auto}';

  // E-mail do Pix: fica guardado só neste aparelho, para não precisar digitar de novo na próxima vez
  function emailGuardado() { try { return localStorage.getItem('lumi_email') || ''; } catch (e) { return ''; } }
  function guardarEmail(v) {
    const e = String(v || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) return '';
    try { localStorage.setItem('lumi_email', e); } catch (x) { /* tudo bem */ }
    return e;
  }

  /** Cria a etapa "4. Sinal" (Pix) ou o aviso do Mercado Pago. Os 7 modelos de site usam a mesma estrutura. */
  function montarSinal() {
    if (!D.config.sinal || $('sinalBox')) return;
    const lgpd = $('lgpd'); if (!lgpd) return;
    const css = document.createElement('style'); css.textContent = CSS_SINAL; document.head.appendChild(css);
    const div = document.createElement('div');
    div.id = 'sinalBox'; div.className = 'lumi-sinal';
    if (sinalMp()) {
      // Mercado Pago: nada para anexar. Ao confirmar, ela paga no Pix (v3.4: o sinal é só no Pix).
      // v3.3e: o Pix aparece aqui mesmo (QR Code e copia e cola) e o ticket abre sozinho quando o Pix cai.
      div.innerHTML = '<b>Sinal para garantir o horário: <span id="sinalValor"></span></b>'
        + '<p>Ao tocar em "Pagar sinal e confirmar", o Pix aparece aqui mesmo. Assim que você pagar, seu ticket abre sozinho. '
        + 'Seu horário fica guardado por ' + (D.config.sinal.reserva_min || 30) + ' minutos.</p>'
        + '<label class="lumi-email">Seu e-mail<input type="text" id="sinalEmail" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="voce@email.com"></label>'
        + '<p>O Mercado Pago pede um e-mail para gerar o Pix.</p><p id="sinalResto"></p>';
      setTimeout(() => {
        const e = $('sinalEmail'); if (!e) return;
        if (!e.value) e.value = emailGuardado();
        e.addEventListener('change', () => guardarEmail(e.value));
      }, 0);
      lgpd.closest('label').before(div);
      desenharSinal();
      return;
    }
    // Etapa nova no topo: "4. Sinal" antes do "Ticket" (que vira 5)
    const passos = $('steps'), liDados = passos.querySelector('button[data-s="2"]'), liTicket = passos.querySelector('button[data-s="3"]');
    if (liDados && liTicket) {
      const li = liDados.closest('li').cloneNode(true), bt = li.querySelector('button');
      bt.dataset.s = '5'; bt.textContent = '4. Sinal'; bt.classList.remove('on', 'ok');
      liTicket.closest('li').before(li);
      liTicket.textContent = liTicket.textContent.replace(/^\s*4\./, '5.');
    }
    const s2 = $('s2'), tit = s2.querySelector('h2,h3'), dica = s2.querySelector('.hint');
    const sec = document.createElement('section');
    sec.className = 'scr'; sec.id = 's5';
    const T = tit ? tit.tagName.toLowerCase() : 'h3';
    sec.innerHTML = '<' + T + '>Sinal para garantir o horário</' + T + '>'
      + '<p class="' + (dica ? dica.className : 'hint') + '">Pode abrir o app do banco à vontade: seus dados ficam guardados aqui até você voltar.</p>';
    div.innerHTML = '<b>Valor do sinal: <span id="sinalValor"></span></b>'
      + '<ol class="passos"><li>Toque em "Copiar código Pix" (o valor já vai junto).</li><li>No app do banco, escolha <b>Pix copia e cola</b>, cole e pague.</li><li>Volte aqui e anexe o comprovante (print, foto ou PDF).</li></ol>'
      + '<button type="button" class="copiacola" id="sinalCopiaCola">Copiar código Pix</button>'
      + '<div class="qr" id="sinalQr" hidden><div id="sinalQrImg"></div><p>Pagando por outro celular? Aponte a câmera do app do banco para o QR Code.</p></div>'
      + '<p id="sinalTitular"></p>'
      + '<details class="outra"><summary>Prefere usar a chave Pix?</summary><div class="chave"><code id="sinalChave"></code><button type="button" id="sinalCopiar">Copiar</button></div></details>'
      + '<p id="sinalResto"></p>'
      + '<label class="anexo" id="sinalAnexo"><span id="sinalAnexoTxt">📎 Anexar comprovante do Pix</span><input type="file" id="sinalFoto" accept="image/*,application/pdf" aria-label="Anexar comprovante do Pix"></label>'
      + '<img id="sinalPrevia" alt="Comprovante anexado" hidden><p class="pdf" id="sinalPdf" hidden></p>'
      + '<p class="err" id="serr" role="alert"></p>';
    sec.appendChild(div);
    $('bkPanel').appendChild(sec);
    const copiar = async (texto, bt, normal, el) => {
      try { await navigator.clipboard.writeText(texto); }
      catch (e) {
        // Navegador antigo: copia por um campo escondido
        const ta = document.createElement('textarea'); ta.value = texto; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, texto.length);
        try { document.execCommand('copy'); } catch (e2) { /* fica selecionado */ }
        ta.remove();
      }
      bt.textContent = 'Copiado! Agora cole no app do banco ✓'; if (el) bt.classList.add('ok');
      setTimeout(() => { bt.textContent = normal; bt.classList.remove('ok'); }, 2500);
      guardarRascunho();   // antes de ela sair para o banco
    };
    $('sinalCopiar').addEventListener('click', () => copiar(D.config.sinal.pix, $('sinalCopiar'), 'Copiar'));
    $('sinalCopiaCola').addEventListener('click', () => copiar(codigoPix(), $('sinalCopiaCola'), 'Copiar código Pix', true));
    $('sinalFoto').addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const txt = $('sinalAnexoTxt'), er = $('serr'); txt.textContent = 'Preparando...';
      try {
        if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
          if (f.size > 3 * 1024 * 1024) throw new Error('pdf grande');
          st.comprovante = await lerArquivo(f); st.comprovanteNome = f.name;
        } else { st.comprovante = await reduzirFoto(f, 1400); st.comprovanteNome = ''; }
        er.textContent = '';
        desenharSinal(); drawSum(); guardarRascunho();
      } catch (er2) {
        st.comprovante = ''; desenharSinal();
        er.textContent = /pdf/.test(er2.message) ? 'Esse PDF é grande demais. Tire um print do comprovante e anexe a imagem.' : 'Não consegui ler esse arquivo. Tire um print do comprovante e tente de novo.';
      }
    });
    desenharSinal();
  }

  // ---------- Pix copia e cola (BR Code do Banco Central) e QR Code ----------
  /** Arruma a chave no formato que o Pix espera (telefone com +55, CPF/CNPJ só números, e-mail minúsculo). */
  function chavePix(c) {
    const t = String(c || '').trim(), d = t.replace(/\D/g, '');
    if (/@/.test(t)) return t.toLowerCase();
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) return t.toLowerCase();
    if (/^\+/.test(t)) return '+' + d;
    if (d.length === 14) return d;                                    // CNPJ
    if (d.length === 11 && (/\d{3}\.\d{3}\.\d{3}-\d{2}/.test(t) || (!/[()]/.test(t) && cpfValido(d)))) return d;   // CPF
    if (d.length === 10 || d.length === 11) return '+55' + d;         // celular
    if ((d.length === 12 || d.length === 13) && d.slice(0, 2) === '55') return '+' + d;
    return t;
  }
  function cpfValido(d) {
    if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
    const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  }
  function crc16(s) {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  /** Código "Pix copia e cola" com a chave do studio e o valor do sinal. */
  function codigoPix() {
    const x = D.config.sinal || {}, v = sinal();
    const f = (id, t) => id + String(t.length).padStart(2, '0') + t;
    const limpa = (t, max) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, max).trim();
    const conta = f('00', 'br.gov.bcb.pix') + f('01', chavePix(x.pix).slice(0, 77));
    const p = f('00', '01') + f('01', '11') + f('26', conta) + f('52', '0000') + f('53', '986') + (v > 0 ? f('54', v.toFixed(2)) : '') +
      f('58', 'BR') + f('59', limpa(x.titular || D.estudio.nome_studio, 25) || 'RECEBEDOR') + f('60', limpa(x.cidade, 15) || 'BRASIL') +
      f('62', f('05', '***')) + '6304';
    return p + crc16(p);
  }
  let qrPromessa = null, qrFeito = '';
  function carregarQr() {
    if (window.qrcode) return Promise.resolve();
    return qrPromessa || (qrPromessa = new Promise((ok, falha) => {
      const sc = document.createElement('script'); sc.src = (TEMA.raiz || './') + 'modelos/qrcode.js?v=1';
      sc.onload = ok; sc.onerror = () => { qrPromessa = null; falha(new Error('qr')); }; document.head.appendChild(sc);
    }));
  }
  async function desenharQr() {
    const cod = codigoPix(); if (cod === qrFeito) return;
    try {
      await carregarQr();
      const q = window.qrcode(0, 'M'); q.addData(cod); q.make();
      $('sinalQrImg').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      $('sinalQr').hidden = false; qrFeito = cod;
    } catch (e) { $('sinalQr').hidden = true; /* sem QR: o copia e cola continua funcionando */ }
  }

  function lerArquivo(arquivo) {
    return new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => falha(new Error('arquivo')); r.readAsDataURL(arquivo); });
  }

  // ---------------------------------------------------------------
  // 7c. Dados da cliente: o WhatsApp vem primeiro. Se ela já agendou
  //     neste studio, não precisa digitar nome nem nascimento.
  // ---------------------------------------------------------------
  const rotulo = id => { const el = $(id); return el ? el.closest('label') : null; };
  let dadosMontados = false, buscaCad = null, ultimoFoneBuscado = '';

  function prepararDados() {
    if (dadosMontados) return desenharCadastro();
    dadosMontados = true;
    const lf = rotulo('fone'), ln = rotulo('nome');
    if (lf && ln && (ln.compareDocumentPosition(lf) & Node.DOCUMENT_POSITION_FOLLOWING)) ln.before(lf);   // WhatsApp em primeiro
    const p = document.createElement('p'); p.id = 'cadInfo'; p.className = 'lumi-cad'; p.setAttribute('aria-live', 'polite');
    lf.after(p);
    p.addEventListener('click', e => {
      if (!e.target.closest('button')) return;
      st.forcarDados = true; desenharCadastro(); $('nome').focus();
    });
    let espera = null;
    $('fone').addEventListener('input', () => {
      const f = soDig($('fone').value);
      if (f === ultimoFoneBuscado && st.conhecida !== null) return;
      st.conhecida = null; st.pausada = false; st.forcarDados = false; st.dadosOk = false;
      clearTimeout(espera); desenharCadastro();
      if (f.length >= 10) espera = setTimeout(() => conferirCadastro(false), 700);
    });
    $('fone').addEventListener('blur', () => { if (st.conhecida === null && soDig($('fone').value).length >= 10) conferirCadastro(false); });
    if (soDig($('fone').value).length >= 10 && st.conhecida === null) conferirCadastro(false);
    desenharCadastro();
  }

  /** Mostra ou esconde nome e nascimento conforme o cadastro. */
  function desenharCadastro() {
    const p = $('cadInfo'); if (!p) return;
    const fone = soDig($('fone').value), curto = st.conhecida === true && !st.forcarDados;
    const mostrar = !st.pausada && (st.forcarDados || st.conhecida === false);
    // v3.3c: cliente pausada pelo studio. Sem expor nada: só pede para falar com o studio, ANTES do sinal.
    if (st.pausada && fone.length >= 10) {
      [rotulo('nome'), rotulo('nasc')].forEach(l => { if (l) l.style.display = 'none'; });
      p.className = 'lumi-cad lumi-pausa';
      p.innerHTML = 'Para este horário, o studio confirma com você direto pelo WhatsApp. É rapidinho! 💛' +
        '<a class="lumi-pausa-bt" href="' + esc(linkFalarComStudio()) + '" target="_blank" rel="noopener">Chamar o studio no WhatsApp</a>';
      return;
    }
    [rotulo('nome'), rotulo('nasc')].forEach(l => { if (l) l.style.display = !mostrar ? 'none' : ''; });
    p.className = 'lumi-cad' + (curto ? ' ok' : '');
    if (fone.length < 10) p.textContent = 'Comece pelo seu WhatsApp. Se você já agendou aqui, não precisa preencher mais nada.';
    else if (buscaCad || st.conhecida === null) p.textContent = 'Procurando seu cadastro...';
    else if (curto) p.innerHTML = '✓ Que bom te ver de novo! Seu cadastro já está aqui.<button type="button">Não é você?</button>';
    else if (st.conhecida === false && !st.forcarDados) p.textContent = 'Primeira vez por aqui? Preencha seu nome e a data de nascimento.';
    else p.textContent = '';
  }

  /** Pergunta ao sistema se esse WhatsApp já tem cadastro (só sim ou não, nunca o nome). */
  async function conferirCadastro(esperar) {
    const fone = soDig($('fone').value);
    if (fone.length < 10) return;
    if (buscaCad && ultimoFoneBuscado === fone) { if (esperar) await buscaCad; return; }
    ultimoFoneBuscado = fone;
    const pedido = api('conhecerCliente', { whatsapp: fone }).then(r => r || {}).catch(() => ({}));
    buscaCad = pedido; desenharCadastro();
    const res = await pedido;
    if (buscaCad !== pedido) return;
    buscaCad = null;
    if (soDig($('fone').value) !== fone) return;   // ela mudou o número enquanto buscava
    st.conhecida = !!res.conhecida; st.pausada = !!res.pausada;
    desenharCadastro(); drawSum(); guardarRascunhoLogo();
  }

  const CHAVE_FONE = 'lumi_fone';
  function guardarFone(f) { try { localStorage.setItem(CHAVE_FONE, f); } catch (e) { /* tudo bem */ } }
  function preencherFoneGuardado() {
    try {
      const f = localStorage.getItem(CHAVE_FONE) || '';
      if (f && !soDig($('fone').value)) { $('fone').value = f; $('fone').dispatchEvent(new Event('input')); }
    } catch (e) { /* tudo bem */ }
  }

  // ---------------------------------------------------------------
  // 7d. Rascunho no aparelho: se a cliente minimizar para abrir o banco
  //     (ou o celular recarregar a página), ela volta de onde parou.
  //     Vale por 3 horas. Os horários são conferidos de novo ao voltar.
  // ---------------------------------------------------------------
  const CHAVE_RASCUNHO = 'lumi_rascunho_' + SLUG;
  let timerRascunho = null, podeGuardar = false;
  function guardarRascunhoLogo() { if (!podeGuardar) return; clearTimeout(timerRascunho); timerRascunho = setTimeout(guardarRascunho, 400); }
  function guardarRascunho() {
    if (!podeGuardar) return;
    clearTimeout(timerRascunho);
    if (st.modo !== 'agendar' || st.step === 3 || st.step === 4 || st.t == null || st.enviando) return;
    const x = { em: Date.now(), step: st.step, date: st.date, t: st.t, sv: st.sv, cupom: st.cupom, desc: st.desc,
      nome: $('nome').value, fone: $('fone').value, nasc: $('nasc').value, lgpd: $('lgpd').checked,
      conhecida: st.conhecida, pausada: !!st.pausada, forcar: st.forcarDados, dadosOk: st.dadosOk, comprovante: st.comprovante, comprovanteNome: st.comprovanteNome };
    try { localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(x)); }
    catch (e) { try { x.comprovante = ''; localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(x)); } catch (e2) { /* sem espaço */ } }
  }
  function apagarRascunho() { clearTimeout(timerRascunho); try { localStorage.removeItem(CHAVE_RASCUNHO); } catch (e) { /* tudo bem */ } }
  function lerRascunho() {
    try {
      const x = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) || 'null');
      if (x && Date.now() - x.em < 3 * 3600e3 && x.date && x.t != null) return x;
      localStorage.removeItem(CHAVE_RASCUNHO);
    } catch (e) { /* tudo bem */ }
    return null;
  }
  /** Volta a tela exatamente para onde ela estava. Devolve true se deu certo. */
  function restaurarRascunho() {
    const x = lerRascunho(); if (!x) return false;
    $('fone').value = x.fone || ''; $('nome').value = x.nome || ''; $('nasc').value = x.nasc || ''; $('lgpd').checked = !!x.lgpd;
    st.conhecida = x.conhecida === true || x.conhecida === false ? x.conhecida : null; st.forcarDados = !!x.forcar; st.pausada = !!x.pausada;
    if (st.conhecida !== null) ultimoFoneBuscado = soDig(x.fone);
    if (x.cupom && D.config.cupom_ligado) { st.cupom = x.cupom; st.desc = Number(x.desc) || 0; $('cupom').value = x.cupom; $('cupMsg').className = 'ok-msg okm'; $('cupMsg').textContent = 'Cupom aplicado: ' + st.desc + '% de desconto.'; }
    st.comprovante = x.comprovante || ''; st.comprovanteNome = x.comprovanteNome || '';
    const sv = D.servicos.find(s => s.id === x.sv);
    const aindaLivre = dias().indexOf(x.date) >= 0 && slots(x.date).some(s => s.t === x.t && livre(x.date, s)) && (!sv || cabe(x.date, x.t, sv.duracao_min));
    if (!aindaLivre) {
      st.date = dias().indexOf(x.date) >= 0 ? x.date : primeiroDiaLivre(); st.t = null; st.sv = null;
      drawDays(); drawTimes(); show(0, true);
      $('info').innerHTML = '<b>Aquele horário foi ocupado</b>Seus dados estão guardados. Escolha outro horário.';
      return true;
    }
    st.date = x.date; st.t = x.t; st.sv = sv ? sv.id : null; st.dadosOk = !!x.dadosOk && !!st.sv;
    drawDays(); drawTimes();
    const passo = Math.min(pos(x.step) >= 0 ? pos(x.step) : 0, pos(maxStep()));
    show(ORDEM()[passo], true);
    return true;
  }

  /** Diminui a foto no próprio celular antes de enviar (fica leve e rápida). */
  function reduzirFoto(arquivo, max) {
    return new Promise((ok, falha) => {
      const url = URL.createObjectURL(arquivo), img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('imagem')); };
      img.src = url;
    });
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
      bt.disabled = false; drawSum(); desenharSinal();
    });
    $('go').addEventListener('click', () => {
      if (st.enviando) return;
      if (st.step === 3 && PIX) return perguntarPix(false, true); // Pix na tela: o botão de baixo vira "Já paguei"
      if (st.step === 3) return reset();
      if (st.modo === 'gerenciar') return reset();
      if (st.modo === 'remarcar') return confirmarRemarcacao();
      if (st.step === 0) return show(1);
      if (st.step === 1) return show(2);
      if (st.step === 2 && st.pausada) { window.open(linkFalarComStudio(), '_blank', 'noopener'); return; }
      if (st.step === 2) return seguirDosDados();
      confirmarAgendamento();
    });
    $('again').addEventListener('click', reset);
    const ger = $('gerenciar'); if (ger) ger.addEventListener('click', () => abrirGerenciar(''));
    $('fb').addEventListener('submit', buscarAgendamento);
    $('bRes').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'bConf') confirmarPresenca(b);
      if (b.id === 'bCan') cancelar(b);
      if (b.id === 'bRem') iniciarRemarcacao();
      if (b.id === 'bOutro') abrirGerenciar('');
      if (b.id === 'bNovo') reset();
    });
    // Voltou do Mercado Pago pelo botão "voltar" do celular: a página vem congelada, então abre de novo
    window.addEventListener('pageshow', e => { if (e.persisted && st.enviando) location.reload(); });
    // Voltou para a aba depois de um tempo? Atualiza os horários.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && D.disp && Date.now() - D.recebidoEm > 120000) atualizarDisp(); });
  }

  // ---------------------------------------------------------------
  // 9. Carregando, bloqueado ou erro
  // ---------------------------------------------------------------
  const css = document.createElement('style');
  css.textContent = '.lumi-sem-selo .lumi-selo{visibility:hidden}.lumi-estado #steps,.lumi-estado #bkPanel .scr,.lumi-estado #sum,.lumi-estado .sum,.lumi-estado #gerenciar{display:none!important}#estado{display:none}.lumi-estado #estado{display:block}#estado .acts{max-width:360px;margin:14px auto 0}';
  document.head.appendChild(css);

  function estado(titulo, texto, whats) {
    document.body.classList.add('lumi-estado');
    $('estado').innerHTML = '<b>' + esc(titulo) + '</b><br>' + esc(texto)
      + (whats ? `<div class="acts"><a class="${TEMA.botao} wa" href="https://wa.me/${esc(whats)}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a></div>` : '');
  }

  // ---------------------------------------------------------------
  // 10. Modelo certo para cada studio (plano Completo) e ícone no celular
  // ---------------------------------------------------------------
  const MODELOS_SITE = ['delicado', 'luxo', 'moderno', 'requinte', 'aurora', 'editorial'];
  function modeloDoStudio(e) {
    return e && e.plano !== 'basico' && e.plano !== 'free' && MODELOS_SITE.indexOf(e.modelo) >= 0 ? e.modelo : 'padrao';
  }

  /** Se esta página não é o modelo do studio, leva para a certa e devolve true. */
  function irParaModeloCerto(r) {
    const certo = modeloDoStudio(r.estudio);
    if (certo === (TEMA.modelo || 'padrao')) return false;
    if (params.get('previa')) return false;   // a dona está vendo como fica outro modelo
    try {
      // Evita ficar pulando de página em página se algo estiver errado
      const ultimo = JSON.parse(sessionStorage.getItem('lumi_pulo') || '{}');
      if (ultimo.s === SLUG && Date.now() - ultimo.t < 8000) return false;
      sessionStorage.setItem('lumi_pulo', JSON.stringify({ s: SLUG, t: Date.now() }));
      // Entrega os dados já buscados para a próxima página não precisar buscar de novo
      sessionStorage.setItem('lumi_entrega', JSON.stringify({ s: SLUG, t: Date.now(), r: r }));
    } catch (e) { /* sem armazenamento: a outra página busca de novo */ }
    const destino = new URL((TEMA.raiz || './') + (certo === 'padrao' ? '' : certo + '/'), location.href);
    destino.searchParams.set('s', SLUG);
    if (CODIGO_LINK) destino.searchParams.set('c', CODIGO_LINK);
    if (LEMBRETE_LINK) destino.searchParams.set('l', LEMBRETE_LINK);
    if (PAGO_LINK) destino.searchParams.set('pago', PAGO_LINK);
    destino.hash = location.hash;
    location.replace(destino.href);
    return true;
  }

  /** Dados entregues pela página anterior (valem por 1 minuto). */
  function pegarEntrega() {
    try {
      const x = JSON.parse(sessionStorage.getItem('lumi_entrega') || 'null');
      sessionStorage.removeItem('lumi_entrega');
      if (x && x.s === SLUG && Date.now() - x.t < 60000 && x.r && x.r.ok) return x.r;
    } catch (e) { /* ignora */ }
    return null;
  }

  /** No iPhone, o nome do ícone instalado vem desta etiqueta. */
  function nomeNoIcone(nome) {
    let m = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (!m) { m = document.createElement('meta'); m.name = 'apple-mobile-web-app-title'; document.head.appendChild(m); }
    m.content = String(nome || 'Agenda').slice(0, 30);
  }

  async function iniciar() {
    estado('Carregando a agenda...', 'Só um instante.');
    if (/COLE_AQUI/.test(LUMI_API)) return estado('Falta a URL da API', 'Abra o arquivo agenda.js e cole a URL da API na linha LUMI_API.');
    if (!SLUG) return estado('Link incompleto', 'Peça ao studio o link de agendamento completo.');
    let r = pegarEntrega();
    let copia = null;
    if (!r) { copia = lerPagina(); if (copia) r = copia.r; }
    if (!r) {
      try { r = await apiGet('pagina'); }
      catch (e) {
        return estado('Não foi possível abrir a agenda', /não encontrado/i.test(e.message) ? 'Este link de agendamento não existe. Confira com o studio.' : e.message);
      }
    }
    if (!copia) salvarPagina(r);
    try { localStorage.setItem('lumi_slug', SLUG); } catch (e) { /* tudo bem */ }
    if (!r.bloqueado && irParaModeloCerto(r)) return;
    if (r.bloqueado) {
      document.title = (r.estudio && r.estudio.nome_studio ? r.estudio.nome_studio + ' · ' : '') + 'Agenda indisponível';
      if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar({ estudio: r.estudio || {}, config: {}, servicos: [], galeria: [], disponibilidade: null });
      const w = r.estudio && r.estudio.whatsapp ? soDig(r.estudio.whatsapp) : '';
      return estado('Agenda indisponível no momento', 'Fale direto com o studio.', w ? (w.length <= 11 ? '55' + w : w) : '');
    }
    D.estudio = r.estudio; D.config = r.config; D.servicos = r.servicos || []; D.disp = r.disponibilidade;
    D.recebidoEm = copia ? copia.em : Date.now();
    document.title = 'Agendar · ' + D.estudio.nome_studio;
    nomeNoIcone(D.estudio.nome_studio);
    if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar(r);
    // Selo "Feito com Lumi Agenda": só no plano Free
    document.body.classList.toggle('lumi-sem-selo', r.selo === false);
    // Plano Free: os agendamentos do mês pelo link acabaram (cancelar e remarcar pelo código continuam)
    if (r.limite_atingido && !CODIGO_LINK && !PAGO_LINK && !LEMBRETE_LINK) {
      return estado('Agenda online cheia neste mês', 'As vagas para agendar pelo link acabaram por este mês. Chame o studio no WhatsApp para marcar seu horário.', whatsStudio());
    }
    const cb = $('cupBox'); if (cb) cb.style.display = D.config.cupom_ligado ? '' : 'none';
    document.body.classList.remove('lumi-estado');
    ligarEventos();
    montarSinal();
    montarOcupados();
    st.date = primeiroDiaLivre();
    drawDays(); drawTimes();
    if (!PAGO_LINK) PAGO_LINK = pagamentoGuardado();
    if (PAGO_LINK) conferirPagamento(false);
    else if (LEMBRETE_LINK) abrirLembrete();
    else if (CODIGO_LINK) abrirGerenciar(CODIGO_LINK);
    else if (!restaurarRascunho()) { preencherFoneGuardado(); show(0, true); }
    podeGuardar = true;
    // Guarda na hora em que ela sai da página (abrir o banco, trocar de app)
    const sair = () => guardarRascunho();
    document.addEventListener('visibilitychange', () => { if (document.hidden) sair(); });
    window.addEventListener('pagehide', sair);
    $('f').addEventListener('input', guardarRascunhoLogo);
    $('f').addEventListener('change', guardarRascunhoLogo);
    if (copia) conferirPorTras(r);
  }

  // ---------------------------------------------------------------
  // 11. Sinal pelo Mercado Pago (ida e volta)
  // ---------------------------------------------------------------
  const CHAVE_PAG = () => 'lumi_pag_' + SLUG;
  /** Mensagem pronta e educada para a cliente pausada falar com o studio (com o horário que ela escolheu). */
  function linkFalarComStudio() {
    const sv = (D.servicos || []).find(x => x.id === st.sv);
    let t = 'Oi! Tentei agendar pelo link e não consegui concluir.';
    if (st.date && st.t != null) t += ' Queria marcar ' + (sv ? sv.nome + ' ' : '') + 'em ' + fmtDia(st.date) + ', às ' + hm(st.t) + '.';
    t += ' Pode me ajudar? 💛';
    return 'https://wa.me/' + whatsStudio() + '?text=' + encodeURIComponent(t);
  }
  function whatsStudio() { const w = soDig(D.estudio.whatsapp); return w.length <= 11 ? '55' + w : w; }

  /** Guarda o pagamento em andamento (se ela fechar o Mercado Pago e voltar pelo link, a gente confere). */
  function irPagar(pg) {
    apagarRascunho();
    try { localStorage.setItem(CHAVE_PAG(), JSON.stringify({ t: pg.t, em: Date.now() })); } catch (e) { /* tudo bem */ }
    PAGO_LINK = pg.t || PAGO_LINK;
    if (pg.pix) { st.enviando = false; return mostrarPix(pg.pix, pg.reserva_ate || horaMais(pg.reserva_min || 30), pg.ticket); }
    $('go').textContent = 'Abrindo o Mercado Pago...';
    location.href = pg.url;
  }
  const horaMais = min => { const d = new Date(Date.now() + min * 60000); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  // ---------- 11b. Pix na própria página (v3.3e) ----------
  // A cliente vê o QR Code e o copia e cola aqui. A página pergunta ao sistema a cada 5 segundos
  // (só olhando a planilha) e, a cada 30 segundos, confere no Mercado Pago. Pagou: o ticket abre sozinho.
  let PIX = null, pixTimer = 0, pixVoltas = 0, pixVez = 0;
  function pararPix() { clearTimeout(pixTimer); pixTimer = 0; pixVez++; PIX = null; }
  function mostrarPix(pix, ate, ticket) {
    pararPix(); PIX = { ticket: ticket || null }; pixVoltas = 0;
    st.ticket = null; st.tituloTicket = 'Pague o sinal no Pix'; st.modo = 'agendar';
    $('ticket').innerHTML = `<div class="tk-top">${TEMA.brilho ? '<span class="glow"></span>' : ''}<small>Sinal · ${esc(brl(pix.valor || sinal()))}</small><${TEMA.tituloTicket}>Pague o sinal no Pix</${TEMA.tituloTicket}></div><div class="tear"></div>`
      + `<div class="tk-body"><div class="lumi-sinal lumi-pix">`
      + `<ol class="passos"><li>Toque em <b>Copiar código Pix</b>.</li><li>No app do banco, escolha <b>Pix copia e cola</b>, cole e pague.</li><li>Volte para esta página: o ticket abre sozinho.</li></ol>`
      + `<button type="button" class="copiacola" id="pixCopiar">Copiar código Pix</button>`
      + (pix.img ? `<div class="qr"><div><img src="${esc(pix.img)}" alt="QR Code do Pix" style="width:100%;height:auto;display:block"></div><p>Pagando por outro celular? Aponte a câmera do app do banco para o QR Code.</p></div>` : '')
      + `<p class="lumi-espera" id="pixStatus" role="status"><span class="lumi-roda" aria-hidden="true"></span><span>Esperando o pagamento...${ate ? ' Seu horário fica guardado até <b>' + esc(ate) + '</b>.' : ''}</span></p>`
      + `</div><p class="err" id="pagErr" role="alert"></p></div>`;
    show(3);
    $('pixCopiar').addEventListener('click', async e => {
      const b = e.currentTarget;
      let copiou = true;
      try { await navigator.clipboard.writeText(pix.copia); }
      catch (x) {
        const t = document.createElement('textarea'); t.value = pix.copia; document.body.appendChild(t); t.select();
        try { copiou = document.execCommand('copy'); } catch (y) { copiou = false; }
        t.remove();
      }
      if (!copiou) return mostrarCodigoPix(b, pix.copia);
      b.textContent = 'Código copiado ✓ Agora cole no app do banco'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar código Pix'; }, 4000);
    });
    pixTimer = setTimeout(() => perguntarPix(true), 5000);
  }
  /** O navegador não deixou copiar (acontece dentro do Instagram): mostra o código para ela segurar e copiar. */
  function mostrarCodigoPix(botao, codigo) {
    if ($('pixCodigo')) return $('pixCodigo').select();
    const t = document.createElement('textarea');
    t.id = 'pixCodigo'; t.readOnly = true; t.rows = 4; t.value = codigo;
    t.setAttribute('aria-label', 'Código Pix');
    t.style.cssText = 'width:100%;box-sizing:border-box;border:1.5px solid var(--line,#ddd);border-radius:10px;padding:10px;font:14px/1.4 ui-monospace,monospace;background:var(--card,#fff);color:var(--ink,#1d1b22);resize:none';
    botao.after(t); t.focus(); t.select();
    botao.textContent = 'Segure no código abaixo e toque em Copiar';
  }
  /** Pergunta se o Pix caiu. leve = só olha a planilha; tocou = a cliente apertou "Já paguei". */
  async function perguntarPix(leve, tocou) {
    if (!PIX) return;
    clearTimeout(pixTimer);
    const vez = ++pixVez, meu = PIX, bt = $('go');
    if (tocou && bt) { bt.disabled = true; bt.textContent = 'Conferindo...'; }
    pixVoltas++;
    let recado = '';
    try {
      const r = await api('conferirPagamento', { t: PAGO_LINK, leve: !!leve && pixVoltas % 6 !== 0 });
      if (PIX !== meu) return;
      if (r.situacao === 'aprovado') { pararPix(); esquecerPagamento(); mostrarTicket(r.ticket, 'Pix recebido! Agendamento confirmado'); atualizarDisp(); return; }
      if (r.situacao !== 'nao_pago' && r.situacao !== 'pendente') { pararPix(); return conferirPagamento(false); }
      if (tocou) recado = 'O Pix ainda não chegou. Às vezes leva alguns segundos: esta página confere sozinha.';
    } catch (e) { if (tocou) recado = e.message; /* sem internet agora: tenta de novo sozinha */ }
    if (PIX !== meu || vez !== pixVez) return;   // já tem uma conferência mais nova em andamento
    if ($('pagErr') && tocou) $('pagErr').textContent = recado;
    if (bt) { bt.disabled = false; bt.textContent = 'Já paguei'; }
    pixTimer = setTimeout(() => perguntarPix(true), document.hidden ? 15000 : 5000);
  }
  // Voltou do app do banco: confere na hora (no Mercado Pago, não só na planilha)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && PIX) perguntarPix(false); });
  function pagamentoGuardado() {
    try {
      const x = JSON.parse(localStorage.getItem(CHAVE_PAG()) || 'null');
      if (x && Date.now() - x.em < 40 * 60000) return x.t;
      localStorage.removeItem(CHAVE_PAG());
    } catch (e) { /* tudo bem */ }
    return '';
  }
  function esquecerPagamento() {
    try { localStorage.removeItem(CHAVE_PAG()); } catch (e) { /* tudo bem */ }
    PAGO_LINK = '';
    const u = new URL(location.href); u.searchParams.delete('pago');
    history.replaceState(null, '', u.href);
  }

  function telaPagamento(titulo, texto, botoes) {
    st.ticket = null; st.tituloTicket = titulo; st.modo = 'agendar';
    $('ticket').innerHTML = `<div class="tk-top">${TEMA.brilho ? '<span class="glow"></span>' : ''}<small>Sinal</small><${TEMA.tituloTicket}>${esc(titulo)}</${TEMA.tituloTicket}></div><div class="tear"></div><div class="tk-body"><p class="hint">${esc(texto)}</p><div class="acts">${botoes || ''}</div><p class="err" id="pagErr" role="alert"></p></div>`;
    show(3);
    const b1 = $('pagConferir'), b2 = $('pagDeNovo');
    if (b1) b1.addEventListener('click', () => conferirPagamento(false));
    if (b2) b2.addEventListener('click', () => conferirPagamento(true));
  }

  async function conferirPagamento(novoLink) {
    const B = TEMA.botao;
    if (!novoLink) telaPagamento('Conferindo o pagamento...', 'Só um instante.');
    else { const b = $('pagDeNovo'); if (b) { b.disabled = true; b.textContent = 'Abrindo o pagamento...'; } }
    try {
      const r = await api('conferirPagamento', { t: PAGO_LINK, novo_link: !!novoLink, email: emailGuardado() });
      if (r.pagamento && (r.pagamento.url || r.pagamento.pix)) return irPagar(Object.assign({ reserva_ate: r.reserva_ate, ticket: r.ticket }, r.pagamento));
      if (r.situacao === 'nao_pago' && r.pix) return mostrarPix(r.pix, r.reserva_ate, r.ticket);
      const wa = `<a class="${B} wa" href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a>`;
      if (r.situacao === 'aprovado') { esquecerPagamento(); mostrarTicket(r.ticket, 'Agendamento confirmado'); atualizarDisp(); return; }
      if (r.situacao === 'pendente') return telaPagamento('Pagamento em análise', 'O Mercado Pago ainda está confirmando o seu pagamento. Isso costuma levar poucos minutos. Seu horário continua guardado.', `<button type="button" class="${B}" id="pagConferir">Conferir de novo</button>`);
      if (r.situacao === 'nao_pago') return telaPagamento('Falta pagar o sinal', 'Seu horário (' + fmtDia(r.ticket.data) + ' às ' + r.ticket.hora + ') está guardado por pouco tempo. Pague o sinal para confirmar.', `<button type="button" class="${B}" id="pagDeNovo">Pagar o sinal</button><button type="button" class="${B}" id="pagConferir">Já paguei, conferir</button>`);
      esquecerPagamento();
      if (r.situacao === 'fora_do_prazo') return telaPagamento('Pagamento fora do prazo', 'O seu pagamento chegou depois do prazo e o horário já tinha sido ocupado. O studio vai devolver o seu sinal. Se preferir, fale com o studio.', wa);
      atualizarDisp();
      return telaPagamento('O prazo do sinal acabou', 'O sinal não foi pago a tempo e o horário foi liberado. Toque em "Novo agendamento" para escolher outro horário.', '');
    } catch (e) {
      if (/inválido|não encontrado/i.test(e.message)) { esquecerPagamento(); show(0, true); return; }
      telaPagamento('Não consegui conferir agora', e.message, `<button type="button" class="${B}" id="pagConferir">Tentar de novo</button>`);
    }
  }

  // Deixa a página instalável no celular (ícone na tela inicial)
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register((TEMA.raiz || './') + 'sw.js').catch(() => { /* sem problema */ });
  }

  iniciar();
})();
