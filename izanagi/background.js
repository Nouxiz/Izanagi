// Izanagi v4.7.3 — Service Worker (BG_FETCH anti-CORS + Motor de Vínculos de Sessão Cirúrgico + OCR Local Offscreen)
'use strict';

const MAX_BYTES = 25 * 1024 * 1024;
let offscreenCriando = null;
let offscreenFechando = null;
let ocrJobsAtivos = 0;
let ocrKeepAliveTimer = null;
const ocrCancelados = new Set();
const ocrFetchCtrls = new Map();

function atualizarKeepAliveOcr() {
  if (ocrJobsAtivos > 0 && !ocrKeepAliveTimer) {
    ocrKeepAliveTimer = setInterval(() => {
      try { chrome.runtime.getPlatformInfo && chrome.runtime.getPlatformInfo(() => {}); } catch (e) {}
    }, 20000);
  } else if (ocrJobsAtivos <= 0 && ocrKeepAliveTimer) {
    clearInterval(ocrKeepAliveTimer);
    ocrKeepAliveTimer = null;
  }
}

async function pingOffscreen(tentativas) {
  for (let i = 0; i < tentativas; i++) {
    try {
      const pong = await chrome.runtime.sendMessage({ acao: 'OFFSCREEN_PING' });
      if (pong && pong.ok) return true;
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

async function garantirOffscreenOcr() {
  if (!chrome.offscreen) throw new Error('API offscreen indisponivel');
  if (offscreenFechando) {
    try { await offscreenFechando; } catch (e) {}
  }
  if (!offscreenCriando) {
    offscreenCriando = (async () => {
      const criar = async () => {
        try {
          await chrome.offscreen.createDocument({
            url: 'ocr/ocr.html',
            reasons: ['WORKERS'],
            justification: 'Executar OCR 100% local em PDFs escaneados via PDF.js e Tesseract.js WASM'
          });
        } catch (e) {
          if (!/single offscreen/i.test((e && e.message) || '')) throw e;
        }
      };
      let jaExiste = false;
      if (chrome.runtime.getContexts) {
        const ctxs = await chrome.runtime.getContexts({
          contextTypes: ['OFFSCREEN_DOCUMENT'],
          documentUrls: [chrome.runtime.getURL('ocr/ocr.html')]
        });
        if (ctxs && ctxs.length > 0) jaExiste = true;
      }
      if (!jaExiste) await criar();
      if (await pingOffscreen(50)) return;
      // Recuperação automática: só recria o offscreen se não houver outro job OCR ativo em paralelo
      if (ocrJobsAtivos <= 1) {
        try { await chrome.offscreen.closeDocument(); } catch (e) {}
        await criar();
        if (await pingOffscreen(50)) return;
      }
      throw new Error('offscreen OCR nao respondeu');
    })().finally(() => { offscreenCriando = null; });
  }
  await offscreenCriando;
}

const HOST_SEM_CREDENCIAIS = /(?:^|\.)(?:storage\.googleapis\.com|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com)$/i;
const RE_URL_ASSINADA = /(?:^|[?&])(?:X-Goog-Signature|X-Amz-Signature|X-Amz-Credential|X-Amz-Security-Token|AWSAccessKeyId)=/i;

function credenciaisSegurasBg(rawUrl, credentials) {
  if (credentials !== 'include') return 'omit';
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' || HOST_SEM_CREDENCIAIS.test(u.hostname) || RE_URL_ASSINADA.test(u.search)) return 'omit';
    return 'include';
  } catch (e) {
    return 'omit';
  }
}

async function lerBytesComLimite(resp, maxBytes) {
  if (resp.body && typeof resp.body.getReader === 'function') {
    const reader = resp.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength) {
          total += value.byteLength;
          if (total > maxBytes) {
            try { await reader.cancel(); } catch (e) {}
            chunks.length = 0;
            return null;
          }
          chunks.push(value);
        }
      }
    } catch (e) {
      chunks.length = 0;
      try { await reader.cancel(); } catch (e2) {}
      throw e;
    }
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.byteLength; }
    chunks.length = 0;
    return out;
  }
  const buf = await resp.arrayBuffer();
  if (buf.byteLength > maxBytes) return null;
  return new Uint8Array(buf);
}

async function fetchComoB64(url, credentials, externalCtrl) {
  const ctrl = externalCtrl || new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const curUrl = String(url || '');
    if (!urlPermitidaBg(curUrl)) return { ok: false, status: 403, error: 'url nao permitida' };
    const curCred = credenciaisSegurasBg(curUrl, credentials);
    // Usa redirect:'follow' porque redirect:'manual' em Chromium MV3 retorna sempre 'opaqueredirect' (status 0)
    const resp = await fetch(curUrl, { credentials: curCred, redirect: 'follow', signal: ctrl.signal });
    const finalUrl = (resp && resp.url) || curUrl;
    if (finalUrl && !urlPermitidaBg(finalUrl)) {
      try { if (resp && resp.body) await resp.body.cancel(); } catch (e) {}
      return { ok: false, status: 403, error: 'redirect nao permitido' };
    }
    if (!resp || !resp.ok) return { ok: false, status: (resp && resp.status) || 0 };
    const len = Number((resp.headers && resp.headers.get('content-length')) || 0);
    if (len > MAX_BYTES) return { ok: false, status: 413 };
    let bytes = await lerBytesComLimite(resp, MAX_BYTES);
    if (!bytes) return { ok: false, status: 413 };
    const partes = [];
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      partes.push(String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK)));
    }
    bytes = null;
    const binStr = partes.join('');
    partes.length = 0;
    return {
      ok: true,
      status: resp.status,
      ct: (resp.headers && resp.headers.get('content-type')) || '',
      url: finalUrl,
      redirected: !!resp.redirected,
      b64: btoa(binStr)
    };
  } catch (e) {
    return { ok: false, error: (e && e.message) || 'fetch error' };
  } finally {
    clearTimeout(t);
  }
}
const SESSION_KEY = 'izanagi_sessao_procs';
const MAX_PROCS_SESSAO = 60;
let sessaoQueue = Promise.resolve();

// Pares direcionais [anterior, posterior]: o 2º é gerado durante ou depois do 1º (exige anoPosterior >= anoAnterior)
const PARES_DIRECIONAIS = [
  ['Ação Penal', 'Execução Penal'],
  ['Ação Penal', 'Carta Precatória'],
  ['Ação Penal', 'Recurso'],
  ['Ação Penal', 'Incidente'],
  ['Termo Circunstanciado', 'Execução Penal'],
  ['Termo Circunstanciado', 'Carta Precatória'],
  ['Termo Circunstanciado', 'Ação Penal'],
  ['Termo Circunstanciado', 'Recurso'],
  ['Termo Circunstanciado', 'Incidente'],
  ['Inquérito Policial', 'Execução Penal'],
  ['Inquérito Policial', 'Carta Precatória'],
  ['Inquérito Policial', 'Ação Penal'],
  ['Inquérito Policial', 'Recurso'],
  ['Inquérito Policial', 'Incidente'],
  ['APF', 'Ação Penal'],
  ['APF', 'Execução Penal'],
  ['APF', 'Carta Precatória'],
  ['APF', 'Recurso'],
  ['APF', 'Incidente'],
  ['Execução Penal', 'Carta Precatória'],
  ['Execução Penal', 'Recurso'],
  ['Execução Penal', 'Incidente']
];

// Pares complementares sem ordem cronológica rígida entre anos
const PARES_BIDIRECIONAIS = [
  ['APF', 'Inquérito Policial'],
  ['APF', 'Medida Cautelar'],
  ['APF', 'Medida Protetiva'],
  ['Inquérito Policial', 'Medida Cautelar'],
  ['Inquérito Policial', 'Medida Protetiva'],
  ['Ação Penal', 'Habeas Corpus'],
  ['Termo Circunstanciado', 'Medida Protetiva'],
  ['ANPP', 'Inquérito Policial'],
  ['ANPP', 'Ação Penal'],
  ['ANPP', 'APF'],
  ['ANPP', 'Termo Circunstanciado'],
  ['Habeas Corpus', 'APF'],
  ['Habeas Corpus', 'Inquérito Policial'],
  ['Habeas Corpus', 'Execução Penal'],
  ['Medida Cautelar', 'Ação Penal'],
  ['Medida Protetiva', 'Ação Penal'],
  ['Recurso', 'Habeas Corpus']
];

function avaliarCronologiaClasses(c1, c2, ano1, ano2) {
  if (!c1 || !c2 || c1 === c2) return { complementar: false, incompativel: false };
  for (const [ant, post] of PARES_DIRECIONAIS) {
    if (c1 === ant && c2 === post) {
      if (ano1 && ano2 && ano2 < ano1) return { complementar: false, incompativel: true };
      return { complementar: true, incompativel: false };
    }
    if (c1 === post && c2 === ant) {
      if (ano1 && ano2 && ano1 < ano2) return { complementar: false, incompativel: true };
      return { complementar: true, incompativel: false };
    }
  }
  const bi = PARES_BIDIRECIONAIS.some(([a, b]) => (a === c1 && b === c2) || (a === c2 && b === c1));
  return { complementar: bi, incompativel: false };
}

function unirUnicos(a, b, limite) {
  const la = Array.isArray(a) ? a : [];
  const lb = Array.isArray(b) ? b : [];
  const s = new Set([...la, ...lb].filter(Boolean));
  return Array.from(s).slice(0, limite || 50);
}

function intersecao(a, b) {
  if (!a || !a.length || !b || !b.length) return [];
  const sb = new Set(b);
  return a.filter((x) => sb.has(x));
}

// Normaliza BO/RDO/IP para cruzar "BO 001234/2024", "BO 1234-2024" e "BO 1234/24" como o mesmo documento
function normDocId(s) {
  const corpo = String(s || '').trim().toUpperCase().replace(/^(?:BO|IP)\s+/, '').replace(/\s*([-/.])\s*/g, '$1');
  const partes = corpo.split(/[-/.]+/).filter(Boolean);
  const temAno4 = partes.some((p) => /^(?:19|20)\d{2}$/.test(p));
  const out = [];
  for (let i = 0; i < partes.length; i++) {
    const m = /^([A-Z]*)(\d+)$/.exec(partes[i]);
    if (m) {
      let num = m[2].replace(/^0+(?=\d)/, '');
      if (i === partes.length - 1 && partes.length === 2 && !temAno4 && !m[1] && m[2].length === 2) {
        const yr = parseInt(m[2], 10);
        num = String(yr <= 35 ? 2000 + yr : 1900 + yr);
      }
      out.push(m[1] + num);
    } else {
      out.push(partes[i]);
    }
  }
  return out.join('/');
}

function intersecaoDocs(a, b) {
  if (!a || !a.length || !b || !b.length) return [];
  const mapaB = new Map();
  for (const y of b) {
    const k = normDocId(y);
    if (k && !mapaB.has(k)) mapaB.set(k, y);
  }
  const achados = [];
  const vistos = new Set();
  for (const x of a) {
    const k = normDocId(x);
    if (k && mapaB.has(k) && !vistos.has(k)) {
      vistos.add(k);
      achados.push(x);
    }
  }
  return achados;
}

function normJuizo(j) {
  return String(j || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}

async function lerSessao() {
  const res = await chrome.storage.session.get(SESSION_KEY);
  return (res && res[SESSION_KEY] && typeof res[SESSION_KEY] === 'object') ? res[SESSION_KEY] : {};
}

async function salvarSessao(mapa) {
  let finalMapa = mapa;
  try {
    const entradas = Object.entries(mapa);
    if (entradas.length > MAX_PROCS_SESSAO) {
      entradas.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
      finalMapa = Object.fromEntries(entradas.slice(0, MAX_PROCS_SESSAO));
    }
    await chrome.storage.session.set({ [SESSION_KEY]: finalMapa });
  } catch (e) {
    finalMapa = Object.fromEntries(
      Object.entries(mapa).sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0)).slice(0, Math.max(10, Math.floor(MAX_PROCS_SESSAO / 2)))
    );
    await chrome.storage.session.set({ [SESSION_KEY]: finalMapa });
  }
  return finalMapa;
}

function extrairPartesCNJ(cnj) {
  const m = /^(\d{7})-(\d{2})\.(\d{4})\.(\d)\.(\d{2})\.(\d{4})$/.exec(String(cnj || '').trim());
  if (!m) return { ano: 0, tr: '', comarca: '' };
  return { ano: parseInt(m[3], 10) || 0, tr: `${m[4]}.${m[5]}`, comarca: m[6] };
}

function digitosBaseDoc(docStr) {
  const limpo = String(docStr || '').trim().toUpperCase().replace(/^(?:BO|IP)\s+/, '');
  const semAno = limpo.replace(/[-/.](?:(?:19|20)\d{2}|\d{2})$/, '');
  return semAno.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
}
function docTemAno(docStr) {
  const norm = normDocId(docStr);
  return /(?:^|\/)(?:19|20)\d{2}(?:$|\/)/.test(norm);
}
function docTemEspecificidade(docStr) {
  const base = digitosBaseDoc(docStr);
  return base.length >= 4 && docTemAno(docStr);
}
function docEspecificidadeMedia(docStr) {
  const base = digitosBaseDoc(docStr);
  return base.length >= 3 && docTemAno(docStr);
}
function docAltaEntropia(docStr) {
  const base = digitosBaseDoc(docStr);
  return base.length >= 6 && docTemAno(docStr);
}

const RE_REU_LIXO = /\b(?:POLO\s+ATIVO|POLO\s+PASSIVO|PARTE\s+AUTORA|PARTE\s+RE|PESSOA\s+FISICA|PESSOA\s+JURIDICA|TERCEIRO\s+INTERESSADO|OUTRO\s+PARTICIPANTE|REPRESENTANTE\s+LEGAL|NOME\s+DA\s+PARTE|TIPO\s+DE\s+PARTE|DADOS\s+DAS\s+PARTES|PARTES\s+E\s+REPRESENTANTES|SEM\s+INFORMACAO|NAO\s+CONSTA|NAO\s+INFORMAD[OA]|SEGREDO\s+DE\s+JUSTICA|MINISTERIO\s+PUBLICO|JUSTICA\s+PUBLICA|DEFENSORIA\s+PUBLICA|FAZENDA\s+PUBLICA|UNIAO\s+FEDERAL|ESTADO\s+D[AEO]|MUNICIPIO\s+D[AEO]|PREFEITURA\s+MUNICIPAL|AUTORIDADE\s+POLICIAL|DELEGACIA\s+DE\s+POLICIA|POLICIA\s+(?:CIVIL|MILITAR|FEDERAL)|INSTITUTO\s+NACIONAL|INSS|BANCO\s+CENTRAL)\b/i;

function ehNomeParteValido(n) {
  const limpo = String(n || '').trim();
  if (limpo.length < 6 || RE_REU_LIXO.test(limpo)) return false;
  return limpo.split(/\s+/).filter((p) => p.length >= 2).length >= 2;
}

function cruzarProcessos(atual, mapa) {
  const vinculos = [];
  const jAtual = normJuizo(atual.juizo);
  const pAtual = extrairPartesCNJ(atual.cnj);

  for (const [cnjOutro, outro] of Object.entries(mapa)) {
    if (!cnjOutro || cnjOutro === atual.cnj) continue;
    let score = 0;
    const motivos = [];
    let forte = false;

    const pOutro = extrairPartesCNJ(cnjOutro);
    const mesmoTribunal = !!(pAtual.tr && pOutro.tr && pAtual.tr === pOutro.tr);
    const mesmaComarca = !!(mesmoTribunal && pAtual.comarca && pOutro.comarca && pAtual.comarca === pOutro.comarca);

    const cron = avaliarCronologiaClasses(atual.classe, outro.classe, pAtual.ano, pOutro.ano);
    const classesComp = cron.complementar;
    const cronologiaIncompativel = cron.incompativel;

    // 1. Parte real em comum (réu com nome completo >= 2 palavras, sem entes públicos, ou CPF validado)
    const reusComum = intersecao(atual.reus, outro.reus).filter(ehNomeParteValido);
    const cpfsComum = intersecao(atual.cpfs, outro.cpfs);
    const temMesmaParte = reusComum.length > 0 || cpfsComum.length > 0;

    // 2. Identificadores objetivos do mesmo fato (exigem ano + entropia real; nunca BO/IP genérico)
    const bosComum = intersecaoDocs(atual.bos, outro.bos);
    const boForte = !cronologiaIncompativel && bosComum.length > 0 && (
      (bosComum.some(docTemEspecificidade) && temMesmaParte && mesmoTribunal) ||
      (bosComum.some(docAltaEntropia) && mesmaComarca)
    );
    const boProvavel = !boForte && !cronologiaIncompativel && bosComum.length > 0
      && bosComum.some(docEspecificidadeMedia) && temMesmaParte && mesmaComarca && classesComp;

    if (boForte) {
      forte = true;
      score += 120;
      motivos.push(`mesmo ${bosComum.slice(0, 2).join(', ')}`);
    } else if (boProvavel) {
      score += 70;
      motivos.push(`mesmo ${bosComum.slice(0, 2).join(', ')}`);
    }

    const ipsComum = intersecaoDocs(atual.ips, outro.ips);
    const ipForte = !cronologiaIncompativel && ipsComum.length > 0 && (
      (ipsComum.some(docTemEspecificidade) && temMesmaParte && mesmoTribunal) ||
      (ipsComum.some(docAltaEntropia) && mesmaComarca)
    );
    const ipProvavel = !ipForte && !cronologiaIncompativel && ipsComum.length > 0
      && ipsComum.some(docEspecificidadeMedia) && temMesmaParte && mesmaComarca && classesComp;

    if (ipForte) {
      forte = true;
      score += 120;
      motivos.push(`mesmo ${ipsComum.slice(0, 2).join(', ')}`);
    } else if (ipProvavel) {
      score += 70;
      motivos.push(`mesmo ${ipsComum.slice(0, 2).join(', ')}`);
    }

    // 3. Vínculo explícito detectado na capa/autos (apenso, origem, precatória, execução, incidente) ou citação mútua com mesma parte
    const vincOutro = (atual.cnjsVinculados || []).includes(cnjOutro);
    const outroVinc = (outro.cnjsVinculados || []).includes(atual.cnj);
    const citaOutro = (atual.cnjsCitados || []).includes(cnjOutro);
    const outroCita = (outro.cnjsCitados || []).includes(atual.cnj);
    const citacaoUnilateral = (citaOutro || outroCita) && !(vincOutro || outroVinc) && !(citaOutro && outroCita);

    if (vincOutro || outroVinc) {
      forte = true;
      score += 115;
      motivos.push(vincOutro && outroVinc ? 'apenso/vínculo mútuo nos autos' : (vincOutro ? 'apenso/origem confirmado nos autos' : 'este processo consta como apenso/origem no outro'));
    } else if (citaOutro && outroCita && temMesmaParte && mesmoTribunal && !cronologiaIncompativel) {
      forte = true;
      score += 105;
      motivos.push('citação mútua nos autos');
    }

    const jOutro = normJuizo(outro.juizo);
    const numVaraAtual = (jAtual.match(/^(\d+)/) || [])[1] || '';
    const numVaraOutro = (jOutro.match(/^(\d+)/) || [])[1] || '';
    const mesmoOrdinalVara = !(numVaraAtual && numVaraOutro && numVaraAtual !== numVaraOutro);
    const mesmaVara = !!(jAtual && jOutro && mesmoOrdinalVara && (
      jAtual === jOutro ||
      (jAtual.length >= 14 && jOutro.length >= 14 && (jAtual.includes(jOutro) || jOutro.includes(jAtual)))
    ));

    // Nível PROVÁVEL cirúrgico: ZERO heurística de datas/vara/artigos/corréus isolados!
    // Só aprova por: (a) citação unilateral + mesma parte + classes complementares + mesma comarca/vara, OU (b) BO/IP médio com ano + mesma parte + mesma comarca + classes complementares.
    const citacaoProvavel = !forte && !cronologiaIncompativel && citacaoUnilateral && temMesmaParte && mesmoTribunal && classesComp && (mesmaComarca || mesmaVara);
    if (citacaoProvavel) {
      score += 65;
      motivos.push(citaOutro ? 'CNJ citado nos autos' : 'este CNJ é citado no outro processo');
    }
    const aprovadoProvavel = !forte && (citacaoProvavel || boProvavel || ipProvavel);

    // Nível IDENTIDADE cirúrgico (separado de apenso): exige mesma parte + mesma OAB real + mesmo tribunal ou CPF confirmado
    const oabsComum = intersecao(atual.oabs, outro.oabs);
    const outroTemCpf = (outro.cpfs || []).length > 0;
    const atualTemCpf = (atual.cpfs || []).length > 0;
    const aprovadoIdentidade = !forte && !aprovadoProvavel && temMesmaParte && oabsComum.length > 0 && (mesmoTribunal || cpfsComum.length > 0 || outroTemCpf || atualTemCpf);

    if (!forte && !aprovadoProvavel && !aprovadoIdentidade) continue;

    // Contexto complementar (só exibido depois que o vínculo já passou na trava de prova objetiva)
    if (cpfsComum.length) {
      score += 20;
      motivos.push(`mesmo CPF (${cpfsComum[0]})`);
    } else if (reusComum.length >= 2) {
      score += 15;
      motivos.push(`mesmos corréus (${reusComum.slice(0, 2).join(', ')})`);
    } else if (reusComum.length === 1) {
      score += 10;
      motivos.push(`mesmo réu (${reusComum[0]})`);
    }
    if (aprovadoIdentidade || (oabsComum.length > 0 && temMesmaParte)) {
      score += 25;
      motivos.push(`mesma OAB (${oabsComum.slice(0, 2).join(' · ')})`);
    }
    if (classesComp) {
      score += 15;
      motivos.push(`classes complementares (${atual.classe} ↔ ${outro.classe})`);
    }
    if (mesmaVara) {
      score += 10;
      motivos.push('mesma vara/juízo');
    }

    const nivel = forte ? 'forte' : (aprovadoProvavel ? 'provavel' : 'identidade');
    vinculos.push({
      cnj: cnjOutro,
      url: outro.url || '',
      classe: outro.classe || '',
      juizo: outro.juizo || '',
      nivel,
      score,
      motivos,
      outroTemCpf
    });
  }

  const pesoNivel = { forte: 3, provavel: 2, identidade: 1 };
  vinculos.sort((a, b) => (pesoNivel[b.nivel] - pesoNivel[a.nivel]) || (b.score - a.score));
  return vinculos.slice(0, 6);
}

const HOSTS_BG_PERMITIDOS = /(?:^|\.)(?:jus\.br|jusbrasil\.com\.br|jusbrasilsolucoes\.com\.br|juspro\.com\.br|juspro\.net\.br|juspro\.app|juspro\.io|juspro\.com|escavador\.com|storage\.googleapis\.com|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com)$/i;

function urlPermitidaBg(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (u.protocol === 'http:' && !/(?:^|\.)jus\.br$/i.test(u.hostname)) return false;
    return HOSTS_BG_PERMITIDOS.test(u.hostname);
  } catch (e) {
    return false;
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.acao) return;
  if (!sender || !chrome.runtime || sender.id !== chrome.runtime.id) return;

  if (msg.acao === 'BG_FETCH' && msg.url) {
    if (!sender.tab || !urlPermitidaBg(msg.url)) {
      sendResponse({ ok: false, status: 403, error: 'url nao permitida' });
      return;
    }
    fetchComoB64(msg.url, msg.credentials).then(sendResponse);
    return true;
  }

  if (msg.acao === 'BG_FETCH_FILE' && msg.url) {
    const uReq = String(msg.url || '').split('#')[0];
    const uTab = String((sender.tab && sender.tab.url) || '').split('#')[0];
    if (!sender.tab || !uReq || uReq !== uTab || !/^file:\/\/\/.+\.pdf$/i.test(uReq)) {
      sendResponse({ ok: false, status: 403, error: 'arquivo local nao permitido' });
      return;
    }
    (async () => {
      try {
        const resp = await fetch(uReq);
        if (!resp || (!resp.ok && resp.status !== 0)) {
          sendResponse({ ok: false, status: (resp && resp.status) || 0, error: 'falha ao ler arquivo local' });
          return;
        }
        let bytes = await lerBytesComLimite(resp, MAX_BYTES);
        if (!bytes) { sendResponse({ ok: false, status: 413, error: 'PDF excede 25MB' }); return; }
        const partes = [];
        const CHUNK = 0x8000;
        for (let i = 0; i < bytes.length; i += CHUNK) {
          partes.push(String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK)));
        }
        bytes = null;
        const binStr = partes.join('');
        partes.length = 0;
        sendResponse({ ok: true, status: 200, ct: 'application/pdf', url: uReq, b64: btoa(binStr) });
      } catch (e) {
        sendResponse({ ok: false, error: (e && e.message) || 'erro ao ler arquivo local' });
      }
    })();
    return true;
  }

  if (msg.acao === 'VINCULOS_SALVAR_E_CRUZAR' && msg.fp && msg.fp.cnj) {
    sessaoQueue = sessaoQueue.then(async () => {
      const mapa = await lerSessao();
      const fp = msg.fp;
      const prev = mapa[fp.cnj] || {};
      const mesclado = {
        cnj: fp.cnj,
        url: fp.url || prev.url || '',
        sistema: fp.sistema || prev.sistema || '',
        classe: fp.classe || prev.classe || '',
        juizo: fp.juizo || prev.juizo || '',
        bos: unirUnicos(prev.bos, fp.bos, 20),
        ips: unirUnicos(prev.ips, fp.ips, 20),
        reus: unirUnicos(prev.reus, fp.reus, 25).filter(ehNomeParteValido),
        advogados: unirUnicos(prev.advogados, fp.advogados, 20),
        oabs: unirUnicos(prev.oabs, fp.oabs, 20),
        cpfs: unirUnicos(prev.cpfs, fp.cpfs, 15),
        datasMovs: unirUnicos(prev.datasMovs, fp.datasMovs, 80),
        artigos: unirUnicos(prev.artigos, fp.artigos, 20),
        cnjsCitados: unirUnicos(prev.cnjsCitados, fp.cnjsCitados, 30),
        cnjsVinculados: unirUnicos(prev.cnjsVinculados, fp.cnjsVinculados, 30),
        ts: Date.now()
      };
      mapa[fp.cnj] = mesclado;
      const mapaSalvo = await salvarSessao(mapa);
      const vinculos = cruzarProcessos(mesclado, mapaSalvo);
      sendResponse({ ok: true, vinculos, totalSessao: Object.keys(mapaSalvo).length });
    }).catch((e) => sendResponse({ ok: false, error: (e && e.message) || 'erro ao salvar sessao' }));
    return true;
  }

  if (msg.acao === 'VINCULOS_DIAG') {
    sessaoQueue.then(async () => {
      const mapa = await lerSessao();
      const itens = Object.values(mapa)
        .sort((a, b) => (b.ts || 0) - (a.ts || 0))
        .slice(0, 15)
        .map((p) => ({
          cnj: p.cnj,
          classe: p.classe || '',
          bos: (p.bos || []).length,
          ips: (p.ips || []).length,
          reus: (p.reus || []).length,
          cpfs: (p.cpfs || []).length,
          datas: (p.datasMovs || []).length,
          citados: (p.cnjsCitados || []).length
        }));
      sendResponse({ ok: true, total: Object.keys(mapa).length, itens });
    }).catch(() => sendResponse({ ok: false, total: 0, itens: [] }));
    return true;
  }

  if (msg.acao === 'VINCULOS_LIMPAR') {
    sessaoQueue = sessaoQueue.then(async () => {
      await chrome.storage.session.remove(SESSION_KEY);
      sendResponse({ ok: true });
    }).catch((e) => sendResponse({ ok: false, error: (e && e.message) || 'erro ao limpar sessao' }));
    return true;
  }

  if (msg.acao === 'OCR_PROGRESS' && msg.tabId != null) {
    const ocrBaseUrl = chrome.runtime.getURL('ocr/');
    if (!sender.url || !sender.url.startsWith(ocrBaseUrl)) {
      sendResponse({ ok: false });
      return;
    }
    try {
      chrome.tabs.sendMessage(msg.tabId, { acao: 'OCR_PROGRESS', reqId: msg.reqId, atual: msg.atual, total: msg.total, etapa: msg.etapa || '' }).catch(() => {});
    } catch (e) {}
    sendResponse({ ok: true });
    return;
  }

  if (msg.acao === 'OCR_CANCELAR' && msg.reqId) {
    ocrCancelados.add(msg.reqId);
    setTimeout(() => ocrCancelados.delete(msg.reqId), 300000);
    const ctrlAtivo = ocrFetchCtrls.get(msg.reqId);
    if (ctrlAtivo) { try { ctrlAtivo.abort(); } catch (e) {} }
    try {
      chrome.runtime.sendMessage({ acao: 'OFFSCREEN_OCR_CANCELAR', reqId: msg.reqId }).catch(() => {});
    } catch (e) {}
    sendResponse({ ok: true });
    return;
  }

  if (msg.acao === 'OCR_IDLE_CLOSE') {
    const ocrBaseUrl = chrome.runtime.getURL('ocr/');
    if (sender.url && sender.url.startsWith(ocrBaseUrl) && ocrJobsAtivos <= 0 && !offscreenCriando && !offscreenFechando && chrome.offscreen && typeof chrome.offscreen.closeDocument === 'function') {
      offscreenFechando = chrome.offscreen.closeDocument().catch(() => {}).finally(() => { offscreenFechando = null; });
    }
    sendResponse({ ok: true });
    return;
  }

  if (msg.acao === 'OCR_PDF' && (msg.b64 || msg.url)) {
    if (!sender.tab) {
      sendResponse({ ok: false, error: 'sem aba' });
      return;
    }
    const reqId = msg.reqId || ('ocr_' + Date.now());
    const tabId = sender.tab.id;
    const avisarEtapa = (etapa) => {
      try { chrome.tabs.sendMessage(tabId, { acao: 'OCR_PROGRESS', reqId, etapa }).catch(() => {}); } catch (e) {}
    };
    ocrJobsAtivos++;
    atualizarKeepAliveOcr();
    (async () => {
      try {
        if (ocrCancelados.has(reqId)) { sendResponse({ ok: false, cancelado: true }); return; }
        let b64 = msg.b64 || '';
        if (b64 && b64.length * 0.75 > MAX_BYTES) {
          sendResponse({ ok: false, status: 413, error: 'PDF excede o limite de 25MB' });
          return;
        }
        if (!b64) {
          avisarEtapa('Baixando PDF…');
          if (!urlPermitidaBg(msg.url)) {
            sendResponse({ ok: false, error: 'url nao permitida' });
            return;
          }
          const ctrl = new AbortController();
          ocrFetchCtrls.set(reqId, ctrl);
          let r;
          try {
            r = await fetchComoB64(msg.url, msg.credentials || 'omit', ctrl);
          } finally {
            ocrFetchCtrls.delete(reqId);
          }
          if (ocrCancelados.has(reqId)) { sendResponse({ ok: false, cancelado: true }); return; }
          if (!r || !r.ok || !r.b64) {
            sendResponse({ ok: false, error: (r && r.error) || ('HTTP ' + (r && r.status || 'erro')) });
            return;
          }
          b64 = r.b64;
        }
        avisarEtapa('Abrindo motor OCR (offscreen)…');
        await garantirOffscreenOcr();
        if (ocrCancelados.has(reqId)) { sendResponse({ ok: false, cancelado: true }); return; }
        avisarEtapa('Enviando PDF ao motor OCR…');
        const res = await chrome.runtime.sendMessage({
          acao: 'OFFSCREEN_OCR_PDF',
          reqId,
          b64,
          maxPags: msg.maxPags || 15,
          paginas: Array.isArray(msg.paginas) ? msg.paginas : null,
          tabId
        });
        sendResponse(res || { ok: false, error: 'sem resposta OCR' });
      } catch (e) {
        sendResponse({ ok: false, error: (e && e.message) || 'erro OCR' });
      } finally {
        ocrCancelados.delete(reqId);
        ocrJobsAtivos = Math.max(0, ocrJobsAtivos - 1);
        atualizarKeepAliveOcr();
      }
    })();
    return true;
  }
});
