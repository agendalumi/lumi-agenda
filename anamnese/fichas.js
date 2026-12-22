/**
 * LUMI AGENDA – anamnese/fichas.js                          Beta · v2.2
 * As fichas de anamnese prontas (cílios e sobrancelha) e as cores de
 * cada tema. Este arquivo é usado em 3 lugares:
 *  - painel/       (a dona escolhe as perguntas e vê a ficha da cliente)
 *  - anamnese/     (a cliente responde pelo link do lembrete)
 *  - anamnese/imprimir.html (a ficha para baixar em PDF ou imprimir)
 *
 * Para mudar o texto de uma pergunta, troque só o "t" (texto completo)
 * e o "c" (texto curto que aparece no painel). NÃO mude o "k" (é o nome
 * da resposta guardada na planilha).
 *
 * Tipos de pergunta:
 *  sn    = Sim / Não  (qual: abre um campo quando a resposta é Sim)
 *  uma   = escolhe uma opção          multi = escolhe várias opções
 *  texto = escreve
 *  at    = resposta que vira "ponto de atenção" para a profissional
 *  opc   = pergunta opcional (a cliente pode pular)
 */
(function () {
  'use strict';

  const FICHAS = {
    cilios: {
      nome: 'Cílios',
      sub: 'Extensão de cílios',
      secoes: [
        { id: 'saude', titulo: 'Histórico de saúde', icone: 'saude', perguntas: [
          { k: 'alergia', t: 'Possui alguma alergia?', c: 'Alergia', tipo: 'sn', qual: 'Qual alergia?', at: 'Sim' },
          { k: 'alergia_cosm', t: 'Possui alergia a cosméticos, maquiagens, colas ou produtos?', c: 'Alergia a cosméticos ou colas', tipo: 'sn', qual: 'A quais?', at: 'Sim' },
          { k: 'reacao_estetica', t: 'Já teve alguma reação alérgica em procedimentos estéticos?', c: 'Reação em procedimento estético', tipo: 'sn', qual: 'Qual foi?', at: 'Sim' },
          { k: 'doenca_ocular', t: 'Possui alguma doença ocular?', c: 'Doença ocular', tipo: 'sn', qual: 'Qual?', at: 'Sim' },
          { k: 'infeccao', t: 'Já teve conjuntivite, blefarite ou infecção ocular?', c: 'Conjuntivite, blefarite ou infecção', tipo: 'sn', at: 'Sim' },
          { k: 'sensibilidade', t: 'Tem sensibilidade ocular ou olhos irritados com frequência?', c: 'Olhos sensíveis ou irritados', tipo: 'sn', at: 'Sim' },
          { k: 'ressecamento', t: 'Sofre com ressecamento ocular (olho seco)?', c: 'Olho seco', tipo: 'sn', at: 'Sim' },
          { k: 'colirio', t: 'Usa colírio ou algum medicamento de uso contínuo?', c: 'Colírio ou remédio contínuo', tipo: 'sn', qual: 'Qual?', at: 'Sim' },
          { k: 'cirurgia', t: 'Fez alguma cirurgia nos olhos recentemente?', c: 'Cirurgia ocular recente', tipo: 'sn', qual: 'Qual e quando?', at: 'Sim' },
          { k: 'lesao', t: 'Está com irritação, inflamação ou lesão na região dos olhos?', c: 'Irritação ou lesão nos olhos agora', tipo: 'sn', at: 'Sim' },
          { k: 'gestante', t: 'Está grávida ou amamentando?', c: 'Grávida ou amamentando', tipo: 'sn', at: 'Sim' }
        ] },
        { id: 'historico', titulo: 'Histórico com extensão de cílios', icone: 'cilios', perguntas: [
          { k: 'ja_fez', t: 'Já fez extensão de cílios antes?', c: 'Já fez extensão', tipo: 'sn' },
          { k: 'tecnica_ant', t: 'Qual técnica costumava fazer?', c: 'Técnica que fazia', tipo: 'texto', opc: true, dica: 'Ex.: fio a fio, volume brasileiro' },
          { k: 'ultima', t: 'Quando foi sua última aplicação?', c: 'Última aplicação', tipo: 'texto', opc: true, dica: 'Ex.: outubro de 2026' },
          { k: 'reacao', t: 'Já teve alguma reação à extensão?', c: 'Reação à extensão', tipo: 'sn', qual: 'Qual reação?', at: 'Sim' },
          { k: 'ardencia', t: 'Já sentiu ardência, coceira, vermelhidão ou inchaço?', c: 'Ardência, coceira ou inchaço', tipo: 'sn', at: 'Sim' },
          { k: 'queda', t: 'Já teve queda excessiva dos fios naturais?', c: 'Queda dos fios naturais', tipo: 'sn', at: 'Sim' },
          { k: 'retencao', t: 'Costuma ter boa retenção (os fios duram bem)?', c: 'Boa retenção', tipo: 'sn', at: 'Não' },
          { k: 'remocao', t: 'Já precisou remover por algum desconforto?', c: 'Remoção por desconforto', tipo: 'sn', at: 'Sim' }
        ] },
        { id: 'habitos', titulo: 'Hábitos e cuidados diários', icone: 'estrela', perguntas: [
          { k: 'maquiagem', t: 'Usa maquiagem na região dos olhos com frequência?', c: 'Maquiagem nos olhos', tipo: 'sn' },
          { k: 'oleo', t: 'Usa demaquilante ou produtos à base de óleo?', c: 'Produtos com óleo', tipo: 'sn', at: 'Sim' },
          { k: 'esfregar', t: 'Costuma esfregar os olhos?', c: 'Esfrega os olhos', tipo: 'sn', at: 'Sim' },
          { k: 'brucos', t: 'Dorme de bruços ou pressiona os olhos no travesseiro?', c: 'Dorme de bruços', tipo: 'sn', at: 'Sim' },
          { k: 'atividade', t: 'Pratica atividade física com muito suor?', c: 'Atividade física intensa', tipo: 'sn' },
          { k: 'lentes', t: 'Usa lentes de contato?', c: 'Lentes de contato', tipo: 'sn', at: 'Sim' }
        ] },
        { id: 'preferencias', titulo: 'Preferências', icone: 'coracao', perguntas: [
          { k: 'efeito', t: 'Qual efeito de cílios você prefere?', c: 'Efeito', tipo: 'multi', opc: true,
            op: ['Fio a fio clássico', 'Volume Brasileiro', 'Volume Russo', 'Volume Borboleta 6D', 'Volume Fox Eyes', 'Volume Lash 5D', 'Volume 8D', 'Volume Mega Power', 'Volume Sirena', 'Ainda não sei'] },
          { k: 'resultado', t: 'Gosta de um resultado mais:', c: 'Resultado', tipo: 'uma', op: ['Natural', 'Marcante', 'Híbrido'] },
          { k: 'referencia', t: 'Tem alguma referência de resultado?', c: 'Referência', tipo: 'texto', opc: true, dica: 'Ex.: efeito gatinho, foto do Instagram' },
          { k: 'nao_gosta', t: 'Tem algo que você não gosta numa extensão de cílios?', c: 'Não gosta de', tipo: 'texto', opc: true }
        ] },
        { id: 'imagem', titulo: 'Autorização de uso de imagem', icone: 'camera', perguntas: [
          { k: 'autoriza_imagem', t: 'Podemos tirar fotos do seu procedimento para usar nas redes sociais e no portfólio?', c: 'Fotos nas redes', tipo: 'sn' }
        ] },
        { id: 'prof', titulo: 'Avaliação profissional', icone: 'lupa', prof: true, perguntas: [
          { k: 'tecnica', t: 'Técnica realizada', tipo: 'texto' },
          { k: 'marca', t: 'Marca utilizada', tipo: 'texto' },
          { k: 'fio', t: 'Fio utilizado', tipo: 'texto' },
          { k: 'cola', t: 'Cola utilizada', tipo: 'texto' },
          { k: 'mapping', t: 'Mapping', tipo: 'texto' },
          { k: 'espessura', t: 'Espessura', tipo: 'texto' }
        ] }
      ],
      declaracao: 'Declaro que as informações desta ficha são verdadeiras e completas. Estou ciente de que devo avisar a profissional sobre qualquer mudança no meu estado de saúde, alergias ou desconfortos na região dos olhos. ' +
        'Entendo que a extensão de cílios é um procedimento estético que exige cuidados antes, durante e depois da aplicação, e que devo seguir todas as orientações recebidas. Autorizo a realização do procedimento.'
    },

    sobrancelha: {
      nome: 'Sobrancelha',
      sub: 'Design de sobrancelhas',
      secoes: [
        { id: 'saude', titulo: 'Histórico de saúde', icone: 'saude', perguntas: [
          { k: 'alergia', t: 'Possui alguma alergia?', c: 'Alergia', tipo: 'sn', qual: 'Qual alergia?', at: 'Sim' },
          { k: 'alergia_cosm', t: 'Possui alergia a henna, tintura, cosméticos ou produtos?', c: 'Alergia a henna, tintura ou cosméticos', tipo: 'sn', qual: 'A quais?', at: 'Sim' },
          { k: 'reacao_estetica', t: 'Já teve alguma reação alérgica em procedimentos estéticos?', c: 'Reação em procedimento estético', tipo: 'sn', qual: 'Qual foi?', at: 'Sim' },
          { k: 'pele', t: 'Tem alguma doença de pele (dermatite, psoríase, rosácea, seborreia)?', c: 'Doença de pele', tipo: 'sn', qual: 'Qual?', at: 'Sim' },
          { k: 'lesao', t: 'Está com ferida, espinha inflamada, irritação ou lesão nas sobrancelhas?', c: 'Lesão ou irritação na região agora', tipo: 'sn', at: 'Sim' },
          { k: 'acidos_med', t: 'Usa ácido ou remédio para a pele (ácido retinoico, Roacutan)?', c: 'Ácido ou Roacutan', tipo: 'sn', qual: 'Qual?', at: 'Sim' },
          { k: 'procedimento_rec', t: 'Fez peeling, laser ou outro procedimento no rosto nos últimos 30 dias?', c: 'Peeling ou laser recente', tipo: 'sn', qual: 'Qual?', at: 'Sim' },
          { k: 'gestante', t: 'Está grávida ou amamentando?', c: 'Grávida ou amamentando', tipo: 'sn', at: 'Sim' },
          { k: 'diabetes', t: 'Tem diabetes?', c: 'Diabetes', tipo: 'sn', at: 'Sim' },
          { k: 'coagulacao', t: 'Tem problema de coagulação ou usa anticoagulante?', c: 'Coagulação ou anticoagulante', tipo: 'sn', at: 'Sim' },
          { k: 'queloide', t: 'Tem tendência a queloide ou cicatrização difícil?', c: 'Queloide ou cicatrização difícil', tipo: 'sn', at: 'Sim' },
          { k: 'quimio', t: 'Está fazendo quimioterapia ou radioterapia?', c: 'Quimio ou radioterapia', tipo: 'sn', at: 'Sim' },
          { k: 'medicamento', t: 'Usa algum medicamento de uso contínuo?', c: 'Remédio contínuo', tipo: 'sn', qual: 'Qual?', at: 'Sim' }
        ] },
        { id: 'historico', titulo: 'Histórico com sobrancelhas', icone: 'sobrancelha', perguntas: [
          { k: 'design', t: 'Já fez design de sobrancelha?', c: 'Já fez design', tipo: 'sn' },
          { k: 'henna', t: 'Já fez henna ou tintura na sobrancelha?', c: 'Já fez henna ou tintura', tipo: 'sn' },
          { k: 'reacao_henna', t: 'Já teve reação a henna ou tintura?', c: 'Reação a henna ou tintura', tipo: 'sn', qual: 'Qual reação?', at: 'Sim' },
          { k: 'micro', t: 'Já fez micropigmentação ou microblading na sobrancelha?', c: 'Micropigmentação anterior', tipo: 'sn', qual: 'Quando?', at: 'Sim' },
          { k: 'lamination', t: 'Já fez brow lamination?', c: 'Já fez brow lamination', tipo: 'sn' },
          { k: 'tira_casa', t: 'Costuma tirar os pelos em casa?', c: 'Tira os pelos em casa', tipo: 'sn', qual: 'Como? (pinça, cera, lâmina)' },
          { k: 'ultima_retirada', t: 'Quando tirou os pelos pela última vez?', c: 'Última retirada', tipo: 'texto', opc: true, dica: 'Ex.: há 2 semanas' },
          { k: 'falhas', t: 'Tem falhas ou áreas com poucos pelos?', c: 'Falhas nos pelos', tipo: 'sn' }
        ] },
        { id: 'habitos', titulo: 'Hábitos e cuidados diários', icone: 'estrela', perguntas: [
          { k: 'maquiagem', t: 'Usa maquiagem nas sobrancelhas (lápis, sombra, gel)?', c: 'Maquiagem nas sobrancelhas', tipo: 'sn' },
          { k: 'sol', t: 'Pega sol com frequência (praia, piscina, trabalho ao ar livre)?', c: 'Pega muito sol', tipo: 'sn', at: 'Sim' },
          { k: 'skincare', t: 'Usa ácidos ou esfoliantes no rosto em casa?', c: 'Ácidos ou esfoliantes em casa', tipo: 'sn', at: 'Sim' },
          { k: 'oleosa', t: 'Sua pele é oleosa?', c: 'Pele oleosa', tipo: 'sn' },
          { k: 'atividade', t: 'Pratica atividade física com muito suor?', c: 'Atividade física intensa', tipo: 'sn' }
        ] },
        { id: 'preferencias', titulo: 'Preferências', icone: 'coracao', perguntas: [
          { k: 'formato', t: 'Qual formato você prefere?', c: 'Formato', tipo: 'uma', opc: true, op: ['Natural, no meu desenho', 'Mais arqueada', 'Mais reta', 'Quero a sua indicação'] },
          { k: 'espessura', t: 'E a espessura?', c: 'Espessura', tipo: 'uma', opc: true, op: ['Mais fina', 'Média', 'Mais grossa', 'Manter como está'] },
          { k: 'cor', t: 'Se fizer henna ou tintura, prefere a cor:', c: 'Cor', tipo: 'uma', opc: true, op: ['Mais clara que meus fios', 'Igual aos meus fios', 'Mais escura', 'Quero a sua indicação'] },
          { k: 'resultado', t: 'Gosta de um resultado mais:', c: 'Resultado', tipo: 'uma', op: ['Natural', 'Marcante', 'Híbrido'] },
          { k: 'referencia', t: 'Tem alguma referência de resultado?', c: 'Referência', tipo: 'texto', opc: true },
          { k: 'nao_gosta', t: 'Tem algo que você não gosta numa sobrancelha?', c: 'Não gosta de', tipo: 'texto', opc: true }
        ] },
        { id: 'imagem', titulo: 'Autorização de uso de imagem', icone: 'camera', perguntas: [
          { k: 'autoriza_imagem', t: 'Podemos tirar fotos do seu procedimento para usar nas redes sociais e no portfólio?', c: 'Fotos nas redes', tipo: 'sn' }
        ] },
        { id: 'prof', titulo: 'Avaliação profissional', icone: 'lupa', prof: true, perguntas: [
          { k: 'tecnica', t: 'Técnica realizada', tipo: 'texto' },
          { k: 'produto', t: 'Produto e marca', tipo: 'texto' },
          { k: 'cor', t: 'Cor ou tonalidade', tipo: 'texto' },
          { k: 'pausa', t: 'Tempo de pausa', tipo: 'texto' },
          { k: 'mapeamento', t: 'Mapeamento e medidas', tipo: 'texto' },
          { k: 'obs', t: 'Observações', tipo: 'texto' }
        ] }
      ],
      declaracao: 'Declaro que as informações desta ficha são verdadeiras e completas. Estou ciente de que devo avisar a profissional sobre qualquer mudança no meu estado de saúde, alergias, uso de medicamentos ou procedimentos no rosto. ' +
        'Entendo que o design de sobrancelhas (com ou sem henna, tintura ou lamination) é um procedimento estético que exige cuidados antes e depois, e que devo seguir todas as orientações recebidas. Autorizo a realização do procedimento.'
    }
  };

  // Texto do consentimento LGPD (dado de saúde é "dado sensível")
  const LGPD = 'Autorizo {studio} a guardar estas informações de saúde apenas para cuidar do meu atendimento. Só a profissional tem acesso, nada é compartilhado, e posso pedir para apagar quando quiser.';

  /** Perguntas que a cliente responde (sem a parte da profissional). */
  function perguntasDaCliente(tipo) {
    const f = FICHAS[tipo]; if (!f) return [];
    const r = [];
    f.secoes.forEach(s => { if (!s.prof) s.perguntas.forEach(p => r.push(p.k)); });
    return r;
  }

  /** Seções que entram, só com as perguntas escolhidas (lista vazia ou nula = todas). */
  function secoesEscolhidas(tipo, chaves, comProf) {
    const f = FICHAS[tipo]; if (!f) return [];
    const usar = chaves && chaves.length ? chaves : null;
    return f.secoes.filter(s => comProf || !s.prof).map(s => Object.assign({}, s, {
      perguntas: s.prof || !usar ? s.perguntas : s.perguntas.filter(p => usar.indexOf(p.k) >= 0)
    })).filter(s => s.perguntas.length);
  }

  /** Lista os pontos de atenção de uma ficha respondida. */
  function pontosDeAtencao(tipo, resp) {
    const r = [];
    (FICHAS[tipo] ? FICHAS[tipo].secoes : []).forEach(s => s.perguntas.forEach(p => {
      if (p.at && resp && resp[p.k] === p.at) r.push({ k: p.k, texto: p.c || p.t, detalhe: resp[p.k + '_qual'] || '', resposta: resp[p.k] });
    }));
    return r;
  }

  // -----------------------------------------------------------------
  // Cores e letras de cada tema (as mesmas do site da dona)
  // -----------------------------------------------------------------
  const CORES_BASICO = { grafite: '#1d1b22', rosa: '#c2416b', lilas: '#7448c8', vinho: '#8a2040', azul: '#2853c9' };
  const PALETAS = {
    delicado: { rose: '#c46b7d', lavanda: '#8a6cc4', pessego: '#cf774b', salvia: '#6c8c67', 'azul-bebe': '#5b86b8', champanhe: '#a9854f' },
    luxo: { ouro: '#b08a45', 'rose-gold': '#b9826e', esmeralda: '#1f6b52', vinho: '#7d2c3f', prata: '#5f6b7d' },
    moderno: { turquesa: '#00a0a8', pink: '#ff2e7e', cobalto: '#2b3dff', laranja: '#ff5a1f', roxo: '#6c2bff' },
    requinte: { dourado: ['#f7ebe1', '#a8733d'], 'rose-gold': ['#f8e9e6', '#b27464'], champanhe: ['#f6f0e4', '#a3843f'], perola: ['#f7f5f2', '#98805a'], cacau: ['#f3e6dc', '#925d39'] },
    aurora: { rosa: '#d6246e', lilas: '#8b3fd6', coral: '#e0533f', salvia: '#2f8a68', azul: '#2f5fe0' },
    editorial: { carmim: ['#f5f1ea', '#b3261e'], rosa: ['#f7f0ef', '#b4466a'], terracota: ['#f6f0e8', '#b5532c'], oliva: ['#f3f2ea', '#5b6b2e'], marinho: ['#f2f2ee', '#1f3b73'] }
  };
  const LETRAS = {
    requinte: { titulo: "'Cormorant Garamond', serif", script: 'Allura, cursive', texto: 'Montserrat, sans-serif', url: 'family=Cormorant+Garamond:wght@500;600&family=Allura&family=Montserrat:wght@400;500;600' },
    luxo: { titulo: "'Bodoni Moda', serif", script: "'Pinyon Script', cursive", texto: 'Jost, sans-serif', url: 'family=Bodoni+Moda:opsz,wght@6..96,600&family=Pinyon+Script&family=Jost:wght@400;500;600' },
    delicado: { titulo: "'DM Serif Display', serif", script: "'DM Serif Display', serif", texto: "'Nunito Sans', sans-serif", url: 'family=DM+Serif+Display:ital@0;1&family=Nunito+Sans:wght@400;600;700' },
    moderno: { titulo: 'Unbounded, sans-serif', script: "'Caveat Brush', cursive", texto: 'Inter, sans-serif', url: 'family=Unbounded:wght@700&family=Caveat+Brush&family=Inter:wght@400;500;600' },
    aurora: { titulo: 'Fraunces, serif', script: 'Fraunces, serif', texto: 'Inter, sans-serif', url: 'family=Fraunces:wght@500;600&family=Inter:wght@400;500;600' },
    editorial: { titulo: "'Instrument Serif', serif", script: "'Instrument Serif', serif", texto: 'Manrope, sans-serif', url: 'family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600' },
    padrao: { titulo: 'Outfit, sans-serif', script: 'Outfit, sans-serif', texto: 'Inter, sans-serif', url: 'family=Outfit:wght@500;600;700&family=Inter:wght@400;500;600' }
  };
  /** Mistura a cor com branco (p = quanto da cor fica, de 0 a 1). */
  function clarear(hex, p) {
    const n = parseInt(String(hex).slice(1), 16);
    const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(255 - (255 - v) * p));
    return '#' + c.map(v => ('0' + v.toString(16)).slice(-2)).join('');
  }
  /** Tema da ficha: plano Básico usa a cor da página; Completo usa o modelo e a cor do site. */
  function tema(plano, modelo, cor) {
    let acc = CORES_BASICO[cor] || CORES_BASICO.grafite, fundo = '', m = 'padrao';
    if (plano !== 'basico' && plano !== 'free' && PALETAS[modelo]) {
      m = modelo;
      const p = PALETAS[modelo][cor] || PALETAS[modelo][Object.keys(PALETAS[modelo])[0]];
      if (Array.isArray(p)) { fundo = p[0]; acc = p[1]; } else acc = p;
    }
    return { modelo: m, acc: acc, fundo: fundo || clarear(acc, 0.06), suave: clarear(acc, 0.16), linha: clarear(acc, 0.45), letras: LETRAS[m] };
  }

  window.LUMI_FICHAS = { FICHAS: FICHAS, LGPD: LGPD, perguntasDaCliente: perguntasDaCliente, secoesEscolhidas: secoesEscolhidas, pontosDeAtencao: pontosDeAtencao, tema: tema, clarear: clarear };
})();
