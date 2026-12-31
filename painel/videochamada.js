/**
 * LUMI AGENDA – videochamada.js (v4.8)
 * A videochamada com o criador do Lumi, no painel da dona:
 *   1. aviso ao abrir o painel, com o dia e a hora, e o botão de remarcar;
 *   2. escolher outro horário (só aparecem os que estão livres);
 *   3. comprar uma videochamada em Ajustes, no Pix ou no cartão.
 *
 * O preço, a duração e os horários vêm do Master > Agendamentos.
 * Este arquivo carrega ANTES do painel.js e conversa com ele por window.LumiPainel.
 * Você não precisa mudar nada aqui.
 */
window.LumiVideo = (function () {
  'use strict';
  const L = () => window.LumiPainel;                 // só existe depois que o painel.js carrega
  const e = t => L().esc(t), brl = v => L().brl(v), $ = id => L().$(id), q = s => $('sheetIn').querySelector(s);
  const dados = () => (L().me() || {}).videochamada || null;
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const sem = d => DIAS[new Date(d + 'T12:00:00Z').getUTCDay()], maiusc = s => s.charAt(0).toUpperCase() + s.slice(1);
  const curto = (d, h) => sem(d) + ', ' + d.slice(8) + '/' + d.slice(5, 7) + ', às ' + h;
  const naData = (d, h) => (/^(s.bado|domingo)/.test(sem(d)) ? 'no ' : 'na ') + curto(d, h);
  const longo = d => maiusc(sem(d)) + ', ' + Number(d.slice(8)) + ' de ' + MESES[Number(d.slice(5, 7)) - 1];
  const tempo = m => { const h = Math.floor(m / 60), r = m % 60; return !h ? r + ' minutos' : !r ? h + (h === 1 ? ' hora' : ' horas') : h + ' h ' + r + ' min'; };
  const erro = x => { if (x.tipo !== 'sessao') L().toast(x.message || 'Algo deu errado. Tente de novo.', 5000); };
  const X = 'M6 6l12 12M18 6 6 18';
  // E = o que está sendo escolhido: { modo:'remarcar'|'comprar', id, dias, data, hora, assunto, todos, recado }
  let E = null, PIX = null, visto = false, tentativas = 0;

  function estilo() {
    if (document.getElementById('vzCss')) return;
    const s = document.createElement('style'); s.id = 'vzCss';
    s.textContent = '.sheet.centro{align-items:center;padding:16px}.sheet.centro .in{border-radius:24px;max-width:460px;padding:24px}.sheet.centro .in::before{display:none}' +
      '.vz-t{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.vz-t h3{font-size:22px;margin:0}' +
      '.vz-card{background:radial-gradient(120% 140% at 100% 0%,color-mix(in srgb,var(--gold) 28%,var(--night)) 0%,var(--night) 55%);color:#cfc9d6;border-radius:18px;padding:18px;margin:14px 0;font-size:14.5px}' +
      '.vz-card b{display:block;font:700 38px/1.15 Outfit,sans-serif;letter-spacing:-.02em;color:#f1c75e}' +
      '.vz-p{margin:0 0 16px;color:var(--mute);font-size:15px}.vz-meio .btn,.vz-meio .go{width:100%;min-height:50px}.vz-meio .go+.btn{margin-top:10px}' +
      '.vz-ds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:16px}.vz-ds button,.vz-hs button{border:1.5px solid var(--line);background:var(--card);border-radius:16px;color:var(--ink)}' +
      '.vz-ds button{padding:9px 0;font-size:13.5px;line-height:1.3}.vz-ds b{display:block;font:700 20px/1.2 Outfit,sans-serif}.vz-ds [aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--bg)}' +
      '.vz-q{display:block;font-weight:600;margin-top:14px}.vz-hs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}' +
      '.vz-hs button{min-height:50px;border-radius:14px;background:var(--gbg);border-color:color-mix(in srgb,var(--green) 40%,transparent);color:var(--green);font:600 17px Outfit,sans-serif}.vz-hs [aria-pressed=true]{background:var(--green);border-color:var(--green);color:var(--card)}' +
      '.vz-nota{margin:14px 0 0;padding:12px 14px;border-radius:14px;background:var(--soft);font-size:14.5px;line-height:1.5}.vz-nota.ruim{background:var(--rbg);color:var(--red)}' +
      '.vz-lista{display:grid;gap:12px;margin:16px 0 0;padding:0;list-style:none;font-size:15px;line-height:1.45}.vz-lista li{display:flex;gap:10px}.vz-lista li::before{content:"✓";flex:none;color:var(--green);font-weight:700}';
    document.head.append(s);
  }
  const folha = html => { estilo(); L().abrirSheet(html); $('sheetIn').scrollTop = 0; };
  const guardar = v => { if (v && L().me()) { L().me().videochamada = v; ajustes(); } };
  const linkZap = msg => 'https://api.whatsapp.com/send?phone=' + e((dados() || {}).whatsapp || '') + '&text=' + encodeURIComponent(msg);

  // ---------- 1. Aviso ao abrir ----------
  const LS = { ler: k => { try { return localStorage.getItem(k) || ''; } catch (x) { return ''; } }, por: (k, v) => { try { localStorage.setItem(k, v); } catch (x) { /* sem espaço */ } } };
  /** Muda quando ela remarca, e de novo no dia: assim o aviso volta a aparecer. */
  const marca = v => [v.id, v.data, v.hora, v.data === L().hoje() ? 'hoje' : ''].join('|');
  function aoAbrir() {
    const v = dados();
    if (visto || !v) return;
    const m = v.marcada, x = v.escolher;
    if (!(m && LS.ler('lumi_video_ok') !== marca(m)) && !(x && !m && LS.ler('lumi_video_depois') !== x.id + L().hoje())) return;
    // Outra janela aberta (mensalidade, foto, atendimento): espera ela fechar
    if ($('vApp').hidden || !$('sheet').hidden || !$('carregando').hidden || document.querySelector('dialog[open],.jan:not([hidden])')) { if (tentativas++ < 12) setTimeout(aoAbrir, 5000); return; }
    visto = true;
    if (m) mostrarMarcada(); else mostrarEscolher();
  }
  function mostrarMarcada() {
    const v = dados(), m = v.marcada;
    folha('<div class="vz-meio"><div class="vz-t"><h3>Você tem uma videochamada marcada</h3><button class="ico" type="button" data-fechar aria-label="Fechar"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="' + X + '"/></svg></button></div>' +
      '<div class="vz-card">' + (m.data === L().hoje() ? 'Hoje, ' + e(longo(m.data)).toLowerCase() : e(longo(m.data))) + '<b>' + e(m.hora) + '</b>' + tempo(m.duracao) + ', com o criador do Lumi</div>' +
      '<p class="vz-p">A gente chama você por vídeo no WhatsApp, pelo perfil do Lumi Agenda. Deixe as suas dúvidas anotadas.' + (m.pode_remarcar ? '' : ' Como faltam menos de ' + v.remarcar_ate + ' horas, para trocar o horário fale com a gente.') + '</p>' +
      '<button class="go" type="button" data-ok>Combinado</button>' +
      (m.pode_remarcar ? '<button class="btn" type="button" data-remarcar>Preciso remarcar</button>' : '<a class="btn" target="_blank" rel="noopener" href="' + linkZap('Oi! Preciso falar sobre a minha videochamada de ' + curto(m.data, m.hora) + '.') + '">Falar no WhatsApp</a>') + '</div>');
    q('[data-ok]').onclick = () => { LS.por('lumi_video_ok', marca(m)); L().fecharSheet(); };
    if (q('[data-remarcar]')) q('[data-remarcar]').onclick = () => escolher('remarcar', m.id);
  }
  function mostrarEscolher() {
    const x = dados().escolher;
    folha('<div class="vz-meio"><div class="vz-t"><h3>' + (x.faltou ? 'Vamos remarcar a sua videochamada?' : 'Escolha o horário da sua videochamada') + '</h3></div><p class="vz-p" style="margin-top:10px">' +
      (x.faltou ? 'A gente não conseguiu falar com você no horário marcado. Escolha outro, sem pagar de novo.' : x.valor > 0 ? 'O pagamento já está feito. Falta só escolher o dia e a hora.' : 'Ela é um presente do seu cupom. Falta só escolher o dia e a hora.') + '</p>' +
      '<button class="go" type="button" data-ir>Escolher horário</button><button class="btn" type="button" data-depois>Agora não</button></div>');
    q('[data-ir]').onclick = () => escolher('remarcar', x.id);
    q('[data-depois]').onclick = () => { LS.por('lumi_video_depois', x.id + L().hoje()); L().fecharSheet(); };
  }

  // ---------- 2. Escolher o horário ----------
  async function escolher(modo, id, recado) {
    L().carregando(true, 'Buscando os horários...');
    try {
      const r = await L().api('videoHorarios', id ? { id: id } : {}), antes = E && E.modo === modo ? E : {};
      if (r.valor && (dados() || {}).venda) { dados().venda.valor = r.valor; ajustes(); }   // o preço mudou no Master com o painel aberto
      E = { modo: modo, id: id || '', dias: r.dias, duracao: r.duracao, tolerancia: r.tolerancia, data: antes.data || '', hora: antes.hora || '', assunto: antes.assunto || '', todos: !!antes.todos, recado: recado || '' };
      const d = E.dias.find(z => z.data === E.data);
      if (!d) { E.data = E.dias.length ? E.dias[0].data : ''; E.hora = ''; } else if (d.horas.indexOf(E.hora) < 0) E.hora = '';
      L().carregando(false);
      desenharHorarios();
    } catch (x) { L().carregando(false); erro(x); }
  }
  function desenharHorarios() {
    const compra = E.modo === 'comprar', d = E.dias.find(z => z.data === E.data), m = (dados() || {}).marcada;
    if (E.dias.findIndex(z => z.data === E.data) >= 8) E.todos = true;
    const rol = $('sheet').hidden || !q('.vz-ds') ? 0 : $('sheetIn').scrollTop;
    folha('<h3>' + (compra || !m ? 'Escolha o seu horário' : 'Escolha o novo horário') + '</h3><p class="hint">' + maiusc(tempo(E.duracao)) + ' com o criador e desenvolvedor do Lumi.' + (E.tolerancia ? ' Se passar um pouco, tudo bem: tem até ' + E.tolerancia + ' minutos de tolerância.' : '') + '</p>' +
      (E.recado ? '<p class="vz-nota ruim" role="alert">' + e(E.recado) + '</p>' : '') +
      (!E.dias.length ? '<p class="vz-nota">Os horários desta semana acabaram. Fale com a gente pelo WhatsApp que encaixamos você.</p>' :
        '<div class="vz-ds">' + (E.todos ? E.dias : E.dias.slice(0, 8)).map(z => '<button type="button" data-dia="' + z.data + '" aria-pressed="' + (z.data === E.data) + '">' + maiusc(sem(z.data).slice(0, 3)) + '<b>' + z.data.slice(8) + '</b>' + MESES[Number(z.data.slice(5, 7)) - 1].slice(0, 3) + '</button>').join('') + '</div>' +
        (!E.todos && E.dias.length > 8 ? '<button type="button" class="lnk" data-mais>Ver mais dias</button>' : '') +
        '<span class="vz-q">' + e(longo(d.data)) + '</span><div class="vz-hs">' + d.horas.map(h => '<button type="button" data-hora="' + h + '" aria-pressed="' + (h === E.hora) + '">' + h + '</button>').join('') + '</div>' +
        (compra ? '<label class="cpx-mail">Sobre o que você quer falar? (opcional)<textarea class="inp" id="vzAssunto" maxlength="300" rows="3" style="height:auto;padding:12px 14px;font-weight:400" placeholder="Ex.: usar as artes, finanças, uma ideia para o app">' + e(E.assunto) + '</textarea></label>' : '')) +
      '<div class="acts">' + (!E.dias.length ? '<a class="go" style="text-decoration:none" target="_blank" rel="noopener" href="' + linkZap('Oi! Quero marcar a minha videochamada e não achei horário.') + '">Falar no WhatsApp</a>'
        : '<button class="go" type="button" data-ok' + (E.hora ? '' : ' disabled') + '>' + (!E.hora ? 'Escolha a hora' : compra ? 'Continuar' : 'Confirmar ' + curto(E.data, E.hora)) + '</button>') + '<button class="lnk" type="button" data-fechar>Fechar</button></div>');
    $('sheetIn').scrollTop = rol;
    const le = () => { if ($('vzAssunto')) E.assunto = $('vzAssunto').value.trim(); };
    $('sheetIn').querySelectorAll('[data-dia]').forEach(b => { b.onclick = () => { le(); E.data = b.dataset.dia; E.hora = ''; desenharHorarios(); }; });
    $('sheetIn').querySelectorAll('[data-hora]').forEach(b => { b.onclick = () => { le(); E.hora = b.dataset.hora; desenharHorarios(); }; });
    if (q('[data-mais]')) q('[data-mais]').onclick = () => { le(); E.todos = true; desenharHorarios(); };
    if (q('[data-ok]')) q('[data-ok]').onclick = () => { le(); E.recado = ''; if (compra) pagar(); else remarcar(); };
  }
  async function remarcar() {
    L().carregando(true, 'Salvando...');
    try {
      const r = await L().api('videoRemarcar', { id: E.id, data: E.data, hora: E.hora });
      guardar(r.videochamada); visto = true;
      if (r.videochamada.marcada) LS.por('lumi_video_ok', marca(r.videochamada.marcada));
      L().carregando(false);
      folha('<div class="fim"><div class="ok">✓</div><h3>Horário marcado!</h3><p class="hint">' + maiusc(curto(E.data, E.hora)) + '. A gente chama você por vídeo no WhatsApp.</p></div><div class="acts"><button class="go" type="button" data-fechar>Combinado</button></div>');
      E = null;
    } catch (x) {
      L().carregando(false);
      if (x.tipo === 'horario') return escolher(E.modo, E.id, x.message);
      erro(x);
    }
  }

  // ---------- 3. Comprar em Ajustes ----------
  function ajustes() {
    const b = document.getElementById('btVideo'), v = dados();
    if (!b) return;
    b.hidden = !v || !(v.marcada || v.escolher || (v.venda && v.venda.tem_horario));
    if (!b.hidden) $('rVideo').textContent = v.marcada ? maiusc(curto(v.marcada.data, v.marcada.hora)) : v.escolher ? 'Falta escolher o horário' : tempo(v.venda.duracao) + ' para tirar dúvidas · ' + brl(v.venda.valor);
  }
  function abrir() {
    const v = dados();
    if (!v) return;
    if (v.marcada) return mostrarMarcada();
    if (v.escolher) return mostrarEscolher();
    const o = v.venda;
    folha('<h3>Videochamada com o criador do Lumi</h3><p class="hint">' + maiusc(tempo(o.duracao)) + ' só sua, por <b>' + brl(o.valor) + '</b>. É um pagamento só e não muda a sua mensalidade.</p>' +
      '<ul class="vz-lista"><li>Tire as suas dúvidas e aprenda a usar cada função, na prática.</li><li>Dá para compartilhar a tela do celular e resolver na hora.</li><li>Tem uma ideia para o aplicativo? Traga. Se for possível e fizer sentido para o Lumi, ela vira atualização.</li></ul>' +
      '<p class="vz-nota">Chamamos você por <b>vídeo no WhatsApp</b>, pelo perfil do Lumi Agenda. Dá para remarcar até ' + v.remarcar_ate + ' horas antes.</p>' +
      '<div class="acts"><button class="go" type="button" data-ok>Escolher o horário</button><button class="lnk" type="button" data-fechar>Fechar</button></div>');
    q('[data-ok]').onclick = () => escolher('comprar');
  }
  const preco = () => ((dados() || {}).venda || {}).valor;
  const temCartao = () => !!(L().me().cartao_chave && window.LumiCartao);
  const pedido = (forma, email, cartao) => Object.assign({ data: E.data, hora: E.hora, assunto: E.assunto, valor: preco(), email: email || '' }, cartao ? { cartao: cartao } : { forma: forma });
  function pagar() {
    folha('<h3>Como você quer pagar?</h3><p class="hint">Videochamada ' + e(naData(E.data, E.hora)) + '</p><div class="vz-nota" style="font-size:16px">Total: <b>' + brl(preco()) + '</b>, uma vez só</div>' +
      '<div class="acts"><button class="go" type="button" data-pix>Pagar no Pix</button>' + (temCartao() ? '<button class="btn" type="button" data-cartao>Cartão de crédito</button>' : '') + '<button class="lnk" type="button" data-voltar>Trocar o horário</button></div>');
    q('[data-pix]').onclick = () => pagarPix();
    if (q('[data-cartao]')) q('[data-cartao]').onclick = () => pagarCartao();
    q('[data-voltar]').onclick = () => desenharHorarios();
  }
  function pedirEmail(forma, msg) {
    folha('<h3>Só falta um e-mail</h3><p class="hint">O Mercado Pago pede um e-mail para o pagamento. Pode ser o seu e-mail de sempre.</p><label class="cpx-mail">Seu e-mail<input class="inp" id="vzEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" placeholder="voce@email.com"></label>' +
      '<p class="err" id="vzErro" role="alert">' + e(msg || '') + '</p><div class="acts"><button class="go" type="button" data-ok>Continuar</button><button class="lnk" type="button" data-voltar>Voltar</button></div>');
    const ir = () => { const m = $('vzEmail').value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(m)) { $('vzErro').textContent = 'Confira o e-mail.'; return; } if (forma === 'pix') pagarPix(m); else pagarCartao(m); };
    q('[data-ok]').onclick = ir; q('[data-voltar]').onclick = pagar; $('vzEmail').onkeydown = ev => { if (ev.key === 'Enter') ir(); };
    $('vzEmail').focus();
  }
  function falhou(x, forma, email) {
    if (x.tipo === 'horario') return void escolher('comprar', '', x.message);
    if (x.tipo === 'precisa_email') return pedirEmail(forma, email ? x.message : '');
    erro(x);
  }
  async function pagarPix(email) {
    pararPix();
    L().carregando(true, 'Gerando o seu Pix...');
    try {
      const r = await L().api('videoPagar', pedido('pix', email));
      L().carregando(false);
      if (r.situacao === 'paga') return pago(r);
      mostrarPix(r);
    } catch (x) { L().carregando(false); falhou(x, 'pix', email); }
  }
  function pararPix() { if (PIX) clearTimeout(PIX.timer); PIX = null; }
  function mostrarPix(r) {
    PIX = { id: r.id_compra, voltas: 0, timer: 0 };
    folha('<h3>Pague com Pix</h3><p class="hint">Videochamada ' + e(naData(E.data, E.hora)) + ' · <b>' + brl(r.pix.valor || r.valor) + '</b></p>' +
      '<div class="cpx"><ol><li>Toque em <b>Copiar código Pix</b>.</li><li>No app do banco, escolha <b>Pix copia e cola</b>, cole e pague.</li><li>Volte para cá: a confirmação aparece sozinha.</li></ol>' +
      '<button type="button" class="cpx-copiar" data-copiar>Copiar código Pix</button>' +
      (r.pix.img ? '<div class="cpx-qr"><div><img src="' + e(r.pix.img) + '" alt="QR Code do Pix"></div><p>Pagando por outro celular? Aponte a câmera do app do banco para o QR Code.</p></div>' : '') +
      '<p class="cpx-espera" id="vzStatus" role="status"><span class="cpx-roda" aria-hidden="true"></span><span>Esperando o pagamento. O seu horário fica guardado por 30 minutos.</span></p></div>' +
      '<p class="err" id="vzErro" role="alert"></p><div class="acts"><button class="btn" type="button" data-paguei>Já paguei</button>' + (temCartao() ? '<button class="lnk" type="button" data-cartao>Prefiro cartão de crédito</button>' : '') + '<button class="lnk" type="button" data-fechar>Fechar</button></div>');
    q('[data-copiar]').onclick = async ev => { const b = ev.currentTarget; await L().copiarTexto(r.pix.copia, 'Código Pix copiado ✓'); b.textContent = 'Código copiado ✓ Agora cole no app do banco'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar código Pix'; }, 4000); };
    q('[data-paguei]').onclick = () => perguntarPix(true);
    if (q('[data-cartao]')) q('[data-cartao]').onclick = () => { pararPix(); pagarCartao(); };
    PIX.timer = setTimeout(perguntarPix, 5000);
  }
  async function perguntarPix(tocou) {
    const meu = PIX;
    if (!meu) return;
    clearTimeout(meu.timer);
    if (!document.getElementById('vzStatus')) return pararPix();   // fechou a janela: a baixa continua automática pelo Mercado Pago
    const b = q('[data-paguei]');
    if (tocou === true) { b.disabled = true; b.textContent = 'Conferindo...'; }
    meu.voltas++;
    let recado = '';
    try {
      const r = await L().api('videoConferir', { id_compra: meu.id, leve: tocou !== true && meu.voltas % 6 !== 0 });
      if (PIX !== meu) return;
      if (r.situacao === 'paga') { pararPix(); return pago(r); }
      recado = r.situacao === 'processando' ? 'O Mercado Pago está confirmando. Só mais um instante.' : 'O Pix ainda não chegou. Às vezes leva alguns segundos: esta tela confere sozinha.';
    } catch (x) { if (x.tipo === 'sessao') return pararPix(); recado = x.message; }
    if (PIX !== meu) return;
    if (tocou === true && b.isConnected) { $('vzErro').textContent = recado; b.disabled = false; b.textContent = 'Já paguei'; }
    meu.timer = setTimeout(perguntarPix, document.hidden || meu.voltas > 160 ? 60000 : meu.voltas < 40 ? 5000 : 15000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && PIX) perguntarPix(); });
  function pagarCartao(email) {
    const para = email || L().me().estabelecimento.email || '';
    if (!para) return pedirEmail('cartao');
    pararPix();
    folha('<h3>Pague com cartão de crédito</h3><p class="hint">Videochamada ' + e(naData(E.data, E.hora)) + ' · <b>' + brl(preco()) + '</b> à vista, uma cobrança só.</p><div id="vzCartao" style="margin-top:14px"></div>' +
      '<div class="acts"><button class="btn" type="button" data-pix>Pagar no Pix</button><button class="lnk" type="button" data-fechar>Fechar</button></div>');
    q('[data-pix]').onclick = () => pagarPix(email);
    let compra = '';
    const t = document.documentElement.dataset.theme, escuro = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    L().guardarCartao(window.LumiCartao.montar({
      el: $('vzCartao'), chave: L().me().cartao_chave, valor: Number(preco()), email: para, escuro: escuro,
      enviar: async cartao => {
        try { const r = await L().api('videoPagar', pedido('', email, cartao)); compra = r.id_compra || compra; return r; }
        catch (x) { if (x.tipo === 'horario' || x.tipo === 'precisa_email') setTimeout(() => falhou(x, 'cartao', email), 0); throw x; }
      },
      conferir: () => L().api('videoConferir', { id_compra: compra, cartao: true }),
      ocupado: sim => { const b = q('[data-pix]'); if (b) b.hidden = sim; },   // cobrança em andamento: sem Pix ao lado, para não pagar duas vezes
      aoPagar: r => { L().guardarCartao(null); pago(r); },
      semCartao: msg => { L().guardarCartao(null); if (document.getElementById('vzCartao')) $('vzCartao').innerHTML = '<p class="hint">' + e(msg) + ' Você pode pagar no Pix, aqui embaixo.</p>'; }
    }));
  }
  function pago(r) {
    guardar(r.videochamada); visto = true;
    const v = dados() || {}, m = v.marcada;
    if (!m && v.escolher) { E = null; return mostrarEscolher(); }   // o Pix demorou e o horário foi para outra pessoa: ela escolhe outro, já pago
    if (m) LS.por('lumi_video_ok', marca(m));
    const quando = m ? naData(m.data, m.hora) : '';
    folha('<div class="fim"><div class="ok">✓</div><h3>Videochamada marcada!</h3><p class="hint">Pagamento aprovado' + (quando ? '. É ' + e(quando) : '') + '. Avise a gente no WhatsApp, a mensagem já vai pronta.</p></div>' +
      '<div class="acts"><a class="btn wa" target="_blank" rel="noopener" style="min-height:52px" href="' + e(r.link_lumi || linkZap('Oi! Acabei de pagar a videochamada' + (quando ? ' marcada ' + quando : '') + '.')) + '">Enviar no WhatsApp</a><button class="btn" type="button" data-fechar>Fechar</button></div>');
    E = null;
  }

  return { aoAbrir: () => setTimeout(aoAbrir, 700), ajustes: ajustes, abrir: abrir };
})();
