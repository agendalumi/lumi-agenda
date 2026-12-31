/**
 * LUMI AGENDA – painel.js (versão v4.3, 30/12/2026)
 * Motor do painel da dona do studio: entrar, trocar senha, configurar a
 * agenda respondendo perguntas, ver a agenda do dia e da semana,
 * faturamento previsto, aniversariantes, folgas e ajustes.
 * O visual fica no index.html desta mesma pasta.
 *
 * v4.6: regras do sinal (cancelou, faltou, remarcou demais), limite de
 * remarcações, sinal para devolver e pop-up de novidade (novidades.js).
 *
 * v4.3: a aba Hoje tem 4 botões quadrados. Iniciar atendimentos leva para a
 * tela de atendimento; Lembretes de amanhã, Agenda do dia e Link de
 * agendamento abrem uma janela por cima (abrirJanela), que ela fecha.
 *
 * A linha LUMI_API abaixo precisa ser a MESMA URL que está no agenda.js.
 *
 * v3.4d: cadastrar vários serviços pela foto da tabela de preços (perguntas
 * "svIa" e "svIaConf"; o comando e a leitura ficam no servicos-ia.js).
 *
 * v3.4b: os horários livres aparecem na agenda (abas Hoje e Semana). Tocar
 * num deles abre o agendamento manual com o dia e a hora preenchidos.
 *
 * v3.3 (seção 16, só nos planos pagos): atalhos do dia na aba Hoje
 * (Chamar de volta, Clientes, Bloquear horário, Horários livres), lembrete
 * com link de Confirmar/Remarcar/Cancelar, Finanças completas (meta,
 * fechamento por forma de pagamento, contas em aberto, melhores clientes,
 * 12 meses), plano de aumento, aba Marketing com artes no tema do site,
 * moldura do antes e depois, importar do sistema antigo, avisos com liga
 * e desliga e "Pagar mensalidade" pelo Mercado Pago.
 *
 * v4.0: cobrança automática da mensalidade no cartão (seção 16.6c), com o
 * Pix como opção. Só existem planos mensais; se os períodos longos voltarem
 * no servidor (PERIODOS), o seletor aparece aqui de novo sozinho.
 *
 * v3.0 (beta): planos Free, Standard e Ultimate com cadeado discreto
 * nos recursos de plano acima, sem pop-up (seção 13).
 * Aba "Começar" (primeiros passos), instalação guiada,
 * avisos de agendamento no celular (Firebase), arte de story com os
 * horários livres, bloquear cliente e sinal pelo Mercado Pago (seção 12).
 *
 * v2.2: ficha de anamnese (Ajustes, lembrete da véspera, atendimento),
 * valor a cobrar no fim do atendimento e tema claro/escuro do app.
 *
 * Etapa 4: tela "Meu site" (plano Completo) para trocar a cor do site,
 * a foto da profissional, os textos e as fotos dos trabalhos; e o painel
 * fica instalável no celular como app ("Lumi Painel").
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
  // Entende números do sistema (1200.5) e o que a pessoa digita (1.200,50 · 1200,50 · 1.200 · R$ 120)
  const num = v => {
    let t = String(v == null ? '' : v).replace(/R\$|\s/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return isFinite(n) ? n : 0;
  };
  const temNumero = v => /\d/.test(String(v == null ? '' : v));
  // Celular antigo (iPhone até o iOS 15): ensina o retângulo de cantos redondos, usado nas artes
  if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const k = Math.max(0, Math.min(Number(Array.isArray(r) ? r[0] : r) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + k, y); this.arcTo(x + w, y, x + w, y + h, k); this.arcTo(x + w, y + h, x, y + h, k);
      this.arcTo(x, y + h, x, y, k); this.arcTo(x, y, x + w, y, k); this.closePath();
      return this;
    };
  }
  const sim = v => v === true || ['sim', 'true', '1'].indexOf(String(v).toLowerCase()) >= 0;
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
  const soDig = v => String(v || '').replace(/\D/g, '');
  const paraMin = h => { const p = String(h).split(':'); return (+p[0]) * 60 + (+p[1]); };
  const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const whatsIntl = t => { const d = soDig(t); return d.length <= 11 ? '55' + d : d; };
  const fone = t => { const d = soDig(t); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : d; };
  // api.whatsapp.com (e não wa.me): o wa.me estraga os emojis no caminho e eles chegam como �
  const wa = (tel, msg) => 'https://api.whatsapp.com/send?phone=' + whatsIntl(tel) + '&text=' + encodeURIComponent(msg);
  const temWhats = t => soDig(t).length >= 10;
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
  // As mesmas cores da página de agendamento padrão
  const NOMES_JANELA = { 0: 'Até o fim do mês', 7: '1 semana', 15: '15 dias', 30: '1 mês', 90: '3 meses' };
  const CORES = { grafite: ['#1d1b22', '#f2efe9', 'Grafite'], rosa: ['#c2416b', '#f39cbb', 'Rosa'], lilas: ['#7448c8', '#bea4f7', 'Lilás'], vinho: ['#8a2040', '#e891aa', 'Vinho'], azul: ['#2853c9', '#9bb6ff', 'Azul'], petroleo: ['#0a7487', '#8fdde8', 'Azul-petróleo'] };
  // Perguntas da avaliação (as mesmas do servidor)
  const PERGUNTAS = { atendimento: 'Como foi o atendimento?', pontualidade: 'O horário foi respeitado?', resultado: 'Você gostou do resultado?',
    ambiente: 'O ambiente estava limpo e confortável?', agilidade: 'O tempo do procedimento foi bom?', explicacao: 'Explicaram bem os cuidados depois do procedimento?',
    custo: 'O valor foi justo pelo que você recebeu?', indicaria: 'Você indicaria para uma amiga?' };
  // Fichas de anamnese prontas (arquivo ../anamnese/fichas.js)
  const FX = window.LUMI_FICHAS;
  const NOME_TIPO = { cilios: 'Cílios', sobrancelha: 'Sobrancelha', depilacao: 'Depilação', estetica: 'Estética' };
  // Tipo do studio (nicho): cilios, depilacao ou estetica. Textos, serviços e desenhos de cada um: ../modelos/nichos.js
  const NX = window.LumiNichos;
  /** Nicho do studio. Se ela ainda não escolheu, vale o que os serviços dizem (sem pista: cílios). */
  const NICHO = () => { const e = (ME && ME.estabelecimento) || {}; return NX.valido(e.nicho) ? e.nicho : NX.inferir((ME && ME.servicos) || []) || 'cilios'; };
  const IDEIA = () => NX.de(NICHO()).ideias;   // exemplos apagados dos campos
  const nomesFichas = () => NX.de(NICHO()).fichas.map(t => NOME_TIPO[t].toLowerCase()).join(' e ');
  const NOME_PUBLICO = { feminino: 'Feminino', masculino: 'Masculino', ambos: 'Os dois' };
  const STATUS = { confirmado: 'Agendada', concluido: 'Atendida', faltou: 'Faltou', cancelado: 'Cancelada', aguardando_pagamento: 'Aguardando sinal', expirado: 'Sinal não pago' };
  /** Agendada, Confirmada (a cliente confirmou pelo lembrete) ou Remarcada. */
  const rotuloStatus = a => a.status === 'confirmado' && a.presenca_em ? 'Confirmada' : a.status === 'confirmado' && num(a.remarcacoes) > 0 ? 'Remarcada' : (STATUS[a.status] || a.status);
  const classeStatus = a => a.status === 'confirmado' && a.presenca_em ? 'confirmado presenca' : a.status === 'confirmado' && num(a.remarcacoes) > 0 ? 'confirmado remarcada' : a.status;
  const valido = a => a.status === 'confirmado' || a.status === 'concluido';
  const soma = lista => lista.filter(valido).reduce((t, a) => t + num(a.valor_final), 0);

  // ---------------------------------------------------------------
  // 2. Conversa com a API
  // ---------------------------------------------------------------
  // Login lembrado: o token fica guardado em DOIS lugares do aparelho
  // (localStorage e um cookie de 1 ano). No iPhone, o app da tela inicial
  // às vezes perde um deles; se um sumir, o outro devolve o login.
  const guardaToken = {
    ler(k) {
      let t = '';
      try { t = localStorage.getItem(k) || ''; } catch (e) { /* sem localStorage */ }
      if (!t) { const m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)')); t = m ? decodeURIComponent(m[1]) : ''; }
      if (t) guardaToken.salvar(k, t);
      return t;
    },
    salvar(k, t) {
      try { localStorage.setItem(k, t); } catch (e) { /* tudo bem */ }
      document.cookie = k + '=' + encodeURIComponent(t) + '; max-age=' + (400 * 86400) + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* tudo bem */ }
    },
    apagar(k) {
      try { localStorage.removeItem(k); } catch (e) { /* tudo bem */ }
      document.cookie = k + '=; max-age=0; path=/';
    }
  };
  let TOKEN = guardaToken.ler('lumi_token');
  let ME = null;                                 // tudo o que a API devolve em "meusDados"
  const cache = { semanas: {}, meses: {} };
  // v4.0.1: ao mexer na agenda, o servidor já devolve a semana e o mês novos junto. Ficam aqui até a tela limpar o cache.
  let JUNTO = null;
  const COM_JUNTO = ['mudarStatusAgendamento', 'finalizarAtendimento', 'agendarManual', 'remarcarManual'];
  const limparCache = () => {
    cache.semanas = {}; cache.meses = {};
    const j = JUNTO; JUNTO = null;
    if (!j || Date.now() - j.em > 5000) return;
    cache.semanas[j.agenda.inicio] = Promise.resolve(j.agenda.agendamentos);
    cache.meses[String(j.painel.data).slice(0, 7)] = Promise.resolve(j.painel);
  };

  // Cópia dos últimos dados no aparelho: o app abre NA HORA com ela e
  // busca os dados novos por trás (sem a tela de "Abrindo seu painel...").
  const LOCAL = {
    k: 'lumi_painel_dados',
    ler() {
      try {
        const x = JSON.parse(localStorage.getItem(this.k) || 'null');
        return x && x.tk === TOKEN.slice(-16) && x.me ? x : null;
      } catch (e) { return null; }
    },
    juntar(mud) {
      try {
        const x = this.ler() || { tk: TOKEN.slice(-16) };
        Object.assign(x, mud, { em: Date.now() });
        localStorage.setItem(this.k, JSON.stringify(x));
      } catch (e) { /* aparelho sem espaço: tudo bem */ }
    },
    apagar() { try { localStorage.removeItem(this.k); } catch (e) { /* tudo bem */ } }
  };
  /** Guarda no aparelho o que veio da API (só os dados da semana e do mês de hoje). */
  function guardarLocal(acao, dados, j) {
    if (acao === 'salvarTudo' && j.dados) { acao = 'meusDados'; j = j.dados; }
    if (!TOKEN) return;
    const h = hoje(), seg = segundaDe(h);
    const mud = {};
    if (acao === 'meusDados') {
      const me = Object.assign({}, j); delete me.agenda; delete me.painel; delete me.ok;
      mud.me = me;
      if (j.agenda && j.agenda.inicio === seg) mud.semana = j.agenda;
      if (j.painel && String(j.painel.data).slice(0, 7) === h.slice(0, 7)) mud.mes = j.painel;
    }
    if (acao === 'agenda' && dados && dados.inicio === seg && dados.fim === somaDias(seg, 6)) mud.semana = j;
    if (acao === 'painel' && dados && String(dados.data || '').slice(0, 7) === h.slice(0, 7)) mud.mes = j;
    if (Object.keys(mud).length) LOCAL.juntar(mud);
  }
  /** Coloca a semana e o mês de hoje (que já vieram) no cache da tela. */
  function usarSemanaEMes(semana, mes) {
    const h = hoje(), seg = segundaDe(h);
    if (semana && semana.inicio === seg && semana.agendamentos) cache.semanas[seg] = Promise.resolve(semana.agendamentos);
    if (mes && String(mes.data).slice(0, 7) === h.slice(0, 7)) cache.meses[h.slice(0, 7)] = Promise.resolve(mes);
  }
  /** Um pedido só para abrir o painel: dados do studio + semana + mês de hoje. */
  async function buscarTudo() { return usarTudo(await pedirTudo()); }
  function pedirTudo() { const h = hoje(); return api('meusDados', { semana: segundaDe(h), dia: h }); }
  /** Salva várias partes de uma vez e já recebe o painel atualizado (v4.0.1). */
  async function salvarTudo(partes) {
    const h = hoje(), r = await api('salvarTudo', Object.assign({ semana: segundaDe(h), dia: h }, partes));
    const c = VIVO.carimbo;
    usarTudo(r.dados);
    VIVO.carimbo = c;   // o carimbo certo é o da gravação (anotarMudanca), não o da leitura
  }
  function usarTudo(r) {
    limparCache();
    usarSemanaEMes(r.agenda, r.painel);
    delete r.agenda; delete r.painel;
    r.fresco = true;   // v4 mídias: veio agora da internet (não é a cópia do aparelho)
    ME = r;
    VIVO.carimbo = r.carimbo || '';
    return r;
  }

  // ---------- v4: vários aparelhos juntos ----------
  //  O servidor guarda um carimbo com a hora da última mudança de cada studio. Com o painel aberto, ele pergunta de
  //  minuto em minuto (e quando a dona volta para o app) se o carimbo mudou. Só busca os dados de novo se mudou, e só
  //  troca a tela quando ela não está no meio de alguma coisa.
  const VIVO = { carimbo: '', em: 0, mudou: false, desenhar: false, rodando: false, gravacoes: 0 };
  /** Listas salvas inteiras (serviços, cupons, folgas): marca o que não mudou aqui, para o que outro aparelho fez continuar valendo. */
  function soMudados(nome, lista, antes, campo) {
    const a = {};
    antes.forEach(x => { a[x[campo]] = JSON.stringify(x); });
    return { [nome]: lista.map(x => x[campo] && a[x[campo]] === JSON.stringify(x) ? { [campo]: x[campo], igual: true } : x), vistos: antes.map(x => x[campo]) };
  }
  /** Uma mudança feita aqui mesmo: fica com o carimbo novo, a não ser que outro aparelho tenha mudado algo antes. */
  function anotarMudanca(m) {
    // A cópia do site guardada neste aparelho ficou velha: apaga, para ela já ver a mudança
    try { Object.keys(localStorage).forEach(k => { if (k.indexOf('lumi_pagina_') === 0) localStorage.removeItem(k); }); } catch (e) { /* tudo bem */ }
    VIVO.gravacoes++; VIVO.carimbo = VIVO.carimbo === m.antes ? m.agora : 'agora'; }
  function painelOcupado() {
    const f = document.activeElement;
    return document.hidden || !ME || !TOKEN || $('vApp').hidden || !$('sheet').hidden || !$('carregando').hidden || document.querySelector('dialog[open]') ||
      (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName));
  }
  async function verNovidades() {
    if (VIVO.rodando || document.hidden || !ME || !TOKEN || $('vApp').hidden || navigator.onLine === false) return;
    VIVO.rodando = true;
    try {
      if (!VIVO.mudou && !VIVO.desenhar && Date.now() - VIVO.em > 20000) {
        VIVO.em = Date.now();
        const c = (await api('novidades')).carimbo || '';
        VIVO.mudou = c === 'agora' || c !== VIVO.carimbo;
      }
      if (VIVO.mudou && !painelOcupado()) {
        const antes = VIVO.gravacoes, r = await pedirTudo();
        if (antes !== VIVO.gravacoes) return;   // ela salvou alguma coisa enquanto isso: tenta de novo depois
        usarTudo(r);
        CL.lista = null; MN.clientes = null; AT.fichas = {}; LumiOfertas.mudou();
        VIVO.mudou = false; VIVO.desenhar = true;
      }
      if (VIVO.desenhar && !painelOcupado()) { VIVO.desenhar = false; await redesenharQuieto(); }
    } catch (e) { /* sem internet agora: tenta na próxima */ }
    finally { VIVO.rodando = false; }
  }
  /** Troca os dados da aba aberta sem sair do lugar. */
  async function redesenharQuieto() {
    const t = P.tab, y = window.scrollY, main = $('vApp');
    P.pagamento = ME.pagamento;
    if (t === 'hoje') await Promise.all([semanaDe(segundaDe(P.dia)), mesDe(P.dia)]);
    if (t === 'semana') await semanaDe(P.semana);
    if (t === 'clientes' && pode('clientes')) CL.lista = (await api('clientes')).clientes;
    if (P.tab !== t || painelOcupado()) { VIVO.desenhar = true; return; }
    main.style.minHeight = main.offsetHeight + 'px';   // a página não encolhe e pula enquanto troca
    aplicarEstudio(); desenharAvisos(); marcarAbas(); desenharAjustes();
    if (t === 'marketing') { if ($('mkOfertas')) LumiOfertas.desenhar($('mkOfertas')); }
    else await ({ inicio: desenharPrimeiro, hoje: desenharHoje, semana: desenharSemana, clientes: desenharClientes, financas: desenharFinancas }[t] || (() => {}))();
    if (P.tab === t) window.scrollTo(0, y);
    main.style.minHeight = '';
  }
  setInterval(verNovidades, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(verNovidades, 600); });
  window.addEventListener('online', () => setTimeout(verNovidades, 600));

  async function api(acao, dados) {
    if (COM_JUNTO.indexOf(acao) >= 0) dados = Object.assign({ junto: { semana: P.tab === 'semana' ? P.semana : segundaDe(P.dia), dia: P.dia } }, dados);
    let r;
    try {
      r = await fetch(LUMI_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ acao: acao, token: TOKEN }, dados || {}))
      });
    } catch (e) {
      throw Object.assign(new Error('Sem conexão. Confira a internet e tente de novo.'), { semRede: true });
    }
    let j;
    try { j = await r.json(); } catch (e) { throw Object.assign(new Error('O sistema não respondeu direito. Tente de novo.'), { semRede: true }); }
    if (!j.ok) {
      const err = new Error(j.erro || 'Algo deu errado. Tente de novo.');
      err.tipo = j.tipo || '';
      if (err.tipo === 'sessao') sessaoExpirada(err.message);
      throw err;
    }
    if (j.mudou) anotarMudanca(j.mudou);
    if (j.junto) JUNTO = j.junto.agenda && j.junto.painel ? Object.assign(j.junto, { em: Date.now() }) : null;
    guardarLocal(acao, dados, j);
    return j;
  }

  // ---------------------------------------------------------------
  // 3. Telas, avisos e carregando
  // ---------------------------------------------------------------
  function mostrar(v) {
    if (v !== 'vApp') fecharJanela();
    ['vEntrar', 'vSenha', 'vAssist', 'vApp', 'vAtend'].forEach(x => { $(x).hidden = x !== v; });
    if (v === 'vEntrar') { $('esqueciBox').hidden = true; document.querySelector('#vEntrar .auth').hidden = false; }
    $('btAtualizar').hidden = v !== 'vApp';
    $('btNotif').hidden = v !== 'vApp';
    document.body.classList.toggle('modo-app', v === 'vApp');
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
    fecharCartao();
    $('sheetIn').innerHTML = html;
    $('sheet').classList.toggle('centro', /vz-meio|nv-pop/.test(html));   // v4.6: videochamada e novidades ficam no meio da tela
    $('sheet').hidden = false;
  }
  function fecharSheet() { fecharCartao(); $('sheetIn').scrollTop = 0; $('sheet').hidden = true; $('sheetIn').innerHTML = ''; if (VIVO.mudou || VIVO.desenhar) setTimeout(verNovidades, 900); }
  $('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' || e.target.closest('[data-fechar]')) fecharSheet(); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !$('carregando').hidden) return; if (!$('sheet').hidden) fecharSheet(); else fecharJanela(); });

  // v4.3: janelas da aba Hoje. Ficam embaixo do "sheet": o que ela abrir dali de dentro
  // (um agendamento, a arte do story) aparece por cima e, ao fechar, a janela continua lá.
  let janVolta = null;
  function abrirJanela(id) {
    fecharJanela();
    janVolta = document.activeElement;
    $(id).hidden = false;
    $(id).querySelector('.corpo').scrollTop = 0;
    document.documentElement.classList.add('com-janela');
    $(id).querySelector('[data-fecha-jan]').focus({ preventScroll: true });
  }
  function fecharJanela() {
    const j = document.querySelector('.jan:not([hidden])');
    if (!j) return;
    j.hidden = true;
    document.documentElement.classList.remove('com-janela');
    if (janVolta && janVolta.isConnected) janVolta.focus({ preventScroll: true });
    janVolta = null;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-jan]');
    if (b) abrirJanela(b.dataset.jan);
    else if (e.target.classList.contains('jan') || e.target.closest('[data-fecha-jan]')) fecharJanela();
  });

  function aplicarEstudio() {
    const e = ME.estabelecimento;
    setTimeout(atualizarSino, 0);
    const nome = e.nome_studio || 'Lumi Agenda';
    $('tNome').textContent = nome;
    $('tSub').textContent = 'Painel · Oi, ' + primeiroNome(e.nome_pessoa) + '!';
    $('mono').textContent = nome.replace(/^(studio|estúdio|espaço|atelier)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
    // Barra lateral (computador)
    $('sMono').textContent = $('mono').textContent;
    $('sNome').textContent = nome;
    $('sSub').textContent = 'Plano ' + nomePlano(planoME().contratado || e.plano) + ' · ' + primeiroNome(e.nome_pessoa);
    if (ME.link_agendamento) $('sLink').href = linkVer();
    const c = CORES[e.cor] || CORES.grafite;
    document.documentElement.style.setProperty('--brand', window.CSS && CSS.supports('color', 'light-dark(#fff,#000)') ? 'light-dark(' + c[0] + ',' + c[1] + ')' : c[0]);
    document.title = 'Painel · ' + nome;
  }

  let outroStudio = false;   // o login venceu com a página aberta: quem entrar agora começa com tudo limpo
  /** Sai da conta: nada de um studio pode ficar na memória para quem entrar depois neste aparelho. */
  function esquecerTelas() {
    limparCache(); CL.lista = null; MN.clientes = null; AT.fichas = {}; ANA.cache = {}; NT.lista = null; LumiOfertas.sair();
    outroStudio = true;
  }
  function sessaoExpirada(msg) {
    TOKEN = '';
    guardaToken.apagar('lumi_token');
    LOCAL.apagar();
    esquecerTelas();
    fecharSheet(); carregando(false);
    $('eErro').textContent = msg || '';
    mostrar('vEntrar');
  }

  // ---------------------------------------------------------------
  // 4. Início: já tem login guardado?
  // ---------------------------------------------------------------
  async function iniciar(tentativa) {
    tentativa = tentativa || 0;
    if (outroStudio && TOKEN) { location.replace(location.pathname); return; }
    const q = new URLSearchParams(location.search);
    if (!tentativa && /^gdrive\./.test(q.get('state') || '')) { LumiMidias.voltouDoDrive(q); return; }   // v4 mídias: voltou da tela do Google
    if (!tentativa && q.get('state') && (q.get('code') || q.get('error'))) { voltouDoMercadoPago(q); return; }
    // Tocou no aviso de agendamento: abre o painel no dia do horário
    if (!tentativa && /^\d{4}-\d{2}-\d{2}$/.test(q.get('dia') || '')) { P.dia = q.get('dia'); P.tab = 'hoje'; PU.visto = true; history.replaceState(null, '', location.pathname); }
    if (!tentativa && q.get('mensalidade')) { MENS.voltou = q.get('mensalidade'); history.replaceState(null, '', location.pathname); }
    if (!tentativa && q.get('pagar')) { MENS.abrir = true; history.replaceState(null, '', location.pathname); }   // v3.4: botão do e-mail de renovação
    if (!tentativa && q.get('vago')) { MK.vago = { id: q.get('vago'), dia: q.get('dia') || '' }; P.tab = 'marketing'; PU.visto = true; history.replaceState(null, '', location.pathname); }
    if (!TOKEN) { mostrar('vEntrar'); return; }
    // Já tem os dados da última vez? Abre na hora e atualiza por trás.
    const salvo = !tentativa && LOCAL.ler();
    if (salvo && sim(salvo.me.config && salvo.me.config.configurado)) {
      ME = salvo.me;
      usarSemanaEMes(salvo.semana, salvo.mes);
      aplicarEstudio();
      abrirApp(true);
      if (MENS.abrir) carregando(true, 'Abrindo a sua mensalidade...');   // valor e situação do cartão: só com os dados novos
      atualizarPorTras();
      return;
    }
    carregando(true, tentativa ? 'Sem conexão. Tentando de novo...' : 'Abrindo seu painel...');
    try {
      await buscarTudo();
    } catch (e) {
      if (e.tipo === 'sessao') { carregando(false); return; }   // login venceu de verdade: pede a senha
      // Internet fraca ou o Google demorou: o login continua salvo, então tenta de novo sozinho
      if (tentativa >= 5) { carregando(false); $('eErro').textContent = e.message + ' Seu login continua salvo: feche e abra o app de novo.'; mostrar('vEntrar'); return; }
      setTimeout(() => iniciar(tentativa + 1), Math.min(3000 * (tentativa + 1), 15000));
      return;
    }
    carregando(false);
    aplicarEstudio();
    if (!sim(ME.config.configurado)) abrirAssistente('tudo', true);
    else abrirApp();
  }

  /** Busca os dados novos sem travar a tela e redesenha o que está aberto. */
  async function atualizarPorTras() {
    const abria = MENS.abrir, antes = VIVO.gravacoes;
    try {
      const r = await pedirTudo();
      if (antes === VIVO.gravacoes) usarTudo(r); else VIVO.mudou = true;   // ela já salvou algo: esta resposta é de antes, busca outra
    }
    catch (e) {
      if (abria) { MENS.abrir = false; carregando(false); }
      if (e.tipo !== 'sessao') toast('Sem conexão agora. Mostrando os últimos dados salvos.', 4000);
      return;
    }
    if (abria) carregando(false);
    aplicarEstudio();
    P.pagamento = ME.pagamento;
    LumiMidias.aoAbrir();   // v4 mídias
    mensalidadeAoAbrir();
    if ($('vApp').hidden || !$('sheet').hidden) { VIVO.desenhar = true; return; }   // a dona está em outra tela: redesenha quando ela fechar
    desenharAvisos();
    atualizarAbaPU();
    if (P.tab === 'inicio') desenharPrimeiro();
    else if (P.tab === 'hoje') desenharHoje();
    else if (P.tab === 'semana') desenharSemana();
    else if (P.tab === 'ajustes') desenharAjustes();
    else VIVO.desenhar = true;   // clientes, finanças e marketing
  }

  // ---------------------------------------------------------------
  // 5. Entrar e trocar senha
  // ---------------------------------------------------------------
  $('fEntrar').addEventListener('submit', async e => {
    e.preventDefault();
    const usuario = $('eUsuario').value.trim(), senha = $('eSenha').value;
    $('eErro').textContent = '';
    if (!usuario) { $('eErro').textContent = 'Digite seu e-mail, usuário ou WhatsApp.'; return; }
    if (/^[\d\s()+.-]+$/.test(usuario) && soDig(usuario).length < 10) { $('eErro').textContent = 'Digite o WhatsApp com DDD.'; return; }
    if (!senha) { $('eErro').textContent = 'Digite a senha.'; return; }
    carregando(true, 'Entrando...');
    try {
      const r = await api('entrar', { usuario: usuario, senha: senha });
      TOKEN = r.token;
      guardaToken.salvar('lumi_token', TOKEN);
      $('eSenha').value = '';
      carregando(false);
      if (r.trocar_senha) abrirTrocaSenha(true, senha);
      else iniciar();
    } catch (err) {
      carregando(false);
      $('eErro').textContent = err.message;
    }
  });

  // Esqueci minha senha: código de 6 números no e-mail da conta
  let codigoEnviado = false;
  function abrirEsqueci() {
    codigoEnviado = false;
    document.querySelector('#vEntrar .auth').hidden = true;
    $('esqueciBox').hidden = false;
    $('rUsuario').value = $('eUsuario').value.trim();
    $('rUsuarioBox').hidden = false; $('rPasso2').hidden = true; $('rErro').textContent = '';
    $('rBotao').textContent = 'Enviar código';
    $('rDica').textContent = 'Digite seu e-mail, usuário ou WhatsApp. Vamos mandar um código para o e-mail da sua conta.';
  }
  $('eEsqueci').onclick = abrirEsqueci;
  $('rVoltar').onclick = () => mostrar('vEntrar');
  $('fEsqueci').addEventListener('submit', async e => {
    e.preventDefault();
    $('rErro').textContent = '';
    const usuario = $('rUsuario').value.trim();
    if (!usuario) { $('rErro').textContent = 'Digite seu e-mail, usuário ou WhatsApp.'; return; }
    if (!codigoEnviado) {
      carregando(true, 'Enviando o código...');
      try {
        const r = await api('esqueciSenha', { usuario: usuario });
        codigoEnviado = true;
        $('rUsuarioBox').hidden = true; $('rPasso2').hidden = false; $('rBotao').textContent = 'Salvar senha nova';
        $('rDica').textContent = 'Mandamos um código para ' + r.email_mascarado + '. Ele vale por ' + r.minutos + ' minutos. Olhe também a caixa de spam.';
        $('rCodigo').focus();
      } catch (err) { $('rErro').textContent = err.message; }
      carregando(false);
      return;
    }
    const nova = $('rNova').value;
    if (soDig($('rCodigo').value).length !== 6) { $('rErro').textContent = 'Digite o código de 6 números.'; return; }
    if (nova.length < 6) { $('rErro').textContent = 'A nova senha precisa ter pelo menos 6 caracteres.'; return; }
    if (nova !== $('rNova2').value) { $('rErro').textContent = 'As duas senhas não estão iguais.'; return; }
    carregando(true, 'Salvando...');
    try {
      const r = await api('redefinirSenha', { usuario: usuario, codigo: $('rCodigo').value, nova_senha: nova });
      TOKEN = r.token; guardaToken.salvar('lumi_token', TOKEN);
      $('rNova').value = ''; $('rNova2').value = ''; $('rCodigo').value = '';
      carregando(false);
      toast('Senha nova salva!');
      iniciar();
    } catch (err) { carregando(false); $('rErro').textContent = err.message; }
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
    $('sEmailBox').hidden = !primeiro; $('sEmail').value = '';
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
      const email = senhaPrimeiroAcesso ? $('sEmail').value.trim() : '';
      if (email) { try { await api('salvarConta', { email: email }); } catch (er) { toast('Senha salva. O e-mail não foi salvo: ' + er.message + ' Você pode colocar depois em Ajustes.', 7000); } }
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
  const W = { grupo: 'tudo', primeiro: false, hist: [], q: '', d: null, sv: null, svIdx: -1, cupPct: 10, cupCod: '', ia: null };
  const GRUPOS = ['nicho', 'studio', 'horarios', 'servicos', 'agenda', 'sinal', 'cupons', 'avaliacao', 'visual', 'contato'];

  function horasOpcoes(sel) {
    let h = '';
    for (let m = 6 * 60; m <= 23 * 60; m += 30) h += '<option' + (hm(m) === sel ? ' selected' : '') + '>' + hm(m) + '</option>';
    if (sel && paraMin(sel) % 30) h = '<option selected>' + sel + '</option>' + h;
    return h;
  }

  /** v4.2: com quantas faltas a cliente deixa de agendar pelo link (vazio = 3, 0 = nunca). */
  const limiteFaltas = c => { const v = c && c.faltas_bloqueio; return v == null || v === '' ? 3 : num(v); };

  // v4.6: limites de remarcação (vazio = sem limite)
  const limiteRem = v => /^\d{1,2}$/.test(String(v == null ? '' : v).trim()) ? +v : '';
  const nVezes = n => n + (n === 1 ? ' vez' : ' vezes');
  /** Quanto do sinal ainda desconta no dia: o perdido (remarcou demais) e o já devolvido não descontam. */
  const sinalVale = a => a.sinal_situacao === 'perdido' || a.sinal_situacao === 'devolvido' ? 0 : num(a.sinal_valor);
  const sinalPago = a => num(a.sinal_valor) > 0 && !!(a.comprovante_id || a.mp_pagamento_id);
  /** Por que o sinal não desconta (atendimento, finalizar e detalhes do horário). */
  function avisoSinal(a) {
    if (!num(a.sinal_valor) || sinalVale(a)) return '';
    if (a.sinal_situacao === 'devolvido') return 'Este sinal já foi devolvido para a cliente. Ele não será descontado do valor final.';
    const n = num(a.remarcacoes_cliente), lim = limiteRem((ME.config || {}).sinal_remarcacoes);
    return 'A cliente remarcou ' + (lim !== '' && n > lim ? nVezes(n) + ', mais do que o definido (' + (lim ? 'até ' + lim : 'nenhuma') + ')' : 'mais vezes do que o definido') + (aproveita(a) ? '. Você escolheu aproveitar o sinal mesmo assim.' : '. O sinal não será descontado do valor final.');
  }
  /** Passou do limite de remarcações: a dona escolhe na hora. Vale até finalizar (a.sinal_op fica só nesta tela). */
  const podeAproveitar = a => a.sinal_situacao === 'perdido' && a.status !== 'concluido' && num(a.sinal_valor) > 0;
  const aproveita = a => podeAproveitar(a) && a.sinal_op === 'aproveitar';
  const caixinhasSinal = a => !podeAproveitar(a) ? '' : '<div class="sn-op" role="radiogroup" aria-label="O que fazer com o sinal">' +
    [['cheio', 'Cobrar o valor cheio', 'ela perdeu o sinal'], ['aproveitar', 'Aproveitar o sinal', 'desconta ' + brl(a.sinal_valor)]].map(o => {
      const on = (a.sinal_op === 'aproveitar') === (o[0] === 'aproveitar');
      return '<button type="button" role="radio" aria-checked="' + on + '" data-sop="' + o[0] + '"><i>' + (on ? '✕' : '') + '</i><span>' + o[1] + ' <small>(' + o[2] + ')</small></span></button>';
    }).join('') + '</div>';
  const formaSinal = a => a.mp_pagamento_id ? 'no Mercado Pago' : 'no Pix';

  // Rascunho: uma cópia de tudo o que a dona já tem, para ela mexer sem estragar nada até confirmar
  function montarRascunho() {
    const e = ME.estabelecimento, c = ME.config, sv = ME.servicos || [];
    const nicho = NX.valido(e.nicho) ? e.nicho : NX.inferir(sv), fichas = NX.de(nicho).fichas, usadas = tiposDosServicos();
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
      janela: String(c.janela_dias) === '0' ? 0 : num(c.janela_dias) || 15, ocupados: sim(c.mostrar_ocupados), faltas: limiteFaltas(c), cupomLigado: sim(c.cupom_ligado),
      cupons: (ME.cupons || []).map(x => Object.assign({}, x)),
      antes: { servicos: sv.map(x => Object.assign({}, x)), cupons: (ME.cupons || []).map(x => Object.assign({}, x)) },   // como estava ao abrir (dois aparelhos)
      servicos: sv.map(x => Object.assign({}, x)),
      nicho: nicho, publicos: publicosDosServicos(sv),
      ramos: ramosDosServicos(sv, nicho),
      nomeStudio: e.nome_studio || '', nomePessoa: e.nome_pessoa || '',
      modelo: NOMES_MODELOS[e.modelo] ? e.modelo : '', corSite: e.cor || '',
      cor: e.cor || 'grafite', whats: e.whatsapp_studio || e.telefone || '', endereco: e.endereco || '', cidade: e.cidade || '',
      regras: c.regras || '',
      sinalModo: c.sinal_modo === 'mp' && ME.mercado_pago && ME.mercado_pago.conectado ? 'mp' : 'pix',
      sinal: sim(c.sinal_ligado), sinalValor: num(c.sinal_valor) || '', sinalPix: c.sinal_pix || '', sinalTitular: c.sinal_titular || e.nome_pessoa || '',
      sinalCancela: c.sinal_perde_cancelar || '', sinalFalta: c.sinal_perde_falta || '', sinalRem: limiteRem(c.sinal_remarcacoes), remMax: limiteRem(c.remarcacoes_max),   // v4.6
      aniv: sim(c.aniversario_ligado), anivPct: num(c.aniversario_pct) || 10,
      avaliacao: c.avaliacao_ligada == null || c.avaliacao_ligada === '' ? true : sim(c.avaliacao_ligada),
      perguntas: String(c.avaliacao_perguntas || 'atendimento,pontualidade,resultado,ambiente,indicaria').split(',').filter(Boolean),
      anaLigada: sim(c.anamnese_ligada),
      anaTipos: usadas.length ? usadas : fichas.slice(),
      anaPerg: Object.keys(NOME_TIPO).reduce((o, t) => { o[t] = perguntasEscolhidas(t, true); return o; }, {})
    };
  }


  // Catálogo de serviços do tipo do studio (a dona marca os que faz; o tempo é só uma sugestão, ela ajusta).
  // A lista fica em ../modelos/nichos.js. nicho vazio = o que está no assistente.
  const catalogoDe = nicho => NX.de(nicho || (W.d && W.d.nicho) || NICHO()).ramos;
  const ramosDe = nicho => catalogoDe(nicho).map(c => c[0]);
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  /** Procura um serviço do catálogo pelo nome (sem ligar para acento ou maiúscula). */
  function doCatalogo(nome, nicho) {
    const n = norm(nome);
    for (const c of catalogoDe(nicho)) for (const s of c[2]) if (norm(s[0]) === n) return { ramo: c[0], nome: s[0], min: s[1], para: s[2] || '' };
    return null;
  }
  /** Ramos que a dona já tem, olhando a categoria (ou o nome) dos serviços salvos. */
  function ramosDosServicos(lista, nicho) {
    const r = [], ramos = ramosDe(nicho);
    lista.forEach(s => {
      const c = ramos.find(x => norm(x) === norm(s.categoria)) || (doCatalogo(s.nome, nicho) || {}).ramo;
      if (c && r.indexOf(c) < 0) r.push(c);
    });
    return r;
  }

  // Público do serviço (só na depilação): feminino, masculino ou ambos.
  // Dois serviços podem ter o mesmo nome com público diferente (ex.: Axilas feminino e masculino).
  const publicoDe = s => s.publico === 'feminino' || s.publico === 'masculino' ? s.publico : 'ambos';
  function publicosDosServicos(lista) {
    if (!lista.length) return [];
    return ['feminino', 'masculino'].filter(x => lista.some(s => publicoDe(s) === x || publicoDe(s) === 'ambos'));
  }
  const ehDepilacao = d => d.nicho === 'depilacao';
  const doisPublicos = d => ehDepilacao(d) && d.publicos.length > 1;
  /** Público sugerido para um serviço, conforme quem ela atende. */
  function publicoSugerido(d, para) {
    if (!ehDepilacao(d)) return 'ambos';
    if (d.publicos.length === 1) return d.publicos[0];
    return para === 'f' ? 'feminino' : para === 'm' ? 'masculino' : 'ambos';
  }
  /** Dois serviços são o mesmo quando têm o nome igual e (na depilação) um público em comum. */
  const mesmoServico = (d, a, b) => norm(a.nome) === norm(b.nome) && (!ehDepilacao(d) || publicoDe(a) === publicoDe(b) || publicoDe(a) === 'ambos' || publicoDe(b) === 'ambos');
  const nomeComPublico = (d, s) => s.nome + (doisPublicos(d) ? ' (' + NOME_PUBLICO[publicoDe(s)].toLowerCase() + ')' : '');
  const seletorPublico = (atr, s) => '<select class="inp" ' + atr + '>' + ['ambos', 'feminino', 'masculino'].map(p => '<option value="' + p + '"' + (publicoDe(s) === p ? ' selected' : '') + '>' + (p === 'ambos' ? 'Feminino e masculino' : NOME_PUBLICO[p]) + '</option>').join('') + '</select>';
  // v4 agendamento: serviços em que o cupom vale (na planilha é uma lista em texto; vazio = todos)
  function servicosDoCupom(c) { if (Array.isArray(c.servicos)) return c.servicos; try { return JSON.parse(c.servicos || '[]') || []; } catch (e) { return []; } }
  function cupomValePara(d, c) {
    const ids = servicosDoCupom(c), l = d.servicos.filter(s => ids.indexOf(s.id_servico) >= 0).map(s => nomeComPublico(d, s));
    return !ids.length ? 'todos os serviços' : !l.length ? 'serviço apagado' : 'só ' + (l.length > 3 ? l.slice(0, 2).join(', ') + ' e mais ' + (l.length - 2) : l.join(', '));
  }
  /** Nome do serviço com "(feminino)" ou "(masculino)" quando a dona atende os dois. */
  function nomeSv(s) { return publicoDe(s) !== 'ambos' ? nomeComPublico({ nicho: NICHO(), publicos: publicosDosServicos((ME.servicos || []).filter(x => sim(x.ativo))) }, s) : s.nome; }
  /** Troca o tipo do studio no rascunho: os cuidados prontos acompanham (se ela não escreveu os dela). */
  function trocarNicho(d, nicho) {
    if (d.nicho === nicho) return;
    const limpo = t => String(t || '').replace(/\s+/g, ' ').trim(), padrao = NX.LISTA.map(k => limpo(NX.NICHOS[k].regras)).concat(['', 'Chegue 5 minutos antes.']);
    if (padrao.indexOf(limpo(d.regras)) >= 0) d.regras = NX.de(nicho).regras;
    d.nicho = nicho; d.ramos = ramosDosServicos(d.servicos, nicho);
    d.publicos = nicho === 'depilacao' ? publicosDosServicos(d.servicos) : [];
    d.trocou = true;
  }
  /** Depois de trocar o tipo do studio: os serviços que são claramente do tipo antigo. */
  const deOutroTipo = d => d.trocou ? d.servicos.filter(s => { const n = NX.inferir([s]); return n && n !== d.nicho; }) : [];
  const DURACOES = [10, 15, 20, 30, 40, 45, 50, 60, 75, 90, 105, 120, 135, 150, 180, 210, 240, 300];
  function opcoesDuracao(sel) {
    sel = num(sel) || 60;
    const lista = DURACOES.indexOf(sel) < 0 ? DURACOES.concat([sel]).sort((a, b) => a - b) : DURACOES;
    return lista.map(m => '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + dur(m) + '</option>').join('');
  }
  const precoTexto = p => p !== '' && p != null ? String(p).replace('.', ',') : '';
  const lerPreco = t => String(t || '').trim().replace(/[^\d,.]/g, '');

  const opt = (val, txt, on, sub) => '<button type="button" class="opt' + (on ? ' on' : '') + '" data-v="' + esc(val) + '">' + txt + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
  const simNao = v => '<div class="opts g2">' + opt('sim', 'Sim', v === true) + opt('nao', 'Não', v === false) + '</div>';
  function inicioDo(g) {
    if (g === 'servicos') return W.d.servicos.length ? 'svLista' : ehDepilacao(W.d) ? 'publicos' : 'ramos';
    if (g === 'visual' && temSite()) return 'modelo';
    return { nicho: 'nicho', studio: 'nomes', horarios: 'dias', agenda: 'prazo', sinal: 'sinal', cupons: 'cupom', avaliacao: 'avaliacao', visual: 'cor', contato: 'whats', anamnese: 'anaLigar' }[g] || 'resumo';
  }
  // Em "Refazer todas as perguntas", os grupos de plano acima ficam de fora
  const grupoLiberado = g => g === 'sinal' ? pode('sinal_pix') : g === 'cupons' ? pode('cupom') : g === 'avaliacao' ? pode('avaliacao') : true;
  const depoisDe = g => { let i = GRUPOS.indexOf(g) + 1; while (GRUPOS[i] && !grupoLiberado(GRUPOS[i])) i++; return inicioDo(GRUPOS[i] || 'fim'); };

  // v4.6: 1, 2, 3, sem limite ou o número que ela digitar ('' = sem limite, null = digitou errado)
  const opcoesVezes = (v, sub, dica) => '<div class="opts g2">' + [1, 2, 3].map(n => opt(n, nVezes(n), v === n, sub(n))).join('') + opt('sem', 'Sem limite', v === '', 'quantas quiser') + '</div>' +
    '<div class="f" style="margin-top:12px"><label>Outro número<input class="inp" type="text" inputmode="numeric" maxlength="2" data-k="vezes" placeholder="Ex.: 5" value="' + (v !== '' && v !== null && [1, 2, 3].indexOf(v) < 0 ? v : '') + '"></label></div>' + (dica ? '<p class="hint" style="margin:8px 0 0">' + dica + '</p>' : '');
  const lerVezes = (v, el, min) => {
    const t = el.querySelector('[data-k=vezes]').value.trim();
    if (!t) return v === '' || [1, 2, 3].indexOf(v) >= 0 ? v : null;
    return /^\d{1,2}$/.test(t) && +t >= min && +t <= 20 ? +t : null;
  };

  // Cada pergunta: grupo, título, dica, conteúdo, o que fazer ao tocar, validação e próxima pergunta
  const Q = {
    intro: {
      g: 'intro', titulo: 'Vamos deixar sua agenda pronta?',
      dica: 'São perguntas rápidas, respondidas com toques. Leva uns 5 minutos e você pode mudar tudo depois.',
      html: () => '<div class="res"><div><span>1.</span><b>Seu studio</b></div><div><span>2.</span><b>Dias e horários</b></div><div><span>3.</span><b>Serviços e preços</b></div><div><span>4.</span><b>Regras da agenda e sinal</b></div><div><span>5.</span><b>Cupons e avaliações</b></div><div><span>6.</span><b>' + (temSite() ? 'Modelo do site e contato' : 'Cor e contato') + '</b></div></div>',
      botao: 'Começar', prox: () => 'nicho'
    },
    // Primeira pergunta: define os serviços, os textos, os desenhos, os cuidados, as artes e a ficha
    nicho: {
      g: 'nicho', titulo: 'Qual é o tipo do seu studio?', dica: 'O seu site, os serviços sugeridos, os cuidados, as artes e a ficha de anamnese seguem essa escolha.',
      html: d => '<div class="opts ramos">' + NX.LISTA.map(k => { const n = NX.NICHOS[k]; return opt(k, '<span class="em" aria-hidden="true">' + n.emoji + '</span>' + n.nome, d.nicho === k, n.resumo); }).join('') + '</div>',
      tocar: (d, v) => { trocarNicho(d, v); return 'avancar'; },
      erro: d => NX.valido(d.nicho) ? '' : 'Escolha o tipo do seu studio.',
      prox: () => W.grupo === 'nicho' ? 'salvar' : depoisDe('nicho')
    },
    nomes: {
      g: 'studio', titulo: 'Como se chama o seu studio?', dica: 'É o nome que as clientes veem na página de agendamento. Seu link continua o mesmo.',
      html: d => '<div class="f"><label>Nome do studio<input class="inp" type="text" data-k="nomeStudio" maxlength="60" placeholder="Ex.: ' + esc(NX.de(d.nicho).ideias.studio) + '" value="' + esc(d.nomeStudio) + '"></label>' +
        '<label>Seu nome<input class="inp" type="text" data-k="nomePessoa" maxlength="60" placeholder="Ex.: Carla Mendes" value="' + esc(d.nomePessoa) + '"></label></div>',
      ler: (d, el) => { d.nomeStudio = el.querySelector('[data-k=nomeStudio]').value.trim(); d.nomePessoa = el.querySelector('[data-k=nomePessoa]').value.trim(); },
      erro: d => !d.nomeStudio ? 'Escreva o nome do studio.' : !d.nomePessoa ? 'Escreva o seu nome.' : '',
      prox: () => depoisDe('studio')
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
    publicos: {
      g: 'servicos', titulo: 'Quem você atende?', dica: 'Se você atende os dois, a cliente responde se é mulher ou homem antes de ver os serviços.',
      html: d => '<div class="opts">' + opt('feminino', 'Só mulheres', d.publicos.length === 1 && d.publicos[0] === 'feminino') + opt('masculino', 'Só homens', d.publicos.length === 1 && d.publicos[0] === 'masculino') +
        opt('ambos', 'Mulheres e homens', d.publicos.length > 1, 'você marca para quem é cada serviço') + '</div>',
      tocar: (d, v) => {
        if (v !== 'ambos') {
          const outro = d.servicos.filter(s => publicoDe(s) !== 'ambos' && publicoDe(s) !== v);
          if (outro.length) return 'erro:Você tem serviço ' + publicoDe(outro[0]) + ' na sua lista (' + outro.map(s => s.nome).slice(0, 3).join(', ') + '). Remova antes, ou escolha "Mulheres e homens".';
          d.servicos.forEach(s => { s.publico = v; });
        }
        d.publicos = v === 'ambos' ? ['feminino', 'masculino'] : [v];
        return 'avancar';
      },
      erro: d => d.publicos.length ? '' : 'Escolha uma das opções.',
      prox: d => d.servicos.length ? 'svLista' : 'ramos'
    },
    ramos: {
      g: 'servicos', titulo: 'Com o que você trabalha?', dica: 'Marque tudo o que você faz. Pode marcar mais de um.',
      html: d => '<div class="opts g2 ramos">' + catalogoDe().map(c => opt(c[0], '<span class="em" aria-hidden="true">' + c[1] + '</span>' + c[0], d.ramos.indexOf(c[0]) >= 0)).join('') + '</div>',
      tocar: (d, v) => { const i = d.ramos.indexOf(v); if (i >= 0) d.ramos.splice(i, 1); else d.ramos.push(v); const rs = ramosDe(); d.ramos.sort((a, b) => rs.indexOf(a) - rs.indexOf(b)); return 'redesenhar'; },
      extra: (d, el) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn'; b.style.cssText = 'width:100%;margin-top:12px';
        b.textContent = 'Faço outra coisa: criar meus serviços';
        b.onclick = () => { novoServico(-1); irPara('svNome'); };
        const ft = document.createElement('button');
        ft.type = 'button'; ft.className = 'btn'; ft.style.cssText = 'width:100%;margin-top:12px';
        ft.textContent = '📋 Já tenho uma tabela de preços: cadastrar pela foto';
        ft.onclick = () => abrirServicosIA();
        el.appendChild(ft);
        el.appendChild(b);
      },
      erro: d => d.ramos.length ? '' : 'Marque pelo menos uma opção, ou toque em "criar meus serviços".',
      prox: () => 'catalogo'
    },
    catalogo: {
      g: 'servicos', titulo: 'Quais serviços você faz?', dica: 'Toque para marcar. Na próxima tela você coloca o preço e o tempo de cada um. Serviços com outro nome você cria logo depois.',
      html: d => d.ramos.map(r => {
        const c = catalogoDe().find(x => x[0] === r);
        // Atende só mulheres (ou só homens): os serviços do outro público nem aparecem
        const lista = c[2].filter(s => !ehDepilacao(d) || d.publicos.length !== 1 || s[2].indexOf(d.publicos[0].charAt(0)) >= 0);
        const marcados = lista.filter(s => d.servicos.some(x => norm(x.nome) === norm(s[0]))).length;
        return '<div class="cat-h">' + c[1] + ' ' + esc(r) + '<small>' + (marcados ? marcados + ' marcado(s)' : '') + '</small></div><div class="chips">' +
          lista.map(s => opt(s[0], esc(s[0]) + (doisPublicos(d) && s[2] !== 'fm' ? ' <small style="display:inline">' + (s[2] === 'f' ? 'fem.' : 'masc.') + '</small>' : ''), d.servicos.some(x => norm(x.nome) === norm(s[0])))).join('') + '</div>';
      }).join(''),
      tocar: (d, v) => {
        if (d.servicos.some(x => norm(x.nome) === norm(v))) d.servicos = d.servicos.filter(x => norm(x.nome) !== norm(v));
        else { const c = doCatalogo(v); d.servicos.push({ nome: c.nome, categoria: c.ramo, duracao_min: String(c.min), preco: '', foto_url: '', publico: publicoSugerido(d, c.para) }); }
        const y = window.scrollY; desenhar(); window.scrollTo(0, y);
        return '';
      },
      erro: d => d.servicos.length ? '' : 'Marque pelo menos um serviço.',
      prox: () => 'precos'
    },
    precos: {
      g: 'servicos', titulo: 'Quanto custa e quanto tempo leva cada serviço?',
      dica: () => 'O tempo já vem com uma sugestão. Ajuste do seu jeito.' + (doisPublicos(W.d) ? ' Marque também para quem é cada serviço. Se homem e mulher pagam valores diferentes, toque em "Separar o preço".' : ''),
      html: d => d.servicos.map((s, i) => '<div class="pr"><b>' + esc(s.nome) + '</b><div class="lin">' +
        '<label>Preço (R$)<input class="inp" type="text" inputmode="decimal" data-p="' + i + '" placeholder="Ex.: 45,00" value="' + esc(precoTexto(s.preco)) + '"></label>' +
        '<label>Tempo<select class="inp" data-t="' + i + '">' + opcoesDuracao(s.duracao_min) + '</select></label></div>' +
        (doisPublicos(d) ? '<label class="pr-pub">Para quem' + seletorPublico('data-pub="' + i + '"', s) + '</label>' + (publicoDe(s) === 'ambos' ? '<button type="button" class="lnk" data-sep="' + i + '">Separar o preço de mulher e de homem</button>' : '') : '') + '</div>').join(''),
      extra: (d, el) => {
        const de = () => { const y = window.scrollY; desenhar(); window.scrollTo(0, y); };
        el.querySelectorAll('[data-pub]').forEach(x => x.onchange = () => { Q.precos.ler(d, el); de(); });
        // Separar: vira dois serviços com o mesmo nome, um feminino e um masculino
        el.querySelectorAll('[data-sep]').forEach(b => b.onclick = () => {
          Q.precos.ler(d, el);
          const i = +b.dataset.sep, s = d.servicos[i], outro = Object.assign({}, s, { publico: 'masculino', preco: '' });
          delete outro.id_servico; s.publico = 'feminino';
          d.servicos.splice(i + 1, 0, outro); de();
        });
      },
      ler: (d, el) => {
        el.querySelectorAll('[data-pub]').forEach(x => { d.servicos[+x.dataset.pub].publico = x.value; });
        el.querySelectorAll('[data-p]').forEach(x => { d.servicos[+x.dataset.p].preco = lerPreco(x.value); });
        el.querySelectorAll('[data-t]').forEach(x => { d.servicos[+x.dataset.t].duracao_min = x.value; });
      },
      erro: d => {
        const f = d.servicos.find(s => !temNumero(s.preco) || num(s.preco) < 0);
        if (f) return 'Falta o preço de ' + nomeComPublico(d, f) + '.';
        const rep = d.servicos.find((s, i) => d.servicos.some((x, j) => j > i && mesmoServico(d, s, x)));
        return rep ? rep.nome + ' aparece duas vezes para o mesmo público. Deixe um feminino e outro masculino.' : '';
      },
      antes: d => { d.servicos.forEach(s => { s.preco = String(num(s.preco)); }); },
      prox: () => 'svLista'
    },
    svNome: {
      g: 'servicos', titulo: () => W.svIdx >= 0 ? 'Qual o nome do serviço?' : (W.d.servicos.length ? 'Qual o nome do outro serviço?' : 'Qual o nome do seu primeiro serviço?'),
      dica: 'Escreva do seu jeito. Pode criar quantos serviços quiser, com o nome que preferir.',
      html: d => {
        const sug = [];
        (d.ramos.length ? d.ramos : ramosDe().slice(0, 2)).forEach(r => catalogoDe().find(c => c[0] === r)[2].forEach(s => { if (sug.length < 6 && (!ehDepilacao(d) || d.publicos.length !== 1 || s[2].indexOf(d.publicos[0].charAt(0)) >= 0) && !d.servicos.some(x => norm(x.nome) === norm(s[0]))) sug.push(s[0]); }));
        return '<div class="f"><input class="inp" type="text" data-k="nome" maxlength="60" placeholder="Ex.: ' + esc(NX.de(d.nicho).ideias.servico) + '" value="' + esc(W.sv.nome) + '"></div>' +
          (W.svIdx < 0 && sug.length ? '<p class="hint" style="margin-top:14px">Ou toque numa sugestão:</p><div class="opts g2">' + sug.map(s => opt(s, '<small style="color:inherit;font-size:14px">' + esc(s) + '</small>')).join('') + '</div>' : '');
      },
      tocar: (d, v, el) => {
        el.querySelector('[data-k=nome]').value = v; W.sv.nome = v;
        const c = doCatalogo(v);
        if (c) { W.sv.categoria = c.ramo; if (!num(W.sv.duracao_min)) W.sv.duracao_min = String(c.min); W.sv.publico = publicoSugerido(d, c.para); }
        return 'avancar';
      },
      ler: (d, el) => { W.sv.nome = el.querySelector('[data-k=nome]').value.trim(); },
      erro: d => {
        if (!W.sv.nome) return 'Escreva o nome do serviço.';
        if (doisPublicos(d)) return '';   // confere depois de saber para quem é
        return d.servicos.some((x, i) => i !== W.svIdx && norm(x.nome) === norm(W.sv.nome)) ? 'Você já tem um serviço com esse nome.' : '';
      },
      antes: d => {
        const c = doCatalogo(W.sv.nome);
        if (!W.sv.publico || (ehDepilacao(d) && d.publicos.length === 1)) W.sv.publico = publicoSugerido(d, c ? c.para : '');
        if (!W.sv.categoria) W.sv.categoria = c ? c.ramo : (W.d.ramos.length === 1 ? W.d.ramos[0] : 'Outros');
        if (c && !num(W.sv.duracao_min)) W.sv.duracao_min = String(c.min);
      },
      prox: d => doisPublicos(d) ? 'svPub' : 'svDur'
    },
    svPub: {
      g: 'servicos', titulo: () => 'Para quem é ' + W.sv.nome + '?', dica: 'Se o preço ou o tempo muda, cadastre duas vezes: um feminino e um masculino, com o mesmo nome.',
      html: () => '<div class="opts">' + [['feminino', 'Mulheres'], ['masculino', 'Homens'], ['ambos', 'Os dois', 'mesmo preço e mesmo tempo']].map(o => opt(o[0], o[1], publicoDe(W.sv) === o[0], o[2])).join('') + '</div>',
      tocar: (d, v) => { W.sv.publico = v; return 'avancar'; },
      erro: d => d.servicos.some((x, i) => i !== W.svIdx && mesmoServico(d, x, W.sv)) ? 'Você já tem ' + W.sv.nome + ' para esse público. Escolha outro, ou volte e mude o nome.' : '',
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
      erro: () => temNumero(W.sv.preco) && num(W.sv.preco) >= 0 ? '' : 'Digite o preço (só números).',
      antes: () => {
        const s = Object.assign({}, W.sv, { preco: String(num(W.sv.preco)) });
        if (W.svIdx >= 0) W.d.servicos[W.svIdx] = s; else W.d.servicos.push(s);
      },
      limparHistorico: true, // ao voltar da lista, não passa de novo pelas perguntas deste serviço
      prox: () => 'svLista'
    },
    svLista: {
      g: 'servicos', titulo: 'Seus serviços', semBotao: true,
      dica: () => (temSite() ? 'Toque em Foto para colocar uma foto em cada serviço. Ela aparece no seu site.' : 'Confira a lista. Quer adicionar outro serviço?') +
        (planoME().uso ? ' No plano Free são até ' + planoME().uso.limite_servicos + ' serviços ativos.' : ''),
      html: d => { const fora = deOutroTipo(d); return (fora.length ? '<div class="aviso g"><div style="flex:1"><b>' + (fora.length > 1 ? fora.length + ' serviços não são' : '1 serviço não é') + ' de ' + esc(NX.de(d.nicho).nome.toLowerCase()) + '</b><br>' + esc(fora.map(s => s.nome).join(', ')) + '.<div class="opts" style="margin-top:10px">' + opt('limpar', fora.length > 1 ? 'Tirar esses serviços da lista' : 'Tirar esse serviço da lista', false, 'os horários já marcados continuam na agenda') + '</div></div></div>' : '') +
        '<div class="lista">' + d.servicos.map((s, i) => '<div class="it sv">' +
          (temSite() ? (s.foto_url ? '<img class="sv-foto" alt="" src="' + esc(s.foto_url) + '" onerror="lumiTrocarFoto(this)">' : '') : '') +
          '<div><b>' + esc(s.nome) + '</b><span>' + dur(num(s.duracao_min)) + ' · ' + brl(s.preco) + (doisPublicos(d) ? ' · ' + (publicoDe(s) === 'ambos' ? 'Feminino e masculino' : NOME_PUBLICO[publicoDe(s)]) : '') + (s.categoria ? ' · ' + esc(s.categoria) : '') + '</span></div>' +
          '<div class="bts">' + (temSite() ? '<button type="button" data-ft="' + i + '">' + (s.foto_url ? 'Trocar foto' : '📷 Foto') + '</button>' : '') +
          '<button type="button" data-ed="' + i + '">Editar</button><button type="button" data-rm="' + i + '" aria-label="Remover ' + esc(s.nome) + '">Remover</button></div></div>').join('') + '</div>' +
        (ehDepilacao(d) ? '<p class="hint" style="margin:0 0 12px">Você atende: <b>' + (d.publicos.length > 1 ? 'mulheres e homens' : d.publicos[0] === 'masculino' ? 'só homens' : 'só mulheres') + '</b> · <button type="button" class="lnk" data-v="publicos" style="min-height:auto;padding:0">Mudar</button></p>' : '') +
        '<p class="hint" style="margin:0 0 8px">Quer adicionar outro serviço?</p>' +
        '<div class="opts g2">' + opt('sim', 'Criar um serviço meu', false, 'com o nome que quiser') + opt('cat', 'Escolher da lista', false, 'serviços prontos') + '</div>' +
        '<div class="opts" style="margin-top:10px">' + opt('foto', '📋 Cadastrar pela foto da tabela', false, 'vários serviços de uma vez') + '</div>' +
        '<button type="button" class="go" data-v="nao" style="width:100%;margin-top:12px">Pronto, continuar</button>' +
        '<input type="file" accept="image/*" data-arq hidden>'; },
      tocar: (d, v) => {
        if (v === 'limpar') {
          const fora = deOutroTipo(d); d.servicos = d.servicos.filter(s => fora.indexOf(s) < 0); d.ramos = ramosDosServicos(d.servicos, d.nicho);
          return d.servicos.length ? 'redesenhar' : 'ir:' + (ehDepilacao(d) ? 'publicos' : 'ramos');
        }
        if (v === 'sim') { novoServico(-1); return 'ir:svNome'; }
        if (v === 'foto') { abrirServicosIA(); return ''; }
        if (v === 'publicos') return 'ir:publicos';
        if (v === 'cat') return 'ir:' + (d.ramos.length ? 'catalogo' : 'ramos');
        if (!d.servicos.length) return 'erro:Cadastre pelo menos um serviço.';
        return 'avancar';
      },
      extra: (d, el) => {
        el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { d.servicos.splice(+b.dataset.rm, 1); if (!d.servicos.length) { novoServico(-1); irPara('svNome', true); } else desenhar(); });
        el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { novoServico(+b.dataset.ed); irPara('svNome'); });
        ligarFotosServico(el, d.servicos, 'Foto colocada. Toque em "Pronto, continuar" e confirme para salvar.');
      },
      prox: () => depoisDe('servicos')
    },
    // Vários serviços de uma vez, pela foto da tabela de preços (leitura em servicos-ia.js)
    svIa: {
      g: 'servicos', titulo: 'Cadastrar pela foto da tabela', botao: 'Ler minha lista',
      dica: 'Uma inteligência artificial grátis transcreve a sua tabela. Você copia a resposta, cola aqui e confere tudo antes de salvar.',
      html: () => {
        return '<ol class="ia-passos">' +
          '<li><b>Copie o comando</b><p>Ele explica para a inteligência artificial o que fazer.</p><button type="button" class="btn" data-ia-copiar>Copiar comando</button>' +
            '<details><summary>Ver o comando</summary><pre>' + esc(LumiServicosIA.comando(ramosDe(), doisPublicos(W.d))) + '</pre></details></li>' +
          '<li><b>Mande a foto e o comando juntos</b><p>Abra uma destas, anexe a foto da sua tabela, cole o comando e envie. Pode usar outra, se preferir.</p>' +
            '<div class="ia-links"><a class="btn" href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a class="btn" href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a></div></li>' +
          '<li><b>Copie a resposta e cole aqui</b><p>Copie a lista inteira que ela responder.</p>' +
            '<textarea class="inp" data-ia-txt rows="5" aria-label="Resposta da inteligência artificial" placeholder="Cole aqui a resposta">' + esc(W.ia.texto) + '</textarea>' +
            '<button type="button" class="btn" data-ia-colar style="margin-top:8px">Colar resposta</button></li></ol>';
      },
      extra: (d, el) => {
        const txt = el.querySelector('[data-ia-txt]');
        el.querySelector('[data-ia-copiar]').onclick = () => { copiarTexto(LumiServicosIA.comando(ramosDe(), doisPublicos(d)), 'Comando copiado! Agora mande junto com a foto.'); guardarRascunho(); };
        txt.addEventListener('paste', () => setTimeout(() => { if (W.q === 'svIa') seguir(); }, 60));
        el.querySelector('[data-ia-colar]').onclick = async () => {
          let t = '';
          try { t = await navigator.clipboard.readText(); } catch (e) { /* o celular não deixou: ela cola com o dedo */ }
          if (W.q !== 'svIa') return;
          if (!t) { txt.focus(); toast('Toque e segure no campo e escolha Colar.', 4500); return; }
          txt.value = t; seguir();
        };
      },
      ler: (d, el) => { W.ia.texto = el.querySelector('[data-ia-txt]').value; },
      erro: () => usarRespostaIA(W.ia.texto),
      prox: () => 'svIaConf'
    },
    svIaConf: {
      g: 'servicos', titulo: 'Confira antes de salvar', semEnter: true,
      dica: () => 'Mude o que quiser. Desmarque o que não quiser cadastrar.' + (planoME().uso ? ' No plano Free são até ' + planoME().uso.limite_servicos + ' serviços ativos.' : ''),
      html: () => '<div class="ia-soma"><span>Tabela antiga? Some um valor em todos os marcados:</span><div><input class="inp" type="text" inputmode="decimal" data-ia-mais aria-label="Valor para somar em reais" placeholder="Ex.: 10"><button type="button" class="btn" data-ia-somar>Somar</button></div></div>' +
        W.ia.itens.map((s, i) => '<div class="pr ia-it" data-it="' + i + '"><div class="ia-topo"><label class="ia-ck"><input type="checkbox" data-ck="' + i + '"' + (s.usar ? ' checked' : '') + '> Cadastrar</label>' +
          (temSite() ? '<span class="ia-ft">' + (s.foto_url ? '<img class="sv-foto" alt="" src="' + esc(s.foto_url) + '" onerror="lumiTrocarFoto(this)">' : '') + '<button type="button" class="btn" data-ft="' + i + '">' + (s.foto_url ? 'Trocar foto' : '📷 Foto') + '</button></span>' : '') + '</div>' +
          '<label>Nome<input class="inp" type="text" maxlength="60" data-n="' + i + '" value="' + esc(s.nome) + '"></label>' +
          '<div class="lin"><label>Preço (R$)<input class="inp" type="text" inputmode="decimal" data-p="' + i + '" placeholder="Ex.: 45,00" value="' + esc(precoTexto(s.preco)) + '"></label>' +
          '<label>Tempo<select class="inp" data-t="' + i + '">' + opcoesDuracao(s.duracao_min) + '</select></label></div>' +
          (doisPublicos(W.d) ? '<label class="pr-pub">Para quem' + seletorPublico('data-pub="' + i + '"', s) + '</label>' : '') +
          '<p class="ia-obs" data-obs="' + i + '"></p></div>').join('') +
        '<input type="file" accept="image/*" data-arq hidden>',
      ler: (d, el) => {
        W.ia.itens.forEach((s, i) => {
          s.usar = el.querySelector('[data-ck="' + i + '"]').checked;
          s.nome = el.querySelector('[data-n="' + i + '"]').value.trim();
          const pb = el.querySelector('[data-pub="' + i + '"]'); if (pb) s.publico = pb.value;
          s.preco = lerPreco(el.querySelector('[data-p="' + i + '"]').value);
          const t = el.querySelector('[data-t="' + i + '"]').value;
          if (t !== String(s.duracao_min)) { s.duracao_min = t; s.tempoSugerido = false; }
        });
      },
      extra: (d, el) => {
        const q = Q.svIaConf;
        const marcar = () => {
          q.ler(d, el);
          W.ia.itens.forEach((s, i) => {
            const ja = W.ia.base.find(x => mesmoServico(d, x, s)), obs = [];
            if (ja) obs.push('Você já tem este serviço por ' + brl(ja.preco) + '. Ele será atualizado, não duplicado.');
            if (!temNumero(s.preco)) obs.push('Falta o preço.');
            if (s.tempoSugerido) obs.push('O tempo é uma sugestão, confira.');
            el.querySelector('[data-obs="' + i + '"]').textContent = obs.join(' ');
            el.querySelector('[data-it="' + i + '"]').classList.toggle('fora', !s.usar);
          });
          const n = W.ia.itens.filter(s => s.usar).length;
          $('wSeguir').textContent = n === 1 ? 'Confirmar 1 serviço' : 'Confirmar ' + n + ' serviços';
        };
        marcar();
        el.addEventListener('change', marcar);
        el.querySelector('[data-ia-somar]').onclick = () => {
          const v = num(lerPreco(el.querySelector('[data-ia-mais]').value));
          if (!v) { mostrarErro('Escreva quanto quer somar.'); return; }
          q.ler(d, el);
          const l = W.ia.itens.filter(s => s.usar && temNumero(s.preco));
          l.forEach(s => { s.preco = String(Math.round((num(s.preco) + v) * 100) / 100); });
          desenhar();
          toast(brl(v) + ' a mais em ' + l.length + ' serviço(s).');
        };
        ligarFotosServico(el, W.ia.itens, 'Foto colocada.', () => q.ler(d, el));
      },
      erro: d => {
        const l = W.ia.itens.filter(s => s.usar), falha = (s, m) => {
          const c = document.querySelector('[data-it="' + W.ia.itens.indexOf(s) + '"]');
          if (c) c.scrollIntoView({ block: 'center' });
          toast(m, 4500);
          return m;
        };
        if (!l.length) return 'Marque pelo menos um serviço.';
        for (const s of l) {
          if (!s.nome) return falha(s, 'Falta o nome de um serviço.');
          if (!temNumero(s.preco)) return falha(s, 'Falta o preço de ' + s.nome + '.');
          if (l.some(x => x !== s && mesmoServico(d, x, s))) return falha(s, 'O nome ' + s.nome + ' aparece duas vezes' + (doisPublicos(d) ? ' para o mesmo público' : '') + '. Mude um deles ou desmarque.');
        }
        const uso = planoME().uso, n = juntarServicosIA().filter(s => s.ativo == null || sim(s.ativo)).length;
        return uso && n > uso.limite_servicos ? 'No plano Free são até ' + uso.limite_servicos + ' serviços ativos, e assim você ficaria com ' + n + '. Desmarque alguns.' : '';
      },
      antes: d => { d.servicos = juntarServicosIA(); ramosDosServicos(d.servicos).forEach(r => { if (d.ramos.indexOf(r) < 0) d.ramos.push(r); }); },
      limparHistorico: true,
      prox: () => W.grupo === 'servicos' ? 'salvar' : 'svLista'
    },
    prazo: {
      g: 'agenda', titulo: 'Com quanta antecedência a cliente pode cancelar ou remarcar pelo link?',
      html: d => '<div class="opts g2">' + [12, 24, 48].map(h => opt(h, h + ' horas', d.cancel && d.prazo === h, h === 24 ? 'o mais comum' : '')).join('') + opt('nao', 'Não deixar', !d.cancel, 'só falando com você') + '</div>',
      tocar: (d, v) => { if (v === 'nao') d.cancel = false; else { d.cancel = true; d.prazo = +v; } return 'avancar'; },
      prox: d => d.cancel ? 'remarcar' : 'janela'
    },
    // v4.6: limite geral, com ou sem sinal
    remarcar: {
      g: 'agenda', titulo: 'Quantas vezes a cliente pode remarcar o mesmo horário pelo link?',
      dica: 'Passou do limite, o link pede para ela falar com você. Só contam as vezes que ela remarca pelo link: quando você remarca, não conta.',
      html: d => opcoesVezes(d.remMax, () => ''),
      tocar: (d, v, el) => { d.remMax = v === 'sem' ? '' : +v; el.querySelector('[data-k=vezes]').value = ''; return 'avancar'; },
      ler: (d, el) => { d.remMax = lerVezes(d.remMax, el, 1); },
      erro: d => d.remMax === null ? 'Digite um número de 1 a 20, ou escolha uma das opções.' : '',
      prox: () => 'janela'
    },
    janela: {
      g: 'agenda', titulo: 'Até quanto tempo para frente a cliente pode agendar?',
      dica: 'Em "Até o fim do mês", você libera o mês seguinte quando quiser, em Ajustes > Liberar agenda do próximo mês.',
      html: d => '<div class="opts g2">' + [[7, '1 semana'], [15, '15 dias'], [30, '1 mês'], [90, '3 meses']].map(o => opt(o[0], o[1], d.janela === o[0])).join('') + '</div>' +
        '<div class="opts" style="margin-top:10px">' + opt(0, 'Até o fim do mês', d.janela === 0, 'e eu libero o mês seguinte quando quiser') + '</div>',
      tocar: (d, v) => { d.janela = +v; return 'avancar'; },
      prox: () => 'ocupados'
    },
    ocupados: {
      g: 'agenda', titulo: 'Os horários já ocupados aparecem para a cliente?',
      html: d => '<div class="opts">' + opt('nao', 'Esconder', !d.ocupados, 'ela só vê os horários livres') + opt('sim', 'Mostrar riscados', d.ocupados, 'ela vê que a agenda está movimentada') + '</div>',
      tocar: (d, v) => { d.ocupados = v === 'sim'; return 'avancar'; },
      prox: () => W.grupo === 'agenda' && pode('bloquear_cliente') ? 'faltas' : depoisDe('agenda')
    },
    // v4.2: só em Ajustes > Regras da agenda (o primeiro uso continua do mesmo tamanho)
    faltas: {
      g: 'agenda', titulo: 'Com quantas faltas a cliente não pode mais agendar pelo link?',
      dica: 'Ela ainda consegue falar com você no WhatsApp, e você pode liberar quando quiser, na ficha dela. Se você diminuir o número, quem já tem essas faltas fica bloqueada na hora.',
      html: d => '<div class="opts g2">' + [1, 2, 3, 4, 5].concat(d.faltas > 5 ? [d.faltas] : []).map(n => opt(n, n + (n === 1 ? ' falta' : ' faltas'), d.faltas === n, n === 3 ? 'o padrão' : '')).join('') + opt(0, 'Nunca bloquear', d.faltas === 0, 'só quando eu quiser') + '</div>',
      tocar: (d, v) => { d.faltas = +v; return 'avancar'; },
      prox: () => depoisDe('agenda')
    },
    cupom: {
      g: 'cupons', titulo: 'Quer oferecer cupom de desconto?', dica: 'A cliente digita o código na hora de agendar.',
      html: d => simNao(d.cupomLigado), tocar: (d, v) => { d.cupomLigado = v === 'sim'; return 'avancar'; },
      prox: d => d.cupomLigado ? 'cupLista' : 'aniv'
    },
    cupLista: {
      g: 'cupons', titulo: 'Seus cupons',
      dica: 'Crie um código fácil de lembrar, como BEMVINDA ou AMIGA10.',
      // v4: cada cupom pode valer para todos os serviços ou só para alguns (nunca vale em combo nem em promoção)
      html: d => {
        const sv = d.servicos.filter(x => x.id_servico && sim(x.ativo == null ? 'sim' : x.ativo)), ed = W.cupEd >= 0 && d.cupons[W.cupEd];
        return '<div class="lista">' + (d.cupons.length ? d.cupons.map((c, i) => '<div class="it"><div><b>' + esc(c.codigo) + '</b><span>' + num(c.desconto_pct) + '% de desconto · ' + esc(cupomValePara(d, c)) + ' · usado ' + num(c.usos) + ' vez(es)</span></div><button type="button" data-ced="' + i + '">Editar</button><button type="button" data-rm="' + i + '">Remover</button></div>').join('') : '<div class="empty">Nenhum cupom ainda.</div>') + '</div>' +
        '<div class="f"><label>' + (ed ? 'Editar o cupom ' + esc(ed.codigo) : 'Novo cupom') + '<input class="inp" type="text" data-k="cod" maxlength="20" autocapitalize="characters" placeholder="Ex.: BEMVINDA" value="' + esc(W.cupCod) + '"></label></div>' +
        '<div class="opts g4" style="margin-top:10px">' + PCT_PRONTOS.map(p => opt(p, p + '%', W.cupPct === p)).join('') + '</div>' + campoPct(W.cupPct) +
        (sv.length > 1 ? '<p class="hint" style="margin:16px 0 8px">Em quais serviços ele vale? Combos e promoções já têm preço próprio, então o cupom não entra neles.</p><div class="chips"><button type="button" class="opt' + (W.cupSv.length ? '' : ' on') + '" data-cs="">Todos</button>' +
          sv.map(x => '<button type="button" class="opt' + (W.cupSv.indexOf(x.id_servico) >= 0 ? ' on' : '') + '" data-cs="' + esc(x.id_servico) + '">' + esc(nomeComPublico(d, x)) + '</button>').join('') + '</div>' : '') +
        '<button type="button" class="btn" data-add style="width:100%;margin-top:14px">' + (ed ? 'Salvar este cupom' : '+ Adicionar cupom') + '</button>' + (ed ? '<button type="button" class="lnk" data-cx style="width:100%">Cancelar a edição</button>' : '');
      },
      tocar: (d, v) => { W.cupPct = +v; return 'redesenhar'; },
      ler: (d, el) => { W.cupCod = el.querySelector('[data-k=cod]').value; W.cupPct = lerPct(el, W.cupPct); },
      extra: (d, el) => {
        const limpar = () => { W.cupCod = ''; W.cupSv = []; W.cupEd = -1; W.cupPct = 10; desenhar(); }, ler = () => Q.cupLista.ler(d, el);
        ligarPct(el);
        el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { ler(); d.cupons.splice(+b.dataset.rm, 1); if (W.cupEd >= 0) limpar(); else desenhar(); });
        el.querySelectorAll('[data-ced]').forEach(b => b.onclick = () => { const c = d.cupons[+b.dataset.ced]; W.cupEd = +b.dataset.ced; W.cupCod = c.codigo; W.cupPct = num(c.desconto_pct); W.cupSv = servicosDoCupom(c).filter(id => d.servicos.some(x => x.id_servico === id)); desenhar(); });
        el.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { ler(); const id = b.dataset.cs, i = W.cupSv.indexOf(id); if (!id) W.cupSv = []; else if (i >= 0) W.cupSv.splice(i, 1); else W.cupSv.push(id); desenhar(); });
        if (el.querySelector('[data-cx]')) el.querySelector('[data-cx]').onclick = limpar;
        el.querySelector('[data-add]').onclick = () => {
          const cod = el.querySelector('[data-k=cod]').value.trim().toUpperCase().replace(/\s+/g, '');
          ler();
          if (!cod) return mostrarErro('Escreva o código do cupom.');
          if (!pctOk(W.cupPct)) return mostrarErro('O desconto precisa ser um número inteiro de 1 a 100.');
          if (d.cupons.some((c, i) => c.codigo === cod && i !== W.cupEd)) return mostrarErro('Esse cupom já existe.');
          const novo = { codigo: cod, desconto_pct: String(W.cupPct), servicos: W.cupSv.slice() };
          if (W.cupEd >= 0) Object.assign(d.cupons[W.cupEd], novo); else d.cupons.push(Object.assign({ validade: '', limite_uso: '', usos: '0', ativo: 'sim' }, novo));
          limpar();
        };
      },
      erro: d => {
        if (W.cupEd >= 0) return 'Toque em "Salvar este cupom" ou em "Cancelar a edição".';
        if (W.cupCod.trim()) return 'Toque em "+ Adicionar cupom" para salvar o cupom que você escreveu.';
        const ruim = d.cupons.find(c => servicosDoCupom(c).length && !servicosDoCupom(c).some(id => d.servicos.some(x => x.id_servico === id)));
        if (ruim) return 'O cupom ' + ruim.codigo + ' valia para um serviço que foi apagado. Edite ou remova.';
        return d.cupons.length ? '' : 'Crie pelo menos um cupom, ou volte e responda Não.';
      },
      prox: () => 'aniv'
    },
    aniv: {
      g: 'cupons', titulo: 'Quer dar um cupom de presente no aniversário da cliente?',
      dica: 'No mês do aniversário, o botão "Parabéns" manda a mensagem com o cupom PARABENS. Ele só vale no mês do aniversário dela.',
      html: d => simNao(d.aniv), tocar: (d, v) => { d.aniv = v === 'sim'; return 'avancar'; },
      prox: d => d.aniv ? 'anivPct' : depoisDe('cupons')
    },
    anivPct: {
      g: 'cupons', titulo: 'De quanto é o desconto de aniversário?',
      html: d => '<div class="opts g4">' + PCT_PRONTOS.map(p => opt(p, p + '%', d.anivPct === p)).join('') + '</div>' + campoPct(d.anivPct),
      tocar: (d, v, el) => { d.anivPct = +v; el.querySelector('[data-k=pct]').value = ''; return 'avancar'; },
      ler: (d, el) => { d.anivPct = lerPct(el, d.anivPct); },
      extra: (d, el) => ligarPct(el),
      erro: d => pctOk(d.anivPct) ? '' : 'O desconto precisa ser um número inteiro de 1 a 100.',
      prox: () => depoisDe('cupons')
    },
    sinal: {
      g: 'sinal', titulo: () => mpLiberado() ? 'Quer cobrar um sinal para garantir o horário?' : 'Quer cobrar um sinal no Pix para garantir o horário?',
      dica: () => mpLiberado() ? 'Pode ser no Pix (a cliente anexa o comprovante) ou pelo Mercado Pago (confirma sozinho). O valor é descontado no dia.'
        : 'A cliente vê a sua chave Pix, paga e anexa o comprovante na hora de agendar. O valor é descontado no dia.' +
          (mpDisponivel() ? ' (O sinal pelo Mercado Pago, que confirma sozinho, é do plano Ultimate.)' : ''),
      html: d => simNao(d.sinal), tocar: (d, v) => { d.sinal = v === 'sim'; return 'avancar'; },
      prox: d => d.sinal ? (mpLiberado() ? 'sinalModo' : 'sinalValor') : depoisDe('sinal')
    },
    sinalModo: {
      g: 'sinal', titulo: 'Como a cliente paga o sinal?',
      dica: 'Você pode trocar quando quiser.',
      html: d => '<div class="opts">' + opt('mp', 'Mercado Pago', d.sinalModo === 'mp', 'A cliente paga no Pix sem sair do seu site. Confirma sozinho e o dinheiro cai na sua conta do Mercado Pago (tem taxa do Mercado Pago).') +
        opt('pix', 'Pix com comprovante', d.sinalModo === 'pix', 'Na sua chave Pix, sem taxa. A cliente anexa o print do comprovante.') + '</div>' +
        (mpConectado() ? '<p class="hint" style="margin-top:12px">Mercado Pago conectado: ' + esc(ME.mercado_pago.conta) + ' · <button type="button" class="lnk" id="mpSair" style="min-height:auto;padding:0">desconectar</button></p>' : ''),
      tocar: (d, v) => { d.sinalModo = v; return 'avancar'; },
      extra: () => { const b = $('mpSair'); if (b) b.onclick = desconectarMp; },
      prox: () => 'sinalValor'
    },
    sinalValor: {
      g: 'sinal', titulo: 'Qual o valor do sinal?', dica: 'O mesmo valor para todos os serviços. Se o serviço custar menos, o sinal fica igual ao preço.',
      html: d => '<div class="opts g4">' + [20, 30, 50].map(v => opt(v, 'R$ ' + v, num(d.sinalValor) === v)).join('') + '</div>' +
        '<div class="f" style="margin-top:12px"><label>Outro valor (R$)<input class="inp" type="text" inputmode="decimal" data-k="outro" placeholder="Ex.: 40" value="' + ([20, 30, 50].indexOf(num(d.sinalValor)) < 0 && d.sinalValor ? esc(String(d.sinalValor).replace('.', ',')) : '') + '"></label></div>',
      tocar: (d, v, el) => { d.sinalValor = +v; el.querySelector('[data-k=outro]').value = ''; return 'avancar'; },   // v4.6: limpa o campo, senão o número antigo voltava
      ler: (d, el) => { const o = num(el.querySelector('[data-k=outro]').value); if (o) d.sinalValor = o; },
      erro: d => num(d.sinalValor) > 0 ? '' : 'Escolha ou digite o valor do sinal.',
      prox: d => d.sinalModo === 'mp' && mpLiberado() ? (mpConectado() ? 'sinalCancela' : 'sinalMp') : 'sinalPix'
    },
    sinalMp: {
      g: 'sinal', titulo: 'Conecte sua conta do Mercado Pago',
      dica: 'Você autoriza uma vez só. O dinheiro do sinal cai direto na SUA conta, e o horário é confirmado sozinho quando a cliente paga.',
      html: () => '<ol class="inst"><li>Toque em "Conectar Mercado Pago". Abre a página do Mercado Pago.</li><li>Entre na sua conta e toque em "Autorizar" (ou "Permitir").</li><li>Volte para cá e toque em "Já conectei".</li></ol>' +
        '<a class="go" id="mpLink" target="_blank" rel="noopener" aria-disabled="true" style="margin-top:14px;opacity:.5;pointer-events:none">Preparando...</a>' +
        '<button type="button" class="btn" id="mpJa" style="width:100%;margin-top:10px">Já conectei</button>',
      semBotao: true,
      extra: () => {
        api('mpLinkConectar').then(r => { const a = $('mpLink'); if (!a) return; a.href = r.url; a.textContent = 'Conectar Mercado Pago'; a.style.opacity = ''; a.style.pointerEvents = ''; a.removeAttribute('aria-disabled'); })
          .catch(e => mostrarErro(e.message));
        const conferir = async () => {
          const b = $('mpJa'); if (!b) return; b.disabled = true; b.textContent = 'Conferindo...';
          const ok = await conferirMp();
          if (W.q !== 'sinalMp') return;
          if (ok) { toast('Mercado Pago conectado ✓'); irPara('sinalCancela'); return; }
          b.disabled = false; b.textContent = 'Já conectei';
          mostrarErro('Ainda não encontrei a conexão. Toque em "Conectar Mercado Pago", autorize e volte aqui.');
        };
        $('mpJa').onclick = conferir;
        // Voltou do Safari para o app: confere sozinho
        const aoVoltar = () => { if (document.hidden || W.q !== 'sinalMp') return; document.removeEventListener('visibilitychange', aoVoltar); conferir(); };
        document.addEventListener('visibilitychange', aoVoltar);
      },
      prox: () => 'sinalCancela'
    },
    sinalPix: {
      g: 'sinal', titulo: 'Qual a sua chave Pix?', dica: 'A cliente copia essa chave para pagar. Confira com cuidado.',
      html: d => '<div class="f"><label>Chave Pix<input class="inp" type="text" data-k="pix" maxlength="120" autocapitalize="none" placeholder="CPF, celular, e-mail ou chave aleatória" value="' + esc(d.sinalPix) + '"></label>' +
        '<label>Nome de quem recebe<input class="inp" type="text" data-k="tit" maxlength="80" placeholder="Como aparece no Pix" value="' + esc(d.sinalTitular) + '"></label></div>',
      ler: (d, el) => { d.sinalPix = el.querySelector('[data-k=pix]').value.trim(); d.sinalTitular = el.querySelector('[data-k=tit]').value.trim(); },
      erro: d => d.sinalPix.length >= 5 ? '' : 'Digite a chave Pix.',
      prox: () => 'sinalCancela'
    },
    // v4.6: o que acontece com o sinal
    sinalCancela: {
      g: 'sinal', titulo: 'Se a cliente cancelar, ela perde o sinal?',
      dica: 'A cliente lê a sua regra antes de pagar o sinal, no ticket e na hora de cancelar.',
      html: d => '<div class="opts">' + opt('sim', 'Sim, ela perde o sinal', d.sinalCancela === 'sim', 'Aparece para ela: "O sinal pago não será ressarcido em caso de cancelamento".') +
        opt('nao', 'Não, eu devolvo', d.sinalCancela === 'nao', 'O painel te avisa quando ela cancelar, e você devolve o valor pelo Pix.') + '</div>',
      tocar: (d, v) => { d.sinalCancela = v; return 'avancar'; },
      erro: d => d.sinalCancela ? '' : 'Escolha uma das opções.',
      prox: () => 'sinalFalta'
    },
    sinalFalta: {
      g: 'sinal', titulo: 'E se ela faltar sem avisar, perde o sinal?',
      dica: 'Vale quando você marca que a cliente faltou.',
      html: d => '<div class="opts">' + opt('sim', 'Sim, ela perde o sinal', d.sinalFalta === 'sim', 'o mais comum') + opt('nao', 'Não, eu devolvo', d.sinalFalta === 'nao', 'O painel te lembra de devolver o valor pelo Pix.') + '</div>',
      tocar: (d, v) => { d.sinalFalta = v; return 'avancar'; },
      erro: d => d.sinalFalta ? '' : 'Escolha uma das opções.',
      prox: d => d.cancel ? 'sinalRem' : depoisDe('sinal')
    },
    sinalRem: {
      g: 'sinal', titulo: 'Quantas vezes ela pode remarcar sem perder o sinal?',
      dica: 'Passou do número, o sinal não desconta mais do valor do atendimento. Ela é avisada antes de remarcar. Quando você remarca, não conta.',
      html: d => opcoesVezes(d.sinalRem, n => 'na ' + (n + 1) + 'ª ela perde', 'Digite 0 se ela já perde na primeira vez que remarcar.') +
        (d.remMax === '' ? '' : '<p class="hint" style="margin:12px 0 0">Hoje ela pode remarcar até ' + nVezes(d.remMax) + ' no total (Regras da agenda). ' + 'Para este limite do sinal valer, ele precisa ser menor do que ' + d.remMax + '.</p>'),
      tocar: (d, v, el) => { d.sinalRem = v === 'sem' ? '' : +v; el.querySelector('[data-k=vezes]').value = ''; return 'avancar'; },
      ler: (d, el) => { d.sinalRem = lerVezes(d.sinalRem, el, 0); },
      erro: d => d.sinalRem === null ? 'Digite um número de 0 a 20, ou escolha uma das opções.' : '',
      prox: () => depoisDe('sinal')
    },
    avaliacao: {
      g: 'avaliacao', titulo: 'Quer pedir uma avaliação depois de cada atendimento?',
      dica: 'Ao finalizar, o seu WhatsApp abre com a mensagem e o link prontos. A cliente dá notas de 1 a 5 em poucos toques.',
      html: d => simNao(d.avaliacao), tocar: (d, v) => { d.avaliacao = v === 'sim'; return 'avancar'; },
      prox: d => d.avaliacao ? 'perguntas' : depoisDe('avaliacao')
    },
    perguntas: {
      g: 'avaliacao', titulo: 'O que a cliente vai avaliar?', dica: 'Marque de 1 a 6 perguntas. Cada uma vale uma nota de 1 a 5.',
      html: d => '<div class="opts">' + Object.keys(PERGUNTAS).map(k => opt(k, '<span style="font-size:15px">' + esc(PERGUNTAS[k]) + '</span>', d.perguntas.indexOf(k) >= 0)).join('') + '</div>',
      tocar: (d, v) => { const i = d.perguntas.indexOf(v); if (i >= 0) d.perguntas.splice(i, 1); else if (d.perguntas.length < 6) d.perguntas.push(v); return 'redesenhar'; },
      erro: d => d.perguntas.length ? '' : 'Marque pelo menos uma pergunta.',
      prox: () => depoisDe('avaliacao')
    },
    // Ficha de anamnese (fora do "Refazer todas as perguntas": abre por Ajustes > Ficha de anamnese)
    anaLigar: {
      g: 'anamnese', titulo: 'Quer que as clientes preencham a ficha de anamnese pelo celular?',
      dica: () => 'O link vai junto no lembrete da véspera, conforme o serviço agendado. A cliente responde uma vez para cada tipo de serviço (' + nomesFichas().replace(' e ', ' ou ') + '). Nos próximos horários, o lembrete diz que você já tem a ficha e manda o link para ela conferir ou mudar.',
      html: d => simNao(d.anaLigada), tocar: (d, v) => { d.anaLigada = v === 'sim'; return 'avancar'; },
      prox: d => d.anaLigada ? proxAna(d, '') : 'resumo'
    },
    ana_cilios: perguntasAna('cilios'),
    ana_sobrancelha: perguntasAna('sobrancelha'),
    ana_depilacao: perguntasAna('depilacao'),
    ana_estetica: perguntasAna('estetica'),
    cor: {
      g: 'visual', titulo: 'Qual cor combina com o seu studio?', dica: 'É a cor dos botões da sua página de agendamento.',
      html: d => '<div class="cores">' + Object.keys(CORES).map(k => '<button type="button" class="cor' + (d.cor === k ? ' on' : '') + '" data-v="' + k + '" aria-label="' + CORES[k][2] + '" style="background:' + CORES[k][0] + '"></button>').join('') + '</div><p class="hint" style="text-align:center;margin-top:12px">' + (CORES[d.cor] || CORES.grafite)[2] + '</p>',
      tocar: (d, v) => { d.cor = v; return 'redesenhar'; },
      prox: () => depoisDe('visual')
    },
    modelo: {
      g: 'visual', titulo: 'Qual modelo de site combina com você?', dica: 'Toque para escolher. Em "Ver como fica" você vê o modelo com os seus dados. Dá para trocar quando quiser.',
      html: d => '<div class="opts">' + Object.keys(NOMES_MODELOS).map(m => opt(m, NOMES_MODELOS[m], d.modelo === m, DESC_MODELOS[m])).join('') + '</div>' +
        (d.modelo ? '<a class="btn" style="margin-top:12px" href="' + esc(linkPrevia(d.modelo)) + '" target="_blank" rel="noopener">Ver como fica o ' + NOMES_MODELOS[d.modelo] + ' ↗</a>' : ''),
      tocar: (d, v) => { d.modelo = v; if (!(PALETAS_SITE[v] || []).some(p => p[0] === d.corSite)) d.corSite = PALETAS_SITE[v][0][0]; return 'redesenhar'; },
      erro: d => d.modelo ? '' : 'Escolha um dos modelos.',
      prox: () => 'corSite'
    },
    corSite: {
      g: 'visual', titulo: 'E a cor do site?', dica: () => 'Cores do modelo ' + NOMES_MODELOS[W.d.modelo] + '.',
      html: d => '<div class="cores">' + (PALETAS_SITE[d.modelo] || []).map(p => '<button type="button" class="cor' + (d.corSite === p[0] ? ' on' : '') + '" data-v="' + p[0] + '" aria-label="' + esc(p[1]) + '" style="background:' + fundoCor(p) + '"></button>').join('') + '</div>' +
        '<p class="hint" style="text-align:center;margin-top:12px">' + esc(((PALETAS_SITE[d.modelo] || []).find(p => p[0] === d.corSite) || ['', ''])[1]) + '</p>',
      tocar: (d, v) => { d.corSite = v; return 'redesenhar'; },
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

  // Desconto do cupom: os prontos ou um personalizado, de 1% a 100%
  const PCT_PRONTOS = [5, 10, 15, 20];
  const pctOk = v => v === Math.floor(v) && v >= 1 && v <= 100;
  const campoPct = v => '<div class="f" style="margin-top:10px"><label>Personalizado (de 1% a 100%)<input class="inp" type="text" inputmode="numeric" maxlength="4" data-k="pct" placeholder="Ex.: 35" value="' + (v && PCT_PRONTOS.indexOf(v) < 0 ? esc(String(v).replace('.', ',')) : '') + '"></label></div>';
  /** O que está escrito no personalizado (vazio = fica o botão escolhido; apagou o que tinha = 0, para ela escolher de novo). */
  function lerPct(el, atual) {
    const t = el.querySelector('[data-k=pct]').value.trim();
    return t ? num(t.replace('%', '')) : PCT_PRONTOS.indexOf(atual) >= 0 ? atual : 0;
  }
  /** Começou a digitar: os botões prontos apagam. */
  function ligarPct(el) {
    const c = el.querySelector('[data-k=pct]');
    c.addEventListener('input', () => { if (c.value.trim()) el.querySelectorAll('.opts.g4 .opt').forEach(b => b.classList.remove('on')); });
  }

  function novoServico(i) {
    W.svIdx = i;
    W.sv = i >= 0 ? Object.assign({}, W.d.servicos[i]) : { nome: '', categoria: '', duracao_min: '', preco: '', foto_url: '', publico: '' };
  }

  /** Botões de foto dos serviços (lista e conferência). antes: guarda o que ela já digitou. */
  function ligarFotosServico(el, lista, aviso, antes) {
    const arq = el.querySelector('[data-arq]');
    el.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { arq.dataset.i = b.dataset.ft; arq.value = ''; arq.click(); });
    arq.onchange = async () => {
      const f = arq.files && arq.files[0], s = lista[+arq.dataset.i];
      if (!f || !s) return;
      if (antes) antes();
      carregando(true, 'Enviando a foto de ' + s.nome + '...');
      try {
        const r = await api('enviarFoto', { tipo: 'servico', base64: await reduzirFoto(f, 1200) });
        s.foto_url = r.url;
        carregando(false);
        toast(aviso, 4500);
        const y = window.scrollY; desenhar(); window.scrollTo(0, y);
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') { mostrarErro(e.message); toast(e.message, 4500); } }
    };
  }

  // ---------- Vários serviços pela foto da tabela ----------
  function abrirServicosIA() {
    W.ia = { texto: '', itens: [], base: W.d.servicos.map(s => Object.assign({}, s)) };
    irPara('svIa');
  }
  /** Transforma a resposta da IA na lista para conferir. Devolve a mensagem de erro, ou ''. */
  function usarRespostaIA(texto) {
    const d = W.d, r = LumiServicosIA.ler(texto, catalogoDe());
    if (r.erro) return r.erro;
    W.ia.itens = r.itens.map(s => {
      s.publico = !doisPublicos(d) ? publicoSugerido(d, '') : s.publico || publicoSugerido(d, s.para);
      const ja = W.ia.base.find(x => mesmoServico(d, x, s));
      if (ja && s.tempoSugerido && num(ja.duracao_min)) Object.assign(s, { duracao_min: String(ja.duracao_min), tempoSugerido: false });
      return Object.assign(s, { usar: true, foto_url: ja ? ja.foto_url || '' : '' });
    });
    return '';
  }
  /** Serviços que ela já tinha + os marcados. Mesmo nome: atualiza em vez de duplicar. */
  function juntarServicosIA() {
    const r = W.ia.base.map(s => Object.assign({}, s));
    W.ia.itens.filter(s => s.usar).forEach(s => {
      const novo = { nome: s.nome, preco: String(num(s.preco)), duracao_min: String(s.duracao_min), foto_url: s.foto_url || '', publico: publicoDe(s) };
      const i = r.findIndex(x => mesmoServico(W.d, x, s));
      if (i >= 0) r[i] = Object.assign(r[i], novo, { ativo: 'sim' });
      else r.push(Object.assign(novo, { categoria: s.categoria }));
    });
    return r;
  }

  // Na primeira configuração, ela sai do app para usar a IA. Se o celular fechar o
  // painel nesse meio tempo, as respostas dela voltam (guardadas por 3 horas no aparelho).
  const RASCUNHO = 'lumi_rascunho_agenda';
  function guardarRascunho() {
    if (!W.primeiro) return;
    try { localStorage.setItem(RASCUNHO, JSON.stringify({ tk: TOKEN.slice(-16), em: Date.now(), d: W.d, hist: W.hist, ia: W.ia })); } catch (e) { /* tudo bem */ }
  }
  function apagarRascunho() { try { localStorage.removeItem(RASCUNHO); } catch (e) { /* tudo bem */ } }
  function voltarRascunho() {
    let r = null;
    try { r = JSON.parse(localStorage.getItem(RASCUNHO) || 'null'); } catch (e) { /* tudo bem */ }
    apagarRascunho();
    if (!r || r.tk !== TOKEN.slice(-16) || Date.now() - r.em > 3 * 3600e3 || !r.d || !r.ia) return false;
    W.d = Object.assign({}, W.d, r.d); W.hist = r.hist || []; W.ia = r.ia;   // v4.6: rascunho de uma versão antiga não tem as perguntas novas
    return true;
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
    if (t || g === 'nicho') L.push(['Tipo do studio', esc(NX.de(d.nicho).nome)]);
    if (t || g === 'servicos') d.servicos.forEach(s => L.push([esc(nomeComPublico(d, s)), dur(num(s.duracao_min)) + ' · ' + brl(s.preco)]));
    if (t || g === 'agenda') {
      L.push(['Cancelar ou remarcar', d.cancel ? 'Até ' + d.prazo + ' h antes' : 'Só falando com você']);
      if (d.cancel) L.push(['Remarcar pelo link', d.remMax === '' ? 'Sem limite' : 'Até ' + nVezes(d.remMax)]);
      L.push(['Agenda aberta para', NOMES_JANELA[d.janela]]);
      L.push(['Horários ocupados', d.ocupados ? 'Aparecem riscados' : 'Ficam escondidos']);
      if (W.grupo === 'agenda' && pode('bloquear_cliente')) L.push(['Bloquear no link', d.faltas ? 'Com ' + nFaltas(d.faltas) : 'Nunca por faltas']);
    }
    if (t || g === 'sinal') L.push(['Sinal', d.sinal ? brl(d.sinalValor) + ' · ' + (d.sinalModo === 'mp' && mpConectado() ? 'Mercado Pago' : 'Pix ' + esc(d.sinalPix)) : 'Sem sinal']);
    if ((t || g === 'sinal') && d.sinal && d.sinalCancela) {
      L.push(['Se ela cancelar', d.sinalCancela === 'sim' ? 'Perde o sinal' : 'Você devolve o sinal']);
      L.push(['Se ela faltar', d.sinalFalta === 'sim' ? 'Perde o sinal' : 'Você devolve o sinal']);
      if (d.cancel) L.push(['Remarcar sem perder', d.sinalRem === '' ? 'Sem limite' : d.sinalRem ? 'Até ' + nVezes(d.sinalRem) : 'Perde na primeira vez']);
    }
    if (t || g === 'cupons') {
      L.push(['Cupom', d.cupomLigado ? d.cupons.map(c => esc(c.codigo) + ' (' + num(c.desconto_pct) + '%)').join(', ') : 'Desligado']);
      L.push(['Aniversário', d.aniv ? 'Cupom PARABENS de ' + d.anivPct + '%' : 'Sem cupom']);
    }
    if (t || g === 'avaliacao') L.push(['Avaliação', d.avaliacao ? d.perguntas.length + ' pergunta(s)' : 'Desligada']);
    if (g === 'anamnese') {
      L.push(['Ficha online', d.anaLigada ? 'Ligada · vai no lembrete da véspera' : 'Desligada']);
      if (d.anaLigada) d.anaTipos.forEach(tp => L.push(['Ficha de ' + NOME_TIPO[tp].toLowerCase(), d.anaPerg[tp].length + ' pergunta(s)']));
    }
    if (t || g === 'studio') { L.push(['Studio', esc(d.nomeStudio)]); L.push(['Seu nome', esc(d.nomePessoa)]); }
    if ((t || g === 'visual') && !temSite()) L.push(['Cor', (CORES[d.cor] || CORES.grafite)[2]]);
    if ((t || g === 'visual') && temSite()) {
      L.push(['Modelo do site', NOMES_MODELOS[d.modelo] || 'Não escolhido']);
      L.push(['Cor do site', esc(((PALETAS_SITE[d.modelo] || []).find(p => p[0] === d.corSite) || ['', '–'])[1])]);
    }
    if (t || g === 'contato') {
      L.push(['WhatsApp', fone(d.whats)]);
      L.push(['Endereço', esc([d.endereco, d.cidade].filter(Boolean).join(', ')) || 'Não informado']);
      L.push(['Cuidados', d.regras ? d.regras.split('\n').length + ' regra(s)' : 'Nenhuma']);
    }
    return L;
  }

  function abrirAssistente(grupo, primeiro, fila) {
    W.fila = fila || [];   // v4.6: as perguntas da novidade
    W.grupo = grupo; W.primeiro = !!primeiro; W.hist = []; W.d = montarRascunho(); W.cupPct = 10; W.cupCod = ''; W.cupSv = []; W.cupEd = -1;
    novoServico(-1);
    mostrar('vAssist');
    if (primeiro && voltarRascunho()) { irPara('svIa', true); return; }
    irPara(primeiro ? 'intro' : grupo === 'novo' ? W.fila[0] : inicioDo(grupo === 'tudo' ? 'nicho' : grupo), true);
  }

  /** v4.6: pop-up de novidade: só as perguntas que não existiam quando ela configurou. */
  function responderNovidade(fila) {
    abrirAssistente('novo', false, fila);
  }

  function irPara(id, semHistorico) {
    if (W.grupo !== 'tudo' && W.grupo !== 'novo' && Q[id] && Q[id].g !== W.grupo && Q[id].g !== 'resumo') id = 'resumo';
    if (!semHistorico && W.q) W.hist.push(W.q);
    W.q = id;
    W.desde = Date.now();
    desenhar();
    window.scrollTo(0, 0);
  }

  // v4.7: dois toques rápidos no mesmo lugar pulavam a pergunta seguinte (ou respondiam ela sem querer). O segundo toque não conta.
  const toqueDuplo = () => Date.now() - (W.desde || 0) < 300;

  function mostrarErro(m) { const e = $('wErro'); if (e) e.textContent = m || ''; }

  function desenhar() {
    const q = Q[W.q], d = W.d;
    const tit = typeof q.titulo === 'function' ? q.titulo() : q.titulo;
    const gi = W.grupo === 'tudo' ? GRUPOS.indexOf(q.g) : (q.g === 'resumo' ? 1 : 0);
    const total = W.grupo === 'tudo' ? GRUPOS.length + 1 : 2;
    $('wBar').style.width = (W.grupo === 'novo' ? Math.round((W.fila.indexOf(W.q) + 0.5) / W.fila.length * 100) : q.g === 'intro' ? 4 : q.g === 'resumo' ? 96 : Math.round((gi + 0.5) / total * 100)) + '%';
    const podeVoltar = W.hist.length > 0 || W.grupo !== 'tudo' || !W.primeiro;
    $('wCaixa').innerHTML = '<div class="wq"><h2>' + esc(tit) + '</h2>' + (q.dica ? '<p class="hint">' + esc(typeof q.dica === 'function' ? q.dica() : q.dica) + '</p>' : '<div style="height:16px"></div>') +
      '<div id="wCorpo">' + q.html(d) + '</div><p class="err" id="wErro" role="alert" style="margin-top:12px"></p>' +
      '<div class="wnav">' + (podeVoltar ? '<button type="button" class="btn" id="wVoltar">' + (W.hist.length ? 'Voltar' : 'Sair') + '</button>' : '') +
      (q.semBotao ? '' : '<button type="button" class="go" id="wSeguir">' + (q.botao || 'Continuar') + '</button>') + '</div></div>';
    const corpo = $('wCorpo');
    corpo.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
      if (toqueDuplo()) return;
      if (q.ler) q.ler(d, corpo);
      const r = q.tocar(d, b.dataset.v, corpo);
      if (r === 'redesenhar') { desenhar(); return; }
      if (r && r.indexOf('ir:') === 0) { irPara(r.slice(3)); return; }
      if (r && r.indexOf('erro:') === 0) { mostrarErro(r.slice(5)); return; }
      if (r === 'avancar') { corpo.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o === b)); clearTimeout(W.espera); W.espera = setTimeout(() => { if (corpo.isConnected) seguir(); }, 160); }
    }));
    if (q.extra) q.extra(d, corpo);
    if ($('wSeguir')) $('wSeguir').addEventListener('click', () => { if (!toqueDuplo()) seguir(); });
    if ($('wVoltar')) $('wVoltar').addEventListener('click', () => { if (!toqueDuplo()) voltar(); });
    const primeiroCampo = corpo.querySelector('input[type=text]:not([data-k=cod]):not([data-k=pct]),input[type=tel]');
    if (primeiroCampo && !primeiroCampo.value && innerWidth > 700) primeiroCampo.focus();
    corpo.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter' && !q.semEnter && !/cod/.test(i.dataset.k || '')) { e.preventDefault(); seguir(); } }));
  }

  function seguir() {
    const q = Q[W.q], d = W.d;
    if (q.ler) q.ler(d, $('wCorpo'));
    const e = q.erro ? q.erro(d) : '';
    if (e) { mostrarErro(e); return; }
    if (q.antes) q.antes(d);
    const p = W.grupo === 'novo' ? W.fila[W.fila.indexOf(W.q) + 1] || 'salvar' : q.prox(d);
    if (p === 'salvar') { salvarAssistente(); return; }
    if (q.limparHistorico) { while (W.hist.length && /^(sv|catalogo|precos)/.test(W.hist[W.hist.length - 1])) W.hist.pop(); irPara(p, true); return; }
    irPara(p);
  }

  function voltar() {
    if (!W.hist.length) { abrirApp(); return; }
    W.q = W.hist.pop();
    W.desde = Date.now();
    desenhar();
  }

  async function salvarAssistente() {
    if (W.salvando) return;
    W.salvando = true;
    try { await gravarAssistente(); } finally { W.salvando = false; }
  }
  async function gravarAssistente() {
    const d = W.d, g = W.grupo, t = g === 'tudo';
    const cfg = {}, nichoAntes = NICHO();
    carregando(true, 'Salvando...');
    try {
      const tudo = {};
      // Primeiro o tipo do studio: o servidor usa ele para os cuidados e para a ficha de cada serviço
      if (t || g === 'nicho') tudo.nicho = d.nicho;
      if (t || g === 'horarios') {
        tudo.horarios = montarHorarios(d);
        cfg.intervalo_min = d.intervalo;
      }
      if (t || g === 'servicos') { const m = soMudados('servicos', d.servicos, d.antes.servicos, 'id_servico'); tudo.servicos = m.servicos; tudo.vistos_servicos = m.vistos; }
      if (t || g === 'agenda') Object.assign(cfg, { cancelamento_ligado: d.cancel ? 'sim' : 'nao', prazo_cancelar_horas: d.prazo, janela_dias: d.janela, mostrar_ocupados: d.ocupados ? 'sim' : 'nao' });
      if (g === 'agenda' && pode('bloquear_cliente')) cfg.faltas_bloqueio = d.faltas;   // v4.2
      const nova = q => g === 'novo' && W.fila.indexOf(q) >= 0;   // v4.6: veio do pop-up de novidade
      if (((t || g === 'agenda') && d.cancel) || nova('remarcar')) Object.assign(cfg, { remarcacoes_max: d.remMax, novidades: 'limite46' });
      if (nova('sinalCancela')) Object.assign(cfg, { sinal_perde_cancelar: d.sinalCancela, sinal_perde_falta: d.sinalFalta, sinal_remarcacoes: d.sinalRem });
      if (t || g === 'cupons') {
        cfg.cupom_ligado = d.cupomLigado ? 'sim' : 'nao';
        if (d.cupomLigado) { const m = soMudados('cupons', d.cupons, d.antes.cupons, 'codigo'); tudo.cupons = m.cupons; tudo.vistos_cupons = m.vistos; }
      }
      if (t || g === 'contato') cfg.regras = d.regras;
      if (t || g === 'sinal') {
        const modo = d.sinalModo === 'mp' && mpConectado() && mpLiberado() ? 'mp' : 'pix';
        Object.assign(cfg, !d.sinal ? { sinal_ligado: 'nao' } : modo === 'mp' ? { sinal_ligado: 'sim', sinal_valor: num(d.sinalValor), sinal_modo: 'mp' }
          : { sinal_ligado: 'sim', sinal_valor: num(d.sinalValor), sinal_modo: 'pix', sinal_pix: d.sinalPix, sinal_titular: d.sinalTitular });
        if (d.sinal) Object.assign(cfg, { sinal_perde_cancelar: d.sinalCancela, sinal_perde_falta: d.sinalFalta, sinal_remarcacoes: d.sinalRem });   // v4.6
      }
      if (t || g === 'cupons') Object.assign(cfg, { aniversario_ligado: d.aniv ? 'sim' : 'nao', aniversario_pct: d.anivPct });
      if (t || g === 'avaliacao') Object.assign(cfg, d.avaliacao ? { avaliacao_ligada: 'sim', avaliacao_perguntas: d.perguntas.join(',') } : { avaliacao_ligada: 'nao' });
      if (g === 'anamnese') {
        // Lista com todas as perguntas é guardada vazia (= todas), assim perguntas novas entram sozinhas
        const perg = {};
        Object.keys(d.anaPerg).forEach(tp => { perg[tp] = d.anaPerg[tp].length >= FX.perguntasDaCliente(tp).length ? [] : d.anaPerg[tp]; });
        Object.assign(cfg, { anamnese_ligada: d.anaLigada ? 'sim' : 'nao', anamnese_perguntas: JSON.stringify(perg) });
      }
      if (t) cfg.configurado = 'sim';
      if (Object.keys(cfg).length) tudo.config = cfg;
      const perfil = {};
      if (t || g === 'studio') Object.assign(perfil, { nome_studio: d.nomeStudio, nome_pessoa: d.nomePessoa });
      if ((t || g === 'visual') && !temSite()) perfil.cor = d.cor;
      if ((t || g === 'visual') && temSite() && d.modelo) Object.assign(perfil, { modelo: d.modelo, cor: d.corSite });
      if (t || g === 'contato') Object.assign(perfil, { whatsapp_studio: d.whats, endereco: d.endereco, cidade: d.cidade });
      if (Object.keys(perfil).length) tudo.perfil = perfil;
      await salvarTudo(tudo);   // um pedido só
      carregando(false);
      aplicarEstudio();
      apagarRascunho();
      if (g === 'nicho' && d.nicho !== nichoAntes && (ME.servicos || []).length) {
        toast('Tipo do studio salvo! Agora confira os seus serviços.', 5000);
        abrirAssistente('servicos', false);
        W.d.trocou = true; desenhar();   // oferece tirar os serviços do tipo antigo
      } else if (W.primeiro) telaPronta(); else if (g === 'novo') novidadeRespondida(d); else { toast('Alterações salvas!'); abrirApp(); }
    } catch (err) {
      carregando(false);
      if (err.tipo !== 'sessao') mostrarErro(err.message);
    }
  }

  /** v4.6: fim das perguntas da novidade, com o que ela escolheu. */
  function novidadeRespondida(d) {
    const tem = q => W.fila.indexOf(q) >= 0, L = [];
    if (tem('sinalCancela')) { L.push(['Se ela cancelar', d.sinalCancela === 'sim' ? 'Perde o sinal' : 'Você devolve']); L.push(['Se ela faltar', d.sinalFalta === 'sim' ? 'Perde o sinal' : 'Você devolve']); }
    if (tem('sinalRem')) L.push(['Remarcar sem perder o sinal', d.sinalRem === '' ? 'Sem limite' : d.sinalRem ? 'Até ' + nVezes(d.sinalRem) : 'Perde na primeira vez']);
    if (tem('remarcar')) L.push(['Remarcar pelo link', d.remMax === '' ? 'Sem limite' : 'Até ' + nVezes(d.remMax)]);
    $('wBar').style.width = '100%';
    $('wCaixa').innerHTML = '<div class="wq"><h2>Tudo certo! 🎉</h2><p class="hint">As suas clientes já veem estas regras. Para mudar, é só ir em Ajustes' + (tem('sinalCancela') ? ' > Sinal' : '') + (tem('remarcar') ? (tem('sinalCancela') ? ' ou' : ' >') + ' Regras da agenda' : '') + '.</p>' +
      '<div class="res">' + L.map(l => '<div><span>' + l[0] + '</span><b>' + l[1] + '</b></div>').join('') + '</div><button type="button" class="go" id="wVoltei" style="margin-top:16px">Voltar ao painel</button></div>';
    $('wVoltei').onclick = () => abrirApp();
  }

  function telaPronta() {
    $('wBar').style.width = '100%';
    $('wCaixa').innerHTML = '<div class="wq"><h2>Sua agenda está no ar! 🎉</h2><p class="hint">Mande este link para as suas clientes e coloque na bio do Instagram.</p>' + htmlLink() +
      '<button class="go" id="wPainel" style="margin-top:14px">Ir para o painel</button></div>';
    ligarLink($('wCaixa'));
    $('wPainel').onclick = () => { PU.visto = false; abrirApp(); };   // v3.5: depois das perguntas, abre sempre no Começar
  }

  // ---------------------------------------------------------------
  // 7. Link de agendamento (copiar, compartilhar, abrir)
  // ---------------------------------------------------------------
  function htmlLink() {
    return '<div class="linkbox"><code>' + esc(ME.link_agendamento) + '</code><div class="row">' +
      '<button class="btn" type="button" data-copiar>Copiar link</button><button class="btn" type="button" data-compartilhar>Compartilhar</button></div>' +
      '<a class="btn" href="' + esc(linkVer()) + '" target="_blank" rel="noopener">Abrir minha página</a></div>';
  }
  function ligarLink(el) {
    const link = ME.link_agendamento;
    el.querySelector('[data-copiar]').onclick = async () => {
      try { await navigator.clipboard.writeText(link); toast('Link copiado!'); marcarPU('divulgar'); }
      catch (e) { prompt('Copie o link:', link); }
    };
    el.querySelector('[data-compartilhar]').onclick = async () => {
      const txt = 'Agende seu horário no ' + ME.estabelecimento.nome_studio + ' por aqui:';
      if (navigator.share) { try { await navigator.share({ title: ME.estabelecimento.nome_studio, text: txt, url: link }); marcarPU('divulgar'); } catch (e) { /* cancelou */ } }
      else window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(txt + ' ' + link), '_blank');
    };
  }

  // ---------------------------------------------------------------
  // 8. Painel: abas Hoje, Semana e Ajustes
  // ---------------------------------------------------------------
  const P = { tab: 'hoje', dia: hoje(), semana: segundaDe(hoje()), pagamento: null };
  // App aberto de um dia para o outro: quem estava em "hoje" passa para o dia novo
  let DIA_ABERTO = hoje();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || hoje() === DIA_ABERTO) return;
    const ontem = DIA_ABERTO; DIA_ABERTO = hoje();
    if (P.dia !== ontem) return;
    P.dia = hoje();
    if (P.semana === segundaDe(ontem)) P.semana = segundaDe(hoje());
    if (ME && !$('vApp').hidden) { limparCache(); trocarAba(P.tab); }
  });

  /** velhos = abriu com os dados guardados no aparelho; os novos ainda estão chegando. */
  function abrirApp(velhos) {
    mostrar('vApp');
    P.pagamento = ME.pagamento;
    desenharAvisos();
    desenharAjustes();
    marcarAbas();
    atualizarAbaPU();
    // Enquanto o "Começar" não termina, o app abre nele (só na primeira vez de cada uso)
    if (!PU.visto) { PU.visto = true; if (!puTerminado()) P.tab = 'inicio'; }
    trocarAba(P.tab);
    renovarAvisos();
    if (MENS.voltou) conferirMensalidade(MENS.voltou);
    if (!velhos) mensalidadeAoAbrir();
    LumiMidias.aoAbrir();   // v4 mídias: aviso dos 10 atendimentos e tarefas por trás
  }
  /** Veio pelo botão do e-mail: abre a mensalidade. E confere se a cobrança automática do dia já entrou. */
  function mensalidadeAoAbrir() {
    LumiVideo.aoAbrir();   // v4.6: aviso da videochamada marcada (espera as outras janelas fecharem)
    setTimeout(LumiNovidades.aoAbrir, 700);   // v4.6: pop-up com as perguntas novas, para quem já tinha configurado
    if (MENS.abrir) { MENS.abrir = false; if (podePagarOnline() || autoDona().ligada) abrirConfirmarPagamento(); }
    conferirAuto();
  }

  function trocarAba(t) {
    P.tab = t;
    if (t !== 'hoje') fecharJanela();
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    ['inicio', 'hoje', 'semana', 'clientes', 'financas', 'marketing', 'ajustes'].forEach(x => $('t' + x[0].toUpperCase() + x.slice(1)).classList.toggle('on', x === t));
    if (t === 'inicio') desenharPrimeiro();
    if (t === 'hoje') desenharHoje();
    if (t === 'semana') desenharSemana();
    if (t === 'clientes') desenharClientes();
    if (t === 'financas') desenharFinancas();
    if (t === 'marketing') desenharMarketing();
    if (t === 'ajustes') desenharAjustes();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => trocarAba(b.dataset.t)));
  $('sAtualizar').addEventListener('click', () => $('btAtualizar').click());
  $('btAtualizar').addEventListener('click', async () => {
    limparCache();
    try { await buscarTudo(); aplicarEstudio(); } catch (e) { if (e.tipo === 'sessao') return; }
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
    if (p.aviso) h += '<div class="aviso' + (p.situacao === 'bloqueado' || p.situacao === 'atrasado' ? ' r' : '') + '"><div>' + esc(p.aviso) + (p.valor ? ' Valor: ' + brl(p.valor) + '.' : '') +
      (podePagarOnline() ? ' <button type="button" class="lnk" id="avPagar" style="min-height:auto;padding:0;color:inherit;font-weight:700">' + (autoDona().ligada ? 'Resolver agora' : 'Pagar agora') + '</button>' : '') + '</div></div>';
    else if (planoME().em_teste && p.proximo_vencimento > e.fim_teste) h += '';   // já pagou: não fala mais em teste
    else if (planoME().em_teste) h += '<div class="aviso g">Teste grátis do plano Ultimate até ' + fmtDMA(e.fim_teste) + '.' +
      (planoME().contratado && planoME().contratado !== 'completo' ? ' Depois, seu plano é o ' + nomePlano(planoME().contratado) + '.' : '') + '</div>';
    else if (e.status === 'teste' && e.fim_teste && !ME.plano) h += '<div class="aviso g">Teste grátis até ' + fmtDMA(e.fim_teste) + '.</div>';
    h += avisoUsoFree();
    if (precisaLiberar()) h += '<div class="aviso g">O mês está acabando: libere a agenda de ' + esc(nomeMes(proxMes(hoje()))) + ' para as clientes já marcarem. <button type="button" class="lnk" id="avLiberar" style="min-height:auto;padding:0;color:inherit;font-weight:600">Liberar agora</button></div>';
    if (temSite() && !temModelo()) h += '<div class="aviso g">Seu plano tem site próprio! Escolha o modelo do seu site. <button type="button" class="lnk" id="avModelo" style="min-height:auto;padding:0;color:inherit;font-weight:600">Escolher agora</button></div>';
    if (!pode('avaliacao')) { /* avaliações são do Completo */ }
    else if (ME.avaliacoes_baixas) h += '<div class="aviso r">' + ME.avaliacoes_baixas + ' avaliação(ões) com nota baixa. Vale chamar a cliente para entender o que houve. <button type="button" class="lnk" id="avAval" style="min-height:auto;padding:0;color:inherit;font-weight:600">Ver avaliações</button></div>';
    else if (ME.avaliacoes_novas) h += '<div class="aviso g">' + ME.avaliacoes_novas + ' avaliação(ões) nova(s) das suas clientes ⭐ <button type="button" class="lnk" id="avAval" style="min-height:auto;padding:0;color:inherit;font-weight:600">Ver agora</button></div>';
    h += avisoPremioIndicacao();
    const dv = ME.sinais_devolver || [];   // v4.6
    if (dv.length) h += '<div class="aviso r"><div>' + (dv.length === 1 ? 'Devolva o sinal de ' + brl(dv[0].valor) + ' para ' + esc(primeiroNome(dv[0].cliente_nome)) + ', que ' + (dv[0].status === 'faltou' ? 'faltou' : 'cancelou') + ' (horário de ' + fmtDM(dv[0].data) + ').' : 'Você tem ' + dv.length + ' sinais para devolver.') +
      ' <button type="button" class="lnk" id="avDevolver" style="min-height:auto;padding:0;color:inherit;font-weight:700">Ver</button></div></div>';
    $('avisos').innerHTML = h;
    if ($('avDevolver')) $('avDevolver').onclick = abrirSinaisDevolver;
    if ($('avPremioOk')) $('avPremioOk').onclick = premioVisto;
    if ($('avModelo')) $('avModelo').onclick = () => desenharMeuSite();
    if ($('avLiberar')) $('avLiberar').onclick = () => abrirLiberar();
    if ($('avAval')) $('avAval').onclick = () => abrirAvaliacoes();
    if ($('avPagar')) $('avPagar').onclick = () => abrirConfirmarPagamento();
  }

  function cartaoAg(a, mostrarDia) {
    const x = a.status === 'cancelado' || a.status === 'faltou';
    return '<button type="button" class="ag' + (x ? ' x' : '') + '" data-ag="' + esc(a.id_agendamento) + '">' +
      '<div class="h">' + esc(a.hora) + '<small>' + (mostrarDia ? fmtDM(a.data) : dur(num(a.duracao_min))) + '</small></div>' +
      '<b>' + esc(a.cliente_nome) + '</b>' +
      '<span>' + (num(a.cliente_faltas) ? '<span class="falta" title="Esta cliente já faltou ' + num(a.cliente_faltas) + ' vez(es)">faltou ' + num(a.cliente_faltas) + 'x</span>' : '') + esc(LumiOfertas.nomeServicos(a)) + (num(a.sinal_valor) ? a.sinal_situacao === 'perdido' ? ' · sinal perdido' : ' · sinal ' + brl(a.sinal_valor) : '') + '</span>' +
      '<em>' + brl(a.valor_final) + '<small><span class="st ' + esc(classeStatus(a)) + '">' + esc(rotuloStatus(a)) + '</span></small></em></button>';
  }

  function ligarCartoes(el, lista) {
    el.querySelectorAll('[data-ag]').forEach(b => b.addEventListener('click', () => {
      const a = lista.filter(x => x.id_agendamento === b.dataset.ag)[0];
      if (a) abrirAgendamento(a);
    }));
  }

  // ---------- Horários livres dentro da agenda: tocar para encaixar uma cliente ----------
  /** Minutos do dia agora, no horário de Brasília (igual à função hoje). */
  function agoraMin() {
    try { return paraMin(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())); }
    catch (e) { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  }
  /** Duração do serviço mais curto: espaço menor que isso não vira horário livre. */
  function menorServico() {
    const ds = (ME.servicos || []).filter(s => sim(s.ativo) && num(s.duracao_min) > 0).map(s => num(s.duracao_min));
    return ds.length ? Math.min.apply(null, ds) : 30;
  }
  /**
   * Espaços livres de um dia, em minutos: [{ dia, ini, fim }].
   * Respeita expediente, almoço, folgas, bloqueios, sinal em espera e o intervalo entre clientes.
   */
  function vagasDoDia(dia, doDia) {
    const h = hoje();
    if (dia < h) return [];
    const ex = (ME.horarios || []).filter(x => num(x.dia_semana) === diaSemana(dia))[0];
    if (!ex || !sim(ex.ativo) || !ex.inicio || !ex.fim) return [];
    const ini = paraMin(ex.inicio), fim = paraMin(ex.fim), gap = num((ME.config || {}).intervalo_min), menor = menorServico();
    const blocos = ex.almoco_inicio && ex.almoco_fim ? [[ini, paraMin(ex.almoco_inicio)], [paraMin(ex.almoco_fim), fim]] : [[ini, fim]];
    const oc = doDia.filter(a => a.status === 'confirmado' || a.status === 'aguardando_pagamento')
      .map(a => { const t = paraMin(a.hora); return [t - gap, t + num(a.duracao_min) + gap, 'cliente', t]; });
    (ME.bloqueios || []).filter(b => pegaDia(b, dia)).forEach(b => oc.push(b.inicio && b.fim ? [paraMin(b.inicio), paraMin(b.fim), 'bloqueio', paraMin(b.inicio)] : [0, 1440, 'bloqueio', 0]));
    oc.sort((a, b) => a[0] - b[0]);
    const agora = dia === h ? Math.ceil(agoraMin() / 15) * 15 : 0, r = [];
    // lim e limT: o que vem logo depois do espaço (cliente, bloqueio, almoço ou fim do dia) e a que horas
    blocos.forEach(([a, z]) => {
      let t = Math.max(a, agora);
      const por = (ate, lim, limT) => { if (ate - t >= menor) r.push({ dia: dia, ini: t, fim: ate, lim: lim, limT: limT }); };
      oc.forEach(([x, y, lim, limT]) => { if (y <= t || x >= z) return; por(x, lim, limT); t = Math.max(t, y); });
      por(z, z < fim ? 'almoco' : 'fim', z);
    });
    return r;
  }
  function cartaoVaga(v) {
    return '<button type="button" class="ag vaga" data-vaga="' + v.dia + '|' + v.ini + '|' + v.fim + '|' + v.lim + '|' + v.limT + '">' +
      '<div class="h">' + hm(v.ini) + '<small>' + dur(v.fim - v.ini) + '</small></div>' +
      '<b>Horário livre</b><span>Encaixe alguém até ' + hm(v.fim) + '</span>' +
      '<em><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></em></button>';
  }
  /** Clientes e horários livres do dia, juntos, na ordem do relógio. */
  function agendaComVagas(dia, doDia) {
    return doDia.map(a => [paraMin(a.hora), cartaoAg(a)]).concat(vagasDoDia(dia, doDia).map(v => [v.ini, cartaoVaga(v)]))
      .sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  }
  function ligarVagas(el) {
    el.querySelectorAll('[data-vaga]').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.vaga.split('|');
      abrirManual(v[0], { dia: v[0], ini: +v[1], fim: +v[2], lim: v[3], limT: +v[4] });
    }));
  }

  function erroComBotao(el, msg, fn) {
    el.innerHTML = '<div class="empty">' + esc(msg) + '<br><button class="lnk" type="button">Tentar de novo</button></div>';
    el.querySelector('button').onclick = fn;
  }

  const nClientes = n => n === 1 ? '1 cliente' : n + ' clientes';
  async function desenharHoje() {
    const dia = P.dia, seg = segundaDe(dia), h = hoje(), cx = document.querySelector('.inicio');
    const nomeDia = dia === h ? 'Hoje, ' + fmtDia(dia).split(', ').slice(1).join(', ') : fmtDia(dia);
    $('dTitulo').textContent = nomeDia;
    $('dHoje').hidden = dia === h;
    // Enquanto busca: na primeira vez avisa, depois só deixa o que já está na tela mais claro
    if (!$('stats').innerHTML) $('stats').innerHTML = '<div class="empty">Carregando...</div>';
    if ($('agDia').dataset.dia !== dia) { $('agDia').innerHTML = '<div class="empty">Carregando...</div>'; $('jAgendaS').textContent = nomeDia; }
    cx.classList.add('espera');
    $('linkBox').innerHTML = htmlLink().replace(/^<div class="linkbox">|<\/div>$/g, '') +
      '<button class="btn" type="button" id="btStory">' + icone('divulgar') + 'Criar arte para o story</button>';
    ligarLink($('linkBox'));
    $('btStory').onclick = () => abrirStory();
    travarItem($('btStory'), 'story');
    let semana, mes;
    try { [semana, mes] = await Promise.all([semanaDe(seg), mesDe(dia)]); }
    catch (e) {
      if (P.dia !== dia) return;
      cx.classList.remove('espera');
      if (e.tipo === 'sessao') return;
      ['quads', 'periodo', 'extras'].forEach(x => { $(x).hidden = true; });
      delete $('agDia').dataset.dia;
      erroComBotao($('stats'), e.message, desenharHoje); erroComBotao($('agDia'), e.message, desenharHoje);
      return;
    }
    if (P.dia !== dia || P.tab !== 'hoje') return; // a dona já mudou de dia
    const doDia = semana.filter(a => a.data === dia), nDia = doDia.filter(valido).length;
    $('stats').innerHTML = htmlResumoDia(dia, doDia);
    desenharQuadros(dia, doDia, nDia);
    $('periodo').innerHTML = '<div><span>Esta semana</span><b>' + brl(soma(semana)) + '</b><span>' + nClientes(semana.filter(valido).length) + '</span></div>' +
      '<div><span>' + nomeMes(dia).replace(/^./, c => c.toUpperCase()) + '</span><b>' + brl(mes.faturamento_previsto.mes) + '</b><span>' + nClientes(num(mes.total_atendimentos.mes)) + '</span></div>';
    ['quads', 'periodo', 'extras'].forEach(x => { $(x).hidden = false; });
    cx.classList.remove('espera');
    desenharLembretes();
    desenharAtalhos();
    $('jAgendaS').textContent = nomeDia + ' · ' + nClientes(nDia);
    $('agDia').dataset.dia = dia;
    $('agDia').innerHTML = (doDia.length ? '' : '<div class="empty">' + fechadoOuLivre(dia) + '</div>') + agendaComVagas(dia, doDia);
    ligarCartoes($('agDia'), doDia);
    ligarVagas($('agDia'));
    desenharArtesDoDia(doDia);
    const an = mes.aniversariantes || [];
    $('miAnivsT').textContent = $('jAnivsT').textContent = 'Aniversariantes de ' + nomeMes(dia);
    $('miAnivsN').textContent = !pode('aniversariantes') ? 'Do plano ' + nomePlano(planoDoRecurso('aniversariantes')) : an.length ? nClientes(an.length) : 'Nenhuma neste mês';
    if (!pode('aniversariantes')) $('anivs').innerHTML = htmlTrava('aniversariantes', true);
    else $('anivs').innerHTML = an.length ? an.map(c => '<div class="aniv"><div class="d">' + pad(c.dia) + '</div><div><b>' + esc(c.nome) + '</b><span>' + fone(c.whatsapp) + '</span></div>' +
      '<a href="' + esc(wa(c.whatsapp, mensagemAniversario(c))) + '" target="_blank" rel="noopener">Parabéns</a></div>').join('')
      : '<div class="empty">Nenhuma cliente faz aniversário neste mês.</div>';
    if (mes.pagamento && dia.slice(0, 7) === h.slice(0, 7)) { P.pagamento = mes.pagamento; desenharAvisos(); }
  }

  /** v4.3: os 4 botões quadrados. O número dos lembretes chega depois, em desenharLembretes. */
  const ICO_QUAD = {
    iniciar: '<path d="M5.5 3.8v16.4L20 12z"/>',
    lemb: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4M8 14h5M8 17h8"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'
  };
  function desenharQuadros(dia, doDia, nDia) {
    const ehHoje = dia === hoje(), falta = doDia.filter(a => a.status === 'confirmado').length, pode1 = ehHoje && falta > 0;
    const quad = (k, extra, tit, sub, forte) => '<button type="button" class="quad' + (k === 'iniciar' ? ' ouro' : '') + '" ' + extra + '><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO_QUAD[k] + '</svg><span><b>' + tit + '</b><small' + (forte ? ' class="tem"' : '') + '>' + sub + '</small></span></button>';
    const nLemb = $('qLembN') ? $('qLembN').outerHTML : '';
    $('quads').innerHTML = quad('iniciar', 'id="btIniciar"' + (pode1 ? '' : ' disabled'), 'Iniciar atendimentos', !ehHoje ? 'Só no dia de hoje' : falta ? falta + ' para atender' : 'Ninguém para atender', pode1) +
      quad('lemb', 'data-jan="jLemb"', 'Lembretes de amanhã', '...').replace('<small>', '<small id="qLembN">') +
      quad('agenda', 'data-jan="jAgenda"', 'Agenda do dia', nDia ? nClientes(nDia) : 'Nenhuma cliente', nDia) +
      quad('link', 'data-jan="jLink"', 'Link de agendamento', 'Copiar ou enviar');
    if (nLemb) $('qLembN').outerHTML = nLemb;   // mantém o número enquanto confere de novo
    $('btIniciar').onclick = () => abrirAtendimentos(doDia);
  }

  /** Cartão escuro do topo: saudação, quanto entra no dia e a próxima cliente. */
  function htmlResumoDia(dia, doDia) {
    const h = hoje(), minAgora = agoraMin(), hr = Math.floor(minAgora / 60);   // horário de Brasília
    const saud = (hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + esc(primeiroNome(ME.estabelecimento.nome_pessoa));
    const validos = doDia.filter(valido);
    const feitos = doDia.filter(a => a.status === 'concluido').length;
    const prox = doDia.filter(a => a.status === 'confirmado' && (dia !== h || paraMin(a.hora) + num(a.duracao_min) > minAgora))
      .sort((a, b) => paraMin(a.hora) - paraMin(b.hora))[0];
    let quando = '';
    if (prox && dia === h) {
      const falta = paraMin(prox.hora) - minAgora;
      quando = falta <= 0 ? 'agora' : falta < 60 ? 'em ' + falta + ' min' : 'em ' + dur(Math.round(falta / 5) * 5);
    }
    return '<div class="hero"><div class="sau">' + saud + (dia === h ? '' : ' · ' + esc(fmtDia(dia))) + '</div>' +
      '<div class="val">' + brl(soma(doDia)) + '<small>previsto ' + (dia === h ? 'hoje' : 'no dia') + '</small></div>' +
      '<div class="lin"><span class="pill"><b>' + validos.length + '</b> cliente(s)</span>' +
      (feitos ? '<span class="pill"><b>' + feitos + '</b> atendida(s)</span>' : '') + '</div>' +
      (prox ? '<div class="prox"><div class="h">' + esc(prox.hora) + '</div><div><span>Próxima' + (quando ? ' · ' + quando : '') + '</span><b>' + esc(prox.cliente_nome) + ' · ' + esc(LumiOfertas.nomeServicos(prox, true)) + '</b></div></div>' : '') +
      '</div>';
  }

  function fechadoOuLivre(dia) {
    const bq = (ME.bloqueios || []).filter(b => pegaDia(b, dia) && !b.inicio)[0];
    if (bq) return 'Agenda fechada neste dia' + (bq.motivo ? ' (' + esc(bq.motivo) + ')' : '') + '.';
    const h = (ME.horarios || []).filter(x => num(x.dia_semana) === diaSemana(dia))[0];
    if (!h || !sim(h.ativo)) return 'Você não atende neste dia da semana.';
    return 'Nenhum agendamento neste dia.';
  }

  $('dAnt').onclick = () => { P.dia = somaDias(P.dia, -1); desenharHoje(); };
  $('dProx').onclick = () => { P.dia = somaDias(P.dia, 1); desenharHoje(); };
  $('dHoje').onclick = () => { P.dia = hoje(); desenharHoje(); };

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
      const dia = somaDias(seg, i), doDia = lista.filter(a => a.data === dia), cartoes = agendaComVagas(dia, doDia);
      h += '<div class="dia"><h4>' + esc(fmtDia(dia)) + '<span>' + (doDia.length ? brl(soma(doDia)) : '') + '</span></h4>' +
        (cartoes ? '<div class="ags">' + cartoes + '</div>' : '<div class="livre">' + fechadoOuLivre(dia) + '</div>') + '</div>';
    }
    $('agSem').innerHTML = h;
    ligarCartoes($('agSem'), lista);
    ligarVagas($('agSem'));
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
      a.servico_nome + ', ' + fmtDia(a.data) + ' às ' + a.hora + '.' + (a.link_lembrete ? '' : ' Qualquer imprevisto, me avise por aqui.') + ' Até lá! ✨' + linhaLembrete(a) + linhaAnamnese(a);
    const linhas = [
      ['Quando', fmtDia(a.data) + ', ' + a.hora],
      ...(LumiOfertas.linhasAg(a) || [['Serviço', a.servico_nome + ' · ' + dur(num(a.duracao_min))]]),   // v4 agendamento
      ['Valor', brl(a.valor_final) + (a.cupom ? ' (cupom ' + a.cupom + ', ' + num(a.desconto_pct) + '%)' : '')],
      ...(num(a.sinal_valor) ? [[a.status === 'aguardando_pagamento' ? 'Sinal (ainda não pago)' : 'Sinal pago ' + formaSinal(a), brl(a.sinal_valor), sinalVale(a) ? '' : 'sn-off'], ...(a.status === 'cancelado' ? [] : [['Cobrar no dia', brl(num(a.valor_final) - sinalVale(a))]])] : []),
      ['WhatsApp', temWhats(a.cliente_whatsapp) ? fone(a.cliente_whatsapp) : 'Não informado'],
      ['Situação', rotuloStatus(a) + (a.presenca_em ? ' pelo lembrete' : '')]
    ];
    const rt = num(a.remarcacoes), rc = num(a.remarcacoes_cliente);   // v4.6: quem remarcou (as da dona não contam no limite)
    if (rt) linhas.push(['Remarcações', a.remarcacoes_cliente == null || a.remarcacoes_cliente === '' ? nVezes(rt) : [rc ? rc + ' pela cliente' : '', rt > rc ? (rt - rc) + ' por você' : ''].filter(Boolean).join(' · ')]);
    if (sinalPago(a) && SITUACAO_SINAL[a.sinal_situacao]) linhas.push(['O sinal', SITUACAO_SINAL[a.sinal_situacao]]);
    if (a.observacao) linhas.push(['Obs.', a.observacao]);
    let acoes = '';
    if (a.status === 'confirmado') {
      acoes = (temWhats(a.cliente_whatsapp) ? '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, lembrete)) + '" target="_blank" rel="noopener">Enviar lembrete no WhatsApp</a>' : '') +
        '<button class="go" data-iniciar>Iniciar atendimento</button>' +
        '<div class="acts g2"><button class="btn" data-finalizar>✓ Finalizar</button><button class="btn" data-st="faltou">Cliente faltou</button></div>' +
        '<button class="btn red" data-cancelar>Cancelar horário</button>';
    } else {
      acoes = (temWhats(a.cliente_whatsapp) ? '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, 'Oi, ' + primeiroNome(a.cliente_nome) + '!')) + '" target="_blank" rel="noopener">Chamar no WhatsApp</a>' : '') +
        (a.status === 'aguardando_pagamento' ? '<p class="hint" style="margin:0">A cliente está pagando o sinal no Mercado Pago. Se não pagar em 30 minutos, o horário volta a ficar livre sozinho.</p><button class="btn" data-st="confirmado">Confirmar sem esperar o sinal</button>'
          : a.status !== 'cancelado' ? '<button class="btn" data-st="confirmado">Desfazer (voltar para confirmado)</button>' : '');
    }
    const alerta = num(a.cliente_faltas) ? '<p class="obs" style="margin:10px 0 0">Esta cliente já faltou ' + num(a.cliente_faltas) + ' vez(es). Vale mandar o lembrete.</p>' : '';
    abrirSheet('<h3>' + esc(a.cliente_nome) + '</h3>' + alerta + '<div class="res" style="margin-top:8px">' +
      linhas.map(l => '<div' + (l[2] ? ' class="' + l[2] + '"' : '') + '><span>' + l[0] + '</span><b>' + esc(l[1]) + '</b></div>').join('') + '</div>' +
      (a.status !== 'cancelado' && avisoSinal(a) ? '<p class="obs" style="margin:10px 0 0">' + esc(avisoSinal(a)) + '</p>' : '') +
      (a.sinal_situacao === 'devolver' ? '<button class="btn" data-devolver style="width:100%;margin-top:12px">Devolver o sinal de ' + brl(a.sinal_valor) + '</button>' : '') +
      (a.comprovante_id ? '<button class="btn" data-comp style="width:100%;margin-top:12px">Ver comprovante do sinal</button>' : '') +
      '<div class="acts">' + acoes + (a.anamnese ? '<button class="btn" data-anamnese>Ficha de anamnese' + tagAnamnese(a) + '</button>' : '') + (temWhats(a.cliente_whatsapp) ? '<button class="btn" data-ficha>Ficha da cliente</button>' : '') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    if (el.querySelector('[data-comp]')) el.querySelector('[data-comp]').onclick = () => verFotoPrivada(a.comprovante_id, 'Comprovante do sinal · ' + a.cliente_nome);
    if (el.querySelector('[data-devolver]')) el.querySelector('[data-devolver]').onclick = () => abrirDevolver(a);
    if (el.querySelector('[data-ficha]')) el.querySelector('[data-ficha]').onclick = () => abrirFicha(a.cliente_whatsapp);
    if (el.querySelector('[data-anamnese]')) el.querySelector('[data-anamnese]').onclick = () => abrirAnamnese(a.cliente_whatsapp, { nome: a.cliente_nome, ag: a });
    if (el.querySelector('[data-iniciar]')) el.querySelector('[data-iniciar]').onclick = () => { fecharSheet(); abrirAtendimentos([a], true); };
    if (el.querySelector('[data-finalizar]')) el.querySelector('[data-finalizar]').onclick = () => finalizar(a, () => { fecharSheet(); limparCache(); trocarAba(P.tab); });
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => mudarStatus(a, b.dataset.st));
    const bc = el.querySelector('[data-cancelar]');
    if (bc) bc.onclick = () => {
      if (sinalPago(a) && sinalVale(a)) return cancelarComSinal(a);   // v4.6
      abrirSheet('<h3>Cancelar este horário?</h3><p class="hint">O horário de ' + esc(a.cliente_nome) + ' (' + esc(fmtDia(a.data)) + ', ' + esc(a.hora) + ') fica livre de novo na agenda. Avise a cliente pelo WhatsApp.</p>' +
        '<div class="acts"><button class="btn red" data-sim>Sim, cancelar</button><button class="btn" data-nao>Não, voltar</button></div>');
      $('sheetIn').querySelector('[data-sim]').onclick = () => mudarStatus(a, 'cancelado', 'Cancelado pelo studio');
      $('sheetIn').querySelector('[data-nao]').onclick = () => abrirAgendamento(a);
    };
  }

  // ---------- v4.6: sinal que ficou com o studio ou que precisa voltar para a cliente ----------
  const SITUACAO_SINAL = { perdido: 'Perdido, remarcou demais', aceito: 'Passou do limite, você aproveitou', retido: 'Ficou com você', devolver: 'Falta devolver', devolvido: 'Devolvido ✓' };

  /** A dona cancela um horário com sinal pago: ela diz na hora o que acontece com ele. */
  function cancelarComSinal(a) {
    const regra = (ME.config || {}).sinal_perde_cancelar, v = brl(a.sinal_valor);
    const fica = '<button class="btn red" data-sinal="fica">Cancelar e ficar com o sinal</button>', volta = '<button class="btn red" data-sinal="devolver">Cancelar e devolver o sinal</button>';
    abrirSheet('<h3>Cancelar este horário?</h3><p class="hint">O horário de ' + esc(a.cliente_nome) + ' (' + esc(fmtDia(a.data)) + ', ' + esc(a.hora) + ') fica livre de novo na agenda. Avise a cliente pelo WhatsApp.</p>' +
      '<p class="obs" style="margin:0">Ela pagou ' + v + ' de sinal. ' + (regra === 'sim' ? 'Pela sua regra, se foi ela quem pediu para cancelar, o sinal fica com você.' : regra === 'nao' ? 'Pela sua regra, o sinal volta para a cliente.' : 'Escolha o que fazer com ele.') + '</p>' +
      '<div class="acts">' + (regra === 'nao' ? volta + fica : fica + volta) + '<button class="btn" data-nao>Não, voltar</button></div>');
    sheetBotoes('[data-sinal]', b => mudarStatus(a, 'cancelado', 'Cancelado pelo studio', b.dataset.sinal));
    $('sheetIn').querySelector('[data-nao]').onclick = () => abrirAgendamento(a);
  }

  /** Quem precisa receber o sinal de volta, como fazer e o "Já devolvi". */
  function abrirDevolver(a) {
    const mp = a.mp != null ? a.mp : !!a.mp_pagamento_id, valor = brl(a.valor != null ? a.valor : a.sinal_valor), faltou = a.status === 'faltou';
    const msg = 'Oi, ' + primeiroNome(a.cliente_nome) + '! Seu horário de ' + fmtDM(a.data) + ' às ' + a.hora + ' no ' + ME.estabelecimento.nome_studio + (faltou ? ' passou' : ' foi cancelado') + ' e vou devolver o seu sinal de ' + valor + '. Me passa a sua chave Pix, por favor?';
    abrirSheet('<h3>Devolver o sinal</h3><p class="hint">' + (mp ? 'O sinal foi pago pelo Mercado Pago. Devolva pelo app do Mercado Pago ou faça um Pix para a cliente.' : 'Faça o Pix pelo app do seu banco. Se não tiver a chave da cliente, peça pelo WhatsApp.') + ' O Lumi não movimenta o seu dinheiro: ele só te lembra.</p>' +
      '<div class="res"><div><span>Cliente</span><b>' + esc(a.cliente_nome) + '</b></div><div><span>Valor</span><b>' + valor + '</b></div><div><span>Horário</span><b>' + esc(fmtDM(a.data)) + ' às ' + esc(a.hora) + (faltou ? ' (faltou)' : ' (cancelado)') + '</b></div></div>' +
      '<div class="acts">' + (temWhats(a.cliente_whatsapp) ? '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, msg)) + '" target="_blank" rel="noopener">Pedir a chave Pix no WhatsApp</a>' : '') +
      '<button class="go" data-ja>Já devolvi</button><button class="lnk" data-fechar>Agora não</button></div>');
    $('sheetIn').querySelector('[data-ja]').onclick = async () => {
      carregando(true, 'Salvando...');
      try {
        const r = await api('sinalDevolvido', { id_agendamento: a.id_agendamento });
        ME.sinais_devolver = r.sinais_devolver; carregando(false); fecharSheet(); limparCache(); toast('Anotado: sinal devolvido ✓'); trocarAba(P.tab);
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
    };
  }
  /** Lista, quando tem mais de um sinal para devolver. */
  function abrirSinaisDevolver() {
    const l = ME.sinais_devolver || [];
    if (l.length === 1) return abrirDevolver(l[0]);
    abrirSheet('<h3>Sinais para devolver</h3><p class="hint">Toque em cada um para ver como devolver.</p><div class="acts">' +
      l.map((x, i) => '<button class="btn" data-dv="' + i + '">' + esc(x.cliente_nome) + ' · ' + brl(x.valor) + '</button>').join('') + '<button class="lnk" data-fechar>Fechar</button></div>');
    sheetBotoes('[data-dv]', b => abrirDevolver(l[+b.dataset.dv]));
  }

  async function mudarStatus(a, status, obs, sinal) {
    carregando(true, 'Salvando...');
    try {
      const r = await api('mudarStatusAgendamento', Object.assign({ id_agendamento: a.id_agendamento, status: status }, obs ? { observacao: obs } : {}, sinal ? { sinal: sinal } : {}));
      carregando(false);
      fecharSheet();
      if (r.sinais_devolver) ME.sinais_devolver = r.sinais_devolver;   // v4.6
      if (r.sinal_situacao === 'devolver') setTimeout(() => abrirDevolver(Object.assign({}, a, { status: status })), 350);
      limparCache(); CL.lista = null; LumiOfertas.mudou();
      toast(r.aviso || { concluido: 'Marcada como atendida.', faltou: 'Marcada como falta.', cancelado: 'Horário cancelado e liberado.', confirmado: 'Voltou para confirmado.' }[status], r.aviso ? 8000 : 0);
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
    $('rAgenda').textContent = (d.cancel ? 'Cancelar até ' + d.prazo + ' h antes' + (d.remMax === '' ? '' : ' · remarcar até ' + nVezes(d.remMax)) : 'Sem cancelar pelo link') + ' · agenda ' + (d.janela ? 'de ' : '') + NOMES_JANELA[d.janela].toLowerCase() + (!pode('bloquear_cliente') ? '' : d.faltas ? ' · bloqueia com ' + d.faltas + (d.faltas === 1 ? ' falta' : ' faltas') : ' · não bloqueia por faltas');
    $('rLiberar').textContent = 'Aberta até ' + fmtDMA(fimDaAgenda()) + (liberadaAte() ? ' · liberada por você' : '');
    const futuros = (ME.bloqueios || []).filter(b => (b.data_fim || b.data) >= hoje()).length;
    $('rBloqueios').textContent = futuros ? futuros + ' próximo(s)' : 'Feche um dia ou um horário';
    $('rCupons').textContent = !pode('cupom') ? 'Cupons de desconto e cupom de aniversário' : (sim(c.cupom_ligado) && (ME.cupons || []).length ? 'Ligado · ' + ME.cupons.map(x => x.codigo).join(', ') : 'Sem cupom') + (d.aniv ? ' · aniversário ' + d.anivPct + '%' : '');
    $('rSinal').textContent = !pode('sinal_pix') ? 'Peça um sinal no Pix para diminuir as faltas' : d.sinal ? brl(d.sinalValor) + ' · ' + (d.sinalModo === 'mp' && mpLiberado() ? 'Mercado Pago' : 'Pix ' + d.sinalPix) +
      (!d.sinalCancela ? ' · escolha o que acontece se ela cancelar' : d.sinalCancela === 'sim' ? ' · quem cancela perde' : ' · quem cancela recebe de volta') : 'Sem sinal';
    $('btAvisos').hidden = !avisosDisponiveis();
    if (avisosDisponiveis()) $('rAvisos').textContent = !pode('avisos') ? 'Aviso na hora de cada agendamento' : avisosLigadosAqui() ? 'Ligados neste aparelho' : 'Desligados neste aparelho';
    $('btInstalar').hidden = instalado();
    $('rAnamnese').textContent = !pode('anamnese_pdf') ? 'Fichas prontas de ' + nomesFichas() : anaLigada() ? 'Online ligada · ' + d.anaTipos.map(tp => NOME_TIPO[tp].toLowerCase()).join(' e ') : 'Baixe as fichas prontas de ' + nomesFichas();
    $('rNicho').textContent = NX.de(NICHO()).nome + (NX.valido(e.nicho) ? '' : ' (toque para confirmar)');
    $('rTema').textContent = NOMES_TEMA[temaAtual()];
    $('rAvaliacoes').textContent = !pode('avaliacao') ? 'Notas das clientes depois do atendimento' : d.avaliacao ? d.perguntas.length + ' pergunta(s)' + (ME.avaliacoes_novas ? ' · ' + ME.avaliacoes_novas + ' nova(s)' : '') : 'Desligadas';
    const ct = ME.conta || {};
    $('rConta').textContent = [ct.login ? '@' + ct.login : '', ct.email || 'Sem e-mail (coloque para recuperar a senha)'].filter(Boolean).join(' · ');
    $('miVisual').hidden = temSite();
    $('btSite').hidden = false;
    if (planoME().uso) $('rServicos').textContent = d.servicos.filter(x => sim(x.ativo)).length + ' de ' + planoME().uso.limite_servicos + ' serviços (plano Free)';
    // Cadeado discreto: o item continua na lista e, ao tocar, explica o plano logo abaixo
    travarItem(document.querySelector('.mi[data-g="sinal"]'), 'sinal_pix');
    travarItem(document.querySelector('.mi[data-g="cupons"]'), 'cupom');
    const lig = l => (l || []).filter(x => sim(x.ativo)).length, nc = lig(ME.combos), no = lig(ME.ofertas);   // v4 agendamento
    $('rOfertas').textContent = (nc || no) && pode('combos') ? [nc ? nc + (nc > 1 ? ' combos' : ' combo') : '', no ? no + (no > 1 ? ' promoções' : ' promoção') : ''].filter(Boolean).join(' e ') + ' no site' : 'Vários serviços por um preço só, e descontos automáticos';
    travarItem($('btOfertas'), 'combos');
    travarItem($('btAvaliacoes'), 'avaliacao');
    travarItem($('btAnamnese'), 'anamnese_pdf');
    travarItem($('btSite'), 'site');
    travarItem($('btAvisos'), 'avisos');
    $('rStudio').textContent = e.nome_studio + ' · ' + e.nome_pessoa;
    $('rSite').textContent = temSite() ? resumoSite() : 'Site próprio com 6 modelos e as fotos dos seus trabalhos';
    $('rVisual').textContent = (CORES[e.cor] || CORES.grafite)[2];
    $('rContato').textContent = fone(e.whatsapp_studio || e.telefone) + (e.endereco ? ' · ' + e.endereco : '');
    const p = ME.pagamento || {};
    const sit = { em_dia: 'Em dia', vence_hoje: 'Vence hoje', atrasado: 'Atrasado', bloqueado: 'Link pausado' }[p.situacao] || '';
    const pl = planoME(), contratado = pl.contratado || e.plano, uso = pl.uso;
    const planosAbertos = !!$('plano').querySelector('details[open]');   // a atualização sozinha não fecha o que ela estava lendo
    $('plano').innerHTML = '<b>Plano ' + nomePlano(contratado) + '</b>' +
      (e.status === 'vitalicio' ? '<span>Plano vitalício · sem mensalidade 💛</span>' : contratado === 'free' ? '<span>Grátis, sem mensalidade</span>' : htmlValorPlano(e, pl)) +
      (pl.em_teste ? '<span>Teste grátis do Ultimate até ' + fmtDMA(e.fim_teste) + '</span>' : !ME.plano && e.status === 'teste' && e.fim_teste ? '<span>Teste grátis até ' + fmtDMA(e.fim_teste) + '</span>' : '') +
      (uso ? '<span>Este mês: ' + uso.agendamentos_mes + ' de ' + uso.limite_agendamentos + ' agendamentos pelo link</span>' : '') +
      (autoDona().ligada ? htmlAuto() : (p.proximo_vencimento ? '<span>Próximo vencimento: ' + fmtDMA(p.proximo_vencimento) + (sit ? ' · ' + sit : '') + '</span>' : '') +
        (podePagarOnline() ? '<button class="go" id="plPagar" style="margin-top:12px">Pagar mensalidade' + (p.valor ? ' de ' + brl(p.valor) : '') + '</button>' : '')) +
      htmlPlanos(contratado);
    if (planosAbertos && $('plano').querySelector('details')) $('plano').querySelector('details').open = true;
    if ($('plPagar')) $('plPagar').onclick = () => abrirConfirmarPagamento();
    if ($('auResolver')) $('auResolver').onclick = () => abrirProblemaAuto();
    if ($('auTrocar')) $('auTrocar').onclick = () => abrirAuto();
    if ($('auDesligar')) $('auDesligar').onclick = () => perguntarDesligarAuto();
    desenharIndicacaoDona();
    LumiVideo.ajustes();   // v4.6
  }
  document.querySelectorAll('.mi[data-g]').forEach(b => b.addEventListener('click', () => abrirAssistente(b.dataset.g, false)));
  $('btOfertas').onclick = () => LumiOfertas.abrir('combos');   // v4 agendamento
  $('btSenha').onclick = () => abrirTrocaSenha(false);
  $('btVideo').onclick = () => LumiVideo.abrir();   // v4.6: videochamada.js
  $('btConta').onclick = () => abrirConta();
  $('btAvaliacoes').onclick = () => abrirAvaliacoes();
  $('btAnamnese').onclick = () => abrirHubAnamnese();
  $('btZerar').onclick = () => abrirZerar();   // v4.2
  $('btTema').onclick = () => escolherTema();
  $('btAvisos').onclick = () => abrirAvisos();
  $('btInstalar').onclick = () => abrirInstalacao();
  $('btSair').onclick = async () => {
    carregando(true, 'Saindo...');
    try { await api('sair'); } catch (e) { /* sai mesmo assim */ }
    TOKEN = ''; ME = null; LOCAL.apagar();
    guardaToken.apagar('lumi_token');
    location.replace(location.pathname);   // abre do zero: nada de um studio fica na memória para quem entrar depois
  };

  // ---------------------------------------------------------------
  // 10b. Meu site (plano Completo): cor, foto, textos e fotos dos trabalhos
  //      Tudo é salvo na hora e aparece no site do studio.
  // ---------------------------------------------------------------
  const NOMES_MODELOS = { requinte: 'Requinte', aurora: 'Aurora', editorial: 'Editorial', delicado: 'Delicado', luxo: 'Luxo', moderno: 'Moderno' };
  const DESC_MODELOS = { delicado: 'suave e acolhedor, tons claros', luxo: 'elegante, fundo escuro com dourado', moderno: 'colorido, alegre e marcante', requinte: 'creme com dourado e letra cursiva, estilo papelaria fina', aurora: 'branco com brilhos rosados, título com itálico colorido e cartões suaves', editorial: 'estilo revista de moda, nome grande e serviços em cardápio' };
  // Prévia: abre o modelo com os dados do studio, mesmo antes de salvar a escolha
  // v4.0.1: o que ela ainda não salvou (tipo do studio, cor, serviços, textos) vai junto no endereço, para a prévia sair igual ao site
  function linkPrevia(m) {
    const doSite = MS && $('vAssist').hidden, d = doSite ? null : W.d, e = ME.estabelecimento, c = ME.config || {}, x = {};
    const cor = doSite ? MS.cor : d ? d.corSite : e.cor;
    if (PALETAS_SITE[m].some(p => p[0] === cor)) x.cor = cor;
    x.nicho = d ? d.nicho : NICHO();
    if (d) {
      x.nome_studio = d.nomeStudio; x.nome_pessoa = d.nomePessoa;
      x.servicos = d.servicos.filter(s => s.ativo == null || sim(s.ativo)).slice(0, 40).map(s => ({ nome: s.nome, categoria: s.categoria || '', duracao_min: num(s.duracao_min), preco: num(s.preco), foto_url: s.foto_url || '', publico: publicoDe(s) }));
    }
    if (doSite) Object.assign(x, { frase_destaque: MS.frase.trim(), sobre: MS.sobre.trim(), foto_profissional: MS.fotoNova ? c.foto_profissional || '' : MS.foto });
    return String(ME.link_agendamento).replace(/\/\?s=/, '/' + m + '/?previa=1&s=') + '#previa=' + encodeURIComponent(JSON.stringify(x));
  }
  /** Link para a dona ver o próprio site: pede tudo de novo, sem a cópia guardada no aparelho. */
  const linkVer = () => ME.link_agendamento + (String(ME.link_agendamento).indexOf('?') < 0 ? '?' : '&') + 'atual=1';
  // As mesmas paletas dos modelos (pasta delicado/, luxo/ e moderno/ do site)
  const PALETAS_SITE = {
    delicado: [['rose', 'Rosé', '#c46b7d'], ['lavanda', 'Lavanda', '#8a6cc4'], ['pessego', 'Pêssego', '#cf774b'], ['salvia', 'Sálvia', '#6c8c67'], ['azul-bebe', 'Azul bebê', '#5b86b8'], ['champanhe', 'Champanhe', '#a9854f'], ['petroleo', 'Azul-petróleo', '#078c98', '#e6c07b']],
    luxo: [['ouro', 'Ouro', '#0e0c0a', '#c9a45c'], ['rose-gold', 'Rosé gold', '#120d0d', '#d4a08c'], ['esmeralda', 'Esmeralda', '#0a1914', '#c9a45c'], ['vinho', 'Vinho', '#190a0f', '#d1a866'], ['prata', 'Prata', '#0c111b', '#c3cede'], ['petroleo', 'Azul-petróleo', '#078c98', '#e6c07b']],
    moderno: [['turquesa', 'Turquesa', '#00a0a8', '#ffd21f'], ['pink', 'Pink', '#ff2e7e', '#ffd21f'], ['cobalto', 'Cobalto', '#2b3dff', '#c8ff3d'], ['laranja', 'Laranja', '#ff5a1f', '#ffe14d'], ['roxo', 'Roxo', '#6c2bff', '#c8ff3d'], ['petroleo', 'Azul-petróleo', '#078c98', '#e6c07b']],
    requinte: [['dourado', 'Dourado', '#f7ebe1', '#a8733d'], ['rose-gold', 'Rosé gold', '#f8e9e6', '#b27464'], ['champanhe', 'Champanhe', '#f6f0e4', '#a3843f'], ['perola', 'Pérola', '#f7f5f2', '#98805a'], ['cacau', 'Cacau', '#f3e6dc', '#925d39'], ['petroleo', 'Azul-petróleo', '#078c98', '#e6c07b']],
    aurora: [['rosa', 'Rosa', '#d6246e', '#9b3fd6'], ['lilas', 'Lilás', '#8b3fd6', '#d63fa0'], ['coral', 'Coral', '#e0533f', '#f0952e'], ['salvia', 'Sálvia', '#2f8a68', '#7aa84b'], ['azul', 'Azul', '#2f5fe0', '#8b45d9'], ['petroleo', 'Azul-petróleo', '#078c98', '#e6c07b']],
    editorial: [['carmim', 'Carmim', '#f5f1ea', '#b3261e'], ['rosa', 'Rosa antigo', '#f7f0ef', '#b4466a'], ['terracota', 'Terracota', '#f6f0e8', '#b5532c'], ['oliva', 'Oliva', '#f3f2ea', '#5b6b2e'], ['marinho', 'Marinho', '#f2f2ee', '#1f3b73'], ['petroleo', 'Azul-petróleo', '#078c98', '#e6c07b']]
  };
  const MAX_FOTOS = 12;
  // Foto do Google Drive: se um endereço falhar, tenta o outro
  window.lumiTrocarFoto = function (img) {
    const m = String(img.src).match(/\/d\/([\w-]+)/);
    if (m && !img.dataset.tentou) { img.dataset.tentou = '1'; img.src = 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800'; }
  };
  const temSite = () => !!ME && pode('site');
  const temModelo = () => temSite() && !!NOMES_MODELOS[ME.estabelecimento.modelo];
  const paletasDoModelo = () => PALETAS_SITE[ME.estabelecimento.modelo] || [];
  const corDoSite = () => { const p = paletasDoModelo(); const c = p.find(x => x[0] === ME.estabelecimento.cor); return c || p[0] || ['', '']; };
  const fundoCor = c => c[3] ? 'linear-gradient(135deg,' + c[2] + ' 50%,' + c[3] + ' 50%)' : c[2];

  function resumoSite() {
    if (!temSite()) return '';
    if (!temModelo()) return 'Escolha o modelo do seu site';
    const n = (ME.galeria || []).length;
    return 'Modelo ' + NOMES_MODELOS[ME.estabelecimento.modelo] + ' · ' + corDoSite()[1] + ' · ' + n + ' foto' + (n === 1 ? '' : 's');
  }

  $('btSite').onclick = () => desenharMeuSite();

  // v3.3c: Meu site com UM botão "Salvar tudo" no fim. Nada vai para o servidor
  // até ela tocar em salvar: as fotos aparecem na hora (prévia do próprio celular)
  // e, ao salvar, são enviadas juntas (3 de cada vez) e tudo é gravado de uma vez.
  let MS = null;
  function novoRascunhoSite() {
    const e = ME.estabelecimento, c = ME.config || {};
    return { modelo: e.modelo || '', cor: e.cor || '', foto: c.foto_profissional || '', fotoNova: '',
      frase: c.frase_destaque || '', sobre: c.sobre || '', insta: c.instagram || '',
      gal: (ME.galeria || []).map(g => ({ id_foto: g.id_foto, url: g.url, legenda: g.legenda || '' })), vistos: (ME.galeria || []).map(g => g.id_foto), mudou: false };
  }
  function lerCamposSite() {
    if (!MS || !$('msFrase')) return;
    MS.frase = $('msFrase').value; MS.sobre = $('msSobre').value; MS.insta = $('msInsta').value;
    document.querySelectorAll('[data-leg]').forEach(i => { const g = MS.gal[+i.dataset.leg]; if (g) g.legenda = i.value; });
  }
  function siteMudou() {
    if (!MS) return false;
    const o = novoRascunhoSite();
    return MS.fotoNova || MS.modelo !== o.modelo || MS.cor !== o.cor || MS.foto !== o.foto || MS.frase.trim() !== o.frase || MS.sobre.trim() !== o.sobre ||
      MS.insta.trim() !== o.insta || JSON.stringify(MS.gal.map(g => [g.url || g.base64.slice(-40), g.legenda.trim()])) !== JSON.stringify(o.gal.map(g => [g.url, g.legenda]));
  }

  function desenharMeuSite(manter) {
    if (!temSite()) return mostrarTrava('site');
    const aberto = !!$('msFrase');
    if (aberto && manter) lerCamposSite(); else if (!manter || !MS) MS = novoRascunhoSite();
    const rolagem = aberto ? $('sheetIn').scrollTop : 0;
    const modelo = MS.modelo, temM = !!NOMES_MODELOS[modelo], pal = PALETAS_SITE[modelo] || [];
    const cor = pal.find(x => x[0] === MS.cor) || pal[0] || ['', ''];
    const foto = MS.fotoNova || MS.foto, gal = MS.gal, pend = siteMudou();
    abrirSheet('<h3>Meu site</h3><p class="hint">Mude o que quiser e toque em <b>Salvar tudo</b> no fim. As fotos aparecem aqui na hora.</p>' +
      '<a class="ms-bt" id="msVer" href="' + esc(linkVer()) + '" target="_blank" rel="noopener">Ver meu site ↗</a>' +

      '<div class="ms-sec"><h4>Modelo do site</h4><p class="hint" style="margin:0">' + (temM ? 'Escolhido: ' + esc(NOMES_MODELOS[modelo]) + '.' : 'Escolha um modelo para o seu site aparecer.') + '</p>' +
      '<div class="opts" style="margin-top:8px">' + Object.keys(NOMES_MODELOS).map(m => '<div style="display:flex;gap:8px;align-items:stretch"><button type="button" class="opt' + (modelo === m ? ' on' : '') + '" style="flex:1" data-modelo="' + m + '">' + NOMES_MODELOS[m] + '<small>' + DESC_MODELOS[m] + '</small></button>' +
        '<a class="ms-bt" style="min-height:auto" data-pv="' + m + '" href="' + esc(linkPrevia(m)) + '" target="_blank" rel="noopener">Ver ↗</a></div>').join('') + '</div></div>' +

      (temM ? '<div class="ms-sec"><h4>Cor do site</h4><p class="hint" style="margin:0">' + esc(cor[1]) + '</p><div class="ms-cores">' +
      pal.map(p => '<button type="button" class="ms-cor' + (p[0] === cor[0] ? ' on' : '') + '" data-cor="' + p[0] + '" title="' + esc(p[1]) + '" aria-label="' + esc(p[1]) + '" style="background:' + fundoCor(p) + '"></button>').join('') + '</div></div>' : '') +

      '<div class="ms-sec"><h4>Sua foto</h4><p class="hint" style="margin:0">Aparece no destaque do site. Prefira uma foto de rosto, com boa luz.</p><div class="ms-foto">' +
      '<div class="ph">' + (foto ? '<img src="' + esc(foto) + '" alt="" onerror="lumiTrocarFoto(this)">' : '📷') + '</div>' +
      '<div class="ms-bts"><label class="ms-bt pri">' + (foto ? 'Trocar foto' : 'Escolher foto') + '<input type="file" accept="image/*" id="msFoto"></label>' +
      (foto ? '<button type="button" class="ms-bt" id="msTirarFoto">Tirar foto</button>' : '') + '</div></div></div>' +

      '<div class="ms-sec"><h4>Textos</h4><div class="f" style="margin-top:8px">' +
      '<label>Frase de destaque (título do site)<input class="inp" id="msFrase" maxlength="70" placeholder="Ex.: ' + esc(IDEIA().frase) + '" value="' + esc(MS.frase) + '"></label>' +
      '<p class="ms-conta" style="margin:-6px 0 0">Nos modelos Aurora e Editorial, a parte entre *asteriscos* fica em itálico colorido.</p>' +
      '<label>Sobre você<textarea class="inp" id="msSobre" maxlength="900" placeholder="Uma frase por linha. Ex.: Atendo uma cliente por vez.">' + esc(MS.sobre) + '</textarea></label>' +
      '<p class="ms-conta" style="margin:-6px 0 0">Cada linha vira um parágrafo (ou um item, nos modelos Luxo, Moderno, Requinte e Aurora). No Editorial, a primeira linha vira a frase em destaque. Use de 2 a 4 linhas.</p>' +
      '<label>Instagram<input class="inp" id="msInsta" placeholder="@seustudio" value="' + esc(MS.insta) + '"></label></div></div>' +

      '<div class="ms-sec"><h4>Fotos dos trabalhos</h4><p class="hint" style="margin:0">Até ' + MAX_FOTOS + ' fotos. A legenda é opcional (ex.: ' + esc(IDEIA().legenda) + ').</p>' +
      (gal.length ? '<div class="ms-gal">' + gal.map((g, i) => '<div class="ms-it' + (g.base64 ? ' nova' : '') + '"><div class="ft"><img src="' + esc(g.base64 || g.url) + '" alt="" loading="lazy" onerror="lumiTrocarFoto(this)"><button type="button" data-tirar="' + i + '" aria-label="Tirar esta foto">×</button></div><input data-leg="' + i + '" maxlength="40" placeholder="Legenda" value="' + esc(g.legenda || '') + '"></div>').join('') + '</div>' : '<div class="empty" style="margin:10px 0">Nenhuma foto ainda.</div>') +
      '<div class="ms-bts">' + (gal.length < MAX_FOTOS ? '<label class="ms-bt pri">+ Adicionar fotos<input type="file" accept="image/*" multiple id="msGaleria"></label>' : '') + '</div></div>' +

      '<div class="ms-salvar"><p id="msPend">' + (pend ? 'Você tem mudanças que ainda não foram salvas.' : 'Tudo salvo ✓') + '</p>' +
      '<button type="button" class="go" id="msSalvarTudo">Salvar tudo</button><button class="lnk" data-fechar>Fechar</button></div>');

    const el = $('sheetIn');
    el.scrollTop = rolagem;
    const marcar = () => { const t = $('msPend'); if (t) { lerCamposSite(); t.textContent = siteMudou() ? 'Você tem mudanças que ainda não foram salvas.' : 'Tudo salvo ✓'; } };
    el.querySelectorAll('input.inp,textarea,[data-leg]').forEach(i => i.addEventListener('input', marcar));
    el.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => { MS.cor = b.dataset.cor; desenharMeuSite(true); });
    el.querySelectorAll('[data-modelo]').forEach(b => b.onclick = () => {
      const cores = PALETAS_SITE[b.dataset.modelo] || [];
      MS.modelo = b.dataset.modelo; if (!cores.some(p => p[0] === MS.cor)) MS.cor = (cores[0] || [''])[0];
      desenharMeuSite(true);
    });
    $('msFoto').onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      try { MS.fotoNova = await reduzirFoto(f, 1400); desenharMeuSite(true); } catch (e) { toast(e.message, 5000); }
    };
    if ($('msTirarFoto')) $('msTirarFoto').onclick = () => { MS.fotoNova = ''; MS.foto = ''; desenharMeuSite(true); };
    if ($('msGaleria')) $('msGaleria').onchange = async ev => {
      lerCamposSite();
      const arqs = Array.from(ev.target.files || []), vagas = MAX_FOTOS - MS.gal.length;
      if (arqs.length > vagas) toast('Cabem só mais ' + vagas + ' foto(s). As outras ficaram de fora.', 5000);
      for (const a of arqs.slice(0, Math.max(0, vagas))) {
        try { MS.gal.push({ base64: await reduzirFoto(a, 1600), legenda: '' }); } catch (e) { toast(e.message, 5000); }
      }
      desenharMeuSite(true);
    };
    el.querySelectorAll('[data-tirar]').forEach(b => b.onclick = () => { lerCamposSite(); MS.gal.splice(+b.dataset.tirar, 1); desenharMeuSite(true); });
    $('msSalvarTudo').onclick = () => salvarTudoSite();
    // Prévia e "Ver meu site" sempre com o que está na tela agora
    el.querySelectorAll('[data-pv]').forEach(a => a.addEventListener('click', () => { lerCamposSite(); a.href = linkPrevia(a.dataset.pv); }));
    $('msVer').addEventListener('click', async ev => {
      lerCamposSite();
      if (!siteMudou()) return;
      ev.preventDefault();   // tem mudança sem salvar: salva antes de mostrar
      if (await salvarTudoSite() && !window.open(linkVer(), '_blank')) toast('Salvo ✓ Agora toque em "Ver meu site" de novo.', 5000);
    });
  }

  /** Envia as fotos novas (3 de cada vez) e grava modelo, cor, textos e galeria de uma vez. */
  async function salvarTudoSite() {
    lerCamposSite();
    if (!siteMudou()) { toast('Tudo salvo ✓'); return true; }
    const e = ME.estabelecimento, novas = MS.gal.filter(g => g.base64);
    const total = novas.length + (MS.fotoNova ? 1 : 0);
    let feitas = 0;
    const passo = () => carregando(true, total ? 'Enviando as fotos (' + feitas + ' de ' + total + ')...' : 'Salvando...');
    passo();
    try {
      const tarefas = [];
      if (MS.fotoNova) tarefas.push(async () => { const r = await api('enviarFoto', { tipo: 'perfil', base64: MS.fotoNova }); MS.foto = r.url; MS.fotoNova = ''; feitas++; passo(); });
      novas.forEach(g => tarefas.push(async () => { const r = await api('enviarFoto', { tipo: 'trabalho', base64: g.base64 }); g.url = r.url; delete g.base64; feitas++; passo(); }));
      let k = 0;
      await Promise.all([0, 1, 2].map(async () => { while (k < tarefas.length) { const t = tarefas[k++]; await t(); } }));
      carregando(true, 'Salvando...');
      const tudo = { config: { foto_profissional: MS.foto, frase_destaque: MS.frase.trim(), sobre: MS.sobre.trim(),
        instagram: MS.insta.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '@').replace(/\/+$/, '') },
        fotos: MS.gal.map(g => ({ id_foto: g.id_foto, url: g.url, legenda: (g.legenda || '').trim() })), vistos_fotos: MS.vistos };
      if (MS.modelo !== (e.modelo || '') || MS.cor !== (e.cor || '')) tudo.perfil = { modelo: MS.modelo, cor: MS.cor };
      await salvarTudo(tudo);   // um pedido só
      aplicarEstudio();
      carregando(false); toast('Tudo salvo ✓ Seu site já está atualizado.');
      MS = null; desenharMeuSite(); desenharAjustes(); desenharAvisos();
      return true;
    } catch (er) {
      carregando(false);
      if (er.tipo !== 'sessao') toast(er.message + ' O que já foi enviado continua aqui: toque em Salvar tudo de novo.', 6000);
      desenharMeuSite(true);
    }
  }

  /** Diminui a foto no próprio celular antes de enviar (fica leve e rápida no site). */
  function reduzirFoto(arquivo, max) {
    return new Promise((ok, falha) => {
      if (!/^image\//.test(arquivo.type || 'image/')) return falha(new Error('Escolha um arquivo de imagem.'));
      const url = URL.createObjectURL(arquivo);
      const img = new Image();
      img.onload = () => {
        const esc2 = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * esc2), h = Math.round(img.naturalHeight * esc2);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        ok(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não consegui abrir essa foto. Tente outra (JPG ou PNG).')); };
      img.src = url;
    });
  }

  // Folgas e bloqueios
  // ---------------------------------------------------------------
  // 12. BETA: atendimentos em sequência, lembretes, clientes,
  //     finanças, avaliações e conta
  // ---------------------------------------------------------------
  const estrelas = m => { const n = Math.round(num(m)); return '<span class="estrelas" aria-label="' + String(num(m)).replace('.', ',') + ' de 5">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>'; };
  const iniciais = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  const tagStatus = s => '<span class="st ' + esc(s) + '">' + (STATUS[s] || esc(s)) + '</span>';
  /** "hoje", "ontem", "há 23 dias" */
  const haDias = d => { const n = Math.round((Date.parse(hoje() + 'T12:00:00') - Date.parse(String(d).slice(0, 10) + 'T12:00:00')) / 864e5); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : 'há ' + n + ' dias'; };

  function mensagemAniversario(c) {
    const cfg = ME.config, nome = primeiroNome(c.nome), studio = ME.estabelecimento.nome_studio;
    if (sim(cfg.aniversario_ligado)) {
      return 'Feliz aniversário, ' + nome + '! ✨ Todo o carinho do ' + studio + ' para você.\n\nDe presente, você ganhou ' + num(cfg.aniversario_pct || 10) +
        '% de desconto em qualquer serviço neste mês. É só usar o cupom PARABENS ao agendar: ' + ME.link_agendamento;
    }
    return 'Feliz aniversário, ' + nome + '! ✨ Todo o carinho do ' + studio + ' para você. Que tal comemorar com um horário especial?';
  }

  // Foto privada (comprovante, antes ou depois) numa janelinha por cima de tudo
  async function verFotoPrivada(idArquivo, titulo) {
    let veu = $('fotoVeu');
    if (!veu) {
      veu = document.createElement('div'); veu.id = 'fotoVeu'; veu.className = 'sheet'; veu.style.zIndex = 36;
      veu.innerHTML = '<div class="in" role="dialog" aria-modal="true"></div>';
      veu.addEventListener('click', e => { if (e.target === veu || e.target.closest('[data-fechar-foto]')) veu.hidden = true; });
      document.body.appendChild(veu);
    }
    const inn = veu.firstChild;
    inn.innerHTML = '<h3>' + esc(titulo) + '</h3><div class="empty" style="margin-top:12px">Carregando a foto...</div>';
    veu.hidden = false;
    try {
      const r = await api('verFoto', { id_arquivo: idArquivo });
      if (/^data:application\/pdf/.test(r.foto)) {
        // Comprovante em PDF: abre ou baixa o arquivo
        const bin = atob(r.foto.split(',')[1]), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
        inn.innerHTML = '<h3>' + esc(titulo) + '</h3><p class="hint">Este comprovante veio em PDF.</p>' +
          '<div class="acts"><a class="go" href="' + url + '" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Abrir o PDF</a><a class="btn" href="' + url + '" download="comprovante.pdf">Baixar o PDF</a><button class="btn" data-fechar-foto>Fechar</button></div>';
        return;
      }
      inn.innerHTML = '<h3>' + esc(titulo) + '</h3><img src="' + r.foto + '" alt="" style="width:100%;border-radius:16px;margin-top:12px;display:block">' +
        '<div class="acts"><button class="go" data-salvar-foto>Salvar na galeria</button><button class="btn" data-fechar-foto>Fechar</button></div>';
      inn.querySelector('[data-salvar-foto]').onclick = () => salvarImagens([LumiMidias.arquivoDe(r.foto, titulo)]);   // v4 mídias
    } catch (e) { if (e.tipo !== 'sessao') inn.innerHTML = '<h3>' + esc(titulo) + '</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="btn" data-fechar-foto>Fechar</button></div>'; }
  }

  // ---------- Lembretes de amanhã (um toque cada) ----------
  async function desenharLembretes() {
    const amanha = somaDias(hoje(), 1), cx = $('lembretes');
    let lista;
    try { lista = (await semanaDe(segundaDe(amanha))).filter(a => a.data === amanha && a.status === 'confirmado'); }
    catch (e) { if (e.tipo !== 'sessao') { if ($('qLembN')) $('qLembN').textContent = 'Toque para ver'; erroComBotao(cx, e.message, desenharLembretes); } return; }
    if (P.tab !== 'hoje' || !$('qLembN')) return;
    const studio = ME.estabelecimento.nome_studio;
    const texto = a => 'Oi, ' + primeiroNome(a.cliente_nome) + '! Passando para lembrar do seu horário amanhã no ' + studio + ': ' + a.servico_nome + ' às ' + a.hora +
      (a.link_lembrete ? '. Até amanhã! ✨' : '. Se tiver algum imprevisto, me avise por aqui para eu liberar o horário. Até amanhã! ✨') + linhaLembrete(a) + linhaAnamnese(a);
    const contar = () => {   // no botão, só quem ainda precisa receber
      const falta = lista.filter(a => !a.lembrete_em && !a.presenca_em && temWhats(a.cliente_whatsapp)).length;
      const feitos = lista.filter(a => a.lembrete_em || a.presenca_em).length;
      if ($('qLembN')) {
        $('qLembN').textContent = !lista.length ? 'Ninguém amanhã' : falta ? falta + ' para enviar' : feitos ? 'Tudo enviado ✓' : 'Sem WhatsApp';
        $('qLembN').classList.toggle('tem', falta > 0);
      }
      $('jLembS').textContent = lista.length ? feitos + ' de ' + lista.length + (feitos === 1 ? ' enviado' : ' enviados') : '';
    };
    contar();
    cx.innerHTML = !lista.length ? '<div class="empty">Nenhuma cliente marcada para amanhã.</div>' :
      lista.map(a => '<div class="li"><div><b>' + esc(a.hora) + ' · ' + esc(a.cliente_nome) + '</b><small>' + esc(LumiOfertas.nomeServicos(a, true)) + (a.anamnese && a.anamnese.link ? tagAnamnese(a) : '') + '</small></div>' +
        (a.presenca_em ? '<em>Confirmou ✓</em>' : a.lembrete_em ? '<em>Enviado ✓</em>' : !temWhats(a.cliente_whatsapp) ? '<em>Sem WhatsApp</em>' : '<a href="' + esc(wa(a.cliente_whatsapp, texto(a))) + '" target="_blank" rel="noopener" data-lemb="' + esc(a.id_agendamento) + '">Lembrar</a>') + '</div>').join('');
    cx.querySelectorAll('[data-lemb]').forEach(b => b.addEventListener('click', () => {
      const ag = lista.find(x => x.id_agendamento === b.dataset.lemb);
      if (ag) ag.lembrete_em = 'agora';
      api('marcarLembrete', { id_agendamento: b.dataset.lemb }).catch(() => {});
      setTimeout(() => { const em = document.createElement('em'); em.textContent = 'Enviado ✓'; b.replaceWith(em); contar(); }, 400);
    }));
  }

  // ---------- Atendimentos em sequência ----------
  const AT = { lista: [], i: 0, fotos: {}, links: {}, fichas: {} };

  function abrirAtendimentos(doDia, unico) {
    AT.lista = (unico ? doDia : doDia.filter(a => ['cancelado', 'expirado', 'aguardando_pagamento'].indexOf(a.status) < 0)).slice().sort((a, b) => paraMin(a.hora) - paraMin(b.hora));
    AT.unico = !!unico;
    const primeira = AT.lista.findIndex(a => a.status === 'confirmado');
    AT.i = primeira >= 0 ? primeira : 0;
    mostrar('vAtend');
    desenharAt();
  }
  $('atSair').onclick = () => { limparCache(); abrirApp(); };

  function irProxima() {
    const prox = AT.lista.findIndex((a, k) => k > AT.i && a.status === 'confirmado');
    AT.i = prox >= 0 ? prox : AT.lista.length;
    desenharAt();
    window.scrollTo(0, 0);
  }

  function desenharAt() {
    const total = AT.lista.length;
    $('atTitulo').textContent = AT.unico ? 'Atendimento' : 'Atendimentos de hoje';
    $('atDots').innerHTML = AT.unico ? '' : AT.lista.map((a, k) => '<i class="' + (k === AT.i ? 'on' : a.status === 'concluido' ? 'ok' : a.status === 'faltou' ? 'x' : '') + '"></i>').join('');
    if (AT.i >= total) return desenharFimDoDia();
    const a = AT.lista[AT.i];
    $('atPasso').textContent = AT.unico ? fmtDia(a.data) : 'Cliente ' + (AT.i + 1) + ' de ' + total;
    const sinal = sinalVale(a), cobrar = num(a.valor_final) - (aproveita(a) ? num(a.sinal_valor) : sinal), semSinal = avisoSinal(a);   // v4.6: o sinal perdido aparece, mas não desconta
    const verComp = a.comprovante_id ? ' <button class="lnk" data-comp style="min-height:auto;padding:0 0 0 6px;font-size:13px">ver</button>' : '';
    const f = AT.fotos[a.id_agendamento] || (AT.fotos[a.id_agendamento] = {});
    const tile = (tipo, rot) => '<label class="foto" data-tipo="' + tipo + '"><b>' + rot + '</b>' +
      (f[tipo] ? '<img src="' + f[tipo] + '" alt="Foto de ' + rot.toLowerCase() + '">' : a['foto_' + tipo] ? '<span>Foto salva ✓<br><small>toque para ver ou trocar</small></span>' :
        '<span><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5L16 6.5h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg>Colocar foto</span>') +
      '<input type="file" accept="image/*" capture="environment" data-camera><input type="file" accept="image/*" data-galeria></label>';
    let acoes;
    if (a.status === 'confirmado') {
      acoes = '<button class="go" data-fin>Finalizar atendimento</button>' +
        '<div class="g2"><button class="btn red" data-faltou>Cliente faltou</button><button class="btn" data-pular>' + (AT.unico ? 'Voltar' : 'Pular por agora') + '</button></div>';
    } else if (a.status === 'concluido') {
      acoes = '<p class="obs" style="background:var(--gbg);color:var(--green);margin:0">Atendimento finalizado ✓</p>' +
        (AT.links[a.id_agendamento] ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(AT.links[a.id_agendamento]) + '">Enviar avaliação no WhatsApp</a>' : '') +
        '<button class="go" data-prox>' + (AT.unico ? 'Voltar ao painel' : 'Próxima cliente') + '</button>';
    } else {
      acoes = '<p class="obs" style="margin:0">Marcada como falta.</p><div class="g2"><button class="btn" data-desfazer>Desfazer</button><button class="go" data-prox>' + (AT.unico ? 'Voltar' : 'Próxima') + '</button></div>';
    }
    // Ordem: cliente → ficha (visitas e anamnese) → fotos → valor a cobrar → finalizar
    $('atCorpo').innerHTML = '<div class="at-card"><div class="at-head"><div class="hr">' + esc(a.hora) + ' · ' + dur(num(a.duracao_min)) + '</div>' +
      '<h3>' + esc(a.cliente_nome) + '</h3><p>' + esc(LumiOfertas.nomeServicos(a, true)) + '</p>' +
      (num(a.cliente_faltas) ? '<span class="falta">já faltou ' + num(a.cliente_faltas) + 'x</span>' : '') + '</div>' + LumiOfertas.htmlAt(a) +   // v4 agendamento
      '<div class="at-sec"><div id="atFicha"><span class="hint" style="margin:0;font-size:14px">Carregando a ficha...</span></div>' + botaoAnamneseAt(a) + '</div>' +
      '<div class="at-sec"><p class="at-dica">📸 ' + dicaFotos(f) + '</p><div class="fotos">' + tile('antes', 'Antes') + tile('depois', 'Depois') + '</div>' +
      ((f.antes || a.foto_antes) && (f.depois || a.foto_depois) ? '<button class="btn" data-montagem style="width:100%;margin-top:10px">Criar story do antes e depois</button>' : '') + '</div>' +
      '<div class="at-sec at-val"><div><span>' + ((a.itens || []).length > 1 ? 'Valor dos serviços' : 'Valor do serviço') + '</span><b>' + brl(a.valor_final) + '</b></div>' +
      (sinal ? '<div><span>Sinal pago</span><b>− ' + brl(sinal) + verComp + '</b></div>' : '') +
      (semSinal ? '<div' + (aproveita(a) ? '' : ' class="sn-off"') + '><span>Sinal ' + formaSinal(a) + '</span><b>' + (aproveita(a) ? '− ' : '') + brl(a.sinal_valor) + verComp + '</b></div><p class="sn-av">' + esc(semSinal) + '</p>' + caixinhasSinal(a) : '') +
      '<div class="cobrar"><span>' + (a.status === 'concluido' ? 'Cobrado da cliente' : 'Cobrar da cliente') + '</span><span>' + brl(a.status === 'concluido' && a.valor_recebido !== '' && a.valor_recebido != null ? num(a.valor_recebido) - sinal : cobrar) + '</span></div></div>' +
      '<div class="at-acts">' + acoes + (temWhats(a.cliente_whatsapp) ? '<button class="lnk" data-ficha>Ver ficha completa</button>' : '') + '</div></div>';
    const c = $('atCorpo');
    if (a.status === 'confirmado' && !a.inicio_atendimento) { a.inicio_atendimento = 'agora'; api('iniciarAtendimento', { id_agendamento: a.id_agendamento }).catch(() => {}); }
    carregarFichaAt(a);
    carregarAnamneseAt(a);
    c.querySelectorAll('.foto').forEach(l => {
      // v4.1.3: a dona escolhe entre a câmera e a galeria. São dois campos porque, em
      // alguns celulares Android, um campo só abre a galeria sem oferecer a câmera.
      const tipo = l.dataset.tipo, camera = l.querySelector('[data-camera]'), galeria = l.querySelector('[data-galeria]');
      l.addEventListener('click', ev => {
        if (ev.target === camera || ev.target === galeria) return;
        ev.preventDefault();
        const salva = a['foto_' + tipo];
        abrirSheet('<h3>Foto de ' + tipo + '</h3><div class="acts">' + (salva ? '<button class="btn" data-ver>Ver foto</button>' : '') +
          '<button class="go" data-tirar>' + (salva ? 'Tirar outra' : 'Tirar foto') + '</button><button class="btn" data-escolher>Escolher da galeria</button><button class="lnk" data-fechar>Fechar</button></div>');
        const s = $('sheetIn');
        if (salva) s.querySelector('[data-ver]').onclick = () => verFotoPrivada(salva, 'Foto de ' + tipo + ' · ' + a.cliente_nome);
        s.querySelector('[data-tirar]').onclick = () => { fecharSheet(); camera.click(); };
        s.querySelector('[data-escolher]').onclick = () => { fecharSheet(); galeria.click(); };
      });
      [camera, galeria].forEach(inp => inp.addEventListener('change', () => { if (inp.files && inp.files[0]) enviarFotoAt(a, tipo, inp.files[0]); }));
    });
    const on = (sel, fn) => { const b = c.querySelector(sel); if (b) b.onclick = fn; };
    on('[data-comp]', () => verFotoPrivada(a.comprovante_id, 'Comprovante do sinal · ' + a.cliente_nome));
    c.querySelectorAll('[data-sop]').forEach(b => b.onclick = () => { a.sinal_op = b.dataset.sop; const y = window.scrollY; desenharAt(); window.scrollTo(0, y); });
    on('[data-ficha]', () => abrirFicha(a.cliente_whatsapp));
    on('[data-anamnese]', () => abrirAnamnese(a.cliente_whatsapp, { nome: a.cliente_nome, ag: a }));
    on('[data-montagem]', () => montagemAntesDepois(a));
    on('[data-pular]', () => AT.unico ? sairAt() : irProxima());
    on('[data-prox]', () => AT.unico ? sairAt() : irProxima());
    on('[data-fin]', () => finalizar(a, r => { Object.assign(a, r.agendamento); if (r.link_avaliacao) AT.links[a.id_agendamento] = 'https://api.whatsapp.com/send?phone=' + r.whatsapp_cliente + '&text=' + encodeURIComponent(r.mensagem_avaliacao); desenharAt(); }));
    on('[data-faltou]', () => {
      abrirSheet('<h3>' + esc(primeiroNome(a.cliente_nome)) + ' faltou?</h3><p class="hint">O horário fica marcado como falta. Ela continua podendo agendar pelo link e, na próxima vez, recebe um recado educado lembrando de avisar com antecedência.</p>' +
        '<div class="acts"><button class="btn red" data-sim>Sim, marcar falta</button><button class="btn" data-fechar>Não, voltar</button></div>');
      $('sheetIn').querySelector('[data-sim]').onclick = async () => {
        carregando(true, 'Salvando...');
        try {
          const r = await api('mudarStatusAgendamento', { id_agendamento: a.id_agendamento, status: 'faltou' });
          a.status = 'faltou'; a.sinal_situacao = r.sinal_situacao || a.sinal_situacao; if (r.sinais_devolver) ME.sinais_devolver = r.sinais_devolver;   // v4.6
          fecharSheet(); carregando(false);
          toast(r.sinal_situacao === 'devolver' ? 'Marcada como falta. O sinal para devolver ficou no Início.' : r.sinal_situacao === 'retido' ? 'Marcada como falta. O sinal ficou com você.' : 'Marcada como falta.'); AT.unico ? sairAt() : irProxima();
        }
        catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
      };
    });
    on('[data-desfazer]', async () => {
      carregando(true, 'Salvando...');
      try {
        const r = await api('mudarStatusAgendamento', { id_agendamento: a.id_agendamento, status: 'confirmado' });
        a.status = 'confirmado'; if (r.sinal_situacao != null) a.sinal_situacao = r.sinal_situacao; if (r.sinais_devolver) ME.sinais_devolver = r.sinais_devolver;
        carregando(false); desenharAt();
      }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
    });
  }
  function sairAt() { limparCache(); abrirApp(); }

  async function carregarFichaAt(a) {
    const w = a.cliente_whatsapp;
    if (!pode('clientes') || !w) { if ($('atFicha')) $('atFicha').innerHTML = w ? '' : '<span class="hint" style="margin:0;font-size:14px">Cliente sem WhatsApp: não tem ficha.</span>'; return; }
    try {
      const r = AT.fichas[w] || (AT.fichas[w] = await api('fichaCliente', { whatsapp: w }));
      if (!$('atFicha') || AT.lista[AT.i] !== a) return;
      const anteriores = r.historico.filter(x => x.status === 'concluido' && x.id_agendamento !== a.id_agendamento);
      const ult = anteriores[0];
      $('atFicha').innerHTML = '<div class="at-val"><div><span>Visitas</span><b>' + (anteriores.length ? anteriores.length + ' atendimento(s)' : 'Primeira vez 🌟') + '</b></div>' +
        (ult ? '<div><span>Última vez</span><b>' + esc(fmtDMA(ult.data)) + ' · ' + esc(LumiOfertas.nomeServicos(ult)) + ' · ' + haDias(ult.data) + '</b></div>' : '') + '</div>' +
        (String(r.cliente.observacoes || '').trim() ? '<p class="obs" style="margin:10px 0 0;white-space:pre-line"><b>Observações:</b> ' + esc(r.cliente.observacoes) + '</p>' : '');
    } catch (e) { if ($('atFicha')) $('atFicha').innerHTML = ''; }
  }

  // v3.3c: as duas fotos do mesmo jeito (em pé com em pé, deitada com deitada) para a arte ficar certinha
  const nomeOri = o => o === 'retrato' ? 'em pé (retrato)' : 'deitada (paisagem)';
  function dicaFotos(f) {
    const o = f.antes_or || f.depois_or;
    if (f.antes_or && f.depois_or && f.antes_or !== f.depois_or) return '<b>Atenção:</b> uma foto está ' + nomeOri(f.antes_or) + ' e a outra ' + nomeOri(f.depois_or) + '. Tire de novo do mesmo jeito para a arte ficar perfeita.';
    if (o) return 'A primeira foto ficou ' + nomeOri(o) + '. Tire a outra <b>do mesmo jeito</b>, no mesmo lugar e com a mesma luz.';
    return 'Tire as duas fotos <b>do mesmo jeito</b>: as duas em pé (retrato) ou as duas deitadas (paisagem), no mesmo lugar e com a mesma luz.';
  }
  const orientacao = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth > i.naturalHeight ? 'paisagem' : 'retrato'); i.onerror = () => ok(''); i.src = src; });

  async function enviarFotoAt(a, tipo, arquivo) {
    const f = AT.fotos[a.id_agendamento];
    try {
      const b64 = await reduzirFoto(arquivo, 1200);
      f[tipo] = b64; f[tipo + '_or'] = await orientacao(b64); desenharAt();
      const outro = tipo === 'antes' ? 'depois' : 'antes';
      if (f[outro + '_or'] && f[outro + '_or'] !== f[tipo + '_or']) toast('A foto de ' + tipo + ' ficou ' + nomeOri(f[tipo + '_or']) + ' e a de ' + outro + ' ' + nomeOri(f[outro + '_or']) + '. Para a arte ficar perfeita, tire as duas do mesmo jeito.', 7000);
      carregando(true, 'Salvando a foto...');
      const r = await api('fotoAtendimento', { id_agendamento: a.id_agendamento, tipo: tipo, base64: b64 });
      a['foto_' + tipo] = r.id_arquivo;
      LumiMidias.fotoSalva(r);   // v4 mídias: atualiza a contagem e troca a foto do site, se for o caso
      carregando(false); toast('Foto de ' + tipo + ' salva ✓');
      desenharAt();
    } catch (e) { carregando(false); delete f[tipo]; delete f[tipo + '_or']; desenharAt(); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  /** Confirma o valor recebido e finaliza. Depois oferece mandar a avaliação no WhatsApp. */
  function finalizar(a, depois) {
    const sinal = sinalVale(a), semSinal = avisoSinal(a), perguntaSite = pode('site') && !!(a.foto_antes || a.foto_depois);   // v4 mídias
    const its = Array.isArray(a.itens) ? a.itens : [], libera = its.filter(i => i.tipo === 'combo' && i.id_compra)[0], jaPago = its.length && its.every(i => i.tipo === 'sessao');   // v4 agendamento
    abrirSheet('<h3>Finalizar atendimento</h3><p class="hint">' + esc(a.cliente_nome) + ' · ' + esc(LumiOfertas.nomeServicos(a, true)) + '</p>' +
      (semSinal ? '<div class="sn-fin" id="finSinal"></div>' : '') +
      '<div class="f"><label>Valor total do atendimento (R$)<input class="inp" id="finValor" type="text" inputmode="decimal" value="' + esc(String(num(a.valor_final).toFixed(2)).replace('.', ',')) + '"></label></div>' +
      (sinal ? '<p class="hint" style="margin:8px 0 0">Inclui o sinal de ' + brl(sinal) + ' já pago. Cobrar agora: <b>' + brl(num(a.valor_final) - sinal) + '</b>.</p>' : '') +
      (semSinal ? '<p class="hint" id="finCobrar" style="margin:8px 0 0"></p>' : '') +
      (jaPago ? '<p class="hint" style="margin:8px 0 0">Sessão de combo já pago: deixe 0,00, a não ser que ela tenha feito algo a mais.</p>' : libera ? '<p class="hint" style="margin:8px 0 0">Inclui o combo ' + esc(libera.combo) + '. Ao finalizar, as outras sessões ficam liberadas para ela.</p>' : '') +
      (pode('financas_mais') ? '<div class="mini-h">Como ela pagou?</div><div class="chips" id="finForma">' + FORMAS.map((f, i) => '<button type="button" class="opt' + (i ? '' : ' on') + '" data-forma="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' : '') +
      (perguntaSite ? '<label class="fin-site"><input type="checkbox" id="finSite"><span><b>' + esc(primeiroNome(a.cliente_nome)) + ' autorizou mostrar no site</b><small>O antes e depois entra no seu site' + (NICHO() === 'depilacao' ? ', sem o nome,' : '') + ' assim que você finalizar. Marque só se ela deixou.</small></span></label>' : '') +
      '<p class="err" id="finErro" style="margin-top:8px"></p><div class="acts"><button class="go" data-ok>Finalizar</button><button class="lnk" data-fechar>Voltar</button></div>');
    $('sheetIn').querySelectorAll('[data-forma]').forEach(b => b.onclick = () => { $('sheetIn').querySelectorAll('[data-forma]').forEach(x => x.classList.toggle('on', x === b)); });
    // v4.6: passou do limite de remarcações: valor cheio ou aproveitar o sinal
    const desenharSinalFin = () => {
      $('finSinal').innerHTML = '<div class="sn-lin' + (aproveita(a) ? '' : ' sn-off') + '"><span>Sinal ' + formaSinal(a) + '</span><b>' + brl(a.sinal_valor) + '</b></div><p class="sn-av">' + esc(avisoSinal(a)) + '</p>' + caixinhasSinal(a);
      sheetBotoes('[data-sop]', b => { a.sinal_op = b.dataset.sop; desenharSinalFin(); });
      const v = num(String($('finValor').value).replace(/[^\d,.-]/g, ''));
      $('finCobrar').innerHTML = aproveita(a) ? 'Inclui o sinal de ' + brl(a.sinal_valor) + ' já pago. Cobrar agora: <b>' + brl(Math.max(0, v - num(a.sinal_valor))) + '</b>.' : 'O sinal não entra na conta. Cobrar agora: <b>' + brl(v) + '</b>.';
    };
    if (semSinal) { desenharSinalFin(); $('finValor').addEventListener('input', desenharSinalFin); }
    $('sheetIn').querySelector('[data-ok]').onclick = async () => {
      const fb = $('sheetIn').querySelector('[data-forma].on'), forma = fb ? fb.dataset.forma : '';
      const v = num(String($('finValor').value).replace(/[^\d,.-]/g, ''));
      if (!temNumero($('finValor').value) || !(v >= 0)) { $('finErro').textContent = 'Digite o valor (se foi cortesia, digite 0).'; return; }
      const site = perguntaSite ? { autoriza_site: $('finSite').checked } : {};   // v4 mídias
      carregando(true, 'Finalizando...');
      try {
        const r = await api('finalizarAtendimento', Object.assign({ id_agendamento: a.id_agendamento, valor_recebido: v }, forma ? { forma_pagamento: forma } : {}, podeAproveitar(a) ? { sinal: aproveita(a) ? 'aproveitar' : 'cheio' } : {}, site));
        carregando(false); limparCache();
        if (r.publicar) LumiMidias.publicar();   // v4 mídias: coloca no site por trás, sem a dona esperar
        const extra = LumiOfertas.depoisDeFinalizar(r);   // v4 agendamento: avisar a próxima cliente e combo completo
        const entrou = forma === 'depois' && v ? brl(v) + ' ficou em Contas em aberto (Finanças).' : v ? brl(v) + ' entrou no seu recebido.' : 'Sem valor a receber hoje.';
        if (r.link_avaliacao || extra) {
          const link = r.link_avaliacao ? 'https://api.whatsapp.com/send?phone=' + r.whatsapp_cliente + '&text=' + encodeURIComponent(r.mensagem_avaliacao) : '';
          abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Atendimento finalizado</h3><p class="hint">' + entrou + '</p>' +
            (link ? '<p class="hint" style="margin-top:0">Peça a avaliação agora: o WhatsApp abre com a mensagem e o link prontos. É só tocar em Enviar.</p>' : '') + '</div>' + extra +
            '<div class="acts">' + (link ? '<a class="btn wa" href="' + esc(link) + '" target="_blank" rel="noopener" data-env>Enviar avaliação no WhatsApp</a>' : '') + '<button class="btn" data-cont>Continuar</button></div>');
          const seguir = () => { fecharSheet(); depois(r); };
          // Com o aviso da próxima cliente na tela, ela não fecha sozinha: são duas mensagens para mandar
          if (link && !r.proxima) $('sheetIn').querySelector('[data-env]').addEventListener('click', () => setTimeout(seguir, 600));
          $('sheetIn').querySelector('[data-cont]').onclick = seguir;
        } else { fecharSheet(); toast('Atendimento finalizado. ' + entrou); depois(r); }
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') $('finErro').textContent = e.message; }
    };
  }

  function desenharFimDoDia() {
    const feitos = AT.lista.filter(a => a.status === 'concluido'), faltas = AT.lista.filter(a => a.status === 'faltou');
    const pend = AT.lista.filter(a => a.status === 'confirmado');
    $('atPasso').textContent = 'Fim da lista';
    $('atCorpo').innerHTML = '<div class="at-card"><div class="fim"><div class="ok">✓</div><h3>' + (pend.length ? 'Você chegou ao fim da lista' : 'Atendimentos do dia concluídos!') + '</h3>' +
      '<div class="kv" style="margin-top:16px"><div><span>Atendidas</span><b>' + feitos.length + '</b></div><div><span>Faltas</span><b>' + faltas.length + '</b></div><div><span>Recebido</span><b>' + brl(feitos.reduce((t, a) => t + num(a.valor_recebido || a.valor_final), 0)) + '</b></div></div>' +
      (pend.length ? '<p class="hint">' + pend.length + ' cliente(s) que você pulou ainda estão abertas.</p><button class="btn" data-volta style="width:100%">Voltar para quem pulei</button>' : '') +
      '<button class="go" data-sair style="margin-top:10px">Voltar ao painel</button></div></div>';
    $('atCorpo').querySelector('[data-sair]').onclick = sairAt;
    const v = $('atCorpo').querySelector('[data-volta]');
    if (v) v.onclick = () => { AT.i = AT.lista.findIndex(a => a.status === 'confirmado'); desenharAt(); };
  }

  // ---------- Clientes ----------
  const CL = { lista: null, filtro: 'todas' };
  const FILTROS_CL = [['todas', 'Todas'], ['faltaram', 'Faltaram'], ['desmarcaram', 'Desmarcaram'], ['aniversario', 'Aniversário no mês'], ['obs', 'Com observação'], ['bloqueadas', 'Bloqueadas']];
  function filtroCl(f) {
    const mes = hoje().slice(5, 7);
    return c => f === 'bloqueadas' ? !!c.bloqueada : f === 'faltaram' ? c.faltas > 0 : f === 'desmarcaram' ? c.cancelamentos > 0 : f === 'aniversario' ? String(c.nascimento).slice(5, 7) === mes : f === 'obs' ? c.tem_obs : true;
  }
  async function desenharClientes(forcar) {
    if (abaTrancada('clientes', 'tClientes', 'tvClientes')) return;
    if (!CL.lista || forcar) {
      $('cLista').innerHTML = '<div class="empty">Carregando...</div>';
      try { CL.lista = (await api('clientes')).clientes; } catch (e) { if (e.tipo !== 'sessao') erroComBotao($('cLista'), e.message, () => desenharClientes(true)); return; }
    }
    $('cFiltros').innerHTML = FILTROS_CL.filter(f => f[0] !== 'bloqueadas' || CL.filtro === f[0] || CL.lista.some(filtroCl(f[0]))).map(f => '<button type="button" class="opt' + (CL.filtro === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + ' (' + CL.lista.filter(filtroCl(f[0])).length + ')</button>').join('');
    const q = $('cBusca').value.trim().toLowerCase(), qd = soDig(q);
    const lista = CL.lista.filter(filtroCl(CL.filtro)).filter(c => !q || String(c.nome).toLowerCase().indexOf(q) >= 0 || (qd && soDig(c.whatsapp).indexOf(qd) >= 0));
    const dica = CL.filtro === 'desmarcaram' ? '<p class="hint" style="margin-top:0">Clientes que já cancelaram algum horário. Vale ficar de olho e mandar o lembrete na véspera.</p>' :
      CL.filtro === 'faltaram' ? '<p class="hint" style="margin-top:0">Clientes que já faltaram. Elas recebem um recado educado quando agendam de novo.</p>' : '';
    $('cLista').innerHTML = dica + (lista.length ? lista.map(c => '<button type="button" class="cli" data-w="' + esc(c.whatsapp) + '"><span class="av" aria-hidden="true">' + esc(iniciais(c.nome)) + '</span>' +
      '<div><b>' + esc(c.nome) + (c.bloqueada ? '<span class="falta bloq-tag">bloqueada</span>' : '') + (c.faltas ? '<span class="falta">faltou ' + c.faltas + 'x</span>' : '') + (c.cancelamentos ? '<span class="falta" style="background:var(--off);color:var(--mute)">desmarcou ' + c.cancelamentos + 'x</span>' : '') + '</b>' +
      '<span>' + fone(c.whatsapp) + ' · ' + c.total_agendamentos + ' agendamento(s)' + (c.ultima_visita ? ' · última ' + fmtDM(c.ultima_visita) : '') + '</span></div>' +
      '<em>' + brl(c.gasto) + '<small>no total</small></em></button>').join('') : '<div class="empty">' + (CL.lista.length ? 'Nenhuma cliente neste filtro.' : 'Suas clientes aparecem aqui depois do primeiro agendamento.') + '</div>');
    $('cLista').querySelectorAll('[data-w]').forEach(b => b.onclick = () => abrirFicha(b.dataset.w));
  }
  $('cBusca').addEventListener('input', () => desenharClientes());
  $('cFiltros').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { CL.filtro = b.dataset.f; desenharClientes(); } });

  async function abrirFicha(whats) {
    if (!pode('clientes')) return mostrarTrava('clientes');
    abrirSheet('<h3>Ficha da cliente</h3><div class="empty" style="margin-top:12px">Carregando...</div>');
    let r;
    try { r = await api('fichaCliente', { whatsapp: whats }); } catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Ficha da cliente</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    AT.fichas[whats] = r;
    const c = r.cliente, s = r.resumo;
    abrirSheet('<h3>' + esc(c.nome) + '</h3><p class="hint" style="margin:2px 0 0">' + fone(c.whatsapp) + (c.nascimento ? ' · aniversário ' + fmtDM(c.nascimento) : '') + '</p>' +
      (function () { const u = r.historico.filter(x => x.status === 'concluido')[0]; return u ? '<p class="hint" style="margin:2px 0 0">Último procedimento: <b>' + esc(LumiOfertas.nomeServicos(u)) + '</b> · ' + esc(fmtDMA(u.data)) + ' · ' + haDias(u.data) + '</p>' : ''; })() +
      '<div class="kv"><div><span>Atendimentos</span><b>' + s.atendimentos + '</b></div><div><span>Gasto total</span><b>' + brl(s.gasto) + '</b></div><div><span>Faltas · desmarcou</span><b>' + s.faltas + ' · ' + s.cancelamentos + '</b></div></div>' +
      '<a class="btn wa" href="' + esc(wa(c.whatsapp, 'Oi, ' + primeiroNome(c.nome) + '!')) + '" target="_blank" rel="noopener">Chamar no WhatsApp</a>' +
      '<button class="btn" data-anamnese style="width:100%;margin-top:8px">Ficha de anamnese</button>' + LumiOfertas.htmlFicha(r) + htmlBloqueio(r.bloqueio) +   // v4 agendamento: combos dela
      '<div class="f" style="margin-top:16px"><label>Nome<input class="inp" id="fiNome" type="text" maxlength="80" value="' + esc(c.nome) + '"></label>' +
      '<label>Data de nascimento<input class="inp" id="fiNasc" type="date" value="' + esc(c.nascimento) + '"></label>' +
      '<label>Observações (só você vê)<textarea class="inp" id="fiObs" maxlength="3000" placeholder="Ex.: alergia a cola, prefere curvatura C, gosta de silêncio...">' + esc(c.observacoes || '') + '</textarea></label>' +
      '<p class="err" id="fiErro"></p><button class="go" data-salvar>Salvar ficha</button></div>' +
      '<div class="sec"><h3>Histórico</h3></div><div class="hist">' + (r.historico.length ? r.historico.map(a => '<div><div><b>' + esc(fmtDMA(a.data)) + ' · ' + esc(a.hora) + '</b><br><span>' + esc(LumiOfertas.nomeServicos(a)) + '</span>' +
        (a.foto_antes || a.foto_depois ? '<div class="thumbs">' + (a.foto_antes ? '<button type="button" data-foto="' + esc(a.foto_antes) + '" data-rot="Antes · ' + esc(fmtDM(a.data)) + '">Antes</button>' : '') + (a.foto_depois ? '<button type="button" data-foto="' + esc(a.foto_depois) + '" data-rot="Depois · ' + esc(fmtDM(a.data)) + '">Depois</button>' : '') + (a.foto_antes && a.foto_depois ? '<button type="button" data-ad="' + esc(a.id_agendamento) + '">Story</button>' : '') + '</div>' : '') +
        '</div><div style="text-align:right">' + brl(a.valor_recebido || a.valor_final) + '<br>' + tagStatus(a.status) + '</div></div>').join('') : '<span>Sem histórico.</span>') + '</div>' +
      (r.avaliacoes.length ? '<div class="sec"><h3>Avaliações dela</h3></div>' + r.avaliacoes.map(v => '<div class="av-it' + (v.media < 3 ? ' baixa' : '') + '"><div class="t"><b>' + esc(v.servico_nome) + '</b>' + estrelas(v.media) + '</div>' + (v.comentario ? '<p>“' + esc(v.comentario) + '”</p>' : '') + '</div>').join('') : '') +
      '<div class="acts">' + ($('vApp').hidden ? '' : '<button class="btn red" data-excluir>Excluir cliente</button>') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    if (el.querySelector('[data-excluir]')) el.querySelector('[data-excluir]').onclick = () => excluirCliente(c);   // v4.2
    el.querySelectorAll('[data-foto]').forEach(b => b.onclick = () => verFotoPrivada(b.dataset.foto, b.dataset.rot));
    el.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => { const a = r.historico.filter(x => x.id_agendamento === b.dataset.ad)[0]; if (a) montagemAntesDepois(a); });
    el.querySelector('[data-anamnese]').onclick = () => abrirAnamnese(c.whatsapp, { nome: c.nome });
    LumiOfertas.ligarFicha(el, r, () => abrirFicha(whats));   // v4 agendamento
    const bq = el.querySelector('[data-bloquear]');
    if (bq) bq.onclick = () => {
      if (bq.dataset.bloquear === 'nao') return bloquearCliente(c, false, whats);
      if (!bq.dataset.conf) { bq.dataset.conf = '1'; bq.textContent = 'Toque de novo para bloquear ' + primeiroNome(c.nome); return; }
      bloquearCliente(c, true, whats);
    };
    el.querySelector('[data-salvar]').onclick = async () => {
      carregando(true, 'Salvando...');
      try {
        await api('salvarObsCliente', { whatsapp: c.whatsapp, nome: $('fiNome').value, nascimento: $('fiNasc').value, observacoes: $('fiObs').value });
        carregando(false); toast('Ficha salva ✓'); CL.lista = null; delete AT.fichas[whats];
        if (P.tab === 'clientes' && $('vApp').hidden === false) desenharClientes(true);
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') $('fiErro').textContent = e.message; }
    };
  }

  // ---------- Bloquear cliente (manual ou por faltas) ----------
  const nFaltas = n => n + (n === 1 ? ' falta' : ' faltas');
  function htmlBloqueio(b) {
    if (!b) return '';
    if (b.bloqueada) {
      const motivo = b.manual ? 'Você bloqueou esta cliente' + (b.desde ? ' em ' + fmtDM(b.desde.slice(0, 10)) : '') + '.'
        : 'Ela chegou a ' + nFaltas(b.limite) + '.';
      return '<div class="bloq on"><b>Bloqueada no link</b><span>' + esc(motivo) + ' Ela não consegue agendar pelo link, só falando com você no WhatsApp.</span>' +
        '<button class="btn" type="button" data-bloquear="nao">Desbloquear</button></div>';
    }
    if (!b.limite) return '<div class="bloq"><span>As faltas não bloqueiam ninguém no seu studio. Você pode mudar em Ajustes > Regras da agenda.</span><button class="lnk" type="button" data-bloquear="sim">Bloquear esta cliente agora</button></div>';
    return '<div class="bloq"><span>' + (b.faltas_contando ? 'Faltas que contam para o bloqueio: ' + b.faltas_contando + ' de ' + b.limite + '. ' : '') +
      'Com ' + nFaltas(b.limite) + ', a cliente não consegue mais agendar pelo link.</span><button class="lnk" type="button" data-bloquear="sim">Bloquear esta cliente agora</button></div>';
  }
  async function bloquearCliente(c, bloquear, whats) {
    carregando(true, bloquear ? 'Bloqueando...' : 'Desbloqueando...');
    try {
      const r = await api('bloquearCliente', { whatsapp: c.whatsapp, bloquear: bloquear, motivo: bloquear ? 'Bloqueada pela profissional' : '' });
      carregando(false); toast(r.mensagem, 4500); CL.lista = null; delete AT.fichas[whats];
      abrirFicha(whats);
      if (P.tab === 'clientes' && !$('vApp').hidden) desenharClientes(true);
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  // ---------- v4.2: Excluir cliente e zerar agendamentos (não têm volta) ----------
  const linRes = (t, v, cl) => '<div><span>' + t + '</span><b' + (cl ? ' class="' + cl + '"' : '') + '>' + v + '</b></div>';
  const nDe = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  function avisosExclusao(r) {
    return (r.futuros ? '<p class="obs" style="margin:12px 0 0"><b>' + nDe(r.futuros, 'horário ainda vai acontecer', 'horários ainda vão acontecer') + ':</b> ' +
      r.proximos.map(a => esc(fmtDM(a.data)) + ' às ' + esc(a.hora) + ' (' + esc(primeiroNome(a.cliente_nome)) + ')').join(', ') + (r.futuros > r.proximos.length ? ' e mais ' + (r.futuros - r.proximos.length) : '') +
      '. O sistema não avisa a cliente: fale com ela antes.</p>' : '') +
      (r.sinal_futuro ? '<p class="obs" style="margin:10px 0 0"><b>' + brl(r.sinal_futuro) + ' de sinal já pago</b> nesses horários. O dinheiro não volta sozinho: se for devolver, faça pelo seu banco ou pelo Mercado Pago antes de apagar.</p>' : '');
  }
  /** Depois de apagar: nada do que foi apagado pode ficar na memória deste aparelho. */
  async function recarregarDepoisDeApagar() {
    limparCache(); CL.lista = null; MN.clientes = null; AT.fichas = {}; ANA.cache = {}; NT.lista = null; LumiOfertas.mudou();
    try { await buscarTudo(); aplicarEstudio(); trocarAba(P.tab); } catch (e) { /* a próxima atualização traz */ }
  }
  function erroAoAbrir(titulo, e) {
    if (e.tipo !== 'sessao') abrirSheet('<h3>' + titulo + '</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
  }

  async function excluirCliente(c, recado) {
    const titulo = 'Excluir ' + esc(c.nome) + '?';
    abrirSheet('<h3>' + titulo + '</h3><div class="empty" style="margin-top:12px">Conferindo o que ela tem...</div>');
    let r;
    try { r = (await api('excluirCliente', { whatsapp: c.whatsapp, conferir: true })).resumo; } catch (e) { return erroAoAbrir(titulo, e); }
    abrirSheet('<h3>' + titulo + '</h3>' + (recado ? '<p class="err">' + esc(recado) + '</p>' : '') + '<p class="hint">Isto apaga para sempre a cliente e tudo o que é dela no seu studio.</p>' +
      '<div class="res" style="margin-top:8px">' + linRes('Agendamentos', r.agendamentos) + (r.combos ? linRes('Combos comprados', r.combos) : '') +
      (r.fichas ? linRes('Fichas de anamnese', r.fichas) : '') + (r.avaliacoes ? linRes('Avaliações', r.avaliacoes) : '') + (r.no_site ? linRes('Antes e depois no site', r.no_site) : '') +
      (r.recebido ? linRes('Sai das suas Finanças', brl(r.recebido), 'red') : '') + (r.em_aberto ? linRes('Ela ainda te deve', brl(r.em_aberto), 'red') : '') + '</div>' + avisosExclusao(r) +
      (r.combos_com_sessao ? '<p class="obs" style="margin:10px 0 0">Ela tem combo com sessão para fazer, que também some.</p>' : '') +
      (r.bloqueada ? '<p class="obs" style="margin:10px 0 0">Ela está bloqueada. Depois de excluída, o bloqueio some e ela volta a conseguir agendar pelo link.</p>' : '') +
      '<div class="acts"><button class="btn red" data-sim>Excluir para sempre</button><button class="btn" data-nao>Voltar</button></div>');
    const el = $('sheetIn');
    el.querySelector('[data-nao]').onclick = () => abrirFicha(c.whatsapp);
    el.querySelector('[data-sim]').onclick = async () => {
      carregando(true, 'Excluindo...');
      try {
        const x = await api('excluirCliente', { whatsapp: c.whatsapp, confirmacao: 'EXCLUIR', vistos: r.agendamentos, vistos_futuros: r.futuros });
        await recarregarDepoisDeApagar();
        carregando(false); fecharSheet(); toast(x.mensagem, 4500);
      } catch (e) {
        carregando(false);
        if (e.tipo === 'mudou') return excluirCliente(c, e.message);
        erroAoAbrir(titulo, e);
      }
    };
  }

  async function abrirZerar(recado) {
    const titulo = 'Zerar agendamentos';
    abrirSheet('<h3>' + titulo + '</h3><div class="empty" style="margin-top:12px">Contando...</div>');
    let r;
    try { r = (await api('zerarAgendamentos', { conferir: true })).resumo; } catch (e) { return erroAoAbrir(titulo, e); }
    if (!r.agendamentos && !r.combos) { abrirSheet('<h3>' + titulo + '</h3><p class="hint">Sua agenda já está vazia. Não há nada para apagar.</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    abrirSheet('<h3>' + titulo + '</h3>' + (recado ? '<p class="err">' + esc(recado) + '</p>' : '') + '<p class="hint">Apaga para sempre <b>todos</b> os agendamentos do studio, os passados e os futuros.</p>' +
      '<div class="res" style="margin-top:8px">' + linRes('Agendamentos', r.agendamentos) + linRes('Já atendidos', r.atendidos) + linRes('Ainda vão acontecer', r.futuros, r.futuros ? 'red' : '') +
      linRes('Sai das suas Finanças', '<span id="zeSai" style="color:inherit">' + brl(r.sai_sem_combos) + '</span>', 'red') + (r.em_aberto ? linRes('Contas em aberto que somem', '<span id="zeAberto" style="color:inherit">' + brl(r.aberto_sem_combos) + '</span>', 'red') : '') + '</div>' + avisosExclusao(r) +
      '<p class="hint" style="margin:12px 0 0"><b>Também sai:</b> o histórico, as faltas, as notificações, os comprovantes e as fotos dos atendimentos' + (r.no_site_sem_nota ? ', e do seu site ' + nDe(r.no_site_sem_nota, 'antes e depois sem avaliação', 'antes e depois sem avaliação') : '') + '.</p>' +
      '<p class="hint" style="margin:6px 0 0"><b>Continua:</b> clientes, observações, fichas de anamnese, avaliações respondidas, serviços, preços e configurações.</p>' +
      (r.combos ? '<label class="fin-site"><input type="checkbox" id="zeCombos"><span><b>Apagar também os combos vendidos (' + r.combos + ')</b><small>Sem marcar, os combos pagos continuam valendo, com as sessões já feitas contadas, e o valor deles fica nas Finanças.</small></span></label>' : '') +
      '<div class="f" style="margin-top:14px"><label>Para confirmar, digite ZERAR<input class="inp" id="zePalavra" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"></label></div>' +
      '<div class="acts"><button class="btn red" data-sim disabled>Zerar agendamentos</button><button class="lnk" data-fechar>Desistir</button></div>');
    const el = $('sheetIn'), ck = $('zeCombos'), bt = el.querySelector('[data-sim]');
    const olhar = () => { bt.disabled = $('zePalavra').value.trim().toUpperCase() !== 'ZERAR' || !(r.agendamentos || (ck && ck.checked)); };
    $('zePalavra').addEventListener('input', olhar);
    if (ck) ck.addEventListener('change', () => { $('zeSai').textContent = brl(ck.checked ? r.sai_com_combos : r.sai_sem_combos); if ($('zeAberto')) $('zeAberto').textContent = brl(ck.checked ? r.em_aberto : r.aberto_sem_combos); olhar(); });
    bt.onclick = async () => {
      const combos = !!(ck && ck.checked);
      carregando(true, 'Fazendo a cópia de segurança e apagando... Pode levar 1 minuto.');
      try {
        await api('zerarAgendamentos', { confirmacao: 'ZERAR', combos: combos, vistos: r.agendamentos, vistos_futuros: r.futuros });
        await recarregarDepoisDeApagar();
        carregando(false);
        abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Agendamentos zerados</h3><p class="hint">' + nDe(r.agendamentos, 'agendamento apagado', 'agendamentos apagados') + '. Sua agenda está vazia e pronta para começar.</p></div><div class="acts"><button class="go" data-pronto>Pronto</button></div>');
        $('sheetIn').querySelector('[data-pronto]').onclick = () => location.reload();   // recarrega: as fotos apagadas saem de todas as telas
      } catch (e) {
        carregando(false);
        if (e.tipo === 'mudou') return abrirZerar(e.message);
        erroAoAbrir(titulo, e);
      }
    };
  }

  // ---------- v2.2: Ficha de anamnese ----------
  //  As perguntas ficam em ../anamnese/fichas.js (o mesmo arquivo da página da cliente).
  //  Aqui a dona: baixa a ficha pronta, liga o preenchimento online, escolhe as perguntas
  //  e vê a ficha da cliente compilada (sem arquivo pesado), por cima do atendimento.
  const ANA = { cache: {}, atual: null };
  const anaLigada = () => !!ME && sim(ME.config.anamnese_ligada) && pode('anamnese_online');
  const fmtHora = s => String(s || '').slice(11, 16);
  function idade(nasc) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(nasc || ''))) return '';
    const h = hoje(); let a = +h.slice(0, 4) - +nasc.slice(0, 4);
    if (h.slice(5) < nasc.slice(5)) a--;
    return a > 0 && a < 120 ? a + ' anos' : '';
  }
  /** Perguntas que a dona escolheu (cheia = todas, se ela nunca mexeu). */
  function perguntasEscolhidas(tipo, cheia) {
    let o = {};
    try { o = JSON.parse((ME.config && ME.config.anamnese_perguntas) || '{}') || {}; } catch (e) { o = {}; }
    const l = Array.isArray(o[tipo]) ? o[tipo] : [];
    return l.length || !cheia ? l.slice() : FX.perguntasDaCliente(tipo);
  }
  /** Tipos de ficha que os serviços da dona usam (cílios, sobrancelha, depilação ou estética). */
  function tiposDosServicos() {
    const m = ME.anamnese_servicos || {}, r = [];
    (ME.servicos || []).forEach(s => (m[s.id_servico] || []).forEach(t => { if (r.indexOf(t) < 0) r.push(t); }));
    return r;
  }
  const servicosDoTipo = t => (ME.servicos || []).filter(s => ((ME.anamnese_servicos || {})[s.id_servico] || []).indexOf(t) >= 0).map(s => s.nome);

  /** Passo do assistente: quais perguntas entram na ficha de um tipo. */
  function perguntasAna(tipo) {
    return {
      g: 'anamnese', titulo: 'Quais perguntas entram na ficha de ' + NOME_TIPO[tipo].toLowerCase() + '?',
      dica: () => { const sv = servicosDoTipo(tipo); return 'Toque para tirar ou colocar. O termo de consentimento e a assinatura sempre vão.' + (sv.length ? ' Vale para: ' + sv.filter((n, i) => sv.indexOf(n) === i).join(', ') + '.' : ''); },
      html: d => '<div class="ana-perg">' + FX.secoesEscolhidas(tipo, null, false).map(s => '<h5>' + esc(s.titulo) + '</h5><div class="chips">' +
        s.perguntas.map(p => opt(p.k, esc(p.c || p.t), d.anaPerg[tipo].indexOf(p.k) >= 0)).join('') + '</div>').join('') + '</div>' +
        '<div class="acts g2"><button type="button" class="btn" data-v="__todas">Marcar todas</button><button type="button" class="btn" data-v="__nenhuma">Desmarcar todas</button></div>',
      tocar: (d, v) => {
        const l = d.anaPerg[tipo];
        if (v === '__todas') d.anaPerg[tipo] = FX.perguntasDaCliente(tipo);
        else if (v === '__nenhuma') d.anaPerg[tipo] = [];
        else { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); }
        return 'redesenhar';
      },
      erro: d => d.anaPerg[tipo].length ? '' : 'Deixe pelo menos uma pergunta.',
      prox: d => proxAna(d, tipo)
    };
  }
  function proxAna(d, atual) {
    const i = atual ? d.anaTipos.indexOf(atual) : -1;
    const t = d.anaTipos[i + 1];
    return t ? 'ana_' + t : 'resumo';
  }

  /** Link da ficha pronta (ou preenchida) no tema do site da dona. Os dados vão depois do #,
   *  que fica só no aparelho: o GitHub não recebe nada. */
  function linkImprimir(tipo, extra) {
    const e = ME.estabelecimento, c = ME.config;
    const d = Object.assign({ tipo: tipo, studio: e.nome_studio, pessoa: e.nome_pessoa, frase: c.frase_destaque || '',
      plano: e.plano, modelo: e.modelo, cor: e.cor, perguntas: perguntasEscolhidas(tipo, false) }, extra || {});
    return new URL('../anamnese/imprimir.html', location.href).href + '#' + encodeURIComponent(JSON.stringify(d));
  }

  /** Link para a cliente confirmar, remarcar ou cancelar (planos pagos). */
  function linhaLembrete(a) {
    return a.link_lembrete ? '\n\n👉 Toque para *confirmar sua presença*, remarcar ou cancelar: ' + a.link_lembrete : '';
  }

  /** Frase que entra no lembrete do WhatsApp, conforme o serviço agendado. */
  function linhaAnamnese(a) {
    const x = a.anamnese;
    if (!x || !x.link) return '';
    const falta = x.tipos.filter(t => x.tem.indexOf(t) < 0);
    if (falta.length) return '\n\n✨ Antes do seu horário, preencha sua ficha de anamnese de ' + falta.map(t => NOME_TIPO[t].toLowerCase()).join(' e ') + '. Leva uns 3 minutinhos: ' + x.link;
    return '\n\n✨ Nós já temos a sua ficha de anamnese. Caso queira conferir ou mudar algo, fique à vontade neste link: ' + x.link;
  }
  function tagAnamnese(a) {
    const x = a.anamnese; if (!x || !x.tipos.length) return '';
    return x.tipos.some(t => x.tem.indexOf(t) < 0) ? '<span class="tag-ana">ficha pendente</span>' : '<span class="tag-ana ok">ficha ✓</span>';
  }

  // Ajustes > Ficha de anamnese
  function abrirHubAnamnese() {
    const lig = anaLigada(), usa = tiposDosServicos();
    const linhas = [['Situação', lig ? 'Ligada' : 'Desligada']];
    if (lig) {
      linhas.push(['Quando', '1ª vez de cada tipo; depois ela só confere']);
      linhas.push(['Link', 'Vai no lembrete da véspera']);
    }
    (usa.length ? usa : []).forEach(t => linhas.push(['Ficha de ' + NOME_TIPO[t].toLowerCase(), servicosDoTipo(t).filter((n, i, l) => l.indexOf(n) === i).join(', ')]));
    if (!usa.length) linhas.push(['Serviços', 'Nenhum serviço de ' + nomesFichas().replace(' e ', ' ou ') + ' encontrado']);
    abrirSheet('<h3>Ficha de anamnese</h3><p class="hint">Fichas prontas de ' + nomesFichas() + ', com as cores e as letras do seu ' + (temSite() && temModelo() ? 'site' : 'link') + '.</p>' +
      '<p class="mini-h">Baixar para imprimir</p><div class="baixar2">' + NX.de(NICHO()).fichas.map(t => '<a class="btn" target="_blank" rel="noopener" href="' + esc(linkImprimir(t)) + '">' + NOME_TIPO[t] + '<small>PDF ou impressão</small></a>').join('') + '</div>' +
      '<p class="hint" style="margin:8px 0 0;font-size:13px">Abre a ficha pronta. Lá, toque em "Baixar PDF" e escolha salvar em PDF ou imprimir.</p>' +
      '<p class="mini-h">Preenchimento online</p>' + (!pode('anamnese_online') ? htmlTrava('anamnese_online') + '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>' :
      '<div class="res">' + linhas.map(l => '<div><span>' + esc(l[0]) + '</span><b>' + esc(l[1]) + '</b></div>').join('') + '</div>' +
      '<p class="hint" style="margin:10px 0 0;font-size:13px">Dado de saúde (LGPD): a cliente aceita o termo antes de enviar, só você vê as respostas no painel e ela pode apagar a ficha pelo próprio link.</p>' +
      '<div class="acts"><button class="go" data-config>' + (lig ? 'Mudar perguntas ou desligar' : 'Ligar o preenchimento online') + '</button><button class="lnk" data-fechar>Fechar</button></div>'));
    const cfgBt = $('sheetIn').querySelector('[data-config]');
    if (cfgBt) cfgBt.onclick = () => { fecharSheet(); abrirAssistente('anamnese', false); };
  }

  // Botão da ficha dentro do atendimento (abre por cima, sem fechar o atendimento)
  function botaoAnamneseAt(a) {
    const x = a.anamnese || { tipos: [], tem: [], todas: [] };
    const tipos = x.tipos.length ? x.tipos : x.todas;
    if (!tipos.length) return '';
    const ok = tipos.every(t => x.todas.indexOf(t) >= 0);
    const ic = '<i class="ic"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"/></svg></i>';
    return '<button type="button" class="at-ana" data-anamnese id="atAna">' + ic + '<div><b>Ficha de anamnese · ' + tipos.map(t => NOME_TIPO[t]).join(' e ') + '</b>' +
      '<small id="atAnaTxt">' + (ok ? 'Respondida ✓ · toque para ver' : 'Ainda não respondeu' + (anaLigada() ? ' · toque para mandar o link' : '')) + '</small></div></button>';
  }
  /** Busca a ficha por trás e avisa no botão se há pontos de atenção. */
  async function carregarAnamneseAt(a) {
    const x = a.anamnese; if (!x || !(x.tipos.length ? x.tipos : x.todas).some(t => x.todas.indexOf(t) >= 0)) return;
    try {
      const r = await fichaAna(a.cliente_whatsapp);
      if (AT.lista[AT.i] !== a || !$('atAna')) return;
      const tipos = x.tipos.length ? x.tipos : x.todas;
      const n = r.fichas.filter(f => f.respondida && tipos.indexOf(f.tipo) >= 0).reduce((t, f) => t + FX.pontosDeAtencao(f.tipo, f.respostas).length, 0);
      if (n) { $('atAna').classList.add('alerta'); $('atAnaTxt').textContent = n + (n > 1 ? ' pontos' : ' ponto') + ' de atenção · toque para ver'; }
    } catch (e) { /* o botão continua funcionando */ }
  }
  function fichaAna(w, forcar) {
    if (forcar || !ANA.cache[w]) ANA.cache[w] = api('fichaAnamnese', { whatsapp: w }).catch(e => { delete ANA.cache[w]; throw e; });
    return ANA.cache[w];
  }

  // Painel por cima de tudo (lado direito no computador, tela cheia no celular)
  function veuAna() {
    let v = $('anaVeu');
    if (!v) {
      v = document.createElement('div'); v.id = 'anaVeu'; v.className = 'ana-veu'; v.hidden = true;
      v.innerHTML = '<div class="ana-pn" role="dialog" aria-modal="true" aria-label="Ficha de anamnese"></div>';
      v.addEventListener('click', e => { if (e.target === v || e.target.closest('[data-fechar-ana]')) fecharAnamnese(); });
      document.body.appendChild(v);
    }
    return v;
  }
  function fecharAnamnese() { const v = $('anaVeu'); if (v) { v.hidden = true; document.body.style.overflow = ''; } ANA.atual = null; }
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && $('anaVeu') && !$('anaVeu').hidden) { e.stopPropagation(); fecharAnamnese(); } }, true);

  async function abrirAnamnese(w, o) {
    o = o || {};
    const v = veuAna(), pn = v.firstChild;
    v.hidden = false; document.body.style.overflow = 'hidden';
    const topo = sub => '<div class="ana-top"><button class="ico" data-fechar-ana aria-label="Voltar">‹</button><div class="grow"><b>' + esc(o.nome || 'Ficha de anamnese') + '</b><span>' + sub + '</span></div></div>';
    pn.innerHTML = topo('Ficha de anamnese') + '<div class="ana-in"><div class="empty">Carregando a ficha...</div></div>';
    let r;
    try { r = await fichaAna(w); }
    catch (e) { if (e.tipo !== 'sessao') pn.innerHTML = topo('Ficha de anamnese') + '<div class="ana-in"><p class="err">' + esc(e.message) + '</p></div>'; return; }
    const doAg = o.ag && o.ag.anamnese ? (o.ag.anamnese.tipos.length ? o.ag.anamnese.tipos : o.ag.anamnese.todas) : [];
    const tipos = [];
    doAg.concat(r.fichas.map(f => f.tipo)).forEach(t => { if (NOME_TIPO[t] && tipos.indexOf(t) < 0) tipos.push(t); });
    if (!tipos.length) tipos.push.apply(tipos, NX.de(NICHO()).fichas);
    ANA.atual = { w: w, o: o, r: r, tipos: tipos, tipo: tipos[0], topo: topo };
    desenharAnamnese();
  }

  function desenharAnamnese() {
    const A = ANA.atual; if (!A) return;
    const r = A.r, c = r.cliente, f = r.fichas.find(x => x.tipo === A.tipo) || null;
    const sub = 'Ficha de anamnese' + (idade(c.nascimento) ? ' · ' + idade(c.nascimento) : '');
    const pn = $('anaVeu').firstChild;
    pn.innerHTML = A.topo(sub) + '<div class="ana-in">' +
      (A.tipos.length > 1 ? '<div class="ana-tabs">' + A.tipos.map(t => '<button type="button" data-tp="' + t + '" class="' + (t === A.tipo ? 'on' : '') + '">' + NOME_TIPO[t] + '</button>').join('') + '</div>' : '') +
      htmlFichaCliente(A.tipo, f, r) + '</div>';
    pn.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { A.tipo = b.dataset.tp; desenharAnamnese(); });
    const bs = pn.querySelector('[data-notas]');
    if (bs) bs.onclick = () => salvarNotasAna(f);
    pn.scrollTop = 0;
  }

  /** A ficha compilada: pontos de atenção primeiro, depois só o que foi respondido. */
  function htmlFichaCliente(tipo, f, r) {
    const nome = NOME_TIPO[tipo].toLowerCase();
    let h = '';
    if (!f || !f.respondida) {
      const ag = ANA.atual.o.ag, link = ag && ag.anamnese && ag.anamnese.link;
      h += '<div class="ana-c"><b>Ainda não respondeu a ficha de ' + nome + '.</b><p class="hint" style="margin:6px 0 0">' +
        (r.ligada ? (link ? 'O link vai no lembrete da véspera. Se quiser, mande agora:' : 'O link vai no lembrete da véspera do próximo horário de ' + nome + '.') : 'Para ela responder pelo celular, ligue em Ajustes > Ficha de anamnese. Ou use a ficha impressa.') + '</p>' +
        (link ? '<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="' + esc(wa(ag.cliente_whatsapp, 'Oi, ' + primeiroNome(ag.cliente_nome) + '! Para eu cuidar bem de você, preencha sua ficha de anamnese antes do horário. Leva uns 3 minutinhos: ' + link)) + '">Mandar o link no WhatsApp</a>' : '') + '</div>';
    } else {
      const resp = f.respostas || {};
      const pts = FX.pontosDeAtencao(tipo, resp);
      const img = resp.autoriza_imagem;
      h += '<div class="ana-meta"><span>Respondida em ' + esc(fmtDMA(f.criado_em.slice(0, 10))) + '</span>' +
        (f.edicoes ? '<span>Atualizada em ' + esc(fmtDMA(f.atualizado_em.slice(0, 10))) + '</span>' : '') +
        (img ? '<span class="' + (img === 'Sim' ? 'ok' : 'r') + '">Fotos: ' + (img === 'Sim' ? 'autorizou' : 'não autorizou') + '</span>' : '') + '</div>';
      h += pts.length
        ? '<div class="ana-c ana-at"><h4>Pontos de atenção</h4><ul>' + pts.map(p => '<li>' + esc(p.texto) + (p.resposta === 'Não' ? ': não' : '') + (p.detalhe ? '<small>' + esc(p.detalhe) + '</small>' : '') + '</li>').join('') + '</ul></div>'
        : '<div class="ana-c ana-ok">Nenhum ponto de atenção ✓</div>';
      FX.secoesEscolhidas(tipo, null, false).filter(s => s.id !== 'imagem').forEach(s => {
        const sims = [], naos = [], kv = [];
        s.perguntas.forEach(p => {
          const v = resp[p.k];
          if (v == null || v === '' || (Array.isArray(v) && !v.length)) return;
          if (p.tipo === 'sn') {
            if (v === 'Sim') sims.push('<span>' + esc(p.c || p.t) + (resp[p.k + '_qual'] ? ' <small>· ' + esc(resp[p.k + '_qual']) + '</small>' : '') + '</span>');
            else if (p.at !== 'Não') naos.push(esc((p.c || p.t).toLowerCase()));   // "não" que é ponto de atenção já aparece lá em cima
          } else kv.push('<div><span>' + esc(p.c || p.t) + '</span><b>' + esc(Array.isArray(v) ? v.join(', ') : v) + '</b></div>');
        });
        if (!sims.length && !naos.length && !kv.length) return;
        h += '<div class="ana-c"><h4>' + esc(s.titulo) + '</h4>' +
          (sims.length ? '<div class="ana-sims">' + sims.join('') + '</div>' : '') +
          (kv.length ? '<div class="ana-kv"' + (sims.length ? ' style="margin-top:10px"' : '') + '>' + kv.join('') + '</div>' : '') +
          (naos.length ? '<p class="ana-nao">Não: ' + naos.join(', ') + '.</p>' : '') + '</div>';
      });
      h += '<p class="ana-sign">Termo e uso dos dados aceitos em ' + esc(fmtDMA(f.aceite_saude_em.slice(0, 10))) + ' às ' + esc(fmtHora(f.aceite_saude_em)) + ' · assinado como “' + esc(f.assinatura) + '”</p>';
    }
    // Anotações da profissional (só a dona preenche)
    const prof = FX.FICHAS[tipo].secoes.find(s => s.prof), notas = (f && f.notas) || {};
    h += '<div class="ana-c" style="margin-top:12px"><h4>' + esc(prof.titulo) + ' (só você)</h4><div class="f">' +
      prof.perguntas.map(p => '<label>' + esc(p.t) + '<input class="inp" data-nota="' + p.k + '" maxlength="300" value="' + esc(notas[p.k] || '') + '"></label>').join('') +
      '</div><p class="err" id="anaErro" style="margin-top:8px"></p><button class="go" type="button" data-notas>Salvar anotações</button>' +
      (f && f.notas_prof_em ? '<p class="ana-sign" style="text-align:center;margin-top:6px">Salvas em ' + esc(fmtDMA(f.notas_prof_em.slice(0, 10))) + '</p>' : '') + '</div>';
    if (f && (f.respondida || Object.keys(notas).length)) {
      const c = r.cliente;
      h += '<a class="btn" target="_blank" rel="noopener" style="margin-top:4px" href="' + esc(linkImprimir(tipo, { perguntas: [], respostas: f.respondida ? f.respostas : null, notas: notas,
        cliente: { nome: c.nome, whatsapp: c.whatsapp, nascimento: c.nascimento }, assinatura: f.assinatura || '', aceite_em: f.aceite_saude_em || '' })) + '">Imprimir ou salvar esta ficha em PDF</a>';
    }
    return h;
  }

  async function salvarNotasAna(f) {
    const A = ANA.atual, notas = {};
    $('anaVeu').querySelectorAll('[data-nota]').forEach(i => { if (i.value.trim()) notas[i.dataset.nota] = i.value.trim(); });
    carregando(true, 'Salvando...');
    try {
      const j = await api('salvarNotasAnamnese', { whatsapp: A.w, tipo: A.tipo, notas: notas, id_agendamento: A.o.ag ? A.o.ag.id_agendamento : '' });
      if (f) { f.notas = notas; f.notas_prof_em = j.notas_prof_em; }
      else A.r.fichas.push({ tipo: A.tipo, respostas: {}, respondida: false, notas: notas, notas_prof_em: j.notas_prof_em, edicoes: 0 });
      carregando(false); toast('Anotações salvas ✓'); desenharAnamnese();
    } catch (e) { carregando(false); if (e.tipo !== 'sessao' && $('anaErro')) $('anaErro').textContent = e.message; }
  }

  // ---------- v2.2: Tema do app (claro, escuro ou igual ao celular) ----------
  const NOMES_TEMA = { light: 'Claro', dark: 'Escuro', auto: 'Igual ao celular' };
  const temaAtual = () => { try { return localStorage.getItem('lumi_tema') || 'auto'; } catch (e) { return 'auto'; } };
  function aplicarTema(t) {
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
    try { if (t === 'light' || t === 'dark') localStorage.setItem('lumi_tema', t); else localStorage.removeItem('lumi_tema'); } catch (e) { /* tudo bem */ }
    if ($('rTema')) $('rTema').textContent = NOMES_TEMA[temaAtual()];
  }
  function escolherTema() {
    abrirSheet('<h3>Tema do app</h3><p class="hint">Fica salvo neste aparelho.</p><div class="opts">' +
      ['light', 'dark', 'auto'].map(k => opt(k, NOMES_TEMA[k], temaAtual() === k, k === 'auto' ? 'segue o modo claro ou escuro do celular' : '')).join('') +
      '</div><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { aplicarTema(b.dataset.v); fecharSheet(); toast('Tema: ' + NOMES_TEMA[b.dataset.v]); });
  }

  // ---------- Finanças ----------
  const FI = { mes: hoje().slice(0, 7) };
  const nomeMesAno = m => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const somaMes = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  $('fAnt').onclick = () => { FI.mes = somaMes(FI.mes, -1); desenharFinancas(); };
  $('fProx').onclick = () => { FI.mes = somaMes(FI.mes, 1); desenharFinancas(); };
  async function desenharFinancas() {
    if (abaTrancada('financas', 'tFinancas', 'tvFinancas')) return;
    const mes = FI.mes;
    $('fTitulo').textContent = nomeMesAno(mes).replace(/^./, c => c.toUpperCase());
    $('fCorpo').innerHTML = '<div class="empty">Carregando...</div>';
    let r;
    try { r = await api('financeiro', { mes: mes }); } catch (e) { if (e.tipo !== 'sessao') erroComBotao($('fCorpo'), e.message, desenharFinancas); return; }
    if (FI.mes !== mes || P.tab !== 'financas') return;
    const maxH = Math.max(1, ...r.historico.map(h => h.recebido)), maxS = Math.max(1, ...r.por_servico.map(s => s.total));
    const curto = m => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    $('fCorpo').innerHTML = '<div class="fin-hero"><div class="hero"><div class="sau">Recebido no mês (líquido)</div><div class="val">' + brl(r.recebido) + '</div>' +
      '<div class="lin"><span class="pill"><b>' + r.atendidas + '</b> atendimento(s)</span><span class="pill">Média <b>' + brl(r.ticket_medio) + '</b></span>' + (r.combos_vendidos && r.combos_vendidos.quantidade ? '<span class="pill">Combos vendidos <b>' + brl(r.combos_vendidos.total) + '</b></span>' : '') + '</div></div>' +
      '<div class="stat"><span>A receber (pendente)</span><b>' + brl(r.a_receber) + '</b><small>' + r.a_receber_qtd + ' horário(s) ainda não finalizado(s)' + (r.sinais_adiantados ? ' · ' + brl(r.sinais_adiantados) + ' já em sinal' : '') + '</small></div>' +
      '<div class="stat"><span>Previsto no mês</span><b>' + brl(r.previsto_total) + '</b><small>' + r.faltas + ' falta(s) · ' + r.cancelados + ' cancelado(s)</small></div></div>' +
      '<div class="sec"><h3>Sinais recebidos</h3><button class="lnk" id="fExtrato">' + icone('baixar') + 'Baixar extrato</button></div><div id="fsBox"></div>' +
      '<div class="sec"><h3>Últimos 6 meses</h3></div><div class="panel barras">' + r.historico.map(h => '<div class="barra' + (h.mes === mes ? ' on' : '') + '"><span>' + curto(h.mes) + '</span><i style="width:' + Math.max(1, Math.round(h.recebido / maxH * 100)) + '%"></i><b>' + brl(h.recebido) + '</b></div>').join('') + '</div>' +
      (r.por_servico.length ? '<div class="sec"><h3>Por serviço</h3></div><div class="panel barras">' + r.por_servico.slice(0, 8).map(s => '<div class="barra" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto"><span style="text-transform:none;color:var(--ink)">' + esc(s.servico) + ' <small style="color:var(--mute)">' + s.quantidade + 'x</small></span><i style="width:' + Math.max(2, Math.round(s.total / maxS * 100)) + '%"></i><b>' + brl(s.total) + '</b></div>').join('') + '</div>' : '') +
      '<div class="sec"><h3>Atendimentos finalizados</h3></div>' + (r.atendimentos.length ? '<div class="panel hist">' + r.atendimentos.map(a => '<div><div><b>' + esc(fmtDM(a.data)) + ' · ' + esc(a.cliente_nome) + '</b><br><span>' + esc(a.servico_nome) + (a.sinal ? ' · sinal ' + brl(a.sinal) : '') + (a.forma ? ' · ' + esc(NOME_FORMA[a.forma] || a.forma) : '') + '</span></div><b>' + brl(a.valor) + '</b></div>').join('') + '</div>' : '<div class="empty">Nenhum atendimento finalizado neste mês. Ao tocar em "Finalizar atendimento", o valor entra aqui.</div>');
      $('fExtrato').onclick = () => { EX.tipo = FS.tipo; EX.ini = FS.ini; EX.fim = FS.fim; abrirExtrato(); };
    desenharSinaisRecebidos();
    desenharFinancasMais(r, mes);
  }

  // ---------- Avaliações ----------
  async function abrirAvaliacoes() {
    if (!pode('avaliacao')) return mostrarTrava('avaliacao');
    abrirSheet('<h3>Avaliações das clientes</h3><div class="empty" style="margin-top:12px">Carregando...</div>');
    let r;
    try { r = await api('avaliacoes'); } catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Avaliações</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    const temSite = pode('site');
    const perg = Object.assign({}, PERGUNTAS, r.perguntas || {});
    abrirSheet('<h3>Avaliações das clientes</h3>' +
      (r.total ? '<div class="av-media" style="margin-top:10px"><b>' + String(r.media_geral).replace('.', ',') + '</b>' + estrelas(r.media_geral) + '</div><p class="hint" style="margin:4px 0 0">' + r.total + ' avaliação(ões)' + (r.aguardando ? ' · ' + r.aguardando + ' aguardando resposta' : '') + '</p>' : '<p class="hint">Ainda não chegou nenhuma avaliação. Ao finalizar um atendimento, mande o link pelo WhatsApp.</p>') +
      '<p class="hint" style="margin:6px 0 0">' + (temSite ? (r.na_vitrine ? r.na_vitrine + ' aparecendo no seu site.' : 'Nada no seu site ainda. Ao finalizar um atendimento com foto, marque que a cliente autorizou.') : 'A vitrine no site é do plano Ultimate.') + ' Notas abaixo de 3 nunca aparecem no site.</p>' +
      r.avaliacoes.map(v => '<div class="av-it' + (v.media < 3 ? ' baixa' : '') + '"><div class="t"><div><b>' + esc(v.cliente_nome) + '</b><br><small>' + esc(v.servico_nome) + ' · ' + esc(fmtDM(v.respondida_em.slice(0, 10))) + '</small></div><div style="text-align:right">' + estrelas(v.media) + '<br><small>' + String(v.media).replace('.', ',') + '</small></div></div>' +
        '<div style="margin-top:6px">' + (v.nova ? '<span class="tag g">Nova</span>' : '') + (v.publicada === 'sim' ? '<span class="tag g">No site</span>' : '') + (v.media < 3 ? '<span class="tag r">Nota baixa</span>' : '') + (!v.autoriza_publicar ? '<span class="tag">Não autorizou publicar</span>' : '') + '</div>' +
        (v.comentario ? '<p>“' + esc(v.comentario) + '”</p>' : '') +
        '<small>' + Object.keys(v.notas).map(k => esc(perg[k] || k) + ' ' + v.notas[k]).join(' · ') + '</small>' +
        '<div class="acts g2" style="margin-top:8px">' + (v.media < 3 ? '<a class="btn wa" href="' + esc(wa(v.cliente_whatsapp, 'Oi, ' + primeiroNome(v.cliente_nome) + '! Vi sua avaliação e queria muito entender o que aconteceu para melhorar. Podemos conversar?')) + '" target="_blank" rel="noopener">Chamar a cliente</a>' : '') +
        (v.publicada === 'sim' ? '<button class="btn" data-tirar="' + esc(v.id_avaliacao) + '">Tirar do site</button>' : '') + '</div></div>').join('') +
      '<div class="acts"><button class="btn" data-config>Escolher as perguntas</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelector('[data-config]').onclick = () => { fecharSheet(); abrirAssistente('avaliacao', false); };
    el.querySelectorAll('[data-tirar]').forEach(b => b.onclick = async () => {
      carregando(true, 'Salvando...');
      try { await api('tirarDaVitrine', { id_avaliacao: b.dataset.tirar }); carregando(false); toast('Retirada do site.'); abrirAvaliacoes(); }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
    });
    if (ME.avaliacoes_novas || ME.avaliacoes_baixas) {
      api('marcarAvaliacoesVistas').then(() => { ME.avaliacoes_novas = 0; ME.avaliacoes_baixas = 0; desenharAvisos(); desenharAjustes(); }).catch(() => {});
    }
  }

  // ---------- Login e e-mail ----------
  function abrirConta() {
    const c = ME.conta || {};
    abrirSheet('<h3>Login e e-mail</h3><p class="hint">Você pode entrar com o usuário, com o e-mail ou com o WhatsApp ' + fone(c.whatsapp) + '. O e-mail serve para recuperar a senha se você esquecer.</p>' +
      '<div class="f"><label>Usuário<input class="inp" id="ctLogin" type="text" maxlength="30" autocapitalize="none" spellcheck="false" placeholder="Ex.: ' + esc(IDEIA().login) + '" value="' + esc(c.login) + '"></label>' +
      '<label>E-mail<input class="inp" id="ctEmail" type="email" autocapitalize="none" placeholder="voce@gmail.com" value="' + esc(c.email) + '"></label>' +
      '<p class="hint" style="margin:0;font-size:13px">Usuário: só letras, números, ponto e _ (sem espaço e sem acento).</p>' +
      '<p class="err" id="ctErro"></p><button class="go" data-salvar>Salvar</button><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelector('[data-salvar]').onclick = async () => {
      carregando(true, 'Salvando...');
      try {
        const r = await api('salvarConta', { login: $('ctLogin').value.trim().toLowerCase(), email: $('ctEmail').value.trim() });
        ME.conta = r.conta; carregando(false); fecharSheet(); toast('Login salvo ✓'); desenharAjustes();
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') $('ctErro').textContent = e.message; }
    };
  }

  // ---------------------------------------------------------------
  // 12. Novidades do beta
  //     12.1 Primeiro uso (aba "Começar", acima de Hoje)
  //     12.2 Instalação guiada (iPhone, Android e computador)
  //     12.3 Aviso de novo agendamento no celular (Firebase)
  //     12.4 Arte de story com os horários livres
  //     12.5 Mercado Pago (conectar a conta)
  // ---------------------------------------------------------------
  const ICONES = {
    baixar: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>',
    visual: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-.8 1.8-1.6 0-1.3-1.1-1.4-1.1-2.6 0-.9.7-1.6 1.6-1.6h2.2a4 4 0 0 0 4-4c0-4-3.8-7.2-8.5-7.2z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10" cy="7.5" r="1.1"/><circle cx="14.5" cy="7.5" r="1.1"/>',
    instalar: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7.5v7M9 11.5l3 3 3-3M10.5 18.5h3"/>',
    avisos: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    sinal: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
    divulgar: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
    pronto: '<path d="M12 3l2.3 5.6L20 9.2l-4.4 3.9 1.3 5.9L12 16l-4.9 3 1.3-5.9L4 9.2l5.7-.6z"/>'
  };
  const icone = (k, cls) => '<svg class="' + (cls || 'i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES[k] + '</svg>';
  const marcaDispositivo = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Celular Android' : 'Tablet Android') : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Computador Windows' : 'Aparelho'; };
  const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  const lerLocal = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const gravarLocal = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* tudo bem */ } };

  // ---------- 12.1 Primeiro uso ----------
  // Uma tela por vez (igual a configurar um iPhone novo). Fica guardado na coluna primeiro_uso da aba Config.
  const PU = { estado: null, atual: '', visto: false };
  function estadoPU() {
    if (!PU.estado || PU.estado._de !== ME.config.primeiro_uso) {
      let x = {};
      try { x = JSON.parse(ME.config.primeiro_uso || '{}') || {}; } catch (e) { x = {}; }
      PU.estado = { feitos: x.feitos || [], pulados: x.pulados || [], fim: x.fim || '', _de: ME.config.primeiro_uso };
    }
    return PU.estado;
  }
  function salvarPU() {
    const s = estadoPU();
    const txt = JSON.stringify({ feitos: s.feitos, pulados: s.pulados, fim: s.fim });
    ME.config.primeiro_uso = txt; s._de = txt;
    api('salvarConfig', { config: { primeiro_uso: txt } }).catch(() => { /* tenta de novo na próxima mudança */ });
  }
  function marcarPU(id) {
    if (!ME) return;
    const s = estadoPU();
    if (s.feitos.indexOf(id) < 0) { s.feitos.push(id); s.pulados = s.pulados.filter(x => x !== id); salvarPU(); }
    if (P.tab === 'inicio' && !$('vApp').hidden) desenharPrimeiro();
  }
  const puTerminado = () => !!estadoPU().fim;

  // v3.5: o que ela já respondeu nas primeiras perguntas (agenda, cor e sinal) já entra como feito.
  // Só aparece aqui o que falta: instalar o app, avisos, fotos do site e divulgar o link.
  function passosPU() {
    const c = ME.config, s = estadoPU(), feito = id => s.feitos.indexOf(id) >= 0, respondeu = sim(c.configurado);
    const L = [
      { id: 'agenda', titulo: 'Sua agenda', texto: 'Dias, horários, serviços e regras. Confira se está tudo do jeito que você atende.', botao: 'Revisar minha agenda',
        ok: () => respondeu, ir: () => abrirAssistente('tudo', false) }
    ];
    if (!temSite()) L.push({ id: 'visual', titulo: 'Cor da sua página', texto: 'Escolha a cor da sua página de agendamento. Dá para trocar quando quiser.', botao: 'Escolher a cor',
      ok: () => respondeu || feito('visual'), ir: () => { marcarPU('visual'); abrirAssistente('visual', false); } });
    if (pode('sinal_pix')) L.push({ id: 'sinal', titulo: 'Sinal para garantir o horário', texto: 'Opcional. Peça um sinal no Pix' + (mpLiberado() ? ' ou pelo Mercado Pago' : '') + ' para diminuir as faltas. O valor é descontado no dia.', botao: 'Configurar o sinal',
      ok: () => respondeu || feito('sinal'), ir: () => { marcarPU('sinal'); abrirAssistente('sinal', false); } });
    L.push({ id: 'instalar', titulo: 'Instale o app', texto: 'Deixe o painel na tela inicial, como um aplicativo. Abre mais rápido e, no iPhone, é o que permite receber avisos.', botao: 'Ver como instalar',
      ok: () => instalado() || feito('instalar'), ir: () => abrirInstalacao() });
    if (avisosDisponiveis() && pode('avisos')) L.push({ id: 'avisos', titulo: 'Aviso de novo agendamento', texto: 'Receba um aviso no celular na hora em que uma cliente agendar, remarcar ou cancelar.', botao: 'Ligar avisos',
      ok: () => avisosLigadosAqui() || feito('avisos'), ir: () => ligarAvisos() });
    if (temSite()) L.push(temModelo()
      ? { id: 'visual', titulo: 'Fotos do seu site', texto: 'O modelo e a cor você já escolheu. Agora coloque a sua foto e as fotos dos seus trabalhos.', botao: 'Colocar as fotos',
        ok: () => !!c.foto_profissional, ir: () => { desenharMeuSite(); irParaFotosDoSite(); } }
      : { id: 'visual', titulo: 'Seu site', texto: 'Escolha o modelo, coloque sua foto e as fotos dos seus trabalhos. É o que a cliente vê ao abrir o seu link.', botao: 'Abrir Meu site',
        ok: () => false, ir: () => desenharMeuSite() });
    L.push({ id: 'divulgar', titulo: 'Divulgue seu link', texto: 'Coloque o link na bio do Instagram e mande para as clientes. Se quiser, crie uma arte de story com os seus horários livres.', botao: 'Compartilhar meu link',
      ok: () => feito('divulgar'), ir: () => compartilharLink(), extra: pode('story') ? ['Criar arte para o story', () => abrirStory()] : null });
    return L;
  }
  /** Meu site aberto pelo Começar: já mostra a parte das fotos (o modelo e a cor ficam logo acima). */
  function irParaFotosDoSite() {
    const f = $('msFoto'), sec = f && f.closest('.ms-sec'), el = $('sheetIn');
    if (sec) el.scrollTop += sec.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
  }

  async function compartilharLink() {
    const link = ME.link_agendamento, txt = 'Agende seu horário no ' + ME.estabelecimento.nome_studio + ' por aqui:';
    if (navigator.share) { try { await navigator.share({ title: ME.estabelecimento.nome_studio, text: txt, url: link }); marcarPU('divulgar'); } catch (e) { /* cancelou */ } return; }
    try { await navigator.clipboard.writeText(link); toast('Link copiado! Cole na bio do Instagram.'); } catch (e) { prompt('Copie o link:', link); }
    marcarPU('divulgar');
  }

  function desenharPrimeiro() {
    const s = estadoPU(), L = passosPU();
    const feitos = L.filter(p => p.ok()).length;
    let atual = L.find(p => p.id === PU.atual && !p.ok());
    if (!atual) atual = L.find(p => !p.ok() && s.pulados.indexOf(p.id) < 0);
    PU.atual = atual ? atual.id : '';
    const pulados = L.filter(p => !p.ok() && s.pulados.indexOf(p.id) >= 0).length;
    let card;
    if (atual) {
      const n = L.indexOf(atual) + 1;
      card = '<div class="pu-card"><div class="pu-prog"><span>Passo ' + n + ' de ' + L.length + '</span><div class="pu-bar"><i style="width:' + Math.round(feitos / L.length * 100) + '%"></i></div></div>' +
        '<div class="pu-ic">' + icone(atual.id, 'i') + '</div><h2>' + esc(atual.titulo) + '</h2><p>' + esc(atual.texto) + '</p>' +
        '<button class="go" type="button" data-pu-ir>' + esc(atual.botao) + '</button>' +
        (atual.extra ? '<button class="btn" type="button" data-pu-extra style="width:100%;margin-top:10px">' + esc(atual.extra[0]) + '</button>' : '') +
        '<button class="lnk" type="button" data-pu-depois>Configurar depois</button></div>';
    } else {
      card = '<div class="pu-card"><div class="pu-prog"><span>Tudo certo</span><div class="pu-bar"><i style="width:100%"></i></div></div>' +
        '<div class="pu-ic ok">' + icone('pronto', 'i') + '</div><h2>Tudo pronto! ✨</h2><p>' +
        (pulados ? 'Você deixou ' + pulados + ' passo(s) para depois. Eles continuam aqui embaixo e em Ajustes, quando quiser.' : 'Seu studio está configurado. Agora é só receber os agendamentos.') +
        ' Ao concluir, esta aba some do menu.</p><button class="go" type="button" data-pu-fim>Concluir e ir para Hoje</button></div>';
    }
    $('puCorpo').innerHTML = card + '<div class="pu-lista">' + L.map((p, i) => {
      const ok = p.ok(), dep = !ok && s.pulados.indexOf(p.id) >= 0;
      return '<button type="button" class="pu-it' + (ok ? ' ok' : '') + (p === atual ? ' on' : '') + '" data-pu="' + p.id + '"><i>' + (ok ? '✓' : i + 1) + '</i><b>' + esc(p.titulo) + '</b><span>' + (ok ? 'Feito' : dep ? 'Depois' : p === atual ? 'Agora' : '') + '</span></button>';
    }).join('') + '</div>';
    const el = $('puCorpo');
    const on = (q, fn) => { const b = el.querySelector(q); if (b) b.onclick = fn; };
    on('[data-pu-ir]', () => atual.ir());
    on('[data-pu-extra]', () => atual.extra[1]());
    on('[data-pu-depois]', () => { if (s.pulados.indexOf(atual.id) < 0) s.pulados.push(atual.id); PU.atual = ''; salvarPU(); desenharPrimeiro(); window.scrollTo(0, 0); });
    on('[data-pu-fim]', () => { s.fim = hoje(); salvarPU(); atualizarAbaPU(); trocarAba('hoje'); toast('Pronto! Tudo continua em Ajustes.'); });
    el.querySelectorAll('[data-pu]').forEach(b => b.onclick = () => {
      const p = L.find(x => x.id === b.dataset.pu);
      if (p.ok()) { p.ir(); return; }
      s.pulados = s.pulados.filter(x => x !== p.id); PU.atual = p.id; desenharPrimeiro(); window.scrollTo(0, 0);
    });
    $('puNum').textContent = feitos + '/' + L.length;
  }
  function atualizarAbaPU() {
    const fim = puTerminado();
    $('tabInicio').hidden = fim;
    $('tabs').classList.toggle('com-inicio', !fim);
    if (fim && P.tab === 'inicio') P.tab = 'hoje';
    if (!fim) { const L = passosPU(); $('puNum').textContent = L.filter(p => p.ok()).length + '/' + L.length; }
  }

  // ---------- 12.2 Instalação guiada ----------
  let pedidoInstalar = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; });
  window.addEventListener('appinstalled', () => { pedidoInstalar = null; marcarPU('instalar'); });
  const ICO_COMP = '<svg class="ii" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Compartilhar"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 19 11h-1"/></svg>';
  const ICO_MAIS = '<svg class="ii" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-label="Adicionar"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  function passosInstalar() {
    const u = navigator.userAgent;
    if (ehIOS()) {
      if (/Instagram|FBAN|FBAV|Line\//.test(u)) return { titulo: 'Abra no Safari primeiro', copiar: true, passos: ['Toque nos três pontinhos (•••) no canto de cima.', 'Toque em "Abrir no navegador externo" ou copie o link abaixo e cole no Safari.', 'No Safari, siga os passos de instalação que vão aparecer aqui.'] };
      if (/CriOS/.test(u)) return { fotos: 'chrome' };
      if (marcaDispositivo() === 'iPhone' && !/FxiOS|EdgiOS|OPT\/|OPiOS/.test(u)) return { fotos: versaoSafari() };
      const outro = /FxiOS|EdgiOS|OPT\/|OPiOS/.test(u);
      return { titulo: 'Instalar no ' + marcaDispositivo(), passos: [
        outro ? 'Abra o menu do navegador e toque em Compartilhar ' + ICO_COMP + '. (Se não achar, abra este link no Safari.)'
          : 'Toque no botão Compartilhar ' + ICO_COMP + ', no alto da tela, perto do endereço.',
        'Toque em "Ver Mais" (ou role a lista para cima) e depois em "Adicionar à Tela de Início" ' + ICO_MAIS + '.',
        'Deixe ligado "Abrir como app web" (se aparecer) e toque em "Adicionar".',
        'Pronto! Abra sempre pelo ícone "Lumi Painel" na tela inicial.'], copiar: outro };
    }
    if (/Android/.test(u)) {
      if (/SamsungBrowser/.test(u)) return { titulo: 'Instalar no Android', passos: ['Toque no menu ☰ na barra de baixo.', 'Toque em "Adicionar página a" e depois em "Tela inicial".', 'Confirme em "Adicionar". Abra sempre pelo ícone "Lumi Painel".'] };
      return { titulo: 'Instalar no Android', passos: ['Toque nos três pontinhos ⋮ no canto de cima do Chrome.', 'Toque em "Instalar app" (ou "Adicionar à tela inicial").', 'Confirme em "Instalar". Abra sempre pelo ícone "Lumi Painel".'] };
    }
    if (/Safari/.test(u) && !/Chrome|Edg/.test(u)) return { titulo: 'Instalar no Mac', passos: ['No menu do Safari, clique em Arquivo.', 'Clique em "Adicionar ao Dock".', 'O Lumi Painel fica no Dock, como um aplicativo.'] };
    return { titulo: 'Instalar no computador', passos: ['Na barra de endereço, clique no ícone de instalar (um monitor com uma seta), no canto direito.', 'Ou abra o menu ⋮ do navegador e procure "Instalar Lumi Painel" (às vezes em "Transmitir, salvar e compartilhar").', 'Clique em "Instalar". O painel abre numa janela própria.'] };
  }
  // v3.5: tutorial do iPhone com uma foto por passo, de passar para o lado (fotos em painel/tutorial/).
  // Trocou alguma foto? Mantenha o mesmo nome e aumente o número de FOTOS_V.
  const FOTOS_V = '2';
  const ICO_LINHAS = '<svg class="ii" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-label="três linhas"><path d="M4 7h16M4 12h16M4 17h10"/></svg>';
  const ICO_PONTOS = '<svg class="ii" viewBox="0 0 24 24" fill="currentColor" aria-label="três pontinhos"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  const TUT_FIM = [
    ['ver-mais', 'Toque em <b>Ver Mais</b>', 'Não apareceu? Role a lista para cima.'],
    ['tela-de-inicio', 'Toque em <b>Adicionar à Tela de Início</b>', ''],
    ['adicionar', 'Deixe <b>Abrir como app web</b> ligado e toque em <b>Adicionar</b>', ''],
    ['pronto', 'Pronto! Abra sempre pelo ícone <b>Lumi Painel</b>', 'Se pedir, entre com o mesmo login e senha.']];
  // Cada versão do Safari tem o primeiro botão num lugar. A partir da segunda foto, quase tudo é igual.
  const TUTORIAL = {
    27: { nome: 'três linhas', ico: ICO_LINHAS, passos: [['safari-linhas', 'Toque nas <b>três linhas</b> ' + ICO_LINHAS + ' ao lado do endereço', 'A barra encolheu? Toque no endereço primeiro.'], ['compartilhar', 'Toque em <b>Compartilhar</b> ' + ICO_COMP, '']].concat(TUT_FIM) },
    26: { nome: 'três pontinhos', ico: ICO_PONTOS, passos: [['safari-pontos', 'Toque nos <b>três pontinhos</b> ' + ICO_PONTOS + ' ao lado do endereço', 'A barra encolheu? Toque no endereço primeiro.'], ['compartilhar', 'Toque em <b>Compartilhar</b> ' + ICO_COMP, '']].concat(TUT_FIM) },
    18: { nome: 'compartilhar', ico: ICO_COMP, passos: [['safari-compartilhar', 'Toque em <b>Compartilhar</b> ' + ICO_COMP + ' na barra de baixo', 'A barra sumiu? Role a página um pouco para cima.']].concat([['tela-de-inicio', 'Role a lista e toque em <b>Adicionar à Tela de Início</b>', 'Se aparecer <b>Ver Mais</b>, toque nele antes.']], TUT_FIM.slice(2)) },
    chrome: { passos: [['chrome', 'No Chrome, toque em <b>Compartilhar</b> ' + ICO_COMP + ' ao lado do endereço', '']].concat(TUT_FIM) }
  };
  // O número do iOS vem parado em 18 no navegador; o que diz a versão certa é o "Version/" do Safari
  const versaoSafari = () => { const m = /Version\/(\d+)/.exec(navigator.userAgent), v = m ? +m[1] : 27; return v >= 27 ? '27' : v === 26 ? '26' : '18'; };
  function abrirTutorialIPhone(v) {
    const t = TUTORIAL[v] || TUTORIAL[27], n = t.passos.length, aqui = ehIOS();
    abrirSheet('<h3>Instalar no iPhone</h3><p class="hint">' + (aqui ? 'Passe as fotos para o lado e faça junto.' : 'Abra este painel no Safari do iPhone e siga as fotos.') + '</p>' +
      '<div class="tut" id="tut" tabindex="0" role="group" aria-label="Passo a passo com fotos">' + t.passos.map((p, i) => '<figure><img src="tutorial/' + p[0] + '.png?v=' + FOTOS_V + '" width="900" height="960" alt=""' + (i > 1 ? ' loading="lazy"' : '') + '>' +
        '<figcaption><span class="tut-n">' + (i + 1) + '</span><span>' + p[1] + (p[2] ? '<small>' + p[2] + '</small>' : '') + '</span></figcaption></figure>').join('') + '</div>' +
      '<div class="tut-pts" aria-hidden="true">' + t.passos.map(() => '<i></i>').join('') + '</div>' +
      (v === 'chrome' ? '' : '<p class="tut-troca"><span>Seu botão é outro?</span>' + ['27', '26', '18'].map(k => '<button type="button" data-tut="' + k + '" class="' + (k === String(v) ? 'on' : '') + '" aria-pressed="' + (k === String(v)) + '" aria-label="' + TUTORIAL[k].nome + '">' + TUTORIAL[k].ico + '</button>').join('') + '</p>') +
      '<div class="tut-nav"><button type="button" class="btn" data-ant>Voltar</button><button type="button" class="go" data-prox>Próximo</button></div>' +
      (aqui ? '' : '<div class="acts" style="margin-top:4px"><button class="lnk" data-copiar-painel>Copiar o link do painel</button></div>'));
    const el = $('sheetIn'), tr = $('tut'), pts = [...el.querySelectorAll('.tut-pts i')], ant = el.querySelector('[data-ant]'), prox = el.querySelector('[data-prox]');
    let i = 0;
    const pinta = () => {
      pts.forEach((x, k) => x.classList.toggle('on', k === i));
      ant.textContent = i ? 'Voltar' : 'Fechar';
      prox.textContent = i === n - 1 ? (aqui ? 'Já instalei' : 'Entendi') : 'Próximo';
      const q = el.querySelector('.tut-troca'); if (q) q.style.visibility = i ? 'hidden' : 'visible';   // só no primeiro passo as telas mudam
    };
    const vai = k => { i = Math.max(0, Math.min(n - 1, k)); tr.scrollTo({ left: i * tr.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); pinta(); };
    let espera = 0;
    tr.addEventListener('scroll', () => { clearTimeout(espera); espera = setTimeout(() => { const k = Math.round(tr.scrollLeft / (tr.clientWidth || 1)); if (k !== i) { i = k; pinta(); } }, 60); }, { passive: true });
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); vai(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); vai(i - 1); } });
    ant.onclick = () => i ? vai(i - 1) : fecharSheet();
    prox.onclick = () => { if (i < n - 1) { vai(i + 1); return; } fecharSheet(); if (aqui) marcarPU('instalar'); };
    el.querySelectorAll('[data-tut]').forEach(b => b.onclick = () => { if (b.dataset.tut !== String(v)) abrirTutorialIPhone(b.dataset.tut); });
    ligarCopiarPainel(el);
    pinta();
  }
  function ligarCopiarPainel(el) {
    const b = el.querySelector('[data-copiar-painel]'); if (!b) return;
    b.onclick = async () => {
      const l = location.origin + location.pathname;
      try { await navigator.clipboard.writeText(l); toast('Link copiado! Cole no Safari.'); } catch (e) { prompt('Copie o link:', l); }
    };
  }
  function abrirInstalacao() {
    if (instalado()) {
      marcarPU('instalar');
      abrirSheet('<h3>O app já está instalado ✓</h3><p class="hint">Você está usando o Lumi Painel pelo ícone da tela inicial. Para instalar em outro aparelho, abra ' + esc(location.origin + location.pathname) + ' nele.</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
      return;
    }
    const x = passosInstalar();
    if (x.fotos) return abrirTutorialIPhone(x.fotos);
    abrirSheet('<h3>' + esc(x.titulo) + '</h3><p class="hint">Leva menos de um minuto.</p>' +
      (pedidoInstalar ? '<button class="go" data-instalar style="margin:12px 0 6px">Instalar agora</button><p class="hint" style="font-size:13px">Se o botão não funcionar, siga os passos:</p>' : '') +
      '<ol class="inst">' + x.passos.map(p => '<li><span>' + p + '</span></li>').join('') + '</ol>' +
      (x.copiar ? '<button class="btn" data-copiar-painel style="width:100%;margin-top:10px">Copiar o link do painel</button>' : '') +
      '<div class="acts"><button class="' + (pedidoInstalar ? 'btn' : 'go') + '" data-ja>Já instalei</button>' + (ehIOS() ? '' : '<button class="btn" data-iphone>Ver como instalar no iPhone</button>') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    if (el.querySelector('[data-iphone]')) el.querySelector('[data-iphone]').onclick = () => abrirTutorialIPhone('27');
    if (el.querySelector('[data-instalar]')) el.querySelector('[data-instalar]').onclick = async () => {
      const p = pedidoInstalar; pedidoInstalar = null;
      try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === 'accepted') { fecharSheet(); marcarPU('instalar'); toast('App instalado! Abra pelo ícone Lumi Painel.'); } } catch (e) { /* segue os passos */ }
    };
    ligarCopiarPainel(el);
    el.querySelector('[data-ja]').onclick = () => { fecharSheet(); marcarPU('instalar'); };
  }

  // ---------- 12.3 Aviso de novo agendamento (Firebase Cloud Messaging) ----------
  const FIREBASE_VERSAO = '13.5.0';
  const avisosDisponiveis = () => !!(ME && ME.avisos_celular && ME.avisos_celular.config);
  const avisosLigadosAqui = () => { try { return 'Notification' in window && Notification.permission === 'granted' && !!lerLocal('lumi_fcm'); } catch (e) { return false; } };
  async function tokenDoAparelho() {
    const c = ME.avisos_celular.config, base = 'https://www.gstatic.com/firebasejs/' + FIREBASE_VERSAO + '/';
    const [A, M] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-messaging.js')]);
    if (!(await M.isSupported())) throw new Error('Este navegador não recebe avisos. No iPhone, abra pelo ícone do app instalado.');
    const app = A.getApps().length ? A.getApp() : A.initializeApp({ apiKey: c.apiKey, authDomain: c.authDomain, projectId: c.projectId, messagingSenderId: c.messagingSenderId, appId: c.appId });
    const reg = await navigator.serviceWorker.register('../sw.js');
    await navigator.serviceWorker.ready;
    return M.getToken(M.getMessaging(app), { vapidKey: c.vapidKey, serviceWorkerRegistration: reg });
  }
  async function ligarAvisos() {
    if (ehIOS() && !instalado()) {
      abrirSheet('<h3>Primeiro, instale o app</h3><p class="hint">No iPhone, os avisos só funcionam no app instalado na tela inicial. Instale, abra pelo ícone "Lumi Painel" e toque em "Ligar avisos" de novo.</p><div class="acts"><button class="go" data-inst>Ver como instalar</button><button class="lnk" data-fechar>Fechar</button></div>');
      $('sheetIn').querySelector('[data-inst]').onclick = abrirInstalacao;
      return;
    }
    if (!('Notification' in window) || !('serviceWorker' in navigator)) { toast('Este navegador não recebe avisos. Use o Chrome (Android/computador) ou o app instalado (iPhone).', 6000); return; }
    // O pedido de permissão precisa sair direto do toque (antes de qualquer espera)
    let perm = Notification.permission;
    if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; } }
    if (perm !== 'granted') {
      abrirSheet('<h3>Os avisos estão bloqueados</h3><p class="hint">' + (ehIOS() ? 'Abra os Ajustes do iPhone › Notificações › Lumi Painel e ligue "Permitir Notificações". Depois volte aqui e toque em "Ligar avisos".'
        : /Android/.test(navigator.userAgent) ? 'Toque e segure o ícone do Lumi Painel › Informações do app › Notificações e ligue. Depois volte aqui e toque em "Ligar avisos".'
        : 'Clique no cadeado ao lado do endereço do site, permita as notificações e toque em "Ligar avisos" de novo.') + '</p><div class="acts"><button class="lnk" data-fechar>Entendi</button></div>');
      return;
    }
    carregando(true, 'Ligando os avisos...');
    try {
      const tk = await tokenDoAparelho();
      const r = await api('salvarAparelho', { fcm_token: tk, aparelho: marcaDispositivo() });
      gravarLocal('lumi_fcm', tk); gravarLocal('lumi_fcm_em', String(Date.now()));
      ME.avisos_celular.aparelhos = r.aparelhos;
      carregando(false);
      marcarPU('avisos');
      abrirAvisos('Avisos ligados neste aparelho ✓');
    } catch (e) {
      carregando(false);
      if (e.tipo !== 'sessao') toast('Não consegui ligar os avisos: ' + (e.message || e), 6000);
    }
  }
  function abrirAvisos(titulo) {
    if (!avisosDisponiveis()) return;
    if (!pode('avisos')) return mostrarTrava('avisos');
    const ligado = avisosLigadosAqui(), n = num(ME.avisos_celular.aparelhos);
    abrirSheet('<h3>' + esc(titulo || 'Avisos no celular') + '</h3><p class="hint">' + (ligado
      ? 'Quando uma cliente agendar, remarcar ou cancelar, chega um aviso neste aparelho. Mande um teste para conferir.'
      : 'Receba um aviso na hora em que uma cliente agendar, remarcar ou cancelar. Ligue em cada aparelho que você usa (celular, tablet, computador).') +
      '</p><div class="res" style="margin-top:8px"><div><span>Este aparelho</span><b>' + (ligado ? 'Ligado ✓' : 'Desligado') + '</b></div><div><span>Aparelhos com avisos</span><b>' + n + '</b></div></div>' +
      '<div class="acts">' + (ligado ? '<button class="go" data-teste>Mandar aviso de teste</button><button class="lnk" data-desligar>Desligar neste aparelho</button>' : '<button class="go" data-ligar>Ligar avisos neste aparelho</button>') +
      '<button class="lnk" data-fechar>Fechar</button></div>' + htmlTiposAviso());
    const el = $('sheetIn'), on = (q, fn) => { const b = el.querySelector(q); if (b) b.onclick = fn; };
    ligarTiposAviso(el);
    on('[data-ligar]', ligarAvisos);
    on('[data-teste]', async () => {
      carregando(true, 'Mandando o teste...');
      try { const r = await api('testarAviso'); carregando(false); toast(r.mensagem + ' Ele chega em alguns segundos.', 5000); }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 6000); }
    });
    on('[data-desligar]', async () => {
      carregando(true, 'Desligando...');
      try { const r = await api('removerAparelho', { fcm_token: lerLocal('lumi_fcm') }); ME.avisos_celular.aparelhos = r.aparelhos; } catch (e) { /* desliga aqui mesmo assim */ }
      gravarLocal('lumi_fcm', ''); carregando(false); fecharSheet(); toast('Avisos desligados neste aparelho.'); desenharAjustes();
    });
  }
  /** Uma vez por dia, confere se o "endereço" deste aparelho mudou (o Google troca às vezes). */
  async function renovarAvisos() {
    if (!avisosDisponiveis() || !avisosLigadosAqui() || !pode('avisos')) return;
    if (Date.now() - num(lerLocal('lumi_fcm_em')) < 864e5) return;
    try {
      const tk = await tokenDoAparelho();
      const r = await api('salvarAparelho', { fcm_token: tk, aparelho: marcaDispositivo() });
      if (tk !== lerLocal('lumi_fcm')) api('removerAparelho', { fcm_token: lerLocal('lumi_fcm') }).catch(() => {});
      gravarLocal('lumi_fcm', tk); gravarLocal('lumi_fcm_em', String(Date.now()));
      ME.avisos_celular.aparelhos = r.aparelhos;
    } catch (e) { /* tenta amanhã */ }
  }

  // ---------- 12.4 Arte de story com os horários livres ----------
  const ST = { modelo: 'semana', dia: '', disp: null, livres: null, canvas: null };
  const MODELOS_STORY = [['semana', 'Semana'], ['elegante', 'Elegante'], ['dia', 'Um dia']];
  function coresStory() {
    const e = ME.estabelecimento;
    if (!temSite()) { const c = (CORES[e.cor] || CORES.grafite)[0]; return { base: c, destaque: '#ffffff' }; }
    const c = corDoSite();
    return { base: c[2] || '#1d1b22', destaque: c[3] || '#ffffff' };
  }
  const luz = h => { const m = String(h).replace('#', ''); const v = [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const escurecer = (h, k) => { const m = String(h).replace('#', ''); return '#' + [0, 2, 4].map(i => Math.round(parseInt(m.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join(''); };

  /** Mesmas regras do site da cliente: horários em que o serviço mais curto cabe. */
  function calcularLivres(d, maxDias) {
    const passo = d.passo_min || 30, gap = d.intervalo_min || 0;
    const ativos = (ME.servicos || []).filter(s => sim(s.ativo) && num(s.duracao_min) > 0);
    const menor = ativos.length ? Math.min.apply(null, ativos.map(s => num(s.duracao_min))) : passo;
    const res = [];
    for (let i = 0; i < d.janela_dias && i < (maxDias || 31); i++) {
      const k = somaDias(d.hoje, i), bl = d.horarios[diaDaSemana(k)] || d.horarios[String(diaDaSemana(k))] || [];
      const oc = new Set(d.ocupados[k] || []);
      const passou = t => i === 0 && t <= d.agora_min + 60;
      const cabe = t => {
        const n = Math.ceil((menor + gap) / passo), b = bl.find(([a, z]) => t >= a && t < z);
        if (!b || t + menor > b[1]) return false;
        for (let j = 0; j < n; j++) { const x = t + j * passo; if (x >= b[1]) break; if (oc.has(x) || passou(x)) return false; }
        return true;
      };
      const livres = [];
      bl.forEach(([a, z]) => { for (let t = a; t + passo <= z; t += passo) if (!passou(t) && !oc.has(t) && cabe(t)) livres.push(t); });
      if (livres.length) res.push({ data: k, livres: livres });
    }
    return res;
  }
  const diaDaSemana = s => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay();
  const hmS = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const nomeDiaCurto = (k, i0) => k === hoje() ? 'Hoje' : k === somaDias(hoje(), 1) ? 'Amanhã' : CURTOS[diaDaSemana(k)] + ' ' + k.slice(8, 10) + '/' + k.slice(5, 7);

  async function abrirStory() {
    if (!pode('story')) return mostrarTrava('story');
    abrirSheet('<h3>Arte para o story</h3><div class="empty" style="margin-top:12px">Buscando seus horários livres...</div>');
    try {
      const r = await fetch(LUMI_API + '?acao=disponibilidade&s=' + encodeURIComponent(ME.estabelecimento.slug)).then(x => x.json());
      if (!r.ok) throw new Error(r.erro || 'Não consegui buscar os horários.');
      ST.disp = r.disponibilidade; ST.livres = calcularLivres(ST.disp);
    } catch (e) {
      abrirSheet('<h3>Arte para o story</h3><p class="err">' + esc(e.message || 'Sem conexão.') + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
      return;
    }
    if (!ST.livres.length) { abrirSheet('<h3>Arte para o story</h3><p class="hint">Sua agenda não tem horários livres nos próximos dias. 🎉</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    if (!ST.livres.some(x => x.data === ST.dia)) ST.dia = ST.livres[0].data;
    try { await Promise.all(['800 64px Outfit', '600 40px Outfit', '500 36px Inter', 'italic 500 80px "Playfair Display"', '600 60px "Playfair Display"'].map(f => document.fonts.load(f))); } catch (e) { /* usa a letra padrão */ }
    desenharStory();
  }
  function desenharStory() {
    const dias = ST.modelo === 'dia' ? ST.livres.filter(x => x.data === ST.dia) : ST.livres.slice(0, 7);
    ST.canvas = pintarStory(ST.modelo, dias);
    abrirSheet('<h3>Arte para o story</h3><p class="hint">Com os seus horários livres de agora. Escolha o estilo e compartilhe.</p>' +
      '<div class="chips" style="margin:10px 0">' + MODELOS_STORY.map(m => '<button type="button" class="opt' + (ST.modelo === m[0] ? ' on' : '') + '" data-sm="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' +
      (ST.modelo === 'dia' ? '<div class="chips" style="margin:0 0 10px">' + ST.livres.slice(0, 10).map(x => '<button type="button" class="opt' + (ST.dia === x.data ? ' on' : '') + '" data-sd="' + x.data + '">' + nomeDiaCurto(x.data) + '</button>').join('') + '</div>' : '') +
      '<div class="story-prev"><img alt="Prévia da arte" src="' + ST.canvas.toDataURL('image/jpeg', .85) + '"></div>' +
      '<div class="acts"><button class="go" data-share>Compartilhar</button><button class="btn" data-baixar>Baixar imagem</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-sm]').forEach(b => b.onclick = () => { ST.modelo = b.dataset.sm; desenharStory(); });
    el.querySelectorAll('[data-sd]').forEach(b => b.onclick = () => { ST.dia = b.dataset.sd; desenharStory(); });
    const arquivo = () => new Promise(ok => ST.canvas.toBlob(b => ok(new File([b], 'horarios-livres.png', { type: 'image/png' })), 'image/png'));
    const baixar = async () => { if (await salvarImagens([await arquivo()]) !== 'cancelou') marcarPU('divulgar'); };   // v4 mídias
    el.querySelector('[data-baixar]').onclick = baixar;
    el.querySelector('[data-share]').onclick = async () => {
      const f = await arquivo();
      const r = await compartilharFotos([f], 'Horários livres');
      if (r === 'ok') marcarPU('divulgar'); else if (!r) baixar();
    };
  }

  function pintarStory(modelo, dias) {
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), cor = coresStory(), nome = ME.estabelecimento.nome_studio;
    const claro = luz(cor.base) > .45;
    const link = String(ME.link_agendamento).replace(/^https?:\/\//, '');
    const txt = (t, x, y, font, color, align) => { g.font = font; g.fillStyle = color; g.textAlign = align || 'center'; g.fillText(t, x, y); };
    const caber = (t, font, max) => { g.font = font; let s = t; while (g.measureText(s).width > max && s.length > 4) s = s.slice(0, -2); return s === t ? t : s + '…'; };
    const pilula = (x, y, w, h, fundo, borda) => { g.beginPath(); g.roundRect(x, y, w, h, h / 2); if (fundo) { g.fillStyle = fundo; g.fill(); } if (borda) { g.strokeStyle = borda; g.lineWidth = 3; g.stroke(); } };
    const chipsDoDia = (lista, x0, y, larg, max, fundo, corTxt, borda) => {
      const w = 164, h = 70, gap = 16, porLinha = Math.floor((larg + gap) / (w + gap));
      const mostrar = lista.length > max ? lista.slice(0, max - 1) : lista;
      mostrar.forEach((t, i) => { const cx = x0 + (i % porLinha) * (w + gap), cy = y + Math.floor(i / porLinha) * (h + gap); pilula(cx, cy, w, h, fundo, borda); txt(hmS(t), cx + w / 2, cy + 47, '600 36px Outfit', corTxt); });
      if (lista.length > max) { const i = mostrar.length, cx = x0 + (i % porLinha) * (w + gap), cy = y + Math.floor(i / porLinha) * (h + gap); txt('+' + (lista.length - mostrar.length), cx + w / 2, cy + 47, '600 34px Outfit', corTxt); }
      return Math.ceil(Math.min(lista.length, max) / porLinha) * (h + gap);
    };
    if (modelo === 'elegante') {
      const tinta = claro ? escurecer(cor.base, .55) : cor.base, ouro = luz(cor.destaque) < .8 ? cor.destaque : tinta;
      g.fillStyle = '#f8f3ec'; g.fillRect(0, 0, W, H);
      g.strokeStyle = ouro; g.lineWidth = 3; g.strokeRect(54, 54, W - 108, H - 108); g.lineWidth = 1.5; g.strokeRect(72, 72, W - 144, H - 144);
      txt(caber(nome.toUpperCase(), '600 34px Inter', 820), W / 2, 210, '600 34px Inter', tinta);
      txt('Horários', W / 2, 360, 'italic 500 120px "Playfair Display"', tinta);
      txt('disponíveis', W / 2, 470, 'italic 500 120px "Playfair Display"', ouro);
      let y = 600;
      const max = Math.min(dias.length, 6);
      const alt = (H - 330 - y) / Math.max(max, 1);
      dias.slice(0, max).forEach(d => {
        txt(nomeDiaCurto(d.data), W / 2, y + 44, '600 44px "Playfair Display"', tinta);
        const lista = d.livres.slice(0, 5).map(hmS).join('  ·  ') + (d.livres.length > 5 ? '  ·  +' + (d.livres.length - 5) : '');
        txt(caber(lista, '500 36px Inter', 860), W / 2, y + 100, '500 36px Inter', '#5a524b');
        y += Math.min(alt, 175);
      });
      txt('Agende pelo link na bio', W / 2, H - 230, 'italic 500 54px "Playfair Display"', tinta);
      txt(caber(link, '500 30px Inter', 860), W / 2, H - 170, '500 30px Inter', '#8a8078');
      return cv;
    }
    // Fundo colorido (Semana e Um dia)
    const fundo = g.createLinearGradient(0, 0, W, H);
    fundo.addColorStop(0, cor.base); fundo.addColorStop(1, claro ? escurecer(cor.base, .9) : escurecer(cor.base, .62));
    g.fillStyle = fundo; g.fillRect(0, 0, W, H);
    const corTxt = claro ? '#231f1c' : '#ffffff', suave = claro ? 'rgba(35,31,28,.62)' : 'rgba(255,255,255,.72)';
    const corChip = claro ? escurecer(cor.destaque === '#ffffff' ? cor.base : cor.destaque, .8) : cor.destaque;
    const txtChip = luz(corChip) > .5 ? '#1d1b22' : '#ffffff';
    if (corAzul()) { LumiAzul.fundo(g, W, H, 1); LumiAzul.quadro(g, W, H, '#ffffff'); LumiAzul.borboleta(g, W / 2, 106, 104, '#ffffff'); }
    else { g.globalAlpha = .08; g.fillStyle = corTxt; g.beginPath(); g.arc(W - 80, 260, 300, 0, 7); g.fill(); g.beginPath(); g.arc(60, H - 200, 240, 0, 7); g.fill(); g.globalAlpha = 1; }
    txt(caber(nome, '700 46px Outfit', 900), W / 2, 200, '700 46px Outfit', corTxt);
    if (modelo === 'dia') {
      const d = dias[0];
      txt('HORÁRIOS LIVRES', W / 2, 400, '600 40px Inter', suave);
      txt(d.data === hoje() ? 'hoje' : d.data === somaDias(hoje(), 1) ? 'amanhã' : NOMES_DIAS[diaDaSemana(d.data)], W / 2, 560, '800 150px Outfit', corTxt);
      txt(d.data.slice(8, 10) + '/' + d.data.slice(5, 7), W / 2, 650, '600 56px Outfit', suave);
      const w2 = 260, h2 = 96, gap = 26, porLinha = 3, lst = d.livres.slice(0, 15);
      const x0 = (W - (porLinha * w2 + (porLinha - 1) * gap)) / 2;
      lst.forEach((t, i) => { const cx = x0 + (i % porLinha) * (w2 + gap), cy = 760 + Math.floor(i / porLinha) * (h2 + gap); pilula(cx, cy, w2, h2, corChip); txt(hmS(t), cx + w2 / 2, cy + 64, '700 50px Outfit', txtChip); });
      if (d.livres.length > 15) txt('e mais ' + (d.livres.length - 15) + ' horário(s)', W / 2, 760 + 5 * (h2 + gap) + 50, '500 36px Inter', suave);
    } else {
      txt('Horários livres', W / 2, 360, '800 104px Outfit', corTxt);
      txt('da semana', W / 2, 460, '800 104px Outfit', corTxt);
      let y = 570;
      const espaco = H - 360 - y;
      const lista = dias.slice(0, 6);
      const maxPorDia = lista.length <= 3 ? 10 : 5;
      lista.forEach(d => {
        if (y > 570 + espaco - 120) return;
        txt(nomeDiaCurto(d.data), 90, y + 44, '700 44px Outfit', corTxt, 'left');
        y += 70;
        y += chipsDoDia(d.livres, 90, y, W - 180, maxPorDia, null, corTxt, claro ? 'rgba(35,31,28,.45)' : 'rgba(255,255,255,.55)') + 18;
      });
    }
    pilula(140, H - 290, W - 280, 120, corTxt);
    txt('Agende pelo link na bio ✨', W / 2, H - 213, '700 46px Outfit', claro ? '#ffffff' : cor.base);
    txt(caber(link, '500 30px Inter', 860), W / 2, H - 110, '500 30px Inter', suave);
    return cv;
  }

  // ---------- 12.5 Mercado Pago ----------
  const mpDisponivel = () => !!(ME && ME.mercado_pago && ME.mercado_pago.disponivel);
  const mpLiberado = () => mpDisponivel() && pode('sinal_mp');
  const mpConectado = () => !!(ME && ME.mercado_pago && ME.mercado_pago.conectado);
  /** A dona voltou do Mercado Pago com ?code=...&state=... (pode ser no Safari, fora do app). */
  async function voltouDoMercadoPago(q) {
    history.replaceState(null, '', location.pathname);
    mostrar('vAssist');
    $('wBar').style.width = '100%';
    const caixa = (h2, p, botao) => { $('wCaixa').innerHTML = '<div class="wq"><h2>' + h2 + '</h2><p class="hint">' + p + '</p>' + (botao ? '<button class="go" id="mpSeguir" style="margin-top:14px">' + botao + '</button>' : '') + '</div>'; if ($('mpSeguir')) $('mpSeguir').onclick = () => iniciar(); };
    if (q.get('error')) { caixa('Conexão não autorizada', 'Você não autorizou a conexão no Mercado Pago. Se quiser tentar de novo, abra o painel › Ajustes › Sinal.', 'Abrir o painel'); return; }
    caixa('Conectando o Mercado Pago...', 'Só um instante.');
    try {
      const r = await api('mpConectar', { code: q.get('code'), state: q.get('state') });
      caixa('Mercado Pago conectado! ✅', 'Conta: ' + esc(r.conta) + '. Se você abriu por aqui pelo app instalado, pode fechar esta janela e voltar para o app: ele confere sozinho.', TOKEN ? 'Continuar no painel' : '');
    } catch (e) {
      caixa('Não deu certo', esc(e.message), TOKEN ? 'Voltar para o painel' : '');
    }
  }
  /** No assistente: confere se a conexão já aconteceu (busca os dados de novo). */
  async function conferirMp() {
    try { const r = await api('meusDados'); ME.mercado_pago = r.mercado_pago; ME.config = r.config; } catch (e) { /* tenta de novo */ }
    return mpConectado();
  }
  async function desconectarMp() {
    if (!confirm('Desconectar o Mercado Pago? O sinal volta a ser pelo Pix com comprovante (ou fica desligado, se você não tiver chave Pix).')) return;
    carregando(true, 'Desconectando...');
    try { const r = await api('mpDesconectar'); ME.config = r.config; ME.mercado_pago.conectado = false; ME.mercado_pago.conta = ''; carregando(false); toast('Mercado Pago desconectado.'); abrirApp(); }
    catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  // ---------------------------------------------------------------
  // 13. Planos: Free, Básico e Completo
  //     O que é de um plano acima aparece com um cadeado discreto.
  //     Nada abre sozinho: só ao tocar, a explicação aparece no lugar.
  //     Nos 7 dias de teste grátis, tudo do Completo fica liberado.
  // ---------------------------------------------------------------
  const PLANO_LIVRE = { recursos: {} };
  const planoME = () => (ME && ME.plano) || PLANO_LIVRE;
  // Sem a informação do plano (API antiga), nada fica trancado
  function pode(r) { return planoME().recursos[r] !== false; }
  const NOMES_PLANO = { free: 'Free', basico: 'Standard', completo: 'Ultimate' };
  function nomePlano(p) { return NOMES_PLANO[p] || 'Standard'; }
  const RECURSO_TXT = {
    clientes: ['Clientes', 'Todas as suas clientes, sem limite, com ficha, histórico, observações, faltas e quanto cada uma já gastou.'],
    financas: ['Finanças', 'Quanto entrou no mês, o que falta receber, ticket médio e o histórico dos últimos meses.'],
    aniversariantes: ['Aniversariantes do mês', 'Veja quem faz aniversário no mês e mande os parabéns pelo WhatsApp com um toque.'],
    anamnese_pdf: ['Ficha de anamnese', 'Fichas prontas para o tipo do seu studio, para baixar em PDF ou imprimir.'],
    anamnese_online: ['A ficha online', 'A cliente preenche a anamnese pelo celular, pelo link que vai no lembrete da véspera.'],
    bloquear_cliente: ['Bloquear cliente', 'Com o número de faltas que você escolher, ou quando você quiser, a cliente não agenda mais pelo link.'],
    avisos: ['O aviso no celular', 'Receba um aviso na hora em que uma cliente agendar, remarcar ou cancelar.'],
    sinal_pix: ['O sinal', 'Peça um sinal no Pix para garantir o horário e diminuir as faltas.'],
    sinal_mp: ['O sinal pelo Mercado Pago', 'Pix que confirma sozinho e cai direto na sua conta.'],
    site: ['Meu site', 'Site próprio com 6 modelos, sua foto e as fotos dos seus trabalhos.'],
    story: ['A arte para o story', 'Uma arte pronta com os seus horários livres para postar no Instagram.'],
    cupom: ['Cupons', 'Cupons de desconto e o cupom de presente no aniversário da cliente.'],
    avaliacao: ['Avaliações', 'Depois do atendimento, a cliente dá notas e as melhores aparecem no seu site.']
  };
  const RECURSOS_COMPLETO = ['site', 'anamnese_online', 'sinal_mp', 'story', 'cupom', 'avaliacao'];
  const planoDoRecurso = r => (planoME().recurso_plano || {})[r] || (RECURSOS_COMPLETO.indexOf(r) >= 0 ? 'completo' : 'basico');
  const ICO_CADEADO = '<svg class="cad" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-label="Recurso de outro plano"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
  function precoDoPlano(p) { const v = num((planoME().precos || {})[p]); return v > 0 ? brl(v) + ' por mês' : 'Grátis'; }
  /** Ultimate em períodos longos, se houver no servidor (hoje só existe o mensal): "anual R$ 79,90/mês (R$ 958,80)". */
  function textoPeriodos(p) {
    const pl = planoME(), per = pl.periodos || {};
    if (p !== (pl.plano_com_periodos || 'completo')) return '';
    const l = Object.keys(per).filter(k => num(per[k].meses) > 1)
      .map(k => String(per[k].nome).toLowerCase() + ' ' + brl(per[k].preco_mes) + '/mês (' + brl(num(per[k].preco_mes) * num(per[k].meses)) + ')');
    return l.length ? 'Ou pague por período: ' + l.join(', ') + '.' : '';
  }
  /** Ajustes > Sua conta: quanto ela paga (no período longo mostra também o valor de cada cobrança). */
  function htmlValorPlano(e, pl) {
    const per = (pl.periodos || {})[pl.periodo], meses = num(pl.meses);
    // v3.2: entrou com cupom de indicação (ex.: 50% na 1ª mensalidade)
    const ec = pl.indicacao && pl.indicacao.entrou_com;
    if (ec && ec.desconto_agora > 0) return '<span>' + brl(e.valor_mensal) + ' por mês' + (per && meses > 1 ? ' no plano ' + esc(String(per.nome).toLowerCase()) : '') + '</span>' +
      '<span>Cupom ' + esc(ec.cupom) + ': ' + esc(ec.regra.toLowerCase()) + '. Próxima cobrança: ' + brl(pl.valor_cobranca) + '</span>';
    if (!per || meses <= 1) return '<span>' + brl(e.valor_mensal) + ' por mês</span>';
    return '<span>' + brl(e.valor_mensal) + ' por mês no plano ' + esc(String(per.nome).toLowerCase()) + '</span>' +
      '<span>Cobrança de ' + brl(pl.valor_cobranca) + ' a cada ' + meses + ' meses</span>';
  }
  // ---------- v3.2: Indique o Lumi Agenda (Ajustes > Sua conta) ----------
  /** Quanto cada indicação vale, em reais: "R$ 5,99 no Ultimate e R$ 3,99 no Standard". */
  function textoValorIndicacao(s) {
    const pr = planoME().precos || {}, u = num(pr.completo), b = num(pr.basico), n = s.por_premio, meta = n * s.pct, val = (p, k) => brl(Math.round(p * s.pct * k) / 100);
    if (!u || !b) return 'A cada ' + n + ' studios que assinarem com o seu cupom, você ganha ' + s.pct + '% da mensalidade de cada um para abater na sua.';
    return 'Com ' + n + ' indicações no ' + esc(nomePlano('completo')) + ', você ganha <b>' + val(u, n) + '</b> (' + meta + '% de uma mensalidade). Com ' + n * 2 + ', <b>' + val(u, n * 2) + '</b>' + (meta === 50 ? ', uma mensalidade inteira' : '') +
      '. Cada studio vale ' + s.pct + '% da mensalidade dele: no ' + esc(nomePlano('basico')) + ', ' + n + ' indicações dão ' + val(b, n) + '.';
  }
  /** O cupom da dona, quantas indicações pagaram, o progresso até 5 e o saldo para abater a mensalidade. */
  function desenharIndicacaoDona() {
    const box = $('indicPainel'), ind = planoME().indicacao, e = ME.estabelecimento;
    if (!ind || !ind.cupom || e.status === 'vitalicio') { box.hidden = true; return; }
    const cup = ind.especial ? ind.cupom_especial : ind.cupom, link = ind.especial ? ind.link_especial : ind.link;
    const s = ind.saldo || { indicacoes_pagas: 0, na_fila: 0, por_premio: 5, faltam: 5, saldo: 0, pct: 10 };
    const msg = 'Oi! Eu uso o Lumi Agenda no meu studio: as clientes agendam sozinhas pelo link, com confirmação automática. ' +
      (ind.especial ? 'Com o meu cupom ' + cup + ' você ganha ' + String(ind.regra_especial).toLowerCase() + '.' : 'Fala que foi indicação minha (cupom ' + cup + ').') +
      ' Dá para testar grátis: ' + link;
    const temPend = !!(ME.pagamento && ME.pagamento.id_pagamento);
    box.hidden = false;
    box.innerHTML = '<h4>Indique e ganhe desconto</h4>' +
      '<p>' + textoValorIndicacao(s) +
      (ind.especial ? ' E quem usar o seu cupom ganha ' + esc(String(ind.regra_especial).toLowerCase()) + '.' : '') + '</p>' +
      '<div class="cup"><b>' + esc(cup) + '<small>' + (ind.especial ? 'seu cupom especial' : 'seu cupom') + '</small></b><button class="btn" type="button" id="indCopiar">Copiar link</button></div>' +
      '<div class="saldo"><span>' + s.na_fila + ' de ' + s.por_premio + ' para o próximo desconto' + (s.indicacoes_pagas ? ' · ' + s.indicacoes_pagas + ' já contaram' : '') + '</span></div>' +
      '<div class="ibarra"><div class="enche" style="width:' + Math.round(s.na_fila / s.por_premio * 100) + '%"></div></div>' +
      '<p>A indicação conta quando o studio paga a primeira mensalidade cheia, sem desconto. Ao completar ' + s.por_premio + ', o desconto já entra sozinho na sua próxima mensalidade.</p>' +
      (s.ganho ? '<div class="saldo"><span>Você já ganhou ' + brl(s.ganho) + ' em descontos</span></div>' : '') +
      (s.saldo > 0 ? '<div class="saldo"><span>Seu saldo de desconto</span><b>' + brl(s.saldo) + '</b></div>' : '') +
      '<div class="acs"><a class="btn" style="flex:1" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?text=' + encodeURIComponent(msg) + '">Mandar no WhatsApp</a>' +
      (s.saldo > 0 && temPend ? '<button class="btn" style="flex:1;background:var(--brand);color:var(--onbrand);border-color:var(--brand)" type="button" id="indUsar">Usar ' + brl(s.saldo) + ' na próxima mensalidade</button>' : '') + '</div>' +
      (temPend ? '<h4 style="margin-top:6px">Tem um cupom de promoção?</h4><p>O desconto entra na sua próxima mensalidade (' + brl(ME.pagamento.valor) + ').</p>' +
        '<div class="acs"><input class="inp" id="indPromo" style="flex:1;min-width:150px" autocomplete="off" autocapitalize="characters" placeholder="Ex.: BLACKFRIDAY"><button class="btn" type="button" id="indPromoOk">Usar cupom</button></div>' : '');
    $('indCopiar').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('Link copiado!'); } catch (x) { toast('Não deu para copiar: ' + link, 5000); } };
    if ($('indUsar')) $('indUsar').onclick = usarSaldoDona;
    if ($('indPromoOk')) $('indPromoOk').onclick = usarCupomDona;
  }
  async function usarCupomDona() {
    const cod = $('indPromo').value.trim(); if (!cod) { toast('Digite o cupom.'); return; }
    carregando(true, 'Conferindo o cupom...');
    try {
      const j = await api('usarCupomPromo', { codigo: cod });
      ME = await api('meusDados');
      carregando(false); desenharAjustes();
      toast('Cupom ' + j.codigo + ' aplicado! Sua mensalidade foi de ' + brl(j.antes) + ' para ' + brl(j.valor_agora) + '. 🎉', 5000);
    } catch (err) { carregando(false); if (err.tipo !== 'sessao') toast(err.message, 4500); }
  }
  /** "Parabéns! Você indicou 5 studios..." (aparece no topo do Hoje até ela tocar em Entendi). */
  function textoPremio(g) {
    const planos = Object.keys(g.planos).map(k => g.planos[k] + ' do ' + k).join(' e ');
    const n = Object.keys(g.planos).reduce((t, k) => t + g.planos[k], 0);
    return 'Parabéns! Você já indicou ' + n + ' studios que assinaram (' + planos + '). Você ganhou ' + brl(g.valor) + ' de desconto';
  }
  function avisoPremioIndicacao() {
    const ind = planoME().indicacao;
    if (!ind || !ind.premios_novos || !ind.premios_novos.length) return '';
    const total = ind.premios_novos.reduce((t, g) => t + num(g.valor), 0), s = ind.saldo || {};
    const txt = ind.premios_novos.length === 1 ? textoPremio(ind.premios_novos[0])
      : 'Parabéns! Você completou ' + ind.premios_novos.length + ' vezes ' + (s.por_premio || 5) + ' indicações que assinaram. Você ganhou ' + brl(total) + ' de desconto';
    return '<div class="aviso g" style="display:block"><b style="color:var(--ink)">🎉 Parabéns!</b> ' + esc(txt.replace(/^Parabéns! /, '')) + (s.saldo > 0 ? '. O saldo de ' + brl(s.saldo) + ' fica guardado para a sua próxima mensalidade.' : ', que já foi abatido da sua mensalidade.') +
      ' A contagem recomeça: indique novas profissionais para ganhar de novo.<br><button type="button" class="lnk" id="avPremioOk" style="min-height:36px;padding:0;color:var(--ink);font-weight:600">Entendi</button></div>';
  }
  async function premioVisto() {
    const ind = planoME().indicacao; if (ind) ind.premios_novos = [];
    desenharAvisos();
    try { await api('premioVisto'); } catch (e) { /* aparece de novo na próxima vez */ }
  }
  async function usarSaldoDona() {
    carregando(true, 'Abatendo da sua mensalidade...');
    try {
      const j = await api('usarSaldoIndicacao');
      ME = await api('meusDados');
      carregando(false);
      desenharAjustes();
      toast(j.paga_com_saldo ? 'Sua mensalidade foi paga com o saldo! 🎉' : brl(j.abatido) + ' abatidos. Agora a mensalidade é ' + brl(j.valor_agora) + '.', 4500);
    } catch (err) { carregando(false); if (err.tipo !== 'sessao') toast(err.message, 4500); }
  }
  function linkMudarPlano(p) {
    const w = soDig(planoME().whatsapp_lumi || '');
    if (!w) return '';
    return wa(w, 'Oi! Sou do ' + ME.estabelecimento.nome_studio + ' e quero mudar para o plano ' + nomePlano(p) + ' do Lumi Agenda.');
  }
  /** v3.5: dá para mudar para este plano aqui mesmo, pagando só a diferença? (plano menor continua pelo WhatsApp) */
  const ORDEM_PLANO = ['free', 'basico', 'completo'];
  function podeTrocar(p) {
    const pl = planoME(), atual = pl.contratado || (ME.estabelecimento || {}).plano;
    return !!pl.troca_online && ORDEM_PLANO.indexOf(p) > ORDEM_PLANO.indexOf(atual);
  }
  /** Botão "Quero o plano X": abre o pagamento no painel ou, se não der, o WhatsApp como antes. */
  function botaoPlano(p, texto, estilo) {
    const st = estilo ? ' style="' + estilo + '"' : '', l = linkMudarPlano(p);
    if (podeTrocar(p)) return '<button type="button" class="lnk" data-trocar-plano="' + p + '"' + st + '>' + esc(texto) + '</button>';
    return l ? '<a class="lnk" href="' + esc(l) + '" target="_blank" rel="noopener"' + st + '>' + esc(texto) + '</a>' : '';
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-trocar-plano]'); if (b) { ev.preventDefault(); abrirTrocaPlano(b.dataset.trocarPlano); } });
  /** Explicação curta do cadeado (no lugar do recurso, nunca por cima da tela). */
  function htmlTrava(r, grande) {
    const p = planoDoRecurso(r), t = RECURSO_TXT[r] || [r, ''], l = botaoPlano(p, 'Quero o plano ' + nomePlano(p));
    return '<div class="trava' + (grande ? ' g' : '') + '">' + ICO_CADEADO + '<div><b>' + esc(t[0]) + (/s( |$)/.test(String(t[0]).split(' e ')[0]) ? ' são do plano ' : ' é do plano ') + nomePlano(p) + '</b>' +
      '<span>' + esc(t[1]) + ' Plano ' + nomePlano(p) + ': ' + precoDoPlano(p) + '.</span>' +
      (l || '<span>Para mudar de plano, fale com a Lumi Agenda.</span>') + '</div></div>';
  }
  /** Para botões dentro de outras telas (ex.: Ficha da cliente): mostra a explicação no próprio quadro. */
  function mostrarTrava(r) {
    abrirSheet('<h3>' + esc((RECURSO_TXT[r] || [''])[0]) + '</h3>' + htmlTrava(r) + '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
  }
  /** Coloca (ou tira) o cadeado de um item. Ao tocar, a explicação abre logo abaixo dele. */
  function travarItem(el, r) {
    if (!el) return;
    const trava = !pode(r);
    el.classList.toggle('trancado', trava);
    const c = el.querySelector(':scope > .cad');
    if (trava && !c) el.insertAdjacentHTML('beforeend', ICO_CADEADO);
    if (!trava && c) c.remove();
    if (trava) el.dataset.trava = r; else delete el.dataset.trava;
    const info = el.nextElementSibling;
    if (info && info.classList.contains('trava-it') && !trava) info.remove();
  }
  // O toque num item trancado é pego antes do clique normal dele
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-trava]');
    if (!el) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const prox = el.nextElementSibling;
    if (prox && prox.classList.contains('trava-it')) { prox.remove(); return; }
    el.insertAdjacentHTML('afterend', '<div class="trava-it">' + htmlTrava(el.dataset.trava) + '</div>');
  }, true);
  /** Abas Clientes e Finanças: no plano Free mostram só a explicação. */
  function abaTrancada(r, idAba, idTrava) {
    const trava = !pode(r);
    $(idAba).classList.toggle('so-trava', trava);
    $(idTrava).hidden = !trava;
    if (trava) $(idTrava).innerHTML = htmlTrava(r, true);
    return trava;
  }
  /** Cadeado pequeno nas abas de baixo. */
  function marcarAbas() {
    [['clientes', 'clientes'], ['financas', 'financas'], ['marketing', 'marketing']].forEach(x => {
      const b = document.querySelector('#tabs button[data-t="' + x[0] + '"]'); if (!b) return;
      const c = b.querySelector('.cad');
      if (!pode(x[1]) && !c) b.insertAdjacentHTML('beforeend', ICO_CADEADO);
      if (pode(x[1]) && c) c.remove();
    });
  }
  /** Plano Free: aviso discreto quando o mês está perto do limite de agendamentos. */
  function avisoUsoFree() {
    const u = planoME().uso; if (!u) return '';
    const n = num(u.agendamentos_mes), lim = num(u.limite_agendamentos);
    const mais = ' ' + botaoPlano('basico', 'Ver o Standard', 'min-height:auto;padding:0;color:inherit;font-weight:600');
    if (n >= lim) return '<div class="aviso r">Sua agenda online chegou a ' + lim + ' agendamentos este mês (limite do plano Free). Até o fim do mês, a página pede para a cliente chamar você no WhatsApp. No Standard não tem limite.' + mais + '</div>';
    if (n >= lim - 5) return '<div class="aviso">Plano Free: ' + n + ' de ' + lim + ' agendamentos pelo link este mês.' + mais + '</div>';
    return '';
  }
  /** Ajustes > Sua conta: o que cada plano tem (abre e fecha no lugar). */
  function htmlPlanos(atual) {
    const verFree = atual === 'free' || planoME().free_aberto !== false;   // v4.0: o Free não aceita mais studios novos
    const P3 = [
      ['free', 'Link padrão com o selo Lumi Agenda, até 30 agendamentos por mês e 5 serviços, agenda do dia, lembrete com um toque e calculadora de preço.'],
      ['basico', (verFree ? 'Tudo do Free, sem limite e sem selo, mais clientes ilimitadas' : 'Agendamentos e clientes sem limite') + ', aniversariantes, finanças, anamnese em PDF, bloquear cliente, aviso no celular e sinal no Pix.'],
      ['completo', 'Tudo do Standard, mais os 6 modelos de site com fotos, anamnese online, sinal pelo Mercado Pago, combos e promoções, arte de story, cupons e avaliações.']
    ].filter(x => x[0] !== 'free' || verFree);
    return '<details class="planos"><summary>Ver o que cada plano tem ›</summary>' + P3.map(x => '<div class="pl' + (x[0] === atual ? ' on' : '') + '"><b>' + nomePlano(x[0]) + ' · ' + precoDoPlano(x[0]) + '</b><span>' + esc(x[1]) + (textoPeriodos(x[0]) ? ' ' + esc(textoPeriodos(x[0])) : '') + '</span></div>').join('') +
      (['basico', 'completo'].some(podeTrocar) ? '<div class="pl" style="justify-items:start">' + ['basico', 'completo'].filter(podeTrocar).map(p => botaoPlano(p, 'Mudar para o ' + nomePlano(p), 'color:inherit;min-height:36px;padding:0;font-weight:600')).join('') + '</div>'
        : linkMudarPlano('completo') ? '<div class="pl">' + botaoPlano(atual === 'completo' ? 'basico' : atual === 'basico' ? 'completo' : 'basico', 'Quero mudar de plano', 'color:inherit;min-height:auto;padding:0') + '</div>' : '') + '</details>';
  }

  // ---------------------------------------------------------------
  // 15. v3.2: ajustes antes do lançamento
  //  15.1 Liberar agenda do próximo mês
  //  15.2 Folgas de vários dias ou do mês inteiro
  //  15.3 Agendar manualmente (modo dona: pode tudo)
  //  15.4 Story do antes e depois
  //  15.5 Finanças: sinais recebidos e extrato
  // ---------------------------------------------------------------

  // ---------- 15.1 Agenda aberta até quando (mesma conta do servidor) ----------
  const ultimoDia = s => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0)).toISOString().slice(0, 10);
  const proxMes = s => somaDias(ultimoDia(s), 1);
  const ehDataTxt = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  const pegaDia = (b, dia) => b.data === dia || (ehDataTxt(b.data_fim) && b.data <= dia && dia <= b.data_fim);
  function liberadaAte() { const v = String((ME.config || {}).agenda_liberada_ate || ''); return ehDataTxt(v) && v >= hoje() ? v : ''; }
  function fimDaAgenda() {
    const c = ME.config || {}, h = hoje();
    const jan = String(c.janela_dias) === '0' ? 0 : num(c.janela_dias) || 15;
    let fim = jan === 0 ? ultimoDia(h) : somaDias(h, jan - 1);
    const lib = liberadaAte(); if (lib && lib > fim) fim = lib;
    return fim;
  }
  /** Do dia 20 em diante, lembra a dona de liberar o mês seguinte (se ainda não está aberto). */
  function precisaLiberar() {
    const h = hoje();
    return +h.slice(8, 10) >= 20 && fimDaAgenda() < ultimoDia(proxMes(h));
  }

  $('btLiberar').onclick = () => abrirLiberar();
  function abrirLiberar() {
    const h = hoje(), fim = fimDaAgenda(), lib = liberadaAte();
    const meses = []; let m = proxMes(h);
    for (let i = 0; i < 3; i++) { meses.push(ultimoDia(m)); m = proxMes(m); }
    const botoes = meses.map((u, i) => {
      const jaAberta = fim >= u && lib !== u;
      return '<button type="button" class="opt' + (lib === u ? ' on' : '') + '" data-lib="' + u + '"' + (jaAberta ? ' disabled' : '') + '>' +
        (i === 0 ? 'Liberar o mês que vem: ' : 'Liberar até ') + nomeMes(u) + '<small>' + (lib === u ? 'liberado ✓ · clientes agendam até ' + fmtDMA(u) : jaAberta ? 'já está aberta' : 'as clientes agendam até ' + fmtDMA(u)) + '</small></button>';
    }).join('');
    abrirSheet('<h3>Liberar agenda do próximo mês</h3>' +
      '<p class="hint">Hoje as clientes conseguem agendar até <b>' + fmtDMA(fim) + '</b>. Quando quiser (por exemplo, no fim do mês), libere o mês seguinte inteiro e elas já podem marcar.</p>' +
      '<div class="opts">' + botoes + '</div>' +
      (lib ? '<button class="btn" data-desfazer style="width:100%;margin-top:12px">Desfazer a liberação</button><p class="hint" style="margin-top:8px">Quem já marcou continua marcada. Só para de aparecer horário novo depois da regra normal.</p>' : '') +
      '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-lib]').forEach(b => b.onclick = () => { if (b.dataset.lib !== lib) salvarLiberacao(b.dataset.lib); });
    const d = el.querySelector('[data-desfazer]'); if (d) d.onclick = () => salvarLiberacao('');
  }

  async function salvarLiberacao(ate) {
    carregando(true, 'Salvando...');
    try {
      const r = await api('salvarConfig', { config: { agenda_liberada_ate: ate } });
      ME.config = r.config; limparCache(); guardarLocal('meusDados', {}, ME);
      carregando(false); desenharAjustes(); desenharAvisos();
      if (!ate) { fecharSheet(); toast('Pronto. A agenda voltou para a regra normal.'); return; }
      const msg = 'A agenda de ' + nomeMes(ate) + ' já está aberta! ✨ Garanta o seu horário: ' + ME.link_agendamento;
      abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Agenda de ' + esc(nomeMes(ate)) + ' liberada!</h3><p class="hint">As clientes já podem agendar até ' + fmtDMA(ate) + '. Que tal avisar?</p></div>' +
        '<div class="acts">' + (pode('story') ? '<button class="go" data-story>Criar arte para o story</button>' : '') +
        '<button class="btn" data-copiar>Copiar mensagem para as clientes</button><button class="lnk" data-fechar>Fechar</button></div>');
      const el = $('sheetIn');
      const bs = el.querySelector('[data-story]'); if (bs) bs.onclick = () => abrirStory();
      el.querySelector('[data-copiar]').onclick = async ev => {
        try { await navigator.clipboard.writeText(msg); ev.target.textContent = 'Copiado! Cole no WhatsApp ✓'; }
        catch (e) { ev.target.textContent = msg; }
      };
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  // ---------- 15.2 Folgas e bloqueios: um dia, vários dias ou o mês inteiro ----------
  const B = { tipo: 'dia', data: '', ate: '', mes: '', diaTodo: true, ini: '09:00', fim: '12:00' };
  $('btBloqueios').onclick = () => desenharBloqueios();

  function textoBloqueio(b) {
    if (b.data_fim) {
      if (b.data.slice(8) === '01' && b.data_fim === ultimoDia(b.data)) return 'Mês inteiro: ' + nomeMes(b.data) + ' de ' + b.data.slice(0, 4);
      return 'De ' + fmtDMA(b.data) + ' a ' + fmtDMA(b.data_fim);
    }
    return fmtDia(b.data);
  }

  function desenharBloqueios() {
    const h = hoje();
    const lista = (ME.bloqueios || []).filter(b => (b.data_fim || b.data) >= h).sort((a, b) => (a.data + a.inicio) < (b.data + b.inicio) ? -1 : 1);
    abrirSheet('<h3>Folgas e bloqueios</h3><p class="hint">Feche um dia, um período do dia, vários dias seguidos (de X a Y) ou o mês inteiro. As clientes não conseguem agendar nesses dias. Você ainda pode marcar alguém manualmente, se quiser.</p>' +
      '<div class="lista">' + (lista.length ? lista.map(b => '<div class="it"><div><b>' + esc(textoBloqueio(b)) + '</b><span>' + (b.data_fim ? 'Dias inteiros' : b.inicio ? esc(b.inicio + ' às ' + b.fim) : 'Dia inteiro') + (b.motivo ? ' · ' + esc(b.motivo) : '') + '</span></div><button type="button" data-arte="' + esc(b.id_bloqueio) + '">Arte</button><button type="button" data-rm="' + esc(b.id_bloqueio) + '">Remover</button></div>').join('') : '<div class="empty">Nenhuma folga marcada.</div>') + '</div>' +
      '<div class="acts"><button class="go" data-novo>+ Fechar dias ou horários</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => salvarBloqueios((ME.bloqueios || []).filter(x => x.id_bloqueio !== b.dataset.rm), 'Bloqueio removido.'));
    el.querySelectorAll('[data-arte]').forEach(b => b.onclick = () => LumiMidias.ausencia((ME.bloqueios || []).find(x => x.id_bloqueio === b.dataset.arte), true));   // v4 mídias
    el.querySelector('[data-novo]').onclick = () => {
      Object.assign(B, { tipo: 'dia', data: somaDias(hoje(), 1), ate: somaDias(hoje(), 7), mes: proxMes(hoje()), diaTodo: true });
      novoBloqueio();
    };
  }

  function novoBloqueio() {
    const h = hoje(), b1 = (v, txt, on, attr) => '<button type="button" class="opt' + (on ? ' on' : '') + '" ' + attr + '="' + v + '">' + txt + '</button>';
    const meses = []; let m = h.slice(0, 8) + '01';
    for (let i = 0; i < 6; i++) { meses.push(m); m = proxMes(m); }
    let corpo = '';
    if (B.tipo === 'dia') {
      corpo = '<div class="f" style="margin-top:12px"><label>Qual dia?<input class="inp" type="date" id="bqData" min="' + h + '" value="' + B.data + '"></label></div>' +
        '<p class="hint" style="margin:16px 0 8px">O dia inteiro?</p><div class="opts g2">' + b1('sim', 'Dia inteiro', B.diaTodo, 'data-dt') + b1('nao', 'Só um período', !B.diaTodo, 'data-dt') + '</div>' +
        (B.diaTodo ? '' : '<div class="hrow" style="margin-top:12px;grid-template-columns:auto 1fr auto 1fr"><b>De</b><select class="inp" id="bqIni">' + horasOpcoes(B.ini) + '</select><span>até</span><select class="inp" id="bqFim">' + horasOpcoes(B.fim) + '</select></div>');
    } else if (B.tipo === 'periodo') {
      corpo = '<div class="f g2" style="margin-top:12px"><label>De<input class="inp" type="date" id="bqData" min="' + h + '" value="' + B.data + '"></label>' +
        '<label>Até (inclusive)<input class="inp" type="date" id="bqAte" min="' + h + '" value="' + B.ate + '"></label></div>';
    } else {
      corpo = '<p class="hint" style="margin:16px 0 8px">Qual mês?</p><div class="opts g2">' +
        meses.map((x, i) => b1(x, nomeMes(x).replace(/^./, c => c.toUpperCase()) + (i === 0 ? '<small>de hoje até o dia ' + ultimoDia(x).slice(8) + '</small>' : ''), B.mes === x, 'data-mes')).join('') + '</div>';
    }
    abrirSheet('<h3>Fechar dias ou horários</h3>' +
      '<p class="hint" style="margin:12px 0 8px">Como você quer fechar?</p><div class="opts g3" style="grid-template-columns:repeat(3,1fr)">' +
      b1('dia', 'Um dia', B.tipo === 'dia', 'data-tp') + b1('periodo', 'Vários dias', B.tipo === 'periodo', 'data-tp') + b1('mes', 'Mês inteiro', B.tipo === 'mes', 'data-tp') + '</div>' +
      corpo +
      '<p class="hint" style="margin:16px 0 8px">Qual o motivo? (toque para salvar)</p><div class="opts g2" id="bqMotivos">' + ['Folga', 'Férias', 'Feriado', 'Questões médicas', 'Curso', 'Compromisso', 'Outro'].map(x => '<button type="button" class="opt" data-m="' + x + '">' + x + '</button>').join('') + '</div>' +
      '<p class="err" id="bqErro" style="margin-top:10px"></p><div class="acts"><button class="lnk" data-voltar>Voltar</button></div>');
    const el = $('sheetIn');
    const ler = () => {
      if ($('bqData')) B.data = $('bqData').value;
      if ($('bqAte')) B.ate = $('bqAte').value;
      if ($('bqIni')) { B.ini = $('bqIni').value; B.fim = $('bqFim').value; }
    };
    el.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { ler(); B.tipo = b.dataset.tp; novoBloqueio(); });
    el.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { ler(); B.diaTodo = b.dataset.dt === 'sim'; novoBloqueio(); });
    el.querySelectorAll('[data-mes]').forEach(b => b.onclick = () => { B.mes = b.dataset.mes; novoBloqueio(); });
    el.querySelector('[data-voltar]').onclick = desenharBloqueios;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
      ler();
      const erro = t => { $('bqErro').textContent = t; };
      let novo;
      if (B.tipo === 'dia') {
        if (!B.data) return erro('Escolha o dia.');
        if (B.data < h) return erro('Escolha um dia de hoje em diante.');
        if (!B.diaTodo && paraMin(B.ini) >= paraMin(B.fim)) return erro('O fim precisa ser depois do início.');
        novo = { data: B.data, inicio: B.diaTodo ? '' : B.ini, fim: B.diaTodo ? '' : B.fim, motivo: b.dataset.m };
      } else if (B.tipo === 'periodo') {
        if (!B.data || !B.ate) return erro('Escolha o primeiro e o último dia.');
        if (B.data < h) return erro('O primeiro dia precisa ser de hoje em diante.');
        if (B.ate < B.data) return erro('O último dia precisa ser depois do primeiro.');
        novo = B.ate === B.data ? { data: B.data, inicio: '', fim: '', motivo: b.dataset.m } : { data: B.data, data_fim: B.ate, inicio: '', fim: '', motivo: b.dataset.m };
      } else {
        if (!B.mes) return erro('Escolha o mês.');
        const ini = B.mes < h ? h : B.mes, fim = ultimoDia(B.mes);
        novo = ini === fim ? { data: ini, inicio: '', fim: '', motivo: b.dataset.m } : { data: ini, data_fim: fim, inicio: '', fim: '', motivo: b.dataset.m };
      }
      const ok = await salvarBloqueios((ME.bloqueios || []).concat([novo]), 'Bloqueio salvo.');
      if (ok) { LumiMidias.ausencia(novo); avisarClientesNoBloqueio(novo); }   // v4 mídias: já mostra a arte para avisar as clientes
    });
  }

  async function salvarBloqueios(lista, msg) {
    carregando(true, 'Salvando...');
    try {
      const r = await api('salvarBloqueios', soMudados('bloqueios', lista, ME.bloqueios || [], 'id_bloqueio'));
      ME.bloqueios = r.bloqueios;
      carregando(false);
      toast(msg);
      desenharBloqueios();
      desenharAjustes();
      if (P.tab === 'hoje') desenharHoje();   // os horários livres da agenda mudam na hora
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
      const r = await api('agenda', { inicio: bq.data, fim: bq.data_fim || bq.data });
      const afetadas = r.agendamentos.filter(a => a.status === 'confirmado' &&
        (!bq.inicio || (paraMin(a.hora) < paraMin(bq.fim) && paraMin(a.hora) + num(a.duracao_min) > paraMin(bq.inicio))));
      if (afetadas.length) {
        toast('Atenção: ' + afetadas.length + ' cliente(s) já marcada(s) nesses dias: ' + afetadas.slice(0, 6).map(a => primeiroNome(a.cliente_nome) + ' ' + fmtDM(a.data) + ' às ' + a.hora).join(', ') + (afetadas.length > 6 ? '...' : '') + '. Fale com ela(s) e cancele pelo painel se precisar.', 10000);
      }
    } catch (e) { /* só um aviso extra */ }
  }

  // ---------- 15.3 Agendar manualmente (modo dona: pode tudo) ----------
  // Qualquer dia e hora (00:00 a 23:59), fora do expediente, em folga ou além da agenda aberta.
  // A cliente não vê essa opção. Sem sinal e sem contar no limite do plano Free.
  // v4 agendamento: itens = o que ela marcou, no formato da conta: { s: serviço } · { c: combo } · { p: compra, s: serviço } (sessão) · { nome, duracao_min, preco }
  const MN = { data: '', hora: '', itens: [], compras: [], cli: null, outroAberto: false, outro: '', outroDur: '', outroPreco: '', semOfertas: false, durMao: false, precoMao: false, dur: '', preco: '', whats: '', nome: '', nasc: '', obs: '', vaga: null, clientes: null, ags: null, agsErro: false, ag: null };
  $('dNovo').onclick = () => abrirManual(P.dia);

  /** vaga (opcional): espaço livre tocado na agenda; já preenche o dia e a hora. pre (opcional): cliente e serviços já escolhidos. */
  async function abrirManual(dia, vaga, pre) {
    Object.assign(MN, { vaga: vaga || null, data: dia || hoje(), hora: vaga ? hm(vaga.ini) : '', itens: [], compras: [], cli: null, outroAberto: false, outro: '', outroDur: '', outroPreco: '', semOfertas: false, durMao: false, precoMao: false,
      dur: '', preco: '', whats: '', nome: '', nasc: '', obs: '', ags: null, agsErro: false, ag: null }, pre || {});
    desenharManual();
    $('sheetIn').scrollTop = 0;
    if (vaga) carregarAgendadas();
    if (MN.clientes === null && pode('clientes')) {
      MN.clientes = [];
      try { MN.clientes = (await api('clientes')).clientes || []; preencherListaManual(); } catch (e) { MN.clientes = null; }
    } else preencherListaManual();
  }

  // ---------- Encaixe: puxar uma cliente que já está agendada (v3.4c) ----------
  const DIAS_AGENDADAS = 365;
  const quandoAg = a => fmtDia(a.data) + ' às ' + a.hora;
  async function carregarAgendadas() {
    const vg = MN.vaga;
    MN.agsErro = false;
    try {
      const r = await api('agenda', { inicio: hoje(), fim: somaDias(hoje(), DIAS_AGENDADAS) });
      if (MN.vaga !== vg) return;
      MN.ags = r.agendamentos || [];
    } catch (e) { if (MN.vaga !== vg) return; MN.agsErro = true; }
    listarAgendadas();
  }
  /** Só quem ainda vai ser atendida, em ordem alfabética (dois horários = duas linhas). */
  function agendadas() {
    const h = hoje(), agora = agoraMin();
    return (MN.ags || []).filter(a => a.status === 'confirmado' && !a.inicio_atendimento && (a.data > h || paraMin(a.hora) > agora))
      .sort((a, b) => String(a.cliente_nome).localeCompare(String(b.cliente_nome), 'pt-BR', { sensitivity: 'base' }) || (a.data + a.hora < b.data + b.hora ? -1 : 1));
  }
  function listarAgendadas() {
    const el = $('puxLista'); if (!el) return;
    if (MN.agsErro) {
      el.innerHTML = '<p class="hint">Não consegui carregar a lista.</p><button type="button" class="btn" data-denovo>Tentar de novo</button>';
      el.querySelector('[data-denovo]').onclick = () => { el.innerHTML = '<p class="hint">Carregando...</p>'; carregarAgendadas(); };
      return;
    }
    if (!MN.ags) { el.innerHTML = '<p class="hint">Carregando...</p>'; return; }
    const todas = agendadas(), q = norm($('puxBusca').value);
    const l = todas.filter(a => !q || norm(a.cliente_nome + ' ' + a.servico_nome).includes(q));
    el.innerHTML = l.map(a => '<button type="button" class="pux-it" data-pux="' + esc(a.id_agendamento) + '"><b>' + esc(a.cliente_nome) + '</b><span>' +
      esc(quandoAg(a)) + '</span><small>' + esc(LumiOfertas.nomeServicos(a, true)) + ' · ' + dur(num(a.duracao_min)) + '</small></button>').join('') ||
      '<p class="hint">' + (todas.length ? 'Nenhuma cliente encontrada.' : 'Nenhuma cliente agendada para os próximos dias.') + '</p>';
    el.querySelectorAll('[data-pux]').forEach(b => b.onclick = () => {
      lerManual(); MN.ag = todas.filter(a => a.id_agendamento === b.dataset.pux)[0]; desenharManual();
    });
  }
  /** Texto do aviso quando o serviço passa do espaço livre. Vazio = cabe, segue sem perguntar nada. */
  function passaDoEspaco() {
    let v = MN.vaga;
    const ini = paraMin(MN.hora), termina = ini + num(MN.ag ? MN.ag.duracao_min : MN.dur);
    // Puxando alguém do mesmo dia, o horário antigo dela também fica livre
    if (MN.ag && MN.ag.data === v.dia) {
      v = vagasDoDia(v.dia, MN.ags.filter(a => a.data === v.dia && a.id_agendamento !== MN.ag.id_agendamento))
        .filter(x => x.ini <= ini && x.fim > ini)[0] || v;
    }
    if (termina <= v.fim) return '';
    const t = 'Começando às ' + hm(ini) + ', o serviço termina às ' + (termina >= 1440 ? hm(termina - 1440) + ' do dia seguinte' : hm(termina)) + ' e ', as = ', às ' + hm(v.limT) + '.';
    if (v.lim === 'cliente') return t + (termina > v.limT ? 'extrapola o limite do próximo atendimento' : 'entra no intervalo antes do próximo atendimento') + as;
    return t + (v.lim === 'almoco' ? 'passa do início do seu almoço' : v.lim === 'bloqueio' ? 'entra num horário que você bloqueou' : 'passa do fim do seu expediente') + as;
  }
  function confirmarEncaixe() {
    lerManual();
    const falta = faltaNoManual();
    if (falta) { $('mnErro').textContent = falta; return; }
    const envia = MN.ag ? enviarRemarcacao : enviarManual, aviso = passaDoEspaco();
    if (!aviso) return envia(false);
    abrirSheet('<h3>Passa do horário livre</h3><p class="hint">' + esc(aviso) + ' Tem certeza que quer continuar?</p>' +
      '<div class="acts"><button class="go" data-sim>Sim, continuar</button><button class="btn" data-nao>Voltar e mudar</button></div>');
    // Bateu com a próxima cliente e ela já confirmou: não pergunta de novo
    $('sheetIn').querySelector('[data-sim]').onclick = () => envia(MN.vaga.lim === 'cliente');
    $('sheetIn').querySelector('[data-nao]').onclick = () => desenharManual();
  }
  async function enviarRemarcacao(forcar) {
    const a = MN.ag;
    carregando(true, 'Remarcando...');
    try {
      const r = await api('remarcarManual', { id_agendamento: a.id_agendamento, data: MN.data, hora: MN.hora, forcar: !!forcar });
      carregando(false); limparCache(); CL.lista = null;
      const n = r.agendamento;
      abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Cliente encaixada</h3><p class="hint">' + esc(n.cliente_nome) + ' · ' + esc(n.servico_nome) + '<br>' + esc(quandoAg(n)) +
        '</p><p class="hint">O horário antigo (' + esc(quandoAg(r.antes)) + ') ficou livre.</p></div>' +
        '<div class="acts">' + (r.whatsapp_cliente ? '<a class="btn wa" href="' + esc('https://api.whatsapp.com/send?phone=' + r.whatsapp_cliente + '&text=' + encodeURIComponent(r.mensagem)) + '" target="_blank" rel="noopener">Avisar no WhatsApp</a>' : '') +
        '<button class="go" data-ver>Ver na agenda</button></div>');
      $('sheetIn').querySelector('[data-ver]').onclick = () => { fecharSheet(); P.dia = n.data; trocarAba('hoje'); };
    } catch (e) {
      carregando(false);
      if (e.tipo === 'sessao') return;
      if (e.tipo === 'conflito') return perguntarConflito(e.message, enviarRemarcacao);
      desenharManual();
      $('mnErro').textContent = e.message;
      carregarAgendadas();   // a lista pode ter mudado em outro aparelho
    }
  }
  function perguntarConflito(msg, envia) {
    abrirSheet('<h3>Esse horário já tem cliente</h3><p class="hint">' + esc(msg) + ' Quer marcar mesmo assim (encaixe)?</p>' +
      '<div class="acts"><button class="go" data-sim>Marcar mesmo assim</button><button class="btn" data-nao>Voltar e mudar</button></div>');
    $('sheetIn').querySelector('[data-sim]').onclick = () => envia(true);
    $('sheetIn').querySelector('[data-nao]').onclick = () => desenharManual();
  }
  /** v4: nomes e telefones para completar (a mesma lista do agendamento manual). */
  async function listaClientes() {
    if (!pode('clientes')) return [];
    if (!MN.clientes || !MN.clientes.length) { try { MN.clientes = (await api('clientes')).clientes || []; } catch (e) { return []; } }
    return MN.clientes;
  }
  function preencherListaManual() {
    const dl = $('mnNomes'); if (!dl || !MN.clientes) return;
    dl.innerHTML = MN.clientes.map(c => '<option value="' + esc(c.nome) + '">' + esc(fone(c.whatsapp)) + '</option>').join('');
  }

  function lerManual() {
    if (!$('mnData')) return;
    MN.data = $('mnData').value; MN.hora = $('mnHora').value; lerItensManual();
    MN.whats = $('mnWhats').value; MN.nome = $('mnNome').value;
    MN.nasc = $('mnNasc').value; MN.obs = $('mnObs').value;
  }

  // ---------- v4 agendamento: vários serviços, combos e sessões no mesmo horário ----------
  const virgula = v => String(num(v).toFixed(2)).replace('.', ',');
  const lerValor = v => num(String(v).replace(/[^\d,.-]/g, ''));
  function baseManual() {
    const b = { servicos: {}, combos: {}, compras: {}, ofertas: MN.semOfertas || !pode('ofertas') ? [] : (ME.ofertas || []).filter(o => sim(o.ativo)) }, h = hoje();
    (ME.servicos || []).forEach(s => { b.servicos[s.id_servico] = { id_servico: s.id_servico, nome: nomeSv(s), preco: s.preco_novo && s.preco_novo_em && s.preco_novo_em <= h ? num(s.preco_novo) : num(s.preco), duracao_min: num(s.duracao_min) }; });
    combosParaMarcar().forEach(c => { b.combos[c.id_combo] = Object.assign({}, c, { dias_semana: [] }); });   // modo dona: qualquer dia
    MN.compras.forEach(c => { b.compras[c.id_compra] = Object.assign({}, c, { dias_semana: [] }); });
    return b;
  }
  const combosParaMarcar = () => !pode('combos') ? [] : (ME.combos || []).filter(c => sim(c.ativo) && c.itens.every(i => i.ok !== false) && (!c.vender_ate || c.vender_ate >= hoje()));
  /** A mesma conta do site e do servidor: tempo, valor e promoções do que ela já colocou. */
  function contaManual() {
    const c = MN.cli || {}, w = soDig(MN.whats);
    return LumiCalculo.montar(MN.itens, baseManual(), { data: MN.data || hoje(), hora: MN.hora || '12:00', hoje: hoje(), agora_min: agoraMin(), nova: w.length >= 10 && c.whats === w ? !!c.nova : false, ultima: c.whats === w ? c.ultima || '' : '' }, null);
  }
  /** A sessão que ela já tem deste serviço, num combo em andamento que vale no dia escolhido. */
  function sessaoDela(s) {
    const c = MN.compras.find(c => c.status === 'ativo' && !(c.valido_ate && MN.data > c.valido_ate) && c.servicos.some(v => v.id_servico === s && v.restantes > 0));
    return c ? { p: c.id_compra, s: s } : null;
  }
  /** v4.0.1: quem tem combo usa a sessão dele sozinho, sem a dona precisar lembrar. "Cobrar à parte" desfaz. */
  const usarSessoes = () => { MN.itens = MN.itens.map(x => (x.s && !x.p && !x.aparte && sessaoDela(x.s)) || x); };
  function lerItensManual() {
    if (!$('mnDur')) return;
    MN.dur = $('mnDur').value; MN.preco = $('mnPreco').value;
    if ($('mnOutro')) { MN.outro = $('mnOutro').value; MN.outroDur = $('mnOutroDur').value; MN.outroPreco = $('mnOutroPreco').value; }
  }
  /** Junta o serviço escrito à mão. Devolve o que falta preencher, ou '' se entrou. */
  function juntarOutro() {
    if (!MN.outro.trim()) return 'Escreva o nome do serviço.';
    if (!(num(MN.outroDur) >= 5)) return 'Confira a duração de ' + MN.outro.trim() + '.';
    MN.itens.push({ nome: MN.outro.trim(), duracao_min: num(MN.outroDur), preco: lerValor(MN.outroPreco) });
    Object.assign(MN, { outroAberto: false, outro: '', outroDur: '', outroPreco: '', durMao: false, precoMao: false });
    return '';
  }
  function desenharItensManual() {
    const box = $('mnItens'); if (!box) return;
    const ct = contaManual(), base = baseManual(), n = MN.itens.length, vg = MN.vaga;
    if (n && !MN.durMao) MN.dur = String(ct.duracao);
    if (n && !MN.precoMao) MN.preco = virgula(ct.valor);
    // Serviços que já estão no horário (um por um) não aparecem de novo na lista
    const usados = {}; ct.itens.forEach(i => { usados[i.id_servico] = true; });
    const linha = x => {
      if (x.nome) return [x.nome, dur(num(x.duracao_min)) + ' · ' + brl(x.preco)];
      if (x.c) { const c = base.combos[x.c]; return c ? ['Combo ' + c.nome, c.itens.map(i => i.nome + (num(i.sessoes) > 1 ? ' (1ª de ' + num(i.sessoes) + ')' : '')).join(' + ') + ' · ' + brl(c.preco)] : ['Combo', '']; }
      if (x.p) { const c = base.compras[x.p], sv = c && c.servicos.find(v => v.id_servico === x.s); return sv ? [sv.nome + ' · sessão ' + sv.proxima + ' de ' + sv.total, 'Combo ' + c.nome + ' · já está no combo'] : ['Sessão', '']; }
      const i = ct.itens.find(v => v.id_servico === x.s) || {}, sv = base.servicos[x.s] || { nome: 'Serviço' };
      return [sv.nome, dur(num(sv.duracao_min)) + ' · ' + brl(i.valor) + (i.tipo === 'oferta' ? ' (promoção ' + i.oferta + ', era ' + brl(i.preco) + ')' : '')];
    };
    const opc = (v, txt) => '<option value="' + esc(v) + '">' + esc(txt) + '</option>', grupo = (rot, l) => l.length ? '<optgroup label="' + esc(rot) + '">' + l.join('') + '</optgroup>' : '';
    const ses = []; MN.compras.filter(c => c.status === 'ativo').forEach(c => c.servicos.forEach(v => { if (v.restantes > 0 && !usados[v.id_servico]) ses.push(opc('p|' + c.id_compra + '|' + v.id_servico, v.nome + ' · sessão ' + v.proxima + ' de ' + v.total + ' (' + c.nome + ')')); }));
    const servs = (ME.servicos || []).filter(v => sim(v.ativo) && !usados[v.id_servico]).map(v => opc('s|' + v.id_servico, nomeSv(v) + ' · ' + dur(num(v.duracao_min)) + ' · ' + brl(base.servicos[v.id_servico].preco)));
    const cbs = combosParaMarcar().filter(c => !c.itens.some(i => usados[i.id_servico])).map(c => opc('c|' + c.id_combo, c.nome + ' · ' + brl(c.preco)));
    const promo = ct.itens.some(i => i.tipo === 'oferta'), vencidos = MN.compras.filter(c => c.status === 'vencido' && c.restantes > 0);
    box.innerHTML = (n ? '<div class="lista" style="margin:0">' + MN.itens.map((x, k) => { const l = linha(x); return '<div class="it"><div><b>' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span>' + (x.p ? '<button type="button" class="lnk mn-tr" data-parte="' + k + '">Cobrar à parte</button>' : x.aparte && sessaoDela(x.s) ? '<button type="button" class="lnk mn-tr" data-parte="' + k + '">Usar a sessão do combo</button>' : '') + '</div><button type="button" data-tira="' + k + '" aria-label="Tirar ' + esc(l[0]) + '">Tirar</button></div>'; }).join('') + '</div>' : '') +
      (vencidos.length ? '<p class="obs" style="margin:0">O combo ' + esc(vencidos[0].nome) + ' dela venceu em ' + fmtDMA(vencidos[0].valido_ate) + '. Para usar as sessões, aumente o prazo na ficha dela.</p>' : '') +
      (n < 10 ? '<label>' + (n ? 'Adicionar outro serviço' : 'Serviço') + '<select class="inp" id="mnServ"><option value="">' + (n ? 'Escolha, se tiver mais' : 'Escolha o serviço') + '</option>' + grupo('Sessões do combo dela', ses) + (cbs.length || ses.length ? grupo('Serviços', servs) : servs.join('')) + grupo('Combos', cbs) +
        '<option value="__outro"' + (MN.outroAberto ? ' selected' : '') + '>Outro (escrever o nome)</option></select></label>' : '') +
      (MN.outroAberto ? '<label id="mnOutroL">Nome do serviço<input class="inp" id="mnOutro" maxlength="80" value="' + esc(MN.outro) + '" placeholder="Ex.: Manutenção extra"></label>' +
        '<div class="of-dt" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Duração (minutos)<input class="inp" id="mnOutroDur" type="number" inputmode="numeric" min="5" max="720" step="5" value="' + esc(MN.outroDur) + '"></label><label>Valor (R$)<input class="inp" id="mnOutroPreco" type="text" inputmode="decimal" value="' + esc(MN.outroPreco) + '"></label></div>' +
        '<button type="button" class="btn" id="mnOutroOk">Adicionar este serviço</button>' : '') +
      '<div class="f"' + (n ? '' : ' hidden') + '><label id="mnDurL"' + (vg ? ' hidden' : '') + '>' + (n > 1 ? 'Duração total (minutos)' : 'Duração (minutos)') + '<input class="inp" id="mnDur" type="number" inputmode="numeric" min="5" max="720" step="5" value="' + esc(MN.dur) + '"></label>' +
      (vg ? '<p class="hint" id="mnTempo" role="status" style="margin:0"></p>' : '') +
      '<label>' + (n > 1 ? 'Valor total (R$)' : 'Valor (R$)') + '<input class="inp" id="mnPreco" type="text" inputmode="decimal" value="' + esc(MN.preco) + '"></label></div>' +
      (promo || MN.semOfertas && n ? '<button type="button" class="lnk" id="mnPromo" style="justify-self:start;min-height:36px;padding:0">' + (promo ? 'Tirar a promoção' : 'Usar a promoção, se tiver') + '</button>' : '') +
      '<p class="err" id="mnItErro" style="min-height:0">' + (n ? esc(ct.erro) : '') + '</p>';
    const de = () => { MN.durMao = false; MN.precoMao = false; desenharItensManual(); };
    box.querySelectorAll('[data-tira]').forEach(b => b.onclick = () => { lerItensManual(); MN.itens.splice(+b.dataset.tira, 1); de(); });
    box.querySelectorAll('[data-parte]').forEach(b => b.onclick = () => { lerItensManual(); const k = +b.dataset.parte, x = MN.itens[k]; MN.itens[k] = x.p ? { s: x.s, aparte: true } : sessaoDela(x.s) || x; de(); });
    if ($('mnServ')) $('mnServ').onchange = () => {
      const v = $('mnServ').value.split('|'); lerItensManual();
      MN.outroAberto = v[0] === '__outro';
      if (v[0] === 's') MN.itens.push(sessaoDela(v[1]) || { s: v[1] }); else if (v[0] === 'c') MN.itens.push({ c: v[1] }); else if (v[0] === 'p') MN.itens.push({ p: v[1], s: v[2] });
      de();
      if (MN.outroAberto) $('mnOutro').focus();
    };
    if ($('mnOutroOk')) $('mnOutroOk').onclick = () => { lerItensManual(); const f = juntarOutro(); if (f) $('mnItErro').textContent = f; else desenharItensManual(); };
    if ($('mnPromo')) $('mnPromo').onclick = () => { lerItensManual(); MN.semOfertas = promo; de(); };
    $('mnDur').oninput = () => { MN.durMao = true; tempoManual(); };
    $('mnPreco').oninput = () => { MN.precoMao = true; };
    tempoManual();
  }
  /** Encaixe: o tempo total e até que horas vai. */
  function tempoManual() {
    const p = $('mnTempo'); if (!p) return;
    const d = num($('mnDur').value), ini = $('mnHora').value;
    p.textContent = d > 0 ? (MN.itens.length > 1 ? 'Tempo total: ' : 'Tempo do serviço: ') + dur(d) + (ini && paraMin(ini) + d < 1440 ? ', termina às ' + hm(paraMin(ini) + d) : '') + '.' : '';
  }
  /** Quem é a cliente: traz os combos dela e diz se ela é nova (para as promoções). */
  let tCli = 0;
  function buscarCliente() {
    const w = soDig(MN.whats);
    clearTimeout(tCli);
    if (w.length < 10) {
      if (MN.compras.length || MN.cli) { MN.compras = []; MN.cli = null; soSessoesDela(); desenharItensManual(); }
      return;
    }
    if (MN.cli && MN.cli.whats === w) return;
    tCli = setTimeout(() => trazerCliente(w), 350);
  }
  /** Sessão de um combo que não é desta cliente volta a ser o serviço normal. */
  const soSessoesDela = () => { MN.itens = MN.itens.map(x => x.p && !MN.compras.some(c => c.id_compra === x.p) ? { s: x.s } : x); };
  /** true = os serviços mudaram (entrou uma sessão do combo dela). */
  async function trazerCliente(w) {
    try {
      const r = await api('sessoesCombos', { whatsapp: w });
      if (soDig(MN.whats) !== w || !$('mnItens')) return false;
      MN.cli = { whats: w, nova: r.nova, ultima: r.ultima };
      MN.compras = (r.compras || []).filter(c => c.status === 'ativo' || c.status === 'vencido');
      lerItensManual();
      const antes = JSON.stringify(MN.itens);
      soSessoesDela(); usarSessoes();
      const mudou = JSON.stringify(MN.itens) !== antes;
      if (mudou) { MN.durMao = false; MN.precoMao = false; }   // tempo e valor são contados de novo
      desenharItensManual();
      return mudou;
    } catch (e) { return false; }   // segue sem os combos: o servidor confere de novo
  }

  /** Tocou em marcar antes de os combos dela chegarem? Espera, para a sessão não ser cobrada como serviço avulso. */
  async function chegouSessao() {
    const w = soDig(MN.whats);
    if (MN.ag || w.length < 10 || (MN.cli && MN.cli.whats === w)) return false;
    clearTimeout(tCli); carregando(true, 'Conferindo os combos dela...');
    const mudou = await trazerCliente(w);
    carregando(false);
    return mudou;
  }

  function desenharManual() {
    const vg = MN.vaga, pux = vg && MN.ag, hs = [];
    if (vg) {
      const passo = num((ME.config || {}).passo_min) || 30, menor = menorServico();
      for (let t = vg.ini; t + menor <= vg.fim; t = (Math.floor(t / passo) + 1) * passo) hs.push(hm(t));
    }
    abrirSheet((vg ? '<h3>Encaixar cliente</h3><p class="hint">' + esc(fmtDia(vg.dia).replace(/^./, c => c.toUpperCase())) + ', livre das ' + hm(vg.ini) + ' às ' + hm(vg.fim) + '.</p>' :
      '<h3>Agendar manualmente</h3>' +
      '<p class="hint">Modo dona: aqui você pode tudo. Qualquer dia e horário, de 00:00 a 23:59, mesmo fora do expediente, numa folga ou além da agenda aberta. A cliente não vê essa opção.</p>') +
      '<div class="f">' +
      // Encaixe: dia e hora vêm do espaço tocado (só os botões de horário aparecem)
      (vg ? '<input type="hidden" id="mnData" value="' + esc(MN.data) + '"><input type="hidden" id="mnHora" value="' + esc(MN.hora) + '">' +
        '<div class="pux"><b class="pux-t">Cliente agendada</b>' + (pux ?
          '<div class="pux-ok"><div><b>' + esc(pux.cliente_nome) + '</b><span>Marcada para ' + esc(quandoAg(pux)) + '</span></div><button type="button" class="lnk" data-puxfora>Trocar</button></div>' :
          '<button type="button" class="inp pux-abre" id="puxAbre" aria-expanded="false" aria-controls="puxCaixa">Escolher quem já tem horário<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
          '<div id="puxCaixa" class="pux-cx" hidden><input class="inp" id="puxBusca" type="search" placeholder="Pesquisar cliente" aria-label="Pesquisar cliente agendada" autocomplete="off"><div id="puxLista" class="pux-l"></div></div>') + '</div>' +
        '<div class="pux"><b class="pux-t">Horário</b><div class="chips hs-vaga" role="group" aria-label="Horários deste espaço livre">' + hs.map(h => '<button type="button" class="opt" data-hv="' + h + '">' + h + '</button>').join('') + '</div></div>' :
      '<label>Dia<input class="inp" type="date" id="mnData" value="' + esc(MN.data) + '"></label>' +
      '<label>Horário (qualquer um, de 00:00 a 23:59)<input class="inp" type="time" id="mnHora" step="300" value="' + esc(MN.hora) + '"></label>') +
      (pux ? '<div class="res"><div><span>Serviço</span><b>' + esc(pux.servico_nome) + '</b></div><div><span>Tempo do serviço</span><b>' + dur(num(pux.duracao_min)) + '</b></div><div><span>Valor</span><b>' + brl(pux.valor_final) + '</b></div>' +
        (sinalVale(pux) ? '<div><span>Sinal já pago</span><b>' + brl(pux.sinal_valor) + '</b></div>' : '') + '</div><div hidden>' : '<div class="f">') +
      (vg && !pux ? '<p class="hint" style="margin:0">Ou marque uma cliente nova neste horário:</p>' : '') +
      '<div class="f" id="mnItens"></div>' +   // v4 agendamento: um ou vários serviços, combos e sessões
      '<label>WhatsApp da cliente<input class="inp" id="mnWhats" type="tel" inputmode="numeric" placeholder="(21) 98888-7777" value="' + esc(MN.whats) + '"></label>' +
      '<p class="hint" id="mnAchou" style="margin:-6px 0 0"></p>' +
      '<label>Nome da cliente<input class="inp" id="mnNome" maxlength="80" autocomplete="off" list="mnNomes" value="' + esc(MN.nome) + '" placeholder="Nome e sobrenome"></label><datalist id="mnNomes"></datalist>' +
      '<label>Data de nascimento (opcional)<input class="inp" id="mnNasc" type="date" value="' + esc(MN.nasc) + '"></label>' +
      '<label>Observação (só você vê)<input class="inp" id="mnObs" maxlength="300" value="' + esc(MN.obs) + '" placeholder="Ex.: encaixe depois do expediente"></label></div>' +
      '<p class="err" id="mnErro"></p><button class="go" data-ok>' + (pux ? 'Encaixar neste horário' : 'Marcar horário') + '</button></div>' +
      '<div class="acts"><a class="btn" href="' + esc(linkVer()) + '" target="_blank" rel="noopener">Abrir minha página de agendamento</a><button class="lnk" data-fechar>Fechar</button></div>');
    preencherListaManual();
    desenharItensManual();
    // Encaixe: marca o horário escolhido e mostra o tempo do serviço
    const conferirVaga = () => {
      if (!vg) return;
      const h = $('mnHora').value;
      $('sheetIn').querySelectorAll('[data-hv]').forEach(b => { const on = b.dataset.hv === h; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      tempoManual();
    };
    // Mudou o dia ou a hora: as promoções podem mudar
    const mudouQuando = () => { MN.data = $('mnData').value; MN.hora = $('mnHora').value; lerItensManual(); desenharItensManual(); conferirVaga(); };
    if (!vg) { $('mnData').onchange = mudouQuando; $('mnHora').onchange = mudouQuando; }
    if (vg) {
      $('sheetIn').querySelectorAll('[data-hv]').forEach(b => b.onclick = () => { $('mnHora').value = b.dataset.hv; mudouQuando(); });
      if (pux) $('sheetIn').querySelector('[data-puxfora]').onclick = () => { lerManual(); MN.ag = null; desenharManual(); $('puxAbre').click(); };
      else {
        $('puxAbre').onclick = () => {
          const abre = $('puxCaixa').hidden;
          $('puxCaixa').hidden = !abre; $('puxAbre').setAttribute('aria-expanded', abre);
          if (abre) listarAgendadas();
        };
        $('puxBusca').oninput = listarAgendadas;
      }
    }
    conferirVaga();
    const achar = () => {
      const w = soDig($('mnWhats').value), p = $('mnAchou');
      const c = w.length >= 10 && MN.clientes ? MN.clientes.filter(x => soDig(x.whatsapp).slice(-8) === w.slice(-8))[0] : null;
      if (c) {
        p.textContent = '✓ Cliente cadastrada: ' + c.nome + (c.bloqueada ? ' (bloqueada no link, mas você pode marcar)' : '');
        if (!$('mnNome').value) $('mnNome').value = c.nome;
        if (!$('mnNasc').value && c.nascimento) $('mnNasc').value = c.nascimento;
      } else p.textContent = w.length >= 10 ? 'Cliente nova: ela entra na sua lista de clientes.' : '';
      MN.whats = $('mnWhats').value; buscarCliente();   // v4 agendamento
    };
    $('mnWhats').oninput = achar;
    $('mnNome').onchange = () => {
      const c = (MN.clientes || []).filter(x => x.nome === $('mnNome').value)[0];
      if (c && !soDig($('mnWhats').value)) { $('mnWhats').value = fone(c.whatsapp); achar(); }
    };
    achar();
    $('sheetIn').querySelector('[data-ok]').onclick = async () => {
      if (await chegouSessao()) { $('mnErro').textContent = 'Ela tem um combo com este serviço, então usei a sessão dela. Confira e toque de novo.'; return; }
      if (vg) confirmarEncaixe(); else enviarManual(false);
    };
  }

  function faltaNoManual() {
    if (!MN.data) return 'Escolha o dia.';
    if (!/^\d{2}:\d{2}$/.test(MN.hora)) return 'Escolha o horário.';
    if (MN.vaga && MN.ag) return '';
    if (MN.outroAberto) { const f = juntarOutro(); if (f) return f; desenharItensManual(); }
    if (!MN.itens.length) return 'Escolha o serviço.';
    const ct = contaManual();
    if (ct.erro) return ct.erro;
    if (!(num(MN.dur) >= 5)) return 'Confira a duração.';
    if (soDig(MN.whats) && soDig(MN.whats).length < 10) return 'Confira o WhatsApp com DDD.';
    if (ct.compras.length && !soDig(MN.whats)) return 'Para um combo com várias sessões, escreva o WhatsApp da cliente. As sessões ficam no telefone dela.';
    if (!MN.nome.trim()) return 'Escreva o nome da cliente.';
    return '';
  }

  async function enviarManual(forcar) {
    lerManual();
    const erro = t => { if ($('mnErro')) $('mnErro').textContent = t; };
    const falta = faltaNoManual();
    if (falta) return erro(falta);
    carregando(true, 'Marcando...');
    try {
      const r = await api('agendarManual', {
        data: MN.data, hora: MN.hora, itens: MN.itens, sem_ofertas: MN.semOfertas || !contaManual().itens.some(i => i.tipo === 'oferta'),
        duracao_min: num(MN.dur), preco: lerValor(MN.preco), whatsapp: soDig(MN.whats), nome: MN.nome,
        nascimento: MN.nasc, observacao: MN.obs, forcar: !!forcar
      });
      carregando(false); limparCache(); CL.lista = null; MN.clientes = null; LumiOfertas.mudou();
      const a = r.agendamento;
      abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Horário marcado</h3><p class="hint">' + esc(a.cliente_nome) + ' · ' + esc(a.servico_nome) + '<br>' + esc(fmtDia(a.data)) + ' às ' + esc(a.hora) + '</p></div>' +
        '<div class="acts">' + (r.whatsapp_cliente ? '<a class="btn wa" href="' + esc('https://api.whatsapp.com/send?phone=' + r.whatsapp_cliente + '&text=' + encodeURIComponent(r.mensagem)) + '" target="_blank" rel="noopener">Enviar confirmação no WhatsApp</a>' : '') +
        '<button class="go" data-ver>Ver na agenda</button></div>');
      $('sheetIn').querySelector('[data-ver]').onclick = () => { fecharSheet(); P.dia = a.data; trocarAba('hoje'); };
    } catch (e) {
      carregando(false);
      if (e.tipo === 'sessao') return;
      if (e.tipo === 'conflito') return perguntarConflito(e.message, enviarManual);
      if (!$('mnErro')) desenharManual();   // veio do aviso de passar do horário: volta para o formulário
      $('mnErro').textContent = e.message;
    }
  }

  // ---------- 15.5 Artes do dia (antes e depois de quem já foi atendida) ----------
  /** Clientes finalizadas no dia que têm as duas fotos. Cada uma baixa a sua arte; "Baixar todas" baixa uma por uma (sem zip). */
  function desenharArtesDoDia(doDia) {
    const lista = doDia.filter(a => a.status === 'concluido' && a.foto_antes && a.foto_depois)
      .sort((a, b) => paraMin(a.hora) - paraMin(b.hora));
    $('miArtes').hidden = !lista.length;
    $('miArtesN').textContent = lista.length === 1 ? '1 arte pronta' : lista.length + ' artes prontas';
    $('adTodas').hidden = $('artesPe').hidden = lista.length < 2;
    if (!lista.length) { $('artesDia').innerHTML = ''; return; }
    $('artesDia').innerHTML = lista.map(a => '<div class="adia"><div class="h">' + esc(a.hora) + '</div>' +
      '<div><b>' + esc(a.cliente_nome) + '</b><span>' + esc(LumiOfertas.nomeServicos(a, true)) + ' · <button type="button" class="lnk" data-ver="' + esc(a.id_agendamento) + '" style="min-height:auto;padding:0;font-size:13px">ver</button></span></div>' +
      '<button type="button" data-baixa="' + esc(a.id_agendamento) + '">Baixar</button></div>').join('');
    const achar = id => lista.find(a => a.id_agendamento === id);
    $('artesDia').querySelectorAll('[data-ver]').forEach(b => b.onclick = () => montagemAntesDepois(achar(b.dataset.ver)));
    $('artesDia').querySelectorAll('[data-baixa]').forEach(b => b.onclick = async () => {
      b.disabled = true; b.textContent = 'Gerando...';
      try {
        const rs = await salvarImagens([await arquivoAntesDepois(achar(b.dataset.baixa))]);
        if (rs === 'cancelou') b.textContent = 'Baixar'; else { b.textContent = 'Baixada ✓'; b.classList.add('ok'); LumiMidias.baixou([b.dataset.baixa]); }
      }
      catch (e) { if (e.tipo !== 'sessao') toast('Não consegui gerar essa arte. ' + (e.message || ''), 5000); b.textContent = 'Baixar'; }
      b.disabled = false;
    });
    $('adTodas').onclick = () => baixarTodasArtes(lista);
  }

  /** Gera a arte de antes e depois (story) de um atendimento e devolve o arquivo .jpg. */
  async function arquivoAntesDepois(a, formato) {   // v4 mídias: a.rot = nomes das fotos (combo: 1ª e última sessão)
    const f = AT.fotos[a.id_agendamento] || (AT.fotos[a.id_agendamento] = {});
    for (const t of ['antes', 'depois']) if (!f[t]) f[t] = (await api('verFoto', { id_arquivo: a['foto_' + t] })).foto;
    const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
    const imgs = await Promise.all([carregar(f.antes), carregar(f.depois)]);
    try { await Promise.all(['800 64px Outfit', '700 46px Outfit', '600 30px Inter', '500 30px Inter'].map(x => document.fonts.load(x))); } catch (e) { /* usa a letra padrão */ }
    if (pode('moldura')) await carregarFontesArte();
    const antes = { a: AD.a, imgs: AD.imgs, formato: AD.formato };
    AD.a = a; AD.imgs = imgs; AD.formato = formato || 'story';
    const cv = pintarAD();
    AD.a = antes.a; AD.imgs = antes.imgs; AD.formato = antes.formato;
    const nome = 'antes-depois-' + String(a.cliente_nome || 'cliente').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') +
      '-' + String(a.hora || '').replace(':', 'h') + '.jpg';
    return await new Promise(ok => cv.toBlob(b => ok(new File([b], nome, { type: 'image/jpeg' })), 'image/jpeg', .92));
  }
  /** v4 mídias: salva imagens do jeito certo em cada aparelho (no iPhone, direto na galeria). Devolve 'ok', 'baixou' ou 'cancelou'. */
  const salvarImagens = fs => LumiSalvar.imagens(fs);
  async function baixarTodasArtes(lista) {
    const bt = $('adTodas'); bt.disabled = true;
    const arquivos = [];
    try {
      for (let i = 0; i < lista.length; i++) {
        carregando(true, 'Gerando arte ' + (i + 1) + ' de ' + lista.length + '...');
        arquivos.push(await arquivoAntesDepois(lista[i]));
      }
      carregando(false);
      // No iPhone: abre o "Salvar Imagens" com todas de uma vez. No Android e no computador: baixa uma por uma.
      const rs = await salvarImagens(arquivos);
      if (rs === 'baixou') toast(arquivos.length + ' artes baixadas ✓');
      if (rs !== 'cancelou') {
        $('artesDia').querySelectorAll('[data-baixa]').forEach(b => { b.textContent = 'Baixada ✓'; b.classList.add('ok'); });
        LumiMidias.baixou(lista.map(a => a.id_agendamento));
      }
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast('Não consegui gerar as artes. ' + (e.message || ''), 5000); }
    bt.disabled = false;
  }

  // ---------- 15.6 Central de notificações ----------
  // Agendamentos, cancelamentos e remarcações das clientes. No cancelamento (e no horário antigo da
  // remarcação) dá para criar a arte do horário vago na hora, enquanto ele continua livre.
  const NT = { lista: null, filtro: 'todas' };
  const chaveVisto = () => 'lumi_notif_visto_' + ME.estabelecimento.id_estabelecimento;
  function vistoEm() { try { return localStorage.getItem(chaveVisto()) || ''; } catch (e) { return ''; } }
  function marcarVisto(t) { try { localStorage.setItem(chaveVisto(), t); } catch (e) { /* tudo bem */ } }
  function pintarSino(n) {
    const txt = n > 9 ? '9+' : String(n || '');
    ['notifBdg', 'sNotifBdg'].forEach(id => { const b = $(id); if (b) { b.hidden = !n; b.textContent = txt; } });
  }
  async function atualizarSino() {
    if (!ME || !ME.estabelecimento) return;
    const ult = ME.ultima_notificacao || '', visto = vistoEm();
    if (!visto && ult) { marcarVisto(ult); pintarSino(0); return; } // primeiro uso: começa do zero
    if (!ult || ult <= visto) { pintarSino(0); return; }
    try {
      NT.lista = (await api('notificacoes', {})).notificacoes || [];
      pintarSino(NT.lista.filter(n => n.criado_em > visto).length);
    } catch (e) { pintarSino(1); }
  }
  const NT_TIPO = {
    novo: { q: 'a', ic: '📅', nome: 'Agendou' }, sinal: { q: 'a', ic: '💸', nome: 'Agendou e pagou o sinal' },
    cancelou: { q: 'c', ic: '✖️', nome: 'Cancelou' }, remarcou: { q: 'r', ic: '🔁', nome: 'Remarcou' },
    confirmou: { q: 'a', ic: '✅', nome: 'Confirmou presença' },
    devolver: { q: 'c', ic: '↩️', nome: 'Pagou depois do prazo: devolva o sinal' }
  };
  function quandoNotif(t) {
    const d = String(t).slice(0, 10), h = String(t).slice(11, 16);
    return (d === hoje() ? 'Hoje' : d === somaDias(hoje(), -1) ? 'Ontem' : fmtDM(d)) + ' às ' + h;
  }
  async function abrirNotificacoes() {
    abrirSheet('<h3>Notificações</h3><div class="empty" style="margin-top:12px">Carregando...</div>');
    try { NT.lista = (await api('notificacoes', {})).notificacoes || []; }
    catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Notificações</h3><p class="err">' + esc(e.message || 'Sem conexão.') + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    const visto = vistoEm();
    desenharNotificacoes(visto);
    marcarVisto(NT.lista.length ? NT.lista[0].criado_em : (ME.ultima_notificacao || visto));
    if (ME.ultima_notificacao && ME.ultima_notificacao > vistoEm()) marcarVisto(ME.ultima_notificacao);
    pintarSino(0);
  }
  function desenharNotificacoes(visto) {
    const f = NT.filtro;
    const grupo = n => n.tipo === 'cancelou' ? 'cancelou' : n.tipo === 'remarcou' ? 'remarcou' : 'agendou';
    const lista = NT.lista.filter(n => f === 'todas' || grupo(n) === f);
    const chip = (v, txt) => '<button type="button" class="opt' + (f === v ? ' on' : '') + '" data-nf="' + v + '">' + txt + '</button>';
    const item = n => {
      const t = NT_TIPO[n.tipo] || NT_TIPO.novo;
      let vago = '';
      if (n.vago_data) {
        vago = n.vago_livre && pode('marketing_artes')
          ? '<span class="vg" data-vago="' + esc(n.id_notificacao) + '">🖼️ Criar arte do horário vago</span>'
          : n.vago_livre ? '' : '<span class="vg off">' + (n.vago_data + ' ' + n.vago_hora < agoraHM() ? 'Esse horário já passou' : 'Horário já foi preenchido 🎉') + '</span>';
      }
      const det = n.tipo === 'remarcou' && n.vago_data
        ? 'De ' + fmtDM(n.vago_data) + ' às ' + n.vago_hora + ' para ' + fmtDM(n.data) + ' às ' + n.hora
        : n.servico_nome + ' · ' + fmtDM(n.data) + ' às ' + n.hora;
      return '<div class="nt' + (visto && n.criado_em > visto ? ' nova' : '') + '"><span class="q ' + t.q + '">' + t.ic + '</span><div>' +
        '<b>' + esc(n.cliente_nome || 'Cliente') + ' · ' + esc(t.nome) + '</b><span>' + esc(det) + '</span>' +
        (n.tipo === 'remarcou' ? '<span>' + esc(n.servico_nome) + '</span>' : '') +
        (n.sinal ? n.sinal.situacao === 'devolver' ? '<span class="vg" data-dev="' + esc(n.id_agendamento) + '">↩️ Devolver o sinal de ' + brl(n.sinal.valor) + '</span>' : '<span class="vg off">Sinal devolvido ✓</span>' : '') +   // v4.6
        vago + '<small>' + esc(quandoNotif(n.criado_em)) + '</small></div></div>';
    };
    abrirSheet('<h3>Notificações</h3><p class="hint">Agendamentos, cancelamentos e remarcações dos últimos 45 dias. Quando um horário vaga, crie a arte e poste na hora.</p>' +
      '<div class="nt-filtro">' + chip('todas', 'Todas') + chip('agendou', 'Agendamentos') + chip('cancelou', 'Cancelamentos') + chip('remarcou', 'Remarcações') + '</div>' +
      '<div class="nt-lista">' + (lista.length ? lista.map(item).join('') : '<div class="empty">Nada por aqui ainda.</div>') + '</div>' +
      '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
    sheetBotoes('[data-nf]', b => { NT.filtro = b.dataset.nf; desenharNotificacoes(visto); });
    sheetBotoes('[data-dev]', b => {
      const n = NT.lista.find(x => x.id_agendamento === b.dataset.dev && x.sinal);
      if (n) abrirDevolver((ME.sinais_devolver || []).find(x => x.id_agendamento === b.dataset.dev) || { id_agendamento: n.id_agendamento, cliente_nome: n.cliente_nome, data: n.data, hora: n.hora, valor: n.sinal.valor, mp: n.tipo === 'devolver' });
    });
    sheetBotoes('[data-vago]', b => {
      const n = NT.lista.find(x => x.id_notificacao === b.dataset.vago);
      if (n) abrirArte('vago', { dia: n.vago_data, hora: n.vago_hora, servico: n.servico_nome, fixo: true });
    });
  }
  function agoraHM() { return hoje() + ' ' + hm(agoraMin()); }   // v4.0.1: hora de Brasília
  $('btNotif').addEventListener('click', abrirNotificacoes);
  $('sNotif').addEventListener('click', abrirNotificacoes);

  // ---------- 15.4 Story do antes e depois (Instagram e status do WhatsApp) ----------
  const AD = { a: null, formato: 'story', estilo: 'lado', imgs: null, canvas: null };

  /** Junta antes e depois numa arte com as cores do studio, no formato do story (9:16) ou do feed (4:5). */
  async function montagemAntesDepois(a) {
    carregando(true, 'Montando a arte...');
    try {
      const f = AT.fotos[a.id_agendamento] || (AT.fotos[a.id_agendamento] = {});
      for (const t of ['antes', 'depois']) if (!f[t]) f[t] = (await api('verFoto', { id_arquivo: a['foto_' + t] })).foto;
      const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
      AD.imgs = await Promise.all([carregar(f.antes), carregar(f.depois)]);
      AD.a = a;
      if (pode('moldura')) await carregarFontesArte().catch(() => {});   // v4 mídias: sem isso, a primeira arte do dia saía com outra letra
      try { await Promise.all(['800 64px Outfit', '700 46px Outfit', '600 30px Inter', '500 30px Inter'].map(x => document.fonts.load(x))); } catch (e) { /* usa a letra padrão */ }
      carregando(false);
      desenharAD();
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast('Não consegui montar a arte. ' + (e.message || ''), 5000); }
  }

  function desenharAD() {
    AD.canvas = pintarAD();
    const chip = (attr, v, txt, on) => '<button type="button" class="opt' + (on ? ' on' : '') + '" ' + attr + '="' + v + '">' + txt + '</button>';
    abrirSheet('<h3>Antes e depois</h3><p class="hint">Pronto para o story do Instagram ou o status do WhatsApp. Só poste se a cliente deixar.</p>' +
      '<div class="chips" style="margin:10px 0 6px">' + chip('data-fmt', 'story', 'Story', AD.formato === 'story') + chip('data-fmt', 'feed', 'Feed', AD.formato === 'feed') + '</div>' +
      '<div class="chips" style="margin:0 0 10px">' + chip('data-est', 'lado', 'Lado a lado', AD.estilo === 'lado') + chip('data-est', 'cima', 'Um embaixo do outro', AD.estilo === 'cima') + '</div>' +
      '<div class="story-prev"><img alt="Prévia da arte" style="aspect-ratio:' + (AD.formato === 'story' ? '9/16' : '4/5') + '" src="' + AD.canvas.toDataURL('image/jpeg', .85) + '"></div>' +
      '<div class="acts"><button class="go" data-share>Compartilhar</button><button class="btn" data-baixar>Baixar imagem</button>' + LumiMidias.extrasAD(AD.a) + '<button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    LumiMidias.ligarExtrasAD(el, AD.a);   // v4 mídias: só as fotos, e mostrar no site
    el.querySelectorAll('[data-fmt]').forEach(b => b.onclick = () => { AD.formato = b.dataset.fmt; desenharAD(); });
    el.querySelectorAll('[data-est]').forEach(b => b.onclick = () => { AD.estilo = b.dataset.est; desenharAD(); });
    const nome = 'antes-e-depois-' + (AD.formato === 'story' ? 'story' : 'feed') + '.jpg';
    const arquivo = () => new Promise(ok => AD.canvas.toBlob(b => ok(new File([b], nome, { type: 'image/jpeg' })), 'image/jpeg', .92));
    const foi = r => { if (r && r !== 'cancelou') LumiMidias.baixou([AD.a.id_agendamento]); };   // v4 mídias
    const baixar = async () => foi(await salvarImagens([await arquivo()]));
    el.querySelector('[data-baixar]').onclick = baixar;
    el.querySelector('[data-share]').onclick = async () => {
      const r = await compartilharFotos([await arquivo()], ME.estabelecimento.nome_studio);
      if (r) foi(r); else baixar();
    };
  }

  function pintarAD() {
    if (pode('moldura')) return pintarMoldura();
    const story = AD.formato === 'story', W = 1080, H = story ? 1920 : 1350;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), cor = coresStory(), claro = luz(cor.base) > .45;
    const a = AD.a, [ia, idp] = AD.imgs, [rotA, rotD] = a.rot || ['ANTES', 'DEPOIS'];
    const corTxt = claro ? '#231f1c' : '#ffffff', suave = claro ? 'rgba(35,31,28,.65)' : 'rgba(255,255,255,.75)';
    const txt = (t, x, y, font, color, align) => { g.font = font; g.fillStyle = color; g.textAlign = align || 'center'; g.fillText(t, x, y); };
    const caber = (t, font, max) => { g.font = font; let s = t; while (g.measureText(s).width > max && s.length > 4) s = s.slice(0, -2); return s === t ? t : s + '…'; };
    // Fundo com as cores do studio
    const fundo = g.createLinearGradient(0, 0, W, H);
    fundo.addColorStop(0, cor.base); fundo.addColorStop(1, claro ? escurecer(cor.base, .9) : escurecer(cor.base, .62));
    g.fillStyle = fundo; g.fillRect(0, 0, W, H);
    if (corAzul()) { LumiAzul.fundo(g, W, H, 1); LumiAzul.quadro(g, W, H, '#ffffff'); if (story) LumiAzul.borboleta(g, W / 2, 62, 62, '#ffffff'); }
    else { g.globalAlpha = .08; g.fillStyle = corTxt; g.beginPath(); g.arc(W - 70, 180, 260, 0, 7); g.fill(); g.beginPath(); g.arc(50, H - 140, 220, 0, 7); g.fill(); g.globalAlpha = 1; }
    // Topo: nome do studio e serviço
    const topo = story ? 250 : 190;
    txt(caber(ME.estabelecimento.nome_studio, '700 52px Outfit', 940), W / 2, story ? 130 : 95, '700 52px Outfit', corTxt);
    txt(caber(a.servico_nome, '500 34px Inter', 940), W / 2, story ? 190 : 148, '500 34px Inter', suave);
    // Rodapé
    const rod = story ? 300 : 120, link = String(ME.link_agendamento || '').replace(/^https?:\/\//, '');
    const insta = String((ME.config || {}).instagram || '').replace(/^.*instagram\.com\//, '').replace(/[/?].*$/, '').replace(/^@/, '');
    // Fotos (cobre a caixa sem esticar)
    const cobrir = (img, dx, dy, w, h) => { const r = Math.max(w / img.width, h / img.height); const sw = w / r, sh = h / r; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, w, h); };
    const caixa = (img, dx, dy, w, h, rot) => {
      g.save(); g.beginPath(); g.roundRect(dx, dy, w, h, 34); g.clip(); cobrir(img, dx, dy, w, h); g.restore();
      g.strokeStyle = claro ? 'rgba(35,31,28,.18)' : 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.roundRect(dx, dy, w, h, 34); g.stroke();
      g.font = '700 28px Inter'; const lw = g.measureText(rot).width + 48;
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(dx + 22, dy + 22, lw, 54, 27); g.fill();
      txt(rot, dx + 22 + lw / 2, dy + 59, '700 28px Inter', '#ffffff');
    };
    const m = 48, gap = 24, alto = H - topo - rod - (story ? 30 : 20);
    if (AD.estilo === 'lado') {
      const w = (W - 2 * m - gap) / 2;
      caixa(ia, m, topo, w, alto, rotA); caixa(idp, m + w + gap, topo, w, alto, rotD);
    } else {
      const h = (alto - gap) / 2;
      caixa(ia, m, topo, W - 2 * m, h, rotA); caixa(idp, m, topo + h + gap, W - 2 * m, h, rotD);
    }
    if (story) {
      g.beginPath(); g.roundRect(140, H - 250, W - 280, 112, 56); g.fillStyle = corTxt; g.fill();
      txt('Agende pelo link na bio ✨', W / 2, H - 178, '700 44px Outfit', claro ? '#ffffff' : cor.base);
      txt(caber(insta ? '@' + insta : link, '500 30px Inter', 880), W / 2, H - 82, '500 30px Inter', suave);
    } else {
      txt(caber(insta ? 'Agende: @' + insta : 'Agende pelo link na bio ✨', '600 34px Outfit', 940), W / 2, H - 52, '600 34px Outfit', corTxt);
    }
    return cv;
  }

  // ---------- 15.5 Finanças: sinais recebidos e extrato ----------
  const FS = { tipo: 'mes', ini: '', fim: '' };
  function periodoFS(tipo) {
    const h = hoje();
    if (tipo === 'dia') return [h, h];
    if (tipo === 'semana') { const s = segundaDe(h); return [s, somaDias(s, 6)]; }
    if (tipo === 'periodo') return [FS.ini || h.slice(0, 8) + '01', FS.fim || h];
    const m = FI.mes + '-01'; return [m, ultimoDia(m)];
  }
  const textoPeriodo = (ini, fim) => ini === fim ? fmtDMA(ini) : fmtDMA(ini) + ' a ' + fmtDMA(fim);

  /** Desenha a parte "Sinais recebidos" (chamada no fim de desenharFinancas). */
  async function desenharSinaisRecebidos() {
    const box = $('fsBox'); if (!box) return;
    const chip = (v, t) => '<button type="button" class="opt' + (FS.tipo === v ? ' on' : '') + '" data-fs="' + v + '">' + t + '</button>';
    const [ini, fim] = periodoFS(FS.tipo);
    box.innerHTML = '<div class="chips" style="margin:0 0 10px">' + chip('dia', 'Hoje') + chip('semana', 'Esta semana') + chip('mes', nomeMesAno(FI.mes).split(' ')[0].replace(/^./, c => c.toUpperCase())) + chip('periodo', 'Escolher datas') + '</div>' +
      (FS.tipo === 'periodo' ? '<div class="f g2" style="margin-bottom:10px"><label>De<input class="inp" type="date" id="fsIni" value="' + ini + '"></label><label>Até<input class="inp" type="date" id="fsFim" value="' + fim + '"></label></div><button class="btn" id="fsVer" style="width:100%;margin-bottom:10px">Ver esse período</button>' : '') +
      '<div id="fsCorpo"><div class="empty">Carregando...</div></div>';
    box.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { FS.tipo = b.dataset.fs; desenharSinaisRecebidos(); });
    if ($('fsVer')) $('fsVer').onclick = () => { FS.ini = $('fsIni').value; FS.fim = $('fsFim').value; desenharSinaisRecebidos(); };
    let r;
    try { r = await api('extrato', { inicio: ini, fim: fim }); }
    catch (e) { if (e.tipo !== 'sessao' && $('fsCorpo')) $('fsCorpo').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    if (!$('fsCorpo') || periodoFS(FS.tipo).join() !== [ini, fim].join()) return;
    $('fsCorpo').innerHTML = '<div class="panel" style="display:grid;gap:4px"><span class="hint" style="margin:0">Sinais que entraram em ' + textoPeriodo(ini, fim) + '</span>' +
      '<b style="font:700 28px Outfit,sans-serif">' + brl(r.sinais_total) + '</b>' +
      '<span class="hint" style="margin:0">' + r.sinais.length + ' sinal(is)' + (r.sinais_mp ? ' · Pix ' + brl(r.sinais_pix) + ' · Mercado Pago ' + brl(r.sinais_mp) : '') + '. Compare com o extrato da conta onde você recebe os sinais.</span></div>' +
      (r.sinais.length ? '<div class="panel hist" style="margin-top:10px">' + r.sinais.map((s, i) => '<div><div><b>' + esc(fmtDM(s.recebido_em.slice(0, 10)) + ' ' + s.recebido_em.slice(11, 16)) + ' · ' + esc(s.cliente_nome) + '</b><br><span>' + esc(s.servico_nome) + ' · horário ' + esc(fmtDM(s.data)) + ' ' + esc(s.hora) + ' · ' + esc(s.forma) + (s.situacao !== 'Confirmado' && s.situacao !== 'Atendida' ? ' · ' + esc(s.situacao.toLowerCase()) : '') + (s.nota ? ' · <b>' + esc(s.nota.toLowerCase()) + '</b>' : '') + '</span>' +
        (s.comprovante_id ? '<br><button type="button" class="lnk" data-cp="' + i + '" style="min-height:auto;padding:4px 0 0">ver comprovante</button>' : '') + '</div><b>' + brl(s.valor) + '</b></div>').join('') + '</div>'
        : '<div class="empty" style="margin-top:10px">Nenhum sinal recebido nesse período.</div>');
    $('fsCorpo').querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { const s = r.sinais[+b.dataset.cp]; verFotoPrivada(s.comprovante_id, 'Comprovante · ' + s.cliente_nome); });
  }

  /** Baixar o extrato: dia, semana, mês ou período, em planilha (CSV) ou PDF. */
  const EX = { tipo: 'mes', ini: '', fim: '' };
  function abrirExtrato() {
    const chip = (v, t) => '<button type="button" class="opt' + (EX.tipo === v ? ' on' : '') + '" data-ex="' + v + '">' + t + '</button>';
    const per = () => { const x = FS.tipo, i = FS.ini, f = FS.fim; FS.tipo = EX.tipo; FS.ini = EX.ini; FS.fim = EX.fim; const p = periodoFS(EX.tipo); FS.tipo = x; FS.ini = i; FS.fim = f; return p; };
    const [ini, fim] = per();
    abrirSheet('<h3>Baixar extrato</h3><p class="hint">Atendimentos finalizados e sinais recebidos, com os totais. A planilha abre no Excel e no Google Planilhas.</p>' +
      '<div class="opts g2">' + chip('dia', 'Hoje') + chip('semana', 'Esta semana') + chip('mes', nomeMesAno(FI.mes).replace(/^./, c => c.toUpperCase())) + chip('periodo', 'Escolher datas') + '</div>' +
      (EX.tipo === 'periodo' ? '<div class="f g2" style="margin-top:12px"><label>De<input class="inp" type="date" id="exIni" value="' + ini + '"></label><label>Até<input class="inp" type="date" id="exFim" value="' + fim + '"></label></div>' : '<p class="hint" style="margin-top:12px">Período: ' + textoPeriodo(ini, fim) + '</p>') +
      '<p class="err" id="exErro"></p><div class="acts"><button class="go" data-csv>Baixar planilha (Excel)</button><button class="btn" data-pdf>Salvar em PDF ou imprimir</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { EX.tipo = b.dataset.ex; abrirExtrato(); });
    const ler = () => { if ($('exIni')) { EX.ini = $('exIni').value; EX.fim = $('exFim').value; } return per(); };
    const buscar = async () => {
      const [i, f] = ler();
      if (!i || !f || f < i) { $('exErro').textContent = 'Confira as datas.'; return null; }
      carregando(true, 'Montando o extrato...');
      try { const r = await api('extrato', { inicio: i, fim: f }); carregando(false); return r; }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') $('exErro').textContent = e.message; return null; }
    };
    el.querySelector('[data-csv]').onclick = async () => { const r = await buscar(); if (r) baixarCsv(r); };
    el.querySelector('[data-pdf]').onclick = async () => { const r = await buscar(); if (r) imprimirExtrato(r); };
  }

  const dinheiro = v => Number(v || 0).toFixed(2).replace('.', ',');
  function baixarCsv(r) {
    const c = v => { const s = String(v == null ? '' : v).replace(/^\s*[=+@-]/, x => "'" + x);   // v4.0.1: um nome com "=" não vira fórmula no Excel
      return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const L = [];
    const linha = arr => L.push(arr.map(c).join(';'));
    linha(['Extrato · ' + r.studio]); linha(['Período', textoPeriodo(r.inicio, r.fim)]); linha([]);
    linha(['ATENDIMENTOS FINALIZADOS']);
    linha(['Data', 'Hora', 'Cliente', 'Serviço', 'Valor total', 'Sinal (recebido antes)', 'Recebido no dia']);
    r.atendimentos.forEach(a => linha([fmtDMA(a.data), a.hora, a.cliente_nome, a.servico_nome, dinheiro(a.valor), dinheiro(a.sinal), dinheiro(a.no_dia)]));
    linha(['Total', '', r.atendimentos_qtd + ' atendimento(s)', '', dinheiro(r.recebido_total), dinheiro(r.recebido_total - r.recebido_no_dia), dinheiro(r.recebido_no_dia)]);
    linha([]);
    linha(['SINAIS RECEBIDOS']);
    linha(['Recebido em', 'Cliente', 'Serviço', 'Dia do horário', 'Forma', 'Situação', 'Valor']);
    r.sinais.forEach(s => linha([fmtDMA(s.recebido_em.slice(0, 10)) + ' ' + s.recebido_em.slice(11, 16), s.cliente_nome, s.servico_nome, fmtDMA(s.data) + ' ' + s.hora, s.forma, s.situacao + (s.nota ? ' (' + s.nota.toLowerCase() + ')' : ''), dinheiro(s.valor)]));
    linha(['Total', r.sinais.length + ' sinal(is)', '', '', '', '', dinheiro(r.sinais_total)]);
    linha([]);
    linha(['RESUMO']);
    linha(['Atendimentos finalizados', r.atendimentos_qtd]);
    linha(['Total dos atendimentos', dinheiro(r.recebido_total)]);
    linha(['Sinais recebidos no período', dinheiro(r.sinais_total)]);
    const nome = 'extrato-' + r.inicio + (r.fim !== r.inicio ? '-a-' + r.fim : '') + '.csv';
    const arq = new File(['﻿' + L.join('\r\n')], nome, { type: 'text/csv' });
    if (navigator.canShare && navigator.canShare({ files: [arq] }) && /iphone|ipad|android/i.test(navigator.userAgent)) {
      navigator.share({ files: [arq], title: 'Extrato' }).catch(() => {});
      return;
    }
    const x = document.createElement('a');
    x.href = URL.createObjectURL(arq); x.download = nome; document.body.appendChild(x); x.click(); x.remove();
    setTimeout(() => URL.revokeObjectURL(x.href), 4000);
    toast('Extrato baixado ✓');
  }

  /** PDF: monta o extrato numa folha limpa e abre a janela de imprimir (lá dá para "Salvar como PDF"). */
  function imprimirExtrato(r) {
    let area = $('areaImpressao');
    if (!area) {
      area = document.createElement('div'); area.id = 'areaImpressao'; document.body.appendChild(area);
      const css = document.createElement('style');
      css.textContent = '#areaImpressao{display:none}@media print{body>*:not(#areaImpressao){display:none!important}#areaImpressao{display:block;color:#000;background:#fff;font:12px/1.4 Inter,Arial,sans-serif}' +
        '#areaImpressao h1{font-size:20px;margin:0 0 4px}#areaImpressao h2{font-size:14px;margin:18px 0 6px}#areaImpressao table{width:100%;border-collapse:collapse}' +
        '#areaImpressao th,#areaImpressao td{border-bottom:1px solid #ccc;padding:5px 6px;text-align:left}#areaImpressao td.v,#areaImpressao th.v{text-align:right;white-space:nowrap}#areaImpressao tfoot td{font-weight:700;border-top:2px solid #000}}';
      document.head.appendChild(css);
    }
    const t = (cab, linhas, rodape) => '<table><thead><tr>' + cab.map((h, i) => '<th' + (i >= cab.length - 1 ? ' class="v"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      (linhas.length ? linhas.map(l => '<tr>' + l.map((v, i) => '<td' + (i >= l.length - 1 ? ' class="v"' : '') + '>' + esc(v) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + cab.length + '">Nada nesse período.</td></tr>') +
      '</tbody><tfoot><tr>' + rodape.map((v, i) => '<td' + (i >= rodape.length - 1 ? ' class="v"' : '') + '>' + esc(v) + '</td>').join('') + '</tr></tfoot></table>';
    area.innerHTML = '<h1>Extrato · ' + esc(r.studio) + '</h1><div>Período: ' + esc(textoPeriodo(r.inicio, r.fim)) + '</div>' +
      '<h2>Atendimentos finalizados (' + r.atendimentos_qtd + ')</h2>' +
      t(['Data', 'Cliente', 'Serviço', 'Sinal', 'No dia', 'Total'], r.atendimentos.map(a => [fmtDMA(a.data) + ' ' + a.hora, a.cliente_nome, a.servico_nome, brl(a.sinal), brl(a.no_dia), brl(a.valor)]),
        ['Total', '', '', brl(r.recebido_total - r.recebido_no_dia), brl(r.recebido_no_dia), brl(r.recebido_total)]) +
      '<h2>Sinais recebidos (' + r.sinais.length + ')</h2>' +
      t(['Recebido em', 'Cliente', 'Serviço', 'Horário', 'Forma', 'Valor'], r.sinais.map(s => [fmtDMA(s.recebido_em.slice(0, 10)) + ' ' + s.recebido_em.slice(11, 16), s.cliente_nome, s.servico_nome, fmtDMA(s.data) + ' ' + s.hora, s.forma + (s.nota ? ' (' + s.nota.toLowerCase() + ')' : s.situacao === 'Cancelado' ? ' (cancelado)' : ''), brl(s.valor)]),
        ['Total', '', '', '', '', brl(r.sinais_total)]) +
      '<p style="margin-top:16px;color:#555">Gerado pelo Lumi Agenda em ' + esc(fmtDMA(hoje())) + '.</p>';
    fecharSheet();
    setTimeout(() => window.print(), 50);
  }

  // ---------------------------------------------------------------
  // 16. v3.3: novidades (só nos planos pagos: Standard e Ultimate)
  //  16.1 Formas de pagamento e textos dos novos recursos
  //  16.2 Atalhos do dia (aba Hoje): Chamar de volta, Clientes, Bloquear, Horários livres
  //  16.3 Finanças: meta, fechamento do dia, contas em aberto, melhores clientes, 12 meses
  //  16.4 Plano de aumento de preço
  //  16.5 Avisos no celular: liga e desliga de cada tipo
  //  16.6 Mensalidade pelo Mercado Pago (Pix ou cartão)
  //  16.7 Aba Marketing: datas, artes, horário vago, estratégias e bio
  //  16.8 Artes no tema do site e moldura do antes e depois
  //  16.9 Importar clientes e agendamentos do sistema antigo
  // ---------------------------------------------------------------

  // ---------- 16.1 Formas de pagamento e textos dos novos recursos ----------
  const FORMAS = [['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['cartao', 'Cartão'], ['depois', 'Pago depois']];
  const NOME_FORMA = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', depois: 'Pago depois', sem: 'Sem forma' };
  Object.assign(RECURSO_TXT, {
    lembrete_link: ['O lembrete com botões', 'A cliente confirma, remarca ou cancela pelo link do lembrete, e a situação muda sozinha na agenda.'],
    retorno: ['Chamar de volta', 'Veja quem já passou do tempo de voltar e chame com uma mensagem pronta.'],
    financas_mais: ['Finanças completas', 'Meta do mês, fechamento do dia por forma de pagamento, contas em aberto, melhores clientes e 12 meses.'],
    aumento: ['O plano de aumento', 'Simule o reajuste, veja quanto ganha a mais e quantas clientes pode perder, com mensagem pronta.'],
    importar: ['Importar do sistema antigo', 'Traga suas clientes e agendamentos de uma planilha ou dos contatos do celular.'],
    moldura: ['A moldura do antes e depois', 'Arte no estilo do seu site, pronta para o story e o feed.'],
    marketing: ['Marketing', 'Datas e campanhas do ano, estratégias para lotar a agenda e bio pronta para o Instagram.'],
    marketing_artes: ['As artes do marketing', 'Mais de 30 artes no estilo do seu site, com os seus textos, serviços e fotos. É escolher, ajustar e postar.']
  });
  // v4 agendamento
  Object.assign(RECURSO_TXT, {
    combos: ['Combos e promoções', 'Venda vários serviços ou sessões por um preço só, controle as sessões de cada cliente e crie promoções que entram sozinhas no seu site.'],
    ofertas: ['Promoções', 'Primeira visita, dias da semana, datas especiais e última hora: o desconto entra sozinho no seu site.']
  });
  ['combos', 'ofertas'].forEach(r => { if (RECURSOS_COMPLETO.indexOf(r) < 0) RECURSOS_COMPLETO.push(r); });
  // v4 mídias
  Object.assign(RECURSO_TXT, {
    minhas_midias: ['Minhas mídias', 'O antes e depois dos últimos atendimentos e as artes dos seus combos e promoções, prontos para baixar.'],
    drive_dona: ['O seu Google Drive vinculado', 'As fotos dos atendimentos vão sozinhas para o seu Drive e o painel mostra até 100.']
  });
  if (RECURSOS_COMPLETO.indexOf('marketing_artes') < 0) RECURSOS_COMPLETO.push('marketing_artes');
  const MENS = { voltou: '', pix: null, timer: 0, vez: 0 };
  const MK = { vago: null, livres: null, disp: null, formato: 'story', arte: null, dados: null, canvas: null };
  const sheetBotoes = (q, fn) => $('sheetIn').querySelectorAll(q).forEach(b => b.onclick = () => fn(b));
  /** Compartilha (celular) ou baixa (computador) uma imagem de canvas. */
  function ligarCompartilhar(cv, nome) {
    const arquivo = () => new Promise(ok => cv.toBlob(b => ok(new File([b], nome, { type: 'image/jpeg' })), 'image/jpeg', .92));
    const baixar = async () => salvarImagens([await arquivo()]);   // v4 mídias
    const el = $('sheetIn');
    if (el.querySelector('[data-baixar]')) el.querySelector('[data-baixar]').onclick = baixar;
    if (el.querySelector('[data-share]')) el.querySelector('[data-share]').onclick = async () => {
      const f = await arquivo();
      if (!await compartilharFotos([f], ME.estabelecimento.nome_studio)) baixar();
    };
  }
  /**
   * Abre o "Compartilhar" do celular com as imagens. Devolve 'ok' (compartilhou), 'cancelou' (a dona fechou)
   * ou '' quando o aparelho não aceita ou recusou: aí quem chamou baixa a imagem, em vez de não acontecer nada.
   */
  async function compartilharFotos(arquivos, titulo) {
    return LumiSalvar.compartilhar(arquivos, { titulo: titulo });   // v4 mídias
  }
  async function copiarTexto(t, msg) {
    try { await navigator.clipboard.writeText(t); toast(msg || 'Copiado ✓'); }
    catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); toast(msg || 'Copiado ✓'); } catch (er) { toast('Não consegui copiar. Segure no texto para copiar.'); } x.remove(); }
  }

  // ---------- 16.2 Atalhos do dia (aba Hoje) ----------
  const ICO_AT = {
    volta: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/><path d="M12 8v4l2.5 1.5"/>',
    clientes: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 20c.6-3.3 3-5.3 6-5.3s5.4 2 6 5.3"/><path d="M16 5.6a3.2 3.2 0 0 1 0 6M18 14.9c1.6.7 2.7 2.4 3 5.1"/>',
    bloquear: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4M9.5 13.5l5 5M14.5 13.5l-5 5"/>',
    livres: '<path d="M21 4 3 11l7 2.5L12.5 21z"/><path d="m10 13.5 4-4"/>'
  };
  const svgAt = k => '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO_AT[k] + '</svg>';
  function desenharAtalhos() {
    const box = $('atalhos'); if (!box) return;
    box.innerHTML = '<button type="button" data-at="volta">' + svgAt('volta') + '<span>Chamar de volta</span><small id="atVoltaN"></small></button>' +
      '<button type="button" data-at="clientes">' + svgAt('clientes') + '<span>Clientes</span></button>' +
      '<button type="button" data-at="bloquear">' + svgAt('bloquear') + '<span>Bloquear horário</span></button>' +
      '<button type="button" data-at="livres">' + svgAt('livres') + '<span>Horários livres</span></button>';
    const ac = { volta: abrirChamarDeVolta, clientes: () => trocarAba('clientes'), livres: abrirHorariosLivres,
      bloquear: () => { Object.assign(B, { tipo: 'dia', data: P.dia >= hoje() ? P.dia : hoje(), diaTodo: false }); novoBloqueio(); } };
    box.querySelectorAll('[data-at]').forEach(b => b.onclick = () => ac[b.dataset.at]());
    travarItem(box.querySelector('[data-at=volta]'), 'retorno');
    travarItem(box.querySelector('[data-at=clientes]'), 'clientes');
    if (pode('retorno') && MK.voltaN != null) $('atVoltaN').textContent = MK.voltaN ? MK.voltaN : '';
  }

  const msgVolta = (c, link) => 'Oi, ' + primeiroNome(c.nome) + '! Tudo bem? 💛 Já faz ' + c.dias + ' dias do seu ' + c.servico.toLowerCase() +
    ' e está chegando a hora de renovar. Quer que eu reserve um horário para você? Se preferir, escolha direto por aqui: ' + link;
  async function abrirChamarDeVolta() {
    if (!pode('retorno')) return mostrarTrava('retorno');
    abrirSheet('<h3>Chamar de volta</h3><div class="empty" style="margin-top:12px">Procurando quem já está na hora de voltar...</div>');
    let r;
    try { r = await api('chamarDeVolta'); } catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Chamar de volta</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    MK.voltaN = r.clientes.filter(c => !(c.chamado_em && c.chamado_em.slice(0, 10) >= c.ultima)).length;
    const linha = c => {
      const ja = c.chamado_em && c.chamado_em.slice(0, 10) >= c.ultima;
      return '<div class="li"><div><b>' + esc(primeiroNome(c.nome)) + ', ' + esc(c.servico.toLowerCase()) + ', ' + haDias(c.ultima) + '</b>' +
        '<small>' + (ja ? 'Você chamou ' + haDias(c.chamado_em) + ' · ' : '') + 'retorno a cada ' + c.retorno + ' dias · ' + fone(c.whatsapp) + '</small></div>' +
        '<a href="' + esc(wa(c.whatsapp, msgVolta(c, r.link))) + '" target="_blank" rel="noopener" data-cv="' + esc(c.whatsapp) + '"' + (ja ? ' class="ja"' : '') + '>' + (ja ? 'De novo' : 'Chamar') + '</a></div>';
    };
    abrirSheet('<h3>Chamar de volta</h3><p class="hint">Clientes que já passaram do tempo de voltar e não têm horário marcado. Toque em Chamar: o WhatsApp abre com a mensagem pronta.</p>' +
      (r.clientes.length ? '<div class="lemb volta">' + r.clientes.map(linha).join('') + '</div>' : '<div class="empty" style="margin-top:12px">Ninguém atrasado agora. Suas clientes estão em dia! 🎉</div>') +
      '<div class="acts"><button class="btn" data-dias>Dias de retorno de cada serviço</button><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelectorAll('[data-cv]').forEach(b => b.addEventListener('click', () => {
      api('marcarChamado', { whatsapp: b.dataset.cv }).catch(() => {});
      setTimeout(() => { b.textContent = 'Chamada ✓'; b.classList.add('ja'); }, 400);
      MK.voltaN = Math.max(0, (MK.voltaN || 1) - 1);
    }));
    $('sheetIn').querySelector('[data-dias]').onclick = abrirDiasRetorno;
  }

  function abrirDiasRetorno() {
    const lista = (ME.servicos || []).filter(s => sim(s.ativo));
    const val = s => s.retorno_dias !== '' && s.retorno_dias != null ? num(s.retorno_dias) : num(s.retorno_efetivo) || 30;
    abrirSheet('<h3>Dias de retorno</h3><p class="hint">Depois de quantos dias cada serviço pede uma volta? Já deixamos uma sugestão. Coloque 0 para não chamar de volta nesse serviço.</p>' +
      '<div class="f" style="margin-top:12px">' + lista.map((s, i) => '<label>' + esc(nomeSv(s)) + '<div class="hrow" style="grid-template-columns:1fr auto"><input class="inp" type="number" inputmode="numeric" min="0" max="365" data-ret="' + i + '" value="' + val(s) + '"><span>dias</span></div></label>').join('') + '</div>' +
      '<p class="err" id="retErro"></p><div class="acts"><button class="go" data-ok>Salvar</button><button class="lnk" data-voltar>Voltar</button></div>');
    $('sheetIn').querySelector('[data-voltar]').onclick = abrirChamarDeVolta;
    $('sheetIn').querySelector('[data-ok]').onclick = async () => {
      const novo = {};
      $('sheetIn').querySelectorAll('[data-ret]').forEach(x => { novo[lista[+x.dataset.ret].id_servico] = String(Math.max(0, Math.min(365, Math.round(num(x.value))))); });
      carregando(true, 'Salvando...');
      try {
        const servs = (ME.servicos || []).map(s => Object.assign({}, s, novo[s.id_servico] != null ? { retorno_dias: novo[s.id_servico] } : {}));
        const r = await api('salvarServicos', soMudados('servicos', servs, ME.servicos || [], 'id_servico'));
        ME.servicos = (r.servicos || servs).map(s => Object.assign(s, { retorno_efetivo: num(s.retorno_dias) }));
        carregando(false); toast('Dias de retorno salvos ✓'); limparCache(); abrirChamarDeVolta();
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') $('retErro').textContent = e.message; }
    };
  }

  /** Disponibilidade da agenda (mesma conta do site da cliente). */
  async function buscarLivres(forcar) {
    if (MK.livres && !forcar && Date.now() - MK.livresEm < 120000) return MK.livres;
    const r = await fetch(LUMI_API + '?acao=disponibilidade&s=' + encodeURIComponent(ME.estabelecimento.slug)).then(x => x.json());
    if (!r.ok) throw new Error(r.erro || 'Não consegui buscar os horários.');
    MK.disp = r.disponibilidade; MK.livres = calcularLivres(MK.disp); MK.livresEm = Date.now();
    return MK.livres;
  }
  function textoLivres(livres) {
    const dias = livres.slice(0, 6).map(d => '• ' + nomeDiaCurto(d.data) + ': ' + d.livres.slice(0, 8).map(hmS).join(', ') + (d.livres.length > 8 ? ' e mais' : ''));
    return 'Oi! ✨ Estes são os meus horários livres no ' + ME.estabelecimento.nome_studio + ':\n\n' + dias.join('\n') + '\n\nPara garantir o seu, agende por aqui: ' + ME.link_agendamento;
  }
  async function abrirHorariosLivres() {
    abrirSheet('<h3>Enviar horários livres</h3><div class="empty" style="margin-top:12px">Buscando seus horários livres...</div>');
    let livres;
    try { livres = await buscarLivres(true); } catch (e) { abrirSheet('<h3>Enviar horários livres</h3><p class="err">' + esc(e.message || 'Sem conexão.') + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    if (!livres.length) { abrirSheet('<h3>Enviar horários livres</h3><p class="hint">Sua agenda não tem horários livres nos próximos dias. 🎉</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    const t = textoLivres(livres);
    abrirSheet('<h3>Enviar horários livres</h3><p class="hint">Mensagem pronta para mandar para uma cliente, para a lista de transmissão ou para o status.</p>' +
      '<div class="msg-pronta">' + esc(t).replace(/\n/g, '<br>') + '</div>' +
      '<div class="acts"><a class="btn wa" href="https://api.whatsapp.com/send?text=' + encodeURIComponent(t) + '" target="_blank" rel="noopener">Enviar no WhatsApp</a>' +
      '<button class="btn" data-copiar>Copiar mensagem</button><button class="btn" data-arte>Criar arte para o story</button><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelector('[data-copiar]').onclick = () => copiarTexto(t, 'Mensagem copiada ✓');
    $('sheetIn').querySelector('[data-arte]').onclick = () => pode('marketing_artes') ? abrirArte('livres') : abrirStory();
  }

  // ---------- 16.3 Finanças completas ----------
  function anelMeta(pct) {
    const p = Math.max(0, Math.min(100, pct)), r = 42, c = 2 * Math.PI * r;
    return '<svg viewBox="0 0 100 100" class="anel" aria-hidden="true"><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="10"/>' +
      '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="var(--gold)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 50 50)"/>' +
      '<text x="50" y="56" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor" font-family="Outfit,sans-serif">' + Math.round(pct) + '%</text></svg>';
  }
  function desenharFinancasMais(r, mes) {
    const box = document.createElement('div'); box.id = 'fMais';
    const hero = $('fCorpo').querySelector('.fin-hero');
    if (!hero) return;
    hero.after(box);
    if (!r.mais) {
      box.innerHTML = '<div class="sec"><h3>Meta, fechamento e melhores clientes</h3></div>' + htmlTrava('financas_mais', true);
      return;
    }
    const m = r.mais, h = hoje(), esteMes = mes === h.slice(0, 7);
    const curto = x => new Date(+x.slice(0, 4), +x.slice(5, 7) - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const meta = m.meta.valor
      ? '<div class="meta-box">' + anelMeta(m.meta.pct) + '<div><span>Meta de ' + esc(nomeMesAno(mes)) + '</span><b>' + (m.meta.falta ? 'Faltam ' + brl(m.meta.falta) : 'Meta batida! 🎉') + '</b>' +
        '<small>' + brl(m.meta.recebido) + ' de ' + brl(m.meta.valor) + ' · ' + m.meta.pct + '%</small><button class="lnk" data-meta>Mudar meta</button></div></div>'
      : '<div class="meta-box vazia"><div><span>Meta do mês</span><b>Quanto você quer faturar?</b><small>Coloque uma meta e acompanhe quanto falta.</small></div><button class="btn" data-meta>Definir meta</button></div>';
    const f = m.fechamento;
    const fech = '<div class="sec"><h3>Fechamento de hoje</h3><span class="hint" style="margin:0">' + f.atendimentos + ' atendimento(s)</span></div>' +
      '<div class="panel fech"><div class="kv k4">' + [['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['cartao', 'Cartão'], ['depois', 'Fiado']].map(x => '<div><span>' + x[1] + '</span><b>' + brl(f.formas[x[0]]) + '</b></div>').join('') + '</div>' +
      '<div class="tot"><span>Total recebido hoje' + (f.formas.sem ? ' (inclui ' + brl(f.formas.sem) + ' sem forma marcada)' : '') + '</span><b>' + brl(f.total) + '</b></div>' +
      (f.sinais ? '<p class="hint" style="margin:6px 0 0">Inclui ' + brl(f.sinais) + ' de sinal pago antes.</p>' : '') + '</div>';
    const ab = m.em_aberto;
    const abertas = '<div class="sec"><h3>Contas em aberto</h3>' + (ab.lista.length ? '<b>' + brl(ab.total) + '</b>' : '') + '</div>' +
      (ab.lista.length ? '<div class="lemb aberto">' + ab.lista.map(a => '<div class="li"><div><b>' + esc(a.cliente_nome) + ' · ' + brl(a.valor) + '</b><small>' + esc(a.servico_nome) + ' · ' + esc(fmtDM(a.data)) + ' · ' + haDias(a.data) + '</small></div>' +
        (!temWhats(a.whatsapp) ? '' : '<a href="' + esc(wa(a.whatsapp, 'Oi, ' + primeiroNome(a.cliente_nome) + '! Tudo bem? 💛 Passando para lembrar do valor de ' + brl(a.valor) + ' do seu ' + a.servico_nome.toLowerCase() + ' do dia ' + fmtDM(a.data) + '. Se preferir, pode mandar no Pix. Obrigada!')) + '" target="_blank" rel="noopener">Cobrar</a>') +
        '<button type="button" data-quitar="' + esc(a.id_agendamento) + '">Recebi</button></div>').join('') + '</div>'
        : '<div class="empty">Ninguém devendo. Quando finalizar com "Pago depois", a conta aparece aqui.</div>');
    const top = m.melhores.length ? '<div class="sec"><h3>Melhores clientes do mês</h3></div><div class="panel hist top10">' + m.melhores.map((c, i) => '<div><div><b>' + (i + 1) + '. ' + esc(c.nome) + '</b><br><span>' + c.visitas + ' visita(s)</span></div><b>' + brl(c.total) + '</b></div>').join('') + '</div>' : '';
    const dz = m.doze_meses, maxD = Math.max(1, ...dz.meses.map(x => x.recebido));
    const doze = '<div class="sec"><h3>Últimos 12 meses</h3><b>' + brl(dz.total) + '</b></div><div class="panel">' +
      '<div class="colunas">' + dz.meses.map(x => '<div class="col' + (x.mes === mes ? ' on' : '') + '" title="' + esc(nomeMesAno(x.mes)) + ': ' + brl(x.recebido) + '"><i style="height:' + Math.max(2, Math.round(x.recebido / maxD * 100)) + '%"></i><span>' + curto(x.mes) + '</span></div>').join('') + '</div>' +
      '<div class="kv" style="margin-bottom:0">' + '<div><span>Melhor mês</span><b>' + (dz.melhor ? esc(curto(dz.melhor.mes)) + ' · ' + brl(dz.melhor.recebido) : '—') + '</b></div>' +
      '<div><span>Pior mês</span><b>' + (dz.pior ? esc(curto(dz.pior.mes)) + ' · ' + brl(dz.pior.recebido) : '—') + '</b></div>' +
      '<div><span>Média por mês</span><b>' + brl(dz.media) + '</b></div></div>' +
      (m.dias_semana.length ? '<div class="mini-h">Dia da semana que mais rende</div><div class="barras">' + m.dias_semana.map((d, i) => '<div class="barra' + (i ? '' : ' on') + '"><span>' + CURTOS[d.dia] + '</span><i style="width:' + Math.max(2, Math.round(d.media / Math.max(1, m.dias_semana[0].media) * 100)) + '%"></i><b>' + brl(d.media) + '</b></div>').join('') + '</div><p class="hint" style="margin:8px 0 0">Média recebida em cada dia que você atendeu.</p>' : '') +
      '</div>';
    box.innerHTML = '<div class="sec"><h3>Meta do mês</h3></div>' + meta + (esteMes ? fech : '') + abertas + top + doze +
      '<div class="sec"><h3>Aumentar preço</h3></div><button class="mi solo" data-aumento><i class="ic">' + svgAt('volta').replace('class="i"', 'class="i"') + '</i><div><b>Plano de aumento de preço</b><span>Simule o reajuste, veja quanto ganha a mais e quantas clientes pode perder</span></div></button>';
    box.querySelectorAll('[data-meta]').forEach(b => b.onclick = () => abrirMeta(m.meta.valor));
    box.querySelectorAll('[data-quitar]').forEach(b => b.onclick = () => abrirQuitar(ab.lista.find(x => x.id_agendamento === b.dataset.quitar)));
    box.querySelector('[data-aumento]').onclick = abrirAumento;
    travarItem(box.querySelector('[data-aumento]'), 'aumento');
  }
  function abrirMeta(atual) {
    abrirSheet('<h3>Meta do mês</h3><p class="hint">Quanto você quer receber por mês? Vale para todos os meses até você mudar.</p>' +
      '<div class="f" style="margin-top:12px"><label>Meta em reais<input class="inp" id="metaV" type="text" inputmode="decimal" placeholder="Ex.: 5000" value="' + (atual ? esc(String(atual).replace('.', ',')) : '') + '"></label></div>' +
      '<p class="err" id="metaErro"></p><div class="acts"><button class="go" data-ok>Salvar meta</button>' + (atual ? '<button class="lnk" data-tirar>Tirar a meta</button>' : '') + '<button class="lnk" data-fechar>Voltar</button></div>');
    const salvar = async v => {
      carregando(true, 'Salvando...');
      try { await api('salvarConfig', { config: { meta_mes: v } }); ME.config.meta_mes = v; carregando(false); fecharSheet(); toast(v ? 'Meta salva ✓' : 'Meta retirada'); desenharFinancas(); }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') $('metaErro').textContent = e.message; }
    };
    $('sheetIn').querySelector('[data-ok]').onclick = () => { const v = num(String($('metaV').value).replace(/[^\d,]/g, '')); if (!(v > 0)) { $('metaErro').textContent = 'Digite a meta em reais.'; return; } salvar(String(v)); };
    if ($('sheetIn').querySelector('[data-tirar]')) $('sheetIn').querySelector('[data-tirar]').onclick = () => salvar('');
  }
  function abrirQuitar(a) {
    if (!a) return;
    abrirSheet('<h3>Recebi de ' + esc(primeiroNome(a.cliente_nome)) + '</h3><p class="hint">' + esc(a.servico_nome) + ' · ' + esc(fmtDM(a.data)) + ' · ' + brl(a.valor) + '</p>' +
      '<div class="mini-h">Como ela pagou?</div><div class="opts g3">' + FORMAS.slice(0, 3).map(f => '<button type="button" class="opt" data-f="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' +
      '<p class="err" id="qErro"></p><div class="acts"><button class="lnk" data-fechar>Voltar</button></div>');
    sheetBotoes('[data-f]', async b => {
      carregando(true, 'Salvando...');
      try { await api('quitarConta', { id_agendamento: a.id_agendamento, forma_pagamento: b.dataset.f }); carregando(false); fecharSheet(); toast('Conta paga ✓ ' + brl(a.valor) + ' no recebido.'); limparCache(); desenharFinancas(); }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') $('qErro').textContent = e.message; }
    });
  }

  // ---------- 16.4 Plano de aumento de preço ----------
  const AU = { dados: null, sv: '', pct: 10, outro: '', data: '' };
  async function abrirAumento() {
    if (!pode('aumento')) return mostrarTrava('aumento');
    abrirSheet('<h3>Plano de aumento</h3><div class="empty" style="margin-top:12px">Calculando com os seus atendimentos...</div>');
    try { AU.dados = await api('dadosAumento'); } catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Plano de aumento</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    if (!AU.dados.servicos.length) { abrirSheet('<h3>Plano de aumento</h3><p class="hint">Cadastre seus serviços primeiro.</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    if (!AU.dados.servicos.some(s => s.id_servico === AU.sv)) AU.sv = AU.dados.servicos.slice().sort((a, b) => b.atendimentos_90 - a.atendimentos_90)[0].id_servico;
    if (!AU.data) AU.data = somaDias(hoje(), 30);
    desenharAumento();
  }
  function desenharAumento() {
    const s = AU.dados.servicos.find(x => x.id_servico === AU.sv);
    const pct = AU.outro !== '' ? num(AU.outro) : AU.pct;
    const novo = Math.round(s.preco * (1 + pct / 100) * 2) / 2;   // arredonda para 50 centavos
    const porMes = s.por_mes, ganho = (novo - s.preco) * porMes;
    const atendeMenos = novo > 0 ? porMes - (porMes * s.preco / novo) : 0;   // com quantas a menos você fatura igual
    const perder = Math.floor(atendeMenos + 1e-9);
    const quando = AU.data <= hoje() ? 'hoje' : fmtDia(AU.data);
    const msg = 'Oi! 💛 Passando para avisar com carinho: a partir de ' + (AU.data <= hoje() ? 'hoje' : fmtDMA(AU.data)) + ', o valor do ' + s.nome.toLowerCase() + ' no ' + ME.estabelecimento.nome_studio +
      ' passa a ser ' + brl(novo) + '. Esse reajuste me ajuda a continuar usando produtos de qualidade e a cuidar de você cada vez melhor. Quem agendar antes dessa data ainda paga o valor atual. Obrigada pela confiança de sempre! ✨';
    const chip = (v, on) => '<button type="button" class="opt' + (on ? ' on' : '') + '" data-pct="' + v + '">' + v + '%</button>';
    abrirSheet('<h3>Plano de aumento</h3><p class="hint">Escolha o serviço e o reajuste. As contas usam os seus atendimentos dos últimos 90 dias.</p>' +
      '<div class="f" style="margin-top:12px"><label>Serviço<select class="inp" id="auSv">' + AU.dados.servicos.map(x => '<option value="' + esc(x.id_servico) + '"' + (x.id_servico === AU.sv ? ' selected' : '') + '>' + esc(nomeSv((ME.servicos || []).find(v => v.id_servico === x.id_servico) || x)) + ' · ' + brl(x.preco) + '</option>').join('') + '</select></label></div>' +
      '<div class="mini-h">Reajuste</div><div class="chips">' + [5, 8, 10, 15, 20].map(v => chip(v, AU.outro === '' && AU.pct === v)).join('') + '</div>' +
      '<div class="f" style="margin-top:10px"><label>Outro (%)<input class="inp" id="auOutro" type="number" inputmode="decimal" min="1" max="200" value="' + esc(AU.outro) + '" placeholder="Ex.: 12"></label></div>' +
      '<div class="au-res"><div class="au-de"><span>Hoje</span><b>' + brl(s.preco) + '</b></div><div class="au-seta">→</div><div class="au-para"><span>Novo preço</span><b>' + brl(novo) + '</b></div></div>' +
      '<div class="kv"><div><span>Ganho a mais por mês</span><b>' + brl(ganho) + '</b></div><div><span>Atendimentos por mês</span><b>' + String(porMes).replace('.', ',') + '</b></div><div><span>Pode perder sem perder dinheiro</span><b>' + (perder ? perder + ' cliente(s)/mês' : 'menos de 1') + '</b></div></div>' +
      '<p class="hint" style="margin:0">' + (porMes ? 'Mesmo que ' + (perder || 'nenhuma') + ' cliente(s) por mês deixe(m) de vir, você fatura o mesmo que hoje, trabalhando menos horas.' : 'Ainda não há atendimentos finalizados deste serviço nos últimos 90 dias. A conta fica mais certa com o tempo.') + '</p>' +
      '<div class="f" style="margin-top:14px"><label>A partir de quando?<input class="inp" id="auData" type="date" min="' + hoje() + '" value="' + esc(AU.data) + '"></label></div>' +
      '<p class="hint" style="margin:6px 0 0">Avise com pelo menos 15 dias. Quem agendar antes da data paga o preço de hoje no site.</p>' +
      '<div class="mini-h">Mensagem pronta para as clientes</div><div class="msg-pronta">' + esc(msg) + '</div>' +
      (s.preco_novo ? '<p class="obs" style="margin:10px 0 0">Já agendado: ' + brl(s.preco_novo) + ' a partir de ' + esc(fmtDMA(s.preco_novo_em)) + '. <button class="lnk" data-cancelar style="min-height:auto;padding:0">Cancelar</button></p>' : '') +
      '<p class="err" id="auErro"></p><div class="acts"><button class="go" data-ok>Mudar para ' + brl(novo) + ' ' + (quando === 'hoje' ? 'hoje' : 'em ' + esc(fmtDM(AU.data))) + '</button>' +
      '<a class="btn wa" href="https://api.whatsapp.com/send?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Enviar aviso no WhatsApp</a><button class="btn" data-copiar>Copiar mensagem</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelector('#auSv').onchange = e => { AU.sv = e.target.value; desenharAumento(); };
    sheetBotoes('[data-pct]', b => { AU.pct = num(b.dataset.pct); AU.outro = ''; desenharAumento(); });
    el.querySelector('#auOutro').onchange = e => { AU.outro = String(Math.max(0, Math.min(200, num(e.target.value))) || ''); desenharAumento(); };
    el.querySelector('#auData').onchange = e => { AU.data = e.target.value || hoje(); desenharAumento(); };
    el.querySelector('[data-copiar]').onclick = () => copiarTexto(msg, 'Mensagem copiada ✓');
    const salvar = async extra => {
      carregando(true, 'Salvando...');
      try {
        const r = await api('agendarPreco', Object.assign({ id_servico: s.id_servico }, extra));
        carregando(false); limparCache();
        const i = (ME.servicos || []).findIndex(x => x.id_servico === s.id_servico);
        if (i >= 0 && r.servico) ME.servicos[i] = Object.assign(ME.servicos[i], r.servico);
        toast(extra.cancelar ? 'Aumento cancelado.' : r.na_hora ? 'Preço novo já vale ✓' : 'Preço novo agendado para ' + fmtDM(extra.a_partir) + ' ✓', 5000);
        abrirAumento();
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') $('auErro').textContent = e.message; }
    };
    el.querySelector('[data-ok]').onclick = () => salvar({ preco_novo: novo, a_partir: AU.data });
    if (el.querySelector('[data-cancelar]')) el.querySelector('[data-cancelar]').onclick = () => salvar({ cancelar: true });
  }

  // ---------- 16.5 Avisos no celular: liga e desliga de cada tipo ----------
  function htmlTiposAviso() {
    const tipos = ME.tipos_aviso || {}, off = String(ME.config.avisos_off || '').split(',');
    const ks = Object.keys(tipos);
    if (!ks.length) return '';
    return '<div class="mini-h">Quais avisos você quer receber?</div><div class="tipos-av">' + ks.map(k => '<label class="sw"><span>' + esc(tipos[k]) + '</span><input type="checkbox" data-tav="' + k + '"' + (off.indexOf(k) < 0 ? ' checked' : '') + '><i></i></label>').join('') + '</div>';
  }
  function ligarTiposAviso(el) {
    el.querySelectorAll('[data-tav]').forEach(x => x.onchange = async () => {
      const off = [...el.querySelectorAll('[data-tav]')].filter(y => !y.checked).map(y => y.dataset.tav).join(',');
      try { await api('salvarConfig', { config: { avisos_off: off } }); ME.config.avisos_off = off; toast(x.checked ? 'Aviso ligado ✓' : 'Aviso desligado'); }
      catch (e) { x.checked = !x.checked; if (e.tipo !== 'sessao') toast(e.message, 5000); }
    });
  }

  // ---------- 16.6 Mensalidade pelo Mercado Pago ----------
  function podePagarOnline() {
    const p = (ME && ME.pagamento) || {}, e = ME && ME.estabelecimento, a = autoDona();
    if (a.ligada && !a.erro) return false;   // o cartão cobra sozinho
    return !!(ME && ME.mensalidade_online && p.id_pagamento && num(p.valor) > 0 && e && e.status !== 'vitalicio' && (planoME().contratado || e.plano) !== 'free');
  }
  /**
   * v3.3e: a mensalidade é paga aqui mesmo. forma 'pix' mostra o QR Code e o copia e cola no painel;
   * v3.4: 'cartao' abre o formulário do cartão aqui dentro (à vista). Sem a chave pública configurada,
   * ou se o formulário não abrir ('cartao_link'), vai para a página do Mercado Pago.
   * v4.0: na mensalidade, o cartão é a cobrança automática ('auto', seção 16.6c). O cartão à vista
   * ficou para a diferença da troca de plano e para quando a automática não está disponível.
   */
  // v3.5: o que está sendo pago agora: a mensalidade ou a diferença para mudar de plano (MENS.troca)
  function cobrancaAtual() {
    const t = MENS.troca, pg = ME.pagamento || {};
    return t ? { id: t.id, valor: t.valor, nome: 'Mudança para o plano ' + nomePlano(t.plano) }
      : { id: pg.id_pagamento, valor: pg.valor, nome: 'Plano ' + nomePlano(planoME().contratado || ME.estabelecimento.plano) };
  }
  const voltarDoPagamento = () => MENS.troca ? abrirTrocaPlano(MENS.troca.plano, MENS.troca.periodo) : abrirConfirmarPagamento();
  /** No Pix, "prefiro cartão": automático na mensalidade, à vista na troca de plano. */
  const formaCartao = () => !MENS.troca && autoDona().disponivel && num(planoME().meses || 1) <= 1 && window.LumiCartao ? 'auto' : 'cartao';
  async function pagarMensalidade(forma, email) {
    if (forma === 'auto') return abrirAuto(email);
    if (forma === 'cartao' && ME.cartao_chave && window.LumiCartao) return abrirCartaoMensal(email);
    if (forma === 'cartao_link') forma = 'cartao';
    const id = cobrancaAtual().id;
    pararPixMensal();
    carregando(true, forma === 'cartao' ? 'Abrindo o Mercado Pago...' : 'Gerando o seu Pix...');
    try {
      const r = await api('pagarMensalidade', { id_pagamento: id, forma: forma || 'pix', email: email || '' });
      if (r.pago) { carregando(false); return mensalidadePaga(r.pagamento, r.troca); }
      if (r.url) {
        // Voltou do Mercado Pago pelo botão "voltar": a página vem congelada com o aviso na tela
        window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); }, { once: true });
        location.href = r.url; return;
      }
      carregando(false);
      mostrarPixMensal(r);
    } catch (e) {
      carregando(false);
      if (e.tipo === 'sessao') return;
      if (e.tipo === 'precisa_email') return pedirEmailPix(email ? e.message : '');
      if (e.tipo === 'pix_falhou') return pixMensalFalhou(e.message);
      if (e.tipo === 'ja_pago') return mensalidadePaga();
      toast(e.message, 6000);
    }
  }
  // v3.4: cartão digitado dentro do painel, sempre à vista (arquivo ../cartao-mp.js)
  let CARTAO = null;
  function fecharCartao() { if (CARTAO) { const c = CARTAO; CARTAO = null; c.desmontar(); } }
  function abrirCartaoMensal(email) {
    const pg = cobrancaAtual(), id = pg.id, para = email || ME.estabelecimento.email || '';
    if (!para) return pedirEmailPix('', 'cartao');
    pararPixMensal();
    abrirSheet('<h3>Pague com cartão de crédito</h3><p class="hint">' + esc(pg.nome) + ' · <b>' + esc(brl(pg.valor)) + '</b> à vista, uma cobrança só.</p>' +
      '<div id="pmCartao" style="margin-top:14px"></div>' +
      '<div class="acts"><button class="btn" data-pix>Pagar no Pix</button><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelector('[data-pix]').onclick = () => pagarMensalidade('pix', email);
    const t = document.documentElement.dataset.theme, escuro = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    CARTAO = window.LumiCartao.montar({
      el: $('pmCartao'), chave: ME.cartao_chave, valor: num(pg.valor), email: para, escuro: escuro,
      enviar: async cartao => {
        const r = await api('pagarMensalidade', { id_pagamento: id, email: email || '', cartao: cartao });
        return r.pago ? { situacao: 'paga', pagamento: r.pagamento, troca: r.troca } : r;
      },
      conferir: () => api('conferirMensalidade', { id_pagamento: id, cartao: true }),
      ocupado: sim => { const b = $('sheetIn').querySelector('[data-pix]'); if (b) b.hidden = sim; },   // cobrança em andamento: sem Pix ao lado, para não pagar duas vezes
      aoPagar: r => { CARTAO = null; mensalidadePaga(r.pagamento, r.troca); },
      semCartao: msg => {
        CARTAO = null;
        if (!$('pmCartao')) return;
        $('pmCartao').innerHTML = '<p class="hint">' + esc(msg) + ' Você pode pagar no Pix ou abrir a página do Mercado Pago.</p><button type="button" class="go" data-link>Abrir no Mercado Pago</button>';
        $('pmCartao').querySelector('[data-link]').onclick = () => pagarMensalidade('cartao_link', email);
      }
    });
  }
  /** A dona está sem e-mail na conta (ou ele não serve): pede um só para gerar o Pix (ou o recibo do cartão). */
  function pedirEmailPix(erro, forma) {
    const cartao = forma === 'cartao' || forma === 'auto';
    abrirSheet('<h3>Só falta um e-mail</h3><p class="hint">O Mercado Pago pede um e-mail para ' + (forma === 'auto' ? 'ligar a cobrança automática' : cartao ? 'pagar no cartão de crédito' : 'gerar o Pix') + '. Pode ser o seu e-mail de sempre.</p>' +
      '<label class="cpx-mail">Seu e-mail<input class="inp" id="pmEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" placeholder="voce@email.com"></label>' +
      '<p class="err" id="pmErro" role="alert">' + esc(erro || '') + '</p>' +
      '<div class="acts"><button class="go" data-ok>' + (cartao ? 'Continuar' : 'Gerar o Pix') + '</button><button class="lnk" data-voltar>Voltar</button></div>');
    const el = $('sheetIn'), ir = () => {
      const v = $('pmEmail').value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(v)) { $('pmErro').textContent = 'Confira o e-mail.'; return; }
      pagarMensalidade(cartao ? forma : 'pix', v);
    };
    el.querySelector('[data-ok]').onclick = ir;
    el.querySelector('[data-voltar]').onclick = voltarDoPagamento;
    $('pmEmail').onkeydown = e => { if (e.key === 'Enter') ir(); };
    $('pmEmail').focus();
  }
  function pixMensalFalhou(msg) {
    abrirSheet('<h3>O Pix não saiu agora</h3><p class="hint">' + esc(msg) + '</p><div class="acts"><button class="go" data-cartao>' + (formaCartao() === 'auto' ? 'Usar o cartão automático' : 'Pagar com cartão de crédito') + '</button><button class="btn" data-email>Tentar o Pix com outro e-mail</button><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelector('[data-cartao]').onclick = () => pagarMensalidade(formaCartao());
    $('sheetIn').querySelector('[data-email]').onclick = () => pedirEmailPix('');
  }
  // O painel pergunta de poucos em poucos segundos se o Pix caiu (só olhando a planilha) e,
  // de vez em quando, confere direto no Mercado Pago. Caiu: aparece "Mensalidade paga" sozinho.
  function pararPixMensal() { clearTimeout(MENS.timer); MENS.timer = 0; MENS.vez = (MENS.vez || 0) + 1; MENS.pix = null; }
  function mostrarPixMensal(r) {
    pararPixMensal();
    MENS.pix = { id: r.id_pagamento, voltas: 0 };
    abrirSheet('<h3>Pague com Pix</h3><p class="hint">' + esc(MENS.troca ? cobrancaAtual().nome : 'Mensalidade do plano ' + nomePlano(planoME().contratado || ME.estabelecimento.plano)) + ' · <b>' + esc(brl(r.pix.valor || r.valor)) + '</b></p>' +
      '<div class="cpx"><ol><li>Toque em <b>Copiar código Pix</b>.</li><li>No app do banco, escolha <b>Pix copia e cola</b>, cole e pague.</li><li>Volte para cá: a baixa aparece sozinha.</li></ol>' +
      '<button type="button" class="cpx-copiar" data-copiar>Copiar código Pix</button>' +
      (r.pix.img ? '<div class="cpx-qr"><div><img src="' + esc(r.pix.img) + '" alt="QR Code do Pix"></div><p>Pagando por outro celular? Aponte a câmera do app do banco para o QR Code.</p></div>' : '') +
      '<p class="cpx-espera" id="pmStatus" role="status"><span class="cpx-roda" aria-hidden="true"></span><span>Esperando o pagamento...</span></p></div>' +
      '<p class="err" id="pmErro" role="alert"></p>' +
      '<div class="acts"><button class="btn" data-paguei>Já paguei</button><button class="lnk" data-cartao>' + (formaCartao() === 'auto' ? 'Prefiro o cartão automático' : 'Prefiro cartão de crédito') + '</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelector('[data-copiar]').onclick = async e => {
      const b = e.currentTarget;
      await copiarTexto(r.pix.copia, 'Código Pix copiado ✓');
      b.textContent = 'Código copiado ✓ Agora cole no app do banco'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar código Pix'; }, 4000);
    };
    el.querySelector('[data-paguei]').onclick = () => perguntarPixMensal(false, true);
    el.querySelector('[data-cartao]').onclick = () => pagarMensalidade(formaCartao());
    MENS.timer = setTimeout(() => perguntarPixMensal(true), 5000);
  }
  async function perguntarPixMensal(leve, tocou) {
    const meu = MENS.pix;
    if (!meu) return;
    clearTimeout(MENS.timer);
    // Fechou a janelinha do Pix: para de perguntar (a baixa continua automática pelo Mercado Pago)
    if (!$('pmStatus') && !tocou) return pararPixMensal();
    const vez = MENS.vez = (MENS.vez || 0) + 1, bt = $('sheetIn').querySelector('[data-paguei]');
    if (tocou && bt) { bt.disabled = true; bt.textContent = 'Conferindo...'; }
    meu.voltas++;
    let recado = '';
    try {
      const r = await api('conferirMensalidade', { id_pagamento: meu.id, leve: !!leve && meu.voltas % 6 !== 0 });
      if (MENS.pix !== meu) return;
      if (r.situacao === 'pago') { pararPixMensal(); return mensalidadePaga(r.pagamento, r.troca); }
      if (tocou) recado = r.situacao === 'processando' ? 'O Mercado Pago está confirmando. Só mais um instante.' : 'O Pix ainda não chegou. Às vezes leva alguns segundos: esta tela confere sozinha.';
    } catch (e) {
      if (e.tipo === 'sessao') return pararPixMensal();
      if (tocou) recado = e.message;
    }
    if (MENS.pix !== meu || vez !== MENS.vez) return;
    if (tocou && $('pmErro')) $('pmErro').textContent = recado;
    if (bt && bt.isConnected) { bt.disabled = false; bt.textContent = 'Já paguei'; }
    // Começa perguntando a cada 5 segundos e vai espaçando se demorar
    const espera = document.hidden ? 20000 : meu.voltas < 40 ? 5000 : meu.voltas < 100 ? 10000 : 30000;
    MENS.timer = setTimeout(() => perguntarPixMensal(true), espera);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && MENS.pix) perguntarPixMensal(false); });
  async function mensalidadePaga(pg, troca) {
    pararPixMensal();
    MENS.troca = null;
    if (troca) return planoTrocado(troca, true);
    if (pg) { ME.pagamento = pg; P.pagamento = pg; }
    limparCache(); try { await buscarTudo(); } catch (e) { /* mostra o que tem */ }
    abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Mensalidade paga!</h3><p class="hint">Obrigada! 💛 O pagamento foi confirmado' + (ME.pagamento && ME.pagamento.proximo_vencimento ? ' e o próximo vencimento é ' + esc(fmtDMA(ME.pagamento.proximo_vencimento)) : '') + '. Sua agenda continua no ar.</p></div><div class="acts"><button class="go" data-fechar>Continuar</button></div>');
    desenharAvisos(); desenharAjustes();
  }
  // v3.3b: "Confirmar pagamento" antes do Mercado Pago. Se houver mais de um período
  // no servidor, a dona troca aqui e o valor muda na hora.
  // v4.0: o cartão automático vem primeiro e o Pix fica logo abaixo.
  const PER_CURTO = { anual: '1 ano', semestral: '6 meses', trimestral: '3 meses', mensal: 'Mensal' };
  const PER_ORDEM = ['anual', 'semestral', 'trimestral', 'mensal'];
  function abrirConfirmarPagamento(trocando) {
    MENS.troca = null;
    if (autoDona().ligada) return autoDona().erro ? abrirProblemaAuto() : abrirMinhaAuto();
    const pl = planoME(), e = ME.estabelecimento, pg = ME.pagamento || {};
    const contratado = pl.contratado || e.plano, ehU = contratado === (pl.plano_com_periodos || 'completo');
    const pers = pl.periodos || {}, per = pl.periodo || 'mensal', meses = num(pl.meses) || 1;
    const mes = num(e.valor_mensal), cheio = mes * meses, valor = num(pg.valor);
    const base = num((pl.precos || {})[contratado]), eco = ehU && base ? Math.round((1 - mes / base) * 100) : 0;
    const ind = pl.indicacao && pl.indicacao.entrou_com;
    const varios = ehU && PER_ORDEM.filter(k => pers[k]).length > 1, auto = formaCartao() === 'auto', off = trocando ? ' disabled' : '', dia = diaAuto(pg.proximo_vencimento);
    const seg = varios ? '<div class="cpg-seg" role="radiogroup" aria-label="Período do plano">' + PER_ORDEM.filter(k => pers[k]).map(k =>
      '<button type="button" role="radio" aria-checked="' + (k === per) + '" data-per="' + k + '"' + (k === per ? ' class="on"' : '') + (trocando ? ' disabled' : '') + '><i>★</i>' + esc(PER_CURTO[k]) + '</button>').join('') + '</div>' : '';
    abrirSheet('<h3>' + (auto ? 'Sua mensalidade' : 'Confirmar pagamento') + '</h3><p class="hint">' + (auto ? 'Escolha como você quer pagar.' : 'Confira o plano antes de pagar.') + (varios ? ' Se quiser, troque o período aqui.' : '') + '</p>' +
      '<div class="cpg' + (trocando ? ' carregando' : '') + '">' + seg +
        '<div class="cpg-nm">Plano ' + esc(nomePlano(contratado)) + (varios ? ' <span>' + esc(String((pers[per] || {}).nome || 'Mensal').toLowerCase()) + '</span>' : '') + '</div>' +
        '<div class="cpg-pr"><s>R$</s><b>' + esc(brl(valor).replace(/^R\$\s?/, '')) + '</b>' + (meses > 1 ? '<i>' + (meses === 12 ? 'por 1 ano' : 'por ' + meses + ' meses') + '</i>' : '<i>por mês</i>') + '</div>' +
        (meses > 1 ? '<div class="cpg-sub">' + meses + ' meses de ' + brl(mes) + (eco > 0 ? ' <del>' + brl(base) + '</del> · <em>economize ' + eco + '%</em>' : '') + '</div>' : '') +
        (Math.abs(valor - cheio) > 0.009 ? '<div class="cpg-sub">Valor cheio ' + brl(cheio) + (valor < cheio ? ' · com desconto' + (ind && ind.cupom ? ' do cupom ' + esc(ind.cupom) : '') : '') + '</div>' : '') +
        (pg.proximo_vencimento ? '<div class="cpg-sub">Vencimento: ' + esc(fmtDMA(pg.proximo_vencimento)) + '</div>' : '') +
        (varios && ind && ind.cupom && ind.desconto_agora > 0 && per === 'mensal' ? '<div class="cpg-av">O desconto do cupom ' + esc(ind.cupom) + ' vale só no mensal.</div>' : '') +
      '</div>' +
      (auto ? '<div class="acts"><button class="go" data-cartao' + off + '>Cartão automático</button>' +
          '<p class="hint au-dica">Cobra sozinho todo mês, ' + (dia <= hoje() ? 'a partir de hoje' : 'a partir de ' + esc(fmtDMA(dia))) + '. Você desliga quando quiser.</p>' +
          '<button class="btn" data-ir' + off + '>Pagar ' + esc(brl(valor)) + ' no Pix</button><p class="hint au-dica">Só esta mensalidade. A próxima você paga de novo por aqui.</p><button class="lnk" data-fechar>Voltar</button></div>'
        : '<div class="acts"><button class="go" data-ir' + off + '>Pagar ' + esc(brl(valor)) + ' no Pix</button><button class="btn" data-cartao' + off + '>Cartão de crédito, à vista</button><button class="lnk" data-fechar>Voltar</button></div>' +
          '<p class="hint" style="text-align:center;margin-top:8px">Tudo aqui mesmo. A baixa é automática e nada é cobrado sozinho depois.</p>'));
    const box = $('sheetIn');
    box.querySelector('[data-ir]').onclick = () => pagarMensalidade('pix');
    box.querySelector('[data-cartao]').onclick = () => pagarMensalidade(formaCartao());
    box.querySelectorAll('[data-per]').forEach(b => b.onclick = () => trocarPeriodo(b.dataset.per));
  }
  async function trocarPeriodo(per) {
    if (per === planoME().periodo) return;
    abrirConfirmarPagamento(true);
    try {
      await api('trocarPeriodo', { periodo: per });
      limparCache(); await buscarTudo();
      desenharAvisos(); desenharAjustes();
      abrirConfirmarPagamento();
    } catch (e) {
      if (e.tipo === 'ja_pago') return mensalidadePaga();
      abrirConfirmarPagamento(); if (e.tipo !== 'sessao') toast(e.message, 5000);
    }
  }
  async function conferirMensalidade(id) {
    MENS.voltou = '';
    carregando(true, 'Conferindo o pagamento...');
    try {
      const r = await api('conferirMensalidade', { id_pagamento: id });
      carregando(false);
      if (r.pagamento) { ME.pagamento = r.pagamento; P.pagamento = r.pagamento; }
      if (r.situacao === 'pago') {
        return mensalidadePaga(r.pagamento, r.troca);
      } else if (r.situacao === 'processando') {
        abrirSheet('<h3>Pagamento em análise</h3><p class="hint">O Mercado Pago ainda está confirmando. Assim que aprovar, a baixa é automática. Você não precisa fazer mais nada.</p><div class="acts"><button class="btn" data-de-novo>Conferir de novo</button><button class="lnk" data-fechar>Fechar</button></div>');
        $('sheetIn').querySelector('[data-de-novo]').onclick = () => conferirMensalidade(id);
      } else {
        abrirSheet('<h3>Pagamento não concluído</h3><p class="hint">Não encontramos o pagamento aprovado. Se você pagou agora, espere 1 minutinho e confira de novo.</p><div class="acts"><button class="go" data-pagar>Pagar agora</button><button class="btn" data-de-novo>Conferir de novo</button><button class="lnk" data-fechar>Fechar</button></div>');
        $('sheetIn').querySelector('[data-pagar]').onclick = () => r.troca ? abrirTrocaPlano(r.troca.plano, r.troca.periodo) : abrirConfirmarPagamento();
        $('sheetIn').querySelector('[data-de-novo]').onclick = () => conferirMensalidade(id);
      }
      desenharAvisos(); desenharAjustes();
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 6000); }
  }

  // ---------- 16.6b v3.5: mudar para um plano maior pagando só a diferença ----------
  //  O servidor faz a conta: o que ela já pagou, menos os dias usados (ciclo de 30 dias), vira desconto.
  const TP = { sim: null, periodo: 'mensal' };
  async function abrirTrocaPlano(plano, periodo) {
    pararPixMensal();
    MENS.troca = null;
    carregando(true, 'Calculando...');
    try { TP.sim = await api('simularTroca', { plano: plano }); }
    catch (e) {
      carregando(false);
      if (e.tipo === 'ja_tem') return planoTrocado({ plano: plano }, true);   // pagou em outro aparelho
      if (e.tipo !== 'sessao') toast(e.message, 6000);
      return;
    }
    carregando(false);
    TP.periodo = TP.sim.opcoes[periodo] ? periodo : 'mensal';
    desenharTrocaPlano();
  }
  function desenharTrocaPlano() {
    const s = TP.sim, o = s.opcoes[TP.periodo], ks = PER_ORDEM.filter(k => s.opcoes[k]), pers = planoME().periodos || {}, nome = nomePlano(s.plano);
    const seg = ks.length > 1 ? '<div class="cpg-seg" role="radiogroup" aria-label="Período do plano">' + ks.map(k =>
      '<button type="button" role="radio" aria-checked="' + (k === TP.periodo) + '" data-per="' + k + '"' + (k === TP.periodo ? ' class="on"' : '') + '><i>★</i>' + esc(PER_CURTO[k]) + '</button>').join('') + '</div>' : '';
    const dias = n => n + (n === 1 ? ' dia' : ' dias');
    // v4.0: com o cartão automático o dia da cobrança não muda; hoje ela paga só a diferença até lá
    const l = [o.automatico ? [nome + ' até a próxima cobrança (' + dias(o.faltam) + ')', brl(o.devido)] : ['Plano ' + nome + (o.meses > 1 ? ' (' + o.meses + ' meses)' : ''), brl(o.cheio)]];
    if (o.cupom > 0) l.push(['Desconto do seu cupom', '−\u00a0' + brl(o.cupom)]);
    if (o.credito > 0) l.push(['O que sobrou do ' + nomePlano(s.de) + (o.usados ? ' (usou ' + o.usados + ' de ' + o.dias + ' dias)' : ''), '−\u00a0' + brl(o.credito)]);
    if (!o.na_hora) l.push(['Você paga agora', brl(o.valor)]);
    abrirSheet('<h3>Mudar para o ' + esc(nome) + '</h3><p class="hint">' + (o.na_hora ? 'Você não paga nada agora.' : o.credito > 0 ? 'Você paga só a diferença. O que sobrou do seu plano atual vira desconto.' : 'Pague aqui mesmo e o plano muda na hora.') + '</p>' +
      '<div class="cpg">' + seg +
        '<div class="cpg-nm">Plano ' + esc(nome) + (ks.length > 1 ? ' <span>' + esc(String((pers[TP.periodo] || {}).nome || 'Mensal').toLowerCase()) + '</span>' : '') + '</div>' +
        '<div class="cpg-pr"><s>R$</s><b>' + esc(brl(o.na_hora ? 0 : o.valor).replace(/^R\$\s?/, '')) + '</b><i>agora</i></div>' +
        (o.meses > 1 ? '<div class="cpg-sub">' + o.meses + ' meses de ' + brl(o.valor_mes) + '</div>' : '') + '</div>' +
      '<div class="res tp" style="margin-top:12px">' + l.map(x => '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>').join('') +
        '<div><span>' + (o.na_hora ? 'Primeira cobrança' : 'Próxima cobrança') + '</span><b>' + esc(brl(o.proximo_valor)) + ' em ' + esc(fmtDMA(o.proximo)) + '</b></div></div>' +
      '<div class="acts">' + (o.na_hora ? '<button class="go" data-na-hora>Mudar para o ' + esc(nome) + '</button>'
        : '<button class="go" data-ir>Pagar ' + esc(brl(o.valor)) + ' no Pix</button><button class="btn" data-cartao>Cartão de crédito, à vista</button>') + '<button class="lnk" data-fechar>Voltar</button></div>' +
      '<p class="hint" style="text-align:center;margin-top:8px">' + (autoDona().ligada ? 'A próxima cobrança já sai no seu cartão com o valor novo.' + (o.na_hora ? '' : ' O plano muda sozinho quando este pagamento cai.')
        : o.na_hora ? (ks.length > 1 ? 'Dá para mudar o período antes da primeira cobrança.' : 'Você paga pelo painel quando chegar o dia.') : 'O plano muda sozinho quando o pagamento cai.') + '</p>');
    const el = $('sheetIn'), on = (q, fn) => { const b = el.querySelector(q); if (b) b.onclick = fn; };
    on('[data-ir]', () => pagarTroca('pix'));
    on('[data-cartao]', () => pagarTroca('cartao'));
    on('[data-na-hora]', () => pagarTroca(''));
    el.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { TP.periodo = b.dataset.per; desenharTrocaPlano(); });
  }
  async function pagarTroca(forma) {
    const plano = TP.sim.plano, periodo = TP.periodo;
    carregando(true, forma ? 'Preparando o pagamento...' : 'Mudando o seu plano...');
    try {
      const r = await api('trocarPlano', { plano: plano, periodo: periodo });
      carregando(false);
      if (r.trocado) return planoTrocado(r.troca, false);
      MENS.troca = { id: r.id_pagamento, valor: r.valor, plano: plano, periodo: periodo };
      pagarMensalidade(forma);
    } catch (e) {
      carregando(false);
      if (e.tipo === 'ja_pago') return mensalidadePaga();
      if (e.tipo !== 'sessao') toast(e.message, 6000);
    }
  }
  /** Plano novo valendo: solta os cadeados na hora e, no Ultimate, já leva para escolher o site. */
  async function planoTrocado(troca, pagou) {
    MENS.troca = null; TP.sim = null;
    limparCache(); try { await buscarTudo(); } catch (e) { if (e.tipo === 'sessao') return; }
    aplicarEstudio(); P.pagamento = ME.pagamento;
    desenharAjustes(); marcarAbas(); atualizarAbaPU(); desenharAvisos();
    if (!$('vApp').hidden) trocarAba(P.tab);
    const pg = ME.pagamento || {}, falta = temSite() && !temModelo();
    abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Agora você é ' + esc(nomePlano(troca.plano)) + '! 🎉</h3><p class="hint">' + (pagou ? 'Pagamento confirmado. ' : '') + 'Tudo do plano já está liberado' +
      (pg.proximo_vencimento ? '. ' + (pagou ? 'O próximo vencimento é ' : 'A primeira cobrança vence em ') + esc(fmtDMA(pg.proximo_vencimento)) + ', no valor de ' + esc(brl(pg.valor)) : '') + '.</p></div>' +
      '<div class="acts">' + (falta ? '<button class="go" data-site>Escolher o meu site</button><button class="lnk" data-fechar>Depois</button>' : '<button class="go" data-fechar>Continuar</button>') + '</div>');
    const b = $('sheetIn').querySelector('[data-site]'); if (b) b.onclick = () => desenharMeuSite();
  }

  // ---------- 16.6c v4.0: cobrança automática da mensalidade no cartão ----------
  //  A dona coloca o cartão uma vez e o Mercado Pago cobra todo mês no dia do vencimento.
  //  O número do cartão fica só no Mercado Pago. O servidor faz tudo na seção 21 do Codigo.gs.
  const autoDona = () => (ME && ME.cobranca_auto) || { disponivel: false, ligada: false };
  const BANDEIRAS = { visa: 'Visa', master: 'Mastercard', elo: 'Elo', amex: 'American Express', hipercard: 'Hipercard' };
  const nomeCartao = a => (BANDEIRAS[a.cartao] || 'Cartão') + (a.final ? ' final ' + a.final : '');
  /** O cartão é cobrado até o dia 28. Vencimento no dia 29, 30 ou 31 passa para o dia 1 (o servidor faz igual). */
  const diaAuto = d => !d || d <= hoje() ? hoje() : +d.slice(8, 10) > 28 ? proxMes(d).slice(0, 7) + '-01' : d;
  function guardarAuto(r) {
    if (r.auto) ME.cobranca_auto = r.auto;
    if (r.pagamento) { ME.pagamento = r.pagamento; P.pagamento = r.pagamento; }
  }
  async function atualizarAuto() {
    limparCache(); try { await buscarTudo(); } catch (e) { if (e.tipo === 'sessao') return; }
    P.pagamento = ME.pagamento; desenharAvisos(); desenharAjustes();
  }
  /** Ajustes > Sua conta, com a cobrança ligada. */
  function htmlAuto() {
    const a = autoDona();
    return '<div class="au' + (a.erro ? ' ruim' : '') + '"><b>' + (a.erro ? 'O cartão não passou' : 'Cobrança automática ligada') + '</b><span>' + esc(nomeCartao(a)) + '</span>' +
      '<span>' + (a.erro ? esc(a.erro) : a.proxima <= hoje() ? 'Cobrança de ' + brl(a.valor) + ' em andamento' : 'Próxima cobrança: ' + brl(a.valor) + ' em ' + fmtDMA(a.proxima)) + '</span>' +
      (a.erro ? '<button class="go" type="button" id="auResolver">Resolver agora</button>' : '') +
      '<div class="au-bts">' + (a.erro ? '' : '<button class="btn" type="button" id="auTrocar">Trocar cartão</button>') + '<button class="lnk" type="button" id="auDesligar">Desligar</button></div></div>';
  }
  function abrirMinhaAuto() {
    const a = autoDona();
    abrirSheet('<h3>Cobrança automática ligada</h3><p class="hint">Você não precisa pagar nada por aqui: ' + (a.proxima <= hoje() ? 'a cobrança de hoje já está em andamento.' : 'o cartão é cobrado sozinho.') + '</p>' +
      '<div class="res" style="margin-top:12px"><div><span>Cartão</span><b>' + esc(nomeCartao(a)) + '</b></div><div><span>Próxima cobrança</span><b>' + brl(a.valor) + ' em ' + fmtDMA(a.proxima) + '</b></div></div>' +
      '<div class="acts"><button class="go" data-fechar>Entendi</button><button class="btn" data-trocar>Trocar cartão</button><button class="lnk" data-desligar>Desligar</button></div>');
    const el = $('sheetIn');
    el.querySelector('[data-trocar]').onclick = () => abrirAuto();
    el.querySelector('[data-desligar]').onclick = () => perguntarDesligarAuto();
  }
  /** Coloca o cartão: liga a cobrança automática ou troca o cartão de quem já tem. */
  function abrirAuto(email) {
    const a = autoDona(), pg = ME.pagamento || {}, para = email || ME.estabelecimento.email || '', trocar = a.ligada;
    if (!ME.cartao_chave || !window.LumiCartao) return trocar ? toast('O cartão não abriu agora. Atualize a página e tente de novo.', 5000) : pagarMensalidade('cartao', email);
    if (!para) return pedirEmailPix('', 'auto');
    MENS.troca = null; pararPixMensal();
    const valor = Math.max(1, num(pg.valor)), dia = diaAuto(pg.proximo_vencimento), cheio = num(ME.estabelecimento.valor_mensal), botao = trocar ? 'Trocar o cartão' : 'Ligar cobrança automática';
    abrirSheet('<h3>' + (trocar ? 'Trocar o cartão' : 'Cobrança automática no cartão') + '</h3>' +
      '<div class="au-ok">' + (dia <= hoje() ? 'A cobrança de <b>' + brl(valor) + '</b> sai hoje.' : (trocar ? 'A próxima cobrança continua sendo de <b>' : '<b>Nada é cobrado hoje.</b> A primeira cobrança é de <b>') + brl(valor) + ' em ' + fmtDMA(dia) + '</b>.') +
        ' Depois, <b>' + brl(cheio) + ' por mês</b> neste cartão, até você desligar aqui no painel. Ao tocar em “' + botao + '”, você autoriza essa cobrança.</div>' +
      '<div id="pmCartao" style="margin-top:14px"></div>' +
      '<div class="acts">' + (trocar ? '' : '<button class="btn" data-pix>Prefiro pagar no Pix</button>') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const bPix = $('sheetIn').querySelector('[data-pix]');
    if (bPix) bPix.onclick = () => pagarMensalidade('pix', email);
    const t = document.documentElement.dataset.theme, escuro = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    CARTAO = window.LumiCartao.montar({
      el: $('pmCartao'), chave: ME.cartao_chave, valor: valor, email: para, escuro: escuro, automatico: true, botao: botao,
      enviar: async cartao => {
        try { return await api('autoLigar', { aceite: true, email: email || '', cartao: cartao }); }
        catch (e) {
          if (e.tipo === 'precisa_email') setTimeout(() => pedirEmailPix(e.message, 'auto'), 0);
          if (e.tipo === 'ja_pago') setTimeout(() => mensalidadePaga(), 0);   // o Pix que estava aberto acabou de cair
          throw e;
        }
      },
      conferir: () => api('autoConferir'),
      ocupado: sim => { if (bPix) bPix.hidden = sim; },
      aoPagar: r => { CARTAO = null; autoLigou(r, trocar); },
      semCartao: msg => {
        CARTAO = null;
        if (!$('pmCartao')) return;
        $('pmCartao').innerHTML = '<p class="hint">' + esc(msg) + (trocar ? '' : ' Você também pode pagar esta mensalidade no Pix.') + '</p><button type="button" class="go" data-de-novo>Tentar de novo</button>';
        $('pmCartao').querySelector('[data-de-novo]').onclick = () => abrirAuto(email);
      }
    });
  }
  async function autoLigou(r, trocou) {
    guardarAuto(r);
    await atualizarAuto();
    const a = autoDona(), agora = a.proxima <= hoje();
    abrirSheet('<div class="fim"><div class="ok">✓</div><h3>' + (trocou ? 'Cartão trocado!' : 'Cobrança automática ligada!') + '</h3><p class="hint">' +
      (agora ? 'A cobrança de ' + brl(a.valor) + ' sai ainda hoje e a baixa aparece aqui sozinha.' : 'A próxima cobrança é de ' + brl(a.valor) + ' em ' + fmtDMA(a.proxima) + '.') +
      ' Você não precisa mais lembrar de pagar.</p></div><div class="acts"><button class="go" data-fechar>Continuar</button></div>');
  }
  /** O cartão foi recusado: outro cartão ou Pix. */
  function abrirProblemaAuto() {
    const a = autoDona(), pg = ME.pagamento || {};
    abrirSheet('<h3>O cartão não passou</h3><p class="hint">' + esc(nomeCartao(a)) + ' · ' + brl(a.valor) + '. ' + esc(a.erro) + '</p>' +
      '<div class="acts"><button class="go" data-trocar>Colocar outro cartão</button><button class="btn" data-pix>Pagar ' + brl(pg.valor) + ' no Pix</button>' +
      '<p class="hint au-dica">Ao escolher o Pix, a cobrança automática é desligada para você não pagar duas vezes. Dá para ligar de novo depois.</p><button class="lnk" data-fechar>Voltar</button></div>');
    const el = $('sheetIn');
    el.querySelector('[data-trocar]').onclick = () => abrirAuto();
    el.querySelector('[data-pix]').onclick = async () => { if (await desligarAuto()) { if (podePagarOnline()) pagarMensalidade('pix'); else fecharSheet(); } };
  }
  function perguntarDesligarAuto() {
    const a = autoDona();
    abrirSheet('<h3>Desligar a cobrança automática?</h3><p class="hint">Nada mais é cobrado no ' + esc(nomeCartao(a)) + '. Sua conta continua normal e a mensalidade de ' + fmtDMA(a.proxima) + ' passa a ser paga por você, no Pix, aqui no painel.</p>' +
      '<div class="acts"><button class="go" data-sim>Desligar</button><button class="lnk" data-fechar>Voltar</button></div>');
    $('sheetIn').querySelector('[data-sim]').onclick = async () => { if (await desligarAuto()) { fecharSheet(); toast('Cobrança automática desligada. Nada mais será cobrado no cartão.', 5000); } };
  }
  async function desligarAuto() {
    carregando(true, 'Desligando no Mercado Pago...');
    try { guardarAuto(await api('autoDesligar')); await atualizarAuto(); carregando(false); return true; }
    catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 6000); return false; }
  }
  /** Chegou o dia: pergunta ao Mercado Pago se a cobrança já entrou (uma vez por abertura do painel). */
  let AUTO_VISTO = 0;
  async function conferirAuto() {
    if (!autoDona().conferir || Date.now() - AUTO_VISTO < 6e5) return;
    AUTO_VISTO = Date.now();
    try {
      const antes = autoDona().erro, r = await api('autoConferir');
      guardarAuto(r); desenharAvisos(); desenharAjustes();
      if (r.pago) { toast('Mensalidade paga no cartão. Obrigada! 💛', 5000); atualizarAuto(); }
      else if (r.auto && r.auto.erro && r.auto.erro !== antes) toast('A cobrança no seu cartão não passou. Veja em Ajustes > Sua conta.', 6000);
    } catch (e) { /* a rotina diária do servidor confere também */ }
  }

  // ---------- 16.7 Aba Marketing ----------
  /** N-ésimo domingo de um mês (Dia das Mães = 2º domingo de maio). */
  const enesimoDomingo = (ano, mes, n) => { const d = new Date(ano, mes - 1, 1); const pri = 1 + (7 - d.getDay()) % 7; return ano + '-' + pad(mes) + '-' + pad(pri + 7 * (n - 1)); };
  const ultimaSexta = (ano, mes) => { const d = new Date(ano, mes, 0); const dia = d.getDate() - (d.getDay() + 2) % 7; return ano + '-' + pad(mes) + '-' + pad(dia); };
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return ano + '-' + pad(mes) + '-' + pad(dia);
  }
  function datasDoAno(ano) {
    const p = pascoa(ano), carnaval = somaDias(p, -47);
    return [
      [ano + '-01-02', 'Volta das férias', 'Agenda de janeiro: quem viajou volta precisando de manutenção. Poste os horários livres da semana.', 10],
      [carnaval, 'Carnaval', 'Cílios e sobrancelhas prontos para a folia. Abra horários extras na semana antes e faça um combo.', 10],
      [ano + '-03-08', 'Dia da Mulher', 'Homenagem com um mimo ou desconto para quem vier com uma amiga. Ótimo para conquistar clientes novas.', 15],
      [ano + '-03-15', 'Dia do Consumidor', 'Uma semana de desconto em um serviço de entrada (design, henna) para trazer gente nova.', 10],
      [p, 'Páscoa', 'Sorteio entre quem agendar na semana da Páscoa ou um chocolate de mimo no atendimento.', 0],
      [enesimoDomingo(ano, 5, 2), 'Dia das Mães', 'Vale-presente para filhas darem às mães e combo mãe e filha. Comece a divulgar 3 semanas antes.', 15],
      [ano + '-06-12', 'Dia dos Namorados', 'Olhar marcante para o encontro: lash lifting ou volume com agenda especial na semana.', 10],
      [ano + '-07-20', 'Dia do Amigo', 'Traga uma amiga e as duas ganham desconto. Indicação é o que mais lota a agenda.', 15],
      [enesimoDomingo(ano, 8, 2), 'Dia dos Pais', 'Design de sobrancelha masculino e vale-presente para os filhos darem aos pais.', 10],
      [ano + '-09-15', 'Dia do Cliente', 'Agradeça quem já é cliente: um mimo, um cupom para a próxima visita ou um sorteio.', 10],
      [ano + '-10-12', 'Dia das Crianças', 'Combo mãe e filha (design infantil) e um cantinho especial no studio.', 10],
      [ultimaSexta(ano, 11), 'Black Friday', 'Pacote de 3 manutenções com desconto ou vale-presente para o Natal. Só por poucos dias.', 20],
      [ano + '-12-25', 'Natal e fim de ano', 'Agenda de dezembro lota rápido: libere os horários cedo e venda vale-presente de Natal.', 0]
    ].map(x => ({ data: x[0], nome: x[1], ideia: NX.de(NICHO()).datas[x[1]] || x[2], pct: x[3] }));
  }
  function proximasDatas() {
    const h = hoje(), ano = +h.slice(0, 4);
    return datasDoAno(ano).concat(datasDoAno(ano + 1)).filter(d => d.data >= somaDias(h, -3)).slice(0, 13);
  }
  const ESTRATEGIAS = () => [
    ['Lote os buracos da semana', ['Toda segunda, poste a arte "Horários da semana".', 'Quando alguém cancelar, poste a arte de horário vago na hora: quem está esperando agenda rápido.', 'Mande a lista de horários livres para a sua lista de transmissão no WhatsApp.', 'Deixe o link de agendamento na bio do Instagram e no status.']],
    ['Faça as clientes voltarem', ['Use o "Chamar de volta" toda semana: quem passou do tempo de voltar recebe uma mensagem carinhosa.', 'Ajuste os dias de retorno de cada serviço (ex.: ' + IDEIA().retorno + ').', 'Ao finalizar, já sugira a data da próxima visita.', 'Lembrete com botões: a cliente confirma, remarca ou cancela sozinha e você não perde o horário.']],
    ['Indicação premiada', ['Ofereça um desconto para quem indicar uma amiga e para a amiga também.', 'Peça a indicação logo depois do atendimento, com a cliente feliz com o resultado.', 'Poste o antes e depois (com autorização) e marque a cliente.']],
    ['Antes e depois que vende', ['Foto com a mesma luz, do mesmo ângulo, antes e depois.', 'Use a moldura do Lumi: fica com a cara do seu site.', 'Na legenda, conte o serviço, o tempo de atendimento e quanto tempo dura.', 'Poste no story e guarde nos destaques "Resultados".']],
    ['Reajuste sem perder clientes', ['Use o Plano de aumento: veja quanto ganha a mais e quantas clientes pode perder sem perder dinheiro.', 'Avise com pelo menos 15 dias e explique o motivo com carinho.', 'Quem agendar antes da data paga o valor atual: isso enche a agenda antes do aumento.', 'Reajuste um serviço por vez, começando pelo mais procurado.']],
    ['Rotina de stories da semana', ['Segunda: horários livres da semana.', 'Terça e quinta: antes e depois.', 'Quarta: bastidores (o studio, os produtos, os cuidados).', 'Sexta: depoimento ou avaliação de cliente.', 'Sábado: horário vago ou promoção da data.']]
  ];

  function desenharMarketing() {
    if (abaTrancada('marketing', 'tMarketing', 'tvMarketing')) return;
    $('mkCorpo').innerHTML = '<div id="mkOfertas"></div>' +   // v4 agendamento: combos e promoções
      '<div id="mkMinhas"></div>' +   // v4 mídias
      '<div class="sec" style="margin-top:4px"><h3>Artes prontas no tema do seu site</h3></div><div id="mkMidias"></div>' +
      '<div class="sec"><h3>Datas e campanhas</h3><span class="hint" style="margin:0">próximos 12 meses</span></div><div class="panel datas" id="mkDatas"></div>' +
      '<div class="sec"><h3>Estratégias para lotar a agenda</h3><button class="lnk" id="mkPdf">' + icone('baixar') + 'Baixar PDF</button></div><div class="mk-guias" id="mkGuias"></div>' +
      '<div class="sec"><h3>Bio do Instagram</h3></div><div class="panel" id="mkBio"></div>';
    LumiOfertas.desenhar($('mkOfertas'));
    LumiMidias.desenhar($('mkMinhas'));   // v4 mídias
    mdDesenharMenu();
    // Datas
    $('mkDatas').innerHTML = proximasDatas().map((d, i) => '<details' + (i ? '' : ' open') + '><summary><span class="dt">' + esc(d.data.slice(8, 10) + '/' + d.data.slice(5, 7)) + '</span><b>' + esc(d.nome) + '</b><em>' + esc(diasAte(d.data)) + '</em></summary>' +
      '<p>' + esc(d.ideia) + '</p>' + (d.pct ? '<button class="btn" data-promo="' + i + '">Criar arte da promoção</button>' : '') + '</details>').join('');
    const datas = proximasDatas();
    $('mkDatas').querySelectorAll('[data-promo]').forEach(b => { b.onclick = () => { const d = datas[+b.dataset.promo]; abrirArte('promo', { titulo: d.nome, pct: d.pct, ate: d.data }); }; travarItem(b, 'marketing_artes'); });
    // Guias
    $('mkGuias').innerHTML = ESTRATEGIAS().map(g => '<details class="panel"><summary><b>' + esc(g[0]) + '</b></summary><ol>' + g[1].map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></details>').join('');
    $('mkPdf').onclick = imprimirEstrategias;
    desenharBio();
    // Veio do aviso "Horário vago"
    if (MK.vago) { const v = MK.vago; MK.vago = null; abrirVagoDoAviso(v); }
  }
  function diasAte(d) {
    const n = Math.round((Date.parse(d + 'T12:00:00') - Date.parse(hoje() + 'T12:00:00')) / 864e5);
    return n < 0 ? 'passou' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias';
  }
  function imprimirEstrategias() {
    let area = $('areaImpressao');
    if (!area) {
      area = document.createElement('div'); area.id = 'areaImpressao'; document.body.appendChild(area);
      const css = document.createElement('style');
      css.textContent = '#areaImpressao{display:none}@media print{body>*:not(#areaImpressao){display:none!important}#areaImpressao{display:block;color:#000;background:#fff;font:12px/1.4 Inter,Arial,sans-serif}' +
        '#areaImpressao h1{font-size:20px;margin:0 0 4px}#areaImpressao h2{font-size:14px;margin:18px 0 6px}#areaImpressao table{width:100%;border-collapse:collapse}' +
        '#areaImpressao th,#areaImpressao td{border-bottom:1px solid #ccc;padding:5px 6px;text-align:left}#areaImpressao td.v,#areaImpressao th.v{text-align:right;white-space:nowrap}#areaImpressao tfoot td{font-weight:700;border-top:2px solid #000}}';
      document.head.appendChild(css);
    }
    area.innerHTML = '<h1>Estratégias para lotar a agenda · ' + esc(ME.estabelecimento.nome_studio) + '</h1>' +
      ESTRATEGIAS().map(g => '<h2>' + esc(g[0]) + '</h2><ol>' + g[1].map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>').join('') +
      '<h2>Datas e campanhas dos próximos meses</h2><table><thead><tr><th>Data</th><th>Campanha</th><th>Ideia</th></tr></thead><tbody>' +
      proximasDatas().map(d => '<tr><td>' + esc(fmtDMA(d.data)) + '</td><td>' + esc(d.nome) + '</td><td>' + esc(d.ideia) + '</td></tr>').join('') + '</tbody></table>' +
      '<p style="margin-top:16px;color:#555">Gerado pelo Lumi Agenda em ' + esc(fmtDMA(hoje())) + '.</p>';
    setTimeout(() => window.print(), 50);
  }
  function opcoesBio() {
    const e = ME.estabelecimento, c = ME.config || {};
    const cats = [...new Set((ME.servicos || []).filter(s => sim(s.ativo)).map(s => String(s.categoria || '').trim()).filter(Boolean))].slice(0, 3);
    const servs = cats.length ? cats.join(' · ') : (ME.servicos || []).slice(0, 3).map(s => s.nome).join(' · ');
    const cidade = e.cidade ? '📍 ' + e.cidade : '';
    const link = '👇 Agende online';
    return [
      [e.nome_pessoa ? '✨ ' + primeiroNome(e.nome_pessoa) + ' · ' + servs : '✨ ' + servs, '💛 Atendimento com hora marcada', cidade, link],
      ['Realçando a sua beleza natural ✨', servs, cidade ? cidade + ' · com hora marcada' : 'Atendimento com hora marcada', '📲 Agende pelo link 👇'],
      [servs.split(' · ')[0] ? servs.split(' · ')[0] + ' que dura e encanta 💫' : 'Resultados que encantam 💫', (c.frase_destaque ? String(c.frase_destaque).slice(0, 60) : 'Resultados reais no destaque'), cidade, '🗓️ Horários livres no link 👇']
    ].map(l => l.filter(Boolean).join('\n'));
  }
  function desenharBio() {
    const ops = opcoesBio();
    $('mkBio').innerHTML = '<p class="hint" style="margin:0 0 10px">Escolha uma, copie e cole na sua bio. No campo "link", coloque o seu link de agendamento.</p>' +
      ops.map((t, i) => '<div class="bio-op"><pre>' + esc(t) + '</pre><button class="btn" data-bio="' + i + '">Copiar</button></div>').join('') +
      '<div class="bio-op"><pre>' + esc(ME.link_agendamento) + '</pre><button class="btn" data-bio="link">Copiar link</button></div>';
    $('mkBio').querySelectorAll('[data-bio]').forEach(b => b.onclick = () => copiarTexto(b.dataset.bio === 'link' ? ME.link_agendamento : ops[+b.dataset.bio], b.dataset.bio === 'link' ? 'Link copiado ✓' : 'Bio copiada ✓'));
  }

  // "Horários livres" (um dia só) continua com a arte de sempre. As outras 30 ficam na seção 16.9.
  async function abrirArte(tipo, dados) {
    if (!pode('marketing_artes')) return mostrarTrava('marketing_artes');
    if (tipo !== 'livres') return abrirMidia(tipo, dados);
    MK.dados = Object.assign({}, dados || {});
    abrirSheet('<h3>Horários livres</h3><div class="empty" style="margin-top:12px">Preparando a arte...</div>');
    try {
      await carregarFontesArte();
      const lv = MK.dados.livres = await buscarLivres(true);
      if (!lv.length) { abrirSheet('<h3>Horários livres</h3><p class="hint">Sua agenda não tem horários livres nos próximos dias. 🎉</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
      if (!lv.some(x => x.data === MK.dados.dia)) MK.dados.dia = lv[0].data;
    } catch (e) { abrirSheet('<h3>Horários livres</h3><p class="err">' + esc(e.message || 'Sem conexão.') + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    desenharArte();
  }
  function desenharArte() {
    const d = MK.dados;
    MK.canvas = pintarArte('livres', d, MK.formato);
    const chip = (attr, v, txt, on) => '<button type="button" class="opt' + (on ? ' on' : '') + '" ' + attr + '="' + esc(v) + '">' + txt + '</button>';
    abrirSheet('<h3>Horários livres</h3><p class="hint">No estilo do seu ' + (temModelo() ? 'site (' + esc(NOMES_MODELOS[ME.estabelecimento.modelo]) + ')' : 'link') + '. Escolha o formato e compartilhe.</p>' +
      '<div class="chips" style="margin:10px 0">' + chip('data-fmt', 'story', 'Story', MK.formato === 'story') + chip('data-fmt', 'feed', 'Feed', MK.formato === 'feed') + '</div>' +
      '<div class="chips" style="margin:0 0 10px">' + d.livres.slice(0, 10).map(x => chip('data-dia', x.data, nomeDiaCurto(x.data), d.dia === x.data)).join('') + '</div>' +
      '<div class="story-prev"><img alt="Prévia da arte" style="aspect-ratio:' + (MK.formato === 'story' ? '9/16' : '4/5') + '" src="' + MK.canvas.toDataURL('image/jpeg', .85) + '"></div>' +
      '<div class="acts"><button class="go" data-share>Compartilhar</button><button class="btn" data-baixar>Baixar imagem</button><button class="lnk" data-fechar>Fechar</button></div>');
    sheetBotoes('[data-fmt]', b => { MK.formato = b.dataset.fmt; desenharArte(); });
    sheetBotoes('[data-dia]', b => { d.dia = b.dataset.dia; desenharArte(); });
    ligarCompartilhar(MK.canvas, 'livres-' + MK.formato + '.jpg');
  }
  /** Tocou no aviso "Horário vago": abre a arte já com o dia e a hora que vagou. */
  async function abrirVagoDoAviso(v) {
    if (!pode('marketing_artes')) return;
    let hora = '', dia = /^\d{4}-\d{2}-\d{2}$/.test(v.dia) ? v.dia : hoje();
    let servico = '';
    try { const ag = (await semanaDe(segundaDe(dia))).find(a => a.id_agendamento === v.id); if (ag) { hora = ag.hora; dia = ag.data; servico = ag.servico_nome; } } catch (e) { /* abre sem a hora */ }
    abrirArte('vago', { dia: dia, hora: hora, servico: servico, fixo: !!hora });
  }
  /** Antes e depois com fotos do celular (sem precisar do atendimento). */
  function abrirAntesDepoisAvulso() {
    if (!pode('moldura')) return mostrarTrava('moldura');
    const sv = (ME.servicos || []).filter(s => sim(s.ativo));
    abrirSheet('<h3>Antes e depois</h3><p class="hint">Escolha as duas fotos. Dica: no atendimento, as fotos de antes e depois já ficam salvas na ficha da cliente e a arte sai com um toque.</p>' +
      '<div class="f" style="margin-top:12px"><label>Serviço<select class="inp" id="adSv">' + sv.map(s => '<option>' + esc(s.nome) + '</option>').join('') + '<option value="">(sem nome do serviço)</option></select></label>' +
      '<label class="btn" style="position:relative;overflow:hidden">📷 Foto de ANTES<input type="file" accept="image/*" id="adA" style="position:absolute;inset:0;opacity:0"></label>' +
      '<label class="btn" style="position:relative;overflow:hidden">📷 Foto de DEPOIS<input type="file" accept="image/*" id="adD" style="position:absolute;inset:0;opacity:0"></label></div>' +
      '<p class="err" id="adErro"></p><div class="acts"><button class="go" data-ok>Montar arte</button><button class="lnk" data-fechar>Fechar</button></div>');
    const fotos = {};
    ['adA', 'adD'].forEach(id => $(id).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { fotos[id] = await reduzirFoto(f, 1400); e.target.parentNode.firstChild.textContent = (id === 'adA' ? '✓ Antes escolhida ' : '✓ Depois escolhida '); } catch (er) { $('adErro').textContent = 'Não consegui abrir essa foto.'; }
    });
    $('sheetIn').querySelector('[data-ok]').onclick = async () => {
      if (!fotos.adA || !fotos.adD) { $('adErro').textContent = 'Escolha as duas fotos.'; return; }
      const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
      carregando(true, 'Montando a arte...');
      try {
        AD.imgs = await Promise.all([carregar(fotos.adA), carregar(fotos.adD)]);
        AD.a = { servico_nome: $('adSv').value };
        await carregarFontesArte();
        carregando(false); desenharAD();
      } catch (er) { carregando(false); $('adErro').textContent = 'Não consegui montar a arte.'; }
    };
  }

  // ---------- 16.8 Artes no tema do site ----------
  // Cada modelo de site tem as suas letras e cores. O Básico (sem modelo) usa as letras do Lumi.
  const FONTES_MODELOS = 'family=DM+Serif+Display:ital@0;1&family=Nunito+Sans:wght@400;600;700&family=Bodoni+Moda:ital,wght@0,500;0,700;1,500&family=Pinyon+Script&family=Jost:wght@400;500;600' +
    '&family=Unbounded:wght@500;700;800&family=Caveat+Brush&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Allura&family=Montserrat:wght@400;500;600' +
    '&family=Fraunces:ital,wght@0,500;0,700;1,500&family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;600;700';
  /** A cor escolhida é o azul-petróleo? As artes ganham moldura, folhas e borboleta (../modelos/tema-azul.js). */
  const corAzul = () => !!window.LumiAzul && ME.estabelecimento.cor === 'petroleo' && LumiAzul.ehAzul([coresStory().base]);
  function temaArte() {
    const e = ME.estabelecimento, m = temModelo() ? e.modelo : '', c = corDoSite();
    if (corAzul()) { // letras do modelo dela, com a cursiva e as cores do tema
      const f = { delicado: ['400 X "DM Serif Display"', '"Nunito Sans"'], luxo: ['500 X "Bodoni Moda"', 'Jost'], moderno: ['800 X Unbounded', 'Inter'], requinte: ['500 X "Cormorant Garamond"', 'Montserrat'], aurora: ['500 X Fraunces', 'Inter'], editorial: ['400 X "Instrument Serif"', 'Manrope'] }[m] || ['800 X Outfit', 'Inter'];
      return { tit: f[0], scr: '400 X Allura', txt: '400 X ' + f[1], forte: '600 X ' + f[1], caps: '600 X ' + f[1], fundo: '#07858f', fundo2: '#067682', tinta: '#ffffff', destaque: '#f3d49b', suave: 'rgba(255,255,255,.88)', claro: false, canto: 34, modelo: '', azul: true };
    }
    const base = { tit: '800 X Outfit', scr: 'italic 500 X "Playfair Display"', txt: '500 X Inter', forte: '700 X Outfit', caps: '600 X Inter', fundo: '', tinta: '#fff', destaque: '#fff', suave: 'rgba(255,255,255,.75)', claro: false, canto: 34, modelo: m };
    if (m === 'delicado') return Object.assign(base, { tit: '400 X "DM Serif Display"', scr: 'italic 400 X "DM Serif Display"', txt: '400 X "Nunito Sans"', forte: '700 X "Nunito Sans"', caps: '700 X "Nunito Sans"', fundo: '#fbf5f3', fundo2: '#f6e9e6', tinta: '#3b2a2e', destaque: c[2] || '#c46b7d', suave: 'rgba(59,42,46,.62)', claro: true, canto: 40 });
    if (m === 'luxo') return Object.assign(base, { tit: '500 X "Bodoni Moda"', scr: '400 X "Pinyon Script"', txt: '400 X Jost', forte: '600 X Jost', caps: '500 X Jost', fundo: c[2] || '#0e0c0a', fundo2: escurecer(c[2] || '#0e0c0a', .6), tinta: '#f5efe6', destaque: c[3] || '#c9a45c', suave: 'rgba(245,239,230,.7)', claro: false, canto: 6 });
    if (m === 'moderno') return Object.assign(base, { tit: '800 X Unbounded', scr: '400 X "Caveat Brush"', txt: '500 X Inter', forte: '700 X Unbounded', caps: '700 X Inter', fundo: c[2] || '#00a0a8', fundo2: escurecer(c[2] || '#00a0a8', .78), tinta: '#ffffff', destaque: c[3] || '#ffd21f', suave: 'rgba(255,255,255,.82)', claro: false, canto: 28 });
    if (m === 'requinte') return Object.assign(base, { tit: '500 X "Cormorant Garamond"', scr: '400 X Allura', txt: '400 X Montserrat', forte: '600 X Montserrat', caps: '500 X Montserrat', fundo: c[2] || '#f7ebe1', fundo2: escurecer(c[2] || '#f7ebe1', .95), tinta: '#3a2b20', destaque: c[3] || '#a8733d', suave: 'rgba(58,43,32,.62)', claro: true, canto: 10 });
    if (m === 'aurora') return Object.assign(base, { tit: '500 X Fraunces', scr: 'italic 500 X Fraunces', txt: '400 X Inter', forte: '600 X Inter', caps: '600 X Inter', fundo: '#fff8fb', fundo2: '#fbeef5', tinta: '#2a1830', destaque: c[2] || '#d6246e', destaque2: c[3] || '#9b3fd6', suave: 'rgba(42,24,48,.6)', claro: true, canto: 36 });
    if (m === 'editorial') return Object.assign(base, { tit: '400 X "Instrument Serif"', scr: 'italic 400 X "Instrument Serif"', txt: '400 X Manrope', forte: '700 X Manrope', caps: '700 X Manrope', fundo: c[2] || '#f5f1ea', fundo2: escurecer(c[2] || '#f5f1ea', .96), tinta: '#141414', destaque: c[3] || '#b3261e', suave: 'rgba(20,20,20,.6)', claro: true, canto: 0 });
    const cs = coresStory(), claro = luz(cs.base) > .45;
    return Object.assign(base, { fundo: cs.base, fundo2: claro ? escurecer(cs.base, .9) : escurecer(cs.base, .62), tinta: claro ? '#231f1c' : '#ffffff', destaque: claro ? escurecer(cs.base, .55) : cs.destaque, suave: claro ? 'rgba(35,31,28,.62)' : 'rgba(255,255,255,.75)', claro: claro });
  }
  async function carregarFontesArte() {
    if (!document.getElementById('fontesModelos')) {
      const l = document.createElement('link'); l.id = 'fontesModelos'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?' + FONTES_MODELOS + '&display=swap';
      document.head.appendChild(l);
      await new Promise(ok => { l.onload = ok; l.onerror = ok; setTimeout(ok, 2500); });
    }
    const T = temaArte(), f = x => x.replace('X', '60px');
    try { await Promise.all([f(T.tit), f(T.scr), f(T.txt), f(T.forte), f(T.caps), '800 60px Outfit', '500 30px Inter'].map(x => document.fonts.load(x))); } catch (e) { /* usa a letra padrão */ }
  }
  /** Ferramentas de desenho comuns às artes. */
  function telaArte(W, H) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), T = temaArte();
    const F = (k, px) => T[k].replace('X', px + 'px');
    const txt = (t, x, y, font, color, align) => { g.font = font; g.fillStyle = color; g.textAlign = align || 'center'; g.fillText(t, x, y); };
    const caber = (t, font, max) => { g.font = font; let s = String(t); while (g.measureText(s).width > max && s.length > 4) s = s.slice(0, -2); return s === String(t) ? s : s + '…'; };
    const ajustar = (t, k, px, max) => { let p = px; g.font = F(k, p); while (g.measureText(t).width > max && p > 20) { p -= 4; g.font = F(k, p); } return F(k, p); };
    const caixa = (x, y, w, h, r, fundo, borda, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fundo) { g.fillStyle = fundo; g.fill(); } if (borda) { g.strokeStyle = borda; g.lineWidth = lw || 3; g.stroke(); } };
    // Fundo de cada modelo
    const fundo = g.createLinearGradient(0, 0, W, H);
    fundo.addColorStop(0, T.fundo); fundo.addColorStop(1, T.fundo2 || T.fundo);
    g.fillStyle = fundo; g.fillRect(0, 0, W, H);
    if (T.azul) { LumiAzul.fundo(g, W, H, 1); LumiAzul.quadro(g, W, H, '#ffffff'); LumiAzul.borboleta(g, W / 2, H > 1500 ? 92 : 66, H > 1500 ? 112 : 66, '#ffffff'); }
    else if (T.modelo === 'luxo') { g.strokeStyle = T.destaque; g.lineWidth = 2; g.strokeRect(46, 46, W - 92, H - 92); g.globalAlpha = .5; g.strokeRect(60, 60, W - 120, H - 120); g.globalAlpha = 1; }
    else if (T.modelo === 'requinte') { g.strokeStyle = T.destaque; g.lineWidth = 2.5; caixa(44, 44, W - 88, H - 88, 26, null, T.destaque, 2.5); }
    else if (T.modelo === 'editorial') { g.fillStyle = T.tinta; g.fillRect(60, 120, W - 120, 3); g.fillRect(60, H - 150, W - 120, 3); }
    else if (T.modelo === 'aurora') {
      [[W * .85, H * .12, 420, T.destaque], [W * .1, H * .88, 380, T.destaque2]].forEach(b => { const rg = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]); rg.addColorStop(0, b[3] + '55'); rg.addColorStop(1, b[3] + '00'); g.fillStyle = rg; g.fillRect(0, 0, W, H); });
    } else if (T.modelo === 'moderno') { g.globalAlpha = .9; g.fillStyle = T.destaque; g.beginPath(); g.arc(W - 40, 120, 170, 0, 7); g.fill(); g.globalAlpha = 1; }
    else if (T.modelo === 'delicado') { g.globalAlpha = .12; g.fillStyle = T.destaque; g.beginPath(); g.arc(W - 60, 160, 280, 0, 7); g.fill(); g.beginPath(); g.arc(70, H - 160, 230, 0, 7); g.fill(); g.globalAlpha = 1; }
    else { g.globalAlpha = .08; g.fillStyle = T.tinta; g.beginPath(); g.arc(W - 80, 260, 300, 0, 7); g.fill(); g.beginPath(); g.arc(60, H - 200, 240, 0, 7); g.fill(); g.globalAlpha = 1; }
    return { cv, g, T, F, txt, caber, ajustar, caixa };
  }
  function rodapeArte(A, W, H, story) {
    const { T, F, txt, caber, caixa } = A;
    const insta = String((ME.config || {}).instagram || '').replace(/^.*instagram\.com\//, '').replace(/[/?].*$/, '').replace(/^@/, '');
    const link = String(ME.link_agendamento || '').replace(/^https?:\/\//, '');
    const y = story ? H - 300 : H - 200;
    const corBt = T.azul ? '#056672' : T.modelo === 'moderno' ? T.destaque : T.claro ? T.destaque : T.modelo === 'luxo' ? T.destaque : T.tinta;
    const corTx = luz(corBt) > .5 ? '#1d1b22' : '#ffffff';
    caixa(150, y, W - 300, story ? 112 : 96, T.modelo === 'editorial' ? 0 : T.modelo === 'luxo' ? 4 : 56, corBt, T.azul ? '#ffffff' : null, 3.5);
    txt('Agende pelo link na bio', W / 2, y + (story ? 72 : 62), F('forte', story ? 44 : 38), corTx);
    txt(caber(insta ? '@' + insta : link, F('txt', 30), 880), W / 2, y + (story ? 180 : 150), F('txt', 30), T.suave);
  }
  /** Chips de horário. Devolve a altura usada. */
  function chipsArte(A, lista, x0, y, larg, max, w, h, px) {
    const { T, F, txt, caixa } = A, gap = 16, porLinha = Math.max(1, Math.floor((larg + gap) / (w + gap)));
    const mostrar = lista.length > max ? lista.slice(0, max - 1) : lista;
    const r = T.modelo === 'editorial' ? 0 : T.modelo === 'luxo' || T.modelo === 'requinte' ? 6 : h / 2;
    mostrar.forEach((t, i) => { const cx = x0 + (i % porLinha) * (w + gap), cy = y + Math.floor(i / porLinha) * (h + gap); caixa(cx, cy, w, h, r, null, T.claro ? T.destaque : T.modelo === 'moderno' ? 'rgba(255,255,255,.75)' : T.destaque, 3); txt(hmS(t), cx + w / 2, cy + h * .67, F('forte', px), T.tinta); });
    if (lista.length > max) { const i = mostrar.length, cx = x0 + (i % porLinha) * (w + gap), cy = y + Math.floor(i / porLinha) * (h + gap); txt('+' + (lista.length - mostrar.length), cx + w / 2, cy + h * .67, F('forte', px), T.suave); }
    return Math.ceil(Math.min(lista.length, max) / porLinha) * (h + gap);
  }
  function pintarArte(tipo, d, formato) {
    const story = formato !== 'feed', W = 1080, H = story ? 1920 : 1350;
    const A = telaArte(W, H), { T, F, txt, caber, ajustar, caixa } = A;
    const nome = ME.estabelecimento.nome_studio;
    const k = story ? 1 : .78;   // no feed tudo fica um pouco menor
    let y = story ? 190 : 150;
    txt(caber(T.modelo === 'luxo' || T.modelo === 'editorial' ? nome.toUpperCase() : nome, F('caps', 36), 860), W / 2, y, F('caps', 36), T.claro ? T.tinta : T.tinta);
    y += story ? 170 : 120;
    const titulo = (l1, l2) => {
      txt(l1, W / 2, y, ajustar(l1, 'tit', Math.round(112 * k), T.azul ? 760 : 900), T.tinta); y += Math.round(118 * k);
      if (l2) { txt(l2, W / 2, y, ajustar(l2, 'scr', Math.round((T.azul || T.modelo === 'luxo' || T.modelo === 'requinte' ? 120 : 96) * k), 900), T.modelo === 'aurora' ? T.destaque : T.claro ? T.destaque : T.destaque); y += Math.round(70 * k); }
    };
    {
      const dd = d.livres.find(x => x.data === d.dia) || d.livres[0];
      titulo('Horários livres', dd.data === hoje() ? 'hoje' : dd.data === somaDias(hoje(), 1) ? 'amanhã' : NOMES_DIAS[diaDaSemana(dd.data)] + ' ' + dd.data.slice(8, 10) + '/' + dd.data.slice(5, 7));
      y += 50;
      const w2 = 270, h2 = 100, porLinha = 3, x0 = (W - (porLinha * w2 + 2 * 26)) / 2;
      chipsArte(A, dd.livres, x0, y, W - 2 * x0, story ? 15 : 9, w2, h2, 50);
    }
    rodapeArte(A, W, H, story);
    return A.cv;
  }

  /** "Hoje", "Amanhã" ou o dia da semana. */
  function quandoArte(dia) {
    if (dia === hoje()) return 'Hoje';
    if (dia === somaDias(hoje(), 1)) return 'Amanhã';
    const n = NOMES_DIAS[diaDaSemana(dia)]; return n.charAt(0).toUpperCase() + n.slice(1);
  }

  // ---------- 16.9 v3.4: portfólio de mídias ----------
  // artes.js e artes-midias.js só desenham. Aqui ficam o menu, os dados verdadeiros do studio,
  // a tela em que a dona escreve e as fotos. Nome do studio, @, link, modelo e cor nunca viram
  // campo: vêm do cadastro. O que é travado em cada mídia está em LumiArtes.campos.
  const MD = { grupo: 'agenda', mini: {}, fotos: {}, fila: 0, id: '', ed: {}, sis: {}, travar: [], pag: 0, formato: 'story', fts: [], novas: [], canvas: null, timer: 0, dados: null };
  /** Textos que ela costuma usar de novo: ficam guardados neste aparelho. */
  const MD_GUARDA = ['cuidados', 'preparo', 'regras', 'tipos', 'mito', 'carrossel', 'manutencao', 'sobre', 'frase', 'vale', 'amiga', 'endereco', 'placa', 'mosaico', 'enquete'];
  const MD_ORIGEM = {
    mes: 'Os dias com vaga vêm da sua agenda.', semana: 'Os dias e horários vêm da sua agenda.', cardapio: 'Serviços, tempos e preços vêm de Ajustes > Serviços.',
    servico: 'Tempo e preço vêm de Ajustes > Serviços.', depoimento: 'O texto é o que a cliente escreveu. Só aparecem as que autorizaram publicar.', sobre: 'O seu nome vem do cadastro.',
    endereco: 'Endereço e funcionamento vêm do seu cadastro.', como: 'O exemplo usa um serviço seu.', cartao: 'O prazo para remarcar vem dos seus Ajustes.', capas: 'São 8 capas com as cores do seu site.',
    combo: 'Serviços e preços vêm do combo que você criou.', oferta: 'O desconto e os serviços vêm da promoção que você criou.', ausencia: 'Os dias vêm das suas Folgas e bloqueios.'   // v4 mídias
  };
  const mdChave = id => 'lumi_arte_' + ME.estabelecimento.id_estabelecimento + '_' + (NICHO() === 'cilios' ? '' : NICHO() + '_') + id;
  const mdMidia = id => LumiArtes.lista.find(m => m.id === id);
  function mdEstilo() {
    if (temModelo()) return { modelo: ME.estabelecimento.modelo, paleta: corDoSite().slice(2).filter(Boolean) };
    return { modelo: 'basico', paleta: [coresStory().base] };
  }
  /** O link sem o https:// (só o QR Code da plaquinha usa o endereço inteiro). */
  const mdStudio = id => ({ nome: ME.estabelecimento.nome_studio, nicho: NICHO(), arroba: String((ME.config || {}).instagram || '').replace(/^.*instagram\.com\//, '').replace(/[/?].*$/, '').replace(/^@/, ''), link: id === 'placa' ? ME.link_agendamento : String(ME.link_agendamento || '').replace(/^https?:\/\//, '') });
  /** Serviços ativos. Na depilação, dois com o mesmo nome ganham o público: "Axilas (masculino)". */
  const mdServicos = () => { const l = (ME.servicos || []).filter(s => sim(s.ativo)), igual = s => l.filter(x => norm(x.nome) === norm(s.nome)).length > 1;
    return l.map(s => NICHO() === 'depilacao' && publicoDe(s) !== 'ambos' && igual(s) ? Object.assign({}, s, { nome: s.nome + ' (' + publicoDe(s) + ')' }) : s); };
  const mdCfg = () => { const c = ME.config || {}; return { cancela: sim(c.cancelamento_ligado), prazo: num(c.prazo_cancelar_horas) || 24, sinal: sim(c.sinal_ligado) && pode('sinal_pix') }; };
  /** "Terça a sábado, das 9h às 19h" (ou só os dias, quando cada um tem um horário). */
  function mdFuncionamento() {
    const hs = (ME.horarios || []).filter(h => sim(h.ativo)), dias = ORDEM_DIAS.filter(d => hs.some(h => num(h.dia_semana) === d));
    if (!dias.length) return '';
    const pos = dias.map(d => ORDEM_DIAS.indexOf(d)), seguidos = pos.every((p, i) => !i || p === pos[i - 1] + 1);
    const nomes = dias.map(d => NOMES_DIAS[d]);
    let t = dias.length > 2 && seguidos ? nomes[0] + ' a ' + nomes[nomes.length - 1] : nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0];
    const h = x => { const m = paraMin(x); return Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : ''); };
    if (hs.every(x => x.inicio === hs[0].inicio && x.fim === hs[0].fim)) t += ', das ' + h(hs[0].inicio) + ' às ' + h(hs[0].fim);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const mdDetalhe = s => { const m = num(s.duracao_min); return [m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : '') : m ? m + ' min' : '', num(s.preco) ? brl(s.preco) : ''].filter(Boolean).join(' · '); };
  const mdMeses = livres => [...new Set(livres.map(x => x.data.slice(0, 7)))];
  const mdDiasDoMes = (livres, mes) => livres.filter(x => x.data.slice(0, 7) === mes).map(x => +x.data.slice(8)).join(',');
  const mdSemana = livres => livres.filter(x => x.data <= somaDias(hoje(), 7)).slice(0, 6).map(x => x.data + ' ' + x.livres.map(hmS).join(' ')).join('\n');

  /** Dados verdadeiros que já estão no aparelho (os da agenda e das avaliações chegam em mdBuscar). */
  function mdSistema(id) {
    const e = ME.estabelecimento, c = ME.config || {}, sv = mdServicos(), s = sv[0] || {};
    if (id === 'cardapio') return { itens: sv.filter(x => num(x.preco) > 0).map(x => x.nome + '; ' + num(x.duracao_min) + '; ' + num(x.preco)).join('\n') };
    if (id === 'servico') return s.nome ? { nome: s.nome, min: num(s.duracao_min) || '', preco: num(s.preco) || '' } : {};
    if (id === 'promo') { const d = proximasDatas().find(x => x.pct) || { nome: 'Promoção', pct: 10, data: somaDias(hoje(), 7) }; return { titulo: d.nome, pct: d.pct, ate: d.data, servico: 'em todos os serviços' }; }
    if (id === 'vale') return { valor: s.nome || '' };
    if (id === 'amiga') return { pct: 10 };
    if (id === 'foto') return { servico: s.nome || '' };
    if (id === 'sobre') return { nome: e.nome_pessoa || '', texto: String(c.sobre || '').slice(0, 260) };
    if (id === 'como') return { servico: s.nome || '', detalhe: mdDetalhe(s) };
    if (id === 'endereco') return { rua: e.endereco || '', bairro: e.cidade || '', horario: mdFuncionamento() };
    if (id === 'ausencia') return LumiMidias.dadosAusencia();   // v4 mídias
    if (id === 'reajuste') { const p = sv.find(x => x.preco_novo_em && x.preco_novo_em > hoje()); return { data: p ? p.preco_novo_em : '' }; }
    return {};
  }
  /** Completa com o que precisa vir do servidor: horários livres, aniversariantes e avaliações. */
  async function mdBuscar(id, dados) {
    const s = MD.sis;
    if (id === 'mes' || id === 'semana' || (id === 'vago' && !dados.fixo)) {
      await buscarLivres(true);
      const lv = MD.livres = id === 'mes' ? calcularLivres(MK.disp, 100) : MK.livres;   // no mês, conta toda a agenda aberta
      if (!lv.length) throw new Error('Sua agenda não tem horários livres nos próximos dias. 🎉');
      if (id === 'semana') { s.dias = mdSemana(lv); if (!s.dias) throw new Error('Os próximos 7 dias já estão cheios. 🎉'); }
      if (id === 'mes') { const ms = mdMeses(lv), prox = ms[1] && +hoje().slice(8) > 20 ? ms[1] : ms[0]; s.mes = prox; s.dias = mdDiasDoMes(lv, prox); }
      if (id === 'vago') { const d0 = lv.find(x => x.data === dados.dia) || lv[0]; MD.dia = d0.data; s.quando = mdQuando(d0.data); s.hora = hmS(d0.livres[0]); }
    }
    if (id === 'aniv' && !s.nome) {
      const mes = await mesDe(hoje()), perto = c => Math.abs(num(c.dia) - +hoje().slice(8));
      MD.anivs = (mes.aniversariantes || []).slice().sort((a, b) => perto(a) - perto(b)).slice(0, 8);
      if (MD.anivs[0]) { s.nome = primeiroNome(MD.anivs[0].nome); MD.whats = MD.anivs[0].whatsapp; }
    }
    if (id === 'depoimento') {
      const r = await api('avaliacoes');
      MD.avals = r.avaliacoes.filter(v => v.autoriza_publicar && v.media >= 4 && String(v.comentario || '').trim()).slice(0, 12);
      if (!MD.avals.length) throw new Error('Ainda não há avaliação com comentário e com autorização da cliente para publicar. Ao finalizar um atendimento, mande o link de avaliação.');
      mdAval(0);
    }
  }
  const mdAval = i => { const v = MD.avals[i]; MD.aval = i; Object.assign(MD.sis, { texto: String(v.comentario).trim(), nome: NICHO() === 'depilacao' ? 'Cliente' : primeiroNome(v.cliente_nome), servico: v.servico_nome, nota: Math.round(num(v.media)) }); };
  const mdQuando = d => d === hoje() ? 'Hoje' : d === somaDias(hoje(), 1) ? 'Amanhã' : quandoArte(d) + ', ' + fmtDM(d);

  /** Fotos que ela já tem no sistema: a dela, os trabalhos do site e as dos serviços. */
  function mdAcervo() {
    const c = ME.config || {}, l = (ME.galeria || []).map(g => g.url).concat(c.foto_profissional || [], (ME.servicos || []).map(s => s.foto_url));
    return MD.novas.concat([...new Set(l.filter(Boolean))]);
  }
  /** Carrega a foto de um jeito que o navegador deixa salvar a arte depois. Se o Google recusar, busca pelo servidor. */
  function mdFoto(src) {
    if (MD.fotos[src]) return MD.fotos[src];
    const abrir = (u, fora) => new Promise((ok, erro) => { const i = new Image(); if (fora) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => erro(new Error('foto')); i.src = u; });
    const drive = String(src).match(/\/d\/([\w-]+)/);
    const p = /^data:/.test(src) ? abrir(src) : abrir(src, true).catch(e => { if (!drive) throw e; return api('verFoto', { id_arquivo: drive[1] }).then(r => abrir(r.foto)); });
    MD.fotos[src] = p.catch(() => { delete MD.fotos[src]; return null; });
    return MD.fotos[src];
  }
  function mdFotosPadrao(m) {
    if (!m.foto) return [];
    const perfil = (ME.config || {}).foto_profissional;
    if (m.perfil) return perfil ? [perfil] : [];
    return (ME.galeria || []).map(g => g.url).filter(Boolean).slice(0, m.foto);
  }

  // Menu da aba Marketing: um assunto por vez, com a miniatura de cada arte já no estilo do site
  function mdDesenharMenu() {
    const box = $('mkMidias'); if (!box) return;
    LumiArtes.usarNicho(NICHO());
    const extra = { agenda: [['livres', 'Horários livres', 'Os horários de um dia só.']], trabalho: [['ad', 'Antes e depois', 'Logo depois do atendimento, com a foto autorizada.']] };
    const ms = LumiArtes.lista.filter(m => m.grupo === MD.grupo && !m.oculta), ex = extra[MD.grupo] || [];
    const cartao = (id, nome, dica, r, img) => '<button type="button" class="mk-card mk-arte" data-mk="' + id + '" data-r="' + r + '"><i class="mini">' + (img || '') + '</i><div><b>' + esc(nome) + '</b><span>' + esc(dica) + '</span></div></button>';
    box.innerHTML = '<div class="mk-grupos" role="group" aria-label="Assunto das artes">' + LumiArtes.grupos.map(g => '<button type="button" class="opt' + (g[0] === MD.grupo ? ' on' : '') + '" data-gr="' + g[0] + '">' + esc(g[1]) + '</button>').join('') + '</div>' +
      '<div class="mk-grid">' + ex.filter(x => x[0] === 'ad').map(x => cartao(x[0], x[1], x[2], 'moldura', '<em>antes</em><em>depois</em>')).join('') +
      ms.map(m => cartao(m.id, m.nome, m.dica, 'marketing_artes')).join('') + ex.filter(x => x[0] !== 'ad').map(x => cartao(x[0], x[1], x[2], 'marketing_artes')).join('') + '</div>';
    box.querySelectorAll('[data-gr]').forEach(b => b.onclick = () => { MD.grupo = b.dataset.gr; const x = box.querySelector('.mk-grupos').scrollLeft; mdDesenharMenu(); $('mkMidias').querySelector('.mk-grupos').scrollLeft = x; });
    box.querySelectorAll('[data-mk]').forEach(b => { travarItem(b, b.dataset.r); b.onclick = () => b.dataset.mk === 'ad' ? abrirAntesDepoisAvulso() : abrirArte(b.dataset.mk); });
    mdMiniaturas();
  }
  /** Desenha as miniaturas uma de cada vez, para a tela não travar em celular simples. */
  async function mdMiniaturas() {
    const vez = ++MD.fila, st = mdEstilo(), base = [NICHO(), st.modelo].concat(st.paleta).join('|');
    try { await LumiArtes.fontes(st.modelo, st.paleta); } catch (e) { /* usa a letra padrão */ }
    for (const b of [...$('mkMidias').querySelectorAll('.mk-arte')]) {
      if (vez !== MD.fila || !b.isConnected) return;
      const id = b.dataset.mk, k = id + '|' + base; if (id === 'ad') continue;
      if (!MD.mini[k]) {
        await new Promise(ok => setTimeout(ok, 16));
        try {
          let cv;
          if (id === 'livres') { await carregarFontesArte(); cv = pintarArte('livres', { dia: hoje(), livres: [{ data: hoje(), livres: [540, 630, 780, 840, 930, 1020] }] }, 'story'); }
          else {
            const m = mdMidia(id), fts = (await Promise.all(mdFotosPadrao(m).map(mdFoto))).filter(Boolean);
            const dados = mdSistema(id); if (id === 'depoimento' || id === 'aniv') delete dados.nome;
            cv = LumiArtes.pintar(id, { modelo: st.modelo, paleta: st.paleta, formato: m.so || 'story', studio: mdStudio(id), dados: dados, fotos: fts });
          }
          const p = document.createElement('canvas'); p.width = 300; p.height = Math.round(300 * cv.height / cv.width);
          p.getContext('2d').drawImage(cv, 0, 0, p.width, p.height); MD.mini[k] = p.toDataURL('image/jpeg', .82);
          cv.width = p.width = 0;   // devolve a memória (o iPhone tem limite)
        } catch (e) { console.warn('Miniatura ' + id, e); continue; }
      }
      if (vez !== MD.fila) return;
      b.querySelector('.mini').innerHTML = '<img alt="" src="' + MD.mini[k] + '">';
    }
  }

  /** Abre uma mídia. dados: { titulo, pct, ate } da promoção ou { dia, hora, servico, fixo } do horário que vagou. */
  async function abrirMidia(id, dados) {
    dados = dados || {};
    LumiArtes.usarNicho(NICHO());
    const m = mdMidia(id); if (!m) return;
    Object.assign(MD, { id: id, ed: {}, sis: mdSistema(id), travar: [], pag: 0, fts: [], livres: null, anivs: null, avals: null, whats: '', dia: '', formato: MK.formato });
    if (id === 'promo' && dados.titulo) Object.assign(MD.sis, { titulo: dados.titulo, pct: dados.pct || 10, ate: dados.ate });
    if (id === 'vago') { MD.sis.servico = dados.servico || ''; if (dados.fixo) { MD.travar = ['quando', 'hora', 'servico']; Object.assign(MD.sis, { quando: mdQuando(dados.dia), hora: dados.hora }); } }
    // v4 mídias: combo, promoção e ausência já chegam com os dados prontos
    MD.oferta = dados.oferta || null; if (dados.sis) { Object.assign(MD.sis, dados.sis); MD.ed = Object.assign({}, dados.ed); }
    if (MD_GUARDA.indexOf(id) >= 0) { try { MD.ed = JSON.parse(localStorage.getItem(mdChave(id)) || '{}') || {}; } catch (e) { MD.ed = {}; } }
    abrirSheet('<h3>' + esc(m.nome) + '</h3><div class="empty" style="margin-top:12px">Preparando a arte...</div>');
    try { await Promise.all([LumiArtes.fontes(mdEstilo().modelo, mdEstilo().paleta).catch(() => {}), mdBuscar(id, dados)]); }
    catch (e) { if (MD.id === id && e.tipo !== 'sessao') abrirSheet('<h3>' + esc(m.nome) + '</h3><p class="hint">' + esc(e.message || 'Sem conexão.') + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    if (MD.id !== id) return;
    MD.fts = dados.fts || mdFotosPadrao(m);
    mdTela();
  }
  const mdMontar = () => LumiArtes.montar(MD.id, { sistema: MD.sis, edicao: MD.ed, cfg: mdCfg(), travarMais: MD.travar });

  function mdTela() {
    const id = MD.id, m = mdMidia(id), r = mdMontar(), d = r.dados, campos = LumiArtes.campos(id, MD.travar).filter(c => !c.travado);
    const chip = (attr, v, txt, on) => '<button type="button" class="opt' + (on ? ' on' : '') + '" ' + attr + '="' + esc(v) + '">' + txt + '</button>';
    const lista = (cid, rot, ops, val) => '<label>' + rot + '<select class="inp" data-md="' + cid + '">' + (ops.some(o => o[0] === val) || val == null ? '' : '<option value="' + esc(val) + '" selected>' + esc(val) + '</option>') + ops.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
    const nomesSv = mdServicos().map(s => [s.nome, s.nome]);
    const campo = c => {
      const v = d[c.id] == null ? '' : d[c.id];
      if (id === 'vago' && c.id === 'quando') return '';
      if (id === 'vago' && c.id === 'hora') { const dd = (MD.livres || []).find(x => x.data === MD.dia); return lista('hora', 'Horário', (dd ? dd.livres : []).map(t => [hmS(t), hmS(t)]), v); }
      if (id === 'mes' && c.id === 'mes') return lista('mes', 'Mês', mdMeses(MD.livres).map(x => [x, new Date(+x.slice(0, 4), +x.slice(5) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })]), v);
      if (c.id === 'servico') return lista('servico', esc(c.rotulo), (id === 'promo' ? [['em todos os serviços', 'Todos os serviços']] : id === 'vago' ? [['', 'Sem dizer o serviço']] : []).concat(nomesSv.map(x => id === 'promo' ? ['em ' + x[0], x[1]] : x)), v);
      if (id === 'mito' && c.id === 'tipo') return lista('tipo', esc(c.rotulo), [['Mito', 'Mito'], ['Verdade', 'Verdade']], v);
      if (c.tipo === 'lista') return lista(c.id, esc(c.rotulo), c.opcoes, v);
      if (c.tipo === 'area') return '<label>' + esc(c.rotulo) + '<textarea class="inp" data-md="' + c.id + '" maxlength="600" rows="' + Math.min(7, Math.max(2, String(v).split('\n').length)) + '">' + esc(v) + '</textarea></label>';
      return '<label>' + esc(c.rotulo) + '<input class="inp" data-md="' + c.id + '" type="' + (c.tipo === 'number' || c.tipo === 'date' ? c.tipo : 'text') + '"' + (c.id === 'pct' ? ' min="1" max="90" inputmode="numeric"' : ' maxlength="90"') + ' value="' + esc(v) + '"></label>';
    };
    let topo = '';
    if (id === 'vago' && MD.livres) topo += '<div class="chips">' + MD.livres.slice(0, 10).map(x => chip('data-dia', x.data, nomeDiaCurto(x.data), x.data === MD.dia)).join('') + '</div>';
    if (id === 'vago' && !MD.livres) topo += '<p class="hint" style="margin:0">Horário que vagou: <b>' + esc(d.quando + ' às ' + d.hora) + '</b>' + (d.servico ? ' · ' + esc(d.servico) : '') + '</p>';
    if (id === 'aniv' && MD.anivs && MD.anivs.length) topo += '<div class="chips">' + MD.anivs.map((c, i) => chip('data-an', i, esc(primeiroNome(c.nome)) + ' · ' + pad(c.dia), primeiroNome(c.nome) === d.nome)).join('') + '</div>';
    if (id === 'depoimento') topo += lista('_aval', 'Qual avaliação?', MD.avals.map((v, i) => [String(i), primeiroNome(v.cliente_nome) + ' · ' + String(v.comentario).slice(0, 44)]), String(MD.aval));
    if (id === 'servico') topo += lista('_serv', 'Qual serviço?', nomesSv, MD.sis.nome);
    if (id === 'como') topo += lista('_como', 'Serviço do exemplo', nomesSv, MD.sis.servico);
    const fotos = !m.foto ? '' : '<p class="mini-h">' + (m.foto > 1 ? 'Fotos (até ' + m.foto + ', na ordem em que você tocar)' : 'Foto') + '</p><div class="md-fts">' +
      '<label class="md-nova">+ Foto<input type="file" accept="image/*"' + (m.foto > 1 ? ' multiple' : '') + '></label>' +
      mdAcervo().slice(0, 24).map(u => { const n = MD.fts.indexOf(u); return '<button type="button" data-ft="' + esc(u) + '" aria-pressed="' + (n >= 0) + '"' + (n >= 0 ? ' class="on"' : '') + '><img alt="Foto do studio" loading="lazy" src="' + esc(u) + '" onerror="lumiTrocarFoto(this)">' + (n >= 0 ? '<i>' + (m.foto > 1 ? n + 1 : '✓') + '</i>' : '') + '</button>'; }).join('') + '</div>';
    const fixo = m.so || m.tam;
    abrirSheet('<h3>' + esc(m.nome) + '</h3><p class="hint">' + esc(m.dica) + '</p>' +
      (fixo ? '' : '<div class="chips" style="margin:10px 0">' + chip('data-fmt', 'story', 'Story', MD.formato === 'story') + chip('data-fmt', 'feed', 'Feed', MD.formato === 'feed') + '</div>') +
      '<div class="story-prev md-prev" id="mdPrev"></div><div class="md-pags" id="mdPags" hidden></div>' +
      '<div class="acts"><button class="go" data-share>Compartilhar</button><button class="btn" data-baixar>Baixar imagem</button></div>' +
      (topo || campos.length ? '<div class="f" style="margin-top:18px">' + topo + campos.map(campo).join('') + '</div>' : '') +
      (MD.oferta ? '<p class="obs" style="margin:14px 0 0">Esta arte também aparece na janela do seu site. O que você mudar aqui muda lá.</p>' : '') +   // v4 mídias
      '<p class="hint md-origem">' + (MD_ORIGEM[id] ? MD_ORIGEM[id] + ' ' : '') + 'O nome do studio, o @ e as cores vêm do seu cadastro.</p>' + fotos +
      '<div class="acts">' + (id === 'aniv' ? '<a class="btn wa" id="mdWhats" target="_blank" rel="noopener" hidden>Mandar parabéns no WhatsApp</a>' : '') +
      '<button class="lnk" id="mdVoltar" type="button" hidden>Voltar ao texto original</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn'), refazer = () => { const y = el.scrollTop; mdTela(); $('sheetIn').scrollTop = y; };
    sheetBotoes('[data-fmt]', b => { MD.formato = MK.formato = b.dataset.fmt; refazer(); });
    sheetBotoes('[data-dia]', b => { const dd = MD.livres.find(x => x.data === b.dataset.dia); MD.dia = dd.data; delete MD.ed.hora; Object.assign(MD.sis, { quando: mdQuando(dd.data), hora: hmS(dd.livres[0]) }); refazer(); });
    sheetBotoes('[data-an]', b => { const c = MD.anivs[+b.dataset.an]; delete MD.ed.nome; MD.sis.nome = primeiroNome(c.nome); MD.whats = c.whatsapp; refazer(); });
    sheetBotoes('[data-ft]', b => { const u = b.dataset.ft, i = MD.fts.indexOf(u); if (i >= 0) MD.fts.splice(i, 1); else { MD.fts.push(u); if (MD.fts.length > m.foto) MD.fts.shift(); } refazer(); });
    const nova = el.querySelector('.md-nova input');
    if (nova) nova.onchange = async () => {
      const fs = [...nova.files].slice(0, m.foto);
      try { for (const f of fs) { const u = await reduzirFoto(f, 1400); MD.novas.unshift(u); MD.fts.push(u); if (MD.fts.length > m.foto) MD.fts.shift(); } MD.novas = MD.novas.slice(0, 8); refazer(); }
      catch (e) { toast('Não consegui abrir essa foto. Tente outra.'); }
    };
    el.querySelectorAll('[data-md]').forEach(x => {
      const k = x.dataset.md;
      x.oninput = () => {
        if (k === '_aval') mdAval(+x.value);
        else if (k === '_serv' || k === '_como') { const s = mdServicos().find(y => y.nome === x.value); Object.assign(MD.sis, k === '_serv' ? { nome: s.nome, min: num(s.duracao_min) || '', preco: num(s.preco) || '' } : { servico: s.nome, detalhe: mdDetalhe(s) }); }
        else if (id === 'data' && k === 'desenho') { MD.ed = { desenho: x.value }; return refazer(); }
        else if (id === 'ausencia' && k === 'desenho') { delete MD.ed.titulo; delete MD.ed.texto; MD.ed.desenho = x.value; return refazer(); }   // v4 mídias: muda o texto e mantém os dias
        else {
          MD.ed[k] = k === 'pct' && x.value !== '' ? Math.max(1, Math.min(90, num(x.value))) : x.value;
          if (id === 'mes') MD.sis.dias = mdDiasDoMes(MD.livres, x.value);
          if (id === 'aniv' && k === 'nome') MD.whats = '';
          if (MD_GUARDA.indexOf(id) >= 0) { try { localStorage.setItem(mdChave(id), JSON.stringify(MD.ed)); } catch (e) { /* navegador sem armazenamento */ } }
        }
        clearTimeout(MD.timer); MD.timer = setTimeout(mdPrevia, 260);
      };
    });
    if ($('mdVoltar')) $('mdVoltar').onclick = () => { MD.ed = {}; try { localStorage.removeItem(mdChave(id)); } catch (e) { /* tudo bem */ } refazer(); };
    el.querySelector('[data-baixar]').onclick = () => mdEntregar(false);
    el.querySelector('[data-share]').onclick = () => mdEntregar(true);
    mdPrevia();
  }
  const mdOpcoes = async (r, pagina) => { const st = mdEstilo(); return { modelo: st.modelo, paleta: st.paleta, formato: MD.formato, pagina: pagina, studio: mdStudio(MD.id), dados: r.dados, completo: true, fotos: (await Promise.all(MD.fts.map(mdFoto))).filter(Boolean) }; };
  /** Redesenha só a prévia (os campos ficam como estão, para o teclado não fechar). */
  async function mdPrevia() {
    const id = MD.id, r = mdMontar(), box = $('mdPrev'); if (!box) return;
    const vez = MD.vezPrev = (MD.vezPrev || 0) + 1, el = $('sheetIn'), n = r.faltam.length ? 1 : LumiArtes.paginas(id, r.dados), m = mdMidia(id);
    MD.pag = Math.min(MD.pag, n - 1);
    el.querySelector('[data-share]').disabled = el.querySelector('[data-baixar]').disabled = !!r.faltam.length;
    $('mdVoltar').hidden = !Object.keys(MD.ed).length || MD.travar.length > 0;
    if (r.faltam.length) { box.innerHTML = '<p class="md-falta">Para criar a arte, falta: <b>' + esc(r.faltam.join(', ')) + '</b>.' + (MD_ORIGEM[id] ? '<br>' + esc(MD_ORIGEM[id]) : '') + '</p>'; $('mdPags').hidden = true; return; }
    let cv;
    try { cv = LumiArtes.pintar(id, await mdOpcoes(r, MD.pag)); } catch (e) { console.error(e); box.innerHTML = '<p class="md-falta">Não consegui montar esta arte. Tente outro texto ou outra foto.</p>'; return; }
    if (vez !== MD.vezPrev || MD.id !== id || !box.isConnected) return;
    const src = cv.toDataURL('image/jpeg', .85), img = box.querySelector('img');
    if (img) { img.style.aspectRatio = cv.width + '/' + cv.height; img.src = src; }
    else box.innerHTML = '<img alt="Prévia da arte" class="' + (cv.width > cv.height ? 'larga' : '') + '" style="aspect-ratio:' + cv.width + '/' + cv.height + '" src="' + src + '">';
    cv.width = 0;
    const pg = $('mdPags'); pg.hidden = n < 2;
    if (n > 1) {
      pg.innerHTML = '<button type="button" class="btn" data-pg="-1" aria-label="Imagem anterior"' + (MD.pag ? '' : ' disabled') + '>‹</button><span>' + (MD.pag + 1) + ' de ' + n + (m.nomes ? ' · ' + esc(m.nomes[MD.pag]) : '') + '</span><button type="button" class="btn" data-pg="1" aria-label="Próxima imagem"' + (MD.pag < n - 1 ? '' : ' disabled') + '>›</button>';
      pg.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { MD.pag += +b.dataset.pg; mdPrevia(); });
      el.querySelector('[data-baixar]').textContent = 'Baixar as ' + n + ' imagens';
    }
    const w = $('mdWhats');
    if (MD.oferta) LumiMidias.guardarArte(MD);   // v4 mídias
    if (w) { w.hidden = !MD.whats; if (MD.whats) w.href = wa(MD.whats, 'Feliz aniversário, ' + r.dados.nome + '! 🎂💛 Que seu novo ano seja lindo. Um beijo do ' + ME.estabelecimento.nome_studio + '!'); }
  }
  /** Compartilha (celular) ou baixa. Mídia com várias imagens vai inteira, na ordem. */
  async function mdEntregar(compartilhar) {
    const id = MD.id, r = mdMontar(); if (r.faltam.length) return;
    const n = LumiArtes.paginas(id, r.dados), fs = [];
    if (n > 1) carregando(true, 'Gerando as imagens...');
    try {
      for (let i = 0; i < n; i++) {
        const cv = LumiArtes.pintar(id, await mdOpcoes(r, i));
        const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .93)); cv.width = 0;
        if (!b) throw new Error('imagem');
        fs.push(new File([b], 'lumi-' + id + (n > 1 ? '-' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' }));
      }
    } catch (e) { carregando(false); return toast('Não consegui gerar a imagem. Tente com outra foto.', 5000); }
    carregando(false);
    if (compartilhar && await compartilharFotos(fs, ME.estabelecimento.nome_studio)) return;
    if (await salvarImagens(fs) === 'baixou') toast(n > 1 ? n + ' imagens baixadas ✓' : 'Imagem baixada ✓');   // v4 mídias
  }

  // Só no computador de testes (localhost): deixa gerar as artes direto, para conferir os modelos
  if (location.hostname === 'localhost') window.__lumiArte = async (t, d, f, op) => { if (t !== 'livres') { const st = Object.assign(mdEstilo(), op); await LumiArtes.fontes(st.modelo, st.paleta); return LumiArtes.pintar(t, { modelo: st.modelo, paleta: st.paleta, formato: f, studio: mdStudio(t), dados: d, pagina: st.pagina || 0, fotos: (await Promise.all((st.fotos || []).map(mdFoto))).filter(Boolean) }).toDataURL('image/jpeg', .9); } await carregarFontesArte(); return pintarArte(t, d, f).toDataURL('image/jpeg', .9); };
  function g0(A, x, y, r) { const g = A.g; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = A.T.destaque; g.fill(); }

  /** Moldura do antes e depois no estilo do site (planos pagos): "Antes & Depois" e "Resultados reais". */
  function pintarMoldura() {
    const story = AD.formato === 'story', W = 1080, H = story ? 1920 : 1350;
    const A = telaArte(W, H), { g, T, F, txt, caber, ajustar, caixa } = A;
    const a = AD.a || {}, [ia, idp] = AD.imgs, [rotA, rotD] = a.rot || ['ANTES', 'DEPOIS'];
    const nome = ME.estabelecimento.nome_studio;
    let y = story ? 150 : 100;
    txt(caber(T.modelo === 'luxo' || T.modelo === 'editorial' ? nome.toUpperCase() : nome, F('caps', 32), 860), W / 2, T.azul ? y + (story ? 34 : 24) : y, F('caps', 32), T.suave);
    y += story ? T.azul ? 150 : 140 : T.azul ? 106 : 100;
    txt('Antes & Depois', W / 2, y, ajustar('Antes & Depois', 'tit', story ? 112 : 88, T.azul ? 720 : 920), T.tinta);
    y += story ? 96 : 72;
    txt('Resultados reais', W / 2, y, ajustar('Resultados reais', 'scr', story ? (T.azul || T.modelo === 'luxo' || T.modelo === 'requinte' ? 100 : 76) : T.azul ? 78 : 64, 900), T.destaque);
    const topo = y + (story ? 60 : 40), rod = story ? 400 : 170, m = 56, gap = 26;
    const alto = H - topo - rod;
    const raio = Math.max(0, T.canto);
    const cobrir = (img, dx, dy, w, h) => { const r = Math.max(w / img.width, h / img.height); const sw = w / r, sh = h / r; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, w, h); };
    const cartao = (img, dx, dy, w, h, rot) => {
      // sombra suave + borda na cor do destaque
      g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 30; g.shadowOffsetY = 10; caixa(dx, dy, w, h, raio, T.claro ? '#ffffff' : 'rgba(255,255,255,.06)'); g.restore();
      g.save(); g.beginPath(); g.roundRect(dx + 10, dy + 10, w - 20, h - 20, Math.max(0, raio - 8)); g.clip(); cobrir(img, dx + 10, dy + 10, w - 20, h - 20); g.restore();
      caixa(dx, dy, w, h, raio, null, T.destaque, 3);
      g.font = F('caps', 28); const lw = g.measureText(rot).width + 56;
      const corEt = T.destaque, corTx = luz(corEt) > .5 ? '#1d1b22' : '#ffffff';
      caixa(dx + w / 2 - lw / 2, dy + h - 38, lw, 60, T.modelo === 'editorial' ? 0 : T.modelo === 'luxo' ? 4 : 30, corEt);
      txt(rot, dx + w / 2, dy + h + 2, F('caps', 28), corTx);
    };
    if (AD.estilo === 'lado') {
      const w = (W - 2 * m - gap) / 2;
      cartao(ia, m, topo, w, alto - 30, rotA); cartao(idp, m + w + gap, topo, w, alto - 30, rotD);
    } else {
      const h = (alto - gap - 40) / 2;
      cartao(ia, m, topo, W - 2 * m, h, rotA); cartao(idp, m, topo + h + gap + 40, W - 2 * m, h, rotD);
    }
    const ys = H - rod + (story ? 72 : 82);
    if (a.servico_nome) txt(caber(a.servico_nome, F('forte', 42), 900), W / 2, ys, F('forte', 42), T.tinta);
    if (story) rodapeArte(A, W, H + 40, true);
    else {
      const insta = String((ME.config || {}).instagram || '').replace(/^.*instagram\.com\//, '').replace(/[/?].*$/, '').replace(/^@/, '');
      txt(caber(insta ? '@' + insta : 'Agende pelo link na bio', F('txt', 30), 900), W / 2, H - 40, F('txt', 30), T.suave);
    }
    return A.cv;
  }

  // ---------- 16.9 Importar do sistema antigo ----------
  //  A planilha (Excel .xlsx ou CSV) e os contatos (.vcf) são lidos aqui no
  //  aparelho. Só vão para o servidor as linhas, e nada é gravado até a dona
  //  conferir a prévia e tocar em "Importar".
  const IMP = { tipo: 'clientes', linhas: null, cab: [], mapa: {}, arquivo: '', previa: null };
  const CAMPOS_IMP = {
    clientes: [['nome', 'Nome', /^(nome|cliente|name|nome completo|cliente nome|contato)$/], ['whatsapp', 'WhatsApp / telefone', /(whats|celular|telefone|fone|phone|tel\b|contato tel)/],
      ['nascimento', 'Nascimento', /(nasc|anivers|birth)/], ['observacoes', 'Observações', /(obs|nota|anota|coment)/]],
    agendamentos: [['cliente_nome', 'Nome da cliente', /^(nome|cliente|name|nome da cliente|cliente nome|paciente)$/], ['whatsapp', 'WhatsApp / telefone', /(whats|celular|telefone|fone|phone|tel\b)/],
      ['data', 'Data', /^(data|dia|date|data do agendamento|data atendimento|data e hora|inicio|início)$/], ['hora', 'Hora', /^(hora|horario|horário|time|hora inicio|hora início)$/],
      ['servico', 'Serviço', /(servi|procedimento|service|tratamento)/], ['valor', 'Valor', /(valor|preco|preço|price|total)/], ['status', 'Situação', /(status|situa)/], ['duracao_min', 'Duração (min)', /(dura)/]]
  };
  function abrirImportar() {
    if (!pode('importar')) return mostrarTrava('importar');
    IMP.linhas = null; IMP.previa = null;
    const o = (v, t, s) => '<button type="button" class="opt' + (IMP.tipo === v ? ' on' : '') + '" data-tipo="' + v + '">' + t + '<small>' + s + '</small></button>';
    abrirSheet('<h3>Importar do sistema antigo</h3><p class="hint">Traga suas clientes e seus agendamentos. Nada é gravado até você conferir.</p>' +
      '<div class="opts g2" style="margin-top:12px">' + o('clientes', 'Clientes', 'planilha ou contatos') + o('agendamentos', 'Agendamentos', 'planilha') + '</div>' +
      '<label class="go" style="position:relative;overflow:hidden;margin-top:14px">📎 Escolher arquivo<input type="file" id="impArq" accept=".xlsx,.csv,.txt,.vcf,text/csv,text/vcard,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="position:absolute;inset:0;opacity:0"></label>' +
      '<p class="hint" style="margin:10px 0 0">' + (IMP.tipo === 'clientes'
        ? 'Aceita planilha do Excel (.xlsx), CSV ou o arquivo de contatos do celular (.vcf). Precisa ter pelo menos nome e telefone.'
        : 'Aceita Excel (.xlsx) ou CSV com nome, telefone, data e hora. Horários futuros entram na agenda e bloqueiam o horário; os passados vão para o histórico.') + '</p>' +
      '<details class="dica"><summary>Como tirar a planilha do sistema antigo?</summary><p>Na maioria dos sistemas fica em Relatórios ou Clientes, no botão "Exportar" ou "Baixar Excel". No celular, os contatos saem em Contatos > Configurações > Exportar (.vcf).</p></details>' +
      '<p class="err" id="impErro"></p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
    sheetBotoes('[data-tipo]', b => { IMP.tipo = b.dataset.tipo; abrirImportar(); });
    $('impArq').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      carregando(true, 'Lendo o arquivo...');
      try {
        const lin = await lerArquivoImp(f);
        carregando(false);
        if (!lin || lin.length < 2) throw new Error('Não achei linhas nesse arquivo.');
        IMP.arquivo = f.name; IMP.cab = lin[0].map(x => String(x == null ? '' : x).trim()); IMP.linhas = lin.slice(1).filter(l => l.some(x => String(x == null ? '' : x).trim()));
        IMP.mapa = detectarColunas(IMP.cab, IMP.tipo);
        desenharMapa();
      } catch (er) { carregando(false); $('impErro').textContent = er.message || 'Não consegui ler esse arquivo.'; }
    };
  }
  function detectarColunas(cab, tipo) {
    const mapa = {}, usado = {};
    const n = cab.map(c => norm(c));
    CAMPOS_IMP[tipo].forEach(([k, , re]) => {
      const i = n.findIndex((c, j) => !usado[j] && re.test(c));
      if (i >= 0) { mapa[k] = i; usado[i] = true; }
    });
    // Sem cabeçalho de nome? Usa a primeira coluna de texto
    if (mapa.nome == null && tipo === 'clientes') { const i = n.findIndex((c, j) => !usado[j] && /nome|name/.test(c)); if (i >= 0) mapa.nome = i; }
    if (mapa.cliente_nome == null && tipo === 'agendamentos') { const i = n.findIndex((c, j) => !usado[j] && /nome|name|client/.test(c)); if (i >= 0) mapa.cliente_nome = i; }
    return mapa;
  }
  function desenharMapa() {
    const campos = CAMPOS_IMP[IMP.tipo];
    const opcoes = sel => '<option value="">(não tem)</option>' + IMP.cab.map((c, i) => '<option value="' + i + '"' + (sel === i ? ' selected' : '') + '>' + esc(c || 'Coluna ' + (i + 1)) + '</option>').join('');
    const ex = IMP.linhas.slice(0, 3);
    abrirSheet('<h3>Confira as colunas</h3><p class="hint">' + esc(IMP.arquivo) + ' · ' + IMP.linhas.length + ' linha(s). Já achamos as colunas sozinhos; confira e ajuste se precisar.</p>' +
      '<div class="f" style="margin-top:12px">' + campos.map(([k, rot]) => '<label>' + rot + '<select class="inp" data-col="' + k + '">' + opcoes(IMP.mapa[k]) + '</select>' +
        '<small class="ex">' + esc(ex.map(l => IMP.mapa[k] != null ? mostrarImp(k, l[IMP.mapa[k]]) : '').filter(Boolean).slice(0, 2).join(' · ')) + '</small></label>').join('') + '</div>' +
      '<p class="err" id="impErro"></p><div class="acts"><button class="go" data-conferir>Ver prévia</button><button class="lnk" data-voltar>Escolher outro arquivo</button></div>');
    $('sheetIn').querySelectorAll('[data-col]').forEach(s => s.onchange = () => { IMP.mapa[s.dataset.col] = s.value === '' ? null : +s.value; desenharMapa(); });
    $('sheetIn').querySelector('[data-voltar]').onclick = abrirImportar;
    $('sheetIn').querySelector('[data-conferir]').onclick = () => enviarImportar(false);
  }
  function montarImp() {
    const M = IMP.mapa, v = (l, k) => M[k] == null ? '' : l[M[k]] == null ? '' : l[M[k]];
    if (IMP.tipo === 'clientes') {
      if (M.nome == null || M.whatsapp == null) throw new Error('Escolha as colunas de nome e telefone.');
      return { clientes: IMP.linhas.map(l => ({ nome: String(v(l, 'nome')).trim(), whatsapp: String(v(l, 'whatsapp')), nascimento: dataImp(v(l, 'nascimento')), observacoes: String(v(l, 'observacoes')) })) };
    }
    if (M.cliente_nome == null || M.whatsapp == null || M.data == null) throw new Error('Escolha as colunas de nome, telefone e data.');
    return { agendamentos: IMP.linhas.map(l => {
      const bruto = v(l, 'data'), dt = dataImp(bruto);
      let hr = horaImp(v(l, 'hora'));
      if (!hr) hr = horaImp(bruto);   // "12/03/2025 14:30" numa coluna só
      return { cliente_nome: String(v(l, 'cliente_nome')).trim(), whatsapp: String(v(l, 'whatsapp')), data: dt, hora: hr, servico: String(v(l, 'servico')).trim(),
        valor: v(l, 'valor') === '' ? '' : num(String(v(l, 'valor')).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '')), status: String(v(l, 'status')), duracao_min: num(v(l, 'duracao_min')) || '' };
    }) };
  }
  /** Exemplo de cada coluna como vai entrar (data e hora já convertidas). */
  function mostrarImp(k, x) {
    if (x == null || x === '') return '';
    if (k === 'data' || k === 'nascimento') { const d = dataImp(x); return d ? (d.slice(0, 4) === '1900' ? fmtDM(d) : fmtDMA(d)) + (k === 'data' && horaImp(x) ? ' ' + horaImp(x) : '') : '⚠ ' + x; }
    if (k === 'hora') return horaImp(x) || '⚠ ' + x;
    return String(x);
  }
  /** Aceita 31/12/2024, 31/12/24, 2024-12-31 e o número de data do Excel. */
  function dataImp(x) {
    if (x == null || x === '') return '';
    if (typeof x === 'number' || /^\d{5}(\.\d+)?$/.test(String(x).trim())) { const n = Math.floor(+x); if (n > 20000 && n < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + n * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); } }
    const s = String(x).trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
    if (m) { let a = +m[3]; if (a < 100) a += a > 50 ? 1900 : 2000; return a + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})$/); if (m) return '1900-' + pad(+m[2]) + '-' + pad(+m[1]);   // aniversário sem ano
    return '';
  }
  function horaImp(x) {
    if (x == null || x === '') return '';
    if (typeof x === 'number') { const f = x % 1; if (f > 0) { const m = Math.round(f * 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); } return ''; }
    const m = String(x).match(/(\d{1,2})\s*(?::\s*(\d{2})|h\s*(\d{2})?)/i);   // v4.0.1: aceita também "14h" e "2:30 PM"
    if (!m) return '';
    let h = +m[1]; const mi = m[2] || m[3] || '00', pm = /\bp\.?m/i.test(x), am = /\ba\.?m/i.test(x);
    if (pm && h < 12) h += 12; if (am && h === 12) h = 0;
    return h < 24 && +mi < 60 ? pad(h) + ':' + mi : '';
  }
  async function enviarImportar(gravar) {
    let dados;
    try { dados = montarImp(); } catch (e) { $('impErro').textContent = e.message; return; }
    carregando(true, gravar ? 'Importando...' : 'Conferindo...');
    try {
      // v4.0.1: o servidor recebe até 3.000 linhas por vez. Planilha maior vai em partes, em vez de cortar o que sobra
      const campo = dados.clientes ? 'clientes' : 'agendamentos', linhas = dados[campo], POR_VEZ = 3000;
      let x = null;
      for (let i = 0; i === 0 || i < linhas.length; i += POR_VEZ) {
        if (linhas.length > POR_VEZ) carregando(true, (gravar ? 'Importando ' : 'Conferindo ') + Math.min(i + POR_VEZ, linhas.length) + ' de ' + linhas.length + '...');
        const p = (await api('importar', { gravar: !!gravar, [campo]: linhas.slice(i, i + POR_VEZ) })).resumo;
        if (!x) x = p;
        else Object.keys(p).forEach(k => { x[k] = Array.isArray(p[k]) ? x[k].concat(p[k]).slice(0, 5) : num(x[k]) + num(p[k]); });
      }
      carregando(false);
      if (gravar) {
        limparCache(); CL.lista = null; MN.clientes = null;
        abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Importação concluída</h3><p class="hint">' + x.clientes_novos + ' cliente(s) nova(s)' + (IMP.tipo === 'agendamentos' ? ', ' + x.ags_futuros + ' horário(s) na agenda e ' + x.ags_passados + ' no histórico' : '') + '.</p></div><div class="acts"><button class="go" data-fechar>Pronto</button></div>');
        if (P.tab === 'clientes') desenharClientes(true);
        return;
      }
      IMP.previa = x;
      const lin = (t, n, cl) => '<div><span>' + t + '</span><b' + (cl ? ' class="' + cl + '"' : '') + '>' + n + '</b></div>';
      abrirSheet('<h3>Prévia da importação</h3><p class="hint">Nada foi gravado ainda. Confira e toque em Importar.</p><div class="res" style="margin-top:8px">' +
        lin('Clientes novas', x.clientes_novos) + lin('Já estavam cadastradas (não duplica)', x.clientes_existentes) +
        (IMP.tipo === 'agendamentos' ? lin('Horários futuros (entram na agenda)', x.ags_futuros) + lin('Atendimentos passados (histórico)', x.ags_passados) + lin('Repetidos (pulados)', x.ags_repetidos) + lin('Linhas sem data, hora ou telefone', x.ags_invalidos, x.ags_invalidos ? 'red' : '') : '') +
        lin('Clientes sem nome ou telefone (puladas)', x.clientes_invalidos, x.clientes_invalidos ? 'red' : '') + '</div>' +
        (x.exemplos && x.exemplos.length ? '<div class="mini-h">Próximos horários que vão para a agenda</div><div class="hist">' + x.exemplos.map(a => '<div><div><b>' + esc(fmtDM(a.data)) + ' · ' + esc(a.hora) + '</b><br><span>' + esc(a.cliente_nome) + ' · ' + esc(a.servico_nome) + '</span></div></div>').join('') + '</div>' : '') +
        '<p class="err" id="impErro"></p><div class="acts"><button class="go" data-gravar' + (x.clientes_novos + (x.ags_futuros || 0) + (x.ags_passados || 0) ? '' : ' disabled') + '>Importar agora</button><button class="lnk" data-voltar>Voltar e ajustar colunas</button></div>');
      $('sheetIn').querySelector('[data-gravar]').onclick = () => enviarImportar(true);
      $('sheetIn').querySelector('[data-voltar]').onclick = desenharMapa;
    } catch (e) { carregando(false); if (e.tipo !== 'sessao' && $('impErro')) $('impErro').textContent = e.message; }
  }
  /** Lê .xlsx, .csv ou .vcf e devolve as linhas (a primeira é o cabeçalho). */
  async function lerArquivoImp(f) {
    const nome = f.name.toLowerCase();
    if (nome.endsWith('.vcf') || /vcard/.test(f.type)) { IMP.tipo = 'clientes'; return lerVcf(await textoDoArquivo(f)); }
    if (nome.endsWith('.xlsx')) return lerXlsx(await f.arrayBuffer());
    if (nome.endsWith('.xls')) throw new Error('Esse é o Excel antigo (.xls). Abra no Excel ou no Google Planilhas e salve como .xlsx ou .csv.');
    return lerCsv(await textoDoArquivo(f));
  }
  /** Lê o texto do arquivo. O CSV do Excel no Windows não é UTF-8: sem isto, "Júlia" vira "J�lia". */
  async function textoDoArquivo(f) {
    const b = await f.arrayBuffer();
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
  }
  /** Contatos do Android antigo: acentos escritos como =C3=BA (quoted-printable). */
  function abrirQuoted(t) {
    return t.replace(/=\r?\n/g, '').replace(/^([^:\n]*ENCODING=QUOTED-PRINTABLE[^:\n]*):(.*)$/gim, (m, cab, v) => {
      const bytes = []; v = v.replace(/\r$/, '');
      for (let i = 0; i < v.length; i++) {
        if (v[i] === '=' && /^[0-9A-F]{2}$/i.test(v.substr(i + 1, 2))) { bytes.push(parseInt(v.substr(i + 1, 2), 16)); i += 2; }
        else new TextEncoder().encode(v[i]).forEach(x => bytes.push(x));
      }
      return cab + ':' + new TextDecoder().decode(new Uint8Array(bytes)).replace(/[\r\n]+/g, ' ');
    });
  }
  function lerCsv(t) {
    t = t.replace(/^\uFEFF/, '');
    const pri = t.split(/\r?\n/)[0] || '';
    const sep = [';', ',', '\t'].sort((a, b) => pri.split(b).length - pri.split(a).length)[0];
    const linhas = []; let l = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { l.push(c); c = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; l.push(c); linhas.push(l); l = []; c = ''; }
      else c += ch;
    }
    if (c || l.length) { l.push(c); linhas.push(l); }
    return linhas;
  }
  function lerVcf(t) {
    const linhas = [['Nome', 'Telefone', 'Nascimento', 'Observações']];
    abrirQuoted(t).replace(/\r?\n[ \t]/g, '').split(/BEGIN:VCARD/i).slice(1).forEach(card => {
      const pega = re => { const m = card.match(re); return m ? m[1].trim() : ''; };
      const nome = pega(/\nFN[^:\n]*:(.*)/i) || pega(/\nN[^:\n]*:(.*)/i).split(';').filter(Boolean).reverse().join(' ');
      const tels = [...card.matchAll(/\nTEL[^:\n]*:(.*)/gi)].map(m => m[1].trim());
      const tel = tels.find(x => soDig(x).replace(/^55/, '').length === 11) || tels[0] || '';
      const bday = pega(/\nBDAY[^:\n]*:(.*)/i).replace(/^--(\d{2})-?(\d{2}).*$/, '1900-$1-$2').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
      if (nome || tel) linhas.push([nome.replace(/\\,/g, ','), tel, bday, pega(/\nNOTE[^:\n]*:(.*)/i).replace(/\\n/g, ' ')]);
    });
    return linhas;
  }
  /** Leitor simples de .xlsx (é um .zip com XML dentro). Lê a primeira aba. */
  async function lerXlsx(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let fimCd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { fimCd = i; break; }
    if (fimCd < 0) throw new Error('Esse arquivo não parece uma planilha do Excel.');
    const n = dv.getUint16(fimCd + 10, true); let p = dv.getUint32(fimCd + 16, true);
    const arqs = {};
    for (let i = 0; i < n; i++) {
      const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const nome = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln));
      arqs[nome] = { metodo, tam, off };
      p += 46 + ln + le + lc;
    }
    const ler = async nome => {
      const a = arqs[nome]; if (!a) return '';
      const ini = a.off + 30 + dv.getUint16(a.off + 26, true) + dv.getUint16(a.off + 28, true);
      const dados = u8.subarray(ini, ini + a.tam);
      if (a.metodo === 0) return new TextDecoder().decode(dados);
      if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não abre .xlsx. Salve a planilha como .csv e tente de novo.');
      const s = new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(s).text();
    };
    const xml = t => new DOMParser().parseFromString(t, 'application/xml');
    const strings = [];
    const ss = await ler('xl/sharedStrings.xml');
    if (ss) [...xml(ss).getElementsByTagName('si')].forEach(si => strings.push([...si.getElementsByTagName('t')].map(x => x.textContent).join('')));
    // Primeira aba pela ordem do livro
    let alvo = 'xl/worksheets/sheet1.xml';
    try {
      const wb = xml(await ler('xl/workbook.xml')), rels = xml(await ler('xl/_rels/workbook.xml.rels'));
      const s1 = wb.getElementsByTagName('sheet')[0], rid = s1 && (s1.getAttribute('r:id') || s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
      const rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid);
      if (rel) alvo = 'xl/' + rel.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, '');
    } catch (e) { /* usa a sheet1 */ }
    const sh = xml(await ler(alvo) || await ler('xl/worksheets/sheet1.xml'));
    const col = ref => { let c = 0; for (const ch of ref.replace(/\d+/g, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
    return [...sh.getElementsByTagName('row')].map(r => {
      const l = [];
      [...r.getElementsByTagName('c')].forEach(c => {
        const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
        let val = v ? v.textContent : is ? is.textContent : '';
        if (t === 's') val = strings[+val] || '';
        else if (t !== 'str' && t !== 'inlineStr' && t !== 'b' && val !== '' && !isNaN(+val)) val = +val;
        l[col(c.getAttribute('r') || 'A1')] = val;
      });
      return Array.from(l, x => x == null ? '' : x);
    });
  }
  if ($('cImportar')) $('cImportar').onclick = abrirImportar;

  // ---------------------------------------------------------------
  // 11. Começa aqui
  // ---------------------------------------------------------------
  if (LUMI_API.indexOf('COLE_AQUI') === 0) {
    document.body.innerHTML = '<p style="padding:24px;font:16px Inter,sans-serif">Falta colar a URL da API na linha LUMI_API do arquivo painel.js.</p>';
    return;
  }
  // Instalável no celular como app ("Lumi Painel")
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('../sw.js').catch(() => { /* sem problema */ });
  }

  // v4: ponte para os arquivos do painel que ficam separados (midias-studio.js, ofertas.js e videochamada.js)
  Object.assign(window.LumiPainel = window.LumiPainel || {}, {
    $: $, esc: esc, api: api, toast: toast, carregando: carregando, mostrar: mostrar, iniciar: iniciar,
    abrirSheet: abrirSheet, fecharSheet: fecharSheet, sheetBotoes: sheetBotoes, icone: icone,
    me: () => ME, abrirNa: t => { P.tab = t; PU.visto = true; }, logada: () => !!TOKEN, pode: pode, travarItem: travarItem, mostrarTrava: mostrarTrava, htmlTrava: htmlTrava,
    sim: sim, num: num, brl: brl, pad: pad, hoje: hoje, somaDias: somaDias, fmtDM: fmtDM, fmtDMA: fmtDMA, primeiroNome: primeiroNome,
    abrirMidia: abrirMidia, mdEstilo: mdEstilo, mdStudio: mdStudio, mdFoto: mdFoto, mdFotosPadrao: mdFotosPadrao, mdMidia: mdMidia, mdCfg: mdCfg,
    montagemAntesDepois: montagemAntesDepois, arquivoAntesDepois: arquivoAntesDepois, verFotoPrivada: verFotoPrivada, fotosNaMemoria: AT.fotos,
    // v4 agendamento (ofertas.js)
    dur: dur, fone: fone, wa: wa, temWhats: temWhats, NOME_FORMA: NOME_FORMA, limparCache: limparCache, trocarAba: trocarAba, abrirManual: abrirManual, abrirImportar: abrirImportar,
    copiarTexto: copiarTexto, guardarCartao: c => { CARTAO = c; },   // v4.6 (videochamada.js)
    responderNovidade: responderNovidade,   // v4.6 (novidades.js)
    nomeSv: nomeSv, clientes: listaClientes, esquecerFichas: () => { AT.fichas = {}; CL.lista = null; MN.clientes = null; }
  });

  iniciar();
})();
