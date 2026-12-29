/**
 * LUMI AGENDA – calculadora.js
 * Calculadora de preço dos serviços, dentro do painel da dona do studio.
 *
 * Este arquivo é SEPARADO do painel.js: ele se encaixa sozinho no painel.
 *  - Ajustes > logo abaixo de "Serviços e preços": "Calculadora de preço"
 *  - Finanças > no fim da página: "Calculadora de preço"
 *
 * Como o preço justo é calculado:
 *   seu tempo  = valor da sua hora x tempo do atendimento
 *   custos do mês por atendimento = (aluguel + contas + ...) / atendimentos no mês
 *   material   = soma de (preço da embalagem / quantos atendimentos ela rende)
 *   custo      = seu tempo + custos do mês por atendimento + material
 *   preço justo = custo / (1 - (taxa da maquininha + margem de lucro) / 100)
 *
 * Os números ficam guardados no aparelho NA HORA e, ao tocar em "Salvar",
 * vão para a planilha (aba "Calculadora", pelo arquivo Calculadora.gs).
 *
 * No index.html do painel, esta linha vem logo DEPOIS da do painel.js:
 *   <script src="calculadora.js?v=63"></script>
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Pequenas ajudas
  // ---------------------------------------------------------------
  const API = typeof LUMI_API !== 'undefined' ? LUMI_API : '';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Entende números do sistema (1200.5) e o que a pessoa digita (1.200,50 · 1200,50 · 1.200 · R$ 120)
  const num = v => {
    let t = String(v == null ? '' : v).replace(/R\$|\s/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return isFinite(n) ? n : 0;
  };
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const brl0 = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const txt = v => (v === '' || v == null) ? '' : String(Math.round(num(v) * 100) / 100).replace('.', ',');
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';

  function lerToken() {
    let t = '';
    try { t = localStorage.getItem('lumi_token') || ''; } catch (e) { /* sem localStorage */ }
    if (!t) { const m = document.cookie.match(/(?:^|; )lumi_token=([^;]*)/); t = m ? decodeURIComponent(m[1]) : ''; }
    return t;
  }

  async function api(acao, dados) {
    let r;
    try {
      r = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ acao: acao, token: lerToken() }, dados || {}))
      });
    } catch (e) { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('O sistema não respondeu direito. Tente de novo.'); }
    if (!j.ok) { const er = new Error(j.erro || 'Algo deu errado. Tente de novo.'); er.tipo = j.tipo || ''; throw er; }
    return j;
  }

  function toast(msg, ms) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }
  function carregando(on, texto) {
    const c = $('carregando');
    if (!c) return;
    c.hidden = !on;
    if ($('carregandoTxt')) $('carregandoTxt').textContent = texto || 'Carregando...';
  }

  // ---------------------------------------------------------------
  // 2. Modelos de serviço por área (o material é só um EXEMPLO)
  //    Cada material: [nome, preço da embalagem, rende quantos atendimentos]
  //    Os nomes dos serviços são os mesmos do painel (../modelos/nichos.js), para casar com os da dona.
  //    A tela só mostra as áreas do tipo do studio: cílios, depilação ou estética.
  // ---------------------------------------------------------------
  const DESC = ['Descartáveis (luva, máscara, algodão)', 40, 25];
  const AREAS = [
    ['Cílios', 'cilios', [
      ['Extensão de cílios fio a fio', 120, [['Fios (bandeja)', 45, 5], ['Cola', 70, 25], ['Primer e removedor', 45, 40], ['Patch, fita e microbrush', 50, 25], DESC]],
      ['Volume brasileiro', 135, [['Fios em Y (bandeja)', 50, 4], ['Cola', 70, 25], ['Primer e removedor', 45, 40], ['Patch, fita e microbrush', 50, 25], DESC]],
      ['Volume russo', 150, [['Fios (bandeja)', 45, 3], ['Cola', 70, 22], ['Primer e removedor', 45, 40], ['Patch, fita e microbrush', 50, 25], DESC]],
      ['Manutenção de cílios', 90, [['Fios (bandeja)', 45, 12], ['Cola', 70, 35], ['Primer e removedor', 45, 50], ['Patch, fita e microbrush', 50, 25], DESC]],
      ['Lash lifting', 60, [['Kit de lifting', 140, 25], ['Tintura de cílios', 45, 30], ['Patch e microbrush', 40, 25], DESC]],
      ['Tintura de cílios', 20, [['Tintura de cílios', 45, 30], ['Patch e microbrush', 40, 25]]],
      ['Remoção de extensão', 30, [['Removedor em creme', 45, 30], ['Patch e microbrush', 40, 25]]]
    ]],
    ['Sobrancelhas', 'sobrancelha', [
      ['Design de sobrancelha', 40, [['Pinça, linha e lâmina (desgaste)', 60, 60], ['Antisséptico e demaquilante', 35, 60], DESC]],
      ['Design com henna', 50, [['Henna', 45, 40], ['Pinça, linha e lâmina (desgaste)', 60, 60], ['Antisséptico e demaquilante', 35, 60], DESC]],
      ['Design com tintura', 50, [['Tintura e oxidante', 50, 35], ['Pinça, linha e lâmina (desgaste)', 60, 60], ['Antisséptico e demaquilante', 35, 60], DESC]],
      ['Brow lamination', 60, [['Kit de brow lamination', 160, 25], ['Henna ou tintura', 45, 40], ['Pinça e lâmina (desgaste)', 60, 60], DESC]],
      ['Epilação de buço com linha', 15, [['Linha', 25, 80], ['Antisséptico', 25, 80]]]
    ]],
    ['Micropigmentação', 'micro', [
      ['Micropigmentação de sobrancelha', 120, [['Cartuchos ou agulhas', 30, 1], ['Pigmento', 160, 15], ['Anestésico', 90, 15], ['Filme, batoque e barreira', 40, 10], DESC]],
      ['Nanoblading', 120, [['Cartuchos nano', 35, 1], ['Pigmento', 160, 15], ['Anestésico', 90, 15], ['Filme, batoque e barreira', 40, 10], DESC]],
      ['Micropigmentação labial', 150, [['Cartuchos', 30, 1], ['Pigmento labial', 170, 12], ['Anestésico', 90, 12], ['Filme, batoque e barreira', 40, 10], DESC]],
      ['Delineado (micropigmentação)', 120, [['Cartuchos', 30, 1], ['Pigmento', 160, 18], ['Anestésico', 90, 15], ['Filme, batoque e barreira', 40, 10], DESC]],
      ['Retoque de micropigmentação', 90, [['Cartuchos', 30, 1], ['Pigmento', 160, 25], ['Anestésico', 90, 20], DESC]]
    ]],
    ['Unhas', 'unhas', [
      ['Manicure', 40, [['Esmaltes', 10, 15], ['Removedor e algodão', 20, 40], ['Lixa, palito e espátula', 2, 1], ['Creme e óleo de cutícula', 30, 40]]],
      ['Pedicure', 50, [['Esmaltes', 10, 15], ['Removedor e algodão', 20, 40], ['Lixa, palito e espátula', 3, 1], ['Creme para os pés', 35, 30]]],
      ['Mão e pé', 90, [['Esmaltes', 10, 8], ['Removedor e algodão', 20, 20], ['Lixas, palito e espátula', 5, 1], ['Cremes e óleo', 35, 20]]],
      ['Esmaltação em gel', 60, [['Esmalte em gel', 35, 30], ['Base e top coat', 70, 40], ['Lixa e buffer', 3, 1], ['Prep, primer e cleaner', 40, 50]]],
      ['Alongamento em gel', 120, [['Gel construtor', 90, 10], ['Moldes ou tips', 35, 15], ['Esmalte em gel', 35, 30], ['Base e top coat', 70, 40], ['Lixas', 6, 1], ['Prep, primer e cleaner', 40, 40]]],
      ['Alongamento em fibra de vidro', 120, [['Fibra de vidro', 45, 12], ['Gel construtor', 90, 14], ['Esmalte em gel', 35, 30], ['Base e top coat', 70, 40], ['Lixas', 6, 1], ['Prep, primer e cleaner', 40, 40]]],
      ['Manutenção de alongamento', 90, [['Gel construtor', 90, 20], ['Esmalte em gel', 35, 30], ['Base e top coat', 70, 40], ['Lixas', 5, 1], ['Prep, primer e cleaner', 40, 50]]],
      ['Spa dos pés', 60, [['Esfoliante e máscara', 70, 15], ['Creme hidratante', 40, 25], ['Lixa para os pés', 4, 1], ['Toalha e saco descartável', 30, 20]]],
      ['Nail art', 30, [['Adesivos, pedrarias e pigmentos', 40, 20], ['Top coat', 35, 40]]]
    ]],
    ['Cabelo', 'cabelo', [
      ['Corte feminino', 60, [['Shampoo e condicionador', 60, 40], ['Finalizador', 50, 30], ['Capa e toalha (lavagem)', 30, 30]]],
      ['Escova', 45, [['Shampoo e condicionador', 60, 40], ['Protetor térmico', 50, 40], ['Toalha (lavagem)', 30, 30]]],
      ['Hidratação', 60, [['Máscara de hidratação', 90, 15], ['Shampoo e condicionador', 60, 40], ['Finalizador', 50, 30]]],
      ['Coloração', 120, [['Tinta (2 tubos)', 70, 1], ['Oxidante', 30, 6], ['Shampoo pós-química', 50, 25], ['Luvas e papel', 20, 10]]],
      ['Mechas / luzes', 180, [['Pó descolorante', 95, 5], ['Oxidante', 30, 4], ['Tonalizante', 55, 4], ['Papel alumínio', 30, 8], ['Tratamento pós-química', 80, 12]]],
      ['Progressiva', 180, [['Progressiva (1 litro)', 260, 8], ['Shampoo antirresíduo', 60, 20], ['Máscara pós-química', 80, 15]]],
      ['Penteado', 60, [['Grampos e elásticos', 30, 15], ['Spray e finalizador', 60, 20], ['Protetor térmico', 50, 40]]]
    ]],
    ['Maquiagem', 'make', [
      ['Maquiagem social', 60, [['Produtos de pele (base, corretivo, pó)', 600, 120], ['Olhos e boca', 400, 120], ['Cílios postiços', 15, 1], ['Esponjas e descartáveis', 40, 25]]],
      ['Maquiagem de noiva', 120, [['Produtos de pele (base, corretivo, pó)', 600, 80], ['Olhos e boca', 400, 80], ['Cílios postiços premium', 30, 1], ['Fixador', 90, 40], ['Esponjas e descartáveis', 40, 25]]],
      ['Aula de automaquiagem', 120, [['Produtos usados na aula', 600, 60], ['Apostila impressa', 10, 1], ['Esponjas e descartáveis', 40, 25]]]
    ]],
    ['Depilação facial', 'depil', [
      ['Buço', 15, [['Cera', 45, 40], ['Espátulas', 20, 80], ['Pré e pós-depilatório', 40, 80]]],
      ['Queixo', 15, [['Cera', 45, 40], ['Espátulas', 20, 80], ['Pré e pós-depilatório', 40, 80]]],
      ['Rosto completo', 30, [['Cera', 45, 20], ['Espátulas e lenço', 30, 60], ['Pré e pós-depilatório', 40, 60], DESC]],
      ['Nariz', 10, [['Cera', 45, 50], ['Espátulas', 20, 80], ['Pré e pós-depilatório', 40, 80]]],
      ['Orelhas', 15, [['Cera', 45, 50], ['Espátulas', 20, 80], ['Pré e pós-depilatório', 40, 80]]],
      ['Contorno da barba', 20, [['Cera', 45, 30], ['Espátulas', 20, 60], ['Pré e pós-depilatório', 40, 80]]]
    ]],
    ['Depilação corporal', 'depil', [
      ['Axilas', 15, [['Cera', 45, 30], ['Espátulas', 20, 60], ['Pré e pós-depilatório', 40, 80]]],
      ['Braços', 30, [['Cera', 45, 12], ['Espátulas e lenço', 30, 36], ['Pré e pós-depilatório', 40, 36], DESC]],
      ['Meia perna', 30, [['Cera', 45, 10], ['Espátulas e lenço', 30, 30], ['Pré e pós-depilatório', 40, 30], DESC]],
      ['Perna inteira', 45, [['Cera', 45, 6], ['Espátulas e lenço', 30, 18], ['Pré e pós-depilatório', 40, 18], DESC]],
      ['Coxas', 30, [['Cera', 45, 10], ['Espátulas e lenço', 30, 30], ['Pré e pós-depilatório', 40, 30], DESC]],
      ['Barriga', 20, [['Cera', 45, 18], ['Espátulas e lenço', 30, 54], ['Pré e pós-depilatório', 40, 54], DESC]],
      ['Lombar', 15, [['Cera', 45, 22], ['Espátulas e lenço', 30, 60], ['Pré e pós-depilatório', 40, 66], DESC]],
      ['Peito e abdômen', 45, [['Cera', 45, 6], ['Espátulas e lenço', 30, 18], ['Pré e pós-depilatório', 40, 18], DESC]],
      ['Costas', 40, [['Cera', 45, 6], ['Espátulas e lenço', 30, 18], ['Pré e pós-depilatório', 40, 18], DESC]],
      ['Ombros', 20, [['Cera', 45, 16], ['Espátulas e lenço', 30, 48], ['Pré e pós-depilatório', 40, 48], DESC]],
      ['Glúteos', 20, [['Cera', 45, 16], ['Espátulas e lenço', 30, 48], ['Pré e pós-depilatório', 40, 48], DESC]],
      ['Pés e dedos', 10, [['Cera', 45, 50], ['Espátulas', 20, 80], ['Pré e pós-depilatório', 40, 80]]]
    ]],
    ['Depilação íntima', 'depil', [
      ['Virilha simples', 20, [['Cera', 45, 18], ['Espátulas e lenço', 30, 54], ['Pré e pós-depilatório', 40, 54], DESC]],
      ['Virilha cavada', 30, [['Cera', 45, 12], ['Espátulas e lenço', 30, 36], ['Pré e pós-depilatório', 40, 36], DESC]],
      ['Virilha completa', 40, [['Cera', 45, 9], ['Espátulas e lenço', 30, 27], ['Pré e pós-depilatório', 40, 27], DESC]],
      ['Perianal', 15, [['Cera', 45, 24], ['Espátulas e lenço', 30, 60], ['Pré e pós-depilatório', 40, 72], DESC]]
    ]],
    ['Depilação a laser', 'depil', [
      ['Laser buço', 15, [['Gel condutor', 60, 80], ['Calmante pós-laser', 80, 80], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser axilas', 20, [['Gel condutor', 60, 60], ['Calmante pós-laser', 80, 60], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser virilha', 30, [['Gel condutor', 60, 40], ['Calmante pós-laser', 80, 40], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser meia perna', 40, [['Gel condutor', 60, 20], ['Calmante pós-laser', 80, 20], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser perna inteira', 60, [['Gel condutor', 60, 12], ['Calmante pós-laser', 80, 12], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser barba', 30, [['Gel condutor', 60, 40], ['Calmante pós-laser', 80, 40], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser costas', 40, [['Gel condutor', 60, 14], ['Calmante pós-laser', 80, 14], ['Lâmina para preparar', 3, 1], DESC]],
      ['Laser peito e abdômen', 45, [['Gel condutor', 60, 14], ['Calmante pós-laser', 80, 14], ['Lâmina para preparar', 3, 1], DESC]]
    ]],
    ['Estética facial', 'facial', [
      ['Limpeza de pele', 90, [['Produtos da limpeza (sabonete, esfoliante, máscara)', 280, 20], ['Agulhas e lancetas', 20, 10], ['Gaze, algodão e lenço', 40, 20], DESC]],
      ['Peeling', 60, [['Ácido do peeling', 220, 20], ['Neutralizante e calmante', 90, 25], ['Gaze e pincel', 30, 20], DESC]],
      ['Microagulhamento', 90, [['Cartucho ou dermaroller', 30, 1], ['Ativos (sérum)', 160, 10], ['Anestésico', 90, 15], ['Gaze e filme', 30, 15], DESC]],
      ['Revitalização facial', 60, [['Ativos e máscara', 200, 15], ['Gaze e algodão', 30, 25], DESC]],
      ['Dermaplaning', 45, [['Lâminas', 60, 10], ['Calmante e protetor', 90, 30], DESC]],
      ['Hidratação facial', 60, [['Máscara e sérum', 160, 15], ['Sabonete e tônico', 80, 40], ['Gaze e algodão', 30, 25], DESC]],
      ['Radiofrequência facial', 50, [['Gel condutor', 45, 40], ['Sérum e protetor', 90, 30], ['Gaze e algodão', 30, 25], DESC]]
    ]],
    ['Estética corporal', 'corporal', [
      ['Drenagem linfática', 60, [['Creme ou óleo', 60, 20], ['Lençol descartável', 40, 50]]],
      ['Massagem modeladora', 60, [['Creme redutor', 75, 15], ['Lençol descartável', 40, 50]]],
      ['Radiofrequência corporal', 50, [['Gel condutor', 45, 20], ['Lençol descartável', 40, 50]]],
      ['Esfoliação corporal', 50, [['Esfoliante', 70, 12], ['Hidratante', 50, 20], ['Lençol descartável', 40, 50]]],
      ['Pós-operatório', 60, [['Creme ou óleo', 60, 20], ['Gel condutor', 45, 20], ['Lençol descartável', 40, 50], DESC]]
    ]],
    ['Massagens', 'massagem', [
      ['Massagem relaxante', 60, [['Óleo de massagem', 55, 20], ['Lençol descartável', 40, 50], ['Essências', 40, 40]]],
      ['Pedras quentes', 75, [['Óleo de massagem', 55, 20], ['Pedras (desgaste)', 180, 200], ['Lençol descartável', 40, 50]]],
      ['Reflexologia', 45, [['Creme para os pés', 40, 30], ['Lençol descartável', 40, 50]]],
      ['Ventosaterapia', 40, [['Ventosas (desgaste)', 160, 200], ['Óleo de massagem', 55, 30], ['Lençol descartável', 40, 50]]]
    ]],
    ['Barbearia', 'barba', [
      ['Corte masculino', 40, [['Lâminas', 20, 20], ['Pomada e finalizador', 50, 40], ['Shampoo', 40, 40]]],
      ['Barba', 30, [['Lâminas', 20, 20], ['Espuma e óleo de barba', 50, 30], ['Toalha quente (lavagem)', 30, 30]]],
      ['Corte e barba', 60, [['Lâminas', 20, 10], ['Pomada, óleo e espuma', 80, 30], ['Shampoo', 40, 40]]],
      ['Pigmentação de barba', 30, [['Pigmento', 45, 15], ['Pincel e descartáveis', 20, 20]]],
      ['Sobrancelha masculina', 15, [['Lâmina e pinça (desgaste)', 30, 60]]]
    ]]
  ];

  function modeloPorNome(nome) {
    const n = norm(nome);
    for (const a of AREAS) for (const s of a[2]) if (norm(s[0]) === n) return { area: a[0], nome: s[0], min: s[1], mat: s[2] };
    return null;
  }
  /** Tipo do studio (cilios, depilacao ou estetica) e as áreas que aparecem para ele. */
  const nicho = () => { const N = window.LumiNichos, e = (ME && ME.estabelecimento) || {}; return !N ? '' : N.valido(e.nicho) ? e.nicho : N.inferir((ME && ME.servicos) || []) || 'cilios'; };
  const areasDoNicho = () => { const k = nicho(), l = k ? window.LumiNichos.de(k).areas : null; return l ? l.map(n => AREAS.find(a => a[0] === n)).filter(Boolean) : AREAS; };
  /** Na depilação pode haver dois serviços com o mesmo nome: um feminino e um masculino. */
  const comPublico = s => nicho() === 'depilacao' && /^(feminino|masculino)$/.test(s.publico) && meusServicos().filter(x => norm(x.nome) === norm(s.nome)).length > 1 ? s.nome + ' (' + s.publico.slice(0, 4) + '.)' : s.nome;
  /** Público de um serviço novo da depilação: o do catálogo, dentro de quem o studio atende. */
  function publicoNovo(nome, lista) {
    if (nicho() !== 'depilacao') return 'ambos';
    const tem = p => lista.some(s => s.publico === p || !s.publico || s.publico === 'ambos'), f = tem('feminino'), m = tem('masculino');
    if (f !== m) return f ? 'feminino' : 'masculino';
    let para = ''; window.LumiNichos.de('depilacao').ramos.forEach(c => c[2].forEach(s => { if (norm(s[0]) === norm(nome)) para = s[2]; }));
    return para === 'f' ? 'feminino' : para === 'm' ? 'masculino' : 'ambos';
  }
  const copiaMat = m => (m || []).map(x => [x[0], x[1], x[2]]);

  // ---------------------------------------------------------------
  // 3. Os números da dona (guardados no aparelho e na planilha)
  // ---------------------------------------------------------------
  const CHAVE_LOCAL = 'lumi_calculadora';
  const PADRAO = () => ({
    v: 1, em: 0,
    ganho: 3000,       // quanto quer ganhar por mês (só para achar a hora)
    horas: 0,          // horas que atende de verdade no mês (0 = calcular pelos horários)
    hora: 40,          // valor da hora (0 = ganho / horas)
    fixos: { aluguel: 0, contas: 0, sistema: 59.9, impostos: 0, outros: 0 },
    atend: 0,          // atendimentos no mês (0 = estimar)
    taxa: 3, margem: 20,
    calcs: {}          // um cálculo por serviço
  });
  let D = PADRAO();
  let ME = null;       // serviços, horários e plano (vêm do painel)
  let S = null;        // serviço aberto agora
  let AREA = '';       // área escolhida ('' = meus serviços)
  let confirmar = '';  // botão esperando o segundo toque
  let mostrarHora = false;

  function lerLocal() {
    try {
      const x = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null');
      const tk = lerToken().slice(-16);
      if (x && x.tk === tk && x.d) return x.d;
    } catch (e) { /* tudo bem */ }
    return null;
  }
  function guardarLocal() {
    try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify({ tk: lerToken().slice(-16), d: D })); } catch (e) { /* aparelho sem espaço */ }
  }
  function juntarPadrao(x) {
    const p = PADRAO();
    const d = Object.assign(p, x || {});
    d.fixos = Object.assign(PADRAO().fixos, (x && x.fixos) || {});
    d.calcs = (x && x.calcs && typeof x.calcs === 'object') ? x.calcs : {};
    return d;
  }

  /** Serviços, horários e plano: usa a cópia que o painel guardou no aparelho. */
  function dadosDoPainel() {
    try {
      const x = JSON.parse(localStorage.getItem('lumi_painel_dados') || 'null');
      if (x && x.me) return x.me;
    } catch (e) { /* tudo bem */ }
    return null;
  }

  // ---------------------------------------------------------------
  // 4. As contas
  // ---------------------------------------------------------------
  /** Horas que o studio fica aberto por mês, pelos dias e horários da agenda. */
  function horasAbertasMes() {
    const hs = (ME && ME.horarios) || [];
    const m = h => { const p = String(h || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
    let semana = 0;
    hs.forEach(h => {
      const ativo = h.ativo === true || ['sim', 'true', '1'].indexOf(String(h.ativo).toLowerCase()) >= 0;
      if (!ativo || !h.inicio || !h.fim) return;
      let t = m(h.fim) - m(h.inicio);
      if (h.almoco_inicio && h.almoco_fim) t -= Math.max(0, m(h.almoco_fim) - m(h.almoco_inicio));
      semana += Math.max(0, t);
    });
    return Math.round(semana / 60 * 4.33);
  }
  // A agenda nunca fica 100% cheia: contamos 70% das horas abertas
  const OCUPACAO = 0.7;
  function horasMes() {
    if (num(D.horas) > 0) return num(D.horas);
    const ab = horasAbertasMes();
    return ab ? Math.max(1, Math.round(ab * OCUPACAO)) : 120;
  }
  function valorHora() {
    if (num(D.hora) > 0) return num(D.hora);
    return Math.round(num(D.ganho) / horasMes() * 100) / 100;
  }
  function duracaoMedia() {
    const sv = ((ME && ME.servicos) || []).filter(s => String(s.ativo) !== 'nao');
    if (!sv.length) return 60;
    return sv.reduce((t, s) => t + (num(s.duracao_min) || 60), 0) / sv.length;
  }
  function atendMes() {
    if (num(D.atend) > 0) return num(D.atend);
    return Math.max(1, Math.round(horasMes() * 60 / duracaoMedia()));
  }
  const totalFixos = () => Object.keys(D.fixos).reduce((t, k) => t + num(D.fixos[k]), 0);
  const custoMat = m => num(m[2]) > 0 ? num(m[1]) / num(m[2]) : num(m[1]);

  /** Preço bonito: arredonda para cima (de 5 em 5 reais a partir de R$ 30). */
  function bonito(v) {
    if (v <= 0) return 0;
    if (v < 30) return Math.ceil(v);
    return Math.ceil(v / 5) * 5;
  }

  function calcular(s) {
    const tempo = valorHora() * num(s.min) / 60;
    const fixo = totalFixos() / atendMes();
    const mat = (s.mat || []).reduce((t, m) => t + custoMat(m), 0);
    const custo = tempo + fixo + mat;
    const taxa = Math.min(30, Math.max(0, num(D.taxa)));
    const margem = Math.min(60, Math.max(0, num(D.margem)));
    const div = Math.max(0.2, 1 - (taxa + margem) / 100);
    const justo = custo / div;
    const preco = bonito(justo);
    const cobra = num(s.cobra);
    // Com o preço de hoje: o que sobra depois de pagar sua hora, os custos e a maquininha
    const sobraHoje = cobra > 0 ? cobra * (1 - taxa / 100) - custo : null;
    return { tempo, fixo, mat, custo, taxa, margem, justo, preco, cobra, sobraHoje,
      taxaV: justo * taxa / 100, lucro: justo * margem / 100 };
  }

  // ---------------------------------------------------------------
  // 5. Escolher o serviço
  // ---------------------------------------------------------------
  const meusServicos = () => ((ME && ME.servicos) || []).filter(s => String(s.ativo) !== 'nao');
  const chaveDe = (sv, nome) => sv && sv.id_servico ? sv.id_servico : 'm:' + norm(nome);

  function abrirServico(chave) {
    confirmar = '';
    const meu = meusServicos().find(s => s.id_servico === chave);
    const salvo = D.calcs[chave];
    if (meu) {
      const mod = modeloPorNome(meu.nome);
      S = {
        chave: chave, id: meu.id_servico, nome: comPublico(meu), area: meu.categoria || (mod && mod.area) || '',
        min: num(meu.duracao_min) || (mod && mod.min) || 60,
        cobra: num(meu.preco),
        mat: salvo && salvo.mat ? copiaMat(salvo.mat) : copiaMat(mod && mod.mat)
      };
      if (salvo && salvo.min) S.min = num(salvo.min);
    } else {
      let mod = salvo ? modeloPorNome(salvo.nome) : null;
      if (!mod) for (const a of AREAS) for (const s of a[2]) if (!mod && 'm:' + norm(s[0]) === chave) mod = modeloPorNome(s[0]);
      const nome = salvo ? salvo.nome : (mod ? mod.nome : '');
      S = {
        chave: chave, id: '', nome: (mod && mod.nome) || nome, area: (mod && mod.area) || (salvo && salvo.area) || '',
        min: salvo ? num(salvo.min) : (mod ? mod.min : 60),
        cobra: salvo ? num(salvo.cobra) : 0,
        mat: salvo && salvo.mat ? copiaMat(salvo.mat) : copiaMat(mod && mod.mat)
      };
    }
  }

  /** Guarda o cálculo do serviço aberto (no aparelho). */
  function guardarCalc() {
    if (!S) return;
    D.calcs[S.chave] = { nome: S.nome, area: S.area, min: num(S.min), cobra: num(S.cobra), mat: copiaMat(S.mat), id: S.id || '' };
    D.em = Date.now();
    guardarLocal();
  }

  // ---------------------------------------------------------------
  // 6. Visual (só desta calculadora)
  // ---------------------------------------------------------------
  const CSS = `
.calc{--cA:#f6f2ea;--cB:#e6c15f;--cC:#9b96a5;--cD:#5f5b69;--cE:#43d394}
.sheet .in:has(.calc){max-width:640px}
.calc .areas{flex-wrap:nowrap;overflow-x:auto;margin:0 -22px;padding:2px 22px 6px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 28px),transparent)}
.calc .areas::-webkit-scrollbar{display:none}
.calc .areas .opt{flex:none;white-space:nowrap}
.calc .c-sub{font:600 12.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.07em;color:var(--mute);margin:22px 0 10px;display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.calc .c-sub small{text-transform:none;letter-spacing:0;font-weight:500;font-size:13px}
.calc .chips{margin-bottom:4px}
.calc .chips .opt{font-size:14.5px;min-height:42px}
.calc .chips .opt .pt{display:inline-block;width:8px;height:8px;border-radius:50%;margin-left:7px;vertical-align:middle;background:var(--line)}
.calc .chips .opt .pt.ok{background:var(--green)}.calc .chips .opt .pt.baixo{background:var(--red)}
.calc .chips .opt.on .pt{box-shadow:0 0 0 2px var(--onbrand)}
.calc .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.calc .cp{display:grid;gap:6px;font-size:14px;font-weight:500}
.calc .cp small{color:var(--mute);font-weight:400;font-size:12.5px;line-height:1.35}
.calc .cin{position:relative;display:flex;align-items:center}
.calc .cin .inp{height:48px}
.calc .cin.rs .inp{padding-left:42px}.calc .cin.pc .inp,.calc .cin.mn .inp,.calc .cin.h .inp{padding-right:46px}
.calc .cin i{position:absolute;font-style:normal;color:var(--mute);font-size:14.5px;pointer-events:none}
.calc .cin.rs i{left:14px}.calc .cin.pc i,.calc .cin.mn i,.calc .cin.h i{right:14px}
.calc .c-lnk{background:none;border:0;padding:0;color:var(--ink);font-weight:600;font-size:13.5px;text-decoration:underline;text-underline-offset:3px;min-height:32px;text-align:left}
.calc .c-box{background:var(--soft);border:1px solid var(--line);border-radius:16px;padding:14px;margin-top:10px}
.calc .c-box p{margin:0 0 10px;font-size:13.5px;color:var(--mute)}
.calc .mats{display:grid;gap:8px}
.calc .mat{display:grid;grid-template-columns:1fr 1fr 38px;gap:8px;align-items:center;background:var(--soft);border:1px solid var(--line);border-radius:16px;padding:10px}
.calc .mat>.inp{grid-column:1/3;height:44px;font-weight:600;background:var(--card)}
.calc .mat .cin .inp{height:44px;font-size:15px;background:var(--card)}
.calc .mat .cin.rd .inp{padding-right:78px}.calc .mat .cin.rd i{right:12px;font-size:13px}
.calc .mat .x{width:38px;height:38px;border-radius:11px;border:0;background:var(--off);color:var(--mute);font-size:19px;line-height:1}
.calc .mat-c{grid-column:1/-1;margin:0 0 0 4px;font-size:12.5px;color:var(--mute)}
.calc .mat-c b{color:var(--ink);font-weight:600}
.calc .add{margin-top:10px;width:100%;min-height:44px;border-radius:12px;border:1.5px dashed var(--line);background:none;font-weight:600;font-size:14.5px;color:var(--ink)}
.calc details{border:1px solid var(--line);border-radius:16px;background:var(--card);margin-top:10px}
.calc summary{list-style:none;cursor:pointer;padding:14px 16px;display:flex;justify-content:space-between;gap:12px;align-items:center;font-weight:600;font-size:15px}
.calc summary::-webkit-details-marker{display:none}
.calc summary span{color:var(--mute);font-weight:500;font-size:13.5px;text-align:right}
.calc summary::after{content:'';flex:none;width:8px;height:8px;border-right:2px solid var(--mute);border-bottom:2px solid var(--mute);transform:rotate(45deg);margin:-4px 2px 0 0;transition:transform .15s}
.calc details[open] summary::after{transform:rotate(-135deg);margin-top:4px}
.calc details .dc{padding:0 16px 16px;display:grid;gap:12px}
.calc .res-c{margin-top:22px;border-radius:22px;padding:20px;border:1px solid #ffffff1a;background:var(--night);color:var(--onnight)}
.calc .res-c .rot{font-size:13px;opacity:.75;margin:0}
.calc .res-c .val{font:700 44px/1.05 Outfit,sans-serif;letter-spacing:-.02em;margin:4px 0 2px}
.calc .res-c .exato{font-size:13px;opacity:.7;margin:0}
.calc .barra{display:flex;height:12px;border-radius:9px;overflow:hidden;margin:16px 0 12px;background:#ffffff1a}
.calc .barra i{display:block;height:100%}
.calc .leg{display:grid;gap:7px;font-size:14px}
.calc .leg div{display:flex;align-items:center;gap:9px}
.calc .leg em{flex:none;width:10px;height:10px;border-radius:3px}
.calc .leg span{flex:1;opacity:.85}
.calc .leg b{font-weight:600}
.calc .cmp{margin-top:14px;border-radius:14px;padding:12px 14px;font-size:14.5px;line-height:1.45}
.calc .cmp.baixo{background:var(--rbg);color:var(--red)}
.calc .cmp.ok{background:var(--gbg);color:var(--green)}
.calc .cmp b{font-weight:700}
.calc .acoes{display:grid;gap:10px;margin-top:14px}
.calc .acoes .go.conf{background:var(--gold);color:#17151c}
.calc .como{font-size:14px;color:var(--mute);line-height:1.55}
.calc .como p{margin:0 0 10px}.calc .como b{color:var(--ink)}
.calc .fixa{position:sticky;bottom:calc(-22px - env(safe-area-inset-bottom,0px));margin:18px -22px calc(-22px - env(safe-area-inset-bottom,0px));padding:12px 22px calc(12px + env(safe-area-inset-bottom,0px));background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid var(--line);display:flex;align-items:center;gap:12px}
.calc .fixa div{flex:1;font-size:13px;color:var(--mute);line-height:1.3}
.calc .fixa div b{display:block;font:700 22px Outfit,sans-serif;color:var(--ink)}
.calc .fixa button{min-height:46px;border-radius:13px;border:0;background:var(--brand);color:var(--onbrand);font-weight:600;padding:0 16px}
.calc .alerta{margin:0 0 14px;padding:12px 14px;border-radius:14px;background:var(--ybg);font-size:14px;line-height:1.45}
@media(min-width:700px){.calc .fixa{bottom:-22px;margin-bottom:-22px;padding-bottom:12px;border-radius:0 0 26px 26px}}
@media(max-width:380px){.calc .res-c .val{font-size:38px}}
`;
  function colocarCss() {
    if ($('calcCss')) return;
    const st = document.createElement('style');
    st.id = 'calcCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------
  // 7. Desenhar a calculadora
  // ---------------------------------------------------------------
  const ICONE = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/></svg>';
  const CORES = ['var(--cA)', 'var(--cB)', 'var(--cC)', 'var(--cD)', 'var(--cE)'];

  const campo = (id, rot, val, tipo, ajuda, ph) =>
    '<label class="cp">' + rot +
    '<span class="cin ' + tipo + '">' + (tipo === 'rs' ? '<i>R$</i>' : '') +
    '<input class="inp" inputmode="decimal" data-c="' + id + '" value="' + esc(txt(val)) + '" placeholder="' + esc(ph || '') + '" autocomplete="off">' +
    (tipo === 'pc' ? '<i>%</i>' : tipo === 'mn' ? '<i>min</i>' : tipo === 'h' ? '<i>h</i>' : '') + '</span>' +
    (ajuda ? '<small>' + ajuda + '</small>' : '') + '</label>';

  function situacao(chave) {
    const c = D.calcs[chave];
    if (!c) return '';
    const meu = meusServicos().find(s => s.id_servico === chave);          // vale o preço de hoje, não o do dia do cálculo
    const r = calcular(meu ? Object.assign({}, c, { cobra: meu.preco }) : c);
    if (!r.cobra) return '';
    return r.cobra >= r.preco - 0.01 ? 'ok' : 'baixo';
  }

  function htmlServicos() {
    const meus = meusServicos();
    let h = '<div class="c-sub">1. Qual serviço?</div>';
    const areas = (meus.length ? ['<button type="button" class="opt' + (AREA === '' ? ' on' : '') + '" data-area="">Meus serviços</button>'] : [])
      .concat(areasDoNicho().map(a => '<button type="button" class="opt' + (AREA === a[0] ? ' on' : '') + '" data-area="' + esc(a[0]) + '">' + esc(a[0]) + '</button>'));
    h += '<div class="chips areas">' + areas.join('') + '</div>';
    let lista;
    if (AREA === '' && meus.length) {
      lista = meus.map(s => { const k = chaveDe(s, s.nome), st = situacao(k); return '<button type="button" class="opt' + (S && S.chave === k ? ' on' : '') + '" data-sv="' + esc(k) + '">' + esc(comPublico(s)) + (st ? '<span class="pt ' + st + '"></span>' : '') + '</button>'; });
    } else {
      const a = areasDoNicho().find(x => x[0] === AREA) || areasDoNicho()[0];
      lista = a[2].map(s => {
        const meu = meus.find(m => norm(m.nome) === norm(s[0]));
        const k = meu ? meu.id_servico : 'm:' + norm(s[0]), st = situacao(k);
        return '<button type="button" class="opt' + (S && S.chave === k ? ' on' : '') + '" data-sv="' + esc(k) + '">' + esc(s[0]) + (st ? '<span class="pt ' + st + '"></span>' : '') + '</button>';
      });
    }
    h += '<div class="chips" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">' + lista.join('') + '</div>';
    return h;
  }

  function htmlNumeros() {
    const hAb = horasAbertasMes();
    let h = '<div class="c-sub">2. Seus números</div><div class="g2">';
    h += campo('hora', 'Quanto vale sua hora?', valorHora(), 'rs', 'O que você quer ganhar por hora de trabalho.');
    h += campo('min', 'Tempo do atendimento', S.min, 'mn', 'Conte também o preparo e a limpeza.');
    h += '</div>';
    h += '<button type="button" class="c-lnk" data-acao="hora" style="margin-top:8px">' + (mostrarHora ? 'Fechar a conta da hora' : 'Não sei minha hora: calcular pelo que quero ganhar no mês') + '</button>';
    if (mostrarHora) {
      h += '<div class="c-box"><p>Divida o que você quer ganhar no mês pelas horas que atende de verdade.' +
        (hAb ? ' Sua agenda fica aberta umas <b>' + hAb + ' h</b> por mês; contamos 70% delas (' + Math.round(hAb * OCUPACAO) + ' h), porque a agenda nunca fica 100% cheia.' : '') + '</p>' +
        '<div class="g2">' + campo('ganho', 'Quero ganhar por mês', D.ganho, 'rs') + campo('horas', 'Horas no mês', horasMes(), 'h') + '</div>' +
        '<button type="button" class="btn" data-acao="usarHora" style="width:100%;margin-top:12px">Usar ' + brl(num(D.ganho) / horasMes()) + ' por hora</button></div>';
    }
    h += '<div class="g2" style="margin-top:12px">' + campo('cobra', 'Quanto cobra hoje?', S.cobra || '', 'rs', 'Para comparar com o preço justo.', 'opcional') + '<div></div></div>';
    return h;
  }

  function htmlMateriais() {
    let h = '<div class="c-sub">3. Material deste atendimento <small id="cMatTot"></small></div>';
    h += '<div class="mats">';
    S.mat.forEach((m, i) => {
      h += '<div class="mat">' +
        '<input class="inp" data-m="' + i + '" data-k="0" value="' + esc(m[0]) + '" placeholder="Nome do produto" aria-label="Produto">' +
        '<button type="button" class="x" data-tirar="' + i + '" aria-label="Tirar ' + esc(m[0]) + '">×</button>' +
        '<span class="cin rs"><i>R$</i><input class="inp" data-m="' + i + '" data-k="1" inputmode="decimal" value="' + esc(txt(m[1])) + '" placeholder="Embalagem" aria-label="Preço da embalagem em reais"></span>' +
        '<span class="cin rd"><input class="inp" data-m="' + i + '" data-k="2" inputmode="decimal" value="' + esc(txt(m[2])) + '" placeholder="Rende" aria-label="Rende quantos atendimentos"><i>atendim.</i></span><span></span>' +
        '<div class="mat-c" id="cMat' + i + '"></div></div>';
    });
    h += '</div>';
    if (!S.mat.length) h += '<div class="empty" style="padding:14px">Nenhum material ainda. Coloque o que é gasto neste atendimento.</div>';
    h += '<button type="button" class="add" data-acao="addMat">+ Adicionar material</button>';
    h += '<p class="hint" style="font-size:13px;margin:8px 0 0">Para cada produto: quanto custa a embalagem e quantos atendimentos ela rende. Os valores que já vêm são só exemplos: troque pelos seus.</p>';
    return h;
  }

  function htmlFixos() {
    const f = D.fixos;
    let h = '<div class="c-sub">4. Custos do mês e lucro</div>';
    h += '<details id="cFixos"><summary>Custos fixos do studio<span id="cFixRes"></span></summary><div class="dc">' +
      '<p class="hint" style="margin:0;font-size:13.5px">Tudo o que você paga todo mês, com a agenda cheia ou vazia. Vale para todos os serviços.</p>' +
      '<div class="g2">' +
      campo('f_aluguel', 'Aluguel', f.aluguel, 'rs') +
      campo('f_contas', 'Luz, água e internet', f.contas, 'rs') +
      campo('f_sistema', 'Lumi Agenda e apps', f.sistema, 'rs') +
      campo('f_impostos', 'MEI e contador', f.impostos, 'rs') +
      campo('f_outros', 'Outros gastos', f.outros, 'rs', 'Anúncios, cursos, limpeza...') +
      campo('atend', 'Atendimentos no mês', atendMes(), '', 'Em média. Quanto mais atendimentos, menor o custo de cada um.') +
      '</div></div></details>';
    h += '<details id="cTaxas"><summary>Maquininha e lucro<span id="cTaxRes"></span></summary><div class="dc"><div class="g2">' +
      campo('taxa', 'Taxa da maquininha', D.taxa, 'pc', 'Pix não tem taxa. No cartão, costuma ficar entre 2% e 5%.') +
      campo('margem', 'Margem de lucro', D.margem, 'pc', 'O que sobra para o studio crescer, além da sua hora.') +
      '</div></div></details>';
    return h;
  }

  function htmlResultado() {
    return '<div class="res-c" id="cRes" aria-live="polite"></div>' +
      '<div class="acoes" id="cAcoes"></div>' +
      '<details style="margin-top:18px"><summary>Como esse preço é calculado</summary><div class="dc como">' +
      '<p><b>Seu tempo:</b> o valor da sua hora vezes a duração do atendimento. É o que mais pesa, e o que mais gente esquece de cobrar.</p>' +
      '<p><b>Custos do mês:</b> aluguel, contas e o resto, divididos pelos atendimentos do mês. Se a agenda esvazia, o aluguel continua lá.</p>' +
      '<p><b>Material:</b> só o que é gasto naquele atendimento: o preço da embalagem dividido por quantas vezes ela rende.</p>' +
      '<p><b>Maquininha e lucro:</b> entram como uma parte do preço final. Com 3% de taxa e 20% de lucro, 77% do preço paga seus custos e 23% fica para a taxa e o lucro.</p>' +
      '<p style="margin:0">O preço justo é arredondado para cima, de 5 em 5 reais. Ele é um ponto de partida: veja também o que se cobra na sua cidade.</p>' +
      '</div></details>';
  }

  function desenhar() {
    const sheetIn = $('sheetIn');
    if (!sheetIn) return;
    const abaixo = meusServicos().filter(s => situacao(s.id_servico) === 'baixo').length;
    let h = '<div class="calc" id="calcRaiz">';
    h += '<h3>Calculadora de preço</h3><p class="hint">Descubra o preço justo de cada serviço: some seu tempo, o material e os custos do mês.</p>';
    if (abaixo) h += '<p class="alerta">' + (abaixo === 1 ? '1 serviço seu está' : abaixo + ' serviços seus estão') + ' abaixo do preço justo (bolinha vermelha).</p>';
    h += htmlServicos();
    if (S) {
      h += htmlNumeros() + htmlMateriais() + htmlFixos() + htmlResultado();
      h += '<div class="fixa"><div>Preço justo<b id="cFixaVal"></b></div><button type="button" data-acao="verRes">Ver detalhes</button></div>';
    } else {
      h += '<div class="empty" style="margin-top:16px">Escolha um serviço acima para começar.</div>';
      h += '<button type="button" class="go" data-fechar style="margin-top:18px">Fechar</button>';
    }
    h += '</div>';
    const rolagem = sheetIn.scrollTop;
    const abertos = ['cFixos', 'cTaxas'].filter(id => $(id) && $(id).open);
    sheetIn.innerHTML = h;
    abertos.forEach(id => { if ($(id)) $(id).open = true; });
    sheetIn.scrollTop = rolagem;
    atualizar();
  }

  /** Atualiza só os números (sem redesenhar os campos: o teclado não fecha). */
  function atualizar() {
    if (!S || !$('cRes')) return;
    const r = calcular(S);
    S.mat.forEach((m, i) => { const el = $('cMat' + i); if (el) el.innerHTML = num(m[1]) ? 'Gasta <b>' + brl(custoMat(m)) + '</b> por atendimento' : 'Coloque o preço da embalagem e quantas vezes ela rende'; });
    $('cMatTot').textContent = brl(r.mat);
    $('cFixRes').textContent = brl(totalFixos()) + ' · ' + brl(r.fixo) + ' por atendimento';
    $('cTaxRes').textContent = txt(r.taxa) + '% + ' + txt(r.margem) + '%';
    $('cFixaVal').textContent = brl0(r.preco);

    const partes = [['Seu tempo', r.tempo], ['Custos do mês', r.fixo], ['Material', r.mat], ['Maquininha', r.taxaV], ['Lucro', r.lucro]];
    const tot = r.justo || 1;
    let h = '<p class="rot">Preço justo para ' + esc(S.nome) + ' (' + dur(num(S.min)) + ')</p>' +
      '<p class="val">' + brl0(r.preco) + '</p>' +
      '<p class="exato">Conta exata: ' + brl(r.justo) + '</p>' +
      '<div class="barra" aria-hidden="true">' + partes.map((p, i) => '<i style="width:' + (p[1] / tot * 100).toFixed(2) + '%;background:' + CORES[i] + '"></i>').join('') + '</div>' +
      '<div class="leg">' + partes.map((p, i) => '<div><em style="background:' + CORES[i] + '"></em><span>' + p[0] + '</span><b>' + brl(p[1]) + '</b></div>').join('') + '</div>';
    if (r.cobra > 0) {
      const dif = r.preco - r.cobra;
      if (dif > 0.01) {
        h += '<div class="cmp baixo">Você cobra <b>' + brl(r.cobra) + '</b>, <b>' + brl(dif) + ' abaixo</b> do preço justo. ' +
          (r.sobraHoje >= 0 ? 'Hoje sobram só ' + brl(r.sobraHoje) + ' de lucro por atendimento.' : 'Hoje faltam ' + brl(-r.sobraHoje) + ' para pagar sua hora e seus custos em cada atendimento.') + '</div>';
      } else {
        h += '<div class="cmp ok">Você cobra <b>' + brl(r.cobra) + '</b>: está no preço justo ou acima. Sobram ' + brl(r.sobraHoje) + ' de lucro por atendimento, além da sua hora.</div>';
      }
    }
    $('cRes').innerHTML = h;

    // Botões de ação
    let a = '<button type="button" class="go" data-acao="salvar">Salvar cálculo</button>';
    if (S.id) {
      if (r.preco - r.cobra > 0.01) {
        a += '<button type="button" class="btn' + (confirmar === 'usar' ? ' go conf' : '') + '" data-acao="usar">' +
          (confirmar === 'usar' ? 'Toque de novo para mudar para ' + brl0(r.preco) : 'Usar ' + brl0(r.preco) + ' no meu serviço') + '</button>';
      }
    } else {
      a += '<button type="button" class="btn' + (confirmar === 'criar' ? ' go conf' : '') + '" data-acao="criar">' +
        (confirmar === 'criar' ? 'Toque de novo para criar por ' + brl0(r.preco) : 'Criar este serviço por ' + brl0(r.preco)) + '</button>';
    }
    $('cAcoes').innerHTML = a;
  }

  // ---------------------------------------------------------------
  // 8. Toques e digitação
  // ---------------------------------------------------------------
  function campoMudou(el) {
    const c = el.dataset.c, v = el.value;
    if (c === 'hora') D.hora = num(v);
    else if (c === 'min') S.min = Math.max(0, num(v));
    else if (c === 'cobra') S.cobra = num(v);
    else if (c === 'ganho') { D.ganho = num(v); atualizarBotaoHora(); }
    else if (c === 'horas') { D.horas = num(v); atualizarBotaoHora(); }
    else if (c === 'atend') D.atend = num(v);
    else if (c === 'taxa') D.taxa = num(v);
    else if (c === 'margem') D.margem = num(v);
    else if (c && c.indexOf('f_') === 0) D.fixos[c.slice(2)] = num(v);
    guardarCalc();
    confirmar = '';
    atualizar();
  }
  function atualizarBotaoHora() {
    const b = document.querySelector('#calcRaiz [data-acao="usarHora"]');
    if (b) b.textContent = 'Usar ' + brl(num(D.ganho) / Math.max(1, horasMes())) + ' por hora';
  }

  function ligarEventos() {
    const sheetIn = $('sheetIn');
    if (!sheetIn || sheetIn.dataset.calc) return;
    sheetIn.dataset.calc = '1';
    sheetIn.addEventListener('input', e => {
      if (!$('calcRaiz') || !S) return;
      const el = e.target;
      if (el.dataset.c) campoMudou(el);
      else if (el.dataset.m != null) {
        const i = +el.dataset.m, k = +el.dataset.k;
        if (!S.mat[i]) return;
        S.mat[i][k] = k === 0 ? el.value.slice(0, 60) : num(el.value);
        guardarCalc(); confirmar = ''; atualizar();
      }
    });
    sheetIn.addEventListener('click', e => {
      if (!$('calcRaiz')) return;
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.area != null) { AREA = b.dataset.area; desenhar(); return; }
      if (b.dataset.sv) { abrirServico(b.dataset.sv); desenhar(); return; }
      if (b.dataset.tirar != null) { S.mat.splice(+b.dataset.tirar, 1); guardarCalc(); desenhar(); return; }
      const ac = b.dataset.acao;
      if (ac === 'addMat') {
        S.mat.push(['', 0, 1]); guardarCalc(); desenhar();
        const ult = sheetIn.querySelectorAll('.mat input[data-k="0"]');
        if (ult.length) ult[ult.length - 1].focus();
      } else if (ac === 'hora') { mostrarHora = !mostrarHora; desenhar(); }
      else if (ac === 'usarHora') { D.hora = Math.round(num(D.ganho) / horasMes() * 100) / 100; mostrarHora = false; guardarCalc(); desenhar(); }
      else if (ac === 'verRes') { const r = $('cRes'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else if (ac === 'salvar') salvarNuvem(true);
      else if (ac === 'usar') { if (confirmar !== 'usar') { confirmar = 'usar'; atualizar(); } else usarPreco(); }
      else if (ac === 'criar') { if (confirmar !== 'criar') { confirmar = 'criar'; atualizar(); } else criarServico(); }
    });
  }

  // ---------------------------------------------------------------
  // 9. Salvar na planilha e mudar o preço do serviço
  // ---------------------------------------------------------------
  async function salvarNuvem(avisar) {
    guardarCalc();
    if (avisar) carregando(true, 'Salvando...');
    try {
      await api('salvarCalculadora', { dados: D });
      if (avisar) toast('Cálculo salvo.');
    } catch (e) {
      if (/desconhecida/i.test(e.message)) { if (avisar) toast('Salvo neste aparelho. Para salvar também na planilha, falta colar o Calculadora.gs no Apps Script.', 6500); }
      else if (avisar) toast(e.tipo === 'sessao' ? 'Sua sessão expirou. Entre de novo no painel.' : 'Salvo neste aparelho. ' + e.message, 5000);
    }
    if (avisar) carregando(false);
  }

  /** Busca a lista de serviços mais nova antes de mudar (para não apagar nada). */
  async function servicosAtuais() {
    const r = await api('meusDados', {});
    ME = r;
    return (r.servicos || []).map(s => Object.assign({}, s));
  }
  /** Só o serviço que mudou vai inteiro: os outros ficam como estão salvos (público, dias de retorno, preço agendado...). */
  const salvarLista = (lista, mudou) => api('salvarServicos', {
    servicos: lista.map(s => s === mudou ? s : { id_servico: s.id_servico, igual: true }), vistos: lista.filter(s => s.id_servico).map(s => s.id_servico) });

  function atualizarPainel() {
    // O painel busca os dados de novo (preços novos aparecem em Ajustes e no link)
    const b = $('btAtualizar');
    if (b) setTimeout(() => b.click(), 300);
  }

  async function usarPreco() {
    const r = calcular(S);
    confirmar = '';
    carregando(true, 'Mudando o preço...');
    try {
      const lista = await servicosAtuais();
      const s = lista.find(x => x.id_servico === S.id);
      if (!s) throw new Error('Não achei este serviço. Atualize o painel e tente de novo.');
      s.preco = String(r.preco);
      await salvarLista(lista, s);
      S.cobra = r.preco;
      guardarCalc();
      salvarNuvem(false);
      carregando(false);
      toast(S.nome + ' agora custa ' + brl0(r.preco) + '.');
      desenhar();
      atualizarPainel();
    } catch (e) {
      carregando(false);
      toast(e.tipo === 'sessao' ? 'Sua sessão expirou. Entre de novo no painel.' : e.message, 5000);
      atualizar();
    }
  }

  async function criarServico() {
    const r = calcular(S);
    confirmar = '';
    const min = Math.round(num(S.min));
    if (min < 5 || min > 600) { toast('O tempo do atendimento precisa ficar entre 5 e 600 minutos.'); atualizar(); return; }
    carregando(true, 'Criando o serviço...');
    try {
      const lista = await servicosAtuais();
      if (lista.some(x => norm(x.nome) === norm(S.nome))) throw new Error('Você já tem um serviço com esse nome. Escolha em "Meus serviços".');
      const criado = { nome: S.nome, categoria: S.area, duracao_min: String(min), preco: String(r.preco), foto_url: '', ativo: 'sim', publico: publicoNovo(S.nome, lista) };
      lista.push(criado);
      const j = await salvarLista(lista, criado);
      const novo = (j.servicos || []).find(x => norm(x.nome) === norm(S.nome));
      const antes = S.chave;
      if (novo) {
        ME.servicos = j.servicos;
        delete D.calcs[antes];
        S.chave = novo.id_servico; S.id = novo.id_servico; S.cobra = r.preco;
        guardarCalc();
        AREA = '';
      }
      salvarNuvem(false);
      carregando(false);
      toast(S.nome + ' foi criado por ' + brl0(r.preco) + '. Ele já aparece no seu link.', 5000);
      desenhar();
      atualizarPainel();
    } catch (e) {
      carregando(false);
      toast(e.tipo === 'sessao' ? 'Sua sessão expirou. Entre de novo no painel.' : e.message, 5000);
      atualizar();
    }
  }

  // ---------------------------------------------------------------
  // 10. Abrir a calculadora
  // ---------------------------------------------------------------
  async function abrir() {
    colocarCss();
    ligarEventos();
    ME = dadosDoPainel() || ME || { servicos: [], horarios: [] };
    const local = lerLocal();
    D = juntarPadrao(local);
    if (!local && ME.estabelecimento && num(ME.estabelecimento.valor_mensal)) D.fixos.sistema = num(ME.estabelecimento.valor_mensal);
    AREA = meusServicos().length ? '' : areasDoNicho()[0][0];
    S = null;
    mostrarHora = false;
    $('sheetIn').innerHTML = '';
    $('sheet').hidden = false;
    desenhar();
    // Busca os números salvos na planilha (se forem mais novos que os do aparelho)
    try {
      const r = await api('calculadora', {});
      if (r.dados && num(r.dados.em) > num(D.em)) {
        D = juntarPadrao(r.dados);
        guardarLocal();
        if (S) abrirServico(S.chave);
        if ($('calcRaiz')) desenhar();
      }
    } catch (e) { /* sem o Calculadora.gs ou sem internet: usa o que está no aparelho */ }
  }

  // ---------------------------------------------------------------
  // 11. Os dois botões de entrada no painel
  // ---------------------------------------------------------------
  function botao(id, sub) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mi'; b.id = id;
    b.innerHTML = '<i class="ic">' + ICONE + '</i><div><b>Calculadora de preço</b><span>' + sub + '</span></div>';
    b.addEventListener('click', abrir);
    return b;
  }
  function colocarBotoes() {
    if (!$('miCalcAjustes')) {
      const sv = document.querySelector('#tAjustes .mi[data-g="servicos"]');
      if (sv) sv.insertAdjacentElement('afterend', botao('miCalcAjustes', 'Quanto cobrar em cada serviço'));
    }
    if (!$('miCalcFin')) {
      const fin = $('tFinancas');
      if (fin) {
        const caixa = document.createElement('div');
        caixa.className = 'menu'; caixa.style.marginTop = '22px';
        caixa.appendChild(botao('miCalcFin', 'Seu preço paga seus custos?'));
        fin.appendChild(caixa);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', colocarBotoes);
  else colocarBotoes();

  // Para abrir de outro lugar, se um dia precisar: window.abrirCalculadora()
  window.abrirCalculadora = abrir;
})();
