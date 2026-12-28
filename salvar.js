/**
 * LUMI AGENDA – salvar.js (v4)
 * Salva imagens no celular do jeito certo em cada aparelho.
 *
 *   const r = await LumiSalvar.imagens([arquivo1, arquivo2], { titulo: 'Sua arte' });
 *   r = 'ok'       a pessoa salvou (ou compartilhou) pela janela do aparelho
 *       'baixou'   a imagem foi para a pasta de downloads (Android e computador)
 *       'cancelou' a pessoa fechou a janela sem salvar
 *
 * Por que existe: no iPhone, "baixar" manda a imagem para o Safari ou para o
 * app Arquivos. O único caminho de um site até a galeria (app Fotos) é a
 * janela de compartilhar da Apple, com a opção "Salvar Imagem". Nenhum site
 * pode gravar na galeria sozinho: isso a Apple só libera para apps da App Store.
 *
 * Usado pelo painel (artes, antes e depois) e pelo ticket da cliente.
 * Você não precisa mudar nada aqui.
 */
window.LumiSalvar = (function () {
  'use strict';
  const nav = window.navigator;
  // O iPad novo se apresenta como "Macintosh": a tela de toque entrega que é um iPad
  const iphone = /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  const CHAVE = 'lumi_salvar_dica';
  const jaViu = () => { try { return localStorage.getItem(CHAVE) === '1'; } catch (e) { return false; } };
  const marcarVisto = () => { try { localStorage.setItem(CHAVE, '1'); } catch (e) { /* tudo bem */ } };
  const aceita = fs => { try { return !!(nav.share && nav.canShare && nav.canShare({ files: fs })); } catch (e) { return false; } };
  const espera = ms => new Promise(ok => setTimeout(ok, ms));

  function css() {
    if (document.getElementById('lumiSalvarCss')) return;
    const s = document.createElement('style'); s.id = 'lumiSalvarCss';
    s.textContent = '.lsv{position:fixed;inset:0;z-index:95;background:rgba(18,16,22,.62);display:flex;align-items:flex-end;justify-content:center;font:400 15px/1.5 Inter,system-ui,-apple-system,sans-serif}'
      + '.lsv .cx{background:#fff;color:#17151c;width:100%;max-width:460px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));box-sizing:border-box}'
      + '.lsv h3{font:700 21px/1.2 Outfit,Inter,system-ui,sans-serif;margin:0 0 6px;color:inherit}.lsv p{margin:0 0 14px;color:#5f5b67}.lsv p b{color:#17151c}'
      + '.lsv .fts{display:flex;gap:10px;overflow-x:auto;margin:0 -20px 16px;padding:2px 20px;scrollbar-width:none}.lsv .fts::-webkit-scrollbar{display:none}'
      + '.lsv .fts img{height:210px;width:auto;max-width:78vw;object-fit:contain;border-radius:14px;flex:none;box-shadow:0 4px 18px rgba(0,0,0,.16);margin:0 auto;-webkit-touch-callout:default}.lsv .fts.g img{height:auto;max-height:52vh;width:auto}'
      + '.lsv button{display:block;width:100%;min-height:52px;border:0;border-radius:99px;font:600 16px/1.2 Inter,system-ui,sans-serif;cursor:pointer}'
      + '.lsv .sim{background:#17151c;color:#fff}.lsv .nao{background:none;color:#5f5b67;margin-top:4px;min-height:44px;font-weight:500}'
      + '@media (min-width:700px){.lsv{align-items:center}.lsv .cx{border-radius:24px}}';
    document.head.appendChild(s);
  }

  /** Janelinha com a imagem pronta. O toque no botão é o que a Apple exige para abrir a janela de salvar. */
  function janela(fs, op) {
    css();
    const antigo = document.activeElement, urls = fs.map(f => URL.createObjectURL(f)), n = fs.length, pode = op.pode;
    const v = document.createElement('div'); v.className = 'lsv';
    v.innerHTML = '<div class="cx" role="dialog" aria-modal="true" aria-label="Salvar na galeria"><h3></h3><p></p><div class="fts' + (pode ? '' : ' g') + '"></div>'
      + (pode ? '<button type="button" class="sim">Salvar na galeria</button>' : '') + '<button type="button" class="nao">Fechar</button></div>';
    v.querySelector('h3').textContent = n > 1 ? 'Suas ' + n + ' imagens estão prontas' : 'Sua imagem está pronta';
    v.querySelector('p').innerHTML = pode ? 'Toque no botão e, na janela que abrir, escolha <b>' + (n > 1 ? 'Salvar ' + n + ' Imagens' : 'Salvar Imagem') + '</b>. ' + (n > 1 ? 'Elas vão' : 'Ela vai') + ' direto para o app Fotos.'
      : 'Segure o dedo em cima da imagem e escolha <b>Salvar em Fotos</b>.';
    urls.slice(0, 12).forEach(u => { const i = new Image(); i.src = u; i.alt = 'Imagem pronta para salvar'; v.querySelector('.fts').appendChild(i); });
    document.body.appendChild(v);
    return new Promise(ok => {
      const fechar = r => { document.removeEventListener('keydown', tecla, true); v.remove(); setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 4000); try { antigo && antigo.focus && antigo.focus(); } catch (e) { /* tudo bem */ } ok(r); };
      const tecla = e => { if (e.key === 'Escape') { e.stopPropagation(); fechar('cancelou'); } };
      document.addEventListener('keydown', tecla, true);
      v.addEventListener('click', e => { if (e.target === v) fechar('cancelou'); });
      v.querySelector('.nao').onclick = () => fechar(pode ? 'cancelou' : 'ok');
      const b = v.querySelector('.sim');
      if (b) {
        b.onclick = async () => {
          b.disabled = true;
          try { await nav.share({ files: fs }); marcarVisto(); fechar('ok'); }
          catch (e) {
            b.disabled = false;
            if (e && e.name === 'AbortError') return;                 // fechou sem escolher: a imagem continua aqui
            v.querySelector('p').innerHTML = 'O seu iPhone não abriu a janela. Segure o dedo em cima da imagem e escolha <b>Salvar em Fotos</b>.';
            v.querySelector('.fts').classList.add('g'); b.remove();
          }
        };
        b.focus();
      }
    });
  }

  function baixar(f) {
    const a = document.createElement('a'), u = URL.createObjectURL(f);
    a.href = u; a.download = f.name || 'imagem.jpg'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  }

  /** Salva uma ou várias imagens (lista de File). */
  async function imagens(lista) {
    const fs = [].concat(lista || []).filter(Boolean);
    if (!fs.length) return 'cancelou';
    if (iphone) {
      const pode = aceita(fs);
      if (!pode || !jaViu()) return janela(fs, { pode: pode });       // 1ª vez: ensina onde tocar
      try { await nav.share({ files: fs }); return 'ok'; }
      catch (e) { return e && e.name === 'AbortError' ? 'cancelou' : janela(fs, { pode: true }); }   // demorou para gerar e o iPhone pede outro toque
    }
    for (let i = 0; i < fs.length; i++) { baixar(fs[i]); if (i < fs.length - 1) await espera(600); }
    return 'baixou';
  }

  /** Abre o "Compartilhar" do aparelho (Instagram, WhatsApp...). Devolve 'ok', 'cancelou' ou '' (não deu: baixe a imagem). */
  async function compartilhar(lista, op) {
    const fs = [].concat(lista || []).filter(Boolean);
    if (!fs.length || !aceita(fs)) return '';
    // No iPhone vai só a foto, sem texto junto, para a janela oferecer "Salvar Imagem"
    try { await nav.share(iphone || !(op && op.titulo) ? { files: fs } : { files: fs, title: op.titulo }); if (iphone) marcarVisto(); return 'ok'; }
    catch (e) { return e && e.name === 'AbortError' ? 'cancelou' : iphone ? janela(fs, { pode: true }) : ''; }
  }

  return { imagens: imagens, compartilhar: compartilhar, iphone: iphone };
})();
