/**
 * LUMI AGENDA – ofertas.js (v4)
 * Combos, promoções e sessões no painel da dona:
 *   1. aba Marketing: criar, ligar, desligar e apagar combos e promoções;
 *   2. vender um combo e acompanhar as clientes (sessões, prazo e pagamento);
 *   3. ficha da cliente: os combos dela;
 *   4. atendimento: qual é a sessão e o aviso para a próxima cliente.
 *
 * Este arquivo carrega ANTES do painel.js e conversa com ele por window.LumiPainel.
 * As contas ficam em ../calculo.js. Você não precisa mudar nada aqui.
 */
window.LumiOfertas = (function () {
  'use strict';
  const L = () => window.LumiPainel;                 // só existe depois que o painel.js carrega
  const V = { aba: 'combos', filtro: 'andamento', busca: '', compras: null, em: 0 };
  const SESSOES_MAX = 10, DIAS = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
  const e = t => L().esc(t), num = v => L().num(v), brl = v => L().brl(v), q = s => L().$('sheetIn').querySelector(s), qq = s => [...L().$('sheetIn').querySelectorAll(s)];
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const virgula = v => String(Math.round(num(v) * 100) / 100).replace('.', ',');
  const listaE = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const combos = () => L().me().combos || [], ofertas = () => L().me().ofertas || [];
  const servicos = () => (L().me().servicos || []).filter(s => L().sim(s.ativo));
  /** Abre a janela sempre do começo (a anterior podia estar rolada até o fim). */
  const folha = html => { L().abrirSheet(html); L().$('sheetIn').scrollTop = 0; };
  const erro = x => { if (x.tipo !== 'sessao') L().toast(x.message || 'Algo deu errado. Tente de novo.', 5000); };

  function estilo() {
    if (document.getElementById('ofCss')) return;
    const s = document.createElement('style'); s.id = 'ofCss';
    s.textContent = '#mkOfertas{margin-bottom:28px}.of-abas{display:flex;gap:8px;overflow-x:auto;margin:0 0 12px;padding-bottom:2px;scrollbar-width:none}.of-abas::-webkit-scrollbar{display:none}.of-abas .opt{flex:none;min-height:44px;border-radius:999px;font-size:15px;padding:8px 14px}'
      + '.of-lista{display:grid;gap:8px;margin-bottom:10px}.of-it{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border:1px solid var(--line);border-radius:16px;background:var(--card);box-shadow:var(--sh);overflow:hidden}.of-it.off .of-m{opacity:.6}'
      + '.of-m{border:0;background:none;text-align:left;color:var(--ink);padding:14px 4px 14px 16px;min-width:0;width:100%}.of-m b{display:block;font-weight:600;overflow-wrap:anywhere}.of-m span{display:block;color:var(--mute);font-size:14px;line-height:1.45}.of-m .p{color:var(--ink);font-weight:600}.of-m s{font-weight:400;color:var(--mute);margin-right:4px}.of-m .tag{display:inline-block;margin-top:4px;font-size:11.5px;line-height:1.6}'
      + '.of-it .sw{border:0;padding:14px 16px 14px 8px;position:relative;min-height:56px}.of-pe{grid-column:1/-1;display:flex;border-top:1px solid var(--line)}.of-pe button{flex:1;min-height:46px;border:0;border-left:1px solid var(--line);background:none;font-weight:600;font-size:14.5px;color:var(--ink)}.of-pe button:first-child{border-left:0}'
      + '.of-svs{border:1px solid var(--line);border-radius:16px;overflow:hidden;max-height:340px;overflow-y:auto}.of-sv{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line);padding:0 12px 0 0;min-height:60px}.of-sv:first-child{border-top:0}.of-sv.on{background:var(--soft)}'
      + '.sheet .of-sv label{flex:1;min-width:0;display:grid;grid-template-columns:24px minmax(0,1fr);gap:12px;align-items:center;padding:10px 0 10px 14px;cursor:pointer;font-size:15px}.of-sv input{width:22px;height:22px;margin:0;accent-color:var(--brand)}.of-sv b{display:block;font-weight:600;overflow-wrap:anywhere}.of-sv small{display:block;color:var(--mute);font-weight:400;font-size:13px}'
      + '.of-q{flex:none;display:grid;grid-template-columns:40px 34px 40px;align-items:center;text-align:center}.of-q[hidden]{display:none}.of-q button{width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--card);font-size:20px;line-height:1;color:var(--ink)}.of-q button:disabled{opacity:.35}.of-q b{font:700 18px/1.1 Outfit,sans-serif}.of-q small{font-size:10.5px}'
      + '.of-gr>b{display:block;font-size:14px;font-weight:500;margin-bottom:6px}.of-gr>small{display:block;color:var(--mute);font-size:13.5px;margin:-4px 0 8px}.of-gr .chips .opt{font-size:14.5px;font-weight:500}.of-dt{display:grid;grid-template-columns:1fr 1fr;gap:10px}.of-dt .inp{padding:0 10px;min-width:0}'
      + '.of-prev{border-radius:16px;background:var(--soft);border:1px solid var(--line);padding:14px 16px;font-size:15px}.of-prev b{font-weight:600}.of-prev p{margin:2px 0 0;color:var(--mute);font-size:14px}.of-prev .v{color:var(--green);font-weight:600}.of-prev .r{color:var(--red)}.of-mais summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;font-size:15px}.of-mais>.f{padding-top:6px}'
      + '.of-tipos{display:grid;gap:8px;margin-top:14px}.of-tipos button{display:block;width:100%;text-align:left;border:1px solid var(--line);border-radius:16px;background:var(--card);padding:13px 16px;color:var(--ink)}.of-tipos b{display:block;font-weight:600}.of-tipos span{display:block;color:var(--mute);font-size:14px;line-height:1.45}'
      + '.of-ses{border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin-top:10px}.of-ses .l{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.of-ses .l b{font-weight:600}.of-ses .l span{color:var(--mute);font-size:14px;white-space:nowrap}.of-pts{display:flex;gap:5px;margin:10px 0 4px}.of-pts i{flex:1;height:8px;border-radius:9px;background:var(--off)}.of-pts i.f{background:var(--green)}.of-pts i.m{background:var(--gold)}'
      + '.of-at{display:grid;gap:10px}.of-at>div{display:flex;justify-content:space-between;gap:12px;align-items:center;font-size:15px}.of-at b{display:block;font-weight:600}.of-at small{display:block;color:var(--mute);font-size:13.5px}.of-at button{flex:none;min-height:44px;border-radius:12px;border:1px solid var(--line);background:var(--card);font-weight:600;font-size:14px;padding:0 12px;color:var(--ink)}'
      + '.of-dez{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.of-dez .opt{min-height:52px;padding:4px}.of-px{border-radius:16px;background:var(--ybg);border:1px solid color-mix(in srgb,var(--gold) 30%,transparent);padding:14px 16px;font-size:15px;text-align:left;margin-top:12px}.of-px b{font-weight:600}.of-px p{margin:2px 0 10px;color:var(--mute);font-size:14px}';
    document.head.appendChild(s);
  }

  // ===============================================================
  // 1. Aba Marketing: combos, promoções e clientes com combo
  // ===============================================================
  let caixa = null;
  const naTela = () => !!(caixa && caixa.isConnected);
  const redesenhar = () => { if (naTela()) desenhar(caixa); };

  function desenhar(el) {
    if (!el) return;
    estilo(); caixa = el;
    const topo = '<div class="sec" style="margin-top:4px"><h3>Combos e promoções</h3></div>';
    if (!L().pode('combos') && !L().pode('ofertas')) {
      // Mudou de plano com combos já vendidos: ela continua cuidando das sessões que as clientes pagaram
      const tem = L().me().tem_compras;
      el.innerHTML = topo + L().htmlTrava('combos', true) + (tem ? '<div class="sec"><h3>Clientes com combo</h3></div><div id="ofCorpo"></div>' : '');
      if (tem) { V.aba = 'clientes'; corpoClientes(); }
      return;
    }
    const abas = [['combos', 'Combos'], ['ofertas', 'Promoções'], ['clientes', 'Clientes com combo']];
    el.innerHTML = topo + '<div class="of-abas" role="group" aria-label="Combos e promoções">' + abas.map(a => '<button type="button" class="opt' + (a[0] === V.aba ? ' on' : '') + '" data-ofa="' + a[0] + '" aria-pressed="' + (a[0] === V.aba) + '">' + a[1] + '</button>').join('') + '</div><div id="ofCorpo"></div>';
    el.querySelectorAll('[data-ofa]').forEach(b => b.onclick = () => { V.aba = b.dataset.ofa; const x = el.querySelector('.of-abas').scrollLeft; desenhar(el); el.querySelector('.of-abas').scrollLeft = x; });
    if (V.aba === 'clientes') return corpoClientes();
    if (V.aba === 'ofertas') return corpoOfertas();
    corpoCombos();
  }
  const corpo = () => caixa.querySelector('#ofCorpo');

  /** Nome do serviço com o público (feminino ou masculino) quando a dona atende os dois. */
  const nomeDe = i => { const s = (L().me().servicos || []).find(x => x.id_servico === i.id_servico); return s ? L().nomeSv(s) : i.nome; };
  /** O nome como foi vendido ou marcado, com o público quando a dona atende os dois. */
  const nomeItem = i => { const s = (L().me().servicos || []).find(x => x.id_servico === i.id_servico); return s && s.nome === i.nome ? L().nomeSv(s) : i.nome; };
  const itensTxt = c => (c.itens || []).map(i => nomeDe(i) + (num(i.sessoes) > 1 ? ' (' + num(i.sessoes) + ' sessões)' : '')).join(' + ');
  const variasSessoes = c => (c.itens || []).some(i => num(i.sessoes) > 1);
  const diasTxt = d => !d || !d.length ? '' : listaE(DIAS.filter(x => d.indexOf(x[0]) >= 0).map(x => x[1].toLowerCase()));
  function situacao(o, de, ate) {
    const h = L().hoje();
    if (ate && ate < h) return '<span class="tag r">Acabou em ' + L().fmtDM(ate) + '</span>';
    if (!L().sim(o.ativo)) return '<span class="tag">Desligado</span>';
    if (de && de > h) return '<span class="tag">Começa em ' + L().fmtDM(de) + '</span>';
    return '';
  }
  function cartao(tipo, o, id, linhas, pe) {
    const lig = L().sim(o.ativo);
    return '<div class="of-it' + (lig ? '' : ' off') + '"><button type="button" class="of-m" data-ed="' + e(id) + '"><b>' + e(o.nome) + '</b>' + linhas + '</button>' +
      '<label class="sw"><input type="checkbox" role="switch" data-lg="' + e(id) + '"' + (lig ? ' checked' : '') + ' aria-label="Mostrar ' + e(o.nome) + ' no site"><i></i></label>' +
      (pe ? '<div class="of-pe">' + pe + '</div>' : '') + '</div>';
  }
  function ligarChaves(tipo) {
    corpo().querySelectorAll('[data-lg]').forEach(c => c.onchange = async () => {
      const lig = c.checked;
      L().carregando(true, lig ? 'Ligando...' : 'Desligando...');
      try {
        const r = await L().api('ligarOferta', { tipo: tipo, id: c.dataset.lg, ativo: lig });
        guardar(r); L().carregando(false);
        L().toast(lig ? 'Ligado: já aparece no seu site ✓' : 'Desligado: não aparece mais no seu site.');
      } catch (x) { L().carregando(false); erro(x); }
      redesenhar();
    });
  }
  /** As listas novas que a API devolveu vão para o painel (ME) e para a memória do aparelho. */
  function guardar(r) {
    const me = L().me();
    if (r.combos) me.combos = r.combos;
    if (r.ofertas) me.ofertas = r.ofertas;
  }

  // ---------- 1.1 Combos ----------
  function corpoCombos() {
    const l = combos();
    corpo().innerHTML = (l.length ? '<div class="of-lista">' + l.map(c => cartao('combo', c, c.id_combo,
      '<span>' + e(itensTxt(c)) + '</span><span class="p">' + (num(c.preco_cheio) > num(c.preco) ? '<s>' + brl(c.preco_cheio) + '</s>' : '') + brl(c.preco) + '</span>' +
      '<span>' + e([variasSessoes(c) ? (num(c.validade_meses) ? 'usar em até ' + plural(num(c.validade_meses), 'mês', 'meses') : 'sem prazo para usar') : 'tudo no mesmo horário', diasTxt(c.dias_semana) ? 'só ' + diasTxt(c.dias_semana) : '', c.vender_ate ? 'à venda até ' + L().fmtDM(c.vender_ate) : ''].filter(Boolean).join(' · ')) + '</span>' + situacao(c, c.vender_de, c.vender_ate),
      (variasSessoes(c) ? '<button type="button" data-vd="' + e(c.id_combo) + '">Vender</button>' : '') + '<button type="button" data-ar="' + e(c.id_combo) + '">Arte para postar</button>')).join('') + '</div>'
      : '<div class="empty" style="margin-bottom:10px">Junte serviços por um preço só (ex.: limpeza + drenagem) ou venda várias sessões de uma vez (ex.: 10 sessões de laser). O combo aparece no seu site.</div>') +
      '<button type="button" class="btn" id="ofNovo" style="width:100%">+ Criar combo</button>';
    ligarChaves('combo');
    corpo().querySelector('#ofNovo').onclick = () => editarCombo();
    corpo().querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editarCombo(l.find(c => c.id_combo === b.dataset.ed)));
    corpo().querySelectorAll('[data-vd]').forEach(b => b.onclick = () => vender({ id_combo: b.dataset.vd }));
    corpo().querySelectorAll('[data-ar]').forEach(b => b.onclick = () => LumiMidias.oferta('combo', l.find(c => c.id_combo === b.dataset.ar)));
  }

  const linhaServico = (s, on, quantas) => '<div class="of-sv' + (on ? ' on' : '') + '" data-sv="' + e(s.id_servico) + '"><label><input type="checkbox"' + (on ? ' checked' : '') + '><span><b>' + e(L().nomeSv(s)) + '</b><small>' + brl(s.preco) + ' · ' + L().dur(num(s.duracao_min)) + '</small></span></label>' +
    (quantas == null ? '' : '<div class="of-q"' + (on ? '' : ' hidden') + '><button type="button" data-q="-1" aria-label="Menos uma sessão de ' + e(s.nome) + '">−</button><b aria-live="polite">' + quantas + '</b><button type="button" data-q="1" aria-label="Mais uma sessão de ' + e(s.nome) + '">+</button></div>') + '</div>';
  const chips = (nome, l, on) => '<div class="chips" data-ch="' + nome + '">' + l.map(x => '<button type="button" class="opt' + (on(x[0]) ? ' on' : '') + '" data-v="' + e(x[0]) + '" aria-pressed="' + !!on(x[0]) + '">' + e(x[1]) + '</button>').join('') + '</div>';
  /** Liga os botões de uma fileira. varios = pode marcar mais de um. */
  function ligarChips(nome, fn, varios) {
    const l = qq('[data-ch="' + nome + '"] .opt');
    l.forEach(b => b.onclick = () => {
      if (varios) b.classList.toggle('on'); else l.forEach(x => x.classList.toggle('on', x === b));
      l.forEach(x => x.setAttribute('aria-pressed', x.classList.contains('on')));
      fn(varios ? l.filter(x => x.classList.contains('on')).map(x => x.dataset.v) : b.dataset.v);
    });
    return { limpar: () => l.forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', false); }) };
  }
  const chipsDias = d => '<div class="of-gr"><b>Dias da semana</b><small>Sem marcar nenhum, vale todos os dias.</small>' + chips('dias', DIAS, x => (d || []).indexOf(x) >= 0) + '</div>';

  function editarCombo(c) {
    if (!L().pode('combos')) return L().mostrarTrava('combos');
    const sv = servicos();
    if (!sv.length) { L().toast('Cadastre os seus serviços primeiro, em Ajustes > Serviços e preços.', 5000); return; }
    const novo = !c, E = { sess: {}, pct: 0, meses: c ? num(c.validade_meses) : 6, dias: c ? (c.dias_semana || []).slice() : [] };
    (c ? c.itens : []).forEach(i => { if (sv.some(s => s.id_servico === i.id_servico)) E.sess[i.id_servico] = num(i.sessoes); });
    const sumiu = c ? c.itens.filter(i => !E.sess[i.id_servico]) : [];
    const meses = [[0, 'Sem prazo']].concat([1, 2, 3, 6, 9, 12].map(n => [n, plural(n, 'mês', 'meses')]));
    if (!meses.some(m => m[0] === E.meses)) meses.push([E.meses, plural(E.meses, 'mês', 'meses')]);
    folha('<h3>' + (novo ? 'Novo combo' : 'Editar combo') + '</h3><p class="hint">Junte serviços, ou várias sessões do mesmo serviço, por um preço só.</p><div class="f">' +
      (sumiu.length ? '<p class="obs" style="margin:0">' + e(listaE(sumiu.map(i => i.nome))) + ' saiu deste combo porque foi apagado ou está pausado. Confira e salve.</p>' : '') +
      '<label>Nome do combo<input class="inp" id="cbNome" maxlength="60" placeholder="Ex.: Dia de princesa" value="' + e(c ? c.nome : '') + '"></label>' +
      '<div class="of-gr"><b>O que vem no combo</b><small>Marque os serviços e escolha quantas sessões de cada um.</small><div class="of-svs" id="cbSv">' + sv.map(s => linhaServico(s, !!E.sess[s.id_servico], E.sess[s.id_servico] || 1)).join('') + '</div></div>' +
      '<label>Preço do combo (R$)<input class="inp" id="cbPreco" type="text" inputmode="decimal" placeholder="Ex.: 199,90" value="' + (c ? e(virgula(c.preco)) : '') + '"></label>' +
      '<div class="of-gr"><small style="margin-top:-4px">Ou deixe o Lumi calcular o desconto:</small>' + chips('pct', [10, 15, 20, 25, 30].map(n => [n, n + '% off']), () => false) + '</div>' +
      '<div class="of-prev" id="cbConta" role="status"></div>' +
      '<div class="of-gr" id="cbPrazo"><b>Prazo para usar as sessões</b><small>Conta a partir do pagamento. Se vencer com sessão sobrando, você aumenta o prazo quando quiser.</small>' + chips('meses', meses, x => x === E.meses) + '</div>' +
      '<label>À venda até (vazio = até você desligar)<input class="inp" id="cbAte" type="date" value="' + e(c ? c.vender_ate : '') + '"></label>' +
      '<details class="of-mais"' + (c && (c.dias_semana.length || c.vender_de || c.descricao) ? ' open' : '') + '><summary>Mais opções</summary><div class="f">' + chipsDias(E.dias) +
      '<label>Começar a vender em<input class="inp" id="cbDe" type="date" value="' + e(c ? c.vender_de : '') + '"></label>' +
      '<label>Descrição (aparece no site)<textarea class="inp" id="cbDesc" maxlength="240" placeholder="Ex.: ideal para quem vai casar">' + e(c ? c.descricao : '') + '</textarea></label></div></details>' +
      '<p class="err" id="cbErro"></p></div><div class="acts"><button class="go" data-ok>Salvar combo</button>' + (novo ? '' : '<button class="btn red" data-apagar>Apagar combo</button>') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const cheio = () => Object.keys(E.sess).reduce((t, k) => t + num((sv.find(s => s.id_servico === k) || {}).preco) * E.sess[k], 0);
    const total = () => Object.values(E.sess).reduce((a, b) => a + b, 0);
    const pintar = () => {
      const n = Object.keys(E.sess).length, ch = cheio(), box = q('#cbConta'), varias = Object.values(E.sess).some(x => x > 1);
      if (E.pct && ch) q('#cbPreco').value = virgula(ch * (1 - E.pct / 100));
      const p = num(q('#cbPreco').value), eco = ch - p;
      q('#cbPrazo').hidden = !varias;
      box.hidden = !n;
      if (!n) return;
      box.innerHTML = '<b>' + (total() > n || n === 1 ? plural(total(), 'sessão', 'sessões') + ' de ' + plural(n, 'serviço', 'serviços') : plural(n, 'serviço', 'serviços')) + '</b><p>Separado, custaria ' + brl(ch) + '.</p>' +
        (p > 0 ? eco > .009 ? '<p class="v">A cliente economiza ' + brl(eco) + ' (' + Math.round(eco / ch * 100) + '%).</p>' : '<p class="r">Por esse preço, a cliente não economiza nada.</p>' : '') +
        (total() > 1 ? '<p>' + (varias ? 'A cliente marca uma sessão de cada vez, até acabar.' : 'Tudo no mesmo horário: ' + L().dur(Object.keys(E.sess).reduce((t, k) => t + num((sv.find(s => s.id_servico === k) || {}).duracao_min), 0)) + '.') + '</p>' : '');
    };
    qq('[data-sv]').forEach(l => {
      const id = l.dataset.sv, qt = l.querySelector('.of-q'), n = qt.querySelector('b');
      const mudar = v => { E.sess[id] = Math.min(SESSOES_MAX, Math.max(1, v)); n.textContent = E.sess[id]; qt.firstChild.disabled = E.sess[id] <= 1; qt.lastChild.disabled = E.sess[id] >= SESSOES_MAX; pintar(); };
      l.querySelector('input').onchange = ev => { l.classList.toggle('on', ev.target.checked); qt.hidden = !ev.target.checked; if (ev.target.checked) mudar(num(n.textContent) || 1); else { delete E.sess[id]; pintar(); } };
      qt.querySelectorAll('[data-q]').forEach(b => b.onclick = () => mudar(E.sess[id] + num(b.dataset.q)));
      qt.firstChild.disabled = (E.sess[id] || 1) <= 1; qt.lastChild.disabled = (E.sess[id] || 1) >= SESSOES_MAX;
    });
    const cp = ligarChips('pct', v => { E.pct = num(v); pintar(); });
    q('#cbPreco').oninput = () => { E.pct = 0; cp.limpar(); pintar(); };
    ligarChips('meses', v => { E.meses = num(v); });
    ligarChips('dias', v => { E.dias = v.map(num); }, true);
    pintar();
    const falta = t => { q('#cbErro').textContent = t; };
    q('[data-ok]').onclick = async () => {
      const nome = q('#cbNome').value.trim(), itens = sv.filter(s => E.sess[s.id_servico]).map(s => ({ id_servico: s.id_servico, sessoes: E.sess[s.id_servico] }));
      if (!nome) return falta('Escreva o nome do combo.');
      if (total() < 2) return falta(itens.length ? 'Marque mais um serviço ou aumente as sessões: um combo tem pelo menos 2.' : 'Marque os serviços que vêm no combo.');
      if (!(num(q('#cbPreco').value) > 0)) return falta('Digite o preço do combo.');
      if (q('#cbAte').value && q('#cbDe').value && q('#cbAte').value < q('#cbDe').value) return falta('A data final precisa ser depois da data de início.');
      if (q('#cbAte').value && q('#cbAte').value < L().hoje() && (novo || q('#cbAte').value !== c.vender_ate)) return falta('"À venda até" já passou. Escolha uma data a partir de hoje.');
      falta(''); L().carregando(true, 'Salvando...');
      try {
        const r = await L().api('salvarCombo', { combo: { id_combo: c ? c.id_combo : '', nome: nome, descricao: q('#cbDesc').value, itens: itens, preco: num(q('#cbPreco').value),
          validade_meses: itens.some(i => i.sessoes > 1) ? E.meses : 0, vender_de: q('#cbDe').value, vender_ate: q('#cbAte').value, dias_semana: E.dias, ativo: c ? L().sim(c.ativo) : true } });
        guardar(r); L().carregando(false); L().fecharSheet(); V.aba = 'combos'; redesenhar();
        L().toast(novo ? 'Combo criado ✓ Já aparece no seu site.' : 'Combo salvo ✓');
        LumiMidias.oferta('combo', r.combo);
      } catch (x) { L().carregando(false); if (x.tipo !== 'sessao') falta(x.message); }
    };
    if (!novo) q('[data-apagar]').onclick = () => apagar('combo', c, 'Quem já comprou continua com as sessões. Ele só deixa de aparecer no seu site.');
  }

  function apagar(tipo, o, texto) {
    const combo = tipo === 'combo', id = combo ? o.id_combo : o.id_oferta;
    folha('<h3>Apagar ' + (combo ? 'o combo' : 'a promoção') + ' "' + e(o.nome) + '"?</h3><p class="hint">' + e(texto) + ' Se for só por um tempo, é melhor desligar.</p><div class="acts"><button class="btn red" data-sim>Sim, apagar</button><button class="btn" data-nao>Não, voltar</button></div>');
    q('[data-nao]').onclick = () => combo ? editarCombo(o) : editarOferta(o);
    q('[data-sim]').onclick = async () => {
      L().carregando(true, 'Apagando...');
      try {
        const r = await L().api(combo ? 'excluirCombo' : 'excluirOferta', combo ? { id_combo: id } : { id_oferta: id });
        guardar(r); LumiMidias.remover(tipo, id); L().carregando(false); L().fecharSheet(); redesenhar(); L().toast(combo ? 'Combo apagado.' : 'Promoção apagada.');
      } catch (x) { L().carregando(false); erro(x); }
    };
  }

  // ---------- 1.2 Promoções ----------
  const TIPOS = {
    primeira: ['Primeira vez', 'Desconto para quem nunca agendou com você.', 'Boas-vindas'],
    semana: ['Dias da semana', 'Encha os dias mais parados, como segunda e terça.', 'Semana especial'],
    data: ['Data especial', 'Dia das Mães, Black Friday, aniversário do studio.', ''],
    fixa: ['Promoção fixa', 'Vale todos os dias, até a data que você escolher ou até você desligar.', 'Promoção do mês'],
    horario: ['Faixa de horário', 'Preço melhor de manhã ou no fim do dia, por exemplo.', 'Horário especial'],
    ultima_hora: ['Última hora', 'Desconto só para os horários vagos das próximas horas.', 'Encaixe de última hora'],
    leve_mais: ['Leve mais, pague menos', 'Quem escolhe 2 serviços ou mais no mesmo horário ganha desconto.', 'Combine e economize'],
    retorno: ['Volta rápida', 'Para a cliente que volta dentro do prazo. Bom para manutenção.', 'Volte logo']
  };
  const vantagem = o => o.beneficio === 'preco' ? 'por ' + brl(o.preco) : num(o.desconto_pct) + '% de desconto';
  const valePara = o => {
    if (!(o.servicos || []).length) return 'Todos os serviços';
    const l = (L().me().servicos || []).filter(s => o.servicos.indexOf(s.id_servico) >= 0).map(s => L().nomeSv(s));
    return !l.length ? 'Serviço apagado' : listaE(l.length > 3 ? l.slice(0, 2).concat(['mais ' + (l.length - 2)]) : l);
  };

  function corpoOfertas() {
    const l = ofertas();
    corpo().innerHTML = (l.length ? '<div class="of-lista">' + l.map(o => cartao('oferta', o, o.id_oferta,
      '<span class="p">' + e(vantagem(o).replace(/^p/, 'P')) + '</span><span>' + e(valePara(o)) + '</span><span>' + e(o.quando) + '</span>' + situacao(o, o.inicio, o.fim),
      '<button type="button" data-ar="' + e(o.id_oferta) + '">Arte para postar</button>')).join('') + '</div><p class="hint" style="font-size:14px;margin:0 0 10px">O desconto entra sozinho no site. Se duas promoções servirem para o mesmo serviço, vale a que deixa mais barato.</p>'
      : '<div class="empty" style="margin-bottom:10px">Primeira visita, dias parados, datas especiais, horário vago de última hora... Você escolhe a vantagem e o desconto entra sozinho no site.</div>') +
      '<button type="button" class="btn" id="ofNovo" style="width:100%">+ Criar promoção</button>';
    ligarChaves('oferta');
    corpo().querySelector('#ofNovo').onclick = escolherTipo;
    corpo().querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editarOferta(l.find(o => o.id_oferta === b.dataset.ed)));
    corpo().querySelectorAll('[data-ar]').forEach(b => b.onclick = () => LumiMidias.oferta('oferta', l.find(o => o.id_oferta === b.dataset.ar)));
  }

  function escolherTipo() {
    if (!L().pode('ofertas')) return L().mostrarTrava('ofertas');
    if (!servicos().length) { L().toast('Cadastre os seus serviços primeiro, em Ajustes > Serviços e preços.', 5000); return; }
    folha('<h3>Nova promoção</h3><p class="hint">Qual é a ideia?</p><div class="of-tipos">' + Object.keys(TIPOS).map(k => '<button type="button" data-t="' + k + '"><b>' + TIPOS[k][0] + '</b><span>' + TIPOS[k][1] + '</span></button>').join('') +
      '<button type="button" data-t="pacote"><b>Pacote com várias idas</b><span>Um preço só por várias sessões. Ex.: Dia dos Namorados, 3 idas de virilha por R$ 100. É criado como combo.</span></button></div>' +
      '<div class="acts"><button class="lnk" data-fechar>Fechar</button></div>');
    qq('[data-t]').forEach(b => b.onclick = () => b.dataset.t === 'pacote' ? editarCombo() : editarOferta(null, b.dataset.t));
  }

  function editarOferta(o, tipoNovo) {
    if (!L().pode('ofertas')) return L().mostrarTrava('ofertas');
    const sv = servicos(), novo = !o, tipo = o ? o.tipo : tipoNovo, T = TIPOS[tipo];
    o = o || { nome: T[2], descricao: '', beneficio: 'pct', desconto_pct: 10, preco: '', servicos: [], dias_semana: [], inicio: '', fim: '', hora_de: '', hora_ate: '', min_servicos: 2, horas_antes: 4, retorno_dias: 30, ativo: true };
    const E = { ben: o.beneficio, pct: num(o.desconto_pct) || 10, sv: (o.servicos || []).filter(id => sv.some(s => s.id_servico === id)), dias: (o.dias_semana || []).slice(), min: num(o.min_servicos) || 2, horas: num(o.horas_antes) || 4, ret: num(o.retorno_dias) || 30 };
    E.todos = !(o.servicos || []).length;
    const comHora = tipo === 'horario', horas = '<div class="of-dt"><label>Das<input class="inp" id="ofDe" type="time" step="900" value="' + e(o.hora_de) + '"></label><label>Até as<input class="inp" id="ofAte" type="time" step="900" value="' + e(o.hora_ate) + '"></label></div>';
    const mais = [tipo === 'semana' ? '' : chipsDias(E.dias), comHora ? '' : '<div class="of-gr"><b>Faixa de horário</b><small>Vazio = qualquer horário.</small>' + horas + '</div>',
      '<label>Descrição (aparece no site)<textarea class="inp" id="ofDesc" maxlength="240" placeholder="Ex.: não vale para manutenção">' + e(o.descricao) + '</textarea></label>'].join('');
    const PCTS = [5, 10, 15, 20, 30, 50];
    folha('<h3>' + e(novo ? T[0] : 'Editar promoção') + '</h3><p class="hint">' + e(novo ? T[1] : T[0] + '. ' + T[1]) + '</p><div class="f">' +
      (tipo === 'primeira' ? '<div class="of-px" style="margin:0"><b>Atenção com as clientes antigas</b><p>O Lumi só reconhece quem já está em Clientes. Uma cliente antiga que ainda não está lá conta como nova e ganha este desconto. Importe as suas clientes antes de ligar.</p><button type="button" class="btn" data-imp style="width:100%">Importar minhas clientes</button></div>' : '') +
      (tipo === 'ultima_hora' ? '<div class="of-gr"><b>Vale para horários que começam nas próximas</b>' + chips('horas', [2, 4, 6, 12, 24].map(n => [n, plural(n, 'hora', 'horas')]), x => x === E.horas) + '</div>' : '') +
      (tipo === 'leve_mais' ? '<div class="of-gr"><b>A partir de quantos serviços?</b><small>Combos não entram na conta.</small>' + chips('min', [2, 3, 4].map(n => [n, n + ' serviços']), x => x === E.min) + '</div>' : '') +
      (tipo === 'retorno' ? '<div class="of-gr"><b>Ela precisa voltar em até</b><small>Conta do último atendimento finalizado.</small>' + chips('ret', [15, 21, 30, 45, 60].map(n => [n, n + ' dias']), x => x === E.ret) + '</div>' : '') +
      (tipo === 'semana' ? '<div class="of-gr"><b>Em quais dias?</b>' + chips('dias', DIAS, x => E.dias.indexOf(x) >= 0) + '</div>' : '') +
      (comHora ? '<div class="of-gr"><b>Em qual horário?</b>' + horas + '</div>' : '') +
      '<label>Nome da promoção<input class="inp" id="ofNome" maxlength="60" placeholder="Ex.: Dia das Mães" value="' + e(o.nome) + '"></label>' +
      '<div class="of-gr"><b>Qual é a vantagem?</b>' + chips('ben', [['pct', 'Desconto em %'], ['preco', 'Preço especial']], x => x === E.ben) + '</div>' +
      '<div class="of-gr" id="ofPctB">' + chips('pct', PCTS.map(n => [n, n + '%']), x => x === E.pct) + '<label style="margin-top:10px">Outro desconto (%)<input class="inp" id="ofPct" type="text" inputmode="decimal" placeholder="Ex.: 12" value="' + (PCTS.indexOf(E.pct) < 0 ? e(virgula(E.pct)) : '') + '"></label></div>' +
      '<label id="ofPrecoB">Preço da promoção (R$)<input class="inp" id="ofPreco" type="text" inputmode="decimal" placeholder="Ex.: 50,00" value="' + (num(o.preco) ? e(virgula(o.preco)) : '') + '"></label>' +
      '<div class="of-gr"><b>Para quais serviços?</b>' + chips('todos', [['1', 'Todos'], ['0', 'Escolher']], x => (x === '1') === E.todos) + '<div class="of-svs" id="ofSv" style="margin-top:10px">' + sv.map(s => linhaServico(s, E.sv.indexOf(s.id_servico) >= 0)).join('') + '</div></div>' +
      '<div class="of-gr"><b>' + (tipo === 'data' ? 'Em qual data?' : 'Validade') + '</b><small>' + (tipo === 'data' ? 'O dia do atendimento. Para um dia só, repita a mesma data.' : 'O dia do atendimento. Vazio = até você desligar.') + '</small><div class="of-dt"><label>' + (tipo === 'data' ? 'Primeiro dia' : 'Começa em') + '<input class="inp" id="ofIni" type="date" value="' + e(o.inicio) + '"></label><label>' + (tipo === 'data' ? 'Último dia' : 'Vai até') + '<input class="inp" id="ofFim" type="date" value="' + e(o.fim) + '"></label></div></div>' +
      '<details class="of-mais"' + (o.descricao || tipo !== 'semana' && E.dias.length || !comHora && (o.hora_de || o.hora_ate) ? ' open' : '') + '><summary>Mais opções</summary><div class="f">' + mais + '</div></details>' +
      '<div class="of-prev" id="ofPrev" role="status"></div><p class="err" id="ofErro"></p></div>' +
      '<div class="acts"><button class="go" data-ok>Salvar promoção</button>' + (novo ? '<button class="btn" data-troca>Escolher outra ideia</button>' : '<button class="btn red" data-apagar>Apagar promoção</button>') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const pintar = () => {
      const pc = E.ben === 'preco';
      if (pc && E.todos) { E.todos = false; qq('[data-ch=todos] .opt').forEach(b => b.classList.toggle('on', b.dataset.v === '0')); }
      q('[data-ch=todos]').hidden = pc;
      q('#ofPctB').hidden = pc; q('#ofPrecoB').hidden = !pc; q('#ofSv').hidden = E.todos;
      const s = E.todos ? sv[0] : sv.find(x => E.sv.indexOf(x.id_servico) >= 0), v = pc ? num(q('#ofPreco').value) : s ? Math.round(num(s.preco) * (100 - E.pct)) / 100 : 0, box = q('#ofPrev');
      box.hidden = !s || pc && !v;
      if (!box.hidden) box.innerHTML = v < num(s.preco) ? '<b>No site: ' + e(s.nome) + '</b><p><s>' + brl(s.preco) + '</s> <span class="v">' + brl(v) + '</span></p>' : '<p class="r">' + e(s.nome) + ' já custa ' + brl(s.preco) + '. O preço da promoção precisa ser menor.</p>';
    };
    ligarChips('ben', v => { E.ben = v; pintar(); });
    const cp = ligarChips('pct', v => { E.pct = num(v); q('#ofPct').value = ''; pintar(); });
    q('#ofPct').oninput = () => { const v = num(q('#ofPct').value); if (v > 0) { E.pct = v; cp.limpar(); pintar(); } };
    q('#ofPreco').oninput = pintar;
    ligarChips('todos', v => { E.todos = v === '1'; pintar(); });
    ligarChips('dias', v => { E.dias = v.map(num); }, true);
    ligarChips('horas', v => { E.horas = num(v); }); ligarChips('min', v => { E.min = num(v); }); ligarChips('ret', v => { E.ret = num(v); });
    qq('#ofSv [data-sv]').forEach(l => l.querySelector('input').onchange = ev => {
      l.classList.toggle('on', ev.target.checked);
      E.sv = E.sv.filter(x => x !== l.dataset.sv); if (ev.target.checked) E.sv.push(l.dataset.sv);
      pintar();
    });
    if (tipo === 'data') q('#ofIni').onchange = () => { if (!q('#ofFim').value || q('#ofFim').value < q('#ofIni').value) q('#ofFim').value = q('#ofIni').value; };
    pintar();
    const falta = t => { q('#ofErro').textContent = t; };
    q('[data-ok]').onclick = async () => {
      const ini = q('#ofIni').value, fim = q('#ofFim').value, pc = E.ben === 'preco';
      if (!q('#ofNome').value.trim()) return falta('Escreva o nome da promoção.');
      if (tipo === 'semana' && !E.dias.length) return falta('Marque em quais dias da semana vale.');
      if (tipo === 'semana' && E.dias.length === 7) return falta('Todos os dias marcados: para isso, use a "Promoção fixa".');
      if (tipo === 'data' && !(ini && fim)) return falta('Escolha a data da promoção.');
      if (tipo === 'horario' && !q('#ofDe').value && !q('#ofAte').value) return falta('Escolha a faixa de horário.');
      if (!pc && !(E.pct > 0 && E.pct <= 100)) return falta('O desconto precisa ser de 1% a 100%.');
      if (pc && !(num(q('#ofPreco').value) > 0)) return falta('Digite o preço da promoção.');
      if (!E.todos && !E.sv.length) return falta('Marque pelo menos um serviço.');
      if (ini && fim && fim < ini) return falta('A data final precisa ser depois da data de início.');
      if (fim && fim < L().hoje() && (novo || fim !== o.fim)) return falta('A data final já passou. Escolha uma data a partir de hoje.');
      falta(''); L().carregando(true, 'Salvando...');
      try {
        const r = await L().api('salvarOferta', { oferta: { id_oferta: novo ? '' : o.id_oferta, tipo: tipo, nome: q('#ofNome').value.trim(), descricao: q('#ofDesc').value, beneficio: E.ben, desconto_pct: E.pct, preco: num(q('#ofPreco').value),
          servicos: E.todos ? [] : sv.filter(s => E.sv.indexOf(s.id_servico) >= 0).map(s => s.id_servico), dias_semana: E.dias, inicio: ini, fim: fim, hora_de: q('#ofDe').value, hora_ate: q('#ofAte').value,
          min_servicos: E.min, horas_antes: E.horas, retorno_dias: E.ret, ativo: L().sim(o.ativo) } });
        guardar(r); L().carregando(false); L().fecharSheet(); V.aba = 'ofertas'; redesenhar();
        L().toast(novo ? 'Promoção criada ✓ Já aparece no seu site.' : 'Promoção salva ✓');
        LumiMidias.oferta('oferta', r.oferta);
      } catch (x) { L().carregando(false); if (x.tipo !== 'sessao') falta(x.message); }
    };
    if (q('[data-imp]')) q('[data-imp]').onclick = () => L().abrirImportar();
    if (novo) q('[data-troca]').onclick = escolherTipo;
    else q('[data-apagar]').onclick = () => apagar('oferta', o, 'Quem já marcou com o desconto continua com ele.');
  }

  // ===============================================================
  // 2. Clientes com combo: vender, sessões, prazo e pagamento
  // ===============================================================
  const STATUS = { pendente: ['A pagar', ' r'], ativo: ['Em andamento', ''], vencido: ['Vencido', ' r'], concluido: ['Completo', ' g'], cancelado: ['Cancelado', ''] };
  const tagStatus = c => { const s = STATUS[c.status] || [c.status, '']; return '<span class="tag' + s[1] + '">' + s[0] + '</span>' + (c.falta_pagar && c.status !== 'pendente' ? '<span class="tag r">Falta pagar</span>' : ''); };
  const feitasDe = s => num(s.feitas_antes) + s.sessoes.filter(x => x.status === 'concluido').length;
  const FILTROS = [['andamento', 'Em andamento', c => c.status === 'ativo' || c.status === 'pendente'], ['pagar', 'Falta pagar', c => c.status === 'pendente' || c.falta_pagar], ['vencido', 'Vencidos', c => c.status === 'vencido'], ['concluido', 'Completos', c => c.status === 'concluido'], ['cancelado', 'Cancelados', c => c.status === 'cancelado']];
  const cartaoCompra = (c, semNome) => '<button type="button" class="of-m" style="border:1px solid var(--line);border-radius:16px;background:var(--card);padding:14px 16px" data-cc="' + e(c.id_compra) + '"><b>' + e(semNome ? c.nome : c.cliente_nome) + '</b>' + (semNome ? '' : '<span>' + e(c.nome) + '</span>') +
    '<span>' + e(c.servicos.map(s => s.nome + ' ' + feitasDe(s) + '/' + s.total).join(' · ')) + (c.valido_ate && c.status !== 'concluido' && c.status !== 'cancelado' ? ' · ' + (c.status === 'vencido' ? 'venceu' : 'vale até') + ' ' + L().fmtDMA(c.valido_ate) : '') + '</span>' + tagStatus(c) + '</button>';

  async function corpoClientes() {
    if (V.compras) desenharClientes(); else corpo().innerHTML = '<div class="empty">Carregando...</div>';
    if (V.compras && Date.now() - V.em < 30000) return;
    try { V.compras = (await L().api('sessoesCombos')).compras || []; V.em = Date.now(); }
    catch (x) {
      if (x.tipo === 'sessao' || !naTela() || V.aba !== 'clientes' || V.compras) return;
      corpo().innerHTML = '<div class="empty">' + e(x.message) + '<br><button class="lnk" type="button">Tentar de novo</button></div>'; corpo().querySelector('button').onclick = corpoClientes; return;
    }
    if (naTela() && V.aba === 'clientes') desenharClientes();
  }
  function desenharClientes() {
    const conta = f => V.compras.filter(f[2]).length, fs = FILTROS.filter(f => f[0] === 'andamento' || f[0] === V.filtro || conta(f));
    const f = FILTROS.find(x => x[0] === V.filtro) || FILTROS[0];
    corpo().innerHTML = (V.compras.length ? '<div class="chips" style="margin-bottom:12px">' + fs.map(x => '<button type="button" class="opt' + (x === f ? ' on' : '') + '" data-fl="' + x[0] + '">' + x[1] + ' (' + conta(x) + ')</button>').join('') + '</div>' +
      (V.compras.length > 8 ? '<input class="inp" id="ofBusca" type="search" placeholder="Buscar cliente" aria-label="Buscar cliente" value="' + e(V.busca) + '" style="margin-bottom:10px">' : '') + '<div class="of-lista" id="ofCc"></div>'
      : '<div class="empty" style="margin-bottom:10px">Vendeu um combo com várias sessões? Registre aqui: as sessões ficam liberadas para o telefone da cliente, e ela marca sozinha pelo site.</div>') +
      (L().pode('combos') ? '<button type="button" class="btn" id="ofVender" style="width:100%">+ Registrar venda de combo</button>' : '');
    const pintar = () => {
      const t = semAcento(V.busca), l = V.compras.filter(f[2]).filter(c => !t || semAcento(c.cliente_nome + ' ' + c.nome).indexOf(t) >= 0), box = corpo().querySelector('#ofCc');
      if (!box) return;
      box.innerHTML = l.map(c => cartaoCompra(c)).join('') || '<div class="empty">Nenhuma cliente aqui.</div>';
      box.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => abrirCompra(V.compras.find(c => c.id_compra === b.dataset.cc)));
    };
    pintar();
    corpo().querySelectorAll('[data-fl]').forEach(b => b.onclick = () => { V.filtro = b.dataset.fl; desenharClientes(); });
    if (corpo().querySelector('#ofBusca')) corpo().querySelector('#ofBusca').oninput = ev => { V.busca = ev.target.value; pintar(); };
    if (corpo().querySelector('#ofVender')) corpo().querySelector('#ofVender').onclick = () => vender({});
  }
  const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  /** Chegou uma versão nova de uma compra: troca na lista e esquece o que o painel tinha guardado da cliente. */
  function trocarCompra(c) {
    if (V.compras && c) { const i = V.compras.findIndex(x => x.id_compra === c.id_compra); if (i >= 0) V.compras[i] = c; else V.compras.unshift(c); }
    L().limparCache(); L().esquecerFichas();
    if (naTela() && V.aba === 'clientes' && V.compras) desenharClientes();
  }

  const PAGOU = [['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['cartao', 'Cartão']];
  /** A dona vendeu um combo: libera as sessões para o telefone da cliente. o = { id_combo, whatsapp, nome, nascimento } */
  function vender(o) {
    if (!L().pode('combos')) return L().mostrarTrava('combos');
    const l = combos().filter(c => c.itens.length), E = { id: o.id_combo || (l.length === 1 ? l[0].id_combo : ''), forma: 'pix', feitas: {} };
    if (!l.length) {
      folha('<h3>Crie um combo primeiro</h3><p class="hint">Depois de criar, você registra a venda e as sessões ficam liberadas para a cliente.</p><div class="acts"><button class="go" data-cr>Criar combo</button><button class="lnk" data-fechar>Fechar</button></div>');
      q('[data-cr]').onclick = () => editarCombo(); return;
    }
    folha('<h3>Registrar venda de combo</h3><p class="hint">As sessões ficam liberadas para o telefone da cliente. Ela marca pelo site, em "Já tenho um combo", ou você marca por ela.</p><div class="f">' +
      '<label>Combo<select class="inp" id="vdCombo"><option value="">Escolha o combo</option>' + l.map(c => '<option value="' + e(c.id_combo) + '"' + (c.id_combo === E.id ? ' selected' : '') + '>' + e(c.nome) + ' · ' + brl(c.preco) + '</option>').join('') + '</select></label>' +
      '<label>WhatsApp da cliente<input class="inp" id="vdWhats" type="tel" inputmode="numeric" placeholder="(21) 98888-7777" value="' + e(o.whatsapp ? L().fone(o.whatsapp) : '') + '"></label>' +
      '<label>Nome da cliente<input class="inp" id="vdNome" maxlength="80" autocomplete="off" list="vdNomes" placeholder="Nome e sobrenome" value="' + e(o.nome || '') + '"></label><datalist id="vdNomes"></datalist>' +
      '<label>Data de nascimento<input class="inp" id="vdNasc" type="date" value="' + e(o.nascimento || '') + '"></label><p class="hint" style="margin:-8px 0 0;font-size:14px">Ela usa o telefone e a data de nascimento para ver o combo no site.</p>' +
      '<label>Valor (R$)<input class="inp" id="vdPreco" type="text" inputmode="decimal"></label>' +
      '<div class="of-gr"><b>Já pagou?</b>' + chips('forma', PAGOU.concat([['depois', 'Vai pagar depois']]), x => x === E.forma) + '</div>' +
      '<label id="vdValeB">As sessões valem até<input class="inp" id="vdVale" type="date"></label>' +
      '<details class="of-mais" id="vdMais"><summary>Ela já tinha feito alguma sessão?</summary><small class="hint" style="display:block;margin:0 0 8px;font-size:14px">Para quem comprou antes de você usar o Lumi. Coloque quantas já foram feitas.</small><div class="of-svs" id="vdFeitas"></div></details>' +
      '<p class="err" id="vdErro"></p></div><div class="acts"><button class="go" data-ok>Registrar e liberar as sessões</button><button class="lnk" data-fechar>Fechar</button></div>');
    const combo = () => l.find(c => c.id_combo === E.id);
    const trocou = () => {
      const c = combo(); E.feitas = {};
      q('#vdMais').hidden = q('#vdValeB').hidden = !c;
      if (!c) return;
      q('#vdPreco').value = virgula(c.preco);
      q('#vdVale').value = num(c.validade_meses) ? somaMeses(L().hoje(), num(c.validade_meses)) : '';
      q('#vdFeitas').innerHTML = c.itens.map(i => '<div class="of-sv" data-f="' + e(i.id_servico) + '"><label style="grid-template-columns:1fr"><span><b>' + e(nomeDe(i)) + '</b><small>' + plural(num(i.sessoes), 'sessão', 'sessões') + ' no combo</small></span></label><div class="of-q"><button type="button" data-q="-1" aria-label="Menos uma" disabled>−</button><b>0</b><button type="button" data-q="1" aria-label="Mais uma">+</button></div></div>').join('');
      ligarQuantas('#vdFeitas', E.feitas, id => num(c.itens.find(i => i.id_servico === id).sessoes));
    };
    q('#vdCombo').onchange = () => { E.id = q('#vdCombo').value; trocou(); };
    ligarChips('forma', v => { E.forma = v; });
    trocou();
    L().clientes().then(cl => {
      if (!q('#vdNomes')) return;
      q('#vdNomes').innerHTML = cl.map(c => '<option value="' + e(c.nome) + '">' + e(L().fone(c.whatsapp)) + '</option>').join('');
      // Completa sozinho, sem mexer no que ela digitou. Se ela corrigir o telefone, troca (ou limpa) só o que foi completado aqui
      const auto = {}, poe = (id, v) => { const x = q(id); if (!x.value || x.value === auto[id]) { x.value = v || ''; auto[id] = x.value; } };
      const doFone = () => {
        const w = q('#vdWhats').value.replace(/\D/g, ''); if (w.length < 10) return;
        const c = cl.find(x => String(x.whatsapp).replace(/\D/g, '').slice(-8) === w.slice(-8)) || {};
        poe('#vdNome', c.nome); poe('#vdNasc', c.nascimento);
      };
      q('#vdWhats').oninput = doFone; doFone();
      q('#vdNome').onchange = () => { const c = cl.find(x => x.nome === q('#vdNome').value); if (c) { poe('#vdWhats', L().fone(c.whatsapp)); poe('#vdNasc', c.nascimento); } };
    });
    const falta = t => { q('#vdErro').textContent = t; };
    q('[data-ok]').onclick = async () => {
      if (!E.id) return falta('Escolha o combo.');
      if (q('#vdWhats').value.replace(/\D/g, '').length < 10) return falta('Confira o WhatsApp com DDD: as sessões ficam no telefone dela.');
      if (!q('#vdNome').value.trim()) return falta('Escreva o nome da cliente.');
      if (!/\d/.test(q('#vdPreco').value)) return falta('Digite o valor (se foi cortesia, digite 0).');
      falta(''); L().carregando(true, 'Registrando...');
      try {
        const r = await L().api('venderCombo', { id_combo: E.id, whatsapp: q('#vdWhats').value.replace(/\D/g, ''), nome: q('#vdNome').value.trim(), nascimento: q('#vdNasc').value, preco: num(q('#vdPreco').value),
          pago: E.forma !== 'depois', forma_pagamento: E.forma, feitas: E.feitas, valido_ate: q('#vdVale').value });
        L().carregando(false); V.filtro = 'andamento'; trocarCompra(r.compra);
        folha('<div class="fim"><div class="ok">✓</div><h3>Sessões liberadas</h3><p class="hint">' + e(r.compra.cliente_nome) + ' · ' + e(r.compra.nome) + '</p>' +
          (r.sem_nascimento ? '<p class="obs" style="text-align:left">Sem a data de nascimento, ela não consegue ver o combo pelo site. Você pode completar na ficha dela, ou marcar as sessões por aqui.</p>' : '') + '</div>' +
          '<div class="acts"><a class="btn wa" href="' + e('https://api.whatsapp.com/send?phone=' + r.whatsapp_cliente + '&text=' + encodeURIComponent(r.mensagem)) + '" target="_blank" rel="noopener">Avisar no WhatsApp</a><button class="go" data-marcar>Marcar a primeira sessão</button><button class="lnk" data-fechar>Fechar</button></div>');
        q('[data-marcar]').onclick = () => marcarProxima(r.compra);
      } catch (x) { L().carregando(false); if (x.tipo !== 'sessao') falta(x.message); }
    };
  }
  function somaMeses(d, n) {
    const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n, ult = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(+d.slice(8, 10), ult))).toISOString().slice(0, 10);
  }
  /** Botões − e + de quantas sessões já foram feitas. */
  function ligarQuantas(onde, vals, max) {
    qq(onde + ' [data-f]').forEach(l => {
      const id = l.dataset.f, n = l.querySelector('.of-q b'), bs = l.querySelectorAll('[data-q]');
      const por = v => { vals[id] = Math.min(max(id), Math.max(0, v)); n.textContent = vals[id]; bs[0].disabled = vals[id] <= 0; bs[1].disabled = vals[id] >= max(id); };
      por(num(vals[id])); bs.forEach(b => b.onclick = () => por(vals[id] + num(b.dataset.q)));
    });
  }

  /** Tudo sobre o combo de uma cliente: sessões, fotos, prazo e pagamento. voltar = função para reabrir a tela de antes. */
  function abrirCompra(c, voltar) {
    if (!c) return;
    estilo();
    const cancelado = c.status === 'cancelado', aberto = c.status === 'ativo' && c.restantes > 0, vivo = !cancelado && c.status !== 'concluido';
    const st = { confirmado: 'Marcada', concluido: 'Feita', aguardando_pagamento: 'Aguardando sinal' };
    folha('<h3>' + e(c.nome) + '</h3><p class="hint" style="margin:2px 0 8px">' + e(c.cliente_nome) + ' · ' + L().fone(c.cliente_whatsapp) + '</p>' + tagStatus(c) +
      (c.status === 'vencido' ? '<p class="obs" style="margin:10px 0 0">Venceu em ' + L().fmtDMA(c.valido_ate) + ' com ' + plural(c.restantes, 'sessão sobrando', 'sessões sobrando') + '. Ela só consegue marcar se você aumentar o prazo.</p>' : '') +
      (c.status === 'pendente' ? '<p class="obs" style="margin:10px 0 0">Ela escolheu este combo pelo site. A 1ª sessão está marcada e as outras são liberadas quando você registrar o pagamento ou finalizar o atendimento.</p>' : '') +
      c.servicos.map((s, k) => {
        const n = feitasDe(s), m = s.sessoes.filter(x => x.status !== 'concluido').length, comp = LumiMidias.comparar ? LumiMidias.comparar(c, s) : null;
        return '<div class="of-ses"><div class="l"><b>' + e(nomeItem(s)) + '</b><span>' + n + ' de ' + s.total + ' feita' + (n === 1 ? '' : 's') + '</span></div><div class="of-pts" aria-hidden="true">' + Array.from({ length: s.total }, (_, i) => '<i class="' + (i < n ? 'f' : i < n + m ? 'm' : '') + '"></i>').join('') + '</div>' +
          (s.feitas_antes || s.sessoes.length ? '<div class="hist">' + (s.feitas_antes ? '<div><div><span>' + plural(num(s.feitas_antes), 'sessão feita', 'sessões feitas') + ' antes de entrar no Lumi</span></div></div>' : '') + s.sessoes.map(x => '<div><div><b>' + x.n + 'ª · ' + L().fmtDMA(x.data) + ' · ' + e(x.hora) + '</b>' +
            (x.foto_antes || x.foto_depois ? '<div class="thumbs">' + (x.foto_antes ? '<button type="button" data-foto="' + e(x.foto_antes) + '" data-rot="Antes · ' + x.n + 'ª sessão">Antes</button>' : '') + (x.foto_depois ? '<button type="button" data-foto="' + e(x.foto_depois) + '" data-rot="Depois · ' + x.n + 'ª sessão">Depois</button>' : '') + '</div>' : '') +
            '</div><div><span class="st ' + e(x.status) + '">' + (st[x.status] || e(x.status)) + '</span></div></div>').join('') + '</div>' : '') +
          (comp && comp.pronta ? '<button type="button" class="btn" data-cmp="' + k + '" style="width:100%;margin-top:8px">Comparar a ' + comp.p.n + 'ª com a ' + comp.u.n + 'ª sessão</button>' : '') + '</div>';
      }).join('') +
      '<div class="res" style="margin-top:12px"><div><span>Valor do combo</span><b>' + brl(c.preco) + '</b></div><div><span>Pagamento</span><b>' + (c.pago_em ? 'Pago em ' + L().fmtDMA(c.pago_em) + (L().NOME_FORMA[c.forma_pagamento] ? ' · ' + L().NOME_FORMA[c.forma_pagamento] : '') : cancelado ? 'Não pago' : c.falta_pagar ? 'Falta pagar' : 'No atendimento') + '</b></div>' +
      '<div><span>Validade</span><b>' + (c.valido_ate ? L().fmtDMA(c.valido_ate) : c.status === 'pendente' && c.validade_meses ? plural(num(c.validade_meses), 'mês', 'meses') + ' depois de pagar' : 'Sem prazo') + '</b></div>' + (diasTxt(c.dias_semana) ? '<div><span>Dias</span><b>' + e(diasTxt(c.dias_semana)) + '</b></div>' : '') + (c.observacao ? '<div><span>Obs.</span><b>' + e(c.observacao) + '</b></div>' : '') + '</div>' +
      '<div class="acts">' + (aberto ? '<button class="go" data-marcar>Marcar a próxima sessão</button>' : '') + (!cancelado && !c.pago_em && (c.falta_pagar || c.status === 'pendente') ? '<button class="' + (aberto ? 'btn' : 'go') + '" data-pagar>Registrar pagamento</button>' : '') +
      (vivo && c.status !== 'pendente' ? '<div class="acts g2" style="margin:0"><button class="btn" data-prazo>Aumentar prazo</button><button class="btn" data-acertar>Acertar sessões</button></div>' : '') +
      (L().temWhats(c.cliente_whatsapp) ? '<a class="btn wa" href="' + e(L().wa(c.cliente_whatsapp, 'Oi, ' + L().primeiroNome(c.cliente_nome) + '!' + (aberto ? ' Você ainda tem ' + plural(c.restantes, 'sessão', 'sessões') + ' do seu combo "' + c.nome + '". Vamos marcar?' : ''))) + '" target="_blank" rel="noopener">Chamar no WhatsApp</a>' : '') +
      (vivo ? '<button class="btn red" data-canc>Cancelar combo</button>' : '') + (voltar ? '<button class="lnk" data-volta>Voltar para a ficha</button>' : '') + '<button class="lnk" data-fechar>Fechar</button></div>');
    const de = x => () => x(c, voltar), por = (s, f) => { if (q(s)) q(s).onclick = f; };
    qq('[data-foto]').forEach(b => b.onclick = () => L().verFotoPrivada(b.dataset.foto, b.dataset.rot + ' · ' + c.cliente_nome));
    qq('[data-cmp]').forEach(b => b.onclick = () => L().montagemAntesDepois(LumiMidias.comparar(c, c.servicos[+b.dataset.cmp]).a));
    por('[data-marcar]', () => marcarProxima(c)); por('[data-pagar]', de(pagar)); por('[data-prazo]', de(prazo)); por('[data-acertar]', de(acertar)); por('[data-canc]', de(cancelar)); por('[data-volta]', () => voltar());
  }
  function marcarProxima(c) {
    const l = c.servicos.filter(s => s.restantes > 0).map(s => ({ p: c.id_compra, s: s.id_servico }));
    L().abrirManual(L().hoje(), null, { whats: L().fone(c.cliente_whatsapp), nome: c.cliente_nome, itens: l, compras: [c] });
  }
  /** Chama a API, troca a compra na lista e reabre a tela dela. */
  async function acao(rota, dados, texto, voltar) {
    L().carregando(true, texto);
    try { const r = await L().api(rota, dados); L().carregando(false); trocarCompra(r.compra); L().toast(r.mensagem, 4000); abrirCompra(r.compra, voltar); }
    catch (x) { L().carregando(false); erro(x); }
  }
  function pagar(c, voltar) {
    folha('<h3>Registrar pagamento</h3><p class="hint">' + e(c.cliente_nome) + ' · ' + e(c.nome) + ' · ' + brl(c.valor_venda || c.preco) + '. As sessões ficam liberadas e o valor entra no seu recebido de hoje.</p><div class="mini-h">Como ela pagou?</div><div class="opts g3">' +
      PAGOU.map(f => '<button type="button" class="opt" data-f="' + f[0] + '">' + f[1] + '</button>').join('') + '</div><div class="acts"><button class="lnk" data-nao>Voltar</button></div>');
    qq('[data-f]').forEach(b => b.onclick = () => acao('pagarCombo', { id_compra: c.id_compra, forma_pagamento: b.dataset.f }, 'Salvando...', voltar));
    q('[data-nao]').onclick = () => abrirCompra(c, voltar);
  }
  function prazo(c, voltar) {
    folha('<h3>Aumentar prazo</h3><p class="hint">' + (c.valido_ate ? 'Hoje vale até ' + L().fmtDMA(c.valido_ate) + '.' + (c.status === 'vencido' ? ' Como já venceu, o prazo novo conta a partir de hoje.' : '') : 'Este combo não tem data para acabar.') + '</p>' +
      '<div class="opts g3">' + [1, 2, 3].map(n => '<button type="button" class="opt" data-n="' + n + '">+ ' + plural(n, 'mês', 'meses') + '</button>').join('') + '</div>' +
      '<div class="f" style="margin-top:14px"><label>Ou escolha a data<input class="inp" id="pzData" type="date" min="' + L().hoje() + '" value="' + e(c.valido_ate >= L().hoje() ? c.valido_ate : '') + '"></label></div>' +
      '<div class="acts"><button class="go" data-ok>Salvar data</button>' + (c.valido_ate ? '<button class="btn" data-sem>Tirar o prazo</button>' : '') + '<button class="lnk" data-nao>Voltar</button></div>');
    qq('[data-n]').forEach(b => b.onclick = () => acao('prazoCombo', { id_compra: c.id_compra, meses: num(b.dataset.n) }, 'Salvando...', voltar));
    q('[data-ok]').onclick = () => { const d = q('#pzData').value; if (!d || d < L().hoje()) return L().toast('Escolha uma data a partir de hoje.'); acao('prazoCombo', { id_compra: c.id_compra, valido_ate: d }, 'Salvando...', voltar); };
    if (q('[data-sem]')) q('[data-sem]').onclick = () => acao('prazoCombo', { id_compra: c.id_compra, valido_ate: '' }, 'Salvando...', voltar);
    q('[data-nao]').onclick = () => abrirCompra(c, voltar);
  }
  function acertar(c, voltar) {
    const v = {}; c.servicos.forEach(s => { v[s.id_servico] = num(s.feitas_antes); });
    folha('<h3>Acertar sessões</h3><p class="hint">Quantas sessões ela já tinha feito antes de entrar no Lumi? As marcadas aqui contam sozinhas.</p><div class="of-svs" id="acFeitas">' + c.servicos.map(s => '<div class="of-sv" data-f="' + e(s.id_servico) + '"><label style="grid-template-columns:1fr"><span><b>' + e(s.nome) + '</b><small>' + s.total + ' no combo' + (s.sessoes.length ? ' · ' + s.sessoes.length + ' pelo Lumi' : '') + '</small></span></label><div class="of-q"><button type="button" data-q="-1" aria-label="Menos uma">−</button><b></b><button type="button" data-q="1" aria-label="Mais uma">+</button></div></div>').join('') + '</div>' +
      '<div class="acts"><button class="go" data-ok>Salvar</button><button class="lnk" data-nao>Voltar</button></div>');
    ligarQuantas('#acFeitas', v, id => { const s = c.servicos.find(x => x.id_servico === id); return s.total - s.sessoes.length; });
    q('[data-ok]').onclick = () => acao('ajustarSessoes', { id_compra: c.id_compra, feitas: v }, 'Salvando...', voltar);
    q('[data-nao]').onclick = () => abrirCompra(c, voltar);
  }
  function cancelar(c, voltar) {
    folha('<h3>Cancelar este combo?</h3><p class="hint">' + e(L().primeiroNome(c.cliente_nome)) + ' não consegue mais marcar as sessões que faltam. O histórico continua na ficha dela.</p>' +
      '<div class="acts">' + (c.pago_em ? '<button class="btn red" data-s="nao">Cancelar, sem devolver o dinheiro</button><button class="btn red" data-s="sim">Cancelar e devolvi o dinheiro</button>' : '<button class="btn red" data-s="nao">Sim, cancelar</button>') + '<button class="btn" data-nao>Não, voltar</button></div>' +
      (c.pago_em ? '<p class="hint" style="font-size:14px;margin:10px 0 0">Se você devolveu, o valor sai das suas Finanças.</p>' : ''));
    qq('[data-s]').forEach(b => b.onclick = async () => {
      L().carregando(true, 'Cancelando...');
      try {
        const r = await L().api('cancelarCombo', { id_compra: c.id_compra, devolveu: b.dataset.s === 'sim' });
        L().carregando(false); trocarCompra(Object.assign({}, c, { status: 'cancelado' })); V.em = 0; redesenhar(); L().toast(r.mensagem, 7000);
        if (voltar) voltar(); else L().fecharSheet();
      } catch (x) { L().carregando(false); erro(x); }
    });
    q('[data-nao]').onclick = () => abrirCompra(c, voltar);
  }

  // ===============================================================
  // 3. Ficha da cliente: os combos dela
  // ===============================================================
  function htmlFicha(r) {
    const l = r.compras || [];
    if (!l.length && !(L().pode('combos') && combos().length)) return '';
    estilo();
    return '<div class="sec"><h3>Combos</h3>' + (L().pode('combos') ? '<button class="lnk" type="button" data-of-vender>Vender combo</button>' : '') + '</div>' + (l.length ? '<div class="of-lista">' + l.map(c => cartaoCompra(c, true)).join('') + '</div>' : '<p class="hint" style="margin:0">Ela ainda não comprou nenhum combo.</p>');
  }
  function ligarFicha(el, r, reabrir) {
    const c = r.cliente, v = el.querySelector('[data-of-vender]');
    if (v) v.onclick = () => vender({ whatsapp: c.whatsapp, nome: c.nome, nascimento: c.nascimento });
    el.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => abrirCompra(r.compras.find(x => x.id_compra === b.dataset.cc), reabrir));
  }

  // ===============================================================
  // 4. Agenda e atendimento: serviços do horário e qual é a sessão
  // ===============================================================
  const itensDe = a => Array.isArray(a.itens) ? a.itens : [];
  const sessaoTxt = i => num(i.sessao) ? 'sessão ' + num(i.sessao) + (num(i.sessoes) ? ' de ' + num(i.sessoes) : '') : '';
  /** "Drenagem (sessão 2 de 5) + Limpeza". Sem sessão, é o nome normal do agendamento. */
  function nomeServicos(a, semSessao) {
    const l = itensDe(a);
    const ses = i => !semSessao && sessaoTxt(i) ? ' (' + sessaoTxt(i) + ')' : '';
    return l.some(i => ses(i) || nomeItem(i) !== i.nome) ? l.map(i => nomeItem(i) + ses(i)).join(' + ') : a.servico_nome;
  }
  const origem = i => i.tipo === 'sessao' ? 'Combo ' + i.combo + ' · já pago' : i.tipo === 'combo' ? 'Combo ' + i.combo : i.tipo === 'oferta' ? 'Promoção ' + i.oferta : '';
  /** Linhas para a tela de detalhes do agendamento: uma por serviço, quando são vários ou têm sessão. */
  function linhasAg(a) {
    const l = itensDe(a);
    if (l.length < 2 && !l.some(i => sessaoTxt(i) || origem(i))) return null;
    return l.map((i, k) => [l.length > 1 ? (k + 1) + 'º serviço' : 'Serviço', nomeItem(i) + (sessaoTxt(i) ? ', ' + sessaoTxt(i) : '') + ' · ' + (i.tipo === 'sessao' ? 'já pago' : brl(i.valor)) + (origem(i) && i.tipo !== 'sessao' ? ' (' + origem(i) + ')' : '')])
      .concat(l.length > 1 ? [['Tempo total', L().dur(num(a.duracao_min))]] : [['Tempo', L().dur(num(a.duracao_min))]]);
  }
  /** Quadro do atendimento: cada serviço com a sessão. */
  function htmlAt(a) {
    const l = itensDe(a); if (!l.length) return '';
    estilo();
    return '<div class="at-sec"><div class="of-at">' + l.map((i, k) => '<div><span><b>' + e(nomeItem(i)) + '</b><small>' + e([sessaoTxt(i) ? sessaoTxt(i).replace(/^s/, 'S') : '', origem(i)].filter(Boolean).join(' · ') || (l.length > 1 ? brl(i.valor) : 'Serviço avulso')) + '</small></span>' +
      (a.status === 'faltou' || a.status === 'cancelado' ? '' : '<button type="button" data-ses="' + k + '">' + (sessaoTxt(i) ? 'Mudar sessão' : 'Marcar sessão') + '</button>') + '</div>').join('') + '</div></div>';
  }
  function ligarAt(el, a, pronto) {
    el.querySelectorAll('[data-ses]').forEach(b => b.onclick = () => escolherSessao(a, itensDe(a)[+b.dataset.ses], pronto));
  }
  function escolherSessao(a, i, pronto) {
    const doCombo = !!i.id_compra, max = doCombo ? num(i.sessoes) : SESSOES_MAX, E = { n: num(i.sessao), de: num(i.sessoes) };
    const dez = (nome, ate, on) => '<div class="of-dez" data-ch="' + nome + '">' + Array.from({ length: ate }, (_, k) => '<button type="button" class="opt' + (k + 1 === on ? ' on' : '') + '" data-v="' + (k + 1) + '" aria-pressed="' + (k + 1 === on) + '">' + (k + 1) + 'ª</button>').join('') + '</div>';
    folha('<h3>Qual é a sessão?</h3><p class="hint">' + e(nomeItem(i)) + ' · ' + e(a.cliente_nome) + (doCombo ? '. Combo ' + e(i.combo) + ': as outras sessões se ajustam sozinhas.' : '') + '</p>' + dez('ses', max, E.n) +
      (doCombo ? '' : '<div class="mini-h">De um total de</div>' + chips('de', [[0, 'Sem total']].concat([2, 3, 4, 5, 6, 8, 10].map(n => [n, n + ' sessões'])), x => x === E.de) + '<p class="hint" style="font-size:14px;margin:12px 0 0">Para o Lumi contar sozinho e a cliente marcar as próximas pelo site, registre a venda de um combo.</p>') +
      '<p class="err" id="seErro"></p><div class="acts"><button class="go" data-ok>Salvar</button>' + (!doCombo && E.n ? '<button class="btn" data-tira>Tirar a sessão</button>' : '') + '<button class="lnk" data-fechar>Fechar</button></div>');
    ligarChips('ses', v => { E.n = num(v); }); ligarChips('de', v => { E.de = num(v); });
    const salvar = async (n, de) => {
      L().carregando(true, 'Salvando...');
      try {
        const r = await L().api('marcarSessao', { id_agendamento: a.id_agendamento, id_servico: i.id_servico, sessao: n, sessoes: de });
        a.itens = r.agendamento.itens; L().carregando(false); L().fecharSheet(); L().limparCache(); L().esquecerFichas(); V.em = 0; L().toast('Sessão marcada ✓'); pronto();
      } catch (x) { L().carregando(false); if (x.tipo !== 'sessao') q('#seErro').textContent = x.message; }
    };
    q('[data-ok]').onclick = () => {
      if (!E.n) { q('#seErro').textContent = 'Toque no número da sessão.'; return; }
      if (!doCombo && E.de && E.n > E.de) { q('#seErro').textContent = 'A ' + E.n + 'ª não cabe em ' + E.de + ' sessões.'; return; }
      salvar(E.n, doCombo ? 0 : E.de);
    };
    if (q('[data-tira]')) q('[data-tira]').onclick = () => salvar(0, 0);
  }

  /** Depois de finalizar: a próxima cliente pode vir antes? E o combo acabou? */
  function depoisDeFinalizar(r) {
    const p = r.proxima, fim = itensDe(r.agendamento || {}).filter(i => i.status_combo === 'concluido')[0];
    V.em = 0; L().esquecerFichas();
    if (!p && !fim) return '';
    estilo();
    return (fim ? '<div class="of-px" style="background:var(--gbg);border-color:transparent"><b>Combo completo 🎉</b><p style="margin-bottom:0">' + e(L().primeiroNome(r.agendamento.cliente_nome)) + ' terminou o combo ' + e(fim.combo) + '. Se tirou fotos, compare a primeira com a última sessão em Marketing > Minhas mídias.</p></div>' : '') +
      (p ? '<div class="of-px"><b>Você terminou ' + L().dur(num(p.sobra_min)) + ' antes</b><p>' + e(p.cliente_nome) + ' está marcada para as ' + e(p.hora) + '. Quer avisar que ela pode vir mais cedo?</p>' +
        (p.whatsapp ? '<a class="btn wa" href="' + e('https://api.whatsapp.com/send?phone=' + p.whatsapp + '&text=' + encodeURIComponent(p.mensagem)) + '" target="_blank" rel="noopener">Avisar ' + e(L().primeiroNome(p.cliente_nome)) + ' no WhatsApp</a>' : '<p style="margin:0">Ela não tem WhatsApp no cadastro.</p>') + '</div>' : '');
  }

  /** Abre a aba Marketing já em "Combos e promoções". */
  function abrir(aba) { if (aba) V.aba = aba; L().trocarAba('marketing'); window.scrollTo(0, 0); }

  return { desenhar: desenhar, abrir: abrir, editarCombo: editarCombo, novaOferta: escolherTipo, vender: vender, abrirCompra: abrirCompra, htmlFicha: htmlFicha, ligarFicha: ligarFicha,
    nomeServicos: nomeServicos, linhasAg: linhasAg, htmlAt: htmlAt, ligarAt: ligarAt, depoisDeFinalizar: depoisDeFinalizar, mudou: () => { V.em = 0; }, sair: () => { V.compras = null; V.em = 0; } };
})();
