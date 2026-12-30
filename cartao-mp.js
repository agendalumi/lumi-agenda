/**
 * LUMI AGENDA – cartao-mp.js                                   v4.6
 * Cartão de crédito digitado DENTRO do Lumi.
 * Dois usos: ligar a cobrança automática de todo mês (automatico: true)
 * ou pagar uma vez só, à vista (1x).
 * Usado pela página de vendas (assinar/) e pelo painel (mensalidade).
 *
 * O número, a validade e o código do cartão são campos do próprio
 * Mercado Pago (Card Payment Brick). O Lumi nunca vê esses dados: recebe
 * só um código de uso único e manda para o servidor cobrar.
 *
 * Uso:
 *   const c = LumiCartao.montar({
 *     el,                 // onde o formulário aparece
 *     chave,              // Public Key de produção (vem da API)
 *     valor, email, escuro,
 *     automatico,         // true = liga a cobrança de todo mês; não cobra nada nesta tela
 *     botao,              // texto do botão (opcional)
 *     dois,               // true = paga os adicionais agora E liga a mensalidade: pede dois códigos do mesmo cartão
 *     enviar(dados, segundo), // manda para a API (segundo = código da mensalidade, com dois); devolve { situacao, msg, url, ... }
 *     conferir(),         // pergunta à API como está o pagamento
 *     aoPagar(resposta),  // aprovado (ou cobrança automática ligada)
 *     semCartao(msg),     // o formulário não abriu (bloqueador, internet fraca)
 *     ocupado(sim)        // tem cobrança em andamento: esconda o Pix para não pagar duas vezes
 *   });
 *   c.desmontar();
 */
window.LumiCartao = (function () {
  const SDK = 'https://sdk.mercadopago.com/js/v2';
  let sdk = null, n = 0;

  const CSS = '.lc{position:relative}'
    + '.lc-carga{display:flex;align-items:center;justify-content:center;gap:10px;min-height:120px;font-size:14px;opacity:.75}'
    + '.lc-roda{width:18px;height:18px;flex:none;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;animation:lcgira .8s linear infinite}'
    + '@keyframes lcgira{to{transform:rotate(1turn)}}'
    + '.lc-msg{margin:10px 0 0;padding:12px 14px;border-radius:12px;font-size:14px;line-height:1.45;background:#fdeeec;background:light-dark(#fdeeec,#3a1d1a);color:#a32c20;color:light-dark(#a32c20,#ffb4aa)}'
    + '.lc-msg:empty{display:none}'
    + '.lc-espera{text-align:center;padding:26px 10px}.lc-espera b{display:block;font-size:17px;margin:14px 0 6px}.lc-espera p{margin:0;font-size:14px;line-height:1.5;opacity:.8}.lc-espera .lc-roda{width:34px;height:34px;border-width:3px;display:inline-block}'
    + '.lc-banco{margin:0 0 10px;font-size:14px;line-height:1.5}.lc iframe.lc-3ds{display:block;width:100%;height:440px;border:0;border-radius:14px;background:#fff}'
    + '.lc-so{display:flex;align-items:center;justify-content:center;gap:6px;margin:10px 0 0;font-size:12.5px;opacity:.7;text-align:center}'
    + '.lc-tipo{margin:0 0 14px;padding:11px 14px;border-radius:12px;font-size:14px;line-height:1.45;background:#f4efe6;background:light-dark(#f4efe6,#2a2632)}.lc-tipo b{font-weight:700}'
    + '.lc-pagar{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:14px;font:700 16.5px/1.2 Outfit,Inter,sans-serif;background:#17151c;color:#fff;cursor:pointer}.lc-pagar.ouro{background:#f1c75e;color:#17151c}.lc-pagar:disabled{opacity:.55;cursor:default}.lc-pagar[hidden]{display:none}'
    + '@media (prefers-reduced-motion:reduce){.lc-roda{animation-duration:2.4s}}';

  function carregarSdk() {
    if (window.MercadoPago) return Promise.resolve();
    if (sdk) return sdk;
    sdk = new Promise((ok, falha) => {
      const s = document.createElement('script');
      const t = setTimeout(() => falha(new Error('demorou')), 20000);
      s.src = SDK;
      s.onload = () => { clearTimeout(t); window.MercadoPago ? ok() : falha(new Error('vazio')); };
      s.onerror = () => { clearTimeout(t); falha(new Error('bloqueado')); };
      document.head.appendChild(s);
    });
    sdk.catch(() => { sdk = null; });   // deixa tentar de novo depois
    return sdk;
  }
  const chaveNova = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));

  function montar(op) {
    if (!document.getElementById('lcCss')) { const c = document.createElement('style'); c.id = 'lcCss'; c.textContent = CSS; document.head.appendChild(c); }
    const id = 'lcForm' + (++n);
    let brick = null, vivo = true, timer = 0, ouvindo = null;
    const auto = !!op.automatico, dois = !!op.dois;
    let botaoDeles = !dois, semToken = 0;   // com dois, o botão é o nosso: é assim que o formulário deixa pedir mais de um código
    const deuCerto = s => s === 'paga' || s === 'pago' || s === 'ativa';
    op.el.innerHTML = '<div class="lc"><p class="lc-tipo">' + (auto ? '<b>Use um cartão de crédito.</b> Débito e pré-pago não servem para a ' + (dois ? 'mensalidade' : 'cobrança') + ' automática.' : '<b>Só cartão de crédito, à vista.</b> Débito não passa aqui. Para pagar com o saldo da conta, use o Pix.') + '</p><div class="lc-carga" role="status"><span class="lc-roda" aria-hidden="true"></span>Abrindo o formulário do cartão de crédito...</div><div id="' + id + '"></div><button type="button" class="lc-pagar' + (op.escuro ? ' ouro' : '') + '" hidden></button><p class="lc-msg" role="alert"></p>'
      + '<p class="lc-so">Dados protegidos pelo Mercado Pago. O Lumi não guarda o seu cartão.</p></div>';
    const caixa = op.el.querySelector('.lc'), carga = caixa.querySelector('.lc-carga'), msg = caixa.querySelector('.lc-msg'), form = document.getElementById(id), pagarBt = caixa.querySelector('.lc-pagar');
    pagarBt.onclick = () => pagarDois();
    const ocupado = sim => { if (vivo && op.ocupado) op.ocupado(sim); };
    const avisar = t => { msg.textContent = t || ''; if (t) msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

    function tirarForm() { pagarBt.hidden = true; try { if (brick) brick.unmount(); } catch (e) { /* já saiu */ } brick = null; }
    function parar() { clearTimeout(timer); timer = 0; if (ouvindo) { window.removeEventListener('message', ouvindo); ouvindo = null; } }
    function desistir(texto) { if (!vivo) return; ocupado(false); carga.hidden = true; carga.style.display = 'none'; tirarForm(); if (op.semCartao) op.semCartao(texto); else avisar(texto); }

    async function abrir(aviso) {
      parar(); ocupado(false);
      carga.style.display = ''; form.innerHTML = ''; avisar(aviso || '');
      try { await carregarSdk(); }
      catch (e) { return desistir('O formulário do cartão não abriu. Confira a internet ou desligue o bloqueador de anúncios.'); }
      if (!vivo) return;
      const relogio = setTimeout(() => { if (carga.style.display !== 'none') desistir('O formulário do cartão demorou para abrir.'); }, 25000);
      try {
        const mp = new window.MercadoPago(op.chave, { locale: 'pt-BR' });
        const ouro = op.escuro ? '#f1c75e' : '#17151c';
        brick = await mp.bricks().create('cardPayment', id, {
          initialization: { amount: Number(op.valor), payer: { email: op.email || '' } },
          customization: {
            // Sempre à vista, uma cobrança só
            paymentMethods: { minInstallments: 1, maxInstallments: 1, types: { excluded: ['debit_card', 'prepaid_card'] } },
            visual: {
              hideFormTitle: true, hidePaymentButton: !botaoDeles,
              texts: { formSubmit: op.botao || 'Pagar ' + Number(op.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) + ' à vista' },
              style: { theme: op.escuro ? 'dark' : 'default', customVariables: { baseColor: ouro, buttonTextColor: op.escuro ? '#17151c' : '#ffffff', borderRadiusMedium: '12px', borderRadiusLarge: '16px', formPadding: '0px' } }
            }
          },
          callbacks: {
            onReady: () => { clearTimeout(relogio); carga.style.display = 'none'; if (!botaoDeles) { pagarBt.textContent = op.botao; pagarBt.disabled = false; pagarBt.hidden = false; } },
            onSubmit: (f, extra) => pagar(f, extra || {}),
            onError: e => {
              console.error('Cartão:', e);
              if (e && e.type === 'critical') { clearTimeout(relogio); desistir('O formulário do cartão não abriu agora.'); }
            }
          }
        });
        if (!vivo) tirarForm();
      } catch (e) { clearTimeout(relogio); console.error(e); desistir('O formulário do cartão não abriu agora.'); }
    }

    /** Paga hoje e liga a mensalidade: cada um usa um código de cartão, e cada código só vale uma vez. */
    const prazo = (p, ms) => Promise.race([Promise.resolve(p), new Promise((ok, falha) => setTimeout(() => falha(new Error('demorou')), ms))]);
    async function pagarDois() {
      if (!brick || pagarBt.disabled) return;
      avisar(''); pagarBt.disabled = true; pagarBt.textContent = 'Conferindo o cartão...';
      const soltar = () => { if (vivo && brick) { pagarBt.disabled = false; pagarBt.textContent = op.botao; } };
      let f = null, extra = {}, f2 = null;
      try { f = await prazo(brick.getFormData(), 20000); } catch (e) { f = null; }
      if (!vivo) return;
      if (!f || !f.token) {
        if (++semToken >= 3) { botaoDeles = true; tirarForm(); return abrir('Vamos tentar de outro jeito: digite o cartão de novo e toque em pagar.'); }
        soltar(); return avisar('Confira os dados do cartão e preencha todos os campos.');
      }
      try { extra = await prazo(brick.getAdditionalData(), 5000) || {}; } catch (e) { extra = {}; }
      try { f2 = await prazo(brick.getFormData(), 12000); } catch (e) { f2 = null; }   // sem o segundo código, o servidor cobra só os adicionais e a mensalidade é ligada no painel
      if (!vivo) return;
      if (f2 && (!f2.token || f2.token === f.token)) f2 = null;
      try { await pagar(f, extra, f2); } catch (e) { soltar(); }
    }
    function dadosDe(f, extra) {
      const doc = (f.payer && f.payer.identification) || {};
      return { token: f.token, metodo: f.payment_method_id, tipo: f.payment_type_id || extra.paymentTypeId || 'credit_card', emissor: f.issuer_id || '',
        doc_tipo: doc.type || 'CPF', doc: doc.number || '', nome: extra.cardholderName || '', final: String(extra.lastFourDigits || '').replace(/\D/g, '').slice(-4), chave: chaveNova(), dispositivo: window.MP_DEVICE_SESSION_ID || '' };
    }
    async function pagar(f, extra, f2) {
      avisar('');
      let r;
      ocupado(true);
      try { r = await op.enviar(dadosDe(f, extra), f2 ? dadosDe(f2, extra) : null); }
      catch (e) {
        if (!vivo) return;
        if (!e || !e.semRede) { ocupado(false); avisar((e && e.message) || 'Não deu certo agora. Tente de novo.'); throw e; }   // o formulário libera o botão de novo
        r = { situacao: 'duvida' };   // a internet caiu no meio: não cobra de novo, só confere
      }
      if (!vivo) return;
      if (r.situacao === 'recusado') { ocupado(false); responder(r); throw new Error('recusado'); }   // o formulário libera o botão para tentar de novo
      setTimeout(() => { if (vivo) responder(r); }, 0);   // deixa o formulário terminar antes de tirar ele da tela
    }
    function responder(r) {
      if (deuCerto(r.situacao)) { parar(); tirarForm(); vivo = false; return op.aoPagar(r); }
      if (r.situacao === 'recusado') return avisar(r.msg || 'O cartão não foi aprovado.');
      if (r.situacao === 'desafio' && r.url) return desafio(r.url);
      if (auto && !dois) return esperar('Conferindo o cartão', 'A resposta do banco demorou. Estamos vendo se a cobrança automática ficou ligada. Não coloque o cartão de novo ainda.', true);
      esperar(r.situacao === 'duvida' ? 'Conferindo o pagamento' : 'Pagamento em análise',
        r.situacao === 'duvida' ? 'A resposta do banco demorou. Estamos vendo se o pagamento entrou. Não pague de novo ainda.'
          : 'O Mercado Pago está confirmando com o seu banco. Costuma levar poucos minutos e esta tela atualiza sozinha.', r.situacao === 'duvida');
    }

    /** O banco pediu uma confirmação (3D Secure): a tela dele abre aqui dentro. */
    function desafio(url) {
      tirarForm(); carga.style.display = 'none';
      form.innerHTML = '<p class="lc-banco">Seu banco pediu uma confirmação rápida. Siga as instruções abaixo:</p><iframe class="lc-3ds" title="Confirmação do banco"></iframe>';
      form.querySelector('iframe').src = url;
      ouvindo = ev => { if (ev.data && ev.data.status === 'COMPLETE') { parar(); esperar('Confirmando com o banco', 'Só mais um instante.', true); } };
      window.addEventListener('message', ouvindo);
      let voltas = 0;
      const olhar = async () => {   // se o banco não avisar que terminou, a página confere sozinha
        if (!vivo) return;
        voltas++;
        try { const r = await op.conferir(); if (!vivo || !ouvindo) return; if (deuCerto(r.situacao)) return responder(r); if (r.situacao === 'recusado') return abrir(r.msg); } catch (e) { /* tenta na próxima */ }
        if (ouvindo && voltas < 80) timer = setTimeout(olhar, 15000);
      };
      timer = setTimeout(olhar, 20000);
    }

    /** Em análise ou sem resposta: pergunta de tempos em tempos. rapido = se nada entrou em ~40 s, libera o cartão de novo. */
    function esperar(titulo, texto, rapido) {
      tirarForm(); parar(); carga.style.display = 'none'; avisar('');
      form.innerHTML = '<div class="lc-espera" role="status"><span class="lc-roda" aria-hidden="true"></span><b></b><p></p></div>';
      form.querySelector('b').textContent = titulo; form.querySelector('.lc-espera p').textContent = texto;
      let voltas = 0;
      const olhar = async () => {
        if (!vivo) return;
        voltas++;
        try {
          const r = await op.conferir();
          if (!vivo) return;
          if (deuCerto(r.situacao)) return responder(r);
          if (r.situacao === 'recusado') return abrir(r.msg);
          if (rapido && r.situacao !== 'processando' && voltas >= 8) return abrir(auto && !dois ? 'A cobrança automática não foi ligada e nada foi cobrado. Você pode tentar de novo.' : 'O pagamento não entrou e nada foi cobrado até agora. Você pode tentar de novo.');
        } catch (e) { /* tenta na próxima */ }
        timer = setTimeout(olhar, document.hidden ? 20000 : voltas < 12 ? 5000 : voltas < 60 ? 12000 : 40000);
      };
      timer = setTimeout(olhar, 3500);
    }

    abrir();
    return { desmontar() { vivo = false; parar(); tirarForm(); op.el.innerHTML = ''; } };
  }
  return { montar, preparar: () => { carregarSdk().catch(() => {}); } };
})();
