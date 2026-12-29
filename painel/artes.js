/**
 * LUMI AGENDA – artes.js
 * Portfólio de mídias das donas de studio (story, feed, carrossel, capas e impressos).
 *
 * Este arquivo só DESENHA. Não fala com o servidor e não mexe na tela do painel.
 * Como usar:
 *   await LumiArtes.fontes('luxo');                       // carrega as letras do modelo
 *   const tela = LumiArtes.pintar('promo', {              // devolve um <canvas> pronto
 *     modelo: 'luxo', paleta: ['#0e0c0a', '#c9a45c'],     // cores do site da studio
 *     formato: 'story',                                   // 'story' ou 'feed'
 *     studio: { nome: 'Studio Bella Cílios', arroba: 'studiobellacilios', link: '...', nicho: 'cilios' },
 *     // nicho: cilios, depilacao ou estetica. Muda os desenhos (../modelos/nichos.js)
 *     dados: { titulo: 'Dia das Mães', pct: 15 },         // o que faltar usa o exemplo da mídia
 *     fotos: [imagem1, imagem2]                           // opcional: sem foto, entra a ilustração
 *   });
 *
 * Partes:
 *   1. Ajudas de cor e texto        4. Fundo, topo e rodapé de cada modelo
 *   2. Modelos (letras e cores)     5. Desenhos (cílios, balões, flores, ícones)
 *   3. Letras do Google             6. As mídias      7. Lista e função pintar
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Ajudas de cor
  // ---------------------------------------------------------------
  const rgb = h => { const m = String(h).replace('#', ''); return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16)); };
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const alfa = (h, a) => 'rgba(' + rgb(h).join(',') + ',' + a + ')';
  const luz = h => { const v = rgb(h).map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const sobre = (c, escuro) => contraste(c, '#ffffff') >= 3.4 ? '#ffffff' : (escuro || '#17130f');
  /** Escurece uma cor até o texto branco ficar bem legível em cima dela. */
  const ateLer = (c, alvo) => { let k = c, i = 0; while (contraste(k, '#ffffff') < alvo && i++ < 20) k = mix(k, '#000000', .05); return k; };
  const sorteio = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------
  // 2. Modelos. Letra: [css com X no lugar do tamanho, escala, altura da linha]
  // ---------------------------------------------------------------
  const MODELOS = {
    delicado: { nome: 'Delicado', al: 'center', canto: 36, botao: 99,
      tit: ['400 X "DM Serif Display"', 1, 1.06], scr: ['italic 400 X "DM Serif Display"', 1, 1.08], num: ['400 X "DM Serif Display"', 1, 1],
      txt: ['400 X "Nunito Sans"', 1, 1.42], forte: ['700 X "Nunito Sans"', 1, 1.25], caps: ['700 X "Nunito Sans"', 1, 1.3] },
    luxo: { nome: 'Luxo', al: 'center', canto: 0, botao: 0, metal: true,
      tit: ['500 X "Bodoni Moda"', .98, 1.1], scr: ['400 X "Pinyon Script"', 1.3, 1.08], num: ['500 X "Bodoni Moda"', 1, 1],
      txt: ['400 X Jost', 1.04, 1.42], forte: ['500 X Jost', 1.04, 1.25], caps: ['500 X Jost', 1, 1.3] },
    moderno: { nome: 'Moderno', al: 'left', canto: 34, botao: 99,
      tit: ['800 X Unbounded', .74, 1.12], scr: ['400 X "Caveat Brush"', 1.16, 1], num: ['800 X Unbounded', .82, 1],
      txt: ['500 X Inter', .95, 1.42], forte: ['700 X Inter', .96, 1.25], caps: ['700 X Inter', .95, 1.3] },
    requinte: { nome: 'Requinte', al: 'center', canto: 20, botao: 99, metal: true,
      tit: ['500 X "EB Garamond", "Cormorant Garamond"', 1.16, .98], scr: ['400 X Allura', 1.36, 1.02], num: ['400 X "EB Garamond", "Cormorant Garamond"', 1.12, 1],
      txt: ['400 X Montserrat', .9, 1.5], forte: ['600 X Montserrat', .88, 1.3], caps: ['500 X Montserrat', .92, 1.3] },
    aurora: { nome: 'Aurora', al: 'center', canto: 44, botao: 99,
      tit: ['600 X Fraunces', .92, 1.08], scr: ['italic 500 X Fraunces', .92, 1.1], num: ['600 X Fraunces', .95, 1],
      txt: ['400 X Inter', .94, 1.45], forte: ['600 X Inter', .95, 1.25], caps: ['600 X Inter', .92, 1.3] },
    editorial: { nome: 'Editorial', al: 'left', canto: 0, botao: 0,
      tit: ['400 X "Instrument Serif"', 1.28, .95], scr: ['italic 400 X "Instrument Serif"', 1.28, .95], num: ['400 X "Instrument Serif"', 1.24, 1],
      txt: ['500 X Manrope', .93, 1.45], forte: ['700 X Manrope', .94, 1.25], caps: ['700 X Manrope', .88, 1.3] },
    basico: { nome: 'Básico', al: 'left', canto: 32, botao: 99,
      tit: ['800 X Outfit', .96, 1.04], scr: ['italic 500 X "Playfair Display"', .96, 1.08], num: ['800 X Outfit', 1, 1],
      txt: ['400 X Inter', .95, 1.45], forte: ['600 X Inter', .95, 1.25], caps: ['600 X Inter', .92, 1.3] }
  };
  const PALETAS = { delicado: ['#c46b7d'], luxo: ['#0e0c0a', '#c9a45c'], moderno: ['#00a0a8', '#ffd21f'], requinte: ['#f7ebe1', '#a8733d'], aurora: ['#d6246e', '#9b3fd6'], editorial: ['#f5f1ea', '#b3261e'], basico: ['#1d1b22'] };

  const contraEscura = (c, f) => { let k = c, i = 0; while (contraste(k, f) < 4 && i++ < 24) k = mix(k, '#000000', .06); return k; };
  /** Cores de cada "chão": 1 = o fundo principal do modelo, 2 = a cor de destaque, 3 = o contraste. O feed intercala os três. */
  function cores(m, p, chao) {
    if (m === 'azul') {   // azul-petróleo: 1 = turquesa e branco, 2 = petróleo e dourado, 3 = creme, marrom e turquesa
      const k = (fundo, fundo2, tinta, acc, cartao) => ({ fundo, fundo2, tinta, acc, cartao, tintaC: '#0b4450', accC: '#077480', suave: mix(tinta, fundo, .1), suaveC: '#456c74', linha: alfa(tinta, .3), linhaC: alfa('#0b4450', .16), claro: chao === 3 });
      return chao === 2 ? k('#06707c', '#045965', '#ffffff', '#f3d49b', '#fdf6ea') : chao === 3 ? k('#fbf4eb', '#f3e7da', '#74402f', '#077d89', '#ffffff') : k('#07858f', '#067682', '#ffffff', '#fff3dc', '#fdfaf4');
    }
    const a = p[0], b = p[1] || p[0];
    const c = (fundo, fundo2, tinta, acc, cartao, tintaC, accC) => ({ fundo, fundo2, tinta, acc, cartao, tintaC, accC: accC || acc, suave: mix(tinta, fundo, .28), suaveC: mix(tintaC, cartao, .3), linha: alfa(tinta, .2), linhaC: alfa(tintaC, .16), claro: luz(fundo) > .4 });
    if (m === 'delicado') { const esc = mix(a, '#22151a', .74), cor = ateLer(a, 4.2);
      return chao === 2 ? c(cor, mix(cor, '#000000', .12), '#ffffff', mix(a, '#fff3ee', .82), '#fff9f6', '#3b2a2e', cor)
        : chao === 3 ? c(esc, mix(esc, '#000000', .2), '#fdf1ed', mix(a, '#ffe9e2', .5), '#fff9f6', '#3b2a2e', cor)
          : c(mix(a, '#fffaf7', .92), mix(a, '#fff6f2', .8), '#3b2a2e', cor, '#fffdfc', '#3b2a2e'); }
    if (m === 'luxo') { const marfim = '#f3ece0', bronze = mix(b, '#2a1c08', .42);
      return chao === 2 ? c(mix(b, '#fff2d6', .18), mix(b, '#3a2708', .3), '#17110a', '#17110a', marfim, '#17110a', bronze)
        : chao === 3 ? c(marfim, '#e7dcc9', '#17110a', bronze, '#fffaf1', '#17110a')
          : c(a, mix(a, '#000000', .35), '#f6f0e6', b, mix(a, '#ffffff', .07), '#f6f0e6'); }
    if (m === 'moderno') { const cor = ateLer(a, 3.1);
      return chao === 2 ? c(b, b, '#141414', contraEscura(cor, b), '#ffffff', '#141414', cor)
        : chao === 3 ? c('#141414', '#141414', '#ffffff', b, '#ffffff', '#141414', cor)
          : c(cor, cor, '#ffffff', b, '#ffffff', '#141414', cor); }
    if (m === 'requinte') { const ouro = mix(b, '#2a1608', .12), cacau = mix(b, '#1c110a', .78);
      return chao === 2 ? c(mix(b, '#2a1608', .28), mix(b, '#2a1608', .5), '#fff7ec', mix(b, '#fff0d2', .72), '#fffaf4', '#3a2b20', ouro)
        : chao === 3 ? c(cacau, mix(cacau, '#000000', .3), '#fbf0e2', mix(b, '#ffe6bd', .5), '#fffaf4', '#3a2b20', ouro)
          : c(a, mix(a, b, .14), '#3a2b20', ouro, '#fffcf8', '#3a2b20'); }
    if (m === 'aurora') { const cor = ateLer(a, 4.2), noite = mix(mix(a, b, .6), '#120a1c', .82);
      return chao === 2 ? c(cor, ateLer(b, 4.4), '#ffffff', '#ffe4f1', '#ffffff', '#1f1426', cor)
        : chao === 3 ? c(noite, mix(noite, '#000000', .3), '#ffffff', mix(a, '#ffffff', .42), '#ffffff', '#1f1426', cor)
          : c('#fffafc', '#fbf1f8', '#1f1426', cor, '#ffffff', '#1f1426'); }
    if (m === 'editorial') { const papel = a, tinta = '#151310';
      return chao === 2 ? c(b, b, papel, papel, papel, tinta, b)
        : chao === 3 ? c(tinta, tinta, papel, mix(b, '#ffd9c9', .45), papel, tinta, b)
          : c(papel, mix(papel, '#8a7a5c', .07), tinta, b, '#fffdf9', tinta); }
    const cor = ateLer(a, 4.5);
    return chao === 2 ? c(cor, mix(cor, '#000000', .18), '#ffffff', mix(cor, '#ffffff', .78), '#ffffff', '#1d1b22', cor)
      : chao === 3 ? c(mix(cor, '#121016', .86), '#121016', '#ffffff', mix(cor, '#ffffff', .66), '#ffffff', '#1d1b22', cor)
        : c(mix(cor, '#ffffff', .94), mix(cor, '#ffffff', .88), '#1d1b22', cor, '#ffffff', '#1d1b22');
  }

  // ---------------------------------------------------------------
  // 3. Letras do Google (só as do modelo da studio)
  // ---------------------------------------------------------------
  const LETRAS = {
    delicado: 'family=DM+Serif+Display:ital@0;1&family=Nunito+Sans:wght@400;700', luxo: 'family=Bodoni+Moda:wght@500&family=Pinyon+Script&family=Jost:wght@400;500',
    moderno: 'family=Unbounded:wght@800&family=Caveat+Brush&family=Inter:wght@500;700', requinte: 'family=Cormorant+Garamond:wght@500&family=Allura&family=Montserrat:wght@400;500;600',
    aurora: 'family=Fraunces:ital,wght@0,600;1,500&family=Inter:wght@400;600', editorial: 'family=Instrument+Serif:ital@0;1&family=Manrope:wght@500;700', basico: 'family=Outfit:wght@800&family=Playfair+Display:ital,wght@1,500&family=Inter:wght@400;600'
  };
  // Os números da Cormorant são "antigos" (sobem e descem). Aqui entram só os algarismos da EB Garamond, todos da mesma altura.
  const SO_NUMEROS = { requinte: 'family=EB+Garamond:wght@400&text=' + encodeURIComponent('0123456789%:/') };
  const folhaCss = (id, href) => { const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + href + '&display=swap'; const p = new Promise(ok => { l.onload = ok; l.onerror = ok; setTimeout(ok, 5000); }); document.head.appendChild(l); return p; };
  async function fontes(modelo, paleta) {
    const m = MODELOS[modelo] ? modelo : 'basico', id = 'letras-' + m, az = ehAzul(paleta);
    const cursiva = az && !document.getElementById('letras-azul') ? folhaCss('letras-azul', 'family=Allura') : null;
    if (!document.getElementById(id)) {
      await Promise.all([folhaCss(id, LETRAS[m])].concat(SO_NUMEROS[m] ? [folhaCss(id + '-n', SO_NUMEROS[m])] : []));
    }
    if (az) { await cursiva; try { await document.fonts.load('400 60px Allura', 'Aãç%0'); } catch (e) { /* usa a letra padrão */ } }
    const M = MODELOS[m];
    try { await Promise.all(['tit', 'scr', 'num', 'txt', 'forte', 'caps'].map(k => document.fonts.load(M[k][0].replace('X', '60px'), 'Aãç%0'))); } catch (e) { /* usa a letra padrão */ }
  }

  // ---------------------------------------------------------------
  // 4. A tela: texto, fundo, topo e rodapé
  // ---------------------------------------------------------------
  // Cor azul-petróleo: visual próprio, igual em todos os modelos (só as letras mudam). Desenhos em ../modelos/tema-azul.js
  const ehAzul = p => !!window.LumiAzul && LumiAzul.ehAzul(p);
  function nova(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

  function criar(op, chao, W, H) {
    const base = op.modelo, az = ehAzul(op.paleta);
    if (az) op = Object.assign({}, op, { modelo: 'azul', paleta: ['#078c98', '#e6c07b'] });
    const m = op.modelo, M = az ? Object.assign({}, MODELOS[base], { al: 'center', canto: 30, botao: 99, metal: true, scr: ['400 X Allura', 1.36, 1.02] }) : MODELOS[m], T = cores(m, op.paleta, chao), cv = nova(W, H), g = cv.getContext('2d');
    const story = H / W > 1.5, C = { m, M, T, az, base, cv, g, W, H, story, op, chao, S: op.studio, fotos: op.fotos || [], al: M.al, esq: M.al === 'left', mg: 90 };
    const F = C.F = (k, px) => M[k][0].replace('X', (px * M[k][1]).toFixed(1) + 'px');
    C.larg = (t, k, px, sp) => { g.font = F(k, px); return g.measureText(t).width + (sp || 0) * Math.max(0, [...t].length - 1); };
    /** Escreve uma linha. y é a linha de base. */
    C.txt = (t, x, y, k, px, cor, al, sp) => {
      t = String(t); g.font = F(k, px); g.fillStyle = cor; g.textBaseline = 'alphabetic';
      if (!sp) { g.textAlign = al || 'left'; g.fillText(t, x, y); return; }
      const w = C.larg(t, k, px, sp); let cx = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; g.textAlign = 'left';
      [...t].forEach(l => { g.fillText(l, cx, y); cx += g.measureText(l).width + sp; });
    };
    /** Maior tamanho (até px) em que o texto cabe na largura. */
    C.cabe = (t, k, px, max, sp) => { let p = px; while (p > 14 && C.larg(String(t), k, p, sp) > max) p *= .96; return p; };
    /** Quebra em linhas equilibradas, sem deixar uma palavra sozinha no fim. */
    C.linhas = (t, k, px, max) => {
      const quebra = lim => { g.font = F(k, px); const o = []; String(t).split('\n').forEach(par => { let l = ''; par.split(/\s+/).forEach(p => { const n = l ? l + ' ' + p : p; if (l && g.measureText(n).width > lim) { o.push(l); l = p; } else l = n; }); o.push(l); }); return o; };
      const base = quebra(max); if (base.length < 2) return base;
      let a = max * .5, b = max; for (let i = 0; i < 9; i++) { const q = (a + b) / 2, r = quebra(q); g.font = F(k, px); if (r.length > base.length || r.some(l => g.measureText(l).width > max)) a = q; else b = q; }
      return quebra(b);
    };
    C.ret = (x, y, w, h, r, cor, borda, lw) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (cor) { g.fillStyle = cor; g.fill(); } if (borda) { g.strokeStyle = borda; g.lineWidth = lw || 2; g.stroke(); } };
    C.metal = (x, w, cor) => { // folha dourada: claro, base, escuro, claro
      const c = cor || T.acc, l = g.createLinearGradient(x, 0, x + w, w * .25); const e = T.claro ? .2 : .03, f = T.claro ? .16 : .42; l.addColorStop(0, mix(c, '#5a3a10', e)); l.addColorStop(.3, mix(c, '#fff4d8', f)); l.addColorStop(.52, c); l.addColorStop(.74, mix(c, '#fff4d8', f * .8)); l.addColorStop(1, mix(c, '#5a3a10', e)); return l; };
    /** Dourado em pé, para os números das promoções do azul-petróleo. */
    C.ouro = (y, h) => { const l = g.createLinearGradient(0, y, 0, y + h); [[0, '#fff8e4'], [.3, '#f6dda6'], [.55, '#d9a95c'], [.72, '#f3d596'], [1, '#c98f43']].forEach(p => l.addColorStop(p[0], p[1])); return l; };
    C.quadro = cor => { const q = Math.min(W, H) * .028; LumiAzul.moldura(g, q, q, W - 2 * q, H - 2 * q, q * 1.15, cor || (chao === 3 ? T.acc : '#ffffff'), Math.min(W, H) * .0038); };
    C.brilhante = (x, w, cor) => az ? (cor || T.acc) : M.metal && !(m === 'luxo' && chao === 2) ? C.metal(x, w, cor) : (cor || T.acc);
    C.sombra = (b, y, a, fn) => { g.save(); g.shadowColor = 'rgba(' + (T.claro ? '60,30,20' : '0,0,0') + ',' + a + ')'; g.shadowBlur = b; g.shadowOffsetY = y; fn(); g.restore(); };
    fundo(C);
    // Área livre do conteúdo (o Instagram cobre o alto e o pé do story)
    C.area = cta => story ? { x: C.mg, y: 330, w: W - 2 * C.mg, h: (cta ? 1540 : 1640) - 330 } : { x: C.mg, y: 178, w: W - 2 * C.mg, h: (cta ? 1120 : 1215) - 178 };
    return C;
  }

  /** Desenha em tamanho pequeno e amplia: vira um desfoque suave, que funciona em qualquer celular. */
  function suave(C, k, fn, a) {
    const p = nova(C.W / k, C.H / k), q = p.getContext('2d'); q.scale(1 / k, 1 / k); fn(q);
    const meio = nova(C.W / k * 2.5, C.H / k * 2.5), r = meio.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(p, 0, 0, meio.width, meio.height);
    C.g.save(); C.g.globalAlpha = a == null ? 1 : a; C.g.imageSmoothingQuality = 'high'; C.g.drawImage(meio, 0, 0, C.W, C.H); C.g.restore();
  }
  let GRAO = null;
  function grao(C, a) { // textura fina de papel: tira a cara de "arte de computador"
    if (!GRAO) { GRAO = nova(220, 220); const q = GRAO.getContext('2d'), d = q.createImageData(220, 220), r = sorteio(7); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); }
    const g = C.g; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(GRAO, 'repeat'); g.fillRect(0, 0, C.W, C.H); g.restore();
  }
  function ramo(q, x, y, ang, tam, folhas, cor) { // galho com folhas, usado como sombra de janela
    q.save(); q.translate(x, y); q.rotate(ang); q.fillStyle = q.strokeStyle = cor; q.lineWidth = tam * .012;
    q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(tam * .5, -tam * .08, tam, 0); q.stroke();
    for (let i = 1; i <= folhas; i++) { const t = i / folhas, px = tam * t, py = -tam * .16 * t * (1 - t) * 2; [1, -1].forEach(s => { const l = tam * (.34 - .16 * t); q.save(); q.translate(px, py); q.rotate(s * (.95 - .35 * t)); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(l * .45, -l * .17, l, 0); q.quadraticCurveTo(l * .45, l * .17, 0, 0); q.fill(); q.restore(); }); }
    q.restore();
  }
  function campo(C, fn) { // pinta ponto a ponto em baixa resolução (seda, degradês de luz)
    const w = 108, h = Math.round(108 * C.H / C.W), p = nova(w, h), q = p.getContext('2d'), d = q.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = fn(x / w, y / w); d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255; }
    q.putImageData(d, 0, 0); C.g.imageSmoothingQuality = 'high'; C.g.drawImage(p, 0, 0, C.W, C.H);
  }
  function seda(C, base, brilho, forca) {
    const a = rgb(base), b = rgb(brilho), s = C.chao * 1.7;
    campo(C, (x, y) => { const d = x * .8 + y * .62 + .16 * Math.sin(y * 3.1 + s) + .07 * Math.sin(x * 6 + y * 2.2); const v = Math.pow(.5 + .5 * Math.sin(d * 9.5 + s), 3) * .75 + Math.pow(.5 + .5 * Math.sin(d * 17 + 1.3), 6) * .25; const t = v * forca; return a.map((n, i) => n + (b[i] - n) * t); });
  }

  function fundo(C) {
    const { g, W, H, T, m, chao } = C, l = g.createLinearGradient(0, 0, W * .4, H); l.addColorStop(0, T.fundo); l.addColorStop(1, T.fundo2); g.fillStyle = l; g.fillRect(0, 0, W, H);
    if (m === 'azul') { fundoAzul(C); return; }
    if (m === 'delicado') {
      const cor = T.claro ? alfa(mix(T.acc, '#5a3a36', .4), .3) : alfa(mix(T.fundo, '#000000', .55), .55);
      suave(C, 26, q => { ramo(q, W * 1.1, -H * .01, 2.3, W * .95, 8, cor); ramo(q, -W * .12, H * 1.01, -.8, W * .85, 7, cor); }, .62);
      if (!T.claro) { const e = g.createRadialGradient(W * .2, H * .16, 0, W * .2, H * .16, W * .9); e.addColorStop(0, 'rgba(255,236,230,.2)'); e.addColorStop(1, 'rgba(255,236,230,0)'); g.fillStyle = e; g.fillRect(0, 0, W, H); }
      grao(C, .1);
    } else if (m === 'luxo') {
      if (chao === 2) seda(C, mix(T.fundo, '#3a2708', .16), '#fff3d4', .62); else if (chao === 3) seda(C, T.fundo, '#ffffff', .8); else seda(C, T.fundo, mix(T.fundo, T.acc, .3), .85);
      grao(C, .14);
    } else if (m === 'requinte') {
      const e = g.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, Math.max(W, H) * .56), cl = chao === 1 ? '#ffffff' : T.acc, o = chao === 1 ? .85 : .26; [0, .25, .5, .75, 1].forEach(t => e.addColorStop(t, alfa(cl, (o * Math.pow(Math.cos(t * Math.PI / 2), 1.6)).toFixed(3)))); g.fillStyle = e; g.fillRect(0, 0, W, H);
      if (W <= H) fitas(C); grao(C, .1); // no cartão deitado as fitas passariam por cima do texto
    } else if (m === 'aurora') {
      const p = C.op.paleta, a = p[0], b = p[1] || p[0], bola = (x, y, r, c, o) => q => { const e = q.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * W); e.addColorStop(0, alfa(c, o)); e.addColorStop(.5, alfa(c, o * .45)); e.addColorStop(1, alfa(c, 0)); q.fillStyle = e; q.fillRect(0, 0, W, H); };
      const k = chao === 1 ? [[.95, .06, .85, a, .4], [0, .32, .7, b, .22], [.9, .7, .7, b, .2], [.1, 1, .85, a, .34]] : chao === 2 ? [[1, 0, .9, '#ffb48f', .55], [0, .55, .7, mix(a, '#ffffff', .35), .5], [1, .95, .8, b, .6]] : [[.95, .05, .8, a, .6], [0, .6, .8, b, .5], [.9, 1, .7, a, .35]];
      k.forEach(n => bola.apply(null, n)(g)); grao(C, .12);
    } else if (m === 'moderno') {
      const c2 = chao === 1 ? mix(T.fundo, '#000000', .1) : chao === 2 ? mix(T.fundo, '#000000', .06) : '#1f1f1f';
      g.fillStyle = c2; onda(g, W, H * .8, H, 70, 2); g.fill();
      g.fillStyle = alfa(T.tinta, .16); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(W - 60 - i * 34, (C.story ? 172 : 48) + j * 28, 5, 0, 7); g.fill(); }
    } else if (m === 'editorial') grao(C, .1);
    else { g.fillStyle = alfa(T.acc, .1); g.beginPath(); g.arc(W * 1.02, H * .02, W * .52, 0, 7); g.fill(); g.beginPath(); g.arc(-W * .06, H * 1.0, W * .4, 0, 7); g.fill(); }
  }
  function fundoAzul(C) { LumiAzul.fundo(C.g, C.W, C.H, C.chao); C.quadro(); grao(C, .1); } // manchas de luz, ramos de folhas e a moldura branca
  function onda(g, W, y, H, amp, n) { g.beginPath(); g.moveTo(0, H); g.lineTo(0, y); for (let i = 0; i < n; i++) { const p = W / n; g.bezierCurveTo(p * i + p * .35, y - amp * 1.6, p * i + p * .65, y + amp * 1.6, p * (i + 1), y); } g.lineTo(W, H); g.closePath(); }
  function fitas(C) { // fios dourados do Requinte, como os do site
    const { g, W, H, T } = C; g.save(); g.lineCap = 'round';
    [[1, 0], [-1, 1]].forEach(([s, k]) => { g.save(); if (k) { g.translate(W, H); g.rotate(Math.PI); }
      for (let i = 0; i < 5; i++) { g.strokeStyle = C.metal(0, W * .7); g.globalAlpha = [.95, .55, .75, .4, .3][i]; g.lineWidth = [5, 1.6, 2.4, 1.4, 1.2][i]; g.beginPath(); g.moveTo(-20, 330 + i * 26); g.bezierCurveTo(70 + i * 20, 190 - i * 8, 150 + i * 32, 90 + i * 14, 420 + i * 44, -20); g.stroke(); }
      g.restore(); }); g.restore();
  }

  const iniciais = n => { const p = String(n).split(/\s+/).filter(x => !/^(studio|estúdio|estudio|espaço|espaco|beauty|de|da|do|e|by)$/i.test(x)); return ((p[0] || n)[0] + ((p[1] || '')[0] || '')).toUpperCase(); };
  /** Topo com a marca da studio. cor: para usar em cima de foto. */
  function topo(C, cor) {
    const { g, W, T, S, m, story, mg } = C, t = cor || T.tinta, a = cor || T.acc, y = story ? 232 : 104, nome = S.nome;
    if (C.az) { // borboleta em cima e o nome entre dois fios
      if (cor) C.quadro('#ffffff');
      const px = C.cabe(nome, 'forte', story ? 38 : 32, 560), w = C.larg(nome, 'forte', px), yn = story ? 292 : 150, cb = cor || (T.claro ? T.acc : '#ffffff'); LumiAzul.borboleta(g, W / 2, story ? 196 : 88, story ? 156 : 104, cb);
      C.txt(nome, W / 2, yn, 'forte', px, t, 'center'); g.fillStyle = alfa(cb, .8); g.fillRect(W / 2 - w / 2 - 100, yn - px * .34, 76, 2); g.fillRect(W / 2 + w / 2 + 24, yn - px * .34, 76, 2); return;
    }
    if (m === 'editorial') { const px = C.cabe(nome, 'forte', 34, 560); C.txt(nome, mg, y, 'forte', px, t); if (S.arroba) C.txt('@' + S.arroba, W - mg, y, 'txt', C.cabe('@' + S.arroba, 'txt', 28, 330), t, 'right'); g.fillStyle = t; g.fillRect(mg, y + 28, W - 2 * mg, 2.5); return; }
    if (m === 'moderno' || m === 'basico') { const px = C.cabe(nome, 'forte', 34, 700), w = C.larg(nome, 'forte', px); if (m === 'moderno') { C.ret(mg, y - 48, w + 64, 70, 35, cor ? '#141414' : T.tinta); C.txt(nome, mg + 32, y - 2, 'forte', px, cor ? '#ffffff' : (T.claro ? '#ffffff' : '#141414')); } else { C.ret(mg, y - 34, 40, 40, 20, a); C.txt(nome, mg + 58, y - 2, 'forte', px, t); } return; }
    if (m === 'aurora') { const px = C.cabe(nome, 'scr', 40, 640), w = C.larg(nome, 'scr', px) + 76; C.ret(W / 2 - w / 2, y - 54, w, 80, 40, cor ? 'rgba(20,8,26,.45)' : T.claro ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)', cor || !T.claro ? 'rgba(255,255,255,.4)' : alfa(T.acc, .22), 2); C.txt(nome, W / 2, y, 'scr', px, t, 'center'); return; }
    if (m === 'delicado') { C.txt(nome, W / 2, y, 'tit', C.cabe(nome, 'tit', 50, 780), t, 'center'); return; }
    // luxo e requinte: monograma e nome espaçado
    const nm = nome.toUpperCase(), sp = nm.length > 28 ? 3 : m === 'luxo' ? 9 : 7, px = C.cabe(nm, 'caps', 28, 820, sp), o = cor || C.brilhante(W / 2 - 40, 80);
    C.txt(iniciais(nome), W / 2, y - (story ? 40 : 34), 'tit', story ? 62 : 50, o, 'center', 2); C.txt(nm, W / 2, y + 12, 'caps', px, t, 'center', sp);
  }
  /** Rodapé: botão (cta) e @ da studio. */
  function rodape(C, cta, cor) {
    const { g, W, H, T, S, m, M, story, mg, esq } = C, t = cor || T.suave, quem = S.arroba ? '@' + S.arroba : S.link || S.nome;
    const yb = story ? H - 330 : H - 200, hb = story ? 112 : 96;
    if (C.az) { // botão em pílula com contorno e o @ com o símbolo da câmera
      if (cta) { const px = story ? 42 : 38, w = Math.min(W - 2 * mg, C.larg(cta, 'forte', px) + 190), x = W / 2 - w / 2, cl = C.chao === 3; C.sombra(26, 10, .2, () => C.ret(x, yb, w, hb, 99, cl ? T.acc : C.chao === 2 ? '#034a55' : '#056672')); C.ret(x, yb, w, hb, 99, null, C.chao === 2 ? '#f0cf94' : '#ffffff', 3.5); icone(C, 'coracao', x + w - 66, yb + hb / 2, px * .95, C.chao === 2 ? '#f0cf94' : '#ffffff', 1.7); C.txt(cta, W / 2 - 24, yb + hb / 2 + px * .34, 'forte', C.cabe(cta, 'forte', px, w - 150), '#ffffff', 'center'); }
      const pq = C.cabe(quem, 'txt', 32, W - 2 * mg - 160), wq = C.larg(quem, 'txt', pq), yq = story ? H - 150 : H - 62, ic = S.arroba ? 54 : 0; if (ic) icone(C, 'camera', W / 2 - wq / 2 - 4, yq - pq * .34, 42, t, 1.6); C.txt(quem, W / 2 + ic / 2, yq, 'txt', pq, t, 'center'); return;
    }
    if (cta) {
      const px = story ? 42 : 38, w = Math.min(W - 2 * mg, C.larg(cta, 'forte', px) + (m === 'editorial' ? 150 : 130)), x = esq ? mg : W / 2 - w / 2, fc = m === 'aurora' && C.chao === 2 ? '#ffffff' : m === 'moderno' ? T.acc : T.acc;
      const cheio = m === 'luxo' ? C.brilhante(x, w) : m === 'aurora' && C.chao === 1 ? (() => { const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, T.acc); l.addColorStop(1, ateLer(C.op.paleta[1] || T.acc, 4.2)); return l; })() : m === 'requinte' ? C.metal(x, w, C.chao === 1 ? mix(T.acc, '#2a1608', .1) : T.acc) : fc;
      const tc = m === 'luxo' ? (C.chao === 1 ? '#17110a' : '#f6f0e6') : m === 'requinte' ? (C.chao === 1 ? '#ffffff' : '#3a2416') : sobre(fc, T.claro || m === 'moderno' ? '#17130f' : mix(T.fundo, '#000000', .3));
      const cheio2 = m === 'requinte' && C.chao === 1 ? mix(T.acc, '#2a1608', .08) : m === 'luxo' && C.chao === 2 ? '#17110a' : m === 'luxo' && C.chao === 3 ? '#17110a' : cheio;
      C.sombra(30, 12, m === 'editorial' ? 0 : .2, () => C.ret(x, yb, w, hb, M.botao, cheio2));
      C.txt(cta, x + (m === 'editorial' ? 44 : w / 2), yb + hb / 2 + px * .34, 'forte', px, tc, m === 'editorial' ? 'left' : 'center');
      if (m === 'editorial') { g.strokeStyle = tc; g.lineWidth = 4; g.beginPath(); const ax = x + w - 48, ay = yb + hb / 2; g.moveTo(ax - 40, ay); g.lineTo(ax, ay); g.moveTo(ax - 14, ay - 14); g.lineTo(ax, ay); g.lineTo(ax - 14, ay + 14); g.stroke(); }
    }
    if (m === 'editorial' && !cor) return; // o @ já está no topo
    C.txt(quem, esq ? mg : W / 2, story ? H - 150 : H - 54, 'txt', C.cabe(quem, 'txt', 31, W - 2 * mg), t, esq ? 'left' : 'center');
  }

  // --- Pilha: blocos um embaixo do outro, que encolhem juntos até caber ---
  const B = {
    tit: (t, px, o) => Object.assign({ t, k: 'tit', px }, o), scr: (t, px, o) => Object.assign({ t, k: 'scr', px, brilha: 1 }, o), par: (t, px, o) => Object.assign({ t, k: 'txt', px: px || 40, suave: 1 }, o),
    forte: (t, px, o) => Object.assign({ t, k: 'forte', px: px || 42 }, o), esp: h => ({ esp: h }), box: (h, fn) => ({ h, fn })
  };
  function pilha(C, blocos, a, pos, medir) {
    const { g, M, T } = C, al = a.al || C.al; let k = 1, itens, tot;
    for (let n = 0; n < 40; n++, k *= .965) {
      tot = 0; let falhou = false;
      itens = blocos.filter(Boolean).map(b => {
        if (b.esp) { const h = b.esp * k; tot += h; return { h }; }
        if (b.fn) { const h = b.h * k; tot += h; return { h, fn: b.fn }; }
        const w = Math.min(a.w, b.max || a.w); let px = b.px * (b.k === 'txt' ? Math.max(k, Math.min(.8, k * 1.7)) : k); /* o texto pequeno encolhe menos que o título */ String(b.t).split(/\s+/).forEach(p => { px = Math.min(px, C.cabe(p, b.k, px, w)); });
        const ls = C.linhas(b.t, b.k, px, w), lh = px * M[b.k][1] * M[b.k][2] * (b.lh || 1); if (b.lin && ls.length > b.lin) falhou = true;
        const h = ls.length * lh; tot += h; return { h, ls, lh, px, b };
      });
      if (tot <= a.h && !falhou) break;
    }
    let y = a.y + (pos === 'fim' ? a.h - tot : pos === 'topo' ? 0 : (a.h - tot) / 2); const y0 = y;
    if (medir) return tot;
    itens.forEach(i => {
      if (i.fn) i.fn(a.x, y, a.w, i.h, k);
      if (i.ls) { const x = al === 'center' ? a.x + a.w / 2 : al === 'right' ? a.x + a.w : a.x; const cor = i.b.cor || (i.b.brilha ? C.brilhante(a.x + a.w * .12, a.w * .76) : i.b.suave ? T.suave : T.tinta); i.ls.forEach((l, n) => C.txt(l, x, y + i.lh * n + i.lh * .5 + i.px * M[i.b.k][1] * .32, i.b.k, i.px, cor, al)); }
      y += i.h;
    });
    return { y0, y1: y, k };
  }

  // --- Fotos ---
  function cobrir(g, img, x, y, w, h, fx, fy, zoom) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, r = Math.max(w / iw, h / ih) * (zoom || 1), sw = w / r, sh = h / r; g.imageSmoothingQuality = 'high'; g.drawImage(img, (iw - sw) * (fx == null ? .5 : fx), (ih - sh) * (fy == null ? .5 : fy), sw, sh, x, y, w, h); }
  function foto(C, i, x, y, w, h, o) { // sem foto da studio, entra o desenho do tipo do studio
    const { g, T } = C, img = C.fotos[i] || (C.fotos.length && !(o && o.so) ? C.fotos[i % C.fotos.length] : null);
    if (img) return cobrir(g, img, x, y, w, h, o && o.fx, o && o.fy, o && o.zoom);
    const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, mix(T.accC, '#ffffff', .62)); l.addColorStop(1, mix(T.accC, '#ffffff', .3)); g.fillStyle = l; g.fillRect(x, y, w, h);
    desenho(g, C, x + w / 2, y + h * .46, Math.min(w * .74, h * 1.1), { cor: mix(T.accC, '#000000', .72), n: 34, tufo: 3, i, lar: w > 900 ? .62 : .86 });
  }
  function forma(C, x, y, w, h) { // recorte da foto em cada modelo
    const g = C.g, m = C.az ? C.base : C.m; g.beginPath();
    if (m === 'delicado' && h > w * .92) { const r = w / 2; g.moveTo(x, y + h - 30); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h - 30); g.quadraticCurveTo(x + w, y + h, x + w - 30, y + h); g.lineTo(x + 30, y + h); g.quadraticCurveTo(x, y + h, x, y + h - 30); g.closePath(); }
    else if (m === 'requinte' && h > w * .92) g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
    else g.roundRect(x, y, w, h, Math.min(C.M.canto * (w > 500 ? 1.4 : 1), w / 2));
  }
  function moldura(C, i, x, y, w, h, o) {
    const { g, T, m } = C; o = o || {}; g.save();
    if (m === 'moderno') { g.translate(x + w / 2, y + h / 2); g.rotate((o.gira == null ? -2.5 : o.gira) * Math.PI / 180); g.translate(-x - w / 2, -y - h / 2); C.ret(x + 22, y + 22, w, h, C.M.canto * 1.4, T.acc); }
    if (m === 'luxo') { g.strokeStyle = C.brilhante(x, w); g.lineWidth = 2.5; g.strokeRect(x + 24, y - 24, w, h); }
    if (m === 'delicado') { g.save(); forma(C, x - 20, y - 20, w + 40, h + 40); g.strokeStyle = alfa(T.acc, .7); g.lineWidth = 2.5; g.stroke(); g.restore(); }
    if (m === 'requinte') { g.save(); forma(C, x - 26, y - 26, w + 52, h + 52); g.strokeStyle = C.metal(x, w); g.lineWidth = 2; g.stroke(); forma(C, x - 12, y - 12, w + 24, h + 24); g.lineWidth = 7; g.stroke(); g.restore(); }
    if (C.az) { const e = C.chao === 3 ? T.acc : '#ffffff'; g.lineJoin = 'round'; [[16, 5], [30, 1.8]].forEach(k => { forma(C, x - k[0], y - k[0], w + 2 * k[0], h + 2 * k[0]); g.strokeStyle = e; g.lineWidth = k[1]; g.stroke(); }); }
    if (m === 'aurora') C.sombra(60, 24, .25, () => { g.beginPath(); g.roundRect(x - 14, y - 14, w + 28, h + 28, C.M.canto * 1.4 + 12); g.fillStyle = '#ffffff'; g.fill(); });
    g.save(); forma(C, x, y, w, h); g.clip(); foto(C, i, x, y, w, h, o); g.restore(); g.restore();
  }
  function veu(C, y0, y1, a, cor) { const l = C.g.createLinearGradient(0, y0, 0, y1), c = cor || (C.az ? '#03343d' : '#120c0a'); l.addColorStop(0, alfa(c, 0)); l.addColorStop(.45, alfa(c, a * .62)); l.addColorStop(1, alfa(c, a)); C.g.fillStyle = l; C.g.fillRect(0, Math.min(y0, y1), C.W, Math.abs(y1 - y0) + 2); }

  // ---------------------------------------------------------------
  // 5. Desenhos
  // ---------------------------------------------------------------
  /**
   * Desenho do tipo do studio (C.S.nicho), com o centro em cx, cy.
   * Na lash são os cílios de sempre (aceita as mesmas opções). Na depilação e na estética
   * entram os desenhos de ../modelos/nichos.js, com estas opções a mais:
   *   nome = qual desenho · i = número da foto (cada uma ganha um desenho) · lar = largura, em parte de w
   */
  function desenho(g, C, cx, cy, w, o) {
    o = o || {}; const N = window.LumiNichos, k = C.S && C.S.nicho;
    if (!N || !N.valido(k) || k === 'cilios') return cilios(g, cx, cy, w, o);
    const l = N.de(k).midias.desenhos; N.pintar(g, o.nome || l[(o.i || 0) % l.length], cx, cy, w * (o.lar || .62), o.cor || '#1b1310');
  }
  /** Olho fechado com cílios. n = pontos na raiz, tufo = fios por ponto, comp = comprimento. */
  function cilios(g, cx, cy, w, o) {
    o = o || {}; const n = o.n || 30, tufo = o.tufo || 1, comp = (o.comp || .3) * w, r = sorteio(o.s || 5), vira = o.vira ? -1 : 1, arco = (o.arco || .2) * w;
    const P = t => { const u = 1 - t; return [u * u * (-w / 2) + 2 * u * t * (w * .02) + t * t * (w / 2), u * u * 0 + 2 * u * t * arco * 2 + t * t * (-arco * .15)]; };
    g.save(); g.translate(cx, cy - arco * .7); g.scale(vira, 1); g.fillStyle = o.cor || '#1b1310';
    // linha da pálpebra: fina no canto de dentro, cheia no de fora
    g.beginPath(); for (let i = 0; i <= 40; i++) { const p = P(i / 40); g.lineTo(p[0], p[1]); } for (let i = 40; i >= 0; i--) { const t = i / 40, p = P(t); g.lineTo(p[0], p[1] - w * (.004 + .013 * Math.sin(Math.PI * Math.min(1, t * .95)))); } g.closePath(); g.fill();
    for (let i = 0; i < n; i++) {
      const t = .05 + .94 * (i + .5) / n, p = P(t); if (o.falha && r() < o.falha) continue;
      const alto = comp * (.42 + .62 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .66)), 1.3));
      for (let j = 0; j < tufo; j++) {
        const leque = tufo > 1 ? (j / (tufo - 1) - .5) * (o.leque || .34) : 0, ang = 2.02 - 1.62 * t + leque + (r() - .5) * .07, L = alto * (.9 + r() * .16), b = w * (o.esp || .0042) * (tufo > 1 ? .78 : 1);
        const dx = Math.cos(ang), dy = Math.sin(ang), giro = .42 + t * .2, tx = p[0] + L * (dx + giro * .55), ty = p[1] + L * (dy - giro * .42), mx = p[0] + L * .52 * dx, my = p[1] + L * .66 * dy + L * .06;
        g.beginPath(); g.moveTo(p[0] - b, p[1]); g.quadraticCurveTo(mx - b, my, tx, ty); g.quadraticCurveTo(mx + b, my - b, p[0] + b, p[1]); g.closePath(); g.fill();
      }
    }
    g.restore();
  }
  const ICONES = {
    camera: 'M8 3.500h8A4.500 4.500 0 0 1 20.500 8v8a4.500 4.500 0 0 1-4.500 4.500H8A4.500 4.500 0 0 1 3.500 16V8A4.500 4.500 0 0 1 8 3.500zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17 7h.01', lotus: 'M12 5c2.500 2.500 3.500 5 3.500 7.500S14 17.500 12 19c-2-1.500-3.500-4-3.500-6.500S9.500 7.500 12 5zM8.600 10.500C7.300 9.300 6 8.700 4.500 8.500c-.3 4.500 2.500 9 7.500 10.500 5-1.500 7.800-6 7.500-10.500-1.500.2-2.800.8-4.100 2M4.800 12.500c-1 0-2 .2-3 .7 1.500 3.300 5 5.800 10.200 5.800s8.700-2.500 10.200-5.800c-1-.5-2-.7-3-.7', brilho: 'M11 4c.6 4.500 2.500 6.400 7 7-4.500.6-6.400 2.500-7 7-.6-4.500-2.500-6.400-7-7 4.500-.6 6.400-2.500 7-7zM19 3v4M17 5h4M19 17v3M17.500 18.500h3',
    certo: 'M5 12.5l4.5 4.5L19 7.5', xis: 'M6.5 6.5l11 11M17.5 6.5l-11 11', relogio: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2', cafe: 'M5 9h11v6.500a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3.500c-1 1.200 1 1.800 0 3M12 3.500c-1 1.200 1 1.800 0 3', gota: 'M12 3.5s6 6.6 6 10.6a6 6 0 0 1-12 0C6 10.100 12 3.500 12 3.500z', sono: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',
    oleo: 'M10 3.500h4v3.500l2.500 2.500v9a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-9L10 7zM7.500 13h9', escova: 'M4 20l7-7M11 13l6.500-9 2.500 2.500L13 15zM14 8.500l2.500 2.500', fogo: 'M12 3.500c1 3.500 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1 2 2 2.500 0-3-.5-5.500 1-8.500z', agenda: 'M4 6.500h16v13.500H4zM4 10.500h16M8.500 4v4M15.500 4v4', pino: 'M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11zM12 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
    presente: 'M4 9h16v3.500H4zM5.500 12.500h13V20.500h-13zM12 9v11.500M12 9c-2-4.500-6-4-5-1.500.5 1.200 3 1.500 5 1.500zM12 9c2-4.500 6-4 5-1.500-.5 1.200-3 1.500-5 1.500z', coracao: 'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z', estrela: 'M12 3.500l2.600 5.500 6 .8-4.400 4.100 1.100 6L12 17l-5.300 2.900 1.100-6L3.400 9.800l6-.8z',
    roupa: 'M8.5 4L3.500 7l2 4 2-1v10h9V10l2 1 2-4-5-3c-.8 1.600-2 2.300-3.500 2.300S9.300 5.600 8.500 4z', agua: 'M6.500 4h11l-1.500 16h-8zM7.200 11c1.600-1 3.200-1 4.800 0s3.200 1 4.800 0', folha: 'M5.500 18.500C5 10.500 9 5.500 19 5c0 9.500-4.500 14-12 13.500M4.500 20.500C7 15.500 10 12.500 14.500 10', rosto: 'M12 3.500c-4 0-6.500 3-6.500 7 0 5 3.500 10 6.500 10s6.500-5 6.500-10c0-4-2.500-7-6.500-7zM5.700 9c3.500.3 6-1 7.300-3.300 1 2 2.700 3.200 5.300 3.300M9 13h.01M15 13h.01M10.200 16.500c1.200.8 2.400.8 3.600 0',
    olho: 'M3 9.500c4.500 6 13.500 6 18 0M6 12.800l-1.600 2.400M9.600 14.300l-.8 2.900M14.400 14.300l.8 2.900M18 12.800l1.600 2.400', sobr: 'M3 15.500c3-6.500 9-9.500 18-6-6-.8-11 .5-14 5.500z', preco: 'M4 12V5.500A1.500 1.500 0 0 1 5.500 4H12l8 8-8 8zM8.500 7.500a1 1 0 1 0 0 2 1 1 0 0 0 0-2z', conversa: 'M4.500 5h15v11h-9l-4 3.500V16h-2z', casa: 'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20', maquiagem: 'M9 11h6v9.500H9zM10 11V6.500L14 4v7', celular: 'M7.500 3.500h9v17h-9zM11 18h2', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700', regra: 'M6 3.500h12v17H6zM9 8h6M9 12h6M9 16h4', dupla: 'M8.500 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM15.500 11a3 3 0 1 0 0-6M3 19.500c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M16 14c3 0 5 2 5 5.500'
  };
  function icone(C, k, x, y, t, cor, lw) { const g = C.g; g.save(); g.translate(x - t / 2, y - t / 2); g.scale(t / 24, t / 24); g.strokeStyle = cor; g.lineWidth = lw || 1.6; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ICONES[k] || ICONES.certo)); g.restore(); }
  function estrelas(C, x, y, t, n, cor, al) { const g = C.g, w = 5 * t + 4 * t * .22; let x0 = al === 'center' ? x - w / 2 : x; for (let i = 0; i < 5; i++) { g.save(); g.translate(x0 + i * t * 1.22, y - t / 2); g.scale(t / 24, t / 24); const p = new Path2D(ICONES.estrela); if (i < n) { g.fillStyle = cor; g.fill(p); } else { g.strokeStyle = cor; g.lineWidth = 1.4; g.stroke(p); } g.restore(); } }
  function balao(g, x, y, r, cor, fio) {
    if (fio) { g.strokeStyle = alfa(mix(cor, '#000000', .25), .7); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + r * 1.22); g.bezierCurveTo(x - r * .3, y + r * 1.22 + fio * .35, x + r * .3, y + r * 1.22 + fio * .6, x, y + r * 1.22 + fio); g.stroke(); }
    const l = g.createRadialGradient(x - r * .38, y - r * .5, r * .05, x, y, r * 1.35); l.addColorStop(0, mix(cor, '#ffffff', .72)); l.addColorStop(.25, mix(cor, '#ffffff', .28)); l.addColorStop(.62, cor); l.addColorStop(1, mix(cor, '#000000', .38));
    g.fillStyle = l; g.beginPath(); g.moveTo(x, y + r * 1.18); g.bezierCurveTo(x - r * .75, y + r * .85, x - r * 1.02, y + r * .25, x - r, y - r * .12); g.bezierCurveTo(x - r * .97, y - r * .75, x - r * .5, y - r * 1.1, x, y - r * 1.1); g.bezierCurveTo(x + r * .5, y - r * 1.1, x + r * .97, y - r * .75, x + r, y - r * .12); g.bezierCurveTo(x + r * 1.02, y + r * .25, x + r * .75, y + r * .85, x, y + r * 1.18); g.fill();
    g.beginPath(); g.moveTo(x - r * .09, y + r * 1.27); g.lineTo(x, y + r * 1.14); g.lineTo(x + r * .09, y + r * 1.27); g.closePath(); g.fillStyle = mix(cor, '#000000', .3); g.fill();
    g.save(); g.translate(x - r * .42, y - r * .5); g.rotate(-.6); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(0, 0, r * .1, r * .24, 0, 0, 7); g.fill(); g.restore();
  }
  function flor(g, x, y, r, cor, miolo, giro) { // flor de pétalas largas, com volume
    g.save(); g.translate(x, y); g.rotate(giro || 0);
    [[1, 6, 0], [.7, 6, .5], [.42, 5, .2]].forEach(([k, n, d], c) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i + d) / n * Math.PI * 2); const R = r * k, l = g.createLinearGradient(0, 0, 0, -R); l.addColorStop(0, mix(cor, '#000000', .34 - c * .06)); l.addColorStop(.55, mix(cor, '#ffffff', c * .1)); l.addColorStop(1, mix(cor, '#ffffff', .3 + c * .1)); g.fillStyle = l; g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = r * .08; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-R * .62, -R * .3, -R * .5, -R * 1.02, 0, -R * .94); g.bezierCurveTo(R * .5, -R * 1.02, R * .62, -R * .3, 0, 0); g.fill(); g.restore(); } });
    g.fillStyle = miolo; for (let i = 0; i < 14; i++) { const a = i * 2.4, d = r * .012 * i; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * .026, 0, 7); g.fill(); } g.restore();
  }
  function folha(g, x, y, l, ang, cor) { g.save(); g.translate(x, y); g.rotate(ang); const d = g.createLinearGradient(0, -l * .2, 0, l * .2); d.addColorStop(0, mix(cor, '#ffffff', .18)); d.addColorStop(.5, cor); d.addColorStop(.51, mix(cor, '#000000', .16)); d.addColorStop(1, mix(cor, '#000000', .04)); g.fillStyle = d; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .3, -l * .3, l * .75, -l * .2, l, 0); g.bezierCurveTo(l * .75, l * .2, l * .3, l * .3, 0, 0); g.fill(); g.restore(); }
  function pinheiro(g, x, y, tam, ang, cor) { const r = sorteio(Math.round(x + y)); g.save(); g.translate(x, y); g.rotate(ang); g.lineCap = 'round'; for (let i = 0; i < 150; i++) { const t = i / 150, px = tam * t; [1, -1].forEach(s => { const l = tam * .2 * (1 - t * .7) * (.8 + r() * .4), a = s * (.75 + r() * .35); g.strokeStyle = mix(cor, r() > .5 ? '#ffffff' : '#000000', r() * .28); g.lineWidth = tam * .0055; g.beginPath(); g.moveTo(px, 0); g.lineTo(px + Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }); } g.strokeStyle = mix(cor, '#3a2010', .6); g.lineWidth = tam * .011; g.beginPath(); g.moveTo(0, 0); g.lineTo(tam, 0); g.stroke(); g.restore(); }
  function bola(g, x, y, r, cor, topoY) { g.strokeStyle = alfa(cor, .8); g.lineWidth = 2; g.beginPath(); g.moveTo(x, topoY); g.lineTo(x, y - r); g.stroke(); const l = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.05); l.addColorStop(0, '#ffffff'); l.addColorStop(.18, mix(cor, '#ffffff', .45)); l.addColorStop(.6, cor); l.addColorStop(1, mix(cor, '#000000', .5)); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = mix(cor, '#ffe9b8', .55); g.beginPath(); g.roundRect(x - r * .16, y - r * 1.16, r * .32, r * .22, 4); g.fill(); }
  function coracao(g, x, y, t, cor) { const l = g.createRadialGradient(x - t * .22, y - t * .22, t * .03, x, y, t * .8); l.addColorStop(0, mix(cor, '#ffffff', .6)); l.addColorStop(.35, mix(cor, '#ffffff', .12)); l.addColorStop(1, mix(cor, '#000000', .34)); g.fillStyle = l; g.beginPath(); g.moveTo(x, y + t * .48); g.bezierCurveTo(x - t * .85, y - t * .08, x - t * .42, y - t * .68, x, y - t * .22); g.bezierCurveTo(x + t * .42, y - t * .68, x + t * .85, y - t * .08, x, y + t * .48); g.fill(); }
  function fogos(g, x, y, r, cor, s) { const q = sorteio(s); g.save(); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + q() * .1, R = r * (.6 + q() * .42), l = g.createLinearGradient(x, y, x + Math.cos(a) * R, y + Math.sin(a) * R); l.addColorStop(.1, alfa(cor, 0)); l.addColorStop(1, cor); g.strokeStyle = l; g.lineWidth = r * .011; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .14, y + Math.sin(a) * r * .14); g.quadraticCurveTo(x + Math.cos(a) * R * .7, y + Math.sin(a) * R * .7, x + Math.cos(a) * R, y + Math.sin(a) * R + r * .07); g.stroke(); g.fillStyle = mix(cor, '#ffffff', .5); g.beginPath(); g.arc(x + Math.cos(a) * R, y + Math.sin(a) * R + r * .07, r * .015, 0, 7); g.fill(); } g.restore(); }

  window.LumiArtesBase = { rgb, hex, mix, alfa, luz, contraste, sobre, ateLer, sorteio, MODELOS, PALETAS, cores, fontes, nova, criar, suave, grao, ramo, seda, onda, iniciais, topo, rodape, B, pilha, cobrir, foto, forma, moldura, veu, cilios, desenho, ICONES, icone, estrelas, balao, flor, folha, pinheiro, bola, coracao, fogos };
})();
