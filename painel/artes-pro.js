/**
 * LUMI AGENDA – artes-pro.js
 * Acabamento profissional das mídias mais usadas. Vem logo DEPOIS do artes-midias.js:
 *   <script src="artes-midias.js"></script>
 *   <script src="artes-pro.js"></script>
 *
 * Este arquivo só troca o DESENHO. Os campos, os textos e o que é travado continuam no artes-midias.js.
 * Para voltar uma mídia ao desenho antigo, apague o bloco dela aqui.
 *
 * Mídias: antes (antes e depois).
 */
(function () {
  'use strict';
  const L = window.LumiArtesBase, A = window.LumiArtes, { mix, alfa, sobre, B, pilha, foto, veu, topo, icone } = L;
  const alt = (C, s, f) => C.story ? s : f;
  const base = C => C.az ? 'azul' : C.m;
  const espaco = C => ({ luxo: 8, requinte: 6, editorial: 1 })[C.m] || 3;   // espaço entre as letras das etiquetas

  // ---------------------------------------------------------------
  // Peças que se repetem
  // ---------------------------------------------------------------
  /**
   * A área da foto em cada modelo. Aurora e Editorial têm margem em volta; nos outros a foto vai até a borda.
   * h é onde a foto termina. Devolve a caixa e a função que traça o recorte.
   */
  function janela(C, h) {
    const { g, W } = C, m = base(C), solta = m === 'aurora' || m === 'editorial', y = solta ? alt(C, 300, 164) : 0, x = solta ? alt(C, 60, 60) : 0;
    const j = { x: m === 'editorial' ? C.mg : x, y, solta }; j.w = W - 2 * j.x; j.h = h - y;
    j.traco = () => {
      g.beginPath();
      if (m === 'aurora') g.roundRect(j.x, y, j.w, j.h, 56);
      else if (m === 'editorial') g.rect(j.x, y, j.w, j.h);
      else if (m === 'moderno') { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, h - 90); g.lineTo(0, h); g.closePath(); }
      else if (m === 'basico') g.roundRect(0, -90, W, h + 90, 90);
      else if (m === 'luxo') g.rect(0, 0, W, h);
      else { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, h - 80); g.quadraticCurveTo(W / 2, h + 80, 0, h - 80); g.closePath(); }
    };
    return j;
  }
  /** Pinta algo dentro do recorte e fecha com o acabamento do modelo (fio dourado, borda ou faixa de cor). */
  function naJanela(C, j, h, fn) {
    const { g, W, T } = C, m = base(C);
    if (m === 'aurora') C.sombra(60, 26, .22, () => { j.traco(); g.fillStyle = '#ffffff'; g.fill(); });
    if (m === 'moderno') { g.fillStyle = T.acc; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, h - 62); g.lineTo(0, h + 28); g.closePath(); g.fill(); }
    g.save(); j.traco(); g.clip(); fn(); g.restore();
    if (m === 'luxo') { g.fillStyle = C.metal(0, W); g.fillRect(0, h, W, 5); g.fillRect(0, h + 14, W, 1.5); }
    if (m === 'requinte' || m === 'delicado' || m === 'azul') {
      const curva = (d, l) => { g.beginPath(); g.moveTo(-10, h - 80 + d); g.quadraticCurveTo(W / 2, h + 80 + d, W + 10, h - 80 + d); g.lineWidth = l; g.stroke(); };
      g.strokeStyle = m === 'requinte' ? C.metal(0, W) : m === 'azul' ? '#ffffff' : T.acc; curva(0, m === 'delicado' ? 0.01 : 6); g.globalAlpha = .7; curva(18, 2); g.globalAlpha = 1;
    }
  }
  /** O nome do studio: claro em cima da foto, na cor do modelo quando a foto tem margem. */
  function marca(C, j) { C.semTopo = 1; topo(C, j.solta ? null : '#ffffff'); }

  // ===============================================================
  // Antes e depois. estilo: 'lado' (um ao lado do outro) ou 'cima' (um embaixo do outro)
  // ===============================================================
  A.lista.push({ id: 'antes', grupo: 'trabalho', oculta: 1, nome: 'Antes e depois', dica: 'Logo depois do atendimento, com a foto autorizada.', chao: 1, cta: 'Agende pelo link na bio', foto: 2,
    campos: [['servico', 'Serviço', 'text']], ex: { servico: 'Design com henna', rotA: 'Antes', rotD: 'Depois', estilo: 'lado' },
    desenhar(C, d) {
      const { g, W, T } = C, lado = d.estilo !== 'cima', h = alt(C, 1230, 850), j = janela(C, h), mx = j.x + j.w / 2;
      const my = lado ? 0 : j.y + (j.h - (j.solta ? 0 : 40)) * (j.solta ? .5 : alt(C, .54, .53)), fio = 6;
      naJanela(C, j, h, () => {
        if (lado) { foto(C, 0, j.x, j.y, j.w / 2, j.h); foto(C, 1, mx, j.y, j.w / 2, j.h); }
        else { const fy = j.solta ? .5 : .22; foto(C, 0, j.x, j.y, j.w, my - j.y, { fy }); foto(C, 1, j.x, my, j.w, j.y + j.h - my, { fy: j.solta ? .5 : .36 }); }   // sem margem, desce um pouco a foto para o nome não cobrir o olhar
        if (!j.solta) veu(C, alt(C, 400, 230), 0, .62);
        g.fillStyle = '#ffffff'; const y0 = j.solta ? j.y : C.az ? alt(C, 330, 185) : alt(C, 280, 150); if (lado) g.fillRect(mx - fio / 2, y0, fio, h - y0); else g.fillRect(j.x, my - fio / 2, j.w, fio);
      });
      // puxador no meio, como o de comparar fotos
      const r = alt(C, 46, 40), px = mx, py = lado ? j.y + j.h * alt(C, .56, .58) : my, s = r * .3;
      C.sombra(26, 8, .3, () => { g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = '#ffffff'; g.fill(); });
      g.save(); g.translate(px, py); if (!lado) g.rotate(Math.PI / 2); g.strokeStyle = T.accC; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round';
      [-1, 1].forEach(k => { g.beginPath(); g.moveTo(k * s * .7, -s); g.lineTo(k * s * 1.7, 0); g.lineTo(k * s * .7, s); g.stroke(); }); g.restore();
      // etiquetas
      const et = (t, x, y, al, forte) => {
        t = String(t).toUpperCase(); const p = alt(C, 32, 29), sp = espaco(C), w = C.larg(t, 'caps', p, sp) + 56, hh = p * 1.95, x0 = al === 'right' ? x - w : x, f = forte ? T.accC : '#ffffff';
        C.sombra(18, 6, .2, () => C.ret(x0, y - hh, w, hh, C.M.botao, f)); C.txt(t, x0 + w / 2, y - hh / 2 + p * .35, 'caps', p, forte ? sobre(f) : '#231c1a', 'center', sp);
      };
      const bd = 34 + (C.az ? 26 : 0), yb = h - (j.solta ? 34 : base(C) === 'luxo' ? 40 : 112);
      if (lado) { et(d.rotA, j.x + bd, yb, 'left'); et(d.rotD, j.x + j.w - bd, yb, 'right', 1); }
      else { et(d.rotA, j.x + bd, my - 34, 'left'); et(d.rotD, j.x + bd, yb, 'left', 1); }
      marca(C, j);
      const y = h + alt(C, 44, 34), fim = C.H - alt(C, 330, 200) - alt(C, 40, 24);
      pilha(C, d.servico ? [B.scr('antes e depois', alt(C, 84, 66)), B.esp(6), B.tit(d.servico, alt(C, 118, 88), { lin: 2 })] : [B.scr('antes e', 90), B.tit('depois', 130)], { x: C.mg, y, w: W - 2 * C.mg, h: fim - y }, 'meio');
    } });
})();
