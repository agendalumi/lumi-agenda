/**
 * LUMI AGENDA – servicos-ia.js
 * Cadastro de vários serviços de uma vez, pela foto da tabela de preços.
 *
 * A inteligência artificial fica FORA do Lumi (ChatGPT, Gemini ou outra, na
 * conta da própria dona). Este arquivo só tem duas coisas:
 *   LumiServicosIA.comando(ramos, comPublico) → o texto que ela copia e manda junto com a foto
 *                                        (comPublico: depilação feminina e masculina, pede uma coluna a mais)
 *   LumiServicosIA.ler(texto, catalogo)  → transforma a resposta colada em lista de serviços
 *
 * Ele não fala com o servidor e não mexe na tela. As telas ficam no painel.js
 * (perguntas "svIa" e "svIaConf").
 */
(function () {
  'use strict';

  const MAX_SERVICOS = 100;
  const FIM_DO_COMANDO = 'Agora leia a imagem e responda só com a lista.';

  // ---------------------------------------------------------------
  // 1. O comando que a dona copia
  // ---------------------------------------------------------------
  function comando(ramos, comPublico) {
    const exemplo = ramos.indexOf('Cílios') >= 0 ? 'Volume russo - manutenção' : /depila/i.test(ramos.join()) ? 'Perna inteira - laser' : 'Peeling - rosto e pescoço';
    return [
      'Estou enviando a foto (ou o PDF) da tabela de preços do meu studio de beleza. Transcreva TODOS os serviços que aparecem nela para eu colar no meu sistema de agendamento.',
      '',
      'Responda somente com a lista, dentro de um bloco de código, sem nenhum texto antes ou depois. Um serviço por linha, com ' + (comPublico ? 5 : 4) + ' informações separadas por uma barra vertical, nesta ordem:',
      '',
      'Nome do serviço | preço | minutos | categoria' + (comPublico ? ' | público' : ''),
      '',
      'Regras:',
      '1. Nome: copie como está na imagem, com letras maiúsculas só no começo. Máximo de 60 letras. Se o nome depender do título da seção, junte os dois (exemplo: "' + exemplo + '").',
      '2. Preço: só o número, com vírgula nos centavos (exemplo: 120,00). Não escreva R$.',
      '3. Se houver mais de um preço porque são opções diferentes (aplicação e manutenção, tamanhos, regiões), faça uma linha para cada opção.',
      '4. Se houver preço no Pix ou à vista e preço no cartão, use o do Pix ou à vista. Se estiver "a partir de", use esse valor.',
      '5. Minutos: a duração do serviço, só em minutos (1h30 vira 90). Se a duração não aparecer na imagem, escreva 0. Não invente.',
      '6. Se não conseguir ler um preço, ou se ele não aparecer, escreva ? no lugar. Não invente.',
      '7. Categoria: escolha uma destas: ' + ramos.concat(['Outros']).join(', ') + '.',
      '8. Não repita serviços e não inclua telefone, endereço, horários ou avisos.'
    ].concat(comPublico ? ['9. Público: escreva feminino, masculino ou os dois. Se a tabela tiver preço de mulher e preço de homem para a mesma região, faça uma linha para cada um, com o mesmo nome.'] : [], [
      '',
      FIM_DO_COMANDO
    ]).join('\n');
  }

  // ---------------------------------------------------------------
  // 2. Ajudas de leitura
  // ---------------------------------------------------------------
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const limpar = t => String(t || '').replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
  const limparNome = t => limpar(t).replace(/^(?:[-*•·–—]\s+|\d{1,3}\s*[.)]\s+)+/, '').replace(/[\s.:;,–—-]+$/, '').slice(0, 60).trim();

  /** "R$ 1.200,50", "120.00", "a partir de 80" → 1200.5, 120, 80. Sem número (ou zero) → null. */
  function lerValor(t) {
    const m = String(t || '').match(/\d[\d.,]*/);
    if (!m) return null;
    let n = m[0].replace(/[.,]+$/, '');
    if (n.indexOf(',') >= 0 && n.lastIndexOf(',') > n.lastIndexOf('.')) n = n.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(n)) n = n.replace(/\./g, '');
    else n = n.replace(/,/g, '');
    const v = Math.round(Number(n) * 100) / 100;
    return isFinite(v) && v > 0 ? v : null;
  }

  /** "90", "90 min", "1h30", "2 horas", "1:30" → minutos. Fora de 5 a 600 → 0 (não veio). */
  function lerMinutos(t) {
    const s = norm(t);
    let min = 0, m;
    if ((m = s.match(/(\d+(?:[.,]\d+)?)\s*h(?:oras?|rs?|s)?(?:\s*e?\s*(\d{1,2}|meia))?/))) {
      min = parseFloat(m[1].replace(',', '.')) * 60 + (m[2] === 'meia' ? 30 : Number(m[2] || 0));
    } else if ((m = s.match(/\b(\d{1,2}):(\d{2})\b/))) min = Number(m[1]) * 60 + Number(m[2]);
    else if ((m = s.match(/\d+/))) min = Number(m[0]);
    min = Math.round(min);
    return min >= 5 && min <= 600 ? min : 0;
  }

  /** "feminino", "masculino", "os dois" → feminino, masculino, ambos. Não veio → ''. */
  function lerPublico(t) {
    const n = norm(t), f = /femin|mulher|\bfem\b/.test(n), m = /masc|homem|homens/.test(n);
    return (f && m) || /ambos|dois|unissex/.test(n) ? 'ambos' : f ? 'feminino' : m ? 'masculino' : '';
  }

  /** Serviço do catálogo mais parecido com o nome (para sugerir o tempo e a categoria). */
  function parecido(nome, ramo, catalogo) {
    const palavras = t => norm(t).split(/[^a-z0-9]+/).filter(p => p.length > 2 && ['com', 'sem', 'para', 'dos', 'das'].indexOf(p) < 0);
    const alvo = palavras(nome);
    let melhor = null, nota = 0;
    catalogo.forEach(c => {
      if (ramo && c[0] !== ramo) return;
      c[2].forEach(s => {
        const ps = palavras(s[0]), iguais = ps.filter(p => alvo.indexOf(p) >= 0).length;
        const n = norm(s[0]) === norm(nome) ? 9 : iguais / Math.max(ps.length, alvo.length);
        if (n > nota) { nota = n; melhor = { ramo: c[0], min: s[1], para: s[2] || '' }; }
      });
    });
    return nota >= 0.4 ? melhor : null;
  }

  // ---------------------------------------------------------------
  // 3. Leitura da resposta
  // ---------------------------------------------------------------
  const TITULOS = { nome: /^(nome|servico|servicos|procedimento|nome do servico)$/, preco: /^(preco|valor|precos|valores)\b/, min: /^(minutos|min|tempo|duracao)\b/, cat: /^(categoria|ramo|tipo)$/, pub: /^(publico|sexo|genero|para quem)$/ };

  function colunasDoTitulo(cel) {
    const r = {};
    cel.forEach((c, i) => { const n = norm(limpar(c)); Object.keys(TITULOS).forEach(k => { if (r[k] == null && TITULOS[k].test(n)) r[k] = i; }); });
    return r.nome != null && r.preco != null ? r : null;
  }

  /** Linhas separadas por barra (o formato pedido) ou por tabulação (tabela copiada da tela da IA). */
  function lerTabela(linhas) {
    const r = [];
    let col = null;
    linhas.forEach(l => {
      const sep = l.indexOf('|') >= 0 ? '|' : l.indexOf('\t') >= 0 ? '\t' : '';
      if (!sep) return;
      let cel = l.trim().split(sep).map(limpar);
      if (sep === '|') { if (cel[0] === '') cel.shift(); if (cel[cel.length - 1] === '') cel.pop(); }
      if (cel.length < 2 || cel.every(c => /^[:\s-]*$/.test(c))) return;
      const tit = colunasDoTitulo(cel);
      if (tit) { col = tit; return; }
      if (!col && /^\d{1,3}[.)]?$/.test(cel[0]) && cel.length > 2) cel = cel.slice(1);   // linha numerada
      const c = col || { nome: 0, preco: 1, min: 2, cat: 3, pub: 4 };
      r.push({ nome: cel[c.nome], preco: cel[c.preco], min: c.min != null ? cel[c.min] : '', cat: c.cat != null ? cel[c.cat] : '', pub: c.pub != null ? cel[c.pub] : '' });
    });
    return r;
  }

  /** Plano B: a IA não respeitou o formato e mandou "Design com henna - R$ 45,00 (40 min)". */
  function lerTextoSolto(linhas, ramos) {
    const r = [];
    let cat = '';
    linhas.forEach(l => {
      const t = limpar(l.replace(/^#+\s*/, ''));
      const ramo = ramos.find(x => norm(x) === norm(t.replace(/[:\s]+$/, '')));
      if (ramo) { cat = ramo; return; }
      const tempo = t.match(/\(?\b(?:\d+(?:[.,]\d+)?\s*h(?:oras?|rs?|s)?\b(?:\s*e?\s*(?:\d{1,2}|meia)(?:\s*min(?:utos?)?)?)?|\d+\s*h\s*\d{1,2}(?:\s*min)?|\d+\s*min(?:utos?)?)\b\)?/i);
      const semTempo = tempo ? t.replace(tempo[0], ' ') : t;
      const p = semTempo.match(/R\$\s*\d[\d.,]*/i) || semTempo.match(/\b\d[\d.]*,\d{2}\b/) || semTempo.match(/(?:[-–—:.=]|\s)\s*\d[\d.,]*\s*(?:reais)?\s*$/i);
      if (!p) return;
      const nome = semTempo.slice(0, p.index).replace(/\(?\s*a partir de\s*$/i, '');
      if (/[a-zà-ú]{3}/i.test(nome)) r.push({ nome: nome, preco: p[0], min: tempo ? tempo[0] : '', cat: cat });
    });
    return r;
  }

  /**
   * Lê a resposta colada. Devolve { itens, erro }.
   * Cada item: { nome, categoria, preco ('' se não veio), duracao_min, tempoSugerido, publico ('' se não veio), para }.
   * para = público sugerido pelo catálogo da depilação: 'f', 'm', 'fm' ou ''.
   */
  function ler(texto, catalogo) {
    let t = String(texto || '').replace(/\r/g, '').replace(/\u00a0/g, ' ');
    if (!t.trim()) return { itens: [], erro: 'Cole aqui a resposta da inteligência artificial.' };
    // Copiou a conversa inteira? Vale só o que veio depois do comando.
    const fim = t.lastIndexOf(FIM_DO_COMANDO);
    if (fim >= 0) {
      t = t.slice(fim + FIM_DO_COMANDO.length);
      if (!t.trim()) return { itens: [], erro: 'Você colou o comando. Mande ele para a inteligência artificial junto com a foto e cole aqui a resposta que ela der.' };
    }
    const ramos = catalogo.map(c => c[0]), linhas = t.split('\n').filter(l => l.trim() && !/^\s*```/.test(l));
    let brutos = lerTabela(linhas);
    if (!brutos.length) brutos = lerTextoSolto(linhas, ramos);

    const vistos = {}, itens = [];
    brutos.forEach(b => {
      let nome = limparNome(b.nome);
      if (!/[a-zà-ú]/i.test(nome)) return;
      if (nome.length > 3 && nome === nome.toUpperCase()) nome = nome.charAt(0) + nome.slice(1).toLowerCase();
      const preco = lerValor(b.preco), publico = lerPublico(b.pub), chave = norm(nome) + '|' + preco + '|' + publico;
      if (vistos[chave]) return;
      vistos[chave] = true;
      const ramo = ramos.find(x => norm(x) === norm(b.cat)) || '';
      const sug = parecido(nome, ramo, catalogo) || (ramo ? null : parecido(nome, '', catalogo));
      const min = lerMinutos(b.min);
      itens.push({ nome: nome, categoria: ramo || (sug && sug.ramo) || 'Outros', preco: preco == null ? '' : String(preco),
        duracao_min: String(min || (sug && sug.min) || 60), tempoSugerido: !min, publico: publico || lerPublico(nome), para: (sug && sug.para) || '' });
    });
    if (!itens.length) return { itens: [], erro: 'Não encontrei serviços nesse texto. Confira se você copiou a resposta inteira, com os nomes e os valores.' };
    return { itens: itens.slice(0, MAX_SERVICOS), erro: '' };
  }

  window.LumiServicosIA = { comando: comando, ler: ler };
})();
