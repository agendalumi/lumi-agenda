/*
 * Lumi Agenda · contas do agendamento (v4)
 * Soma o tempo e o valor de vários serviços, combos, sessões, promoções e cupom.
 * ATENÇÃO: a mesma conta está no servidor (Codigo.gs, seção 24.1). O que vale é
 * a do servidor; esta aqui serve para a cliente e a dona verem o valor na hora.
 * Se mudar uma, mude a outra igual.
 */
/* eslint-disable no-var */
// <conta>
var LumiCalculo = (function () {
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(n) ? n : 0;
  }
  function arred(v) { return Math.round((num(v) + Number.EPSILON) * 100) / 100; }
  function minutos(h) { const p = String(h || '').split(':'); return num(p[0]) * 60 + num(p[1]); }
  function diaSemana(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
  function diasEntre(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  /** Combo com dias marcados (ex.: só segunda a quarta): o dia serve? */
  function diaServe(dias, data) { return !dias || !dias.length || dias.indexOf(diaSemana(data)) >= 0; }
  function nomesDias(dias) { return dias.map(function (d) { return ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][d]; }).join(', '); }
  function dataBr(d) { return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); }

  /** A promoção vale neste dia e hora? (validade, dias da semana e faixa de horário) */
  function valeNoDia(of, data, hora) {
    if (of.inicio && data < of.inicio) return false;
    if (of.fim && data > of.fim) return false;
    if (of.dias_semana && of.dias_semana.length && of.dias_semana.indexOf(diaSemana(data)) < 0) return false;
    const h = minutos(hora);
    if (of.hora_de && h < minutos(of.hora_de)) return false;
    if (of.hora_ate && h >= minutos(of.hora_ate)) return false;
    return true;
  }

  /**
   * A promoção vale para este agendamento?
   * ctx: { data, hora, hoje, agora_min, nova, ultima, qtd }
   *  nova: true = nunca agendou aqui, false = já é cliente, null = ainda não digitou o WhatsApp (vale "se for a primeira vez")
   *  ultima: data do último atendimento dela · volta: no lugar da data, as promoções de retorno que valem para ela · qtd: quantos serviços avulsos ela escolheu
   */
  function vale(of, ctx) {
    if (of.ativo === false || !valeNoDia(of, ctx.data, ctx.hora)) return false;
    if (of.tipo === 'primeira') return ctx.nova !== false;
    if (of.tipo === 'retorno') {
      if (ctx.volta) return ctx.volta.indexOf(of.id_oferta) >= 0;   // no site: o servidor já disse quais valem para ela
      if (!ctx.ultima) return false;
      const d = diasEntre(ctx.ultima, ctx.data);
      return d >= 0 && d <= num(of.retorno_dias);
    }
    if (of.tipo === 'ultima_hora') {
      const falta = diasEntre(ctx.hoje, ctx.data) * 1440 + minutos(ctx.hora) - num(ctx.agora_min);
      return falta >= 0 && falta <= num(of.horas_antes) * 60;
    }
    if (of.tipo === 'leve_mais') return num(ctx.qtd) >= Math.max(2, num(of.min_servicos));
    return true;
  }

  function serveNo(of, idServico) { return !of.servicos || !of.servicos.length || of.servicos.indexOf(idServico) >= 0; }
  function precoCom(of, preco) { return of.beneficio === 'preco' ? arred(of.preco) : arred(preco * (1 - num(of.desconto_pct) / 100)); }

  /** A melhor promoção para um serviço (elas não somam). null = nenhuma. */
  function melhorOferta(servico, ofertas, ctx) {
    let m = null;
    (ofertas || []).forEach(function (of) {
      if (!serveNo(of, servico.id_servico) || !vale(of, ctx)) return;
      const v = precoCom(of, num(servico.preco));
      if (v < num(servico.preco) - 0.009 && (!m || v < m.valor)) m = { oferta: of, valor: v };
    });
    return m;
  }

  /** Divide o preço do combo entre os serviços dele, na proporção do preço de cada um (a soma sempre bate). */
  function dividir(total, pesos) {
    const soma = pesos.reduce(function (t, p) { return t + p; }, 0);
    let resta = arred(total);
    return pesos.map(function (p, i) {
      if (i === pesos.length - 1) return arred(resta);
      const v = arred(soma > 0 ? total * p / soma : total / pesos.length);
      resta = arred(resta - v);
      return v;
    });
  }

  /**
   * Monta o agendamento a partir das escolhas.
   * escolhas: { s: id do serviço } · { c: id do combo } · { p: id da compra, s: id do serviço } (sessão de um combo já pago)
   *           { nome, duracao_min, preco } (serviço escrito à mão pela dona)
   * base: { servicos: {id: {id_servico, nome, preco, duracao_min}}, combos: {id: ...}, ofertas: [...], compras: {id: ...} }
   * cupom: { codigo, desconto_pct, servicos: [ids] } ou null
   * Devolve { itens, duracao, preco, valor, desconto, compras, erro, tipo }.
   */
  function montar(escolhas, base, ctx, cupom) {
    const itens = [], vistos = {}, compras = [];
    let erro = '', tipo = '';
    const falha = function (m, t) { if (!erro) { erro = m; tipo = t || ''; } };
    const marcar = function (s) {
      if (vistos[s.id_servico]) falha('"' + s.nome + '" está repetido nas suas escolhas. Deixe só uma vez.', 'repetido');
      vistos[s.id_servico] = true;
    };
    ctx.qtd = escolhas.filter(function (e) { return !e.c && !e.p; }).length;
    escolhas.forEach(function (e) {
      if (e.nome) {
        itens.push({ id_servico: '', nome: String(e.nome), preco: arred(e.preco), duracao_min: num(e.duracao_min), valor: arred(e.preco), tipo: 'avulso' });
        return;
      }
      if (e.c) {
        const c = base.combos[e.c];
        const ss = c ? c.itens.map(function (i) { return base.servicos[i.id_servico]; }) : [];
        if (!c || !ss.length || ss.some(function (s) { return !s; })) { falha('Esse combo não está mais disponível. Escolha de novo.', 'combo'); return; }
        if (!diaServe(c.dias_semana, ctx.data)) { falha('O combo "' + c.nome + '" é só para ' + nomesDias(c.dias_semana) + '. Escolha um desses dias.', 'dia'); return; }
        const varias = c.itens.some(function (i) { return num(i.sessoes) > 1; });
        const cheios = c.itens.map(function (i, k) { return arred(num(ss[k].preco) * Math.max(1, num(i.sessoes))); });
        const partes = dividir(num(c.preco), cheios);
        ss.forEach(function (s, k) {
          marcar(s);
          const it = { id_servico: s.id_servico, nome: s.nome, preco: cheios[k], duracao_min: num(s.duracao_min), valor: partes[k], tipo: 'combo', id_combo: c.id_combo, combo: c.nome };
          if (varias) { it.sessao = 1; it.sessoes = Math.max(1, num(c.itens[k].sessoes)); }
          itens.push(it);
        });
        if (varias) compras.push(c.id_combo);
        return;
      }
      if (e.p) {
        const p = base.compras[e.p], x = p ? p.servicos.filter(function (i) { return i.id_servico === e.s; })[0] : null;
        if (!x) { falha('Não encontramos essa sessão no seu combo. Abra "Já tenho um combo" de novo.', 'sessao'); return; }
        if (p.status === 'vencido') { falha('Seu combo "' + p.nome + '" venceu em ' + dataBr(p.valido_ate) + '. Fale com o studio para renovar o prazo.', 'vencido'); return; }
        if (p.status !== 'ativo') { falha('As sessões do combo "' + p.nome + '" ainda não foram liberadas pelo studio.', 'sessao'); return; }
        if (x.restantes < 1) { falha('Você já usou ou marcou todas as sessões de ' + x.nome + '.', 'sessao'); return; }
        if (p.valido_ate && ctx.data > p.valido_ate) { falha('Seu combo "' + p.nome + '" vale até ' + dataBr(p.valido_ate) + '. Escolha um dia até lá.', 'vencido'); return; }
        if (!diaServe(p.dias_semana, ctx.data)) { falha('As sessões do combo "' + p.nome + '" são só para ' + nomesDias(p.dias_semana) + '. Escolha um desses dias.', 'dia'); return; }
        const s = base.servicos[e.s] || x;
        marcar({ id_servico: e.s, nome: s.nome });
        itens.push({ id_servico: e.s, nome: s.nome, preco: 0, duracao_min: num(s.duracao_min), valor: 0, tipo: 'sessao',
          id_combo: p.id_combo, combo: p.nome, id_compra: p.id_compra, sessao: x.proxima, sessoes: x.total });
        return;
      }
      const s = base.servicos[e.s];
      if (!s) { falha('Serviço não encontrado. Atualize a página e escolha de novo.', 'servico'); return; }
      marcar(s);
      const it = { id_servico: s.id_servico, nome: s.nome, preco: arred(s.preco), duracao_min: num(s.duracao_min), valor: arred(s.preco), tipo: 'avulso' };
      const m = melhorOferta(s, base.ofertas, ctx);
      if (m) { it.tipo = 'oferta'; it.valor = m.valor; it.id_oferta = m.oferta.id_oferta; it.oferta = m.oferta.nome; }
      itens.push(it);
    });
    if (!erro && !itens.length) falha('Escolha pelo menos um serviço.', 'servico');
    // Cupom: só nos serviços avulsos (nunca em promoção nem combo) e só nos serviços em que ele vale
    let noCupom = 0;
    if (cupom && num(cupom.desconto_pct) > 0) {
      itens.forEach(function (it) {
        if (it.tipo !== 'avulso' || (cupom.servicos && cupom.servicos.length && cupom.servicos.indexOf(it.id_servico) < 0)) return;
        it.valor = arred(it.preco * (1 - num(cupom.desconto_pct) / 100));
        it.cupom = true; noCupom++;
      });
      if (!erro && !noCupom) falha('O cupom ' + cupom.codigo + ' não vale para o que você escolheu. Ele não entra em combo nem em promoção.', 'cupom');
    }
    const soma = function (k) { return arred(itens.reduce(function (t, i) { return t + num(i[k]); }, 0)); };
    const preco = soma('preco'), valor = soma('valor');
    return { itens: itens, duracao: itens.reduce(function (t, i) { return t + num(i.duracao_min); }, 0), preco: preco, valor: valor,
      desconto: arred(preco - valor), compras: compras, no_cupom: noCupom, erro: erro, tipo: tipo };
  }

  return { montar: montar, melhorOferta: melhorOferta, vale: vale, valeNoDia: valeNoDia, serveNo: serveNo, precoCom: precoCom, dividir: dividir, diaServe: diaServe, arred: arred };
})();
// </conta>
