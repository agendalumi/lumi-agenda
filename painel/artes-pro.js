/**
 * LUMI AGENDA – artes-pro.js
 * As mídias mais usadas em versão profissional: cada uma é uma cena com um objeto de verdade.
 *   antes       papel rasgado entre as duas fotos      vago        relógio de placas em cima da mesa
 *   promo       etiqueta de loja pendurada             cardapio    cardápio preso numa barra dourada
 *   depoimento  foto revelada e bilhete com fita
 *
 * Vem logo DEPOIS do artes-midias.js:
 *   <script src="artes-midias.js"></script>
 *   <script src="artes-pro.js"></script>
 *
 * Só troca o DESENHO. Os campos, os textos e o que é travado continuam no artes-midias.js.
 * Para voltar uma mídia ao desenho antigo, apague o bloco dela aqui.
 * Papel, metal e sombras são desenhados aqui mesmo, na cor do site: não precisa de nenhuma imagem.
 */
(function () {
  'use strict';
  const L = window.LumiArtesBase, A = window.LumiArtes, { mix, alfa, sobre, B, pilha, foto, veu, topo, sorteio } = L;
  const alt = (C, s, f) => C.story ? s : f;
  const espaco = C => ({ luxo: 6, requinte: 4, editorial: 1 })[C.m] || 2;   // espaço entre as letras das etiquetas
  const nobre = C => !!C.M.metal;                                            // modelos com dourado
  const semCanto = C => C.m === 'luxo' || C.m === 'editorial';
  /** Troca o desenho (e, se precisar, o fundo e as fotos) de uma mídia que já existe. */
  const trocar = (id, o) => Object.assign(A.lista.find(m => m.id === id), o);
  /** Altura de verdade dos números, em parte do tamanho da letra. */
  const altura = (C, t, k) => { C.g.font = C.F(k || 'num', 100); return (C.g.measureText(String(t)).actualBoundingBoxAscent || 70) / 100; };

  // ---------------------------------------------------------------
  // Materiais
  // ---------------------------------------------------------------
  function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /** Ruído suave que se repete sem emenda. n = quantos pontos em cada lado. */
  function ruido(n, s) { const r = sorteio(s), v = Array.from({ length: n * n }, r); return (x, y) => { x = (x % 1 + 1) % 1 * n; y = (y % 1 + 1) % 1 * n; const i = Math.floor(x), j = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - i), w = f(y - j), p = (a, b) => v[(a % n) + (b % n) * n]; return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - w) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * w; }; }
  let PAPEL = null;
  /** Papel bom é quase liso: nuvens bem fracas, grão miúdo e umas fibras finas. Repete sem emenda. */
  function papel() {
    if (PAPEL) return PAPEL;
    const n = 512, c = tela(n, n), q = c.getContext('2d'), d = q.createImageData(n, n), a = ruido(7, 3), b = ruido(170, 9), r = sorteio(21);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (x + y * n) * 4, v = 127 + (a(x / n, y / n) - .5) * 14 + (b(x / n, y / n) - .5) * 20 + (r() - .5) * 13; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
    q.putImageData(d, 0, 0); q.lineCap = 'round';
    for (let i = 0; i < 420; i++) { const x = r() * n, y = r() * n, g = r() * 6.3, l = 8 + r() * 26, cv = (r() - .5) * 14; q.strokeStyle = r() > .5 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.1)'; q.lineWidth = .7 + r() * .7; [0, -n].forEach(u => [0, -n].forEach(w => { q.beginPath(); q.moveTo(x + u, y + w); q.quadraticCurveTo(x + u + Math.cos(g) * l / 2 + cv, y + w + Math.sin(g) * l / 2 - cv, x + u + Math.cos(g) * l, y + w + Math.sin(g) * l); q.stroke(); })); }
    return (PAPEL = c);
  }
  /** Passa o papel por cima do que já está pintado dentro do recorte atual. */
  function textura(C, x, y, w, h, a) { const g = C.g; g.save(); g.globalCompositeOperation = 'hard-light'; g.globalAlpha = a; g.fillStyle = g.createPattern(papel(), 'repeat'); g.fillRect(x, y, w, h); g.restore(); }
  /** Duas sombras: a curta, do contato, e a comprida, da luz da sala. */
  function sombras(C, traco, f) {
    const g = C.g; f = f || 1; [[90, 46, 34, .30], [26, 14, 10, .26], [5, 3, 2, .3]].forEach(s => { g.save(); g.shadowColor = 'rgba(20,10,8,' + s[3] * f + ')'; g.shadowBlur = s[0]; g.shadowOffsetY = s[1]; g.shadowOffsetX = s[2] * .5; traco(); g.fillStyle = '#6b5a52'; g.fill(); g.restore(); });
  }
  /** Uma folha de papel: sombra, cor, relevo, luz e a espessura na borda. caixa = [x, y, w, h]. */
  function folha(C, traco, caixa, cor, o) {
    const g = C.g, [x, y, w, h] = caixa; o = o || {}; sombras(C, traco, o.sombra);
    g.save(); traco(); g.clip(); g.fillStyle = cor; g.fillRect(x - 9, y - 9, w + 18, h + 18); textura(C, x - 9, y - 9, w + 18, h + 18, o.rel || .34);
    const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, 'rgba(255,255,255,.26)'); l.addColorStop(.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(60,25,10,.13)'); g.fillStyle = l; g.fillRect(x, y, w, h); g.restore();
    g.save(); traco(); g.clip(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.6)'; g.translate(1, 1); traco(); g.stroke(); g.translate(-2.5, -2.5); g.strokeStyle = 'rgba(50,20,10,.2)'; traco(); g.stroke(); g.restore();
  }
  /** Metal escovado na cor do modelo (dourado nos que têm dourado). */
  function metal(C, x, y, w, h, cor) {
    const g = C.g, c = cor || (nobre(C) || C.m === 'delicado' ? '#c79a55' : '#b9b6b2'), l = g.createLinearGradient(0, y, 0, y + h);
    [[0, '#ffffff', .55], [.1, '#ffffff', .75], [.24, '#000000', .06], [.5, '#ffffff', .28], [.72, '#000000', .3], [.92, '#000000', .5], [1, '#ffffff', .1]].forEach(p => l.addColorStop(p[0], mix(c, p[1], p[2]))); g.fillStyle = l; g.fillRect(x, y, w, h);
    const r = sorteio(5); for (let i = 0; i < h * 1.6; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.09)' : 'rgba(40,20,0,.09)'; g.fillRect(x + r() * w * .5 - w * .2, y + r() * h, w * (.3 + r() * .7), 1); }
    const b = g.createLinearGradient(x, 0, x + w, 0); [[0, .22, 0], [.2, 0, 255], [.33, .38, 255], [.45, 0, 255], [1, .26, 0]].forEach(p => b.addColorStop(p[0], 'rgba(' + [p[2], p[2], p[2]] + ',' + p[1] + ')')); g.fillStyle = b; g.fillRect(x, y, w, h);
  }
  /** Luz da janela na parede. Chame ANTES dos objetos: a sombra das folhas fica atrás deles e nunca passa por cima de texto.
   *  Delicado e azul-petróleo já trazem folhas no fundo, e o Requinte as fitas: neles entra só a claridade. */
  function luzDaJanela(C, a) {
    const { g, W, H } = C;
    if (!C.az && C.m !== 'delicado' && C.m !== 'requinte') {
      const k = 14, p = tela(Math.round(W / k), Math.round(H / k)), q = p.getContext('2d'), r = sorteio(12); q.scale(1 / k, 1 / k); q.fillStyle = q.strokeStyle = '#2a1410';
      const galho = (x, y, ang, t) => { q.save(); q.translate(x, y); q.rotate(ang); q.lineWidth = 14; q.beginPath(); q.moveTo(0, 0); q.lineTo(t, 0); q.stroke(); for (let i = 1; i < 9; i++) [1, -1].forEach(s => { const l = t * (.4 - i * .025) * (.85 + r() * .3); q.save(); q.translate(t * i / 9, 0); q.rotate(s * (.95 - i * .05)); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(l * .5, -l * .16, l, 0); q.quadraticCurveTo(l * .5, l * .16, 0, 0); q.fill(); q.restore(); }); q.restore(); };
      galho(W * 1.16, H * .26, 2.35, W * .8); galho(-W * .16, H * .74, -.75, W * .8);
      const m = tela(p.width * 3, p.height * 3), n = m.getContext('2d'); n.imageSmoothingQuality = 'high'; n.drawImage(p, 0, 0, m.width, m.height);
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, W, H); g.restore();
    }
    const e = g.createRadialGradient(W * .12, 0, 0, W * .12, 0, H * .9); e.addColorStop(0, 'rgba(255,240,214,.2)'); e.addColorStop(1, 'rgba(255,240,214,0)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
  }
  /** Nome do studio impresso num objeto da cena, com a letra do modelo. y é a linha de base. */
  function marca(C, cx, y, w, px, cor) {
    const nb = C.m === 'luxo' || C.m === 'requinte', k = nb ? 'caps' : C.m === 'aurora' ? 'scr' : C.m === 'delicado' ? 'tit' : 'forte', n = nb ? C.S.nome.toUpperCase() : C.S.nome, sp = nb ? (n.length > 26 ? 2 : 6) : 0;
    const p0 = nb ? px * .82 : px; let p = C.cabe(n, k, p0, w, sp); if (p > p0 * .82) { C.txt(n, cx, y, k, p, cor, 'center', sp); return 0; }
    // nome comprido: duas linhas em vez de letra miúda. Devolve quanto desceu.
    const ls = C.linhas(n, k, p0 * .94, w * .8); p = Math.min.apply(null, ls.map(l => C.cabe(l, k, p0 * .94, w, sp))); ls.forEach((l, i) => C.txt(l, cx, y + i * p0 * 1.12, k, p, cor, 'center', sp)); return (ls.length - 1) * p0 * 1.12;
  }
  /** Foto no fundo da cena, tingida com a cor do site. */
  function fotoTingida(C, forca) {
    const { g, W, H, T } = C; if (!C.fotos.length) return;
    g.save(); g.globalCompositeOperation = 'luminosity'; g.globalAlpha = forca; foto(C, 0, 0, 0, W, H); g.restore(); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .5; g.fillStyle = T.fundo; g.fillRect(0, 0, W, H); g.restore();
  }
  const girar = (C, x, y, graus, fn) => { const g = C.g; g.save(); g.translate(x, y); g.rotate(graus * Math.PI / 180); g.translate(-x, -y); fn(); g.restore(); };
  /** Linha de informações, separadas por fios: [['DIA', 'Hoje'], ['SERVIÇO', 'Lash lifting']]. */
  function ficha(C, x0, y, w, h, itens, pesos, cor, acc) {
    const g = C.g, tot = pesos.reduce((a, b) => a + b, 0), linha = alfa(cor, .3); let x = x0; g.fillStyle = linha; g.fillRect(x0, y, w, 2); g.fillRect(x0, y + h, w, 2);
    itens.forEach((t, i) => {
      const cw = w * pesos[i] / tot, pd = i ? 36 : 0, cx = C.esq ? x + pd : x + cw / 2, al = C.esq ? 'left' : 'center', lw = cw - (C.esq ? pd + 20 : itens.length < 2 ? 0 : 48);
      if (i) { g.fillStyle = linha; g.fillRect(x, y + h * .2, 2, h * .6); } C.txt(t[0].toUpperCase(), cx, y + h * .3, 'caps', alt(C, 27, 24), acc, al, espaco(C));
      let px = alt(C, 48, 42), ls = C.linhas(t[1], 'forte', px, lw); while ((ls.length > 2 || ls.length * px * 1.12 > h * .52 || ls.some(l => C.larg(l, 'forte', px) > lw)) && px > 20) { px *= .95; ls = C.linhas(t[1], 'forte', px, lw); }
      ls.forEach((l, j) => C.txt(l, cx, y + h * .68 + px * .3 + (j - (ls.length - 1) / 2) * px * 1.12, 'forte', px, cor, al)); x += cw;
    });
  }

  // ===============================================================
  // Antes e depois: papel rasgado. estilo: 'lado' ou 'cima'
  // ===============================================================
  /** Linha de rasgo, em pontos. De (0) até (tam); devolve o desvio em cada passo. inc = quanto ela vai de lado até o fim. */
  function rasgo(tam, amp, s, inc) { const a = ruido(7, s), b = ruido(40, s + 1), c = ruido(230, s + 2), o = []; for (let i = 0; i <= tam; i += 4) { const t = i / tam * .97; o.push([i, (a(t, .3) - .5) * amp * 2 + (b(t, .6) - .5) * amp * .5 + (c(t, .2) - .5) * amp * .2 + (inc || 0) * (t - .5)]); } return o; }
  /** Folha rasgada por cima do que já existe. lado: 'baixo' (rasgo embaixo), 'cima' (rasgo em cima) ou 'dir' (rasgo à direita). */
  function rasgada(C, lado, pos, amp, s, miolo, pintar, inc) {
    const { g, W, H } = C, dir = lado === 'dir', tam = dir ? H : W, sinal = lado === 'cima' ? -1 : 1, linha = rasgo(tam, amp, s, inc), cm = miolo || '#f8f4ec', r = sorteio(s + 7), n1 = ruido(9, s + 40), n2 = ruido(46, s + 41), n3 = ruido(260, s + 42);
    // largura do miolo: em uns trechos quase some, em outros abre bastante
    const larg = linha.map((p, i) => { const t = i / linha.length * .97, v = Math.max(0, n1(t, .5) * .95 + n2(t, .2) * .5 - .38); return 4 + Math.pow(v, 1.5) * 38 + n3(t, .7) * 4; });
    const caminho = extra => { g.beginPath(); const fora = sinal > 0 ? -60 : H + 60; if (dir) { g.moveTo(-60, -60); linha.forEach((p, i) => g.lineTo(pos + p[1] + extra(i), p[0] === 0 ? -60 : p[0])); g.lineTo(pos + linha[linha.length - 1][1], H + 60); g.lineTo(-60, H + 60); } else { g.moveTo(-60, fora); g.lineTo(-60, pos + linha[0][1]); linha.forEach((p, i) => g.lineTo(p[0], pos + p[1] + sinal * extra(i))); g.lineTo(W + 60, pos + linha[linha.length - 1][1]); g.lineTo(W + 60, fora); } g.closePath(); };
    const borda = i => larg[i];
    // fibras soltas: de = distância do rasgo onde nascem; vai = para fora (1) ou para dentro (-1)
    const fibras = (de, vai, chance, max, a) => { g.lineCap = 'round'; linha.forEach((p, i) => { if (r() > chance) return; const v = de(i), l = 2 + Math.pow(r(), 3) * max, t = (r() - .5) * 2.1, x = Math.cos(t) * l * vai, y = Math.sin(t) * l; g.strokeStyle = alfa(cm, a * (.5 + r() * .5)); g.lineWidth = .8 + r() * .9; g.beginPath(); if (dir) { g.moveTo(pos + p[1] + v, p[0]); g.quadraticCurveTo(pos + p[1] + v + x * .6, p[0] + y * .2, pos + p[1] + v + x, p[0] + y); } else { const yy = pos + p[1] + sinal * v; g.moveTo(p[0], yy); g.quadraticCurveTo(p[0] + y * .2, yy + sinal * x * .6, p[0] + y, yy + sinal * x); } g.stroke(); }); };
    // a luz vem do alto, à esquerda: a folha de baixo quase não faz sombra para cima
    (lado === 'cima' ? [[34, 0, .34], [9, -2, .34]] : [[62, 24, .36], [16, 7, .32], [5, 2, .3]]).forEach(k => { g.save(); g.shadowColor = 'rgba(15,6,4,' + k[2] + ')'; g.shadowBlur = k[0]; g.shadowOffsetX = dir ? k[1] : 4; g.shadowOffsetY = dir ? 5 : k[1]; caminho(borda); g.fillStyle = cm; g.fill(); g.restore(); });
    fibras(borda, 1, .6, 10, .6);
    g.save(); caminho(borda); g.clip(); g.fillStyle = cm; g.fillRect(0, 0, W, H); textura(C, 0, 0, W, H, .8);   // o miolo do papel, que aparece no rasgo
    [[15, .07], [7, .1], [3, .14]].forEach(k => { caminho(() => 0); g.lineWidth = k[0]; g.strokeStyle = 'rgba(70,38,20,' + k[1] + ')'; g.stroke(); }); g.restore();
    g.save(); caminho(() => 0); g.clip(); pintar(); g.restore(); fibras(() => 0, -1, .5, 6, .7);
  }
  /** Tirinha de papel com uma palavra. */
  function tira(C, t, x, y, px, graus, cor, al) {
    const w = C.larg(t, 'scr', px) + px * 1.05, h = px * 1.5, x0 = al === 'right' ? x - w : x, g = C.g;
    girar(C, x0 + w / 2, y, graus, () => { const tr = () => { g.beginPath(); g.moveTo(x0, y - h / 2 + 3); g.lineTo(x0 + w - 4, y - h / 2); g.lineTo(x0 + w, y + h / 2 - 4); g.lineTo(x0 + 5, y + h / 2); g.closePath(); }; folha(C, tr, [x0, y - h / 2, w, h], cor, { sombra: .8 }); C.txt(t, x0 + w / 2, y + px * .3 * C.M.scr[1] * (nobre(C) ? .8 : 1), 'scr', px, sobre(cor, '#2b1d1a'), 'center'); });
  }
  A.lista.push({ id: 'antes', grupo: 'trabalho', oculta: 1, nome: 'Antes e depois', dica: 'Logo depois do atendimento, com a foto autorizada.', chao: 1, cta: 'Agende pelo link na bio', foto: 2,
    campos: [['servico', 'Serviço', 'text']], ex: { servico: 'Design com henna', rotA: 'antes', rotD: 'depois', estilo: 'lado' },
    desenhar(C, d) {
      const { g, W, H, T } = C, lado = d.estilo !== 'cima', faixa = alt(C, C.az ? 338 : 300, C.az ? 190 : 158), h = alt(C, 1290, 860), my = (faixa + h) / 2 + 6, chapa = tela(W, H); chapa.getContext('2d').drawImage(C.cv, 0, 0);
      const nomeDe = t => String(t).toLowerCase(), px = alt(C, 92, 76), cd = T.accC, miolo = C.m === 'luxo' ? '#d9b36c' : null, y0 = faixa - 40;
      // as duas fotos recebem o mesmo tamanho, o mesmo corte e nenhum filtro
      if (lado) { const m = W / 2, w = m + 46, hf = h + 50 - y0; foto(C, 1, W - w, y0, w, hf); rasgada(C, 'dir', m - 8, 24, 31, null, () => foto(C, 0, 0, y0, w, hf), 44); }
      else { const hf = (h - faixa) / 2 + 86; foto(C, 1, 0, h + 40 - hf, W, hf, { fy: .4 }); rasgada(C, 'baixo', my, 22, 17, null, () => foto(C, 0, 0, y0, W, hf, { fy: .4 })); }
      // a folha do site foi rasgada no meio: o nome fica na parte de cima e o serviço na de baixo
      rasgada(C, 'baixo', faixa, 20, 71, miolo, () => { g.drawImage(chapa, 0, 0); textura(C, 0, 0, W, faixa + 60, .3); }, -14);
      rasgada(C, 'cima', h, 28, 53, miolo, () => { g.drawImage(chapa, 0, 0); textura(C, 0, h - 60, W, H - h + 60, .3); });
      const ye = h - alt(C, 112, 98); if (lado) { tira(C, nomeDe(d.rotA), 44, ye, px, -4, '#fffaf3'); tira(C, nomeDe(d.rotD), W - 44, ye - 14, px, 3, cd, 'right'); } else { const p2 = alt(C, 84, 62); tira(C, nomeDe(d.rotA), 44, my - alt(C, 46, 22), p2, -4, '#fffaf3'); tira(C, nomeDe(d.rotD), 44, h - alt(C, 50, 24), p2, -3, cd);   // em cima do rasgo, para não cobrir o trabalho
      }
      const y = h + alt(C, 50, 34), fim = H - alt(C, 330, 200) - alt(C, 52, 32); pilha(C, [B.tit(d.servico || 'Antes e depois', alt(C, 138, 104), { lin: 2 })], { x: C.mg, y, w: W - 2 * C.mg, h: fim - y }, 'meio');
    } });

  // ===============================================================
  // Abriu um horário: relógio de placas em cima da mesa
  // ===============================================================
  function relogio(C, hora, cx, yb, larg) {
    const { g } = C, t = String(hora).trim(), curta = t.length <= 5, partes = curta ? [...t] : [t], n = partes.filter(p => p !== ':').length, pd = larg * .05, gp = larg * .016, dois = larg * .055, w = (larg - 2 * pd - gp * (partes.length - 1) - dois * partes.filter(p => p === ':').length) / n, h = curta ? Math.min(w * 1.52, larg * .33) : larg * .26, H0 = h + 2 * pd * .92, x0 = cx - larg / 2, y0 = yb - H0, r = larg * .045;
    const cx0 = nobre(C) ? '#c39a58' : C.T.acc, traco = () => { g.beginPath(); g.roundRect(x0, y0, larg, H0, r); };
    // sombra na mesa (larga e, colada nos pés, a do contato), pés e caixa
    const chao = yb + 18; for (let i = 14; i > 0; i--) { g.fillStyle = 'rgba(8,3,3,.042)'; g.beginPath(); g.ellipse(cx + 22, chao - 2, larg * (.45 + i * .009), 5 + i * 3.1, 0, 0, 7); g.fill(); }
    [-1, 1].forEach(s => { const px = cx + s * larg * .34, l = g.createLinearGradient(0, yb - 4, 0, chao); l.addColorStop(0, '#0d0a0b'); l.addColorStop(.6, '#2d2628'); l.addColorStop(1, '#0a0708'); for (let i = 5; i > 0; i--) { g.fillStyle = 'rgba(4,1,1,.2)'; g.beginPath(); g.ellipse(px + 5, chao, 46 + i * 5, 2 + i * 1.7, 0, 0, 7); g.fill(); } g.fillStyle = l; g.beginPath(); g.roundRect(px - 46, yb - 8, 92, 26, 7); g.fill(); });
    sombras(C, traco, .8); g.save(); traco(); g.clip(); if (nobre(C)) metal(C, x0, y0, larg, H0, cx0); else { g.fillStyle = cx0; g.fillRect(x0, y0, larg, H0); const l = g.createLinearGradient(0, y0, 0, yb); [[0, 'rgba(255,255,255,.5)'], [.07, 'rgba(255,255,255,.16)'], [.5, 'rgba(255,255,255,0)'], [.93, 'rgba(0,0,0,.26)'], [1, 'rgba(0,0,0,.42)']].forEach(p => l.addColorStop(p[0], p[1])); g.fillStyle = l; g.fillRect(x0, y0, larg, H0); } g.restore();
    const ix = x0 + pd * .56, iy = y0 + pd * .5, iw = larg - pd * 1.12, ih = H0 - pd; g.save(); g.beginPath(); g.roundRect(ix, iy, iw, ih, r * .62); g.fillStyle = '#0c090a'; g.fill(); g.clip(); g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); g.restore(); C.ret(ix, iy + 2, iw, ih, r * .62, null, 'rgba(255,255,255,.28)', 2);
    const fundo = mix('#211c1e', C.T.fundo, .18), y = y0 + (H0 - h) / 2, m = y + h / 2; let x = x0 + pd;
    partes.forEach(p => {
      if (p === ':') { [-.17, .17].forEach(k => { g.fillStyle = '#f7f0e6'; g.beginPath(); g.arc(x + dois / 2, m + h * k, larg * .0125, 0, 7); g.fill(); }); x += dois + gp; return; }
      const q = w * .075; g.save(); g.beginPath(); g.roundRect(x, y, w, h, q); g.clip();
      [[y, h / 2, '#ffffff', .2, 0, '#000000', .1], [m, h / 2, '#ffffff', .16, 0, '#000000', .34]].forEach(k => { const l = g.createLinearGradient(0, k[0], 0, k[0] + k[1]); l.addColorStop(0, mix(fundo, k[2], k[3])); l.addColorStop(.55, fundo); l.addColorStop(1, mix(fundo, k[5], k[6])); g.fillStyle = l; g.fillRect(x, k[0], w, k[1]); });
      let px = 900; const ab = altura(C, p === '1' ? '0' : p); px = Math.min(h * .68 / ab, C.cabe(p.length > 1 ? p : '0', 'num', 900, w * (p.length > 1 ? .9 : .88))); C.txt(p, x + w / 2, m + px * ab / 2, 'num', px, '#fbf4ea', 'center');
      const s = g.createLinearGradient(0, y, 0, m); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(.6, 'rgba(0,0,0,.02)'); s.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = s; g.fillRect(x, y, w, h / 2);   // a placa de cima dobra para dentro
      g.fillStyle = '#050304'; g.fillRect(x, m - 3, w, 6); g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(x, m + 3, w, 2); g.restore();
      [x - 2, x + w - 8].forEach(u => { const l = g.createLinearGradient(0, m - 22, 0, m + 22); l.addColorStop(0, '#5d5557'); l.addColorStop(.35, '#e2dbd6'); l.addColorStop(1, '#3a3335'); g.fillStyle = l; g.beginPath(); g.roundRect(u, m - 22, 10, 44, 3); g.fill(); });
      x += w + gp;
    });
    // reflexo leve no tampo, que some logo
    const rf = alt(C, 54, 44), t2 = tela(Math.ceil(larg), rf), q2 = t2.getContext('2d'), ap = q2.createLinearGradient(0, 0, 0, rf); q2.translate(0, rf); q2.scale(1, -1); q2.drawImage(C.cv, x0, chao - rf, larg, rf, 0, 0, larg, rf); q2.setTransform(1, 0, 0, 1, 0, 0); ap.addColorStop(0, 'rgba(0,0,0,.28)'); ap.addColorStop(1, 'rgba(0,0,0,0)'); q2.globalCompositeOperation = 'destination-in'; q2.fillStyle = ap; q2.fillRect(0, 0, larg, rf); g.drawImage(t2, x0, chao);
    return y0;
  }
  trocar('vago', { claroTopo: 0, desenhar(C, d) {
    const { g, W, H, T } = C, mesa = alt(C, 930, 600), chapa = tela(W, H); chapa.getContext('2d').drawImage(C.cv, 0, 0);
    if (C.fotos.length) { foto(C, 0, 0, 0, W, mesa + 10, { fy: alt(C, .4, .56) }); veu(C, alt(C, 420, 240), 0, alt(C, .62, .72)); }
    else { const p = g.createLinearGradient(0, 0, W, mesa); p.addColorStop(0, mix(T.fundo, T.acc, .22)); p.addColorStop(1, mix(T.fundo, '#000000', .1)); g.fillStyle = p; g.fillRect(0, 0, W, mesa + 10); luzDaJanela(C, .4); veu(C, alt(C, 420, 240), 0, .4); }   // sem foto, uma parede na cor do site
    veu(C, mesa * .5, mesa, .86, mix(T.fundo2, '#000000', .3));   // a foto vai escurecendo até encostar na mesa
    g.save(); g.beginPath(); g.rect(0, mesa, W, H); g.clip(); g.drawImage(chapa, 0, 0); let l = g.createLinearGradient(0, mesa, 0, mesa + alt(C, 330, 220)); [[0, .02], [.05, .13], [.2, .17], [1, 0]].forEach(p => l.addColorStop(p[0], 'rgba(255,244,230,' + p[1] + ')')); g.fillStyle = l; g.fillRect(0, mesa, W, H); g.restore();
    l = g.createLinearGradient(0, 0, W, 0); [[0, .3], [.3, .16], [1, .04]].forEach(p => l.addColorStop(p[0], 'rgba(255,246,232,' + p[1] + ')')); g.fillStyle = l; g.fillRect(0, mesa - 1, W, 2);   // tampo da mesa
    relogio(C, d.hora, W / 2, mesa + alt(C, 96, 62), alt(C, 960, 850)); C.semTopo = 1; topo(C, '#ffffff');
    const fim = H - alt(C, 330, 200) - alt(C, 56, 32), hf = alt(C, 180, 134), y = mesa + alt(C, 156, 98);
    pilha(C, [B.tit('Abriu um horário', alt(C, 150, 108), { lin: C.m === 'moderno' ? 2 : 1 })], { x: C.esq ? C.mg : C.mg - 20, y, w: W - 2 * C.mg + (C.esq ? 0 : 40), h: fim - hf - y - alt(C, 24, 12) }, 'meio');
    ficha(C, C.mg, fim - hf, W - 2 * C.mg, hf, [['Dia', d.quando]].concat(d.servico ? [['Serviço', d.servico]] : []), d.servico ? [d.quando.length > 8 ? .85 : .55, 1] : [1], T.tinta, T.acc);
  } });

  // ===============================================================
  // Promoção: etiqueta de loja pendurada
  // ===============================================================
  trocar('promo', { foto: 1, desenhar(C, d) {
    const { g, W, H, T } = C; fotoTingida(C, .7); veu(C, H * .3, 0, .45, T.fundo2); veu(C, H * .6, H, .7, T.fundo2); luzDaJanela(C, .22); C.semTopo = 1; C.pe = T.tinta;   // o nome do studio vai impresso na etiqueta
    const w = alt(C, 800, 690), h = alt(C, 1236, 950), y = alt(C, 258, 104), q = alt(C, 150, 116), cx = W / 2 - (y + h / 2) * .055, x = cx - w / 2, fy = y + q * .62, cor = T.cartao === '#ffffff' ? '#fffaf2' : T.cartao, K = T.tintaC, ac = T.accC;
    if (C.az) C.quadro('#ffffff');
    /** Cordão torcido: corpo, volta clara e fios na diagonal. */
    const cordao = (x1, s, luz) => { const c = () => { g.beginPath(); g.moveTo(cx + s * 3, fy + 8); g.bezierCurveTo(cx + s * 30, fy - q * .9, x1, y * .5, x1, -80); }, P = [[cx + s * 3, fy + 8], [cx + s * 30, fy - q * .9], [x1, y * .5], [x1, -80]], base = mix(ac, '#ffffff', luz ? .16 : .02), em = (t, i) => { const u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; };
      g.save(); g.lineCap = 'round'; g.save(); g.shadowColor = 'rgba(20,8,6,' + (luz ? .42 : .3) + ')'; g.shadowBlur = 9; g.shadowOffsetX = 9; g.shadowOffsetY = 11; g.lineWidth = 12; g.strokeStyle = mix(base, '#000000', .34); c(); g.stroke(); g.restore(); g.lineWidth = 9; g.strokeStyle = base; c(); g.stroke();
      const n = Math.round((fy + 90) / 8); for (let i = 1; i < n; i++) { const px = em(i / n, 0), py = em(i / n, 1); g.lineWidth = 2; g.strokeStyle = 'rgba(30,10,6,.36)'; g.beginPath(); g.moveTo(px - 5, py + 4); g.lineTo(px + 5, py - 4); g.stroke(); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(px - 4, py + .5); g.lineTo(px + 2, py - 4); g.stroke(); } g.restore(); };
    girar(C, cx, 0, -3.2, () => {
      cordao(cx + 30, 1, 0);   // esta ponta passa por trás da etiqueta
      const forma = () => { g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + w - q, y); g.lineTo(x + w, y + q); g.lineTo(x + w, y + h - 16); g.quadraticCurveTo(x + w, y + h, x + w - 16, y + h); g.lineTo(x + 16, y + h); g.quadraticCurveTo(x, y + h, x, y + h - 16); g.lineTo(x, y + q); g.closePath(); };
      const traco = () => { forma(); g.moveTo(cx + 26, fy); g.arc(cx, fy, 26, 0, 7, true); };
      folha(C, traco, [x, y, w, h], cor); g.save(); g.translate(cx, y + h / 2); g.scale(1 - 44 / w, 1 - 44 / h); g.translate(-cx, -y - h / 2); forma(); g.restore(); g.strokeStyle = alfa(ac, .75); g.lineWidth = 3; g.stroke();
      // ilhós de metal e o cordão, que passa pelo furo
      const an = g.createLinearGradient(cx - 44, fy - 44, cx + 44, fy + 44), mt = nobre(C) || C.m === 'delicado' ? '#c79a55' : '#aaa6a3'; [[0, .85], [.3, .1], [.5, .6], [.75, -.45], [1, .3]].forEach(p => an.addColorStop(p[0], mix(mt, p[1] < 0 ? '#000000' : '#ffffff', Math.abs(p[1])))); C.sombra(8, 4, .4, () => { g.beginPath(); g.arc(cx, fy, 36, 0, 7); g.lineWidth = 19; g.strokeStyle = an; g.stroke(); });
      cordao(cx - 30, -1, 1); const desce = marca(C, cx, fy + alt(C, 112, 96), w - 170, alt(C, 44, 36), K);
      const px0 = x + alt(C, 70, 60), pw = w - 2 * (px0 - x), hf = alt(C, 190, 150), yf = y + h - hf - alt(C, 66, 54), t = pilha(C, [B.scr(d.titulo, alt(C, 124, 98), { lin: 2, cor: ac })], { x: px0, y: desce * .8 + fy + alt(C, 166, 124), w: pw, h: alt(C, 230, 165), al: 'center' }, 'topo');
      const n = String(d.pct), alto = altura(C, n), larg = p => C.larg(n, 'num', p) + Math.max(C.larg('%', 'num', p * .46), C.larg('off', 'scr', p * .3)) + p * .04; let px = 1000; while (px > 60 && (larg(px) > pw - 6 || px * alto > yf - t.y1 - alt(C, 116, 88))) px *= .97;
      const xn = cx - larg(px) / 2, yb = (t.y1 + yf) / 2 + px * alto / 2 - alt(C, 6, 8), xl = xn + C.larg(n, 'num', px) + px * .04;
      C.txt(n, xn, yb, 'num', px, K); C.txt('%', xl, yb - px * alto * .54, 'num', px * .46, K); C.txt('off', xl, yb - (nobre(C) ? px * .055 : 0), 'scr', px * (nobre(C) ? .265 : .3), ac);
      const e = C.esq; C.esq = false; ficha(C, px0, yf, pw, hf, [['Vale', String(d.servico)], ['Até', String(d.ate).split('-').reverse().slice(0, 2).join('/')]], [1, .44], K, ac); C.esq = e;
    });
  } });

  // ===============================================================
  // Serviços e preços: cardápio preso numa barra
  // ===============================================================
  const reais = v => { const n = Number(v) || 0; return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  const dur = m => { m = Number(m) || 0; return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : m + ' min'; };
  trocar('cardapio', { foto: 1, chao: 2, chaoM: { luxo: 1 }, desenhar(C, d, p, np) {
    const { g, W, H, T } = C, td = (Array.isArray(d.itens) ? d.itens : String(d.itens || '').split('\n')).map(l => l.trim()).filter(Boolean), por = Math.ceil(td.length / (np || 1)), it = td.slice((p || 0) * por, (p || 0) * por + por).map(l => l.split(';').map(s => s.trim()));
    luzDaJanela(C, .22); C.pe = C.m === 'editorial' ? null : T.tinta;
    const x = 80, w = W - 160, y = alt(C, C.az ? 376 : 360, C.az ? 214 : 182), fim = H - alt(C, 330, 200) - alt(C, 46, 28), h = fim - y, cor = C.m === 'luxo' ? '#f6eee0' : '#fffaf2', K = C.m === 'luxo' ? '#1c140c' : T.tintaC, ac = C.m === 'luxo' ? '#8a6424' : T.accC, pd = 62, xi = x + pd, wi = w - 2 * pd, traco = () => { g.beginPath(); g.rect(x, y, w, h); };
    folha(C, traco, [x, y, w, h], cor); let y1 = y + alt(C, 66, 54);
    // com foto: no story ela ocupa a largura toda; no feed fica ao lado do título, para sobrar altura para a lista
    const tem = C.fotos.length > 0, hf = alt(C, 256, 178), xf = C.story ? x : x + w * .47; if (tem) { g.save(); g.beginPath(); g.rect(xf, y, x + w - xf, hf); g.clip(); foto(C, 0, xf, y, x + w - xf, hf, { fy: .42 }); textura(C, xf, y, w, hf, .14); g.restore(); y1 = y + hf + 20; }
    const lado = tem && !C.story, t = lado ? { y1: y + hf } : pilha(C, [B.tit('Serviços', alt(C, 122, 108), { lin: 1, cor: K })], { x: xi, y: y1, w: wi, h: 300 }, 'topo'); if (lado) pilha(C, [B.tit('Serviços', 92, { lin: 1, cor: K })], { x: xi, y: y + 26, w: xf - xi - 34, h: hf - 26, al: 'left' }, 'meio');
    const y0 = t.y1 + (lado ? 30 : alt(C, 20, 16)), f2 = fim - alt(C, 34, 20), k = C.m === 'editorial' || nobre(C) ? 'tit' : 'forte';
    // nome comprido vai em duas linhas e ganha mais altura que os outros
    const linhasDe = pn => it.map(s => { const pr = reais(s[2]), wp = C.larg(pr, 'num', pn * 1.04), lim = wi - wp - 80; let q = k === 'tit' ? pn : pn * .84, ls = C.linhas(s[0], k, q, lim); const q0 = q; while ((ls.length > (q < q0 * .9 ? 2 : 1) || ls.some(l => C.larg(l, k, q) > lim)) && q > 18) { q *= .97; ls = C.linhas(s[0], k, q, lim); } return { s, pr, wp, q, ls }; });
    let pn = alt(C, 54, 48), li, hl, pt; const peso = r => 1 + (r.ls.length - 1) * .42; for (;;) { li = linhasDe(pn); hl = Math.min(alt(C, 160, 130), (f2 - y0) / li.reduce((a, r) => a + peso(r), 0)); if (pn <= hl * .43 || pn < 20) break; pn *= .97; } pt = Math.min(alt(C, 38, 36), hl * .33);
    let yl = y0 + (f2 - y0 - hl * li.reduce((a, r) => a + peso(r), 0)) / 2;
    li.forEach(({ s, pr, wp, q, ls }) => {
      const hr = hl * (1 + (ls.length - 1) * .42), yc = yl + hr / 2, um = q * 1.08, yb = yc - (q * .7 + um * (ls.length - 1) + (s[1] ? pt * 1.24 : 0)) / 2 + q * .7; yl += hr; ls.forEach((l, n) => C.txt(l, xi, yb + um * n, k, q, K)); if (s[1]) C.txt(dur(s[1]), xi, yb + um * (ls.length - 1) + pt * 1.24, 'txt', pt, mix(K, cor, .2)); C.txt(pr, xi + wi, yb, 'num', pn * 1.04, ac, 'right');
      const xa = xi + C.larg(ls[0], k, q) + 20; g.fillStyle = alfa(K, .42); for (let u = xi + wi - wp - 20; u > xa; u -= 15) { g.beginPath(); g.arc(u, yb - 4, 2.2, 0, 7); g.fill(); }
    });
    // barra de metal com parafusos
    const bx = x - 34, bw = w + 68, bh = alt(C, 62, 50), by = y - bh * .55, barra = () => { g.beginPath(); g.roundRect(bx, by, bw, bh, semCanto(C) ? 4 : 14); }; sombras(C, barra, 1.1); g.save(); barra(); g.clip(); metal(C, bx, by, bw, bh); g.restore();
    [bx + 52, bx + bw - 52].forEach((u, i) => { const v = by + bh / 2, r = bh * .27, l = g.createRadialGradient(u - r * .4, v - r * .5, 1, u, v, r); l.addColorStop(0, '#fff6e2'); l.addColorStop(.5, nobre(C) || C.m === 'delicado' ? '#b98a44' : '#a19d9a'); l.addColorStop(1, '#4b3a22'); C.sombra(6, 3, .5, () => { g.beginPath(); g.arc(u, v, r, 0, 7); g.fillStyle = l; g.fill(); }); g.save(); g.translate(u, v); g.rotate(i ? .5 : -.7); g.fillStyle = 'rgba(40,22,6,.8)'; g.fillRect(-r * .72, -2, r * 1.44, 4); g.restore(); });
  } });

  // ===============================================================
  // Avaliação de cliente: foto revelada e bilhete com fita
  // ===============================================================
  function fita(C, cx, cy, w, h, graus, cor) { const g = C.g; girar(C, cx, cy, graus, () => { const x = cx - w / 2, y = cy - h / 2, tr = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); for (let i = 0; i <= 8; i++) g.lineTo(x + w - (i % 2 ? 7 : 0), y + h * i / 8); g.lineTo(x, y + h); for (let i = 8; i >= 0; i--) g.lineTo(x + (i % 2 ? 7 : 0), y + h * i / 8); g.closePath(); }; g.save(); g.shadowColor = 'rgba(20,8,4,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 4; tr(); g.fillStyle = alfa(cor, .62); g.fill(); g.restore(); g.save(); tr(); g.clip(); textura(C, x, y, w, h, .3); const l = g.createLinearGradient(x, 0, x + w, 0); [[0, .3], [.2, 0], [.5, .24], [.75, 0], [1, .2]].forEach(p => l.addColorStop(p[0], 'rgba(255,255,255,' + p[1] + ')')); g.fillStyle = l; g.fillRect(x, y, w, h); g.restore(); }); }
  trocar('depoimento', { foto: 1, desenhar(C, d) {
    const { g, W, H, T } = C, tem = C.fotos.length > 0, cor = C.m === 'luxo' ? '#f8f1e4' : '#fffaf1', K = T.tintaC, ac = T.accC, fimY = H - alt(C, 270, 128), topoY = alt(C, 360, 196), w = alt(C, 890, 880), x = W / 2 - w / 2, pd = alt(C, 78, 62), r = alt(C, 48, 40);
    luzDaJanela(C, .22); C.pe = C.m === 'editorial' ? null : T.tinta;
    const blocos = [B.esp(alt(C, 26, 16)), B.box(alt(C, 62, 50), (a, y, b, hh) => L.estrelas(C, a, y + hh / 2, hh * .84, Math.round(d.nota), ac, 'left')), B.esp(alt(C, 30, 20)), B.tit(d.texto, tem ? alt(C, 88, 70) : alt(C, 112, 92), { cor: K, al: 'left' }), B.esp(alt(C, 34, 22)),
      B.box(r * (d.servico ? 3.1 : 2), (a, y, b, hh) => { const e = hh / (d.servico ? 3.1 : 2), yn = y + e * (d.servico ? 1.2 : 1.4), pn = C.cabe(d.nome, 'scr', e * 1.45, b - 80); g.fillStyle = alfa(K, .5); g.fillRect(a, yn - e * .36, 56, 3); C.txt(d.nome, a + 78, yn, 'scr', pn, ac); if (d.servico) C.txt(d.servico, a + 78, y + e * 2.85, 'txt', C.cabe(d.servico, 'txt', Math.max(e * .78, 30), b - 80), mix(K, cor, .2)); })];
    const ar = { x: x + pd, w: w - 2 * pd, y: 0, h: fimY - topoY - 2 * pd - (tem ? alt(C, 300, 170) : 0), al: 'left' }, tot = Math.min(ar.h, pilha(C, blocos, ar, 'topo', true)), hc = tot + 2 * pd, livre = fimY - topoY - hc, hp = Math.min(alt(C, 860, 620), livre + alt(C, 130, 90)), y = tem ? fimY - hc - Math.max(0, livre + alt(C, 130, 90) - hp) / 2 : topoY + livre / 2, yp = y - (hp - alt(C, 130, 90));
    if (tem) { const wp = Math.min(w - 40, Math.max(hp * 1.02, alt(C, 700, 620))), xp = W / 2 - wp / 2 + 26, m = 30; girar(C, xp + wp / 2, yp + hp / 2, 3.2, () => { folha(C, () => { g.beginPath(); g.rect(xp, yp, wp, hp); }, [xp, yp, wp, hp], '#fdfaf5', { rel: .16 }); g.save(); g.beginPath(); g.rect(xp + m, yp + m, wp - 2 * m, hp - 2 * m); g.clip(); foto(C, 0, xp + m, yp + m, wp - 2 * m, Math.min(hp - 2 * m, y - yp + 40), { fy: .42 }); const l = g.createLinearGradient(xp, yp, xp + wp, yp + hp); l.addColorStop(.2, 'rgba(255,255,255,.2)'); l.addColorStop(.42, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(xp, yp, wp, hp); g.restore(); }); }
    girar(C, W / 2, y + hc / 2, -1.8, () => { folha(C, () => { g.beginPath(); g.rect(x, y, w, hc); }, [x, y, w, hc], cor); fita(C, W / 2, y + 2, 250, 66, -2.5, mix(ac, '#ffffff', .42)); pilha(C, blocos, Object.assign(ar, { y: y + pd, h: tot + 2 }), 'topo'); });
  } });
})();
