/**
 * LUMI AGENDA – master.js                                   Etapa 4
 * Motor do painel master (só para você): entrar com a senha master,
 * ver números e alertas, cadastrar studios, dar baixa no Pix, cobrar
 * pelo WhatsApp, mudar plano/modelo/cor/status, gerar senha nova e
 * excluir um studio para sempre.
 * O visual fica no index.html desta mesma pasta.
 *
 * A linha LUMI_API precisa ser a MESMA URL que está no agenda.js e no painel.js.
 * Troque CHAVE_PIX pela sua chave Pix (vai na mensagem de cobrança).
 */
const LUMI_API = 'https://script.google.com/macros/s/AKfycbyPGXuS5AKQG5_d9nW4BufqYPvdptlnyi8Oi2pvlagY2pfqDOXYFjHv3XUiSxHIuAFGuA/exec';
const CHAVE_PIX = 'SUA-CHAVE-PIX-AQUI';
const VAGAS_IMPLEMENTACAO_GRATIS = 5;

(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Pequenas ajudas
  // ---------------------------------------------------------------
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = v => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; };
  const sim = v => v === true || ['sim', 'true', '1'].indexOf(String(v).toLowerCase()) >= 0;
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const soDig = v => String(v || '').replace(/\D/g, '');
  const whatsIntl = t => { const d = soDig(t); return d.length <= 11 ? '55' + d : d; };
  const fone = t => { const d = soDig(t); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : d; };
  const wa = (tel, msg) => 'https://wa.me/' + whatsIntl(tel) + '?text=' + encodeURIComponent(msg);
  const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';
  const fmtDMA = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '–';
  const hoje = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } };

  // ---------------------------------------------------------------
  // 2. Planos, modelos, cores e status
  //    Os PREÇOS vêm da API (constante PRECOS no Codigo.gs). Para criar
  //    ou mudar um plano, mude só lá. Aqui fica apenas o nome bonito.
  // ---------------------------------------------------------------
  const NOMES_PLANOS = { basico: 'Básico', completo: 'Completo', premium: 'Premium', ultimate: 'Ultimate' };
  let PLANOS = { basico: 69.90, completo: 99.90 };      // reserva, caso a API ainda não mande a lista
  const nomePlano = p => NOMES_PLANOS[p] || (p ? p.charAt(0).toUpperCase() + p.slice(1).replace(/_/g, ' ') : '–');
  const planoComSite = p => p && p !== 'basico';       // planos acima do Básico usam os modelos de site
  const MODELOS = { delicado: 'Delicado', luxo: 'Luxo', moderno: 'Moderno', requinte: 'Requinte' };
  const linkPainel = e => String(e.link || '').split('/?')[0] + '/painel/';
  const CORES = { grafite: ['#1d1b22', 'Grafite'], rosa: ['#c2416b', 'Rosa'], lilas: ['#7448c8', 'Lilás'], vinho: ['#8a2040', 'Vinho'], azul: ['#2853c9', 'Azul'] };
  const STATUS = { teste: 'Em teste', ativo: 'Ativo', vitalicio: 'Vitalício', bloqueado: 'Bloqueado', suspenso: 'Suspenso', cancelado: 'Cancelado' };
  const STATUS_DICA = { teste: 'Teste grátis', ativo: 'Pagando', vitalicio: 'Nunca paga mensalidade', suspenso: 'Pausa manual', cancelado: 'Encerrado (dados guardados)' };

  /** Situação de cobrança já pronta para a tela: texto, cor da etiqueta e peso para ordenar. */
  function situacao(e) {
    if (e.status === 'cancelado') return { txt: 'Cancelado', cls: 'n', peso: 0 };
    if (e.status === 'suspenso') return { txt: 'Suspenso', cls: 'n', peso: 1 };
    if (e.status === 'vitalicio') return { txt: 'Vitalício', cls: 'g', peso: 2 };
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
  let FILTRO = 'todos';
  let MODO = localStorage.getItem('lumi_master_modo') === 'lista' ? 'lista' : 'blocos';   // ver os studios em blocos ou em lista
  let ATUAL = null;        // studio aberto no detalhe
  let EDIT = {};           // campos em edição no detalhe

  // Cópia da última lista no aparelho: o master abre NA HORA com ela e
  // busca a lista nova por trás.
  const LOCAL = {
    k: 'lumi_master_lista',
    ler() {
      try { const x = JSON.parse(localStorage.getItem(this.k) || 'null'); return x && x.tk === TOKEN.slice(-16) && Array.isArray(x.lista) ? x : null; }
      catch (e) { return null; }
    },
    salvar(j) {
      try { localStorage.setItem(this.k, JSON.stringify({ tk: TOKEN.slice(-16), lista: j.estabelecimentos || [], planos: j.planos || null, em: Date.now() })); }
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
    if (acao === 'masterListar') LOCAL.salvar(j);
    return j;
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
  const TELAS = ['telaEntrar', 'telaInicio', 'telaNovo', 'telaCadastrado', 'telaStudio'];
  function mostrar(id) {
    TELAS.forEach(t => { $(t).hidden = t !== id; });
    const logado = id !== 'telaEntrar';
    $('btnSair').hidden = !logado; $('btnAtualizar').hidden = !logado;
    document.body.classList.toggle('logado', logado);
    $('sStudios').classList.toggle('on', id === 'telaInicio' || id === 'telaStudio');
    $('sNovo').classList.toggle('on', id === 'telaNovo' || id === 'telaCadastrado');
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

  $('btnAtualizar').addEventListener('click', () => carregarLista(true));
  // Barra lateral (computador)
  $('sAtualizar').addEventListener('click', () => carregarLista(true));
  $('sSair').addEventListener('click', () => $('btnSair').click());
  $('sNovo').addEventListener('click', () => $('btnNovo').click());
  $('ptNovo').addEventListener('click', () => $('btnNovo').click());
  $('sStudios').addEventListener('click', () => { mostrar('telaInicio'); desenharInicio(); });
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
        if (!$('telaInicio').hidden) desenharInicio();
      } catch (e) { if (e.tipo !== 'sessao') toast('Sem conexão agora. Mostrando a última lista salva.', 4000); }
      return;
    }
    carregando(true, 'Buscando studios…');
    try {
      const j = await api('masterListar');
      LISTA = j.estabelecimentos || [];
      if (j.planos && Object.keys(j.planos).length) PLANOS = j.planos;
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
    const pagantes = vivos.filter(e => e.status !== 'teste' && e.status !== 'suspenso' && e.status !== 'vitalicio');
    const emTeste = vivos.filter(e => e.status === 'teste');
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
      kpi('Ativos', pagantes.length + vitalicios.length, emTeste.length + ' em teste grátis' + (vitalicios.length ? ' · ' + vitalicios.length + ' vitalício(s)' : '')) +
      kpi('A receber', brl(aReceber), 'vencido ou vence este mês') +
      kpi('Com atraso', problemas.length, problemas.filter(e => e.pagamento.situacao === 'bloqueado').length + ' bloqueado(s)');

    // Alertas: quem vence hoje, está atrasado ou foi bloqueado
    const alertas = vivos.filter(e => e.status !== 'suspenso' && ['vence_hoje', 'atrasado', 'bloqueado'].indexOf((e.pagamento || {}).situacao) >= 0)
      .sort((a, b) => situacao(b).peso - situacao(a).peso);
    $('alertas').innerHTML = alertas.map(e => {
      const s = situacao(e), p = e.pagamento;
      const txt = p.situacao === 'bloqueado' ? 'Link bloqueado. Volta na hora quando você der baixa.'
        : p.situacao === 'atrasado' ? 'Bloqueia sozinho com mais de 3 dias de atraso.' : 'Mensalidade vence hoje.';
      return '<div class="alerta ' + (s.cls === 'r' ? 'r' : 'y') + '"><div class="grow"><b>' + esc(e.nome_studio) + ' · ' + brl(p.valor) + '</b>' + esc(txt) + '</div>' +
        '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '">Dar baixa</button></div>';
    }).join('');

    // Filtros
    const conta = f => LISTA.filter(filtroFn(f)).length;
    const FILTROS = [['todos', 'Todos'], ['atraso', 'Atrasados'], ['teste', 'Em teste'], ['ativo', 'Ativos'], ['parados', 'Suspensos/cancelados']];
    $('filtros').innerHTML = FILTROS.map(f => '<button type="button" class="chip' + (FILTRO === f[0] ? ' on' : '') + '" data-filtro="' + f[0] + '">' + f[1] + ' (' + conta(f[0]) + ')</button>').join('');
    desenharLista();
  }

  const kpi = (rot, val, sub) => '<div class="kpi"><span>' + esc(rot) + '</span><b>' + esc(val) + '</b><small>' + esc(sub) + '</small></div>';

  function filtroFn(f) {
    return e => {
      const sit = (e.pagamento || {}).situacao;
      if (f === 'atraso') return e.status !== 'cancelado' && e.status !== 'suspenso' && (sit === 'atrasado' || sit === 'bloqueado');
      if (f === 'teste') return e.status === 'teste';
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
      const temPendente = !!p.id_pagamento && e.status !== 'cancelado';
      const ini = String(e.nome_studio || '?').replace(/^(studio|estúdio|espaço|atelier)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
      return '<article class="st"><div class="cab"><div class="av" aria-hidden="true">' + esc(ini) + '</div><div class="grow"><h3>' + esc(e.nome_studio) + '</h3>' +
        '<div class="sub">' + esc(e.nome_pessoa) + ' · ' + esc(fone(e.telefone)) + '</div>' +
        '<div class="tags"><span class="tag ' + s.cls + '">' + esc(s.txt) + '</span><span class="tag n">' + esc(nomePlano(e.plano)) + (planoComSite(e.plano) ? ' · ' + esc(MODELOS[e.modelo] || 'modelo a escolher') : '') + '</span>' +
        (e.status === 'teste' ? '<span class="tag n">Teste até ' + esc(fmtDMA(e.fim_teste).slice(0, 5)) + '</span>' : '') + '</div></div></div>' +
        '<div class="info"><div><span>Mensalidade</span> ' + (e.status === 'vitalicio' ? 'Vitalício (sem mensalidade)' : brl(e.valor_mensal)) + '</div>' +
        (p.proximo_vencimento ? '<div><span>Vencimento</span> ' + fmtDMA(p.proximo_vencimento) + '</div>' : '') +
        (sim(e.implementacao_gratis) ? '<div><span>Implementação grátis</span></div>' : '') + '</div>' +
        '<div class="acoes">' +
        (temPendente ? '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '">Dar baixa no Pix</button>' : '') +
        (temPendente && s.peso >= 3 ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(linkCobranca(e)) + '">Cobrar</a>' : '') +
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
        const temPendente = !!p.id_pagamento && e.status !== 'cancelado';
        const ini = String(e.nome_studio || '?').replace(/^(studio|estúdio|espaço|atelier)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
        return '<div class="lin"><div class="av" aria-hidden="true">' + esc(ini) + '</div>' +
          '<div><b>' + esc(e.nome_studio) + '</b><small>' + esc(e.nome_pessoa) + ' · ' + esc(nomePlano(e.plano)) + '</small></div>' +
          '<div class="c3"><span class="tag ' + s.cls + '">' + esc(s.txt) + '</span></div>' +
          '<div class="c4">' + (e.status === 'vitalicio' ? 'Vitalício' : brl(e.valor_mensal)) + '</div>' +
          '<div class="c5">' + (p.proximo_vencimento ? fmtDMA(p.proximo_vencimento) : '–') + '</div>' +
          '<div class="ac">' + (temPendente ? '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '">Baixa</button>' : '') +
          (temPendente && s.peso >= 3 ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(linkCobranca(e)) + '">Cobrar</a>' : '') +
          '<button class="btn" type="button" data-abrir="' + esc(e.id_estabelecimento) + '">Detalhes</button>' +
          '<button class="btn" type="button" data-links="' + esc(e.id_estabelecimento) + '">Links</button></div></div>';
      }).join('');
  }

  $('modoVer').addEventListener('click', ev => {
    const b = ev.target.closest('[data-modo]'); if (!b) return;
    MODO = b.dataset.modo; localStorage.setItem('lumi_master_modo', MODO); desenharLista();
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
    const msg = 'Oi, ' + primeiroNome(e.nome_pessoa) + '! Tudo bem? Passando para lembrar da mensalidade do Lumi Agenda (' + e.nome_studio + '): ' +
      brl(p.valor) + ', com vencimento em ' + fmtDMA(p.proximo_vencimento) + '.\n\nChave Pix: ' + CHAVE_PIX +
      '\n\nAssim que pagar, me manda o comprovante por aqui que eu já dou baixa.' +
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
      'Mensalidade de <b>' + brl(valor) + '</b> com vencimento em ' + fmtDMA(venc) + '. Confira no extrato do banco antes de confirmar.',
      'Confirmar baixa',
      '<label class="f" style="margin-top:12px;font-size:14px">Observação (opcional)<input class="inp" id="janelaExtra" placeholder="Ex.: Pix recebido às 14h"></label>');
    if (!r) return;
    carregando(true, 'Registrando o pagamento…');
    try {
      const j = await api('masterBaixa', { id_estabelecimento: id, id_pagamento: idPagamento || undefined, observacao: r.extra || '' });
      toast(j.status === 'bloqueado' ? 'Baixa registrada. Ainda há outra mensalidade atrasada.' : 'Baixa registrada. Link liberado ✓', 3500);
      await carregarLista();
    } catch (err) { if (err.tipo !== 'sessao') toast(err.message, 4000); }
    finally { carregando(false); }
  }

  // ---------------------------------------------------------------
  // 8. Cadastrar studio
  // ---------------------------------------------------------------
  const NOVO = { plano: 'basico', impl: 'nao' };
  $('btnNovo').addEventListener('click', () => {
    $('formNovo').reset(); $('errNovo').textContent = '';
    NOVO.plano = Object.keys(PLANOS)[0] || 'basico';
    const usadas = LISTA.filter(e => sim(e.implementacao_gratis)).length;
    NOVO.impl = usadas < VAGAS_IMPLEMENTACAO_GRATIS ? 'sim' : 'nao';
    desenharNovo(); mostrar('telaNovo');
  });

  function desenharNovo() {
    $('nPlano').innerHTML = Object.keys(PLANOS).map(p => '<button type="button" class="opt' + (NOVO.plano === p ? ' on' : '') + '" data-v="' + esc(p) + '">' + esc(nomePlano(p)) + '<small>' + brl(PLANOS[p]) + '/mês</small></button>').join('');
    $('nImpl').innerHTML = [['sim', 'Sim'], ['nao', 'Não']].map(o => '<button type="button" class="opt' + (NOVO.impl === o[0] ? ' on' : '') + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('');
    const usadas = LISTA.filter(e => sim(e.implementacao_gratis)).length;
    $('nImplDica').textContent = usadas + ' de ' + VAGAS_IMPLEMENTACAO_GRATIS + ' vagas de implementação grátis já usadas.';
  }
  $('nPlano').addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) { NOVO.plano = b.dataset.v; desenharNovo(); } });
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
        cidade: $('nCidade').value, plano: NOVO.plano, implementacao_gratis: NOVO.impl
      });
      ULTIMO_CADASTRO = j;
      $('cadRes').innerHTML =
        linhaRes('Studio', $('nNomeStudio').value) + linhaRes('Usuário (login)', fone(j.usuario)) +
        linhaRes('Senha provisória', j.senha_provisoria) + linhaRes('Teste grátis até', fmtDMA(j.fim_teste)) +
        linhaRes('Link de agendamento', j.link);
      $('cadWhats').href = j.link_whatsapp;
      mostrar('telaCadastrado');
      // atualiza a lista por trás, sem sair desta tela
      api('masterListar').then(r => { LISTA = r.estabelecimentos || LISTA; }).catch(() => {});
    } catch (err) { if (err.tipo !== 'sessao') $('errNovo').textContent = err.message; }
    finally { carregando(false); }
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
      ATUAL = Object.assign({}, e, { _pags: j.pagamentos || [] });
      EDIT = { plano: e.plano, modelo: e.modelo, cor: e.cor || 'grafite', status: e.status, implementacao_gratis: sim(e.implementacao_gratis) ? 'sim' : 'nao' };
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
    const pend = e._pags.filter(p => p.situacao === 'pendente');
    $('detalhe').innerHTML =
      '<button class="lnk" type="button" id="dVoltar">← Voltar</button>' +
      '<div style="display:flex;gap:10px;align-items:flex-start;margin-top:4px"><div style="flex:1"><h2 style="font-size:24px">' + esc(e.nome_studio) + '</h2>' +
      '<p class="hint" style="margin:2px 0 0">' + esc(e.nome_pessoa) + ' · cadastrado em ' + fmtDMA(String(e.criado_em).slice(0, 10)) + '</p></div>' +
      '<span class="tag ' + s.cls + '">' + esc(s.txt) + '</span></div>' +

      '<div class="secao"><h3>Links</h3><p class="hint" style="margin:0">Usuário (login) da dona: <b>' + esc(fone(e.telefone)) + '</b></p>' + htmlLinks(e) +
      '<div class="opts" style="margin-top:10px"><a class="btn" target="_blank" rel="noopener" href="' + esc(wa(e.telefone, 'Oi, ' + primeiroNome(e.nome_pessoa) + '!')) + '">WhatsApp da dona</a>' +
      '<button class="btn red" type="button" id="dSenha">Gerar senha nova</button></div></div>' +

      '<div class="secao"><h3>Pagamentos</h3><div class="pags">' +
      (e._pags.length ? e._pags.map(p => '<div class="pag"><div class="grow"><b>' + brl(p.valor) + '</b> · venc. ' + fmtDMA(p.vencimento) +
        '<small>' + (p.situacao === 'pago' ? 'Pago em ' + fmtDMA(p.data_baixa) : 'Pendente') + (p.observacao ? ' · ' + esc(p.observacao) : '') + '</small></div>' +
        (p.situacao === 'pendente' ? '<button class="btn pix" type="button" data-baixa="' + esc(e.id_estabelecimento) + '" data-pag="' + esc(p.id_pagamento) + '">Dar baixa</button>' : '<span class="tag g">Pago</span>') +
        '</div>').join('') : '<div class="empty">Nenhum pagamento ainda.</div>') +
      '</div>' + (pend.length && s.peso >= 3 ? '<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="' + esc(linkCobranca(e)) + '">Cobrar no WhatsApp</a>' : '') + '</div>' +

      '<div class="secao"><h3>Plano e visual</h3><div class="f">' +
      '<div class="campo"><span>Plano</span>' + botoes('plano', Object.keys(PLANOS).map(p => [p, nomePlano(p), brl(PLANOS[p]) + '/mês'])) + '</div>' +
      (planoComSite(EDIT.plano)
        ? '<div class="campo"><span>Modelo do site</span>' + botoes('modelo', [['padrao', 'A dona escolhe', 'no painel dela']].concat(Object.keys(MODELOS).map(m => [m, MODELOS[m]]))) +
          '<p class="hint" style="margin:0">A dona escolhe o modelo e a cor no primeiro acesso e pode trocar quando quiser. Mude aqui só se ela pedir ajuda.</p></div>'
        : '<div class="campo"><span>Cor da página</span><div class="cores" data-campo="cor">' + Object.keys(CORES).map(k => '<button type="button" class="cor' + (EDIT.cor === k ? ' on' : '') + '" data-v="' + k + '" aria-label="' + CORES[k][1] + '" title="' + CORES[k][1] + '" style="background:' + CORES[k][0] + '"></button>').join('') + '</div></div>') +
      '</div></div>' +

      '<div class="secao"><h3>Situação</h3><div class="f">' +
      botoes('status', ['teste', 'ativo', 'vitalicio', 'suspenso', 'cancelado'].map(k => [k, STATUS[k], STATUS_DICA[k]])) +
      '<p class="hint" style="margin:0">O bloqueio por atraso é automático (mais de 3 dias) e sai sozinho quando você dá baixa. “Vitalício” nunca gera mensalidade, nunca atrasa e nunca é bloqueado (as mensalidades pendentes são apagadas ao salvar). “Suspenso” e “Cancelado” tiram o link do ar sem apagar nada.</p>' +
      '<div class="campo"><span>Implementação grátis</span>' + botoes('implementacao_gratis', [['sim', 'Sim'], ['nao', 'Não']]) + '</div></div></div>' +

      '<div class="secao"><h3>Dados</h3><form class="f" id="formDados">' +
      '<div class="g2">' + inp('dNomePessoa', 'Nome da pessoa', e.nome_pessoa) + inp('dNomeStudio', 'Nome do studio', e.nome_studio) + '</div>' +
      '<div class="g2">' + inp('dTelefone', 'Telefone (é o login dela)', fone(e.telefone), 'inputmode="tel"') + inp('dWhats', 'WhatsApp do studio', fone(e.whatsapp_studio), 'inputmode="tel"') + '</div>' +
      '<div class="g2">' + inp('dEmail', 'E-mail', e.email, 'type="email"') + inp('dCidade', 'Cidade', e.cidade) + '</div>' +
      inp('dEndereco', 'Endereço', e.endereco) +
      '<div class="g2">' + inp('dValor', 'Mensalidade (R$)', num(e.valor_mensal).toFixed(2).replace('.', ','), 'inputmode="decimal"') + inp('dDia', 'Dia do vencimento (1 a 28)', e.dia_vencimento, 'inputmode="numeric"') + '</div>' +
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
    const b = ev.target.closest('[data-campo] [data-v]');
    if (!b) return;
    const campo = b.closest('[data-campo]').dataset.campo;
    EDIT[campo] = b.dataset.v;
    guardarRascunho(); desenharDetalhe(); restaurarRascunho();
  });

  // Ao trocar um botão, a tela é redesenhada: guardamos o que já foi digitado
  let RASCUNHO = {};
  const CAMPOS_TXT = ['dNomePessoa', 'dNomeStudio', 'dTelefone', 'dWhats', 'dEmail', 'dCidade', 'dEndereco', 'dValor', 'dDia', 'dObs'];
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
    else if (num($('dValor').value) !== num(e.valor_mensal)) campos.valor_mensal = num($('dValor').value);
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

  // Instalável no celular como app (ícone dourado "Lumi Master")
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('../sw.js').catch(() => { /* sem problema */ });
  }

  // ---------------------------------------------------------------
  // 10. Começo
  // ---------------------------------------------------------------
  if (LUMI_API.indexOf('COLE-AQUI') >= 0) { mostrar('telaEntrar'); $('errEntrar').textContent = 'Cole a URL da API na linha LUMI_API do master.js.'; }
  else if (TOKEN && LOCAL.ler()) {
    // Abre na hora com a última lista salva e atualiza por trás
    const salvo = LOCAL.ler();
    LISTA = salvo.lista;
    if (salvo.planos && Object.keys(salvo.planos).length) PLANOS = salvo.planos;
    mostrar('telaInicio'); desenharInicio();
    carregarLista(false, true);
  }
  else if (TOKEN) carregarLista();
  else mostrar('telaEntrar');
})();
