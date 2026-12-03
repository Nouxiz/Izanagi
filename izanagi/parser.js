// Izanagi v4.7.1 — módulo de extração (puro, sem DOM, testável em Node).
// Carregado antes do content.js no mesmo mundo isolado: expõe self.JusParser.
(function (root) {
  'use strict';

  const U = 'A-ZÀ-ÖØ-Þ';
  const L = 'A-Za-zÀ-ÖØ-öø-ÿ';
  const LB = `(?<![${L}0-9])`; // "borda" à esquerda que entende acentos (\b do JS não entende)
  const NL = `(?![${L}])`; // "borda" à direita

  // ---------- utilitários ----------
  function normalizar(s) {
    return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function compactar(s) {
    return (s || '').replace(/\s+/g, ' ').trim();
  }
  function digitos(s) {
    return String(s || '').replace(/\D/g, '');
  }
  function hashTexto(s) {
    const str = String(s || '');
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return h + ':' + str.length;
  }
  function contexto(texto, i) {
    return compactar(texto.slice(Math.max(0, i - 80), i + 100));
  }

  // ---------- validadores ----------
  function validarCPF(v) {
    const n = digitos(v);
    if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false;
    const dig = (len) => {
      let s = 0;
      for (let i = 0; i < len; i++) s += Number(n[i]) * (len + 1 - i);
      const r = (s * 10) % 11;
      return r === 10 ? 0 : r;
    };
    return dig(9) === Number(n[9]) && dig(10) === Number(n[10]);
  }

  function validarCNPJ(v) {
    const n = digitos(v);
    if (n.length !== 14 || /^(\d)\1{13}$/.test(n)) return false;
    const calc = (len) => {
      let s = 0;
      let p = len - 7;
      for (let i = 0; i < len; i++) {
        s += Number(n[i]) * p--;
        if (p < 2) p = 9;
      }
      const r = s % 11;
      return r < 2 ? 0 : 11 - r;
    };
    return calc(12) === Number(n[12]) && calc(13) === Number(n[13]);
  }

  const ANO_MAX_CNJ = new Date().getFullYear() + 1;
  // Numeração única CNJ (Res. 65): NNNNNNN-DD.AAAA.J.TR.OOOO, validada por módulo 97 + faixa plausível de J e ano.
  function validarCNJ(v) {
    const d = digitos(v);
    if (d.length !== 20) return false;
    const j = Number(d[13]);
    const ano = Number(d.slice(9, 13));
    if (j < 1 || j > 9 || ano < 1970 || ano > ANO_MAX_CNJ) return false;
    const s = d.slice(0, 7) + d.slice(9) + d.slice(7, 9);
    let r = 0;
    for (const c of s) r = (r * 10 + Number(c)) % 97;
    return r === 1;
  }
  function formatarCNJ(d) {
    return `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d[13]}.${d.slice(14, 16)}.${d.slice(16)}`;
  }
  function acharProcesso(s) {
    if (!s) return null;
    const fmt = /(?<!\d)\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}(?!\d)/g;
    let m;
    while ((m = fmt.exec(s))) if (validarCNJ(m[0])) return m[0];
    const plano = /(?<!\d)\d{20}(?!\d)/g;
    while ((m = plano.exec(s))) if (validarCNJ(m[0])) return formatarCNJ(m[0]);
    return null;
  }

  function formatarCPF(n) {
    return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`;
  }
  function formatarCNPJ(n) {
    return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`;
  }

  // ---------- nomes de pessoas ----------
  const STOP = new Set([
    'rg', 'cpf', 'cnpj', 'residente', 'residentes', 'domiciliado', 'domiciliada', 'nascido', 'nascida',
    'solteiro', 'solteira', 'casado', 'casada', 'divorciado', 'divorciada', 'viuvo', 'viuva', 'bairro',
    'cidade', 'endereco', 'cep', 'telefone', 'tel', 'celular', 'doc', 'documento', 'processo', 'portador',
    'portadora', 'brasileiro', 'brasileira', 'natural', 'naturalidade', 'escolaridade', 'cor', 'raca',
    'situacao', 'grau', 'local', 'tipo', 'carteira', 'reclamante', 'reclamada', 'reclamado',
    'inscrito', 'inscrita', 'profissao', 'data', 'nascimento', 'sexo', 'estado', 'civil', 'email',
    'filiacao', 'pai', 'mae', 'genitor', 'genitora', 'genitores', 'sob', 'nacionalidade', 'ocupacao',
    'requerente', 'requerido', 'autor', 'autora', 'reu', 'executado', 'executada', 'vitima', 'advogado',
    'advogada', 'oab', 'consta', 'informado', 'informada', 'declarado', 'declarada', 'ignorado', 'ignorada',
    'ignorados', 'desconhecido', 'desconhecida', 'desconhecidos', 'ausente', 'falecido', 'falecida',
    'falecidos', 'inexistente', 'ctps', 'pis', 'pasep', 'titulo', 'eleitor', 'cnh', 'com', 'sem', 'que',
    'onde', 'cujo', 'cuja', 'titular', 'expedicao', 'emissao', 'orgao', 'ssp', 'detran', 'uf', 'impubere'
  ]);
  const RESERVADAS = [
    'perfil', 'caixa postal', 'sair', 'acessibilidade', 'movimentacoes', 'peticoes', 'data tipo', 'cda valor',
    'conciliacao', 'superendividamento', 'intermediaria', 'conferencia', 'documento digital', 'eletronico',
    'peticionamento', 'colegio recursal', 'custas finais', 'cadastro', 'inicial', 'apenso', 'sprocesso',
    'bacen jud', 'bacenjud', 'infojud', 'renajud', 'siel', 'intime se', 'advogados', 'edital', 'citacao',
    'prazo', 'juizo', 'cartorio', 'vara', 'despacho', 'decisao', 'sentenca', 'tribunal', 'justica', 'comarca',
    'forum', 'foro', 'ministerio publico', 'defensoria', 'procuradoria', 'secretaria', 'prefeitura', 'ltda',
    'eireli', 'nao consta', 'nao informado', 'nao informada', 'nao declarado', 'sem informacao', 'em branco',
    'pessoa fisica', 'pessoa juridica', 'parte autora', 'parte re', 'polo ativo', 'polo passivo',
    'parte interessada', 'nome social', 'pais desconhecidos', 'pais ignorados', 'pais falecidos',
    'segue anexo', 'vide anexo', 'vide autos', 'vide folhas', 'em sigilo', 'sem registro', 'nada consta',
    'conselho tutelar', 'assistente social', 'policial militar', 'policial civil', 'guarda municipal',
    'oficial de justica', 'delegado de policia', 'promotor de justica', 'juiz de direito', 'juiz federal',
    'juiz substituto', 'juiz do trabalho', 'defensor publico', 'curador especial', 'menor infrator', 'menor impubere',
    'parto suposto', 'maternidade', 'registro civil', 'registros', 'tabela de temporalidade',
    'posto de saude', 'casa de detencao', 'casa de custodia'
  ];
  function chaveTokens(s) {
    return ' ' + normalizar(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  }
  function contemReservada(s, lista) {
    const t = chaveTokens(s);
    return (lista || RESERVADAS).some((p) => t.includes(' ' + p + ' '));
  }
  function titulo(n) {
    return n
      .toLowerCase()
      .split(' ')
      .map((w, i) => (i > 0 && /^(d[aeo]s?|di|del|van|von|e)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
      .map((w) => w.replace(/(['’])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()))
      .join(' ');
  }
  const RE_SOBRENOME_E = /^(?:silva|souza|sousa|santos|costa|lima|oliveira|almeida|pereira|ferreira|melo|mello|mota|motta|cunha|ribeiro|carvalho|gomes|martins|rocha|dias|nunes|mendes|araujo|cardoso|teixeira|correia|monteiro|moreira|vieira|castro|campos|barros|freitas|barbosa|pinto|moura|cavalcanti|ramos|lopes|siqueira|borges|andrade|machado|tavares|batista|duarte|nogueira|brito|guimaraes|fonseca|vasconcelos|medeiros|azevedo|farias|paiva|pinheiro|rezende|resende|bastos|coutinho|miranda|maciel|neves|queiroz|sales|salles|coelho|viana|amaral|bezerra|chaves|cordeiro|garcia|leite|macedo|matos|mattos|morais|moraes|nascimento|pacheco|peixoto|prado|rodrigues|sampaio|santana|soares|torres|valente|xavier)\b/i;

  function limparNome(raw) {
    if (!raw) return '';
    // Corta na primeira quebra de linha, vírgula, ponto e vírgula, parênteses, barra, rótulos de seção ou "filho(a) de" (preservando sufixo "Filho")
    let primeiraLinha = String(raw).split(/[\r\n,;|()/]+|\bfilh[oa](?:\s*\([oa]\))?\s+de\b|\boutros\s+dados\b|\bdados\s+d[ao]s?\s+(?:partes?|processo)\b/i)[0];
    // Se houver " e " separando dois nomes completos (ex.: "MARIA DA SILVA e JOÃO DA SILVA"), mantém só o primeiro — preservando sobrenomes compostos ("de Souza e Silva Santos")
    const mSplitE = /\s+[eE]\s+(?:([dD][eE])\s+)?(?=[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿA-ZÀ-ÖØ-Þ]{2,}\s+[A-ZÀ-ÖØ-Þ])/.exec(primeiraLinha);
    if (mSplitE) {
      const dirE = primeiraLinha.slice(mSplitE.index + mSplitE[0].length);
      if (mSplitE[1] || !RE_SOBRENOME_E.test(normalizar(dirE))) {
        primeiraLinha = primeiraLinha.slice(0, mSplitE.index);
      }
    }
    const out = [];
    for (const t of compactar(primeiraLinha).split(' ')) {
      const limpo = normalizar(t).replace(/[^a-z]/g, '');
      if (!limpo) continue;
      if (STOP.has(limpo)) break;
      out.push(t.replace(/\.$/, ''));
    }
    while (out.length && /^(d[aeo]s?|di|e|nao|sem)$/i.test(normalizar(out[out.length - 1]))) out.pop();
    while (out.length && /^(d[aeo]s?|di|e|nao|sem)$/i.test(normalizar(out[0]))) out.shift();
    const nome = out.join(' ').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ'’\- ]/g, '').replace(/\s+/g, ' ').trim();
    if (nome.length < 5 || nome.length > 75) return '';
    const partes = nome.split(' ');
    if (partes.length < 2) return '';
    if (contemReservada(nome)) return '';
    // Rejeita trechos narrativos (verbos, pronomes, artigos ou advérbios que nunca fazem parte de nome próprio)
    if (/\b(?:nao|nunca|jamais|sempre|depois|apos|antes|quando|enquanto|porque|pois|entao|assim|tambem|ainda|apenas|somente|sobre|contra|entre|para|pelo|pela|pelos|pelas|isso|isto|aquilo|ele|ela|eles|elas|dele|dela|deles|delas|lhe|lhes|nos|vos|meu|minha|seu|sua|nosso|nossa|esse|essa|este|esta|aquele|aquela|os|as|um|uma|uns|umas|ao|aos|no|na|nas|num|numa|sabe|sabia|disse|afirmou|relatou|relataram|declarou|contou|informou|negou|confirmou|chorando|gritando|correndo|saiu|sairam|entrou|entrarem|chegou|chegaram|ficou|ficaram|voltou|voltaram|foram|foi|eram|era|estao|estava|estavam|haviam|havia|tinha|tinham|queriam|queria|conheceram|conhecia|morava|residia|trabalhava|levado|levada|posto|vizinha|vizinho|testemunha|delegacia|policia|viatura|fato|fatos|crime|morte|vitima|acusado|reu|autor|autora|amigos|amigo|amiga|infancia|namoro|residencia|pericia|laudo|sentenca|decisao|despacho)\b/i.test(normalizar(nome))) {
      return '';
    }
    if (/^(?:o|a)\s+/i.test(normalizar(nome))) return '';
    return titulo(nome);
  }

  // Aceita nomes em CAIXA ALTA, Title Case ou minúsculas quando precedidos de rótulo explícito (inclui inicial "S." e partículas "de la"/"e")
  const PALAVRA_CAP = `[${U}](?:[${L}'’\\-]+|\\.)?`;
  const PALAVRA_ANY = `[${L}](?:[${L}'’\\-]+|\\.)?`;
  const PART_NOME = `(?:d[aeo]s?(?:[ \\t\\u00a0]+la)?|di|del|van|von|e)`;
  const NOME_INI_CAP = new RegExp(`^${PALAVRA_CAP}(?:[ \\t\\u00a0]+(?:${PART_NOME}[ \\t\\u00a0]+)?${PALAVRA_CAP}){1,9}`);
  const NOME_INI_ANY = new RegExp(`^${PALAVRA_ANY}(?:[ \\t\\u00a0]+(?:${PART_NOME}[ \\t\\u00a0]+)?${PALAVRA_ANY}){1,9}`);
  const NOME_FIL = new RegExp(`^${PALAVRA_CAP}(?:[ \\t\\u00a0]+(?:${PART_NOME}[ \\t\\u00a0]+)?${PALAVRA_CAP}){1,12}`);
  const NOME_FIL_ANY = new RegExp(`^${PALAVRA_ANY}(?:[ \\t\\u00a0]+(?:${PART_NOME}[ \\t\\u00a0]+)?${PALAVRA_ANY}){1,12}`);

  const SEP_FORTE = /^[ \t\r\n]*(?:[:\-–=]|[ \t\u00a0]{2,}|\r?\n)[ \t\r\n]*/;
  const SEP_FORTE_SP = /^[ \t\r\n]*(?:[:\-–=]|[ \t\u00a0]+|\r?\n)[ \t\r\n]*/;
  const SEP_FRACO = SEP_FORTE;

  const ALVO = '(?:autor[a]?|r[eé]u|r[eé]|executad[oa]|exequente|requerid[oa]|requerente|reclamante|reclamad[oa]|v[ií]tima|ofendid[oa]|indiciad[oa]|acusad[oa]|denunciad[oa]|querelad[oa]|apenad[oa]|sentenciad[oa]|flagrantead[oa]|menor|benefici[aá]ri[oa]|parte|pesquisad[oa]|investigad[oa]|embargante|embargad[oa]|apelante|apelad[oa]|agravante|agravad[oa]|impetrante|impetrad[oa]|paciente|detent[oa]|pres[oa]|perit[oa]|testemunha)';
  const RE_MAE_FORTE = new RegExp(
    `${LB}(?:nome\\s+(?:da\\s+)?m[aã]e|m[aã]e\\s+d[oa]s?\\s+${ALVO}|genitora|filia[cç][aã]o\\s+materna|ascendente\\s+materna|m[aã]e\\s*\\(genitora\\))${NL}`,
    'gi'
  );
  const RE_MAE_FRACO = new RegExp(`${LB}m[aã]e${NL}`, 'gi');
  const RE_PAI_FORTE = new RegExp(
    `${LB}(?:nome\\s+(?:do\\s+)?pai|pai\\s+d[oa]s?\\s+${ALVO}|genitor|filia[cç][aã]o\\s+paterna|ascendente\\s+paterno|pai\\s*\\(genitor\\))${NL}`,
    'gi'
  );
  const RE_PAI_FRACO = new RegExp(`${LB}pai${NL}`, 'gi');
  const RE_FILIACAO = new RegExp(
    `${LB}(?:(?:filia[cç][aã]o|genitores)(?=[ \\t\\r\\n]*[:\\-–=]|[ \\t\\u00a0]{2,}|\\r?\\n|[ \\t\\u00a0]+[${U}]{2,})|filh[oa](?:\\s*\\([oa]\\))?\\s+de(?=[ \\t\\r\\n]*[:\\-–=]|[ \\t\\u00a0\\r\\n]+))${NL}`,
    'gi'
  );

  const RE_ROTULO_CAMPO_FIL = /^(?:advogad[oa](?:\s+d?[oa]?\s*\w+)?|oab|procurador(?:a)?|defensor(?:a)?|promotor(?:a)?|juiz(?:a)?(?:\s+(?:substitut[oa]|do\s+trabalho))?|classe|assunto|vara|foro|comarca|processo|autor(?:a)?|r[eé]u|reclamante|reclamad[oa]|parte|v[ií]tima|cpf|cnpj|r\.?g\.?|endere[cç]o|telefone|tel\.?|celular|e-?mail|naturalidade|escolaridade|cor(?:\s*\/\s*ra[cç]a)?|ra[cç]a|situa[cç][aã]o|grau|local|tipo|carteira|nome\s+social|outros\s+dados|dados\s+d[ao]s?|observa[cç]|data\s+d[ae]|valor\s+da|natureza|mat[eé]ria|origem|seg\.?\s*justi[cç]a)\b|^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s]{1,28}\s*:/i;
  const RE_PLACEHOLDER_FIL = /^(?:(?:pai|m[aã]e|genitor[a]?|pais)\s+)?(?:n[aã]o\s+(?:declarad[oa]|informad[oa]|consta|identificad[oa])|desconhecid[oa]s?|ignorad[oa]s?|falecid[oa]s?|sem\s+informa[cç][aã]o|ausente|inexistente|em\s+branco|[-–—.]{2,})/i;

  function acharRotulados(texto, re, sep, permitirMinusculo, saida) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(texto))) {
      if (!permitirMinusculo) {
        const antes = texto.slice(Math.max(0, m.index - 22), m.index);
        // Evita texto narrativo quebrado em linha ("disse que sua mãe\nMaria Clara foi...")
        if (/\b(?:sua|minha|nossa|da|do|de|pela|pelo|com\s+a|com\s+o|para\s+a|para\s+o|sobre\s+a|sobre\s+o|a|o)\s+$/i.test(antes)) continue;
      }
      const ini = m.index + m[0].length;
      const resto = texto.slice(ini, ini + 180);
      const s = resto.match(sep);
      if (!s) continue;
      // Evita capturar rótulo de outro campo quando o campo atual veio vazio em nova linha (com ou sem ":")
      let aposSep = resto.slice(s[0].length);
      if (/\r?\n/.test(s[0]) && RE_ROTULO_CAMPO_FIL.test(aposSep)) continue;
      if (/^(?:d[oa]s?|de)\b/i.test(aposSep) && (!permitirMinusculo || !/[:\-–=]/.test(s[0]))) continue;
      // Suporta nomes em CAIXA ALTA quebrados em 2 linhas (ex.: "MARIA\nAPARECIDA DA SILVA") sem engolir rótulos/placeholders
      const mQuebraCaps = /^([A-ZÀ-ÖØ-Þ'’-]{2,}(?:[ \t]+[A-ZÀ-ÖØ-Þ'’-]{1,}){0,2})[ \t]*\r?\n[ \t]*([A-ZÀ-ÖØ-Þ'’-]{2,}(?:[ \t]+[A-ZÀ-ÖØ-Þ'’-]{1,}){0,5})/.exec(aposSep);
      if (mQuebraCaps && !RE_ROTULO_CAMPO_FIL.test(mQuebraCaps[2]) && !RE_PLACEHOLDER_FIL.test(mQuebraCaps[1]) && !RE_PLACEHOLDER_FIL.test(mQuebraCaps[2])) {
        const comb = `${mQuebraCaps[1]} ${mQuebraCaps[2]}`;
        const nLin1 = limparNome(mQuebraCaps[1]);
        if (!nLin1) aposSep = comb + aposSep.slice(mQuebraCaps[0].length);
      }
      const nm = aposSep.match(permitirMinusculo ? NOME_INI_ANY : NOME_INI_CAP);
      if (!nm) continue;
      const nome = limparNome(nm[0]);
      if (nome) saida.push({ v: nome, ctx: contexto(texto, m.index) });
    }
  }

  const RE_CORTE_FIL = new RegExp(`[;()]+|(?<!\\b[${L}])\\.+|,(?!\\s*[eE]\\s+(?:[dD][eE]\\s+)?[${L}])`);
  const RE_SEP_E_DE_FIL = new RegExp(`(?:,?\\s+)[eE]\\s+[dD][eE]\\s+(?=[${L}][${L}'’\\-]*[ \\t\\u00a0]+(?:(?:d[aeo]s?|di|del|van|von)[ \\t\\u00a0]+)?[${L}])`, 'g');
  const RE_SEP_E_FIL_G = new RegExp(`(?:,?\\s+)[eE]\\s+(?:[dD][eE]\\s+)?(?=[${L}][${L}'’\\-]*[ \\t\\u00a0]+(?:(?:d[aeo]s?|di|del|van|von)[ \\t\\u00a0]+)?[${L}])`, 'g');

  function dividirPorEFil(trecho) {
    // 1. Prioriza separador explícito " e de " (não confunde com sobrenome composto "SOUZA E SILVA E DE MARIA COSTA")
    RE_SEP_E_DE_FIL.lastIndex = 0;
    let m, melhor = null;
    while ((m = RE_SEP_E_DE_FIL.exec(trecho))) melhor = m;
    if (melhor) {
      return [trecho.slice(0, melhor.index).trim(), trecho.slice(melhor.index + melhor[0].length).trim()];
    }
    // 2. Quando houver vários " e " (ex.: "JOAO DE SOUZA E SILVA E MARIA COSTA"), escolhe o último que gera lado esquerdo >= 2 tokens
    RE_SEP_E_FIL_G.lastIndex = 0;
    const cands = [];
    while ((m = RE_SEP_E_FIL_G.exec(trecho))) cands.push(m);
    for (let i = cands.length - 1; i >= 0; i--) {
      const esq = trecho.slice(0, cands[i].index).trim();
      const dir = trecho.slice(cands[i].index + cands[i][0].length).trim();
      if (esq.split(/\s+/).length >= 2 && dir.split(/\s+/).length >= 2) {
        return [esq, dir];
      }
    }
    return null;
  }

  function separarPaiEMae(bloco, ehProsa) {
    // Remove anotações parentéticas comuns entre os nomes dos pais (ex.: "(falecido)", "(in memoriam)") antes do corte em "("
    const blocoLimpo = String(bloco || '').replace(/\(\s*(?:falecid[oa]s?|in\s+memoriam|ausente|ignorad[oa]|desconhecid[oa])\s*\)/gi, ' ');
    if (ehProsa) {
      const plano = compactar(blocoLimpo.slice(0, 180));
      const trecho = plano.split(RE_CORTE_FIL)[0].trim();
      const parE = dividirPorEFil(trecho);
      if (parE) return parE;
      if (/\s*[\/|–]\s*|\s+-\s+/.test(trecho)) {
        const p = trecho.split(/\s*[\/|–]\s*|\s+-\s+/);
        if (p.length >= 2) return [p[0].trim(), p[1].trim()];
      }
      return [trecho];
    }
    const linhas = blocoLimpo.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let l0 = linhas[0] || '';
    if (!l0 || RE_ROTULO_CAMPO_FIL.test(l0)) return [];
    let uniu = false;
    // Se a primeira linha quebrou no meio de um nome (termina com preposição), une com a segunda linha
    if (linhas.length >= 2 && !RE_ROTULO_CAMPO_FIL.test(linhas[1]) && /\b(?:d[aeo]s?|di|e)$/i.test(normalizar(l0))) {
      l0 = l0 + ' ' + linhas[1];
      uniu = true;
    }
    const l0Limpa = l0.split(RE_CORTE_FIL)[0].trim();
    const parE = dividirPorEFil(l0Limpa);
    if (parE) return parE;
    if (/\s*[\/|–]\s*|\s+-\s+/.test(l0Limpa)) {
      const p = l0Limpa.split(/\s*[\/|–]\s*|\s+-\s+/);
      if (p.length >= 2) return [p[0].trim(), p[1].trim()];
    }
    if (!uniu && linhas.length >= 2 && !RE_ROTULO_CAMPO_FIL.test(linhas[1])) {
      const n1 = limparNome(linhas[0]);
      const n2 = limparNome(linhas[1]);
      if (n1 && n2) return [linhas[0], linhas[1]];
      // Ex.: TJDFT "Filiação : PAI NAO DECLARADO \n MARIA DA SILVA" — preserva o nome da mãe na 2ª linha!
      if (!n1 && n2 && RE_PLACEHOLDER_FIL.test(linhas[0])) return ['', linhas[1]];
    }
    return [l0Limpa];
  }

  function ehProvavelNomeFeminino(nome) {
    const primeiro = normalizar((nome || '').split(' ')[0]);
    if (!primeiro) return false;
    if (/^(?:maria|ana|francisca|antonia|adriana|juliana|marcia|fernanda|patricia|aline|sandra|camila|amanda|bruna|jessica|leticia|julia|luciana|vanessa|mariana|gabriela|vera|sonia|rita|tereza|terezinha|raimunda|luzia|helena|aparecida|josefa|rosangela|cristiane|simone|debora|eliane|sueli|solange|valeria|regina|claudia|silvia|fatima|conceicao|lourdes|ines|beatriz|carolina|daniela|edna|elza|flavia|geovana|ivone|joana|karina|larissa|lais|lilian|luana|lucia|madalena|marli|marta|michelle|monica|natalia|neusa|nilza|olga|paula|priscila|raquel|renata|roberta|rosa|rosana|rose|roseli|ruth|rute|sabrina|sebastiana|selma|severina|shirley|silvana|sofia|suelen|suzana|tatiana|telma|valdirene|vania|viviane|zelia|alice|denise|marlene|irene|thais|tais|nicole|kelly|ester|esther|nair|nadir|odete|neide|elizabete|elisabete|elisabeth|elizabeth|eunice|gisele|giselle|cibele|josiane|luciane|caroline|michele|yasmin|ingrid|miriam|carmen|isabel|izabel|ellen|helen|kellen|hellen|jennifer|iris|doris|dolores|mercedes|leonor|guiomar|socorro|consuelo|rosario|marisol|mabel|jaqueline|janete|salete|marinete|ivete|cleide|alessandra|andrea|andreia|angela|angelica|bianca|carla|celia|cintia|clara|clarice|daiane|daniele|elaine|elena|elisangela|erica|fabiana|fabiane|gabrielle|graziele|heloisa|isabela|isabele|ivani|joice|joyce|karen|katia|leila|liliane|lorena|lurdes|marcela|margarete|marilene|marinalva|marisa|maristela|mayara|melissa|milena|mirian|nadia|naomi|nayara|noemi|noemia|paloma|pamela|poliana|rafaela|rebeca|rosane|rosilene|samara|sheila|simoni|stela|stephanie|stephany|stefany|suellen|taina|tamara|tamires|tania|tatiane|thaina|thalita|valdira|valquiria|vanda|veronica|vitoria|vivian|yara)$/.test(primeiro)) {
      return true;
    }
    if (/(?:ene|iane|iele|ete|ice|ise|ilde|eide|aine|ane|ele|elle|ine|one)$/.test(primeiro) && !/^(?:rene|benedito|felipe|jorge|henrique|guilherme|vicente|dante|andre|alexandre|wallace|jonas)$/.test(primeiro)) {
      return true;
    }
    return primeiro.endsWith('a') && !/^(?:luca|nikola|ubirajara|ubirata|akira|djalma|joshua|ezra|mustafa|caua|kaua|atila|tupa|juca|batista|costa)$/.test(primeiro);
  }
  function ehProvavelNomeMasculino(nome) {
    const primeiro = normalizar((nome || '').split(' ')[0]);
    if (!primeiro || ehProvavelNomeFeminino(nome)) return false;
    return /(?:o|son|ton|el|er|or|ar|ir|ur|im|in|en|an|eu|au|os|as|es|is|us|iz|uz)$/.test(primeiro)
      || /^(?:jose|joao|antonio|francisco|carlos|paulo|pedro|lucas|luiz|luis|marcos|gabriel|rafael|daniel|marcelo|bruno|eduardo|felipe|rodrigo|manoel|manuel|mateus|matheus|andre|fernando|fabio|leonardo|gustavo|guilherme|flavio|ricardo|roberto|jorge|alexandre|diego|thiago|tiago|vitor|victor|henrique|vinicius|davi|david|samuel|caio|igor|leandro|renato|sergio|claudio|anderson|alex|alan|wesley|wagner|willian|william|wellington|everton|emerson|edson|nelson|gilberto|valdir|valter|walter|wilson|mauro|mario|marco|miguel|arthur|artur|heitor|bernardo|enzo|nicolas|lorenzo|caua|kaua|djalma|luca)$/.test(primeiro);
  }

  function acharFiliacao(texto, pais, maes) {
    RE_FILIACAO.lastIndex = 0;
    let m;
    while ((m = RE_FILIACAO.exec(texto))) {
      const ehProsa = /^filh[oa]/i.test(m[0]);
      const ini = m.index + m[0].length;
      const restoBruto = texto.slice(ini, ini + 220);
      const resto = ehProsa
        ? restoBruto.replace(/^[ \t\r\n]*[:\-–=]?[ \t\r\n]*/, '')
        : restoBruto.replace(SEP_FORTE_SP, '');
      const c = contexto(texto, m.index);

      // Caso 1: "Filiação: Pai: JOÃO DA SILVA Mãe: MARIA DA SILVA" (só pula se houver separador de rótulo, não "Pai desconhecido e Maria...")
      if (/^(?:pai|m[aã]e|genitor[a]?)\s*(?:[:\-–=]|\r?\n)/i.test(resto)) continue;

      const reNomeFil = ehProsa ? NOME_FIL : NOME_FIL_ANY;
      const candidatos = separarPaiEMae(resto, ehProsa);
      if (candidatos.length === 2) {
        const nm1 = candidatos[0].match(reNomeFil);
        const nm2 = candidatos[1].match(reNomeFil);
        const n1 = nm1 ? limparNome(nm1[0]) : '';
        const n2 = nm2 ? limparNome(nm2[0]) : '';
        if (n1 && n2) {
          // Se o primeiro nome for claramente feminino (ex.: MARIA) e o segundo masculino, inverte; caso contrário segue "pai e mãe"
          if (ehProvavelNomeFeminino(n1) && !ehProvavelNomeFeminino(n2)) {
            maes.push({ v: n1, ctx: c });
            pais.push({ v: n2, ctx: c });
          } else {
            pais.push({ v: n1, ctx: c });
            maes.push({ v: n2, ctx: c });
          }
        } else if (n1) {
          if (ehProvavelNomeFeminino(n1)) maes.push({ v: n1, ctx: c });
          else pais.push({ v: n1, ctx: c });
        } else if (n2) {
          if (ehProvavelNomeFeminino(n2)) maes.push({ v: n2, ctx: c });
          else pais.push({ v: n2, ctx: c });
        }
      } else if (candidatos.length === 1) {
        // Caso de filiação apenas materna (muito comum em certidões/INFOJUD/SIEL: "Filiação: MARIA DA SILVA")
        const nm = candidatos[0].match(reNomeFil);
        const unico = nm ? limparNome(nm[0]) : '';
        if (unico) {
          if (ehProvavelNomeMasculino(unico)) pais.push({ v: unico, ctx: c });
          else maes.push({ v: unico, ctx: c });
        }
      }
    }
  }

  // ---------- endereços ----------
  const TIPO_VIA = '(?:rua|r\\.|av\\.?|avenida|alameda|al\\.|pra[cç]a|p[cç]a\\.?|rodovia|rod\\.|estrada|estr\\.|est\\.|travessa|trav\\.|tv\\.|beco|viela|servid[aã]o|largo|ladeira|passagem|ramal|s[ií]tio|ch[aá]cara|fazenda|condom[ií]nio|cond\\.|qd\\.|lt\\.|sqs|sqn|shis|qnm|qnn|qnl|cln|smas|(?:lote|quadra|conjunto|linha|setor)(?=\\s+(?:[0-9]|n[ºo°.]|[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]{2,})))';
  const NAO_RUA_FORENSE = '(?!r\\.\\s*(?:art\\.?|artigo|lei|decreto|resolu[cç][aã]o|s[uú]mula|provimento|instru[cç][aã]o|par[aá]grafo|inciso|caput|al[ií]nea|decis[aã]o|despacho|senten[cç]a|ac[oó]rd[aã]o|liminar|ju[ií]zo|parecer|manifesta[cç][aã]o|of[ií]cio|mandado|certid[aã]o|peti[cç][aã]o|ato|comando|pronunciamento|termo|julgado|laudo|per[ií]cia|den[uú]ncia|queixa|recurso|agravo|apela[cç][aã]o|embargos|promo[cç][aã]o|cota|voto|relat[oó]rio|portaria|edital|alvar[aá]|guia|auto|pe[cç]a|acordo|ata|inqu[ée]rito|boletim|representa[cç][aã]o|requerimento|pedido|medida|ordem|determina[cç][aã]o|entendimento|posicionamento|conclus[aã]o|fundamenta[cç][aã]o|dispositivo|condena[cç][aã]o|absolvi[cç][aã]o|pleito|narrativa|defesa|contesta[cç][aã]o|inicial|reclama[cç][aã]o|resposta|impugna[cç][aã]o|r[ée]plica|audi[êe]ncia|aresto)(?![A-Za-zÀ-ÖØ-öø-ÿ])|al\\.\\s*(?:["\'«]?[a-z]["\'»]?|[IVX]{1,4})(?=[\\s,;.)]|$)|est\\.\\s*(?:civ(?:il)?|civil|da|do|de)\\b|conjunto\\s+(?:probat[oó]rio|f[aá]tico|de\\s+provas)|linha\\s+(?:de\\s+(?:defesa|racioc[ií]nio|argumenta|corte|tempo)|telef[oô]nica)|setor\\s+(?:de\\s+(?:protocolo|atendimento|audi|triagem|expedi|arquiv)|jur[ií]dico|p[uú]blico|privado)|lote\\s+de\\s+(?:processos|documentos|anexos))';
  const RE_END_RUA = new RegExp(`${LB}${NAO_RUA_FORENSE}${TIPO_VIA}\\s+(?=[${L}0-9])`, 'gi');
  const RE_END_PREFIXO = new RegExp(
    `${LB}(?:residente\\s+(?:e\\s+domiciliad[oa]s?\\s+)?(?:n[ao]|em|[àa])|domiciliad[oa]s?\\s+(?:n[ao]|em|[àa])|resid[eê]ncia|endere[cç]o(?:\\s+(?:residencial|profissional|atualizado|completo))?|domic[ií]lio|logradouro|com\\s+endere[cç]o\\s+(?:n[ao]|em|[àa]))${NL}`,
    'gi'
  );
  const COMECA_COM_VIA = new RegExp(
    `^(?:rua|r\\.|av\\.?|avenida|alameda|al\\.|pra[cç]a|p[cç]a\\.?|rodovia|rod\\.|estrada|estr\\.|est\\.|travessa|trav\\.|tv\\.|beco|viela|servid[aã]o|largo|ladeira|passagem|ramal|linha|setor|lote|lt\\.|condom[ií]nio|cond\\.|loteamento|s[ií]tio|ch[aá]cara|fazenda|quadra|qd\\.|jardim|vila|parque|conjunto|residencial|sqs|sqn|shis|qnm|qnn|qnl|cln|smas)(?![${L}])`,
    'i'
  );
  const ABREV = new Set([
    'av', 'r', 'dr', 'dra', 'sr', 'sra', 'al', 'pca', 'rod', 'tv', 'n', 'no', 'apto', 'ap', 'bl', 'cj', 'jd',
    'vl', 'pq', 'prof', 'profa', 'cel', 'cap', 'eng', 'gen', 'dep', 'des', 'mal', 'sta', 'sto', 's', 'cond',
    'res', 'lt', 'qd', 'km', 'esq', 'pres', 'brig', 'sen', 'gov', 'ver', 'cons', 'maj', 'gal', 'alm', 'ten',
    'sgt', 'pref', 'min', 'conj', 'trav', 'est', 'jorn', 'card', 'mons', 'emb', 'edif', 'edf', 'estr', 'lot',
    'chac', 'sit', 'faz', 'serv', 'larg', 'compl', 'dist', 'visc', 'marq', 'nsa'
  ]);
  const RE_CORTE_END = new RegExp(
    `(?:\\s*[-–,]\\s*e\\s*,?\\s*l[aá]\\s+sendo|\\s+(?:em|no\\s+dia)\\s+\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|\\s+[àa]s\\s+\\d{1,2}[:h]\\d{0,2}|\\s+por\\s+volta\\s+das\\s+\\d{1,2}h|\\s+com\\s+\\d+\\s+indiv[ií]duos?(?![${L}])|\\s+(?:fui\\s+informad[oa]|encontrei|dilig[eê]ncia|certifico|oficial\\s+de\\s+justi[cç]a|compareci|dirigi-?me|constatei|verifiquei|intimei|citei|penhorei|deixei\\s+de|juiz(?:a|\\(a\\))?\\s+de\\s+direito|juiz\\(a\\)|magistrad[oa](?:\\(a\\))?|promotor(?:a|\\(a\\))?\\s+de\\s+justi[cç]a|defensor(?:a|\\(a\\))?\\s+p[úu]blic[oa]|dr\\.?\\(a\\)\\.?|vistos|trata-se|cuida-se|intime-se|cite-se|oficie-se|expe[cç]a-se|cumpra-se|publique-se|registre-se|decis[aã]o|senten[cç]a|despacho|certid[aã]o|relat[oó]rio|oab(?:\\/[a-z]{2})?)(?![${L}])|\\s*\\(?\\s*fls?\\.?\\s*\\d|\\s+data\\s+de\\s+nascimento\\s*:?|\\s(?:CPF|RG|CNPJ|telefone|tel\\.?|celular|e-?mail|nascid[oa]|filh[oa]|portador[a]?|inscrit[oa]|brasileir[oa]|casad[oa]|solteir[oa]|profiss[aã]o|doravante|onde|pelo|pela|vem|requer|propor|ora|para\\s+(?:fins|que|se|efeito|cumprimento|constar)|que)(?![${L}])|\\s(?:nome|m[aã]e|pai|filia[cç][aã]o|nascimento|sexo|estado\\s+civil|profiss[aã]o|rg|cpf|telefone|tel|e-?mail|juiz(?:a|\\(a\\))?|desembargador(?:a|\\(a\\))?|advogad[oa]|autor|r[eé]u|indiciad[oa]|acusad[oa]|requerid[oa]|v[ií]tima|testemunha|processo|classe|assunto|documento\\s+de\\s+origem)\\s*:)`,
    'i'
  );
  const RE_UF_FIM_END = new RegExp(`([${L}]{3,}(?:\\s*[-–\\/]\\s*|,\\s*)(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO))(?:,\\s*Brasil)?(?=$|[\\s,.;:)\\]])`, 'g');
  const RE_FIM_FRASE_END = new RegExp(`([${L}]+)\\.\\s+(?=[${U}])`, 'g');
  const RE_TRES_LETRAS = new RegExp(`[${L}]{3}`);
  const RESERV_END = ['forum', 'foro', 'cartorio', 'vara', 'juizo', 'tribunal', 'tribunal regional', 'justica do trabalho', 'trt', 'oab', 'advocacia', 'comarca', 'joao mendes', 'abraao ribeiro', 'delegacia', 'distrito policial', 'presidio', 'penitenciaria', 'centro de detencao', 'cdp', 'fundacao casa', 'ministerio publico', 'defensoria publica', 'escritorio de advocacia', 'palacio da justica', 'complexo judiciario', 'juizado especial', 'promotoria de justica', 'procuradoria', 'policia civil', 'policia militar', 'policia federal', 'batalhao', 'plantao policial', 'seccional', 'cadeia publica', 'casa de custodia', 'complexo penitenciario', 'unidade prisional', 'advogados associados', 'sociedade de advogados', 'cidade judiciaria', 'decisao', 'sentenca', 'despacho', 'acordao', 'liminar', 'tutela', 'fls', 'autos', 'proferido', 'julgado', 'oficio', 'mandado', 'certidao', 'peticao', 'manifestacao', 'parecer', 'denuncia', 'intimacao', 'citacao', 'penhora', 'embargos', 'recurso', 'apelacao', 'agravo', 'constituicao federal', 'codigo penal', 'codigo de processo', 'inciso', 'alinea'];

  function cortarEndereco(s) {
    let t = s;
    const c = RE_CORTE_END.exec(t);
    const cep = /(?<!\d)\d{2}\.?\d{3}-?\d{3}(?!\d)/.exec(t);
    if (cep && (!c || cep.index < c.index)) {
      t = t.slice(0, cep.index + cep[0].length);
    } else {
      if (c) t = t.slice(0, c.index);
      RE_UF_FIM_END.lastIndex = 0;
      let mUf;
      while ((mUf = RE_UF_FIM_END.exec(t))) {
        const uf = mUf[2];
        const caudaUf = t.slice(mUf.index + mUf[0].length);
        if (uf === 'AP' && /^\s*(?:n[ºo°.]?\s*)?\d/i.test(caudaUf)) continue;
        if (uf === 'AL' && /^\./.test(caudaUf)) continue;
        if (/^\s*\d{2,4}\b/.test(caudaUf)) continue;
        t = t.slice(0, mUf.index + mUf[0].length);
        break;
      }
      RE_FIM_FRASE_END.lastIndex = 0;
      let m;
      while ((m = RE_FIM_FRASE_END.exec(t))) {
        if (!ABREV.has(normalizar(m[1])) && m[1].length > 2) {
          t = t.slice(0, m.index + m[1].length);
          break;
        }
      }
    }
    return t.replace(/[\s,;:.\-–]+$/, '').trim();
  }
  function validarEnd(e) {
    if (!e || e.length < 12 || e.length > 160) return false;
    if (/[\u0000-\u001F\u007F-\u009F\uFFFD÷©®™£¥§¬±×¦¨´¸¼½¾¤¶]/.test(e)) return false;
    const semEsp = e.replace(/\s+/g, '');
    const lixo = (semEsp.match(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9,.\-\/ºª°()'"&]/g) || []).length;
    if (semEsp.length > 0 && (lixo / semEsp.length) > 0.15) return false;
    if (!(/\d/.test(e) || /s\/?n/i.test(e))) return false;
    if (!RE_TRES_LETRAS.test(e)) return false;
    return !contemReservada(e, RESERV_END);
  }
  function limparEndereco(bruto) {
    const primeiroParagrafo = String(bruto || '').split(/\r?\n[ \t]*\r?\n/)[0];
    const t = cortarEndereco(compactar(primeiroParagrafo.split(';')[0]));
    return validarEnd(t) ? t : '';
  }
  function adicionarEndUnico(saida, item) {
    const k = normalizar(item.v).replace(/[^a-z0-9]+/g, ' ').trim();
    if (!k) return;
    item._k = k;
    let substituiu = false;
    for (let i = saida.length - 1; i >= 0; i--) {
      const kExist = saida[i]._k || (saida[i]._k = normalizar(saida[i].v).replace(/[^a-z0-9]+/g, ' ').trim());
      if (!substituiu && kExist.includes(k)) return; // já temos um endereço igual ou mais completo
      if (k.includes(kExist)) {
        if (!substituiu) {
          saida[i] = item; // substitui o trecho parcial pelo endereço completo
          substituiu = true;
        } else {
          saida.splice(i, 1); // remove demais fragmentos parciais já cobertos
        }
      }
    }
    if (!substituiu) saida.push(item);
  }

  const RE_CTX_CAB_INST = /(?:poder\s+judiciario|tribunal\s+de\s+justica|tribunal\s+regional\s+(?:federal|do\s+trabalho|eleitoral)|justica\s+(?:federal|do\s+trabalho|eleitoral)|comarca\s+de\s+(?:[a-z]+\s+){0,2}[a-z]+|forum\b|foro\b|juizado\s+especial|vara\s+(?:criminal|civel|unica|federal|da\s+familia|da\s+fazenda|do\s+trabalho|de\s+violencia\s+domestica|de\s+execuc|do\s+juri)|secretaria\s+da\s+vara|cartorio\s+da\s+vara|sede\s+do\s+juizo|sala\s+de\s+audiencias|balcao\s+virtual|atendimento\s+ao\s+publico|horario\s+de\s+atendimento|ministerio\s+publico|promotoria\s+de\s+justica|procuradoria(?:\s+(?:geral|da\s+republica|do\s+estado|municipal))?|defensoria\s+publica|delegacia\s+de\s+policia|policia\s+(?:civil|militar|federal)|escritorio\s+de\s+advocacia|advogados\s+associados|sociedade\s+de\s+advogados|oab\/[a-z]{2})/i;
  const RE_CTX_CAB_INST_G = new RegExp(RE_CTX_CAB_INST.source, 'gi');
  const RE_CTX_PESSOAL_END = /\b(?:residente|domiciliad[oa]|cpf|r\.?g\.?|filh[oa]\s+de|nascid[oa]|acusad[oa]|indiciad[oa]|noticiad[oa]|declarando|reu|re\b|autor\s+do\s+fato|requerid[oa]|reclamante|investigad[oa]|vitima)\b/i;

  function ehCabecalhoInstitucionalAntes(texto, idx, janela) {
    const win = janela || 110;
    const antes = normalizar(texto.slice(Math.max(0, idx - win), idx));
    if (!RE_CTX_CAB_INST.test(antes)) return false;
    // Se houver qualificação pessoal depois do último cabeçalho institucional, não bloqueia
    RE_CTX_CAB_INST_G.lastIndex = 0;
    let ult = null, mCab;
    while ((mCab = RE_CTX_CAB_INST_G.exec(antes))) ult = mCab;
    const cauda = ult ? antes.slice(ult.index + ult[0].length) : antes;
    return !RE_CTX_PESSOAL_END.test(cauda);
  }

  function acharEnderecos(texto, saida) {
    let m;
    RE_END_PREFIXO.lastIndex = 0;
    while ((m = RE_END_PREFIXO.exec(texto))) {
      // Bloqueia "Endereço:/Logradouro:" dentro de cabeçalho institucional (Fórum/Vara/Escritório), mas nunca "residente/domiciliado"
      if (/^(?:endere[cç]o|logradouro|domic[ií]lio|resid[eê]ncia)/i.test(m[0]) && ehCabecalhoInstitucionalAntes(texto, m.index, 220)) continue;
      const ini = m.index + m[0].length;
      const resto = texto.slice(ini, ini + 260).replace(/^[ \t\r\n]*[:\-–=,]?[ \t\r\n]*/, '');
      const end = limparEndereco(resto);
      if (end && (COMECA_COM_VIA.test(end) || /\d{2}\.?\d{3}-?\d{3}/.test(end))) {
        adicionarEndUnico(saida, { v: end, ctx: contexto(texto, m.index) });
      }
    }
    RE_END_RUA.lastIndex = 0;
    while ((m = RE_END_RUA.exec(texto))) {
      if (ehCabecalhoInstitucionalAntes(texto, m.index, 200)) continue;
      const end = limparEndereco(texto.slice(m.index, m.index + 260));
      if (end) {
        adicionarEndUnico(saida, { v: end, ctx: contexto(texto, m.index) });
        RE_END_RUA.lastIndex = m.index + end.length; // avança para não re-extrair "rua 9" dentro do mesmo endereço
      }
    }
  }

  // ---------- demais campos ----------
  const RE_CPF_FMT = /(?<!\d)\d{3}\.\d{3}\.\d{3}\s*-\s*\d{2}(?!\d)/g;
  const RE_CPF_CTX = new RegExp(
    `${LB}(?:CPF(?:\\s*\\/\\s*(?:MF|ME|RFB|CNPJ))?|C\\.P\\.F\\.?|CIC)\\s*(?:(?:sob\\s+(?:o\\s+)?)?n\\.?[ºo°]?\\.?|n[úu]mero)?\\s*[:.\\-]?\\s*(\\d{3}\\.?\\d{3}\\.?\\d{3}\\s*-?\\s*\\d{2})(?!\\d)`,
    'gi'
  );
  // CPFs parcialmente ocultos/mascarados (ex.: 144.***.***-**, ***.456.789-**, 144.XXX.XXX-XX, ***.***.789-09)
  const DIG_OR_MASC = '[0-9\\*•#Xx]';
  const RE_CPF_PARCIAL_FMT = new RegExp(
    `(?<![0-9A-Za-z])(${DIG_OR_MASC}{3})\\.(${DIG_OR_MASC}{3})\\.(${DIG_OR_MASC}{3})-(${DIG_OR_MASC}{2})(?![0-9A-Za-z])`,
    'g'
  );
  const RE_CPF_PARCIAL_CTX = new RegExp(
    `${LB}(?:CPF(?:\\s*\\/\\s*(?:MF|ME|RFB|CNPJ))?|C\\.P\\.F\\.?|CIC)\\s*(?:(?:sob\\s+(?:o\\s+)?)?n\\.?[ºo°]?\\.?|n[úu]mero)?\\s*[:.\\-]?\\s*(${DIG_OR_MASC}{3})\\.?(${DIG_OR_MASC}{3})\\.?(${DIG_OR_MASC}{3})-?(${DIG_OR_MASC}{2})(?![0-9A-Za-z])`,
    'gi'
  );
  const RE_ASSIN_CPF = /(?:assinad[oa]\s+(?:eletronicamente|digitalmente)\s+por|certificado\s+digital|icp-?brasil|juiz(?:a)?\s+(?:de\s+direito|federal|do\s+trabalho|substitut[oa])|desembargador(?:a)?|magistrad[oa]|promotor(?:a)?\s+de\s+justi[cç]a|delegad[oa]\s+de\s+pol[ií]cia|advogad[oa]|oab\/[a-z]{2})/i;
  const RE_ASSIN_CPF_G = new RegExp(RE_ASSIN_CPF.source, 'gi');
  const RE_PESSOAL_CPF = /\b(?:r[ée]u|r[ée]\b|acusad[oa]|indiciad[oa]|requerid[oa]|reclamante|reclamad[oa]|autor[a]?|executad[oa]|investigad[oa]|v[ií]tima|pesquisad[oa]|parte|filh[oa]\s+de|nascid[oa]|residente)\b/i;
  function ehCpfDeAssinatura(texto, idx) {
    const antes = normalizar(texto.slice(Math.max(0, idx - 110), idx));
    if (!RE_ASSIN_CPF.test(antes)) return false;
    RE_ASSIN_CPF_G.lastIndex = 0;
    let ult = null, mA;
    while ((mA = RE_ASSIN_CPF_G.exec(antes))) ult = mA;
    const cauda = ult ? antes.slice(ult.index + ult[0].length) : antes;
    return !RE_PESSOAL_CPF.test(cauda);
  }

  function normalizarCpfParcial(p1, p2, p3, p4) {
    const bruto = `${p1}.${p2}.${p3}-${p4}`.replace(/[•#Xx]/g, '*');
    const digsVis = digitos(bruto);
    const qtdDigitos = digsVis.length;
    const qtdMascaras = (bruto.match(/\*/g) || []).length;
    // Exige pelo menos 1 máscara '*' (senão é CPF completo), >= 2 dígitos visíveis e rejeita placeholders óbvios (000..., 111..., 123.***.***-**)
    if (qtdMascaras < 1 || qtdDigitos < 2) return '';
    if (/^0+$/.test(digsVis) || /^(\d)\1+$/.test(digsVis)) return '';
    if (/^123\.\*{3}\.\*{3}-\*{2}$/.test(bruto) || (/^000\./.test(bruto) && qtdDigitos <= 5)) return '';
    return bruto;
  }
  const RE_CNPJ_FMT = /(?<!\d)\d{2}\.\d{3}\.\d{3}\/\d{4}\s*-\s*\d{2}(?!\d)/g;
  const RE_CNPJ_CTX = new RegExp(`${LB}(?:CNPJ(?:\\s*\\/\\s*(?:MF|ME|RFB))?|C\\.N\\.P\\.J\\.?|CGC)\\s*(?:(?:sob\\s+(?:o\\s+)?)?n\\.?[ºo°]?\\.?|n[úu]mero)?\\s*[:.\\-]?\\s*(\\d{2}\\.?\\d{3}\\.?\\d{3}\\/?\\d{4}\\s*-?\\s*\\d{2})(?!\\d)`, 'gi');
  const DDDS_VALIDOS = new Set(['11','12','13','14','15','16','17','18','19','21','22','24','27','28','31','32','33','34','35','37','38','41','42','43','44','45','46','47','48','49','51','53','54','55','61','62','63','64','65','66','67','68','69','71','73','74','75','77','79','81','82','83','84','85','86','87','88','89','91','92','93','94','95','96','97','98','99']);
  const UFS_BR = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);
  const ORGAOS_RG = '(?:SSPDS|SESPDS|SSP|IFPRJ|IFP|DETRAN|SESP|SDS|IGP|ITEP|IIRGD|IIPR|II|PCMG|PC|DIC|DGPC|PTC|SEJUSP|SSPC|POLITEC)';
  const RE_RG = new RegExp(`${LB}(?:R\\.?G\\.?|Registro\\s+Geral(?!\\s+de\\s+Im[oó]veis)|Identidade|C[ée]dula\\s+de\\s+Identidade)[ \\t]*(?:(?:sob\\s+(?:o\\s+)?)?n\\.?[ºo°]?\\.?|n[úu]mero)?[ \\t]*(?:\\(${ORGAOS_RG}(?:[ \\t\\/-]?[A-Z]{2})?\\)[ \\t]*)?[:.\\-]?[ \\t]*(?:\\r?\\n[ \\t]*)?(?:(${ORGAOS_RG})(?:[ \\t\\/-]?[A-Z]{2})?[ \\t]*[:.\\-]?[ \\t]*)?((?:[A-Z]{1,2}[- \\t/])?[\\d.\\-Xx]{5,14}(?:[ \\t]*-[ \\t]*[\\dXx])?)(?![\\dXx])`, 'gi');
  const RE_EMAIL = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9](?:[A-Za-z0-9_%+-]|\.(?!\.)){0,63}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*(?:\.[A-Za-z]{2,12}(?![A-Za-z]))/g;
  const RE_TEL = new RegExp(
    `(?<!\\d)((?:tel(?:efones?)?(?:\\s+(?:residencial|comercial|celular|fixo|pessoal))?|cel(?:ulares?)?|fones?|whats(?:app)?(?:\\s+n\\.?[ºo°]?\\.?)?|contatos?)\\.?\\s*[:\\-]?\\s*)?(?:\\+?55\\s*)?(\\(\\s*0?\\d{2}\\s*\\)|0?\\d{2})[\\s.-]*(9\\s?\\d{4}|\\d{4})[\\s.-]?(\\d{4})(?!\\d)`,
    'gi'
  );
  const RE_NAO_TEL_ANTES = /(?:pis(?:\/pasep|\/nit)?|pasep|\bnit\b|\bnis\b|ctps|carteira\s+de\s+trabalho|contrato(?:\s+n[ºo°.]*)?|matr[ií]cula|protocolo|guia|processo|benef[ií]cio|\bnb\b|t[ií]tulo\s+de\s+eleitor|cnh|renavam|chassi)\s*(?:n\.?[ºo°]?\.?\s*)?[:.\-\s]*$/i;
  const MESES_NASC = { janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
  const RE_NASC_ROT = `${LB}(?:nascid[oa](?:\\s*\\/\\s*nascid[oa]|\\([oa]\\))?(?:\\s+em\\s+[^,\\n]{2,50},)?(?:\\s+(?:em|aos?|no\\s+dia))?|data\\s+de\\s+nascimento|dt\\.?\\s*nasc(?:imento)?\\.?|d\\.?\\s*[\\/.]\\s*n\\.?|dn|(nasc(?:imento)?\\.?))`;
  const RE_NASC = new RegExp(`${RE_NASC_ROT}\\s*[:\\-]?\\s*(?:(\\d{1,2})\\s*[\\/.\\-]\\s*(\\d{1,2})\\s*[\\/.\\-]\\s*(\\d{4})|(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})\\s*(?:º)?\\s*de\\s+(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\\s+de\\s+(\\d{4}))(?!\\d)`, 'gi');
  const RE_CNJ = /(?<!\d)\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}(?!\d)/g;

  function dataValida(d, m, a) {
    const dt = new Date(a, m - 1, d);
    return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d && a >= 1900 && dt <= new Date();
  }

  function extrair(texto) {
    const r = {
      cpfs: [], cnpjs: [], maes: [], pais: [], enderecos: [], telefones: [], emails: [], rgs: [], nascimentos: [], processos: []
    };
    if (typeof texto !== 'string' || texto.length < 5) return r;
    let m;

    RE_CPF_FMT.lastIndex = 0;
    while ((m = RE_CPF_FMT.exec(texto))) {
      if (validarCPF(m[0]) && !ehCpfDeAssinatura(texto, m.index)) r.cpfs.push({ v: formatarCPF(digitos(m[0])), ctx: contexto(texto, m.index) });
    }
    RE_CPF_CTX.lastIndex = 0;
    while ((m = RE_CPF_CTX.exec(texto))) {
      if (validarCPF(m[1]) && !ehCpfDeAssinatura(texto, m.index)) r.cpfs.push({ v: formatarCPF(digitos(m[1])), ctx: contexto(texto, m.index) });
    }
    if (/[*•#]|[Xx]{2}|[.-][Xx]|[Xx][.-]/.test(texto)) {
      RE_CPF_PARCIAL_FMT.lastIndex = 0;
      while ((m = RE_CPF_PARCIAL_FMT.exec(texto))) {
        const parc = normalizarCpfParcial(m[1], m[2], m[3], m[4]);
        if (parc && !ehCpfDeAssinatura(texto, m.index)) r.cpfs.push({ v: parc, parcial: true, ctx: contexto(texto, m.index) });
      }
      RE_CPF_PARCIAL_CTX.lastIndex = 0;
      while ((m = RE_CPF_PARCIAL_CTX.exec(texto))) {
        const parc = normalizarCpfParcial(m[1], m[2], m[3], m[4]);
        if (parc && !ehCpfDeAssinatura(texto, m.index)) r.cpfs.push({ v: parc, parcial: true, ctx: contexto(texto, m.index) });
      }
    }

    RE_CNPJ_FMT.lastIndex = 0;
    while ((m = RE_CNPJ_FMT.exec(texto))) {
      if (validarCNPJ(m[0]) && !ehCabecalhoInstitucionalAntes(texto, m.index, 220)) r.cnpjs.push({ v: formatarCNPJ(digitos(m[0])), ctx: contexto(texto, m.index) });
    }
    RE_CNPJ_CTX.lastIndex = 0;
    while ((m = RE_CNPJ_CTX.exec(texto))) {
      if (validarCNPJ(m[1]) && !ehCabecalhoInstitucionalAntes(texto, m.index, 220)) r.cnpjs.push({ v: formatarCNPJ(digitos(m[1])), ctx: contexto(texto, m.index) });
    }

    acharRotulados(texto, RE_MAE_FORTE, SEP_FORTE_SP, true, r.maes);
    acharRotulados(texto, RE_MAE_FRACO, SEP_FRACO, false, r.maes);
    acharRotulados(texto, RE_PAI_FORTE, SEP_FORTE_SP, true, r.pais);
    acharRotulados(texto, RE_PAI_FRACO, SEP_FRACO, false, r.pais);
    acharFiliacao(texto, r.pais, r.maes);

    acharEnderecos(texto, r.enderecos);

    RE_RG.lastIndex = 0;
    while ((m = RE_RG.exec(texto))) {
      const antesRg = texto.slice(Math.max(0, m.index - 22), m.index);
      if (/\bAg\.?\s*$/i.test(antesRg) || /\bTema\s+\d+\s*[-–]?\s*$/i.test(antesRg)) continue; // ignora "Ag. Rg." e "Tema 123 - RG" (Repercussão Geral)
      const orgaoExp = m[1] || '';
      let valRg = m[2].replace(/\s*-\s*/g, '-').replace(/^[.\-]+|[.\-]+$/g, '');
      const mPref = /^([A-Za-z]{1,2})[-\s/](.+)$/.exec(valRg);
      if (mPref) {
        const pref = mPref[1];
        // Mantém prefixo UF em CAIXA ALTA (MG-12.345.678) ou 1 letra maiúscula de MG (M-12.345.678); remove preposições ("de ", "no ")
        const prefOk = (pref.length === 2 && UFS_BR.has(pref) && pref === pref.toUpperCase())
          || (pref.length === 1 && /^[A-Z]$/.test(pref) && /^[-/.]/.test(valRg.slice(1)));
        if (!prefOk) valRg = mPref[2];
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(valRg) || /^\d{2}[.\-]\d{2}[.\-](?:(?:19|20)\d{2}|\d{2})$/.test(valRg)) continue;
      if (/^\d{5}-\d{3}$/.test(valRg) && /\r?\n/.test(m[0])) continue; // CEP na linha seguinte após campo RG vazio
      if (/^[Xx]/.test(valRg) || /[Xx]{2,}|[Xx](?!$)/.test(valRg)) continue;
      const d = digitos(valRg);
      const minDigRg = (orgaoExp || /\b(?:SSP|IFP|DETRAN|SESP|SDS|IGP|ITEP|IIRGD|PCMG|SSPDS)\b/i.test(m[0])) ? 5 : 6;
      if (d.length >= minDigRg && d.length <= 10 && !/^(\d)\1+$/.test(d)) r.rgs.push({ v: valRg, ctx: contexto(texto, m.index) });
    }

    if (texto.indexOf('@') >= 0) {
      RE_EMAIL.lastIndex = 0;
      while ((m = RE_EMAIL.exec(texto))) {
        const e = m[0].toLowerCase();
        if (/\.(?:png|jpe?g|gif|svg|webp|pdf|css|js|html|xml|zip|docx?|rtf)$/i.test(e)) continue;
        if (/^(?:nao[-.]?responda|noreply|no-reply|donotreply|do-?not-?reply|suporte|atendimento|ouvidoria|sac|cartorio|secretaria|intimacao|notificacao|protocolo|juridico|rh|dp|contato|exemplo|teste)@/i.test(e)) continue;
        if (!/(?:\.jus\.br|\.mp\.br|\.def\.br|\.gov\.br|\.leg\.br|\.adv\.br|@(?:adv\.)?oab[a-z]{0,2}\.org\.br|jusbrasil(?:solucoes)?\.com\.br|juspro\.|softplan\.com\.br|policiacivil\.)/i.test(e)) r.emails.push({ v: e, ctx: contexto(texto, m.index) });
      }
    }

    RE_TEL.lastIndex = 0;
    while ((m = RE_TEL.exec(texto))) {
      const [, rot, ddd, p1Raw, p2] = m;
      const p1 = p1Raw.replace(/\s+/g, '');
      const ddd2 = digitos(ddd).slice(-2);
      const num = p1 + p2;
      const temParen = ddd.startsWith('(');
      const temRot = Boolean(rot);
      const temRotOuParen = temRot || temParen;
      const antesTel = texto.slice(Math.max(0, m.index - 28), m.index);
      if (!temRot && RE_NAO_TEL_ANTES.test(antesTel)) continue;
      // Bloqueia códigos "12-987654321" ou "11-30456789" (hífen logo após DDD sem parênteses e sem separador dentro do número)
      if (!temParen && /^\d{2}-\d{8,9}$/.test(m[0].slice(rot ? rot.length : 0).trim())) continue;
      // Sem rótulo/parênteses, bloqueia padrões de protocolo/guia tipo "11.2024-0001", "21-2023-4567" ou "312024-0015"
      if (!temRotOuParen && (/\./.test(m[0]) || (/^(?:19|20)\d{2}$/.test(p1) && num.length === 8))) continue;
      const okForma = temRotOuParen || /-/.test(m[0]);
      const okDDD = DDDS_VALIDOS.has(ddd2);
      const ehRotCel = temRot && /\b(?:cel|whats)/i.test(rot);
      const okNum = num.length === 9 ? num[0] === '9' : (ehRotCel ? /^[2-9]/.test(num) : /^[2-5]/.test(num));
      if (okForma && okDDD && okNum && !/^9?(\d)\1{6,}$/.test(num)) {
        if (ehCabecalhoInstitucionalAntes(texto, m.index, 240)) continue;
        const depoisTel = normalizar(texto.slice(m.index + m[0].length, m.index + m[0].length + 45));
        if (!temRot && /\b(?:oab\/|advocacia|forum|vara|juizado|tribunal|delegacia)\b/.test(depoisTel)) continue;
        r.telefones.push({ v: `(${ddd2}) ${num.slice(0, num.length - 4)}-${num.slice(-4)}`, ctx: contexto(texto, m.index) });
      }
    }

    RE_NASC.lastIndex = 0;
    while ((m = RE_NASC.exec(texto))) {
      const antesNasc = texto.slice(Math.max(0, m.index - 28), m.index);
      if (/certid[ãa]o\s+de\s+$/i.test(antesNasc)) continue; // ignora data de emissão da certidão de nascimento
      // Bloqueia sobrenome "Nascimento" (ex.: "MARIA DO NASCIMENTO - 15/03/2024", "JOAO NASCIMENTO 10/05/2025")
      if (m[1]) {
        if (/(?:^|\s)(?:d[ao]s?|de)\s+$/i.test(antesNasc)) continue;
        if (/[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ]{1,}[ \t]+$/.test(antesNasc) && !/[:\-–|]\s*$/.test(antesNasc)) continue;
      }
      let dd, mm, aaaa;
      if (m[2]) {
        dd = m[2].padStart(2, '0');
        mm = m[3].padStart(2, '0');
        aaaa = m[4];
      } else if (m[5]) {
        aaaa = m[5];
        mm = m[6];
        dd = m[7];
      } else if (m[8]) {
        dd = m[8].padStart(2, '0');
        const mesNum = MESES_NASC[normalizar(m[9])];
        mm = mesNum ? String(mesNum).padStart(2, '0') : '';
        aaaa = m[10];
      }
      if (dd && mm && aaaa && dataValida(Number(dd), Number(mm), Number(aaaa))) {
        r.nascimentos.push({ v: `${dd}/${mm}/${aaaa}`, ctx: contexto(texto, m.index) });
      }
    }

    RE_CNJ.lastIndex = 0;
    while ((m = RE_CNJ.exec(texto))) {
      if (validarCNJ(m[0])) r.processos.push({ v: m[0], ctx: '' });
    }
    return r;
  }

  // ---------- repositório (deduplicação + rastreamento de origens/cartas) ----------
  const TIPOS = ['cpfs', 'cnpjs', 'maes', 'pais', 'enderecos', 'telefones', 'emails', 'rgs', 'nascimentos', 'processos'];
  const ROTULOS = {
    cpfs: 'CPF', cnpjs: 'CNPJ', maes: 'Mãe', pais: 'Pai', enderecos: 'Endereço', telefones: 'Telefone',
    emails: 'E-mail', rgs: 'RG', nascimentos: 'Nascimento', processos: 'Processo'
  };

  function novoRepositorio() {
    const repo = {};
    TIPOS.forEach((t) => (repo[t] = new Map()));
    return repo;
  }
  function limparRepositorio(repo) {
    TIPOS.forEach((t) => repo[t].clear());
  }
  function chave(tipo, v) {
    const s = String(v == null ? '' : v);
    if (!s) return '';
    if (tipo === 'cpfs' && s.includes('*')) return 'parc:' + s.trim();
    if (tipo === 'enderecos') return normalizar(s).replace(/[^a-z0-9]+/g, ' ').trim();
    if (tipo === 'maes' || tipo === 'pais') return normalizar(s).replace(/[^a-z]+/g, ' ').trim();
    if (tipo === 'emails') return s.toLowerCase();
    if (tipo === 'nascimentos') return s;
    return digitos(s) + (tipo === 'rgs' && /x$/i.test(s) ? 'x' : '');
  }

  function anexarFonte(item, meta, ctxOverride) {
    if (!item.fontes) item.fontes = [];
    if (!meta || (!meta.rotulo && !meta.url)) return false;
    const rotulo = meta.rotulo || (meta.tipo === 'pdf' ? 'Anexo PDF' : 'Página do processo');
    const id = (meta.url || '') + '|' + rotulo;
    if (item.fontes.some((f) => (f.url || '') + '|' + (f.rotulo || '') === id)) return false;
    item.fontes.push({
      tipo: meta.tipo || 'tela',
      rotulo,
      url: meta.url || null,
      pdfUrl: meta.pdfUrl || null,
      cdDoc: meta.cdDoc || null,
      elLinha: meta.elLinha || null,
      ctx: ctxOverride !== undefined ? ctxOverride : (meta.ctx || item.ctx || '')
    });
    return true;
  }

  function adicionar(repo, tipo, item, meta) {
    const k = chave(tipo, item.v);
    if (!k) return false;
    const mapa = repo[tipo];
    if (tipo === 'enderecos') {
      for (const [existente, objExistente] of mapa.entries()) {
        if (existente.includes(k)) {
          return anexarFonte(objExistente, meta, item.ctx || '');
        }
        if (k.includes(existente)) {
          if (objExistente.fontes) {
            for (const f of objExistente.fontes) anexarFonte(item, f, f.ctx || '');
          }
          mapa.delete(existente);
        }
      }
    }
    if (mapa.has(k)) {
      const atual = mapa.get(k);
      if (!atual.ctx && item.ctx) atual.ctx = item.ctx;
      return anexarFonte(atual, meta, item.ctx || '');
    }
    anexarFonte(item, meta, item.ctx || '');
    mapa.set(k, item);
    return true;
  }

  function mesclar(repo, r, meta) {
    let novos = 0;
    for (const t of TIPOS) for (const it of r[t] || []) if (adicionar(repo, t, it, meta)) novos++;
    return novos;
  }

  function listar(repo, tipo) {
    return Array.from(repo[tipo].values());
  }

  function formatarResumo(repo, processo) {
    const linhas = [`Izanagi${processo ? ' — Processo ' + processo : ''}`];
    for (const t of TIPOS) {
      if (t === 'processos') continue;
      const l = listar(repo, t);
      if (l.length) {
        linhas.push(`${ROTULOS[t]}: ${l.map((i) => {
          const origens = (i.fontes || []).map((f) => f.rotulo).filter(Boolean);
          return i.v + (origens.length ? ` [${origens.join(', ')}]` : '');
        }).join(' | ')}`);
      }
    }
    return linhas.join('\n');
  }

  function csvCampo(s) {
    let v = String(s == null ? '' : s);
    if (/^[=+\-@]/.test(v)) v = "'" + v; // evita injeção de fórmula no Excel
    return '"' + v.replace(/"/g, '""') + '"';
  }
  function paraCSV(repo, processo) {
    const linhas = ['tipo;valor;origem;contexto;processo'];
    for (const t of TIPOS) {
      for (const it of listar(repo, t)) {
        const origens = (it.fontes || []).map((f) => f.rotulo).join(' | ');
        linhas.push([ROTULOS[t], it.v, origens, it.ctx || '', processo || ''].map(csvCampo).join(';'));
      }
    }
    return '\ufeff' + linhas.join('\r\n');
  }

  // ---------- JSON -> texto (respostas de API do PJe etc.) ----------
  function jsonParaTexto(valor, chaveAtual, prof, saida) {
    if (saida.length > 20000 || prof > 12) return;
    if (valor == null) return;
    if (Array.isArray(valor)) {
      valor.slice(0, 500).forEach((v) => jsonParaTexto(v, chaveAtual, prof + 1, saida));
    } else if (typeof valor === 'object') {
      for (const [k, v] of Object.entries(valor)) jsonParaTexto(v, k, prof + 1, saida);
    } else if (chaveAtual) {
      const rot = String(chaveAtual).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-]+/g, ' ');
      saida.push(`${rot}: ${valor}`);
    }
  }
  function jsonTexto(str) {
    try {
      const saida = [];
      jsonParaTexto(JSON.parse(str), '', 0, saida);
      return saida.join('\n');
    } catch (e) {
      return '';
    }
  }


  // ---------- Extração para Vínculos (BO/RDO, IP/IPL/TC, Réus/Corréus, Classe) e Processo Principal ----------
  const RE_BO_DOC = /\b(?:B\.?\s*O\.?(?:P\.?C\.?|U\.?)?|R\.?\s*D\.?\s*O\.?|R\.?\s*E\.?\s*D\.?\s*S\.?|R\.?\s*O\.?|R\.?\s*A\.?\s*I\.?|Boletim\s+de\s+Ocorr[êe]ncia|Registro\s+de\s+Ocorr[êe]ncia)\s*(?:(?:sob\s+(?:o\s+)?)?n\.?[ºo°]?\.?\s*)?[:\-]?\s*(?:(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\s+)?([A-Z]{0,3}\d{1,10}(?:[-/.](?:\d{1,10}|[A-Z](?=[\/.-]\d))){0,3})(?!\d|[.\-/]\d)/gi;
  const RE_IP_DOC = /\b(?:I\.?\s*P\.?\s*L?\.?|Inqu[ée]rito\s+Policial|T\.?\s*C\.?\s*O\.?|Termo\s+Circunstanciado|P\.?\s*I\.?\s*C\.?)\s*(?:(?:sob\s+(?:o\s+)?)?n\.?[ºo°]?\.?\s*)?[:\-]?\s*((?:[A-Z]{1,2}-?)?\d{1,10}(?:[-/.]\d{1,10}){0,3})(?!\d|[.\-/]\d)/gi;
  // Flag /gi captura rótulos em CAIXA ALTA (RÉU:, INDICIADO:, POLO PASSIVO) e Title Case; sem sobreposição de quantificadores (sem backtracking cúbico!)
  const RE_REU_LINHA = new RegExp(`${LB}(Corr[ée]u|R[ée]u|R[ée]|Requerid[oa]|Indiciad[oa]|Investigad[oa]|Averiguad[oa]|Suspeit[oa]|Acusad[oa]|Denunciad[oa]|Querelad[oa]|Flagrantead[oa]|Autuad[oa]|Executad[oa]|Apenad[oa]|Sentenciad[oa]|Reeducand[oa]|Paciente|Deprecad[oa]|Reclamad[oa]|Demandad[oa]|Promovid[oa]|Devedor(?:a)?|Recorrid[oa]|Apelad[oa]|Impetrad[oa]|Impugnad[oa]|Agravad[oa]|Consignat[áa]ri[oa]|Suscitad[oa]|Embargad[oa]|Autor\\s+do\\s+fato|Infrator(?:a)?|Ben\\.?\\s*Art\\.?\\s*26|Polo\\s+Passivo)${NL}(?:[ \\t]*[:\\-|][ \\t\\r\\n]*|[ \\t]*\\r?\\n[ \\t\\r\\n]*|[ \\t]{2,})([A-ZÀ-Ý][A-Za-zÀ-ÿ \\t'’.-]{4,85})`, 'gi');
  // Captura partes vindas de APIs JSON convertidas por jsonTexto (ex.: "tipo Participacao: RÉU\nnome: JOAO DA SILVA", inclusive com até 3 linhas intermediárias)
  const RE_REU_JSON = /\b(?:polo|tipo\s+participa[cç][aã]o|tipo\s+parte)\s*:\s*(?:PASSIVO|R[ÉE]U|CORR[ÉE]U|RECLAMAD[OA]|INDICIAD[OA]|INVESTIGAD[OA]|AVERIGUAD[OA]|SUSPEIT[OA]|ACUSAD[OA]|DENUNCIAD[OA]|QUERELAD[OA]|EXECUTAD[OA]|APENAD[OA]|SENTENCIAD[OA]|REEDUCAND[OA]|REQUERID[OA]|FLAGRANTEAD[OA]|AUTUAD[OA]|PACIENTE|AUTOR\s+DO\s+FATO|INFRATOR(?:A)?)\s*[\r\n]+(?:[^\r\n]{1,90}[\r\n]+){0,3}\s*(?:nome(?:\s+parte)?|pessoa)\s*:\s*([A-ZÀ-Ý][A-Za-zÀ-ÿ\s'’.-]{4,85})/gi;
  const RE_REU_STOP = /\b(?:MINISTERIO\s+PUBLICO|JUSTICA\s+PUBLICA|PODER\s+JUDICIARIO|ESTADO\s+DE|ESTADO\s+DO|FAZENDA\s+PUBLICA|DEFENSORIA|PROCURADORIA|DELEGACIA|POLICIA|JUIZO|TRIBUNAL|COMARCA|CARTORIO|SECRETARIA|ADVOGAD[OA]|PROMOTOR|DESCONHECID[OA]|A\s+APURAR|NAO\s+IDENTIFICAD[OA]|POLO\s+ATIVO|POLO\s+PASSIVO|PARTE\s+AUTORA|PARTE\s+RE|PESSOA\s+FISICA|PESSOA\s+JURIDICA|TERCEIRO\s+INTERESSADO|OUTRO\s+PARTICIPANTE|REPRESENTANTE\s+LEGAL|ASSISTENTE\s+DE\s+ACUSACAO|AUTORIDADE\s+COATORA|NOME\s+DA\s+PARTE|TIPO\s+DE\s+PARTE|DADOS\s+DAS\s+PARTES|PARTES\s+E\s+REPRESENTANTES|SEM\s+INFORMACAO|NAO\s+CONSTA|NAO\s+INFORMAD[OA]|SEGREDO\s+DE\s+JUSTICA|PROCESSO\s+ELETRONICO|EXECUCAO\s+PENAL|ACAO\s+PENAL|CARTA\s+PRECATORIA|HABEAS\s+CORPUS|INQUERITO\s+POLICIAL|TERMO\s+CIRCUNSTANCIADO|JUIZ\s+DE\s+DIREITO|JUIZ\s+FEDERAL|DESEMBARGADOR|OFICIAL\s+DE\s+JUSTICA|DIRETOR\s+DE\s+SECRETARIA|UNIAO\s+FEDERAL|RECEITA\s+FEDERAL|CONSELHO\s+TUTELAR|POLICIAL\s+MILITAR|POLICIAL\s+CIVIL|GUARDA\s+MUNICIPAL|ASSISTENTE\s+SOCIAL|VIDE\s+ANEXO|VIDE\s+AUTOS|SEGUE\s+ANEXO|EM\s+SIGILO|SEM\s+REGISTRO|NADA\s+CONSTA|CONSULTA|REQUISITORIO|PRECATORIO|CERTIDAO|PESQUISA|AUDIENCIA|MOVIMENTACAO|DOCUMENTO|DISTRIBUICAO|PETICAO|RECURSO|SENTENCA|DESPACHO|DECISAO|MANDADO|OFICIO|RELATORIO|SISTEMA|PORTAL|SERVICO|ATENDIMENTO|INFORMA|ACESSO|CADASTRO|PASTA\s+DIGITAL|PRIMEIRO\s+GRAU|SEGUNDO\s+GRAU|FORO\s+CENTRAL|FOI\s+PRES|COMPARECEU|DECLAROU|DEVERA|ENCONTRA\s+SE|APRESENTOU|ALEGOU|NEGOU|CONFESSOU|PRATICOU|CONDENAD|ABSOLVID|INTIMAD|CITAD|REQUER|PEDE|SEJA|CONSTAM|PRESO|FLAGRANTE|DELITO|FORAGIDO|SOLTO|CITACAO|EDITAL|REVELIA|SOLICITACAO|DILIGENCIA|ALVARA|MENOR|LTDA|EIRELI|S\.?A\.?|BANCO|PREFEITURA|MUNICIPIO|INSS|INSTITUTO\s+NACIONAL|RECLAMACAO\s+TRABALHISTA|ACAO\s+DE\s+COBRANCA|CONDOMINIO|EMPRESA|SINDICATO)\b/i;

  function limparNomeReu(bruto) {
    if (!bruto) return '';
    let s = String(bruto)
      .replace(/^\s*(?:Dr\.?|Dra\.?|Doutor(?:a)?|Adv\.?)\s+/i, '')
      .split(/\r?\n|\t|\bAv\.(?=\s|$)|\bFilh[oa](?:\s*\([oa]\))?\s+de\b|\b(?:Advogad[oa]|CPF|CNPJ|RG|M[ãa]e|Pai|Nascid[oa]|Endere[çc]o|Rua|Avenida|Processo|Classe|Assunto|Vara|Comarca|Ju[íi]zo|Telefone|E-?mail|OAB|Defensor|Autor|V[íi]tima|Testemunha|Outro)\b/i)[0];
    s = s.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ'’\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const palavras = s.split(' ').filter((w) => w.length >= 2);
    if (palavras.length < 2 || palavras.length > 10) return '';
    // Exige que TODAS as palavras (exceto preposições de/da/do/dos/das/e) comecem com maiúscula (evita texto corrido mesmo com /gi)
    const naoPrep = palavras.filter((w) => !/^(?:d[aeo]s?|di|del|e)$/i.test(w));
    if (naoPrep.length < 2) return '';
    if (!naoPrep.every((w) => /^[A-ZÀ-ÖØ-Þ]/.test(w))) return '';
    const norm = normalizar(s).toUpperCase();
    if (norm.length < 7 || RE_REU_STOP.test(norm)) return '';
    return norm;
  }

  function classificarTrechoClasse(t) {
    if (!t) return '';
    if (/\b(?:Carta\s+Precat[óo]ria|Precat[óo]ria\s+Criminal|Precat[óo]ria\s+C[íi]vel)\b/i.test(t)) return 'Carta Precatória';
    if (/\b(?:Apela[çc][ãa]o|Agravo\s+em\s+Execu[çc][ãa]o|Agravo\s+de\s+Instrumento|Recurso\s+em\s+Sentido\s+Estrito)\b/i.test(t)) return 'Recurso';
    if (/\b(?:Execu[çc][ãa]o\s+da\s+Pena|Execu[çc][ãa]o\s+Penal|Execu[çc][ãa]o\s+Criminal|Guia\s+de\s+Recolhimento)\b/i.test(t)) return 'Execução Penal';
    if (/\b(?:Auto\s+de\s+Pris[ãa]o\s+em\s+Flagrante|Comunica[çc][ãa]o\s+de\s+Flagrante|Audi[êe]ncia\s+de\s+Cust[óo]dia|APF)\b/i.test(t)) return 'APF';
    if (/\b(?:Acordo\s+de\s+N[ãa]o\s+Persecu[çc][ãa]o\s+Penal|ANPP)\b/i.test(t)) return 'ANPP';
    if (/\b(?:Inqu[ée]rito\s+Policial)\b/i.test(t)) return 'Inquérito Policial';
    if (/\b(?:Termo\s+Circunstanciado)\b/i.test(t)) return 'Termo Circunstanciado';
    if (/\b(?:Medida\s+Protetiva|Medidas\s+Protetivas\s+de\s+Urg[êe]ncia)\b/i.test(t)) return 'Medida Protetiva';
    if (/\b(?:Habeas\s+Corpus)\b/i.test(t)) return 'Habeas Corpus';
    if (/\b(?:A[çc][ãa]o\s+Penal|Procedimento\s+Especial\s+da\s+Lei\s+Antit[óo]xicos|Procedimento\s+Comum\s+Criminal)\b/i.test(t)) return 'Ação Penal';
    if (/\b(?:Medida\s+Cautelar|Pedido\s+de\s+Pris[ãa]o|Busca\s+e\s+Apreens[ãa]o|Liberdade\s+Provis[óo]ria)\b/i.test(t)) return 'Medida Cautelar';
    if (/\b(?:Incidente\s+de|Restitui[çc][ãa]o\s+de\s+Coisas|Exce[çc][ãa]o\s+de)\b/i.test(t)) return 'Incidente';
    return '';
  }

  function detectarClasseProcessual(texto) {
    const str = String(texto || '');
    // 1. Prioriza o campo explícito "Classe:" / "Classe Processual:" / "Classe Judicial:" na capa
    const cab = str.slice(0, 8000);
    const mCl = /(?:^|[\r\n\t|])\s*Classe(?:\s+(?:Processual|Judicial|da\s+A[çc][ãa]o))?\s*(?:[:\t\r\n]+)\s*([^\r\n|]{3,90})/i.exec(cab);
    if (mCl && !/^assunto\b/i.test(mCl[1].trim())) {
      // Se o campo Classe: existe na capa (ex.: "Procedimento Comum Cível"), respeita-o e NÃO cai no fallback de texto corrido!
      return classificarTrechoClasse(mCl[1]);
    }
    // 2. Fallback restrito aos 1.200 chars iniciais (título/cabeçalho), priorizando Ação Penal se vier antes de menção incidental a APF/IP
    const ini = str.slice(0, 1200);
    const mAp = /\b(?:A[çc][ãa]o\s+Penal|Procedimento\s+Especial\s+da\s+Lei\s+Antit[óo]xicos|Procedimento\s+Comum\s+Criminal)\b/i.exec(ini);
    if (mAp) {
      const antesAp = ini.slice(0, mAp.index);
      const clAntes = classificarTrechoClasse(antesAp);
      if (clAntes) return clAntes;
      return 'Ação Penal';
    }
    return classificarTrechoClasse(ini);
  }

  const RE_ADV_LINHA = new RegExp(`${LB}(?:Advogad[oa]s?|Adv\\.?)${NL}(?:[ \\t]*[:\\-|][ \\t\\r\\n]*|[ \\t]*\\r?\\n[ \\t\\r\\n]*|[ \\t]{2,})([A-ZÀ-Ý][A-Za-zÀ-ÿ \\t'.-]{4,75})`, 'gi');
  const RE_OAB_UF = /\bOAB\s*[\/\-:\s]?\s*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\s*[\/\-:\s]?\s*(?:n\.?[ºo°]?\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d{3,7})(?!\d)/gi;
  const RE_OAB_NUM_UF = /\bOAB\s*[:\-]?\s*(?:n\.?[ºo°]?\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d{3,7})(?:\s*[\/\-]\s*|\s+)(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/gi;
  const RE_ADV_STOP = /\b(?:DEFENSORIA|DEFENSOR\s+PUBLICO|DATIV[OA]|CONVENIO\s+OAB|NAO\s+INFORMAD|SEM\s+ADVOGAD|PARTICULAR|PROCURADORIA|MINISTERIO|FAZENDA|ESTADO|MUNICIPIO)\b/i;

  function extrairVinculosInfo(texto) {
    const bos = new Set();
    const ips = new Set();
    const reus = new Set();
    const advogados = new Set();
    const oabs = new Set();
    const str = String(texto || '');
    let m;

    RE_BO_DOC.lastIndex = 0;
    while ((m = RE_BO_DOC.exec(str))) {
      const ufOpt = m[1];
      if (ufOpt && ufOpt !== ufOpt.toUpperCase()) continue; // ignora "fl ", "id " em minúsculo
      const num = m[2].replace(/\s+/g, '').toUpperCase();
      // Evita fatiar CNJ ("BO nº 0001234-56.2023.8.26.0050")
      if (/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/.test(str.slice(m.index, m.index + m[0].length + 22))) continue;
      if (/^(?:19|20)\d{2}$/.test(num) || /^\d{1,2}[\/.-]\d{1,2}[\/.-](?:(?:19|20)\d{2}|\d{2})$/.test(num) || /^\d{4}-\d{2}-\d{2}$/.test(num) || /^\d{5}-\d{3}$/.test(num) || /^0+(?:[-/.]0+)*$/.test(num)) continue;
      const qtdDig = (num.match(/\d/g) || []).length;
      if (qtdDig >= 4) bos.add('BO ' + num);
    }

    RE_IP_DOC.lastIndex = 0;
    while ((m = RE_IP_DOC.exec(str))) {
      const antes = str.slice(Math.max(0, m.index - 24), m.index);
      if (/(?:endere[çc]o|acesso|conex[ãa]o|servidor|m[áa]quina|origem|host|protocolo)\s*(?:de\s+)?$/i.test(antes)) continue;
      if (/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/.test(str.slice(m.index, m.index + m[0].length + 22))) continue;
      const num = m[1].replace(/\s+/g, '').toUpperCase();
      if (/^(?:19|20)\d{2}$/.test(num) || /^\d{1,2}[\/.-]\d{1,2}[\/.-](?:(?:19|20)\d{2}|\d{2})$/.test(num) || /^\d{4}-\d{2}-\d{2}$/.test(num) || /^\d{5}-\d{3}$/.test(num) || /^0+(?:[-/.]0+)*$/.test(num) || /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(num)) continue;
      const qtdDig = (num.match(/\d/g) || []).length;
      if (qtdDig >= 4) ips.add('IP ' + num);
    }

    RE_REU_LINHA.lastIndex = 0;
    while ((m = RE_REU_LINHA.exec(str))) {
      // Bloqueia prefixo de e-mail "Re: ..." (somente aceita "Ré"/"RÉ" acentuado para o feminino singular)
      if (/^re$/i.test(m[1])) continue;
      const nome = limparNomeReu(m[2]);
      if (nome) reus.add(nome);
      if (reus.size >= 25) break;
    }

    RE_REU_JSON.lastIndex = 0;
    while ((m = RE_REU_JSON.exec(str))) {
      const nome = limparNomeReu(m[1]);
      if (nome) reus.add(nome);
      if (reus.size >= 25) break;
    }

    const reDenunciou = /\b(?:[Dd]enunciou|DENUNCIOU|[Oo]fereceu\s+den[úu]ncia\s+(?:em\s+face\s+de|contra)|OFERECEU\s+DEN[ÚU]NCIA\s+(?:EM\s+FACE\s+DE|CONTRA)|[Cc]ondeno\s+(?:os?\s+r[ée]us?|as?\s+r[ée]s?)|CONDENO\s+(?:OS?\s+R[ÉE]US?|AS?\s+R[ÉE]S?))\s+([A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ]{1,}(?:\s+(?:d[aeo]s?|D[AEO]S?|di|DI|del|DEL|e|E|[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ]{1,})){1,6})(?=[,;.\s]|$)/g;
    while ((m = reDenunciou.exec(str))) {
      const nome = limparNomeReu(m[1]);
      if (nome) reus.add(nome);
      if (reus.size >= 25) break;
    }

    RE_ADV_LINHA.lastIndex = 0;
    while ((m = RE_ADV_LINHA.exec(str))) {
      const nome = limparNomeReu(m[1]);
      if (nome && !RE_ADV_STOP.test(nome)) advogados.add(nome);
      if (advogados.size >= 20) break;
    }

    RE_OAB_UF.lastIndex = 0;
    while ((m = RE_OAB_UF.exec(str))) {
      const num = m[2].replace(/\D/g, '').replace(/^0+/, '');
      if (num.length >= 3 && num.length <= 7) oabs.add(`OAB/${m[1].toUpperCase()} ${num}`);
      if (oabs.size >= 20) break;
    }

    RE_OAB_NUM_UF.lastIndex = 0;
    while ((m = RE_OAB_NUM_UF.exec(str))) {
      const num = m[1].replace(/\D/g, '').replace(/^0+/, '');
      if (num.length >= 3 && num.length <= 7) oabs.add(`OAB/${m[2].toUpperCase()} ${num}`);
      if (oabs.size >= 20) break;
    }

    return {
      bos: Array.from(bos),
      ips: Array.from(ips),
      reus: Array.from(reus),
      advogados: Array.from(advogados),
      oabs: Array.from(oabs),
      classe: detectarClasseProcessual(str)
    };
  }

  const CLASSES_PRINCIPAIS = new Set(['Ação Penal', 'Inquérito Policial', 'Termo Circunstanciado', 'APF', 'ANPP']);
  const CLASSES_ACESSORIAS = new Set(['Carta Precatória', 'Execução Penal', 'Incidente', 'Recurso', 'Habeas Corpus', 'Medida Cautelar', 'Medida Protetiva']);

  function candidatoEhAcessorioNoTexto(str, idxCand, lenCand) {
    const antes = str.slice(Math.max(0, idxCand - 70), idxCand);
    const depois = str.slice(idxCand + lenCand, idxCand + lenCand + 65);
    if (/(?:carta\s+precat[óo]ria|precat[óo]ria|habeas\s+corpus|liberdade\s+provis[óo]ria|relaxamento\s+de\s+flagrante|busca\s+e\s+apreens[ãa]o|medida\s+(?:cautelar|protetiva)|incidentes?(?:\s+de|,)?|cumprimento\s+de\s+senten[çc]a|execu[çc][ãa]o\s+(?:penal|da\s+pena|criminal|de\s+senten[çc]a)|apela[çc][ãa]o|agravo(?:\s+em\s+execu[çc][ãa]o|\s+de\s+instrumento)?|recurso\s+em\s+sentido\s+estrito)\s*(?:criminal|c[íi]vel)?\s*(?:n\.?[ºo°]?\.?\s*)?[:\-–]?\s*$/i.test(antes)) {
      return true;
    }
    if (/^\s*[\(\[\-–]?\s*(?:carta\s+precat[óo]ria|precat[óo]ria|habeas\s+corpus|liberdade\s+provis[óo]ria|busca\s+e\s+apreens[ãa]o|medida\s+(?:cautelar|protetiva)|incidente|cumprimento\s+de\s+senten[çc]a|execu[çc][ãa]o\s+(?:penal|da\s+pena|criminal|de\s+senten[çc]a)|apela[çc][ãa]o|agravo)/i.test(depois)) {
      return true;
    }
    return false;
  }

  function anoDeCNJ(c) {
    const m = /^\d{7}-\d{2}\.(\d{4})\.\d\.\d{2}\.\d{4}$/.exec(String(c || '').trim());
    return m ? (parseInt(m[1], 10) || 0) : 0;
  }

  const RE_NAO_ORIGEM_CTX = /\b(?:jurisprudencia|ementa|precedente|stj|stf|resp|aresp|agrg|sumula|folha\s+de\s+antecedentes|certidao\s+de\s+antecedentes|antecedentes\s+criminais|maus\s+antecedentes|reinciden|distribuicoes\s+criminais|certidao\s+de\s+distribuicao|certidao\s+de\s+objeto\s+e\s+pe|certidao\s+(?:positiva|negativa)\s+criminal|sivec|sinic|infoseg|bnmp|folha\s+corrida|condenacao\s+anterior|outros\s+processos|nao\s+se\s+refere|nao\s+ha\s+vinculo|sem\s+vinculo)\b/i;

  function extrairProcessoPrincipal(texto, cnjAtualRaw, classeConhecida) {
    const str = String(texto || '');
    const cnjAtual = acharProcesso(cnjAtualRaw) || String(cnjAtualRaw || '').trim();
    const cabNorm = normalizar(str.slice(0, 600));
    const mAntec = /\b(?:folha\s+de\s+antecedentes|certidao\s+de\s+antecedentes|certidao\s+de\s+distribuicao\s+criminal|distribuicoes\s+criminais|certidao\s+de\s+objeto\s+e\s+pe|certidao\s+(?:positiva|negativa)\s+criminal|sivec|sinic|infoseg|folha\s+corrida|rol\s+de\s+culpados)\b/i.exec(cabNorm);
    if (mAntec) {
      const antesAnt = cabNorm.slice(Math.max(0, mAntec.index - 45), mAntec.index);
      const ehAtoProc = /\b(?:despacho|decisao|sentenca|denuncia|carta\s+precatoria)\b/.test(cabNorm) || /\b(?:junte-se|juntada|requisite|oficie|expeca-se|solicite|conforme)\b/.test(antesAnt);
      if (!ehAtoProc) return null;
    }
    const classe = classeConhecida || detectarClasseProcessual(str);
    const anoAtual = anoDeCNJ(cnjAtual);
    const anoValidoParaPrincipal = (cand) => {
      const anoCand = anoDeCNJ(cand);
      return !(anoAtual && anoCand && anoCand > anoAtual);
    };
    const contextoLimpoOrigem = (sBase, idxCand) => !RE_NAO_ORIGEM_CTX.test(normalizar(sBase.slice(Math.max(0, idxCand - 140), idxCand + 80)));

    // Regra da cadeia processual (Módulo 3.1): Ação Penal já é o topo da cadeia principal — nunca tem "Processo Principal" acima dela
    if (classe === 'Ação Penal') return null;

    // Se o processo atual já for um principal investigativo/flagrante (IP, TCO, APF, ANPP),
    // só aponta como "Processo Principal" uma Ação Penal explícita vinculada (nunca Carta Precatória ou outro acessório!)
    if (CLASSES_PRINCIPAIS.has(classe)) {
      const reAcaoPenal = /(?:a[çc][ãa]o\s+penal|processo\s+principal)\s*(?:n\.?[ºo°]?\.?\s*)?[:\-–]?\s*(?:autos\s+n\.?[ºo°]?\.?\s*)?(\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})/gi;
      let mAp;
      while ((mAp = reAcaoPenal.exec(str))) {
        const cand = mAp[1];
        const idxC = mAp.index + mAp[0].lastIndexOf(cand);
        const anoCand = anoDeCNJ(cand);
        const anoValidoAp = classe === 'ANPP' ? !(anoAtual && anoCand && anoCand > anoAtual) : !(anoAtual && anoCand && anoCand < anoAtual);
        if (cand !== cnjAtual && validarCNJ(cand) && anoValidoAp && contextoLimpoOrigem(str, idxC) && !candidatoEhAcessorioNoTexto(str, idxC, cand.length)) {
          return { numero: cand, classeDerivada: classe, motivo: 'Ação Penal vinculada' };
        }
      }
      return null;
    }

    const ehDerivado = CLASSES_ACESSORIAS.has(classe);
    const reOrigem = /(?:processo\s+(?:principal|de\s+origem|origin[áa]rio|refer[êe]ncia|condenat[óo]rio)|autos\s+(?:principais|de\s+origem|origin[áa]rios)|oriund[oa]\s+d[oe]s?\s+(?:processo|autos)|extra[íi]d[oa]\s+d[oe]s?\s+(?:processo|autos)|ju[íi]zo\s+deprecante|carta\s+precat[óo]ria\s+(?:extra[íi]da|oriunda|referente)\s+(?:d[oe]s?\s+|a[oe]s?\s+)?(?:processo|autos|a[çc][ãa]o\s+penal)|processo\s+n\.?[ºo°]?\.?\s*de\s+origem)[\s\S]{0,120}?(\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})/gi;
    let m;
    while ((m = reOrigem.exec(str))) {
      const cand = m[1];
      const idxC = m.index + m[0].lastIndexOf(cand);
      if (cand !== cnjAtual && validarCNJ(cand) && anoValidoParaPrincipal(cand) && contextoLimpoOrigem(str, idxC) && !candidatoEhAcessorioNoTexto(str, idxC, cand.length)) {
        return { numero: cand, classeDerivada: classe || 'Processo Derivado', motivo: 'Origem explícita nos autos' };
      }
    }
    // Se for explicitamente acessório/derivado (Carta Precatória, Execução Penal, etc.), aceita outro CNJ no topo SOMENTE se houver exatamente 2 CNJs distintos, ano <= anoAtual e o outro não for acessório/incidente
    if (ehDerivado) {
      const topo = str.slice(0, 8000);
      const cands = new Map();
      RE_CNJ.lastIndex = 0;
      while ((m = RE_CNJ.exec(topo))) {
        if (validarCNJ(m[0]) && !cands.has(m[0])) cands.set(m[0], m.index);
      }
      if (cands.size === 2 && cands.has(cnjAtual)) {
        for (const [cand, idxC] of cands.entries()) {
          if (cand !== cnjAtual && anoValidoParaPrincipal(cand) && contextoLimpoOrigem(topo, idxC) && !candidatoEhAcessorioNoTexto(topo, idxC, cand.length)) {
            return { numero: cand, classeDerivada: classe, motivo: `CNJ citado em ${classe}` };
          }
        }
      }
    }
    return null;
  }

  function urlEsajDireta(origin, c, basePath) {
    const bp = basePath || '/cpopg';
    const m = /^(\d{7}-\d{2}\.\d{4})\.\d\.\d{2}\.(\d{4})$/.exec(c);
    return m
      ? `${origin}${bp}/search.do?conversationId=&cbPesquisa=NUMPROC&numeroDigitoAnoUnificado=${encodeURIComponent(m[1])}&foroNumeroUnificado=${encodeURIComponent(m[2])}&dadosConsulta.valorConsultaNuUnificado=${encodeURIComponent(c)}&dadosConsulta.tipoNuProcesso=UNIFICADO`
      : `${origin}${bp}/open.do`;
  }

  const TRIBUNAIS_CNJ = {
    '8.01': { sigla: 'TJAC', url: (c) => urlEsajDireta('https://esaj.tjac.jus.br', c) },
    '8.02': { sigla: 'TJAL', url: (c) => urlEsajDireta('https://www2.tjal.jus.br', c) },
    '8.03': { sigla: 'TJAP', url: (c) => `https://pje.tjap.jus.br/1gconsulta/ConsultaPublica/listView.seam` },
    '8.04': { sigla: 'TJAM', url: (c) => urlEsajDireta('https://consultasaj.tjam.jus.br', c) },
    '8.05': { sigla: 'TJBA', url: (c) => `https://consultapublicapje.tjba.jus.br/pje/ConsultaPublica/listView.seam` },
    '8.06': { sigla: 'TJCE', url: (c) => urlEsajDireta('https://esaj.tjce.jus.br', c) },
    '8.07': { sigla: 'TJDFT', url: (c) => `https://pje-consultapublica.tjdft.jus.br/consultapublica/ConsultaPublica/listView.seam` },
    '8.08': { sigla: 'TJES', url: (c) => `https://sistemas.tjes.jus.br/pje/ConsultaPublica/listView.seam` },
    '8.09': { sigla: 'TJGO', url: (c) => `https://projudi.tjgo.jus.br/BuscaProcesso` },
    '8.10': { sigla: 'TJMA', url: (c) => `https://pje.tjma.jus.br/pje/ConsultaPublica/listView.seam` },
    '8.11': { sigla: 'TJMT', url: (c) => `https://consultaprocessual.tjmt.jus.br/` },
    '8.12': { sigla: 'TJMS', url: (c) => urlEsajDireta('https://esaj.tjms.jus.br', c, '/cpopg5') },
    '8.13': { sigla: 'TJMG', url: (c) => `https://pje-consulta-publica.tjmg.jus.br/` },
    '8.14': { sigla: 'TJPA', url: (c) => `https://consulta-processual-unificada-prd.tjpa.jus.br/#/consulta` },
    '8.15': { sigla: 'TJPB', url: (c) => `https://consultapublica.tjpb.jus.br/pje/ConsultaPublica/listView.seam` },
    '8.16': { sigla: 'TJPR', url: (c) => `https://consulta.tjpr.jus.br/projudi_consulta/` },
    '8.17': { sigla: 'TJPE', url: (c) => `https://srv01.tjpe.jus.br/consultaprocessualunificada/` },
    '8.18': { sigla: 'TJPI', url: (c) => `https://pje.tjpi.jus.br/1g/ConsultaPublica/listView.seam` },
    '8.19': { sigla: 'TJRJ', url: (c) => `https://www3.tjrj.jus.br/consultaprocessual/#/consultapublica?numProcesso=${encodeURIComponent(c)}` },
    '8.20': { sigla: 'TJRN', url: (c) => `https://pje1gconsulta.tjrn.jus.br/consultapublica/ConsultaPublica/listView.seam` },
    '8.21': { sigla: 'TJRS', url: (c) => `https://consulta.tjrs.jus.br/consulta-processual/` },
    '8.22': { sigla: 'TJRO', url: (c) => `https://pjepg.tjro.jus.br/consulta/ConsultaPublica/listView.seam` },
    '8.23': { sigla: 'TJRR', url: (c) => `https://pje.tjrr.jus.br/pje/ConsultaPublica/listView.seam` },
    '8.24': { sigla: 'TJSC', url: (c) => `https://eprocwebcon.tjsc.jus.br/consulta1g/externo_controlador.php?acao=processo_consulta_publica` },
    '8.25': { sigla: 'TJSE', url: (c) => `https://www.tjse.jus.br/portal/consultas/nova-consulta-processual` },
    '8.26': { sigla: 'TJSP', url: (c) => urlEsajDireta('https://esaj.tjsp.jus.br', c) },
    '8.27': { sigla: 'TJTO', url: (c) => `https://eproc1.tjto.jus.br/eprocV2_prod_1grau/externo_controlador.php?acao=processo_consulta_publica_tjto` },
    '4.01': { sigla: 'TRF1', url: (c) => `https://pje1g-consultapublica.trf1.jus.br/consultapublica/ConsultaPublica/listView.seam` },
    '4.02': { sigla: 'TRF2', url: (c) => `https://eproc-consulta.trf2.jus.br/eproc/externo_controlador.php?acao=processo_consulta_publica` },
    '4.03': { sigla: 'TRF3', url: (c) => `https://pje1g-jus.trf3.jus.br/pje/ConsultaPublica/listView.seam` },
    '4.04': { sigla: 'TRF4', url: (c) => `https://consulta.trf4.jus.br/trf4/controlador.php?acao=consulta_processual_pesquisa` },
    '4.05': { sigla: 'TRF5', url: (c) => `https://pje.trf5.jus.br/pjeconsulta/ConsultaPublica/listView.seam` },
    '4.06': { sigla: 'TRF6', url: (c) => `https://pje1g.trf6.jus.br/consultapublica/ConsultaPublica/listView.seam` },
    '1.00': { sigla: 'STF', url: () => `https://portal.stf.jus.br/processos/` },
    '2.00': { sigla: 'CNJ', url: () => `https://www.cnj.jus.br/pjecnj/ConsultaPublica/listView.seam` },
    '3.00': { sigla: 'STJ', url: () => `https://processo.stj.jus.br/processo/pesquisa/` },
    '5.00': { sigla: 'TST', url: () => `https://consultaprocessual.tst.jus.br/consultaProcessual/consultaTstNumUnica.do` },
    '9.13': { sigla: 'TJMMG', url: () => `https://eproc1g.tjmmg.jus.br/eproc/externo_controlador.php?acao=processo_consulta_publica` },
    '9.21': { sigla: 'TJMRS', url: () => `https://eproc1g.tjmrs.jus.br/eproc/externo_controlador.php?acao=processo_consulta_publica` },
    '9.26': { sigla: 'TJMSP', url: () => `https://eproc1g.tjmsp.jus.br/eproc/externo_controlador.php?acao=processo_consulta_publica` }
  };
  const UF_TR_MAP = { '01':'AC','02':'AL','03':'AP','04':'AM','05':'BA','06':'CE','07':'DF','08':'ES','09':'GO','10':'MA','11':'MT','12':'MS','13':'MG','14':'PA','15':'PB','16':'PR','17':'PE','18':'PI','19':'RJ','20':'RN','21':'RS','22':'RO','23':'RR','24':'SC','25':'SE','26':'SP','27':'TO' };

  function urlsParaCNJ(cnj) {
    const rawC = String(cnj || '').trim();
    const c = acharProcesso(rawC) || (/^\d{20}$/.test(rawC) ? formatarCNJ(rawC) : rawC);
    const m = /^\d{7}-\d{2}\.\d{4}\.(\d)\.(\d{2})\.\d{4}$/.exec(c);
    let sigla = 'Tribunal';
    let urlTribunal = null;
    if (m) {
      const chave = `${m[1]}.${m[2]}`;
      const info = TRIBUNAIS_CNJ[chave];
      if (info) {
        sigla = info.sigla;
        urlTribunal = info.url(c);
      } else if (m[1] === '5') {
        const reg = Number(m[2]);
        if (reg >= 1 && reg <= 24) {
          sigla = `TRT${reg}`;
          urlTribunal = `https://pje.trt${reg}.jus.br/consultaprocessual/detalhe-processo/${encodeURIComponent(c)}/1`;
        }
      } else if (m[1] === '6') {
        sigla = m[2] === '00' ? 'TSE' : (UF_TR_MAP[m[2]] ? `TRE-${UF_TR_MAP[m[2]]}` : 'TRE');
        urlTribunal = `https://consultaunificadapje.tse.jus.br/#/public/inicial/index`;
      } else if (m[1] === '7') {
        sigla = m[2] === '00' ? 'STM' : 'JMU';
        urlTribunal = `https://eproc1g.stm.jus.br/eproc_1g_prod/externo_controlador.php?acao=processo_consulta_publica`;
      }
    }
    return {
      sigla,
      urlTribunal,
      urlJusbrasil: c ? `https://app.jusbrasilsolucoes.com.br/bgc/processos/${encodeURIComponent(c)}` : null,
      urlEscavador: c ? `https://www.escavador.com/busca?qo=t&q=${encodeURIComponent(c)}` : null
    };
  }

  // Regras operacionais do Manual Fidelity v1.1 (Cível Isento, SEEU, Idade/TJ MENOR, Orientação de Salvamento e Exceções de Polo)
  const ORIENTACAO_CLASSE = {
    'APF': 'APF: salve o APF e também o desdobramento (IP ou Ação Penal); se em segredo, APF isolado vale.',
    'ANPP': 'ANPP: se houver IP de origem, salve ambos (início + situação atual).',
    'Carta Precatória': 'Precatória: rastreie o principal no JB/Juspro/Escavador; se inacessível, salve TODAS as precatórias.',
    'Execução Penal': 'Execução Penal: se a Ação Penal estiver em segredo/fora da base, salve a Execução.',
    'Recurso': 'Apelação/Recurso: se a Ação Penal estiver em segredo, salve o recurso (traz sentença e acórdão). Atenção: APELANTE salva no criminal se a outra parte for órgão público/MP.',
    'Habeas Corpus': 'HC (acessório): salve como PACIENTE apenas se o processo principal não estiver acessível.'
  };

  function analisarRegrasOperacionais(texto, cnjAtual, classe, nascimentos, sistemaId) {
    const str = String(texto || '');
    const alertas = [];

    // 1. Remessa ao SEEU (busca obrigatória por documento)
    if (sistemaId !== 'seeu' && /\bSEEU\b|Sistema\s+Eletr[ôo]nico\s+de\s+Execu[çc][ãa]o\s+Unificad/i.test(str)) {
      alertas.push({
        id: 'seeu',
        nivel: 'warn',
        texto: 'Remessa ao SEEU citada — busca obrigatória por documento no SEEU',
        linkUrl: 'https://seeu.pje.jus.br/seeu/',
        linkTxt: '↗ SEEU'
      });
    }

    // 2. Processos cíveis isentos (Pensão, Benefícios, Tutela, Curatela — exceção: Execução de Alimentos e ações criminais/protetivas)
    const topo = str.slice(0, 8000);
    const ehCriminal = CLASSES_PRINCIPAIS.has(classe) || classe === 'Execução Penal' || classe === 'Medida Protetiva' || classe === 'Habeas Corpus';
    const ehExecAlimentos = /execu[çc][ãa]o\s+de\s+alimentos|cumprimento\s+de\s+senten[çc]a\s+de\s+alimentos|pris[ãa]o\s+civil\s+por\s+alimentos/i.test(topo);
    const ehBenefPrev = /\b(?:benef[íi]cio\s+previdenci[áa]rio|concess[ãa]o\s+de\s+(?:aux[íi]lio[-\s]doen[çc]a|aposentadoria|benef[íi]cio)|revis[ãa]o\s+de\s+(?:aposentadoria|benef[íi]cio)|restabelecimento\s+de\s+(?:aux[íi]lio[-\s]doen[çc]a|benef[íi]cio)|(?:aux[íi]lio[-\s]doen[çc]a|aposentadoria)[^.\n]{0,60}\bINSS\b|\bINSS\b[^.\n]{0,60}(?:aux[íi]lio[-\s]doen[çc]a|aposentadoria))\b/i.test(topo);
    if (!ehCriminal && !ehExecAlimentos && (ehBenefPrev || /\b(?:pens[ãa]o\s+aliment[íi]cia|a[çc][ãa]o\s+de\s+alimentos|revisional\s+de\s+alimentos|exonera[çc][ãa]o\s+de\s+alimentos|guarda\s+e\s+alimentos|curatela|interdi[çc][ãa]o|tutela\s+de\s+menor)\b/i.test(topo))) {
      alertas.push({
        id: 'civel_isento',
        nivel: 'info',
        texto: 'Possível cível isento (pensão/benefício/tutela/curatela) — verificar regra de exclusão (exceto execução de alimentos).'
      });
    }

    // 3. Checagem de idade na distribuição do CNJ (TJ MENOR / <=15 anos) — prioriza a regra mais estrita
    const cnjNorm = acharProcesso(cnjAtual) || String(cnjAtual || '').trim();
    const mCnjInfo = /^\d{7}-\d{2}\.(\d{4})\.(\d)\.(\d{2})\./.exec(cnjNorm);
    if (mCnjInfo && Array.isArray(nascimentos) && nascimentos.length) {
      const anoDist = Number(mCnjInfo[1]);
      let menor15 = null;
      let tjMenor = null;
      for (const n of nascimentos) {
        const val = (n && typeof n === 'object') ? n.v : n;
        const mN = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(val || ''));
        if (!mN) continue;
        const mesNasc = Number(mN[2]);
        const idadeBruta = anoDist - Number(mN[3]);
        // Quem completa 18 anos só no fim do ano de distribuição (out–dez) foi menor na maior parte do ano
        const idade = (idadeBruta === 18 && mesNasc >= 10) ? 17 : idadeBruta;
        if (idade >= 0 && idade <= 15 && (menor15 === null || idade < menor15)) {
          menor15 = idade;
        } else if (idade >= 16 && idade < 18 && (tjMenor === null || idade < tjMenor)) {
          tjMenor = idade;
        }
      }
      if (menor15 !== null) {
        alertas.push({
          id: 'menor15',
          nivel: 'warn',
          texto: `Data de nasc. detectada (~${menor15} anos na distribuição): se for do pesquisado e ≤15 com a família, NÃO salvar; se confirmado menor, marcar "TJ MENOR".`
        });
      } else if (tjMenor !== null) {
        alertas.push({
          id: 'tj_menor',
          nivel: 'warn',
          texto: `Data de nasc. detectada (~${tjMenor} anos na distribuição): se for do pesquisado, salvar com pendência "TJ MENOR".`
        });
      }
    }

    // 4. Orientação rápida de salvamento por classe processual (Quadro 5.7)
    if (classe && ORIENTACAO_CLASSE[classe]) {
      alertas.push({
        id: 'classe_' + classe,
        nivel: 'tip',
        texto: ORIENTACAO_CLASSE[classe]
      });
    }

    // 5. Regra TRT (Módulo 7)
    if ((mCnjInfo && mCnjInfo[2] === '5') || /^trt/i.test(String(sistemaId || ''))) {
      alertas.push({
        id: 'regra_trt',
        nivel: 'info',
        texto: 'TRT: NÃO salvar quando o candidato aparecer como TESTEMUNHA, ADVOGADO ou TERCEIRO INTERESSADO.'
      });
    }

    return alertas;
  }

  root.JusParser = {
    TIPOS, ROTULOS, normalizar, compactar, hashTexto, validarCPF, validarCNPJ, validarCNJ, acharProcesso,
    CLASSES_PRINCIPAIS, CLASSES_ACESSORIAS, extrair, extrairVinculosInfo, extrairProcessoPrincipal, detectarClasseProcessual, urlsParaCNJ, analisarRegrasOperacionais,
    novoRepositorio, limparRepositorio, adicionar, mesclar, listar, formatarResumo, paraCSV, jsonTexto
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.JusParser;
})(typeof self !== 'undefined' ? self : globalThis);
