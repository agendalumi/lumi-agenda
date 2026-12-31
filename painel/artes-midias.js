/**
 * LUMI AGENDA – artes-midias.js
 * As mídias do portfólio. Vem logo DEPOIS do artes.js:
 *   <script src="artes.js"></script>
 *   <script src="artes-midias.js"></script>
 *
 * Cada mídia tem: id, grupo, nome, dica (quando postar), chao (fundo 1, 2 ou 3),
 * campos (o que a dona pode mudar), ex (exemplo) e desenhar(C, d, pagina).
 * Os exemplos daqui são os de cílios. Os de depilação e estética ficam em
 * ../modelos/nichos.js (midias) e entram com o LumiArtes.usarNicho(nicho).
 */
(function () {
  'use strict';
  const L = window.LumiArtesBase, { mix, alfa, sobre, B, pilha, moldura, foto, forma, veu, topo, rodape, cilios, desenho, icone, estrelas, sorteio } = L;

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const pad = n => String(n).padStart(2, '0');
  const dma = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); };
  const dm = s => { const d = dma(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  const sem = s => DIAS[dma(s).getDay()];
  const reais = v => { const n = Number(v) || 0; return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  const dur = m => { m = Number(m) || 0; return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : '') : m + ' min'; };
  const linhasTxt = v => Array.isArray(v) ? v : String(v || '').split('\n').map(x => x.trim()).filter(Boolean);

  /** Enfeites das promoções no azul-petróleo: moldura do número, brilhos dourados e corações. */
  function festa(C, x, y, w, h) { const g = C.g, A = window.LumiAzul, o = '#f6dda6'; C.ret(x, y, w, h, 34, null, '#ffffff', 3.5); [[x - 44, y + h * .3, 26], [x - 74, y + h * .62, 13], [x + w + 46, y + h * .2, 16], [x + w * .12, y - 34, 15], [x + w * .9, y + h + 30, 20]].forEach(b => A.brilho(g, b[0], b[1], b[2], b[2] > 18 ? o : '#ffffff')); g.save(); g.translate(x + w + 4, y + h * .66); g.rotate(.16); g.fillStyle = C.T.fundo; g.fillRect(-10, -46, 20, 92); icone(C, 'coracao', 0, 0, 104, '#ffffff', 1.1); g.restore(); }
  /** Folha, coração, lótus e brilho, separados por fios. */
  function selosAzul(C, y) { const W = C.W; ['folha', 'coracao', 'lotus', 'brilho'].forEach((k, i) => { icone(C, k, W / 2 + (i - 1.5) * 170, y, 62, '#ffffff', 1.3); if (i) { C.g.fillStyle = 'rgba(255,255,255,.5)'; C.g.fillRect(W / 2 + (i - 2) * 170 - 1, y - 34, 2, 68); } }); }
  /** Número grande: dourado com sombra no azul-petróleo, na cor do texto nos outros. */
  function numerao(C, t, x, y, px, alto) { if (!C.az) { C.txt(t, x, y, 'num', px, C.T.tinta); return; } C.sombra(22, 12, .35, () => C.txt(t, x, y, 'num', px, C.ouro(y - alto, alto))); }

  const raioC = C => C.m === 'luxo' || C.m === 'editorial' ? 0 : C.M.canto;
  function cartao(C, x, y, w, h, cor) { const { T, m } = C; C.sombra(44, 18, m === 'editorial' ? 0 : .16, () => C.ret(x, y, w, h, raioC(C), cor || T.cartao)); if (m === 'luxo') C.ret(x, y, w, h, 0, null, C.brilhante(x, w, T.accC), 2); }
  /** Fio de separação no jeito de cada modelo. */
  function fio(C, x, y, w, cor) { C.g.fillStyle = cor || C.T.linha; C.g.fillRect(x, y - 1, w, C.m === 'editorial' ? 2.5 : 2); }
  /** Selo redondo com ícone. */
  function selo(C, k, x, y, r, cheio, cor) { const c = cor || C.T.acc; C.g.beginPath(); C.g.arc(x, y, r, 0, 7); if (cheio) { C.g.fillStyle = c; C.g.fill(); } else { C.g.strokeStyle = c; C.g.lineWidth = 2.5; C.g.stroke(); } icone(C, k, x, y, r * 1.12, cheio ? sobre(c) : c, 1.6); }
  /** Cabeçalho de duas letras: uma linha na letra cursiva e outra na letra forte. A ordem muda por modelo. */
  function dupla(C, a, b, px, o) { o = o || {}; return [a && B.scr(a, px * .74, { cor: o.corA, lh: .98 }), B.tit(b, px, { cor: o.corB, lin: o.lin || 3 })]; }
  const alt = (C, s, f) => C.story ? s : f;
  /** Texto sobre foto: sempre claro, com a cor de destaque clareada. */
  const claroFoto = C => mix(C.op.paleta[1] || C.op.paleta[0], '#ffffff', C.m === 'moderno' ? 0 : .5);

  /** O que muda na mídia conforme o tipo do studio (na lash fica vazio: valem os textos daqui). */
  const doNicho = C => { const N = window.LumiNichos, k = C.S && C.S.nicho; return N && N.valido(k) ? N.de(k).midias : {}; };

  const M = [];
  const nova = m => M.push(m);

  // ===============================================================
  // GRUPO 1 – Encher a agenda
  // ===============================================================
  nova({ id: 'mes', grupo: 'agenda', nome: 'Agenda do mês aberta', dica: 'Poste no dia em que você liberar o mês novo.', chao: 2, cta: 'Agende pelo link na bio',
    campos: [['mes', 'Mês', 'month'], ['dias', 'Dias com horário (separe por vírgula)', 'text']],
    ex: { mes: '2027-01', dias: '5,6,7,8,9,12,13,14,16,19,20,21,22,23,26,27,28,29,30' },
    desenhar(C, d) {
      const { T } = C, a = C.area(1), p = String(d.mes).split('-').map(Number), n = new Date(p[0], p[1], 0).getDate(), ini = new Date(p[0], p[1] - 1, 1).getDay(), livres = String(d.dias).split(/[^\d]+/).map(Number), sems = Math.ceil((n + ini) / 7);
      const hCal = alt(C, 720, 540); pilha(C, dupla(C, 'agenda aberta', MESES[p[1] - 1], alt(C, 210, 160), { lin: 1 }), { x: a.x, y: a.y, w: a.w, h: a.h - hCal - alt(C, 60, 30) }, 'meio');
      const y = a.y + a.h - hCal; cartao(C, a.x, y, a.w, hCal); const px = 44, cw = (a.w - 2 * px) / 7, ch = (hCal - alt(C, 150, 112)) / sems, y0 = y + alt(C, 112, 84);
      'DSTQQSS'.split('').forEach((l, i) => C.txt(l, a.x + px + cw * (i + .5), y + alt(C, 78, 60), 'caps', 28, T.suaveC, 'center'));
      const r = Math.min(cw, ch) * .43;
      for (let i = 1; i <= n; i++) { const c = (i + ini - 1) % 7, l = Math.floor((i + ini - 1) / 7), x = a.x + px + cw * (c + .5), yy = y0 + ch * (l + .5), on = livres.indexOf(i) >= 0;
        if (on) { if (C.m === 'editorial' || C.m === 'luxo') { C.g.fillStyle = T.accC; C.g.fillRect(x - r, yy - r, 2 * r, 2 * r); } else C.ret(x - r, yy - r, 2 * r, 2 * r, C.m === 'moderno' ? 16 : r, T.accC); }
        C.txt(i, x, yy + r * .34, 'forte', r * .98, on ? sobre(T.accC) : alfa(T.tintaC, .34), 'center'); }
    } });

  nova({ id: 'semana', grupo: 'agenda', nome: 'Horários da semana', dica: 'Toda segunda de manhã.', chao: 1, cta: 'Agende pelo link na bio',
    campos: [['dias', 'Dias e horários (um dia por linha)', 'area']],
    ex: { dias: '2027-01-12 09:00 10:30 14:00 16:30\n2027-01-13 11:00 15:30\n2027-01-14 09:00 13:30 17:00\n2027-01-15 10:00 14:30 16:00 18:00\n2027-01-16 09:30 11:00' },
    desenhar(C, d) {
      const { T, g } = C, a = C.area(1), L0 = linhasTxt(d.dias).slice(0, alt(C, 6, 5)).map(l => { const p = l.split(/\s+/); return { d: p[0], h: p.slice(1) }; });
      const ht = alt(C, 270, 200); pilha(C, dupla(C, 'horários da', 'semana', alt(C, 170, 128), { lin: 1 }), { x: a.x, y: a.y, w: a.w, h: ht }, 'topo');
      const y0 = a.y + ht + alt(C, 36, 14), hl = Math.min(190, (a.h - ht - alt(C, 36, 14)) / L0.length), sobra = (a.h - ht - alt(C, 36, 14) - hl * L0.length) / 2;
      L0.forEach((x, i) => { const y = y0 + sobra + hl * i, yc = y + hl / 2; if (i) fio(C, a.x, y, a.w); else fio(C, a.x, y, a.w, T.acc);
        const n = pad(dma(x.d).getDate()); C.txt(n, a.x, yc + hl * .22, 'num', C.cabe(n, 'num', hl * .62, 126), C.brilhante(a.x, 130), 'left'); C.txt(sem(x.d), a.x + 150, yc + 12, 'forte', 36, T.tinta);
        const max = 4, hs = x.h.length <= max ? x.h : Array.from({ length: max }, (q, j) => x.h[Math.round(j * (x.h.length - 1) / (max - 1))]), xh = a.x + 360, wt = a.w - 360, sl = wt / max;
        hs.forEach((h, j) => { const xx = a.x + a.w - sl * (hs.length - j) + sl; C.txt(h, xx, yc + 13, 'forte', 40, T.tinta, 'right'); });
        if (x.h.length > max) C.txt('e mais ' + (x.h.length - max), a.x + a.w, yc + 52, 'txt', 26, T.suave, 'right'); });
      fio(C, a.x, y0 + sobra + hl * L0.length, a.w);
    } });

  nova({ id: 'vago', grupo: 'agenda', nome: 'Abriu um horário', dica: 'Na hora em que alguém cancelar.', chao: 3, cta: 'Garantir meu horário', foto: 1,
    chaoM: { luxo: 1 }, campos: [['quando', 'Dia', 'text'], ['hora', 'Hora', 'text'], ['servico', 'Serviço', 'text']], ex: { quando: 'Hoje', hora: '15:30', servico: 'Volume brasileiro' },
    desenhar(C, d) {
      const { T, g, W, H } = C, hf = H * alt(C, .52, .47); g.save(); g.beginPath(); g.rect(0, 0, W, hf); g.clip(); foto(C, 0, 0, 0, W, hf, { fy: .4 }); g.restore();
      veu(C, hf * .5, hf, 1, T.fundo); veu(C, hf * .42, 0, .72, C.az ? '#03343d' : '#120c0a'); const em = g.createLinearGradient(0, hf, 0, H * .82); em.addColorStop(0, T.fundo); em.addColorStop(1, alfa(T.fundo, 0)); g.fillStyle = em; g.fillRect(0, hf - 1, W, H * .82 - hf);
      const y1 = hf, a = C.area(1); C.sobreFoto = 1; const px = C.cabe(d.hora, 'num', alt(C, 400, 300), W - 2 * C.mg);
      const esq = C.esq, xc = esq ? C.mg : W / 2; const yb = y1 + px * alt(C, .5, .42);
      C.txt(d.hora, xc, yb, 'num', px, T.tinta, esq ? 'left' : 'center');
      pilha(C, [B.scr('abriu um horário', alt(C, 104, 84)), B.esp(14), B.forte([d.quando, d.servico].filter(Boolean).join(' · '), 46)], { x: C.mg, y: yb + 30, w: W - 2 * C.mg, h: a.y + a.h - yb - 20 }, 'meio');
    }, claroTopo: 1 });

  nova({ id: 'promo', grupo: 'agenda', nome: 'Promoção da data', dica: 'De 7 a 10 dias antes da data.', chao: 2, cta: 'Quero aproveitar',
    campos: [['titulo', 'Título', 'text'], ['pct', 'Desconto (%)', 'number'], ['servico', 'Vale para', 'text'], ['ate', 'Válido até', 'date']], ex: { titulo: 'Dia das Mães', pct: 15, servico: 'em todos os serviços', ate: '2027-05-09' },
    desenhar(C, d) {
      const { T, g, W } = C, a = C.area(1), hc = alt(C, 250, 190); // canhoto do cupom
      const yT = a.y + a.h - hc; const tt = pilha(C, [B.scr(d.titulo, alt(C, 150, 112), { lin: 2 })], { x: a.x, y: a.y, w: a.w, h: alt(C, 290, 180) }, 'topo');
      const n = String(d.pct), px = Math.min(C.cabe(n + '%', 'num', 900, a.w + 60), (yT - tt.y1 - alt(C, 90, 40) - (C.az ? alt(C, 230, 130) : 0)) / (C.M.num[1] * .84), C.az ? 560 / C.M.num[1] : 9999); const w = C.larg(n, 'num', px), wp = C.larg('%', 'num', px * .5), x = C.esq ? a.x - px * .03 : W / 2 - (w + wp) / 2;
      const alto = px * C.M.num[1] * .7, yb = tt.y1 + (yT - tt.y1) / 2 + alto / 2 - alt(C, C.az ? 70 : 14, C.az ? 0 : 6);
      if (C.az) festa(C, x - 56, yb - alto - 48, w + wp + 120, alto + 96);
      numerao(C, n, x, yb, px, alto); numerao(C, '%', x + w + 8, yb - alto + px * .5 * C.M.num[1] * .7, px * .5, px * .5 * C.M.num[1] * .7); C.txt('off', x + w + 14, yb, 'scr', px * .3, T.acc);
      if (C.az && C.story) selosAzul(C, yT - 66);
      cupom(C, a.x, yT, a.w, hc, d.servico, 'Válido até ' + dm(d.ate));
    } });
  function cupom(C, x, y, w, h, t1, t2) { // cartão com recorte de ingresso
    const { g, T } = C, r = 26, xd = x + w * .68; C.sombra(40, 16, .18, () => { g.fillStyle = T.cartao; g.beginPath(); const q = raioC(C) ? 24 : 0; g.moveTo(x + q, y); g.lineTo(xd - r, y); g.arc(xd, y, r, Math.PI, 0, true); g.lineTo(x + w - q, y); g.quadraticCurveTo(x + w, y, x + w, y + q); g.lineTo(x + w, y + h - q); g.quadraticCurveTo(x + w, y + h, x + w - q, y + h); g.lineTo(xd + r, y + h); g.arc(xd, y + h, r, 0, Math.PI, true); g.lineTo(x + q, y + h); g.quadraticCurveTo(x, y + h, x, y + h - q); g.lineTo(x, y + q); g.quadraticCurveTo(x, y, x + q, y); g.closePath(); g.fill(); });
    g.save(); g.setLineDash([3, 14]); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = alfa(T.tintaC, .35); g.beginPath(); g.moveTo(xd, y + r + 18); g.lineTo(xd, y + h - r - 10); g.stroke(); g.restore();
    let pt = 46, ls = C.linhas(t1, 'forte', pt, w * .68 - 100); while (ls.length * pt * 1.25 > h - 50 && pt > 20) { pt -= 2; ls = C.linhas(t1, 'forte', pt, w * .68 - 100); } ls.forEach((l, i) => C.txt(l, x + 48, y + h / 2 + pt * .34 + (i - (ls.length - 1) / 2) * pt * 1.22, 'forte', C.cabe(l, 'forte', pt, w * .68 - 90), T.tintaC));
    const p = t2.split(/ (?=\S+$)/); C.txt(p[0], xd + (x + w - xd) / 2, y + h / 2 - 28, 'txt', 30, T.suaveC, 'center'); C.txt(p[1] || '', xd + (x + w - xd) / 2, y + h / 2 + 42, 'num', 60, T.accC, 'center');
  }

  nova({ id: 'cardapio', grupo: 'agenda', nome: 'Tabela de serviços', dica: 'Fixe no perfil e nos destaques.', chao: 1, cta: 'Agende pelo link na bio',
    campos: [['itens', 'Serviços (nome; minutos; preço)', 'area']], ex: { itens: 'Design de sobrancelha; 40; 45\nDesign com henna; 50; 60\nBrow lamination; 60; 110\nLash lifting; 60; 120\nVolume brasileiro; 135; 140\nVolume russo; 150; 190' },
    /* até 7 serviços por imagem; com mais, divide por igual em várias */
    paginas: d => Math.max(1, Math.ceil(linhasTxt(d.itens).length / 7)),
    desenhar(C, d, p, np) {
      const td = linhasTxt(d.itens), por = Math.ceil(td.length / (np || 1)), { T, g } = C, a = C.area(1), it = td.slice((p || 0) * por, (p || 0) * por + por).map(l => l.split(';').map(x => x.trim())), ht = alt(C, 330, 200), base = C.m === 'moderno' || C.m === 'aurora' || C.m === 'delicado';
      const t = pilha(C, C.story ? dupla(C, 'nossos', 'serviços', 170, { lin: 1 }) : [B.tit('Serviços', 130, { lin: 1 })], { x: a.x, y: a.y, w: a.w, h: ht }, 'topo'); let y0 = t.y1 + alt(C, 50, 24), h = a.y + a.h - y0, pd = 0;
      if (base) { cartao(C, a.x, y0, a.w, h); pd = 50; } const ti = base ? T.tintaC : T.tinta, su = base ? T.suaveC : T.suave, ac = base ? T.accC : T.acc, hl = (h - (base ? 40 : 0)) / it.length; y0 += base ? 20 : 0;
      it.forEach((s, i) => { const y = y0 + hl * i, yc = y + hl / 2, x = a.x + pd, w = a.w - 2 * pd, px = Math.min(60, hl * .4), pr = reais(s[2]), wp = C.larg(pr, 'num', px * .96); if (i) fio(C, x, y, w, base ? T.linhaC : T.linha);
        const temT = hl > 92 && s[1]; const pn = C.cabe(s[0], base ? 'forte' : 'tit', base ? px * .82 : px, w - wp - 60); const kn = base ? 'forte' : 'tit', p1 = base ? px * .82 : px;
        if (pn < p1 * .72) { // nome comprido: duas linhas em vez de letra miúda
          let p2 = p1 * .74, ls; while ((ls = C.linhas(s[0], kn, p2, w - wp - 60)).length > 2 && p2 > 18) p2 *= .95;
          const um = p2 * 1.12, y1 = yc + (temT ? -um * .5 - 4 : -um * .5 + p2 * .32); ls.forEach((l, j) => C.txt(l, x, y1 + um * j, kn, p2, ti)); if (temT) C.txt(dur(s[1]), x, y1 + um * (ls.length - 1) + 36, 'txt', 27, su); C.txt(pr, x + w, yc + px * .32, 'num', px * .96, ac, 'right'); return;
        }
        C.txt(s[0], x, yc + (temT ? -2 : pn * .32), kn, pn, ti); if (temT) C.txt(dur(s[1]), x, yc + Math.min(42, hl * .3), 'txt', 29, su); C.txt(pr, x + w, yc + px * .32, 'num', px * .96, ac, 'right'); });
    } });

  nova({ id: 'servico', grupo: 'agenda', nome: 'Serviço em destaque', dica: 'Uma vez por semana, um serviço por vez.', chao: 1, cta: 'Quero agendar', foto: 1,
    campos: [['nome', 'Serviço', 'text'], ['texto', 'Descrição', 'area'], ['min', 'Duração (min)', 'number'], ['preco', 'Preço', 'number']],
    ex: { nome: 'Volume brasileiro', texto: 'Fios em formato de Y que preenchem o olhar com leveza e acabamento natural.', min: 135, preco: 140 },
    desenhar(C, d) {
      const { T, W } = C, a = C.area(1);
      const fatos = B.box(120, (x, y, w, h, k) => { const it = [['relogio', dur(d.min)], ['preco', reais(d.preco)]], px = 46 * Math.min(1, k * 1.05, C.story ? 1 : .8), ws = it.map(i => C.larg(i[1], 'forte', px) + 70), tot = ws[0] + ws[1] + alt(C, 70, 34); let xx = C.esq || !C.story ? x : x + w / 2 - tot / 2; it.forEach((i, n) => { icone(C, i[0], xx + 24, y + h * .55, 52, T.acc, 1.7); C.txt(i[1], xx + 66, y + h * .55 + px * .33, 'forte', px, T.tinta); xx += ws[n] + alt(C, 70, 34); }); });
      if (C.story) { const hf = 690, wf = C.m === 'editorial' ? W - C.mg : C.m === 'delicado' || C.m === 'requinte' ? 600 : a.w - 40, x = C.m === 'editorial' ? C.mg : W / 2 - wf / 2; moldura(C, 0, x, a.y + 10, wf, hf); pilha(C, [B.tit(d.nome, 116, { lin: 2 }), B.esp(16), B.par(d.texto, 40, { max: 800 }), B.esp(6), fatos], { x: a.x, y: a.y + hf + 60, w: a.w, h: a.h - hf - 60 }, 'meio'); }
      else { const wf = 420; moldura(C, 0, W - C.mg - wf, a.y + 26, wf, a.h - 60); pilha(C, [B.tit(d.nome, 98, { lin: 3, al: 'left' }), B.esp(20), B.par(d.texto, 36), B.esp(14), fatos], { x: a.x, y: a.y, w: a.w - wf - 60, h: a.h, al: 'left' }, 'meio'); }
    } });

  nova({ id: 'vale', grupo: 'agenda', nome: 'Vale-presente', dica: 'Natal, Dia das Mães, Namorados e aniversários.', chao: 3, cta: 'Quero presentear',
    campos: [['titulo', 'Título', 'text'], ['texto', 'Texto', 'area'], ['valor', 'O que vale', 'text']], ex: { titulo: 'Presenteie com um momento só dela', texto: 'Você escolhe o serviço ou o valor, e eu preparo o vale para entregar.', valor: 'Lash lifting' },
    desenhar(C, d) {
      const { T, W, g } = C, a = C.area(1), w = alt(C, 830, 700), h = w * .6, yc = a.y + h / 2 + alt(C, 70, 30);
      const K = L.cores(C.m, C.op.paleta, C.m === 'luxo' ? 2 : 1), K2 = L.cores(C.m, C.op.paleta, 2), carta = (cx, cy, ang, frente) => { g.save(); g.translate(cx, cy); g.rotate(ang); C.sombra(60, 30, .45, () => C.ret(-w / 2, -h / 2, w, h, raioC(C) ? 30 : 8, frente ? K.fundo : K2.fundo2));
        g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, raioC(C) ? 30 : 8); g.clip(); const l = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); l.addColorStop(0, 'rgba(255,255,255,.28)'); l.addColorStop(.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = l; g.fillRect(-w / 2, -h / 2, w, h);
        if (frente) { // laço de fita na lateral
          const cf = K2.fundo, fx = w / 2 - 120, f = g.createLinearGradient(fx - 34, 0, fx + 34, 0); f.addColorStop(0, mix(cf, '#000000', .28)); f.addColorStop(.35, mix(cf, '#ffffff', .22)); f.addColorStop(.7, cf); f.addColorStop(1, mix(cf, '#000000', .3)); if (C.m === 'luxo') { f.addColorStop(0, '#17110a'); } g.fillStyle = C.m === 'luxo' ? '#1a130b' : f; g.fillRect(fx - 34, -h / 2, 68, h); g.fillRect(-w / 2, 0, 0, 0);
          const cs = C.m === 'luxo' ? '#1a130b' : cf; [[-1], [1]].forEach(([s]) => { const b = g.createLinearGradient(fx, -60, fx + s * 130, 60); b.addColorStop(0, mix(cs, '#000000', .35)); b.addColorStop(.5, mix(cs, '#ffffff', .22)); b.addColorStop(1, mix(cs, '#000000', .1)); g.fillStyle = b; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.beginPath(); g.moveTo(fx, 0); g.bezierCurveTo(fx + s * 40, -95, fx + s * 130, -88, fx + s * 112, -14); g.bezierCurveTo(fx + s * 106, 30, fx + s * 50, 26, fx, 0); g.fill(); g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx + s * 74, 120); g.lineTo(fx + s * 48, 116); g.lineTo(fx + s * 30, 138); g.closePath(); g.fill(); });
          g.shadowBlur = 8; g.fillStyle = mix(cs, '#ffffff', .12); g.beginPath(); g.roundRect(fx - 22, -20, 44, 40, 12); g.fill(); g.shadowBlur = 0;
          const x0 = -w / 2 + 56, wt = w - 56 - 290; C.txt('vale-presente', x0, -h / 2 + 118, 'scr', C.cabe('vale-presente', 'scr', 82, wt), K.acc); const pv = C.cabe(d.valor, 'tit', 84, wt); C.txt(d.valor, x0, 24, 'tit', pv, K.tinta);
          ['Para', 'De'].forEach((t, i) => { const yy = h / 2 - 104 + i * 58; C.txt(t, x0, yy, 'txt', 27, K.suave); g.fillStyle = K.linha; g.fillRect(x0 + 76, yy + 4, wt - 76, 2); }); }
        else desenho(g, C, 0, 0, w * .4, { cor: alfa(K2.tinta, .5), n: 22 });
        g.restore(); g.restore(); };
      carta(W / 2 + 20, yc - 26, .12, 0); carta(W / 2 - 6, yc + 20, -.06, 1);
      const y = yc + h / 2 + alt(C, 90, 60); pilha(C, [B.tit(d.titulo, alt(C, 104, 80), { lin: 3 }), B.esp(20), B.par(d.texto, 40, { max: 800 })], { x: a.x, y, w: a.w, h: a.y + a.h - y }, 'meio');
    } });

  nova({ id: 'amiga', grupo: 'agenda', nome: 'Traga uma amiga', dica: 'Em semanas mais vazias e no Dia do Amigo (20/07).', chao: 1, cta: 'Agendar com uma amiga', foto: 2,
    campos: [['pct', 'Desconto para cada uma (%)', 'number'], ['texto', 'Texto', 'area']], ex: { pct: 15, texto: 'Venham juntas, no mesmo dia, e as duas ganham desconto.' },
    desenhar(C, d) {
      const { T, W, g } = C, a = C.area(1), s = alt(C, 520, 410), y = a.y + 20, x1 = W / 2 - s * .94, x2 = W / 2 - s * .06, y2 = y + alt(C, 200, 40);
      moldura(C, 0, x1, y, s, s * 1.1, { gira: -4 }); g.save(); if (C.m !== 'moderno' && C.m !== 'requinte') { forma(C, x2 - 14, y2 - 14, s + 28, s * 1.1 + 28); g.fillStyle = T.fundo; g.fill(); } g.restore(); moldura(C, 1, x2, y2, s, s * 1.1, { gira: 3 });
      const r = alt(C, 118, 88), sx = W / 2 + (C.story ? -s * .55 : -s * .8), sy = y2 + s * 1.1 - alt(C, 30, 10); C.sombra(30, 12, .25, () => { g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fillStyle = T.acc; g.fill(); }); const tc = sobre(T.acc); C.txt(d.pct + '%', sx, sy + r * .1, 'num', r * .66, tc, 'center'); C.txt('cada uma', sx, sy + r * .46, 'forte', r * .25, tc, 'center');
      const yy = Math.max(sy + r, y2 + s * 1.1) + 20; pilha(C, [B.tit('Traga uma amiga', alt(C, 128, 98), { lin: 2 }), B.esp(12), B.par(d.texto, 42, { max: 780 })], { x: a.x, y: yy, w: a.w, h: a.y + a.h - yy }, 'meio');
    } });

  // ===============================================================
  // GRUPO 2 – Mostrar o seu trabalho
  // ===============================================================
  nova({ id: 'foto', grupo: 'trabalho', nome: 'Resultado do dia', dica: 'Depois de cada atendimento que ficou lindo.', chao: 3, foto: 1,
    campos: [['servico', 'Serviço', 'text'], ['frase', 'Frase', 'text']], ex: { servico: 'Volume brasileiro', frase: 'o resultado de hoje' },
    desenhar(C, d) {
      const { T, W, H, g, m } = C, cl = claroFoto(C); foto(C, 0, 0, 0, W, H, { fx: .42 }); veu(C, H * .22, 0, .62); veu(C, H * .56, H, .86);
      if (m === 'luxo' || m === 'requinte') { g.strokeStyle = C.metal(0, W, cl); g.lineWidth = 2.5; g.strokeRect(46, 46, W - 92, H - 92); }
      const h = alt(C, 330, 260); if (m === 'moderno' || m === 'aurora' || m === 'basico') { const y = H - alt(C, 590, 400); C.ret(C.mg - 20, y, W - 2 * C.mg + 40, h - 10, C.M.canto * 1.3, m === 'moderno' ? T.acc : 'rgba(255,255,255,.93)'); pilha(C, [B.scr(d.frase, 60, { cor: m === 'moderno' ? '#141414' : T.accC }), B.tit(d.servico, 104, { cor: m === 'moderno' ? '#141414' : T.tintaC, lin: 2 })], { x: C.mg + 24, y: y + 20, w: W - 2 * C.mg - 48, h: h - 50, al: 'left' }, 'meio'); }
      else pilha(C, [B.scr(d.frase, 82, { cor: C.M.metal ? C.metal(200, 680, cl) : cl }), B.tit(d.servico, 122, { cor: '#ffffff', lin: 2 })], { x: C.mg, y: H - alt(C, 560, 400), w: W - 2 * C.mg, h }, 'fim');
      C.pe = '#ffffff';
    }, claroTopo: 1 });

  nova({ id: 'mosaico', grupo: 'trabalho', nome: 'Meus trabalhos', dica: 'No fim do mês, com as melhores fotos.', chao: 1, foto: 4,
    campos: [['titulo', 'Título', 'text'], ['sub', 'Linha de cima', 'text']], ex: { titulo: 'Cada olhar é único', sub: 'trabalhos do mês' },
    desenhar(C, d) {
      const { T, W, H, g } = C, gp = C.m === 'editorial' || C.m === 'luxo' ? 10 : 20, r = Math.min(C.M.canto, 34), x0 = alt(C, 46, 46), w = W - 2 * x0, y0 = alt(C, 310, 158), hT = H - y0 - alt(C, 230, 96);
      const cel = (i, x, y, ww, h, o) => { g.save(); g.beginPath(); g.roundRect(x, y, ww, h, r); g.clip(); foto(C, i, x, y, ww, h, o); g.restore(); };
      const w1 = (w - gp) * .56, w2 = w - gp - w1, a1 = hT * .46, b1 = hT * .27, b2 = hT - gp * 2 - b1 - hT * .33, K = L.cores(C.m, C.op.paleta, 2);
      cel(0, x0, y0, w1, a1); const yB = y0 + a1 + gp, hB = hT - a1 - gp; cel(1, x0 + w1 + gp, y0, w2, b1); cel(2, x0 + w1 + gp, y0 + b1 + gp, w2, hT - b1 - gp - hT * .36 - gp); cel(3, x0 + w1 + gp, y0 + hT - hT * .36, w2, hT * .36);
      if (C.m === 'luxo') { C.ret(x0, yB, w1, hB, 0, null, C.brilhante(x0, w1), 2); } else C.ret(x0, yB, w1, hB, r, K.fundo);
      pilha(C, [B.scr(d.sub, 58, { cor: C.m === 'luxo' ? C.brilhante(x0, w1) : K.acc }), B.esp(8), B.tit(d.titulo, 104, { cor: C.m === 'luxo' ? T.tinta : K.tinta, lin: 4 })], { x: x0 + 42, y: yB + 34, w: w1 - 84, h: hB - 68, al: 'left' }, 'meio');
    } });

  nova({ id: 'depoimento', grupo: 'trabalho', nome: 'Avaliação de cliente', dica: 'Toda vez que chegar uma avaliação com 5 estrelas.', chao: 2,
    campos: [['texto', 'O que ela escreveu', 'area'], ['nome', 'Primeiro nome', 'text'], ['servico', 'Serviço', 'text'], ['nota', 'Estrelas', 'number']], ex: { texto: 'Ficou exatamente como eu queria. Leve, natural e durou muito!', nome: 'Juliana', servico: 'Volume brasileiro', nota: 5 },
    desenhar(C, d) {
      const { T, W, H, g, m } = C, a = C.area(0), al = C.al, x = al === 'left' ? a.x : W / 2;
      const aspa = alt(C, 620, 470); C.txt('“', al === 'left' ? a.x - 20 : W / 2, a.y + aspa * .7, 'tit', aspa / C.M.tit[1], alfa(T.tinta, m === 'moderno' ? .14 : .16), al);
      pilha(C, [B.box(90, (xx, y, w, h) => estrelas(C, x, y + h / 2, 58, Math.round(d.nota), C.m === 'luxo' ? T.tinta : T.acc, al)), B.esp(34), B.tit(d.texto, alt(C, 122, 92), { lin: 8 }), B.esp(46), B.box(4, (xx, y) => { g.fillStyle = T.tinta; g.fillRect(al === 'left' ? a.x : W / 2 - 50, y, 100, 4); }), B.esp(34), B.scr(d.nome, 84), B.par(d.servico, 38)], a, 'meio');
    } });

  // ===============================================================
  // GRUPO 3 – Ensinar e tirar dúvidas
  // ===============================================================
  function lista(C, a, it, o) { // linhas com selo e texto
    const { T } = C, n = it.length, hl = a.h / n, r = Math.min(alt(C, 46, 38), hl * .4); it.forEach((t, i) => { const y = a.y + hl * i, yc = y + hl / 2; if (i && !o.semFio) fio(C, a.x, y, a.w, o.fio);
      if (o.num) C.txt(i + 1, a.x + r, yc + r * .62, 'num', r * 1.9, o.acc || C.brilhante(a.x, 100), 'center'); else selo(C, o.ic ? o.ic[i % o.ic.length] : 'certo', a.x + r, yc, r, o.cheio, o.acc);
      const x = a.x + r * 2 + 36, w = a.w - r * 2 - 36; let px = alt(C, 42, 37), ls; do { ls = C.linhas(t, 'txt', px, w); px *= .96; } while (ls.length * px * 1.36 > hl - 14 && px > 20); px /= .96; ls.forEach((l, j) => C.txt(l, x, yc + (j - (ls.length - 1) / 2) * px * 1.32 + px * .34, 'txt', px, o.cor || T.tinta)); });
  }
  nova({ id: 'cuidados', grupo: 'dicas', nome: 'Cuidados depois', dica: 'Mande no WhatsApp ao finalizar e deixe nos destaques.', chao: 1,
    campos: [['titulo', 'Título', 'text'], ['itens', 'Cuidados (um por linha)', 'area']], ex: { titulo: 'Para durar mais', itens: 'Não molhe os cílios nas primeiras 24 horas.\nEvite rímel e produtos com óleo.\nPenteie todos os dias com a escovinha seca.\nDurma de lado ou de barriga para cima.\nVolte para a manutenção em até 21 dias.' },
    desenhar(C, d) {
      const { T, W } = C, a = C.area(0), hi = alt(C, 230, 0); if (C.story) desenho(C.g, C, W / 2 + (C.esq ? -W / 2 + C.mg + 210 : 0), a.y + 70, 420, { cor: C.esq || !C.M.metal ? T.acc : T.acc, n: 26, tufo: 2 });
      const t = pilha(C, dupla(C, 'cuidados', d.titulo, alt(C, 128, 100), { lin: 2 }), { x: a.x, y: a.y + hi, w: a.w, h: alt(C, 340, 240) }, 'topo'), y = t.y1 + alt(C, 40, 16);
      lista(C, { x: a.x, y, w: a.w, h: a.y + a.h - y }, linhasTxt(d.itens).slice(0, 8), { ic: (doNicho(C).icones || {}).cuidados || ['gota', 'oleo', 'escova', 'sono', 'agenda', 'fogo'] });
    } });

  nova({ id: 'preparo', grupo: 'dicas', nome: 'Antes de vir', dica: 'Mande um dia antes do atendimento.', chao: 2, foto: 1,
    campos: [['titulo', 'Título', 'text'], ['itens', 'Orientações (uma por linha)', 'area']], ex: { titulo: 'Seu horário está chegando', itens: 'Venha sem maquiagem nos olhos.\nTire as lentes de contato antes.\nEvite café nas horas anteriores.\nChegue 5 minutinhos antes.' },
    desenhar(C, d) {
      const { T, W, H, g } = C, a = C.area(0), it = linhasTxt(d.itens).slice(0, 8), hc = alt(C, 640, 500), yc = a.y + a.h - hc;
      if (C.story) { const s = 400; moldura(C, 0, C.esq ? a.x : W / 2 - s / 2, a.y + 6, C.m === 'editorial' ? a.w : s, C.m === 'editorial' ? 400 : s * 1.02, { gira: -3 }); }
      const y0 = a.y + alt(C, 450, 0); pilha(C, dupla(C, 'antes de vir', d.titulo, alt(C, 108, 108), { lin: 2 }), { x: a.x, y: y0, w: a.w, h: yc - y0 - alt(C, 24, 36) }, 'meio');
      cartao(C, a.x, yc, a.w, hc); lista(C, { x: a.x + 50, y: yc + 30, w: a.w - 100, h: hc - 60 }, it, { cor: T.tintaC, acc: T.accC, fio: T.linhaC, ic: (doNicho(C).icones || {}).preparo || ['maquiagem', 'olho', 'cafe', 'relogio'], cheio: 1 });
    } });

  nova({ id: 'mito', grupo: 'dicas', nome: 'Mito ou verdade', dica: 'Quarta-feira, para puxar conversa.', chao: 1,
    campos: [['frase', 'O que as pessoas dizem', 'area'], ['tipo', 'É mito ou verdade?', 'text'], ['resposta', 'A explicação', 'area']], ex: { frase: 'Extensão estraga os cílios naturais', tipo: 'Mito', resposta: 'Com o peso certo para o seu fio, boa técnica e manutenção em dia, os naturais seguem o ciclo normal deles.' },
    desenhar(C, d) {
      const { T, W, H, g, m } = C, a = C.area(0), K = L.cores(C.m, C.op.paleta, C.m === 'luxo' ? 3 : m === 'moderno' ? 3 : 2), y = alt(C, H * .52, H * .53); // a metade de baixo é outra cor
      g.save(); g.beginPath(); if (m === 'moderno') { L.onda(g, W, y, H, 80, 1); } else if (C.az || m === 'delicado' || m === 'requinte' || m === 'aurora') { g.moveTo(0, H); g.lineTo(0, y + 60); g.quadraticCurveTo(W / 2, y - 70, W, y + 60); g.lineTo(W, H); g.closePath(); } else g.rect(0, y, W, H - y); const l = g.createLinearGradient(0, y, W, H); l.addColorStop(0, K.fundo); l.addColorStop(1, K.fundo2); g.fillStyle = l; g.fill(); g.restore(); if (C.az) C.quadro('#ffffff');
      pilha(C, [B.scr('dizem por aí que', 72), B.esp(16), B.tit(d.frase, alt(C, 128, 98), { lin: 4 })], { x: a.x, y: a.y, w: a.w, h: y - a.y - alt(C, 130, 110) }, 'meio');
      const px = alt(C, 78, 62), w = C.larg(d.tipo, 'tit', px) + 110, h = alt(C, 136, 112), x = C.esq ? a.x + w / 2 : W / 2; g.save(); g.translate(x, y); g.rotate(-.05); C.sombra(30, 12, .22, () => C.ret(-w / 2, -h / 2, w, h, C.M.botao, K.acc)); C.txt(d.tipo, 0, px * C.M.tit[1] * .33, 'tit', px, sobre(K.acc, K.fundo), 'center'); g.restore();
      pilha(C, [B.par(d.resposta, alt(C, 58, 46), { cor: K.tinta, max: 860 })], { x: a.x, y: y + alt(C, 100, 76), w: a.w, h: a.y + a.h - y - alt(C, 100, 76) }, 'meio'); C.pe = K.suave;
    } });

  nova({ id: 'tipos', grupo: 'dicas', nome: 'Qual combina com você?', dica: 'Para quem não sabe qual serviço escolher.', chao: 1, cta: 'Me chama que eu te ajudo',
    campos: [['itens', 'Técnicas (nome; como fica)', 'area']], ex: { itens: 'Fio a fio; Natural, um fio por cílio\nVolume brasileiro; Leve e preenchido\nVolume russo; Marcante, em leque\nMega volume; O máximo de volume' },
    desenhar(C, d) {
      const { T, W, g } = C, a = C.area(1), it = linhasTxt(d.itens).slice(0, 4).map(l => l.split(';').map(x => x.trim())), t = pilha(C, C.story ? dupla(C, 'qual combina', 'com você?', 150, { lin: 1 }) : [B.tit('Qual é a sua?', 104, { lin: 1 })], { x: a.x, y: a.y, w: a.w, h: alt(C, 300, 160) }, 'topo'), gp = 26, y0 = t.y1 + alt(C, 40, 22), w = (a.w - gp) / 2, h = (a.y + a.h - y0 - gp) / 2;
      const est = [{ n: 24, tufo: 1, esp: .0036 }, { n: 25, tufo: 2, leque: .3, esp: .0042 }, { n: 25, tufo: 5, leque: .5, esp: .0036 }, { n: 40, tufo: 7, leque: .5, esp: .0040, comp: .36 }];
      const N = window.LumiNichos, ds = doNicho(C).desenhos, qual = ds ? it.map(s => N.desenhoDoServico(C.S.nicho, { nome: s[0] })) : [];
      if (ds) qual.forEach((q, i) => { if (qual.indexOf(q) < i) qual[i] = ds.find(x => qual.indexOf(x) < 0) || q; });   // um desenho para cada técnica
      it.forEach((s, i) => { const x = a.x + (i % 2) * (w + gp), y = y0 + Math.floor(i / 2) * (h + gp); cartao(C, x, y, w, h); desenho(g, C, x + w / 2, y + h * .34, w * .66, Object.assign({ nome: qual[i], lar: .92, cor: C.m === 'luxo' ? mix(T.accC, '#ffffff', .25) : T.tintaC }, est[i]));
        pilha(C, [B.tit(s[0], alt(C, 50, 44), { cor: T.accC, lin: 1 }), B.esp(6), B.par(s[1], 31, { cor: T.suaveC })], { x: x + 24, y: y + h * .6, w: w - 48, h: h * .36, al: 'center' }, 'meio'); });
    } });

  /** Pelo crescendo na pele, para a depilação. v de 0 (pele lisa) a 1. */
  function pelos(C, x, y, t, v, cor) {
    const g = C.g, r = sorteio(9), yb = y + t * .32, w = 250; g.save(); g.strokeStyle = g.fillStyle = cor; g.lineCap = 'round'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x - w / 2, yb + 10); g.quadraticCurveTo(x, yb - 14, x + w / 2, yb + 10); g.stroke();
    if (!v) [[-46, -52, 26], [34, -78, 18], [72, -34, 13]].forEach(b => { const k = b[2] * t / 130, cx = x + b[0], cy = yb + b[1] * t / 130; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? k * .3 : k; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); });
    g.lineWidth = 4.5; for (let i = 0; v && i < 13; i++) { const p = (i + .5) / 13, px = x - w / 2 + 12 + p * (w - 24), py = yb + 10 - 48 * p * (1 - p), l = v * t * .78 * (.8 + r() * .35); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + l * .06, py - l * .55, px + l * .34, py - l); g.stroke(); }
    g.restore();
  }
  /** Gota que esvazia, para a estética. v de 0 (vazia) a 1 (cheia). */
  function nivel(C, x, y, t, v, cor) {
    const g = C.g, k = t / 24, f = new Path2D('M12 2.5c4 4.8 6.500 8.400 6.500 11.800a6.500 6.500 0 0 1-13 0C5.500 10.900 8 7.300 12 2.500z'); g.save(); g.translate(x - t / 2, y - t / 2); g.scale(k, k); g.strokeStyle = g.fillStyle = cor;
    g.save(); g.clip(f); const yv = 20.8 - 18.3 * v; g.beginPath(); g.moveTo(4, yv); g.bezierCurveTo(8, yv - 1.2, 15, yv + 1.2, 20, yv); g.lineTo(20, 24); g.lineTo(4, 24); g.closePath(); g.fill(); g.restore();
    g.lineWidth = .9; g.stroke(f); g.restore();
  }
  nova({ id: 'manutencao', grupo: 'dicas', nome: 'Hora da manutenção', dica: 'A cada 15 dias, para lembrar quem sumiu.', chao: 3, cta: 'Marcar minha manutenção',
    campos: [['titulo', 'Título', 'text']], ex: { titulo: 'Quando voltar?' },
    desenhar(C, d) {
      const { T, W, g } = C, a = C.area(1), rt = doNicho(C).retorno, t = pilha(C, dupla(C, rt ? rt.titulo : 'manutenção', d.titulo, alt(C, 138, 104), { lin: 1 }), { x: a.x, y: a.y, w: a.w, h: alt(C, 300, 210) }, 'topo'), y0 = t.y1 + alt(C, 40, 14), h = a.y + a.h - y0, n = 4, hl = h / n, xl = a.x + 400;
      const it = rt ? rt.linhas.map((l, i) => l.concat(i === 2 ? 1 : 0)) : [['Dia 1', 'Volume completo', 0, 0], ['15 dias', 'Começam as primeiras falhas', .22, 0], ['21 dias', 'Hora de voltar', .45, 1], ['Mais de 30', 'Pode precisar de aplicação nova', .74, 0]];
      g.strokeStyle = T.linha; g.lineWidth = 4; g.beginPath(); g.moveTo(xl, y0 + hl * .5); g.lineTo(xl, y0 + hl * 3.5); g.stroke();
      it.forEach((s, i) => { const yc = y0 + hl * (i + .5), on = s[3]; if (on) { C.ret(a.x - 24, yc - hl * .46, a.w + 48, hl * .92, raioC(C), T.acc); } const cor = on ? sobre(T.acc, T.fundo) : T.tinta;
        if (rt) (rt.tipo === 'pelo' ? pelos : nivel)(C, a.x + 170, yc, Math.min(150, hl * .8), s[2], cor); else cilios(g, a.x + 170, yc - 14, 270, { cor, n: 34, tufo: 2, falha: s[2], s: 11 + i, comp: .27 }); g.beginPath(); g.arc(xl, yc, on ? 17 : 12, 0, 7); g.fillStyle = on ? cor : T.acc; g.fill();
        const wt = a.w - 460; C.txt(s[0], xl + 60, yc - 2, 'tit', C.cabe(s[0], 'tit', 62, wt), cor); C.txt(s[1], xl + 60, yc + 46, 'txt', C.cabe(s[1], 'txt', 34, wt), on ? cor : T.suave); });
    } });

  const ERROS = { titulo: '4 erros que fazem seus cílios caírem antes da hora', itens: 'Coçar os olhos; O atrito solta os fios e pode levar os naturais junto. Se incomodar, me chame.\nUsar demaquilante com óleo; O óleo enfraquece a cola. Prefira água micelar sem óleo.\nDormir de bruços; O travesseiro amassa e puxa os fios a noite inteira.\nPular a manutenção; Os fios crescem, giram e pesam. O ideal é voltar em até 21 dias.', fim: 'Salve para não esquecer' };
  nova({ id: 'carrossel', grupo: 'dicas', nome: 'Carrossel de dicas', dica: 'Um por semana no feed. É o que mais gera salvamentos.', chao: 1, so: 'feed', paginas: d => linhasTxt(d.itens).slice(0, 7).length + 2,
    campos: [['titulo', 'Título da capa', 'area'], ['itens', 'Dicas (título; explicação)', 'area'], ['fim', 'Última página', 'text']], ex: ERROS,
    chaoDe: (p, n) => p === 0 ? 2 : p === n - 1 ? 3 : 1,
    desenhar(C, d, p, n) {
      const { T, W, H, g } = C, a = C.area(0), it = linhasTxt(d.itens).map(l => l.split(';').map(x => x.trim()));
      const seta = (x, y) => { g.strokeStyle = T.acc; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 90, y); g.lineTo(x, y); g.moveTo(x - 24, y - 24); g.lineTo(x, y); g.lineTo(x - 24, y + 24); g.stroke(); };
      if (p === 0) { C.semPe = 1; desenho(g, C, W * .5, H * .76, W * 1.25, { lar: .54, cor: alfa(T.tinta, C.m === 'luxo' ? .9 : .24), n: 38, tufo: 3, comp: .17, arco: .1 }); pilha(C, [B.tit(d.titulo, 128, { lin: 5 })], { x: a.x, y: a.y, w: a.w, h: a.h * .66, al: C.al }, 'meio'); seta(C.az ? W / 2 + 45 : W - C.mg, C.az ? H - 84 : H - 64); return; }
      if (p === n - 1) { desenho(g, C, W / 2, a.y + 190, 460, { cor: T.acc, n: 30, tufo: 3, lar: .74 }); pilha(C, [B.tit(d.fim, 118, { lin: 3 }), B.esp(24), B.par(doNicho(C).fimCarrossel || 'Mande para aquela amiga que vive fazendo isso.', 44, { max: 760 })], { x: a.x, y: a.y + 330, w: a.w, h: a.h - 330 }, 'meio'); return; }
      const e = it[p - 1] || ['', '']; C.txt(p, C.esq ? a.x - 8 : W / 2, a.y + 385, 'num', 480 / C.M.num[1], C.brilhante(W * .3, W * .4), C.al);
      pilha(C, [B.tit(e[0], 104, { lin: 3 }), B.esp(24), B.par(e[1] || '', 46, { max: 820 })], { x: a.x, y: a.y + 450, w: a.w, h: a.h - 450 }, 'topo');
      for (let i = 1; i < n - 1; i++) C.ret(C.az ? W / 2 + (i - n / 2) * 30 : W - C.mg - (n - 1 - i) * 30, C.az ? H - 128 : H - 72, i === p ? 22 : 12, 12, 6, i === p ? T.acc : T.linha);
    } });

  // ===============================================================
  // GRUPO 4 – Criar conexão
  // ===============================================================
  nova({ id: 'aniv', grupo: 'conexao', nome: 'Feliz aniversário', dica: 'No dia da cliente. Marque ela no story.', chao: 2,
    campos: [['nome', 'Nome da cliente', 'text'], ['texto', 'Mensagem', 'area']], ex: { nome: 'Juliana', texto: 'Que o seu novo ano venha leve e cheio de motivos para sorrir.' },
    desenhar(C, d) {
      const { T, W, H, g, m } = C, a = C.area(0), p = C.op.paleta, c1 = m === 'luxo' ? '#1d160d' : m === 'editorial' ? T.tinta : m === 'moderno' ? p[0] : mix(p[1] || p[0], '#ffffff', .1), c2 = m === 'luxo' ? '#f6ead0' : m === 'moderno' ? '#ffffff' : mix(p[1] || p[0], '#ffffff', .62), c3 = m === 'luxo' ? mix(p[1], '#5a3a10', .3) : m === 'moderno' ? '#ff7aa8' : m === 'editorial' ? mix(p[1], '#ffffff', .45) : mix(p[0], '#ffffff', .35);
      const k = alt(C, 1, .74), y = a.y + alt(C, 40, 10), F = 900 * k; [[.17, 190, 110, c2], [.84, 170, 118, c1], [.33, 330, 128, c1], [.68, 340, 132, c2], [.5, 170, 150, c3], [.06, 430, 96, c3], [.95, 440, 100, c3]].forEach(b => L.balao(g, W * b[0], y + b[1] * k, b[2] * k, b[3], F * .55));
      const y1 = y + 640 * k; pilha(C, [B.scr('feliz aniversário,', alt(C, 104, 78)), B.tit(d.nome, alt(C, 230, 176), { lin: 1 }), B.esp(20), B.par(d.texto, 44, { max: 780 })], { x: a.x, y: y1, w: a.w, h: a.y + a.h - y1 }, 'meio');
    } });

  nova({ id: 'sobre', grupo: 'conexao', nome: 'Quem cuida de você', dica: 'Uma vez por mês, para quem acabou de seguir.', chao: 1, foto: 1, perfil: 1,
    campos: [['nome', 'Seu nome', 'text'], ['texto', 'Sobre você', 'area']], ex: { nome: 'Allana Ribeiro', texto: 'Cuido de cílios e sobrancelhas com calma, técnica e atenção a cada detalhe do seu olhar.' },
    desenhar(C, d) {
      const { T, W, g, H } = C, a = C.area(0);
      if (C.m === 'editorial' || C.m === 'moderno') { const hf = alt(C, 830, 590), x = C.m === 'editorial' ? 0 : a.x + 10, w = C.m === 'editorial' ? W : a.w - 30; moldura(C, 0, x, a.y - (C.m === 'editorial' ? alt(C, 40, 20) : -10), w, hf, { fy: .2 }); const y = a.y + hf + (C.m === 'moderno' ? alt(C, 84, 62) : alt(C, 30, 16)); pilha(C, [B.scr('muito prazer,', 82), B.tit(d.nome, 150, { lin: 2 }), B.esp(16), B.par(d.texto, 42)], { x: a.x, y, w: a.w, h: a.y + a.h - y }, 'meio'); return; }
      const wf = alt(C, 660, 440), hf = alt(C, 780, 520); moldura(C, 0, W / 2 - wf / 2, a.y + 30, wf, hf, { fy: .15 }); const y = a.y + hf + alt(C, 80, 60); pilha(C, [B.scr('muito prazer,', 92), B.tit(d.nome, 128, { lin: 1 }), B.esp(16), B.par(d.texto, 42, { max: 800 })], { x: a.x, y, w: a.w, h: a.y + a.h - y }, 'meio');
    } });

  nova({ id: 'frase', grupo: 'conexao', nome: 'Frase da semana', dica: 'Domingo à noite ou em dia sem foto nova.', chao: 3,
    campos: [['frase', 'Frase', 'area'], ['fim', 'Final em destaque', 'text']], ex: { frase: 'Tem dia que tudo o que a gente precisa é de uma hora', fim: 'só nossa' },
    desenhar(C, d) {
      const { T, W, H, g } = C, a = C.area(0); desenho(g, C, W * (C.esq ? .62 : .5), H * alt(C, .73, .69), W * 1.12, { lar: alt(C, .6, .46), cor: C.M.metal ? T.acc : alfa(T.acc, .92), n: 44, tufo: 3, comp: alt(C, .27, .19), arco: alt(C, .13, .1) });
      pilha(C, [B.tit(d.frase, alt(C, 132, 106), { lin: 6 }), B.scr(d.fim, alt(C, 176, 138))], { x: a.x, y: a.y, w: a.w, h: alt(C, 830, 610) }, 'meio');
    } });

  nova({ id: 'enquete', grupo: 'conexao', nome: 'Qual você prefere?', dica: 'No story, cole a figurinha de enquete no meio.', chao: 2, foto: 2,
    campos: [['pergunta', 'Pergunta', 'text'], ['a', 'Opção 1', 'text'], ['b', 'Opção 2', 'text']], ex: { pergunta: 'Qual é mais você?', a: 'Volume marcante', b: 'Sobrancelha natural' }, fotosEx: ['olho2', 'sobr2'],
    desenhar(C, d) {
      const { T, W, H, g, m } = C, a = C.area(0), t = pilha(C, [B.tit(d.pergunta, alt(C, 130, 100), { lin: 2 })], { x: a.x, y: a.y, w: a.w, h: alt(C, 300, 190) }, 'topo'), y = t.y1 + alt(C, 50, 30), h = a.y + a.h - y - alt(C, 0, 80), gp = 24, w = (W - 100 - gp) / 2, r = Math.min(C.M.canto * 1.3, 50);
      [[d.a, 0], [d.b, 1]].forEach(([n, i]) => { const x = 50 + i * (w + gp); g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); foto(C, i, x, y, w, h); const l = g.createLinearGradient(0, y + h * .6, 0, y + h); l.addColorStop(0, 'rgba(15,8,6,0)'); l.addColorStop(1, 'rgba(15,8,6,.82)'); g.fillStyle = l; g.fillRect(x, y + h * .6, w, h * .4 + 2); g.restore(); if (C.m === 'luxo') C.ret(x, y, w, h, 0, null, '#17110a', 3);
        pilha(C, [B.tit(n, 66, { cor: '#ffffff', lin: 3 })], { x: x + 30, y: y + h * .66, w: w - 60, h: h * .3, al: 'left' }, 'fim'); C.ret(x + 26, y + 26, 84, 84, C.M.botao ? 42 : 0, T.fundo); C.txt(i + 1, x + 68, y + 86, 'num', 54, T.tinta, 'center'); });
      if (!C.story) C.txt('Comente 1 ou 2', C.esq ? a.x : W / 2, a.y + a.h - 18, 'forte', 42, T.tinta, C.al);
    } });

  const TEMA_DATA = [['natal', 'Natal'], ['fogos', 'Ano Novo'], ['flores', 'Flores (Mulher, Mães)'], ['coracoes', 'Corações (Namorados)']];
  nova({ id: 'data', grupo: 'conexao', nome: 'Datas comemorativas', dica: 'No próprio dia. São 4 desenhos: Natal, Ano Novo, flores e corações.', chao: 3, chaoDM: { luxo: { natal: 1, fogos: 1, flores: 2, coracoes: 1 }, moderno: { coracoes: 1 } }, paginasEx: ['natal', 'fogos', 'flores', 'coracoes'],
    campos: [['desenho', 'Desenho', 'lista', TEMA_DATA], ['titulo', 'Título', 'text'], ['texto', 'Mensagem', 'area']], ex: { desenho: 'natal', titulo: 'Feliz Natal', texto: 'Que a sua noite seja de mesa cheia, abraço apertado e muito carinho.' },
    exs: { natal: {}, fogos: { titulo: 'Feliz Ano Novo', texto: 'Obrigada por cada visita. Que venha um ano lindo para nós.' }, flores: { titulo: 'Feliz Dia das Mães', texto: 'Para quem cuida de todo mundo e merece ser cuidada também.' }, coracoes: { titulo: 'Feliz Dia dos Namorados', texto: 'Comece amando a pessoa que você vê no espelho.' } },
    chaoD: d => ({ natal: 3, fogos: 3, flores: 1, coracoes: 2 })[d.desenho] || 3,
    desenhar(C, d) {
      const { T, W, H, g, m } = C, a = C.area(0), p = C.op.paleta, k = alt(C, 1, .8), met = m === 'luxo' ? p[1] : m === 'requinte' ? mix(p[1], '#ffd99a', .3) : m === 'moderno' ? p[1] : mix(p[1] || p[0], '#ffffff', .15), cor2 = m === 'luxo' ? '#8c1a28' : m === 'moderno' ? (d.desenho === 'coracoes' ? '#ff6f9c' : p[0]) : m === 'editorial' ? p[1] : mix(p[0], '#ffffff', .1), q = sorteio(9); let y = a.y;
      if (d.desenho === 'natal') { const v = m === 'moderno' ? '#1f8a5b' : '#2f5a45'; g.save(); [[-60, 40, 760, .42], [W + 60, 30, 760, Math.PI - .42], [W * .24, -50, 560, .95], [W * .78, -50, 560, Math.PI - .95], [W * .5, -90, 420, 1.6]].forEach(b => L.pinheiro(g, b[0], b[1] * k, b[2] * k, b[3], v)); g.restore();
        [[.13, 395, 62, met], [.3, 520, 78, cor2 === p[0] && m === 'requinte' ? '#8e3b2f' : cor2], [.5, 420, 58, mix(met, '#ffffff', .45)], [.69, 545, 84, met], [.87, 400, 60, m === 'requinte' ? '#8e3b2f' : cor2]].forEach(b => L.bola(g, W * b[0], b[1] * k, b[2] * k, b[3], 120 * k)); y = alt(C, 760, 520); C.semTopo = 1; }
      else if (d.desenho === 'fogos') { L.fogos(g, W * .3, H * .25, 300 * k, met, 3); L.fogos(g, W * .76, H * .17, 230 * k, mix(met, '#ffffff', .5), 5); L.fogos(g, W * .68, H * .38, 200 * k, mix(m === 'luxo' ? met : p[0], '#ffffff', .4), 8); y = alt(C, 960, 660); C.semTopo = 1; }
      else if (d.desenho === 'flores') { const f1 = m === 'luxo' ? '#e9d9bd' : m === 'moderno' ? '#ff6f9c' : mix(p[p.length > 1 && m !== 'aurora' ? 1 : 0], '#ffffff', .22), f2 = mix(f1, '#ffffff', .45), v = '#6f8a63', mi = '#f4d58a'; const buque = (sx, base, s) => { [[-.02, 0, 230, .3, f1], [.24, -60, 170, .8, f2], [.12, 150, 160, .1, f2], [.43, -20, 120, .5, f1], [-.02, 300, 130, .9, f1]].forEach((b, i) => { for (let j = 0; j < 4; j++) L.folha(g, W * (sx > 0 ? b[0] : 1 - b[0]), base + s * b[1] * k, b[2] * 1.5 * k, j * 1.57 + i * .8, mix(v, j % 2 ? '#ffffff' : '#20301e', .18)); }); [[.43, -20, 120, .5, f1], [.24, -60, 170, .8, f2], [.12, 150, 160, .1, f2], [-.02, 300, 130, .9, f1], [-.02, 0, 230, .3, f1]].forEach(b => L.flor(g, W * (sx > 0 ? b[0] : 1 - b[0]), base + s * b[1] * k, b[2] * k, b[4], mi, b[3])); }; buque(1, 130 * k, 1); buque(-1, H - 130 * k, -1); y = alt(C, 540, 400); a.h -= alt(C, 200, 170); C.semTopo = 1; C.semPe = 1; }
      else { for (let i = 0; i < 26; i++) { const t = 26 + q() * 120 * (i > 16 ? 1.5 : .8), x = q() * W, yy = (q() * .42 - .02) * H; g.save(); g.globalAlpha = i > 12 ? 1 : .55; g.translate(x, yy); g.rotate((q() - .5) * .8); L.coracao(g, 0, 0, t * k, [met, cor2, mix(met, '#ffffff', .55)][i % 3]); g.restore(); } y = alt(C, 900, 640); C.semTopo = 1; }
      pilha(C, [B.scr(d.titulo.split(' ')[0].toLowerCase(), alt(C, 130, 100)), C.M.metal && B.esp(16), B.tit(d.titulo.split(' ').slice(1).join(' '), alt(C, 156, 120), { lin: 3 }), B.esp(24), B.par(d.texto, 44, { max: 780 }), C.semPe && B.esp(28), C.semPe && B.forte(C.S.nome, 38)], { x: a.x, y, w: a.w, h: a.y + a.h - y }, 'meio');
    } });

  // ===============================================================
  // GRUPO 5 – Avisos do studio
  // ===============================================================
  nova({ id: 'como', grupo: 'avisos', nome: 'Como agendar', dica: 'Fixe no perfil. Mostra que é rápido.', chao: 1, cta: 'Agende pelo link na bio',
    campos: [], ex: { servico: 'Volume brasileiro', detalhe: '2h15 · R$ 140' },
    desenhar(C, d) {
      const { T, W, g, m } = C, a = C.area(1), t = pilha(C, dupla(C, 'agende em', '1 minuto', alt(C, 150, 104), { lin: 1 }), { x: a.x, y: a.y, w: a.w, h: alt(C, 290, 190) }, 'topo'), y0 = t.y1 + alt(C, 50, 22), h = a.y + a.h - y0, wc = h * alt(C, .5, .52), xc = a.x + 6;
      // celular com a página da studio
      C.sombra(60, 26, .3, () => C.ret(xc, y0, wc, h, wc * .14, '#15120f')); const b = wc * .032, tx = xc + b, ty = y0 + b, tw = wc - 2 * b, th = h - 2 * b, K = L.cores(m, C.op.paleta, 1); g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, wc * .115); g.clip(); g.fillStyle = m === 'luxo' || m === 'moderno' ? '#ffffff' : K.cartao; g.fillRect(tx, ty, tw, th); const ti = '#241c18', ac = m === 'luxo' ? mix(C.op.paleta[1], '#2a1c08', .3) : K.accC;
      g.fillStyle = mix(ac, '#ffffff', .86); g.fillRect(tx, ty, tw, th * .2); C.txt(C.S.nome, tx + tw / 2, ty + th * .135, 'tit', C.cabe(C.S.nome, 'tit', tw * .1, tw * .82), ti, 'center');
      const pw = tw * .84, px = tx + tw * .08; C.txt('Janeiro', px, ty + th * .275, 'forte', tw * .065, ti); const dw = pw / 5; ['12', '13', '14', '15', '16'].forEach((n, i) => { const on = i === 2; C.ret(px + dw * i + 3, ty + th * .305, dw - 6, th * .095, tw * .035, on ? ac : '#f3eeea'); C.txt(n, px + dw * (i + .5), ty + th * .367, 'forte', tw * .062, on ? '#ffffff' : ti, 'center'); });
      C.txt('Horários livres', px, ty + th * .475, 'forte', tw * .055, ti); ['09:00', '10:30', '13:30', '15:00', '16:30', '18:00'].forEach((n, i) => { const on = i === 3, cw = pw / 3; C.ret(px + cw * (i % 3) + 3, ty + th * (.505 + Math.floor(i / 3) * .083), cw - 6, th * .068, th * .034, on ? '#1d8155' : '#e3f2e8'); C.txt(n, px + cw * (i % 3 + .5), ty + th * (.549 + Math.floor(i / 3) * .083), 'forte', tw * .052, on ? '#ffffff' : '#1d6b47', 'center'); });
      C.ret(px, ty + th * .71, pw, th * .1, tw * .04, '#f3eeea'); C.txt(d.servico, px + tw * .05, ty + th * .752, 'forte', C.cabe(d.servico, 'forte', tw * .048, pw * .9), ti); C.txt(d.detalhe, px + tw * .05, ty + th * .787, 'txt', tw * .042, '#776b64'); C.ret(px, ty + th * .85, pw, th * .085, th * .05, ac); C.txt('Confirmar', px + pw / 2, ty + th * .904, 'forte', tw * .06, '#ffffff', 'center'); g.restore();
      const x = xc + wc + alt(C, 60, 60), w = a.x + a.w - x, ps = [['Escolha o dia', 'Só aparecem os dias com vaga'], ['Escolha o horário', 'Veja o que está livre na hora'], ['Confirme', 'Sem senha e sem esperar resposta']], hl = h / 3;
      ps.forEach((s, i) => { const yy = y0 + hl * i; if (i) fio(C, x, yy, w); pilha(C, [B.box(alt(C, 96, 66), (xx, yb, ww, h) => C.txt(i + 1, x, yb + h * .74, 'num', h * .98, C.brilhante(x, 80))), B.tit(s[0], alt(C, 62, 50), { lin: 2 }), B.esp(6), B.par(s[1], alt(C, 37, 32))], { x, y: yy + 8, w, h: hl - 16, al: 'left' }, 'meio'); });
    } });

  nova({ id: 'folga', grupo: 'avisos', nome: 'Studio em pausa', dica: 'Uma semana antes da folga ou das férias.', chao: 1, cta: 'Já deixe o seu horário marcado',
    campos: [['de', 'Primeiro dia fechado', 'date'], ['ate', 'Último dia fechado', 'date'], ['texto', 'Texto', 'area']], ex: { de: '2026-12-24', ate: '2027-01-03', texto: 'Vou descansar para voltar com a energia renovada. A agenda online continua aberta.' },
    desenhar(C, d) {
      const { T, W, g, m } = C, a = C.area(1), w = alt(C, 780, 660), h = alt(C, 520, 370), x = W / 2 - w / 2, y = a.y + alt(C, 210, 120), K = L.cores(m, C.op.paleta, m === 'luxo' || m === 'moderno' ? 2 : 2), volta = new Date(dma(d.ate).getTime() + 26 * 36e5);
      // plaquinha pendurada por um cordão
      g.save(); g.translate(W / 2, y - alt(C, 180, 100)); g.rotate(-.035); g.translate(-W / 2, -(y - alt(C, 180, 100))); const py = y - alt(C, 180, 100); g.strokeStyle = mix(T.fundo, T.tinta, .55); g.lineWidth = 6; g.beginPath(); g.moveTo(x + 90, y + 40); g.lineTo(W / 2, py); g.lineTo(x + w - 90, y + 40); g.stroke();
      C.sombra(50, 28, .3, () => C.ret(x, y, w, h, raioC(C) ? 40 : 6, K.fundo)); const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, 'rgba(255,255,255,.18)'); l.addColorStop(.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.12)'); C.ret(x, y, w, h, raioC(C) ? 40 : 6, l); C.ret(x + 20, y + 20, w - 40, h - 40, raioC(C) ? 26 : 2, null, alfa(K.tinta, .45), 2.5);
      [x + 90, x + w - 90].forEach(q => { g.fillStyle = mix(K.fundo, '#000000', .45); g.beginPath(); g.arc(q, y + 44, 13, 0, 7); g.fill(); });
      pilha(C, [B.scr('fechado para descanso', 72, { cor: K.acc, lin: 1 }), B.esp(10), B.tit(dm(d.de) + ' a ' + dm(d.ate), 124, { cor: K.tinta, lin: 1 })], { x: x + 60, y: y + 60, w: w - 120, h: h - 100, al: 'center' }, 'meio'); g.restore();
      g.save(); C.sombra(12, 6, .4, () => { g.beginPath(); g.arc(W / 2, py, 18, 0, 7); g.fillStyle = C.M.metal ? C.metal(W / 2 - 18, 36) : T.acc; g.fill(); }); g.restore();
      const y1 = y + h + alt(C, 80, 40); pilha(C, [B.tit('Volto dia ' + pad(volta.getDate()) + '/' + pad(volta.getMonth() + 1), alt(C, 116, 86), { lin: 1 }), B.esp(18), B.par(d.texto, 42, { max: 800 })], { x: a.x, y: y1, w: a.w, h: a.y + a.h - y1 }, 'meio');
    } });

  nova({ id: 'endereco', grupo: 'avisos', nome: 'Onde estamos', dica: 'Nos destaques e quando mudar de endereço.', chao: 2, foto: 1,
    campos: [['rua', 'Endereço', 'text'], ['bairro', 'Bairro e cidade', 'text'], ['ref', 'Ponto de referência', 'text'], ['horario', 'Funcionamento', 'text']], ex: { rua: 'Rua das Laranjeiras, 120, sala 204', bairro: 'Laranjeiras, Rio de Janeiro', ref: 'Em frente à praça', horario: 'Terça a sábado, das 9h às 19h' },
    desenhar(C, d) {
      const { T, W, g } = C, a = C.area(0), r = alt(C, 300, 200), cy = a.y + r + 10, cx = W / 2; // alfinete de mapa com a foto dentro
      const pino = k => { g.beginPath(); g.arc(cx, cy, r * k, Math.PI * .84, Math.PI * .16); g.quadraticCurveTo(cx + r * .42 * k, cy + r * 1.02 * k, cx, cy + r * 1.52 * k); g.quadraticCurveTo(cx - r * .42 * k, cy + r * 1.02 * k, cx + Math.cos(Math.PI * .84) * r * k, cy + Math.sin(Math.PI * .84) * r * k); g.closePath(); };
      g.save(); g.fillStyle = 'rgba(0,0,0,.16)'; [1, .6].forEach(k => { g.beginPath(); g.ellipse(cx, cy + r * 1.54, r * .5 * k, r * .1 * k, 0, 0, 7); g.fill(); }); g.restore(); C.sombra(40, 20, .25, () => { pino(1); g.fillStyle = C.M.metal && C.m !== 'luxo' && !C.az ? C.metal(cx - r, 2 * r) : C.m === 'luxo' ? '#17110a' : T.cartao; g.fill(); });
      g.save(); g.beginPath(); g.arc(cx, cy, r * .86, 0, 7); g.clip(); foto(C, 0, cx - r, cy - r, 2 * r, 2 * r); g.restore();
      const y = cy + r * 1.7, it = [['agenda', d.horario], ['casa', d.ref]].filter(i => i[1]); pilha(C, [B.scr('te espero aqui', 88), B.esp(C.M.metal ? 22 : 0.01), B.tit(d.rua, alt(C, 100, 78), { lin: 3 }), B.esp(10), B.par(d.bairro, 42), B.esp(26)].concat(it.map(i => B.box(74, (x, yy, w, h) => { const px = 38, tw = C.larg(i[1], 'forte', px) + 70, x0 = C.esq ? x : x + w / 2 - tw / 2; icone(C, i[0], x0 + 24, yy + h / 2, 46, T.acc, 1.7); C.txt(i[1], x0 + 66, yy + h / 2 + 13, 'forte', px, T.tinta); }))), { x: a.x, y, w: a.w, h: a.y + a.h - y }, 'meio');
    } });

  nova({ id: 'regras', grupo: 'avisos', nome: 'Combinados do studio', dica: 'Nos destaques, para evitar atraso e falta.', chao: 3,
    campos: [['titulo', 'Título', 'text'], ['itens', 'Regras (uma por linha)', 'area']], ex: { titulo: 'Para tudo dar certo', itens: 'Tolerância de 10 minutos de atraso.\nCancele ou remarque até 24 horas antes, pelo link.\nO sinal garante o seu horário e é descontado no dia.\nVenha sem acompanhante, para eu cuidar só de você.' },
    desenhar(C, d) {
      const a = C.area(0), t = pilha(C, dupla(C, 'nossos combinados', d.titulo, alt(C, 140, 108), { lin: 2 }), { x: a.x, y: a.y, w: a.w, h: alt(C, 420, 270) }, 'topo'), y = t.y1 + alt(C, 60, 20);
      lista(C, { x: a.x, y, w: a.w, h: Math.min(a.y + a.h - y, alt(C, 940, 800)) }, linhasTxt(d.itens).slice(0, 8), { num: 1 });
    } });

  nova({ id: 'reajuste', grupo: 'avisos', nome: 'Novos valores', dica: 'Com 15 a 30 dias de antecedência.', chao: 2, cta: 'Agendar com o valor atual',
    campos: [['data', 'Começa em', 'date'], ['texto', 'Texto', 'area']], ex: { data: '2027-02-01', texto: 'Para continuar com materiais de qualidade e o cuidado de sempre, os valores vão mudar. Quem agendar antes paga o preço de hoje.' },
    desenhar(C, d) {
      const { T, W, g, m } = C, a = C.area(1), dt = dma(d.data), w = alt(C, 470, 340), h = w * 1.06, x = C.esq ? a.x : W / 2 - w / 2, y = a.y + 40; // folha de calendário
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-.04); g.translate(-x - w / 2, -y - h / 2); const c = m === 'luxo' ? '#fffaf0' : T.cartao; [[22, 24], [11, 12]].forEach(o => C.ret(x + o[0], y + o[1], w, h, raioC(C) ? 34 : 4, mix(c, '#000000', .1 + o[0] / 260))); C.sombra(50, 24, .22, () => C.ret(x, y, w, h, raioC(C) ? 34 : 4, c));
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, raioC(C) ? 34 : 4); g.clip(); const f = m === 'luxo' ? '#17110a' : T.accC; g.fillStyle = f; g.fillRect(x, y, w, h * .27); g.restore(); C.txt(MESES[dt.getMonth()], x + w / 2, y + h * .185, 'forte', w * .115, sobre(f), 'center'); C.txt(pad(dt.getDate()), x + w / 2, y + h * .82, 'num', w * .62, '#1d1713', 'center'); [.25, .75].forEach(k => C.ret(x + w * k - 9, y - 22, 18, 56, 9, mix(f, '#ffffff', .55))); g.restore();
      const yy = y + h + alt(C, 90, 56); pilha(C, dupla(C, 'novos', 'valores', alt(C, 170, 124), { lin: 1 }).concat([B.esp(20), B.par(d.texto, 43, { max: 840 })]), { x: a.x, y: yy, w: a.w, h: a.y + a.h - yy }, 'meio');
    } });

  // ===============================================================
  // GRUPO 6 – Kit da marca (perfil e impressos)
  // ===============================================================
  let CAPAS_NICHO = null;   // as da depilação e da estética vêm do nichos.js
  const CAPAS = () => CAPAS_NICHO || [['agenda', 'Agende'], ['olho', 'Cílios'], ['sobr', 'Sobrancelha'], ['estrela', 'Avaliações'], ['preco', 'Valores'], ['gota', 'Cuidados'], ['pino', 'Endereço'], ['coracao', 'Sobre mim']];
  nova({ id: 'capas', grupo: 'kit', nome: 'Capas dos destaques', dica: 'São 8 capas. Combine com o seu site e deixe o perfil organizado.', chao: 2, tam: [1080, 1080], paginas: () => CAPAS().length, chaoDe: p => [2, 1, 3][p % 3], semMarca: 1, campos: [], ex: {}, nomes: CAPAS().map(c => c[1]),
    desenhar(C, d, p) { const { T, W, g, m } = C; if (m === 'luxo' || m === 'requinte') { g.strokeStyle = C.brilhante(200, 680); g.lineWidth = 5; g.beginPath(); g.arc(W / 2, W / 2, 330, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(W / 2, W / 2, 308, 0, 7); g.stroke(); } else if (C.az) { [[330, 7], [350, 2]].forEach(k => { g.strokeStyle = C.chao === 3 ? T.acc : '#ffffff'; g.lineWidth = k[1]; g.beginPath(); g.arc(W / 2, W / 2, k[0], 0, 7); if (k[1] > 5) { g.fillStyle = C.chao === 3 ? '#ffffff' : '#056672'; g.fill(); } g.stroke(); }); LumiAzul.borboleta(g, W / 2, 128, 130, C.chao === 3 ? T.acc : '#ffffff'); } else if (m === 'moderno') C.ret(W / 2 - 270, W / 2 - 270, 540, 540, 150, T.acc); else if (m === 'delicado') { g.fillStyle = C.chao === 1 ? '#ffffff' : alfa(T.tinta, .13); g.beginPath(); g.arc(W / 2, W / 2, 310, 0, 7); g.fill(); } else if (m === 'aurora') { g.fillStyle = C.chao === 1 ? '#ffffff' : 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(W / 2, W / 2, 310, 0, 7); g.fill(); }
      icone(C, CAPAS()[p][0], W / 2, W / 2, 330, m === 'moderno' ? sobre(T.acc) : m === 'editorial' ? T.tinta : T.acc, 1.15); } });

  nova({ id: 'placa', grupo: 'kit', nome: 'Plaquinha com QR Code', dica: 'Imprima em A5 e deixe no balcão ou no espelho.', chao: 1, tam: [1240, 1748], semMarca: 1, campos: [['titulo', 'Título', 'text'], ['texto', 'Texto', 'area']], ex: { titulo: 'Marque o próximo horário', texto: 'Aponte a câmera do celular para o código e escolha o melhor dia.' },
    desenhar(C, d) {
      const { T, W, H, g, m } = C, x = 110, w = W - 220, q = 620; const nm = C.S.nome; pilha(C, [C.az ? B.box(140, (xx, yy, ww, hh) => LumiAzul.borboleta(g, xx + ww / 2, yy + hh * .45, hh * 1.25, T.tinta)) : C.M.metal && B.tit(L.iniciais(nm), 90, { cor: C.brilhante(W / 2 - 60, 120), lin: 1 }), B.forte(nm, 46)], { x, y: 120, w, h: 190 }, 'meio');
      pilha(C, [B.tit(d.titulo, 146, { lin: 2 })], { x, y: 330, w, h: 330 }, 'meio'); const qx = C.esq ? x : W / 2 - q / 2, qy = 740; C.sombra(50, 20, .16, () => C.ret(qx - 46, qy - 46, q + 92, q + 92, raioC(C) ? 50 : 0, '#ffffff')); if (m === 'luxo' || m === 'requinte') C.ret(qx - 66, qy - 66, q + 132, q + 132, m === 'requinte' ? 60 : 0, null, C.metal(qx, q), 4);
      if (window.qrcode) { const k = window.qrcode(0, 'M'); k.addData(C.S.link || 'https://agendalumi.github.io/lumi-agenda/'); k.make(); const n = k.getModuleCount(), s = q / n; g.fillStyle = '#15110e'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (k.isDark(i, j)) g.fillRect(qx + j * s, qy + i * s, s + .6, s + .6); }
      pilha(C, [B.par(d.texto, 46, { max: 860 }), B.esp(20), C.S.arroba && B.forte('@' + C.S.arroba, 40, { cor: T.acc })], { x, y: qy + q + 80, w, h: 240 }, 'meio');
    } });

  nova({ id: 'cartao', grupo: 'kit', nome: 'Cartão de retorno', dica: 'Frente e verso, 9 x 5 cm. Anote o próximo horário e entregue.', chao: 2, tam: [1063, 591], semMarca: 1, paginas: () => 2, chaoDe: p => p ? 1 : 2, campos: [], ex: { aviso: 'Precisa mudar? Remarque pelo link até 24 horas antes.' }, nomes: ['Frente', 'Verso'],
    desenhar(C, d, p) {
      const { T, W, H, g } = C; if (!p) { if (C.az) LumiAzul.borboleta(g, W / 2, 172, 230, '#ffffff'); else desenho(g, C, W / 2, 190, 330, { cor: C.m === 'luxo' ? T.tinta : T.acc, n: 28, tufo: 2, lar: .72 }); pilha(C, [B.tit(C.S.nome, 92, { lin: 2 }), B.esp(14), C.S.arroba && B.par('@' + C.S.arroba, 32)], { x: 80, y: 290, w: W - 160, h: 240, al: 'center' }, 'meio'); return; }
      C.txt('seu próximo horário', 64, 104, 'scr', C.cabe('seu próximo horário', 'scr', 70, 620), C.brilhante(64, 500)); const x = 64, w = W - 128, cw = [.24, .2, .56], tt = ['Dia', 'Hora', 'Serviço']; let xx = x; tt.forEach((t, i) => { C.txt(t, xx, 172, 'forte', 26, T.suave); xx += w * cw[i]; });
      for (let i = 0; i < 5; i++) { const y = 246 + i * 58; xx = x; cw.forEach(c => { g.fillStyle = alfa(T.tinta, .35); g.fillRect(xx, y, w * c - 22, 2); xx += w * c; }); } C.txt(d.aviso, x, H - 40, 'txt', 25, T.suave);
    } });

  // ===============================================================
  // v4 mídias – combos, promoções da dona e avisos de ausência
  // Combo e promoção não aparecem no menu das artes (oculta): elas nascem
  // quando a dona salva a oferta e ficam em Marketing > Minhas mídias.
  // ===============================================================
  /** Desenho do nicho da studio (cílios, depilação ou estética). Sem a parte de nichos, fica o de cílios. */
  const desenhoDoNicho = (C, x, y, w, cor) => typeof L.desenho === 'function' ? L.desenho(C.g, C, x, y, w, { cor: cor }) : cilios(C.g, x, y, w, { cor: cor, n: 34, tufo: 2 });
  /** "R$" menor que o número, os dois na mesma linha de base. Devolve a largura. */
  function preco(C, v, x, y, px, cor, al) {
    const n = reais(v).replace('R$ ', ''), p2 = px * .42, w1 = C.larg('R$', 'forte', p2), wt = w1 + px * .12 + C.larg(n, 'num', px), x0 = al === 'center' ? x - wt / 2 : al === 'right' ? x - wt : x;
    C.txt('R$', x0, y, 'forte', p2, cor); C.txt(n, x0 + w1 + px * .12, y, 'num', px, cor); return wt;
  }
  function riscado(C, t, x, y, px, cor, al) { const w = C.larg(t, 'txt', px), x0 = al === 'center' ? x - w / 2 : x; C.txt(t, x0, y, 'txt', px, cor); C.g.fillStyle = cor; C.g.fillRect(x0 - 4, y - px * .34, w + 8, Math.max(2, px * .06)); }

  nova({ id: 'combo', grupo: 'agenda', oculta: 1, nome: 'Combo', dica: 'Poste no story e no feed quando lançar, e repita uma vez por semana.', chao: 1, cta: 'Quero esse combo', foto: 1,
    campos: [['nome', 'Nome do combo', 'text'], ['itens', 'O que vem no combo', 'area'], ['de', 'Preço somado', 'number'], ['por', 'Preço do combo', 'number'], ['chamada', 'Palavra de cima', 'text'], ['prazo', 'Prazo', 'text']],
    ex: { nome: 'Olhar completo', itens: 'Volume brasileiro; 3 sessões\nDesign de sobrancelha; 2 sessões\nSpa dos cílios', de: 540, por: 450, chamada: 'combo', prazo: 'Vendas até 30/01' },
    desenhar(C, d) {
      const { T, W, g } = C, a = C.area(1), max = alt(C, 5, 4), td = linhasTxt(d.itens).map(l => l.split(';').map(x => x.trim())), its = td.length > max ? td.slice(0, max - 1).concat([['e mais ' + (td.length - max + 1) + ' serviços']]) : td;
      const poupa = Math.round((Number(d.de) || 0) - (Number(d.por) || 0)), hp = alt(C, 272, 214), hz = d.prazo ? alt(C, 62, 50) : 0, yp = a.y + a.h - hp - hz, temFoto = C.fotos.length > 0, r0 = raioC(C);
      // foto (ou o desenho do nicho) e nome
      let y0 = a.y, wt = a.w;
      const baixo = !C.story && temFoto, alta = alt(C, 88, temFoto ? 88 : Math.min(104, 380 / its.length)), hLista = its.length * alta;   // baixo = sessões na linha de baixo do nome
      if (C.story) {
        const hf = Math.max(200, Math.min(430, yp - a.y - hLista - 300));
        if (temFoto) moldura(C, 0, C.m === 'editorial' ? C.mg : a.x + 30, a.y + 10, C.m === 'editorial' ? W - C.mg : a.w - 60, hf, { gira: -1.5 });
        else desenhoDoNicho(C, W / 2, a.y + hf * .42, Math.min(620, hf * 1.7), C.brilhante(W / 2 - 300, 600));
        y0 = a.y + hf + (temFoto ? 46 : 10);
      } else if (temFoto) { const wf = 350, hf = yp - a.y - 60; moldura(C, 0, W - C.mg - wf, a.y + 20, wf, hf, { gira: 2 }); wt = a.w - wf - 56; }
      const al = C.story ? C.al : temFoto ? 'left' : C.al;
      const t = pilha(C, dupla(C, d.chamada, d.nome, alt(C, 128, 104), { lin: 2 }), { x: a.x, y: y0, w: wt, h: yp - y0 - hLista - alt(C, 44, 30), al }, C.story ? 'meio' : 'topo');
      // o que vem no combo
      const y1 = Math.max(t.y1 + alt(C, 22, 18), yp - hLista - alt(C, 34, 30) - (C.story ? 0 : Math.max(0, (yp - t.y1 - hLista) / 2 - 30))); const hl = Math.min(alta, (yp - y1 - 20) / its.length), rs = hl * (baixo ? .25 : .29), larg = s => wt - rs * 2 - 26 - (s[1] && !baixo ? C.larg(s[1], 'txt', 32) + 24 : 0), pi = Math.min.apply(null, its.map(s => C.cabe(s[0], 'forte', Math.min(alt(C, 41, baixo ? 36 : 43), hl * .5), larg(s))));
      its.forEach((s, i) => {
        const yc = y1 + hl * (i + .5), sob = baixo && s[1]; if (i) fio(C, a.x, y1 + hl * i, wt);
        selo(C, 'certo', a.x + rs, yc, rs, true, C.brilhante(a.x, 80)); C.txt(s[0], a.x + rs * 2 + 26, yc + (sob ? -2 : pi * .34), 'forte', pi, T.tinta);
        if (s[1]) C.txt(s[1], sob ? a.x + rs * 2 + 26 : a.x + wt, yc + (sob ? 30 : 11), 'txt', sob ? 27 : 32, T.suave, sob ? 'left' : 'right');
      });
      // preço
      cartao(C, a.x, yp, a.w, hp); const corta = poupa > 0, wp = corta ? a.w * .62 : a.w, xc = a.x + wp / 2, px = Math.min(alt(C, 146, 116), C.cabe(reais(d.por), 'num', 200, wp - 40) * .98);
      if (corta) riscado(C, 'de ' + reais(d.de), xc, yp + hp * .24, alt(C, 38, 32), T.suaveC, 'center'); else C.txt('por', xc, yp + hp * .24, 'txt', 36, T.suaveC, 'center');
      preco(C, d.por, xc, yp + hp * .24 + px * C.M.num[1] * .74 + alt(C, 30, 25), px, T.accC, 'center');
      if (corta) { const xd = a.x + wp, wd = a.w - wp; C.ret(xd + 4, yp + 22, wd - 26, hp - 44, r0 ? r0 * .7 : 0, C.az ? C.ouro(yp - hp * .2, hp * 1.3) : C.m === 'luxo' ? C.brilhante(xd, wd) : T.accC); const cc = C.az ? '#0b4450' : C.m === 'luxo' ? '#17110a' : sobre(T.accC), xm = xd + 4 + (wd - 26) / 2;
        C.txt('você economiza', xm, yp + hp * .42, 'txt', C.cabe('você economiza', 'txt', 32, wd - 60), cc, 'center'); C.txt(reais(poupa), xm, yp + hp * .42 + alt(C, 74, 60), 'num', C.cabe(reais(poupa), 'num', alt(C, 66, 56), wd - 60), cc, 'center'); }
      if (hz) C.txt(d.prazo, C.esq ? a.x : W / 2, a.y + a.h - 4, 'txt', C.cabe(d.prazo, 'txt', 31, a.w), T.suave, C.al);
    } });

  nova({ id: 'oferta', grupo: 'agenda', oculta: 1, nome: 'Promoção', dica: 'Poste no story e no feed quando ligar a promoção.', chao: 2, cta: 'Quero aproveitar',
    campos: [['titulo', 'Título', 'text'], ['pct', 'Desconto (%)', 'number'], ['preco', 'Preço', 'number'], ['antes', 'Preço de sempre', 'number'], ['vale', 'Vale para', 'text'], ['quando', 'Quando', 'text'], ['ate', 'Até', 'text']],
    ex: { titulo: 'Semana do olhar', pct: 20, preco: '', antes: '', vale: 'Volume brasileiro, Lash lifting', quando: 'Segunda a quarta', ate: 'Até 30/01' },
    desenhar(C, d) {
      const { T, W } = C, a = C.area(1), lin = [['estrela', d.vale], ['agenda', d.quando], ['relogio', d.ate]].filter(x => String(x[1] || '').trim()), hl = alt(C, 112, 86), hc = lin.length ? lin.length * hl + alt(C, 44, 32) : 0, yc = a.y + a.h - hc;
      const tt = pilha(C, [B.scr(d.titulo, alt(C, 150, 112), { lin: 2 })], { x: a.x, y: a.y, w: a.w, h: alt(C, 290, 190) }, 'topo'), alto = yc - tt.y1 - alt(C, 110, 84), ym = tt.y1 + (yc - tt.y1) / 2 - alt(C, 8, 6);
      if (Number(d.pct) > 0) {
        const n = String(d.pct), px = Math.min(C.cabe(n + '%', 'num', 900, a.w - (C.az ? 330 : 40)), (alto - (C.az ? alt(C, 200, 90) : 0)) / (C.M.num[1] * .8)), w = C.larg(n, 'num', px), wp = C.larg('%', 'num', px * .5), x = C.esq ? a.x - px * .03 : W / 2 - (w + wp) / 2, h = px * C.M.num[1] * .7, yb = ym + h / 2 - (C.az ? alt(C, 50, 0) : 0);
        if (C.az) { festa(C, x - 56, yb - h - 44, w + wp + 120, h + 88); if (C.story) selosAzul(C, yc - 62); }
        numerao(C, n, x, yb, px, h); numerao(C, '%', x + w + 8, yb - h + px * .5 * C.M.num[1] * .7, px * .5, px * .5 * C.M.num[1] * .7); C.txt('off', x + w + 14, yb - px * (/luxo|requinte/.test(C.m) ? .09 : .02), 'scr', px * .27, T.acc);
      } else {
        const px = Math.min(C.cabe(reais(d.preco).replace('R$ ', ''), 'num', alt(C, 430, 330), a.w * .72), (alto - (d.antes ? alt(C, 90, 66) : 0)) / (C.M.num[1] * .8)), h = px * C.M.num[1] * .7, yb = ym + h / 2 + (d.antes ? alt(C, 34, 22) : 0);
        if (Number(d.antes) > 0) riscado(C, 'de ' + reais(d.antes), C.esq ? a.x : W / 2, yb - h - alt(C, 44, 28), alt(C, 50, 42), T.tinta, C.al); preco(C, d.preco, C.esq ? a.x : W / 2, yb, px, C.az ? C.ouro(yb - h, h) : T.tinta, C.al);
      }
      if (!hc) return; cartao(C, a.x, yc, a.w, hc);
      lin.forEach((l, i) => { const y = yc + alt(C, 22, 16) + hl * i, m = y + hl / 2, r = hl * .3, x = a.x + 46; if (i) fio(C, x, y, a.w - 92, T.linhaC); selo(C, l[0], x + r, m, r, true, T.accC);
        const wx = a.w - 92 - r * 2 - 30; let px = alt(C, 43, 38), ls = C.linhas(l[1], 'forte', px, wx); while ((ls.length > 2 || ls.length * px * 1.2 > hl - 14) && px > 20) { px *= .95; ls = C.linhas(l[1], 'forte', px, wx); }
        ls.forEach((t, j) => C.txt(t, x + r * 2 + 30, m + px * .34 + (j - (ls.length - 1) / 2) * px * 1.18, 'forte', px, T.tintaC)); });
    } });

  L.ICONES.livro = 'M12 6.500c-2-1.800-5-2-8-1.500v13c3-.5 6-.3 8 1.500 2-1.800 5-2 8-1.500V5c-3-.5-6-.3-8 1.500zM12 6.500v13';
  const MOTIVOS = [['folga', 'Folga'], ['ferias', 'Férias'], ['feriado', 'Feriado'], ['saude', 'Questões médicas'], ['curso', 'Curso'], ['compromisso', 'Compromisso'], ['outro', 'Outro']];
  const ICO_MOTIVO = { folga: 'cafe', ferias: 'sol', feriado: 'estrela', saude: 'coracao', curso: 'livro', compromisso: 'agenda', outro: 'agenda' };
  nova({ id: 'ausencia', grupo: 'avisos', nome: 'Aviso de ausência', dica: 'Folga, férias, feriado, curso ou questões médicas. Avise quem costuma vir com você.', chao: 1, chaoM: { luxo: 3 }, cta: 'Agenda aberta no link da bio',
    campos: [['desenho', 'Motivo', 'lista', MOTIVOS], ['de', 'Primeiro dia', 'date'], ['ate', 'Último dia', 'date'], ['titulo', 'Título', 'text'], ['texto', 'Texto', 'area'], ['horas', 'Horário (se não for o dia todo)', 'text'], ['volta', 'Volto dia', 'date']],
    ex: { desenho: 'folga', de: '2027-01-14', ate: '2027-01-14', titulo: 'um dia de descanso', texto: 'Vou recarregar as energias para cuidar de você ainda melhor.', horas: '', volta: '2027-01-15' },
    exs: { folga: {}, ferias: { titulo: 'férias chegando', texto: 'Vou descansar uns dias e volto com a energia renovada e muitas novidades.' },
      feriado: { titulo: 'pausa de feriado', texto: 'Aproveite o feriado com quem você ama. A gente se vê logo depois.' },
      saude: { titulo: 'uma pausa para me cuidar', texto: 'Preciso parar um pouquinho para cuidar da minha saúde. Logo estarei de volta, com o mesmo carinho de sempre. Conto com a sua compreensão.' },
      curso: { titulo: 'dia de estudo', texto: 'Vou me aperfeiçoar para trazer técnicas novas e resultados ainda mais lindos para você.' },
      compromisso: { titulo: 'agenda fechada', texto: 'Tenho um compromisso pessoal e não vou atender nesse período. Os outros dias seguem abertos para você.' },
      outro: { titulo: 'agenda fechada', texto: 'Não vou atender nesse período. Os outros dias seguem abertos para você.' } },
    desenhar(C, d) {
      const { T, W, H, g, m } = C, a = C.area(1), p = C.op.paleta, k = alt(C, 1, .76);
      // flores nos cantos (nos modelos alinhados à esquerda, só à direita, para não encostar no texto; no editorial, embaixo, porque o @ fica no alto)
      const f1 = C.az ? '#eefafa' : m === 'luxo' ? '#e2c892' : m === 'moderno' ? mix(p[1] || '#ffd21f', '#ffffff', .1) : mix(p[p.length > 1 && m !== 'aurora' ? 1 : 0], '#ffffff', .34), f2 = C.az ? '#7fd0da' : mix(f1, '#ffffff', .5), v = C.az ? '#3d98a2' : '#7c9470', mi = '#f4d58a';
      const ramalhete = (cx, cy, sx, sy, s) => { const fl = [[330, -46, 86, .5, f1], [196, -30, 132, .8, f2], [84, 186, 116, .1, f2], [-26, 330, 84, .9, f1], [18, 26, 172, .3, f1]]; fl.forEach((b, i) => { for (let j = 0; j < 4; j++) L.folha(g, cx + sx * b[0] * s, cy + sy * b[1] * s, b[2] * 1.5 * s, j * 1.57 + i * .8, mix(v, j % 2 ? '#ffffff' : '#20301e', .18)); }); fl.forEach(b => L.flor(g, cx + sx * b[0] * s, cy + sy * b[1] * s, b[2] * s, b[4], mi, b[3])); };
      if (m === 'editorial') ramalhete(W, H, -1, -1, k); else ramalhete(W, 0, -1, 1, k * (C.esq ? 1 : .92)); if (!C.esq) ramalhete(0, H, 1, -1, k * .68);
      if (!d.de) d = Object.assign({}, d, { de: new Date().toISOString().slice(0, 10) });
      const um = !d.ate || d.ate <= d.de, D = dma(d.de), A = um ? D : dma(d.ate), mes = !um && D.getDate() === 1 && A.getMonth() === D.getMonth() && new Date(A.getFullYear(), A.getMonth() + 1, 0).getDate() === A.getDate();
      const quando = um ? sem(d.de) + ', ' + dm(d.de) : mes ? MESES[D.getMonth()].replace(/^./, x => x.toUpperCase()) : dm(d.de) + ' a ' + dm(d.ate);
      const r = alt(C, 74, 52), ico = B.box(r * 2 + alt(C, 34, 22), (x, y, w, h, q) => selo(C, ICO_MOTIVO[d.desenho] || 'agenda', C.esq ? x + r * q : x + w / 2, y + r * q, r * q, false, C.brilhante(C.esq ? x : x + w / 2 - r, r * 2)));
      const vt = !um || !d.horas ? d.volta && 'Volto dia ' + dm(d.volta) : '', pil = vt && B.box(alt(C, 96, 80), (x, y, w, h, q) => { const px = 42 * Math.max(.8, q), wp = C.larg(vt, 'forte', px) + 84, x0 = C.esq ? x : x + w / 2 - wp / 2; C.ret(x0, y, wp, h, raioC(C) ? h / 2 : 0, T.cartao, m === 'luxo' ? C.brilhante(x0, wp, T.accC) : alfa(T.accC, .35), 2.5); C.txt(vt, x0 + wp / 2, y + h / 2 + px * .34, 'forte', px, T.accC, 'center'); });
      const y0 = a.y + alt(C, 60, 30);
      pilha(C, [ico, B.scr(d.titulo, alt(C, 104, 82), { lin: 2 }), B.esp(alt(C, 14, 8)), B.tit(quando, alt(C, 158, 122), { lin: 1 }), d.horas && B.esp(alt(C, 16, 10)), d.horas && B.forte(d.horas, alt(C, 52, 42), { cor: T.acc }), B.esp(alt(C, 26, 14)), B.par(d.texto, alt(C, 44, 38), { max: 800 }), pil && B.esp(alt(C, 44, 22)), pil], { x: a.x, y: y0, w: a.w, h: a.y + a.h - y0 }, 'meio');
    } });

  // ---------------------------------------------------------------
  // Lista e função principal
  // ---------------------------------------------------------------
  const GRUPOS = [['agenda', 'Encher a agenda'], ['trabalho', 'Mostrar o seu trabalho'], ['dicas', 'Ensinar e tirar dúvidas'], ['conexao', 'Criar conexão'], ['avisos', 'Avisos do studio'], ['kit', 'Kit da marca']];
  const achar = id => M.find(m => m.id === id);

  // Textos originais de cada mídia (cílios), para trocar de nicho sem perder nada
  const ORIGINAL = {}; M.forEach(m => { ORIGINAL[m.id] = { nome: m.nome, dica: m.dica, cta: m.cta, ex: m.ex, nomes: m.nomes }; });
  let nichoAtual = 'cilios';
  /** Troca os exemplos, nomes e capas para o tipo do studio: cilios, depilacao ou estetica. */
  function usarNicho(nicho) {
    const N = window.LumiNichos; if (!N || !N.valido(nicho)) nicho = 'cilios';
    if (nicho === nichoAtual) return; nichoAtual = nicho;
    const md = nicho === 'cilios' ? {} : N.de(nicho).midias; CAPAS_NICHO = md.capas || null;
    M.forEach(m => {
      const o = ORIGINAL[m.id]; if (!o) return; const n = (md.nomes || {})[m.id] || []; Object.assign(m, o, { ex: Object.assign({}, o.ex, (md.ex || {})[m.id]) });
      if (n[0]) m.nome = n[0]; if (n[1]) m.dica = n[1]; if (n[2]) m.cta = n[2]; if (m.id === 'capas') m.nomes = CAPAS().map(c => c[1]);
    });
  }
  function dadosDe(m, d) { d = d || {}; const v = Object.assign({}, m.ex, m.exs && m.exs[d.desenho || m.ex.desenho]); Object.keys(d).forEach(k => { if (d[k] !== '' && d[k] != null) v[k] = d[k]; }); return v; }
  function paginas(id, d) { const m = achar(id); return m.paginas ? m.paginas(dadosDe(m, d)) : 1; }

  // ---------------------------------------------------------------
  // O que a dona edita e o que fica travado
  // ---------------------------------------------------------------
  /** Vem do cadastro ou da agenda. A dona vê, mas não muda por aqui. */
  const TRAVADOS = { mes: ['dias'], semana: ['dias'], cardapio: ['itens'], servico: ['nome', 'min', 'preco'], depoimento: ['texto', 'nome', 'servico', 'nota'], sobre: ['nome'], endereco: ['rua', 'bairro', 'horario'], como: ['servico', 'detalhe'], cartao: ['aviso'] };
  /** Sem isso a arte não pode ser gerada (nunca usa o exemplo no lugar). */
  const PRECISA = { mes: ['mes', 'dias'], semana: ['dias'], vago: ['quando', 'hora'], promo: ['titulo', 'pct', 'servico', 'ate'], cardapio: ['itens'], servico: ['nome', 'min', 'preco'], vale: ['valor'], amiga: ['pct'], foto: ['servico'], depoimento: ['texto', 'nome', 'nota'], aniv: ['nome'], sobre: ['nome'], folga: ['de', 'ate'], endereco: ['rua'], reajuste: ['data'], como: ['servico', 'detalhe'] };
  /** Informação do studio que é opcional: se faltar, fica em branco. */
  const OPCIONAL = { vago: ['servico'], servico: ['texto'], depoimento: ['servico'], endereco: ['bairro', 'horario', 'ref'] };
  const tem = (l, id, k) => (l[id] || []).indexOf(k) >= 0;
  const vazio = v => v == null || (typeof v === 'string' && !v.trim()) || (typeof v === 'number' && isNaN(v));

  // v4 mídias: o que trava, o que é obrigatório e o que é opcional nas três mídias novas
  Object.assign(TRAVADOS, { combo: ['itens', 'de', 'por'], oferta: ['pct', 'preco', 'antes', 'vale'] });
  Object.assign(PRECISA, { combo: ['nome', 'itens', 'por'], oferta: ['titulo'], ausencia: ['de'] });
  Object.assign(OPCIONAL, { combo: ['de', 'prazo'], oferta: ['quando', 'ate'], ausencia: ['ate', 'horas', 'volta'] });
  /** Campos da mídia para montar a tela: [{ id, rotulo, tipo, opcoes, travado, obrigatorio }]. */
  function campos(id, travarMais) {
    return achar(id).campos.map(c => ({ id: c[0], rotulo: c[1], tipo: c[2], opcoes: c[3], travado: tem(TRAVADOS, id, c[0]) || (travarMais || []).indexOf(c[0]) >= 0, obrigatorio: tem(PRECISA, id, c[0]) }));
  }

  /** Textos que mudam conforme o que o studio configurou. */
  function doStudio(id, cfg) {
    if (!cfg) return {};
    const pz = cfg.cancela && cfg.prazo;
    if (id === 'cartao') return { aviso: pz ? 'Precisa mudar? Remarque pelo link até ' + cfg.prazo + ' horas antes.' : 'Precisa mudar o horário? Fale com o studio.' };
    if (id === 'regras') return { itens: ['Tolerância de 10 minutos de atraso.', pz ? 'Cancele ou remarque até ' + cfg.prazo + ' horas antes, pelo link.' : 'Para cancelar ou remarcar, fale comigo.', cfg.sinal && 'O sinal garante o seu horário e é descontado no dia.', 'Venha sem acompanhante, para eu cuidar só de você.'].filter(Boolean).join('\n') };
    return {};
  }

  /**
   * Junta o que vem do sistema com o que a dona escreveu.
   *   op.sistema    = dados verdadeiros (cadastro, agenda, avaliação)
   *   op.edicao     = o que a dona mudou na tela (o que for travado é ignorado)
   *   op.cfg        = { cancela: true, prazo: 24, sinal: false }
   *   op.travarMais = campos travados só desta vez, como ['quando', 'hora']
   * Devolve { dados, faltam }. Se "faltam" tiver algo, não gere a arte: mostre o que falta.
   */
  function montar(id, op) {
    op = op || {}; const m = achar(id), sis = op.sistema || {}, ed = op.edicao || {}, cfg = doStudio(id, op.cfg), mais = op.travarMais || [], dados = {};
    const desenho = ed.desenho || sis.desenho || m.ex.desenho, ex = Object.assign({}, m.ex, m.exs && m.exs[desenho]);
    Object.keys(ex).forEach(k => {
      const trava = tem(TRAVADOS, id, k) || mais.indexOf(k) >= 0, fato = trava || tem(PRECISA, id, k) || tem(OPCIONAL, id, k);
      if (!trava && !vazio(ed[k])) dados[k] = ed[k];
      else if (!trava && k in ed && fato) dados[k] = '';
      else if (!vazio(sis[k])) dados[k] = sis[k];
      else if (!vazio(cfg[k])) dados[k] = cfg[k];
      else dados[k] = fato ? '' : ex[k];
    });
    const rot = k => { const c = m.campos.find(x => x[0] === k); return c ? c[1] : k; };
    return { dados, faltam: (PRECISA[id] || []).filter(k => vazio(dados[k])).map(rot) };
  }

  /** op.completo = true: usa os dados como vieram, sem completar com o exemplo (use com o montar). */
  function pintar(id, op) {
    usarNicho(op.studio && op.studio.nicho);
    const m = achar(id), mod = L.MODELOS[op.modelo] ? op.modelo : 'basico', d = op.completo ? Object.assign({}, op.dados) : dadosDe(m, op.dados), pg = op.pagina || 0, n = paginas(id, op.dados), fmt = m.so || op.formato || 'story', t = m.tam || (fmt === 'feed' ? [1080, 1350] : [1080, 1920]);
    const az = window.LumiAzul && LumiAzul.ehAzul(op.paleta), chaoAz = az && (id === 'data' ? { natal: 3, fogos: 2, flores: 1, coracoes: 2 }[d.desenho] : id === 'regras' || id === 'vago' ? 2 : m.chaoM && m.chao);   // no azul-petróleo o fundo não depende do modelo
    const chao = chaoAz || m.chaoM && m.chaoM[mod] || m.chaoDM && m.chaoDM[mod] && m.chaoDM[mod][d.desenho] || (m.chaoDe ? m.chaoDe(pg, n) : m.chaoD ? m.chaoD(d) : m.chao);
    const C = L.criar({ modelo: mod, paleta: op.paleta && op.paleta.length ? op.paleta : L.PALETAS[mod], studio: Object.assign({ nome: 'Seu studio' }, op.studio), fotos: (op.fotos || []).filter(Boolean) }, chao, t[0], t[1]);
    m.desenhar(C, d, pg, n);
    if (!m.semMarca) { if (!C.semTopo) topo(C, m.claroTopo ? '#ffffff' : null); if (!C.semPe) rodape(C, op.botao === undefined ? m.cta : op.botao, C.pe); }
    return C.cv;
  }
  window.LumiArtes = { lista: M, grupos: GRUPOS, modelos: L.MODELOS, paletas: L.PALETAS, fontes: L.fontes, paginas, dadosDe, campos, montar, pintar, usarNicho };
})();
