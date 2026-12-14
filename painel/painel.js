/**
 * LUMI AGENDA – painel.js
 * Motor do painel da dona do studio: entrar, trocar senha, configurar a
 * agenda respondendo perguntas, ver a agenda do dia e da semana,
 * faturamento previsto, aniversariantes, folgas e ajustes.
 * O visual fica no index.html desta mesma pasta.
 *
 * A linha LUMI_API abaixo precisa ser a MESMA URL que está no agenda.js.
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
  // Perguntas da avaliação (as mesmas do servidor)
  const PERGUNTAS = { atendimento: 'Como foi o atendimento?', pontualidade: 'O horário foi respeitado?', resultado: 'Você gostou do resultado?',
    ambiente: 'O ambiente estava limpo e confortável?', agilidade: 'O tempo do procedimento foi bom?', explicacao: 'Explicaram bem os cuidados depois do procedimento?',
    custo: 'O valor foi justo pelo que você recebeu?', indicaria: 'Você indicaria para uma amiga?' };
  // Fichas de anamnese prontas (arquivo ../anamnese/fichas.js)
  const FX = window.LUMI_FICHAS;
  const NOME_TIPO = { cilios: 'Cílios', sobrancelha: 'Sobrancelha' };
  const STATUS = { confirmado: 'Confirmado', concluido: 'Atendida', faltou: 'Faltou', cancelado: 'Cancelado' };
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
  const limparCache = () => { cache.semanas = {}; cache.meses = {}; };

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
  async function buscarTudo() {
    const h = hoje();
    const r = await api('meusDados', { semana: segundaDe(h), dia: h });
    limparCache();
    usarSemanaEMes(r.agenda, r.painel);
    delete r.agenda; delete r.painel;
    ME = r;
    return r;
  }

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
    guardarLocal(acao, dados, j);
    return j;
  }

  // ---------------------------------------------------------------
  // 3. Telas, avisos e carregando
  // ---------------------------------------------------------------
  function mostrar(v) {
    ['vEntrar', 'vSenha', 'vAssist', 'vApp', 'vAtend'].forEach(x => { $(x).hidden = x !== v; });
    if (v === 'vEntrar') { $('esqueciBox').hidden = true; document.querySelector('#vEntrar .auth').hidden = false; }
    $('btAtualizar').hidden = v !== 'vApp';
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
    // Barra lateral (computador)
    $('sMono').textContent = $('mono').textContent;
    $('sNome').textContent = nome;
    $('sSub').textContent = 'Plano ' + (e.plano === 'completo' ? 'Completo' : 'Básico') + ' · ' + primeiroNome(e.nome_pessoa);
    if (ME.link_agendamento) $('sLink').href = ME.link_agendamento;
    const c = CORES[e.cor] || CORES.grafite;
    document.documentElement.style.setProperty('--brand', 'light-dark(' + c[0] + ',' + c[1] + ')');
    document.title = 'Painel · ' + nome;
  }

  function sessaoExpirada(msg) {
    TOKEN = '';
    guardaToken.apagar('lumi_token');
    LOCAL.apagar();
    fecharSheet(); carregando(false);
    $('eErro').textContent = msg || '';
    mostrar('vEntrar');
  }

  // ---------------------------------------------------------------
  // 4. Início: já tem login guardado?
  // ---------------------------------------------------------------
  async function iniciar(tentativa) {
    tentativa = tentativa || 0;
    if (!TOKEN) { mostrar('vEntrar'); return; }
    // Já tem os dados da última vez? Abre na hora e atualiza por trás.
    const salvo = !tentativa && LOCAL.ler();
    if (salvo && sim(salvo.me.config && salvo.me.config.configurado)) {
      ME = salvo.me;
      usarSemanaEMes(salvo.semana, salvo.mes);
      aplicarEstudio();
      abrirApp();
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
    try { await buscarTudo(); }
    catch (e) {
      if (e.tipo !== 'sessao') toast('Sem conexão agora. Mostrando os últimos dados salvos.', 4000);
      return;
    }
    aplicarEstudio();
    P.pagamento = ME.pagamento;
    if ($('vApp').hidden || !$('sheet').hidden) return;   // a dona está em outra tela: não mexe
    desenharAvisos();
    if (P.tab === 'hoje') desenharHoje();
    else if (P.tab === 'semana') desenharSemana();
    else if (P.tab === 'ajustes') desenharAjustes();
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
  const W = { grupo: 'tudo', primeiro: false, hist: [], q: '', d: null, sv: null, svIdx: -1, cupPct: 10, cupCod: '' };
  const GRUPOS = ['studio', 'horarios', 'servicos', 'agenda', 'sinal', 'cupons', 'avaliacao', 'visual', 'contato'];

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
      ramos: ramosDosServicos(ME.servicos || []),
      nomeStudio: e.nome_studio || '', nomePessoa: e.nome_pessoa || '',
      modelo: NOMES_MODELOS[e.modelo] ? e.modelo : '', corSite: e.cor || '',
      cor: e.cor || 'grafite', whats: e.whatsapp_studio || e.telefone || '', endereco: e.endereco || '', cidade: e.cidade || '',
      regras: c.regras || '',
      sinal: sim(c.sinal_ligado), sinalValor: num(c.sinal_valor) || '', sinalPix: c.sinal_pix || '', sinalTitular: c.sinal_titular || e.nome_pessoa || '',
      aniv: sim(c.aniversario_ligado), anivPct: num(c.aniversario_pct) || 10,
      avaliacao: c.avaliacao_ligada == null || c.avaliacao_ligada === '' ? true : sim(c.avaliacao_ligada),
      perguntas: String(c.avaliacao_perguntas || 'atendimento,pontualidade,resultado,ambiente,indicaria').split(',').filter(Boolean),
      anaLigada: sim(c.anamnese_ligada),
      anaTipos: tiposDosServicos().length ? tiposDosServicos() : ['cilios', 'sobrancelha'],
      anaPerg: { cilios: perguntasEscolhidas('cilios', true), sobrancelha: perguntasEscolhidas('sobrancelha', true) }
    };
  }


  // Catálogo de serviços por ramo (a dona marca os que faz; o tempo é só uma sugestão, ela ajusta)
  const CATALOGO = [
    ['Sobrancelhas', '✏️', [['Design de sobrancelha', 40], ['Design com henna', 50], ['Design com tintura', 50], ['Brow lamination', 60], ['Epilação de buço com linha', 15]]],
    ['Cílios', '👁️', [['Extensão de cílios fio a fio', 120], ['Volume brasileiro', 135], ['Volume russo', 150], ['Manutenção de cílios', 90], ['Lash lifting', 60], ['Tintura de cílios', 20], ['Remoção de extensão', 30]]],
    ['Micropigmentação', '🖌️', [['Micropigmentação de sobrancelha', 120], ['Nanoblading', 120], ['Micropigmentação labial', 150], ['Delineado (micropigmentação)', 120], ['Retoque de micropigmentação', 90]]],
    ['Unhas', '💅', [['Manicure', 40], ['Pedicure', 50], ['Mão e pé', 90], ['Esmaltação em gel', 60], ['Alongamento em gel', 120], ['Alongamento em fibra de vidro', 120], ['Manutenção de alongamento', 90], ['Spa dos pés', 60], ['Nail art', 30]]],
    ['Cabelo', '💇‍♀️', [['Corte feminino', 60], ['Escova', 45], ['Hidratação', 60], ['Coloração', 120], ['Mechas / luzes', 180], ['Progressiva', 180], ['Penteado', 60]]],
    ['Maquiagem', '💄', [['Maquiagem social', 60], ['Maquiagem de noiva', 120], ['Aula de automaquiagem', 120]]],
    ['Depilação', '🌸', [['Depilação com cera', 30], ['Buço', 15], ['Axilas', 15], ['Meia perna', 30], ['Perna inteira', 45], ['Virilha', 30], ['Depilação a laser', 30]]],
    ['Estética facial', '✨', [['Limpeza de pele', 90], ['Peeling', 60], ['Microagulhamento', 90], ['Revitalização facial', 60], ['Dermaplaning', 45]]],
    ['Estética corporal', '🌿', [['Drenagem linfática', 60], ['Massagem relaxante', 60], ['Massagem modeladora', 60], ['Radiofrequência', 50]]],
    ['Barbearia', '💈', [['Corte masculino', 40], ['Barba', 30], ['Corte e barba', 60], ['Pigmentação de barba', 30], ['Sobrancelha masculina', 15]]]
  ];
  const RAMOS = CATALOGO.map(c => c[0]);
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  /** Procura um serviço do catálogo pelo nome (sem ligar para acento ou maiúscula). */
  function doCatalogo(nome) {
    const n = norm(nome);
    for (const c of CATALOGO) for (const s of c[2]) if (norm(s[0]) === n) return { ramo: c[0], nome: s[0], min: s[1] };
    return null;
  }
  /** Ramos que a dona já tem, olhando a categoria (ou o nome) dos serviços salvos. */
  function ramosDosServicos(lista) {
    const r = [];
    lista.forEach(s => {
      const c = RAMOS.find(x => norm(x) === norm(s.categoria)) || (doCatalogo(s.nome) || {}).ramo;
      if (c && r.indexOf(c) < 0) r.push(c);
    });
    return r;
  }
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
    if (g === 'servicos') return W.d.servicos.length ? 'svLista' : 'ramos';
    if (g === 'visual' && ME.estabelecimento.plano !== 'basico') return 'modelo';
    return { studio: 'nomes', horarios: 'dias', agenda: 'prazo', sinal: 'sinal', cupons: 'cupom', avaliacao: 'avaliacao', visual: 'cor', contato: 'whats', anamnese: 'anaLigar' }[g] || 'resumo';
  }
  const depoisDe = g => inicioDo(GRUPOS[GRUPOS.indexOf(g) + 1] || 'fim');

  // Cada pergunta: grupo, título, dica, conteúdo, o que fazer ao tocar, validação e próxima pergunta
  const Q = {
    intro: {
      g: 'intro', titulo: 'Vamos deixar sua agenda pronta?',
      dica: 'São perguntas rápidas, respondidas com toques. Leva uns 5 minutos e você pode mudar tudo depois.',
      html: () => '<div class="res"><div><span>1.</span><b>Seu studio</b></div><div><span>2.</span><b>Dias e horários</b></div><div><span>3.</span><b>Serviços e preços</b></div><div><span>4.</span><b>Regras da agenda e sinal</b></div><div><span>5.</span><b>Cupons e avaliações</b></div><div><span>6.</span><b>' + (ME.estabelecimento.plano !== 'basico' ? 'Modelo do site e contato' : 'Cor e contato') + '</b></div></div>',
      botao: 'Começar', prox: () => 'nomes'
    },
    nomes: {
      g: 'studio', titulo: 'Como se chama o seu studio?', dica: 'É o nome que as clientes veem na página de agendamento. Seu link continua o mesmo.',
      html: d => '<div class="f"><label>Nome do studio<input class="inp" type="text" data-k="nomeStudio" maxlength="60" placeholder="Ex.: Studio Bella Cílios" value="' + esc(d.nomeStudio) + '"></label>' +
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
    ramos: {
      g: 'servicos', titulo: 'Com o que você trabalha?', dica: 'Marque todos os ramos que você atende. Pode marcar mais de um.',
      html: d => '<div class="opts g2 ramos">' + CATALOGO.map(c => opt(c[0], '<span class="em" aria-hidden="true">' + c[1] + '</span>' + c[0], d.ramos.indexOf(c[0]) >= 0)).join('') + '</div>',
      tocar: (d, v) => { const i = d.ramos.indexOf(v); if (i >= 0) d.ramos.splice(i, 1); else d.ramos.push(v); d.ramos.sort((a, b) => RAMOS.indexOf(a) - RAMOS.indexOf(b)); return 'redesenhar'; },
      extra: (d, el) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn'; b.style.cssText = 'width:100%;margin-top:12px';
        b.textContent = 'Meu ramo não está aqui: criar meus serviços';
        b.onclick = () => { novoServico(-1); irPara('svNome'); };
        el.appendChild(b);
      },
      erro: d => d.ramos.length ? '' : 'Marque pelo menos um ramo, ou toque em "criar meus serviços".',
      prox: () => 'catalogo'
    },
    catalogo: {
      g: 'servicos', titulo: 'Quais serviços você faz?', dica: 'Toque para marcar. Na próxima tela você coloca o preço e o tempo de cada um. Serviços com outro nome você cria logo depois.',
      html: d => d.ramos.map(r => {
        const c = CATALOGO.find(x => x[0] === r);
        const marcados = c[2].filter(s => d.servicos.some(x => norm(x.nome) === norm(s[0]))).length;
        return '<div class="cat-h">' + c[1] + ' ' + esc(r) + '<small>' + (marcados ? marcados + ' marcado(s)' : '') + '</small></div><div class="chips">' +
          c[2].map(s => opt(s[0], esc(s[0]), d.servicos.some(x => norm(x.nome) === norm(s[0])))).join('') + '</div>';
      }).join(''),
      tocar: (d, v) => {
        const i = d.servicos.findIndex(x => norm(x.nome) === norm(v));
        if (i >= 0) d.servicos.splice(i, 1);
        else { const c = doCatalogo(v); d.servicos.push({ nome: c.nome, categoria: c.ramo, duracao_min: String(c.min), preco: '', foto_url: '' }); }
        const y = window.scrollY; desenhar(); window.scrollTo(0, y);
        return '';
      },
      erro: d => d.servicos.length ? '' : 'Marque pelo menos um serviço.',
      prox: () => 'precos'
    },
    precos: {
      g: 'servicos', titulo: 'Quanto custa e quanto tempo leva cada serviço?', dica: 'O tempo já vem com uma sugestão. Ajuste do seu jeito.',
      html: d => d.servicos.map((s, i) => '<div class="pr"><b>' + esc(s.nome) + '</b><div class="lin">' +
        '<label>Preço (R$)<input class="inp" type="text" inputmode="decimal" data-p="' + i + '" placeholder="Ex.: 45,00" value="' + esc(precoTexto(s.preco)) + '"></label>' +
        '<label>Tempo<select class="inp" data-t="' + i + '">' + opcoesDuracao(s.duracao_min) + '</select></label></div></div>').join(''),
      ler: (d, el) => {
        el.querySelectorAll('[data-p]').forEach(x => { d.servicos[+x.dataset.p].preco = lerPreco(x.value); });
        el.querySelectorAll('[data-t]').forEach(x => { d.servicos[+x.dataset.t].duracao_min = x.value; });
      },
      erro: d => { const f = d.servicos.find(s => s.preco === '' || !(num(s.preco) >= 0)); return f ? 'Falta o preço de ' + f.nome + '.' : ''; },
      antes: d => { d.servicos.forEach(s => { s.preco = String(num(s.preco)); }); },
      prox: () => 'svLista'
    },
    svNome: {
      g: 'servicos', titulo: () => W.svIdx >= 0 ? 'Qual o nome do serviço?' : (W.d.servicos.length ? 'Qual o nome do outro serviço?' : 'Qual o nome do seu primeiro serviço?'),
      dica: 'Escreva do seu jeito. Pode criar quantos serviços quiser, com o nome que preferir.',
      html: d => {
        const sug = [];
        (d.ramos.length ? d.ramos : RAMOS.slice(0, 2)).forEach(r => CATALOGO.find(c => c[0] === r)[2].forEach(s => { if (sug.length < 6 && !d.servicos.some(x => norm(x.nome) === norm(s[0]))) sug.push(s[0]); }));
        return '<div class="f"><input class="inp" type="text" data-k="nome" maxlength="60" placeholder="Ex.: Design + henna + buço" value="' + esc(W.sv.nome) + '"></div>' +
          (W.svIdx < 0 && sug.length ? '<p class="hint" style="margin-top:14px">Ou toque numa sugestão:</p><div class="opts g2">' + sug.map(s => opt(s, '<small style="color:inherit;font-size:14px">' + esc(s) + '</small>')).join('') + '</div>' : '');
      },
      tocar: (d, v, el) => {
        el.querySelector('[data-k=nome]').value = v; W.sv.nome = v;
        const c = doCatalogo(v);
        if (c) { W.sv.categoria = c.ramo; if (!num(W.sv.duracao_min)) W.sv.duracao_min = String(c.min); }
        return 'avancar';
      },
      ler: (d, el) => { W.sv.nome = el.querySelector('[data-k=nome]').value.trim(); },
      erro: d => {
        if (!W.sv.nome) return 'Escreva o nome do serviço.';
        const rep = d.servicos.findIndex(x => norm(x.nome) === norm(W.sv.nome));
        return rep >= 0 && rep !== W.svIdx ? 'Você já tem um serviço com esse nome.' : '';
      },
      antes: () => {
        const c = doCatalogo(W.sv.nome);
        if (!W.sv.categoria) W.sv.categoria = c ? c.ramo : (W.d.ramos.length === 1 ? W.d.ramos[0] : 'Outros');
        if (c && !num(W.sv.duracao_min)) W.sv.duracao_min = String(c.min);
      },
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
      g: 'servicos', titulo: 'Seus serviços', semBotao: true,
      dica: () => temSite() ? 'Toque em Foto para colocar uma foto em cada serviço. Ela aparece no seu site.' : 'Confira a lista. Quer adicionar outro serviço?',
      html: d => '<div class="lista">' + d.servicos.map((s, i) => '<div class="it sv">' +
          (temSite() ? (s.foto_url ? '<img class="sv-foto" alt="" src="' + esc(s.foto_url) + '" onerror="lumiTrocarFoto(this)">' : '') : '') +
          '<div><b>' + esc(s.nome) + '</b><span>' + dur(num(s.duracao_min)) + ' · ' + brl(s.preco) + (s.categoria ? ' · ' + esc(s.categoria) : '') + '</span></div>' +
          '<div class="bts">' + (temSite() ? '<button type="button" data-ft="' + i + '">' + (s.foto_url ? 'Trocar foto' : '📷 Foto') + '</button>' : '') +
          '<button type="button" data-ed="' + i + '">Editar</button><button type="button" data-rm="' + i + '" aria-label="Remover ' + esc(s.nome) + '">Remover</button></div></div>').join('') + '</div>' +
        '<p class="hint" style="margin:0 0 8px">Quer adicionar outro serviço?</p>' +
        '<div class="opts g2">' + opt('sim', 'Criar um serviço meu', false, 'com o nome que quiser') + opt('cat', 'Escolher da lista', false, 'por ramo') + '</div>' +
        '<button type="button" class="go" data-v="nao" style="width:100%;margin-top:12px">Pronto, continuar</button>' +
        '<input type="file" accept="image/*" data-arq hidden>',
      tocar: (d, v) => {
        if (v === 'sim') { novoServico(-1); return 'ir:svNome'; }
        if (v === 'cat') return 'ir:' + (d.ramos.length ? 'catalogo' : 'ramos');
        if (!d.servicos.length) return 'erro:Cadastre pelo menos um serviço.';
        return 'avancar';
      },
      extra: (d, el) => {
        el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { d.servicos.splice(+b.dataset.rm, 1); if (!d.servicos.length) { novoServico(-1); irPara('svNome', true); } else desenhar(); });
        el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { novoServico(+b.dataset.ed); irPara('svNome'); });
        const arq = el.querySelector('[data-arq]');
        el.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { arq.dataset.i = b.dataset.ft; arq.value = ''; arq.click(); });
        arq.onchange = async () => {
          const f = arq.files && arq.files[0], s = d.servicos[+arq.dataset.i];
          if (!f || !s) return;
          carregando(true, 'Enviando a foto de ' + s.nome + '...');
          try {
            const r = await api('enviarFoto', { tipo: 'servico', base64: await reduzirFoto(f, 1200) });
            s.foto_url = r.url;
            carregando(false);
            toast('Foto colocada. Toque em "Pronto, continuar" e confirme para salvar.', 4500);
            desenhar();
          } catch (e) { carregando(false); if (e.tipo !== 'sessao') mostrarErro(e.message); }
        };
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
      prox: d => d.cupomLigado ? 'cupLista' : 'aniv'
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
      html: d => '<div class="opts g4">' + [5, 10, 15, 20].map(p => opt(p, p + '%', d.anivPct === p)).join('') + '</div>',
      tocar: (d, v) => { d.anivPct = +v; return 'avancar'; },
      prox: () => depoisDe('cupons')
    },
    sinal: {
      g: 'sinal', titulo: 'Quer cobrar um sinal no Pix para garantir o horário?',
      dica: 'A cliente vê a sua chave Pix, paga e anexa o comprovante na hora de agendar. O valor é descontado no dia.',
      html: d => simNao(d.sinal), tocar: (d, v) => { d.sinal = v === 'sim'; return 'avancar'; },
      prox: d => d.sinal ? 'sinalValor' : depoisDe('sinal')
    },
    sinalValor: {
      g: 'sinal', titulo: 'Qual o valor do sinal?', dica: 'O mesmo valor para todos os serviços. Se o serviço custar menos, o sinal fica igual ao preço.',
      html: d => '<div class="opts g4">' + [20, 30, 50].map(v => opt(v, 'R$ ' + v, num(d.sinalValor) === v)).join('') + '</div>' +
        '<div class="f" style="margin-top:12px"><label>Outro valor (R$)<input class="inp" type="text" inputmode="decimal" data-k="outro" placeholder="Ex.: 40" value="' + ([20, 30, 50].indexOf(num(d.sinalValor)) < 0 && d.sinalValor ? esc(String(d.sinalValor).replace('.', ',')) : '') + '"></label></div>',
      tocar: (d, v) => { d.sinalValor = +v; return 'avancar'; },
      ler: (d, el) => { const o = num(el.querySelector('[data-k=outro]').value); if (o) d.sinalValor = o; },
      erro: d => num(d.sinalValor) > 0 ? '' : 'Escolha ou digite o valor do sinal.',
      prox: () => 'sinalPix'
    },
    sinalPix: {
      g: 'sinal', titulo: 'Qual a sua chave Pix?', dica: 'A cliente copia essa chave para pagar. Confira com cuidado.',
      html: d => '<div class="f"><label>Chave Pix<input class="inp" type="text" data-k="pix" maxlength="120" autocapitalize="none" placeholder="CPF, celular, e-mail ou chave aleatória" value="' + esc(d.sinalPix) + '"></label>' +
        '<label>Nome de quem recebe<input class="inp" type="text" data-k="tit" maxlength="80" placeholder="Como aparece no Pix" value="' + esc(d.sinalTitular) + '"></label></div>',
      ler: (d, el) => { d.sinalPix = el.querySelector('[data-k=pix]').value.trim(); d.sinalTitular = el.querySelector('[data-k=tit]').value.trim(); },
      erro: d => d.sinalPix.length >= 5 ? '' : 'Digite a chave Pix.',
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
      dica: 'O link vai junto no lembrete da véspera, conforme o serviço agendado. A cliente responde uma vez para cada tipo de serviço (cílios ou sobrancelha). Nos próximos horários, o lembrete diz que você já tem a ficha e manda o link para ela conferir ou mudar.',
      html: d => simNao(d.anaLigada), tocar: (d, v) => { d.anaLigada = v === 'sim'; return 'avancar'; },
      prox: d => d.anaLigada ? proxAna(d, '') : 'resumo'
    },
    ana_cilios: perguntasAna('cilios'),
    ana_sobrancelha: perguntasAna('sobrancelha'),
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

  function novoServico(i) {
    W.svIdx = i;
    W.sv = i >= 0 ? Object.assign({}, W.d.servicos[i]) : { nome: '', categoria: '', duracao_min: '', preco: '', foto_url: '' };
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
    if (t || g === 'sinal') L.push(['Sinal no Pix', d.sinal ? brl(d.sinalValor) + ' · ' + esc(d.sinalPix) : 'Sem sinal']);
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
    if ((t || g === 'visual') && ME.estabelecimento.plano === 'basico') L.push(['Cor', (CORES[d.cor] || CORES.grafite)[2]]);
    if ((t || g === 'visual') && ME.estabelecimento.plano !== 'basico') {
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
    $('wCaixa').innerHTML = '<div class="wq"><h2>' + esc(tit) + '</h2>' + (q.dica ? '<p class="hint">' + esc(typeof q.dica === 'function' ? q.dica() : q.dica) + '</p>' : '<div style="height:16px"></div>') +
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
    if (q.limparHistorico) { while (W.hist.length && /^(sv|catalogo|precos)/.test(W.hist[W.hist.length - 1])) W.hist.pop(); irPara(p, true); return; }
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
      if (t || g === 'sinal') Object.assign(cfg, d.sinal ? { sinal_ligado: 'sim', sinal_valor: num(d.sinalValor), sinal_pix: d.sinalPix, sinal_titular: d.sinalTitular } : { sinal_ligado: 'nao' });
      if (t || g === 'cupons') Object.assign(cfg, { aniversario_ligado: d.aniv ? 'sim' : 'nao', aniversario_pct: d.anivPct });
      if (t || g === 'avaliacao') Object.assign(cfg, d.avaliacao ? { avaliacao_ligada: 'sim', avaliacao_perguntas: d.perguntas.join(',') } : { avaliacao_ligada: 'nao' });
      if (g === 'anamnese') {
        // Lista com todas as perguntas é guardada vazia (= todas), assim perguntas novas entram sozinhas
        const perg = {};
        Object.keys(d.anaPerg).forEach(tp => { perg[tp] = d.anaPerg[tp].length >= FX.perguntasDaCliente(tp).length ? [] : d.anaPerg[tp]; });
        Object.assign(cfg, { anamnese_ligada: d.anaLigada ? 'sim' : 'nao', anamnese_perguntas: JSON.stringify(perg) });
      }
      if (t) cfg.configurado = 'sim';
      if (Object.keys(cfg).length) await api('salvarConfig', { config: cfg });
      const perfil = {};
      if (t || g === 'studio') Object.assign(perfil, { nome_studio: d.nomeStudio, nome_pessoa: d.nomePessoa });
      if ((t || g === 'visual') && ME.estabelecimento.plano === 'basico') perfil.cor = d.cor;
      if ((t || g === 'visual') && ME.estabelecimento.plano !== 'basico' && d.modelo) Object.assign(perfil, { modelo: d.modelo, cor: d.corSite });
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
    ['hoje', 'semana', 'clientes', 'financas', 'ajustes'].forEach(x => $('t' + x[0].toUpperCase() + x.slice(1)).classList.toggle('on', x === t));
    if (t === 'hoje') desenharHoje();
    if (t === 'semana') desenharSemana();
    if (t === 'clientes') desenharClientes();
    if (t === 'financas') desenharFinancas();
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
    if (p.aviso) h += '<div class="aviso' + (p.situacao === 'bloqueado' || p.situacao === 'atrasado' ? ' r' : '') + '">' + esc(p.aviso) + (p.valor ? ' Valor: ' + brl(p.valor) + '.' : '') + '</div>';
    else if (e.status === 'teste' && e.fim_teste) h += '<div class="aviso g">Teste grátis até ' + fmtDMA(e.fim_teste) + '.</div>';
    if (temSite() && !temModelo()) h += '<div class="aviso g">Seu plano tem site próprio! Escolha o modelo do seu site. <button type="button" class="lnk" id="avModelo" style="min-height:auto;padding:0;color:inherit;font-weight:600">Escolher agora</button></div>';
    if (ME.avaliacoes_baixas) h += '<div class="aviso r">' + ME.avaliacoes_baixas + ' avaliação(ões) com nota baixa. Vale chamar a cliente para entender o que houve. <button type="button" class="lnk" id="avAval" style="min-height:auto;padding:0;color:inherit;font-weight:600">Ver avaliações</button></div>';
    else if (ME.avaliacoes_novas) h += '<div class="aviso g">' + ME.avaliacoes_novas + ' avaliação(ões) nova(s) das suas clientes ⭐ <button type="button" class="lnk" id="avAval" style="min-height:auto;padding:0;color:inherit;font-weight:600">Ver agora</button></div>';
    $('avisos').innerHTML = h;
    if ($('avModelo')) $('avModelo').onclick = () => desenharMeuSite();
    if ($('avAval')) $('avAval').onclick = () => abrirAvaliacoes();
  }

  function cartaoAg(a, mostrarDia) {
    const x = a.status === 'cancelado' || a.status === 'faltou';
    return '<button type="button" class="ag' + (x ? ' x' : '') + '" data-ag="' + esc(a.id_agendamento) + '">' +
      '<div class="h">' + esc(a.hora) + '<small>' + (mostrarDia ? fmtDM(a.data) : dur(num(a.duracao_min))) + '</small></div>' +
      '<b>' + esc(a.cliente_nome) + '</b>' +
      '<span>' + (num(a.cliente_faltas) ? '<span class="falta" title="Esta cliente já faltou ' + num(a.cliente_faltas) + ' vez(es)">faltou ' + num(a.cliente_faltas) + 'x</span>' : '') + esc(a.servico_nome) + (num(a.sinal_valor) ? ' · sinal ' + brl(a.sinal_valor) : '') + '</span>' +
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
    $('stats').innerHTML = htmlResumoDia(dia, doDia) +
      '<div class="mini"><div class="stat"><span>Esta semana</span><b>' + brl(soma(semana)) + '</b><small>' + semana.filter(valido).length + ' cliente(s)</small></div>' +
      '<div class="stat"><span>' + nomeMes(dia).replace(/^./, c => c.toUpperCase()) + '</span><b>' + brl(mes.faturamento_previsto.mes) + '</b><small>' + mes.total_atendimentos.mes + ' cliente(s)</small></div></div>';
    if ($('btIniciar')) $('btIniciar').onclick = () => abrirAtendimentos(doDia);
    if (dia === h) desenharLembretes();
    $('agDia').innerHTML = doDia.length ? doDia.map(a => cartaoAg(a)).join('') : '<div class="empty">' + fechadoOuLivre(dia) + '</div>';
    ligarCartoes($('agDia'), doDia);
    const an = mes.aniversariantes || [];
    $('anivs').innerHTML = an.length ? an.map(c => '<div class="aniv"><div class="d">' + pad(c.dia) + '</div><div><b>' + esc(c.nome) + '</b><span>' + fone(c.whatsapp) + '</span></div>' +
      '<a href="' + esc(wa(c.whatsapp, mensagemAniversario(c))) + '" target="_blank" rel="noopener">Parabéns</a></div>').join('')
      : '<div class="empty">Nenhuma cliente faz aniversário neste mês.</div>';
    if (mes.pagamento && dia.slice(0, 7) === h.slice(0, 7)) { P.pagamento = mes.pagamento; desenharAvisos(); }
  }

  /** Cartão escuro do topo: saudação, quanto entra no dia e a próxima cliente. */
  function htmlResumoDia(dia, doDia) {
    const agora = new Date(), h = hoje(), hr = agora.getHours();
    const saud = (hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + esc(primeiroNome(ME.estabelecimento.nome_pessoa));
    const validos = doDia.filter(valido);
    const feitos = doDia.filter(a => a.status === 'concluido').length;
    const minAgora = agora.getHours() * 60 + agora.getMinutes();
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
      (prox ? '<div class="prox"><div class="h">' + esc(prox.hora) + '</div><div><span>Próxima' + (quando ? ' · ' + quando : '') + '</span><b>' + esc(prox.cliente_nome) + ' · ' + esc(prox.servico_nome) + '</b></div></div>' : '') +
      (dia === h && doDia.some(a => a.status === 'confirmado') ? '<button type="button" class="iniciar" id="btIniciar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>Iniciar atendimentos</button>' : '') +
      '</div>';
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
      a.servico_nome + ', ' + fmtDia(a.data) + ' às ' + a.hora + '. Qualquer imprevisto, me avise por aqui. Até lá! ✨' + linhaAnamnese(a);
    const linhas = [
      ['Quando', fmtDia(a.data) + ', ' + a.hora],
      ['Serviço', a.servico_nome + ' · ' + dur(num(a.duracao_min))],
      ['Valor', brl(a.valor_final) + (a.cupom ? ' (cupom ' + a.cupom + ', ' + num(a.desconto_pct) + '%)' : '')],
      ...(num(a.sinal_valor) ? [['Sinal pago no Pix', brl(a.sinal_valor)], ['Cobrar no dia', brl(num(a.valor_final) - num(a.sinal_valor))]] : []),
      ['WhatsApp', fone(a.cliente_whatsapp)],
      ['Código', a.codigo],
      ['Situação', STATUS[a.status] || a.status]
    ];
    if (a.observacao) linhas.push(['Obs.', a.observacao]);
    let acoes = '';
    if (a.status === 'confirmado') {
      acoes = '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, lembrete)) + '" target="_blank" rel="noopener">Enviar lembrete no WhatsApp</a>' +
        '<button class="go" data-iniciar>Iniciar atendimento</button>' +
        '<div class="acts g2"><button class="btn" data-finalizar>✓ Finalizar</button><button class="btn" data-st="faltou">Cliente faltou</button></div>' +
        '<button class="btn red" data-cancelar>Cancelar horário</button>';
    } else {
      acoes = '<a class="btn wa" href="' + esc(wa(a.cliente_whatsapp, 'Oi, ' + primeiroNome(a.cliente_nome) + '!')) + '" target="_blank" rel="noopener">Chamar no WhatsApp</a>' +
        (a.status !== 'cancelado' ? '<button class="btn" data-st="confirmado">Desfazer (voltar para confirmado)</button>' : '');
    }
    const alerta = num(a.cliente_faltas) ? '<p class="obs" style="margin:10px 0 0">Esta cliente já faltou ' + num(a.cliente_faltas) + ' vez(es). Vale mandar o lembrete.</p>' : '';
    abrirSheet('<h3>' + esc(a.cliente_nome) + '</h3>' + alerta + '<div class="res" style="margin-top:8px">' +
      linhas.map(l => '<div><span>' + l[0] + '</span><b>' + esc(l[1]) + '</b></div>').join('') + '</div>' +
      (a.comprovante_id ? '<button class="btn" data-comp style="width:100%;margin-top:12px">Ver comprovante do sinal</button>' : '') +
      '<div class="acts">' + acoes + (a.anamnese ? '<button class="btn" data-anamnese>Ficha de anamnese' + tagAnamnese(a) + '</button>' : '') + '<button class="btn" data-ficha>Ficha da cliente</button><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    if (el.querySelector('[data-comp]')) el.querySelector('[data-comp]').onclick = () => verFotoPrivada(a.comprovante_id, 'Comprovante do sinal · ' + a.cliente_nome);
    el.querySelector('[data-ficha]').onclick = () => abrirFicha(a.cliente_whatsapp);
    if (el.querySelector('[data-anamnese]')) el.querySelector('[data-anamnese]').onclick = () => abrirAnamnese(a.cliente_whatsapp, { nome: a.cliente_nome, ag: a });
    if (el.querySelector('[data-iniciar]')) el.querySelector('[data-iniciar]').onclick = () => { fecharSheet(); abrirAtendimentos([a], true); };
    if (el.querySelector('[data-finalizar]')) el.querySelector('[data-finalizar]').onclick = () => finalizar(a, () => { fecharSheet(); limparCache(); trocarAba(P.tab); });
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
    $('rCupons').textContent = (sim(c.cupom_ligado) && (ME.cupons || []).length ? 'Ligado · ' + ME.cupons.map(x => x.codigo).join(', ') : 'Sem cupom') + (d.aniv ? ' · aniversário ' + d.anivPct + '%' : '');
    $('rSinal').textContent = d.sinal ? brl(d.sinalValor) + ' · ' + d.sinalPix : 'Sem sinal';
    $('rAnamnese').textContent = anaLigada() ? 'Online ligada · ' + d.anaTipos.map(tp => NOME_TIPO[tp].toLowerCase()).join(' e ') : 'Baixe as fichas prontas de cílios e sobrancelha';
    $('rTema').textContent = NOMES_TEMA[temaAtual()];
    $('rAvaliacoes').textContent = d.avaliacao ? d.perguntas.length + ' pergunta(s)' + (ME.avaliacoes_novas ? ' · ' + ME.avaliacoes_novas + ' nova(s)' : '') : 'Desligadas';
    const ct = ME.conta || {};
    $('rConta').textContent = [ct.login ? '@' + ct.login : '', ct.email || 'Sem e-mail (coloque para recuperar a senha)'].filter(Boolean).join(' · ');
    $('miVisual').hidden = e.plano !== 'basico';
    $('btSite').hidden = !temSite();
    $('rStudio').textContent = e.nome_studio + ' · ' + e.nome_pessoa;
    $('rSite').textContent = resumoSite();
    $('rVisual').textContent = (CORES[e.cor] || CORES.grafite)[2];
    $('rContato').textContent = fone(e.whatsapp_studio || e.telefone) + (e.endereco ? ' · ' + e.endereco : '');
    const p = ME.pagamento || {};
    const sit = { em_dia: 'Em dia', vence_hoje: 'Vence hoje', atrasado: 'Atrasado', bloqueado: 'Link pausado' }[p.situacao] || '';
    $('plano').innerHTML = '<b>Plano ' + (e.plano === 'completo' ? 'Completo' : 'Básico') + '</b>' +
      (e.status === 'vitalicio' ? '<span>Plano vitalício · sem mensalidade 💛</span>' : '<span>' + brl(e.valor_mensal) + ' por mês</span>') +
      (e.status === 'teste' && e.fim_teste ? '<span>Teste grátis até ' + fmtDMA(e.fim_teste) + '</span>' : '') +
      (p.proximo_vencimento ? '<span>Próximo vencimento: ' + fmtDMA(p.proximo_vencimento) + (sit ? ' · ' + sit : '') + '</span>' : '');
  }
  document.querySelectorAll('.mi[data-g]').forEach(b => b.addEventListener('click', () => abrirAssistente(b.dataset.g, false)));
  $('btSenha').onclick = () => abrirTrocaSenha(false);
  $('btConta').onclick = () => abrirConta();
  $('btAvaliacoes').onclick = () => abrirAvaliacoes();
  $('btAnamnese').onclick = () => abrirHubAnamnese();
  $('btTema').onclick = () => escolherTema();
  $('btSair').onclick = async () => {
    carregando(true, 'Saindo...');
    try { await api('sair'); } catch (e) { /* sai mesmo assim */ }
    carregando(false);
    TOKEN = ''; ME = null; limparCache(); LOCAL.apagar();
    P.tab = 'hoje'; P.dia = hoje(); P.semana = segundaDe(hoje());
    guardaToken.apagar('lumi_token');
    $('tNome').textContent = 'Lumi Agenda'; $('tSub').textContent = 'Painel do studio'; $('mono').textContent = 'L';
    $('sNome').textContent = 'Seu studio'; $('sMono').textContent = 'L';
    document.documentElement.style.removeProperty('--brand');
    mostrar('vEntrar');
  };

  // ---------------------------------------------------------------
  // 10b. Meu site (plano Completo): cor, foto, textos e fotos dos trabalhos
  //      Tudo é salvo na hora e aparece no site do studio.
  // ---------------------------------------------------------------
  const NOMES_MODELOS = { delicado: 'Delicado', luxo: 'Luxo', moderno: 'Moderno', requinte: 'Requinte' };
  const DESC_MODELOS = { delicado: 'suave e acolhedor, tons claros', luxo: 'elegante, fundo escuro com dourado', moderno: 'colorido, alegre e marcante', requinte: 'creme com dourado e letra cursiva, estilo papelaria fina' };
  // Prévia: abre o modelo com os dados do studio, mesmo antes de salvar a escolha
  const linkPrevia = m => String(ME.link_agendamento).replace(/\/\?s=/, '/' + m + '/?previa=1&s=');
  // As mesmas paletas dos modelos (pasta delicado/, luxo/ e moderno/ do site)
  const PALETAS_SITE = {
    delicado: [['rose', 'Rosé', '#c46b7d'], ['lavanda', 'Lavanda', '#8a6cc4'], ['pessego', 'Pêssego', '#cf774b'], ['salvia', 'Sálvia', '#6c8c67'], ['azul-bebe', 'Azul bebê', '#5b86b8'], ['champanhe', 'Champanhe', '#a9854f']],
    luxo: [['ouro', 'Ouro', '#0e0c0a', '#c9a45c'], ['rose-gold', 'Rosé gold', '#120d0d', '#d4a08c'], ['esmeralda', 'Esmeralda', '#0a1914', '#c9a45c'], ['vinho', 'Vinho', '#190a0f', '#d1a866'], ['prata', 'Prata', '#0c111b', '#c3cede']],
    moderno: [['turquesa', 'Turquesa', '#00a0a8', '#ffd21f'], ['pink', 'Pink', '#ff2e7e', '#ffd21f'], ['cobalto', 'Cobalto', '#2b3dff', '#c8ff3d'], ['laranja', 'Laranja', '#ff5a1f', '#ffe14d'], ['roxo', 'Roxo', '#6c2bff', '#c8ff3d']],
    requinte: [['dourado', 'Dourado', '#f7ebe1', '#a8733d'], ['rose-gold', 'Rosé gold', '#f8e9e6', '#b27464'], ['champanhe', 'Champanhe', '#f6f0e4', '#a3843f'], ['perola', 'Pérola', '#f7f5f2', '#98805a'], ['cacau', 'Cacau', '#f3e6dc', '#925d39']]
  };
  const MAX_FOTOS = 12;
  // Foto do Google Drive: se um endereço falhar, tenta o outro
  window.lumiTrocarFoto = function (img) {
    const m = String(img.src).match(/\/d\/([\w-]+)/);
    if (m && !img.dataset.tentou) { img.dataset.tentou = '1'; img.src = 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800'; }
  };
  const temSite = () => ME && ME.estabelecimento.plano !== 'basico';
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

  function desenharMeuSite() {
    // Guarda o que já foi digitado e a posição da tela, para nada se perder ao redesenhar
    const aberto = !!$('msFrase');
    const rascunho = aberto ? { frase: $('msFrase').value, sobre: $('msSobre').value, insta: $('msInsta').value, rolagem: $('sheetIn').scrollTop, leg: {} } : null;
    if (aberto) document.querySelectorAll('[data-leg]').forEach(i => { rascunho.leg[i.dataset.url] = i.value; });
    const e = ME.estabelecimento, c = ME.config || {}, gal = ME.galeria || [], cor = corDoSite();
    const foto = c.foto_profissional;
    abrirSheet('<h3>Meu site</h3><p class="hint">O que você muda aqui aparece no seu site na hora.</p>' +
      '<a class="ms-bt" href="' + esc(ME.link_agendamento) + '" target="_blank" rel="noopener">Ver meu site ↗</a>' +

      '<div class="ms-sec"><h4>Modelo do site</h4><p class="hint" style="margin:0">' + (temModelo() ? 'Você está usando o ' + esc(NOMES_MODELOS[e.modelo]) + '. Pode trocar quando quiser.' : 'Escolha um modelo para o seu site aparecer.') + '</p>' +
      '<div class="opts" style="margin-top:8px">' + Object.keys(NOMES_MODELOS).map(m => '<div style="display:flex;gap:8px;align-items:stretch"><button type="button" class="opt' + (e.modelo === m ? ' on' : '') + '" style="flex:1" data-modelo="' + m + '">' + NOMES_MODELOS[m] + '<small>' + DESC_MODELOS[m] + '</small></button>' +
        '<a class="ms-bt" style="min-height:auto" href="' + esc(linkPrevia(m)) + '" target="_blank" rel="noopener">Ver ↗</a></div>').join('') + '</div></div>' +

      (temModelo() ? '<div class="ms-sec"><h4>Cor do site</h4><p class="hint" style="margin:0">' + esc(cor[1]) + '</p><div class="ms-cores">' +
      paletasDoModelo().map(p => '<button type="button" class="ms-cor' + (p[0] === cor[0] ? ' on' : '') + '" data-cor="' + p[0] + '" title="' + esc(p[1]) + '" aria-label="' + esc(p[1]) + '" style="background:' + fundoCor(p) + '"></button>').join('') + '</div></div>' : '') +

      '<div class="ms-sec"><h4>Sua foto</h4><p class="hint" style="margin:0">Aparece no destaque do site. Prefira uma foto de rosto, com boa luz.</p><div class="ms-foto">' +
      '<div class="ph">' + (foto ? '<img src="' + esc(foto) + '" alt="" onerror="lumiTrocarFoto(this)">' : '📷') + '</div>' +
      '<div class="ms-bts"><label class="ms-bt pri">' + (foto ? 'Trocar foto' : 'Escolher foto') + '<input type="file" accept="image/*" id="msFoto"></label>' +
      (foto ? '<button type="button" class="ms-bt" id="msTirarFoto">Tirar foto</button>' : '') + '</div></div></div>' +

      '<div class="ms-sec"><h4>Textos</h4><div class="f" style="margin-top:8px">' +
      '<label>Frase de destaque (título do site)<input class="inp" id="msFrase" maxlength="70" placeholder="Ex.: Leveza no olhar, cuidado em cada fio." value="' + esc(c.frase_destaque || '') + '"></label>' +
      '<label>Sobre você<textarea class="inp" id="msSobre" maxlength="900" placeholder="Uma frase por linha. Ex.: Atendo uma cliente por vez.">' + esc(c.sobre || '') + '</textarea></label>' +
      '<p class="ms-conta" style="margin:-6px 0 0">Cada linha vira um parágrafo (ou um item, nos modelos Luxo, Moderno e Requinte). Use de 2 a 4 linhas.</p>' +
      '<label>Instagram<input class="inp" id="msInsta" placeholder="@seustudio" value="' + esc(c.instagram || '') + '"></label>' +
      '<button type="button" class="go" id="msSalvarTextos">Salvar textos</button></div></div>' +

      '<div class="ms-sec"><h4>Fotos dos trabalhos</h4><p class="hint" style="margin:0">Até ' + MAX_FOTOS + ' fotos. A legenda é opcional (ex.: Volume brasileiro).</p>' +
      (gal.length ? '<div class="ms-gal">' + gal.map((g, i) => '<div class="ms-it"><div class="ft"><img src="' + esc(g.url) + '" alt="" loading="lazy" onerror="lumiTrocarFoto(this)"><button type="button" data-tirar="' + i + '" aria-label="Tirar esta foto">×</button></div><input data-leg="' + i + '" data-url="' + esc(g.url) + '" maxlength="40" placeholder="Legenda" value="' + esc(g.legenda || '') + '"></div>').join('') + '</div>' : '<div class="empty" style="margin:10px 0">Nenhuma foto ainda.</div>') +
      '<div class="ms-bts">' + (gal.length < MAX_FOTOS ? '<label class="ms-bt pri">+ Adicionar fotos<input type="file" accept="image/*" multiple id="msGaleria"></label>' : '') +
      (gal.length ? '<button type="button" class="ms-bt" id="msSalvarLegendas">Salvar legendas</button>' : '') + '</div></div>' +

      '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');

    const el = $('sheetIn');
    if (rascunho) {
      $('msFrase').value = rascunho.frase; $('msSobre').value = rascunho.sobre; $('msInsta').value = rascunho.insta;
      el.querySelectorAll('[data-leg]').forEach(i => { if (i.dataset.url in rascunho.leg) i.value = rascunho.leg[i.dataset.url]; });
      el.scrollTop = rascunho.rolagem;
    }
    el.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => salvarCorSite(b.dataset.cor));
    el.querySelectorAll('[data-modelo]').forEach(b => b.onclick = () => salvarModeloSite(b.dataset.modelo));
    $('msFoto').onchange = ev => { const f = ev.target.files[0]; if (f) enviarFotoPerfil(f); };
    if ($('msTirarFoto')) $('msTirarFoto').onclick = () => salvarConfigSite({ foto_profissional: '' }, 'Foto retirada.');
    $('msSalvarTextos').onclick = () => salvarConfigSite({
      frase_destaque: $('msFrase').value.trim(), sobre: $('msSobre').value.trim(),
      instagram: $('msInsta').value.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '@').replace(/\/+$/, '')
    }, 'Textos salvos ✓');
    if ($('msGaleria')) $('msGaleria').onchange = ev => adicionarFotos(Array.from(ev.target.files || []));
    if ($('msSalvarLegendas')) $('msSalvarLegendas').onclick = () => salvarGaleriaSite(lerLegendas(ME.galeria || []), 'Legendas salvas ✓');
    el.querySelectorAll('[data-tirar]').forEach(b => b.onclick = () => {
      const lista = lerLegendas(ME.galeria || []).filter((_, i) => i !== +b.dataset.tirar);
      salvarGaleriaSite(lista, 'Foto retirada.');
    });
  }

  // Guarda as legendas que já foram digitadas antes de qualquer outra mudança
  function lerLegendas(lista) {
    return lista.map((g, i) => { const inp = document.querySelector('[data-leg="' + i + '"]'); return { id_foto: g.id_foto, url: g.url, legenda: inp ? inp.value.trim() : (g.legenda || '') }; });
  }

  async function salvarModeloSite(modelo) {
    if (modelo === ME.estabelecimento.modelo) return;
    const cores = PALETAS_SITE[modelo] || [];
    const cor = cores.some(p => p[0] === ME.estabelecimento.cor) ? ME.estabelecimento.cor : cores[0][0];
    carregando(true, 'Trocando o modelo...');
    try {
      const r = await api('salvarPerfil', { perfil: { modelo: modelo, cor: cor } });
      ME.estabelecimento = r.estabelecimento;
      carregando(false); toast('Seu site agora usa o modelo ' + NOMES_MODELOS[modelo] + ' ✓');
      desenharMeuSite(); desenharAjustes(); desenharAvisos();
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  async function salvarCorSite(cor) {
    carregando(true, 'Trocando a cor...');
    try {
      const r = await api('salvarPerfil', { perfil: { cor: cor } });
      ME.estabelecimento = r.estabelecimento;
      carregando(false); toast('Cor do site trocada ✓');
      desenharMeuSite(); desenharAjustes();
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  async function salvarConfigSite(campos, msg) {
    carregando(true, 'Salvando...');
    try {
      const r = await api('salvarConfig', { config: campos });
      ME.config = r.config;
      // Os campos salvos passam a mostrar o valor guardado (ex.: link do Instagram vira @nome)
      if ('frase_destaque' in campos && $('msFrase')) { $('msFrase').value = ME.config.frase_destaque || ''; $('msSobre').value = ME.config.sobre || ''; $('msInsta').value = ME.config.instagram || ''; }
      carregando(false); toast(msg);
      desenharMeuSite(); desenharAjustes();
      return true;
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); return false; }
  }

  async function salvarGaleriaSite(lista, msg) {
    carregando(true, 'Salvando...');
    try {
      const r = await api('salvarGaleria', { fotos: lista });
      ME.galeria = r.galeria;
      carregando(false); if (msg) toast(msg);
      desenharMeuSite(); desenharAjustes();
      return true;
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); return false; }
  }

  async function enviarFotoPerfil(arquivo) {
    carregando(true, 'Enviando sua foto...');
    try {
      const base64 = await reduzirFoto(arquivo, 1400);
      const r = await api('enviarFoto', { tipo: 'perfil', base64: base64 });
      carregando(false);
      await salvarConfigSite({ foto_profissional: r.url }, 'Foto salva ✓');
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  async function adicionarFotos(arquivos) {
    const lista = lerLegendas(ME.galeria || []);
    const vagas = MAX_FOTOS - lista.length;
    if (arquivos.length > vagas) toast('Cabem só mais ' + vagas + ' foto(s). As outras ficaram de fora.', 5000);
    const escolhidas = arquivos.slice(0, Math.max(0, vagas));
    if (!escolhidas.length) return;
    let enviadas = 0;
    try {
      for (const arq of escolhidas) {
        carregando(true, 'Enviando foto ' + (enviadas + 1) + ' de ' + escolhidas.length + '...');
        const base64 = await reduzirFoto(arq, 1600);
        const r = await api('enviarFoto', { tipo: 'trabalho', base64: base64 });
        lista.push({ url: r.url, legenda: '' });
        enviadas++;
      }
    } catch (e) {
      carregando(false);
      if (e.tipo !== 'sessao') toast(e.message, 5000);
      if (!enviadas) return;
    }
    await salvarGaleriaSite(lista, enviadas === 1 ? 'Foto adicionada ✓' : enviadas + ' fotos adicionadas ✓');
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
  // 12. BETA: atendimentos em sequência, lembretes, clientes,
  //     finanças, avaliações e conta
  // ---------------------------------------------------------------
  const estrelas = m => { const n = Math.round(num(m)); return '<span class="estrelas" aria-label="' + String(num(m)).replace('.', ',') + ' de 5">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>'; };
  const iniciais = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  const tagStatus = s => '<span class="st ' + esc(s) + '">' + (STATUS[s] || esc(s)) + '</span>';

  function mensagemAniversario(c) {
    const cfg = ME.config, nome = primeiroNome(c.nome), studio = ME.estabelecimento.nome_studio;
    if (sim(cfg.aniversario_ligado)) {
      return 'Feliz aniversário, ' + nome + '! 🎉 Todo o carinho do ' + studio + ' para você.\n\nDe presente, você ganhou ' + num(cfg.aniversario_pct || 10) +
        '% de desconto em qualquer serviço neste mês. É só usar o cupom PARABENS ao agendar: ' + ME.link_agendamento;
    }
    return 'Feliz aniversário, ' + nome + '! 🎉 Todo o carinho do ' + studio + ' para você. Que tal comemorar com um horário especial?';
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
      inn.innerHTML = '<h3>' + esc(titulo) + '</h3><img src="' + r.foto + '" alt="" style="width:100%;border-radius:16px;margin-top:12px;display:block">' +
        '<div class="acts"><button class="btn" data-fechar-foto>Fechar</button></div>';
    } catch (e) { if (e.tipo !== 'sessao') inn.innerHTML = '<h3>' + esc(titulo) + '</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="btn" data-fechar-foto>Fechar</button></div>'; }
  }

  // ---------- Lembretes de amanhã (um toque cada) ----------
  async function desenharLembretes() {
    const amanha = somaDias(hoje(), 1);
    let lista;
    try { lista = (await semanaDe(segundaDe(amanha))).filter(a => a.data === amanha && a.status === 'confirmado'); } catch (e) { return; }
    if (P.tab !== 'hoje' || P.dia !== hoje() || !lista.length || $('lembretes')) return;
    const studio = ME.estabelecimento.nome_studio;
    const texto = a => 'Oi, ' + primeiroNome(a.cliente_nome) + '! Passando para lembrar do seu horário amanhã no ' + studio + ': ' + a.servico_nome + ' às ' + a.hora +
      '. Se tiver algum imprevisto, me avise por aqui para eu liberar o horário. Até amanhã! ✨' + linhaAnamnese(a);
    const feitos = lista.filter(a => a.lembrete_em).length;
    $('stats').insertAdjacentHTML('beforeend', '<div class="lemb" id="lembretes"><div class="lh"><b>Lembretes de amanhã</b><span>' + feitos + ' de ' + lista.length + ' enviado(s)</span></div>' +
      lista.map(a => '<div class="li"><div><b>' + esc(a.hora) + ' · ' + esc(a.cliente_nome) + '</b><small>' + esc(a.servico_nome) + (a.anamnese && a.anamnese.link ? tagAnamnese(a) : '') + '</small></div>' +
        (a.lembrete_em ? '<em>Enviado ✓</em>' : '<a href="' + esc(wa(a.cliente_whatsapp, texto(a))) + '" target="_blank" rel="noopener" data-lemb="' + esc(a.id_agendamento) + '">Lembrar</a>') + '</div>').join('') + '</div>');
    $('lembretes').querySelectorAll('[data-lemb]').forEach(b => b.addEventListener('click', () => {
      const ag = lista.find(x => x.id_agendamento === b.dataset.lemb);
      if (ag) ag.lembrete_em = 'agora';
      api('marcarLembrete', { id_agendamento: b.dataset.lemb }).catch(() => {});
      setTimeout(() => { const em = document.createElement('em'); em.textContent = 'Enviado ✓'; b.replaceWith(em); }, 400);
    }));
  }

  // ---------- Atendimentos em sequência ----------
  const AT = { lista: [], i: 0, fotos: {}, links: {}, fichas: {} };

  function abrirAtendimentos(doDia, unico) {
    AT.lista = (unico ? doDia : doDia.filter(a => a.status !== 'cancelado')).slice().sort((a, b) => paraMin(a.hora) - paraMin(b.hora));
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
    const sinal = num(a.sinal_valor), cobrar = num(a.valor_final) - sinal;
    const f = AT.fotos[a.id_agendamento] || (AT.fotos[a.id_agendamento] = {});
    const tile = (tipo, rot) => '<label class="foto" data-tipo="' + tipo + '"><b>' + rot + '</b>' +
      (f[tipo] ? '<img src="' + f[tipo] + '" alt="Foto de ' + rot.toLowerCase() + '">' : a['foto_' + tipo] ? '<span>Foto salva ✓<br><small>toque para ver ou trocar</small></span>' :
        '<span><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5L16 6.5h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg>Tirar foto</span>') +
      '<input type="file" accept="image/*" capture="environment"></label>';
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
      '<h3>' + esc(a.cliente_nome) + '</h3><p>' + esc(a.servico_nome) + '</p>' +
      (num(a.cliente_faltas) ? '<span class="falta">já faltou ' + num(a.cliente_faltas) + 'x</span>' : '') + '</div>' +
      '<div class="at-sec"><div id="atFicha"><span class="hint" style="margin:0;font-size:14px">Carregando a ficha...</span></div>' + botaoAnamneseAt(a) + '</div>' +
      '<div class="at-sec"><div class="fotos">' + tile('antes', 'Antes') + tile('depois', 'Depois') + '</div>' +
      ((f.antes || a.foto_antes) && (f.depois || a.foto_depois) ? '<button class="btn" data-montagem style="width:100%;margin-top:10px">Montagem antes e depois para postar</button>' : '') + '</div>' +
      '<div class="at-sec at-val"><div><span>Valor do serviço</span><b>' + brl(a.valor_final) + '</b></div>' +
      (sinal ? '<div><span>Sinal pago no Pix</span><b>− ' + brl(sinal) + (a.comprovante_id ? ' <button class="lnk" data-comp style="min-height:auto;padding:0 0 0 6px;font-size:13px">ver</button>' : '') + '</b></div>' : '') +
      '<div class="cobrar"><span>' + (a.status === 'concluido' ? 'Cobrado da cliente' : 'Cobrar da cliente') + '</span><span>' + brl(a.status === 'concluido' && a.valor_recebido !== '' && a.valor_recebido != null ? num(a.valor_recebido) - sinal : cobrar) + '</span></div></div>' +
      '<div class="at-acts">' + acoes + '<button class="lnk" data-ficha>Ver ficha completa</button></div></div>';
    const c = $('atCorpo');
    if (a.status === 'confirmado' && !a.inicio_atendimento) { a.inicio_atendimento = 'agora'; api('iniciarAtendimento', { id_agendamento: a.id_agendamento }).catch(() => {}); }
    carregarFichaAt(a);
    carregarAnamneseAt(a);
    c.querySelectorAll('.foto').forEach(l => {
      const tipo = l.dataset.tipo, inp = l.querySelector('input');
      if (a['foto_' + tipo] && !f[tipo]) l.addEventListener('click', ev => {
        if (ev.target === inp) return;
        ev.preventDefault();
        abrirSheet('<h3>Foto de ' + tipo + '</h3><div class="acts"><button class="btn" data-ver>Ver foto</button><button class="go" data-trocar>Tirar outra</button><button class="lnk" data-fechar>Fechar</button></div>');
        $('sheetIn').querySelector('[data-ver]').onclick = () => verFotoPrivada(a['foto_' + tipo], 'Foto de ' + tipo + ' · ' + a.cliente_nome);
        $('sheetIn').querySelector('[data-trocar]').onclick = () => { fecharSheet(); inp.click(); };
      });
      inp.addEventListener('change', () => { if (inp.files && inp.files[0]) enviarFotoAt(a, tipo, inp.files[0]); });
    });
    const on = (sel, fn) => { const b = c.querySelector(sel); if (b) b.onclick = fn; };
    on('[data-comp]', () => verFotoPrivada(a.comprovante_id, 'Comprovante do sinal · ' + a.cliente_nome));
    on('[data-ficha]', () => abrirFicha(a.cliente_whatsapp));
    on('[data-anamnese]', () => abrirAnamnese(a.cliente_whatsapp, { nome: a.cliente_nome, ag: a }));
    on('[data-montagem]', () => montagemAntesDepois(a));
    on('[data-pular]', () => AT.unico ? sairAt() : irProxima());
    on('[data-prox]', () => AT.unico ? sairAt() : irProxima());
    on('[data-fin]', () => finalizar(a, r => { Object.assign(a, r.agendamento); if (r.link_avaliacao) AT.links[a.id_agendamento] = 'https://wa.me/' + r.whatsapp_cliente + '?text=' + encodeURIComponent(r.mensagem_avaliacao); desenharAt(); }));
    on('[data-faltou]', () => {
      abrirSheet('<h3>' + esc(primeiroNome(a.cliente_nome)) + ' faltou?</h3><p class="hint">O horário fica marcado como falta. Ela continua podendo agendar pelo link e, na próxima vez, recebe um recado educado lembrando de avisar com antecedência.</p>' +
        '<div class="acts"><button class="btn red" data-sim>Sim, marcar falta</button><button class="btn" data-fechar>Não, voltar</button></div>');
      $('sheetIn').querySelector('[data-sim]').onclick = async () => {
        carregando(true, 'Salvando...');
        try { await api('mudarStatusAgendamento', { id_agendamento: a.id_agendamento, status: 'faltou' }); a.status = 'faltou'; fecharSheet(); carregando(false); toast('Marcada como falta.'); AT.unico ? sairAt() : irProxima(); }
        catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
      };
    });
    on('[data-desfazer]', async () => {
      carregando(true, 'Salvando...');
      try { await api('mudarStatusAgendamento', { id_agendamento: a.id_agendamento, status: 'confirmado' }); a.status = 'confirmado'; carregando(false); desenharAt(); }
      catch (e) { carregando(false); if (e.tipo !== 'sessao') toast(e.message, 5000); }
    });
  }
  function sairAt() { limparCache(); abrirApp(); }

  async function carregarFichaAt(a) {
    const w = a.cliente_whatsapp;
    try {
      const r = AT.fichas[w] || (AT.fichas[w] = await api('fichaCliente', { whatsapp: w }));
      if (!$('atFicha') || AT.lista[AT.i] !== a) return;
      const anteriores = r.historico.filter(x => x.status === 'concluido' && x.id_agendamento !== a.id_agendamento);
      const ult = anteriores[0];
      $('atFicha').innerHTML = '<div class="at-val"><div><span>Visitas</span><b>' + (anteriores.length ? anteriores.length + ' atendimento(s)' : 'Primeira vez 🌟') + '</b></div>' +
        (ult ? '<div><span>Última vez</span><b>' + esc(fmtDMA(ult.data)) + ' · ' + esc(ult.servico_nome) + '</b></div>' : '') + '</div>' +
        (String(r.cliente.observacoes || '').trim() ? '<p class="obs" style="margin:10px 0 0;white-space:pre-line"><b>Observações:</b> ' + esc(r.cliente.observacoes) + '</p>' : '');
    } catch (e) { if ($('atFicha')) $('atFicha').innerHTML = ''; }
  }

  async function enviarFotoAt(a, tipo, arquivo) {
    const f = AT.fotos[a.id_agendamento];
    try {
      const b64 = await reduzirFoto(arquivo, 1200);
      f[tipo] = b64; desenharAt();
      carregando(true, 'Salvando a foto...');
      const r = await api('fotoAtendimento', { id_agendamento: a.id_agendamento, tipo: tipo, base64: b64 });
      a['foto_' + tipo] = r.id_arquivo;
      carregando(false); toast('Foto de ' + tipo + ' salva ✓');
      desenharAt();
    } catch (e) { carregando(false); delete f[tipo]; desenharAt(); if (e.tipo !== 'sessao') toast(e.message, 5000); }
  }

  /** Confirma o valor recebido e finaliza. Depois oferece mandar a avaliação no WhatsApp. */
  function finalizar(a, depois) {
    const sinal = num(a.sinal_valor);
    abrirSheet('<h3>Finalizar atendimento</h3><p class="hint">' + esc(a.cliente_nome) + ' · ' + esc(a.servico_nome) + '</p>' +
      '<div class="f"><label>Valor total do atendimento (R$)<input class="inp" id="finValor" type="text" inputmode="decimal" value="' + esc(String(num(a.valor_final).toFixed(2)).replace('.', ',')) + '"></label></div>' +
      (sinal ? '<p class="hint" style="margin:8px 0 0">Inclui o sinal de ' + brl(sinal) + ' já pago no Pix. Cobrar agora: <b>' + brl(num(a.valor_final) - sinal) + '</b>.</p>' : '') +
      '<p class="err" id="finErro" style="margin-top:8px"></p><div class="acts"><button class="go" data-ok>Finalizar</button><button class="lnk" data-fechar>Voltar</button></div>');
    $('sheetIn').querySelector('[data-ok]').onclick = async () => {
      const v = num(String($('finValor').value).replace(/[^\d,.-]/g, ''));
      if (!(v >= 0)) { $('finErro').textContent = 'Confira o valor.'; return; }
      carregando(true, 'Finalizando...');
      try {
        const r = await api('finalizarAtendimento', { id_agendamento: a.id_agendamento, valor_recebido: v });
        carregando(false); limparCache();
        if (r.link_avaliacao) {
          const link = 'https://wa.me/' + r.whatsapp_cliente + '?text=' + encodeURIComponent(r.mensagem_avaliacao);
          abrirSheet('<div class="fim"><div class="ok">✓</div><h3>Atendimento finalizado</h3><p class="hint">' + brl(v) + ' entrou no seu recebido.</p>' +
            '<p class="hint" style="margin-top:0">Peça a avaliação agora: o WhatsApp abre com a mensagem e o link prontos. É só tocar em Enviar.</p></div>' +
            '<div class="acts"><a class="btn wa" href="' + esc(link) + '" target="_blank" rel="noopener" data-env>Enviar avaliação no WhatsApp</a><button class="btn" data-cont>Continuar</button></div>');
          const seguir = () => { fecharSheet(); depois(r); };
          $('sheetIn').querySelector('[data-env]').addEventListener('click', () => setTimeout(seguir, 600));
          $('sheetIn').querySelector('[data-cont]').onclick = seguir;
        } else { fecharSheet(); toast('Atendimento finalizado. ' + brl(v) + ' no recebido.'); depois(r); }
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

  /** Junta antes e depois numa imagem com a moldura do studio, pronta para postar. */
  async function montagemAntesDepois(a) {
    carregando(true, 'Montando a imagem...');
    try {
      const f = AT.fotos[a.id_agendamento];
      for (const t of ['antes', 'depois']) if (!f[t]) f[t] = (await api('verFoto', { id_arquivo: a['foto_' + t] })).foto;
      const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
      const [ia, id] = await Promise.all([carregar(f.antes), carregar(f.depois)]);
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
      const x = cv.getContext('2d');
      const cor = (CORES[ME.estabelecimento.cor] || ['#17151c'])[0];
      x.fillStyle = cor; x.fillRect(0, 0, 1080, 1350);
      x.fillStyle = '#ffffff'; x.textAlign = 'center';
      x.font = '700 58px Outfit, sans-serif'; x.fillText(ME.estabelecimento.nome_studio, 540, 120);
      x.font = '400 34px Inter, sans-serif'; x.globalAlpha = .85; x.fillText(a.servico_nome, 540, 175); x.globalAlpha = 1;
      const cobrir = (img, dx, dy, w, h) => { const r = Math.max(w / img.width, h / img.height); const sw = w / r, sh = h / r; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, w, h); };
      const caixa = (img, dx, rot) => {
        x.save(); x.beginPath(); x.roundRect(dx, 240, 470, 940, 36); x.clip(); cobrir(img, dx, 240, 470, 940); x.restore();
        x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.roundRect(dx + 24, 264, rot === 'ANTES' ? 150 : 170, 56, 28); x.fill();
        x.fillStyle = '#fff'; x.font = '700 28px Inter, sans-serif'; x.textAlign = 'left'; x.fillText(rot, dx + 46, 302);
      };
      caixa(ia, 50, 'ANTES'); caixa(id, 560, 'DEPOIS');
      x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = '500 30px Inter, sans-serif'; x.globalAlpha = .85;
      x.fillText('Agende pelo link na bio', 540, 1270); x.globalAlpha = 1;
      const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .9));
      const arq = new File([blob], 'antes-e-depois.jpg', { type: 'image/jpeg' });
      carregando(false);
      const url = URL.createObjectURL(blob);
      abrirSheet('<h3>Antes e depois</h3><p class="hint">Só poste se a cliente deixar. No site, as fotos só aparecem quando ela autoriza na avaliação.</p><img src="' + url + '" alt="" style="width:100%;border-radius:16px;display:block">' +
        '<div class="acts">' + (navigator.canShare && navigator.canShare({ files: [arq] }) ? '<button class="go" data-share>Compartilhar</button>' : '') +
        '<a class="btn" href="' + url + '" download="antes-e-depois.jpg">Baixar imagem</a><button class="lnk" data-fechar>Fechar</button></div>');
      const sb = $('sheetIn').querySelector('[data-share]');
      if (sb) sb.onclick = () => navigator.share({ files: [arq], title: ME.estabelecimento.nome_studio }).catch(() => {});
    } catch (e) { carregando(false); if (e.tipo !== 'sessao') toast('Não consegui montar a imagem. ' + (e.message || ''), 5000); }
  }

  // ---------- Clientes ----------
  const CL = { lista: null, filtro: 'todas' };
  const FILTROS_CL = [['todas', 'Todas'], ['faltaram', 'Faltaram'], ['desmarcaram', 'Desmarcaram'], ['aniversario', 'Aniversário no mês'], ['obs', 'Com observação']];
  function filtroCl(f) {
    const mes = hoje().slice(5, 7);
    return c => f === 'faltaram' ? c.faltas > 0 : f === 'desmarcaram' ? c.cancelamentos > 0 : f === 'aniversario' ? String(c.nascimento).slice(5, 7) === mes : f === 'obs' ? c.tem_obs : true;
  }
  async function desenharClientes(forcar) {
    if (!CL.lista || forcar) {
      $('cLista').innerHTML = '<div class="empty">Carregando...</div>';
      try { CL.lista = (await api('clientes')).clientes; } catch (e) { if (e.tipo !== 'sessao') erroComBotao($('cLista'), e.message, () => desenharClientes(true)); return; }
    }
    $('cFiltros').innerHTML = FILTROS_CL.map(f => '<button type="button" class="opt' + (CL.filtro === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + ' (' + CL.lista.filter(filtroCl(f[0])).length + ')</button>').join('');
    const q = $('cBusca').value.trim().toLowerCase(), qd = soDig(q);
    const lista = CL.lista.filter(filtroCl(CL.filtro)).filter(c => !q || String(c.nome).toLowerCase().indexOf(q) >= 0 || (qd && soDig(c.whatsapp).indexOf(qd) >= 0));
    const dica = CL.filtro === 'desmarcaram' ? '<p class="hint" style="margin-top:0">Clientes que já cancelaram algum horário. Vale ficar de olho e mandar o lembrete na véspera.</p>' :
      CL.filtro === 'faltaram' ? '<p class="hint" style="margin-top:0">Clientes que já faltaram. Elas recebem um recado educado quando agendam de novo.</p>' : '';
    $('cLista').innerHTML = dica + (lista.length ? lista.map(c => '<button type="button" class="cli" data-w="' + esc(c.whatsapp) + '"><span class="av" aria-hidden="true">' + esc(iniciais(c.nome)) + '</span>' +
      '<div><b>' + esc(c.nome) + (c.faltas ? '<span class="falta">faltou ' + c.faltas + 'x</span>' : '') + (c.cancelamentos ? '<span class="falta" style="background:var(--off);color:var(--mute)">desmarcou ' + c.cancelamentos + 'x</span>' : '') + '</b>' +
      '<span>' + fone(c.whatsapp) + ' · ' + c.total_agendamentos + ' agendamento(s)' + (c.ultima_visita ? ' · última ' + fmtDM(c.ultima_visita) : '') + '</span></div>' +
      '<em>' + brl(c.gasto) + '<small>no total</small></em></button>').join('') : '<div class="empty">' + (CL.lista.length ? 'Nenhuma cliente neste filtro.' : 'Suas clientes aparecem aqui depois do primeiro agendamento.') + '</div>');
    $('cLista').querySelectorAll('[data-w]').forEach(b => b.onclick = () => abrirFicha(b.dataset.w));
  }
  $('cBusca').addEventListener('input', () => desenharClientes());
  $('cFiltros').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { CL.filtro = b.dataset.f; desenharClientes(); } });

  async function abrirFicha(whats) {
    abrirSheet('<h3>Ficha da cliente</h3><div class="empty" style="margin-top:12px">Carregando...</div>');
    let r;
    try { r = await api('fichaCliente', { whatsapp: whats }); } catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Ficha da cliente</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    AT.fichas[whats] = r;
    const c = r.cliente, s = r.resumo;
    abrirSheet('<h3>' + esc(c.nome) + '</h3><p class="hint" style="margin:2px 0 0">' + fone(c.whatsapp) + (c.nascimento ? ' · aniversário ' + fmtDM(c.nascimento) : '') + '</p>' +
      '<div class="kv"><div><span>Atendimentos</span><b>' + s.atendimentos + '</b></div><div><span>Gasto total</span><b>' + brl(s.gasto) + '</b></div><div><span>Faltas · desmarcou</span><b>' + s.faltas + ' · ' + s.cancelamentos + '</b></div></div>' +
      '<a class="btn wa" href="' + esc(wa(c.whatsapp, 'Oi, ' + primeiroNome(c.nome) + '!')) + '" target="_blank" rel="noopener">Chamar no WhatsApp</a>' +
      '<button class="btn" data-anamnese style="width:100%;margin-top:8px">Ficha de anamnese</button>' +
      '<div class="f" style="margin-top:16px"><label>Nome<input class="inp" id="fiNome" type="text" maxlength="80" value="' + esc(c.nome) + '"></label>' +
      '<label>Data de nascimento<input class="inp" id="fiNasc" type="date" value="' + esc(c.nascimento) + '"></label>' +
      '<label>Observações (só você vê)<textarea class="inp" id="fiObs" maxlength="3000" placeholder="Ex.: alergia a cola, prefere curvatura C, gosta de silêncio...">' + esc(c.observacoes || '') + '</textarea></label>' +
      '<p class="err" id="fiErro"></p><button class="go" data-salvar>Salvar ficha</button></div>' +
      '<div class="sec"><h3>Histórico</h3></div><div class="hist">' + (r.historico.length ? r.historico.map(a => '<div><div><b>' + esc(fmtDMA(a.data)) + ' · ' + esc(a.hora) + '</b><br><span>' + esc(a.servico_nome) + '</span>' +
        (a.foto_antes || a.foto_depois ? '<div class="thumbs">' + (a.foto_antes ? '<button type="button" data-foto="' + esc(a.foto_antes) + '" data-rot="Antes · ' + esc(fmtDM(a.data)) + '">Antes</button>' : '') + (a.foto_depois ? '<button type="button" data-foto="' + esc(a.foto_depois) + '" data-rot="Depois · ' + esc(fmtDM(a.data)) + '">Depois</button>' : '') + '</div>' : '') +
        '</div><div style="text-align:right">' + brl(a.valor_recebido || a.valor_final) + '<br>' + tagStatus(a.status) + '</div></div>').join('') : '<span>Sem histórico.</span>') + '</div>' +
      (r.avaliacoes.length ? '<div class="sec"><h3>Avaliações dela</h3></div>' + r.avaliacoes.map(v => '<div class="av-it' + (v.media < 3 ? ' baixa' : '') + '"><div class="t"><b>' + esc(v.servico_nome) + '</b>' + estrelas(v.media) + '</div>' + (v.comentario ? '<p>“' + esc(v.comentario) + '”</p>' : '') + '</div>').join('') : '') +
      '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
    const el = $('sheetIn');
    el.querySelectorAll('[data-foto]').forEach(b => b.onclick = () => verFotoPrivada(b.dataset.foto, b.dataset.rot));
    el.querySelector('[data-anamnese]').onclick = () => abrirAnamnese(c.whatsapp, { nome: c.nome });
    el.querySelector('[data-salvar]').onclick = async () => {
      carregando(true, 'Salvando...');
      try {
        await api('salvarObsCliente', { whatsapp: c.whatsapp, nome: $('fiNome').value, nascimento: $('fiNasc').value, observacoes: $('fiObs').value });
        carregando(false); toast('Ficha salva ✓'); CL.lista = null; delete AT.fichas[whats];
        if (P.tab === 'clientes' && $('vApp').hidden === false) desenharClientes(true);
      } catch (e) { carregando(false); if (e.tipo !== 'sessao') $('fiErro').textContent = e.message; }
    };
  }

  // ---------- v2.2: Ficha de anamnese ----------
  //  As perguntas ficam em ../anamnese/fichas.js (o mesmo arquivo da página da cliente).
  //  Aqui a dona: baixa a ficha pronta, liga o preenchimento online, escolhe as perguntas
  //  e vê a ficha da cliente compilada (sem arquivo pesado), por cima do atendimento.
  const ANA = { cache: {}, atual: null };
  const anaLigada = () => !!ME && sim(ME.config.anamnese_ligada);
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
  /** Tipos de ficha que os serviços da dona usam (cílios, sobrancelha). */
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
      dica: () => { const sv = servicosDoTipo(tipo); return 'Toque para tirar ou colocar. O termo de consentimento e a assinatura sempre vão.' + (sv.length ? ' Vale para: ' + sv.join(', ') + '.' : ''); },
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

  /** Frase que entra no lembrete do WhatsApp, conforme o serviço agendado. */
  function linhaAnamnese(a) {
    const x = a.anamnese;
    if (!x || !x.link) return '';
    const falta = x.tipos.filter(t => x.tem.indexOf(t) < 0);
    if (falta.length) return '\n\n📋 Antes do seu horário, preencha sua ficha de anamnese de ' + falta.map(t => NOME_TIPO[t].toLowerCase()).join(' e ') + '. Leva uns 3 minutinhos: ' + x.link;
    return '\n\n📋 Nós já temos a sua ficha de anamnese. Caso queira conferir ou mudar algo, fique à vontade neste link: ' + x.link;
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
    (usa.length ? usa : []).forEach(t => linhas.push(['Ficha de ' + NOME_TIPO[t].toLowerCase(), servicosDoTipo(t).join(', ')]));
    if (!usa.length) linhas.push(['Serviços', 'Nenhum serviço de cílios ou sobrancelha encontrado']);
    abrirSheet('<h3>Ficha de anamnese</h3><p class="hint">Fichas prontas de cílios e sobrancelha, com as cores e as letras do seu ' + (temSite() && temModelo() ? 'site' : 'link') + '.</p>' +
      '<p class="mini-h">Baixar para imprimir</p><div class="baixar2">' + ['cilios', 'sobrancelha'].map(t => '<a class="btn" target="_blank" rel="noopener" href="' + esc(linkImprimir(t)) + '">' + NOME_TIPO[t] + '<small>PDF ou impressão</small></a>').join('') + '</div>' +
      '<p class="hint" style="margin:8px 0 0;font-size:13px">Abre a ficha pronta. Lá, toque em "Baixar PDF" e escolha salvar em PDF ou imprimir.</p>' +
      '<p class="mini-h">Preenchimento online</p><div class="res">' + linhas.map(l => '<div><span>' + esc(l[0]) + '</span><b>' + esc(l[1]) + '</b></div>').join('') + '</div>' +
      '<p class="hint" style="margin:10px 0 0;font-size:13px">Dado de saúde (LGPD): a cliente aceita o termo antes de enviar, só você vê as respostas no painel e ela pode apagar a ficha pelo próprio link.</p>' +
      '<div class="acts"><button class="go" data-config>' + (lig ? 'Mudar perguntas ou desligar' : 'Ligar o preenchimento online') + '</button><button class="lnk" data-fechar>Fechar</button></div>');
    $('sheetIn').querySelector('[data-config]').onclick = () => { fecharSheet(); abrirAssistente('anamnese', false); };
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
    if (!tipos.length) tipos.push('cilios', 'sobrancelha');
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
    const mes = FI.mes;
    $('fTitulo').textContent = nomeMesAno(mes).replace(/^./, c => c.toUpperCase());
    $('fCorpo').innerHTML = '<div class="empty">Carregando...</div>';
    let r;
    try { r = await api('financeiro', { mes: mes }); } catch (e) { if (e.tipo !== 'sessao') erroComBotao($('fCorpo'), e.message, desenharFinancas); return; }
    if (FI.mes !== mes || P.tab !== 'financas') return;
    const maxH = Math.max(1, ...r.historico.map(h => h.recebido)), maxS = Math.max(1, ...r.por_servico.map(s => s.total));
    const curto = m => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    $('fCorpo').innerHTML = '<div class="fin-hero"><div class="hero"><div class="sau">Recebido no mês (líquido)</div><div class="val">' + brl(r.recebido) + '</div>' +
      '<div class="lin"><span class="pill"><b>' + r.atendidas + '</b> atendimento(s)</span><span class="pill">Média <b>' + brl(r.ticket_medio) + '</b></span></div></div>' +
      '<div class="stat"><span>A receber (pendente)</span><b>' + brl(r.a_receber) + '</b><small>' + r.a_receber_qtd + ' horário(s) ainda não finalizado(s)' + (r.sinais_adiantados ? ' · ' + brl(r.sinais_adiantados) + ' já em sinal' : '') + '</small></div>' +
      '<div class="stat"><span>Previsto no mês</span><b>' + brl(r.previsto_total) + '</b><small>' + r.faltas + ' falta(s) · ' + r.cancelados + ' cancelado(s)</small></div></div>' +
      '<div class="sec"><h3>Últimos 6 meses</h3></div><div class="panel barras">' + r.historico.map(h => '<div class="barra' + (h.mes === mes ? ' on' : '') + '"><span>' + curto(h.mes) + '</span><i style="width:' + Math.max(1, Math.round(h.recebido / maxH * 100)) + '%"></i><b>' + brl(h.recebido) + '</b></div>').join('') + '</div>' +
      (r.por_servico.length ? '<div class="sec"><h3>Por serviço</h3></div><div class="panel barras">' + r.por_servico.slice(0, 8).map(s => '<div class="barra" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto"><span style="text-transform:none;color:var(--ink)">' + esc(s.servico) + ' <small style="color:var(--mute)">' + s.quantidade + 'x</small></span><i style="width:' + Math.max(2, Math.round(s.total / maxS * 100)) + '%"></i><b>' + brl(s.total) + '</b></div>').join('') + '</div>' : '') +
      '<div class="sec"><h3>Atendimentos finalizados</h3></div>' + (r.atendimentos.length ? '<div class="panel hist">' + r.atendimentos.map(a => '<div><div><b>' + esc(fmtDM(a.data)) + ' · ' + esc(a.cliente_nome) + '</b><br><span>' + esc(a.servico_nome) + (a.sinal ? ' · sinal ' + brl(a.sinal) : '') + '</span></div><b>' + brl(a.valor) + '</b></div>').join('') + '</div>' : '<div class="empty">Nenhum atendimento finalizado neste mês. Ao tocar em "Finalizar atendimento", o valor entra aqui.</div>');
  }

  // ---------- Avaliações ----------
  async function abrirAvaliacoes() {
    abrirSheet('<h3>Avaliações das clientes</h3><div class="empty" style="margin-top:12px">Carregando...</div>');
    let r;
    try { r = await api('avaliacoes'); } catch (e) { if (e.tipo !== 'sessao') abrirSheet('<h3>Avaliações</h3><p class="err">' + esc(e.message) + '</p><div class="acts"><button class="lnk" data-fechar>Fechar</button></div>'); return; }
    const temSite = ME.estabelecimento.plano !== 'basico';
    const perg = Object.assign({}, PERGUNTAS, r.perguntas || {});
    abrirSheet('<h3>Avaliações das clientes</h3>' +
      (r.total ? '<div class="av-media" style="margin-top:10px"><b>' + String(r.media_geral).replace('.', ',') + '</b>' + estrelas(r.media_geral) + '</div><p class="hint" style="margin:4px 0 0">' + r.total + ' avaliação(ões)' + (r.aguardando ? ' · ' + r.aguardando + ' aguardando resposta' : '') + '</p>' : '<p class="hint">Ainda não chegou nenhuma avaliação. Ao finalizar um atendimento, mande o link pelo WhatsApp.</p>') +
      '<p class="hint" style="margin:6px 0 0">' + (temSite ? (r.na_vitrine >= r.vitrine_minimo ? r.na_vitrine + ' aparecendo no seu site.' : 'A vitrine do site aparece a partir de ' + r.vitrine_minimo + ' avaliações autorizadas (você tem ' + r.na_vitrine + ').') : 'A vitrine no site é do plano Completo.') + ' Notas abaixo de 3 nunca aparecem no site.</p>' +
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
      '<div class="f"><label>Usuário<input class="inp" id="ctLogin" type="text" maxlength="30" autocapitalize="none" spellcheck="false" placeholder="Ex.: bellacilios" value="' + esc(c.login) + '"></label>' +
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

  iniciar();
})();
