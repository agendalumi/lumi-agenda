/**
 * LUMI AGENDA – master.js                                   v4.8
 * Motor do painel master (só para você): entrar com a senha master,
 * ver números e alertas, cadastrar studios, dar baixa no Pix, cobrar
 * pelo WhatsApp, mudar plano/modelo/cor/status, gerar senha nova e
 * excluir um studio para sempre.
 * v4.0: só planos mensais, Free fechado para studios novos e cobrança
 * automática no cartão (situação e botão de desligar em Detalhes).
 * v3.1: o Ultimate pode ser trimestral, semestral ou anual (botões
 * "Período" no cadastro e no detalhe do studio).
 * v3.2: Indicações. Todo studio tem um cupom (ex.: BELLA). A tela
 * Indicações mostra o ranking pelo líquido e o saldo que cada studio
 * ganhou (a cada 5 indicações pagas).
 * v3.3: aba Cupons. No alto, os SEUS cupons master (1 mês grátis no
 * Ultimate mensal, sem desconto na mensalidade: v4.5), com liga e desliga. Embaixo, todos
 * os studios em ordem alfabética: "Habilitar master" faz o próprio cupom
 * do studio (ex.: BELLA) valer como master, e "Fixar" deixa no alto.
 * v3.4: Página de vendas. O link (com ou sem cupom) para divulgar, a
 * mensagem pronta para o WhatsApp e quem começou a assinar por ela.
 * v4.6: Agendamentos. Implementações e videochamadas pagas pelas clientes,
 * os seus horários da semana (domingo a sábado) e o valor da videochamada.
 * v4.8: Cupons > Cupom para divulgação (1 mês e videochamada grátis, um
 * studio por código): gerar, editar, ligar, desligar e excluir.
 * O visual fica no index.html desta mesma pasta.
 *
 * A linha LUMI_API precisa ser a MESMA URL que está no agenda.js e no painel.js.
 * Troque CHAVE_PIX pela sua chave Pix (vai na mensagem de cobrança).
 */
const LUMI_API = 'https://script.google.com/macros/s/AKfycbyPGXuS5AKQG5_d9nW4BufqYPvdptlnyi8Oi2pvlagY2pfqDOXYFjHv3XUiSxHIuAFGuA/exec';
const CHAVE_PIX = '11193312779';
const VAGAS_IMPLEMENTACAO_GRATIS = 5;

(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Pequenas ajudas
  // ---------------------------------------------------------------
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Entende números do sistema (1200.5) e o que a pessoa digita (1.200,50 · 1200,50 · 1.200 · R$ 120)
  const num = v => {
    let t = String(v == null ? '' : v).replace(/R\$|\s/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return isFinite(n) ? n : 0;
  };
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
  const soDig = v => String(v || '').replace(/\D/g, '');
  const whatsIntl = t => { const d = soDig(t); return d.length <= 11 ? '55' + d : d; };
  const fone = t => { const d = soDig(t); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : d; };
  // api.whatsapp.com (e não wa.me): o wa.me estraga os emojis no caminho e eles chegam como �
  const wa = (tel, msg) => 'https://api.whatsapp.com/send?phone=' + whatsIntl(tel) + '&text=' + encodeURIComponent(msg);
  const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';
  const fmtDMA = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '–';
  const hoje = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } };

  // ---------------------------------------------------------------
  // 2. Planos, modelos, cores e status
  //    Os PREÇOS vêm da API (constante PRECOS no Codigo.gs). Para criar
  //    ou mudar um plano, mude só lá. Aqui fica apenas o nome bonito.
  // ---------------------------------------------------------------
  const NOMES_PLANOS = { free: 'Free', basico: 'Standard', completo: 'Ultimate', premium: 'Premium' };
  let PLANOS = { free: 0, basico: 39.90, completo: 59.90 };      // reserva, caso a API ainda não mande a lista
  const nomePlano = p => NOMES_PLANOS[p] || (p ? p.charAt(0).toUpperCase() + p.slice(1).replace(/_/g, ' ') : '–');
  const planoComSite = p => p && p !== 'basico' && p !== 'free';   // planos acima do Básico usam os modelos de site
  const precoPlano = p => num(PLANOS[p]) > 0 ? brl(PLANOS[p]) + '/mês' : 'Grátis';
  // Períodos do Ultimate (vêm da API, constante PERIODOS no Codigo.gs). Os outros planos são sempre mensais.
  // v4.0: hoje só existe o mensal, e a escolha de período não aparece. Se você acrescentar outro lá, ela volta sozinha.
  let PERIODOS = { mensal: { nome: 'Mensal', meses: 1 } };
  let PLANO_COM_PERIODOS = 'completo';
  let FREE_ABERTO = false;   // v4.0: o Free não aceita studios novos (constante FREE_ABERTO no Codigo.gs)
  /** Planos que você pode escolher. O Free só aparece para o studio que já está nele. */
  const planosParaEscolher = atual => Object.keys(PLANOS).filter(p => p !== 'free' || FREE_ABERTO || atual === 'free');
  const temPeriodos = p => p === PLANO_COM_PERIODOS && Object.keys(PERIODOS).length > 1;
  // v4.0: cobrança automática no cartão (o Mercado Pago cobra e a baixa é sozinha)
  const autoDe = e => (e && e.cobranca_auto) || { ligada: false };
  const BANDEIRAS = { visa: 'Visa', master: 'Mastercard', elo: 'Elo', amex: 'American Express', hipercard: 'Hipercard' };
  const nomeCartao = a => (BANDEIRAS[a.cartao] || 'Cartão') + (a.final ? ' final ' + a.final : '');
  const tagAuto = e => !autoDe(e).ligada ? '' : autoDe(e).erro ? '<span class="tag r">Cartão recusado</span>' : '<span class="tag g">Cartão automático</span>';
  const periodoDe = e => e && temPeriodos(e.plano) && PERIODOS[e.periodo] ? e.periodo : 'mensal';
  const mesesDe = e => (PERIODOS[periodoDe(e)] || { meses: 1 }).meses;
  const precoMesPeriodo = (plano, per) => per !== 'mensal' && PERIODOS[per] && temPeriodos(plano) ? num(PERIODOS[per].preco_mes) : num(PLANOS[plano]);
  /** Texto do botão de período: o valor por mês e, nos períodos longos, o valor de cada cobrança. */
  const opcoesPeriodo = plano => Object.keys(PERIODOS).map(k => {
    const m = PERIODOS[k].meses, v = precoMesPeriodo(plano, k);
    return [k, PERIODOS[k].nome, brl(v) + '/mês' + (m > 1 ? ' · ' + brl(v * m) : '')];
  });
  /** Guarda os períodos que a API mandou. */
  function lerPeriodos(j) {
    if (j && j.periodos && Object.keys(j.periodos).length) PERIODOS = j.periodos;
    if (j && j.plano_com_periodos) PLANO_COM_PERIODOS = j.plano_com_periodos;
    if (j && 'free_aberto' in j) FREE_ABERTO = !!j.free_aberto;
  }
  const nomePeriodo = e => periodoDe(e) === 'mensal' ? '' : PERIODOS[periodoDe(e)].nome;
  // Nos 7 dias de teste, todo studio usa o Completo (a API manda em_teste)
  const tagTeste = e => e.status === 'teste' && e.fim_teste ? '<span class="tag n">' + (e.em_teste ? 'Teste do Ultimate até ' : 'Teste acabou em ') + esc(fmtDMA(e.fim_teste).slice(0, 5)) + '</span>' : '';
  const mensalidade = e => e.status === 'vitalicio' ? 'Vitalício (sem mensalidade)' : e.plano === 'free' ? 'Free (sem mensalidade)'
    : periodoDe(e) === 'mensal' ? brl(e.valor_mensal)
    : brl(e.valor_mensal) + '/mês (' + brl(num(e.valor_mensal) * mesesDe(e)) + ' a cada ' + mesesDe(e) + ' meses)';
  const MODELOS = { delicado: 'Delicado', luxo: 'Luxo', moderno: 'Moderno', requinte: 'Requinte', aurora: 'Aurora', editorial: 'Editorial' };
  const linkPainel = e => String(e.link || '').split('/?')[0] + '/painel/';
  const CORES = { grafite: ['#1d1b22', 'Grafite'], rosa: ['#c2416b', 'Rosa'], lilas: ['#7448c8', 'Lilás'], vinho: ['#8a2040', 'Vinho'], azul: ['#2853c9', 'Azul'], petroleo: ['#0a7487', 'Azul-petróleo'] };
  // Tipo do studio (nicho). A dona escolhe no painel dela; aqui dá para ajudar.
  const NICHOS = { cilios: 'Cílios e sobrancelha', depilacao: 'Depilação', estetica: 'Estética' };
  const STATUS = { teste: 'Em teste', ativo: 'Ativo', vitalicio: 'Vitalício', bloqueado: 'Bloqueado', suspenso: 'Suspenso', cancelado: 'Cancelado' };
  const STATUS_DICA = { teste: 'Teste grátis', ativo: 'Pagando', vitalicio: 'Nunca paga mensalidade', suspenso: 'Pausa manual', cancelado: 'Encerrado (dados guardados)' };

  /** Situação de cobrança já pronta para a tela: texto, cor da etiqueta e peso para ordenar. */
  function situacao(e) {
    if (e.status === 'cancelado') return { txt: 'Cancelado', cls: 'n', peso: 0 };
    if (e.status === 'suspenso') return { txt: 'Suspenso', cls: 'n', peso: 1 };
    if (e.status === 'vitalicio') return { txt: 'Vitalício', cls: 'g', peso: 2 };
    if (e.plano === 'free') return { txt: 'Free · sem mensalidade', cls: 'g', peso: 2 };
    const p = e.pagamento || {};
    if (p.situacao === 'bloqueado') return { txt: 'Bloqueado · ' + p.dias_atraso + ' dias', cls: 'r', peso: 5 };
    if (p.situacao === 'atrasado') return { txt: 'Atrasado · ' + p.dias_atraso + ' dia' + (p.dias_atraso > 1 ? 's' : ''), cls: 'y', peso: 4 };
    if (p.situacao === 'vence_hoje') return { txt: 'Vence hoje', cls: 'y', peso: 3 };
    return { txt: 'Em dia', cls: 'g', peso: 2 };
  }

  // ---------------------------------------------------------------
  // 3. Conversa com a API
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
  let TOKEN = guardaToken.ler('lumi_master_token');
  let LISTA = [];          // estabelecimentos vindos de masterListar
  let AVISO_AG = null;     // v4.6: novidades da aba Agendamentos (vem junto com a lista)
  let FILTRO = 'todos';
  let MODO = 'blocos';     // ver os studios em blocos ou em lista
  try { if (localStorage.getItem('lumi_master_modo') === 'lista') MODO = 'lista'; } catch (e) { /* navegador sem armazenamento */ }
  let ATUAL = null;        // studio aberto no detalhe
  let EDIT = {};           // campos em edição no detalhe
  let REGRAS_IND = { normal: { desconto: 0, texto: 'Sem desconto' }, especial: { desconto: 0, dias_teste: 30, texto: '1 mês grátis, assinando o Ultimate mensal', sufixo: '' } };
  const diasGratis = n => num(n) === 30 ? '1 mês grátis' : num(n) + ' dias grátis';
  let IND_DADOS = null;    // ranking da tela Indicações (masterIndicacoes)
  let IND_FILTRO = 'todos';
  let IND_ATUAL = null;    // studio aberto na tela de indicação

  // Cópia da última lista no aparelho: o master abre NA HORA com ela e
  // busca a lista nova por trás.
  const LOCAL = {
    k: 'lumi_master_lista',
    ler() {
      try { const x = JSON.parse(localStorage.getItem(this.k) || 'null'); return x && x.tk === TOKEN.slice(-16) && Array.isArray(x.lista) ? x : null; }
      catch (e) { return null; }
    },
    salvar(j) {
      try { localStorage.setItem(this.k, JSON.stringify({ tk: TOKEN.slice(-16), lista: j.estabelecimentos || [], planos: j.planos || null, regras_indicacao: j.regras_indicacao || null,
        periodos: j.periodos || null, plano_com_periodos: j.plano_com_periodos || null, free_aberto: !!j.free_aberto, em: Date.now() })); }
      catch (e) { /* aparelho sem espaço: tudo bem */ }
    },
    apagar() { try { localStorage.removeItem(this.k); } catch (e) { /* tudo bem */ } }
  };

  async function api(acao, dados) {
    let r;
    try {
      r = await fetch(LUMI_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ acao: acao, token: TOKEN }, dados || {}))
      });
    } catch (e) { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('O sistema não respondeu direito. Tente de novo.'); }
    if (!j.ok) {
      const err = new Error(j.erro || 'Algo deu errado. Tente de novo.');
      err.tipo = j.tipo || '';
      if (err.tipo === 'sessao') sessaoExpirada(err.message);
      throw err;
    }
    if (acao === 'masterListar') { LOCAL.salvar(j); AVISO_AG = j.agendamentos || null; pintarNovas(); }
    return j;
  }

  /** Bolinha com o número de novidades nos botões "Agendamentos". */
  function pintarNovas() {
    const n = AVISO_AG ? num(AVISO_AG.novas) : 0;
    document.querySelectorAll('[data-ag-novas]').forEach(b => { b.hidden = !n; b.textContent = n + (n === 1 ? ' nova' : ' novas'); });
  }
  function carregando(on, txt) { $('carregando').hidden = !on; $('carregandoTxt').textContent = txt || 'Carregando…'; }
  let tToast = 0;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(tToast); tToast = setTimeout(() => { t.hidden = true; }, ms || 2600);
  }
  async function copiar(txt) {
    try { await navigator.clipboard.writeText(txt); toast('Copiado!'); }
    catch (e) { toast('Não deu para copiar. Segure o texto e copie à mão.'); }
  }

  // Janela de confirmação própria (não trava a página como o confirm do navegador)
  function perguntar(titulo, texto, botaoSim, extraHtml) {
    return new Promise(res => {
      $('janela').innerHTML = '<h3>' + esc(titulo) + '</h3><p class="hint" style="margin:0">' + texto + '</p>' + (extraHtml || '') +
        '<div class="acoes"><button class="btn" type="button" data-r="0">Voltar</button><button class="go" type="button" data-r="1">' + esc(botaoSim) + '</button></div>';
      $('veu').hidden = false;
      $('janela').onclick = ev => {
        const b = ev.target.closest('[data-r]'); if (!b) return;
        const extra = $('janelaExtra') ? $('janelaExtra').value : '';
        $('veu').hidden = true; res(b.dataset.r === '1' ? { ok: true, extra: extra } : null);
      };
    });
  }

  // ---------------------------------------------------------------
  // 4. Telas
  // ---------------------------------------------------------------
  const TELAS = ['telaEntrar', 'telaInicio', 'telaNovo', 'telaCadastrado', 'telaStudio', 'telaIndicacoes', 'telaIndicador', 'telaCupons', 'telaVendas', 'telaAgenda'];
  function mostrar(id) {
    TELAS.forEach(t => { $(t).hidden = t !== id; });
    const logado = id !== 'telaEntrar';
    $('btnSair').hidden = !logado; $('btnAtualizar').hidden = !logado;
    document.body.classList.toggle('logado', logado);
    $('sStudios').classList.toggle('on', id === 'telaInicio' || id === 'telaStudio');
    $('sNovo').classList.toggle('on', id === 'telaNovo' || id === 'telaCadastrado');
    $('sIndic').classList.toggle('on', id === 'telaIndicacoes' || id === 'telaIndicador');
    $('sCupons').classList.toggle('on', id === 'telaCupons');
    $('sVendas').classList.toggle('on', id === 'telaVendas');
    $('sAgenda').classList.toggle('on', id === 'telaAgenda');
    window.scrollTo(0, 0);
  }

  function sessaoExpirada(msg) {
    TOKEN = ''; guardaToken.apagar('lumi_master_token'); LOCAL.apagar();
    mostrar('telaEntrar'); $('errEntrar').textContent = msg || '';
  }

  // ---------------------------------------------------------------
  // 5. Entrar e sair
  // ---------------------------------------------------------------
  $('formEntrar').addEventListener('submit', async ev => {
    ev.preventDefault();
    $('errEntrar').textContent = '';
    carregando(true, 'Entrando…');
    try {
      const j = await api('masterEntrar', { senha: $('senhaMaster').value });
      TOKEN = j.token; guardaToken.salvar('lumi_master_token', TOKEN);
      $('senhaMaster').value = '';
      await carregarLista();
    } catch (e) { $('errEntrar').textContent = e.message; }
    finally { carregando(false); }
  });

  $('btnSair').addEventListener('click', async () => {
    const r = await perguntar('Sair do master?', 'Você vai precisar da senha master para entrar de novo.', 'Sair');
    if (!r) return;
    try { await api('sair'); } catch (e) { /* tudo bem */ }
    sessaoExpirada('');
  });

  $('btnAtualizar').addEventListener('click', () => $('telaAgenda').hidden ? carregarLista(true) : abrirAgenda(true));
  // Barra lateral (computador)
  $('sAtualizar').addEventListener('click', () => $('btnAtualizar').click());
  $('sSair').addEventListener('click', () => $('btnSair').click());
  $('sNovo').addEventListener('click', () => $('btnNovo').click());
  $('ptNovo').addEventListener('click', () => $('btnNovo').click());
  $('sStudios').addEventListener('click', () => { mostrar('telaInicio'); desenharInicio(); });
  $('sIndic').addEventListener('click', () => abrirIndicacoes());
  $('btnIndicM').addEventListener('click', () => abrirIndicacoes());
  $('sCupons').addEventListener('click', () => abrirCupons());
  $('btnCuponsM').addEventListener('click', () => abrirCupons());
  $('sAgenda').addEventListener('click', () => abrirAgenda());
  $('btnAgendaM').addEventListener('click', () => abrirAgenda());
  $('sVendas').addEventListener('click', () => abrirVendas());
  $('btnVendasM').addEventListener('click', () => abrirVendas());
  document.querySelectorAll('[data-voltar]').forEach(b => b.addEventListener('click', () => { mostrar('telaInicio'); desenharInicio(); }));

  // ---------------------------------------------------------------
  // 6. Início: números, alertas, filtros e lista
  // ---------------------------------------------------------------
  async function carregarLista(avisar, porTras) {
    if (porTras) {
      // Atualização por trás: a lista salva já está na tela, sem tela de carregando
      try {
        const j = await api('masterListar');
        LISTA = j.estabelecimentos || [];
        if (j.planos && Object.keys(j.planos).length) PLANOS = j.planos;
        lerPeriodos(j); if (j.regras_indicacao) REGRAS_IND = j.regras_indicacao;
        if (!$('telaInicio').hidden) desenharInicio();
      } catch (e) { if (e.tipo !== 'sessao') toast('Sem conexão agora. Mostrando a última lista salva.', 4000); }
      return;
    }
    carregando(true, 'Buscando studios…');
    try {
      const j = await api('masterListar');
      LISTA = j.estabelecimentos || [];
      if (j.planos && Object.keys(j.planos).length) PLANOS = j.planos;
      lerPeriodos(j); if (j.regras_indicacao) REGRAS_IND = j.regras_indicacao;
      if (!$('telaStudio').hidden && ATUAL) {
        ATUAL = LISTA.find(e => e.id_estabelecimento === ATUAL.id_estabelecimento) || null;
        if (ATUAL) { await abrirStudio(ATUAL.id_estabelecimento, true); return; }
      }
      mostrar('telaInicio'); desenharInicio();
      if (avisar) toast('Atualizado.');
    } catch (e) {
      if (e.tipo !== 'sessao') { mostrar('telaInicio'); $('listaStudios').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }
    } finally { carregando(false); }
  }

  function desenharInicio() {
    const vivos = LISTA.filter(e => e.status !== 'cancelado');
    const pagantes = vivos.filter(e => e.status !== 'teste' && e.status !== 'suspenso' && e.status !== 'vitalicio' && e.plano !== 'free');
    const emTeste = vivos.filter(e => e.status === 'teste');
    const free = vivos.filter(e => e.plano === 'free' && e.status !== 'teste');
    const vitalicios = vivos.filter(e => e.status === 'vitalicio');
    const mensal = pagantes.reduce((t, e) => t + num(e.valor_mensal), 0);
    const mes = hoje().slice(0, 7);
    const aReceber = vivos.filter(e => e.pagamento && e.pagamento.proximo_vencimento && e.pagamento.proximo_vencimento.slice(0, 7) <= mes)
      .reduce((t, e) => t + num(e.pagamento.valor), 0);
    const problemas = vivos.filter(e => ['atrasado', 'bloqueado'].indexOf((e.pagamento || {}).situacao) >= 0);
    $('subtitulo').textContent = LISTA.length + ' studio' + (LISTA.length === 1 ? '' : 's') + ' cadastrado' + (LISTA.length === 1 ? '' : 's');
    $('ptSub').textContent = $('subtitulo').textContent + ' · pagamentos, bloqueios e acessos';
    $('kpis').innerHTML =
      kpi('Receita mensal', brl(mensal), pagantes.length + ' studio(s) pagante(s)') +
      kpi('Ativos', pagantes.length + vitalicios.length, emTeste.length + ' em teste grátis' + (free.length ? ' · ' + free.length + ' no Free' : '') + (vitalicios.length ? ' · ' + vitalicios.length + ' vitalício(s)' : '')) +
      kpi('A receber', brl(aReceber), 'vencido ou vence este mês') +
      kpi('Com atraso', problemas.length, problemas.filter(e => e.pagamento.situacao === 'bloqueado').length + ' bloqueado(s)');

    // Alertas: quem vence hoje, está atrasado ou foi bloqueado
    const alertas = vivos.filter(e => e.status !== 'suspenso' && ['vence_hoje', 'atrasado', 'bloqueado'].indexOf((e.pagamento || {}).situacao) >= 0)
      .sort((a, b) => situacao(b).peso - situacao(a).peso);
    $('alertas').innerHTML = avisoAgenda() + alertas.map(e => {
      const s = situacao(e), p = e.pagamento, au = autoDe(e);
      const txt = au.ligada ? (au.erro ? 'O cartão foi recusado. ' + au.erro + ' Ela já foi avisada para trocar o cartão ou pagar no Pix.' : 'Cobrança automática no cartão. A baixa é sozinha, você não precisa fazer nada.')
        : p.situacao === 'bloqueado' ? 'Link bloqueado. Volta na hora quando você der baixa.'
        : p.situacao === 'atrasado' ? 'Bloqueia sozinho com mais de 3 dias de atraso.' : 'Mensalidade vence hoje.';
      return '<div class="alerta ' + (s.cls === 'r' ? 'r' : 'y') + '"><div class="grow"><b>' + esc(e.nome_studio) + ' · ' + brl(p.valor) + '</b>' + esc(txt) + '</div>' +
        (au.ligada ? '<button class="btn" type="button" data-abrir="' + esc(e.id_estabelecimento) + '">Detalhes</button>' : '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '">Dar baixa</button>') + '</div>';
    }).join('');

    // Filtros
    const conta = f => LISTA.filter(filtroFn(f)).length;
    const FILTROS = [['todos', 'Todos'], ['atraso', 'Atrasados'], ['teste', 'Em teste'], ['ativo', 'Ativos'], ['free', 'Free'], ['parados', 'Suspensos/cancelados']].filter(f => f[0] !== 'free' || FREE_ABERTO || conta('free'));
    if (FILTRO === 'free' && !FILTROS.some(f => f[0] === 'free')) FILTRO = 'todos';
    $('filtros').innerHTML = FILTROS.map(f => '<button type="button" class="chip' + (FILTRO === f[0] ? ' on' : '') + '" data-filtro="' + f[0] + '">' + f[1] + ' (' + conta(f[0]) + ')</button>').join('');
    desenharLista();
  }

  /** Aviso no alto dos studios: compra nova ou videochamada hoje. */
  function avisoAgenda() {
    const a = AVISO_AG; if (!a || !(a.novas || a.hoje)) return '';
    const partes = [];
    if (a.hoje) partes.push(a.hoje === 1 ? '1 videochamada hoje' : a.hoje + ' videochamadas hoje');
    if (a.implementacoes) partes.push(a.implementacoes === 1 ? '1 implementação para fazer' : a.implementacoes + ' implementações para fazer');
    return '<div class="alerta y"><div class="grow"><b>' + (a.novas ? (a.novas === 1 ? 'Compra nova em Agendamentos' : a.novas + ' compras novas em Agendamentos') : 'Agendamentos de hoje') + '</b>' + esc(partes.join(' · ') || 'Veja quem comprou.') + '</div>' +
      '<button class="btn" type="button" data-ir-agenda>Ver</button></div>';
  }
  const kpi = (rot, val, sub) => '<div class="kpi"><span>' + esc(rot) + '</span><b>' + esc(val) + '</b><small>' + esc(sub) + '</small></div>';

  function filtroFn(f) {
    return e => {
      const sit = (e.pagamento || {}).situacao;
      if (f === 'atraso') return e.status !== 'cancelado' && e.status !== 'suspenso' && (sit === 'atrasado' || sit === 'bloqueado');
      if (f === 'teste') return e.status === 'teste';
      if (f === 'free') return e.plano === 'free' && e.status !== 'cancelado';
      if (f === 'ativo') return e.status === 'ativo' || e.status === 'bloqueado' || e.status === 'vitalicio';
      if (f === 'parados') return e.status === 'suspenso' || e.status === 'cancelado';
      return true;
    };
  }

  function desenharLista() {
    const q = $('busca').value.trim().toLowerCase();
    const qd = soDig(q);
    const lista = LISTA.filter(filtroFn(FILTRO)).filter(e => !q ||
      String(e.nome_studio).toLowerCase().indexOf(q) >= 0 || String(e.nome_pessoa).toLowerCase().indexOf(q) >= 0 ||
      (qd && soDig(e.telefone).indexOf(qd) >= 0))
      .sort((a, b) => situacao(b).peso - situacao(a).peso || String(a.nome_studio).localeCompare(String(b.nome_studio)));
    if (!lista.length) {
      $('listaStudios').innerHTML = '<div class="empty">' + (LISTA.length ? 'Nenhum studio neste filtro.' : 'Nenhum studio ainda. Toque em “Cadastrar studio”.') + '</div>';
      return;
    }
    $('listaStudios').classList.toggle('lista', MODO === 'lista');
    document.querySelectorAll('#modoVer [data-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === MODO)));
    if (MODO === 'lista') { $('listaStudios').innerHTML = htmlListaCompacta(lista); return; }
    $('listaStudios').innerHTML = lista.map(e => {
      const s = situacao(e), p = e.pagamento || {};
      const au = autoDe(e), temPendente = !!p.id_pagamento && e.status !== 'cancelado', cobrar = temPendente && s.peso >= 3 && (!au.ligada || !!au.erro);
      const ini = String(e.nome_studio || '?').replace(/^(studio|estúdio|espaço|atelier)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
      return '<article class="st"><div class="cab"><div class="av" aria-hidden="true">' + esc(ini) + '</div><div class="grow"><h3>' + esc(e.nome_studio) + '</h3>' +
        '<div class="sub">' + esc(e.nome_pessoa) + ' · ' + esc(fone(e.telefone)) + '</div>' +
        '<div class="tags"><span class="tag ' + s.cls + '">' + esc(s.txt) + '</span><span class="tag n">' + esc(nomePlano(e.plano)) + (nomePeriodo(e) ? ' ' + esc(nomePeriodo(e).toLowerCase()) : '') + (planoComSite(e.plano) ? ' · ' + esc(MODELOS[e.modelo] || 'modelo a escolher') : '') + '</span>' +
        tagTeste(e) + tagAuto(e) + tagIndicacao(e) + '</div></div></div>' +
        '<div class="info"><div><span>' + (nomePeriodo(e) ? 'Plano ' + esc(nomePeriodo(e).toLowerCase()) : 'Mensalidade') + '</span> ' + esc(mensalidade(e)) + '</div>' +
        (p.proximo_vencimento ? '<div><span>Vencimento</span> ' + fmtDMA(p.proximo_vencimento) + '</div>' : '') +
        (sim(e.implementacao_gratis) ? '<div><span>Implementação grátis</span></div>' : '') + '</div>' +
        '<div class="acoes">' +
        (temPendente && !au.ligada ? '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '">Dar baixa no Pix</button>' : '') +
        (cobrar ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(linkCobranca(e)) + '">Cobrar</a>' : '') +
        '<button class="btn" type="button" data-abrir="' + esc(e.id_estabelecimento) + '">Detalhes</button>' +
        '<button class="btn" type="button" data-links="' + esc(e.id_estabelecimento) + '">Links</button>' +
        '</div></article>';
    }).join('');
  }

  /** Modo lista: uma linha por studio, com as ações principais. */
  function htmlListaCompacta(lista) {
    return '<div class="lin cab"><span></span><span>Studio</span><span class="c3">Situação</span><span class="c4">Mensalidade</span><span class="c5">Vencimento</span><span></span></div>' +
      lista.map(e => {
        const s = situacao(e), p = e.pagamento || {};
        const au = autoDe(e), temPendente = !!p.id_pagamento && e.status !== 'cancelado', cobrar = temPendente && s.peso >= 3 && (!au.ligada || !!au.erro);
        const ini = String(e.nome_studio || '?').replace(/^(studio|estúdio|espaço|atelier)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
        return '<div class="lin"><div class="av" aria-hidden="true">' + esc(ini) + '</div>' +
          '<div><b>' + esc(e.nome_studio) + '</b><small>' + esc(e.nome_pessoa) + ' · ' + esc(nomePlano(e.plano)) + (nomePeriodo(e) ? ' ' + esc(nomePeriodo(e).toLowerCase()) : '') + '</small></div>' +
          '<div class="c3"><span class="tag ' + s.cls + '">' + esc(s.txt) + '</span></div>' +
          '<div class="c4">' + (e.status === 'vitalicio' ? 'Vitalício' : e.plano === 'free' ? 'Free' : brl(e.valor_mensal) + (nomePeriodo(e) ? '<small>' + esc(nomePeriodo(e)) + '</small>' : '')) + '</div>' +
          '<div class="c5">' + (p.proximo_vencimento ? fmtDMA(p.proximo_vencimento) : '–') + (au.ligada ? '<small>' + (au.erro ? 'cartão recusado' : 'no cartão') + '</small>' : '') + '</div>' +
          '<div class="ac">' + (temPendente && !au.ligada ? '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '">Baixa</button>' : '') +
          (cobrar ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(linkCobranca(e)) + '">Cobrar</a>' : '') +
          '<button class="btn" type="button" data-abrir="' + esc(e.id_estabelecimento) + '">Detalhes</button>' +
          '<button class="btn" type="button" data-links="' + esc(e.id_estabelecimento) + '">Links</button></div></div>';
      }).join('');
  }

  $('modoVer').addEventListener('click', ev => {
    const b = ev.target.closest('[data-modo]'); if (!b) return;
    MODO = b.dataset.modo; try { localStorage.setItem('lumi_master_modo', MODO); } catch (e) { /* tudo bem */ } desenharLista();
  });

  /** Os dois links do studio: o da dona (painel) e o das clientes (agendamento). */
  function htmlLinks(e) {
    const linha = (titulo, dica, url) => '<div style="margin-top:12px"><b style="font-size:15px">' + titulo + '</b><div class="hint" style="margin:0 0 6px;font-size:13px">' + dica + '</div>' +
      '<div class="copia"><div class="grow">' + esc(url) + '</div><button class="btn" type="button" data-copiar="' + esc(url) + '">Copiar</button></div>' +
      '<a class="lnk" style="min-height:36px" href="' + esc(url) + '" target="_blank" rel="noopener">Abrir ↗</a></div>';
    const msg = 'Oi, ' + primeiroNome(e.nome_pessoa) + '! Seus links do Lumi Agenda:\n\nSeu painel (só para você): ' + linkPainel(e) + '\nUsuário: ' + e.telefone +
      '\n\nLink de agendamento (para as clientes): ' + e.link;
    return linha('Painel da dona', 'Onde ela entra com o WhatsApp e a senha.', linkPainel(e)) +
      linha('Link de agendamento', 'O que ela manda para as clientes e coloca no Instagram.', e.link) +
      '<a class="btn wa" style="width:100%;margin-top:8px" target="_blank" rel="noopener" href="' + esc(wa(e.telefone, msg)) + '">Enviar os dois links no WhatsApp</a>';
  }

  async function mostrarLinks(id) {
    const e = LISTA.find(x => x.id_estabelecimento === id); if (!e) return;
    await perguntar('Links de ' + e.nome_studio, 'Usuário (login) da dona: <b>' + esc(fone(e.telefone)) + '</b>', 'Fechar', htmlLinks(e));
  }

  function linkCobranca(e) {
    const p = e.pagamento || {};
    const oQue = nomePeriodo(e) ? 'do seu plano ' + nomePeriodo(e).toLowerCase() : 'da mensalidade';
    if (autoDe(e).ligada) return wa(e.telefone, 'Oi, ' + primeiroNome(e.nome_pessoa) + '! Tudo bem? A mensalidade do Lumi Agenda (' + e.nome_studio + '), de ' + brl(p.valor) + ', não passou no seu cartão. ' +
      'Você troca o cartão ou paga no Pix em 1 minuto pelo seu painel, no botão "Resolver agora": ' + String(e.link).split('/?')[0] + '/painel/' +
      (p.situacao === 'bloqueado' ? '\n\nSeu link de agendamento está pausado e volta na hora em que o pagamento entrar.' : ''));
    const msg = 'Oi, ' + primeiroNome(e.nome_pessoa) + '! Tudo bem? Passando para lembrar ' + oQue + ' do Lumi Agenda (' + e.nome_studio + '): ' +
      brl(p.valor) + ', com vencimento em ' + fmtDMA(p.proximo_vencimento) + '.' +
      // Enquanto você não colocar a sua chave lá no alto (CHAVE_PIX), a mensagem manda pagar pelo painel
      (/^SUA-CHAVE/.test(CHAVE_PIX) || !CHAVE_PIX ? '\n\nVocê paga em 1 minuto pelo seu painel, no botão "Pagar agora": ' + String(e.link).split('/?')[0] + '/painel/'
        : '\n\nChave Pix: ' + CHAVE_PIX + '\n\nAssim que pagar, me manda o comprovante por aqui que eu já dou baixa.') +
      (p.situacao === 'bloqueado' ? '\n\nSeu link de agendamento está pausado e volta na hora depois da baixa.' : '');
    return wa(e.telefone, msg);
  }

  $('filtros').addEventListener('click', ev => {
    const b = ev.target.closest('[data-filtro]'); if (!b) return;
    FILTRO = b.dataset.filtro; desenharInicio();
  });
  $('busca').addEventListener('input', desenharLista);
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-baixa]');
    if (b) { darBaixa(b.dataset.baixa, b.dataset.pag || ''); return; }
    const a = ev.target.closest('[data-abrir]');
    if (a) { abrirStudio(a.dataset.abrir); return; }
    const l = ev.target.closest('[data-links]');
    if (l) { mostrarLinks(l.dataset.links); return; }
    const c = ev.target.closest('[data-copiar]');
    if (c) copiar(c.dataset.copiar);
  });

  // ---------------------------------------------------------------
  // 7. Dar baixa no Pix (desbloqueia na hora)
  // ---------------------------------------------------------------
  async function darBaixa(id, idPagamento) {
    const e = LISTA.find(x => x.id_estabelecimento === id); if (!e) return;
    let valor = (e.pagamento || {}).valor, venc = (e.pagamento || {}).proximo_vencimento;
    if (idPagamento && ATUAL && ATUAL._pags) {
      const pg = ATUAL._pags.find(p => p.id_pagamento === idPagamento);
      if (pg) { valor = pg.valor; venc = pg.vencimento; }
    }
    const r = await perguntar('Confirmar o Pix de ' + e.nome_studio + '?',
      (nomePeriodo(e) ? 'Plano ' + esc(nomePeriodo(e).toLowerCase()) + ' (' + mesesDe(e) + ' meses) de <b>' : 'Mensalidade de <b>') + brl(valor) + '</b> com vencimento em ' + fmtDMA(venc) + '. ' +
      (nomePeriodo(e) ? 'A próxima cobrança só vence daqui a ' + mesesDe(e) + ' meses. ' : '') + 'Confira no extrato do banco antes de confirmar.',
      'Confirmar baixa',
      '<label class="f" style="margin-top:12px;font-size:14px">Observação (opcional)<input class="inp" id="janelaExtra" placeholder="Ex.: Pix recebido às 14h"></label>');
    if (!r) return;
    carregando(true, 'Registrando o pagamento…');
    // Vai sempre com o código da cobrança: se a internet cair e você repetir, não dá baixa no mês seguinte
    try {
      const j = await api('masterBaixa', { id_estabelecimento: id, id_pagamento: idPagamento || (e.pagamento || {}).id_pagamento || undefined, observacao: r.extra || '' });
      toast(j.status === 'bloqueado' ? 'Baixa registrada. Ainda há outra mensalidade atrasada.' : 'Baixa registrada. Link liberado ✓', 3500);
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  // ---------------------------------------------------------------
  // 8. Cadastrar studio
  // ---------------------------------------------------------------
  const NOVO = { plano: 'basico', periodo: 'mensal', impl: 'nao' };
  $('btnNovo').addEventListener('click', () => {
    $('formNovo').reset(); $('errNovo').textContent = '';
    NOVO.plano = PLANOS.basico != null ? 'basico' : (Object.keys(PLANOS)[0] || 'basico');
    NOVO.periodo = 'mensal';
    const usadas = LISTA.filter(e => sim(e.implementacao_gratis)).length;
    NOVO.impl = usadas < VAGAS_IMPLEMENTACAO_GRATIS ? 'sim' : 'nao';
    $('nCupomDica').className = 'hint'; $('nCupomDica').textContent = 'Se ela chegou indicada por outro studio, digite o cupom que ela recebeu.';
    desenharNovo(); mostrar('telaNovo');
  });

  function desenharNovo() {
    $('nPlano').innerHTML = planosParaEscolher().map(p => '<button type="button" class="opt' + (NOVO.plano === p ? ' on' : '') + '" data-v="' + esc(p) + '">' + esc(nomePlano(p)) + '<small>' + esc(precoPlano(p)) + '</small></button>').join('');
    // Período: só aparece quando o plano escolhido é o Ultimate
    $('nPeriodoCampo').hidden = !temPeriodos(NOVO.plano);
    if (!temPeriodos(NOVO.plano)) NOVO.periodo = 'mensal';
    $('nPeriodo').innerHTML = opcoesPeriodo(NOVO.plano).map(o => '<button type="button" class="opt' + (NOVO.periodo === o[0] ? ' on' : '') + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '<small>' + esc(o[2]) + '</small></button>').join('');
    $('nPeriodoDica').textContent = NOVO.periodo === 'mensal' ? 'Cobrança todo mês.'
      : 'Uma cobrança de ' + brl(precoMesPeriodo(NOVO.plano, NOVO.periodo) * PERIODOS[NOVO.periodo].meses) + ' no fim do teste grátis. A próxima só vence ' + PERIODOS[NOVO.periodo].meses + ' meses depois.';
    $('nImpl').innerHTML = [['sim', 'Sim'], ['nao', 'Não']].map(o => '<button type="button" class="opt' + (NOVO.impl === o[0] ? ' on' : '') + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('');
    const usadas = LISTA.filter(e => sim(e.implementacao_gratis)).length;
    $('nImplDica').textContent = usadas + ' de ' + VAGAS_IMPLEMENTACAO_GRATIS + ' vagas de implementação grátis já usadas.';
  }
  $('nPlano').addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) { NOVO.plano = b.dataset.v; desenharNovo(); } });
  $('nPeriodo').addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) { NOVO.periodo = b.dataset.v; desenharNovo(); } });
  $('nImpl').addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) { NOVO.impl = b.dataset.v; desenharNovo(); } });

  let ULTIMO_CADASTRO = null;
  $('formNovo').addEventListener('submit', async ev => {
    ev.preventDefault();
    $('errNovo').textContent = '';
    const tel = soDig($('nTelefone').value);
    if (tel.length < 10) { $('errNovo').textContent = 'Telefone com DDD, só números (ex.: 21999999999).'; return; }
    carregando(true, 'Cadastrando…');
    try {
      const j = await api('masterCadastrar', {
        nome_pessoa: $('nNomePessoa').value, nome_studio: $('nNomeStudio').value, telefone: tel,
        cidade: $('nCidade').value, plano: NOVO.plano, periodo: temPeriodos(NOVO.plano) ? NOVO.periodo : 'mensal', implementacao_gratis: NOVO.impl,
        cupom: $('nCupom').value.trim() || undefined
      });
      ULTIMO_CADASTRO = j;
      $('cadRes').innerHTML =
        linhaRes('Studio', $('nNomeStudio').value) + linhaRes('Usuário (login)', fone(j.usuario)) +
        linhaRes('Senha provisória', j.senha_provisoria) + linhaRes('Teste do Ultimate até', fmtDMA(j.fim_teste)) +
        (temPeriodos(NOVO.plano) && NOVO.periodo !== 'mensal' ? linhaRes('Período', PERIODOS[NOVO.periodo].nome + ' · ' + brl(precoMesPeriodo(NOVO.plano, NOVO.periodo) * PERIODOS[NOVO.periodo].meses)) : '') +
        (cupomInfo($('nCupom').value) ? linhaRes('Cupom de indicação', cupomInfo($('nCupom').value).cupom + ' · ' + cupomInfo($('nCupom').value).dono.nome_studio) : '') +
        linhaRes('Link de agendamento', j.link);
      $('cadWhats').href = j.link_whatsapp;
      mostrar('telaCadastrado');
      // atualiza a lista por trás, sem sair desta tela
      api('masterListar').then(r => { LISTA = r.estabelecimentos || LISTA; }).catch(() => {});
    } catch (err) { if (err.tipo !== 'sessao') $('errNovo').textContent = err.message; }
    finally { carregando(false); }
  });
  // Ao digitar o cupom, mostra na hora de quem é e o desconto
  $('nCupom').addEventListener('input', () => {
    const v = $('nCupom').value.trim(), ci = cupomInfo(v);
    $('nCupomDica').className = ci ? 'cupomok' : 'hint';
    $('nCupomDica').textContent = !v ? 'Se ela chegou indicada por outro studio, digite o cupom que ela recebeu.'
      : ci ? '✓ Cupom de ' + ci.dono.nome_studio + (ci.especial ? ' (cupom master): ' + REGRAS_IND.especial.texto : ': conta como indicação dele' + (num(REGRAS_IND.normal.desconto) ? ' · ' + REGRAS_IND.normal.texto : '')) + '.'
      : promoInfo(v) ? '✓ Promoção ' + promoInfo(v).nome + ': ' + promoInfo(v).desconto_pct + '% na primeira mensalidade.'
      : IND_DADOS ? 'Não achei esse cupom. Confira as letras.' : 'Vou conferir o cupom ao cadastrar.';
  });
  $('cadCopiar').addEventListener('click', () => { if (ULTIMO_CADASTRO) copiar(ULTIMO_CADASTRO.mensagem_whatsapp); });
  const linhaRes = (r, v) => '<div><span>' + esc(r) + '</span><b>' + esc(v) + '</b></div>';

  // ---------------------------------------------------------------
  // 9. Detalhe do studio: dados, plano, modelo, cor, status e pagamentos
  // ---------------------------------------------------------------
  async function abrirStudio(id, silencioso) {
    const e = LISTA.find(x => x.id_estabelecimento === id); if (!e) return;
    if (!silencioso) carregando(true, 'Abrindo studio…');
    try {
      const j = await api('masterPagamentos', { id_estabelecimento: id });
      ATUAL = Object.assign({}, e, { _pags: j.pagamentos || [], _saldo: j.saldo_indicacao || null });
      EDIT = { nicho: e.nicho || '', plano: e.plano, periodo: periodoDe(e), modelo: e.modelo, cor: e.cor || 'grafite', status: e.status, implementacao_gratis: sim(e.implementacao_gratis) ? 'sim' : 'nao', cupom_especial: sim(e.cupom_especial) ? 'sim' : 'nao' };
      desenharDetalhe(); mostrar('telaStudio');
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  function botoes(campo, opcoes) {
    return '<div class="opts" data-campo="' + campo + '">' + opcoes.map(o =>
      '<button type="button" class="opt' + (EDIT[campo] === o[0] ? ' on' : '') + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</button>').join('') + '</div>';
  }

  function desenharDetalhe() {
    const e = ATUAL, s = situacao(e);
    const inp = (id, rot, val, extra) => '<label>' + rot + '<input class="inp" id="' + id + '" value="' + esc(val) + '" ' + (extra || '') + '></label>';
    const pend = e._pags.filter(p => p.situacao === 'pendente'), au = autoDe(e);
    $('detalhe').innerHTML =
      '<button class="lnk" type="button" id="dVoltar">← Voltar</button>' +
      '<div style="display:flex;gap:10px;align-items:flex-start;margin-top:4px"><div style="flex:1"><h2 style="font-size:24px">' + esc(e.nome_studio) + '</h2>' +
      '<p class="hint" style="margin:2px 0 0">' + esc(e.nome_pessoa) + ' · cadastrado em ' + fmtDMA(String(e.criado_em).slice(0, 10)) + '</p></div>' +
      '<span class="tag ' + s.cls + '">' + esc(s.txt) + '</span></div>' +

      '<div class="secao"><h3>Links</h3><p class="hint" style="margin:0">Usuário (login) da dona: <b>' + esc(fone(e.telefone)) + '</b></p>' + htmlLinks(e) +
      '<div class="opts" style="margin-top:10px"><a class="btn" target="_blank" rel="noopener" href="' + esc(wa(e.telefone, 'Oi, ' + primeiroNome(e.nome_pessoa) + '!')) + '">WhatsApp da dona</a>' +
      '<button class="btn red" type="button" id="dSenha">Gerar senha nova</button></div></div>' +

      '<div class="secao"><h3>Pagamentos</h3>' + (!au.ligada ? '' : '<div class="res" style="margin-bottom:10px"><div><span>Cobrança automática</span><b>' + (au.erro ? 'Cartão recusado' : 'Ligada') + '</b></div>' +
        '<div><span>Cartão</span><b>' + esc(nomeCartao(au)) + '</b></div>' + (au.proxima ? '<div><span>Próxima cobrança</span><b>' + brl(au.valor) + ' em ' + fmtDMA(au.proxima).slice(0, 5) + '</b></div>' : '') + '</div>' +
        '<p class="hint" style="margin:0 0 10px">' + (au.erro ? esc(au.erro) + ' Ela já foi avisada. ' : 'O Mercado Pago cobra e a baixa é sozinha. ') + 'Se ela pagar de outro jeito, desligue primeiro para não cobrar duas vezes.</p>' +
        '<button class="btn red" type="button" id="dAutoOff" style="margin-bottom:12px">Desligar cobrança automática</button>') + '<div class="pags">' +
      (e._pags.length ? e._pags.map(p => '<div class="pag"><div class="grow"><b>' + brl(p.valor) + '</b> · venc. ' + fmtDMA(p.vencimento) +
        '<small>' + (p.situacao === 'pago' ? 'Pago em ' + fmtDMA(p.data_baixa) : 'Pendente') + (p.observacao ? ' · ' + esc(p.observacao) : '') + '</small></div>' +
        (p.situacao === 'pendente' && au.ligada ? '<span class="tag n">No cartão</span>' : p.situacao === 'pendente' ? '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '" data-pag="' + esc(p.id_pagamento) + '">Dar baixa</button>' : '<span class="tag g">Pago</span>') +
        '</div>').join('') : '<div class="empty">Nenhum pagamento ainda.</div>') +
      '</div>' + (pend.length && s.peso >= 3 && (!au.ligada || au.erro) ? '<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="' + esc(linkCobranca(e)) + '">Cobrar no WhatsApp</a>' : '') + '</div>' +

      '<div class="secao"><h3>Plano e visual</h3><div class="f">' +
      '<div class="campo"><span>Tipo do studio</span>' + botoes('nicho', Object.keys(NICHOS).map(k => [k, NICHOS[k]])) +
      '<p class="hint" style="margin:0">' + (e.nicho ? 'Define os serviços sugeridos, os textos e desenhos do site, os cuidados, as artes e a ficha.' : 'A dona ainda não escolheu. O painel pergunta no primeiro acesso.') + '</p></div>' +
      '<div class="campo"><span>Plano</span>' + botoes('plano', planosParaEscolher(e.plano).map(p => [p, nomePlano(p), precoPlano(p)])) +
      '<p class="hint" style="margin:0">' + (EDIT.plano === 'free' && e.plano !== 'free' ? 'Ao salvar, as mensalidades pendentes são apagadas e o link volta para o padrão com o selo do Lumi Agenda. Nada da conta dela é apagado.'
        : EDIT.plano !== 'free' && e.plano === 'free' ? 'Ao salvar, nasce a primeira mensalidade de ' + esc(precoPlano(EDIT.plano)) + '.'
        : (e.plano === 'free' || FREE_ABERTO ? 'Free: até 30 agendamentos por mês e 5 serviços, com selo. ' : '') + 'Standard: sem limite, clientes ilimitadas, finanças e avisos. Ultimate: site, Mercado Pago, story, cupom e avaliação.') + '</p></div>' +
      (temPeriodos(EDIT.plano)
        ? '<div class="campo"><span>Período</span>' + botoes('periodo', opcoesPeriodo(EDIT.plano)) +
          '<p class="hint" style="margin:0">' + (EDIT.periodo !== periodoDe(e) || EDIT.plano !== e.plano
            ? 'Ao salvar, a cobrança pendente passa a ' + brl(precoMesPeriodo(EDIT.plano, EDIT.periodo) * PERIODOS[EDIT.periodo].meses) + ' (mesmo vencimento). Depois da baixa, a próxima vence ' + (PERIODOS[EDIT.periodo].meses > 1 ? PERIODOS[EDIT.periodo].meses + ' meses' : '1 mês') + ' depois.'
            : 'Os períodos mais longos são só do Ultimate: uma cobrança vale o período todo e o link nunca é bloqueado antes do vencimento.') + '</p></div>'
        : '') +
      (planoComSite(EDIT.plano)
        ? '<div class="campo"><span>Modelo do site</span>' + botoes('modelo', [['padrao', 'A dona escolhe', 'no painel dela']].concat(Object.keys(MODELOS).map(m => [m, MODELOS[m]]))) +
          '<p class="hint" style="margin:0">A dona escolhe o modelo e a cor no primeiro acesso e pode trocar quando quiser. Mude aqui só se ela pedir ajuda.</p></div>'
        : '<div class="campo"><span>Cor da página</span><div class="cores" data-campo="cor">' + Object.keys(CORES).map(k => '<button type="button" class="cor' + (EDIT.cor === k ? ' on' : '') + '" data-v="' + k + '" aria-label="' + CORES[k][1] + '" title="' + CORES[k][1] + '" style="background:' + CORES[k][0] + '"></button>').join('') + '</div></div>') +
      '</div></div>' +

      '<div class="secao"><h3>Situação</h3><div class="f">' +
      botoes('status', ['teste', 'ativo', 'vitalicio', 'suspenso', 'cancelado'].map(k => [k, STATUS[k], STATUS_DICA[k]])) +
      '<p class="hint" style="margin:0">O bloqueio por atraso é automático (mais de 3 dias) e sai sozinho quando você dá baixa. “Vitalício” nunca gera mensalidade, nunca atrasa e nunca é bloqueado (as mensalidades pendentes são apagadas ao salvar). “Suspenso” e “Cancelado” tiram o link do ar sem apagar nada. Os três desligam a cobrança automática no cartão.</p>' +
      '<div class="campo"><span>Implementação grátis</span>' + botoes('implementacao_gratis', [['sim', 'Sim'], ['nao', 'Não']]) + '</div></div></div>' +
      htmlSecaoIndicacao(e) +

      '<div class="secao"><h3>Dados</h3><form class="f" id="formDados">' +
      '<div class="g2">' + inp('dNomePessoa', 'Nome da pessoa', e.nome_pessoa) + inp('dNomeStudio', 'Nome do studio', e.nome_studio) + '</div>' +
      '<div class="g2">' + inp('dTelefone', 'Telefone (é o login dela)', fone(e.telefone), 'inputmode="tel"') + inp('dWhats', 'WhatsApp do studio', fone(e.whatsapp_studio), 'inputmode="tel"') + '</div>' +
      '<div class="g2">' + inp('dEmail', 'E-mail', e.email, 'type="email"') + inp('dCidade', 'Cidade', e.cidade) + '</div>' +
      inp('dEndereco', 'Endereço', e.endereco) +
      '<div class="g2">' + inp('dValor', nomePeriodo(e) ? 'Valor por mês (R$)' : 'Mensalidade (R$)', num(e.valor_mensal).toFixed(2).replace('.', ','), 'inputmode="decimal"') + inp('dDia', 'Dia do vencimento (1 a 28)', e.dia_vencimento, 'inputmode="numeric"') + '</div>' +
      '<label>Observação (só você vê)<textarea class="inp" id="dObs">' + esc(e.observacao) + '</textarea></label>' +
      '<p class="err" id="errDados"></p><button class="go" type="submit">Salvar alterações</button></form></div>' +

      '<div class="secao"><h3>Excluir studio</h3>' +
      '<p class="hint" style="margin:0 0 10px">Apaga para sempre o cadastro, a agenda, as clientes, os pagamentos, as avaliações e as fotos deste studio. ' +
      'Se você só quer tirar o link do ar, use “Cancelado” em Situação.</p>' +
      '<button class="btn red" type="button" id="dExcluir">Excluir studio para sempre</button></div>';
  }

  $('detalhe').addEventListener('click', async ev => {
    if (ev.target.closest('#dVoltar')) { ATUAL = null; mostrar('telaInicio'); desenharInicio(); return; }
    if (ev.target.closest('#dSenha')) { gerarSenha(); return; }
    if (ev.target.closest('#dExcluir')) { excluirStudio(); return; }
    if (ev.target.closest('#dAutoOff')) { desligarAuto(); return; }
    if (ev.target.closest('#dUsarSaldo')) { usarSaldo(ATUAL.id_estabelecimento); return; }
    if (ev.target.closest('#dAplicarPromo')) { aplicarCupomStudio(); return; }
    const b = ev.target.closest('[data-campo] [data-v]');
    if (!b) return;
    const campo = b.closest('[data-campo]').dataset.campo;
    EDIT[campo] = b.dataset.v;
    if (campo === 'plano' && !temPeriodos(EDIT.plano)) EDIT.periodo = 'mensal';
    guardarRascunho(); desenharDetalhe(); restaurarRascunho();
  });

  /** v4.0: desliga a cobrança automática no Mercado Pago. A próxima mensalidade volta para o Pix. */
  async function desligarAuto() {
    const e = ATUAL; if (!e) return;
    const r = await perguntar('Desligar a cobrança automática de ' + e.nome_studio + '?', 'Nada mais é cobrado no ' + esc(nomeCartao(autoDe(e))) + '. A próxima mensalidade volta a ser paga no Pix, e ela pode ligar o cartão de novo pelo painel.', 'Desligar');
    if (!r) return;
    carregando(true, 'Desligando no Mercado Pago…');
    try {
      await api('masterAutoDesligar', { id_estabelecimento: e.id_estabelecimento });
      toast('Cobrança automática desligada ✓', 3500);
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 5000); }
    finally { carregando(false); }
  }

  // Ao trocar um botão, a tela é redesenhada: guardamos o que já foi digitado
  let RASCUNHO = {};
  const CAMPOS_TXT = ['dNomePessoa', 'dNomeStudio', 'dTelefone', 'dWhats', 'dEmail', 'dCidade', 'dEndereco', 'dValor', 'dDia', 'dObs', 'dIndCupom'];
  function guardarRascunho() { RASCUNHO = {}; CAMPOS_TXT.forEach(id => { if ($(id)) RASCUNHO[id] = $(id).value; }); }
  function restaurarRascunho() { Object.keys(RASCUNHO).forEach(id => { if ($(id)) $(id).value = RASCUNHO[id]; }); }

  $('detalhe').addEventListener('submit', async ev => {
    if (ev.target.id !== 'formDados') return;
    ev.preventDefault();
    const e = ATUAL;
    $('errDados').textContent = '';
    const campos = {
      nome_pessoa: $('dNomePessoa').value, nome_studio: $('dNomeStudio').value,
      whatsapp_studio: $('dWhats').value, email: $('dEmail').value, cidade: $('dCidade').value,
      endereco: $('dEndereco').value, observacao: $('dObs').value,
      status: EDIT.status, implementacao_gratis: EDIT.implementacao_gratis
    };
    if (soDig($('dTelefone').value) !== soDig(e.telefone)) campos.telefone = $('dTelefone').value;
    if (String(num($('dDia').value)) !== String(num(e.dia_vencimento))) campos.dia_vencimento = $('dDia').value;
    if (EDIT.plano !== e.plano) campos.plano = EDIT.plano;   // a API já ajusta o valor do plano novo
    if (EDIT.cupom_especial !== (sim(e.cupom_especial) ? 'sim' : 'nao')) campos.cupom_especial = EDIT.cupom_especial;
    if ($('dIndCupom') && soCupom($('dIndCupom').value) !== String(e.indicado_cupom || '')) campos.indicado_cupom = $('dIndCupom').value;
    if (EDIT.periodo !== periodoDe(e)) campos.periodo = EDIT.periodo;   // e o valor do período novo
    if (!campos.plano && !campos.periodo && num($('dValor').value) !== num(e.valor_mensal)) campos.valor_mensal = num($('dValor').value);
    if (EDIT.nicho && EDIT.nicho !== (e.nicho || '')) campos.nicho = EDIT.nicho;
    if (planoComSite(EDIT.plano)) { if (EDIT.modelo !== e.modelo) campos.modelo = EDIT.modelo; }
    else if (EDIT.cor !== (e.cor || 'grafite')) campos.cor = EDIT.cor;
    if (EDIT.status === 'vitalicio' && e.status !== 'vitalicio') {
      const r = await perguntar('Deixar ' + e.nome_studio + ' como vitalício?', 'Ela nunca mais recebe mensalidade nem aviso de pagamento, e o link nunca é bloqueado. As mensalidades pendentes são apagadas (as pagas ficam no histórico).', 'Sim, vitalício');
      if (!r) return;
    }
    if (EDIT.status === 'cancelado' && e.status !== 'cancelado') {
      const r = await perguntar('Cancelar ' + e.nome_studio + '?', 'O link sai do ar, mas nenhum dado é apagado. Dá para reativar depois.', 'Cancelar studio');
      if (!r) return;
    }
    carregando(true, 'Salvando…');
    try {
      await api('masterAtualizar', { id_estabelecimento: e.id_estabelecimento, campos: campos });
      toast('Alterações salvas ✓');
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') $('errDados').textContent = err.message; }
    finally { carregando(false); }
  });

  async function gerarSenha() {
    const e = ATUAL;
    const r = await perguntar('Gerar senha nova?', 'A senha atual de ' + esc(primeiroNome(e.nome_pessoa)) + ' para de funcionar. No próximo acesso, o painel pede para ela criar uma senha própria.', 'Gerar senha');
    if (!r) return;
    carregando(true, 'Gerando senha…');
    try {
      const j = await api('masterResetarSenha', { id_estabelecimento: e.id_estabelecimento });
      carregando(false);   // senão o aviso de "Gerando" fica por cima da senha nova
      const painel = String(e.link).split('/?')[0] + '/painel/';
      const msg = 'Oi, ' + primeiroNome(e.nome_pessoa) + '! Sua senha nova do Lumi Agenda:\n\nUsuário: ' + j.usuario + '\nSenha provisória: ' + j.senha_provisoria + '\nPainel: ' + painel + '\n\nNo primeiro acesso, crie uma senha sua.';
      await perguntar('Senha nova: ' + j.senha_provisoria, 'Usuário: <b>' + esc(fone(j.usuario)) + '</b>. Envie para ela pelo WhatsApp.', 'Fechar',
        '<a class="btn wa" style="width:100%;margin-top:12px" target="_blank" rel="noopener" href="' + esc(wa(e.telefone, msg)) + '">Enviar no WhatsApp</a>');
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  /** Exclusão total: pede para digitar EXCLUIR e só então chama a API. */
  async function excluirStudio() {
    const e = ATUAL;
    const r = await perguntar('Excluir ' + e.nome_studio + '?',
      '<b>Isso não tem volta pelo master.</b> Somem o cadastro, o login da dona, a agenda, as clientes, os pagamentos, as avaliações e as fotos. ' +
      'O link para de funcionar na hora.<br><br>Para confirmar, digite <b>EXCLUIR</b> abaixo.',
      'Excluir para sempre',
      '<input class="inp" id="janelaExtra" style="margin-top:12px" autocomplete="off" autocapitalize="characters" placeholder="Digite EXCLUIR">');
    if (!r) return;
    if (String(r.extra || '').trim().toUpperCase() !== 'EXCLUIR') { toast('Não excluí: a palavra digitada não foi EXCLUIR.', 4000); return; }
    carregando(true, 'Excluindo…');
    try {
      await api('masterExcluir', { id_estabelecimento: e.id_estabelecimento, confirmacao: 'EXCLUIR' });
      ATUAL = null;
      toast(e.nome_studio + ' foi excluído ✓', 4000);
      mostrar('telaInicio');
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  // ---------------------------------------------------------------
  // 10. Indicações: cupom de cada studio, condição especial e ranking
  // ---------------------------------------------------------------
  const soCupom = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  /** De quem é o cupom digitado (procura na lista de studios que já está no aparelho). */
  function cupomInfo(v) {
    const c = soCupom(v); if (!c) return null;
    const vivos = LISTA.filter(e => e.status !== 'cancelado');
    const n = vivos.find(e => e.cupom_indicacao === c);
    if (n) return { dono: n, cupom: c, especial: false };
    const meu = IND_DADOS && (IND_DADOS.promocoes || []).find(p => p.tipo === 'master' && p.codigo === c && p.valendo);
    const dv = IND_DADOS && (IND_DADOS.divulgacao || []).indexOf(c) >= 0;   // v4.8
    return meu || dv ? { dono: { nome_studio: 'você (cupom ' + (dv ? 'para divulgação ' : 'master ') + c + ')' }, cupom: c, especial: true } : null;
  }
  const promoInfo = v => { const c = soCupom(v); return c && IND_DADOS && (IND_DADOS.promocoes || []).find(p => p.codigo === c && p.valendo); };
  const nomeDoStudio = id => { const e = LISTA.find(x => x.id_estabelecimento === id); return e ? e.nome_studio : 'studio excluído'; };
  function tagIndicacao(e) {
    return (e.cupom_50 ? '<span class="tag y">Cupom master · ' + esc(e.cupom_50) + '</span>' : '') +
      (e.indicado_por ? '<span class="tag n">Indicada por ' + esc(nomeDoStudio(e.indicado_por)) + '</span>' : '');
  }
  const mesNome = m => { const n = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']; return n[num(m.slice(5, 7)) - 1] + '/' + m.slice(0, 4); };
  const SIT_IND = { em_dia: ['Em dia', 'g'], vence_hoje: ['Vence hoje', 'y'], atrasado: ['Atrasado', 'y'], bloqueado: ['Bloqueado', 'r'], vitalicio: ['Vitalício', 'g'], free: ['Free', 'n'] };

  /** Mensagem para a dona com o cupom dela (o master quando está habilitado). */
  function msgCupom(e, cupomEsp) {
    const c = cupomEsp || e.cupom_indicacao, link = String(e.link_indicacao || '').replace(/\?c=.*$/, '?c=' + c);
    return 'Oi, ' + primeiroNome(e.nome_pessoa) + '! Seu cupom de indicação do Lumi Agenda é ' + c + '.\n\n' +
      (cupomEsp ? 'Você ganhou o cupom master: quem entrar com o seu cupom ganha ' + String(REGRAS_IND.especial.texto) + '.\n\n'
        : num(REGRAS_IND.normal.desconto) ? 'Quem entrar com o seu cupom ganha ' + String(REGRAS_IND.normal.texto).toLowerCase() + '.\n\n' : '') +
      textoPremio(e._saldo) + '\n\nLink para mandar para as amigas: ' + link;
  }

  /** Regra do prêmio com os valores de hoje: 5 no Ultimate = metade de uma mensalidade, 10 = uma inteira. */
  function textoPremio(s) {
    const n = (s && s.por_premio) || 5, pct = (s && s.pct) || 10, vale = k => brl(num(PLANOS.completo) * pct / 100 * k);
    return 'Cada indicação conta quando o studio paga a primeira mensalidade cheia, sem desconto. Com ' + n + ' no Ultimate você ganha ' + vale(n) + ' para abater na sua mensalidade, e com ' + n * 2 + ' ganha ' + vale(n * 2) + '.';
  }

  /** Detalhes do studio > Indicação. */
  function htmlSecaoIndicacao(e) {
    const sal = e._saldo, cup50 = e.cupom_indicacao || '';
    const pend = (e._pags || []).filter(p => p.situacao === 'pendente');
    const ind = e.indicado_por ? nomeDoStudio(e.indicado_por) : '';
    return '<div class="secao"><h3>Indicação</h3><div class="f">' +
      '<p class="hint" style="margin:0">Cupom dela para indicar: ' + (e.cupom_indicacao ? '<span class="cupom">' + esc(e.cupom_indicacao) + '</span>' : '<b>nasce ao salvar</b>') +
      '</p>' +
      '<div class="campo"><span>Cupom master</span>' +
      botoes('cupom_especial', [['nao', 'Desabilitado', (num(REGRAS_IND.normal.dias_teste) || 7) + ' dias grátis' + (num(REGRAS_IND.normal.desconto) ? ' + ' + num(REGRAS_IND.normal.desconto) + '%' : '')], ['sim', 'Habilitado', diasGratis(REGRAS_IND.especial.dias_teste || 30)]]) +
      '<p class="hint" style="margin:0">' + (EDIT.cupom_especial === 'sim'
        ? 'Quem entrar com o cupom ' + esc(cup50 || 'dela') + ' ganha ' + esc(String(REGRAS_IND.especial.texto)) + '. Desabilitar depois não tira o mês grátis de quem já entrou.'
        : 'Com o cupom normal, quem ela indicar ganha ' + esc(String(REGRAS_IND.normal.texto).toLowerCase()) + '. Habilite o master só nos studios que você escolher (também dá na aba Cupons).') + '</p></div>' +
      (sal ? '<div class="res"><div><span>Indicações que já contaram</span><b>' + sal.indicacoes_pagas + '</b></div>' +
        '<div><span>Para o próximo saldo</span><b>' + sal.na_fila + ' de ' + sal.por_premio + ' (faltam ' + sal.faltam + ')</b></div>' +
        '<div><span>Saldo ganho / usado</span><b>' + brl(sal.ganho) + ' / ' + brl(sal.usado) + '</b></div>' +
        '<div><span>Saldo para usar</span><b>' + brl(sal.saldo) + '</b></div></div>' +
        (sal.saldo > 0 && pend.length ? '<button class="btn pix" type="button" id="dUsarSaldo">Usar ' + brl(sal.saldo) + ' na cobrança pendente</button>' : '') : '') +
      (e.cupom_indicacao ? '<div class="opts"><button class="btn" type="button" data-copiar="' + esc(e.link_indicacao) + '">Copiar link do cupom</button>' +
        '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(wa(e.telefone, msgCupom(e, e.cupom_50))) + '">Enviar cupom para ' + esc(primeiroNome(e.nome_pessoa)) + '</a></div>' : '') +
      (pend.length ? '<div class="campo"><span>Cupom de promoção na cobrança pendente (' + brl(pend[0].valor) + ')</span><div style="display:flex;gap:8px"><input class="inp" id="dPromo" autocomplete="off" autocapitalize="characters" placeholder="Ex.: BLACKFRIDAY"><button class="btn" type="button" id="dAplicarPromo">Aplicar</button></div></div>' : '') +
      '<label>Ela entrou com o cupom de (opcional)<input class="inp" id="dIndCupom" autocomplete="off" autocapitalize="characters" placeholder="Ex.: ALANA" value="' + esc(e.indicado_cupom || '') + '"></label>' +
      '<p class="hint" style="margin:-6px 0 0">' + (ind ? 'Indicada por <b>' + esc(ind) + '</b>' + (num(e.indicado_desconto) ? ' · ganhou ' + esc(e.indicado_desconto) + '% de desconto' : '') + '. Apague o cupom e salve para tirar.' : 'Se ela chegou indicada e você esqueceu no cadastro, digite o cupom aqui e salve.') + '</p>' +
      '</div></div>';
  }

  async function usarSaldo(id) {
    const e = ATUAL; if (!e || !e._saldo) return;
    const pend = e._pags.filter(p => p.situacao === 'pendente').sort((a, b) => a.vencimento < b.vencimento ? -1 : 1)[0];
    const piso = autoDe(e).ligada ? 1 : 0;   // no cartão automático o Mercado Pago não cobra R$ 0
    const r = await perguntar('Usar o saldo de indicação?', 'A cobrança de ' + brl(pend.valor) + ' (venc. ' + fmtDMA(pend.vencimento) + ') fica ' +
      brl(Math.max(piso, num(pend.valor) - e._saldo.saldo)) + '. ' + (piso && e._saldo.saldo > num(pend.valor) - piso ? 'No cartão automático a cobrança mínima é ' + brl(piso) + '. O que sobrar do saldo continua guardado.' : e._saldo.saldo >= num(pend.valor) ? 'Ela já fica <b>paga</b> e o que sobrar do saldo continua guardado.' : 'O saldo de ' + brl(e._saldo.saldo) + ' é usado inteiro.'), 'Usar o saldo');
    if (!r) return;
    carregando(true, 'Abatendo…');
    try {
      const j = await api('masterUsarSaldo', { id_estabelecimento: id });
      toast(j.paga_com_saldo ? 'Cobrança paga com o saldo ✓' : brl(j.abatido) + ' abatidos ✓', 3500);
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  async function abrirIndicacoes(silencioso) {
    if (!silencioso) carregando(true, 'Somando as indicações…');
    try {
      IND_DADOS = await api('masterIndicacoes');
      if (IND_DADOS.regras) REGRAS_IND = IND_DADOS.regras;
      mostrar('telaIndicacoes'); desenharIndicacoes();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  function desenharIndicacoes() {
    const d = IND_DADOS, t = d.totais;
    $('indKpis').innerHTML =
      kpi('Líquido com indicações', brl(t.liquido), 'pago pelas indicadas, menos ' + brl(t.desconto_dado) + ' de saldo usado') +
      kpi('Studios indicados', t.indicados, t.continuam + ' continuam') +
      kpi('Por mês hoje', brl(t.por_mes_hoje), 'o que as indicadas pagam por mês') +
      kpi('Cupom master', t.com_especial, 'studio(s) com o master habilitado · ' + brl(t.saldo_a_usar) + ' de saldo a usar');
    desenharRegras(); desenharPromos();
    const lista = d.indicadores.filter(i => IND_FILTRO === 'todos' || (IND_FILTRO === 'especial' ? i.especial : i.saldo && i.saldo.saldo > 0));
    $('indFiltros').innerHTML = [['todos', 'Todos'], ['especial', 'Cupom master'], ['saldo', 'Com saldo para usar']].map(f =>
      '<button type="button" class="chip' + (IND_FILTRO === f[0] ? ' on' : '') + '" data-ifiltro="' + f[0] + '">' + f[1] + '</button>').join('');
    if (!d.indicadores.length) {
      $('listaInd').innerHTML = '<div class="empty">Ninguém indicou ainda. Todo studio já tem um cupom (veja em Detalhes do studio > Indicação). Quando você cadastrar um studio com o cupom de outro, ele aparece aqui.</div>';
      return;
    }
    if (!lista.length) { $('listaInd').innerHTML = '<div class="empty">Nenhum studio neste filtro.</div>'; return; }
    $('listaInd').innerHTML = lista.map(i => {
      const n = i.numeros, pos = d.indicadores.indexOf(i) + 1, s = i.saldo;
      return '<article class="st"><div class="cab"><div class="pos' + (pos <= 3 && n.liquido > 0 ? ' ouro' : '') + '" aria-label="Posição ' + pos + '">' + pos + 'º</div><div class="grow"><h3>' + esc(i.nome_studio) + '</h3>' +
        '<div class="sub">' + (i.existe ? esc(i.nome_pessoa) : 'Studio excluído (o histórico continua)') + '</div>' +
        '<div class="tags">' + (i.cupom ? '<span class="cupom">' + esc(i.cupom) + '</span>' : '') + (i.cupom_especial ? '<span class="cupom esp">' + esc(i.cupom_especial) + '</span>' : '') +
        (s && s.saldo > 0 ? '<span class="tag g">Saldo ' + brl(s.saldo) + '</span>' : '') + '</div></div></div>' +
        '<div class="nums"><div class="ouro"><span>Líquido</span><b>' + brl(n.liquido) + '</b></div><div><span>Indicou</span><b>' + n.indicados + '</b></div>' +
        '<div><span>Continuam</span><b>' + n.continuam + '</b></div><div><span>Meses pagos</span><b>' + n.meses_pagos + '</b></div></div>' +
        (s ? '<p class="hint" style="margin:0 0 10px;font-size:13.5px">' + s.na_fila + ' de ' + s.por_premio + ' indicações para o próximo saldo' + (s.ganho ? ' · já ganhou ' + brl(s.ganho) : '') + '</p>' : '') +
        '<div class="acoes"><button class="btn" type="button" data-indic="' + esc(i.id_estabelecimento) + '">Ver indicadas</button>' +
        (i.existe ? '<button class="btn" type="button" data-abrir="' + esc(i.id_estabelecimento) + '">Detalhes do studio</button>' : '') + '</div></article>';
    }).join('');
  }

  $('indFiltros').addEventListener('click', ev => { const b = ev.target.closest('[data-ifiltro]'); if (b) { IND_FILTRO = b.dataset.ifiltro; desenharIndicacoes(); } });
  $('listaInd').addEventListener('click', ev => {
    const b = ev.target.closest('[data-indic]'); if (!b) return;
    IND_ATUAL = IND_DADOS.indicadores.find(i => i.id_estabelecimento === b.dataset.indic) || null;
    if (IND_ATUAL) { desenharIndicador(); mostrar('telaIndicador'); }
  });

  function desenharIndicador() {
    const i = IND_ATUAL, n = i.numeros, s = i.saldo, maxMes = Math.max(1, ...i.meses.map(m => m.valor));
    $('indDetalhe').innerHTML = '<button class="lnk" type="button" id="iVoltar">← Voltar para Indicações</button>' +
      '<div style="display:flex;gap:10px;align-items:flex-start;margin-top:4px"><div style="flex:1"><h2 style="font-size:24px">' + esc(i.nome_studio) + '</h2>' +
      '<p class="hint" style="margin:2px 0 0">' + (i.existe ? esc(i.nome_pessoa) + ' · ' + esc(fone(i.telefone)) : 'Studio excluído') + '</p></div>' +
      '<div class="tags" style="margin:0">' + (i.cupom ? '<span class="cupom">' + esc(i.cupom) + '</span>' : '') + (i.cupom_especial ? '<span class="cupom esp">' + esc(i.cupom_especial) + '</span>' : '') + '</div></div>' +
      '<div class="nums"><div class="ouro"><span>Líquido</span><b>' + brl(n.liquido) + '</b></div><div><span>Pago pelas indicadas</span><b>' + brl(n.recebido) + '</b></div>' +
      '<div><span>Saldo que ela usou</span><b>' + brl(n.desconto_dado) + '</b></div><div><span>Por mês hoje</span><b>' + brl(n.por_mes_hoje) + '</b></div></div>' +
      '<p class="hint" style="margin:0">Indicou <b>' + n.indicados + '</b> studio(s): <b>' + n.continuam + '</b> continuam' + (n.em_teste ? ', ' + n.em_teste + ' ainda no teste grátis' : '') +
      (n.com_especial ? ', ' + n.com_especial + ' com o cupom master' : '') + '. ' + n.meses_pagos + ' meses pagos no total. O líquido conta tudo o que as indicadas já pagaram, mesmo quem saiu, menos o saldo de desconto que ela já usou.</p>' +
      (s ? '<div class="secao"><h3>Saldo dela</h3><div class="res"><div><span>Indicações que já contaram</span><b>' + s.indicacoes_pagas + '</b></div>' +
        '<div><span>Para o próximo saldo</span><b>' + s.na_fila + ' de ' + s.por_premio + ' (faltam ' + s.faltam + ')</b></div>' +
        '<div><span>Ganhou / usou</span><b>' + brl(s.ganho) + ' / ' + brl(s.usado) + '</b></div><div><span>Saldo para usar</span><b>' + brl(s.saldo) + '</b></div></div>' +
        '<p class="hint" style="margin:8px 0 0">A indicação conta quando o studio paga a 1ª mensalidade cheia, sem desconto. A cada ' + s.por_premio + ', ela ganha ' + s.pct + '% da mensalidade de cada uma (' + s.por_premio + ' no Ultimate = ' + brl(num(PLANOS.completo) * s.pct / 100 * s.por_premio) + ', ' + s.por_premio * 2 + ' = ' + brl(num(PLANOS.completo) * s.pct / 100 * s.por_premio * 2) + '). Ela usa pelo painel, ou você usa em Detalhes do studio.</p></div>' : '') +
      '<div class="secao"><h3>Studios que ela indicou</h3><div class="pags">' +
      (i.studios.length ? i.studios.map(x => {
        const sit = x.existe ? (x.continua ? (x.em_teste ? ['Em teste', 'n'] : (SIT_IND[x.situacao] || ['Em dia', 'g'])) : [STATUS[x.status] || x.status, 'n']) : ['Excluído', 'n'];
        return '<div class="pag"><div class="grow"><b>' + esc(x.nome_studio) + '</b>' +
          '<small>' + (x.cupom ? 'Cupom ' + esc(x.cupom) + ' · ' : '') + (x.existe ? esc(nomePlano(x.plano)) + (x.periodo && x.periodo !== 'mensal' ? ' ' + esc(x.periodo) : '') + ' · desde ' + fmtDMA(x.desde) + ' · ' : '') +
          (x.meses_pagos ? x.meses_pagos + ' mes' + (x.meses_pagos === 1 ? '' : 'es') + ' pago' + (x.meses_pagos === 1 ? '' : 's') : 'ainda não pagou') + (x.contou ? ' · já contou' : x.meses_pagos ? ' · falta a mensalidade cheia' : '') + '</small></div>' +
          '<div style="text-align:right"><b>' + brl(x.total) + '</b><div><span class="tag ' + sit[1] + '">' + esc(sit[0]) + '</span></div></div></div>';
      }).join('') : '<div class="empty">Ainda ninguém entrou com o cupom dela.</div>') + '</div></div>' +
      '<div class="secao"><h3>Mês a mês (pago pelas indicadas)</h3>' + (i.meses.length ? '<div class="mesl">' + i.meses.map(m =>
        '<div class="m"><span>' + esc(mesNome(m.mes)) + '</span><div class="bar"><i style="width:' + Math.round(m.valor / maxMes * 100) + '%"></i></div><b>' + brl(m.valor) + '</b></div>').join('') + '</div>'
        : '<div class="empty">Ainda não entrou nenhuma mensalidade paga das indicadas dela.</div>') + '</div>' +
      (i.existe ? '<div class="secao"><button class="go" type="button" data-abrir="' + esc(i.id_estabelecimento) + '">Detalhes do studio (cupom master e saldo)</button></div>' : '');
  }
  $('indDetalhe').addEventListener('click', ev => { if (ev.target.closest('#iVoltar')) { mostrar('telaIndicacoes'); desenharIndicacoes(); } });


  // ---------------------------------------------------------------
  // 10b. Regras do cupom comum, promoções e story da promoção
  // ---------------------------------------------------------------
  function desenharRegras() {
    const n = num(REGRAS_IND.normal.desconto), e = REGRAS_IND.especial;
    const opc = [0, 5, 10, 15, 20, 25, 30];
    if (opc.indexOf(n) < 0) opc.push(n);
    $('indRegras').innerHTML = '<h3 style="font-size:18px">Desconto dos cupons</h3>' +
      '<p class="hint" style="margin:4px 0 10px">Quem entra com o cupom de um studio ganha desconto <b>só na primeira mensalidade</b>. As outras vêm com o valor cheio.</p>' +
      '<div class="campo"><span>Cupom comum (todos os studios, ex.: BELLA)</span><div class="opts" id="rgNormal">' +
      opc.sort((a, b) => a - b).map(v => '<button type="button" class="opt' + (v === n ? ' on' : '') + '" data-v="' + v + '">' + (v ? v + '%' : 'Sem desconto') + '</button>').join('') + '</div></div>' +
      '<p class="hint" style="margin:10px 0 0">Cupom master (nos studios que você habilita na aba Cupons e nos seus cupons master): <b>' + esc(e.texto) + '</b>.<br>' +
      'Quem indica ganha saldo a cada ' + (IND_DADOS && IND_DADOS.indicadores[0] && IND_DADOS.indicadores[0].saldo ? IND_DADOS.indicadores[0].saldo.por_premio : 5) + ' indicações que pagaram a primeira mensalidade cheia. Mudar o % não muda quem já entrou.</p>';
  }
  document.addEventListener('click', async ev => {
    const b = ev.target.closest('#rgNormal [data-v]'); if (!b) return;
    carregando(true, 'Salvando…');
    try {
      const j = await api('masterSalvarRegras', { desconto_normal: num(b.dataset.v) });
      REGRAS_IND = j.regras; desenharRegras();
      toast('Cupom comum: ' + (num(b.dataset.v) ? b.dataset.v + '% na primeira mensalidade' : 'sem desconto') + ' ✓');
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  });

  function desenharPromos() {
    const ps = ((IND_DADOS && IND_DADOS.promocoes) || []).filter(p => p.tipo !== 'master');
    $('indPromos').innerHTML = '<div style="display:flex;gap:10px;align-items:center"><h3 style="font-size:18px;flex:1">Promoções</h3><button class="btn" type="button" id="prNova">+ Nova promoção</button></div>' +
      '<p class="hint" style="margin:4px 0 10px">Black Friday, Dia das Mães... Vale em qualquer mensalidade, uma vez por studio. A dona usa no painel (Ajustes > Indique e ganhe > Tem um cupom de promoção?) ou você aplica no studio.</p>' +
      '<div class="pags">' + (ps.length ? ps.map(p => '<div class="promo"><div class="grow"><b>' + esc(p.nome) + '</b> <span class="cupom esp">' + esc(p.codigo) + '</span>' +
        '<small>' + esc(p.desconto_pct) + '% de desconto · ' + (p.valido_ate ? 'até ' + fmtDMA(p.valido_ate) : 'sem data para acabar') + ' · ' + (p.valendo ? 'valendo' : 'encerrada') +
        ' · ' + p.usos + ' uso(s), ' + p.pagos + ' pago(s): ' + brl(p.recebido) + '</small></div>' +
        '<button class="btn" type="button" data-story="' + esc(p.id_promo) + '">Story</button><button class="btn" type="button" data-editpromo="' + esc(p.id_promo) + '">Editar</button></div>').join('')
        : '<div class="empty">Nenhuma promoção ainda.</div>') + '</div>';
  }

  /** Janela para criar ou editar uma promoção. */
  function janelaPromo(p) {
    const pcts = [10, 15, 20, 30, 40, 50];
    let pct = p ? num(p.desconto_pct) : 50;
    if (pcts.indexOf(pct) < 0) pcts.push(pct);
    let ativo = p ? sim(p.ativo) : true;
    const desenhar = () => {
      const nome = $('prNome') ? $('prNome').value : (p ? p.nome : ''), cod = $('prCodigo') ? $('prCodigo').value : (p ? p.codigo : ''), ate = $('prAte') ? $('prAte').value : (p ? p.valido_ate : '');
      $('janela').innerHTML = '<h3>' + (p ? 'Editar promoção' : 'Nova promoção') + '</h3>' +
        '<form class="f" id="formPromo" style="margin-top:10px"><label>Nome da promoção<input class="inp" id="prNome" required placeholder="Ex.: Black Friday" value="' + esc(nome) + '"></label>' +
        '<label>Cupom (vazio = feito do nome)<input class="inp" id="prCodigo" autocapitalize="characters" placeholder="Ex.: BLACKFRIDAY" value="' + esc(cod) + '"></label>' +
        '<div class="campo"><span>Desconto</span><div class="opts" id="prPct">' + pcts.sort((a, b) => a - b).map(v => '<button type="button" class="opt' + (v === pct ? ' on' : '') + '" data-v="' + v + '">' + v + '%</button>').join('') + '</div></div>' +
        '<label>Vale até (opcional)<input class="inp" id="prAte" type="date" value="' + esc(ate) + '"></label>' +
        '<div class="campo"><span>Situação</span><div class="opts" id="prAtivo"><button type="button" class="opt' + (ativo ? ' on' : '') + '" data-v="sim">Ligada</button><button type="button" class="opt' + (!ativo ? ' on' : '') + '" data-v="nao">Desligada</button></div></div>' +
        '<p class="err" id="errPromo"></p><div class="acoes"><button class="btn" type="button" id="prVoltar">Voltar</button><button class="go" type="submit">Salvar</button></div></form>';
    };
    desenhar(); $('veu').hidden = false;
    $('janela').onclick = ev => {
      if (ev.target.closest('#prVoltar')) { $('veu').hidden = true; return; }
      const a = ev.target.closest('#prPct [data-v]'); if (a) { pct = num(a.dataset.v); desenhar(); return; }
      const b = ev.target.closest('#prAtivo [data-v]'); if (b) { ativo = b.dataset.v === 'sim'; desenhar(); }
    };
    $('janela').onsubmit = async ev => {
      ev.preventDefault();
      carregando(true, 'Salvando…');
      try {
        const j = await api('masterSalvarPromo', { promo: { id_promo: p ? p.id_promo : undefined, nome: $('prNome').value, codigo: $('prCodigo').value, desconto_pct: pct, valido_ate: $('prAte').value, ativo: ativo ? 'sim' : 'nao' } });
        IND_DADOS.promocoes = j.promocoes; $('veu').hidden = true; desenharPromos();
        toast('Promoção salva ✓');
      } catch (err) { if (err.tipo !== 'sessao') $('errPromo').textContent = err.message; }
      finally { carregando(false); }
    };
  }

  // ---------- Story da promoção (1080 × 1920, layout padrão do Lumi) ----------
  const ESTILOS_STORY = {
    noite: { nome: 'Noite dourada', fundo: ['#2a2418', '#17151c'], texto: '#f6f2ea', mute: '#cfc9d6', destaque: '#f1c75e', pill: '#f1c75e', pillTxt: '#17151c' },
    rose: { nome: 'Rosé', fundo: ['#fbe3ea', '#f6efe9'], texto: '#3b1d2a', mute: '#7a5866', destaque: '#c2416b', pill: '#c2416b', pillTxt: '#ffffff' },
    lilas: { nome: 'Lilás', fundo: ['#3d2a73', '#1d1640'], texto: '#ffffff', mute: '#d7cdf5', destaque: '#c7b2ff', pill: '#ffffff', pillTxt: '#3d2a73' }
  };
  function quebrar(ctx, txt, largura) {
    const pal = String(txt).split(/\s+/), linhas = []; let l = '';
    pal.forEach(w => { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > largura && l) { linhas.push(l); l = w; } else l = t; });
    if (l) linhas.push(l);
    return linhas;
  }
  function desenharStory(cv, p, estilo, titulo) {
    const E = ESTILOS_STORY[estilo] || ESTILOS_STORY.noite, W = 1080, H = 1920, c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const g = c.createRadialGradient(W, 0, 100, W * .7, H * .3, H); g.addColorStop(0, E.fundo[0]); g.addColorStop(1, E.fundo[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // brilhos
    c.globalAlpha = .18; c.fillStyle = E.destaque;
    [[860, 260, 220], [140, 1500, 160], [960, 1700, 90]].forEach(b => { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill(); });
    c.globalAlpha = 1;
    c.textAlign = 'center';
    // marca
    c.font = '700 52px Outfit, Inter, sans-serif';
    const mw = c.measureText('Lumi Agenda').width;
    c.fillStyle = E.destaque; c.beginPath(); c.arc(W / 2 - mw / 2 - 16, 190, 13, 0, 7); c.fill();
    c.fillStyle = E.texto; c.fillText('Lumi Agenda', W / 2 + 14, 208);
    // selo
    const sel = (titulo || 'Promoção relâmpago').toUpperCase();
    c.font = '700 40px Outfit, Inter, sans-serif';
    const lw = c.measureText(sel).width + 90;
    c.fillStyle = E.pill; c.beginPath(); c.roundRect((W - lw) / 2, 330, lw, 92, 46); c.fill();
    c.fillStyle = E.pillTxt; c.fillText(sel, W / 2, 391);
    // nome da promoção
    c.fillStyle = E.texto; c.font = '800 112px Outfit, Inter, sans-serif';
    const ls = quebrar(c, p.nome, 900).slice(0, 2);
    ls.forEach((l, i) => c.fillText(l, W / 2, 580 + i * 118));
    let y = 580 + (ls.length - 1) * 118 + 20;
    // % OFF
    c.fillStyle = E.destaque; c.font = '900 300px Outfit, Inter, sans-serif'; c.fillText(num(p.desconto_pct) + '%', W / 2, y + 290);
    c.font = '800 100px Outfit, Inter, sans-serif'; c.fillText('OFF', W / 2, y + 405);
    c.fillStyle = E.mute; c.font = '500 44px Inter, sans-serif'; c.fillText('na sua assinatura do Lumi Agenda', W / 2, y + 485);
    // cupom
    y += 560;
    c.setLineDash([18, 14]); c.lineWidth = 5; c.strokeStyle = E.destaque;
    c.beginPath(); c.roundRect(150, y, W - 300, 210, 36); c.stroke(); c.setLineDash([]);
    c.fillStyle = E.mute; c.font = '500 40px Inter, sans-serif'; c.fillText('Use o cupom', W / 2, y + 70);
    c.fillStyle = E.texto; c.font = '800 92px Outfit, Inter, sans-serif'; c.fillText(p.codigo, W / 2, y + 170);
    y += 285;
    if (p.valido_ate) { c.fillStyle = E.mute; c.font = '600 44px Inter, sans-serif'; c.fillText('Válido até ' + fmtDMA(p.valido_ate).slice(0, 5), W / 2, y); }
    // rodapé
    c.fillStyle = E.texto; c.font = '600 44px Inter, sans-serif';
    c.fillText('Agenda online para studios', W / 2, H - 215); c.fillText('de cílios, depilação e estética', W / 2, H - 158);
    const w = IND_DADOS && IND_DADOS.whatsapp_lumi;
    c.fillStyle = E.mute; c.font = '500 40px Inter, sans-serif';
    c.fillText(w ? 'Chame no WhatsApp ' + fone(w.length > 11 ? w.slice(2) : w) : 'Chame a gente no WhatsApp', W / 2, H - 80);
  }
  async function janelaStory(p) {
    try { await document.fonts.load('800 100px Outfit'); await document.fonts.load('500 40px Inter'); } catch (e) { /* usa a fonte do sistema */ }
    let estilo = 'noite';
    const desenhar = () => {
      $('janela').innerHTML = '<h3>Story: ' + esc(p.nome) + '</h3>' +
        '<label class="f" style="margin-top:10px;font-size:14px">Frase do topo<input class="inp" id="stTitulo" value="' + esc($('stTitulo') ? $('stTitulo').value : 'Promoção relâmpago') + '"></label>' +
        '<div class="opts" id="stEstilo" style="margin-top:10px">' + Object.keys(ESTILOS_STORY).map(k => '<button type="button" class="opt' + (k === estilo ? ' on' : '') + '" data-v="' + k + '">' + ESTILOS_STORY[k].nome + '</button>').join('') + '</div>' +
        '<canvas id="storeCanvas" width="1080" height="1920"></canvas>' +
        '<div class="acoes"><button class="btn" type="button" id="stFechar">Fechar</button><button class="go" type="button" id="stBaixar">Baixar imagem</button></div>';
      desenharStory($('storeCanvas'), p, estilo, $('stTitulo').value);
    };
    desenhar(); $('veu').hidden = false;
    $('janela').oninput = ev => { if (ev.target.id === 'stTitulo') desenharStory($('storeCanvas'), p, estilo, ev.target.value); };
    $('janela').onclick = async ev => {
      if (ev.target.closest('#stFechar')) { $('veu').hidden = true; return; }
      const b = ev.target.closest('#stEstilo [data-v]'); if (b) { estilo = b.dataset.v; desenhar(); return; }
      if (ev.target.closest('#stBaixar')) {
        const nome = 'story-' + p.codigo.toLowerCase() + '.png';
        $('storeCanvas').toBlob(async blob => {
          const arq = new File([blob], nome, { type: 'image/png' });
          // No celular, abre o "Compartilhar" (dá para salvar na galeria ou mandar direto para o Instagram)
          if (navigator.canShare && navigator.canShare({ files: [arq] })) { try { await navigator.share({ files: [arq], title: p.nome }); return; } catch (e) { /* cancelou: baixa normal */ } }
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove();
          toast('Imagem baixada ✓');
        }, 'image/png');
      }
    };
    $('janela').onsubmit = null;
  }
  document.addEventListener('click', ev => {
    if (ev.target.closest('#prNova')) { janelaPromo(null); return; }
    const e1 = ev.target.closest('[data-editpromo]'); if (e1) { janelaPromo(IND_DADOS.promocoes.find(x => x.id_promo === e1.dataset.editpromo)); return; }
    const s1 = ev.target.closest('[data-story]'); if (s1) janelaStory(IND_DADOS.promocoes.find(x => x.id_promo === s1.dataset.story));
  });

  /** Detalhes do studio: aplicar cupom de promoção na cobrança pendente. */
  async function aplicarCupomStudio() {
    const cod = $('dPromo').value.trim(); if (!cod) { toast('Digite o cupom da promoção.'); return; }
    carregando(true, 'Aplicando o cupom…');
    try {
      const j = await api('masterAplicarCupom', { id_estabelecimento: ATUAL.id_estabelecimento, codigo: cod });
      toast('Cupom ' + j.codigo + ': cobrança de ' + brl(j.antes) + ' foi para ' + brl(j.valor_agora) + ' ✓', 4000);
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4500); }
    finally { carregando(false); }
  }

  // Instalável no celular como app (ícone dourado "Lumi Master")
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('../sw.js').catch(() => { /* sem problema */ });
  }

  // ---------------------------------------------------------------
  // 11. Começo
  // ---------------------------------------------------------------
  if (LUMI_API.indexOf('COLE-AQUI') >= 0) { mostrar('telaEntrar'); $('errEntrar').textContent = 'Cole a URL da API na linha LUMI_API do master.js.'; }
  else if (TOKEN && LOCAL.ler()) {
    // Abre na hora com a última lista salva e atualiza por trás
    const salvo = LOCAL.ler();
    LISTA = salvo.lista;
    if (salvo.planos && Object.keys(salvo.planos).length) PLANOS = salvo.planos;
    lerPeriodos(salvo); if (salvo.regras_indicacao) REGRAS_IND = salvo.regras_indicacao;
    mostrar('telaInicio'); desenharInicio();
    carregarLista(false, true);
  }
  else if (TOKEN) carregarLista();
  else mostrar('telaEntrar');

  // ---------------------------------------------------------------
  // 12. v3.3: aba Cupons
  //  No alto (fixo): os SEUS cupons master, com liga e desliga.
  //  Embaixo: todos os studios em ordem alfabética, com "Habilitar master"
  //  (o próprio cupom do studio passa a valer 1 mês grátis) e "Fixar"
  //  (igual fixar conversa no WhatsApp: fica no alto, mas sempre abaixo
  //  dos seus cupons).
  // ---------------------------------------------------------------
  let CUP = null, CUP_BUSCA = '';
  async function abrirCupons(silencioso) {
    mostrar('telaCupons');
    if (!CUP) $('cupMeus').innerHTML = '<div class="empty">Carregando…</div>';
    try {
      CUP = await api('masterCupons');
      if (CUP.regras) REGRAS_IND = CUP.regras;
      desenharCupons();
    } catch (e) { if (e.tipo !== 'sessao' && !silencioso) toast(e.message, 5000); }
  }
  // ---- v4.8: cupom para divulgação (1 mês + videochamada grátis, um studio por código) ----
  let DV_TODOS = false;
  function desenharDivulga() {
    const cx = $('cupDivulga'), l = CUP.divulgacao;
    cx.hidden = !l; if (!l) return;   // o servidor ainda é o antigo
    const a = l.find(p => !p.usado), resto = l.filter(p => p !== a), ver = DV_TODOS ? resto : resto.slice(0, 5);
    const chave = p => '<label class="sw" title="Ligar ou desligar"><input type="checkbox" data-dvligar="' + esc(p.id) + '" aria-label="Cupom ' + esc(p.codigo) + ' ligado"' + (p.ativo ? ' checked' : '') + '><i></i></label>';
    cx.innerHTML = '<h3 style="font-size:18px">Cupom para divulgação</h3>' +
      '<p class="hint" style="margin:4px 0 0">Dá <b>1 mês grátis e a videochamada grátis</b> no Ultimate mensal. Cada código vale para um studio só.</p>' +
      (a ? '<div class="dv-atual' + (a.ativo ? '' : ' off') + '"><div class="dv-topo"><span class="dv-cod">' + esc(a.codigo) + '</span>' + chave(a) + '</div>' +
        '<small>' + (a.nome ? 'Para ' + esc(a.nome) + ' · ' : '') + (a.ativo ? 'Ligado, ainda não foi usado' : 'Desligado: ninguém consegue usar') + '</small>' +
        '<div class="dv-acts"><button class="btn" type="button" data-copiar="' + esc(a.codigo) + '">Copiar código</button><button class="btn" type="button" data-copiar="' + esc(a.link) + '">Copiar link</button><button class="btn" type="button" data-dveditar="' + esc(a.id) + '">Editar</button></div></div>'
        : '<div class="empty" style="margin:12px 0">Nenhum cupom esperando. Gere um novo para mandar.</div>') +
      '<button class="go" type="button" id="dvGerar" style="width:100%">Gerar novo cupom</button>' +
      (resto.length ? '<h4 style="font-size:15px;margin:18px 0 0">Cupons anteriores</h4><p class="hint" style="margin:2px 0 0">Continuam valendo até alguém usar ou você desligar.</p><div class="dv-lista">' + ver.map(p =>
        '<div class="promo cup-meu' + (p.usado || p.ativo ? '' : ' off') + '"><div class="grow"><b>' + esc(p.codigo) + '</b><small>' + (p.nome ? 'Para ' + esc(p.nome) + ' · ' : '') +
        (p.usado ? '<span class="tag g">Usado</span> por ' + esc(p.usado.studio) + ', em ' + fmtDMA(p.usado.em) : (p.ativo ? 'Esperando usar' : 'Desligado') + ' · criado em ' + fmtDMA(p.criado_em.slice(0, 10))) + '</small></div>' +
        (p.usado ? '' : chave(p) + '<button class="btn" type="button" data-copiar="' + esc(p.codigo) + '">Copiar</button><button class="btn" type="button" data-dveditar="' + esc(p.id) + '">Editar</button>') + '</div>').join('') + '</div>' +
        (resto.length > ver.length ? '<button class="btn" type="button" id="dvTodos" style="width:100%;margin-top:8px">Ver todos (' + resto.length + ')</button>' : '') : '');
  }
  /** Chama o servidor e redesenha. Devolve a resposta, ou null se não deu. */
  async function fazDivulga(op, dados, espera, noErro) {
    carregando(true, espera);
    try {
      const r = await api('masterDivulgacao', Object.assign({ op: op }, dados));
      CUP.divulgacao = r.divulgacao;
      if (IND_DADOS) IND_DADOS.divulgacao = r.divulgacao.filter(p => p.ativo && !p.usado).map(p => p.codigo);
      desenharDivulga(); return r;
    } catch (e) { if (e.tipo !== 'sessao') { if (noErro) noErro(e.message); else toast(e.message, 5000); } return null; }
    finally { carregando(false); }
  }
  function janelaDivulga(p) {
    $('janela').innerHTML = '<h3>Editar cupom</h3><form class="f" style="margin-top:10px"><label>Código<input class="inp" id="dvCod" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="Ex.: LUMI SLR" value="' + esc(p.codigo) + '"></label>' +
      '<label>Para qual studio? (só você vê)<input class="inp" id="dvNome" autocomplete="off" maxlength="60" placeholder="Ex.: Studio Lívia Ribeiro" value="' + esc(p.nome) + '"></label>' +
      '<p class="hint" style="margin:0">Se você já mandou este código, mande o novo: o antigo para de funcionar.</p>' +
      '<p class="err" id="errDv"></p><div class="acoes"><button class="btn" type="button" data-dvvoltar>Voltar</button><button class="go" type="submit">Salvar</button></div>' +
      '<button class="btn" type="button" data-dvexcluir style="width:100%;color:var(--red)">Excluir este cupom</button></form>';
    $('veu').hidden = false;
    $('janela').onclick = async ev => {
      if (ev.target.closest('[data-dvvoltar]')) { $('veu').hidden = true; return; }
      if (!ev.target.closest('[data-dvexcluir]')) return;
      if (!(await perguntar('Excluir o cupom ' + p.codigo + '?', 'Se alguém já recebeu este código, ele para de funcionar.', 'Excluir'))) return;
      if (await fazDivulga('excluir', { id: p.id }, 'Excluindo…')) toast('Cupom excluído');
    };
    $('janela').onsubmit = async ev => {
      ev.preventDefault();
      if (await fazDivulga('salvar', { id: p.id, codigo: $('dvCod').value, nome: $('dvNome').value }, 'Salvando…', m => { $('errDv').textContent = m; })) { $('veu').hidden = true; toast('Cupom salvo ✓'); }
    };
  }
  const textoMaster = p => diasGratis(p.dias_teste || REGRAS_IND.especial.dias_teste || 30) + ' (Ultimate mensal)';
  function desenharCupons() {
    desenharDivulga();
    const meus = (CUP.meus || []).filter(p => p.tipo === 'master');
    $('cupMeus').innerHTML = '<div style="display:flex;gap:10px;align-items:center"><h3 style="font-size:18px;flex:1">Meus cupons</h3><button class="go" type="button" id="cupNovo" style="width:auto;min-height:44px">+ Novo cupom</button></div>' +
      '<p class="hint" style="margin:4px 0 10px">Cupons seus para divulgar (ex.: LUMI30). Quem se cadastra com eles ganha ' + esc(REGRAS_IND.especial.texto) + '. Desligue quando a promoção acabar: quem já entrou continua com o mês grátis.</p>' +
      '<div class="pags">' + (meus.length ? meus.map(p => '<div class="promo cup-meu' + (sim(p.ativo) ? '' : ' off') + '"><div class="grow"><b>' + esc(p.nome) + '</b> <span class="cupom esp">' + esc(p.codigo) + '</span>' +
        '<small>' + esc(textoMaster(p)) + (p.valido_ate ? ' · até ' + fmtDMA(p.valido_ate) : '') + ' · ' + p.usos + ' cadastro(s), ' + p.pagos + ' pagando' + (sim(p.ativo) && !p.valendo ? ' · venceu' : '') + '</small></div>' +
        '<label class="sw" title="Ligar ou desligar"><input type="checkbox" data-ligar="' + esc(p.id_promo) + '"' + (sim(p.ativo) ? ' checked' : '') + '><i></i></label>' +
        '<button class="btn" type="button" data-copiar="' + esc(p.link_cadastro) + '">Link</button><button class="btn" type="button" data-editmaster="' + esc(p.id_promo) + '">Editar</button></div>').join('')
        : '<div class="empty">Nenhum cupom seu ainda. Toque em "+ Novo cupom".</div>') + '</div>';
    desenharStudiosCupom();
  }
  function desenharStudiosCupom() {
    const q = soCupom(CUP_BUSCA).toLowerCase(), qn = String(CUP_BUSCA || '').toLowerCase();
    const lista = (CUP.studios || []).filter(s => !qn || String(s.nome_studio).toLowerCase().includes(qn) || String(s.nome_pessoa).toLowerCase().includes(qn) || String(s.cupom).toLowerCase().includes(q) || String(s.telefone).includes(qn.replace(/\D/g, '') || '§'));
    const fix = lista.filter(s => s.fixado).length;
    $('cupStudios').innerHTML = lista.length ? lista.map((s, i) => (i === fix && fix ? '<div class="cup-sep">Todos os studios (A a Z)</div>' : '') +
      '<div class="cup-st' + (s.fixado ? ' fix' : '') + '"><div class="grow"><b>' + (s.fixado ? '📌 ' : '') + esc(s.nome_studio) + '</b>' +
      '<small>' + esc(s.nome_pessoa) + ' · ' + (s.cupom ? '<span class="cupom' + (s.master ? ' esp' : '') + '">' + esc(s.cupom) + '</span>' : 'sem cupom') + (s.indicados ? ' · ' + s.indicados + ' indicada(s)' : '') + '</small>' +
      '<small class="cup-regra">' + (s.master ? '✓ Master: ' + esc(REGRAS_IND.especial.texto) : 'Normal: ' + (num(REGRAS_IND.normal.dias_teste) || 7) + ' dias grátis' + (num(REGRAS_IND.normal.desconto) ? ' + ' + esc(String(REGRAS_IND.normal.texto).toLowerCase()) : '')) + '</small></div>' +
      '<div class="cup-acts"><button class="btn' + (s.master ? ' on' : '') + '" type="button" data-master="' + esc(s.id_estabelecimento) + '">' + (s.master ? 'Master ✓' : 'Habilitar master') + '</button>' +
      '<button class="btn" type="button" data-fixar="' + esc(s.id_estabelecimento) + '">' + (s.fixado ? 'Desafixar' : 'Fixar') + '</button>' +
      (s.cupom ? '<button class="btn" type="button" data-copiar="' + esc(s.link_cadastro) + '">Link</button>' : '') + '</div></div>').join('')
      : '<div class="empty">Nenhum studio encontrado.</div>';
  }
  async function marcarStudioCupom(id, campo) {
    const s = CUP.studios.find(x => x.id_estabelecimento === id); if (!s) return;
    if (campo === 'master' && !s.master) {
      const ok = await perguntar('Habilitar o cupom master?', 'Quem se cadastrar com o cupom ' + esc(s.cupom || 'de ' + s.nome_studio) + ' vai ganhar ' + esc(REGRAS_IND.especial.texto) + '. Dá para desabilitar quando quiser.', 'Habilitar');
      if (!ok) return;
    }
    carregando(true, 'Salvando…');
    try {
      const r = await api('masterMarcarStudio', campo === 'master' ? { id_estabelecimento: id, master: !s.master } : { id_estabelecimento: id, fixado: !s.fixado });
      Object.assign(s, { master: r.master, fixado: r.fixado, cupom: r.cupom });
      if (campo === 'fixado') await abrirCupons(true); else desenharStudiosCupom();
      const e = LISTA.find(x => x.id_estabelecimento === id); if (e) { e.cupom_especial = r.master ? 'sim' : 'nao'; e.cupom_50 = r.master ? r.cupom : ''; }
      toast(campo === 'master' ? (r.master ? 'Cupom ' + r.cupom + ' agora é master ✓' : 'Cupom ' + r.cupom + ' voltou ao normal') : (r.fixado ? 'Fixado no alto 📌' : 'Desafixado'));
    } catch (e) { if (e.tipo !== 'sessao') toast(e.message, 5000); }
    finally { carregando(false); }
  }
  /** Janela para criar ou editar um cupom master seu. */
  function janelaCupomMaster(p) {
    const diasOp = [7, 15, 30, 45, 60];
    let dias = p ? num(p.dias_teste) || 30 : num(REGRAS_IND.especial.dias_teste) || 30;
    if (diasOp.indexOf(dias) < 0) diasOp.push(dias);
    let ativo = p ? sim(p.ativo) : true;
    const desenhar = () => {
      const nome = $('cmNome') ? $('cmNome').value : (p ? p.nome : ''), cod = $('cmCodigo') ? $('cmCodigo').value : (p ? p.codigo : ''), ate = $('cmAte') ? $('cmAte').value : (p ? p.valido_ate : '');
      $('janela').innerHTML = '<h3>' + (p ? 'Editar cupom' : 'Novo cupom master') + '</h3>' +
        '<form class="f" id="formCm" style="margin-top:10px"><label>Nome (só para você)<input class="inp" id="cmNome" required placeholder="Ex.: Lançamento Instagram" value="' + esc(nome) + '"></label>' +
        '<label>Cupom<input class="inp" id="cmCodigo" autocapitalize="characters" placeholder="Ex.: LUMI30" value="' + esc(cod) + '"></label>' +
        '<div class="campo"><span>Dias grátis</span><div class="opts" id="cmDias">' + diasOp.sort((a, b) => a - b).map(v => '<button type="button" class="opt' + (v === dias ? ' on' : '') + '" data-v="' + v + '">' + v + ' dias</button>').join('') + '</div></div>' +
        '<label>Vale até (opcional)<input class="inp" id="cmAte" type="date" value="' + esc(ate) + '"></label>' +
        '<div class="campo"><span>Situação</span><div class="opts" id="cmAtivo"><button type="button" class="opt' + (ativo ? ' on' : '') + '" data-v="sim">Ligado</button><button type="button" class="opt' + (!ativo ? ' on' : '') + '" data-v="nao">Desligado</button></div></div>' +
        '<p class="err" id="errCm"></p><div class="acoes"><button class="btn" type="button" id="cmVoltar">Voltar</button><button class="go" type="submit">Salvar</button></div></form>';
    };
    desenhar(); $('veu').hidden = false;
    $('janela').onclick = ev => {
      if (ev.target.closest('#cmVoltar')) { $('veu').hidden = true; return; }
      const d = ev.target.closest('#cmDias [data-v]'); if (d) { dias = num(d.dataset.v); desenhar(); return; }
      const b = ev.target.closest('#cmAtivo [data-v]'); if (b) { ativo = b.dataset.v === 'sim'; desenhar(); }
    };
    $('janela').onsubmit = async ev => {
      ev.preventDefault();
      carregando(true, 'Salvando…');
      try {
        await api('masterSalvarPromo', { promo: { id_promo: p ? p.id_promo : undefined, tipo: 'master', nome: $('cmNome').value, codigo: $('cmCodigo').value, dias_teste: dias, valido_ate: $('cmAte').value, ativo: ativo ? 'sim' : 'nao' } });
        $('veu').hidden = true; await abrirCupons(true);
        toast('Cupom salvo ✓');
      } catch (err) { if (err.tipo !== 'sessao') $('errCm').textContent = err.message; }
      finally { carregando(false); }
    };
  }
  $('telaCupons').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'dvGerar') return void fazDivulga('gerar', {}, 'Gerando…').then(r => { if (r) toast('Novo cupom: ' + r.codigo + ' ✓', 3500); });
    if (b.id === 'dvTodos') { DV_TODOS = true; return desenharDivulga(); }
    if (b.dataset.dveditar) return janelaDivulga(CUP.divulgacao.find(p => p.id === b.dataset.dveditar));
    if (b.id === 'cupNovo') return janelaCupomMaster(null);
    if (b.dataset.editmaster) return janelaCupomMaster(CUP.meus.find(p => p.id_promo === b.dataset.editmaster));
    if (b.dataset.master) return marcarStudioCupom(b.dataset.master, 'master');
    if (b.dataset.fixar) return marcarStudioCupom(b.dataset.fixar, 'fixado');
  });
  $('telaCupons').addEventListener('change', async ev => {
    const dv = ev.target.closest('[data-dvligar]');
    if (dv) { if (await fazDivulga('ligar', { id: dv.dataset.dvligar, ativo: dv.checked }, 'Salvando…')) toast(dv.checked ? 'Cupom ligado ✓' : 'Cupom desligado'); else dv.checked = !dv.checked; return; }
    const x = ev.target.closest('[data-ligar]'); if (!x) return;
    const p = CUP.meus.find(y => y.id_promo === x.dataset.ligar); if (!p) return;
    carregando(true, 'Salvando…');
    try {
      await api('masterSalvarPromo', { promo: { id_promo: p.id_promo, tipo: 'master', nome: p.nome, codigo: p.codigo, dias_teste: p.dias_teste, valido_ate: p.valido_ate, ativo: x.checked ? 'sim' : 'nao' } });
      await abrirCupons(true);
      toast(x.checked ? 'Cupom ' + p.codigo + ' ligado ✓' : 'Cupom ' + p.codigo + ' desligado');
    } catch (err) { x.checked = !x.checked; if (err.tipo !== 'sessao') toast(err.message, 5000); }
    finally { carregando(false); }
  });
  $('cupBusca').addEventListener('input', () => { CUP_BUSCA = $('cupBusca').value; if (CUP) desenharStudiosCupom(); });

  // ---------------------------------------------------------------
  // 13. v3.4: Página de vendas
  //  O link (com ou sem cupom) para divulgar, a mensagem pronta e quem
  //  começou a assinar por ela: quem pagou e quem parou no meio.
  // ---------------------------------------------------------------
  let VD = null, VD_CUPOM = '', VD_FILTRO = 'todas', VD_TESTE = null;
  async function abrirVendas(silencioso) {
    mostrar('telaVendas');
    if (!VD) $('vdLink').innerHTML = '<div class="empty">Carregando…</div>';
    try { VD = await api('masterAssinaturas'); desenharVendas(); }
    catch (e) { if (e.tipo !== 'sessao' && !silencioso) toast(e.message, 5000); }
  }
  const linkVd = () => VD.link + (VD_CUPOM ? '?c=' + encodeURIComponent(VD_CUPOM) : '');
  function textoVd() {
    const c = (VD.cupons || []).find(x => x.codigo === VD_CUPOM);
    return 'Oi! Conheça o Lumi Agenda, a agenda online para studios de cílios, depilação e estética. 💛\n\nSuas clientes marcam sozinhas pelo link, o sinal cai no Pix e a confirmação é automática.' +
      (c ? '\n\nCom o cupom ' + c.codigo + ': ' + c.texto + '.' : '') + '\n\nVeja tudo e assine por aqui:\n' + linkVd();
  }
  function desenharVendas() {
    const linha = (ok, t) => '<div class="' + (ok ? '' : 'nao') + '"><i>' + (ok ? '✓' : '!') + '</i><span>' + t + '</span></div>';
    $('vdLink').innerHTML = '<h3 style="font-size:18px">Seu link para divulgar</h3><p class="hint" style="margin:4px 0 0">Coloque na bio do Instagram, nos stories e nas mensagens. A pessoa conhece o sistema, escolhe o plano, coloca o cartão ou paga no Pix e já recebe o login.</p>' +
      '<div class="vd-link">' + esc(linkVd().replace(/^https:\/\//, '')) + '</div>' +
      ((VD.cupons || []).length ? '<div class="campo" style="margin-bottom:14px"><span>Link já com cupom?</span><div class="opts">' + [{ codigo: '', texto: '' }].concat(VD.cupons).map(c =>
        '<button type="button" class="opt' + (c.codigo === VD_CUPOM ? ' on' : '') + '" data-vcupom="' + esc(c.codigo) + '">' + (c.codigo ? esc(c.codigo) + '<small>' + esc(c.curto) + '</small>' : 'Sem cupom<small>preço normal</small>') + '</button>').join('') + '</div></div>' : '') +
      '<div class="vd-acts"><button class="go" type="button" data-vcopiar>Copiar link</button><button class="btn wa" type="button" data-vwhats>Enviar no WhatsApp</button><a class="btn" href="' + esc(linkVd()) + '" target="_blank" rel="noopener">Ver a página</a></div>' +
      '<div class="vd-st">' + linha(VD.pagamento_ligado, VD.pagamento_ligado ? 'Pix ligado: o pagamento cai na sua conta e o login sai na hora.' : 'Pagamento desligado. Na planilha: menu Lumi Agenda &gt; Mercado Pago: receber assinaturas e mensalidades (chaves).') +
        (VD.pagamento_ligado ? linha(VD.cartao_ligado, VD.cartao_ligado ? 'Cartão automático ligado: 7 dias grátis e depois cobra sozinho todo mês.' : 'Cartão automático desligado. Para ligar, cole também a Public Key no mesmo menu da planilha.') : '') + '</div>' +
      // Teste de verdade: cupom sorteado que vence hoje e deixa o Standard em cerca de R$ 1 (no cartão, a primeira cobrança sai hoje)
      (!VD.pagamento_ligado ? '' : '<div class="vd-teste">' + (VD_TESTE ?
        '<b>Link de teste pronto. Vale só hoje.</b><p>Abra numa janela anônima e assine o ' + esc(VD_TESTE.plano) + ' por ' + brl(VD_TESTE.valor) + ', no cartão ou no Pix. Use um e-mail diferente do da sua conta do Mercado Pago.</p>' +
        '<p>No cartão, a cobrança de ' + brl(VD_TESTE.valor) + ' sai ainda hoje. <b>Depois do teste, exclua o studio</b> (ou desligue a cobrança automática em Detalhes) para não cobrar o valor normal no mês que vem.</p>' +
        '<div class="vd-link">' + esc(VD_TESTE.link.replace(/^https:\/\//, '')) + '</div><button class="btn" type="button" data-vcopiarteste>Copiar link de teste</button>'
        : '<b>Antes de divulgar, faça uma assinatura de verdade</b><p>O link de teste deixa a primeira mensalidade em cerca de R$ 1 e para de funcionar hoje à meia-noite.</p><button class="btn" type="button" data-vteste>Testar com R$ 1</button>') + '</div>');
    const l = VD.assinaturas || [], pagas = l.filter(a => a.situacao === 'paga'), abertas = l.filter(a => a.situacao !== 'paga');
    $('vdFiltros').innerHTML = [['todas', 'Todas', l.length], ['paga', 'Assinaram', pagas.length], ['aberta', 'Não terminaram', abertas.length]].map(f =>
      '<button type="button" class="chip' + (VD_FILTRO === f[0] ? ' on' : '') + '" data-vfiltro="' + f[0] + '">' + f[1] + ' (' + f[2] + ')</button>').join('');
    const ver = VD_FILTRO === 'paga' ? pagas : VD_FILTRO === 'aberta' ? abertas : l;
    $('vdLista').innerHTML = ver.length ? ver.map(a => {
      const paga = a.situacao === 'paga', quando = String(paga ? a.pago_em : a.criado_em), per = PERIODOS[a.periodo];
      const msg = paga ? 'Oi, ' + a.nome_pessoa.split(' ')[0] + '! Aqui é do Lumi Agenda. Seja bem-vinda! 💛 Conseguiu entrar no painel?'
        : 'Oi, ' + a.nome_pessoa.split(' ')[0] + '! Aqui é do Lumi Agenda. Vi que você começou a assinar e não terminou. Posso te ajudar? 💛';
      return '<div class="cup-st"><div class="grow"><b>' + esc(a.nome_studio) + '</b><small>' + esc(a.nome_pessoa) + ' · ' + esc(NOMES_PLANOS[a.plano] || a.plano) + (per && a.periodo !== 'mensal' ? ' ' + esc(per.nome.toLowerCase()) : '') + ' · ' + brl(a.valor) + (a.adicionais ? ' · com ' + esc(a.adicionais.toLowerCase()) : '') + (a.cupom ? ' · ' + esc(a.cupom) : '') + '</small>' +
        '<small>' + (paga ? '<span class="tag g">' + (a.forma === 'cartão automático' ? 'Cartão automático' : 'Pagou' + (a.forma ? ' · ' + esc(a.forma) : '')) + '</span> ' : '<span class="tag y">Não terminou</span> ') + esc(fmtDMA(quando.slice(0, 10))) + ' às ' + esc(quando.slice(11, 16)) + (a.observacao ? ' · ' + esc(a.observacao) : '') + '</small></div>' +
        '<div class="cup-acts"><a class="btn" href="' + esc(wa(a.whatsapp, msg)) + '" target="_blank" rel="noopener">WhatsApp</a>' + (paga ? '<button class="btn" type="button" data-reenviar="' + esc(a.id_assinatura) + '">Reenviar acesso</button>' : '') + '</div></div>';
    }).join('') : '<div class="empty">' + (l.length ? 'Ninguém neste filtro.' : 'Ninguém ainda. Divulgue o link acima e quem começar a assinar aparece aqui.') + '</div>';
  }
  $('telaVendas').addEventListener('click', async ev => {
    const b = ev.target.closest('button'); if (!b || !VD) return;
    if ('vcupom' in b.dataset) { VD_CUPOM = b.dataset.vcupom; return desenharVendas(); }
    if (b.dataset.vfiltro) { VD_FILTRO = b.dataset.vfiltro; return desenharVendas(); }
    if ('vcopiar' in b.dataset) return copiar(linkVd());
    if ('vcopiarteste' in b.dataset) return copiar(VD_TESTE.link);
    if ('vteste' in b.dataset) {
      carregando(true, 'Preparando…');
      try { VD_TESTE = await api('masterTestarAssinatura'); desenharVendas(); }
      catch (e) { if (e.tipo !== 'sessao') toast(e.message, 5000); }
      finally { carregando(false); }
      return;
    }
    if ('vwhats' in b.dataset) return void window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(textoVd()), '_blank', 'noopener');
    if (b.dataset.reenviar) {
      carregando(true, 'Enviando…');
      try { const r = await api('masterReenviarAcesso', { id_assinatura: b.dataset.reenviar }); toast(r.mensagem, 4000); }
      catch (e) { if (e.tipo !== 'sessao') toast(e.message, 5000); }
      finally { carregando(false); }
    }
  });
  // ---------------------------------------------------------------
  // 14. v4.6: aba Agendamentos
  //  O que as clientes já pagaram: implementação (R$ 149,90) e
  //  videochamada. Mesmo desenho da tela Hoje do painel: cartão escuro,
  //  4 quadrados e uma janela para cada assunto.
  //  Seus horários vão de domingo a sábado e se repetem sozinhos.
  // ---------------------------------------------------------------
  let AG = null;                 // resposta de masterAgenda
  let AG_JAN = '';               // janela aberta: impl, video, horas, valor ou remarcar
  let AG_DIAS = [], AG_MUDOU = false;   // horários da semana aberta (ainda sem salvar)
  let AG_REM = null;             // remarcação em andamento
  let agVolta = null;

  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES_AG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const diaDaSemana = s => new Date(s + 'T12:00:00Z').getUTCDay();
  const maisDias = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const maiusc = s => s.charAt(0).toUpperCase() + s.slice(1);
  const minDe = h => num(h.slice(0, 2)) * 60 + num(h.slice(3, 5));
  const horaDe = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const agoraMin = () => { try { return minDe(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())); } catch (e) { return 0; } };
  const duracaoTxt = m => { const h = Math.floor(m / 60), r = m % 60; return !h ? r + ' min' : !r ? h + (h === 1 ? ' hora' : ' horas') : h + ' h ' + r + ' min'; };
  const semanaTxt = d => { const f = maisDias(d, 6), m = s => MESES_AG[num(s.slice(5, 7)) - 1]; return num(d.slice(8)) + (m(d) === m(f) ? '' : ' de ' + m(d)) + ' a ' + num(f.slice(8)) + ' de ' + m(f); };
  const diaTxt = s => SEMANA[diaDaSemana(s)] + ', ' + s.slice(8, 10) + '/' + s.slice(5, 7);
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const icAg = p => '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const IC_AG = {
    impl: icAg('<path d="M14.5 6.5a4 4 0 0 0-5.3 5L4 16.7V20h3.3l5.2-5.2a4 4 0 0 0 5-5.3l-2.6 2.6-2.5-.5-.5-2.5z"/>'),
    video: icAg('<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="M15.5 10.5 21 7.5v9l-5.5-3"/>'),
    horas: icAg('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M12 13v2.5l2 1.2"/>'),
    valor: icAg('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')
  };

  async function abrirAgenda(avisar) {
    mostrar('telaAgenda');
    if (!AG) $('agTela').innerHTML = '<div class="empty">Carregando…</div>'; else desenharAgenda();
    try {
      AG = await api('masterAgenda', { visto: true });
      if (AVISO_AG) AVISO_AG.novas = 0;
      pintarNovas(); desenharAgenda();
      if (avisar === true) toast('Atualizado.');
    } catch (e) {
      if (e.tipo === 'sessao') return;
      if (!AG) $('agTela').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; else toast(e.message, 5000);
    }
  }

  function desenharAgenda() {
    const r = AG.resumo, prox = AG.videos.filter(v => v.data && !v.passou)[0], novas = l => l.filter(x => x.nova).length;
    const pend = AG.videos.filter(v => v.passou).length;
    const quad = (k, tit, sub, forte, n) => '<button type="button" class="quad' + (forte === 'ouro' ? ' ouro' : '') + '" data-ag="' + k + '">' + IC_AG[k] + (n ? '<em>' + plural(n, 'nova', 'novas') + '</em>' : '') +
      '<span><b>' + tit + '</b><small' + (forte ? ' class="tem"' : '') + '>' + esc(sub) + '</small></span></button>';
    $('agAvisos').innerHTML = (AG.pagamento_ligado ? '' : '<div class="alerta r" style="margin-bottom:10px"><div class="grow"><b>Pagamento desligado</b>Ninguém consegue comprar. Na planilha: menu Lumi Agenda &gt; Mercado Pago: receber assinaturas e mensalidades (chaves).</div></div>') +
      (AG.tem_horarios ? '' : '<div class="alerta y" style="margin-bottom:10px"><div class="grow"><b>Escolha os seus horários</b>A videochamada só aparece para as clientes depois que você salvar a primeira semana.</div><button class="btn" type="button" data-ag="horas">Escolher</button></div>');
    $('agTela').innerHTML = '<div class="hero"><div class="sau">Semana de ' + esc(semanaTxt(r.inicio)) + '</div>' +
      '<div class="val">' + brl(r.valor) + '<small>já pago</small></div>' +
      '<div class="lin"><span class="pill"><b>' + r.videos + '</b> ' + (r.videos === 1 ? 'videochamada' : 'videochamadas') + '</span><span class="pill"><b>' + r.implementacoes + '</b> ' + (r.implementacoes === 1 ? 'implementação' : 'implementações') + '</span></div>' +
      (prox ? '<button type="button" class="prox" data-ag="video"><div class="h">' + esc(prox.hora) + '</div><div><span>Próxima · ' + esc(prox.data === AG.hoje ? 'hoje' : prox.data === maisDias(AG.hoje, 1) ? 'amanhã' : diaTxt(prox.data)) + '</span><b>' + esc(prox.nome_pessoa) + (prox.assunto ? ' · ' + esc(prox.assunto) : '') + '</b></div></button>' : '') + '</div>' +
      '<div class="quads">' +
      quad('impl', 'Implementações', AG.implementacoes.length ? AG.implementacoes.length + ' para fazer' : 'Nenhuma para fazer', AG.implementacoes.length ? 'ouro' : '', novas(AG.implementacoes)) +
      quad('video', 'Videochamadas marcadas', pend ? pend + ' para concluir' : AG.videos.length ? plural(AG.videos.length, 'cliente', 'clientes') : 'Nenhuma cliente', AG.videos.length, novas(AG.videos)) +
      quad('horas', 'Meus horários', !AG.tem_horarios ? 'Falta escolher' : r.livres ? plural(r.livres, 'livre', 'livres') + ' na semana' : 'Nenhum livre na semana', AG.tem_horarios) +
      quad('valor', 'Valor e duração', brl(AG.valor) + ' · ' + duracaoTxt(AG.duracao), 1) + '</div>';
  }

  // ---- janelas ----
  function janelaAg(qual, titulo, sub, corpo, pe) {
    const nova = $('agJan').hidden, mesma = AG_JAN === qual, rol = mesma ? $('agC').scrollTop : 0;
    if (nova) agVolta = document.activeElement;
    AG_JAN = qual;
    $('agT').textContent = titulo; $('agS').textContent = sub || '';
    $('agC').innerHTML = corpo; $('agP').innerHTML = pe || ''; $('agP').hidden = !pe;
    $('agJan').hidden = false; $('agC').scrollTop = rol;
    document.documentElement.classList.add('com-janela');
    if (nova) $('agFechar').focus({ preventScroll: true });
  }
  async function podeSair() {
    if (AG_JAN !== 'horas' || !AG_MUDOU) return true;
    return !!(await perguntar('Sair sem salvar?', 'Você mudou os horários desta semana e ainda não salvou.', 'Sair sem salvar'));
  }
  async function fecharAg() {
    if ($('agJan').hidden || !(await podeSair())) return;
    $('agJan').hidden = true; AG_JAN = ''; AG_MUDOU = false; AG_REM = null;
    document.documentElement.classList.remove('com-janela');
    if (agVolta && agVolta.isConnected) agVolta.focus({ preventScroll: true });
  }
  function abrirJanAg(k) {
    if (k === 'impl') return janelaImpl();
    if (k === 'video') return janelaVideos();
    if (k === 'horas') { AG_MUDOU = false; copiarDias(); return janelaHoras(); }
    if (k === 'valor') return janelaValor();
  }

  const itemAg = (x, linhas, botoes, tag) => '<div class="lx"><div>' + (x.nova || tag ? '<div class="tags">' + (x.nova ? '<span class="tag y">Nova</span>' : '') + (tag || '') + '</div>' : '') +
    linhas.filter(Boolean).map((l, i) => i ? '<small>' + l + '</small>' : '<b>' + l + '</b>').join('') + '</div><div class="bs">' + botoes + '</div></div>';
  const zap = (x, msg) => '<a class="btn wa" href="' + esc(wa(x.whatsapp, msg)) + '" target="_blank" rel="noopener">WhatsApp</a>';
  const btAg = (op, x, txt) => '<button class="btn" type="button" data-agop="' + op + '" data-id="' + esc(x.id) + '">' + txt + '</button>';
  const pessoa = x => esc(x.nome_pessoa) + (x.studio ? ' · ' + esc(x.studio) : '');
  function feitasAg(tipo) {
    const l = AG.feitas.filter(x => x.tipo === tipo);
    return !l.length ? '' : '<p class="ag-sep">Últimas concluídas</p>' + l.map(x => itemAg(Object.assign({}, x, { nova: false }), [pessoa(x), (x.situacao === 'perdida' ? 'Não apareceu' + (x.data ? ' em ' + esc(diaTxt(x.data)) : '') : 'Feita' + (x.feito_em ? ' em ' + esc(fmtDMA(x.feito_em.slice(0, 10)).slice(0, 5)) : ''))], btAg('desfazer', x, 'Desfazer'))).join('');
  }

  function janelaImpl() {
    const l = AG.implementacoes;
    janelaAg('impl', 'Implementações', l.length ? l.length + ' para fazer' : 'Nenhuma para fazer',
      (l.length ? l.map(x => itemAg(x, [esc(x.nome_pessoa), esc(x.studio), esc(fone(x.whatsapp)), 'Paga em ' + esc(fmtDMA(x.pago_em.slice(0, 10)).slice(0, 5))],
        zap(x, 'Oi, ' + primeiroNome(x.nome_pessoa) + '! Aqui é do Lumi Agenda. Vamos deixar o seu Lumi pronto? 💛 Me manda por aqui as suas fotos, os serviços com preço e duração e os seus dias e horários.') + btAg('feito', x, 'Já fiz'))).join('')
        : '<div class="empty">Quando alguém comprar a implementação, aparece aqui.</div>') + feitasAg('implementacao'));
  }

  function janelaVideos() {
    const l = AG.videos, fim = maisDias(AG.resumo.inicio, 6), sem = l.filter(v => v.data && v.data <= fim && !v.passou).length;
    const passou = l.filter(v => v.passou), marcar = l.filter(v => !v.data), vem = l.filter(v => v.data && !v.passou);
    const oi = x => 'Oi, ' + primeiroNome(x.nome_pessoa) + '! Aqui é do Lumi Agenda. ';
    const linhas = x => [x.data ? maiusc(esc(diaTxt(x.data))) + ', às ' + esc(x.hora) : 'Falta escolher o horário', pessoa(x),
      esc(fone(x.whatsapp)) + (x.duracao && x.duracao !== 60 ? ' · ' + duracaoTxt(x.duracao) : ''), x.assunto ? 'Assunto: ' + esc(x.assunto) : '', x.data ? '' : esc(x.observacao || '')];
    janelaAg('video', 'Videochamadas marcadas', l.length ? (sem === l.length || !vem.length ? plural(l.length, 'cliente', 'clientes') + (sem ? ' nesta semana' : '') : plural(l.length, 'cliente', 'clientes') + ', ' + sem + ' nesta semana') : 'Nenhuma cliente',
      passou.map(x => itemAg(x, linhas(x), btAg('feito', x, 'Já fiz') + btAg('faltou', x, 'Não apareceu'), '<span class="tag n">Já passou</span>')).join('') +
      vem.map(x => itemAg(x, linhas(x), zap(x, oi(x) + 'A nossa videochamada é ' + (x.data === AG.hoje ? 'hoje' : 'na ' + diaTxt(x.data)).replace('na sábado', 'no sábado').replace('na domingo', 'no domingo') + ', às ' + x.hora + '. Eu te chamo por vídeo aqui no WhatsApp. Deixe as suas dúvidas anotadas! 💛') + btAg('remarcar', x, 'Remarcar'))).join('') +
      marcar.map(x => itemAg(x, linhas(x), zap(x, oi(x) + 'Vamos marcar a sua videochamada? Você escolhe o horário no painel, sem pagar de novo. 💛') + btAg('remarcar', x, 'Marcar'), '<span class="tag y">Sem horário</span>')).join('') +
      (l.length ? '' : '<div class="empty">Quando alguém pagar uma videochamada, aparece aqui com o dia e a hora.</div>') + feitasAg('video'));
  }

  // ---- meus horários ----
  const copiarDias = () => { AG_DIAS = AG.dias.map(d => ({ data: d.data, on: !!d.inicio, ini: d.inicio || '15:00', fim: d.fim || '22:00', reservados: d.reservados })); };
  /** O que cabe no dia, com a mesma conta do servidor: um horário a cada (duração + intervalo). */
  function vagasDoDia(d) {
    const cabem = [], livres = [];
    for (let m = minDe(d.ini); m + AG.duracao <= minDe(d.fim); m += AG.duracao + AG.intervalo) cabem.push(m);
    cabem.forEach(m => {
      if (d.data === AG.hoje && m <= agoraMin()) return;
      if (!d.reservados.some(r => { const i = minDe(r.hora), f = i + (r.duracao || 60); return m < f + AG.intervalo && m + AG.duracao + AG.intervalo > i; })) livres.push(horaDe(m));
    });
    return { cabem: cabem.length, livres: livres };
  }
  function textoDoDia(d) {
    const res = d.reservados.map(r => r.hora + ', ' + r.nome + (r.pagando ? ' (pagando)' : '')).join(' · ');
    const nRes = plural(d.reservados.length, 'reservado', 'reservados');
    if (!d.on) return res ? '<p>' + nRes + ': ' + esc(res) + '. Continua marcado.</p>' : '';
    const v = vagasDoDia(d);
    if (!v.cabem) return '<p class="ruim">Não cabe uma videochamada de ' + duracaoTxt(AG.duracao) + '. Aumente o horário.</p>';
    if (d.data < AG.hoje) return '<p>Esse dia já passou. Vale para as próximas semanas.</p>';
    if (res) return '<p>' + plural(v.livres.length, 'livre', 'livres') + ' e ' + nRes + ': ' + esc(res) + '</p>';
    if (!v.livres.length) return '<p>Os horários de hoje já passaram.</p>';
    return '<p>' + plural(v.livres.length, 'horário', 'horários') + ': ' + lista(v.livres) + '</p>';
  }
  function opcoesHora(sel) {
    const l = [];
    for (let m = 360; m <= 1410; m += 30) l.push(horaDe(m));
    if (l.indexOf(sel) < 0) { l.push(sel); l.sort(); }
    return l.map(x => '<option' + (x === sel ? ' selected' : '') + '>' + x + '</option>').join('');
  }
  function janelaHoras() {
    janelaAg('horas', 'Meus horários', 'De domingo a sábado',
      '<div class="vh"><button class="ico" type="button" data-agsem="-7" aria-label="Semana anterior"' + (AG.semana <= AG.primeira ? ' disabled' : '') + '>‹</button><b>' + esc(semanaTxt(AG.semana)) + '</b><button class="ico" type="button" data-agsem="7" aria-label="Próxima semana"' + (AG.semana >= AG.ultima ? ' disabled' : '') + '>›</button></div>' +
      '<p class="hint" style="margin:0 0 12px;font-size:14px">' + (!AG.tem_horarios ? 'Ligue os dias em que você atende e salve. As próximas semanas repetem sozinhas.' : AG.propria ? 'Se você não mudar nada, a próxima semana repete estes horários.' : 'Repetindo os horários da última semana que você salvou.') + '</p>' +
      AG_DIAS.map((d, i) => '<div class="dl" data-dia="' + i + '"><div class="a"><b>' + maiusc(SEMANA[i]) + ', ' + d.data.slice(8) + '</b><label class="sw"><input type="checkbox" data-agon aria-label="Atender ' + SEMANA[i] + '"' + (d.on ? ' checked' : '') + '><i></i></label></div>' +
        (d.on ? '<div class="r"><select class="inp" data-aghora="ini" aria-label="Início">' + opcoesHora(d.ini) + '</select>até<select class="inp" data-aghora="fim" aria-label="Fim">' + opcoesHora(d.fim) + '</select></div>' : '') + textoDoDia(d) + '</div>').join(''),
      '<button class="go" type="button" data-agsalvar="semana">Salvar a semana</button>');
  }
  async function trocarSemana(n) {
    if (!(await podeSair())) return;
    await fazAg('masterAgenda', { semana: maisDias(AG.semana, n) }, 'Buscando…', () => { AG_MUDOU = false; copiarDias(); janelaHoras(); $('agC').scrollTop = 0; });
  }

  // ---- valor e duração ----
  function janelaValor() {
    const sel = (id, rot, l, v, nome) => '<label>' + rot + '<select class="inp" id="' + id + '">' + (l.indexOf(v) < 0 ? l.concat(v).sort((a, b) => a - b) : l).map(m => '<option value="' + m + '"' + (m === v ? ' selected' : '') + '>' + (m ? duracaoTxt(m) : nome) + '</option>').join('') + '</select></label>';
    janelaAg('valor', 'Valor e duração', 'Vale para as próximas reservas',
      '<div class="f"><div class="ag-2"><label>Valor<input class="inp" id="agValor" inputmode="decimal" autocomplete="off" value="' + esc(brl(AG.valor).replace(/\s/g, ' ')) + '"></label>' +
      sel('agDur', 'Duração', [30, 45, 60, 90, 120, 150, 180, 240], AG.duracao, '') + sel('agInt', 'Intervalo', [0, 10, 15, 20, 30, 45, 60], AG.intervalo, 'Sem intervalo') + sel('agTol', 'Tolerância', [0, 5, 10, 15, 20, 30], AG.tolerancia, 'Sem tolerância') + '</div>' +
      '<p class="hint" style="margin:0;font-size:14px">Quem já pagou continua com o valor e a duração que comprou.</p><p class="err" id="agErr"></p></div>',
      '<button class="go" type="button" data-agsalvar="valor">Salvar</button>');
  }

  // ---- remarcar ----
  async function abrirRemarcar(id) {
    const x = AG.videos.find(v => v.id === id); if (!x) return;
    carregando(true, 'Buscando horários…');
    try { const j = await api('videoHorarios', { id: id }); AG_REM = { x: x, dias: j.dias, data: '', hora: '' }; janelaRemarcar(); }
    catch (e) { if (e.tipo !== 'sessao') toast(e.message, 5000); }
    finally { carregando(false); }
  }
  function janelaRemarcar() {
    const r = AG_REM, dia = r.dias.find(d => d.data === r.data);
    janelaAg('remarcar', r.x.data ? 'Remarcar' : 'Marcar', r.x.nome_pessoa + (r.x.data ? ' · marcada para ' + diaTxt(r.x.data) + ', às ' + r.x.hora : ''),
      r.dias.length ? '<div class="ag-dias">' + (r.todos ? r.dias : r.dias.slice(0, 8)).map(d => '<button type="button" class="opt' + (d.data === r.data ? ' on' : '') + '" data-agdia="' + d.data + '">' + maiusc(SEMANA[diaDaSemana(d.data)].slice(0, 3)) + '<b>' + d.data.slice(8) + '</b><small>' + MESES_AG[num(d.data.slice(5, 7)) - 1].slice(0, 3) + '</small></button>').join('') + '</div>' + (r.todos || r.dias.length <= 8 ? '' : '<button class="lnk" type="button" data-agmais>Ver mais dias</button>') +
        (dia ? '<p class="ag-h">' + maiusc(diaTxt(dia.data)) + '</p><div class="ag-horas">' + dia.horas.map(h => '<button type="button" class="opt' + (h === r.hora ? ' on' : '') + '" data-aghr="' + h + '">' + h + '</button>').join('') + '</div>' : '')
        : '<div class="empty">Nenhum horário livre nos próximos dias. Abra mais horários em Meus horários.</div>',
      '<button class="go" type="button" data-agsalvar="remarcar"' + (r.hora ? '' : ' disabled') + '>' + (r.hora ? 'Confirmar ' + diaTxt(r.data) + ', às ' + r.hora : r.dias.length ? 'Escolha o dia e a hora' : 'Sem horários') + '</button><button class="lnk" type="button" data-ag="video">Voltar</button>');
  }

  /** Chama a API e troca a tela pela resposta (todas as ações devolvem a agenda inteira). */
  async function fazAg(acao, dados, txt, depois) {
    carregando(true, txt || 'Salvando…');
    try {
      AG = await api(acao, dados); desenharAgenda();
      if (depois) depois();
      return true;
    } catch (e) { if (e.tipo !== 'sessao') { if (AG_JAN === 'valor' && $('agErr')) $('agErr').textContent = e.message; else toast(e.message, 5000); } return false; }
    finally { carregando(false); }
  }

  $('telaAgenda').addEventListener('click', ev => { const b = ev.target.closest('[data-ag]'); if (b && AG) abrirJanAg(b.dataset.ag); });
  $('alertas').addEventListener('click', ev => { if (ev.target.closest('[data-ir-agenda]')) abrirAgenda(); });
  $('agFechar').addEventListener('click', fecharAg);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $('veu').hidden) fecharAg(); });
  $('agJan').addEventListener('change', ev => {
    const l = ev.target.closest('[data-dia]'); if (!l) return;
    const d = AG_DIAS[num(l.dataset.dia)];
    if ('agon' in ev.target.dataset) {
      d.on = ev.target.checked;
      // Dia ligado agora começa com o mesmo horário de outro dia que você já usa
      if (d.on && !AG.dias[num(l.dataset.dia)].inicio) { const o = AG_DIAS.find(z => z.on && z !== d); if (o) { d.ini = o.ini; d.fim = o.fim; } }
    }
    if (ev.target.dataset.aghora) d[ev.target.dataset.aghora] = ev.target.value;
    AG_MUDOU = true; janelaHoras();
  });
  $('agJan').addEventListener('click', async ev => {
    if (ev.target === $('agJan')) return fecharAg();
    const b = ev.target.closest('button'); if (!b || !AG) return;
    const s = b.dataset;
    if (s.ag) { AG_REM = null; return abrirJanAg(s.ag); }
    if (s.agsem) return trocarSemana(num(s.agsem));
    if ('agmais' in s) { AG_REM.todos = true; return janelaRemarcar(); }
    if (s.agdia) { AG_REM.data = s.agdia; AG_REM.hora = ''; janelaRemarcar(); return $('agC').querySelector('.ag-horas').scrollIntoView({ block: 'nearest' }); }
    if (s.aghr) { AG_REM.hora = s.aghr; return janelaRemarcar(); }
    if (s.agsalvar === 'semana') {
      const ruim = AG_DIAS.findIndex(d => d.on && !vagasDoDia(d).cabem);
      if (ruim >= 0) return toast('Confira o horário de ' + SEMANA[ruim] + '.', 4000);
      return fazAg('masterSalvarSemana', { semana: AG.semana, dias: AG_DIAS.map(d => d.on ? [d.ini, d.fim] : null) }, 'Salvando…', () => { AG_MUDOU = false; copiarDias(); janelaHoras(); toast('Semana salva. As próximas repetem sozinhas.', 3500); });
    }
    if (s.agsalvar === 'valor') {
      $('agErr').textContent = '';
      return fazAg('masterSalvarVideo', { valor: num($('agValor').value), duracao: num($('agDur').value), intervalo: num($('agInt').value), tolerancia: num($('agTol').value) }, 'Salvando…', () => { fecharAg(); toast('Salvo. Vale para as próximas reservas.', 3500); });
    }
    if (s.agsalvar === 'remarcar') {
      const r = AG_REM;
      return fazAg('masterAdicional', { id: r.x.id, op: 'remarcar', data: r.data, hora: r.hora }, 'Remarcando…', () => { AG_REM = null; janelaVideos(); toast('Pronto. Avise ' + primeiroNome(r.x.nome_pessoa) + ' no WhatsApp.', 4500); });
    }
    if (s.agop === 'remarcar') return abrirRemarcar(s.id);
    if (s.agop) {
      const x = AG.videos.concat(AG.implementacoes, AG.feitas).find(v => v.id === s.id); if (!x) return;
      if (s.agop === 'faltou' && !(await perguntar(primeiroNome(x.nome_pessoa) + ' não apareceu?', x.faltas ? 'É a segunda vez. A videochamada é encerrada e, para marcar outra, precisa pagar de novo.' : 'É a primeira vez, então dá para escolher outro horário no painel, sem pagar de novo.', 'Confirmar'))) return;
      return fazAg('masterAdicional', { id: s.id, op: s.agop }, 'Salvando…', () => {
        if (AG_JAN === 'impl') janelaImpl(); else janelaVideos();
        toast(s.agop === 'feito' ? 'Concluída.' : s.agop === 'desfazer' ? 'Voltou para a lista.' : 'Anotado.');
      });
    }
  });
})();
