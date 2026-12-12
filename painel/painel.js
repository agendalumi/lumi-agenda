/**
 * LUMI AGENDA – painel.js
 * Motor do painel da dona do studio: entrar, trocar senha, configurar a
 * agenda respondendo perguntas, ver a agenda do dia e da semana,
 * faturamento previsto, aniversariantes, folgas e ajustes.
 * O visual fica no index.html desta mesma pasta.
 *
 * A linha LUMI_API abaixo precisa ser a MESMA URL que está no agenda.js.
 */
const LUMI_API = 'https://script.google.com/macros/s/AKfycbyPGXuS5AKQG5_d9nW4BufqYPvdptlnyi8Oi2pvlagY2pfqDOXYFjHv3XUiSxHIuAFGuA/exec';

(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Pequenas ajudas
  // ---------------------------------------------------------------
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pad = n => String(n).padStart(2, '0');
  const num = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; };
  const sim = v => v === true || ['sim', 'true', '1'].indexOf(String(v).toLowerCase()) >= 0;
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  const soDig = v => String(v || '').replace(/\D/g, '');
  const paraMin = h => { const p = String(h).split(':'); return (+p[0]) * 60 + (+p[1]); };
  const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const whatsIntl = t => { const d = soDig(t); return d.length <= 11 ? '55' + d : d; };
  const fone = t => { const d = soDig(t); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : d; };
  const wa = (tel, msg) => 'https://wa.me/' + whatsIntl(tel) + '?text=' + encodeURIComponent(msg);
  const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';

  // Datas sempre como texto "AAAA-MM-DD"
  const utc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const somaDias = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
  const diaSemana = s => new Date(utc(s)).getUTCDay();
  const dataObj = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const fmtDia = s => dataObj(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtDM = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
  const fmtDMA = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
  const nomeMes = s => dataObj(s).toLocaleDateString('pt-BR', { month: 'long' });
  // "Hoje" sempre no horário de Brasília, o mesmo fuso da API (mesmo se o celular estiver em outro fuso)
  const hoje = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); } };
  const segundaDe = s => somaDias(s, diaSemana(s) === 0 ? -6 : 1 - diaSemana(s));

  const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];
  // As mesmas 5 cores da página de agendamento do plano Básico
  const CORES = { grafite: ['#1d1b22', '#f2efe9', 'Grafite'], rosa: ['#c2416b', '#f39cbb', 'Rosa'], lilas: ['#7448c8', '#bea4f7', 'Lilás'], vinho: ['#8a2040', '#e891aa', 'Vinho'], azul: ['#2853c9', '#9bb6ff', 'Azul'] };
  const STATUS = { confirmado: 'Confirmado', concluido: 'Atendida', faltou: 'Faltou', cancelado: 'Cancelado' };
  const valido = a => a.status === 'confirmado' || a.status === 'concluido';
  const soma = lista => lista.filter(valido).reduce((t, a) => t + num(a.valor_final), 0);

  // ---------------------------------------------------------------
  // 2. Conversa com a API
  // ---------------------------------------------------------------
  let TOKEN = localStorage.getItem('lumi_token') || '';
  let ME = null;                                 // tudo o que a API devolve em "meusDados"
  const cache = { semanas: {}, meses: {} };
  const limparCache = () => { cache.semanas = {}; cache.meses = {}; };

  async function api(acao, dados) {
    let r;
    try {
      r = await fetch(LUMI_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ acao: acao, token: TOKEN }, dados || {}))
      });
    } catch (e) {
      throw new Error('Sem conexão. Confira a internet e tente de novo.');
    }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('O sistema não respondeu direito. Tente de novo.'); }
    if (!j.ok) {
      const err = new Error(j.erro || 'Algo deu errado. Tente de novo.');
      err.tipo = j.tipo || '';
      if (err.tipo === 'sessao') sessaoExpirada(err.message);
      throw err;
    }
    return j;
  }

  // ---------------------------------------------------------------
  // 3. Telas, avisos e carregando
  // ---------------------------------------------------------------
  function mostrar(v) {
    ['vEntrar', 'vSenha', 'vAssist', 'vApp'].forEach(x => { $(x).hidden = x !== v; });
    $('btAtualizar').hidden = v !== 'vApp';
    window.scrollTo(0, 0);
  }

  function carregando(on, txt) {
    $('carregando').hidden = !on;
    $('carregandoTxt').textContent = txt || 'Carregando...';
  }

  let toastT = 0;
  function toast(msg, ms) {
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }

  function abrirSheet(html) {
    $('sheetIn').innerHTML = html;
    $('sheet').hidden = false;
  }
  function fecharSheet() { $('sheet').hidden = true; $('sheetIn').innerHTML = ''; }
  $('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' || e.target.closest('[data-fechar]')) fecharSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sheet').hidden) fecharSheet(); });

  function aplicarEstudio() {
    const e = ME.estabelecimento;
    const nome = e.nome_studio || 'Lumi Agenda';
    $('tNome').textContent = nome;
    $('tSub').textContent = 'Painel · Oi, ' + primeiroNome(e.nome_pessoa) + '!';
    $('mono').textContent = nome.replace(/^(studio|estúdio|espaço|atelier)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
    const c = CORES[e.cor] || CORES.grafite;
    document.documentElement.style.setProperty('--brand', 'light-dark(' + c[0] + ',' + c[1] + ')');
    document.title = 'Painel · ' + nome;
  }

  function sessaoExpirada(msg) {
    TOKEN = '';
    localStorage.removeItem('lumi_token');
    fecharSheet(); carregando(false);
    $('eErro').textContent = msg || '';
    mostrar('vEntrar');
  }

  // ---------------------------------------------------------------
  // 4. Início: já tem login guardado?
  // ---------------------------------------------------------------
  async function iniciar() {
    if (!TOKEN) { mostrar('vEntrar'); return; }
    carregando(true, 'Abrindo seu painel...');
    try {
      ME = await api('meusDados');
    } catch (e) {
      carregando(false);
      if (e.tipo !== 'sessao') { $('eErro').textContent = e.message; mostrar('vEntrar'); }
      return;
    }
    carregando(false);
    aplicarEstudio();
    if (!sim(ME.config.configurado)) abrirAssistente('tudo', true);
    else abrirApp();
  }

  // ---------------------------------------------------------------
  // 5. Entrar e trocar senha
  // ---------------------------------------------------------------
  $('fEntrar').addEventListener('submit', async e => {
    e.preventDefault();
    const usuario = soDig($('eUsuario').value), senha = $('eSenha').value;
    $('eErro').textContent = '';
    if (usuario.length < 10) { $('eErro').textContent = 'Digite o WhatsApp com DDD.'; return; }
    if (!senha) { $('eErro').textContent = 'Digite a senha.'; return; }
    carregando(true, 'Entrando...');
    try {
      const r = await api('entrar', { usuario: usuario, senha: senha });
      TOKEN = r.token;
      localStorage.setItem('lumi_token', TOKEN);
      $('eSenha').value = '';
      carregando(false);
      if (r.trocar_senha) abrirTrocaSenha(true, senha);
      else iniciar();
    } catch (err) {
      carregando(false);
      $('eErro').textContent = err.message;
    }
  });

  let senhaPrimeiroAcesso = false;
  function abrirTrocaSenha(primeiro, senhaAtual) {
    senhaPrimeiroAcesso = primeiro;
    $('sTitulo').textContent = primeiro ? 'Crie sua senha' : 'Trocar senha';
    $('sDica').textContent = primeiro ? 'No primeiro acesso, troque a senha provisória por uma só sua.' : 'Digite a senha atual e escolha a nova.';
    $('sAtualBox').hidden = primeiro;
    $('sAtual').value = senhaAtual || '';
    $('sNova').value = ''; $('sNova2').value = ''; $('sErro').textContent = '';
    $('sVoltar').hidden = primeiro;
    mostrar('vSenha');
  }
  $('sVoltar').addEventListener('click', () => mostrar('vApp'));
  $('fSenha').addEventListener('submit', async e => {
    e.preventDefault();
    const nova = $('sNova').value, nova2 = $('sNova2').value;
    $('sErro').textContent = '';
    if (nova.length < 6) { $('sErro').textContent = 'A nova senha precisa ter pelo menos 6 caracteres.'; return; }
    if (nova !== nova2) { $('sErro').textContent = 'As duas senhas não estão iguais.'; return; }
    carregando(true, 'Salvando senha...');
    try {
      await api('trocarSenha', { senha_atual: $('sAtual').value, nova_senha: nova });
      carregando(false);
      toast('Senha salva!');
      $('sAtual').value = '';
      if (senhaPrimeiroAcesso) iniciar(); else mostrar('vApp');
    } catch (err) {
      carregando(false);
      if (err.tipo !== 'sessao') $('sErro').textContent = err.message;
    }
  });

  // ---------------------------------------------------------------
  // 6. Assistente por perguntas (configuração da agenda)
  // ---------------------------------------------------------------
  const W = { grupo: 'tudo', primeiro: false, hist: [], q: '', d: null, sv: null, svIdx: -1, cupPct: 10, cupCod: '' };
  const GRUPOS = ['horarios', 'servicos', 'agenda', 'cupons', 'visual', 'contato'];

  function horasOpcoes(sel) {
    let h = '';
    for (let m = 6 * 60; m <= 23 * 60; m += 30) h += '<option' + (hm(m) === sel ? ' selected' : '') + '>' + hm(m) + '</option>';
    if (sel && paraMin(sel) % 30) h = '<option selected>' + sel + '</option>' + h;
    return h;
  }

  // Rascunho: uma cópia de tudo o que a dona já tem, para ela mexer sem estragar nada até confirmar
  function montarRascunho() {
    const e = ME.estabelecimento, c = ME.config;
    const ativos = (ME.horarios || []).filter(h => sim(h.ativo));
    const porDia = {};
    for (let d = 0; d < 7; d++) porDia[d] = { ini: '09:00', fim: '18:00' };
    ativos.forEach(h => { porDia[num(h.dia_semana)] = { ini: h.inicio || '09:00', fim: h.fim || '18:00' }; });
    const p = ativos[0];
    const comAlmoco = ativos.filter(h => h.almoco_inicio && h.almoco_fim)[0];
    return {
      dias: ORDEM_DIAS.filter(d => ativos.some(h => num(h.dia_semana) === d)),
      mesmo: ativos.every(h => h.inicio === (p && p.inicio) && h.fim === (p && p.fim)),
      ini: p ? p.inicio : '09:00', fim: p ? p.fim : '18:00', porDia: porDia,
      almoco: !!comAlmoco, almIni: comAlmoco ? comAlmoco.almoco_inicio : '12:00', almFim: comAlmoco ? comAlmoco.almoco_fim : '13:00',
      intervalo: num(c.intervalo_min), prazo: num(c.prazo_cancelar_horas) || 24, cancel: sim(c.cancelamento_ligado),
      janela: num(c.janela_dias) || 15, ocupados: sim(c.mostrar_ocupados), cupomLigado: sim(c.cupom_ligado),
      cupons: (ME.cupons || []).map(x => Object.assign({}, x)),
      servicos: (ME.servicos || []).map(x => Object.assign({}, x)),
      cor: e.cor || 'grafite', whats: e.whatsapp_studio || e.telefone || '', endereco: e.endereco || '', cidade: e.cidade || '',
      regras: c.regras || ''
    };
  }

  const opt = (val, txt, on, sub) => '<button type="button" class="opt' + (on ? ' on' : '') + '" data-v="' + esc(val) + '">' + txt + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
  const simNao = v => '<div class="opts g2">' + opt('sim', 'Sim', v === true) + opt('nao', 'Não', v === false) + '</div>';
  function inicioDo(g) {
    if (g === 'servicos') return W.d.servicos.length ? 'svLista' : 'svNome';
    if (g === 'visual' && ME.estabelecimento.plano === 'completo') return inicioDo('contato');
    return { horarios: 'dias', agenda: 'prazo', cupons: 'cupom', visual: 'cor', contato: 'whats' }[g] || 'resumo';
  }
  const depoisDe = g => inicioDo(GRUPOS[GRUPOS.indexOf(g) + 1] || 'fim');

  // Cada pergunta: grupo, título, dica, conteúdo, o que fazer ao tocar, validação e próxima pergunta
  const Q = {
    intro: {
      g: 'intro', titulo: 'Vamos deixar sua agenda pronta?',
      dica: 'São perguntas rápidas, respondidas com toques. Leva uns 5 minutos e você pode mudar tudo depois.',
      html: () => '<div class="res"><div><span>1.</span><b>Dias e horários</b></div><div><span>2.</span><b>Serviços e preços</b></div><div><span>3.</span><b>Regras da agenda</b></div><div><span>4.</span><b>Cupom, cor e contato</b></div></div>',
      botao: 'Começar', prox: () => 'dias'
    },
    dias: {
      g: 'horarios', titulo: 'Em quais dias você atende?', dica: 'Toque para marcar ou desmarcar.',
      html: d => '<div class="dias">' + ORDEM_DIAS.map(x => opt(x, CURTOS[x], d.dias.indexOf(x) >= 0)).join('') + '</div>',
      tocar: (d, v) => { v = +v; const i = d.dias.indexOf(v); if (i >= 0) d.dias.splice(i, 1); else d.dias.push(v); d.dias.sort((a, b) => ORDEM_DIAS.indexOf(a) - ORDEM_DIAS.indexOf(b)); return 'redesenhar'; },
      erro: d => d.dias.length ? '' : 'Marque pelo menos um dia.',
      prox: d => d.dias.length > 1 ? 'mesmo' : 'horario'
    },
    mesmo: {
      g: 'horarios', titulo: 'Seu horário é o mesmo em todos esses dias?',
      html: d => simNao(d.mesmo), tocar: (d, v) => { d.mesmo = v === 'sim'; return 'avancar'; },
      prox: d => d.mesmo ? 'horario' : 'horarioDias'
    },
    horario: {
      g: 'horarios', titulo: 'Que horas você começa e que horas termina?',
      html: d => '<div class="f"><label>Começo<select class="inp" data-k="ini">' + horasOpcoes(d.ini) + '</select></label><label>Término<select class="inp" data-k="fim">' + horasOpcoes(d.fim) + '</select></label></div>',
      ler: (d, el) => { d.ini = el.querySelector('[data-k=ini]').value; d.fim = el.querySelector('[data-k=fim]').value; },
      erro: d => paraMin(d.ini) < paraMin(d.fim) ? '' : 'O término precisa ser depois do começo.',
      prox: () => 'almoco'
    },
    horarioDias: {
      g: 'horarios', titulo: 'Qual o horário de cada dia?',
      html: d => d.dias.map(x => '<div class="hrow"><b>' + CURTOS[x] + '</b><select class="inp" data-d="' + x + '" data-k="ini">' + horasOpcoes(d.porDia[x].ini) + '</select><span>até</span><select class="inp" data-d="' + x + '" data-k="fim">' + horasOpcoes(d.porDia[x].fim) + '</select></div>').join(''),
      ler: (d, el) => { el.querySelectorAll('select').forEach(s => { d.porDia[s.dataset.d][s.dataset.k] = s.value; }); },
      erro: d => { const r = d.dias.filter(x => paraMin(d.porDia[x].ini) >= paraMin(d.porDia[x].fim)); return r.length ? 'Confira o horário de ' + NOMES_DIAS[r[0]] + ': o término precisa ser depois do começo.' : ''; },
      prox: () => 'almoco'
    },
    almoco: {
      g: 'horarios', titulo: 'Você faz pausa para almoço?',
      html: d => simNao(d.almoco), tocar: (d, v) => { d.almoco = v === 'sim'; return 'avancar'; },
      prox: d => d.almoco ? 'almocoHora' : 'intervalo'
    },
    almocoHora: {
      g: 'horarios', titulo: 'De que horas a que horas é o almoço?', dica: 'Nos dias em que o almoço fica fora do seu horário, ele é ignorado.',
      html: d => '<div class="f"><label>Começa<select class="inp" data-k="almIni">' + horasOpcoes(d.almIni) + '</select></label><label>Termina<select class="inp" data-k="almFim">' + horasOpcoes(d.almFim) + '</select></label></div>',
      ler: (d, el) => { d.almIni = el.querySelector('[data-k=almIni]').value; d.almFim = el.querySelector('[data-k=almFim]').value; },
      erro: d => {
        if (paraMin(d.almIni) >= paraMin(d.almFim)) return 'O fim do almoço precisa ser depois do começo.';
        return montarHorarios(d).some(h => h.almoco_inicio) ? '' : 'Esse almoço fica fora do seu horário de atendimento.';
      },
      prox: () => 'intervalo'
    },
    intervalo: {
      g: 'horarios', titulo: 'Quanto tempo de intervalo entre uma cliente e outra?', dica: 'Tempo para limpar e arrumar a maca.',
      html: d => '<div class="opts g2">' + [[0, 'Sem intervalo'], [10, '10 min'], [15, '15 min'], [30, '30 min']].map(o => opt(o[0], o[1], d.intervalo === o[0])).join('') + '</div>',
      tocar: (d, v) => { d.intervalo = +v; return 'avancar'; },
      prox: () => depoisDe('horarios')
    },
    svNome: {
      g: 'servicos', titulo: () => W.svIdx >= 0 ? 'Qual o nome do serviço?' : (W.d.servicos.length ? 'Qual o nome do outro serviço?' : 'Qual o nome do seu primeiro serviço?'),
      dica: 'Escreva ou toque numa sugestão.',
      html: () => '<div class="f"><input class="inp" type="text" data-k="nome" maxlength="60" placeholder="Ex.: Design de sobrancelha" value="' + esc(W.sv.nome) + '"></div><div class="opts g2" style="margin-top:12px">' +
        ['Design de sobrancelha', 'Design com henna', 'Brow lamination', 'Lash lifting', 'Extensão de cílios', 'Manutenção de cílios'].map(s => opt(s, '<small style="color:inherit;font-size:14px">' + s + '</small>')).join('') + '</div>',
      tocar: (d, v, el) => { el.querySelector('[data-k=nome]').value = v; W.sv.nome = v; return 'avancar'; },
      ler: (d, el) => { W.sv.nome = el.querySelector('[data-k=nome]').value.trim(); },
      erro: () => W.sv.nome ? '' : 'Escreva o nome do serviço.',
      prox: () => 'svDur'
    },
    svDur: {
      g: 'servicos', titulo: () => 'Quanto tempo leva ' + W.sv.nome + '?',
      html: () => '<div class="opts g4">' + [15, 30, 40, 45, 60, 90, 120, 150].map(m => opt(m, dur(m), num(W.sv.duracao_min) === m)).join('') + '</div>' +
        '<div class="f" style="margin-top:12px"><label>Outro tempo (em minutos)<input class="inp" type="number" inputmode="numeric" min="5" max="600" data-k="outro" value="' + ([15, 30, 40, 45, 60, 90, 120, 150].indexOf(num(W.sv.duracao_min)) < 0 && W.sv.duracao_min ? esc(W.sv.duracao_min) : '') + '"></label></div>',
      tocar: (d, v) => { W.sv.duracao_min = String(v); return 'avancar'; },
      ler: (d, el) => { const o = num(el.querySelector('[data-k=outro]').value); if (o) W.sv.duracao_min = String(o); },
      erro: () => num(W.sv.duracao_min) >= 5 && num(W.sv.duracao_min) <= 600 ? '' : 'Escolha um tempo ou digite os minutos.',
      prox: () => 'svPreco'
    },
    svPreco: {
      g: 'servicos', titulo: () => 'Quanto custa ' + W.sv.nome + '?',
      html: () => '<div class="f"><label>Preço em reais<input class="inp" type="text" inputmode="decimal" data-k="preco" placeholder="Ex.: 45 ou 45,90" value="' + (W.sv.preco !== '' && W.sv.preco != null ? esc(String(W.sv.preco).replace('.', ',')) : '') + '"></label></div>',
      ler: (d, el) => { W.sv.preco = el.querySelector('[data-k=preco]').value.trim().replace(/[^\d,.]/g, ''); },
      erro: () => W.sv.preco !== '' && num(W.sv.preco) >= 0 ? '' : 'Digite o preço (só números).',
      antes: () => {
        const s = Object.assign({}, W.sv, { preco: String(num(W.sv.preco)) });
        if (W.svIdx >= 0) W.d.servicos[W.svIdx] = s; else W.d.servicos.push(s);
      },
      limparHistorico: true, // ao voltar da lista, não passa de novo pelas perguntas deste serviço
      prox: () => 'svLista'
    },
    svLista: {
      g: 'servicos', titulo: 'Quer adicionar outro serviço?', semBotao: true,
      html: d => '<div class="lista">' + d.servicos.map((s, i) => '<div class="it"><div><b>' + esc(s.nome) + '</b><span>' + dur(num(s.duracao_min)) + ' · ' + brl(s.preco) + '</span></div><button type="button" data-ed="' + i + '">Editar</button><button type="button" data-rm="' + i + '">Remover</button></div>').join('') + '</div>' +
        '<div class="opts g2">' + opt('sim', 'Sim, adicionar') + opt('nao', 'Não, continuar') + '</div>',
      tocar: (d, v) => {
        if (v === 'sim') { novoServico(-1); return 'ir:svNome'; }
        if (!d.servicos.length) return 'erro:Cadastre pelo menos um serviço.';
        return 'avancar';
      },
      extra: (d, el) => {
        el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { d.servicos.splice(+b.dataset.rm, 1); if (!d.servicos.length) { novoServico(-1); irPara('svNome', true); } else desenhar(); });
        el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { novoServico(+b.dataset.ed); irPara('svNome'); });
      },
      prox: () => depoisDe('servicos')
    },
    prazo: {
      g: 'agenda', titulo: 'Com quanta antecedência a cliente pode cancelar ou remarcar pelo link?',
      html: d => '<div class="opts g2">' + [12, 24, 48].map(h => opt(h, h + ' horas', d.cancel && d.prazo === h, h === 24 ? 'o mais comum' : '')).join('') + opt('nao', 'Não deixar', !d.cancel, 'só falando com você') + '</div>',
      tocar: (d, v) => { if (v === 'nao') d.cancel = false; else { d.cancel = true; d.prazo = +v; } return 'avancar'; },
      prox: () => 'janela'
    },
    janela: {
      g: 'agenda', titulo: 'Até quanto tempo para frente a cliente pode agendar?',
      html: d => '<div class="opts g2">' + [[7, '1 semana'], [15, '15 dias'], [30, '1 mês'], [90, '3 meses']].map(o => opt(o[0], o[1], d.janela === o[0])).join('') + '</div>',
      tocar: (d, v) => { d.janela = +v; return 'avancar'; },
      prox: () => 'ocupados'
    },
    ocupados: {
      g: 'agenda', titulo: 'Os horários já ocupados aparecem para a cliente?',
      html: d => '<div class="opts">' + opt('nao', 'Esconder', !d.ocupados, 'ela só vê os horários livres') + opt('sim', 'Mostrar riscados', d.ocupados, 'ela vê que a agenda está movimentada') + '</div>',
      tocar: (d, v) => { d.ocupados = v === 'sim'; return 'avancar'; },
      prox: () => depoisDe('agenda')
    },
    cupom: {
      g: 'cupons', titulo: 'Quer oferecer cupom de desconto?', dica: 'A cliente digita o código na hora de agendar.',
      html: d => simNao(d.cupomLigado), tocar: (d, v) => { d.cupomLigado = v === 'sim'; return 'avancar'; },
      prox: d => d.cupomLigado ? 'cupLista' : depoisDe('cupons')
    },
    cupLista: {
      g: 'cupons', titulo: 'Seus cupons',
      dica: 'Crie um código fácil de lembrar, como BEMVINDA ou AMIGA10.',
      html: d => '<div class="lista">' + (d.cupons.length ? d.cupons.map((c, i) => '<div class="it"><div><b>' + esc(c.codigo) + '</b><span>' + num(c.desconto_pct) + '% de desconto · usado ' + num(c.usos) + ' vez(es)</span></div><button type="button" data-rm="' + i + '">Remover</button></div>').join('') : '<div class="empty">Nenhum cupom ainda.</div>') + '</div>' +
        '<div class="f"><label>Novo cupom<input class="inp" type="text" data-k="cod" maxlength="20" autocapitalize="characters" placeholder="Ex.: BEMVINDA" value="' + esc(W.cupCod) + '"></label></div>' +
        '<div class="opts g4" style="margin-top:10px">' + [5, 10, 15, 20].map(p => opt(p, p + '%', W.cupPct === p)).join('') + '</div>' +
        '<button type="button" class="btn" data-add style="width:100%;margin-top:10px">+ Adicionar cupom</button>',
      tocar: (d, v) => { W.cupPct = +v; return 'redesenhar'; },
      ler: (d, el) => { W.cupCod = el.querySelector('[data-k=cod]').value; },
      extra: (d, el) => {
        el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { d.cupons.splice(+b.dataset.rm, 1); desenhar(); });
        el.querySelector('[data-add]').onclick = () => {
          const cod = el.querySelector('[data-k=cod]').value.trim().toUpperCase().replace(/\s+/g, '');
          if (!cod) return mostrarErro('Escreva o código do cupom.');
          if (d.cupons.some(c => c.codigo === cod)) return mostrarErro('Esse cupom já existe.');
          d.cupons.push({ codigo: cod, desconto_pct: String(W.cupPct), validade: '', limite_uso: '', usos: '0', ativo: 'sim' });
          W.cupCod = '';
          desenhar();
        };
      },
      erro: d => {
        if (W.cupCod.trim()) return 'Toque em "+ Adicionar cupom" para salvar o cupom que você escreveu.';
        return d.cupons.length ? '' : 'Crie pelo menos um cupom, ou volte e responda Não.';
      },
      prox: () => depoisDe('cupons')
    },
    cor: {
      g: 'visual', titulo: 'Qual cor combina com o seu studio?', dica: 'É a cor dos botões da sua página de agendamento.',
      html: d => '<div class="cores">' + Object.keys(CORES).map(k => '<button type="button" class="cor' + (d.cor === k ? ' on' : '') + '" data-v="' + k + '" aria-label="' + CORES[k][2] + '" style="background:' + CORES[k][0] + '"></button>').join('') + '</div><p class="hint" style="text-align:center;margin-top:12px">' + (CORES[d.cor] || CORES.grafite)[2] + '</p>',
      tocar: (d, v) => { d.cor = v; return 'redesenhar'; },
      prox: () => depoisDe('visual')
    },
    whats: {
      g: 'contato', titulo: 'Em qual WhatsApp as clientes falam com você?', dica: 'É para esse número que vai o ticket do agendamento.',
      html: d => '<div class="f"><input class="inp" type="tel" inputmode="numeric" data-k="whats" placeholder="(21) 98888-7777" value="' + esc(fone(d.whats)) + '"></div>',
      ler: (d, el) => { d.whats = soDig(el.querySelector('[data-k=whats]').value); },
      erro: d => d.whats.length >= 10 && d.whats.length <= 13 ? '' : 'Digite o WhatsApp com DDD.',
      prox: () => 'endereco'
    },
    endereco: {
      g: 'contato', titulo: 'Onde fica o studio?', dica: 'Aparece no ticket, com o botão de ver no mapa.',
      html: d => '<div class="f"><label>Endereço<input class="inp" type="text" data-k="endereco" maxlength="120" placeholder="Rua, número, sala" value="' + esc(d.endereco) + '"></label><label>Bairro e cidade<input class="inp" type="text" data-k="cidade" maxlength="80" placeholder="Ex.: Laranjeiras, Rio de Janeiro" value="' + esc(d.cidade) + '"></label></div>',
      ler: (d, el) => { d.endereco = el.querySelector('[data-k=endereco]').value.trim(); d.cidade = el.querySelector('[data-k=cidade]').value.trim(); },
      prox: () => 'regras'
    },
    regras: {
      g: 'contato', titulo: 'Quais cuidados a cliente precisa saber?', dica: 'Uma regra por linha. Elas aparecem no ticket.',
      html: d => '<div class="f"><textarea class="inp" data-k="regras" maxlength="1500">' + esc(d.regras) + '</textarea></div>',
      ler: (d, el) => { d.regras = el.querySelector('[data-k=regras]').value.split('\n').map(x => x.trim()).filter(Boolean).join('\n'); },
      prox: () => depoisDe('contato')
    },
    resumo: {
      g: 'resumo', titulo: () => W.primeiro ? 'Tudo certo? Confirme para colocar sua agenda no ar.' : 'Confira e confirme',
      html: d => '<div class="res">' + linhasResumo(d).map(l => '<div><span>' + l[0] + '</span><b>' + l[1] + '</b></div>').join('') + '</div>',
      botao: 'Confirmar e salvar',
      prox: () => 'salvar'
    }
  };

  function novoServico(i) {
    W.svIdx = i;
    W.sv = i >= 0 ? Object.assign({}, W.d.servicos[i]) : { nome: '', duracao_min: '', preco: '' };
  }

  // Monta os 7 dias no formato da aba Horarios
  function montarHorarios(d) {
    const r = [];
    for (let x = 0; x < 7; x++) {
      const ativo = d.dias.indexOf(x) >= 0;
      const h = d.mesmo ? { ini: d.ini, fim: d.fim } : d.porDia[x];
      let ai = '', af = '';
      if (ativo && d.almoco && paraMin(d.almIni) > paraMin(h.ini) && paraMin(d.almFim) < paraMin(h.fim)) { ai = d.almIni; af = d.almFim; }
      r.push({ dia_semana: x, ativo: ativo ? 'sim' : 'nao', inicio: ativo ? h.ini : '', fim: ativo ? h.fim : '', almoco_inicio: ai, almoco_fim: af });
    }
    return r;
  }

  function textoDias(dias) {
    if (!dias.length) return 'Nenhum dia';
    return dias.map(x => CURTOS[x]).join(', ');
  }

  function linhasResumo(d) {
    const g = W.grupo, t = g === 'tudo', L = [];
    if (t || g === 'horarios') {
      L.push(['Dias', textoDias(d.dias)]);
      if (d.mesmo) L.push(['Horário', d.ini + ' às ' + d.fim]);
      else d.dias.forEach(x => L.push([CURTOS[x], d.porDia[x].ini + ' às ' + d.porDia[x].fim]));
      L.push(['Almoço', d.almoco ? d.almIni + ' às ' + d.almFim : 'Sem pausa']);
      L.push(['Intervalo entre clientes', d.intervalo ? d.intervalo + ' min' : 'Sem intervalo']);
    }
    if (t || g === 'servicos') d.servicos.forEach(s => L.push([esc(s.nome), dur(num(s.duracao_min)) + ' · ' + brl(s.preco)]));
    if (t || g === 'agenda') {
      L.push(['Cancelar ou remarcar', d.cancel ? 'Até ' + d.prazo + ' h antes' : 'Só falando com você']);
      L.push(['Agenda aberta para', { 7: '1 semana', 15: '15 dias', 30: '1 mês', 90: '3 meses' }[d.janela]]);
      L.push(['Horários ocupados', d.ocupados ? 'Aparecem riscados' : 'Ficam escondidos']);
    }
    if (t || g === 'cupons') L.push(['Cupom', d.cupomLigado ? d.cupons.map(c => esc(c.codigo) + ' (' + num(c.desconto_pct) + '%)').join(', ') : 'Desligado']);
    if ((t || g === 'visual') && ME.estabelecimento.plano !== 'completo') L.push(['Cor', (CORES[d.cor] || CORES.grafite)[2]]);
    if (t || g === 'contato') {
      L.push(['WhatsApp', fone(d.whats)]);
      L.push(['Endereço', esc([d.endereco, d.cidade].filter(Boolean).join(', ')) || 'Não informado']);
      L.push(['Cuidados', d.regras ? d.regras.split('\n').length + ' regra(s)' : 'Nenhuma']);
    }
    return L;
  }

  function abrirAssistente(grupo, primeiro) {
    W.grupo = grupo; W.primeiro = !!primeiro; W.hist = []; W.d = montarRascunho(); W.cupPct = 10; W.cupCod = '';
    novoServico(-1);
    mostrar('vAssist');
    irPara(primeiro ? 'intro' : (grupo === 'tudo' ? inicioDo('horarios') : inicioDo(grupo)), true);
  }

  function irPara(id, semHistorico) {
    if (W.grupo !== 'tudo' && Q[id] && Q[id].g !== W.grupo && Q[id].g !== 'resumo') id = 'resumo';
    if (!semHistorico && W.q) W.hist.push(W.q);
    W.q = id;
    desenhar();
    window.scrollTo(0, 0);
  }

  function mostrarErro(m) { const e = $('wErro'); if (e) e.textContent = m || ''; }

  function desenhar() {
    const q = Q[W.q], d = W.d;
    const tit = typeof q.titulo === 'function' ? q.titulo() : q.titulo;
    const gi = W.grupo === 'tudo' ? GRUPOS.indexOf(q.g) : (q.g === 'resumo' ? 1 : 0);
    const total = W.grupo === 'tudo' ? GRUPOS.length + 1 : 2;
    $('wBar').style.width = (q.g === 'intro' ? 4 : q.g === 'resumo' ? 96 : Math.round((gi + 0.5) / total * 100)) + '%';
    const podeVoltar = W.hist.length > 0 || W.grupo !== 'tudo' || !W.primeiro;
    $('wCaixa').innerHTML = '<div class="wq"><h2>' + esc(tit) + '</h2>' + (q.dica ? '<p class="hint">' + esc(q.dica) + '</p>' : '<div style="height:16px"></div>') +
      '<div id="wCorpo">' + q.html(d) + '</div><p class="err" id="wErro" role="alert" style="margin-top:12px"></p>' +
      '<div class="wnav">' + (podeVoltar ? '<button type="button" class="btn" id="wVoltar">' + (W.hist.length ? 'Voltar' : 'Sair') + '</button>' : '') +
      (q.semBotao ? '' : '<button type="button" class="go" id="wSeguir">' + (q.botao || 'Continuar') + '</button>') + '</div></div>';
    const corpo = $('wCorpo');
    corpo.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
      if (q.ler) q.ler(d, corpo);
      const r = q.tocar(d, b.dataset.v, corpo);
      if (r === 'redesenhar') { desenhar(); return; }
      if (r && r.indexOf('ir:') === 0) { irPara(r.slice(3)); return; }
      if (r && r.indexOf('erro:') === 0) { mostrarErro(r.slice(5)); return; }
      if (r === 'avancar') { corpo.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o === b)); setTimeout(seguir, 160); }
    }));
    if (q.extra) q.extra(d, corpo);
    if ($('wSeguir')) $('wSeguir').addEventListener('click', seguir);
    if ($('wVoltar')) $('wVoltar').addEventListener('click', voltar);
    const primeiroCampo = corpo.querySelector('input[type=text]:not([data-k=cod]),input[type=tel]');
    if (primeiroCampo && !primeiroCampo.value && innerWidth > 700) primeiroCampo.focus();
    corpo.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter' && !i.dataset.k.match(/cod/)) { e.preventDefault(); seguir(); } }));
  }

  function seguir() {
    const q = Q[W.q], d = W.d;
    if (q.ler) q.ler(d, $('wCorpo'));
    const e = q.erro ? q.erro(d) : '';
    if (e) { mostrarErro(e); return; }
    if (q.antes) q.antes(d);
    const p = q.prox(d);
    if (p === 'salvar') { salvarAssistente(); return; }
    if (q.limparHistorico) { while (W.hist.length && /^sv/.test(W.hist[W.hist.length - 1])) W.hist.pop(); irPara(p, true); return; }
    irPara(p);
  }

  function voltar() {
    if (!W.hist.length) { abrirApp(); return; }
    W.q = W.hist.pop();
    desenhar();
  }

  async function salvarAssistente() {
    const d = W.d, g = W.grupo, t = g === 'tudo';
    const cfg = {};
    carregando(true, 'Salvando...');
    try {
      if (t || g === 'horarios') {
        await api('salvarHorarios', { horarios: montarHorarios(d) });
        cfg.intervalo_min = d.intervalo;
      }
      if (t || g === 'servicos') await api('salvarServicos', { servicos: d.servicos });
      if (t || g === 'agenda') Object.assign(cfg, { cancelamento_ligado: d.cancel ? 'sim' : 'nao', prazo_cancelar_horas: d.prazo, janela_dias: d.janela, mostrar_ocupados: d.ocupados ? 'sim' : 'nao' });
      if (t || g === 'cupons') {
        cfg.cupom_ligado = d.cupomLigado ? 'sim' : 'nao';
        if (d.cupomLigado) await api('salvarCupons', { cupons: d.cupons });
      }
      if (t || g === 'contato') cfg.regras = d.regras;
      if (t) cfg.configurado = 'sim';
      if (Object.keys(cfg).length) await api('salvarConfig', { config: cfg });
      const perfil = {};
      if ((t || g === 'visual') && ME.estabelecimento.plano !== 'completo') perfil.cor = d.cor;
      if (t || g === 'contato') Object.assign(perfil, { whatsapp_studio: d.whats, endereco: d.endereco, cidade: d.cidade });
      if (Object.keys(perfil).length) await api('salvarPerfil', { perfil: perfil });
      ME = await api('meusDados');
      limparCache();
      carregando(false);
      aplicarEstudio();
      if (W.primeiro) telaPronta(); else { toast('Alterações salvas!'); abrirApp(); }
    } catch (err) {
      carregando(false);
      if (err.tipo !== 'sessao') mostrarErro(err.message);
    }
  }

  function telaPronta() {
    $('wBar').style.width = '100%';
    $('wCaixa').innerHTML = '<div class="wq"><h2>Sua agenda está no ar! 🎉</h2><p class="hint">Mande este link para as suas clientes e coloque na bio do Instagram.</p>' + htmlLink() +
      '<button class="go" id="wPainel" style="margin-top:14px">Ir para o painel</button></div>';
    ligarLink($('wCaixa'));
    $('wPainel').onclick = abrirApp;
  }

  // ---------------------------------------------------------------
  // 7. Link de agendamento (copiar, compartilhar, abrir)
  // ---------------------------------------------------------------
  function htmlLink() {
    return '<div class="linkbox"><code>' + esc(ME.link_agendamento) + '</code><div class="row">' +
      '<button class="btn" type="button" data-copiar>Copiar link</button><button class="btn" type="button" data-compartilhar>Compartilhar</button></div>' +
      '<a class="btn" href="' + esc(ME.link_agendamento) + '" target="_blank" rel="noopener">Abrir minha página</a></div>';
  }
  function ligarLink(el) {
    const link = ME.link_agendamento;
    el.querySelector('[data-copiar]').onclick = async () => {
      try { await navigator.clipboard.writeText(link); toast('Link copiado!'); }
      catch (e) { prompt('Copie o link:', link); }
    };
    el.querySelector('[data-compartilhar]').onclick = async () => {
      const txt = 'Agende seu horário no ' + ME.estabelecimento.nome_studio + ' por aqui:';
      if (navigator.share) { try { await navigator.share({ title: ME.estabelecimento.nome_studio, text: txt, url: link }); } catch (e) { /* cancelou */ } }
      else window.open('https://wa.me/?text=' + encodeURIComponent(txt + ' ' + link), '_blank');
    };
  }

  // ---------------------------------------------------------------
  // 8. Painel: abas Hoje, Semana e Ajustes
  // ---------------------------------------------------------------
  const P = { tab: 'hoje', dia: hoje(), semana: segundaDe(hoje()), pagamento: null };

  function abrirApp() {
    mostrar('vApp');
    P.pagamento = ME.pagamento;
    desenharAvisos();
    desenharAjustes();
    trocarAba(P.tab);
  }

  function trocarAba(t) {
    P.tab = t;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    ['hoje', 'semana', 'ajustes'].forEach(x => $('t' + x[0].toUpperCase() + x.slice(1)).classList.toggle('on', x === t));
    if (t === 'hoje') desenharHoje();
    if (t === 'semana') desenharSemana();
    if (t === 'ajustes') desenharAjustes();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => trocarAba(b.dataset.t)));
  $('btAtualizar').addEventListener('click', async () => {
    limparCache();
    try { ME = await api('meusDados'); aplicarEstudio(); } catch (e) { if (e.tipo === 'sessao') return; }
    trocarAba(P.tab);
    toast('Atualizado');
  });

  function semanaDe(seg, forcar) {
    if (forcar || !cache.semanas[seg]) {
      cache.semanas[seg] = api('agenda', { inicio: seg, fim: somaDias(seg, 6) }).then(r => r.agendamentos)
        .catch(e => { delete cache.semanas[seg]; throw e; });
    }
    return cache.semanas[seg];
  }
  function mesDe(dia) {
    const k = dia.slice(0, 7);
    if (!cache.meses[k]) cache.meses[k] = api('painel', { data: dia }).catch(e => { delete cache.meses[k]; throw e; });
    return cache.meses[k];
  }

  function desenharAvisos() {
    const p = P.pagamento || {}, e = ME.estabelecimento;
    let h = '';
    if (p.aviso) h += '<div class="aviso' + (p.situacao === 'bloqueado' || p.situacao === 'atrasado' ? ' r' : '') + '">' + esc(p.aviso) + (p.valor ? ' Valor: ' + brl(p.valor) + '.' : '') + '</div>';
    else if (e.status === 'teste' && e.fim_teste) h += '<div class="aviso g">Teste grátis até ' + fmtDMA(e.fim_teste) + '.</div>';
    $('avisos').innerHTML = h;
  }

  function cartaoAg(a, mostrarDia) {
    const x = a.status === 'cancelado' || a.status === 'faltou';
    return '<button type="button" class="ag' + (x ? ' x' : '') + '" data-ag="' + esc(a.id_agendamento) + '">' +
      '<div class="h">' + esc(a.hora) + '<small>' + (mostrarDia ? fmtDM(a.data) : dur(num(a.duracao_min))) + '</small></div>' +
      '<b>' + esc(a.cliente_nome) + '</b><span>' + esc(a.servico_nome) + '</span>' +
      '<em>' + brl(a.valor_final) + '<small><span class="st ' + esc(a.status) + '">' + (STATUS[a.status] || esc(a.status)) + '</span></small></em></button>';
  }

  function ligarCartoes(el, lista) {
    el.querySelectorAll('[data-ag]').forEach(b => b.addEventListener('click', () => {
      const a = lista.filter(x => x.id_agendamento === b.dataset.ag)[0];
      if (a) abrirAgendamento(a);
    }));
  }

  function erroComBotao(el, msg, fn) {
    el.innerHTML = '<div class="empty">' + esc(msg) + '<br><button class="lnk" type="button">Tentar de novo</button></div>';
    el.querySelector('button').onclick = fn;
  }

  async function desenharHoje() {
    const dia = P.dia, seg = segundaDe(dia), h = hoje();
    $('dTitulo').textContent = dia === h ? 'Hoje, ' + fmtDia(dia).split(', ').slice(1).join(', ') : fmtDia(dia);
    $('dHoje').hidden = dia === h;
    $('agDia').innerHTML = '<div class="empty">Carregando...</div>';
    $('anivTitulo').textContent = 'Aniversariantes de ' + nomeMes(dia);
    $('linkBox').innerHTML = htmlLink().replace(/^<div class="linkbox">|<\/div>$/g, '');
    ligarLink($('linkBox'));
    let semana, mes;
    try { [semana, mes] = await Promise.all([semanaDe(seg), mesDe(dia)]); }
    catch (e) { if (e.tipo !== 'sessao') erroComBotao($('agDia'), e.message, desenharHoje); return; }
    if (P.dia !== dia || P.tab !== 'hoje') return; // a dona já mudou de dia
    const doDia = semana.filter(a => a.data === dia);
    $('stats').innerHTML =
      '<div class="stat"><span>Dia</span><b>' + brl(soma(doDia)) + '</b><small>' + doDia.filter(valido).length + ' cliente(s)</small></div>' +
      '<div class="stat"><span>Semana</span><b>' + brl(soma(semana)) + '</b><small>' + semana.filter(valido).length + ' cliente(s)</small></div>' +
      '<div class="stat"><span>' + nomeMes(dia).replace(/^./, c => c.toUpperCase()) + '</span><b>' + brl(mes.faturamento_previsto.mes) + '</b><small>' + mes.total_atendimentos.mes + ' cliente(s)</small></div>';
    $('agDia').innerHTML = doDia.length ? doDia.map(a => cartaoAg(a)).join('') : '<div class="empty">' + fechadoOuLivre(dia) + '</div>';
    ligarCartoes($('agDia'), doDia);
    const an = mes.aniversariantes || [];
    $('anivs').innerHTML = an.length ? an.map(c => '<div class="aniv"><div class="d">' + pad(c.dia) + '</div><div><b>' + esc(c.nome) + '</b><span>' + fone(c.whatsapp) + '</span></div>' +
      '<a href="' + esc(wa(c.whatsapp, 'Feliz aniversário, ' + primeiroNome(c.nome) + '! 🎉 Todo o carinho do ' + ME.estabelecimento.nome_studio + ' para você. Que tal comemorar com um horário especial?')) + '" target="_blank" rel="noopener">Parabéns</a></div>').join('')
      : '<div class="empty">Nenhuma cliente faz aniversário neste mês.</div>';
    if (mes.pagamento && dia.slice(0, 7) === h.slice(0, 7)) { P.pagamento = mes.pagamento; desenharAvisos(); }
  }

  function fechadoOuLivre(dia) {
    const bq = (ME.bloqueios || []).filter(b => b.data === dia && !b.inicio)[0];
    if (bq) return 'Agenda fechada neste dia' + (bq.motivo ? ' (' + esc(bq.motivo) + ')' : '') + '.';
    const h = (ME.horarios || []).filter(x => num(x.dia_semana) === diaSemana(dia))[0];
    if (!h || !sim(h.ativo)) return 'Você não atende neste dia da semana.';
    return 'Nenhum agendamento neste dia.';
  }

  $('dAnt').onclick = () => { P.dia = somaDias(P.dia, -1); desenharHoje(); };
  $('dProx').onclick = () => { P.dia = somaDias(P.dia, 1); desenharHoje(); };
  $('dHoje').onclick = () => { P.dia = hoje(); desenharHoje(); };
  $('dNovo').onclick = () => window.open(ME.link_agendamento, '_blank');

  async function desenharSemana() {
    const seg = P.semana, dom = somaDias(seg, 6);
    $('sTituloSem').textContent = fmtDM(seg) + ' a ' + fmtDM(dom);
    $('sHoje').hidden = seg === segundaDe(hoje());
    $('agSem').innerHTML = '<div class="empty">Carregando...</div>';
    $('statsSem').innerHTML = '';
    let lista;
    try { lista = await semanaDe(seg); }
    catch (e) { if (e.tipo !== 'sessao') erroComBotao($('agSem'), e.message, desenharSemana); return; }
    if (P.semana !== seg || P.tab !== 'semana') return;
    $('statsSem').innerHTML =
      '<div class="stat"><span>Previsto</span><b>' + brl(soma(lista)) + '</b><small>na semana</small></div>' +
      '<div class="stat"><span>Clientes</span><b>' + lista.filter(valido).length + '</b><small>agendadas</small></div>' +
      '<div class="stat"><span>Faltas</span><b>' + lista.filter(a => a.status === 'faltou').length + '</b><small>' + lista.filter(a => a.status === 'cancelado').length + ' cancelado(s)</small></div>';
    let h = '';
    for (let i = 0; i < 7; i++) {
      const dia = somaDias(seg, i), doDia = lista.filter(a => a.data === dia);
      h += '<div class="dia"><h4>' + esc(fmtDia(dia)) + '<span>' + (doDia.length ? brl(soma(doDia)) : '') + '</span></h4>' +
        (doDia.length ? '<div class="ags">' + doDia.map(a => cartaoAg(a)).join('') + '</div>' : '<div class="livre">' + fechadoOuLivre(dia) + '</div>') + '</div>';
    }
    $('agSem').innerHTML = h;
    ligarCartoes($('agSem'), lista);
  }
  $('sAnt').onclick = () => { P.semana = somaDias(P.semana, -7); desenharSemana(); };
  $('sProx').onclick = () => { P.semana = somaDias(P.semana, 7); desenharSemana(); };
  $('sHoje').onclick = () => { P.semana = segundaDe(hoje()); desenharSemana(); };

  // ---------------------------------------------------------------
  // 9. Detalhes de um agendamento (lembrete, atendida, faltou, cancelar)
  // ---------------------------------------------------------------
  function abrirAgendamento(a) {
    const studio = ME.estabelecimento.nome_studio;
    const lembrete = 'Oi, ' + primeiroNome(a.cliente_nome) + '! Passando para lembrar do seu horário no ' + studio + ': ' +
      a.servico_nome + ', ' + fmtDia(a.data) + ' às ' + a.hora + '. Qualquer imprevisto, me avise por aqui. Até lá! ✨';
    const linhas = [
      ['Quando', fmtDia(a.data) + ', ' + a.hora],
      ['Serviço', a.servico_nome + ' · ' + dur(num(a.duracao_min))],
      ['Valor', brl(a.valor_final) + (a.cupom ? ' (cupom ' + a.cupom + ', ' + num(a.desconto_pct) + '%)' : '')],
      ['WhatsApp', fone(a.cliente_whatsapp)],
      ['Código', a.codigo],
      ['Situação', STATUS[a.status] || a.status]
    ];
    if (a.observacao) linhas.push(['Obs.', a.observacao]);
    let acoes = '';
    if (a.status === 'confirmado') {
      acoes = '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, lembrete)) + '" target="_blank" rel="noopener">Enviar lembrete no WhatsApp</a>' +
        '<div class="acts g2"><button class="btn" data-st="concluido">✓ Atendida</button><button class="btn" data-st="faltou">Faltou</button></div>' +
        '<button class="btn red" data-cancelar>Cancelar horário</button>';
    } else {
      acoes = '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, 'Oi, ' + primeiroNome(a.cliente_nome) + '!')) + '" target="_blank" rel="noopener">Chamar no WhatsApp</a>' +
        (a.status !== 'cancelado' ? '<button class="btn" data-st="confirmado">Desfazer (voltar para confirmado)</button>' : '');
    }
    abrirSheet('<h3>' + esc(a.cliente_nome) + '</h3><div class="res" style="margin-top:8px">' +
      linhas.map(l => '<div><span>' + l[0] + '</span><b>' + esc(l[1]) + '</b></div>').join('') + '</div>' +
      '<div class="acts">' + acoes + '<button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => mudarStatus(a, b.dataset.st));
    const bc = el.querySelector('[data-cancelar]');
    if (bc) bc.onclick = () => {
      abrirSheet('<h3>Cancelar este horário?</h3><p class="hint">O horário de ' + esc(a.cliente_nome) + ' (' + esc(fmtDia(a.data)) + ', ' + esc(a.hora) + ') fica livre de novo na agenda. Avise a cliente pelo WhatsApp.</p>' +
        '<div class="acts"><button class="btn red" data-sim>Sim, cancelar</button><button class="btn" data-nao>Não, voltar</button></div>');
      $('sheetIn').querySelector('[data-sim]').onclick = () => mudarStatus(a, 'cancelado', 'Cancelado pelo studio');
      $('sheetIn').querySelector('[data-nao]').onclick = () => abrirAgendamento(a);
    };
  }

  async function mudarStatus(a, status, obs) {
    carregando(true, 'Salvando...');
    try {
      await api('mudarStatusAgendamento', Object.assign({ id_agendamento: a.id_agendamento, status: status }, obs ? { observacao: obs } : {}));
      carregando(false);
      fecharSheet();
      limparCache();
      toast({ concluido: 'Marcada como atendida.', faltou: 'Marcada como falta.', cancelado: 'Horário cancelado e liberado.', confirmado: 'Voltou para confirmado.' }[status]);
      trocarAba(P.tab);
    } catch (e) {
      carregando(false);
      if (e.tipo !== 'sessao') toast(e.message, 5000);
    }
  }

  // ---------------------------------------------------------------
  // 10. Ajustes
  // ---------------------------------------------------------------
  function desenharAjustes() {
    const e = ME.estabelecimento, c = ME.config, d = montarRascunho();
    $('rHorarios').textContent = textoDias(d.dias) + (d.dias.length && d.mesmo ? ' · ' + d.ini + ' às ' + d.fim : '');
    $('rServicos').textContent = d.servicos.length + ' serviço(s)';
    $('rAgenda').textContent = (d.cancel ? 'Cancelar até ' + d.prazo + ' h antes' : 'Sem cancelar pelo link') + ' · agenda de ' + { 7: '1 semana', 15: '15 dias', 30: '1 mês', 90: '3 meses' }[d.janela];
    const futuros = (ME.bloqueios || []).filter(b => b.data >= hoje()).length;
    $('rBloqueios').textContent = futuros ? futuros + ' próximo(s)' : 'Feche um dia ou um horário';
    $('rCupons').textContent = sim(c.cupom_ligado) ? 'Ligado · ' + (ME.cupons || []).map(x => x.codigo).join(', ') : 'Desligado';
    $('miVisual').hidden = e.plano === 'completo';
    $('rVisual').textContent = (CORES[e.cor] || CORES.grafite)[2];
    $('rContato').textContent = fone(e.whatsapp_studio || e.telefone) + (e.endereco ? ' · ' + e.endereco : '');
    const p = ME.pagamento || {};
    const sit = { em_dia: 'Em dia', vence_hoje: 'Vence hoje', atrasado: 'Atrasado', bloqueado: 'Link pausado' }[p.situacao] || '';
    $('plano').innerHTML = '<b>Plano ' + (e.plano === 'completo' ? 'Completo' : 'Básico') + '</b>' +
      '<span>' + brl(e.valor_mensal) + ' por mês</span>' +
      (e.status === 'teste' && e.fim_teste ? '<span>Teste grátis até ' + fmtDMA(e.fim_teste) + '</span>' : '') +
      (p.proximo_vencimento ? '<span>Próximo vencimento: ' + fmtDMA(p.proximo_vencimento) + (sit ? ' · ' + sit : '') + '</span>' : '');
  }
  document.querySelectorAll('.mi[data-g]').forEach(b => b.addEventListener('click', () => abrirAssistente(b.dataset.g, false)));
  $('btSenha').onclick = () => abrirTrocaSenha(false);
  $('btSair').onclick = async () => {
    carregando(true, 'Saindo...');
    try { await api('sair'); } catch (e) { /* sai mesmo assim */ }
    carregando(false);
    TOKEN = ''; ME = null; limparCache();
    P.tab = 'hoje'; P.dia = hoje(); P.semana = segundaDe(hoje());
    localStorage.removeItem('lumi_token');
    $('tNome').textContent = 'Lumi Agenda'; $('tSub').textContent = 'Painel do studio'; $('mono').textContent = 'L';
    document.documentElement.style.removeProperty('--brand');
    mostrar('vEntrar');
  };

  // Folgas e bloqueios
  const B = { data: '', diaTodo: true, ini: '09:00', fim: '12:00' };
  $('btBloqueios').onclick = () => desenharBloqueios();

  function desenharBloqueios() {
    const h = hoje();
    const lista = (ME.bloqueios || []).filter(b => b.data >= h).sort((a, b) => (a.data + a.inicio) < (b.data + b.inicio) ? -1 : 1);
    abrirSheet('<h3>Folgas e bloqueios</h3><p class="hint">Feche um dia inteiro ou só um período. As clientes não conseguem agendar nesses horários.</p>' +
      '<div class="lista">' + (lista.length ? lista.map(b => '<div class="it"><div><b>' + esc(fmtDia(b.data)) + '</b><span>' + (b.inicio ? esc(b.inicio + ' às ' + b.fim) : 'Dia inteiro') + (b.motivo ? ' · ' + esc(b.motivo) : '') + '</span></div><button type="button" data-rm="' + esc(b.id_bloqueio) + '">Remover</button></div>').join('') : '<div class="empty">Nenhuma folga marcada.</div>') + '</div>' +
      '<div class="acts"><button class="go" data-novo>+ Fechar um dia ou horário</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => salvarBloqueios((ME.bloqueios || []).filter(x => x.id_bloqueio !== b.dataset.rm), 'Bloqueio removido.'));
    el.querySelector('[data-novo]').onclick = () => { B.data = somaDias(hoje(), 1); B.diaTodo = true; novoBloqueio(); };
  }

  function novoBloqueio() {
    abrirSheet('<h3>Fechar um dia ou horário</h3>' +
      '<div class="f" style="margin-top:12px"><label>Qual dia?<input class="inp" type="date" id="bqData" min="' + hoje() + '" value="' + B.data + '"></label></div>' +
      '<p class="hint" style="margin:16px 0 8px">O dia inteiro?</p><div class="opts g2">' + opt('sim', 'Dia inteiro', B.diaTodo) + opt('nao', 'Só um período', !B.diaTodo) + '</div>' +
      (B.diaTodo ? '' : '<div class="hrow" style="margin-top:12px;grid-template-columns:auto 1fr auto 1fr"><b>De</b><select class="inp" id="bqIni">' + horasOpcoes(B.ini) + '</select><span>até</span><select class="inp" id="bqFim">' + horasOpcoes(B.fim) + '</select></div>') +
      '<p class="hint" style="margin:16px 0 8px">Qual o motivo?</p><div class="opts g2" id="bqMotivos">' + ['Folga', 'Feriado', 'Curso', 'Compromisso'].map(m => '<button type="button" class="opt" data-m="' + m + '">' + m + '</button>').join('') + '</div>' +
      '<p class="err" id="bqErro" style="margin-top:10px"></p><div class="acts"><button class="lnk" data-voltar>Voltar</button></div>');
    const el = $('sheetIn');
    const ler = () => { B.data = $('bqData').value; if ($('bqIni')) { B.ini = $('bqIni').value; B.fim = $('bqFim').value; } };
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { ler(); B.diaTodo = b.dataset.v === 'sim'; novoBloqueio(); });
    el.querySelector('[data-voltar]').onclick = desenharBloqueios;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
      ler();
      if (!B.data) { $('bqErro').textContent = 'Escolha o dia.'; return; }
      if (!B.diaTodo && paraMin(B.ini) >= paraMin(B.fim)) { $('bqErro').textContent = 'O fim precisa ser depois do início.'; return; }
      const novo = { data: B.data, inicio: B.diaTodo ? '' : B.ini, fim: B.diaTodo ? '' : B.fim, motivo: b.dataset.m };
      const ok = await salvarBloqueios((ME.bloqueios || []).concat([novo]), 'Bloqueio salvo.');
      if (ok) avisarClientesNoBloqueio(novo);
    });
  }

  async function salvarBloqueios(lista, msg) {
    carregando(true, 'Salvando...');
    try {
      const r = await api('salvarBloqueios', { bloqueios: lista });
      ME.bloqueios = r.bloqueios;
      carregando(false);
      toast(msg);
      desenharBloqueios();
      desenharAjustes();
      return true;
    } catch (e) {
      carregando(false);
      if (e.tipo !== 'sessao') toast(e.message, 5000);
      return false;
    }
  }

  // Fechar a agenda não cancela quem já marcou: avisa a dona para ela falar com essas clientes
  async function avisarClientesNoBloqueio(bq) {
    try {
      const r = await api('agenda', { inicio: bq.data, fim: bq.data });
      const afetadas = r.agendamentos.filter(a => a.status === 'confirmado' &&
        (!bq.inicio || (paraMin(a.hora) < paraMin(bq.fim) && paraMin(a.hora) + num(a.duracao_min) > paraMin(bq.inicio))));
      if (afetadas.length) {
        toast('Atenção: ' + afetadas.length + ' cliente(s) já marcada(s) nesse horário: ' + afetadas.map(a => primeiroNome(a.cliente_nome) + ' às ' + a.hora).join(', ') + '. Fale com ela(s) e cancele pelo painel se precisar.', 9000);
      }
    } catch (e) { /* só um aviso extra */ }
  }

  // ---------------------------------------------------------------
  // 11. Começa aqui
  // ---------------------------------------------------------------
  if (LUMI_API.indexOf('COLE_AQUI') === 0) {
    document.body.innerHTML = '<p style="padding:24px;font:16px Inter,sans-serif">Falta colar a URL da API na linha LUMI_API do arquivo painel.js.</p>';
    return;
  }
  iniciar();
})();
