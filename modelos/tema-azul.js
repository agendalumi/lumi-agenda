/**
 * LUMI AGENDA – modelos/tema-azul.js                          v4.1
 * O visual completo da cor "Azul-petróleo" (id petroleo):
 * turquesa, moldura branca de cantos recortados, ramos de folhas em traço,
 * borboleta, letra cursiva e dourado.
 *
 * Quem usa:
 *   - painel/artes.js: as artes do Marketing (desenha no canvas)
 *   - modelos/lumi-site.js: os 6 modelos de site (põe os enfeites na página)
 * As outras cores não passam por aqui. A borboleta e as folhas foram
 * desenhadas para o Lumi e servem para qualquer studio.
 */
window.LumiAzul = (function () {
  'use strict';
  const n1 = v => Math.round(v * 10) / 10;

  // ---------------------------------------------------------------
  // 1. Cores
  // ---------------------------------------------------------------
  const CORES = { turquesa: '#078c98', petroleo: '#056672', noite: '#0b4450', gelo: '#eef8f8', creme: '#f8efe6', marrom: '#7a3f2d', ouro: '#e6c07b', branco: '#ffffff' };
  /** A paleta que o painel manda para as artes é a do azul-petróleo? (a 2ª é a do plano sem site) */
  const ehAzul = p => !!p && [CORES.turquesa, '#0a7487'].indexOf(String(p[0]).toLowerCase()) >= 0;

  // ---------------------------------------------------------------
  // 2. Borboleta (caixa de 200 x 160, preencher com a regra "evenodd")
  // ---------------------------------------------------------------
  function gota(x, y, ang, r0, r1, larg) { // célula da asa: começa em r0, termina em r1, vista do ponto x,y
    const c = Math.cos(ang), s = Math.sin(ang), P = (r, t) => n1(x + c * r - s * t) + ' ' + n1(y + s * r + c * t), m = r0 + (r1 - r0) * .62;
    return 'M' + P(r0, 0) + 'C' + P(m - (r1 - r0) * .2, -larg) + ' ' + P(r1, -larg) + ' ' + P(r1, 0) + 'C' + P(r1, larg) + ' ' + P(m - (r1 - r0) * .2, larg) + ' ' + P(r0, 0) + 'Z';
  }
  const bolinha = (x, y, r) => 'M' + n1(x - r) + ' ' + n1(y) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z';
  function asa() { // lado direito
    const g = Math.PI / 180; let d = 'M103 74C112 44 142 12 184 6C197 5 198 16 194 30C189 52 178 70 160 78C142 86 118 86 103 82Z';
    [[-54, 14, 62, 5.5], [-40, 14, 84, 7], [-26, 14, 82, 7], [-12, 14, 68, 6], [1, 14, 50, 4]].forEach(a => { d += gota(103, 79, a[0] * g, a[1], a[2], a[3]); });
    [[171, 15, 3], [183, 15, 3.4], [188, 26, 3], [184, 38, 2.8], [178, 49, 2.6], [170, 60, 2.4], [158, 20, 2.4]].forEach(b => { d += bolinha(b[0], b[1], b[2]); });
    d += 'M103 86C120 88 146 88 156 98C166 110 160 130 146 140C136 147 126 142 120 130C113 116 106 102 103 92Z';
    [[18, 12, 44, 5], [36, 12, 52, 6], [54, 12, 48, 5]].forEach(a => { d += gota(103, 87, a[0] * g, a[1], a[2], a[3]); });
    [[153, 112, 2.6], [150, 124, 2.8], [142, 133, 2.6], [131, 134, 2.2]].forEach(b => { d += bolinha(b[0], b[1], b[2]); });
    return d;
  }
  const ASA = asa();
  const CORPO = 'M100 62C103.500 62 104 67 103.500 72C104.500 84 103 104 100 116C97 104 95.500 84 96.500 72C96 67 96.500 62 100 62Z';
  const ANTENAS = 'M101 63C104 50 112 40 122 35M99 63C96 50 88 40 78 35';
  /** SVG da borboleta, na cor do texto (currentColor). */
  const svgBorboleta = classe => '<svg viewBox="0 0 200 150" aria-hidden="true"' + (classe ? ' class="' + classe + '"' : '') + '><g fill="currentColor" fill-rule="evenodd"><path d="' + ASA + '"/><path d="' + ASA + '" transform="translate(200 0) scale(-1 1)"/><path d="' + CORPO + '"/></g><path d="' + ANTENAS + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  /** Borboleta no canvas: centro em x, y e largura w. */
  function borboleta(g, x, y, w, cor, giro) {
    g.save(); g.translate(x, y); g.rotate(giro || 0); g.scale(w / 200, w / 200); g.translate(-100, -76); g.fillStyle = g.strokeStyle = cor;
    const a = new Path2D(ASA); g.fill(a, 'evenodd'); g.save(); g.translate(200, 0); g.scale(-1, 1); g.fill(a, 'evenodd'); g.restore();
    g.fill(new Path2D(CORPO)); g.lineWidth = 1.8; g.lineCap = 'round'; g.stroke(new Path2D(ANTENAS)); g.restore();
  }

  // ---------------------------------------------------------------
  // 3. Ramo de folhas em traço (nasce em 0,0 e cresce para a direita, 200 de comprimento)
  // ---------------------------------------------------------------
  function folha(x, y, ang, l) {
    const c = Math.cos(ang), s = Math.sin(ang), P = (r, t) => n1(x + (c * r - s * t) * l) + ' ' + n1(y + (s * r + c * t) * l);
    let d = 'M' + P(0, 0) + 'C' + P(.22, -.24) + ' ' + P(.66, -.24) + ' ' + P(1, 0) + 'C' + P(.66, .2) + ' ' + P(.24, .2) + ' ' + P(0, 0) + 'M' + P(0, 0) + 'Q' + P(.5, -.04) + ' ' + P(.86, 0);
    [.3, .48, .66].forEach(t => { d += 'M' + P(t, -.02) + 'L' + P(t + .11, -.1) + 'M' + P(t, -.02) + 'L' + P(t + .11, .07); });
    return d;
  }
  const RAMO = (() => {
    const cy = t => -26 * t * t; let d = 'M0 0Q90 0 168 -20';
    [[.16, -1, 62], [.3, 1, 66], [.44, -1, 68], [.58, 1, 62], [.72, -1, 56], [.84, 1, 46]].forEach(f => { d += folha(f[0] * 176, cy(f[0]), f[1] * .82 - f[0] * .22, f[2]); });
    return d + folha(168, -21, -.3, 50);
  })();
  function ramo(g, x, y, ang, tam, cor, lw, espelha) {
    const k = tam / 215; g.save(); g.translate(x, y); g.rotate(ang); g.scale(k, k * (espelha ? -1 : 1)); g.strokeStyle = cor; g.lineWidth = (lw || 2) / k; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(RAMO)); g.restore();
  }

  // ---------------------------------------------------------------
  // 4. Moldura de cantos recortados e brilhos
  // ---------------------------------------------------------------
  function moldura(g, x, y, w, h, r, cor, lw) {
    g.save(); g.strokeStyle = cor; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w, y, r, Math.PI, Math.PI / 2, true); g.lineTo(x + w, y + h - r); g.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
    g.lineTo(x + r, y + h); g.arc(x, y + h, r, 0, -Math.PI / 2, true); g.lineTo(x, y + r); g.arc(x, y, r, Math.PI / 2, 0, true); g.closePath(); g.stroke(); g.restore();
  }
  function brilho(g, x, y, r, cor) { g.save(); g.fillStyle = cor; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * .1, y - r * .1, x + r, y); g.quadraticCurveTo(x + r * .1, y + r * .1, x, y + r); g.quadraticCurveTo(x - r * .1, y + r * .1, x - r, y); g.quadraticCurveTo(x - r * .1, y - r * .1, x, y - r); g.fill(); g.restore(); }
  /** Risco feito à mão, embaixo dos títulos. */
  const RISCO = 'M4 12C70 4 150 2 236 5C180 7 128 11 92 18';

  /** Moldura branca na beirada da imagem. */
  const quadro = (g, W, H, cor) => { const u = Math.min(W, H), q = u * .028; moldura(g, q, q, W - 2 * q, H - 2 * q, q * 1.15, cor, u * .0038); };
  /** Manchas de luz e ramos de folhas nos cantos. chao: 1 = turquesa, 2 = petróleo, 3 = creme. */
  function fundo(g, W, H, chao) {
    const u = Math.min(W, H) / 1080, rgba = (h, a) => 'rgba(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') + ',' + a + ')', luzes = chao === 3 ? [[.2, .1, .7, '#ffffff', .7], [.95, .9, .7, '#ecd6c4', .5]] : [[.12, .08, .6, '#19b5bd', .5], [.95, .45, .55, '#16aab4', .38], [.1, .95, .6, '#12a3ae', .4]];
    luzes.forEach(b => { const e = g.createRadialGradient(b[0] * W, b[1] * H, 0, b[0] * W, b[1] * H, b[2] * W); e.addColorStop(0, rgba(b[3], b[4])); e.addColorStop(1, rgba(b[3], 0)); g.fillStyle = e; g.fillRect(0, 0, W, H); });
    const cor = chao === 3 ? rgba('#077d89', .5) : 'rgba(255,255,255,.58)', q = 30 * u, r = (x, y, a, t, e) => ramo(g, x, y, a, t * u, cor, 2 * u, e);
    g.save(); g.beginPath(); g.rect(q, q, W - 2 * q, H - 2 * q); g.clip();
    if (H / W > 1.5) { r(24, 420, -1.02, 330); r(-26, 330, -.1, 190, 1); r(W - 24, 400, Math.PI + 1.05, 300, 1); r(20, H - 20, -1.15, 330); r(40, H - 10, -.42, 250, 1); r(W - 20, H - 20, Math.PI + 1.15, 340, 1); r(W - 40, H - 10, Math.PI + .42, 250); }
    else if (W > H) { r(W - 10, H - 6, Math.PI + .95, 250, 1); r(W - 8, 6, Math.PI - .75, 230); }   // cartão: só à direita, longe do texto
    else { r(20, 330, -1.05, 270); r(-20, 250, -.1, 150, 1); r(W - 20, 330, Math.PI + 1.05, 270, 1); r(W + 20, 250, Math.PI + .1, 150); r(16, H - 14, -1.2, 260); r(30, H - 10, -.4, 210, 1); r(W - 16, H - 14, Math.PI + 1.2, 260, 1); r(W - 30, H - 10, Math.PI + .4, 210); }
    g.restore();
  }

  // ---------------------------------------------------------------
  // 5. Site: enfeites e acertos de cada modelo (só com esta cor)
  // ---------------------------------------------------------------
  const svgRamo = classe => '<svg class="az-ramo ' + classe + '" viewBox="-6 -74 232 132" aria-hidden="true"><path d="' + RAMO + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  const canto = cor => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><path d="M29 2H61A27 27 0 0 0 88 29V61A27 27 0 0 0 61 88H29A27 27 0 0 0 2 61V29A27 27 0 0 0 29 2Z" fill="none" stroke="' + cor + '" stroke-width="2"/></svg>') + '")';
  const A = ':root[data-cor=petroleo] ', TURQ = 'radial-gradient(60% 60% at 10% 5%,#0f9aa5,transparent 70%),radial-gradient(50% 60% at 95% 60%,#0b919c,transparent 70%),linear-gradient(160deg,#07858f,#067682)';
  const css = (m, linhas) => linhas.map(l => { if (l[0] === '@') return l.replace(/§/g, A.trim() + (m ? '[data-modelo=' + m + ']' : '')); const k = l.indexOf('{'); return l.slice(0, k).split(',').map(x => A.trim() + (m ? '[data-modelo=' + m + '] ' : ' ') + x).join(',') + l.slice(k); }).join('\n');
  const CSS = [
    css('', [
      '.az-enf{position:absolute;inset:0;pointer-events:none;overflow:hidden;color:#fff;z-index:0}',
      '.az-enf::after{content:"";position:absolute;inset:12px;border:30px solid transparent;border-image:' + canto('#ffffff') + ' 30 stretch}',
      '.az-ramo{position:absolute;width:clamp(150px,19vw,270px);opacity:.55;transform-origin:3% 56%}',
      '.az-ramo.a{left:16px;top:clamp(150px,20vw,280px);transform:rotate(-62deg)}',
      '.az-esp{position:absolute;inset:0;transform:scaleX(-1)}',
      '.az-ramo.c{left:14px;bottom:0;transform:rotate(-58deg)}',
      '.az-bb{display:inline-block;height:auto;flex:none}',
      'nav .az-bb{width:38px;vertical-align:-7px;margin-right:9px}',
      '.az-cur{font-family:Allura,cursive;font-weight:400;font-style:normal;font-size:1.28em;line-height:.9;letter-spacing:0;white-space:nowrap}',
      '.hero>.in{position:relative;z-index:1}',
      '.az-pousa{position:absolute;z-index:3;top:-3%;right:-5%;width:27%;color:#fff;transform:rotate(16deg);filter:drop-shadow(0 6px 10px rgba(3,52,61,.35));pointer-events:none}', '.az-pousa svg{color:inherit;left:auto;top:auto;display:block;width:100%;height:auto;animation:none;filter:none;position:static;transform:none}',
      '@media(max-width:760px){§ .az-enf::after{inset:6px;border-width:22px}§ .az-ramo{opacity:.4}§ .az-ramo.a{left:9px;top:150px;width:130px}§ .az-ramo.c{left:9px;width:130px;opacity:.26}§ .hero .in{padding-left:26px;padding-right:26px}§ nav .az-bb{width:28px;vertical-align:-4px;margin-right:7px}§ nav .logo{font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}§ nav .in{gap:12px;flex-wrap:nowrap}}'
    ]),
    css('delicado', [
      'nav{background:#067682;border:0}', 'nav .logo,nav .logo i{color:#fff}', 'nav a.nl{color:rgba(255,255,255,.9)}', 'nav .cta{border-color:#fff;color:#fff}',
      '.hero{position:relative;overflow:hidden;background:' + TURQ + ';color:#fff}', '.hero .in{padding-top:clamp(56px,7vw,92px);padding-bottom:clamp(64px,8vw,104px)}',
      '.hero p.lead{color:rgba(255,255,255,.94)}', '.hero .kick{background:rgba(3,74,85,.45);border:1.5px solid #fff;color:#fff}',
      '.hero .cta{border-color:#fff;color:#fff}', '.hero .cta.fill{background:#fff;color:#05606b}',
      '.hero .arch{overflow:visible;box-shadow:0 0 0 2px #067682,0 0 0 5px #fff,0 0 0 14px #078c98,0 0 0 15.5px rgba(255,255,255,.8)}', '.hero .arch .ph{inset:0;width:100%;height:100%;border-radius:inherit}',
      '.svlist em{color:var(--brand)}', '@media(max-width:760px){§ .az-ramo.a{display:none}}'
    ]),
    css('luxo', ['.light .sc{color:var(--c4)}', '.hero{background:radial-gradient(70% 60% at 50% 35%,#07727e,transparent 75%),var(--heroBg)}', '.hero .az-ramo{color:var(--acc)}', '.sc{font-family:Allura,cursive}', 'nav .az-bb,.az-pousa{color:var(--acc)}', '.az-enf::after{top:80px}', '.az-ramo.a{display:none}', '.hfoot{padding-bottom:52px}', '.pill.acc{color:var(--onAcc)}']),
    css('moderno', ['.hero{background:' + TURQ + '}', '.sc{font-family:Allura,cursive;font-size:1.3em}', '.light .sc{color:var(--c3)}', '.pill.acc{background:#056672;color:#fff;border-color:#fff}', '.word{opacity:.55}', '.az-ramo.c{opacity:.3}', '.az-enf::after{top:80px}', '.az-ramo.a{display:none}', '.hfoot{padding-bottom:52px}']),
    css('requinte', [
      'nav{background:#067682;border:0}', 'nav .logo{color:#fff}', 'nav .logo .t{border-color:rgba(255,255,255,.5)}', 'nav a.nl,nav a.nl:hover{color:#fff}',
      '.hero{background:' + TURQ + ';color:#fff}', '.hero .nm b,.hero .kick,.hero .lead,.hero .nm small,.hero .frase h1,.hero .frase svg{color:#fff}',
      '.hero .bt{border-color:#fff;color:#fff}', '.bt.fill{background:#056672;border-color:#fff;color:#fff}', 'nav .bt.fill{border-color:var(--g2)}',
      '.hero .arcs{display:none}', '.foto{background:#fff;padding:5px}', '.foto::before{border-color:#fff}', '.hero .foto>div{box-shadow:none}',
      '.az-pousa{color:#fff;top:-2%}', '.script,.cat,.obg p,.obg svg,.foto>div{color:var(--brand)}', '.tit .ic{background:linear-gradient(140deg,#0a97a3,#056672)}', '.bkbox .tk-top{background:linear-gradient(135deg,#078c98,#056672)}'
    ]),
    css('aurora', [
      '.hero{background:' + TURQ + ';color:#fff}', '.aura{display:none}', '.hero .sub{color:rgba(255,255,255,.94)}', '.hero h1 em{color:#f6dda6}', '.hero h1 em::after{filter:brightness(0) invert(1)}',
      '.hero .pill{background:rgba(3,74,85,.45);border-color:#fff;color:#fff}', '.hero .cta .bt.fill{background:#056672;box-shadow:0 0 0 2px #fff}', '.ph .fr{box-shadow:0 0 0 4px #078c98,0 0 0 8px #fff,0 0 0 16px #078c98,0 0 0 17.5px rgba(255,255,255,.8)}',
      '.hero h1{font-size:clamp(40px,5.7vw,70px)}', '.badge,.ph .who{color:var(--ink)}', '.az-enf::after{top:90px}', '.az-ramo.a{display:none}', '.az-pousa{right:auto;left:-6%;top:-5%;transform:rotate(-16deg)}', '.hgrid{padding-top:clamp(56px,7vw,92px);padding-bottom:clamp(72px,8vw,110px)}', '.hero .trust span{background:rgba(3,74,85,.35);border-color:rgba(255,255,255,.55);color:#fff}', '.hero .trust svg{color:#f6dda6}', 'nav .az-bb{width:28px;height:auto;margin:-4px 2px -4px 0}'
    ]),
    css('editorial', [
      '.sec:not(.dark),header,nav,footer{--ink:#4a2a1f;--mute:#7a5a4c;color:var(--ink)}', '.dark{background:#056672;color:#fff}', '.dark .shd h2 em{color:#f6dda6}', '.dark .tk-top,.dark .bk-steps button.on{background:#056672;color:#fff;border-color:#fff}', '.tick{background:#056672;color:#fff}', '.tick span::after{color:#f6dda6}',
      '.bt.fill{background:#056672;border-color:#056672;color:#fff}', '.bt:hover{background:var(--brand);border-color:var(--brand);color:#fff}',
      '.az-enf{color:var(--brand);left:calc(50% - 50vw);right:calc(50% - 50vw)}', '.az-enf::after{display:none}', '.az-ramo.c{display:none}', '.az-ramo.a{opacity:.4}', '.az-enf>.az-ramo{display:none}', '.az-esp .az-ramo.a{left:-4px;top:clamp(170px,19vw,300px)}',
      '.meta,.nome,.hgrid{position:relative;z-index:1}', '.hph{position:relative}', '.hph .fr{border-radius:999px 999px 0 0;aspect-ratio:4/4.6;border:clamp(8px,1vw,14px) solid #7a3f2d}', 'nav .az-bb,.az-pousa{color:var(--brand)}', '.az-pousa{top:-4%;right:0;width:24%;filter:none}'
    ])
  ].join('\n');

  /** Põe a última palavra de um título em letra cursiva. */
  function cursiva(el) {
    if (!el || el.querySelector('.az-cur') || el.children.length) return;
    const t = el.textContent.trim(), p = t.split(/\s+/); if (p.length < 3) return;
    const ult = p.pop(), s = document.createElement('span'); s.className = 'az-cur'; s.textContent = ult; el.textContent = p.join(' ') + ' '; el.appendChild(s);
  }
  /** Chamada pelo lumi-site.js sempre que o site aplica a cor. ligado = a cor é o azul-petróleo. */
  function site(ligado, modelo) {
    document.querySelectorAll('.az-enf,.az-bb,.az-pousa').forEach(x => x.remove());
    if (!ligado) return;
    document.documentElement.dataset.modelo = modelo || '';
    if (!document.getElementById('azCss')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Allura&display=swap'; document.head.appendChild(l);
      const st = document.createElement('style'); st.id = 'azCss'; st.textContent = CSS; document.head.appendChild(st);
    }
    Promise.resolve().then(() => { // depois que o modelo escreveu o nome e a frase
      const topo = document.getElementById('topo'), logo = document.querySelector('nav .logo');
      if (topo && !topo.querySelector('.az-enf')) topo.insertAdjacentHTML('afterbegin', '<div class="az-enf" aria-hidden="true">' + svgRamo('a') + svgRamo('c') + '<div class="az-esp">' + svgRamo('a') + svgRamo('c') + '</div></div>');
      if (logo && !logo.querySelector('.az-bb')) logo.insertAdjacentHTML('afterbegin', svgBorboleta('az-bb'));
      const foto = document.querySelector({ delicado: '.arch', luxo: '.medal', moderno: '.medal', requinte: '.foto', aurora: '.ph', editorial: '.hph' }[modelo] || '#nada');
      if (foto && !foto.querySelector(':scope>.az-pousa')) foto.insertAdjacentHTML('beforeend', '<span class="az-pousa" aria-hidden="true">' + svgBorboleta('') + '</span>');   // a borboleta pousada na foto
      if (modelo === 'delicado') cursiva(document.getElementById('stFrase'));
    });
  }

  return { site, fundo, quadro, CORES, ehAzul, borboleta, svgBorboleta, ramo, RAMO, moldura, brilho, RISCO };
})();
