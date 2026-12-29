/**
 * LUMI AGENDA – modelos/nichos.js                                        v4
 * Tudo o que muda conforme o TIPO do studio (nicho):
 *   cilios    = cílios e sobrancelha (lash designer)
 *   depilacao = depilação feminina e masculina
 *   estetica  = esteticista (facial, corporal e massagem)
 *
 * Este arquivo é usado pelos 6 modelos de site e pelo painel. Quem escolhe o
 * nicho é a dona, na primeira pergunta do painel (ou em Ajustes > Tipo do studio).
 *
 * Para mudar um texto, troque só o que está entre aspas. O que cada parte faz:
 *   ramos   = serviços sugeridos: [ramo, desenho, [[nome, minutos, público]]]
 *             público: 'f' só feminino · 'm' só masculino · 'fm' os dois (só na depilação)
 *   regras  = cuidados que já vêm escritos em "Quais cuidados a cliente precisa saber?"
 *   site    = frases dos modelos quando a dona ainda não escreveu as dela
 *   ideias  = exemplos que aparecem apagados nos campos do painel
 *   datas   = ideia de campanha de cada data comemorativa
 *   midias  = exemplos das artes prontas (story e feed)
 *
 * Partes: 1. Os três nichos   2. Desenhos   3. Funções
 */
window.LumiNichos = (function () {
  'use strict';

  // ---------------------------------------------------------------
  // 1. Os três nichos
  // ---------------------------------------------------------------
  const NICHOS = {
    // =============================================================
    cilios: {
      nome: 'Cílios e sobrancelha', emoji: '👁️', resumo: 'Extensão, lifting, design e henna',
      fichas: ['cilios', 'sobrancelha'], areas: ['Cílios', 'Sobrancelhas'],
      ramos: [
        ['Sobrancelhas', '✏️', [['Design de sobrancelha', 40], ['Design com henna', 50], ['Design com tintura', 50], ['Brow lamination', 60], ['Epilação de buço com linha', 15]]],
        ['Cílios', '👁️', [['Extensão de cílios fio a fio', 120], ['Volume brasileiro', 135], ['Volume russo', 150], ['Manutenção de cílios', 90], ['Lash lifting', 60], ['Tintura de cílios', 20], ['Remoção de extensão', 30]]]
      ],
      regras: 'Chegue 5 minutos antes.\nVenha sem maquiagem na região dos olhos.',
      ideias: { studio: 'Studio Bella Cílios', servico: 'Design + henna + buço', frase: 'Leveza no olhar, *cuidado em cada fio*.', legenda: 'Volume brasileiro', login: 'bellacilios', retorno: 'manutenção de cílios a cada 20 dias' },
      site: {
        delicado: { frase: 'Leveza no olhar, cuidado em cada fio.',
          sobre: ['Cada atendimento começa com uma conversa rápida sobre o que você quer, para o resultado combinar com você.', 'Tudo é feito com calma, com materiais descartáveis e cuidado com a sensibilidade da sua pele.'] },
        luxo: { frase: 'Seu olhar em outro nível.', cursiva: 'feito à mão, fio a fio', servicos: 'um olhar para cada ocasião', trabalhos: 'cada olhar é único',
          sobre: ['Uma cliente por vez, numa sala só para você.', 'Materiais descartáveis e produtos hipoalergênicos.', 'Desenho estudado para o formato do seu rosto.'] },
        moderno: { frase: 'Cílios que falam por você.', cursiva: 'e sobrancelha no ponto',
          sobre: ['Agenda online aberta 24 horas por dia.', 'Hora marcada de verdade, sem atraso.', 'Efeito marcante, sempre combinando com o seu rosto.'] },
        requinte: { frase: 'Beleza também é saúde',
          sobre: ['Atendimento com hora marcada, uma cliente por vez.', 'Materiais descartáveis e produtos de qualidade.', 'Cada resultado pensado para o formato do seu rosto.'] },
        aurora: { frase: 'Sua beleza, *no horário certo*.', prazer: 'seja bem-vinda',
          sobre: ['Atendimento com hora marcada, com calma e atenção só para você.', 'Materiais de qualidade e tudo higienizado a cada cliente.', 'Cada resultado pensado para o seu estilo e a sua rotina.'] },
        editorial: { frase: 'Beleza com hora marcada e *atenção inteira*.',
          sobre: ['Cada cliente é atendida com hora marcada, calma e atenção inteira.', 'Trabalho com materiais de qualidade e tudo higienizado a cada atendimento.', 'O resultado é pensado para o seu estilo, a sua rotina e o seu rosto.'] }
      },
      datas: {
        'Volta das férias': 'Agenda de janeiro: quem viajou volta precisando de manutenção. Poste os horários livres da semana.',
        'Carnaval': 'Cílios e sobrancelhas prontos para a folia. Abra horários extras na semana antes e faça um combo.',
        'Dia do Consumidor': 'Uma semana de desconto em um serviço de entrada (design, henna) para trazer gente nova.',
        'Dia dos Namorados': 'Olhar marcante para o encontro: lash lifting ou volume com agenda especial na semana.',
        'Dia dos Pais': 'Design de sobrancelha masculino e vale-presente para os filhos darem aos pais.',
        'Dia das Crianças': 'Combo mãe e filha (design infantil) e um cantinho especial no studio.',
        'Black Friday': 'Pacote de 3 manutenções com desconto ou vale-presente para o Natal. Só por poucos dias.'
      },
      midias: {}   // os exemplos de cílios já estão em painel/artes-midias.js
    },

    // =============================================================
    depilacao: {
      nome: 'Depilação', emoji: '🌸', resumo: 'Cera ou laser, feminina e masculina',
      fichas: ['depilacao'], areas: ['Depilação facial', 'Depilação corporal', 'Depilação íntima', 'Depilação a laser'],
      ramos: [
        ['Depilação facial', '🙂', [['Buço', 15, 'f'], ['Queixo', 15, 'f'], ['Rosto completo', 30, 'f'], ['Nariz', 10, 'fm'], ['Orelhas', 15, 'm'], ['Contorno da barba', 20, 'm']]],
        ['Depilação corporal', '🌿', [['Axilas', 15, 'fm'], ['Braços', 30, 'fm'], ['Meia perna', 30, 'fm'], ['Perna inteira', 45, 'fm'], ['Coxas', 30, 'fm'], ['Barriga', 20, 'fm'], ['Lombar', 15, 'f'], ['Peito e abdômen', 45, 'm'], ['Costas', 40, 'fm'], ['Ombros', 20, 'm'], ['Glúteos', 20, 'fm'], ['Pés e dedos', 10, 'fm']]],
        ['Depilação íntima', '🌸', [['Virilha simples', 20, 'f'], ['Virilha cavada', 30, 'f'], ['Virilha completa', 40, 'fm'], ['Perianal', 15, 'fm']]],
        ['Depilação a laser', '✨', [['Laser buço', 15, 'f'], ['Laser axilas', 20, 'fm'], ['Laser virilha', 30, 'fm'], ['Laser meia perna', 40, 'fm'], ['Laser perna inteira', 60, 'fm'], ['Laser barba', 30, 'm'], ['Laser costas', 40, 'm'], ['Laser peito e abdômen', 45, 'm']]]
      ],
      regras: 'Chegue 5 minutos antes.\nVenha com a pele limpa, sem creme, óleo ou desodorante na região.\nPara a cera, deixe o pelo crescer uns 15 dias (mais ou menos 5 mm).\nEvite sol e esfoliação 24 h antes e 48 h depois.',
      ideias: { studio: 'Studio Bella Pele', servico: 'Meia perna + virilha cavada', frase: 'Pele lisinha, *com cuidado e conforto*.', legenda: 'Depilação com cera', login: 'bellapele', retorno: 'depilação com cera a cada 25 dias' },
      site: {
        delicado: { frase: 'Pele lisinha, com cuidado e conforto.',
          sobre: ['Cada atendimento começa com uma conversa rápida sobre a sua pele, para o resultado combinar com você.', 'Tudo é feito com calma e privacidade, com materiais descartáveis e atenção à sua sensibilidade.'] },
        luxo: { frase: 'Pele lisa em outro nível.', cursiva: 'com conforto e discrição', servicos: 'para cada parte do corpo', trabalhos: 'cuidado em cada detalhe',
          sobre: ['Um atendimento por vez, numa sala reservada.', 'Materiais descartáveis e higiene em cada detalhe.', 'Técnica escolhida para a sensibilidade da sua pele.'] },
        moderno: { frase: 'Pele lisa sem drama.', cursiva: 'rapidinho e no capricho', trabalhos: 'resultado de verdade',
          sobre: ['Agenda online aberta 24 horas por dia.', 'Hora marcada de verdade, sem atraso.', 'Sala reservada, higiene e zero constrangimento.'] },
        requinte: { frase: 'Pele bem cuidada também é saúde',
          sobre: ['Atendimento com hora marcada, uma pessoa por vez.', 'Materiais descartáveis e higiene em cada detalhe.', 'Técnica escolhida para a sensibilidade da sua pele.'] },
        aurora: { frase: 'Pele lisinha, *no horário certo*.', prazer: 'que bom ter você aqui',
          sobre: ['Atendimento com hora marcada, com calma, conforto e privacidade.', 'Materiais descartáveis e tudo higienizado a cada atendimento.', 'Técnica escolhida para a sensibilidade da sua pele.'] },
        editorial: { frase: 'Pele lisa, com hora marcada e *atenção inteira*.',
          sobre: ['Cada pessoa é atendida com hora marcada, privacidade e atenção inteira.', 'Trabalho com materiais descartáveis e tudo higienizado a cada atendimento.', 'A técnica é escolhida para a sua pele, a sua rotina e o seu conforto.'] }
      },
      datas: {
        'Volta das férias': 'Agenda de janeiro: verão pede pele lisinha. Poste os horários livres da semana.',
        'Carnaval': 'Pele pronta para a folia: axila, virilha e perna em combo. Abra horários extras na semana antes.',
        'Dia do Consumidor': 'Uma semana de desconto em um serviço de entrada (axilas, buço) para trazer gente nova.',
        'Dia dos Namorados': 'Combo especial para a semana do encontro. Se você atende homens, faça um vale para o casal.',
        'Dia dos Pais': 'Depilação masculina (costas, peito, nariz e orelhas) e vale-presente para os filhos darem aos pais.',
        'Dia das Crianças': 'Semana do feriado: horários extras para quem vai viajar com a família e quer ir com a pele pronta.',
        'Black Friday': 'Pacote de 3 sessões com desconto ou vale-presente para o Natal. Só por poucos dias.'
      },
      midias: {
        capas: [['agenda', 'Agende'], ['folha', 'Depilação'], ['sol', 'Antes de vir'], ['estrela', 'Avaliações'], ['preco', 'Valores'], ['gota', 'Cuidados'], ['pino', 'Endereço'], ['coracao', 'Sobre mim']],
        desenhos: ['cera', 'perna', 'folhas', 'laser'], icones: { cuidados: ['sol', 'gota', 'oleo', 'roupa', 'escova', 'agenda'], preparo: ['oleo', 'agenda', 'sol', 'roupa'] },
        retorno: { titulo: 'depilação', tipo: 'pelo', linhas: [['Dia 1', 'Pele lisinha', 0], ['10 dias', 'Os primeiros pelos aparecem', .3], ['25 dias', 'Hora de voltar', .62], ['Mais de 35', 'O pelo longo incomoda mais', 1]] },
        fimCarrossel: 'Mande para quem vive fazendo isso.',
        ex: {
          vago: { servico: 'Meia perna' },
          cardapio: { itens: 'Buço; 15; 20\nAxilas; 15; 30\nVirilha completa; 40; 80\nMeia perna; 30; 50\nPerna inteira; 45; 75\nCostas; 40; 80' },
          servico: { nome: 'Perna inteira', texto: 'Cera na temperatura certa, movimento firme e pele lisinha por semanas.', min: 45, preco: 75 },
          vale: { titulo: 'Presenteie com cuidado de verdade', valor: 'Perna inteira' },
          foto: { servico: 'Perna inteira', frase: 'pele lisinha de hoje' },
          mosaico: { titulo: 'Pele lisa, sem drama', sub: 'trabalhos do mês' },
          depoimento: { texto: 'Atendimento super cuidadoso, quase não senti. Minha pele ficou lisinha por semanas!', nome: 'Cliente', servico: 'Virilha completa' },
          cuidados: { titulo: 'Para a pele ficar lisinha', itens: 'Não tome sol na região por 48 horas.\nBanho morno, sem bucha, no primeiro dia.\nHidrate com um creme sem perfume.\nUse roupas leves e soltas nas primeiras 24 horas.\nEsfolie de leve depois de 3 dias, para evitar pelo encravado.' },
          preparo: { itens: 'Venha sem creme, óleo ou desodorante.\nPara a cera, deixe o pelo crescer uns 15 dias.\nEvite sol forte na véspera.\nVista uma roupa confortável.' },
          mito: { frase: 'Lâmina faz o pelo engrossar', tipo: 'Mito', resposta: 'A lâmina corta o pelo no meio, e a ponta reta parece mais grossa. A raiz continua igual. Com a cera, o pelo sai inteiro e nasce com a ponta fina.' },
          tipos: { itens: 'Cera morna; Rápida, ótima para áreas grandes\nCera em roll-on; Camada fina e uniforme\nLinha; Precisa, para o rosto\nLaser; Menos pelos a cada sessão' },
          carrossel: { titulo: '4 erros que deixam pelo encravado', itens: 'Usar roupa apertada logo depois; O atrito irrita a pele e atrapalha o pelo que vai nascer.\nEsfoliar no mesmo dia; Espere uns 3 dias. Antes disso, a pele ainda está sensível.\nEsquecer do hidratante; Pele seca segura o pelo por dentro. Hidrate todos os dias.\nPassar lâmina entre as sessões; Ela tira o pelo do ciclo, e a cera pega menos da próxima vez.', fim: 'Salve para não esquecer' },
          sobre: { texto: 'Cuido da sua pele com técnica, higiene e muito respeito ao seu conforto.' },
          enquete: { a: 'Cera', b: 'Laser' },
          como: { servico: 'Perna inteira', detalhe: '45 min · R$ 75' }
        },
        nomes: { manutencao: ['Hora de voltar', 'A cada 20 ou 25 dias, para lembrar quem sumiu.', 'Marcar minha depilação'], tipos: ['Qual combina com você?', 'Para quem não sabe qual método escolher.'] }
      }
    },

    // =============================================================
    estetica: {
      nome: 'Estética', emoji: '✨', resumo: 'Facial, corporal e massagem',
      fichas: ['estetica'], areas: ['Estética facial', 'Estética corporal', 'Massagens'],
      ramos: [
        ['Estética facial', '✨', [['Limpeza de pele', 90], ['Hidratação facial', 60], ['Peeling', 60], ['Microagulhamento', 90], ['Revitalização facial', 60], ['Dermaplaning', 45], ['Radiofrequência facial', 50]]],
        ['Estética corporal', '🌿', [['Drenagem linfática', 60], ['Massagem modeladora', 60], ['Radiofrequência corporal', 50], ['Esfoliação corporal', 50], ['Pós-operatório', 60]]],
        ['Massagens', '🪷', [['Massagem relaxante', 60], ['Pedras quentes', 75], ['Reflexologia', 45], ['Ventosaterapia', 40]]]
      ],
      regras: 'Chegue 5 minutos antes.\nVenha com o rosto limpo, sem maquiagem.\nAvise se estiver grávida, usando ácidos ou com a pele irritada.\nUse protetor solar todos os dias depois do procedimento.',
      ideias: { studio: 'Espaço Bella Estética', servico: 'Limpeza de pele + hidratação', frase: 'Sua pele, *em boas mãos*.', legenda: 'Limpeza de pele', login: 'bellaestetica', retorno: 'limpeza de pele a cada 30 dias' },
      site: {
        delicado: { frase: 'Sua pele leve, limpa e bem cuidada.',
          sobre: ['Cada atendimento começa com uma conversa rápida sobre a sua pele e o que você quer cuidar.', 'Tudo é feito com calma, com materiais descartáveis e produtos escolhidos para o seu tipo de pele.'] },
        luxo: { frase: 'Sua pele em outro nível.', cursiva: 'um cuidado que se sente', servicos: 'um ritual para cada momento', trabalhos: 'resultados que se veem',
          sobre: ['Uma cliente por vez, numa sala só para você.', 'Materiais descartáveis e produtos de qualidade.', 'Protocolo escolhido para o seu tipo de pele.'] },
        moderno: { frase: 'Pele boa fala por você.', cursiva: 'do rosto aos pés', trabalhos: 'direto da maca',
          sobre: ['Agenda online aberta 24 horas por dia.', 'Hora marcada de verdade, sem atraso.', 'Protocolo certo para a sua pele, sem receita pronta.'] },
        requinte: { frase: 'Cuidar da pele também é saúde',
          sobre: ['Atendimento com hora marcada, uma cliente por vez.', 'Materiais descartáveis e produtos de qualidade.', 'Cada protocolo escolhido para o seu tipo de pele.'] },
        aurora: { frase: 'Sua pele, *em boas mãos*.', prazer: 'seja bem-vinda',
          sobre: ['Atendimento com hora marcada, com calma e atenção só para você.', 'Materiais de qualidade e tudo higienizado a cada cliente.', 'Cada protocolo pensado para a sua pele e a sua rotina.'] },
        editorial: { frase: 'Pele bem cuidada, com hora marcada e *atenção inteira*.',
          sobre: ['Cada cliente é atendida com hora marcada, calma e atenção inteira.', 'Trabalho com produtos de qualidade e tudo higienizado a cada atendimento.', 'O protocolo é pensado para a sua pele, a sua rotina e o seu objetivo.'] }
      },
      datas: {
        'Volta das férias': 'Agenda de janeiro: depois do sol, a pele pede limpeza e hidratação. Poste os horários livres da semana.',
        'Carnaval': 'Pele iluminada para a folia: hidratação e limpeza de pele uma semana antes. Faça um combo.',
        'Dia do Consumidor': 'Uma semana de desconto em um serviço de entrada (limpeza de pele, massagem) para trazer gente nova.',
        'Dia dos Namorados': 'Massagem relaxante para o casal ou vale-presente. Abra uma agenda especial na semana.',
        'Dia dos Pais': 'Limpeza de pele masculina, massagem e vale-presente para os filhos darem aos pais.',
        'Dia das Crianças': 'Enquanto as crianças brincam, um momento de cuidado para as mães. Faça um combo do feriado.',
        'Black Friday': 'Pacote de 5 sessões com desconto ou vale-presente para o Natal. Só por poucos dias.'
      },
      midias: {
        capas: [['agenda', 'Agende'], ['rosto', 'Facial'], ['folha', 'Corporal'], ['estrela', 'Avaliações'], ['preco', 'Valores'], ['gota', 'Cuidados'], ['pino', 'Endereço'], ['coracao', 'Sobre mim']],
        desenhos: ['rosto', 'serum', 'pedras', 'mascara'], icones: { cuidados: ['sol', 'maquiagem', 'oleo', 'agua', 'agenda', 'gota'], preparo: ['maquiagem', 'oleo', 'conversa', 'relogio'] },
        retorno: { titulo: 'limpeza de pele', tipo: 'gota', linhas: [['Dia 1', 'Pele limpa e iluminada', 1], ['15 dias', 'O viço começa a cair', .62], ['30 dias', 'Hora de voltar', .34], ['Mais de 45', 'Cravos e oleosidade voltam', .1]] },
        ex: {
          vago: { servico: 'Limpeza de pele' },
          cardapio: { itens: 'Limpeza de pele; 90; 130\nHidratação facial; 60; 110\nPeeling; 60; 150\nMicroagulhamento; 90; 250\nDrenagem linfática; 60; 110\nMassagem relaxante; 60; 120' },
          servico: { nome: 'Limpeza de pele', texto: 'Higienização, extração cuidadosa e máscara calmante para a pele respirar de novo.', min: 90, preco: 130 },
          vale: { valor: 'Massagem relaxante' },
          foto: { servico: 'Limpeza de pele', frase: 'a pele de hoje' },
          mosaico: { titulo: 'Cada pele é única', sub: 'cuidados do mês' },
          depoimento: { texto: 'Saí com a pele leve e iluminada. Dá para sentir o carinho em cada etapa!', servico: 'Limpeza de pele' },
          cuidados: { titulo: 'Para a pele ficar linda', itens: 'Use protetor solar todos os dias.\nNão passe maquiagem nas primeiras 24 horas.\nEvite ácidos e esfoliantes por 5 dias.\nBeba bastante água e hidrate a pele.\nVolte em 30 dias para manter o resultado.' },
          preparo: { itens: 'Venha sem maquiagem.\nPare os ácidos 5 dias antes.\nAvise se estiver grávida ou usando remédio.\nChegue 5 minutinhos antes.' },
          mito: { frase: 'Pele oleosa não precisa de hidratante', tipo: 'Mito', resposta: 'Sem hidratação, a pele tenta compensar e pode produzir ainda mais óleo. O segredo é escolher uma textura leve, em gel ou sérum.' },
          tipos: { itens: 'Limpeza de pele; Tira cravos e impurezas\nHidratação; Devolve o viço e a maciez\nPeeling; Renova e uniformiza\nMassagem; Alivia o corpo e a cabeça' },
          carrossel: { titulo: '4 erros que acabam com o viço da sua pele', itens: 'Dormir de maquiagem; Ela tampa os poros a noite inteira. Limpe o rosto mesmo cansada.\nEspremer cravos em casa; Pode inflamar e deixar mancha. Deixe para a limpeza de pele.\nUsar protetor só na praia; O sol da janela e o da rua também mancham. Use todos os dias.\nTrocar de produto toda semana; A pele precisa de umas 4 semanas para responder.', fim: 'Salve para não esquecer' },
          sobre: { texto: 'Cuido da sua pele e do seu corpo com calma, técnica e atenção ao que você precisa.' },
          enquete: { a: 'Limpeza de pele', b: 'Massagem relaxante' },
          como: { servico: 'Limpeza de pele', detalhe: '1h30 · R$ 130' }
        },
        nomes: { manutencao: ['Hora de voltar', 'Uma vez por mês, para lembrar quem sumiu.', 'Marcar minha volta'], tipos: ['Qual combina com você?', 'Para quem não sabe qual cuidado escolher.'] }
      }
    }
  };

  // ---------------------------------------------------------------
  // 2. Desenhos (usados quando ainda não há foto)
  //    v = tamanho · p = partes: 's' é traço (com a largura) e 'f' é preenchido (com a opacidade).
  //    A cor vem do modelo. Os desenhos de cílios e sobrancelha continuam no lumi-site.js.
  // ---------------------------------------------------------------
  const DESENHOS = {
    cera: { v: [300, 200], p: [
      ['s', 5, 'M66 98V166C66 178 98 188 140 188C182 188 214 178 214 166V98'],
      ['s', 5, 'M54 94C54 82 92 74 140 74C188 74 226 82 226 94C226 106 188 114 140 114C92 114 54 106 54 94Z'],
      ['f', 0.24, 'M68 94C68 86 100 80 140 80C180 80 212 86 212 94C212 102 180 108 140 108C100 108 68 102 68 94Z'],
      ['f', 1, 'M82 108V134C82 140 86 144 91 144C96 144 100 140 100 134V130C100 126 103 123 107 123C111 123 114 126 114 130V152C114 158 118 162 123 162C128 162 132 158 132 152V113Z'],
      ['s', 4, 'M176 134C184 134 190 140 190 148C190 156 184 162 176 162C168 162 162 156 162 148C162 140 168 134 176 134ZM176 140V147'],
      ['s', 5, 'M146 90L232 12C238 6 248 7 253 13C258 19 257 28 251 33L168 98'],
      ['f', 0.34, 'M146 90L180 59L200 73L168 98Z'],
      ['f', 1, 'M40 28C41.5 39 45 42.5 56 44C45 45.5 41.5 49 40 60C38.5 49 35 45.5 24 44C35 42.5 38.5 39 40 28Z'],
      ['f', 0.7, 'M88 14C89 21 91 23 98 24C91 25 89 27 88 34C87 27 85 25 78 24C85 23 87 21 88 14Z']
    ] },
    perna: { v: [300, 200], p: [
      ['s', 5, 'M22 158C54 104 100 44 136 26C154 17 170 26 176 44C188 82 210 122 230 146C242 160 262 164 280 172C290 177 288 188 276 188H226C204 188 192 180 182 164C166 138 148 112 138 92C124 116 104 150 84 190'],
      ['s', 3.5, 'M150 44C158 44 164 50 166 58'],
      ['s', 3, 'M66 130C82 104 98 84 114 68'],
      ['s', 3, 'M186 92C194 110 204 126 214 140'],
      ['s', 3, 'M264 174L268 180'],
      ['f', 1, 'M232 32C234 47 239 52 254 54C239 56 234 61 232 76C230 61 225 56 210 54C225 52 230 47 232 32Z'],
      ['f', 0.7, 'M268 86C269 94 272 97 280 98C272 99 269 102 268 110C267 102 264 99 256 98C264 97 267 94 268 86Z'],
      ['f', 0.7, 'M58 40C59 48 62 51 70 52C62 53 59 56 58 64C57 56 54 53 46 52C54 51 57 48 58 40Z']
    ] },
    labios: { v: [300, 200], p: [
      ['s', 5, 'M52 112C84 78 118 62 138 74C143 77 147 79 150 79C153 79 157 77 162 74C182 62 216 78 248 112C218 152 184 170 150 170C116 170 82 152 52 112Z'],
      ['s', 4, 'M52 112C88 116 114 104 134 110C141 112 145 114 150 114C155 114 159 112 166 110C186 104 212 116 248 112'],
      ['f', 0.16, 'M52 112C88 116 114 104 134 110C141 112 145 114 150 114C155 114 159 112 166 110C186 104 212 116 248 112C218 152 184 170 150 170C116 170 82 152 52 112Z'],
      ['s', 3, 'M112 148C136 156 164 156 188 148'],
      ['s', 3.5, 'M128 34C132 44 141 40 150 44C159 40 168 44 172 34'],
      ['f', 1, 'M238 26C240 41 245 46 260 48C245 50 240 55 238 70C236 55 231 50 216 48C231 46 236 41 238 26Z'],
      ['f', 0.7, 'M56 34C57 42 60 45 68 46C60 47 57 50 56 58C55 50 52 47 44 46C52 45 55 42 56 34Z']
    ] },
    torso: { v: [300, 200], p: [
      ['s', 5, 'M126 8C127 22 126 30 118 36C102 46 78 46 62 58C44 72 42 100 36 128C33 142 28 156 26 168'],
      ['s', 5, 'M174 8C173 22 174 30 182 36C198 46 222 46 238 58C256 72 258 100 264 128C267 142 272 156 274 168'],
      ['s', 5, 'M82 96C88 124 98 142 98 192'],
      ['s', 5, 'M218 96C212 124 202 142 202 192'],
      ['s', 3.5, 'M94 88C100 108 134 112 147 96'],
      ['s', 3.5, 'M206 88C200 108 166 112 153 96'],
      ['s', 3, 'M150 112V174'],
      ['s', 3, 'M124 134C132 138 140 138 145 135M176 134C168 138 160 138 155 135M126 158C133 162 140 162 145 159M174 158C167 162 160 162 155 159'],
      ['s', 3, 'M124 46C134 50 142 51 147 56M176 46C166 50 158 51 153 56']
    ] },
    laser: { v: [300, 200], p: [
      ['s', 5, 'M150 74L228 14C238 6 252 8 260 18C268 28 266 42 256 50L178 110Z'],
      ['s', 5, 'M150 74L132 88C126 93 125 101 130 107L142 122C147 128 155 129 161 124L178 110Z'],
      ['f', 0.22, 'M150 74L132 88C126 93 125 101 130 107L142 122C147 128 155 129 161 124L178 110Z'],
      ['s', 4, 'M196 60L216 86'],
      ['f', 1, 'M232 34C236 30 243 31 246 35C249 39 248 46 244 49C240 52 233 51 230 47C227 43 228 37 232 34Z'],
      ['s', 4, 'M118 114L84 140M136 130L108 158M108 98L66 112'],
      ['s', 5, 'M20 178C60 166 104 172 144 178C190 185 236 184 282 172'],
      ['f', 1, 'M64 44C66 57 70 61 83 63C70 65 66 69 64 82C62 69 58 65 45 63C58 61 62 57 64 44Z'],
      ['f', 0.7, 'M106 22C107 29 110 32 117 33C110 34 107 37 106 44C105 37 102 34 95 33C102 32 105 29 106 22Z']
    ] },
    folhas: { v: [300, 200], p: [
      ['s', 4.5, 'M26 176C86 160 168 124 262 34'],
      ['f', 1, 'M262 34C246 34 228 44 222 62C240 62 256 52 262 34Z'],
      ['f', 0.85, 'M214 84C196 62 196 40 208 20C224 38 226 62 214 84Z'],
      ['f', 0.85, 'M206 92C228 82 252 86 268 100C246 112 222 110 206 92Z'],
      ['f', 0.7, 'M168 120C148 98 146 72 158 50C176 70 180 96 168 120Z'],
      ['f', 0.7, 'M160 126C184 114 212 118 230 134C206 148 178 146 160 126Z'],
      ['f', 0.55, 'M118 148C98 128 94 104 104 82C122 100 128 124 118 148Z'],
      ['f', 0.55, 'M108 153C130 144 156 150 172 166C148 178 122 172 108 153Z'],
      ['f', 0.4, 'M72 166C54 150 50 130 56 112C72 126 78 146 72 166Z']
    ] },
    rosto: { v: [300, 200], p: [
      ['f', 0.22, 'M146 14C150 46 172 62 190 78C200 88 204 106 208 126C224 118 239 98 236 66C232 20 186 -2 146 14Z'],
      ['s', 4, 'M222 34C224 20 238 12 251 17C264 22 268 38 260 49C254 57 244 60 235 56'],
      ['f', 0.22, 'M222 34C224 20 238 12 251 17C264 22 268 38 260 49C254 57 244 60 235 56Z'],
      ['s', 5, 'M146 14C126 26 118 42 119 56C119 64 113 72 106 82C101 89 99 94 104 97C108 99 110 101 108 105C105 109 102 111 105 115C108 118 107 121 105 124C103 128 108 130 109 135C110 142 108 150 114 155C124 162 144 154 160 148C162 164 158 180 148 194'],
      ['s', 5, 'M146 14C186 -2 232 20 236 66C239 98 224 118 208 126C208 150 214 172 232 194'],
      ['s', 4, 'M146 14C150 46 172 62 190 78C200 88 204 106 208 126'],
      ['s', 3.5, 'M166 22C178 44 198 56 212 74M192 18C202 36 216 48 226 62'],
      ['s', 4, 'M186 92C178 86 170 92 172 102C174 112 184 116 188 110'],
      ['s', 3.5, 'M126 72C132 78 141 78 147 73'],
      ['s', 3, 'M107 114C113 114 117 113 121 110'],
      ['f', 1, 'M54 66C64 80 72 91 72 101C72 111 64 119 54 119C44 119 36 111 36 101C36 91 44 80 54 66Z'],
      ['f', 0.7, 'M34 26C35.5 37 39 40.5 50 42C39 43.5 35.5 47 34 58C32.5 47 29 43.5 18 42C29 40.5 32.5 37 34 26Z'],
      ['f', 0.7, 'M270 104C271 112 274 115 282 116C274 117 271 120 270 128C269 120 266 117 258 116C266 115 269 112 270 104Z']
    ] },
    serum: { v: [300, 200], p: [
      ['s', 5, 'M112 104C112 94 122 90 130 88V72H186V88C194 90 204 94 204 104V172C204 182 197 188 188 188H128C119 188 112 182 112 172Z'],
      ['f', 0.2, 'M116 128C138 118 160 138 200 126V172C200 180 195 184 188 184H128C121 184 116 180 116 172Z'],
      ['s', 5, 'M136 72V50H180V72'],
      ['s', 5, 'M146 50V28C146 18 151 12 158 12C165 12 170 18 170 28V50'],
      ['s', 3.5, 'M158 74V148L152 158'],
      ['s', 3, 'M136 162H180M144 172H172'],
      ['f', 1, 'M60 88C70 102 78 113 78 123C78 133 70 141 60 141C50 141 42 133 42 123C42 113 50 102 60 88Z'],
      ['f', 0.85, 'M238 84C232 62 240 42 258 30C266 50 260 72 238 84Z'],
      ['f', 0.6, 'M240 90C258 78 278 80 290 92C274 106 254 106 240 90Z'],
      ['s', 3.5, 'M234 116C236 104 238 96 240 88'],
      ['f', 0.7, 'M76 34C77.5 45 81 48.5 92 50C81 51.5 77.5 55 76 66C74.5 55 71 51.5 60 50C71 48.5 74.5 45 76 34Z']
    ] },
    mascara: { v: [300, 200], p: [
      ['s', 5, 'M56 104H224C224 150 190 184 140 184C90 184 56 150 56 104Z'],
      ['f', 0.2, 'M66 114H214C210 150 180 176 140 176C100 176 70 150 66 114Z'],
      ['s', 5, 'M112 186H168'],
      ['f', 0.9, 'M78 104C82 84 100 78 114 84C122 70 146 68 156 82C172 76 192 84 198 104Z'],
      ['s', 5, 'M178 82L246 14C252 8 261 9 266 14C271 19 271 28 265 34L196 98'],
      ['s', 4, 'M226 34L246 54'],
      ['f', 1, 'M44 36C46 49 50 53 63 55C50 57 46 61 44 74C42 61 38 57 25 55C38 53 42 49 44 36Z'],
      ['f', 0.7, 'M92 20C93 27 96 30 103 31C96 32 93 35 92 42C91 35 88 32 81 31C88 30 91 27 92 20Z']
    ] },
    pedras: { v: [300, 200], p: [
      ['s', 5, 'M54 164C54 148 96 140 150 140C204 140 246 148 246 164C246 180 204 188 150 188C96 188 54 180 54 164Z'],
      ['f', 0.2, 'M54 164C54 148 96 140 150 140C204 140 246 148 246 164C246 180 204 188 150 188C96 188 54 180 54 164Z'],
      ['s', 5, 'M84 126C84 113 112 106 152 106C192 106 218 113 218 126C218 136 190 142 150 142C110 142 84 136 84 126Z'],
      ['s', 5, 'M108 92C108 82 126 76 150 76C174 76 192 82 192 92C192 102 174 106 150 106C126 106 108 102 108 92Z'],
      ['f', 0.3, 'M108 92C108 82 126 76 150 76C174 76 192 82 192 92C192 102 174 106 150 106C126 106 108 102 108 92Z'],
      ['f', 1, 'M150 74C136 60 136 38 150 18C164 38 164 60 150 74Z'],
      ['f', 0.7, 'M144 74C122 72 108 58 104 36C124 38 140 52 144 74Z'],
      ['f', 0.7, 'M156 74C178 72 192 58 196 36C176 38 160 52 156 74Z'],
      ['f', 0.45, 'M138 76C118 82 98 76 84 60C102 52 124 58 138 76Z'],
      ['f', 0.45, 'M162 76C182 82 202 76 216 60C198 52 176 58 162 76Z']
    ] },
    espatula: { v: [160, 210], p: [
      ['f', 0.5, 'M118 12C126 7 137 9 142 17C147 25 145 36 137 41L76 146L46 128Z'],
      ['f', 1, 'M88 74C96 80 102 88 112 85L72 154C62 172 44 180 30 172C16 164 14 146 24 130L58 70C66 82 78 66 88 74Z'],
      ['f', 1, 'M34 180C40 188 44 193 44 199C44 205 40 209 34 209C28 209 24 205 24 199C24 193 28 188 34 180Z']
    ] },
    contagotas: { v: [160, 210], p: [
      ['f', 1, 'M22 16C34 2 56 4 66 18L82 42L46 68L28 44C22 36 16 24 22 16Z'],
      ['f', 0.8, 'M40 70L84 38L94 52L50 84Z'],
      ['f', 0.5, 'M58 84L88 62L128 146L130 166L112 158Z'],
      ['f', 1, 'M134 172C141 182 146 189 146 196C146 203 141 208 134 208C127 208 122 203 122 196C122 189 127 182 134 172Z']
    ] },
    galho: { v: [120, 60], p: [
      ['s', 2, 'M4 54Q58 52 112 16'],
      ['f', 0.9, 'M30 51C26 40 30 31 39 26C43 36 40 45 30 51ZM54 45C50 33 54 23 63 17C68 28 65 38 54 45ZM79 34C76 23 80 14 89 9C93 19 90 28 79 34ZM44 50C53 45 63 47 69 55C59 59 50 58 44 50ZM70 42C79 36 89 37 96 44C87 49 77 49 70 42ZM112 16C104 13 101 8 102 1C110 3 113 8 112 16Z']
    ] },
    lotus: { v: [120, 60], p: [
      ['f', 0.95, 'M60 6C71 18 74 34 60 52C46 34 49 18 60 6Z'],
      ['f', 0.6, 'M36 15C49 20 55 34 56 52C40 48 32 33 36 15ZM84 15C71 20 65 34 64 52C80 48 88 33 84 15Z'],
      ['f', 0.4, 'M14 30C30 29 44 38 51 53C33 57 19 47 14 30ZM106 30C90 29 76 38 69 53C87 57 101 47 106 30Z']
    ] }
  };

  // Ícone pequeno do título "Serviços" (modelo Requinte)
  const TRACO = '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">';
  const ICONES = {
    cilios: '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3.5 9.5q8.5 8 17 0"/><path d="M6 12.2 4.3 14.8M9 13.8l-.9 3M12 14.4v3.2M15 13.8l.9 3M18 12.2l1.7 2.6"/></g>',
    depilacao: TRACO + '<path d="M12 3c3.5 4.2 5.5 7.6 5.5 10.4a5.5 5.5 0 0 1-11 0C6.5 10.6 8.5 7.2 12 3z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4"/></g>',
    estetica: TRACO + '<path d="M12 20.5c0-6 0-9 0-13"/><path d="M12 13c-4.5.3-7-2-7.5-6.5C9 6.3 11.7 8.5 12 13z"/><path d="M12 10.5c.2-4.2 2.6-6.4 7.5-6.5 0 4.6-2.6 7-7.5 6.5z"/></g>'
  };

  // ---------------------------------------------------------------
  // 3. Funções
  // ---------------------------------------------------------------
  const LISTA = Object.keys(NICHOS);
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const valido = k => LISTA.indexOf(k) >= 0;
  const de = k => NICHOS[valido(k) ? k : 'cilios'];

  /** Nicho de quem ainda não escolheu, pelos serviços (a mesma conta do servidor, seção 22). Sem pista: ''. */
  function inferir(servicos) {
    const p = { cilios: 0, depilacao: 0, estetica: 0 };
    (servicos || []).forEach(s => {
      const t = norm((s.categoria || '') + ' ' + s.nome);
      if (/sobrancelh|cilio|lash|brow|henna/.test(t)) p.cilios++;
      else if (/depila|epila|\bcera\b|laser|axila|virilha|buco/.test(t)) p.depilacao++;
      else if (/estetic|facial|corporal|pele|peeling|microagulh|drenagem|massage|radiofrequ/.test(t)) p.estetica++;
    });
    return p.depilacao > p.cilios && p.depilacao >= p.estetica ? 'depilacao' : p.estetica > p.cilios ? 'estetica' : p.cilios ? 'cilios' : '';
  }

  /** <svg> de um desenho, na cor do texto em volta. */
  function svg(nome) {
    const d = DESENHOS[nome]; if (!d) return '';
    return '<svg viewBox="0 0 ' + d.v[0] + ' ' + d.v[1] + '" aria-hidden="true">' + d.p.map(p => p[0] === 's'
      ? '<path d="' + p[2] + '" fill="none" stroke="currentColor" stroke-width="' + p[1] + '" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="' + p[2] + '" fill="currentColor"' + (p[1] < 1 ? ' opacity="' + p[1] + '"' : '') + '/>').join('') + '</svg>';
  }
  /** O mesmo desenho numa arte (canvas), com o centro em cx, cy e a largura w. Usado pelo painel/artes.js. */
  function pintar(g, nome, cx, cy, w, cor) {
    const d = DESENHOS[nome] || DESENHOS.folhas, k = w / d.v[0];
    g.save(); g.translate(cx - w / 2, cy - d.v[1] * k / 2); g.scale(k, k);
    g.strokeStyle = g.fillStyle = cor; g.lineCap = g.lineJoin = 'round';
    const base = g.globalAlpha;
    d.p.forEach(p => { const c = new Path2D(p[2]); if (p[0] === 's') { g.lineWidth = p[1]; g.stroke(c); } else { g.globalAlpha = base * p[1]; g.fill(c); g.globalAlpha = base; } });
    g.restore();
  }

  /** Qual desenho combina com um serviço de depilação ou de estética. */
  function desenhoDoServico(nicho, s) {
    const n = norm(s.nome), t = norm((s.categoria || '') + ' ' + s.nome);
    if (nicho === 'depilacao') {
      if (/laser|luz pulsada/.test(t)) return 'laser';
      if (/peito|abdomen|ombro/.test(n) || (s.publico === 'masculino' && /costas|barriga|lombar|braco/.test(n))) return 'torso';
      if (/perna|coxa|\bpes?\b|gluteo/.test(n)) return 'perna';
      if (/buco|queixo|rosto|labi|linha|facial/.test(n) && s.publico !== 'masculino') return 'labios';
      if (/axila|braco|mao|costas|barriga|lombar/.test(n)) return 'folhas';
      return 'cera';
    }
    if (/massage|drenage|pedra|reflexo|ventosa|relax|pos-op/.test(n)) return 'pedras';
    if (/radiofrequ|laser|\bled\b|criolip|ultrass|jato/.test(n)) return 'laser';
    if (/peeling|agulh|hidrata|serum|vitamina/.test(n)) return 'serum';
    if (/mascara|esfolia|argila|banho/.test(n)) return 'mascara';
    if (/limpeza|facial|pele|rosto|dermaplan|revitaliza/.test(n)) return 'rosto';
    return /massage/.test(t) ? 'pedras' : /corpo/.test(t) ? 'folhas' : 'serum';
  }

  /** Desenho do topo do site (no lugar da foto) e o de cada serviço. */
  const principal = nicho => valido(nicho) && nicho !== 'cilios' ? svg(DESENHO_TOPO[nicho]) : window.LumiSite.svgCilios();
  const DESENHO_TOPO = { depilacao: 'cera', estetica: 'rosto' };
  function doServico(nicho, s) {
    if (valido(nicho) && nicho !== 'cilios') return svg(desenhoDoServico(nicho, s));
    return window.LumiSite.ehSobrancelha(s) ? window.LumiSite.svgSobrancelha() : window.LumiSite.svgCilios();
  }
  /** As duas peças que flutuam no Luxo e no Moderno (nos cílios: a pinça e os cílios). */
  const PINCA = '<svg viewBox="0 0 160 210"><g fill="currentColor"><path d="M20 10 L34 6 L150 196 L140 202Z"/><path d="M40 4 L54 8 L148 200 L140 202Z" opacity=".75"/><rect x="18" y="0" width="40" height="14" rx="7"/></g></svg>';
  const flutuantes = nicho => nicho === 'depilacao' ? [svg('espatula'), svg('folhas')] : nicho === 'estetica' ? [svg('contagotas'), svg('folhas')] : [PINCA, window.LumiSite.svgCilios()];

  /** Frases do modelo para este nicho. */
  const textos = (nicho, modelo) => de(nicho).site[modelo] || {};
  /** "Pele, *no horário certo*." → HTML com a parte marcada em itálico. */
  const comDestaque = t => String(t || '').replace(/\*([^*]+)\*/, '<em>$1</em>');

  // Público de cada serviço (só na depilação)
  const PUBLICOS = { feminino: 'Feminino', masculino: 'Masculino', ambos: 'Feminino e masculino' };
  /** Etiqueta "Feminino" ou "Masculino" do serviço no site. Só aparece se o studio atende os dois. */
  function etiqueta(estudio, s) {
    if (!estudio || estudio.nicho !== 'depilacao' || (estudio.publicos || []).length < 2 || (s.publico !== 'feminino' && s.publico !== 'masculino')) return '';
    if (!document.getElementById('lumiPubCss')) {
      const st = document.createElement('style'); st.id = 'lumiPubCss';
      st.textContent = '.lumi-pub{display:inline-block;margin-left:8px;padding:.32em .7em .3em;border:1px solid currentColor;border-radius:99px;font:600 11px/1 system-ui,sans-serif;letter-spacing:.02em;vertical-align:middle;white-space:nowrap;opacity:.72;text-transform:none}';
      document.head.appendChild(st);
    }
    return '<small class="lumi-pub">' + PUBLICOS[s.publico] + '</small>';
  }

  return { LISTA, NICHOS, DESENHOS, ICONES, PUBLICOS, valido, de, inferir, svg, pintar, desenhoDoServico, principal, doServico, flutuantes, textos, comDestaque, etiqueta };
})();
