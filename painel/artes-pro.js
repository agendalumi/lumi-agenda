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
  /** Textura de papel com relevo: a luz vem da esquerda, de cima. */
  function papel() {
    if (PAPEL) return PAPEL;
    const n = 420, c = tela(n, n), q = c.getContext('2d'), d = q.createImageData(n, n), a = ruido(150, 3), b = ruido(56, 9), e = ruido(9, 21), h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[x + y * n] = a(x / n, y / n) * .8 + b(x / n * 2, y / n) * .9 + e(x / n, y / n) * 2.4;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = x + y * n, v = 128 + (h[i] - h[(x + 1) % n + ((y + 1) % n) * n]) * 105; const k = i * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
    q.putImageData(d, 0, 0); return (PAPEL = c);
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
    g.save(); traco(); g.clip(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.5)'; g.translate(1.5, 1.5); traco(); g.stroke(); g.translate(-4, -4); g.strokeStyle = 'rgba(50,20,10,.16)'; traco(); g.stroke(); g.restore();
  }
  /** Metal escovado na cor do modelo (dourado nos que têm dourado). */
  function metal(C, x, y, w, h, cor) {
    const g = C.g, c = cor || (nobre(C) || C.m === 'delicado' ? '#c79a55' : '#b9b6b2'), l = g.createLinearGradient(0, y, 0, y + h);
    [[0, '#ffffff', .55], [.1, '#ffffff', .75], [.24, '#000000', .06], [.5, '#ffffff', .28], [.72, '#000000', .3], [.92, '#000000', .5], [1, '#ffffff', .1]].forEach(p => l.addColorStop(p[0], mix(c, p[1], p[2]))); g.fillStyle = l; g.fillRect(x, y, w, h);
    const r = sorteio(5); for (let i = 0; i < h * 1.6; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.09)' : 'rgba(40,20,0,.09)'; g.fillRect(x + r() * w * .5 - w * .2, y + r() * h, w * (.3 + r() * .7), 1); }
    const b = g.createLinearGradient(x, 0, x + w, 0); [[0, .22, 0], [.2, 0, 255], [.33, .38, 255], [.45, 0, 255], [1, .26, 0]].forEach(p => b.addColorStop(p[0], 'rgba(' + [p[2], p[2], p[2]] + ',' + p[1] + ')')); g.fillStyle = b; g.fillRect(x, y, w, h);
  }
  /** Sombra de folhas da janela por cima da cena toda: junta os objetos na mesma luz. */
  function luzDaJanela(C, a) {
    const { g, W, H } = C, k = 24, p = tela(Math.round(W / k), Math.round(H / k)), q = p.getContext('2d'), r = sorteio(12); q.scale(1 / k, 1 / k); q.fillStyle = q.strokeStyle = '#2a1410';
    const galho = (x, y, ang, t) => { q.save(); q.translate(x, y); q.rotate(ang); q.lineWidth = 14; q.beginPath(); q.moveTo(0, 0); q.lineTo(t, 0); q.stroke(); for (let i = 1; i < 9; i++) [1, -1].forEach(s => { const l = t * (.4 - i * .025) * (.85 + r() * .3); q.save(); q.translate(t * i / 9, 0); q.rotate(s * (.95 - i * .05)); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(l * .5, -l * .16, l, 0); q.quadraticCurveTo(l * .5, l * .16, 0, 0); q.fill(); q.restore(); }); q.restore(); };
    galho(W * 1.12, H * .04, 2.5, W * .9); galho(-W * .14, H * .98, -.62, W * .85);
    const m = tela(p.width * 3, p.height * 3), n = m.getContext('2d'); n.imageSmoothingQuality = 'high'; n.drawImage(p, 0, 0, m.width, m.height);
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, W, H); g.restore();
    const e = g.createRadialGradient(W * .12, 0, 0, W * .12, 0, H * .9); e.addColorStop(0, 'rgba(255,240,214,.2)'); e.addColorStop(1, 'rgba(255,240,214,0)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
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
      if (i) { g.fillStyle = linha; g.fillRect(x, y + h * .2, 2, h * .6); } C.txt(t[0].toUpperCase(), cx, y + h * .33, 'caps', alt(C, 27, 24), acc, al, espaco(C));
      let px = alt(C, 48, 42), ls = C.linhas(t[1], 'forte', px, lw); while ((ls.length > 2 || ls.length * px * 1.12 > h * .56 || ls.some(l => C.larg(l, 'forte', px) > lw)) && px > 20) { px *= .95; ls = C.linhas(t[1], 'forte', px, lw); }
      ls.forEach((l, j) => C.txt(l, cx, y + h * .66 + px * .3 + (j - (ls.length - 1) / 2) * px * 1.12, 'forte', px, cor, al)); x += cw;
    });
  }

  // ===============================================================
  // Antes e depois: papel rasgado. estilo: 'lado' ou 'cima'
  // ===============================================================
  /** Linha de rasgo, em pontos. De (0) até (tam); devolve o desvio em cada passo. */
  function rasgo(tam, amp, s) { const a = ruido(7, s), b = ruido(40, s + 1), c = ruido(230, s + 2), o = []; for (let i = 0; i <= tam; i += 4) { const t = i / tam * .97; o.push([i, (a(t, .3) - .5) * amp * 2 + (b(t, .6) - .5) * amp * .5 + (c(t, .2) - .5) * amp * .22]); } return o; }
  /** Folha rasgada por cima do que já existe. lado: 'baixo' (rasgo embaixo), 'cima' (rasgo em cima) ou 'dir' (rasgo à direita). */
  function rasgada(C, lado, pos, amp, s, miolo, pintar) {
    const { g, W, H } = C, dir = lado === 'dir', tam = dir ? H : W, sinal = lado === 'cima' ? -1 : 1, linha = rasgo(tam, amp, s), grosso = rasgo(tam, 15, s + 40);
    const caminho = extra => { g.beginPath(); const fora = sinal > 0 ? -60 : H + 60; if (dir) { g.moveTo(-60, -60); linha.forEach((p, i) => g.lineTo(pos + p[1] + extra(i), p[0] === 0 ? -60 : p[0])); g.lineTo(pos, H + 60); g.lineTo(-60, H + 60); } else { g.moveTo(-60, fora); g.lineTo(-60, pos + linha[0][1]); linha.forEach((p, i) => g.lineTo(p[0], pos + p[1] + sinal * extra(i))); g.lineTo(W + 60, pos + linha[linha.length - 1][1]); g.lineTo(W + 60, fora); } g.closePath(); };
    const borda = i => 19 + grosso[i][1] * 1.1;
    [[70, 26, .42], [16, 7, .4]].forEach(k => { g.save(); g.shadowColor = 'rgba(15,6,4,' + k[2] + ')'; g.shadowBlur = k[0]; g.shadowOffsetX = dir ? k[1] : 0; g.shadowOffsetY = dir ? 4 : sinal * k[1]; caminho(borda); g.fillStyle = '#f5efe6'; g.fill(); g.restore(); });
    g.save(); caminho(borda); g.clip(); g.fillStyle = miolo || '#f7f2ea'; g.fillRect(0, 0, W, H); textura(C, 0, 0, W, H, .85); g.restore();   // o miolo do papel, que aparece no rasgo
    g.save(); caminho(() => 0); g.clip(); pintar(); caminho(() => 0); g.lineWidth = 7; g.strokeStyle = 'rgba(30,12,8,.2)'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); g.restore();
  }
  /** Tirinha de papel com uma palavra. */
  function tira(C, t, x, y, px, graus, cor, al) {
    const w = C.larg(t, 'scr', px) + px * 1.05, h = px * 1.5, x0 = al === 'right' ? x - w : x, g = C.g;
    girar(C, x0 + w / 2, y, graus, () => { const tr = () => { g.beginPath(); g.moveTo(x0, y - h / 2 + 3); g.lineTo(x0 + w - 4, y - h / 2); g.lineTo(x0 + w, y + h / 2 - 4); g.lineTo(x0 + 5, y + h / 2); g.closePath(); }; folha(C, tr, [x0, y - h / 2, w, h], cor, { sombra: .8 }); C.txt(t, x0 + w / 2, y + px * .3 * C.M.scr[1] * (nobre(C) ? .8 : 1), 'scr', px, sobre(cor, '#2b1d1a'), 'center'); });
  }
  A.lista.push({ id: 'antes', grupo: 'trabalho', oculta: 1, nome: 'Antes e depois', dica: 'Logo depois do atendimento, com a foto autorizada.', chao: 1, cta: 'Agende pelo link na bio', foto: 2,
    campos: [['servico', 'Serviço', 'text']], ex: { servico: 'Design com henna', rotA: 'antes', rotD: 'depois', estilo: 'lado' },
    desenhar(C, d) {
      const { g, W, H, T } = C, lado = d.estilo !== 'cima', h = alt(C, 1290, 860), my = alt(C, 710, 455), chapa = tela(W, H); chapa.getContext('2d').drawImage(C.cv, 0, 0);
      const nomeDe = t => String(t).toLowerCase(), px = alt(C, 92, 76), cd = T.accC;
      if (lado) { const m = W / 2; foto(C, 1, m - 30, 0, W - m + 30, h + 60); rasgada(C, 'dir', m - 14, 26, 31, null, () => foto(C, 0, 0, 0, m + 30, h + 60)); }
      else { foto(C, 1, 0, my - 50, W, h - my + 120, { fy: .4 }); rasgada(C, 'baixo', my, 26, 17, null, () => foto(C, 0, 0, 0, W, my + 50, { fy: .3 })); }
      veu(C, alt(C, 420, 240), 0, .6);
      rasgada(C, 'cima', h, 30, 53, C.m === 'luxo' ? '#d9b36c' : null, () => { g.drawImage(chapa, 0, 0); textura(C, 0, h - 60, W, H - h + 60, .3); });
      const ye = h - alt(C, 110, 96); if (lado) { tira(C, nomeDe(d.rotA), 44, ye, px, -4, '#fffaf3'); tira(C, nomeDe(d.rotD), W - 44, ye - 14, px, 3, cd, 'right'); } else { tira(C, nomeDe(d.rotA), 48, my - alt(C, 96, 84), px, -4, '#fffaf3'); tira(C, nomeDe(d.rotD), 48, ye, px, -3, cd); }
      C.semTopo = 1; topo(C, '#ffffff');
      const y = h + alt(C, 50, 34), fim = H - alt(C, 330, 200) - alt(C, 30, 22); pilha(C, [B.tit(d.servico || 'Antes e depois', alt(C, 138, 104), { lin: 2 })], { x: C.mg, y, w: W - 2 * C.mg, h: fim - y }, 'meio');
    } });

  // ===============================================================
  // Abriu um horário: relógio de placas em cima da mesa
  // ===============================================================
  function relogio(C, hora, cx, yb, larg) {
    const { g } = C, t = String(hora).trim(), curta = t.length <= 5, partes = curta ? [...t] : [t], n = partes.filter(p => p !== ':').length, pd = larg * .05, gp = larg * .016, dois = larg * .055, w = (larg - 2 * pd - gp * (partes.length - 1) - dois * partes.filter(p => p === ':').length) / n, h = curta ? Math.min(w * 1.52, larg * .33) : larg * .26, H0 = h + 2 * pd * .92, x0 = cx - larg / 2, y0 = yb - H0, r = larg * .045;
    const cx0 = nobre(C) ? '#c39a58' : C.T.acc, traco = () => { g.beginPath(); g.roundRect(x0, y0, larg, H0, r); };
    // sombra na mesa, pés e caixa
    g.save(); g.filter = 'none'; for (let i = 14; i > 0; i--) { g.fillStyle = 'rgba(10,4,4,.045)'; g.beginPath(); g.ellipse(cx + 26, yb + 16, larg * (.44 + i * .012), 8 + i * 4.2, 0, 0, 7); g.fill(); } g.restore();
    [-1, 1].forEach(s => { g.fillStyle = '#1b1517'; g.beginPath(); g.roundRect(cx + s * larg * .34 - 44, yb - 8, 88, 24, 8); g.fill(); });
    sombras(C, traco, .8); g.save(); traco(); g.clip(); if (nobre(C)) metal(C, x0, y0, larg, H0, cx0); else { g.fillStyle = cx0; g.fillRect(x0, y0, larg, H0); const l = g.createLinearGradient(0, y0, 0, yb); [[0, 'rgba(255,255,255,.5)'], [.07, 'rgba(255,255,255,.16)'], [.5, 'rgba(255,255,255,0)'], [.93, 'rgba(0,0,0,.26)'], [1, 'rgba(0,0,0,.42)']].forEach(p => l.addColorStop(p[0], p[1])); g.fillStyle = l; g.fillRect(x0, y0, larg, H0); } g.restore();
    const ix = x0 + pd * .56, iy = y0 + pd * .5, iw = larg - pd * 1.12, ih = H0 - pd; g.save(); g.beginPath(); g.roundRect(ix, iy, iw, ih, r * .62); g.fillStyle = '#0c090a'; g.fill(); g.clip(); g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); g.restore(); C.ret(ix, iy + 2, iw, ih, r * .62, null, 'rgba(255,255,255,.28)', 2);
    const fundo = mix('#211c1e', C.T.fundo, .18), y = y0 + (H0 - h) / 2, m = y + h / 2; let x = x0 + pd;
    partes.forEach(p => {
      if (p === ':') { [-.17, .17].forEach(k => { g.fillStyle = '#f7f0e6'; g.beginPath(); g.arc(x + dois / 2, m + h * k, larg * .0125, 0, 7); g.fill(); }); x += dois + gp; return; }
      const q = w * .075; g.save(); g.beginPath(); g.roundRect(x, y, w, h, q); g.clip();
      [[y, h / 2, '#ffffff', .2, 0, '#000000', .1], [m, h / 2, '#ffffff', .16, 0, '#000000', .34]].forEach(k => { const l = g.createLinearGradient(0, k[0], 0, k[0] + k[1]); l.addColorStop(0, mix(fundo, k[2], k[3])); l.addColorStop(.55, fundo); l.addColorStop(1, mix(fundo, k[5], k[6])); g.fillStyle = l; g.fillRect(x, k[0], w, k[1]); });
      let px = 900; const ab = altura(C, p === '1' ? '0' : p); px = Math.min(h * .68 / ab, C.cabe(p.length > 1 ? p : '0', 'num', 900, w * (p.length > 1 ? .86 : .8))); C.txt(p, x + w / 2, m + px * ab / 2, 'num', px, '#fbf4ea', 'center');
      const s = g.createLinearGradient(0, y, 0, m); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(.6, 'rgba(0,0,0,.02)'); s.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = s; g.fillRect(x, y, w, h / 2);   // a placa de cima dobra para dentro
      g.fillStyle = '#050304'; g.fillRect(x, m - 3, w, 6); g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(x, m + 3, w, 2); g.restore();
      [x - 2, x + w - 8].forEach(u => { const l = g.createLinearGradient(0, m - 22, 0, m + 22); l.addColorStop(0, '#5d5557'); l.addColorStop(.35, '#e2dbd6'); l.addColorStop(1, '#3a3335'); g.fillStyle = l; g.beginPath(); g.roundRect(u, m - 22, 10, 44, 3); g.fill(); });
      x += w + gp;
    });
    g.save(); g.beginPath(); g.roundRect(ix, iy, iw, ih, r * .62); g.clip(); g.fillStyle = 'rgba(255,255,255,.055)'; g.beginPath(); g.moveTo(ix + iw * .52, iy); g.lineTo(ix + iw * .8, iy); g.lineTo(ix + iw * .56, iy + ih); g.lineTo(ix + iw * .28, iy + ih); g.closePath(); g.fill(); g.restore();   // reflexo do vidro
    return y0;
  }
  trocar('vago', { claroTopo: 0, desenhar(C, d) {
    const { g, W, H, T } = C, mesa = alt(C, 930, 600), chapa = tela(W, H); chapa.getContext('2d').drawImage(C.cv, 0, 0);
    foto(C, 0, 0, 0, W, mesa + 10, { fy: .4 }); veu(C, alt(C, 420, 240), 0, .62); veu(C, mesa * .45, mesa, .5, T.fundo2);
    g.save(); g.beginPath(); g.rect(0, mesa, W, H); g.clip(); g.drawImage(chapa, 0, 0); let l = g.createLinearGradient(0, mesa, 0, mesa + alt(C, 330, 220)); l.addColorStop(0, 'rgba(255,244,230,.26)'); l.addColorStop(1, 'rgba(255,244,230,0)'); g.fillStyle = l; g.fillRect(0, mesa, W, H); g.fillStyle = 'rgba(255,250,240,.5)'; g.fillRect(0, mesa, W, 3); g.restore();   // tampo da mesa
    relogio(C, d.hora, W / 2, mesa + alt(C, 96, 62), alt(C, 960, 800)); C.semTopo = 1; topo(C, '#ffffff');
    const fim = H - alt(C, 330, 200) - alt(C, 56, 32), hf = alt(C, 180, 134), y = mesa + alt(C, 156, 98);
    pilha(C, [B.tit('Abriu um horário', alt(C, 150, 108), { lin: C.m === 'moderno' ? 2 : 1 })], { x: C.mg - 20, y, w: W - 2 * C.mg + 40, h: fim - hf - y - alt(C, 24, 12) }, 'meio');
    ficha(C, C.mg, fim - hf, W - 2 * C.mg, hf, [['Dia', d.quando]].concat(d.servico ? [['Serviço', d.servico]] : []), d.servico ? [d.quando.length > 8 ? .85 : .55, 1] : [1], T.tinta, T.acc);
  } });

  // ===============================================================
  // Promoção: etiqueta de loja pendurada
  // ===============================================================
  trocar('promo', { foto: 1, desenhar(C, d) {
    const { g, W, H, T } = C; fotoTingida(C, .7); veu(C, H * .3, 0, .45, T.fundo2); veu(C, H * .6, H, .7, T.fundo2);
    const w = alt(C, 800, 690), h = alt(C, 1130, 850), x = W / 2 - w / 2, y = alt(C, 380, 208), q = alt(C, 150, 116), cx = W / 2, fy = y + q * .62, cor = T.cartao === '#ffffff' ? '#fffaf2' : T.cartao, K = T.tintaC, ac = T.accC, claro = sobre(cor) !== '#ffffff';
    if (C.az) C.quadro('#ffffff');
    girar(C, cx, 0, -3.5, () => {
      const forma = () => { g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + w - q, y); g.lineTo(x + w, y + q); g.lineTo(x + w, y + h - 16); g.quadraticCurveTo(x + w, y + h, x + w - 16, y + h); g.lineTo(x + 16, y + h); g.quadraticCurveTo(x, y + h, x, y + h - 16); g.lineTo(x, y + q); g.closePath(); };
      const traco = () => { forma(); g.moveTo(cx + 26, fy); g.arc(cx, fy, 26, 0, 7, true); };
      folha(C, traco, [x, y, w, h], cor, { rel: .42 }); g.save(); g.translate(cx, y + h / 2); g.scale(1 - 44 / w, 1 - 44 / h); g.translate(-cx, -y - h / 2); forma(); g.restore(); g.strokeStyle = alfa(ac, .75); g.lineWidth = 3; g.stroke();
      // ilhós de metal e o cordão, que passa pelo furo
      const an = g.createLinearGradient(cx - 44, fy - 44, cx + 44, fy + 44), mt = nobre(C) || C.m === 'delicado' ? '#c79a55' : '#aaa6a3'; [[0, .85], [.3, .1], [.5, .6], [.75, -.45], [1, .3]].forEach(p => an.addColorStop(p[0], mix(mt, p[1] < 0 ? '#000000' : '#ffffff', Math.abs(p[1])))); C.sombra(8, 4, .4, () => { g.beginPath(); g.arc(cx, fy, 36, 0, 7); g.lineWidth = 19; g.strokeStyle = an; g.stroke(); });
      const cordao = (x1, s) => { const c = () => { g.beginPath(); g.moveTo(cx + s * 4, fy + 6); g.bezierCurveTo(cx + s * 34, fy - q, x1, y * .5, x1, -80); }; g.save(); g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetX = 12; g.shadowOffsetY = 12; g.lineWidth = 11; g.strokeStyle = mix(ac, '#000000', .2); c(); g.stroke(); g.restore(); g.lineWidth = 9; g.strokeStyle = mix(ac, '#ffffff', .28); g.setLineDash([9, 6]); c(); g.stroke(); g.setLineDash([]); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,255,255,.45)'; c(); g.stroke(); };
      cordao(cx - 34, -1); cordao(cx + 34, 1);
      const px0 = x + alt(C, 70, 60), pw = w - 2 * (px0 - x), hf = alt(C, 164, 128), yf = y + h - hf - alt(C, 66, 54), t = pilha(C, [B.scr(d.titulo, alt(C, 124, 98), { lin: 2, cor: ac })], { x: px0, y: fy + alt(C, 74, 58), w: pw, h: alt(C, 230, 165), al: 'center' }, 'topo');
      const n = String(d.pct), alto = altura(C, n), larg = p => C.larg(n, 'num', p) + Math.max(C.larg('%', 'num', p * .46), C.larg('off', 'scr', p * .3)) + p * .04; let px = 1000; while (px > 60 && (larg(px) > pw + 16 || px * alto > yf - t.y1 - alt(C, 100, 76))) px *= .97;
      const xn = cx - larg(px) / 2, yb = (t.y1 + yf) / 2 + px * alto / 2 - alt(C, 6, 8), xl = xn + C.larg(n, 'num', px) + px * .04;
      C.txt(n, xn, yb, 'num', px, K); C.txt('%', xl, yb - px * alto * .54, 'num', px * .46, K); C.txt('off', xl, yb - (nobre(C) ? px * .05 : 0), 'scr', px * .3, ac);
      const e = C.esq; C.esq = false; ficha(C, px0, yf, pw, hf, [['Vale', String(d.servico)], ['Até', String(d.ate).split('-').reverse().slice(0, 2).join('/')]], [1, .52], K, ac); C.esq = e;
      if (claro) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .5; forma(); g.clip(); textura(C, x, y, w, h, .12); g.restore(); }
    });
    luzDaJanela(C, .3);
  } });

  // ===============================================================
  // Serviços e preços: cardápio preso numa barra
  // ===============================================================
  const reais = v => { const n = Number(v) || 0; return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  const dur = m => { m = Number(m) || 0; return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : m + ' min'; };
  trocar('cardapio', { foto: 1, chao: 2, chaoM: { luxo: 1 }, desenhar(C, d, p, np) {
    const { g, W, H, T } = C, td = (Array.isArray(d.itens) ? d.itens : String(d.itens || '').split('\n')).map(l => l.trim()).filter(Boolean), por = Math.ceil(td.length / (np || 1)), it = td.slice((p || 0) * por, (p || 0) * por + por).map(l => l.split(';').map(s => s.trim()));
    if (C.az) C.quadro('#ffffff');
    const x = 80, w = W - 160, y = alt(C, 360, 176), fim = H - alt(C, 330, 200) - alt(C, 46, 28), h = fim - y, cor = C.m === 'luxo' ? '#f6eee0' : '#fffaf2', K = C.m === 'luxo' ? '#1c140c' : T.tintaC, ac = C.m === 'luxo' ? '#8a6424' : T.accC, pd = 62, xi = x + pd, wi = w - 2 * pd, traco = () => { g.beginPath(); g.rect(x, y, w, h); };
    folha(C, traco, [x, y, w, h], cor, { rel: .4 }); let y1 = y + alt(C, 66, 54);
    if (C.fotos.length) { const hf = alt(C, 300, 176); g.save(); g.beginPath(); g.rect(x, y, w, hf); g.clip(); foto(C, 0, x, y, w, hf, { fy: .42 }); textura(C, x, y, w, hf, .16); g.restore(); y1 = y + hf + alt(C, 18, 12); }
    const t = pilha(C, [B.tit('Serviços', alt(C, 136, C.fotos.length ? 84 : 108), { lin: 1, cor: K })], { x: xi, y: y1, w: wi, h: 300 }, 'topo'), y0 = t.y1 + alt(C, 18, 4), f2 = fim - alt(C, 34, 22), hl = Math.min(alt(C, 160, 130), (f2 - y0) / it.length), sobra = (f2 - y0 - hl * it.length) / 2, pn = Math.min(alt(C, 54, 48), hl * .44), pt = Math.min(31, hl * .29), k = C.m === 'editorial' || nobre(C) ? 'tit' : 'forte';
    it.forEach((s, i) => {
      const yc = y0 + sobra + hl * (i + .5), pr = reais(s[2]), wp = C.larg(pr, 'num', pn * 1.04), lim = wi - wp - 80; let q = k === 'tit' ? pn : pn * .84, ls = C.linhas(s[0], k, q, lim); while ((ls.length > (q < pn * .74 ? 2 : 1) || ls.some(l => C.larg(l, k, q) > lim)) && q > 18) { q *= .96; ls = C.linhas(s[0], k, q, lim); }
      const um = q * 1.12, yb = yc - (um * ls.length + (s[1] ? pt * 1.3 : 0)) / 2 + um * .78; ls.forEach((l, n) => C.txt(l, xi, yb + um * n, k, q, K)); if (s[1]) C.txt(dur(s[1]), xi, yb + um * (ls.length - 1) + pt * 1.4, 'txt', pt, mix(K, cor, .32)); C.txt(pr, xi + wi, yb, 'num', pn * 1.04, ac, 'right');
      const xa = xi + C.larg(ls[0], k, q) + 20; g.fillStyle = alfa(K, .42); for (let u = xi + wi - wp - 20; u > xa; u -= 15) { g.beginPath(); g.arc(u, yb - 4, 2.2, 0, 7); g.fill(); }
    });
    // barra de metal com parafusos
    const bx = x - 34, bw = w + 68, bh = alt(C, 62, 50), by = y - bh * .55, barra = () => { g.beginPath(); g.roundRect(bx, by, bw, bh, semCanto(C) ? 4 : 14); }; sombras(C, barra, 1.1); g.save(); barra(); g.clip(); metal(C, bx, by, bw, bh); g.restore();
    [bx + 52, bx + bw - 52].forEach((u, i) => { const v = by + bh / 2, r = bh * .27, l = g.createRadialGradient(u - r * .4, v - r * .5, 1, u, v, r); l.addColorStop(0, '#fff6e2'); l.addColorStop(.5, nobre(C) || C.m === 'delicado' ? '#b98a44' : '#a19d9a'); l.addColorStop(1, '#4b3a22'); C.sombra(6, 3, .5, () => { g.beginPath(); g.arc(u, v, r, 0, 7); g.fillStyle = l; g.fill(); }); g.save(); g.translate(u, v); g.rotate(i ? .5 : -.7); g.fillStyle = 'rgba(40,22,6,.8)'; g.fillRect(-r * .72, -2, r * 1.44, 4); g.restore(); });
    luzDaJanela(C, .26);
  } });

  // ===============================================================
  // Avaliação de cliente: foto revelada e bilhete com fita
  // ===============================================================
  function fita(C, cx, cy, w, h, graus, cor) { const g = C.g; girar(C, cx, cy, graus, () => { const x = cx - w / 2, y = cy - h / 2, tr = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); for (let i = 0; i <= 8; i++) g.lineTo(x + w - (i % 2 ? 7 : 0), y + h * i / 8); g.lineTo(x, y + h); for (let i = 8; i >= 0; i--) g.lineTo(x + (i % 2 ? 7 : 0), y + h * i / 8); g.closePath(); }; g.save(); g.shadowColor = 'rgba(20,8,4,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 4; tr(); g.fillStyle = alfa(cor, .86); g.fill(); g.restore(); g.save(); tr(); g.clip(); textura(C, x, y, w, h, .3); const l = g.createLinearGradient(x, 0, x + w, 0); [[0, .3], [.2, 0], [.5, .24], [.75, 0], [1, .2]].forEach(p => l.addColorStop(p[0], 'rgba(255,255,255,' + p[1] + ')')); g.fillStyle = l; g.fillRect(x, y, w, h); g.restore(); }); }
  trocar('depoimento', { foto: 1, desenhar(C, d) {
    const { g, W, H, T } = C, tem = C.fotos.length > 0, cor = C.m === 'luxo' ? '#f8f1e4' : '#fffaf1', K = T.tintaC, ac = T.accC, fimY = H - alt(C, 270, 118), topoY = alt(C, 360, 196), w = alt(C, 890, 880), x = W / 2 - w / 2, pd = alt(C, 78, 62), r = alt(C, 48, 40);
    if (C.az) C.quadro('#ffffff');
    const blocos = [B.esp(alt(C, 26, 16)), B.box(alt(C, 62, 50), (a, y, b, hh) => L.estrelas(C, a, y + hh / 2, hh * .84, Math.round(d.nota), ac, 'left')), B.esp(alt(C, 30, 20)), B.tit(d.texto, tem ? alt(C, 88, 70) : alt(C, 112, 92), { cor: K, al: 'left' }), B.esp(alt(C, 34, 22)),
      B.box(r * 2, (a, y, b, hh) => { const q = hh / 2, yc = y + q; g.fillStyle = alfa(K, .5); g.fillRect(a, yc - 2, 56, 3); const pn = C.cabe(d.nome, 'scr', q * 1.5, b - 80); C.txt(d.nome, a + 78, yc + (d.servico ? q * .1 : q * .4), 'scr', pn, ac); if (d.servico) C.txt(d.servico, a + 78, yc + q * .92, 'txt', C.cabe(d.servico, 'txt', q * .66, b - 80), mix(K, cor, .3)); })];
    const ar = { x: x + pd, w: w - 2 * pd, y: 0, h: fimY - topoY - 2 * pd - (tem ? alt(C, 150, 90) : 0), al: 'left' }, tot = Math.min(ar.h, pilha(C, blocos, ar, 'topo', true)), hc = tot + 2 * pd, livre = fimY - topoY - hc, hp = Math.min(alt(C, 860, 620), livre + alt(C, 130, 90)), y = tem ? fimY - hc - Math.max(0, livre + alt(C, 130, 90) - hp) / 2 : topoY + livre / 2, yp = y - (hp - alt(C, 130, 90));
    if (tem) { const wp = Math.min(w - 40, Math.max(hp * 1.02, alt(C, 700, 620))), xp = W / 2 - wp / 2 + 26, m = 30; girar(C, xp + wp / 2, yp + hp / 2, 3.2, () => { folha(C, () => { g.beginPath(); g.rect(xp, yp, wp, hp); }, [xp, yp, wp, hp], '#fdfaf5', { rel: .16 }); g.save(); g.beginPath(); g.rect(xp + m, yp + m, wp - 2 * m, hp - 2 * m); g.clip(); foto(C, 0, xp + m, yp + m, wp - 2 * m, hp - 2 * m, { fy: .42 }); const l = g.createLinearGradient(xp, yp, xp + wp, yp + hp); l.addColorStop(.2, 'rgba(255,255,255,.2)'); l.addColorStop(.42, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(xp, yp, wp, hp); g.restore(); }); }
    girar(C, W / 2, y + hc / 2, -1.8, () => { folha(C, () => { g.beginPath(); g.rect(x, y, w, hc); }, [x, y, w, hc], cor, { rel: .5 }); fita(C, W / 2, y + 2, 250, 66, -2.5, mix(ac, '#ffffff', .42)); pilha(C, blocos, Object.assign(ar, { y: y + pd, h: tot + 2 }), 'topo'); });
    luzDaJanela(C, .28);
  } });
})();
