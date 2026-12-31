/**
 * LUMI AGENDA – agenda.js (versão v4.0.1, 28/12/2026)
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
 *
 * v4: três abas (Reservar horário, Já tenho um combo, Cancelar ou remarcar),
 * vários serviços no mesmo horário (soma o tempo e o valor), combos, promoções,
 * cupom por serviço, janela de combos e promoções e o ticket em imagem.
 * As contas ficam no calculo.js (as mesmas do servidor), que precisa ser
 * carregado antes deste arquivo.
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
  // v4: abre direto numa aba: .../?s=studio&aba=combo ou &aba=cancelar
  const ABA_LINK = (params.get('aba') || '').trim().toLowerCase();
  // Voltou do Mercado Pago depois de pagar o sinal: .../?s=studio&pago=...
  let PAGO_LINK = (params.get('pago') || '').trim();
  // Veio pelo link do lembrete no WhatsApp: .../?s=studio&l=...
  const LEMBRETE_LINK = (params.get('l') || '').trim();
  // v4.0.1: a dona tocou em "Ver meu site" no painel: busca tudo de novo, sem a cópia guardada
  const SEM_COPIA = !!(params.get('atual') || params.get('previa'));
  // v4.0.1: prévia de um modelo, com o que a dona ainda não salvou (vem no fim do endereço)
  const PREVIA = (() => {
    if (!params.get('previa') || location.hash.indexOf('#previa=') !== 0) return null;
    try { const x = JSON.parse(decodeURIComponent(location.hash.slice(8))); return x && typeof x === 'object' ? x : null; } catch (e) { return null; }
  })();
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
      throw semResposta('Sem conexão. Confira a internet e tente de novo.');
    }
    let j;
    try { j = await r.json(); } catch (e) { throw semResposta('O sistema não respondeu direito. Tente de novo.'); }
    if (!j.ok) { const er = new Error(j.erro || 'Algo deu errado. Tente de novo.'); er.tipo = j.tipo || ''; er.dados = j.dados || {}; throw er; }
    return j;
  }

  function semResposta(texto) { const e = new Error(texto); e.semResposta = true; return e; }
  /** v4.6: remarcar e cancelar. A resposta se perdeu no caminho? Pergunta mais uma vez: o servidor não conta duas vezes. */
  async function apiFirme(acao, dados) {
    try { return await api(acao, dados); }
    catch (e) { if (!e.semResposta) throw e; await new Promise(ok => setTimeout(ok, 2000)); return api(acao, dados); }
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
  const D = { estudio: {}, config: {}, servicos: [], combos: [], ofertas: [], abaCombo: false, area: null, disp: null, recebidoEm: 0 };
  const st = {
    modo: 'agendar',   // agendar | gerenciar | remarcar
    aba: 'agendar',    // agendar | combo | cancelar
    step: 0, date: null, t: null,
    esc: [],           // v4: o que ela escolheu: { s: serviço } · { c: combo } · { p: compra, s: serviço } (sessão de um combo dela)
    foco: '',          // promoção escolhida na janela: mostra só os dias e horários em que ela vale
    publico: '',       // feminino | masculino (só nos studios que atendem os dois)
    nota: null,        // recado embaixo de um serviço que não coube
    aviso: '',         // recado no alto da lista (ex.: "seus serviços formam um combo")
    aviso0: '',        // recado no alto dos horários
    nova: null,        // primeira vez dela aqui? null = ainda não sabemos
    cup: null,         // cupom aplicado { codigo, desconto_pct, servicos, servicos_nomes }
    ag: null,          // agendamento encontrado (cancelar/remarcar)
    ticket: null, tituloTicket: '',
    comprovante: '',   // foto do comprovante do Pix do sinal (já reduzida)
    comprovanteNome: '',
    volta: [], voltaDia: '',   // v4: promoções de "quem volta logo" que valem para ela no dia escolhido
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
  // v4: com serviços já escolhidos, só fica verde o horário em que todos eles cabem juntos.
  const livre = (k, s) => !s.busy && (st.modo === 'remarcar' ? cabe(k, s.t, st.ag.duracao_min) && serveRemarcar(k, s.t)
    : cabe(k, s.t, duracaoDe(st.esc) || menorServico()) && diaServeTudo(k, st.esc) && (!st.foco || ofertaServe(oferta(st.foco), k, s.t)));
  /** Remarcando: o prazo e os dias do combo ou da promoção dela continuam valendo. */
  const serveRemarcar = (k, t) => (st.ag.regras || []).every(r => r.tipo === 'ultima_hora' ? LumiCalculo.vale(r, contexto(k, t)) : LumiCalculo.valeNoDia(r, k, hm(t)));
  const dias = () => { const r = []; for (let i = 0; i < D.disp.janela_dias; i++) r.push(somaDias(D.disp.hoje, i)); return r; };

  // ---------------------------------------------------------------
  // 4b. O que ela escolheu: vários serviços, combos e sessões (v4)
  // ---------------------------------------------------------------
  let BASE = null;          // serviços, combos, promoções e compras no formato da conta
  let SUGERIDOS = {};       // combos que já foram sugeridos nesta visita (cada um aparece uma vez só)
  let VALOR_CERTO = null;   // valor que o servidor corrigiu, já mostrado a ela
  st.sess = [];             // sessões marcadas na aba "Já tenho um combo"
  const SERVICOS_MAX = 10;

  /** Guarda o que veio da ação "pagina". */
  function receberPagina(r) {
    D.estudio = r.estudio; D.config = r.config; D.servicos = r.servicos || [];
    D.combos = r.combos || []; D.ofertas = r.ofertas || []; D.abaCombo = !!r.aba_combo;
    BASE = null; limparEscolhas();
    if (publicos().length > 1 && !st.publico) { try { const p = localStorage.getItem('lumi_publico_' + SLUG); if (publicos().indexOf(p) >= 0) st.publico = p; } catch (e) { /* tudo bem */ } }
  }
  function base() {
    if (BASE) return BASE;
    BASE = { servicos: {}, combos: {}, ofertas: D.ofertas, compras: {} };
    D.servicos.forEach(s => { BASE.servicos[s.id] = { id_servico: s.id, nome: s.nome, preco: s.preco, duracao_min: s.duracao_min }; });
    D.combos.forEach(c => { BASE.combos[c.id_combo] = c; });
    ((D.area && D.area.compras) || []).forEach(c => { BASE.compras[c.id_compra] = c; });
    return BASE;
  }
  const servico = id => base().servicos[id];
  const combo = id => base().combos[id];
  const compra = id => base().compras[id];
  const oferta = id => D.ofertas.find(o => o.id_oferta === id);
  const itemDaCompra = e => { const c = compra(e.p); return c ? c.servicos.find(i => i.id_servico === e.s) : null; };
  const temSessao = () => st.esc.some(e => e.p);
  /** Tira das escolhas o que o studio apagou ou pausou. */
  function limparEscolhas() { st.esc = st.esc.filter(e => e.c ? !!combo(e.c) : e.p ? !!itemDaCompra(e) : !!servico(e.s)); }

  /** Studios que atendem os dois públicos (depilação): ela diz para quem é, e a lista mostra só o que serve. */
  const publicos = () => D.estudio.publicos || [];
  const servePublico = id => { const s = D.servicos.find(x => x.id === id), p = s && s.publico; return publicos().length < 2 || !p || p === 'ambos' || !st.publico || p === st.publico; };
  const combosNaTela = () => D.combos.filter(c => c.itens.every(i => servePublico(i.id_servico)));

  function duracaoDe(lista) {
    return lista.reduce((t, e) => t + (e.c ? combo(e.c).itens.reduce((n, i) => n + servico(i.id_servico).duracao_min, 0) : (servico(e.s) || itemDaCompra(e)).duracao_min), 0);
  }
  /** Combo com dias marcados ou com prazo: o dia serve para tudo o que ela escolheu? */
  function diaServeTudo(k, lista) {
    return lista.every(e => {
      if (e.c) return LumiCalculo.diaServe(combo(e.c).dias_semana, k);
      if (e.p) { const c = compra(e.p); return LumiCalculo.diaServe(c.dias_semana, k) && (!c.valido_ate || k <= c.valido_ate); }
      return true;
    });
  }
  const contexto = (k, t) => ({ data: k || D.disp.hoje, hora: hm(t || 0), hoje: D.disp.hoje, agora_min: agoraMin(), nova: st.nova === null && D.area ? false : st.nova, ultima: '', volta: st.voltaDia === (k || D.disp.hoje) ? st.volta : [] });
  /** A promoção vale neste dia e hora? (o que depende da cliente o servidor confere) */
  function ofertaServe(o, k, t) {
    if (!o) return true;
    return o.tipo === 'retorno' ? LumiCalculo.valeNoDia(o, k, hm(t)) && (st.voltaDia !== k || st.volta.indexOf(o.id_oferta) >= 0) : LumiCalculo.vale(o, Object.assign(contexto(k, t), { qtd: 99, nova: null }));
  }

  /** Soma tudo: itens, tempo, valor e desconto. Se o cupom não serve para nada do que ela escolheu, soma sem ele (cupom_fora). */
  function conta(lista) {
    const e = lista || st.esc, cx = () => contexto(st.date, st.t);
    let r = LumiCalculo.montar(e, base(), cx(), st.cup);
    if (r.tipo === 'cupom') { const motivo = r.erro; r = LumiCalculo.montar(e, base(), cx(), null); r.cupom_fora = motivo; }
    return r;
  }
  const chaveValor = () => JSON.stringify([st.esc, st.date, st.t, st.cup && st.cup.codigo]);
  function total() {
    if (!st.esc.length) return 0;
    return VALOR_CERTO && VALOR_CERTO.chave === chaveValor() ? VALOR_CERTO.valor : conta().valor;
  }

  const listar = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const nomeDaEscolha = e => e.c ? combo(e.c).nome : (servico(e.s) || itemDaCompra(e)).nome;
  const nomesEscolhidos = () => listar(st.esc.map(nomeDaEscolha));
  const nomesDias = d => {
    const n = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], o = d.slice().sort((a, b) => (a || 7) - (b || 7));
    return o.length > 2 && o.every((x, i) => !i || (x || 7) === (o[i - 1] || 7) + 1) ? n[o[0]] + ' a ' + n[o[o.length - 1]] : listar(o.map(x => n[x]));
  };
  const dataBr = s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
  const foneBonito = f => { let v = soDig(f); if (v.length > 11 && v.slice(0, 2) === '55') v = v.slice(2); v = v.slice(0, 11); return v.length > 6 ? `(${v.slice(0, 2)}) ${v.slice(2, v.length - 4)}-${v.slice(-4)}` : v.length > 2 ? `(${v.slice(0, 2)}) ${v.slice(2)}` : v; };
  const porVez = c => c.itens.every(i => i.sessoes === 1);
  /** "Limpeza de pele, Drenagem e Buço" ou "3 sessões de Drenagem linfática" */
  const textoDoCombo = c => listar(c.itens.map(i => i.sessoes > 1 ? i.sessoes + ' sessões de ' + i.nome : i.nome));

  /** Junta os serviços do mesmo combo numa linha só (resumo, ticket e imagem). */
  function linhasDosItens(itens) {
    const r = [], c = {};
    itens.forEach(i => {
      if (i.tipo === 'combo') {
        const k = i.id_combo || i.combo;
        if (!c[k]) { c[k] = { nome: 'Combo ' + i.combo, valor: 0, nomes: [], tipo: 'combo' }; r.push(c[k]); }
        c[k].valor = LumiCalculo.arred(c[k].valor + i.valor);
        c[k].nomes.push(i.nome + (i.sessoes > 1 ? ' (sessão ' + i.sessao + ' de ' + i.sessoes + ')' : ''));
        c[k].sub = listar(c[k].nomes);
      } else if (i.tipo === 'sessao') r.push({ nome: i.nome, valor: 0, tipo: 'sessao', sub: 'sessão ' + i.sessao + ' de ' + i.sessoes + ' do combo ' + i.combo });
      else r.push({ nome: i.nome, valor: i.valor, de: i.preco, tipo: i.tipo, cupom: i.cupom, sub: i.tipo === 'oferta' ? 'promoção ' + i.oferta : i.cupom ? 'com o cupom' : '' });
    });
    return r;
  }

  // ---------- Escolher e tirar ----------
  /** Coloca o combo no lugar dos serviços avulsos que já estão dentro dele. */
  function comCombo(lista, c) {
    const ids = c.itens.map(i => i.id_servico);
    return lista.filter(e => e.c || e.p || ids.indexOf(e.s) < 0).concat([{ c: c.id_combo }]);
  }
  /** Os serviços avulsos dela já formam um combo mais barato? Troca sozinho e conta para ela. */
  function formarCombo(lista) {
    const av = lista.filter(e => e.s && !e.p).map(e => e.s), agora = conta(lista).valor;
    let melhor = null;
    combosNaTela().forEach(c => {
      if (!porVez(c) || !LumiCalculo.diaServe(c.dias_semana, st.date) || !c.itens.every(i => av.indexOf(i.id_servico) >= 0)) return;
      const n = comCombo(lista, c), v = conta(n).valor;
      if (v < agora - 0.009 && (!melhor || v < melhor.v)) melhor = { c: c, n: n, v: v };
    });
    if (!melhor) return lista;
    st.aviso = `<b>Você montou o combo ${esc(melhor.c.nome)}!</b> Esses serviços juntos saem por ${brl(melhor.c.preco)}. Você economiza ${brl(agora - melhor.v)}.`;
    return formarCombo(melhor.n);
  }

  /** Existe algum horário da agenda em que tudo isso cabe junto? */
  const existeHorario = e => { const m = duracaoDe(e); return dias().some(k => diaServeTudo(k, e) && slots(k).some(s => !s.busy && cabe(k, s.t, m))); };

  /** Tenta ficar com estas escolhas. Se não couberem no horário, explica embaixo do cartão tocado e oferece outro horário. */
  function escolher(novo, chave) {
    st.nota = null;
    const m = duracaoDe(novo);
    const recado = (txt, outro) => { st.nota = { chave: chave, txt: txt, novo: outro ? novo : null }; };
    if (novo.length > st.esc.length && conta(novo).itens.length > SERVICOS_MAX) recado('São até ' + SERVICOS_MAX + ' serviços por horário. Para mais, faça outro agendamento.');
    else if (!diaServeTudo(st.date, novo)) {
      const e = novo.find(x => !diaServeTudo(st.date, [x])), c = e.c ? combo(e.c) : compra(e.p);
      recado(esc(e.p && c.valido_ate && st.date > c.valido_ate ? 'Este combo vale até ' + dataBr(c.valido_ate) + '.' : 'Este combo é só para ' + nomesDias(c.dias_semana) + '.'), true);
    } else if (!cabe(st.date, st.t, m)) recado('Não cabe às ' + hm(st.t) + ': ' + (novo.length > 1 ? 'tudo junto leva ' : 'leva ') + dur(m) + '.', true);
    else {
      const c = conta(novo);
      if (c.erro) recado(esc(c.erro));
      else { st.esc = formarCombo(novo); return true; }
    }
    if (st.nota.novo && !existeHorario(novo)) {
      st.nota.novo = null;
      st.nota.txt += ' Também não achei outro horário livre com esse tempo. Faça em dois agendamentos ou <a href="https://wa.me/' + esc(whatsStudio()) + '" target="_blank" rel="noopener">fale com o studio</a>.';
    }
    return false;
  }

  /** Vai para os horários levando as escolhas: só aparecem os dias e horários em que tudo serve. */
  function trocarHorario(novo) {
    st.esc = novo; st.t = null; st.nota = null; st.aviso = ''; st.aviso0 = '';
    const serve = st.date && slots(st.date).some(s => livre(st.date, s));
    if (!serve) st.date = primeiroDiaLivre() || st.date;
    drawDays(); drawTimes(); show(0);
    const d = $('days').querySelector('.day.sel'); if (d) $('days').scrollLeft = Math.max(0, d.offsetLeft - $('days').offsetLeft - 8);
  }

  /** Cliques na etapa "2. Serviço". */
  function tocarNaLista(ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.pub) {
      st.publico = b.dataset.pub; st.nota = null; st.aviso = '';
      try { localStorage.setItem('lumi_publico_' + SLUG, st.publico); } catch (e) { /* tudo bem */ }
      st.esc = st.esc.filter(e => e.p || (e.c ? combo(e.c).itens.every(i => servePublico(i.id_servico)) : servePublico(e.s)));
      drawSvcs(); return drawSum();
    }
    if (b.dataset.outro) return trocarHorario(st.nota.novo);
    if (b.dataset.todos) { st.todosCombos = true; return drawSvcs(); }
    if (!b.classList.contains('sv')) return;
    const k = b.dataset.k, tp = k[0], id = k.slice(2);
    st.aviso = ''; st.nota = null;
    if (tp === 'p') {
      const p = id.split('|'), tem = st.esc.some(e => e.p === p[0] && e.s === p[1]);
      if (tem) st.esc = st.esc.filter(e => !(e.p === p[0] && e.s === p[1]));
      else escolher(st.esc.filter(e => e.p || e.c || e.s !== p[1]).concat([{ p: p[0], s: p[1] }]), k);
    } else if (tp === 'c') {
      if (st.esc.some(e => e.c === id)) st.esc = st.esc.filter(e => e.c !== id);
      else escolher(comCombo(st.esc, combo(id)), k);
    } else {
      const dono = st.esc.find(e => e.c && combo(e.c).itens.some(i => i.id_servico === id));
      if (dono) {
        const c = combo(dono.c);
        if (porVez(c)) {   // tirou um serviço do combo: os outros continuam escolhidos, com o preço normal
          st.esc = st.esc.filter(e => e !== dono).concat(c.itens.filter(i => i.id_servico !== id).map(i => ({ s: i.id_servico })));
          st.aviso = 'Sem ' + esc(servico(id).nome) + ', os outros serviços voltam ao preço normal.';
        } else st.nota = { chave: k, txt: 'Este serviço já está no combo ' + esc(c.nome) + '. Para tirar, toque no combo.' };
      } else if (st.esc.some(e => e.p && e.s === id)) st.nota = { chave: k, txt: 'Este serviço já está nas sessões do seu combo.' };
      else if (st.esc.some(e => e.s === id)) st.esc = st.esc.filter(e => e.s !== id);
      else escolher(st.esc.concat([{ s: id }]), k);
    }
    if (st.dadosOk && !st.esc.length) st.dadosOk = false;
    drawSvcs(); drawSum();
  }

  // ---------- Sugestão: falta pouco para um combo ----------
  /** O combo que vale a pena sugerir: ela já escolheu pelo menos metade dele e tudo cabe no horário. */
  function sugestao() {
    const av = st.esc.filter(e => e.s && !e.p).map(e => e.s); if (!av.length) return null;
    const presos = []; st.esc.forEach(e => { if (e.c) combo(e.c).itens.forEach(i => presos.push(i.id_servico)); else if (e.p) presos.push(e.s); });
    const agora = conta().valor;
    return combosNaTela().map(c => {
      const ids = c.itens.map(i => i.id_servico), falta = ids.filter(i => av.indexOf(i) < 0), n = comCombo(st.esc, c);
      if (SUGERIDOS[c.id_combo] || falta.length === ids.length || falta.length > ids.length - falta.length || ids.some(i => presos.indexOf(i) >= 0) || c.economia <= 0) return null;
      if (!LumiCalculo.diaServe(c.dias_semana, st.date) || !cabe(st.date, st.t, duracaoDe(n))) return null;
      if (conta(n).itens.length > SERVICOS_MAX) return null;
      return { c: c, falta: falta, novo: n, tem: ids.filter(i => av.indexOf(i) >= 0), dif: LumiCalculo.arred(conta(n).valor - agora) };
    }).filter(Boolean).sort((a, b) => a.dif - b.dif || a.falta.length - b.falta.length)[0] || null;
  }
  /** Botão Continuar da lista de serviços: antes de seguir, mostra o combo que falta pouco para completar. */
  function sairDaLista() {
    st.nota = null;
    const s = sugestao(); if (!s) return show(2);
    SUGERIDOS[s.c.id_combo] = true;
    const c = s.c, nome = id => servico(id).nome, vezes = c.itens.length === 1 ? c.itens[0].sessoes : 0;
    let txt;
    if (vezes) txt = `Você escolheu ${esc(nome(s.tem[0]))}. No combo são <b>${vezes} sessões por ${brl(c.preco)}</b>: cada uma sai por ${brl(c.preco / vezes)}, em vez de ${brl(c.itens[0].preco)}.`;
    else if (!s.falta.length) txt = `Você já escolheu ${esc(listar(s.tem.map(nome)))}. No combo você leva <b>${esc(textoDoCombo(c))}</b> por ${brl(c.preco)}, em vez de ${brl(c.preco_cheio)}.`;
    else txt = `Você já escolheu ${esc(listar(s.tem.map(nome)))}. Com ${esc(listar(s.falta.map(nome)))}, vira o combo: <b>${esc(textoDoCombo(c))}</b> por ${brl(c.preco)}, em vez de ${brl(c.preco_cheio)}.`;
    const dif = s.dif <= 0 ? 'Fica ' + (s.dif < 0 ? brl(-s.dif) + ' mais barato que agora.' : 'o mesmo valor de agora.') : 'São ' + brl(s.dif) + ' a mais do que você escolheu.';
    const jn = janela('lumi-sug', 'Falta pouco para um combo', `${arte(c.arte_url, c.nome)}<div class="jinf"><small>Falta pouco para o combo</small><h3>${esc(c.nome)}</h3><p>${txt}</p><p class="jmini">${dif}${validade(c) ? ' ' + validade(c) : ''}</p>
      <button type="button" class="jcta" data-j="sim">Quero o combo</button><button type="button" class="jnao" data-j="nao">Não, seguir com o que escolhi</button></div>`);
    jn.addEventListener('click', e => {
      const b = e.target.closest('[data-j]'); if (!b) return;
      if (b.dataset.j === 'sim') { st.esc = s.novo; st.aviso = ''; }
      jn.close(); drawSvcs(); show(2);
    });
  }
  const validade = c => porVez(c) ? '' : 'As outras sessões você marca depois' + (c.validade_meses ? ', em até ' + c.validade_meses + (c.validade_meses === 1 ? ' mês.' : ' meses.') : '.');

  // ---------- Janela de combos e promoções ----------
  const arte = (url, nome) => url ? `<div class="jim"><img src="${esc(url)}" alt="${esc(nome)}" decoding="async" onerror="this.parentNode.remove()"></div>` : '';
  /** Janela por cima da página. Fecha no X, no Esc e tocando fora. */
  function janela(classe, titulo, html) {
    document.querySelectorAll('dialog.lumi-jn').forEach(x => x.remove());
    const d = document.createElement('dialog');
    d.className = 'lumi-jn ' + classe; d.setAttribute('aria-label', titulo);
    d.innerHTML = '<button type="button" class="jx" aria-label="Fechar">×</button>' + html;
    $('bkPanel').parentNode.appendChild(d);
    if (!d.close) d.close = () => d.dispatchEvent(new Event('close'));   // iPhone antigo
    d.querySelector('.jx').addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { document.documentElement.style.overflow = ''; d.remove(); });
    document.documentElement.style.overflow = 'hidden';
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    return d;
  }
  const beneficio = o => o.beneficio === 'preco' ? 'por ' + brl(o.preco) : Number(o.desconto_pct) + '% de desconto';
  function cartoesDaJanela() {
    return combosNaTela().map(c => ({ k: 'c:' + c.id_combo, tipo: 'Combo', nome: c.nome, arte: c.arte_url, sub: textoDoCombo(c), txt: c.descricao,
      preco: c.preco, de: c.preco_cheio > c.preco ? c.preco_cheio : 0,
      pe: [c.dias_semana.length ? 'Vale de ' + nomesDias(c.dias_semana) : '', c.vender_ate ? 'Até ' + dataBr(c.vender_ate) : '', porVez(c) ? '' : c.validade_meses ? 'Sessões em até ' + c.validade_meses + (c.validade_meses === 1 ? ' mês' : ' meses') : ''].filter(Boolean).join(' · '), bt: 'Quero esse combo' }))
      .concat(D.ofertas.filter(o => !o.servicos.length || o.servicos.some(servePublico)).map(o => ({ k: 'o:' + o.id_oferta, tipo: 'Promoção', nome: o.nome, arte: o.arte_url,
        sub: o.servicos.length ? listar(o.servicos_nomes) : 'Todos os serviços', txt: o.descricao, grande: beneficio(o), pe: o.quando, bt: 'Quero aproveitar' })));
  }
  function abrirOfertas(n) {
    const l = cartoesDaJanela(); if (!l.length) return;
    const varios = l.length > 1;
    const jn = janela('lumi-of', 'Combos e promoções', `<div class="jtr" tabindex="0">${l.map(x => `<article>${arte(x.arte, x.nome)}<div class="jinf"><small>${x.tipo}</small><h3>${esc(x.nome)}</h3><p>${esc(x.sub)}</p>${x.txt ? `<p class="jmini">${esc(x.txt)}</p>` : ''}
      <p class="jvl">${x.grande ? `<b>${esc(x.grande)}</b>` : `${x.de ? `<s>${brl(x.de)}</s>` : ''}<b>${brl(x.preco)}</b>`}</p>${x.pe ? `<p class="jmini">${esc(x.pe)}</p>` : ''}<button type="button" class="jcta" data-q="${esc(x.k)}">${x.bt}</button></div></article>`).join('')}</div>
      ${varios ? `<div class="jnv"><button type="button" data-d="-1" aria-label="Anterior">‹</button><span>${l.map(() => '<i></i>').join('')}</span><button type="button" data-d="1" aria-label="Próximo">›</button></div>` : ''}`);
    const tr = jn.querySelector('.jtr'), pos_ = () => Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
    const pinta = () => jn.querySelectorAll('.jnv i').forEach((x, i) => x.classList.toggle('on', i === pos_()));
    tr.addEventListener('scroll', pinta, { passive: true });
    if (n) tr.scrollLeft = n * tr.clientWidth;
    pinta();
    jn.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.d) { const p = pos_() + Number(b.dataset.d); tr.scrollTo({ left: (p < 0 ? l.length - 1 : p >= l.length ? 0 : p) * tr.clientWidth, behavior: 'smooth' }); }
      if (b.dataset.q) { jn.close(); querer(b.dataset.q); }
    });
  }
  /** Ela tocou em "Quero esse combo" ou "Quero aproveitar" na janela. */
  function querer(k) {
    const id = k.slice(2);
    if (st.step === 3 && !PIX) reset();
    if (st.modo !== 'agendar') irParaAba('agendar', true);
    // Combo ou promoção só de um público: já responde a pergunta "para quem é"
    const ids = k[0] === 'c' ? combo(id).itens.map(i => i.id_servico) : oferta(id).servicos;
    if (publicos().length > 1 && !st.publico) { const p = ids.map(i => (D.servicos.find(x => x.id === i) || {}).publico).find(x => x && x !== 'ambos'); if (p) st.publico = p; }
    if (k[0] === 'c') {
      if (st.esc.some(e => e.c === id)) return show(st.t == null ? 0 : 1);
      const n = comCombo(st.esc, combo(id)); st.foco = '';
      if (st.t != null && escolher(n, k)) return show(1);
      st.esc = [];   // recomeça pela agenda, já com o combo escolhido
      return trocarHorario(conta(n).tipo === 'repetido' ? [{ c: id }] : n);
    }
    const o = oferta(id); st.foco = id;
    const n = o.servicos.length === 1 && servico(o.servicos[0]) && !st.esc.some(e => e.s === o.servicos[0] || (e.c && combo(e.c).itens.some(i => i.id_servico === o.servicos[0]))) ? st.esc.concat([{ s: o.servicos[0] }]) : st.esc;
    if (st.t != null && ofertaServe(o, st.date, st.t) && (n === st.esc || escolher(n, 's:' + o.servicos[0]))) return show(1);
    trocarHorario(n);
  }
  /** Abre sozinha uma vez por visita (e de novo só quando o studio cria outra oferta). */
  function mostrarOfertasAoAbrir() {
    const l = cartoesDaJanela(); if (!l.length) return;
    const marca = l.map(x => x.k).join(','), chave = 'lumi_janela_' + SLUG;
    try { if (sessionStorage.getItem(chave) === marca) return; } catch (e) { /* mostra */ }
    setTimeout(() => {
      if (st.t != null || st.step !== 0 || st.modo !== 'agendar' || document.querySelector('dialog[open]')) return;
      try { sessionStorage.setItem(chave, marca); } catch (e) { /* tudo bem */ }
      abrirOfertas(0);
    }, 900);
  }

  // ---------- Abas ----------
  function montarAbas() {
    const l = [['agendar', 'Reservar horário']];
    if (D.abaCombo) l.push(['combo', 'Já tenho um combo']);
    if (D.config.cancelamento_ligado) l.push(['cancelar', 'Cancelar ou remarcar']);
    let n = $('lumiAbas');
    if (!n) { n = document.createElement('div'); n.id = 'lumiAbas'; n.setAttribute('role', 'tablist'); $('steps').before(n); n.addEventListener('click', e => { const b = e.target.closest('button'); if (b) irParaAba(b.dataset.aba); }); }
    n.style.display = l.length > 1 ? '' : 'none';
    n.innerHTML = l.map(x => `<button type="button" role="tab" data-aba="${x[0]}">${x[1]}</button>`).join('');
    pintarAbas();
  }
  function pintarAbas() {
    const n = $('lumiAbas'); if (!n) return;
    n.classList.toggle('parado', !!PIX || st.enviando);
    n.querySelectorAll('button').forEach(b => { const on = b.dataset.aba === st.aba; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  function irParaAba(a, quieto) {
    if (st.enviando || PIX) return;   // no meio do pagamento, a tela do Pix não pode sumir
    if (a !== 'agendar') { textoDica(false); return abrirArea(a); }
    const eraTicket = st.step === 3, eraRemarcar = st.modo === 'remarcar';
    if (st.modo === 'agendar' && !eraTicket) return;
    if (eraTicket || st.ticket) return reset();
    st.modo = 'agendar'; st.aba = 'agendar'; st.ag = null; textoDica(false); montarOcupados();
    if (eraRemarcar) st.t = null;
    if (!st.date || !slots(st.date).some(s => livre(st.date, s))) { st.date = primeiroDiaLivre(); st.t = null; }
    drawDays(); drawTimes(); if (!quieto) show(st.t == null ? 0 : 1);
  }

  // ---------- Visual das partes novas (usa as cores e fontes de cada modelo) ----------
  const CSS_V4 = '.tk-row.off{opacity:.45}.lumi-aviso.lumi-lem{display:grid;gap:4px;background:rgba(128,128,128,.12)}.lumi-lem p{margin:0;font:inherit;color:inherit}.lumi-aviso.forte{background:#fdf0cf;color:#3b2d07;font-weight:500}.lumi-aviso[hidden]{display:none!important}'
    + '.lumi-jn,.lumi-cb{overflow-wrap:anywhere}#lumiAbas{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;margin:0 0 14px;background:var(--card);border:1px solid var(--line);border-radius:var(--rs,16px)}'
    + '#lumiAbas button{border:0;background:none;color:var(--mute);border-radius:calc(var(--rs,16px) - 3px);min-height:46px;padding:6px 8px;font-size:14px;line-height:1.2;font-weight:600;cursor:pointer}#lumiAbas.parado{opacity:.5}#lumiAbas button.on{background:var(--brand);color:var(--onbrand)}'
    + '.lumi-ofbar{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:1.5px dashed var(--brand);background:none;color:var(--ink);border-radius:var(--rs,16px);min-height:48px;padding:8px 14px;margin:0 0 4px;font-weight:600;font-size:15px;text-align:left;cursor:pointer}.lumi-ofbar span{color:var(--mute);font-weight:500;font-size:14px;white-space:nowrap}'
    + '.lumi-nota{margin:0 0 12px;padding:11px 14px;border-radius:var(--rs,14px);background:var(--gbg,#e2f4ea);color:var(--ink);font-size:14px;line-height:1.45}.lumi-nota.n{background:var(--off,#efece7)}.lumi-nota button{background:none;border:0;padding:4px 0;color:inherit;font:inherit;font-weight:600;text-decoration:underline;cursor:pointer;margin-right:14px}.lumi-nota a{color:inherit}'
    + '.day .pm,.tm .pm{display:block;font-size:11px;line-height:1.2;font-weight:600;text-decoration:none;color:var(--brand)}.day.sel .pm{color:var(--onbrand)}.tm{position:relative}.tm .pm{position:absolute;top:6px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--brand);font-size:0}.tm.sel .pm{background:currentColor}'
    + '#svcs .sv{grid-template-columns:22px minmax(0,1fr) auto;gap:0 12px}#svcs .sv>span{margin-top:3px}#svcs .sv>.mk{grid-column:1;grid-row:1/9;align-self:center;width:22px;height:22px;border-radius:7px;border:1.5px solid var(--line);background:var(--card);display:grid;place-items:center;font-style:normal;color:transparent;font:700 14px/1 system-ui,sans-serif}#svcs .sv.sel>.mk{background:var(--brand);border-color:var(--brand);color:var(--onbrand)}'
    + '#svcs .sv>b{grid-column:2}#svcs .sv>span{grid-column:2}#svcs .sv>em{grid-column:3;grid-row:1/9;text-align:right}#svcs .sv>em s{display:block;font:500 13px/1.3 inherit;font-size:13px;font-weight:500;color:var(--mute)}#svcs .sv>.pr{color:var(--green);font-weight:600;font-size:13px}#svcs .sv.nao{opacity:.6}#svcs .sv.nao .mk{visibility:hidden}'
    + '#svcs .gt{font-size:13px;font-weight:600;color:var(--mute);margin:8px 0 -2px}#svcs .gt:first-child{margin-top:0}#svcs .mais{background:none;border:0;color:var(--mute);text-decoration:underline;min-height:44px;cursor:pointer;font-size:14px}#svcs .lumi-nota{margin:-4px 0 2px}'
    + '.lumi-seg{margin:0 0 14px}.lumi-seg p{margin:0 0 8px;font-weight:600}.lumi-seg>div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lumi-seg button{min-height:50px;border:1.5px solid var(--line);border-radius:var(--rs,16px);background:var(--card);color:var(--ink);font-weight:600;font-size:16px;cursor:pointer}.lumi-seg button.on{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}'
    + '.lumi-cupl{list-style:none;margin:6px 0 0;padding:0;font-size:13px;color:var(--mute);display:grid;gap:4px}.lumi-cupl li{display:flex;justify-content:space-between;gap:10px}.lumi-cupl li.ok{color:var(--green);font-weight:600}'
    + '#lst>div>span small{display:block;font-size:12px;line-height:1.35;opacity:.85}#lst .desc b,.tk-row.desc b{color:var(--green)}.tk-row b,#lst>div>b{min-width:92px;overflow-wrap:anywhere}#bRes .ticket{margin-top:14px}.tk-row span small{display:block;font-size:12px;line-height:1.35}'
    + '.lumi-cb{border:1.5px solid var(--line);border-radius:var(--rs,16px);padding:14px 16px;margin:0 0 12px;display:grid;gap:10px}.lumi-cb header{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.lumi-cb header b{font-size:17px}.lumi-cb header i{font-style:normal;font-size:13px;font-weight:600;color:var(--green);white-space:nowrap}.lumi-cb header i.v{color:#c4362b}.lumi-cb p{margin:0;font-size:14px;color:var(--mute)}'
    + '.lumi-cb .sr{border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px}.lumi-cb .sr>div{display:flex;justify-content:space-between;gap:10px;font-size:15px}.lumi-cb .sr>div span{color:var(--mute);font-size:14px;white-space:nowrap}.lumi-cb ol{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-size:14px}.lumi-cb li{display:flex;gap:10px}.lumi-cb li b{font-weight:600;min-width:74px}.lumi-cb li span{color:var(--mute)}.lumi-cb li.ok span{color:var(--green)}'
    + '.lumi-cb button.ss{min-height:48px;border-radius:var(--rs,14px);border:1.5px solid var(--brand);background:none;color:var(--ink);font-weight:600;cursor:pointer;padding:8px 12px}.lumi-cb button.ss.on{background:var(--brand);color:var(--onbrand)}'
    + '.lumi-ola{display:flex;justify-content:space-between;gap:12px;margin:6px 0 14px;font-size:15px}.lumi-ola button{background:none;border:0;padding:0;color:var(--mute);text-decoration:underline;font-size:14px;cursor:pointer}#bRes .sv{margin-bottom:10px}'
    + '.lumi-jn{border:0;padding:0;margin:auto;width:min(92vw,400px);max-height:min(90dvh,760px);border-radius:var(--r,22px);background:var(--card);color:var(--ink);overflow:hidden auto;box-shadow:0 24px 60px rgba(0,0,0,.35);text-align:left}.lumi-jn::backdrop{background:rgba(10,8,12,.6)}.lumi-jn[open]{animation:lumiJn .22s ease}@keyframes lumiJn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}'
    + '.lumi-jn .jx{position:absolute;top:10px;right:10px;z-index:3;width:44px;height:44px;border-radius:50%;border:0;background:var(--card);color:var(--ink);font-size:24px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.2)}'
    + '.lumi-jn .jim{background:var(--off,#efece7)}.lumi-jn .jim img{display:block;width:100%;aspect-ratio:4/5;max-height:50dvh;object-fit:contain}.lumi-jn .jinf{padding:18px 20px 20px;display:grid;gap:6px;align-content:start}.lumi-jn article>.jinf:first-child,.lumi-jn>.jinf:nth-child(2){padding-top:26px}.lumi-jn .jinf>small{color:var(--mute);font-size:13px}.lumi-jn h3{font-size:24px;line-height:1.15;margin:0 44px 0 0;font-family:var(--fd,Outfit),sans-serif;letter-spacing:-.01em}.lumi-jn p{margin:0;font-size:15px;line-height:1.5}.lumi-jn .jmini{font-size:13px;color:var(--mute)}'
    + '.lumi-jn .jvl{display:flex;align-items:baseline;gap:10px;margin:4px 0}.lumi-jn .jvl b{font-size:26px;line-height:1.1;color:var(--green)}.lumi-jn .jvl s{color:var(--mute);font-size:16px}.lumi-jn .jcta{margin-top:8px;min-height:52px;border:0;border-radius:var(--rs,14px);background:var(--brand);color:var(--onbrand);font-weight:600;font-size:16px;cursor:pointer}.lumi-jn .jnao{min-height:46px;border:0;background:none;color:var(--mute);text-decoration:underline;font-size:15px;cursor:pointer}'
    + '.lumi-of .jtr{display:grid;grid-auto-flow:column;grid-auto-columns:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;outline:0}.lumi-of .jtr::-webkit-scrollbar{display:none}.lumi-of article{scroll-snap-align:start;scroll-snap-stop:always;min-width:0}'
    + '.lumi-jn .jnv{display:flex;align-items:center;justify-content:space-between;padding:0 14px 14px}.lumi-jn .jnv button{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:20px;cursor:pointer}.lumi-jn .jnv span{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.lumi-jn .jnv i{width:8px;height:8px;border-radius:50%;background:var(--line)}.lumi-jn .jnv i.on{background:var(--brand)}'
    + '@media (prefers-reduced-motion:reduce){.lumi-jn[open]{animation:none}}';

  // ---------------------------------------------------------------
  // 5. Desenhar a tela
  // ---------------------------------------------------------------
  /** Promoção que vale só em alguns dias: marca os dias dela na agenda. */
  const promoNoDia = k => D.ofertas.some(o => (o.tipo === 'semana' || o.tipo === 'data' || (o.dias_semana || []).length) && o.tipo !== 'retorno' && LumiCalculo.valeNoDia(Object.assign({}, o, { hora_de: '', hora_ate: '' }), k, '12:00'));
  const promoNaHora = (k, t) => D.ofertas.some(o => (o.hora_de || o.hora_ate || o.tipo === 'ultima_hora') && ofertaServe(o, k, t));

  function drawDays() {
    let html = '';
    const fc = st.modo === 'agendar' && st.foco ? oferta(st.foco) : null;
    dias().forEach((k, i) => {
      const free = slots(k).filter(s => livre(k, s)).length, closed = !blocos(k).length;
      const fora = !free && st.modo === 'agendar' && (!diaServeTudo(k, st.esc) || (fc && slots(k).length && !slots(k).some(s => ofertaServe(fc, k, s.t))));
      const lab = closed ? 'fechado' : free ? free + (free > 1 ? ' livres' : ' livre') : fora ? 'não vale' : 'lotado';
      const pm = free && st.modo === 'agendar' && promoNoDia(k) ? '<u class="pm">promoção</u>' : '';
      html += `<button class="day${!free ? ' full' : ''}${st.date === k ? ' sel' : ''}" data-k="${k}" ${!free ? 'disabled' : ''}><small>${i === 0 ? 'hoje' : semana(k)}</small><b>${+k.slice(8, 10)}</b><i>${lab}</i>${pm}</button>`;
    });
    $('days').innerHTML = html;
    $('mon').textContent = dataObj(st.date || D.disp.hoje).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  function drawTimes() {
    const el = $('times');
    if (!st.date) { $('dayTitle').textContent = ''; el.innerHTML = '<div class="empty" style="grid-column:1/-1">' + (st.esc.length || st.foco ? 'Não há horário livre para essa escolha nos próximos dias.' : 'Escolha um dia acima para ver os horários.') + '</div>'; return; }
    $('dayTitle').textContent = fmtDia(st.date);
    const sl = slots(st.date).filter(s => livre(st.date, s) || (D.config.mostrar_ocupados && s.busy));
    if (!sl.some(s => livre(st.date, s))) { el.innerHTML = '<div class="empty" style="grid-column:1/-1">Sem horários livres neste dia' + (st.modo === 'agendar' && (st.esc.length || st.foco) ? ' para o que você escolheu' : '') + '.</div>'; return; }
    let html = '', lastP = '';
    for (const s of sl) {
      const p = s.t < 720 ? 'Manhã' : s.t < 1080 ? 'Tarde' : 'Noite';
      if (p !== lastP) { html += `<div class="per">${p}</div>`; lastP = p; }
      const pm = st.modo === 'agendar' && promoNaHora(st.date, s.t);
      html += !livre(st.date, s)
        ? `<button class="tm busy" disabled aria-label="${hm(s.t)} ocupado">${hm(s.t)}</button>`
        : `<button class="tm${st.t === s.t ? ' sel' : ''}" data-t="${s.t}"${pm ? ` aria-label="${hm(s.t)}, com promoção"` : ''}>${hm(s.t)}${pm ? '<u class="pm" aria-hidden="true"></u>' : ''}</button>`;
    }
    el.innerHTML = html;
  }

  /** Recado acima dos dias: o que ela já escolheu, a promoção que está filtrando ou um problema. */
  function desenharAviso0() {
    const s0 = $('s0'); let a = $('lumiAviso0');
    if (!a) { a = document.createElement('div'); a.id = 'lumiAviso0'; a.setAttribute('role', 'status'); (s0.querySelector('.hint') || s0.firstElementChild).after(a); }
    let h = st.aviso0 ? `<p class="lumi-nota n">${st.aviso0}</p>` : '';
    if (st.modo === 'agendar') {
      const fc = oferta(st.foco);
      if (fc) h += `<p class="lumi-nota">Mostrando só os horários da promoção <b>${esc(fc.nome)}</b> (${esc(String(fc.quando || '').toLowerCase())}).<br><button type="button" data-a0="foco">Ver todos os horários</button></p>`;
      if (st.esc.length) h += `<p class="lumi-nota n"><b>${esc(nomesEscolhidos())}</b> · ${dur(duracaoDe(st.esc))}. ${st.esc.length > 1 || st.esc[0].c ? 'Só aparecem os horários em que tudo cabe.' : 'Só aparecem os horários em que cabe.'}<br><button type="button" data-a0="limpar">Limpar a escolha</button></p>`;
      const n = cartoesDaJanela();
      if (n.length && !fc && !st.esc.length) {
        const t = [...new Set(n.map(x => x.tipo))];
        h += `<button type="button" class="lumi-ofbar" data-a0="janela">${t.length > 1 ? 'Combos e promoções' : t[0] === 'Combo' ? (n.length > 1 ? 'Combos do studio' : 'Combo do studio') : (n.length > 1 ? 'Promoções do studio' : 'Promoção do studio')}<span>Ver ${n.length > 1 ? 'as ' + n.length + ' opções' : ''} ›</span></button>`;
      }
    }
    if (a.innerHTML !== h) a.innerHTML = h;
  }

  /** Um cartão da lista (serviço, combo ou sessão). Tocar de novo tira da escolha. */
  function cartao(o) {
    const nota = st.nota && st.nota.chave === o.k ? `<p class="lumi-nota n" role="status">${st.nota.txt}${st.nota.novo ? '<br><button type="button" data-outro="1">Ver horários em que cabe</button>' : ''}</p>` : '';
    return `<button type="button" class="sv${o.sel ? ' sel' : ''}${o.nao ? ' nao' : ''}" data-k="${esc(o.k)}" aria-pressed="${o.sel ? 'true' : 'false'}"><i class="mk" aria-hidden="true">✓</i><b>${esc(o.nome)}</b><span>${o.sub}</span>${o.pr ? `<span class="pr">${esc(o.pr)}</span>` : ''}<em>${o.de ? `<s>${brl(o.de)}</s>` : ''}${o.valor === null ? 'incluso' : brl(o.valor)}</em></button>${nota}`;
  }

  function drawSvcs() {
    if (!st.date || st.t == null) return;
    $('when').textContent = fmtDia(st.date) + ', às ' + hm(st.t) + '. Pode escolher mais de um.';
    let h = '';
    if (publicos().length > 1) {
      h += `<div class="lumi-seg"><p>Para quem é o atendimento?</p><div>${publicos().map(p => `<button type="button" data-pub="${esc(p)}" class="${st.publico === p ? 'on' : ''}" aria-pressed="${st.publico === p}">${p === 'masculino' ? 'Masculino' : 'Feminino'}</button>`).join('')}</div></div>`;
      if (!st.publico) { $('svcs').innerHTML = h; return; }
    }
    if (st.aviso) h += `<p class="lumi-nota" role="status">${st.aviso}</p>`;
    const c = conta(), agora = duracaoDe(st.esc), k = st.date, t = st.t;
    const naoCabe = m => !cabe(k, t, agora + m);
    const tempo = (m, sel) => dur(m) + (!sel && naoCabe(m) ? ' · <span class="no">não cabe ' + (agora ? 'junto ' : '') + 'às ' + hm(t) + '</span>' : '');
    // Sessões do combo que ela já tem
    const minhas = [];
    ((D.area && temSessao() && D.area.compras) || []).forEach(p => { if (p.status === 'ativo') p.servicos.forEach(i => { if (i.restantes > 0) minhas.push({ p: p, i: i }); }); });
    if (minhas.length) h += '<p class="gt">Seu combo</p>' + minhas.map(x => {
      const sel = st.esc.some(e => e.p === x.p.id_compra && e.s === x.i.id_servico);
      return cartao({ k: 'p:' + x.p.id_compra + '|' + x.i.id_servico, sel: sel, nao: !sel && naoCabe(x.i.duracao_min), nome: x.i.nome, sub: 'sessão ' + x.i.proxima + ' de ' + x.i.total + ' · ' + tempo(x.i.duracao_min, sel), pr: x.p.nome, valor: null });
    }).join('');
    // Combos do studio
    const cs = combosNaTela(), ver = st.todosCombos ? cs : cs.filter((x, i) => i < 3 || st.esc.some(e => e.c === x.id_combo));
    if (cs.length) {
      h += '<p class="gt">Combos</p>' + ver.map(x => {
        const sel = st.esc.some(e => e.c === x.id_combo), m = duracaoDe([{ c: x.id_combo }]);
        const ids = x.itens.map(i => i.id_servico), ja = duracaoDe(st.esc.filter(e => e.s && !e.p && ids.indexOf(e.s) >= 0));   // o que já está escolhido entra no lugar
        const diaOk = LumiCalculo.diaServe(x.dias_semana, k);
        return cartao({ k: 'c:' + x.id_combo, sel: sel, nao: !sel && (!diaOk || naoCabe(m - ja)), nome: x.nome,
          sub: esc(textoDoCombo(x)) + ' · ' + (porVez(x) ? '' : '1ª sessão: ') + (diaOk ? tempo(m - ja, sel).replace(dur(m - ja), dur(m)) : dur(m) + ' · <span class="no">só ' + esc(nomesDias(x.dias_semana)) + '</span>'),
          pr: x.economia > 0 ? 'Economize ' + brl(x.economia) : '', de: x.economia > 0 ? x.preco_cheio : 0, valor: x.preco })
          + (sel && !porVez(x) ? `<p class="lumi-nota">Agora fica marcada a 1ª sessão. ${validade(x)} É só abrir a aba <b>Já tenho um combo</b>.</p>` : '');
      }).join('') + (ver.length < cs.length ? `<button type="button" class="mais" data-todos="1">Ver todos os combos (${cs.length})</button>` : '');
    }
    // Serviços avulsos, já com a promoção que vale neste horário
    const lm = D.ofertas.find(o => o.tipo === 'leve_mais' && LumiCalculo.valeNoDia(o, k, hm(t)));
    const qtd = st.esc.filter(e => e.s && !e.p).length;
    if (cs.length || minhas.length) h += '<p class="gt">Serviços</p>';
    if (lm && qtd < lm.min_servicos) h += `<p class="lumi-nota n">Escolha ${lm.min_servicos} serviços ou mais${lm.servicos.length ? ' (' + esc(listar(lm.servicos_nomes)) + ')' : ''} e ganhe ${esc(beneficio(lm))}.</p>`;
    h += D.servicos.filter(s => servePublico(s.id)).map(s => {
      const item = c.itens.find(i => i.id_servico === s.id), av = item && (item.tipo === 'avulso' || item.tipo === 'oferta');
      const o = { k: 's:' + s.id, nome: s.nome, sel: !!item, nao: !item && naoCabe(s.duracao_min), sub: tempo(s.duracao_min, !!item), valor: s.preco };
      if (item && !av) { o.pr = item.tipo === 'combo' ? 'no combo ' + item.combo : 'sessão do seu combo'; o.valor = null; return cartao(o); }
      const m = LumiCalculo.melhorOferta(servico(s.id), D.ofertas, Object.assign(contexto(k, t), { qtd: qtd + (item ? 0 : 1) }));
      if (m) { o.de = s.preco; o.valor = m.valor; o.pr = (m.oferta.tipo === 'primeira' && st.nova === null ? 'No 1º agendamento: ' : '') + m.oferta.nome; }
      return cartao(o);
    }).join('');
    $('svcs').innerHTML = h;
  }

  /** Mostra em quais serviços o cupom entra e em quais não entra. */
  function desenharCupom() {
    const m = $('cupMsg'); if (!m) return;
    let l = $('lumiCupl');
    if (!l) { l = document.createElement('ul'); l.id = 'lumiCupl'; l.className = 'lumi-cupl'; m.after(l); }
    if (!st.cup || !st.esc.length) { if (!st.cup) m.textContent = ''; l.innerHTML = ''; return; }
    const c = conta();
    m.className = c.cupom_fora ? 'err' : 'ok-msg okm';
    m.textContent = c.cupom_fora ? 'O cupom ' + st.cup.codigo + ' não entra no que você escolheu' + (st.cup.servicos.length ? '. Ele vale para: ' + listar(st.cup.servicos_nomes) + '.' : ', porque combo e promoção já têm desconto.')
      : 'Cupom aplicado: ' + st.cup.desconto_pct + '% de desconto.' + (st.cup.aviso ? ' ' + st.cup.aviso : '');
    const ls = linhasDosItens(c.itens);
    l.innerHTML = ls.length > 1 && !c.cupom_fora ? ls.map(x => x.cupom ? `<li class="ok"><span>${esc(x.nome)}</span><span>− ${brl(x.de - x.valor)}</span></li>`
      : `<li><span>${esc(x.nome)}</span><span>não apto${x.tipo === 'combo' || x.tipo === 'sessao' ? ' (combo)' : x.tipo === 'oferta' ? ' (promoção)' : ''}</span></li>`).join('') : '';
  }

  const sinalMp = () => !!(D.config.sinal && D.config.sinal.modo === 'mp');
  const sinal = () => { const x = D.config.sinal; if (!x || !x.valor) return 0; return st.esc.length ? Math.min(Number(x.valor), total()) : Number(x.valor); };
  // v3.2: sinal no Pix vira uma etapa própria (5), depois dos dados e antes do ticket
  const etapaSinal = () => !!(D.config.sinal && D.config.sinal.modo !== 'mp' && Number(D.config.sinal.valor) > 0 && (!st.esc.length || total() > 0));   // sessão já paga ou cupom de 100%: não tem sinal
  const ORDEM = () => etapaSinal() ? [0, 1, 2, 5, 3] : [0, 1, 2, 3];
  const pos = n => ORDEM().indexOf(n);
  const maxStep = () => st.t == null ? 0 : !st.esc.length ? 1 : etapaSinal() && st.dadosOk ? 5 : 2;

  function drawSum() {
    const tk = st.ticket || (PIX && PIX.ticket);
    let rows, tot;
    const doTicket = a => {
      const it = linhasDosItens(a.itens || []);
      const r = [['Dia', fmtCurto(a.data)], ['Horário', a.hora]].concat(it.length > 1 || (it[0] && it[0].tipo !== 'avulso') ? it.map(x => [x.nome, x.tipo === 'sessao' ? 'incluso' : brl(x.valor), x.sub]) : [['Serviço', a.servico]]);
      r.push(['Duração', dur(a.duracao_min)]);
      return r;
    };
    if (st.step === 3 && tk) {
      rows = doTicket(tk);
      if (tk.desconto_valor > 0) rows.push(['Desconto', '− ' + brl(tk.desconto_valor), '', 'desc']);
      if (PIX && tk.sinal) rows.push(['Sinal', brl(tk.sinal)]);
      tot = brl(tk.valor_final);
    } else if (st.modo === 'gerenciar') {
      rows = st.ag ? doTicket(st.ag) : [['Dia', '—'], ['Horário', '—'], ['Serviço', st.aba === 'combo' && st.sess.length ? listar(st.sess.map(nomeDaEscolha)) : '—']];
      tot = st.ag ? brl(st.ag.valor_final) : '—';
    } else if (st.modo === 'remarcar') {
      rows = [['Dia', st.date ? fmtCurto(st.date) : '—'], ['Horário', st.t != null ? hm(st.t) : '—'], ['Serviço', st.ag.servico], ['Duração', dur(st.ag.duracao_min)]];
      if (mudar(st.ag).remarcar_perde) rows.push(['Sinal de ' + brl(mudar(st.ag).sinal), 'não desconta mais']);   // v4.6
      tot = brl(st.ag.valor_final);
    } else {
      rows = [['Dia', st.date ? fmtCurto(st.date) : '—'], ['Horário', st.t != null ? hm(st.t) : '—']];
      if (!st.esc.length) rows.push(['Serviço', '—'], ['Duração', '—']);
      else if (st.t == null) rows.push(['Serviço', nomesEscolhidos()], ['Duração', dur(duracaoDe(st.esc))]);
      else {
        const c = conta();
        linhasDosItens(c.itens).forEach(x => rows.push([x.nome, x.tipo === 'sessao' ? 'incluso' : brl(x.valor), x.sub]));
        rows.push(['Duração', dur(c.duracao)]);
        if (c.desconto > 0.009) rows.push(['Você economiza', brl(c.desconto), '', 'desc']);
        if (sinal()) rows.push([sinalMp() ? 'Sinal' : 'Sinal no Pix', brl(sinal())]);
      }
      tot = st.esc.length && st.t != null ? brl(total()) : '—';
    }
    $('lst').innerHTML = rows.map(([a, b, sub, cl]) => `<div${cl ? ` class="${cl}"` : ''}><span>${esc(a)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b>${esc(b)}</b></div>`).join('') + `<div class="tot"><span>Total</span><b>${tot}</b></div>`;

    const info = $('info'), go = $('go');
    if (st.step === 3) info.innerHTML = '<b>' + esc(st.tituloTicket) + '</b>' + (st.ticket ? 'Seu ticket está acima.' : '');
    else if (st.step === 5) info.innerHTML = '<b>Falta o sinal</b>' + brl(sinal()) + (st.comprovante ? ' · comprovante ✓' : ' no Pix');
    else if (st.modo === 'gerenciar') info.innerHTML = st.aba === 'combo' ? (st.sess.length ? '<b>' + st.sess.length + (st.sess.length > 1 ? ' sessões escolhidas' : ' sessão escolhida') + '</b>Agora escolha o dia e o horário.' : '<b>Já tenho um combo</b>Veja suas sessões e marque a próxima.')
      : '<b>Cancelar ou remarcar</b>' + (D.area ? 'Escolha o horário acima.' : 'Entre com o telefone e a data de nascimento.');
    else if (!st.date) info.innerHTML = '<b>Escolha um dia</b>Os horários livres aparecem em verde.';
    else if (st.t == null) info.innerHTML = '<b>' + esc(fmtDia(st.date)) + '</b>' + (st.modo === 'remarcar' ? 'Escolha o novo horário.' : 'Agora escolha um horário.');
    else {
      const n = st.esc.length ? conta().itens.length : 0;
      info.innerHTML = `<b>${esc(fmtDM(st.date))} às ${hm(st.t)}</b>` + (st.modo === 'remarcar' ? esc(st.ag.servico) : !n ? 'Escolha o serviço.' : (n > 1 ? n + ' serviços' + (st.step === 1 ? ' · ' + dur(duracaoDe(st.esc)) : '') : esc(nomesEscolhidos())) + ' · ' + brl(total()));
    }

    pintarAbas();
    if (st.enviando) { go.disabled = true; return; }
    $('again').hidden = !!PIX;   // com o Pix na tela, ainda não há ticket para sair
    if (st.step === 3) { go.textContent = PIX ? 'Já paguei' : 'Novo agendamento'; go.disabled = false; }
    else if (st.modo === 'gerenciar') { go.textContent = st.aba === 'combo' && st.sess.length ? 'Escolher horário' : 'Reservar horário'; go.disabled = false; }
    else if (st.modo === 'remarcar') { go.textContent = 'Confirmar novo horário'; go.disabled = st.t == null; }
    else {
      go.textContent = st.step === 5 ? 'Confirmar agendamento'
        : st.step === 2 ? (sinal() && sinalMp() ? 'Pagar sinal e confirmar' : etapaSinal() ? 'Ir para o sinal' : 'Confirmar agendamento') : 'Continuar';
      go.disabled = (st.step === 0 && st.t == null) || (st.step === 1 && !st.esc.length);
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
  }

  function show(n, semRolar) {
    st.step = n;
    document.querySelectorAll('#bkPanel .scr').forEach(s => s.classList.toggle('on', s.id === 's' + n));
    if (n === 0) desenharAviso0();
    if (n === 1) drawSvcs();
    if (n === 2) prepararDados();
    if (n === 2 || n === 5) { desenharSinal(); desenharCupom(); }
    drawSum();
    if (semRolar) return;
    if (typeof TEMA.rolar === 'function') return TEMA.rolar($('bkPanel'));
    const p = $('bkPanel').getBoundingClientRect();
    if (p.top < 0 || p.top > innerHeight * .5) window.scrollBy({ top: p.top - 90, behavior: 'smooth' });
  }

  // ---------------------------------------------------------------
  // 6. Ticket
  // ---------------------------------------------------------------
  const linkCancelar = () => ENDERECO_PAGINA + '?s=' + encodeURIComponent(SLUG) + '&aba=cancelar';

  // v4.6: o que a cliente pode fazer com o horário e o que acontece com o sinal (vem do servidor em ticket.mudar)
  const mudar = tk => (tk && tk.mudar) || {};
  const nVezes = n => n + (n === 1 ? ' vez' : ' vezes');
  /** Lembretes acima dos botões Remarcar e Cancelar. */
  function lembretesDeMudar(tk) {
    const m = mudar(tk), l = [];
    if (m.pode_remarcar === false) l.push('Você já remarcou ' + nVezes(m.feitas) + ', que é o limite deste studio. Para mudar de novo, fale com o studio pelo WhatsApp.');
    else if (m.remarcar_perde) l.push('Se você remarcar' + (m.feitas ? ' de novo' : '') + ', perde o sinal de ' + brl(m.sinal) + '.');
    else {
      const noSinal = m.sinal && m.sinal_limite != null ? m.sinal_limite - m.feitas : null, noTotal = m.max != null ? m.max - m.feitas : null;
      if (noSinal != null && (noTotal == null || noSinal < noTotal)) l.push('Você ainda pode remarcar ' + nVezes(noSinal) + ' sem perder o sinal.');
      else if (noTotal != null) l.push('Você ainda pode remarcar ' + nVezes(noTotal) + '.');
    }
    if (m.cancelar_perde) l.push('O sinal pago não será ressarcido em caso de cancelamento.');
    return l;
  }

  function htmlTicket(tk, titulo, extra, semBotoes) {
    const B = TEMA.botao, H = TEMA.tituloTicket;
    const ini = dataObj(tk.data); ini.setHours(0, paraMin(tk.hora));
    const fim = new Date(ini.getTime() + tk.duracao_min * 60000);
    const cal = x => x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00';
    const quando = fmtDia(tk.data) + ' às ' + tk.hora;
    const studio = tk.studio || {};
    const podeGerenciar = D.config.cancelamento_ligado;
    const ls = linhasDosItens(tk.itens || []), simples = ls.length < 2 && (!ls[0] || ls[0].tipo === 'avulso');
    let msg = `Olá! ${/remarcado/i.test(titulo) ? 'Acabei de remarcar' : 'Acabei de agendar'} pelo link:\n${simples ? tk.servico : ls.map(x => '• ' + x.nome + (x.sub ? ' (' + x.sub + ')' : '')).join('\n')}\n${quando}\nNome: ${tk.cliente_nome}`;
    if (!simples && tk.valor_final > 0) msg += `\nTotal: ${brl(tk.valor_final)}`;
    if (tk.sinal) msg += tk.sinal_mp ? `\nSinal pago no Mercado Pago: ${brl(tk.sinal)}` : `\nSinal pago no Pix: ${brl(tk.sinal)} (comprovante enviado)`;
    if (mudar(tk).sinal_perdido) msg += '\nJá passei do limite de remarcações: o sinal não desconta mais.';
    if (podeGerenciar) msg += `\nCancelar ou remarcar: ${linkCancelar()}`;
    const gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(tk.servico + ' · ' + studio.nome)
      + '&dates=' + cal(ini) + '/' + cal(fim) + '&ctz=America/Sao_Paulo&location=' + encodeURIComponent(studio.endereco || '')
      + (podeGerenciar ? '&details=' + encodeURIComponent('Cancelar ou remarcar: ' + linkCancelar()) : '');
    const regras = (tk.regras || []).map(r => '<li>' + esc(r) + '</li>').join('');
    let acts = '';
    if (!semBotoes) {
      acts = `<div class="acts"><a class="${B} wa" href="https://api.whatsapp.com/send?phone=${esc(studio.whatsapp)}&text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Enviar no WhatsApp do studio</a>`
        + `<button type="button" class="${B}" data-baixar="1">Salvar imagem do ticket</button><a class="${B}" href="${gcal}" target="_blank" rel="noopener">Salvar no calendário</a>`
        + (studio.endereco ? `<a class="${B}" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(studio.endereco)}" target="_blank" rel="noopener">Ver endereço no mapa</a>` : '')
        + (podeGerenciar ? `<button type="button" class="${B}" data-mudar="1">Cancelar ou remarcar</button>` : '') + '</div><p class="err" id="tkErr" role="alert"></p>';
    }
    const linha = (a, b, sub, cl) => `<div class="tk-row${cl ? ' ' + cl : ''}"><span>${esc(a)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b>${esc(b)}</b></div>`;
    const sessoesDepois = !semBotoes && (tk.itens || []).some(i => i.tipo === 'combo' && i.sessoes > 1);
    return `<div class="tk-top">${TEMA.brilho ? '<span class="glow"></span>' : ''}<small>${esc(titulo)}</small><${H}>${esc(dataObj(tk.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }))} · ${esc(tk.hora)}</${H}><p>${esc(simples ? tk.servico : listar(ls.map(x => x.nome)))}</p></div><div class="tear"></div><div class="tk-body">
      ${linha('Cliente', tk.cliente_nome)}${linha('Quando', quando)}${simples ? '' : ls.map(x => linha(x.nome, x.tipo === 'sessao' ? 'incluso' : brl(x.valor), x.sub)).join('')}${linha('Duração', dur(tk.duracao_min))}${tk.desconto_valor > 0 ? linha('Você economizou', brl(tk.desconto_valor), '', 'desc') : ''}${linha('Valor', brl(tk.valor_final))}${tk.sinal ? linha(tk.sinal_mp ? 'Sinal pago' : 'Sinal pago no Pix', brl(tk.sinal), '', mudar(tk).sinal_perdido ? 'off' : '') + linha('Pagar no dia', brl(tk.restante)) : ''}
      ${mudar(tk).sinal_perdido ? `<p class="lumi-aviso forte">Você remarcou ${mudar(tk).feitas ? nVezes(mudar(tk).feitas) + ', ' : ''}mais do que o studio permite, então o sinal não será descontado do valor final.</p>` : ''}
      ${sessoesDepois ? '<p class="lumi-aviso">Esta é a 1ª sessão do seu combo. As outras ficam liberadas depois que o studio registrar o pagamento. Aí é só voltar aqui, abrir a aba <b>Já tenho um combo</b> e marcar a próxima.</p>' : ''}
      ${tk.aviso_falta && !semBotoes ? `<p class="lumi-aviso">${esc(tk.aviso_falta)}</p>` : ''}${extra || ''}${acts}
      ${regras ? `<div class="rules"><b>Regras e cuidados</b><ul>${regras}</ul></div>` : ''}</div>`;
  }

  function mostrarTicket(tk, titulo) {
    st.ticket = tk; st.tituloTicket = titulo;
    $('ticket').innerHTML = htmlTicket(tk, titulo);
    st.modo = 'agendar'; st.aba = 'agendar'; st.sess = [];
    show(3);
    prepararImagem(tk);
  }

  // ---------- Imagem do ticket (para guardar na galeria do celular) ----------
  let IMAGEM = null;   // { tk, blob }: já deixa pronta, porque o iPhone só abre a janela de salvar logo depois do toque
  function prepararImagem(tk) {
    IMAGEM = null;
    carregarScript('salvar.js?v=65').catch(() => { /* sem ele, salva do jeito simples */ });
    setTimeout(async () => { try { const b = await imagemDoTicket(tk); if (st.ticket === tk) IMAGEM = { tk: tk, blob: b }; } catch (e) { /* tenta de novo no toque */ } }, 400);
  }
  async function salvarTicket(bt) {
    const tk = st.ticket, normal = bt.textContent; if (!tk) return;
    $('tkErr').textContent = ''; bt.disabled = true; bt.textContent = 'Preparando...';
    try {
      const blob = IMAGEM && IMAGEM.tk === tk ? IMAGEM.blob : await imagemDoTicket(tk);
      const arq = new File([blob], 'horario-' + tk.data + '.jpg', { type: 'image/jpeg' });
      if (window.LumiSalvar && LumiSalvar.imagens) await LumiSalvar.imagens([arq], { titulo: 'Seu horário' });
      else await salvarSimples(arq);
    } catch (e) { if (!/abort/i.test(e.name || '')) $('tkErr').textContent = 'Não consegui salvar a imagem. Tire um print da tela para guardar.'; }
    bt.disabled = false; bt.textContent = normal;
  }
  async function salvarSimples(arq) {
    const toque = matchMedia('(pointer: coarse)').matches;
    if (toque && navigator.canShare && navigator.canShare({ files: [arq] })) return navigator.share({ files: [arq], title: 'Seu horário' });
    const u = URL.createObjectURL(arq), a = document.createElement('a');
    a.href = u; a.download = arq.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  }
  const SCRIPTS = {};
  function carregarScript(nome) {
    return SCRIPTS[nome] || (SCRIPTS[nome] = new Promise((ok, falha) => {
      if (window.LumiSalvar) return ok();
      const s = document.createElement('script'); s.src = (TEMA.raiz || './') + nome; s.onload = ok; s.onerror = () => { delete SCRIPTS[nome]; falha(new Error(nome)); }; document.head.appendChild(s);
    }));
  }

  /** Desenha o ticket com as cores e as fontes do site do studio. Devolve um JPG. */
  function imagemDoTicket(tk) {
    const painel = $('bkPanel'), prova = document.createElement('i'); prova.style.display = 'none'; painel.appendChild(prova);
    const cor = (v, f) => { prova.style.color = 'var(' + v + ',' + f + ')'; return getComputedStyle(prova).color; };
    const C = { marca: cor('--brand', '#1d1b22'), sobre: cor('--onbrand', '#fff'), papel: cor('--card', '#fff'), tinta: cor('--ink', '#1d1b22'), cinza: cor('--mute', '#6c6874'), linha: cor('--line', '#e7e2da'), verde: cor('--green', '#11804f') };
    prova.remove();
    const texto = getComputedStyle(document.body).fontFamily || 'sans-serif', titulo = (getComputedStyle(painel).getPropertyValue('--fd').trim() || 'Outfit') + ',' + texto;
    const L = 1080, M = 84, U = L - 2 * M, studio = tk.studio || {};
    const ls = linhasDosItens(tk.itens || []);
    const linhas = [['Cliente', tk.cliente_nome], ['Horário', tk.hora + ' · ' + dur(tk.duracao_min)]]
      .concat(ls.length ? ls.map(x => [x.nome, x.tipo === 'sessao' ? 'incluso' : brl(x.valor), x.sub]) : [['Serviço', tk.servico]]);
    if (tk.desconto_valor > 0) linhas.push(['Você economizou', brl(tk.desconto_valor), '', C.verde]);
    if (tk.sinal) linhas.push(['Sinal pago', brl(tk.sinal), mudar(tk).sinal_perdido ? 'não desconta: passou do limite de remarcações' : ''], ['Pagar no dia', brl(tk.restante)]);
    const desenhar = g => {
      let y = 0;
      const quebrar = (t, max) => {
        const r = []; let l = '';
        String(t || '').split(/\s+/).forEach(p => { const n = l ? l + ' ' + p : p; if (g.measureText(n).width > max && l) { r.push(l); l = p; } else l = n; });
        if (l) r.push(l); return r;
      };
      const escreve = (t, fonte, c, x, max, alt, dir) => { g.font = fonte; g.fillStyle = c; g.textAlign = dir ? 'right' : 'left'; const q = quebrar(t, max); q.forEach((l, i) => g.fillText(l, x, y + i * alt)); return q.length * alt; };
      // topo na cor do studio
      const topo = () => { y = 118; y += escreve(studio.nome || D.estudio.nome_studio, '600 40px ' + texto, C.sobre, M, U, 50); y += 50; y += escreve(fmtDia(tk.data).replace(/^./, x => x.toUpperCase()), '600 64px ' + titulo, C.sobre, M, U, 74); y += 64; y += escreve(tk.hora, '700 132px ' + titulo, C.sobre, M, U, 60); };
      topo(); const alt = y + 20;
      g.fillStyle = C.marca; g.fillRect(0, 0, L, alt); topo();
      g.strokeStyle = C.linha; g.lineWidth = 4; g.setLineDash([16, 14]); g.beginPath(); g.moveTo(0, alt + 2); g.lineTo(L, alt + 2); g.stroke(); g.setLineDash([]);
      y = alt + 84;
      const par = (a, b, sub, c, forte) => {
        const y0 = y; g.font = '600 36px ' + texto; const lb = Math.min(U * .62, Math.max.apply(null, quebrar(b, U * .62).map(q => g.measureText(q).width)));
        const hb = escreve(b, (forte ? '700 48px ' + titulo : '600 36px ' + texto), c || C.tinta, L - M, U * .62, 46, true);
        let ha = escreve(a, '400 36px ' + texto, C.cinza, M, U - lb - 40, 46);
        if (sub) { y += ha - 4; ha += escreve(sub, '400 28px ' + texto, C.cinza, M, U - lb - 40, 36); }
        y = y0 + Math.max(ha, hb) + 6;
        g.fillStyle = C.linha; g.fillRect(M, y - 24, U, 2); y += 40;
      };
      linhas.forEach(l => par(l[0], l[1], l[2], l[3]));
      par('Valor', brl(tk.valor_final), '', C.tinta, true);
      if (studio.endereco) { y += 10; y += escreve(studio.endereco, '400 32px ' + texto, C.tinta, M, U, 44); }
      const rg = (tk.regras || []).slice(0, 10);
      if (rg.length) { y += 34; y += escreve('Regras e cuidados', '600 32px ' + texto, C.tinta, M, U, 46); rg.forEach(x => { y += escreve('• ' + x, '400 28px ' + texto, C.cinza, M, U, 38); }); }
      return y + 50;
    };
    const cv = document.createElement('canvas'); cv.width = L; cv.height = 10;
    const h = Math.ceil(desenhar(cv.getContext('2d')));
    cv.height = h; const g = cv.getContext('2d'); g.fillStyle = C.papel; g.fillRect(0, 0, L, h); desenhar(g);
    return new Promise((ok, falha) => cv.toBlob(b => b ? ok(b) : falha(new Error('imagem')), 'image/jpeg', 0.92));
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
    if (st.date && dias().indexOf(st.date) < 0) { st.date = null; st.t = null; }
    if (st.date && st.t != null && !slots(st.date).some(s => s.t === st.t && livre(st.date, s))) {
      // Outra pessoa pegou o horário: as escolhas dela continuam guardadas, falta só outro horário
      const perdeu = st.modo === 'agendar' && (st.step === 1 || st.step === 2 || st.step === 5) && !st.enviando;
      st.t = null;
      if (perdeu) { st.aviso0 = '<b>Aquele horário acabou de ser ocupado.</b> Suas escolhas estão guardadas: escolha outro horário.'; drawDays(); drawTimes(); show(0, true); return; }
    }
    drawDays(); drawTimes(); if (st.step === 0) desenharAviso0(); if (st.step === 1) drawSvcs(); drawSum();
  }

  // ---------------------------------------------------------------
  // Cópia da página no aparelho (abre na hora e confere por trás)
  // Só vale no MESMO dia e por até 6 horas. Os horários são sempre
  // conferidos de novo, e o servidor confere outra vez ao agendar.
  // ---------------------------------------------------------------
  const CHAVE_LOCAL = 'lumi_pagina_' + SLUG;
  function salvarPagina(r) {
    if (params.get('previa')) return;   // prévia não vira a página guardada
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
  const partesFixas = r => JSON.stringify([r.estudio, r.config, r.servicos, r.galeria, r.vitrine, r.combos, r.ofertas, r.aba_combo]);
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
      receberPagina(r); ajustarPagina();
      if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar(r);   // cor, fotos e textos novos
    }
    const nadaEscolhido = st.modo === 'agendar' && st.step === 0 && st.t == null;
    aplicarDisp(r.disponibilidade);
    if (nadaEscolhido) { st.date = primeiroDiaLivre(); drawDays(); drawTimes(); }
  }

  /** Prévia: coloca por cima dos dados salvos o que a dona está escolhendo agora no painel. */
  function aplicarPrevia(r) {
    if (!PREVIA || r.bloqueado || !r.estudio) return;
    const txt = (v, n) => String(v == null ? '' : v).slice(0, n), foto = u => /^https:\/\/lh3\.googleusercontent\.com\//.test(u || '') ? txt(u, 300) : '';
    const e = r.estudio;
    ['cor', 'nicho'].forEach(k => { if (PREVIA[k]) e[k] = txt(PREVIA[k], 30); });
    ['nome_studio', 'nome_pessoa'].forEach(k => { if (PREVIA[k]) e[k] = txt(PREVIA[k], 60); });
    if ('frase_destaque' in PREVIA) e.frase_destaque = txt(PREVIA.frase_destaque, 70);
    if ('sobre' in PREVIA) e.sobre = txt(PREVIA.sobre, 900);
    if ('foto_profissional' in PREVIA) e.foto_profissional = foto(PREVIA.foto_profissional);
    if (Array.isArray(PREVIA.servicos) && PREVIA.servicos.length) {
      r.servicos = PREVIA.servicos.slice(0, 40).map((s, i) => ({ id: 'previa' + i, nome: txt(s.nome, 80), categoria: txt(s.categoria, 60), duracao_min: Number(s.duracao_min) || 60, preco: Number(s.preco) || 0,
        foto_url: foto(s.foto_url), publico: e.nicho === 'depilacao' && /^(feminino|masculino)$/.test(s.publico) ? s.publico : 'ambos' }));
      e.publicos = e.nicho !== 'depilacao' ? [] : ['feminino', 'masculino'].filter(p => r.servicos.some(s => s.publico === p || s.publico === 'ambos'));
      r.combos = []; r.ofertas = []; r.aba_combo = false;   // eram dos serviços salvos
    }
  }

  function primeiroDiaLivre() { return dias().find(k => slots(k).some(s => livre(k, s))) || null; }

  function reset() {
    pararPix();
    st.modo = 'agendar'; st.aba = 'agendar'; st.t = null; st.esc = []; st.foco = ''; st.nota = null; st.aviso = ''; st.aviso0 = ''; st.cup = null; st.nova = null; st.volta = []; st.voltaDia = '';
    st.ag = null; st.ticket = null; st.comprovante = ''; st.comprovanteNome = '';
    montarOcupados(); st.date = primeiroDiaLivre();
    st.conhecida = null; st.forcarDados = false; st.dadosOk = false; SUGERIDOS = {}; VALOR_CERTO = null;
    apagarRascunho();
    $('fone').readOnly = false;
    $('f').reset(); desenharSinal(); $('cupMsg').textContent = ''; desenharCupom(); $('ferr').textContent = ''; if ($('serr')) $('serr').textContent = '';
    preencherFoneGuardado();
    textoDica(false);
    drawDays(); drawTimes(); show(0);
    if (/[?&](c|l|aba)=/.test(location.search) && history.replaceState) history.replaceState(null, '', ENDERECO_PAGINA + '?s=' + encodeURIComponent(SLUG));
  }

  let dicaOriginal = null;
  function textoDica(remarcando) {
    const h = document.querySelector('#bkPanel .scr .hint'); if (!h) return;
    if (dicaOriginal == null) dicaOriginal = h.textContent;
    h.textContent = remarcando ? 'Escolha o novo dia e horário para ' + st.ag.servico + '.' + ((st.ag.regras || []).length ? ' Só ficam livres os dias em que o seu combo ou a sua promoção vale.' : '') : dicaOriginal;
  }

  let CUPOM_NAO = '';   // código que o sistema já recusou: ela viu o aviso e pode seguir sem ele
  /**
   * Confere os dados da cliente (etapa 3). Quem já tem cadastro manda só o WhatsApp.
   * Devolve os dados prontos ou null (e mostra o erro na tela).
   */
  async function lerDados() {
    const er = $('ferr'), fone = soDig($('fone').value);
    if (fone.length < 10) { er.textContent = 'Confira o WhatsApp com DDD.'; return null; }
    if ((st.conhecida === null && !st.forcarDados) || faltaVolta()) await conferirCadastro(true);
    if (st.pausada) { er.innerHTML = 'Toque em <b>Chamar o studio no WhatsApp</b> para combinar o seu horário.'; desenharCadastro(); return null; }
    const curto = st.conhecida === true && !st.forcarDados;
    const nome = $('nome').value.trim().replace(/\s+/g, ' '), nasc = $('nasc').value;
    if (!curto) {
      if (nome.split(' ').length < 2) { er.textContent = 'Escreva nome e sobrenome.'; return null; }
      if (!nasc) { er.textContent = 'Informe a data de nascimento.'; return null; }
      if (nasc > somaDias(D.disp.hoje, -1825)) { er.textContent = 'Confira o ano de nascimento.'; return null; }
    }
    let email = '';
    if (sinalMp() && sinal() && $('sinalEmail')) {
      email = guardarEmail($('sinalEmail').value);
      if (!email) { er.textContent = 'Confira o seu e-mail. O Mercado Pago precisa dele para gerar o Pix.'; $('sinalEmail').focus(); return null; }
    }
    const c = conta();
    if (c.erro) { er.textContent = c.erro; return null; }
    if (D.config.cupom_ligado && $('cupom').value.trim() && !st.cup && $('cupom').value.trim().toUpperCase() !== CUPOM_NAO) { er.textContent = 'Toque em Aplicar para usar o cupom, ou apague o código.'; return null; }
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
    const chave = [st.date, st.t, JSON.stringify(st.esc), st.cup ? st.cup.codigo : '', whats].join('|');
    if (PEDIDO.chave !== chave) PEDIDO = { chave: chave, id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) };
    return PEDIDO.id;
  }

  async function confirmarAgendamento(dadosProntos) {
    const dados = dadosProntos || await lerDados();
    if (!dados) { if (st.step === 5) show(2); return; }
    const er = st.step === 5 && $('serr') ? $('serr') : $('ferr');
    if (PREVIA) { er.textContent = 'Esta é só uma prévia do modelo. Para agendar de verdade, use o link do studio.'; return; }
    if (sinal() && !sinalMp() && !st.comprovante) { er.textContent = 'Anexe o comprovante do Pix do sinal para confirmar.'; return; }
    er.textContent = '';
    st.enviando = true; $('go').textContent = 'Confirmando...'; drawSum();
    try {
      const c = conta();
      const r = await api('agendar', { data: st.date, hora: hm(st.t), itens: st.esc, valor_esperado: total(), a: temSessao() && D.area ? D.area.a : '', publico: publicos().length > 1 ? st.publico : '',
        nome: dados.nome, whatsapp: dados.whatsapp, nascimento: dados.nascimento, cupom: st.cup && c.no_cupom ? st.cup.codigo : '', aceite_lgpd: true, comprovante: sinal() && !sinalMp() ? st.comprovante : '', email: dados.email || '', pedido: idDoPedido(dados.whatsapp) });
      PEDIDO = { chave: '', id: '' };
      guardarFone(dados.whatsapp);
      apagarRascunho();
      // Sinal pelo Mercado Pago: o horário fica guardado e a cliente vai pagar
      if (r.pagamento && (r.pagamento.url || r.pagamento.pix)) return irPagar(Object.assign({ ticket: r.ticket }, r.pagamento));
      st.enviando = false;
      // Marcou com outro telefone? A área que estava aberta era de outra pessoa
      if (D.area && soDig(D.area.whatsapp).slice(-8) !== dados.whatsapp.slice(-8)) { D.area = null; BASE = null; }
      mostrarTicket(r.ticket, 'Agendamento confirmado');
      if (D.area) atualizarArea();
      atualizarDisp();
    } catch (e) {
      st.enviando = false;
      if (e.tipo === 'preco_mudou') return precoMudou(e);
      if (e.tipo === 'area') { st.esc = st.esc.filter(x => !x.p); D.area = null; return abrirArea('combo', e.message); }
      if (e.tipo === 'precisa_dados') {
        // O cadastro não estava completo: pede nome e nascimento
        st.conhecida = false; st.forcarDados = true; st.dadosOk = false;
        show(2); desenharCadastro(); $('ferr').textContent = e.message; drawSum(); return;
      }
      if (e.tipo === 'email_da_conta') { if ($('sinalEmail')) $('sinalEmail').focus(); }
      if (e.tipo === 'cliente_bloqueada') { st.pausada = true; show(2); desenharCadastro(); drawSum(); return; }
      if (e.tipo === 'limite_free') { er.innerHTML = esc(e.message) + ` <a href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Abrir o WhatsApp do studio</a>`; drawSum(); return; }
      er.textContent = e.message;
      if (e.tipo === 'horario' || /ocupado|não cabe|livre/i.test(e.message)) {
        er.textContent = ''; st.t = null; st.aviso0 = '<b>' + esc(e.message) + '</b> Suas escolhas e os seus dados estão guardados.';
        drawDays(); drawTimes(); show(0); atualizarDisp(); return;
      }
      if (e.tipo === 'cupom') st.cup = null;   // sai da conta: ela pode confirmar sem o cupom ou aplicar outro
      if (e.tipo === 'combo' || e.tipo === 'servico' || e.tipo === 'cupom') buscarPaginaDeNovo();
      drawSum();
    }
  }

  /** O valor certo ficou maior que o da tela (ex.: a promoção era só para o primeiro agendamento). Mostra o novo e espera ela confirmar. */
  async function precoMudou(e) {
    if (e.dados.nova === true || e.dados.nova === false) st.nova = e.dados.nova;
    if (Math.abs(conta().valor - Number(e.dados.valor)) > 0.009) await buscarPaginaDeNovo();
    if (Math.abs(conta().valor - Number(e.dados.valor)) > 0.009) VALOR_CERTO = { chave: chaveValor(), valor: Number(e.dados.valor) };
    const no = st.step === 5 ? $('serr') : $('ferr');
    desenharSinal(); desenharCupom(); drawSum();
    no.textContent = e.message;
  }
  /** Busca os serviços, combos e promoções de novo (algo mudou no studio enquanto ela escolhia). */
  async function buscarPaginaDeNovo() {
    try { const r = await apiGet('pagina'); salvarPagina(r); if (!r.bloqueado) { receberPagina(r); ajustarPagina(); drawSvcs(); drawSum(); } } catch (e) { /* sem internet: fica como está */ }
  }

  async function confirmarRemarcacao() {
    st.enviando = true; $('go').textContent = 'Remarcando...'; drawSum();
    try {
      const r = await apiFirme('remarcar', Object.assign(chaveAg(), { data: st.date, hora: hm(st.t) }));
      st.enviando = false;
      textoDica(false);
      mostrarTicket(r.ticket, 'Agendamento remarcado');
      st.ag = null; atualizarDisp(); if (D.area) atualizarArea();
    } catch (e) {
      st.enviando = false;
      if (e.tipo === 'area') { st.modo = 'gerenciar'; D.area = null; textoDica(false); return abrirArea('cancelar', e.message); }
      st.t = null;
      st.aviso0 = '<b>Não deu certo.</b> ' + esc(e.message) + (/cliente_bloqueada|vencido|dia/.test(e.tipo) ? ` <a href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Falar com o studio</a>` : '');
      drawTimes(); show(0); atualizarDisp();
    }
  }

  // ---------------------------------------------------------------
  // 7a. "Já tenho um combo" e "Cancelar ou remarcar" (v4)
  //     A cliente entra com o telefone e a data de nascimento, sem código.
  // ---------------------------------------------------------------
  const TELA_AREA = {
    combo: ['Já tenho um combo', 'Entre com o WhatsApp e a data de nascimento que você usou no studio para ver suas sessões e marcar a próxima.'],
    cancelar: ['Cancelar ou remarcar', 'Entre com o WhatsApp e a data de nascimento do agendamento para ver os seus horários.']
  };
  function abrirArea(aba, erro) {
    if (st.modo === 'remarcar') { st.modo = 'gerenciar'; montarOcupados(); }
    st.modo = 'gerenciar'; st.aba = aba; st.ag = null; st.sess = [];
    const t = TELA_AREA[aba], s4 = $('s4');
    s4.querySelector('h2,h3').textContent = t[0]; s4.querySelector('.hint').textContent = t[1];
    $('berr').textContent = erro || '';
    if (D.area && !erro) { desenharArea(); return show(4); }
    $('bRes').innerHTML = ''; mostrarEntrada(true);
    if (!soDig($('bFone').value)) { try { $('bFone').value = foneBonito(localStorage.getItem(CHAVE_FONE) || ''); } catch (e) { /* tudo bem */ } }
    show(4);
  }
  function mostrarEntrada(sim) { $('fb').style.display = sim ? '' : 'none'; $('s4').querySelector('.hint').style.display = sim ? '' : 'none'; }

  async function entrarNaArea(ev) {
    ev.preventDefault();
    const w = soDig($('bFone').value), n = $('bNasc').value, er = $('berr'), bt = $('bBusca');
    if (w.length < 10) return er.textContent = 'Digite o WhatsApp com DDD.';
    if (!n) return er.textContent = 'Digite a sua data de nascimento.';
    er.textContent = ''; bt.disabled = true; bt.textContent = 'Procurando...';
    try {
      D.area = await api('minhaArea', { whatsapp: w, nascimento: n }); BASE = null;
      guardarFone(foneBonito(D.area.whatsapp));
      desenharArea(); drawSum();
    } catch (e) { er.textContent = e.message; }
    bt.disabled = false; bt.textContent = 'Entrar';
  }
  /** Busca de novo os horários e as sessões dela (depois de agendar, remarcar ou cancelar). */
  async function atualizarArea() {
    try { const r = await api('minhaArea', { a: D.area.a }); D.area = r; }
    catch (e) { if (e.tipo === 'area') D.area = null; }
    BASE = null;
    if (st.modo === 'gerenciar' && !st.ag && !$('bNovo')) { if (D.area) desenharArea(); else abrirArea(st.aba); }
  }

  const ola = () => `<div class="lumi-ola"><span>Oi, <b>${esc(D.area.nome || 'cliente')}</b>!</span><button type="button" id="bSair">Não é você?</button></div>`;
  function desenharArea() {
    mostrarEntrada(false);
    $('bRes').innerHTML = ola() + (st.aba === 'combo' ? htmlCombos() : htmlHorarios());
    const l = D.area.agendamentos;
    if (st.aba === 'cancelar' && l.length === 1 && !st.voltou) abrirDaLista(l[0].id_agendamento);
    st.voltou = false;
  }

  function htmlHorarios() {
    const l = D.area.agendamentos;
    if (!l.length) return `<p class="empty">Você não tem nenhum horário marcado.</p><button type="button" class="again" id="bNovo">Reservar um horário</button>`;
    return l.map(a => `<button type="button" class="sv" data-ag="${esc(a.id_agendamento)}"><b>${esc(fmtDia(a.ticket.data))}, às ${esc(a.ticket.hora)}</b><span>${esc(a.ticket.servico)}</span><em>›</em></button>`).join('');
  }
  function abrirDaLista(id) {
    const a = D.area.agendamentos.find(x => x.id_agendamento === id); if (!a) return;
    st.ag = Object.assign({}, a.ticket, { id_agendamento: id, regras: a.regras });
    desenharEncontrado(a.ticket, a.status, a.pode_alterar, a.presenca_em, false, a.motivo);
    drawSum();
  }

  /** As compras dela: quantas sessões já fez, as marcadas e o botão para marcar a próxima. */
  function htmlCombos() {
    const l = D.area.compras, ver = cartoesDaJanela().length ? '<button type="button" class="again" id="bVer">Ver os combos do studio</button>' : '';
    if (!l.length) return `<p class="empty">Você ainda não tem combo neste studio. Se comprou agora há pouco, peça para o studio registrar no seu telefone.</p>${ver}`;
    const nomes = { ativo: 'Em andamento', pendente: 'Esperando o studio', vencido: 'Venceu', concluido: 'Completo ✓' };
    return l.map(c => {
      const prazo = c.status === 'vencido' || c.status === 'concluido' ? '' : [c.valido_ate ? 'Vale até ' + dataBr(c.valido_ate) : '', c.dias_semana.length ? 'só ' + nomesDias(c.dias_semana) : ''].filter(Boolean).join(' · ').replace(/^s/, 'S');
      const pe = c.status === 'vencido' ? `<p>O prazo acabou em ${dataBr(c.valido_ate)} e ${c.restantes > 1 ? 'faltam ' + c.restantes + ' sessões' : c.restantes ? 'falta 1 sessão' : 'não falta sessão'}. O studio pode aumentar o prazo para você.</p><a class="${TEMA.botao} wa" href="https://wa.me/${esc(whatsStudio())}?text=${encodeURIComponent('Oi! Meu combo "' + c.nome + '" venceu em ' + dataBr(c.valido_ate) + ' e ainda tenho sessões. Podemos aumentar o prazo?')}" target="_blank" rel="noopener">Falar com o studio</a>`
        : c.status === 'pendente' ? '<p>As próximas sessões ficam liberadas quando o studio registrar o pagamento.</p>' : '';
      return `<article class="lumi-cb"><header><b>${esc(c.nome)}</b><i class="${c.status === 'vencido' ? 'v' : ''}">${nomes[c.status] || ''}</i></header>${prazo ? `<p>${prazo}</p>` : ''}`
        + c.servicos.map(s => {
          const feitas = s.feitas_antes + s.sessoes.filter(x => x.status === 'concluido').length, k = c.id_compra + '|' + s.id_servico;
          const li = Array.from({ length: s.feitas_antes }, (x, i) => `<li class="ok"><b>${i + 1}ª sessão</b><span>✓ feita</span></li>`)
            .concat(s.sessoes.map(x => `<li class="${x.status === 'concluido' ? 'ok' : ''}"><b>${x.n}ª sessão</b><span>${x.status === 'concluido' ? '✓ feita em ' + dataBr(x.data) : 'marcada para ' + dataBr(x.data) + ', às ' + esc(x.hora)}</span></li>`)).join('');
          const on = st.sess.some(e => e.p === c.id_compra && e.s === s.id_servico);
          return `<div class="sr"><div><b>${esc(s.nome)}</b><span>${feitas} de ${s.total} feitas</span></div>${li ? `<ol>${li}</ol>` : ''}${c.status === 'ativo' && s.restantes > 0 ? `<button type="button" class="ss${on ? ' on' : ''}" data-sess="${esc(k)}" aria-pressed="${on}">${on ? '✓ ' : ''}Marcar a ${s.proxima}ª sessão</button>` : ''}</div>`;
        }).join('') + pe + '</article>';
    }).join('') + ver;
  }
  /** Marca ou desmarca a próxima sessão de um serviço. Dá para juntar serviços diferentes no mesmo horário. */
  function marcarSessao(k) {
    const [p, s] = k.split('|');
    const c = D.area.compras.find(x => x.id_compra === p), so = c.servicos.filter(x => x.restantes > 0).length + D.area.compras.filter(x => x !== c && x.status === 'ativo' && x.restantes > 0).length === 1;
    if (st.sess.some(e => e.p === p && e.s === s)) st.sess = st.sess.filter(e => !(e.p === p && e.s === s));
    else st.sess = st.sess.filter(e => e.s !== s).concat([{ p: p, s: s }]);
    if (so && st.sess.length) return agendarSessoes();   // só existe uma opção: já vai para o dia e o horário
    $('bRes').innerHTML = ola() + htmlCombos(); drawSum();
  }
  function agendarSessoes() {
    // Acabou de confirmar um horário? Começa outro do zero (senão repetiria o serviço anterior)
    if (st.ticket) { st.ticket = null; st.esc = []; st.cup = null; st.aviso = ''; $('cupom').value = ''; $('cupMsg').textContent = ''; st.comprovante = ''; st.comprovanteNome = ''; st.dadosOk = false; VALOR_CERTO = null; desenharSinal(); }
    const n = st.sess, ids = n.map(e => e.s);
    st.modo = 'agendar'; st.aba = 'agendar'; st.sess = []; st.foco = ''; montarOcupados();
    // O que ela já tinha escolhido continua, menos os mesmos serviços
    const resto = st.esc.filter(e => !e.p && (e.c ? !combo(e.c).itens.some(i => ids.indexOf(i.id_servico) >= 0) : ids.indexOf(e.s) < 0));
    trocarHorario(existeHorario(resto.concat(n)) ? resto.concat(n) : n);
  }

  /** Como o servidor acha o agendamento dela: link do lembrete ou a área aberta com telefone e nascimento. */
  function chaveAg() { return st.ag.l ? { l: st.ag.l } : { a: D.area && D.area.a, id_agendamento: st.ag.id_agendamento }; }

  /** Abriu pelo link do lembrete: já mostra o agendamento com Confirmar, Remarcar e Cancelar. */
  async function abrirLembrete() {
    st.modo = 'gerenciar'; st.aba = 'cancelar'; st.ag = null;
    mostrarEntrada(false); $('berr').textContent = '';
    $('s4').querySelector('h2,h3').textContent = 'Seu agendamento';
    $('bRes').innerHTML = '<p class="hint">Buscando o seu agendamento...</p>';
    show(4);
    try {
      const r = await api('lembrete', { l: LEMBRETE_LINK });
      st.ag = Object.assign({}, r.ticket, { l: LEMBRETE_LINK, regras: r.regras });
      desenharEncontrado(r.ticket, r.status, r.pode_alterar, r.presenca_em);
      drawSum();
    } catch (e) { abrirArea('cancelar', e.message + ' Você também pode entrar com o telefone e a data de nascimento.'); }
  }

  async function confirmarPresenca(bt) {
    bt.disabled = true; bt.textContent = 'Confirmando...';
    try {
      const r = await api('confirmarPresenca', chaveAg());
      desenharEncontrado(r.ticket, 'confirmado', st.pode, r.presenca_em, true);
      if (D.area) atualizarArea();
    } catch (e) { $('gerr').textContent = e.message; bt.disabled = false; bt.textContent = 'Confirmar presença'; }
  }

  const NOMES_STATUS = { confirmado: 'Confirmado', cancelado: 'Cancelado', concluido: 'Concluído', faltou: 'Não compareceu', aguardando_pagamento: 'Esperando o sinal', expirado: 'Sinal não pago a tempo' };

  function desenharEncontrado(tk, status, pode, presenca, acabouDeConfirmar, motivoServidor) {
    const B = TEMA.botao;
    st.pode = pode;
    const nome = status === 'confirmado' && presenca ? 'Presença confirmada ✓' : (NOMES_STATUS[status] || status);
    let extra = `<div class="tk-row"><span>Situação</span><b>${esc(nome)}</b></div>`;
    if (acabouDeConfirmar) extra += `<p class="hint">Obrigada! O studio já sabe que você vem. 💛</p>`;
    const confirmar = status === 'confirmado' && st.ag && st.ag.l && !presenca;
    if (confirmar) extra += `<div class="acts"><button type="button" class="${B}" id="bConf">Confirmar presença</button></div>`;
    if (status === 'confirmado' && pode) {
      const semRem = mudar(tk).pode_remarcar === false, lem = lembretesDeMudar(tk);   // v4.6
      if (lem.length) extra += `<div class="lumi-aviso lumi-lem">${lem.map(x => '<p>' + esc(x) + '</p>').join('')}</div>`;
      extra += `<p class="lumi-aviso forte" id="gAviso" role="alert" hidden></p><div class="acts">${semRem ? `<a class="${B} wa" href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a>` : `<button type="button" class="${B}" id="bRem">Remarcar</button>`}<button type="button" class="${B}" id="bCan">Cancelar agendamento</button></div><p class="err" id="gerr" role="alert"></p>`;
    } else if (status === 'confirmado') {
      const motivo = motivoServidor || (D.config.cancelamento_ligado
        ? 'O prazo para cancelar ou remarcar pelo link é de ' + D.config.prazo_cancelar_horas + ' h antes. Fale direto com o studio.'
        : 'Para cancelar ou remarcar, fale direto com o studio.');
      extra += `<p class="hint">${esc(motivo)}</p><div class="acts"><a class="${B} wa" href="https://wa.me/${esc(whatsStudio())}" target="_blank" rel="noopener">Falar com o studio no WhatsApp</a></div>`;
      if (confirmar) extra += '<p class="err" id="gerr" role="alert"></p>';
    }
    mostrarEntrada(false);
    $('bRes').innerHTML = `<div class="ticket">${htmlTicket(tk, 'Seu agendamento', extra, true)}</div>` + (D.area && D.area.agendamentos.length > 1 ? '<button type="button" class="again" id="bLista">Ver meus outros horários</button>' : '<button type="button" class="again" id="bNovo">Reservar outro horário</button>');
  }

  /** Aviso antes de perder (ou receber de volta) o sinal. Fica logo acima dos botões. */
  function avisarSinal(texto) { const a = $('gAviso'); if (!a) return; a.hidden = !texto; a.textContent = texto || ''; const l = document.querySelector('#bRes .lumi-lem'); if (l) l.hidden = !!texto; }
  const RESSARCIDO = v => 'O sinal pago (' + brl(v) + ') não será ressarcido em caso de cancelamento.';

  async function cancelar(bt) {
    const m = mudar(st.ag);
    if (!bt.dataset.confirmar) {
      const r = $('bRem'); if (r && r.dataset.confirmar) { delete r.dataset.confirmar; r.textContent = 'Remarcar'; }
      bt.dataset.confirmar = '1'; bt.dataset.em = Date.now();
      bt.textContent = m.cancelar_perde ? 'Toque de novo para cancelar e perder o sinal' : 'Toque de novo para confirmar o cancelamento';
      avisarSinal(m.cancelar_perde ? RESSARCIDO(m.sinal) : m.cancelar_devolve ? 'Se você cancelar, o studio devolve o seu sinal de ' + brl(m.sinal) + '.' : '');
      return;
    }
    if (Date.now() - bt.dataset.em < 700) return;   // toque duplo sem querer não cancela
    bt.disabled = true; bt.textContent = 'Cancelando...';
    try {
      const r = await apiFirme('cancelar', chaveAg()), sn = r.sinal || {};
      const doSinal = sn.situacao === 'devolver' ? `<p class="lumi-aviso">O studio vai devolver o seu sinal de ${brl(sn.valor)}. Para agilizar, mande a sua chave Pix.</p><div class="acts"><a class="${TEMA.botao} wa" href="https://wa.me/${esc(whatsStudio())}?text=${encodeURIComponent('Oi! Cancelei o meu horário de ' + fmtDia(st.ag.data) + ' às ' + st.ag.hora + ' pelo link. Minha chave Pix para a devolução do sinal é: ')}" target="_blank" rel="noopener">Mandar minha chave Pix</a></div>`
        : sn.situacao === 'retido' || sn.situacao === 'perdido' ? `<p class="hint">O sinal pago (${brl(sn.valor)}) não será ressarcido, conforme as regras do studio.</p>` : '';
      $('bRes').innerHTML = `<div class="ticket"><div class="tk-top"><small>Pronto</small><${TEMA.tituloTicket}>Agendamento cancelado</${TEMA.tituloTicket}><p>${esc(st.ag.servico)} · ${esc(fmtDia(st.ag.data))} às ${esc(st.ag.hora)}</p></div><div class="tk-body"><p class="hint">O horário foi liberado. Se quiser, é só escolher outro.</p>${doSinal}</div></div><button type="button" class="again" id="bNovo">Fazer um novo agendamento</button>`;
      st.ag = null; atualizarDisp(); if (D.area) atualizarArea();
    } catch (e) {
      if (e.tipo === 'area') { D.area = null; return abrirArea('cancelar', e.message); }
      $('gerr').textContent = e.message; bt.disabled = false; bt.textContent = 'Cancelar agendamento'; delete bt.dataset.confirmar; avisarSinal('');
    }
  }

  function iniciarRemarcacao(bt) {
    const m = mudar(st.ag);
    if (m.remarcar_perde && bt && !bt.dataset.confirmar) {   // v4.6: avisa antes de perder o sinal
      const c = $('bCan'); if (c && c.dataset.confirmar) { delete c.dataset.confirmar; c.textContent = 'Cancelar agendamento'; }
      bt.dataset.confirmar = '1'; bt.dataset.em = Date.now(); bt.textContent = 'Remarcar mesmo assim';
      return avisarSinal((m.feitas ? 'Você já remarcou ' + nVezes(m.feitas) + ', que é o limite para não perder o sinal. ' : '') + 'Se remarcar' + (m.feitas ? ' de novo' : '') + ', o sinal de ' + brl(m.sinal) + ' não será descontado do valor final.');
    }
    if (bt && bt.dataset.em && Date.now() - bt.dataset.em < 700) return;   // toque duplo sem querer
    st.modo = 'remarcar'; st.t = null; st.aviso0 = '';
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
    $('sinalResto').textContent = st.esc.length ? 'O restante (' + brl(Math.max(0, total() - v)) + ') você paga no dia do atendimento.' : '';
    const av = $('sinalRegras');   // v4.6: "O sinal pago não será ressarcido em caso de cancelamento"
    if (av) { av.hidden = !(x.avisos || []).length; av.innerHTML = (x.avisos || []).map(a => '<span>' + esc(a) + '</span>').join(''); }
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
    + '.lumi-sinal .sn-regra{display:grid;gap:6px;padding:10px 12px;border-radius:10px;border-left:3px solid var(--brand,#1d1b22);background:rgba(128,128,128,.12);color:var(--ink,#1d1b22);font-size:14px;font-weight:500}.lumi-sinal .sn-regra[hidden]{display:none!important}'
    + '.lumi-sinal .chave{display:flex;gap:8px;align-items:center}.lumi-sinal .chave code{flex:1;min-width:0;overflow-wrap:anywhere;font:600 14px/1.3 ui-monospace,monospace;color:var(--ink,#1d1b22);background:var(--gbg,#e2f4ea);border-radius:10px;padding:10px 12px}'
    + '.lumi-sinal .chave button{border:0;border-radius:10px;background:var(--brand,#1d1b22);color:var(--onbrand,#fff);font-family:inherit;font-weight:600;font-size:14px;padding:10px 14px;cursor:pointer;flex:none}'
    + '.lumi-sinal .anexo{position:relative;overflow:hidden;display:flex!important;align-items:center;justify-content:center;min-height:54px;border-radius:12px;border:0;background:var(--brand,#1d1b22);color:var(--onbrand,#fff);font-family:inherit;font-weight:600!important;font-size:15px;padding:12px 14px;text-align:center;cursor:pointer;visibility:visible!important;opacity:1!important}'
    + '.lumi-sinal .anexo input{position:absolute;inset:0;width:100%!important;height:100%!important;opacity:0;cursor:pointer;margin:0;padding:0;border:0;font-size:0;display:block!important}'
    + '.lumi-sinal .anexo.ok{background:var(--green,#11804f);color:var(--ongreen,#fff)}.lumi-sinal img{max-height:160px;max-width:100%;border-radius:10px;justify-self:start}'
    + '.lumi-sinal .pdf{font-size:14px;color:var(--ink,#1d1b22);background:var(--gbg,#e2f4ea);border-radius:10px;padding:10px 12px;margin:0}'
    + '.lumi-sinal .passos{margin:0;padding-left:20px;color:var(--mute,#6c6874);font-size:13px;line-height:1.6}'
    + '.lumi-sinal .copiacola{border:0;border-radius:12px;min-height:54px;background:var(--green,#11804f);color:var(--ongreen,#fff);font-family:inherit;font-weight:700;font-size:16px;padding:12px 14px;cursor:pointer}'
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
  /** O studio mudou algo com a página já aberta: refaz as abas, o cupom e a etapa do sinal. */
  function ajustarPagina() {
    montarAbas();
    const cb = $('cupBox'); if (cb) cb.style.display = D.config.cupom_ligado ? '' : 'none';
    if (tipoSinal() !== sinalMontado) {
      const box = $('sinalBox'), s5 = $('s5'), bt = $('steps').querySelector('button[data-s="5"]'), tk = $('steps').querySelector('button[data-s="3"]');
      if (box) box.remove();
      if (s5) s5.remove();
      if (bt) { bt.closest('li').remove(); if (tk) tk.textContent = tk.textContent.replace(/^\s*5\./, '4.'); }
      montarSinal();
      if (st.step === 5 && !etapaSinal()) show(2);
    }
    // O que ela tinha escolhido saiu do studio: volta para a lista
    if ((st.step === 2 || st.step === 5) && st.modo === 'agendar' && !st.esc.length) { st.aviso = 'O que você tinha escolhido saiu da lista do studio. Escolha de novo.'; drawSvcs(); show(1); }
    desenharSinal();
  }
  const tipoSinal = () => !D.config.sinal ? '' : sinalMp() ? 'mp' : 'pix';
  let sinalMontado = '';
  function montarSinal() {
    sinalMontado = tipoSinal();
    if (!D.config.sinal || $('sinalBox')) return;
    const lgpd = $('lgpd'); if (!lgpd) return;
    const div = document.createElement('div');
    div.id = 'sinalBox'; div.className = 'lumi-sinal';
    if (sinalMp()) {
      // Mercado Pago: nada para anexar. Ao confirmar, ela paga no Pix (v3.4: o sinal é só no Pix).
      // v3.3e: o Pix aparece aqui mesmo (QR Code e copia e cola) e o ticket abre sozinho quando o Pix cai.
      div.innerHTML = '<b>Sinal para garantir o horário: <span id="sinalValor"></span></b><p class="sn-regra" id="sinalRegras" hidden></p>'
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
    div.innerHTML = '<b>Valor do sinal: <span id="sinalValor"></span></b><p class="sn-regra" id="sinalRegras" hidden></p>'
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
    if (d.length === 11 && D.estudio && d === soDig(D.estudio.whatsapp).slice(-11)) return '+55' + d;   // é o celular do studio, mesmo que os números também sirvam de CPF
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
      const sc = document.createElement('script'); sc.src = (TEMA.raiz || './') + 'modelos/qrcode.js?v=65';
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
  /** Promoção de quem volta logo: o sistema diz se ela tem direito no dia escolhido (muda quando ela troca o dia). */
  const temVolta = () => D.ofertas.some(o => o.tipo === 'retorno');
  const faltaVolta = () => temVolta() && st.voltaDia !== st.date && !st.pausada;
  const rotulo = id => { const el = $(id); return el ? el.closest('label') : null; };
  let dadosMontados = false, buscaCad = null, ultimoFoneBuscado = '';

  function prepararDados() {
    // Com sessão de combo, o WhatsApp é o do combo (as sessões são dele)
    if (temSessao() && D.area && soDig($('fone').value) !== soDig(D.area.whatsapp)) { $('fone').value = foneBonito(D.area.whatsapp); st.conhecida = true; st.pausada = false; st.forcarDados = false; ultimoFoneBuscado = soDig(D.area.whatsapp); }
    $('fone').readOnly = temSessao();
    if (dadosMontados) { if (faltaVolta()) conferirCadastro(false); return desenharCadastro(); }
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
      st.conhecida = null; st.nova = null; st.volta = []; st.voltaDia = ''; st.pausada = false; st.forcarDados = false; st.dadosOk = false;
      clearTimeout(espera); desenharCadastro();
      if (f.length >= 10) espera = setTimeout(() => conferirCadastro(false), 700);
    });
    $('fone').addEventListener('blur', () => { if (st.conhecida === null && soDig($('fone').value).length >= 10) conferirCadastro(false); });
    if (st.conhecida === null || faltaVolta()) conferirCadastro(false);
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
    if (temSessao() && curto) { p.className = 'lumi-cad ok'; p.textContent = '✓ As sessões do seu combo ficam neste WhatsApp.'; return; }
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
    const dia = st.date;
    const pedido = api('conhecerCliente', { whatsapp: fone, data: temVolta() ? dia : '' }).then(r => r || {}).catch(() => ({}));
    buscaCad = pedido; desenharCadastro();
    const res = await pedido;
    if (buscaCad !== pedido) return;
    buscaCad = null;
    if (soDig($('fone').value) !== fone) return;   // ela mudou o número enquanto buscava
    const antes = total();
    st.conhecida = !!res.conhecida; st.pausada = !!res.pausada;
    if (res.nova === true || res.nova === false) st.nova = res.nova;
    if (dia === st.date) { st.volta = res.volta || []; st.voltaDia = dia; }
    desenharCadastro(); desenharSinal(); desenharCupom(); drawSum(); guardarRascunhoLogo();
    // A promoção de primeira vez saiu: avisa antes de ela confirmar
    if (!st.pausada && st.esc.length && total() > antes + 0.009) {
      const p = D.ofertas.find(o => o.tipo === 'primeira');
      $('ferr').textContent = 'A promoção' + (p ? ' "' + p.nome + '"' : '') + ' é só para o primeiro agendamento. O valor ficou ' + brl(total()) + '.';
    } else if (/é só para o primeiro agendamento/.test($('ferr').textContent)) $('ferr').textContent = '';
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
    const x = { em: Date.now(), step: st.step, date: st.date, t: st.t, esc: st.esc, cup: st.cup, foco: st.foco, nova: st.nova, publico: st.publico, area: temSessao() ? D.area : null,
      nome: $('nome').value, fone: $('fone').value, nasc: $('nasc').value, lgpd: $('lgpd').checked,
      conhecida: st.conhecida, pausada: !!st.pausada, forcar: st.forcarDados, dadosOk: st.dadosOk, comprovante: st.comprovante, comprovanteNome: st.comprovanteNome };
    try { localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(x)); }
    catch (e) { try { x.comprovante = ''; localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(x)); } catch (e2) { /* sem espaço */ } }
  }
  function apagarRascunho() { clearTimeout(timerRascunho); try { localStorage.removeItem(CHAVE_RASCUNHO); } catch (e) { /* tudo bem */ } }
  function lerRascunho() {
    try {
      const x = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) || 'null');
      if (x && Date.now() - x.em < 3 * 3600e3 && x.date && x.t != null && Array.isArray(x.esc)) return x;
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
    if (x.nova === true || x.nova === false) st.nova = x.nova;
    if (x.publico) st.publico = x.publico;
    if (x.cup && D.config.cupom_ligado) { st.cup = x.cup; $('cupom').value = x.cup.codigo; }
    if (x.area && !D.area) { D.area = x.area; BASE = null; }
    st.comprovante = x.comprovante || ''; st.comprovanteNome = x.comprovanteNome || '';
    st.esc = x.esc; limparEscolhas();
    const aindaLivre = dias().indexOf(x.date) >= 0 && slots(x.date).some(s => s.t === x.t && livre(x.date, s));
    if (!aindaLivre) {
      st.date = dias().indexOf(x.date) >= 0 ? x.date : primeiroDiaLivre(); st.t = null;
      st.aviso0 = '<b>Aquele horário foi ocupado.</b> Seus dados estão guardados. Escolha outro horário.';
      drawDays(); drawTimes(); show(0, true);
      return true;
    }
    st.date = x.date; st.t = x.t; st.foco = oferta(x.foco) ? x.foco : ''; st.dadosOk = !!x.dadosOk && !!st.esc.length;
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
    $('days').addEventListener('click', e => { const b = e.target.closest('.day'); if (!b || b.disabled) return; st.date = b.dataset.k; st.t = null; drawDays(); drawTimes(); drawSum(); });
    $('times').addEventListener('click', e => { const b = e.target.closest('.tm'); if (!b || b.disabled) return; st.t = +b.dataset.t; if (st.aviso0) { st.aviso0 = ''; desenharAviso0(); } drawTimes(); drawSum(); });
    $('s1').addEventListener('click', tocarNaLista);
    $('s0').addEventListener('click', e => {
      const b = e.target.closest('[data-a0]'); if (!b) return;
      if (b.dataset.a0 === 'foco') { st.foco = ''; }
      if (b.dataset.a0 === 'limpar') { st.esc = []; st.foco = ''; }
      if (b.dataset.a0 === 'janela') return abrirOfertas(0);
      st.aviso0 = ''; if (st.t != null && !slots(st.date).some(s => s.t === st.t && livre(st.date, s))) st.t = null;
      drawDays(); drawTimes(); desenharAviso0(); drawSum();
    });
    $('pv').addEventListener('click', () => $('days').scrollBy({ left: -320, behavior: 'smooth' }));
    $('nx').addEventListener('click', () => $('days').scrollBy({ left: 320, behavior: 'smooth' }));
    $('days').addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('days').scrollBy({ left: 160 }); if (e.key === 'ArrowLeft') $('days').scrollBy({ left: -160 }); });
    $('steps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const n = +b.dataset.s; if (n === 2 && st.step === 1) return sairDaLista(); show(n); });
    const mascara = e => { e.target.value = foneBonito(e.target.value); };
    $('fone').addEventListener('input', mascara);
    $('bFone').addEventListener('input', mascara);
    $('cupom').addEventListener('input', () => { if (st.cup) { st.cup = null; desenharCupom(); desenharSinal(); drawSum(); } });
    $('aplica').addEventListener('click', async () => {
      const c = $('cupom').value.trim().toUpperCase(), m = $('cupMsg'), bt = $('aplica');
      if (!c) { m.className = 'err'; m.textContent = 'Digite um cupom.'; return; }
      bt.disabled = true; m.className = 'ok-msg okm'; m.textContent = 'Conferindo...';
      try {
        const r = await api('validarCupom', { codigo: c });
        st.cup = { codigo: r.codigo, desconto_pct: r.desconto_pct, servicos: r.servicos || [], servicos_nomes: r.servicos_nomes || [], aviso: r.aviso || '' };
        desenharCupom();
      } catch (e) { st.cup = null; CUPOM_NAO = /conexão|não respondeu/.test(e.message) ? '' : c; desenharCupom(); m.className = 'err'; m.textContent = e.message; }
      bt.disabled = false; drawSum(); desenharSinal();
    });
    $('go').addEventListener('click', () => {
      if (st.enviando) return;
      if (st.step === 3 && PIX) return perguntarPix(false, true); // Pix na tela: o botão de baixo vira "Já paguei"
      if (st.step === 3) return reset();
      if (st.modo === 'gerenciar') return st.aba === 'combo' && st.sess.length ? agendarSessoes() : irParaAba('agendar');
      if (st.modo === 'remarcar') return confirmarRemarcacao();
      if (st.step === 0) return show(1);
      if (st.step === 1) return sairDaLista();
      if (st.step === 2 && st.pausada) { window.open(linkFalarComStudio(), '_blank', 'noopener'); return; }
      if (st.step === 2) return seguirDosDados();
      confirmarAgendamento();
    });
    $('again').addEventListener('click', reset);
    $('ticket').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.baixar) salvarTicket(b);
      if (b.dataset.mudar) irParaAba('cancelar');
    });
    $('fb').addEventListener('submit', entrarNaArea);
    $('bRes').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'bConf') confirmarPresenca(b);
      if (b.id === 'bCan') cancelar(b);
      if (b.id === 'bRem') iniciarRemarcacao(b);
      if (b.id === 'bLista') { st.ag = null; desenharArea(); drawSum(); }
      if (b.id === 'bSair') { D.area = null; BASE = null; st.ag = null; st.esc = st.esc.filter(x => !x.p); abrirArea(st.aba); }
      if (b.id === 'bNovo') { st.ag = null; irParaAba('agendar'); }
      if (b.id === 'bVer') abrirOfertas(0);
      if (b.dataset.ag) abrirDaLista(b.dataset.ag);
      if (b.dataset.sess) marcarSessao(b.dataset.sess);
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
  css.textContent = CSS_SINAL + CSS_V4 + '.lumi-sem-selo .lumi-selo{visibility:hidden}.lumi-estado #steps,.lumi-estado #bkPanel .scr,.lumi-estado #sum,.lumi-estado .sum,.lumi-estado #lumiAbas{display:none!important}#estado{display:none}.lumi-estado #estado{display:block}#estado .acts{max-width:360px;margin:14px auto 0}';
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
    if (ABA_LINK || CODIGO_LINK) destino.searchParams.set('aba', ABA_LINK || 'cancelar');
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
    if (!r && !SEM_COPIA) { copia = lerPagina(); if (copia) r = copia.r; }
    if (!r) {
      try { r = await apiGet('pagina'); }
      catch (e) {
        return estado('Não foi possível abrir a agenda', /não encontrado/i.test(e.message) ? 'Este link de agendamento não existe. Confira com o studio.' : e.message);
      }
    }
    if (!copia) salvarPagina(r);
    aplicarPrevia(r);
    if (params.get('atual') && history.replaceState) { const u = new URL(location.href); u.searchParams.delete('atual'); history.replaceState(null, '', u.href); }   // o endereço fica limpo para copiar
    try { localStorage.setItem('lumi_slug', SLUG); } catch (e) { /* tudo bem */ }
    if (!r.bloqueado && irParaModeloCerto(r)) return;
    if (r.bloqueado) {
      document.title = (r.estudio && r.estudio.nome_studio ? r.estudio.nome_studio + ' · ' : '') + 'Agenda indisponível';
      if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar({ estudio: r.estudio || {}, config: {}, servicos: [], galeria: [], disponibilidade: null });
      const w = r.estudio && r.estudio.whatsapp ? soDig(r.estudio.whatsapp) : '';
      return estado('Agenda indisponível no momento', 'Fale direto com o studio.', w ? (w.length <= 11 ? '55' + w : w) : '');
    }
    receberPagina(r); D.disp = r.disponibilidade;
    D.recebidoEm = copia ? copia.em : Date.now();
    document.title = 'Agendar · ' + D.estudio.nome_studio;
    nomeNoIcone(D.estudio.nome_studio);
    if (typeof TEMA.aoCarregar === 'function') TEMA.aoCarregar(r);
    // Selo "Feito com Lumi Agenda": só no plano Free
    document.body.classList.toggle('lumi-sem-selo', r.selo === false);
    // Plano Free: os agendamentos do mês pelo link acabaram (cancelar e remarcar continuam)
    if (r.limite_atingido && !CODIGO_LINK && !ABA_LINK && !PAGO_LINK && !LEMBRETE_LINK) {
      return estado('Agenda online cheia neste mês', 'As vagas para agendar pelo link acabaram por este mês. Chame o studio no WhatsApp para marcar seu horário.', whatsStudio());
    }
    const cb = $('cupBox'); if (cb) cb.style.display = D.config.cupom_ligado ? '' : 'none';
    document.body.classList.remove('lumi-estado');
    ligarEventos();
    montarSinal();
    montarAbas();
    montarOcupados();
    st.date = primeiroDiaLivre();
    drawDays(); drawTimes();
    if (!PAGO_LINK) PAGO_LINK = pagamentoGuardado();
    if (PAGO_LINK) conferirPagamento(false);
    else if (LEMBRETE_LINK) abrirLembrete();
    else if (ABA_LINK === 'combo' && D.abaCombo) irParaAba('combo');
    else if (ABA_LINK || CODIGO_LINK) irParaAba('cancelar');
    else if (!restaurarRascunho()) { preencherFoneGuardado(); show(0, true); mostrarOfertasAoAbrir(); }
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
    const nomes = nomesEscolhidos();
    let t = 'Oi! Tentei agendar pelo link e não consegui concluir.';
    if (st.date && st.t != null) t += ' Queria marcar ' + (nomes ? nomes + ' ' : '') + 'em ' + fmtDia(st.date) + ', às ' + hm(st.t) + '.';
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
