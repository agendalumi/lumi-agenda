/**
 * LUMI AGENDA – midias-studio.js (v4)
 * "Minhas mídias" da dona, na aba Marketing, e tudo o que gira em volta dela:
 *   - antes e depois dos últimos atendimentos (10, ou 100 com o Google Drive vinculado);
 *   - artes dos combos e das promoções, para story e feed (a mesma arte aparece na janela do site);
 *   - comparação da primeira com a última sessão de um combo;
 *   - aviso antes de as fotos antigas saírem;
 *   - vincular e desvincular o Google Drive da dona;
 *   - arte de folga, férias, feriado, curso e questões médicas.
 *
 * Este arquivo carrega ANTES do painel.js e conversa com ele por window.LumiPainel.
 * Quem usa de fora:  LumiMidias.oferta('combo' ou 'oferta', objeto)   abre a arte e guarda a do site
 *                    LumiMidias.remover('combo' ou 'oferta', id)      apaga a arte
 * Você não precisa mudar nada aqui.
 */
window.LumiMidias = (function () {
  'use strict';
  const L = () => window.LumiPainel;                 // só existe depois que o painel.js carrega
  const V = { aba: 'fotos', lista: null, resumo: null, podeSite: false, compras: null, todas: false, em: 0, esperando: 0, copiando: false, faltam: 0, feito: {}, abertas: {}, fila: Promise.resolve() };
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  const meuId = () => L().me().estabelecimento.id_estabelecimento;
  const ler = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const guardar = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* aparelho sem espaço: tudo bem */ } };
  const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const resumo = () => (L().me() || {}).midias || null;
  const erro = (e, ms) => { if (e.tipo !== 'sessao') L().toast(e.message || 'Algo deu errado. Tente de novo.', ms || 5000); };

  function estilo() {
    if (document.getElementById('mmCss')) return;
    const s = document.createElement('style'); s.id = 'mmCss';
    s.textContent = '#mkMinhas{margin-bottom:28px}.mm-abas{display:flex;gap:8px;overflow-x:auto;margin:0 0 12px;padding-bottom:2px;scrollbar-width:none}.mm-abas::-webkit-scrollbar{display:none}.mm-abas .opt{flex:none;min-height:44px;border-radius:999px;font-size:15px;padding:8px 14px}'
      + '.mm-barra{display:grid;gap:8px;margin:0 0 12px;padding:14px 16px;border:1px solid var(--line);border-radius:18px;background:var(--card);box-shadow:var(--sh)}.mm-barra .l{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.mm-barra b{font-weight:600}.mm-barra p{margin:0;color:var(--mute);font-size:14px}'
      + '.mm-barra .t{height:8px;border-radius:9px;background:var(--off);overflow:hidden}.mm-barra .t i{display:block;height:100%;border-radius:9px;background:var(--brand)}.mm-barra.cheia .t i{background:var(--gold)}.mm-barra .g{display:flex;flex-wrap:wrap;gap:8px}.mm-barra .g .btn{flex:1 1 190px;min-height:44px;font-size:15px}'
      + '.mm-lista{display:grid;gap:8px}.mm-it{display:grid;grid-template-columns:50px 1fr auto;gap:12px;align-items:center;width:100%;text-align:left;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px}.mm-it .d{font:700 15px Outfit,sans-serif;color:var(--mute)}.mm-it b{display:block;font-weight:600}.mm-it small{display:block;color:var(--mute);font-size:13.5px}.mm-it .tag{margin-top:4px}.mm-it .a{font-weight:600;font-size:14px;border-radius:12px;background:var(--off);padding:10px 12px;white-space:nowrap}.mm-it:disabled{opacity:.7}.mm-it:disabled .a{background:none;color:var(--mute);font-weight:400}'
      + '.mm-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.mm-of{display:grid;gap:10px;align-content:start;text-align:left;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:18px;padding:10px;box-shadow:var(--sh)}.mm-of i{display:grid;place-items:center;aspect-ratio:4/5;border-radius:12px;background:var(--off) center/cover;color:var(--mute);font-style:normal;font-size:13px;text-align:center;padding:8px}.mm-of b{display:block;font-weight:600}.mm-of small{color:var(--mute);font-size:13.5px}'
      + '.mm-pontos{margin:12px 0 0;padding:0;list-style:none;display:grid;gap:10px}.mm-pontos li{display:grid;grid-template-columns:24px 1fr;gap:10px;font-size:15px}.mm-pontos li::before{content:"✓";color:var(--green);font-weight:700}'
      + '.fin-site{display:grid;grid-template-columns:26px 1fr;gap:12px;align-items:start;margin-top:16px;padding:14px;border:1.5px solid var(--line);border-radius:16px;cursor:pointer}.fin-site input{width:24px;height:24px;margin:0;accent-color:var(--brand)}.fin-site b{display:block;font-weight:600}.fin-site small{display:block;color:var(--mute);font-size:13.5px;line-height:1.4;margin-top:2px}.fin-site:has(input:checked){border-color:var(--brand);background:var(--soft)}';
    document.head.appendChild(s);
  }

  /** Transforma a foto que veio da API (data:image/...) num arquivo para salvar. */
  function arquivoDe(data, nome) {
    const p = String(data).split(','), tipo = (p[0].match(/data:([^;]+)/) || [])[1] || 'image/jpeg', bin = atob(p[1] || ''), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], (semAcento(nome) || 'foto') + (/png/.test(tipo) ? '.png' : '.jpg'), { type: tipo });
  }

  // ===============================================================
  // 1. Minhas mídias (aba Marketing)
  // ===============================================================
  let caixa = null;
  const naTela = () => !!(caixa && caixa.isConnected);
  const temOfertas = () => { const me = L().me(); return Array.isArray(me.combos) || Array.isArray(me.ofertas); };

  function desenhar(el) {
    if (!el) return;
    estilo(); caixa = el;
    if (!L().pode('minhas_midias')) { el.innerHTML = '<div class="sec" style="margin-top:4px"><h3>Minhas mídias</h3></div>' + L().htmlTrava('minhas_midias', true); return; }
    const abas = [['fotos', 'Antes e depois']].concat(temOfertas() ? [['ofertas', 'Combos e promoções'], ['sessoes', 'Sessões dos combos']] : []);
    if (!abas.some(a => a[0] === V.aba)) V.aba = 'fotos';
    el.innerHTML = '<div class="sec" style="margin-top:4px"><h3>Minhas mídias</h3><button class="lnk" type="button" id="mmTodas" hidden>' + L().icone('baixar') + 'Baixar todas</button></div>' +
      (abas.length > 1 ? '<div class="mm-abas" role="group" aria-label="Tipo de mídia">' + abas.map(a => '<button type="button" class="opt' + (a[0] === V.aba ? ' on' : '') + '" data-mm="' + a[0] + '">' + a[1] + '</button>').join('') + '</div>' : '') + '<div id="mmCorpo"></div>';
    el.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { V.aba = b.dataset.mm; const x = el.querySelector('.mm-abas').scrollLeft; desenhar(el); el.querySelector('.mm-abas').scrollLeft = x; });
    corpo();
  }
  const redesenhar = () => { if (naTela()) desenhar(caixa); };

  function corpo() {
    if (V.aba === 'ofertas') return corpoOfertas();
    if (V.aba === 'sessoes') return corpoSessoes();
    const box = caixa.querySelector('#mmCorpo');
    if (V.lista) desenharFotos(box); else box.innerHTML = '<div class="empty">Carregando as suas fotos...</div>';
    if (V.lista && Date.now() - V.em < 60000) return;
    carregar().then(() => { if (naTela() && V.aba === 'fotos') desenharFotos(caixa.querySelector('#mmCorpo')); }).catch(e => {
      if (e.tipo === 'sessao' || !naTela() || V.aba !== 'fotos' || V.lista) return;
      const b = caixa.querySelector('#mmCorpo');
      b.innerHTML = '<div class="empty">' + L().esc(e.message) + '<br><button class="lnk" type="button">Tentar de novo</button></div>'; b.querySelector('button').onclick = corpo;
    });
  }
  async function carregar() {
    const r = await L().api('minhasMidias');
    Object.assign(V, { lista: r.atendimentos, resumo: r.resumo, podeSite: !!r.pode_site, em: Date.now() });
    if (L().me()) L().me().midias = r.resumo;
    return V.lista;
  }
  const mudou = () => { V.em = 0; };                 // na próxima vez, busca de novo

  // ---------- 1.1 Antes e depois dos atendimentos ----------
  function htmlBarra(r) {
    const d = r.drive || {}, cheia = r.guardados >= r.limite, vincular = d.disponivel && !d.vinculado;
    const drive = d.caiu ? '<p><b style="color:var(--red)">O seu Google Drive desconectou.</b> Vincule de novo para as fotos novas continuarem indo para lá.</p>'
      : d.cheio ? '<p><b style="color:var(--red)">O seu Google Drive está sem espaço.</b> Libere espaço no Google para as fotos novas serem copiadas.</p>'
      : d.vinculado ? '<p>Google Drive vinculado' + (d.conta ? ': ' + L().esc(d.conta) : '') + '.' + (V.copiando && V.faltam ? ' Copiando as fotos, faltam ' + V.faltam + '...' : '') + '</p>'
      : '<p>' + (cheia ? 'Quando entrar um atendimento novo, o mais antigo sai. Baixe antes' : 'Ficam guardados os últimos ' + r.limite + ' atendimentos com foto. Depois disso, o mais antigo sai') + (vincular ? ', ou vincule o seu Google Drive e guarde até ' + d.limite + '.' : '.') + '</p>';
    const botoes = d.vinculado ? (d.pasta ? '<a class="btn" href="' + L().esc(d.pasta) + '" target="_blank" rel="noopener">Abrir a pasta no Drive</a>' : '') + '<button class="btn" type="button" data-drive>Ajustar</button>'
      : vincular ? '<button class="btn" type="button" data-drive>' + (d.caiu ? 'Vincular de novo' : 'Vincular meu Google Drive') + '</button>' : '';
    return '<div class="mm-barra' + (cheia && !d.vinculado ? ' cheia' : '') + '"><div class="l"><b>' + r.guardados + ' de ' + r.limite + ' atendimentos guardados</b></div>' +
      '<div class="t" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(r.guardados / r.limite * 100)) + '%"></i></div>' + drive + (botoes ? '<div class="g">' + botoes + '</div>' : '') + '</div>';
  }

  function desenharFotos(box) {
    const esc = L().esc, r = V.resumo, sai = r.sai && !r.sai.baixada ? r.sai.id_agendamento : '', mostra = V.todas ? V.lista : V.lista.slice(0, 10);
    const tags = a => (a.site === 'sim' ? '<span class="tag g">No site</span>' : a.site === 'pendente' ? '<span class="tag">Entrando no site</span>' : '') + (a.combo ? '<span class="tag">Combo em andamento</span>' : '') +
      (a.id_agendamento === sai ? '<span class="tag r">Sai no próximo</span>' : '') + (a.baixada ? '<span class="tag">Baixada ✓</span>' : '');
    box.innerHTML = htmlBarra(r) + (V.lista.length ? '<div class="mm-lista">' + mostra.map(a => '<button type="button" class="mm-it" data-at="' + esc(a.id_agendamento) + '"><span class="d">' + esc(L().fmtDM(a.data)) + '</span><span><b>' + esc(a.cliente_nome) + '</b><small>' + esc(a.servico_nome) +
      (a.foto_antes && a.foto_depois ? '' : ' · só a foto de ' + (a.foto_antes ? 'antes' : 'depois')) + '</small>' + tags(a) + '</span><span class="a">' + (a.foto_antes && a.foto_depois ? 'Ver arte' : 'Ver foto') + '</span></button>').join('') + '</div>' +
      (V.lista.length > mostra.length ? '<button type="button" class="btn" id="mmMais" style="width:100%;margin-top:10px">Ver mais ' + (V.lista.length - mostra.length) + '</button>' : '')
      : '<div class="empty">As fotos de antes e depois que você tirar durante o atendimento aparecem aqui, prontas para baixar.</div>');
    const todas = caixa.querySelector('#mmTodas'); todas.hidden = V.lista.length < 2; todas.onclick = escolherTudo;
    if (box.querySelector('[data-drive]')) { const b = box.querySelector('[data-drive]'); b.onclick = abrirDrive; if (!L().pode('drive_dona')) L().travarItem(b, 'drive_dona'); }
    if (box.querySelector('#mmMais')) box.querySelector('#mmMais').onclick = () => { V.todas = true; desenharFotos(box); };
    box.querySelectorAll('[data-at]').forEach(b => b.onclick = () => {
      const a = V.lista.find(x => x.id_agendamento === b.dataset.at);
      if (a.foto_antes && a.foto_depois) L().montagemAntesDepois(a);
      else L().verFotoPrivada(a.foto_antes || a.foto_depois, 'Foto de ' + (a.foto_antes ? 'antes' : 'depois') + ' · ' + a.cliente_nome);
    });
  }

  /** A dona salvou a arte (ou a foto) destes atendimentos: some o aviso de que vão sair. */
  function baixou(ids) {
    ids = (ids || []).filter(x => x && !/^combo:/.test(x)); if (!ids.length) return;
    (V.lista || []).forEach(a => { if (ids.indexOf(a.id_agendamento) >= 0) a.baixada = true; });
    const s = V.resumo && V.resumo.sai; if (s && ids.indexOf(s.id_agendamento) >= 0) s.baixada = true;
    if (naTela() && V.aba === 'fotos' && V.lista) desenharFotos(caixa.querySelector('#mmCorpo'));
    L().api('marcarMidiaBaixada', { ids: ids }).then(r => { if (r.midias) { L().me().midias = r.midias; if (V.resumo) V.resumo = r.midias; } }).catch(() => {});
  }

  /** Botões a mais na tela da arte de antes e depois: só as fotos e mostrar no site. */
  function extrasAD(a) {
    if (!a || !a.id_agendamento) return '';           // arte avulsa, com fotos do celular
    const site = a.site !== undefined && a.finalizado && V.podeSite ? '<button class="btn" type="button" data-ad-site>' + (a.site ? 'Tirar do meu site' : 'Mostrar no meu site (a cliente autorizou)') + '</button>' : '';
    return '<button class="btn" type="button" data-ad-fotos>Só as fotos, sem a arte</button>' + site;
  }
  function ligarExtrasAD(el, a) {
    const f = el.querySelector('[data-ad-fotos]'), s = el.querySelector('[data-ad-site]');
    if (f) f.onclick = async () => {
      const r = await LumiSalvar.imagens(fotosDe(a)); if (r !== 'cancelou') baixou([a.id_agendamento]);
    };
    if (s) s.onclick = async () => {
      const quer = !a.site;
      L().carregando(true, quer ? 'Colocando no seu site...' : 'Tirando do site...');
      try { const r = await L().api('autorizarSite', { id_agendamento: a.id_agendamento, autoriza: quer }); a.site = quer ? 'sim' : ''; L().carregando(false); L().toast(r.mensagem); s.textContent = quer ? 'Tirar do meu site' : 'Mostrar no meu site (a cliente autorizou)'; mudou(); if (naTela() && V.lista) corpo(); }
      catch (e) { L().carregando(false); erro(e, 6000); }
    };
  }
  /** As duas fotos originais, que já estão na memória depois que a arte abriu. */
  function fotosDe(a) {
    const m = L().fotosNaMemoria[a.id_agendamento] || {}, rot = a.rot || ['antes', 'depois'];
    return ['antes', 'depois'].map((t, i) => m[t] ? arquivoDe(m[t], [a.cliente_nome, a.data || '', rot[i]].join(' ')) : null).filter(Boolean);
  }

  // ---------- 1.2 Baixar várias de uma vez ----------
  function escolherTudo() {
    const falta = V.lista.filter(a => !a.baixada), base = falta.length ? falta : V.lista, n = Math.min(10, base.length);
    L().abrirSheet('<h3>Baixar ' + (n < base.length ? n + ' de cada vez' : falta.length && falta.length < V.lista.length ? 'as que faltam' : 'todas') + '</h3><p class="hint">' + n + ' atendimento(s)' + (falta.length ? ' que você ainda não baixou' : '') + '. Como você quer?</p>' +
      '<div class="acts"><button class="go" data-bx="story">Artes prontas para story</button><button class="btn" data-bx="feed">Artes prontas para feed</button><button class="btn" data-bx="fotos">Só as fotos, sem a arte</button><button class="lnk" data-fechar>Fechar</button></div>');
    L().sheetBotoes('[data-bx]', b => baixarVarias(base.slice(0, n), b.dataset.bx));
  }
  async function baixarVarias(lista, como) {
    const fs = [], ids = []; let falhas = 0;
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i];
      L().carregando(true, 'Preparando ' + (i + 1) + ' de ' + lista.length + '...');
      try {
        const m = L().fotosNaMemoria[a.id_agendamento] = L().fotosNaMemoria[a.id_agendamento] || {};
        for (const t of ['antes', 'depois']) if (a['foto_' + t] && !m[t]) m[t] = (await L().api('verFoto', { id_arquivo: a['foto_' + t] })).foto;
        const novos = como !== 'fotos' && m.antes && m.depois ? [await L().arquivoAntesDepois(a, como)] : fotosDe(a);
        fs.push.apply(fs, novos); if (novos.length) ids.push(a.id_agendamento);
      } catch (e) { if (e.tipo === 'sessao') return; if (e.semRede) { L().carregando(false); return erro(e); } falhas++; }
    }
    L().carregando(false); L().fecharSheet();
    if (!fs.length) return L().toast('Não consegui preparar as imagens agora. Tente de novo.', 5000);
    const r = await LumiSalvar.imagens(fs);
    if (r === 'cancelou') return;
    baixou(ids);
    L().toast(falhas ? 'Pronto. ' + falhas + ' foto(s) não abriram; tente essas de novo.' : r === 'baixou' ? fs.length + ' imagens baixadas ✓' : 'Imagens salvas ✓', falhas ? 6000 : 3200);
  }

  // ---------- 1.3 Combos e promoções ----------
  const LISTAS = { combo: 'combos', oferta: 'ofertas' }, COD = { combo: 'id_combo', oferta: 'id_oferta' };
  const todasOfertas = () => { const me = L().me(); return ['combo', 'oferta'].reduce((l, t) => l.concat((me[LISTAS[t]] || []).map(o => ({ tipo: t, o: o }))), []); };
  const acharOferta = (tipo, id) => (L().me()[LISTAS[tipo]] || []).find(o => o[COD[tipo]] === id) || V.abertas[tipo + id];

  function corpoOfertas() {
    const box = caixa.querySelector('#mmCorpo'), esc = L().esc, lista = todasOfertas();
    caixa.querySelector('#mmTodas').hidden = true;
    if (!L().pode('combos') && !L().pode('ofertas')) { box.innerHTML = L().htmlTrava('combos', true); return; }
    if (!lista.length) { box.innerHTML = '<div class="empty">Quando você criar um combo ou uma promoção, a arte para story e feed aparece aqui sozinha.</div>'; return; }
    const sub = x => x.tipo === 'combo' ? L().brl(x.o.preco) : x.o.beneficio === 'preco' ? L().brl(x.o.preco) : L().num(x.o.desconto_pct) + '% off';
    box.innerHTML = '<div class="mm-grade">' + lista.map((x, i) => '<button type="button" class="mm-of" data-of="' + i + '"><i' + (/^https:\/\/[\w./=?&%-]+$/.test(x.o.arte_url || '') ? ' style="background-image:url(' + esc(x.o.arte_url) + ')"' : '>' + 'Toque para criar a arte') + (/^https:\/\/[\w./=?&%-]+$/.test(x.o.arte_url || '') ? '>' : '') + '</i>' +
      '<span><b>' + esc(x.o.nome) + '</b><small>' + (x.tipo === 'combo' ? 'Combo' : 'Promoção') + ' · ' + esc(sub(x)) + '</small>' + (L().sim(x.o.ativo) ? '' : '<br><span class="tag">Desligado</span>') + '</span></button>').join('') + '</div>';
    box.querySelectorAll('[data-of]').forEach(b => b.onclick = () => { const x = lista[+b.dataset.of]; oferta(x.tipo, x.o); });
  }

  // ---------- 1.4 Sessões dos combos: a primeira e a última ----------
  async function corpoSessoes() {
    const box = caixa.querySelector('#mmCorpo');
    caixa.querySelector('#mmTodas').hidden = true;
    if (!L().pode('combos')) { box.innerHTML = L().htmlTrava('combos', true); return; }
    if (V.compras) desenharSessoes(box); else box.innerHTML = '<div class="empty">Carregando as sessões...</div>';
    try { V.compras = (await L().api('sessoesCombos')).compras || []; }
    catch (e) { if (e.tipo !== 'sessao' && !V.compras && naTela() && V.aba === 'sessoes') caixa.querySelector('#mmCorpo').innerHTML = '<div class="empty">' + L().esc(e.message) + '</div>'; return; }
    if (naTela() && V.aba === 'sessoes') desenharSessoes(caixa.querySelector('#mmCorpo'));
  }
  /** Só entram sessões que já têm foto. O antes vem da primeira e o depois, da última. */
  function comparar(c, sv) {
    const com = (sv.sessoes || []).filter(s => s.foto_antes || s.foto_depois).sort((a, b) => a.n - b.n), p = com[0], u = com[com.length - 1];
    if (!p) return null;
    return { p: p, u: u, pronta: com.length > 1, a: { id_agendamento: 'combo:' + [c.id_compra, sv.id_servico, p.id_agendamento, u.id_agendamento].join(':'), cliente_nome: c.cliente_nome, servico_nome: sv.nome, hora: '', data: u.data,
      foto_antes: p.foto_antes || p.foto_depois, foto_depois: u.foto_depois || u.foto_antes, rot: [p.n + 'ª SESSÃO', u.n + 'ª SESSÃO'] } };
  }
  function desenharSessoes(box) {
    const esc = L().esc, dm = L().fmtDM, lista = [];
    V.compras.forEach(c => (c.servicos || []).forEach(sv => { if (L().num(sv.total) > 1) { const x = comparar(c, sv); if (x) lista.push(Object.assign(x, { c: c, sv: sv })); } }));
    if (!lista.length) { box.innerHTML = '<div class="empty">Nos combos com várias sessões, a comparação da primeira com a última aparece aqui. Tire a foto em cada sessão.</div>'; return; }
    box.innerHTML = '<p class="hint" style="margin:0 0 10px">Sempre a primeira e a última sessão com foto. As fotos ficam guardadas até o combo terminar.</p><div class="mm-lista">' + lista.map((x, i) => '<button type="button" class="mm-it" data-se="' + i + '"' + (x.pronta ? '' : ' disabled') + '><span class="d">' + x.p.n + 'ª' + (x.pronta ? '–' + x.u.n + 'ª' : '') + '</span><span><b>' + esc(x.c.cliente_nome) + '</b><small>' + esc(x.sv.nome) + ' · ' +
      (x.pronta ? 'de ' + esc(dm(x.p.data)) + ' a ' + esc(dm(x.u.data)) : 'falta a foto da próxima sessão') + '</small>' + (x.c.completo ? '<span class="tag g">Combo completo</span>' : '<span class="tag">Sessão ' + x.u.n + ' de ' + L().num(x.sv.total) + '</span>') + '</span><span class="a">' + (x.pronta ? 'Ver arte' : '1 foto') + '</span></button>').join('') + '</div>';
    box.querySelectorAll('[data-se]').forEach(b => b.onclick = () => L().montagemAntesDepois(lista[+b.dataset.se].a));
  }

  // ===============================================================
  // 2. Arte do combo e da promoção (story, feed e janela do site)
  // ===============================================================
  /** Os dados da arte saem do que a dona cadastrou. */
  function dadosDaOferta(tipo, o) {
    const dm = L().fmtDM, num = L().num;
    if (tipo === 'combo') {
      const its = o.itens || [], varias = its.some(i => num(i.sessoes) > 1), prazo = [num(o.validade_meses) ? 'Use em até ' + num(o.validade_meses) + (num(o.validade_meses) > 1 ? ' meses' : ' mês') : '', o.vender_ate ? 'vendas até ' + dm(o.vender_ate) : ''].filter(Boolean).join(' · ');
      return { nome: o.nome, itens: its.map(i => String(i.nome).replace(/;/g, ',') + (varias ? '; ' + num(i.sessoes) + (num(i.sessoes) > 1 ? ' sessões' : ' sessão') : '')).join('\n'),
        de: num(o.preco_cheio) > num(o.preco) ? num(o.preco_cheio) : '', por: num(o.preco), prazo: prazo.charAt(0).toUpperCase() + prazo.slice(1) };
    }
    const nomes = o.servicos_nomes || [], fixo = o.beneficio === 'preco', sv = fixo && (o.servicos || []).length === 1 && (L().me().servicos || []).find(s => s.id_servico === o.servicos[0]);
    const quando = String(o.quando || ''), fim = o.fim && quando.indexOf(dm(o.fim)) < 0 ? (o.inicio && o.inicio > L().hoje() ? 'De ' + dm(o.inicio) + ' a ' + dm(o.fim) : 'Até ' + dm(o.fim)) : '';
    return { titulo: o.nome, pct: fixo ? '' : num(o.desconto_pct), preco: fixo ? num(o.preco) : '', antes: sv && num(sv.preco) > num(o.preco) ? num(sv.preco) : '',
      vale: !nomes.length ? 'Todos os serviços' : nomes.length > 3 ? nomes.slice(0, 2).join(', ') + ' e mais ' + (nomes.length - 2) + ' serviços' : nomes.join(', '), quando: quando, ate: fim };
  }
  /** Código curto do que a arte mostra. Mudou o preço, o nome, o modelo, a cor ou o tipo do studio? O código muda e a arte é refeita. */
  function codigo(t) { let a = 5381, b = 52711; t = String(t); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  const chaveBase = (tipo, sis) => { const st = L().mdEstilo(), s = L().mdStudio(tipo); return 'a1-' + codigo(JSON.stringify([st.modelo, st.paleta, s.nome, s.arroba, s.nicho || 'cilios', sis])); };
  const chaveLocal = (tipo, id) => 'lumi_arte_' + meuId() + '_' + tipo + '_' + id;
  /** Foto do primeiro serviço que tiver foto; se nenhum tiver, um trabalho do site. */
  function fotoPadrao(tipo, o) {
    if (tipo !== 'combo') return [];
    const sv = L().me().servicos || [], f = (o.itens || []).map(i => (sv.find(s => s.id_servico === i.id_servico) || {}).foto_url).filter(Boolean)[0];
    return f ? [f] : L().mdFotosPadrao(L().mdMidia('combo'));
  }

  /** Abre a arte pronta para baixar em story e feed. A do site é guardada sozinha, por trás. */
  function oferta(tipo, o) {
    if (!o || !COD[tipo]) return;
    const id = o[COD[tipo]], sis = dadosDaOferta(tipo, o), g = ler(chaveLocal(tipo, id)) || {};
    V.abertas[tipo + id] = o;                         // acabou de ser criada: pode ainda não estar na lista do painel
    return L().abrirMidia(tipo, { sis: sis, ed: g.ed, fts: g.fts || fotoPadrao(tipo, o), oferta: { tipo: tipo, id: id, base: chaveBase(tipo, sis) } });
  }

  let tArte = 0;
  /** Chamada a cada prévia: espera a dona parar de mexer e guarda a versão do site. */
  function guardarArte(MD) {
    const of = MD.oferta, foto = { sis: Object.assign({}, MD.sis), ed: Object.assign({}, MD.ed), fts: MD.fts.slice() };
    clearTimeout(tArte); tArte = setTimeout(() => enviarArte(of, foto), 1600);
  }
  function enviarArte(of, x) {
    V.fila = V.fila.then(async () => {
      const o = acharOferta(of.tipo, of.id); if (!o) return;
      const k = chaveLocal(of.tipo, of.id), assina = codigo(JSON.stringify([of.base, x.ed, x.fts])), g = ler(k) || {};
      const antes = g.assina || codigo(JSON.stringify([of.base, {}, fotoPadrao(of.tipo, o)]));   // sem nada guardado, ela nunca mudou a arte
      if (o.arte_url && o.arte_chave === of.base && antes === assina) return;
      const r = LumiArtes.montar(of.tipo, { sistema: x.sis, edicao: x.ed, cfg: L().mdCfg() }); if (r.faltam.length) return;
      const st = L().mdEstilo(); await LumiArtes.fontes(st.modelo, st.paleta).catch(() => {});
      const fotos = (await Promise.all(x.fts.map(L().mdFoto))).filter(Boolean);
      const cv = LumiArtes.pintar(of.tipo, { modelo: st.modelo, paleta: st.paleta, formato: 'feed', studio: L().mdStudio(of.tipo), dados: r.dados, completo: true, fotos: fotos });
      const m = document.createElement('canvas'); m.width = 900; m.height = 1125; const c = m.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, 900, 1125);
      const b64 = m.toDataURL('image/jpeg', .86); cv.width = m.width = 0;      // devolve a memória (o iPhone tem limite)
      const s = await L().api('salvarArteOferta', { tipo: of.tipo, id: of.id, base64: b64, chave: of.base });
      Object.assign(acharOferta(of.tipo, of.id) || {}, { arte_url: s.arte_url, arte_chave: s.arte_chave });
      guardar(k, { ed: x.ed, fts: x.fts.some(f => /^data:/.test(f)) ? null : x.fts, assina: assina });
      if (naTela() && V.aba === 'ofertas') corpoOfertas();
    }).catch(e => { console.warn('Arte do site', e); });
    return V.fila;
  }
  /** Ao abrir o painel: refaz por trás a arte do que mudou (preço, nome, modelo do site, cor). */
  async function conferirArtes() {
    if (V.feito.artes || !L().pode('combos') && !L().pode('ofertas')) return; V.feito.artes = true;
    const velhas = todasOfertas().filter(x => L().sim(x.o.ativo)).map(x => { const sis = dadosDaOferta(x.tipo, x.o); return Object.assign(x, { sis: sis, base: chaveBase(x.tipo, sis) }); }).filter(x => !x.o.arte_url || x.o.arte_chave !== x.base).slice(0, 6);
    for (const x of velhas) {
      const id = x.o[COD[x.tipo]], g = ler(chaveLocal(x.tipo, id)) || {};
      await enviarArte({ tipo: x.tipo, id: id, base: x.base }, { sis: x.sis, ed: g.ed || {}, fts: g.fts || fotoPadrao(x.tipo, x.o) }); await espera(400);
    }
  }
  /** O combo ou a promoção foi apagado. */
  function remover(tipo, id) {
    guardar(chaveLocal(tipo, id), null); delete V.abertas[tipo + id];
    return L().api('apagarArteOferta', { tipo: tipo, id: id }).catch(() => {}).then(() => { if (naTela() && V.aba === 'ofertas') corpoOfertas(); });
  }

  // ===============================================================
  // 3. Folga, férias, feriado, curso e questões médicas
  // ===============================================================
  const MOTIVO = { 'Folga': 'folga', 'Férias': 'ferias', 'Feriado': 'feriado', 'Questões médicas': 'saude', 'Curso': 'curso', 'Compromisso': 'compromisso' };
  /** O primeiro dia em que ela volta a atender (pula os dias fechados da semana e as outras folgas). */
  function voltaDe(fim) {
    const me = L().me(), abertos = (me.horarios || []).filter(h => L().sim(h.ativo)).map(h => L().num(h.dia_semana));
    if (!abertos.length) return '';
    for (let i = 1; i <= 90; i++) {
      const d = L().somaDias(fim, i), fechado = (me.bloqueios || []).some(b => !b.inicio && b.data <= d && d <= (b.data_fim || b.data));
      if (!fechado && abertos.indexOf(new Date(d + 'T12:00:00').getDay()) >= 0) return d;
    }
    return '';
  }
  const horaCurta = h => String(h || '').replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
  function dadosAusencia(b) {
    if (!b) b = (L().me().bloqueios || []).filter(x => (x.data_fim || x.data) >= L().hoje()).sort((x, y) => x.data < y.data ? -1 : 1)[0] || { data: L().somaDias(L().hoje(), 1), motivo: 'Folga' };
    const parte = !!b.inicio, ate = b.data_fim || b.data;
    return { desenho: MOTIVO[b.motivo] || 'outro', de: b.data, ate: ate, horas: parte ? 'das ' + horaCurta(b.inicio) + ' às ' + horaCurta(b.fim) : '', volta: parte ? '' : voltaDe(ate) };
  }
  /** Fechou a agenda: a arte para avisar as clientes abre na hora. */
  function ausencia(b, tocou) {
    if (!b) return;
    if (!L().pode('marketing_artes')) { if (tocou) L().mostrarTrava('marketing_artes'); return; }
    return L().abrirMidia('ausencia', { sis: dadosAusencia(b) });
  }

  // ===============================================================
  // 4. Avisos e tarefas por trás
  // ===============================================================
  let tAbrir = 0;
  /** O painel abriu (ou os dados novos chegaram): espera um pouco para não disputar com a tela. */
  function aoAbrir() {
    estilo();                                         // o quadrinho de "Finalizar" usa estas cores
    clearTimeout(tAbrir); tAbrir = setTimeout(() => {
      const me = L().me(); if (!me || !me.fresco) return;   // ainda é a cópia guardada no aparelho
      const m = me.midias;
      if (m && m.pendentes && !V.feito.pendentes) { V.feito.pendentes = true; publicar(); }
      if (m && m.copiar) copiar();
      avisar(); conferirArtes().catch(() => {});
    }, 1800);
  }

  function avisar() {
    const m = resumo(), $ = L().$;
    if (!m || !L().pode('minhas_midias') || $('vApp').hidden || !$('sheet').hidden || !$('carregando').hidden || document.hidden) return;
    const d = m.drive || {}, tipo = d.caiu ? 'caiu' : d.cheio && d.vinculado ? 'cheio' : m.sai && !m.sai.baixada ? 'limite' : '';
    if (!tipo) return;
    const k = 'lumi_mm_aviso_' + meuId(), visto = ler(k) || {}, hoje = L().hoje();
    if (visto[tipo] === hoje) return;                 // uma vez por dia
    visto[tipo] = hoje; guardar(k, visto);
    if (tipo === 'limite') return avisoLimite(m);
    L().abrirSheet(tipo === 'caiu' ? '<h3>O seu Google Drive desconectou</h3><p class="hint">Isso acontece quando você troca a senha do Google ou tira a permissão. As fotos que já estavam no seu Drive continuam lá. Vincule de novo para as novas irem também.</p><div class="acts"><button class="go" data-lig>Vincular de novo</button><button class="lnk" data-fechar>Agora não</button></div>'
      : '<h3>O seu Google Drive está sem espaço</h3><p class="hint">As fotos novas dos atendimentos não estão sendo copiadas. Apague o que não usa no Google Drive, no Gmail ou no Google Fotos e o Lumi continua de onde parou.</p><div class="acts"><a class="go" href="https://one.google.com/storage" target="_blank" rel="noopener">Ver o que ocupa espaço</a><button class="lnk" data-fechar>Agora não</button></div>');
    const b = $('sheetIn').querySelector('[data-lig]'); if (b) b.onclick = irParaGoogle;
  }
  function avisoLimite(m) {
    const d = m.drive || {}, esc = L().esc;
    L().abrirSheet('<h3>Baixe as fotos antes que saiam</h3><p class="hint">O Lumi guarda o antes e depois dos seus últimos ' + m.limite + ' atendimentos, e os ' + m.limite + ' lugares estão ocupados.' + (d.disponivel ? ' Com o seu Google Drive, são ' + d.limite + '.' : '') + '</p>' +
      '<p class="obs" style="margin:12px 0 0">No próximo atendimento com foto, saem as de <b>' + esc(m.sai.cliente_nome) + '</b> (' + esc(L().fmtDM(m.sai.data)) + ').</p>' +
      '<div class="acts"><button class="go" data-bt>Baixar ' + (m.baixar > 1 ? 'as ' + m.baixar + ' que faltam' : 'agora') + '</button>' + (d.disponivel && L().pode('drive_dona') ? '<button class="btn" data-lig>Vincular meu Google Drive</button>' : '') + '<button class="lnk" data-fechar>Agora não</button></div>');
    L().sheetBotoes('[data-bt]', async () => {
      L().carregando(true, 'Buscando as suas fotos...');
      try { await carregar(); L().carregando(false); if (V.lista.length) escolherTudo(); else L().fecharSheet(); } catch (e) { L().carregando(false); erro(e); }
    });
    L().sheetBotoes('[data-lig]', abrirDrive);
  }

  /** A dona acabou de tirar uma foto no atendimento. */
  function fotoSalva(r) {
    mudou(); if (r.midias && L().me()) L().me().midias = r.midias;
    if (r.publicar) publicar();
    if (r.midias && r.midias.copiar) copiar();
  }
  let publicando = false;
  /** Coloca no site o que a dona autorizou, sem ela esperar. */
  async function publicar() {
    if (publicando) return; publicando = true;
    try { await L().api('publicarPendentes'); mudou(); const m = resumo(); if (m) m.pendentes = 0; if (naTela() && V.aba === 'fotos') corpo(); }
    catch (e) { /* fica na fila: tenta de novo quando ela abrir o painel, e toda madrugada */ }
    publicando = false;
  }
  /** Manda para o Google Drive dela, algumas fotos por vez, até acabar. */
  async function copiar() {
    if (V.copiando || !((resumo() || {}).drive || {}).vinculado) return;
    V.copiando = true;
    try {
      for (let i = 0; i < 80; i++) {
        const r = await L().api('driveCopiar');
        V.faltam = r.faltam; if (r.midias) { L().me().midias = r.midias; if (V.resumo) V.resumo = r.midias; }
        if (naTela() && V.aba === 'fotos' && V.lista) desenharFotos(caixa.querySelector('#mmCorpo'));
        if (!r.faltam || !r.copiadas) break;
      }
    } catch (e) { console.warn('Cópia no Drive', e); }
    V.copiando = false; V.faltam = 0; mudou();
    if (naTela() && V.aba === 'fotos') corpo();
  }

  // ===============================================================
  // 5. Google Drive da dona
  // ===============================================================
  function abrirDrive() {
    if (!L().pode('drive_dona')) return L().mostrarTrava('drive_dona');
    const m = resumo() || V.resumo || {}, d = m.drive || {}, esc = L().esc;
    if (!d.vinculado) {
      L().abrirSheet('<h3>Guardar no meu Google Drive</h3><p class="hint">Hoje ficam guardados os últimos ' + (m.limite || 10) + ' atendimentos com foto. Com o seu Google Drive, são ' + (d.limite || 100) + '.</p>' +
        '<ul class="mm-pontos"><li>As fotos dos atendimentos vão sozinhas para uma pasta chamada "Lumi Agenda", no seu Drive.</li><li>O Lumi só vê as fotos que ele mesmo coloca lá. Os seus outros arquivos continuam só seus.</li><li>Elas são suas: mesmo se você desvincular, nada é apagado do seu Drive.</li></ul>' +
        '<p class="hint" style="margin-top:14px">O Google vai pedir para você escolher a sua conta e tocar em <b>Continuar</b>. <a href="../privacidade/#google-drive" target="_blank" rel="noopener">Como cuidamos dos seus dados</a></p>' +
        '<div class="acts"><button class="go" data-lig>Vincular meu Google Drive</button><button class="lnk" data-fechar>Agora não</button></div>');
      L().sheetBotoes('[data-lig]', irParaGoogle);
      return;
    }
    L().abrirSheet('<h3>Google Drive vinculado</h3><p class="hint">' + (d.conta ? 'Conta: <b>' + esc(d.conta) + '</b>. ' : '') + 'As fotos dos atendimentos vão sozinhas para a pasta "Lumi Agenda" do seu Drive.</p>' +
      '<div class="acts">' + (d.pasta ? '<a class="go" href="' + esc(d.pasta) + '" target="_blank" rel="noopener">Abrir a pasta no Drive</a>' : '') + '<button class="btn" data-lig>Trocar de conta Google</button><button class="btn red" data-sai>Desvincular</button><button class="lnk" data-fechar>Fechar</button></div>');
    L().sheetBotoes('[data-lig]', irParaGoogle);
    L().sheetBotoes('[data-sai]', () => {
      L().abrirSheet('<h3>Desvincular o Google Drive?</h3><p class="hint">As fotos continuam no seu Drive, mas o painel volta a mostrar só os últimos 10 atendimentos. Se você vincular a mesma conta depois, elas voltam a aparecer.</p>' +
        '<div class="acts"><button class="btn red" data-sim>Sim, desvincular</button><button class="btn" data-fechar>Não, voltar</button></div>');
      L().sheetBotoes('[data-sim]', async () => {
        L().carregando(true, 'Desvinculando...');
        try { const r = await L().api('driveDesvincular'); if (r.midias) L().me().midias = r.midias; V.lista = null; mudou(); L().carregando(false); L().fecharSheet(); L().toast(r.mensagem); redesenhar(); }
        catch (e) { L().carregando(false); erro(e); }
      });
    });
  }
  async function irParaGoogle() {
    L().carregando(true, 'Abrindo o Google...');
    try { const r = await L().api('driveLinkVincular'); V.esperando = Date.now(); location.href = r.url; setTimeout(() => L().carregando(false), 4000); }
    catch (e) { L().carregando(false); erro(e, 6000); }
  }
  // No iPhone, o app instalado abre o Google numa janela à parte. Quando ela volta para o app, ele confere sozinho.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !V.esperando || !L() || !L().logada()) return;
    if (Date.now() - V.esperando > 30 * 60000) { V.esperando = 0; return; }
    L().carregando(false);
    try {
      const r = await L().api('meusDados'), d = (r.midias || {}).drive || {};
      if (!d.vinculado || !L().me()) return;
      V.esperando = 0; L().me().midias = r.midias; mudou(); L().fecharSheet(); L().toast('Google Drive vinculado ✓'); redesenhar(); copiar();
    } catch (e) { /* confere de novo na próxima vez */ }
  });

  /** A dona voltou da tela do Google com ?code=...&state=gdrive... (pode ser no Safari, fora do app). */
  async function voltouDoDrive(q) {
    const $ = L().$, esc = L().esc;
    history.replaceState(null, '', location.pathname);
    L().mostrar('vAssist'); $('wBar').style.width = '100%';
    const tela = (h2, p, botao) => {
      $('wCaixa').innerHTML = '<div class="wq"><h2>' + h2 + '</h2><p class="hint">' + p + '</p>' + (botao && L().logada() ? '<button class="go" id="mmSeguir" style="margin-top:14px">' + botao + '</button>' : '') + '</div>';
      if ($('mmSeguir')) $('mmSeguir').onclick = () => { L().abrirNa('marketing'); L().iniciar(); };
    };
    if (q.get('error') || !q.get('code')) return tela('O Google Drive não foi vinculado', 'Você saiu da tela do Google antes de permitir. Para tentar de novo, abra Marketing › Minhas mídias.', 'Abrir o painel');
    tela('Vinculando o seu Google Drive...', 'Só um instante.');
    try {
      const r = await L().api('driveConectar', { code: q.get('code'), state: q.get('state') });
      tela('Google Drive vinculado! ✅', (r.conta ? 'Conta: ' + esc(r.conta) + '. ' : '') + 'Agora o painel guarda até ' + r.limite + ' atendimentos e as fotos vão sozinhas para o seu Drive. Se você abriu pelo app instalado, pode fechar esta janela e voltar para o app.', 'Continuar no painel');
    } catch (e) { tela('Não deu certo', esc(e.message), 'Voltar para o painel'); }
  }

  return { desenhar: desenhar, comparar: comparar, oferta: oferta, remover: remover, guardarArte: guardarArte, ausencia: ausencia, dadosAusencia: dadosAusencia, aoAbrir: aoAbrir, fotoSalva: fotoSalva, publicar: publicar,
    baixou: baixou, extrasAD: extrasAD, ligarExtrasAD: ligarExtrasAD, arquivoDe: arquivoDe, abrirDrive: abrirDrive, voltouDoDrive: voltouDoDrive };
})();
