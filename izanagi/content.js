// Izanagi v4.7.1 — content script (DOM, UI, rastreamento de cartas/anexos e orquestração com adapters.js).
(function () {
  'use strict';
  if (window.__izanagiContent) return;
  window.__izanagiContent = true;

  const P = self.JusParser;
  const A = self.JusAdapters;
  if (!P) { console.error('[Izanagi] parser.js não carregou.'); return; }
  if (!A) { console.error('[Izanagi] adapters.js não carregou.'); return; }

  const TARGET_ORIGIN_LOCAL = (window.location && window.location.origin && window.location.origin !== 'null') ? window.location.origin : '*';
  const HOST_EFETIVO = (() => {
    if (location.hostname) return location.hostname;
    try { if (location.origin && location.origin !== 'null') return new URL(location.origin).hostname; } catch (e) {}
    return '';
  })();
  const EH_TRABALHISTA = /(?:^|\.)(?:trt\d{1,2}|trtsp|tst)\.jus\.br$/i.test(HOST_EFETIVO);
  function ehAbaPdfDireto() {
    try {
      if (document.contentType && /^application\/pdf$/i.test(document.contentType)) return true;
      if (location.protocol === 'file:' && /\.pdf$/i.test(location.pathname || '')) return true;
      if (document.body && document.body.children && document.body.children.length <= 3 && document.querySelector('embed[type="application/pdf"]')) return true;
    } catch (e) {}
    return false;
  }
  const HOSTS_ORIGEM_CONFIADOS = /(?:^|\.)(?:jus\.br|jusbrasil\.com\.br|jusbrasilsolucoes\.com\.br|juspro\.com\.br|juspro\.net\.br|juspro\.app|juspro\.io|juspro\.com|escavador\.com)$/i;
  const HOSTS_DOWNLOAD_CONFIADOS = /(?:^|\.)(?:jus\.br|jusbrasil\.com\.br|jusbrasilsolucoes\.com\.br|juspro\.com\.br|juspro\.net\.br|juspro\.app|juspro\.io|juspro\.com|escavador\.com|storage\.googleapis\.com|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com)$/i;
  function ehOriginConfiavel(origin) {
    if (!origin || origin === 'null') return false;
    if (origin === location.origin) return true;
    try {
      const u = new URL(origin);
      return (u.protocol === 'https:' || u.protocol === 'http:') && HOSTS_ORIGEM_CONFIADOS.test(u.hostname);
    } catch (e) { return false; }
  }
  function ehUrlSegura(u) {
    if (!u || typeof u !== 'string') return false;
    try {
      const parsed = new URL(u, location.href);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) { return false; }
  }
  function ehUrlPermitidaRede(u) {
    if (!ehUrlSegura(u)) return false;
    try {
      const parsed = new URL(u, location.href);
      return parsed.origin === location.origin || HOSTS_DOWNLOAD_CONFIADOS.test(parsed.hostname);
    } catch (e) { return false; }
  }
  function safeGetURL(path) {
    try { return chrome.runtime && chrome.runtime.getURL ? chrome.runtime.getURL(path) : ''; } catch (e) { return ''; }
  }

  const EH_JANELA_TOPO = window.top === window;
  let topTemHost = false;
  let pingCrossOriginEnviado = false;
  let pingCrossOriginConcluido = false;

  function ehTopCrossOrigin() {
    if (EH_JANELA_TOPO) return false;
    try {
      void window.top.document;
      return false;
    } catch (e) {
      return true;
    }
  }

  function destinoTopSeguro() {
    if (!ehTopCrossOrigin()) return TARGET_ORIGIN_LOCAL;
    try {
      if (window.parent === window.top && document.referrer) {
        const origRef = new URL(document.referrer).origin;
        if (ehOriginConfiavel(origRef)) return origRef;
      }
    } catch (e) {}
    return '*';
  }

  function ehFrameHostPainel() {
    if (EH_JANELA_TOPO) {
      if (document.body && document.body.tagName === 'FRAMESET') return false;
      // Se o topo for apenas um invólucro vazio com um iframe cross-origin em tela cheia de tribunal (ex.: consulta.tjpr.jus.br -> projudi.tjpr.jus.br), deixa o iframe real hospedar o painel
      if (document.body && document.body.tagName === 'BODY') {
        const iframes = Array.from(document.querySelectorAll('iframe[src]'));
        const textoProprio = (document.body.innerText || '').replace(/\s+/g, '').length;
        if (textoProprio < 120 && iframes.length > 0) {
          const temIframeTribunalCheio = iframes.some((ifr) => {
            try {
              const r = ifr.getBoundingClientRect();
              const src = ifr.getAttribute('src') || '';
              const u = new URL(src, location.href);
              const crossOrigin = u.origin !== location.origin;
              const ehTribunal = /\.jus\.br$|jusbrasil(?:solucoes)?\.com\.br$|juspro\./i.test(u.hostname);
              return crossOrigin && ehTribunal && r.width >= window.innerWidth * 0.65 && r.height >= window.innerHeight * 0.6;
            } catch (e) { return false; }
          });
          if (temIframeTribunalCheio) return false;
        }
      }
      return true;
    }
    // Estamos dentro de um <frame> ou <iframe>
    if (topTemHost) return false;
    if (!document.body || document.body.tagName !== 'BODY') return false;
    // Jamais monta o painel em barras de cabeçalho/menu estreitas (ex.: topo de 48px do Projudi TJPR)
    if (window.innerWidth < 340 || window.innerHeight < 200) return false;
    try {
      const topDoc = window.top && window.top.document;
      if (!topDoc) return false;
      // Same-origin <frameset> (ex.: projudi.tjpr.jus.br/projudi/): elege o maior frame de conteúdo como host nativo do painel
      if (topDoc.body && topDoc.body.tagName === 'FRAMESET') {
        let melhorWin = null;
        let melhorScore = -1;
        const visitarW = (w, prof) => {
          if (!w || prof > 3) return;
          try {
            const ehFrameset = w.document && w.document.body && w.document.body.tagName === 'FRAMESET';
            if (w !== window.top && !ehFrameset && w.innerWidth >= 340 && w.innerHeight >= 200) {
              const area = (w.innerWidth || 0) * (w.innerHeight || 0);
              const bonus = /main|conteudo|principal|centro|body|userMainFrame/i.test(w.name || '') ? 1000000 : 0;
              if (area + bonus > melhorScore) {
                melhorScore = area + bonus;
                melhorWin = w;
              }
            }
            for (let i = 0; i < w.frames.length; i++) visitarW(w.frames[i], prof + 1);
          } catch (e) {}
        };
        visitarW(window.top, 0);
        return melhorWin === window;
      }
      return false;
    } catch (e) {
      // Top é cross-origin (ex.: TJSE com portal no topo + iframe da consulta, ou wrapper do TJPR):
      // Só assume o painel APÓS o handshake PING_HOST confirmar que window.top NÃO tem painel próprio!
      if (!pingCrossOriginConcluido || topTemHost) return false;
      return window.innerWidth >= 380 && window.innerHeight >= 220;
    }
  }
  let IS_TOP = ehFrameHostPainel();
  const VERSAO = (() => { try { return (chrome.runtime && chrome.runtime.getManifest && chrome.runtime.getManifest().version) || '4.8.2'; } catch (e) { return '4.8.2'; } })();
  const MAX_TEXTO = 3 * 1024 * 1024;
  const MAX_BYTES = 25 * 1024 * 1024;
  const MAX_AUTO = 150;   // anexos lidos automaticamente por varredura; o resto fica sob demanda
  const PARALELO = 4;     // downloads/PDFs simultâneos em portais de tribunais (evita rate-limit)
  const PARALELO_CLOUD = 6; // downloads paralelos em buckets cloud (GCS/S3 — Jusbrasil/Juspro)

  // ---------------------------------------------------------------- estado
  let sessaoId = 1;
  let sessaoAbort = new AbortController();
  let anexosTotal = 0;
  let anexosLidos = 0;
  let usuarioTocouMin = false;
  const pdfsEscaneados = new Map(); // chave -> { key, url, pdfUrl, cdDoc, titulo, pags, parcial, metaDoc, status, chars, erro, bytes }
  let ocrMemBytes = 0;
  const OCR_MEM_MAX = 36 * 1024 * 1024;
  let ocrVer = 0;
  const ocrReqsAtivos = new Map(); // reqId -> titulo
  const ocrDiagLog = [];
  function registrarLogOcr(msg) {
    const ts = new Date().toTimeString().slice(0, 8);
    ocrDiagLog.push(`[${ts}] ${String(msg || '').slice(0, 140)}`);
    if (ocrDiagLog.length > 25) ocrDiagLog.shift();
  }
  let ocrLoteAtivo = false;
  let ocrLoteFeitos = 0;
  let ocrLoteTotal = 0;
  const repo = P.novoRepositorio();
  const stats = { movs: 0, telas: 0, pdfs: 0, escaneados: 0, falhas: 0, urlsFalhas: [] };
  const hashes = new Set();
  const urlsPdfJsonSessao = new Set();
  let jsonPayloadsCount = 0;
  const cache = new Map();          // url -> Promise<texto>
  let cacheChars = 0;
  const CACHE_TEXTO_MAX_CHARS = 20 * 1024 * 1024;
  const MAX_MOVS_REMOTAS = 5000;
  const docMeta = new Map();        // url ou cdDoc -> { titulo, data, url, pdfUrl, cdDoc, pagina, elLinks: Set, achados: Set, lido, escaneado }
  const movsRemotas = new Map();    // movimentações vindas de iframes (só no quadro principal)
  const movsEntregues = new Set();  // hashes de movimentações já enviadas a entregar() nesta sessão
  let movsEnviadasSig = '';         // assinatura do último lote MOVS enviado do iframe ao topo
  let movsLocais = [];
  let processo = '';
  let processoUrl = '';
  let ultimaUrl = location.href;
  let ultimaRotaSpa = '';
  let tituloAntesReset = '';
  let varrerSpaTimer = null;
  let ultimoResetSpaTs = 0;
  let diagEmAndamento = false;
  let fecharGameRef = null;
  let toggleGameRef = null;
  let adapterAtivo = A.detectarAdapter(location, document);
  let pendentes = 0;
  let buscaId = 0;
  const opts = { autoAnexos: true, incluirIntimacoes: true, minimizado: true, lado: 'esq', largo: false };
  // Velvet (ex-Escrivão): análise de motivos/decisões/juízo/apensos por documento (só em memória, some ao fechar a aba)
  const E = self.Velvet || self.Escrivao || null;
  const escDocs = new Map();     // chave do documento -> { fonte, r }
  let escVer = 0;
  let repoVer = 0;
  const textosLidos = new Map(); // chave -> { texto, rotulo, url, pdfUrl, cdDoc, elLinha } (índice global de busca v4.0)
  let procPrincipal = null;      // { numero, classeDerivada, motivo }
  let vinculosSessao = [];       // lista retornada pelo background.js
  let vinculosVer = 0;
  let totalSessao = 0;
  let tjmtDetalheAtivo = false;
  let forcarLeituraLista = false;
  const alertasOp = new Map();
  let vinculosTimer = null;
  const fpSessao = { bos: new Set(), ips: new Set(), reus: new Set(), advogados: new Set(), oabs: new Set(), datasMovs: new Set(), cnjsCitados: new Set(), cnjsVinculados: new Set(), classe: '', classeDaCapa: false };
  const pjeApiPaginado = new Set();
  // Turbo GraphQL (Jusbrasil BGC / Juspro): catálogo attachmentId -> metaDoc + controle de resolução em lote
  const catalogoJbIds = new Map();
  const jbIdsResolvidos = new Set();
  let jbMoldePronto = false;
  let jbLoteEmAndamento = false;
  let jbLoteFalhou = false;
  const jbLotePendentes = new Map(); // reqId -> { resolve, sid, timer }

  // ---------------------------------------------------------------- utilitários
  const h = (tag, props, ...filhos) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const f of filhos.flat(Infinity)) if (f != null) el.append(f);
    return el;
  };
  const safeDecode = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const compactar = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const textoDe = (el) => (el && (el.innerText || el.textContent)) || '';
  const SELETOR_CHROME_SITE = 'header, nav, footer, aside, [role="banner"], [role="navigation"], [role="contentinfo"], .navbar, .nav-menu, .mega-menu, .menu-wrapper, .menu-principal, [class*="mega-menu"], [class*="menu-mobile"], [class*="offcanvas"], .rodape, #header, #footer, #nav, #menu, .breadcrumb';
  function textoCorpoSemChrome(bodyEl) {
    if (!bodyEl) return '';
    const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'HEADER', 'NAV', 'FOOTER', 'TEMPLATE']);
    const RE_CHROME_ID = /^(?:rodape|footer|header|cabecalho|menu[-_]?principal|menu[-_]?lateral|navbar)$/i;
    const partes = [];
    const andar = (n) => {
      if (!n) return;
      if (n.nodeType === 3) {
        const s = (n.nodeValue || '').trim();
        if (s) partes.push(s);
        return;
      }
      if (n.nodeType !== 1) return;
      if (SKIP_TAGS.has(n.tagName) || ehNosso(n)) return;
      const role = n.getAttribute && n.getAttribute('role');
      if (role === 'banner' || role === 'navigation' || role === 'contentinfo') return;
      if (n.id && RE_CHROME_ID.test(n.id)) return;
      for (let c = n.firstChild; c; c = c.nextSibling) andar(c);
      if (/^(?:DIV|P|TR|LI|BR|H[1-6]|SECTION|ARTICLE|DD|DT|TD|TH)$/.test(n.tagName)) partes.push('\n');
    };
    andar(bodyEl);
    const out = partes.join(' ').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return out.length >= 40 ? out : textoDe(bodyEl);
  }
  const extrairCdDoc = (u) => A.extrairIdDocGenerico(u, '');
  const chaveCacheUrl = (u) => {
    const cd = extrairCdDoc(u);
    return (cd && cd.startsWith('cloud_')) ? ('doc:' + cd) : u;
  };
  let host = null, shadow = null;
  const ui = {};

  function documentosAcessiveis() {
    const docs = [document];
    const visitar = (win, prof) => {
      if (!win || prof > 3) return;
      let frames;
      try { frames = win.frames; } catch (e) { return; }
      for (let i = 0; i < frames.length; i++) {
        try {
          const d = frames[i].document;
          if (d && !docs.includes(d)) {
            docs.push(d);
            visitar(frames[i], prof + 1);
          }
        } catch (e) {}
      }
    };
    if (IS_TOP) visitar(window, 0);
    return docs;
  }

  function ehNosso(n) {
    const el = n && (n.nodeType === 1 ? n : n.parentElement);
    return !!(el && ((host && (el === host || host.contains(el))) || el.classList.contains('izanagi-doc-tag')));
  }

  function obterMetaDoc(url, cdDoc) {
    const id = cdDoc || extrairCdDoc(url);
    if (id && docMeta.has('doc:' + id)) return docMeta.get('doc:' + id);
    if (url && docMeta.has(url)) return docMeta.get(url);
    return null;
  }

  function registrarMetaDoc(info) {
    if (!info) return null;
    const id = info.cdDoc || extrairCdDoc(info.url);
    const existente = obterMetaDoc(info.url, id) || { achados: new Set(), elLinks: new Set(), lido: false, escaneado: false };
    if (!existente.elLinks) existente.elLinks = new Set();
    else if (existente.elLinks.size > 0) {
      for (const elAnt of existente.elLinks) {
        if (!elAnt || !elAnt.isConnected) existente.elLinks.delete(elAnt);
      }
    }
    if (!existente.achados) existente.achados = new Set();
    if (info.elLink && info.elLink.isConnected) existente.elLinks.add(info.elLink);

    const novoTemTexto = info.elLink && compactar(textoDe(info.elLink)).length > 1;
    const existTemTexto = existente.elLink && compactar(textoDe(existente.elLink)).length > 1;

    // Preserva sempre o link que tem texto visível (evita usar o ícone estreito da 1ª coluna do e-SAJ)
    let elLinkPreferido = info.elLink || existente.elLink;
    if (existTemTexto && !novoTemTexto) elLinkPreferido = existente.elLink;
    else if (novoTemTexto && !existTemTexto) elLinkPreferido = info.elLink;
    else if (info.elLink && info.elLink.offsetParent !== null) elLinkPreferido = info.elLink;
    else if (existente.elLink && existente.elLink.offsetParent !== null) elLinkPreferido = existente.elLink;

    const elLinhaPreferida = (info.elLinha && info.elLinha.offsetParent !== null)
      ? info.elLinha
      : (existente.elLinha && existente.elLinha.offsetParent !== null ? existente.elLinha : (info.elLinha || existente.elLinha));

    const tituloGenerico = !info.titulo || /^(?:Documento|Anexo PDF|Peça \/ Documento|Ato \/ Documento Aberto|Anexo do Processo|Anexo Jusbrasil|Visualizar\s+original|Abrir\s+original|Baixar(?:\s+PDF)?|Download)$/i.test(info.titulo);
    let tituloPreferido = existente.titulo || info.titulo || 'Documento';
    let mudouMetaVisivel = false;
    if (info.tituloOficial && !tituloGenerico && info.titulo !== existente.titulo) {
      tituloPreferido = info.titulo;
      mudouMetaVisivel = true;
    } else if (!existente.tituloOficial && !tituloGenerico && info.titulo !== existente.titulo) {
      tituloPreferido = info.titulo;
      mudouMetaVisivel = true;
    }
    if ((info.lido && !existente.lido) || (info.pdfUrl && !existente.pdfUrl)) mudouMetaVisivel = true;

    const infoLimpo = {};
    for (const [k, v] of Object.entries(info)) {
      if (v !== null && v !== undefined && v !== '') infoLimpo[k] = v;
    }
    if (existente.tituloOficial && !info.tituloOficial) {
      delete infoLimpo.titulo;
      if (existente.data) delete infoLimpo.data;
    }
    const merged = Object.assign(existente, infoLimpo, {
      titulo: tituloPreferido,
      tituloOficial: !!(existente.tituloOficial || info.tituloOficial),
      elLink: elLinkPreferido,
      elLinha: elLinhaPreferida
    });
    if (id) {
      merged.cdDoc = id;
      docMeta.set('doc:' + id, merged);
    }
    if (info.url) docMeta.set(info.url, merged);
    if (info.pdfUrl) docMeta.set(info.pdfUrl, merged);
    if (mudouMetaVisivel) docMetaVer++;
    if (merged.lido || merged.escaneado) atualizarBadgeNaPagina(merged);
    return merged;
  }

  function montarRotuloFonte(meta, tipo) {
    if (meta && meta.rotulo) return meta.rotulo;
    const d = meta && obterMetaDoc(meta.url || meta.pdfUrl, meta.cdDoc);
    if (d) {
      const partes = [];
      if (d.titulo) partes.push(d.titulo);
      else partes.push('Anexo PDF');
      if (d.pagina) partes.push('fl. ' + d.pagina);
      if (d.data) partes.push(d.data);
      return partes.join(' · ');
    }
    if (tipo === 'pdf') return 'Anexo PDF';
    if (tipo === 'mov') return 'Movimentação';
    return 'Capa / Tela';
  }

  // Cola apenas UM selo "📄✓" por linha de movimentação (sempre ao lado do título em texto, e nunca duplicado no ícone ao lado)
  function atualizarBadgeNaPagina(d) {
    if (!d) return;
    const candidatos = new Set();
    if (d.elLinks) {
      for (const el of d.elLinks) {
        if (el && el.isConnected) candidatos.add(el);
        else d.elLinks.delete(el);
      }
    }
    if (d.elLink && d.elLink.isConnected) candidatos.add(d.elLink);
    // Evita varrer o DOM inteiro com querySelectorAll em toda mutação quando já temos link conectado
    if (d.cdDoc && candidatos.size === 0) {
      const cdEsc = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(String(d.cdDoc)) : String(d.cdDoc).replace(/["\\]/g, '');
      documentosAcessiveis().forEach((docItem) => {
        try {
          docItem.querySelectorAll(`a[href*="${cdEsc}"], a[onclick*="${cdEsc}"]`).forEach((el) => {
            if (!ehNosso(el) && el.isConnected) {
              candidatos.add(el);
              if (d.elLinks) d.elLinks.add(el);
            }
          });
        } catch (e) {}
      });
    }
    // No Jusbrasil BGC / Juspro, os cards são <div role="button">/<button>/<a> sem href com o hash GCS; localiza pelo título/data oficiais quando ainda não vinculado
    if (candidatos.size === 0 && adapterAtivo && (adapterAtivo.id === 'jusbrasil' || adapterAtivo.id === 'juspro') && d.titulo && d.titulo.length >= 4 && !/^(?:Documento|Anexo PDF|Peça \/ Documento|Ato \/ Documento Aberto|Anexo do Processo|Anexo Jusbrasil)$/i.test(d.titulo)) {
      const titNorm = P.normalizar(d.titulo.replace(/\.pdf$/i, '').trim());
      const parteEsp = titNorm.includes(' - ') ? titNorm.split(' - ').slice(1).join(' - ').trim() : titNorm;
      const cardsJb = Array.from(document.querySelectorAll('[role="button"], button, a'));
      for (const cJb of cardsJb) {
        if (!cJb || !cJb.isConnected || cJb.offsetParent === null || ehNosso(cJb)) continue;
        if (cJb.closest('header, nav, footer')) continue;
        if (cJb.__jrBadge && cJb.__jrBadge.isConnected && cJb.__jrBadge.__jrDoc && cJb.__jrBadge.__jrDoc !== d) continue;
        const txCard = compactar(textoDe(cJb));
        if (txCard.length < 6 || txCard.length > 350) continue;
        const txNorm = P.normalizar(txCard.replace(/\.pdf\b/gi, ''));
        const bateTit = (titNorm.length >= 4 && txNorm.includes(titNorm)) || (parteEsp.length >= 6 && txNorm.includes(parteEsp));
        if (!bateTit) continue;
        if (d.data && /\b\d{2}\/\d{2}\/\d{4}\b/.test(txCard) && !txCard.includes(d.data)) continue;
        candidatos.add(cJb);
        d.elLink = cJb;
        if (!d.elLinha || !d.elLinha.isConnected) d.elLinha = cJb;
        if (d.elLinks) d.elLinks.add(cJb);
        break;
      }
    }

    // Agrupa por linha da tabela (<tr> ou container da movimentação) para garantir 1 único badge por linha!
    const porLinha = new Map();
    for (const el of candidatos) {
      if (!el || !el.isConnected) continue;
      const container = el.closest('tr, .movimentacaoProcessual, .pje-timeline-item, .pjec-timeline-item, .timeline-item, .media, li') || el.parentElement || el;
      const atual = porLinha.get(container);
      if (!atual) {
        porLinha.set(container, el);
      } else {
        // Prefere o link que possui texto (ex.: "Recebido o recurso") em vez do link que só tem ícone (📄)
        const txtAtual = compactar(textoDe(atual));
        const txtNovo = compactar(textoDe(el));
        if (txtNovo.length > txtAtual.length) {
          if (atual.__jrBadge && atual.__jrBadge.isConnected) atual.__jrBadge.remove();
          atual.__jrBadge = null;
          porLinha.set(container, el);
        } else if (el !== atual && el.__jrBadge && el.__jrBadge.isConnected) {
          el.__jrBadge.remove();
          el.__jrBadge = null;
        }
      }
    }

    for (const [container, elLink] of porLinha.entries()) {
      // Remove tag duplicada apenas se for do MESMO documento na mesma linha (preserva selos de outros PDFs na mesma <tr>)
      if (container !== document.body && /^(TR|LI)$/.test(container.tagName)) {
        container.querySelectorAll('.izanagi-doc-tag').forEach((tag) => {
          if (tag !== elLink.__jrBadge && tag.__jrDoc === d) tag.remove();
        });
      }

      let badge = elLink.__jrBadge;
      if (!badge || !badge.isConnected) {
        badge = h('span', {
          class: 'izanagi-doc-tag izanagi-doc-lido',
          onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            const uAbrir = obterUrlAberturaDoc(d);
            if (uAbrir) window.open(uAbrir, '_blank', 'noopener');
            else if (elLink && elLink.isConnected) elLink.click();
            else setStatus('Documento protegido por segredo de justiça ou indisponível para abertura direta.');
          }
        });
        badge.__jrDoc = d;
        elLink.__jrBadge = badge;
        elLink.insertAdjacentElement('afterend', badge);
      } else {
        badge.__jrDoc = d;
      }
      const qtd = d.achados ? d.achados.size : 0;
      if (qtd > 0) {
        badge.className = 'izanagi-doc-tag izanagi-doc-achado';
        const resumoAchados = Array.from(d.achados).slice(0, 4).join(', ');
        const sufixoOcr = (d.escaneado && !d.ocrLido) ? ' · +OCR' : '';
        badge.textContent = `📄✓ ${qtd} dado(s) (${resumoAchados})${sufixoOcr}`;
        badge.title = `Extraído desta carta/anexo: ${Array.from(d.achados).join(' | ')}` + (sufixoOcr ? '\n(Também possui páginas em imagem — use 🔍 OCR no painel)' : '\n(Clique para abrir o documento)');
      } else if (d.escaneado && !d.ocrLido) {
        badge.className = 'izanagi-doc-tag izanagi-doc-lido';
        badge.textContent = '📄🖼️ Escaneado (usar OCR)';
        badge.title = 'Este PDF possui páginas digitalizadas em imagem. Use o botão 🔍 OCR no painel do Izanagi para extrair o texto.';
      } else if (d.lido) {
        badge.className = 'izanagi-doc-tag izanagi-doc-vazio';
        badge.textContent = '📄✓ PDF lido · sem dados';
        badge.title = 'Documento lido normalmente pelo Izanagi, sem dados cadastrais para extrair. Clique para abrir.';
      }
    }
  }

  function reaplicarBadgesPendentes() {
    if (!IS_TOP || !adapterAtivo || (adapterAtivo.id !== 'jusbrasil' && adapterAtivo.id !== 'juspro')) return;
    const vistosDoc = new Set();
    for (const d of docMeta.values()) {
      if (!d || vistosDoc.has(d) || (!d.lido && !d.escaneado)) continue;
      vistosDoc.add(d);
      const temBadgeVivo = !!(d.elLink && d.elLink.isConnected && d.elLink.__jrBadge && d.elLink.__jrBadge.isConnected);
      if (!temBadgeVivo) atualizarBadgeNaPagina(d);
    }
  }
  document.__izanagiReaplicarBadges = reaplicarBadgesPendentes;

  // ---------------------------------------------------------------- ingestão de texto
  function ingerir(texto, tipo, meta) {
    if (IS_TOP && ehPaginaDeLista() && !forcarLeituraLista) return;
    const d = meta && obterMetaDoc(meta.url || meta.pdfUrl, meta.cdDoc);
    // Mesmo se o texto for curto ou repetido, se veio de um anexo/PDF (não escaneado), marca o documento como lido na página!
    if (d && (tipo === 'pdf' || tipo === 'anexo')) {
      if ((texto && texto.trim().length >= 10) || !d.escaneado) d.lido = true;
      atualizarBadgeNaPagina(d);
    }

    if (!texto || texto.length < 10) return;
    texto = texto.slice(0, MAX_TEXTO);
    const chaveHash = P.hashTexto(texto) + '|' + ((meta && (meta.cdDoc || meta.url)) || tipo);
    if (hashes.has(chaveHash)) return;
    hashes.add(chaveHash);

    const kDoc = P.hashTexto(texto);
    if (tipo === 'pdf' || tipo === 'anexo') {
      const kPdfConteudo = 'pdfc:' + kDoc;
      if (hashes.has(kPdfConteudo)) return;
      hashes.add(kPdfConteudo);
    }
    if (!hashes.has('cnt:' + kDoc)) {
      hashes.add('cnt:' + kDoc);
      if (tipo === 'pdf' || tipo === 'anexo') stats.pdfs++;
      else if (tipo === 'tela') stats.telas++;
    }

    if (!processo && !ehPaginaDeLista()) {
      const p = P.acharProcesso(texto.slice(0, 15000));
      if (p) {
        processo = p;
        fpSessao.cnjsCitados.delete(p);
      }
    }

    const extraido = P.extrair(texto);
    const metaCompleta = {
      tipo: tipo === 'anexo' ? 'pdf' : tipo,
      rotulo: montarRotuloFonte(meta, tipo === 'anexo' ? 'pdf' : tipo),
      url: (meta && meta.url) || (d && d.url) || null,
      pdfUrl: (meta && meta.pdfUrl) || (d && d.pdfUrl) || null,
      cdDoc: (meta && meta.cdDoc) || (d && d.cdDoc) || null,
      elLinha: (meta && meta.elLinha) || (d && d.elLinha) || null
    };

    if (d && (tipo === 'pdf' || tipo === 'anexo')) {
      d.lido = true;
      for (const t of P.TIPOS) {
        if (t === 'processos') continue;
        for (const it of extraido[t] || []) {
          d.achados.add(`${P.ROTULOS[t]}: ${it.v}`);
        }
      }
      atualizarBadgeNaPagina(d);
    }

    P.mesclar(repo, extraido, metaCompleta);
    repoVer++;
    analisarEscrivao(texto, tipo, metaCompleta, d);

    // Índice global de busca em memória (v4.0) — cobre 100% dos PDFs/anexos lidos em qualquer portal
    if (tipo === 'pdf' || tipo === 'anexo' || (tipo === 'net' && texto.length >= 120)) {
      const ehCapaNet = tipo === 'net' && !metaCompleta.cdDoc && !metaCompleta.url && /^Capa\s*\//i.test(metaCompleta.rotulo || '');
      const kIdx = ehCapaNet
        ? 'net:capa'
        : ((metaCompleta.cdDoc || metaCompleta.pdfUrl || metaCompleta.url || metaCompleta.rotulo) + '|' + kDoc);
      const txtComp = compactar(texto).slice(0, 150000);
      const antIdx = textosLidos.get(kIdx);
      if ((!antIdx && textosLidos.size < 200) || (ehCapaNet && antIdx && txtComp.length > antIdx.texto.length)) {
        textosLidos.set(kIdx, {
          texto: txtComp,
          hash: kDoc,
          rotulo: metaCompleta.rotulo,
          url: metaCompleta.url,
          pdfUrl: metaCompleta.pdfUrl,
          cdDoc: metaCompleta.cdDoc,
          elLinha: metaCompleta.elLinha
        });
      }
    }

    // Extração de Processo Principal (Precatória, Execução de Pena, Incidente) e Digital para Vínculos
    if (IS_TOP && typeof P.extrairVinculosInfo === 'function') {
      const ehDocAntec = !!(E && typeof E.ehDocumentoAntecedentes === 'function' && E.ehDocumentoAntecedentes(texto, metaCompleta.rotulo));
      const vInfo = P.extrairVinculosInfo(texto);
      if (!ehDocAntec) {
        vInfo.bos.forEach((x) => fpSessao.bos.add(x));
        vInfo.ips.forEach((x) => fpSessao.ips.add(x));
        vInfo.reus.forEach((x) => fpSessao.reus.add(x));
        (vInfo.advogados || []).forEach((x) => fpSessao.advogados.add(x));
        (vInfo.oabs || []).forEach((x) => fpSessao.oabs.add(x));
        if (tipo === 'tela' && /(?:^|[\r\n\t|])\s*Classe(?:\s+(?:Processual|Judicial|da\s+A[çc][ãa]o))?\s*(?:[:\t\r\n]+)/i.test(texto.slice(0, 8000))) {
          fpSessao.classeDaCapa = true;
          fpSessao.classe = vInfo.classe || '';
        } else if (vInfo.classe && !fpSessao.classeDaCapa && (!fpSessao.classe || tipo === 'tela')) {
          fpSessao.classe = vInfo.classe;
        }
        for (const itP of extraido.processos || []) {
          if (itP.v && itP.v !== processo) fpSessao.cnjsCitados.add(itP.v);
        }
      }
      // Regra da cadeia processual (Módulo 3.1/3.2): Ação Penal já é o processo principal; nunca exibe outro acima dela
      if (procPrincipal && ((processo && procPrincipal.numero === processo) || fpSessao.classe === 'Ação Penal')) {
        procPrincipal = null;
        vinculosVer++;
      }
      if (!ehDocAntec && !procPrincipal && processo && fpSessao.classe !== 'Ação Penal' && !ehPaginaDeLista() && typeof P.extrairProcessoPrincipal === 'function') {
        const pp = P.extrairProcessoPrincipal(texto, processo, fpSessao.classe);
        if (pp && pp.numero !== processo) { procPrincipal = pp; vinculosVer++; }
      }
      if (typeof P.analisarRegrasOperacionais === 'function' && processo && !ehPaginaDeLista()) {
        const nascs = P.listar(repo, 'nascimentos').map((x) => x.v);
        const als = P.analisarRegrasOperacionais(texto, processo, fpSessao.classe, nascs, adapterAtivo && adapterAtivo.id);
        for (const al of als) {
          if (!alertasOp.has(al.id)) { alertasOp.set(al.id, al); vinculosVer++; }
        }
      }
      agendarCruzamentoVinculos();
    }

    agendarUI();
  }

  function analisarEscrivao(texto, tipo, fonte, d) {
    if (!E) return;
    try {
      const ehDoc = tipo === 'pdf' || tipo === 'anexo' || tipo === 'net' || (tipo === 'mov' && texto.length >= 120);
      const optsEsc = { processo, data: d && d.data, ehCapa: tipo === 'tela', rotulo: (fonte && fonte.rotulo) || '' };
      let r;
      if (ehDoc) r = E.analisar(texto, optsEsc);
      else {
        r = { motivo: null, artigos: [], decisoes: [], juizos: [], juizo: null, apensos: E.analisarApensos(texto, processo, optsEsc), alertas: [], peso: 0, tipoDoc: 'capa' };
        // Assunto da capa do TJ vira motivo (regra do Velvet); assunto que é só categoria fica de fora
        if (tipo === 'tela' && processo && !ehPaginaDeLista() && typeof E.assuntoDaCapa === 'function') {
          // e-SAJ: #assuntoProcesso; PJe/eproc/Projudi: rótulo "Assunto" no texto da capa
          const elAss = document.getElementById('assuntoProcesso');
          const assDom = elAss && (elAss.innerText || elAss.textContent || '').replace(/\s+/g, ' ').trim();
          const ma = E.motivoDoAssunto(assDom || E.assuntoDaCapa(texto));
          if (ma.motivo) { r.motivo = ma.motivo; r.peso = 2; r.tipoDoc = 'assunto'; if (ma.aproximado) r.alertas.push(`Motivo tirado do assunto "${ma.assunto}" sem o qualificador: confira nos anexos.`); }
          else if (ma.categoria) r.alertas.push(`Assunto da capa é só categoria ("${ma.assunto}"): o motivo vem dos artigos dos anexos.`);
          else if (ma.assunto) r.alertas.push(`Assunto da capa ("${ma.assunto}") não está na planilha de crimes: confira o motivo.`);
          // e-SAJ: vara e foro da capa são a fonte mais segura do juízo
          const tx = (id) => { const el = document.getElementById(id); return el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
          const vara = tx('varaProcesso'), foro = tx('foroProcesso');
          if (vara) {
            const cid = foro.replace(/^Foro\s+(?:Regional\s+(?:[IVXL]+\s*-\s*)?|Central\s+(?:Criminal\s+)?(?:-\s*)?|Distrital\s+(?:de\s+)?|de\s+)?/i, '').replace(/^(?:de|do|da)\s+/i, '').trim();
            const vNome = vara.replace(/^(\d+)\s*[ªºa°]\s*/i, (x, n) => `${parseInt(n, 10)}ª `).replace(/\s+-\s+.*$/, '');
            r.juizo = cid && !new RegExp('\\b' + cid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(vNome) ? `${vNome} de ${cid}` : vNome;
            r.juizoCapa = true;
          }
        }
      }
      if (!r.motivo && !r.decisoes.length && !r.apensos.length && !r.juizo && !(r.outrosProcessos && r.outrosProcessos.length) && !r.alertas.length) return;
      const chave = (fonte.cdDoc || fonte.pdfUrl || fonte.url || fonte.rotulo || tipo) + '|' + P.hashTexto(texto);
      escDocs.set(chave, { fonte, r, data: (d && d.data) || r.data || '' });
      escVer++;
      const ehPrincipalAtual = !!(P.CLASSES_PRINCIPAIS && P.CLASSES_PRINCIPAIS.has(fpSessao.classe));
      if (!procPrincipal && processo && !ehPrincipalAtual && !ehPaginaDeLista() && r.apensos && r.apensos.length) {
        const anoAtual = parseInt((/^\d{7}-\d{2}\.(\d{4})\./.exec(processo) || [])[1] || '0', 10);
        const acessoriosNoDoc = new Set(r.apensos.filter((ap) => /^(?:precatória|incidente|execução)$/i.test(ap.tipo || '')).map((ap) => ap.numero));
        const orig = r.apensos.find((ap) => {
          if (!ap.confirmado || ap.tipo !== 'origem' || !ap.numero || ap.numero === processo || acessoriosNoDoc.has(ap.numero) || !P.validarCNJ(ap.numero)) return false;
          const anoCand = parseInt((/^\d{7}-\d{2}\.(\d{4})\./.exec(ap.numero) || [])[1] || '0', 10);
          return !(anoAtual && anoCand && anoCand > anoAtual);
        });
        if (orig) {
          procPrincipal = { numero: orig.numero, classeDerivada: fpSessao.classe || 'Processo Derivado', motivo: orig.origemCapa ? 'Origem na capa do processo' : 'Origem identificada nos anexos' };
          vinculosVer++;
        }
      }
    } catch (e) { console.warn('[Izanagi] Escrivão falhou neste documento:', e); }
  }


  function ehWrapperIframeTribunal() {
    if (!EH_JANELA_TOPO || !document.body) return false;
    if (P.acharProcesso(safeDecode(location.href))) return false;
    try {
      const iframes = document.querySelectorAll('iframe[src]');
      for (const ifr of iframes) {
        if (ehNosso(ifr)) continue;
        const src = (ifr.getAttribute('src') || '').trim();
        if (!src || /^(?:about:|javascript:|blob:|data:)/i.test(src)) continue;
        const u = new URL(src, location.href);
        if (u.origin === location.origin || !/\.jus\.br$/i.test(u.hostname)) continue;
        if (/consulta-?processual|consultapublica|projudi|esaj|pje|eproc|seeu|cpopg|cposg|tucujuris|jurisconsult|processo/i.test(u.hostname + u.pathname)) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function ehTjmtRetorno() {
    return /consultaprocessual\.tjmt\.jus\.br$/i.test(location.hostname) && /\/consulta-retorno\b/i.test(location.pathname || '');
  }

  function ehPaginaDeLista() {
    if (ehAbaPdfDireto()) return false;
    // Portal wrapper (ex.: www.tjrs.jus.br/novo/busca/ envolvendo <iframe src="consulta.tjrs.jus.br/consulta-processual/">):
    // nunca bloqueia ingestão vinda do iframe filho (o próprio varrer/processarNovos já ignora o DOM externo)
    if (IS_TOP && ehWrapperIframeTribunal()) return false;
    const p = location.pathname || '';
    const h = location.hash || '';
    const s = location.search || '';
    // Telas explícitas de DETALHE do processo nunca são página de lista!
    if (/DetalheProcessoConsultaPublica|detalheProcessoVisualizacao|listAutosDigitais|\/(?:cpopg5?|cposg5?)\/show\.do/i.test(p)) {
      return false;
    }
    // No TJMT (/consulta-retorno), após abrir o detalhe via API ProcessosJudiciais/{cnj20}/{id}, já estamos no processo!
    if (/\/consulta-retorno\b/i.test(p)) {
      if (tjmtDetalheAtivo) return false;
      if (!P.acharProcesso(safeDecode(location.href))) return true;
    }
    // Tela de busca do PJe 1.x (ConsultaPublica/listView.seam ou raiz `/` com formulário fPP, ex.: TJMG) sem estar no detalhe
    if (/\/ConsultaPublica\/listView\.seam\b/i.test(p) || !!document.querySelector('form[id="fPP"], [id^="fPP:"]')) {
      return true;
    }
    // Tela de resultados múltiplos / busca do e-SAJ (open.do ou search.do retornando lista em vez de show.do)
    if (/\/(?:cpopg5?|cposg5?)\/open\.do\b/i.test(p)) return true;
    if (/\/search\.do\b/i.test(p) && !document.getElementById('numeroProcesso') && !document.getElementById('tabelaTodasMovimentacoes') && !document.getElementById('tabelaUltimasMovimentacoes')) {
      return true;
    }
    // Tela de busca do Projudi / SEEU sem movimentações abertas
    if (/[?&]actionType=iniciar\b/i.test(s)) return true;
    if (/projudi/i.test(location.hostname + p) && document.querySelector('input[type="submit"][value="Pesquisar"], input[type="button"][value="Pesquisar"]') && !document.getElementById('mov1Grau')) {
      return true;
    }
    // Telas de consulta pública do eproc (sem num_processo/hash de detalhe)
    if (/(?:externo_)?controlador\.php$/i.test(p) && /[?&]acao=(?:processo_consulta_publica|consultaArquivados|consulta_processual_pesquisa)\b/i.test(s) && !/[?&](?:num_processo|id_processo)=/i.test(s) && !document.getElementById('tblEventos')) {
      return true;
    }
    // Jusbrasil BGC / Processos: exclui rotas de busca/listagem antes de checar /processos/<id> ou /lawsuits/<id>
    if (/\bjusbrasil(?:solucoes)?\.com\.br$/i.test(location.hostname)) {
      if (/\/(?:busca|pesquisa)(?:\/|$)|\/(?:processos?|lawsuits?)\/(?:busca|pesquisa|nome|monitoramento|listas?)(?:\/|$)/i.test(p)) return true;
      const temProcUrl = /\/(?:processos?|lawsuits?)\/[^/?#]+/i.test(p) || !!P.acharProcesso(safeDecode(location.pathname));
      if (!temProcUrl) return true;
    }
    // Juspro: páginas de pesquisa/listagem de múltiplos processos (exclui /processos/busca, /nome, etc.)
    if (/\bjuspro\./i.test(location.hostname)) {
      if (/\/processos?\/(?:busca|pesquisa|nome|monitoramento)(?:\/|$)/i.test(p + h)) return true;
      const temProcUrl = /\/processos?\/[^/?#]+|\/detalhe|\/autos/i.test(p + h) || !!P.acharProcesso(safeDecode(location.pathname + h));
      if (!temProcUrl) {
        const txtAmostra = (document.body && document.body.textContent || '').slice(0, 20000);
        const cnjs = new Set((txtAmostra.match(/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/g) || []).filter((c) => P.validarCNJ(c)));
        if (cnjs.size >= 2 || /\/(?:pesquisa|busca|consulta|dashboard|home|login)/i.test(p + h) || p === '/' || p === '') {
          return true;
        }
      }
    }
    // Escavador: /busca?q=<CNJ> e /processos/busca são SEMPRE páginas de lista; só é processo em /processos/<id|CNJ>
    if (/(?:^|\.)escavador\.com$/i.test(location.hostname)) {
      if (/^\/(?:busca|pesquisa|nomes|envolvidos|monitoramentos)(?:\/|$)|\/processos\/(?:busca|pesquisa|nome)(?:\/|$)/i.test(p)) return true;
      const temProcEsc = /\/processos\/[^/?#]+/i.test(p) || !!P.acharProcesso(safeDecode(p));
      if (!temProcEsc) return true;
    }
    // Telas iniciais de busca / home institucional em portais estaduais/federais/TSE/TRT/TST
    if (/\/juridico\/sf\/(?:index(?:_oab|_nome|_numero|_comp)?|proc_resultado(?:_nome)?)\.jsp$/i.test(p)
      || /\/portal\/busca-resultado\/?$/i.test(p)
      || /\/consultas\/processuais\/(?:1a-instancia|2a-instancia)?\/?$/i.test(p)
      || /\/sistema-de-automacao-judiciaria\/?$/i.test(p)
      || /\/pesquisaSimplificada\.xhtml$|\/consulta_proces\.cfm$|\/consultar-processo\.html$|\/consultaprocessual2\/views\/inicio\.jsf|\/appg\/pages\/index\.xhtml$|\/portal\/consultas\/nova-consulta-processual\/?$/i.test(p)
      || (/\/controlador\.php$/i.test(p) && /[?&]acao=consulta_processual_pesquisa\b/i.test(s))
      || (/(?:^|\.)trf1\.jus\.br$/i.test(location.hostname) && /^\/(?:consultapublica)?\/?$/i.test(p) && !P.acharProcesso(safeDecode(location.href)))
      || (/(?:^|\.)trf5\.jus\.br$/i.test(location.hostname) && /^\/(?:cp|rpvprecatorio)(?:\/|$)/i.test(p) && !P.acharProcesso(safeDecode(location.href)) && !document.querySelector('table.tabela, #tblEventos, .movimentacao'))
      || (/(?:^|\.)trf6\.jus\.br$/i.test(location.hostname) && /\/consultaProcessual\/?$/i.test(p) && !P.acharProcesso(safeDecode(location.href)))
      || (/(?:^|\.)tst\.jus\.br$/i.test(location.hostname) && /\/consultaTstNumUnica\.do$/i.test(p) && !s && !P.acharProcesso(safeDecode(location.href)))
      || (/(?:^|\.)tjmt\.jus\.br$/i.test(location.hostname) && /^\/(?:consulta)?\/?$/i.test(p) && !tjmtDetalheAtivo && !P.acharProcesso(safeDecode(location.href)))
      || (/(?:^|\.)jurisconsult\.tjma\.jus\.br$/i.test(location.hostname) && /^\/(?:home|pesquisa|consulta)?\/?$/i.test(p) && !processo && !P.acharProcesso(safeDecode(location.href)))
      || (/(?:^|\.)tjrj\.jus\.br$/i.test(location.hostname) && /\/consultaprocessual\/?$/i.test(p) && (!h || /^#\/consultapublica\/?$/i.test(h)) && !P.acharProcesso(safeDecode(location.href)) && !processo && !document.querySelector('.movimento, .movimentacao, [ng-repeat*="mov"]'))
      || (/(?:^|\.)tjpa\.jus\.br$/i.test(location.hostname) && /^#\/consulta(?:-publica)?\/?$/i.test(h) && !P.acharProcesso(safeDecode(location.href)) && !document.querySelector('.movimentacao, .movimento, em.fa-file-pdf-o'))
      || (/(?:^|\.)tjrs\.jus\.br$/i.test(location.hostname) && /\/(?:novo\/busca|consulta-?processual)\/?$/i.test(p) && !ehWrapperIframeTribunal() && !P.acharProcesso(safeDecode(location.href)) && !document.querySelector('.movimentacao, .card-movimentacao'))
      || (/(?:^|\.)tjse\.jus\.br$/i.test(location.hostname) && /\/(?:pesquisa|consulta)\b/i.test(p) && !/detalheProcesso/i.test(p) && !P.acharProcesso(safeDecode(location.href)))
      || (/(?:^|\.)tjpe\.jus\.br$/i.test(location.hostname) && /\/consultaprocessualunificada\/?$/i.test(p) && !/\/processo\//i.test(p + h) && !P.acharProcesso(safeDecode(location.href)))
      || (/^consultaunificadapje\.tse\.jus\.br$/i.test(location.hostname) && (!h || h === '#/' || /^#\/public\/(?:inicial|resultado)/i.test(h)))
      || (/^balcaojus\.trf2\.jus\.br$/i.test(location.hostname) && (!h || h === '#/' || /^#\/consultar\/?$/i.test(h)))
      || (/^pje\.trt\d{1,2}\.jus\.br$/i.test(location.hostname) && /^\/consultaprocessual\/?$/i.test(p) && !P.acharProcesso(safeDecode(location.href)))
      || (/^(?:www|ww2|portal|site)?\.?(?:trt\d{1,2}|trf\d)\.jus\.br$/i.test(location.hostname) && /^\/(?:portal|internet|portais\/trt\d+|web\/guest\/home|portal\/home\.jsp)?\/?$/i.test(p))) {
      return true;
    }
    return false;
  }

  function agendarCruzamentoVinculos() {
    if (!IS_TOP || !processo || ehPaginaDeLista()) return;
    const sid = sessaoId;
    clearTimeout(vinculosTimer);
    vinculosTimer = setTimeout(() => {
      if (!IS_TOP || sid !== sessaoId || !processo) return;
      try {
        // Coleta datas das movimentações para detecção de "movimentações parelhas"
        const movsAll = movsLocais.concat(Array.from(movsRemotas.values()));
        for (const m of movsAll) {
          const md = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(m.texto || '');
          if (md) fpSessao.datasMovs.add(md[1]);
        }
        // Coleta juízo e artigos do Escrivão
        let juizoAtual = '';
        const artigosAtual = new Set();
        if (E && escDocs.size > 0) {
          const c = consolidarEscrivao();
          const jTop = [...c.juizos.entries()].sort((a, b) => b[1].length - a[1].length)[0];
          if (jTop) juizoAtual = jTop[0];
          for (const rot of c.artigos.keys()) artigosAtual.add(rot);
          for (const [numAp, entryAp] of c.apensos.entries()) {
            if (!numAp || numAp === processo) continue;
            if (entryAp && entryAp.ap && entryAp.ap.confirmado) fpSessao.cnjsVinculados.add(numAp);
            else fpSessao.cnjsCitados.add(numAp);
          }
        }
        if (procPrincipal && procPrincipal.numero && procPrincipal.numero !== processo) {
          fpSessao.cnjsVinculados.add(procPrincipal.numero);
        }
        const cpfsAtual = P.listar(repo, 'cpfs').map((x) => x.v).filter((v) => v && !v.includes('*'));
        const fp = {
          cnj: processo,
          url: location.href,
          sistema: adapterAtivo.id,
          classe: fpSessao.classe,
          juizo: juizoAtual,
          bos: Array.from(fpSessao.bos),
          ips: Array.from(fpSessao.ips),
          reus: Array.from(fpSessao.reus),
          advogados: Array.from(fpSessao.advogados),
          oabs: Array.from(fpSessao.oabs),
          cpfs: cpfsAtual,
          datasMovs: Array.from(fpSessao.datasMovs),
          artigos: Array.from(artigosAtual),
          cnjsCitados: Array.from(fpSessao.cnjsCitados),
          cnjsVinculados: Array.from(fpSessao.cnjsVinculados)
        };
        chrome.runtime.sendMessage({ acao: 'VINCULOS_SALVAR_E_CRUZAR', fp }, (resp) => {
          if (chrome.runtime.lastError || !resp || !resp.ok || sid !== sessaoId) return;
          vinculosSessao = resp.vinculos || [];
          totalSessao = Number(resp.totalSessao || 0);
          if (procPrincipal && P.CLASSES_ACESSORIAS) {
            const matchAcess = vinculosSessao.find((v) => v.cnj === procPrincipal.numero && P.CLASSES_ACESSORIAS.has(v.classe));
            if (matchAcess) procPrincipal = null;
          }
          vinculosVer++;
          agendarUI();
        });
      } catch (e) {}
    }, 900);
  }

  function entregar(texto, tipo, meta) {
    if (!texto && tipo !== 'pdf' && tipo !== 'anexo') return;
    if (IS_TOP) { ingerir(texto, tipo, meta); return; }
    try {
      const tgt = destinoTopSeguro();
      window.top.postMessage({
        __izanagi: true,
        tipo: 'TEXTO',
        origem: tipo,
        meta: meta ? { rotulo: meta.rotulo, url: meta.url, pdfUrl: meta.pdfUrl, cdDoc: meta.cdDoc } : null,
        texto: (texto || '').slice(0, MAX_TEXTO)
      }, tgt);
    } catch (e) {}
  }

  function pararVarredura() {
    sessaoId++;
    buscaId++;
    clearTimeout(varrerSpaTimer); varrerSpaTimer = null;
    if (ocrReqsAtivos.size) {
      for (const reqId of ocrReqsAtivos.keys()) {
        try { chrome.runtime.sendMessage({ acao: 'OCR_CANCELAR', reqId }).catch(() => {}); } catch (e) {}
      }
      ocrReqsAtivos.clear();
    }
    ocrLoteAtivo = false;
    ocrLoteFeitos = 0;
    ocrLoteTotal = 0;
    let mudouOcr = false;
    for (const it of pdfsEscaneados.values()) {
      if (it.status === 'rodando') {
        it.status = 'pendente';
        mudouOcr = true;
      }
    }
    if (mudouOcr) ocrVer++;
    try { sessaoAbort.abort(); } catch (e) {}
    sessaoAbort = new AbortController();
    while (espera.length) {
      const it = espera.shift();
      if (it && typeof it.cancelar === 'function') it.cancelar();
    }
    documentosAcessiveis().forEach((dItem) => {
      dItem.__izanagiGen = (dItem.__izanagiGen || 0) + 1;
      dItem.__izanagiParar = true;
      dItem.__izanagiOcupadoCount = 0;
      dItem.__izanagiOcupado = false;
      dItem.__izanagiPaginando = false;
      dItem.__izanagiJbLoopMais = false;
      dItem.__izanagiJbLendoPdfs = false;
      dItem.__izanagiJbDocAtual = null;
      dItem.__izanagiTjrjLendoAtos = false;
      dItem.__izanagiTjrjAtoAtual = null;
      dItem.__izanagiTjpaLendoPdfs = false;
      dItem.__izanagiTjpaDocAtual = null;
      dItem.__izanagiTjmaLendoDocs = false;
      dItem.__izanagiTjmaDocAtual = null;
      dItem.__izanagiTjmtLendoDocs = false;
      dItem.__izanagiTjmtDocAtual = null;
      dItem.__izanagiPjePaginando = false;
      dItem.__izanagiPjeLendoDocs = false;
      dItem.__izanagiPjeDocAtual = null;
      dItem.__izanagiProjudiLendo = false;
      dItem.__izanagiProjudiMovAtual = null;
      dItem.__izanagiLoopMovAtivo = false;
      try {
        const wItem = dItem.defaultView;
        if (wItem && wItem.location && wItem.location.origin && wItem.location.origin !== 'null') {
          wItem.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false, reset: true }, wItem.location.origin);
        }
      } catch (e) {}
    });
    if (IS_TOP && window.frames.length > 0) repassarAosFrames('PARAR');
    try { window.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false, reset: true }, TARGET_ORIGIN_LOCAL); } catch (e) {}
    anexosTotal = anexosLidos;
    atualizarBtnParar();
    setStatus('Varredura interrompida pelo usuário.');
    agendarUI();
  }

  function resetar() {
    sessaoId++;
    ultimoResetSpaTs = Date.now();
    if (ocrReqsAtivos.size) {
      for (const reqId of ocrReqsAtivos.keys()) {
        try { chrome.runtime.sendMessage({ acao: 'OCR_CANCELAR', reqId }).catch(() => {}); } catch (e) {}
      }
      ocrReqsAtivos.clear();
    }
    ocrLoteAtivo = false;
    ocrLoteFeitos = 0;
    ocrLoteTotal = 0;
    pdfsEscaneados.clear();
    ocrMemBytes = 0;
    ocrVer++;
    try { sessaoAbort.abort(); } catch (e) {}
    sessaoAbort = new AbortController();
    while (espera.length) {
      const it = espera.shift();
      if (it && typeof it.cancelar === 'function') it.cancelar();
    }
    anexosTotal = 0;
    anexosLidos = 0;
    pendentes = 0;
    ui.ignorados = 0;
    forcarLeituraLista = false;
    clearTimeout(vinculosTimer); vinculosTimer = null;
    clearTimeout(obsTimer); obsTimer = null;
    clearTimeout(uiTimer); uiTimer = null;
    clearTimeout(varrerSpaTimer); varrerSpaTimer = null;
    novosNos.clear();
    ocrDiagLog.length = 0;
    P.limparRepositorio(repo);
    repoVer++;
    hashes.clear();
    cache.clear();
    cacheChars = 0;
    for (const dItemMeta of docMeta.values()) {
      if (dItemMeta && dItemMeta.elLinks) {
        for (const elL of dItemMeta.elLinks) {
          if (elL && elL.__jrBadge) {
            try { elL.__jrBadge.__jrDoc = null; elL.__jrBadge.remove(); } catch (e) {}
            elL.__jrBadge = null;
          }
        }
      }
      if (dItemMeta && dItemMeta.elLink && dItemMeta.elLink.__jrBadge) {
        try { dItemMeta.elLink.__jrBadge.__jrDoc = null; dItemMeta.elLink.__jrBadge.remove(); } catch (e) {}
        dItemMeta.elLink.__jrBadge = null;
      }
    }
    docMeta.clear();
    movsRemotas.clear();
    movsEntregues.clear();
    movsEnviadasSig = '';
    movsLocais = [];
    urlsPdfJsonSessao.clear();
    jsonPayloadsCount = 0;
    escDocs.clear(); escVer++;
    textosLidos.clear();
    procPrincipal = null;
    vinculosSessao = []; alertasOp.clear(); vinculosVer++;
    fpSessao.bos.clear(); fpSessao.ips.clear(); fpSessao.reus.clear(); fpSessao.advogados.clear(); fpSessao.oabs.clear(); fpSessao.datasMovs.clear(); fpSessao.cnjsCitados.clear(); fpSessao.cnjsVinculados.clear(); fpSessao.classe = ''; fpSessao.classeDaCapa = false;
    pjeApiPaginado.clear();
    catalogoJbIds.clear();
    jbIdsResolvidos.clear();
    jbLoteEmAndamento = false;
    jbLoteFalhou = false;
    for (const pend of jbLotePendentes.values()) {
      clearTimeout(pend.timer);
      try { pend.resolve(0); } catch (e) {}
    }
    jbLotePendentes.clear();
    while (esperaCloud.length) {
      const itC = esperaCloud.shift();
      if (itC && typeof itC.cancelar === 'function') itC.cancelar();
    }
    documentosAcessiveis().forEach((dItem) => {
      if (typeof A.resetarEstadoDoc === 'function') A.resetarEstadoDoc(dItem);
      else dItem.__izanagiGen = (dItem.__izanagiGen || 0) + 1;
      dItem.querySelectorAll('.izanagi-doc-tag').forEach((e) => { e.__jrDoc = null; e.remove(); });
      dItem.querySelectorAll('.izanagi-highlight, .izanagi-focus-pulse').forEach((e) => {
        e.classList.remove('izanagi-highlight', 'izanagi-focus-pulse');
      });
      dItem.querySelectorAll('[role="button"], button, a').forEach((e) => {
        if (e.__izanagiJbMaisIgnorar) e.__izanagiJbMaisIgnorar = false;
      });
      try {
        const wItem = dItem.defaultView;
        if (wItem && wItem.location && wItem.location.origin && wItem.location.origin !== 'null') {
          wItem.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false, reset: true }, wItem.location.origin);
        }
      } catch (e) {}
    });
    if (IS_TOP && window.frames.length > 0) repassarAosFrames('RESET');
    try { window.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false, reset: true }, TARGET_ORIGIN_LOCAL); } catch (e) {}
    tjmtDetalheAtivo = false;
    pdfAbaLidoUrl = '';
    paginasPdfAba = [];
    stats.movs = stats.telas = stats.pdfs = stats.escaneados = stats.falhas = 0; stats.urlsFalhas.length = 0;
    processo = '';
    processoUrl = '';
    processoIdParam = '';
    sigVinc = sigOcr = sigRepo = sigEsc = '';
    if (typeof fontesExpandidas !== 'undefined') fontesExpandidas.clear();
    if (typeof olhosAbertos !== 'undefined') olhosAbertos.clear();
    buscaId++;
    if (ui.btnParar) ui.btnParar.hidden = true;
    if (ui.painel) ui.painel.classList.remove('busy');
    if (ui.results) ui.results.textContent = '';
    if (ui.resultsBox) ui.resultsBox.hidden = true;
    if (typeof setStatus === 'function') setStatus('Status: pronto.');
  }

  const URL_NAO_PDF = /carregarMovimentacoesAjax\.do|ajaxUtils\.do|carregarApensos|carregarPartes|\/(?:show|open|busca|consulta|lista|index)\.do(?:$|[?#])|\/listView\.seam(?:$|[?#])/i;
  const URL_INTERNA_NAO_ABRIVEL = /acessar_documento_implementacao|\/pastadigital\/get(?:PDF|RTF)\.do|\/api\/|\/rest\/|graphql|apollo-batch|hellsgate\.|consulta-processual-unificada-prd\.tjpa\.jus\.br\/|\/binario(?:\/|\?|$)/i;

  let paginasPdfAba = []; // [{ num, norm, dig }] — índice por página quando o Izanagi roda direto em uma aba PDF

  function acharPaginaNoPdfAba(valor, ctx) {
    if (!paginasPdfAba.length) return 0;
    const ctxNorm = P.normalizar(ctx || '');
    const valNorm = P.normalizar(valor || '');
    const valDig = String(valor || '').replace(/\D/g, '');
    const trechoCentro = ctxNorm.length > 35
      ? ctxNorm.slice(Math.max(0, Math.floor(ctxNorm.length / 2) - 22), Math.floor(ctxNorm.length / 2) + 22).trim()
      : ctxNorm;
    const trechoInicio = ctxNorm.slice(0, 40).trim();
    if (trechoCentro.length >= 10) {
      const p1 = paginasPdfAba.find((pg) => pg.norm.includes(trechoCentro));
      if (p1) return p1.num;
    }
    if (trechoInicio.length >= 10) {
      const p2 = paginasPdfAba.find((pg) => pg.norm.includes(trechoInicio));
      if (p2) return p2.num;
    }
    if (valNorm.length >= 4) {
      const p3 = paginasPdfAba.find((pg) => pg.norm.includes(valNorm));
      if (p3) return p3.num;
    }
    if (valDig.length >= 7) {
      const p4 = paginasPdfAba.find((pg) => pg.dig && pg.dig.includes(valDig));
      if (p4) return p4.num;
    }
    return 0;
  }

  function irParaPaginaPdfAba(pag) {
    if (!pag || pag < 1) return;
    const alvoHash = '#page=' + pag;
    try {
      if (location.hash === alvoHash) {
        location.hash = 'p=' + pag;
        setTimeout(() => { try { location.hash = 'page=' + pag; } catch (e) {} }, 25);
      } else {
        location.hash = 'page=' + pag;
      }
    } catch (e) {}
  }

  function obterUrlAberturaDoc(d, f) {
    if (ehAbaPdfDireto()) return null;
    const urlPaginaSemHash = (location.href || '').split('#')[0];
    const cand = [];
    if (d && d.url) cand.push(d.url);
    if (f && f.url) cand.push(f.url);
    if (d && d.pdfUrl) cand.push(d.pdfUrl);
    if (f && f.pdfUrl) cand.push(f.pdfUrl);
    for (const u of cand) {
      if (!u || !ehUrlSegura(u) || URL_NAO_PDF.test(u) || URL_INTERNA_NAO_ABRIVEL.test(u)) continue;
      if (u.split('#')[0] === urlPaginaSemHash) continue;
      try {
        const p = new URL(u, location.href);
        if ((p.origin + p.pathname + p.search) === urlPaginaSemHash) continue;
        if (p.origin === location.origin && p.pathname === location.pathname && !p.search) continue;
      } catch (e) { continue; }
      return u;
    }
    return null;
  }

  function irParaCarta(fonte, abrirNoFrame) {
    if (!fonte) return;
    if (IS_TOP && ehAbaPdfDireto()) {
      const pag = acharPaginaNoPdfAba(fonte.valor, fonte.ctx);
      if (typeof fonte.abrirCtx === 'function') {
        try { fonte.abrirCtx(pag); } catch (e) {}
      }
      if (pag > 0) {
        irParaPaginaPdfAba(pag);
        setStatus(`📄 Página ${pag} do PDF` + (fonte.valor ? ` — use Ctrl+F para destacar "${String(fonte.valor).slice(0, 36)}"` : ' — use Ctrl+F para localizar o trecho exato'));
      } else {
        setStatus('📄 Trecho exibido no painel (PDF já aberto nesta aba — use Ctrl+F para buscar no visualizador).');
      }
      return;
    }
    const d = obterMetaDoc(fonte.url || fonte.pdfUrl, fonte.cdDoc);
    let alvo = null;

    // 1. Referência direta à linha da movimentação (armazenada durante a coleta)
    if (fonte.elLinha && fonte.elLinha.isConnected) {
      alvo = fonte.elLinha;
    }
    if (!alvo && d && d.elLinks) {
      for (const el of d.elLinks) {
        if (el && el.isConnected && el.offsetParent !== null) { alvo = el; break; }
      }
    }
    if (!alvo && d && d.elLinha && d.elLinha.isConnected) alvo = d.elLinha;
    if (!alvo && d && d.elLink && d.elLink.isConnected) alvo = d.elLink;

    // 2. Busca por ID do documento (cdDoc)
    if (!alvo && fonte.cdDoc) {
      const cdEsc = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(String(fonte.cdDoc)) : String(fonte.cdDoc).replace(/["\\]/g, '');
      for (const docItem of documentosAcessiveis()) {
        try {
          alvo = docItem.querySelector(`a[href*="${cdEsc}"], a[onclick*="${cdEsc}"], [id*="${cdEsc}"]`);
        } catch (e) {}
        if (alvo) break;
      }
    }

    // 3. Busca por URL específica do anexo
    if (!alvo && fonte.url && !URL_NAO_PDF.test(fonte.url)) {
      try {
        const u = new URL(fonte.url, location.href);
        if (u.pathname !== location.pathname) {
          const pathEsc = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(u.pathname) : u.pathname.replace(/["\\]/g, '');
          for (const docItem of documentosAcessiveis()) {
            try { alvo = docItem.querySelector(`a[href*="${pathEsc}"]`); } catch (e) {}
            if (alvo) break;
          }
        }
      } catch (e) {}
    }

    // 3.5. Busca pelo título exato do card/anexo (essencial em SPAs React como Jusbrasil/Juspro onde o DOM recria nós)
    if (!alvo && fonte.rotulo && !/^(?:Capa|Movimentação|Anexo PDF|Peça \/ Documento|Página do processo)/i.test(fonte.rotulo)) {
      const tituloLimpoBusca = P.normalizar(
        fonte.rotulo.replace(/\s*\(OCR\)\s*$/i, '').replace(/\s*·\s*\d{2}\/\d{2}\/\d{4}.*$/, '').replace(/\s*·\s*fl\.\s*\d+.*$/i, '').trim()
      );
      if (tituloLimpoBusca.length >= 6) {
        for (const docItem of documentosAcessiveis()) {
          const cards = docItem.querySelectorAll('[role="button"], button, a, tr, li, .movimentacao, .movimento, .mat-row, .cdk-row, .card');
          let melhor = null;
          let menorLen = Infinity;
          for (const el of cards) {
            if (ehNosso(el) || el.offsetParent === null) continue;
            const tx = P.normalizar(compactar(textoDe(el)));
            if (tx.length >= tituloLimpoBusca.length && tx.length < 400 && tx.includes(tituloLimpoBusca) && tx.length < menorLen) {
              melhor = el;
              menorLen = tx.length;
            }
          }
          if (melhor) { alvo = melhor; break; }
        }
      }
    }

    // 4. Busca textual na linha exata da movimentação pelo trecho (ctx) e/ou data (DD/MM/AAAA)
    if (!alvo && (fonte.ctx || fonte.rotulo)) {
      const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(fonte.rotulo || '');
      const ctxNorm = P.normalizar(fonte.ctx || '');
      // Pega o núcleo central do trecho (onde está o dado encontrado) e também o início do trecho
      const trechoCentro = ctxNorm.length > 35 ? ctxNorm.slice(Math.max(0, Math.floor(ctxNorm.length / 2) - 22), Math.floor(ctxNorm.length / 2) + 22).trim() : ctxNorm;
      const trechoInicio = ctxNorm.slice(0, 45).trim();
      const tituloBase = P.normalizar((fonte.rotulo || '').split('(')[0].trim());
      let candidatoPorData = null;

      for (const docItem of documentosAcessiveis()) {
        const linhas = docItem.querySelectorAll('#tabelaTodasMovimentacoes tr, #tabelaUltimasMovimentacoes tr, tr.containerMovimentacao, table.tabelaMovimentacao tr, .movimentacaoProcessual, .pje-timeline-item, .pjec-timeline-item, .timeline-item, table.infraTable tr, table.resultTable tr, table tr, .movimentacao, .movimento, .mat-row, .cdk-row, .card, li');
        for (const tr of linhas) {
          if (ehNosso(tr)) continue;
          const txtTr = P.normalizar(textoDe(tr));
          if (txtTr.length < 10 || txtTr.length > 6000) continue;
          if (trechoCentro.length >= 10 && txtTr.includes(trechoCentro)) { alvo = tr; break; }
          if (trechoInicio.length >= 10 && txtTr.includes(trechoInicio)) { alvo = tr; break; }
          if (mData && txtTr.includes(mData[1])) {
            if (tituloBase.length > 6 && !tituloBase.startsWith('movimentacao') && txtTr.includes(tituloBase)) {
              alvo = tr; break;
            }
            if (!candidatoPorData) candidatoPorData = tr;
          }
        }
        if (alvo) break;
      }
      if (!alvo && candidatoPorData) alvo = candidatoPorData;
      // 4.5. Busca em blocos de Capa / Tela Angular/PrimeNG (div, p, dd, td, span, section) pelo trecho exato ou valor extraído
      const valNorm = P.normalizar(fonte.valor || '');
      if (!alvo && (trechoCentro.length >= 6 || trechoInicio.length >= 6 || valNorm.length >= 4)) {
        let melhorBloco = null;
        let menorBlocoLen = Infinity;
        for (const docItem of documentosAcessiveis()) {
          let visitados = 0;
          const blocos = docItem.querySelectorAll('div, p, dd, td, span, section, li');
          for (const el of blocos) {
            if (++visitados > 3000) break;
            if (ehNosso(el) || el.children.length > 6) continue;
            const rEl = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
            if (rEl && rEl.width === 0 && rEl.height === 0) continue;
            const txtEl = P.normalizar(compactar(textoDe(el)));
            if (txtEl.length < 4 || txtEl.length >= 600) continue;
            const bate = (trechoCentro.length >= 6 && txtEl.includes(trechoCentro))
              || (trechoInicio.length >= 6 && txtEl.includes(trechoInicio))
              || (valNorm.length >= 4 && txtEl.includes(valNorm));
            if (bate && txtEl.length < menorBlocoLen) {
              melhorBloco = el;
              menorBlocoLen = txtEl.length;
            }
          }
          if (melhorBloco) { alvo = melhorBloco; break; }
        }
      }
      // 4.6. Se veio do JSON da Capa (ex.: TJRJ) e o texto real está dentro de um documento/modal já lido (ex.: Audiência Preliminar / Decisão / Sentença), pula direto pro botão desse documento!
      if (!alvo && (valNorm.length >= 4 || trechoCentro.length >= 8)) {
        for (const docLido of textosLidos.values()) {
          if (!docLido || /^Capa\s*\//i.test(docLido.rotulo || '')) continue;
          const normDl = P.normalizar(docLido.texto || '');
          const achouNoDoc = (valNorm.length >= 4 && normDl.includes(valNorm)) || (trechoCentro.length >= 8 && normDl.includes(trechoCentro));
          if (!achouNoDoc) continue;
          const dRel = obterMetaDoc(docLido.url || docLido.pdfUrl, docLido.cdDoc);
          const elCand = (dRel && dRel.elLink && dRel.elLink.isConnected) ? dRel.elLink
            : ((dRel && dRel.elLinha && dRel.elLinha.isConnected) ? dRel.elLinha
              : (docLido.elLinha && docLido.elLinha.isConnected ? docLido.elLinha : null));
          if (elCand) {
            alvo = elCand;
            fonte = Object.assign({}, fonte, { tipo: 'pdf', rotulo: docLido.rotulo || fonte.rotulo, url: docLido.url, pdfUrl: docLido.pdfUrl, cdDoc: docLido.cdDoc, elLinha: elCand });
            break;
          }
        }
      }
    }

    if (alvo) {
      const docAlvo = alvo.ownerDocument || document;
      const winAlvo = docAlvo.defaultView || window;
      let pai = alvo.parentElement;
      while (pai && pai !== docAlvo.body) {
        const st = winAlvo.getComputedStyle(pai);
        if (st.display === 'none' || pai.hidden) {
          pai.style.display = pai.tagName === 'TBODY' ? 'table-row-group' : pai.tagName === 'TABLE' ? 'table' : 'block';
        }
        pai = pai.parentElement;
      }
      const linha = alvo.closest('tr, .movimentacao, .movimento, .mat-row, .cdk-row, .card, .movimentacaoProcessual, .pje-timeline-item, .pjec-timeline-item, .timeline-item, .media, li') || alvo;
      documentosAcessiveis().forEach((dIt) => dIt.querySelectorAll('.izanagi-focus-pulse').forEach((el) => el.classList.remove('izanagi-focus-pulse')));
      linha.classList.add('izanagi-focus-pulse');
      if (docAlvo !== document) {
        try { if (winAlvo.frameElement) winAlvo.frameElement.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      }
      linha.scrollIntoView({ behavior: 'smooth', block: 'center' });
      let abriuAto = false;
      const podeAbrirAto = !!(abrirNoFrame || (fonte.tipo !== 'tela' && !obterUrlAberturaDoc(d, fonte) && adapterAtivo && (adapterAtivo.id === 'tjrj' || adapterAtivo.id === 'tjpa')));
      if (podeAbrirAto && fonte.tipo !== 'tela') {
        const seletorPdf = 'a:has(.fa-file-pdf-o), a:has([class*="file-pdf"]), button:has(.fa-file-pdf-o), em.fa-file-pdf-o, i.fa-file-pdf-o, [class*="fa-file-pdf"], a[href*="documento" i], a[href*="pdf" i]';
        let btnPdf = (d && d.elLink && d.elLink.isConnected && !ehNosso(d.elLink) && d.elLink.offsetParent !== null) ? d.elLink : null;
        if (!btnPdf && alvo.matches && alvo.matches(seletorPdf) && !ehNosso(alvo)) btnPdf = alvo;
        if (!btnPdf) {
          for (const cand of linha.querySelectorAll(seletorPdf)) {
            if (!ehNosso(cand)) { btnPdf = cand; break; }
          }
        }
        if (!btnPdf) {
          for (const cand of linha.querySelectorAll('a, button, [role="button"]')) {
            if (ehNosso(cand) || cand.offsetParent === null) continue;
            const txC = compactar(textoDe(cand));
            if (/visualizar\s+ato\s+assinado|ver\s+[íi]ntegra/i.test(txC) && !/simplificad/i.test(txC)) {
              btnPdf = cand;
              break;
            }
          }
        }
        if (btnPdf) {
          try { winAlvo.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false, reset: true }, winAlvo.location.origin); } catch (e) {}
          const alvoClique = btnPdf;
          setTimeout(() => { try { alvoClique.click(); } catch (e) {} }, 20);
          abriuAto = true;
        }
      }
      setStatus(`${abriuAto ? 'Abrindo/destacado na tela' : 'Destacado na tela'}: ${fonte.rotulo || 'Carta/Movimentação'}`);
      setTimeout(() => linha.classList.remove('izanagi-focus-pulse'), 4500);
      return;
    }

    const urlDestino = obterUrlAberturaDoc(d, fonte);
    if (urlDestino && (!d || d.lido)) {
      window.open(urlDestino, '_blank', 'noopener');
      return;
    }
    if (IS_TOP && window.frames.length > 0) {
      repassarAosFrames('IR_PARA_CARTA', {
        fonte: {
          tipo: fonte.tipo || '',
          rotulo: fonte.rotulo || '',
          cdDoc: fonte.cdDoc || null,
          url: fonte.url || null,
          pdfUrl: fonte.pdfUrl || null,
          ctx: fonte.ctx || ''
        },
        abrir: true
      });
      setStatus('Abrindo documento na página…');
      return;
    }
    setStatus(d && !d.lido
      ? 'Carta em segredo de justiça ou sem PDF público disponível para abertura externa.'
      : 'Não foi possível localizar a linha exata desta movimentação na tela.');
  }

  let processoIdParam = '';
  function extrairParamIdProcesso(u) {
    try {
      const sp = new URL(u).searchParams;
      return sp.get('processo.codigo') || sp.get('idProcesso') || sp.get('nuProcesso') || sp.get('cdProcesso') || sp.get('CDNUPROC') || '';
    } catch (e) { return ''; }
  }

  function chaveRotaSpa(u) {
    try {
      const x = new URL(u, location.href);
      // No PJe-JT (TRTs), /detalhe-processo/<cnj>/1 (1º grau) e /detalhe-processo/<cnj>/2 (2º grau) são instâncias distintas!
      const mTrtGrau = /^(\/consultaprocessual\/detalhe-processo\/[^/?#]+(?:\/\d+)?)/i.exec(x.pathname);
      if (mTrtGrau) return x.origin + mTrtGrau[1].toLowerCase();
      // Agrupa sub-abas do mesmo processo (/org/.../processos/<id>/documentos ou /lawsuits/<id>/...)
      const mProc = /^((?:\/[^/?#]+){0,4}\/(?:processos?|lawsuits?)\/[^/?#]+(?:\/[a-z]{2}\/[^/?#]+)?)/i.exec(x.pathname);
      if (mProc) return x.origin + mProc[1].replace(/\/(?:documentos|movimentacoes|anexos|partes|detalhes|resumo)$/i, '').toLowerCase();
      // Inclui hash route normalizado para SPAs baseadas em hash (TSE, TRF2, TJPA, TJRJ)
      const hashRota = x.hash && /^#\//.test(x.hash) ? x.hash.split('?')[0].toLowerCase() : '';
      return x.origin + x.pathname.toLowerCase() + hashRota;
    } catch (e) { return ''; }
  }
  const rotaInicialSsr = chaveRotaSpa(location.href);
  ultimaRotaSpa = rotaInicialSsr;

  function agendarVarrerSpa(delayMs) {
    clearTimeout(varrerSpaTimer);
    const sidSpa = sessaoId;
    varrerSpaTimer = setTimeout(() => {
      varrerSpaTimer = null;
      if (sidSpa === sessaoId) varrer(false);
    }, delayMs);
  }

  function verificarProcesso() {
    if (!IS_TOP) return;
    const urlAtual = location.href;
    const mudouUrl = urlAtual !== ultimaUrl;
    const novaRotaSpa = mudouUrl ? chaveRotaSpa(urlAtual) : ultimaRotaSpa;
    const mudouRotaSpa = mudouUrl && novaRotaSpa !== ultimaRotaSpa;
    if (mudouUrl) {
      ultimaUrl = urlAtual;
      ultimaRotaSpa = novaRotaSpa;
    }
    if (mudouUrl || !adapterAtivo || adapterAtivo.id === 'generico') {
      adapterAtivo = A.detectarAdapter(location, document);
    }

    const idParamAtual = extrairParamIdProcesso(urlAtual);
    if (idParamAtual && idParamAtual !== processoIdParam) {
      const trocouId = !!processoIdParam;
      processoIdParam = idParamAtual;
      if (trocouId) {
        tituloAntesReset = document.title || '';
        resetar();
        processoIdParam = idParamAtual;
        varrer(false);
        agendarUI();
        return;
      }
    }

    if (tituloAntesReset && document.title !== tituloAntesReset) tituloAntesReset = '';
    const tituloUsavel = tituloAntesReset ? '' : (document.title || '');
    const p = P.acharProcesso(safeDecode(urlAtual) + ' ' + tituloUsavel);
    if (mudouUrl && ehPaginaDeLista()) {
      if (processoUrl || processo || hashes.size || textosLidos.size) {
        tituloAntesReset = document.title || '';
        resetar();
        agendarUI();
      }
      return;
    }
    if (p && p !== processoUrl) {
      const trocouProc = !!((processoUrl && processoUrl !== p) || (processo && processo !== p));
      const veioDeLista = !processoUrl && !processo && mudouUrl;
      if (trocouProc) {
        tituloAntesReset = document.title || '';
        resetar();
      }
      processoUrl = p;
      processo = p;
      if (trocouProc || veioDeLista) agendarVarrerSpa(350);
      agendarUI();
      return;
    }
    // Em SPAs como Jusbrasil/Juspro, a URL pode mudar para outro processo antes do título atualizar (ignora troca só de ?query/#hash/sub-aba)
    if (mudouRotaSpa && (/\/(?:processos?|lawsuits?|detalhe)\//i.test(urlAtual) || /\bjuspro\./i.test(location.hostname))) {
      const pUrl = P.acharProcesso(safeDecode(urlAtual));
      const mesmoProcessoNaUrl = !!(processo && ((pUrl && pUrl === processo) || (!pUrl && safeDecode(urlAtual).includes(processo))));
      if (!mesmoProcessoNaUrl) {
        tituloAntesReset = document.title || '';
        resetar();
        processoUrl = pUrl || '';
        if (pUrl) processo = pUrl;
        agendarVarrerSpa(550);
        agendarUI();
      }
    }
  }

  // ---------------------------------------------------------------- PDF.js
  let pdfjsP = null;
  function carregarPDFjs() {
    if (!pdfjsP) {
      const urlMin = safeGetURL('pdf.min.mjs');
      const urlWorker = safeGetURL('pdf.worker.min.mjs');
      if (!urlMin || !urlWorker) return Promise.resolve(null);
      pdfjsP = import(urlMin)
        .then((lib) => {
          lib.GlobalWorkerOptions.workerSrc = urlWorker;
          return lib;
        })
        .catch((e) => { pdfjsP = null; console.warn('[Izanagi] PDF.js indisponível:', e); return null; });
    }
    return pdfjsP;
  }

  function textoSemCarimboDigital(txt) {
    return String(txt || '')
      .replace(/Este\s+documento\s+(?:[eé]\s+c[oó]pia\s+do\s+original|foi\s+(?:liberado|assinado|protocolado|gerado))[\s\S]{0,480}?(?:c[oó]digo\s+(?:verificador|de\s+valida[cç][aã]o|CRC|(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,})\.?|sob\s+o\s+n[úu]mero\s+\S+\.?|identificador\s*:\s*[A-Z0-9.\- ]{4,48})/gi, ' ')
      .replace(/Para\s+conferir\s+o\s+original[\s\S]{0,360}?(?:c[oó]digo\s+(?:verificador|de\s+valida[cç][aã]o|CRC|(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,})\.?|verificador\s+\S+\.?)/gi, ' ')
      .replace(/informando\s+o\s+c[óo]digo\s+verificador[\s\S]{0,180}?c[óo]digo\s+CRC\s*[A-Z0-9-]+/gi, ' ')
      .replace(/Este\s+documento\s+(?:[eé]\s+c[oó]pia\s+do\s+original|foi\s+(?:liberado|assinado|protocolado|gerado))[^\n]{0,280}/gi, ' ')
      .replace(/Para\s+conferir\s+o\s+original[^\n]{0,280}/gi, ' ')
      .replace(/(?:Documento\s+)?assinado\s+(?:digitalmente|eletronicamente)\s+por\s*:\s*\r?\n[^\n]{2,120}(?:\r?\n[^\n]{2,120}){0,2}/gi, ' ')
      .replace(/(?:Documento\s+)?assinado\s+(?:digitalmente|eletronicamente)(?:\s*,?\s*conforme\s+MP[\s\S]{0,240}?(?:TJ[A-Z]{2}(?:\/[A-Z]{2,4})?|Projudi|SEEU|11\.?419\/2006)[^\n]{0,80}|(?:,\s*conforme|\s+por|\s+em)[^\n]{0,260})/gi, ' ')
      .replace(/conforme\s+MP\s+n[.º°]?\s*2\.?200-?2\/2001[\s\S]{0,180}?(?:TJ[A-Z]{2}(?:\/[A-Z]{2,4})?|Projudi|SEEU|11\.?419\/2006)[^\n]{0,80}/gi, ' ')
      .replace(/Lei\s+n[.º°]?\s*11\.?419\/2006(?:,\s*resolu[cç][aã]o\s+do\s+(?:Projudi|CNJ|TJ[A-Z]{2})[^\n]{0,120})?/gi, ' ')
      .replace(/Valida[cç][aã]o\s+deste(?:\s+documento)?\s+em[\s\S]{0,180}?Identificador\s*:\s*[A-Z0-9.\- ]{4,48}/gi, ' ')
      .replace(/Valida[cç][aã]o\s+deste(?:\s+documento)?\s+em[^\n]{0,240}/gi, ' ')
      .replace(/Identificador\s*:\s*[A-Z0-9.\- ]{4,48}/gi, ' ')
      .replace(/(?:PROJUDI|SEEU)\s*-\s*Processo\s*:[^\n]{0,280}/gi, ' ')
      .replace(/Ref\.\s*mov\.\s*[\d.]+[^\n]{0,180}/gi, ' ')
      .replace(/\b\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\s*:\s*JUNTADA\s+DE[^\n]{0,220}/gi, ' ')
      .replace(/\bArq(?:uivo)?\s*:\s*[^\n]{0,140}/gi, ' ')
      .replace(/A\s+(?:autenticidade|confer[êe]ncia\s+de\s+autenticidade)\s+d[eo]\s+documento[^\n]{0,280}/gi, ' ')
      .replace(/mediante\s+o\s+preenchimento\s+do\s+c[óo]digo\s+verificador[^\n]{0,200}/gi, ' ')
      .replace(/C[óo]digo\s+(?:de\s+)?(?:verifica[çc][aã]o|valida[çc][aã]o)\s*[:\-]?\s*[A-Z0-9.\- ]{4,40}/gi, ' ')
      .replace(/N[úu]mero\s+do\s+(?:documento|processo)\s*:\s*[^\n]{1,60}/gi, ' ')
      .replace(/\b(?:Num|ID)\.\s*\d+\s*-\s*P[aá]g\.\s*\d+/gi, ' ')
      .replace(/\bEvento\s+\d+,\s+[A-Z0-9_]+,\s+P[aá]gina\s+\d+/gi, ' ')
      .replace(/\b(?:fls?\.?|folhas?|p[aá]g(?:ina)?s?\.?)\s*\d+(?:\s*(?:a|de|\/|-)\s*\d+)?/gi, ' ')
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/\b\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function pdfParaTexto(buf, metaDoc, opcoes) {
    const silencioso = !!(opcoes && opcoes.silencioso);
    let doc;
    try {
      const lib = await carregarPDFjs();
      if (!lib) return '';
      // Só clona bytes antes de transferir ao worker do PDF.js quando a URL é efêmera (blob:/assinada GCS/S3) ou PDF pequeno (<= 4 MB)
      const uMetaPdf = (metaDoc && (metaDoc.pdfUrl || metaDoc.url)) || '';
      const ehBlobUrlPdf = /^blob:/i.test(uMetaPdf);
      const precisaCloneOcr = ehBlobUrlPdf
        || /storage\.googleapis\.com|amazonaws\.com|[?&](?:X-Goog-Signature|X-Amz-Signature)=/i.test(uMetaPdf)
        || (buf && buf.byteLength <= 4 * 1024 * 1024);
      const limCloneOcr = ehBlobUrlPdf ? MAX_BYTES : (12 * 1024 * 1024);
      const offPdf = acharOffsetPdf(buf, 16384);
      const baseOff = offPdf > 1024 ? offPdf : 0;
      let bytesOrig = (!silencioso && precisaCloneOcr && buf && buf.byteLength > baseOff && (buf.byteLength - baseOff) <= limCloneOcr)
        ? new Uint8Array(buf.slice(baseOff))
        : null;
      const bytesPdf = baseOff > 0 ? new Uint8Array(buf.slice(baseOff)) : new Uint8Array(buf.slice(0));
      try {
        doc = await lib.getDocument({ data: bytesPdf, isEvalSupported: false, verbosity: 0 }).promise;
      } catch (eOpenPdf) {
        if (offPdf > 0 && baseOff === 0 && buf.byteLength > offPdf) {
          doc = await lib.getDocument({ data: new Uint8Array(buf.slice(offPdf)), isEvalSupported: false, verbosity: 0 }).promise;
        } else {
          throw eOpenPdf;
        }
      }
      const partes = [];
      const totalPags = doc.numPages;
      let charsUteisTotal = 0;
      // Em PDFs muito longos (>100 págs.), lê as primeiras 60 e últimas 25 (capa, denúncia, qualificação e sentença)
      const paginasAlvo = [];
      if (totalPags <= 100) {
        for (let i = 1; i <= totalPags; i++) paginasAlvo.push(i);
      } else {
        for (let i = 1; i <= 60; i++) paginasAlvo.push(i);
        for (let i = totalPags - 24; i <= totalPags; i++) paginasAlvo.push(i);
      }
      const pagsInfo = [];
      const pagsEscaneadas = [];
      const pagsCandidatasCarimbo = [];
      let pagsVazias = 0;
      let pagsAnalisadas = 0;
      let curtoCircuito = false;
      const OPS = lib && lib.OPS;
      const imgOps = OPS ? new Set([OPS.paintImageXObject, OPS.paintJpegXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject, OPS.paintImageXObjectRepeat].filter((v) => v != null)) : null;
      for (let idx = 0; idx < paginasAlvo.length; idx++) {
        const i = paginasAlvo[idx];
        try {
          const pagina = await doc.getPage(i);
          const conteudo = await pagina.getTextContent();
          const txtPag = conteudo.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join('');
          partes.push(txtPag);
          if (opcoes && Array.isArray(opcoes.paginasTexto)) {
            opcoes.paginasTexto.push({ num: i, norm: P.normalizar(txtPag), dig: txtPag.replace(/\D/g, '') });
          }
          const nChars = txtPag.replace(/\s/g, '').length;
          const txtUtilPag = textoSemCarimboDigital(txtPag);
          const nCharsUteis = txtUtilPag.replace(/\s/g, '').length;
          charsUteisTotal += nCharsUteis;
          pagsAnalisadas++;
          const precisaChecarImg = nCharsUteis < 40 || (totalPags >= 2 && nCharsUteis < 500 && pagsAnalisadas <= 20);
          let temImagem = false;
          if (precisaChecarImg) {
            temImagem = true;
            if (imgOps && imgOps.size && typeof pagina.getOperatorList === 'function') {
              try {
                const opList = await pagina.getOperatorList();
                if (opList && opList.fnArray) temImagem = opList.fnArray.some((fn) => imgOps.has(fn));
              } catch (eOp) {}
            }
          }
          if (nCharsUteis < 40) {
            pagsVazias++;
            // Só marca para OCR cirúrgico se a página realmente tiver imagem embutida (evita falsos positivos em páginas em branco ou só com carimbo)
            if (temImagem) pagsEscaneadas.push(i);
          } else if (temImagem && totalPags >= 2 && nCharsUteis < 500 && pagsAnalisadas <= 20) {
            const sigSemDig = P.normalizar(txtUtilPag).replace(/\d+/g, '').replace(/\s+/g, ' ').trim();
            if (sigSemDig.length >= 20) pagsCandidatasCarimbo.push({ num: i, sig: sigSemDig, chars: nCharsUteis });
          }
          if (pagsInfo.length < 6) pagsInfo.push(nCharsUteis < nChars ? `p${i}:${nChars}(u:${nCharsUteis})` : `p${i}:${nChars}`);
          pagina.cleanup();
        } catch (ePag) {
          if (pagsInfo.length < 6) pagsInfo.push(`p${i}:ERR`);
        }
        // Curto-circuito: se as 5 primeiras páginas não tiverem texto útil (descontando carimbos digitais), é PDF escaneado
        if (idx === 4 && charsUteisTotal < 40 && totalPags > 5) { curtoCircuito = true; break; }
      }
      // Fallback universal: se 2+ páginas com imagem embutida tiverem EXATAMENTE o mesmo texto curto (<500c), trata-se de tarja/carimbo repetido de tribunal sobre scan
      if (pagsCandidatasCarimbo.length >= 2) {
        const contSig = new Map();
        for (const itC of pagsCandidatasCarimbo) contSig.set(itC.sig, (contSig.get(itC.sig) || 0) + 1);
        for (const itC of pagsCandidatasCarimbo) {
          if ((contSig.get(itC.sig) || 0) >= 2) {
            charsUteisTotal = Math.max(0, charsUteisTotal - itC.chars);
            pagsVazias++;
            if (!pagsEscaneadas.includes(itC.num)) pagsEscaneadas.push(itC.num);
          }
        }
        pagsEscaneadas.sort((a, b) => a - b);
      }
      if (opcoes && opcoes.detalhe) {
        opcoes.detalhe.pags = totalPags;
        opcoes.detalhe.amostraPags = pagsInfo.join(',');
      }
      const texto = partes.join('\n');
      const escaneadoTotal = charsUteisTotal < 40;
      const escaneadoParcial = !escaneadoTotal && totalPags >= 2 && pagsAnalisadas >= 2 && (
        (pagsEscaneadas.length >= 1 && (totalPags <= 35 || pagsEscaneadas.length >= 2)) ||
        (pagsVazias / pagsAnalisadas) >= 0.4
      );
      if ((escaneadoTotal || escaneadoParcial) && !(metaDoc && metaDoc.ocrLido)) {
        if (!silencioso) {
          if (metaDoc) {
            metaDoc.escaneado = true;
            metaDoc.totalPags = totalPags;
            atualizarBadgeNaPagina(metaDoc);
            const pagsAlvoOcr = curtoCircuito ? [] : pagsEscaneadas;
            const novoEsc = registrarPdfEscaneado(metaDoc, totalPags, escaneadoParcial, bytesOrig, pagsAlvoOcr);
            if (novoEsc) stats.escaneados = IS_TOP ? pdfsEscaneados.size : (stats.escaneados + 1);
          } else {
            stats.escaneados++;
          }
          agendarUI();
        }
        bytesOrig = null;
        if (escaneadoTotal) return '';
      }
      bytesOrig = null;
      return texto;
    } catch (e) {
      if (opcoes && opcoes.detalhe) opcoes.detalhe.erro = (e && e.message) || String(e);
      console.warn('[Izanagi] pdfParaTexto erro:', e);
      return '';
    } finally {
      try { doc && doc.destroy(); } catch (e) {}
    }
  }

  // ---------------------------------------------------------------- download de anexos
  // ISO 32000-1 §7.5.2 / PDFium / PDF.js permitem bytes/BOM/espaços/cabeçalho antes de "%PDF-";
  // varre até 2 KB por padrão e até 16 KB quando Content-Type já declara application/pdf (ex.: PDFs MPSC/eproc/TJSC).
  function acharOffsetPdf(buf, maxScan) {
    if (!buf || buf.byteLength < 5) return -1;
    const lim = Math.min(buf.byteLength - 5, maxScan || 2048);
    const b = new Uint8Array(buf, 0, lim + 5);
    for (let i = 0; i <= lim; i++) {
      if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46 && b[i + 4] === 0x2d) {
        return i;
      }
    }
    return -1;
  }
  const ehPDF = (buf, ct) => acharOffsetPdf(buf, /application\/pdf/i.test(ct || '') ? 16384 : 2048) >= 0;

  const ehRTF = (buf) => {
    if (!buf || buf.byteLength < 6) return false;
    const len = Math.min(buf.byteLength, 32);
    const b = new Uint8Array(buf, 0, len);
    let i = 0;
    if (len >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) i = 3;
    while (i < len && (b[i] === 0x20 || b[i] === 0x09 || b[i] === 0x0d || b[i] === 0x0a)) i++;
    return i + 4 < len
      && b[i] === 0x7b
      && b[i + 1] === 0x5c
      && b[i + 2] === 0x72
      && b[i + 3] === 0x74
      && b[i + 4] === 0x66;
  };

  function rtfParaTexto(buf) {
    if (!buf || !buf.byteLength) return '';
    const dec1252 = new TextDecoder('windows-1252');
    const s = dec1252.decode(buf);
    const SKIP_DEST = new Set([
      'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'object', 'objdata',
      'header', 'footer', 'headerl', 'headerr', 'headerf', 'footerl', 'footerr', 'footerf',
      'listtable', 'listoverridetable', 'revtbl', 'rsidtbl', 'mmathPr', 'themedata',
      'colorschememapping', 'latentstyles', 'datastore', 'xmlnstbl', 'generator',
      'fldinst', 'bkmkstart', 'bkmkend', 'xe', 'tc', 'rxe', 'atnid', 'annotation', 'author', 'company'
    ]);
    const stack = [];
    let uc = 1;
    let skip = false;
    let hexBytes = [];
    const out = [];
    const flushHex = () => {
      if (!hexBytes.length) return;
      out.push(dec1252.decode(new Uint8Array(hexBytes)));
      hexBytes = [];
    };

    const n = s.length;
    for (let i = 0; i < n; i++) {
      const ch = s[i];
      if (ch === '{') {
        flushHex();
        stack.push({ uc, skip });
      } else if (ch === '}') {
        flushHex();
        if (stack.length) {
          const prev = stack.pop();
          uc = prev.uc;
          skip = prev.skip;
        }
      } else if (ch === '\\') {
        i++;
        if (i >= n) break;
        const c = s[i];
        if (c === '\\' || c === '{' || c === '}') {
          if (!skip) { flushHex(); out.push(c); }
        } else if (c === '~') {
          if (!skip) { flushHex(); out.push(' '); }
        } else if (c === '_') {
          if (!skip) { flushHex(); out.push('-'); }
        } else if (c === '-') {
          // hífen opcional: ignora
        } else if (c === '*') {
          flushHex();
          if (stack.length) skip = true;
        } else if (c === "'") {
          const hex = s.slice(i + 1, i + 3);
          if (/^[0-9a-fA-F]{2}$/.test(hex)) {
            if (!skip) hexBytes.push(parseInt(hex, 16));
            i += 2;
          }
        } else if (c === '\r' || c === '\n') {
          if (!skip) { flushHex(); out.push('\n'); }
        } else if (/[a-zA-Z]/.test(c)) {
          flushHex();
          let j = i;
          while (j < n && /[a-zA-Z]/.test(s[j])) j++;
          const word = s.slice(i, j);
          let param = null;
          let k = j;
          if (k < n && (s[k] === '-' || (s[k] >= '0' && s[k] <= '9'))) {
            const pStart = k;
            if (s[k] === '-') k++;
            while (k < n && s[k] >= '0' && s[k] <= '9') k++;
            param = parseInt(s.slice(pStart, k), 10);
          }
          if (k < n && s[k] === ' ') k++;
          i = k - 1;

          if (word === 'uc' && param !== null && !Number.isNaN(param)) {
            uc = Math.max(0, param);
          } else if (SKIP_DEST.has(word)) {
            skip = true;
          } else if (!skip) {
            if (word === 'par' || word === 'line' || word === 'row') out.push('\n');
            else if (word === 'tab' || word === 'cell') out.push(' ');
            else if (word === 'emdash') out.push('—');
            else if (word === 'endash') out.push('–');
            else if (word === 'lquote') out.push('‘');
            else if (word === 'rquote') out.push('’');
            else if (word === 'ldblquote') out.push('“');
            else if (word === 'rdblquote') out.push('”');
            else if (word === 'bullet') out.push('•');
            else if (word === 'u' && param !== null && !Number.isNaN(param)) {
              const cp = param < 0 ? param + 65536 : param;
              try { out.push(String.fromCharCode(cp)); } catch (e) {}
              let pulados = 0;
              while (pulados < uc && i + 1 < n) {
                if (s[i + 1] === '\\' && s[i + 2] === "'" && /^[0-9a-fA-F]{2}$/.test(s.slice(i + 3, i + 5))) {
                  i += 4;
                  pulados++;
                } else if (s[i + 1] !== '{' && s[i + 1] !== '}' && s[i + 1] !== '\\') {
                  i++;
                  pulados++;
                } else {
                  break;
                }
              }
            }
          }
        }
      } else if (ch !== '\r' && ch !== '\n') {
        if (!skip) {
          flushHex();
          out.push(ch);
        }
      }
    }
    flushHex();
    return out.join('').replace(/[ \t\u00a0]+/g, ' ').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function decodificar(buf, ct) {
    if (buf && buf.byteLength >= 2) {
      const bom = new Uint8Array(buf, 0, 2);
      if (bom[0] === 0xff && bom[1] === 0xfe) {
        try { return new TextDecoder('utf-16le').decode(buf); } catch (e) {}
      }
      if (bom[0] === 0xfe && bom[1] === 0xff) {
        try { return new TextDecoder('utf-16be').decode(buf); } catch (e) {}
      }
    }
    const m = /charset=["']?([\w-]+)/i.exec(ct || '');
    if (m) { try { return new TextDecoder(m[1]).decode(buf); } catch (e) {} }
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); }
  }

  function htmlParaTexto(doc) {
    doc.querySelectorAll('script,style,noscript,template').forEach((n) => n.remove());
    doc.querySelectorAll('br').forEach((n) => n.replaceWith('\n'));
    doc.querySelectorAll('p,div,li,tr,h1,h2,h3,h4,h5,h6,table,section,article,dt,dd,label').forEach((n) => n.append('\n'));
    doc.querySelectorAll('td,th').forEach((n) => n.append(' '));
    const base = doc.body || doc.documentElement;
    return (base.textContent || '').replace(/[ \t\u00a0]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  }

  let ativos = 0;
  const espera = [];
  function limitar(fn) {
    return new Promise((resolve, reject) => {
      const rodar = () => {
        ativos++;
        fn().then(resolve, reject).finally(() => {
          ativos--;
          const prox = espera.shift();
          if (prox && typeof prox.rodar === 'function') prox.rodar();
        });
      };
      if (ativos < PARALELO) rodar();
      else espera.push({ rodar, cancelar: () => resolve(null) });
    });
  }

  let ativosCloud = 0;
  const esperaCloud = [];
  function limitarCloud(fn) {
    return new Promise((resolve, reject) => {
      const rodar = () => {
        ativosCloud++;
        fn().then(resolve, reject).finally(() => {
          ativosCloud--;
          const prox = esperaCloud.shift();
          if (prox && typeof prox.rodar === 'function') prox.rodar();
        });
      };
      if (ativosCloud < PARALELO_CLOUD) rodar();
      else esperaCloud.push({ rodar, cancelar: () => resolve(null) });
    });
  }

  function ehUrlCloudExpirada(u) {
    try {
      const parsed = new URL(u, location.href);
      const dtStr = parsed.searchParams.get('X-Goog-Date') || parsed.searchParams.get('X-Amz-Date') || '';
      const expStr = parsed.searchParams.get('X-Goog-Expires') || parsed.searchParams.get('X-Amz-Expires') || '';
      if (!dtStr || !expStr) return false;
      const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/i.exec(dtStr);
      const expSec = Number(expStr);
      if (!m || !Number.isFinite(expSec) || expSec <= 0) return false;
      const emitTs = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
      return Date.now() >= (emitTs + expSec * 1000 - 5000);
    } catch (e) {
      return false;
    }
  }

  function arrayBufferParaB64(buf) {
    const bytes = new Uint8Array(buf);
    const partes = [];
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      partes.push(String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK)));
    }
    return btoa(partes.join(''));
  }

  function registrarPdfEscaneado(metaDoc, totalPags, parcial, bytesOrig, pagsEscaneadas) {
    if (!metaDoc) return false;
    const u = metaDoc.pdfUrl || metaDoc.url || '';
    const ehBlobComBytes = /^blob:/i.test(u) && !!(bytesOrig && bytesOrig.byteLength > 0);
    if (!u || (!ehUrlSegura(u) && !ehBlobComBytes)) return false;
    const tituloItem = metaDoc.tituloRotulo || montarRotuloFonte(metaDoc, 'pdf') || 'Anexo PDF';
    const listaPagsEsc = Array.isArray(pagsEscaneadas) ? pagsEscaneadas.filter((n) => Number.isInteger(n) && n >= 1).slice(0, 40) : [];
    if (!IS_TOP) {
      if (ehBlobComBytes) return false; // blob: é isolado por origem/frame e não pode ser transferido só por URL
      try {
        const tgt = destinoTopSeguro();
        window.top.postMessage({
          __izanagi: true,
          tipo: 'OCR_ESCANEADO',
          info: {
            url: u,
            pdfUrl: u,
            cdDoc: metaDoc.cdDoc || null,
            tituloRotulo: tituloItem,
            pags: totalPags || 0,
            parcial: !!parcial,
            pagsEscaneadas: listaPagsEsc
          }
        }, tgt);
      } catch (e) {}
      return true;
    }
    const key = metaDoc.cdDoc ? 'doc:' + metaDoc.cdDoc : u;
    const podeGuardarBytes = !!(bytesOrig && bytesOrig.byteLength > 0 && (ocrMemBytes + bytesOrig.byteLength <= OCR_MEM_MAX));
    if (pdfsEscaneados.has(key)) {
      const ant = pdfsEscaneados.get(key);
      ant.url = u;
      ant.pdfUrl = u;
      if (totalPags) ant.pags = totalPags;
      if (listaPagsEsc.length && (!ant.pagsEscaneadas || !ant.pagsEscaneadas.length)) ant.pagsEscaneadas = listaPagsEsc;
      if (!ant.bytes && podeGuardarBytes) {
        ant.bytes = bytesOrig;
        ocrMemBytes += bytesOrig.byteLength;
      }
      return false;
    }
    const guardados = podeGuardarBytes ? bytesOrig : null;
    if (guardados) ocrMemBytes += guardados.byteLength;
    pdfsEscaneados.set(key, {
      key,
      url: u,
      pdfUrl: u,
      cdDoc: metaDoc.cdDoc || null,
      titulo: tituloItem,
      pags: totalPags || 0,
      parcial: !!parcial,
      pagsEscaneadas: listaPagsEsc,
      metaDoc,
      status: 'pendente',
      chars: 0,
      erro: '',
      bytes: guardados
    });
    ocrVer++;
    return true;
  }

  async function executarOcrItem(item, emLote) {
    if (!item || item.status === 'rodando') return false;
    const sid = sessaoId;
    const reqId = 'ocr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    item.status = 'rodando';
    ocrReqsAtivos.set(reqId, item.titulo);
    ocrVer++;
    agendarUI();
    atualizarBtnParar();
    const pagsAlvo = (item.pagsEscaneadas && item.pagsEscaneadas.length) ? item.pagsEscaneadas : null;
    registrarLogOcr(`START "${item.titulo}" (${item.bytes ? Math.round(item.bytes.byteLength / 1024) + 'KB mem' : 'via URL'}${pagsAlvo ? ', págs [' + pagsAlvo.slice(0, 8).join(',') + (pagsAlvo.length > 8 ? '…' : '') + ']' : ''})`);
    if (!emLote) setStatus(`🔍 Iniciando OCR em "${item.titulo}"…`);

    try {
      const ehAssinadaExterna = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)/i.test(item.url)
        || /[?&](?:X-Goog-Signature|X-Amz-Signature)=/i.test(item.url);
      let res;
      if (item.bytes && item.bytes.byteLength > 0) {
        // Usa os bytes já baixados em memória (evita falha se a URL assinada do Jusbrasil/GCS expirou!)
        res = await chrome.runtime.sendMessage({
          acao: 'OCR_PDF',
          reqId,
          b64: arrayBufferParaB64(item.bytes.buffer),
          maxPags: 15,
          paginas: pagsAlvo
        });
      } else {
        res = await chrome.runtime.sendMessage({
          acao: 'OCR_PDF',
          reqId,
          url: item.url,
          credentials: ehAssinadaExterna ? 'omit' : 'include',
          maxPags: 15,
          paginas: pagsAlvo
        });
        // Fallback caso o SW não consiga baixar com os cookies da aba
        if ((!res || !res.ok) && !res?.cancelado && sid === sessaoId) {
          const rLocal = await baixar(item.url);
          if (rLocal && rLocal.buf && ehPDF(rLocal.buf) && sid === sessaoId) {
            res = await chrome.runtime.sendMessage({
              acao: 'OCR_PDF',
              reqId,
              b64: arrayBufferParaB64(rLocal.buf),
              maxPags: 15,
              paginas: pagsAlvo
            });
          }
        }
      }
      if (sid !== sessaoId) return false;
      if (res && res.cancelado) {
        item.status = 'pendente';
        item.erro = '';
        ocrVer++;
        agendarUI();
        return false;
      }
      if (res && res.ok && res.texto && res.texto.trim().length >= 10) {
        item.status = 'ok';
        item.erro = '';
        item.chars = res.texto.length;
        if (item.bytes) { ocrMemBytes = Math.max(0, ocrMemBytes - item.bytes.byteLength); item.bytes = null; }
        let textoCombinado = res.texto;
        if (item.parcial) {
          try {
            const prevP = (item.url && cache.get(chaveCacheUrl(item.url)))
              || (item.pdfUrl && cache.get(chaveCacheUrl(item.pdfUrl)));
            const txtAnt = prevP ? await prevP : '';
            if (txtAnt && txtAnt.trim().length >= 10 && !txtAnt.includes(res.texto.slice(0, 60))) {
              textoCombinado = txtAnt + '\n' + res.texto;
            }
          } catch (ePrev) {}
        }
        const pTextoOcr = Promise.resolve(textoCombinado);
        if (item.url) cache.set(chaveCacheUrl(item.url), pTextoOcr);
        if (item.pdfUrl) cache.set(chaveCacheUrl(item.pdfUrl), pTextoOcr);
        if (item.metaDoc) {
          item.metaDoc.ocrLido = true;
          item.metaDoc.escaneado = false;
          item.metaDoc.lido = true;
          if (item.metaDoc.url) cache.set(chaveCacheUrl(item.metaDoc.url), pTextoOcr);
          atualizarBadgeNaPagina(item.metaDoc);
        }
        if (ehAbaPdfDireto() && Array.isArray(res.paginasTexto) && res.paginasTexto.length) {
          for (const pgOcr of res.paginasTexto) {
            if (!pgOcr || !pgOcr.num || !pgOcr.texto) continue;
            const existente = paginasPdfAba.find((x) => x.num === pgOcr.num);
            const normO = P.normalizar(pgOcr.texto);
            const digO = String(pgOcr.texto).replace(/\D/g, '');
            if (existente) {
              existente.norm = (existente.norm ? existente.norm + ' ' : '') + normO;
              existente.dig = (existente.dig || '') + digO;
            } else {
              paginasPdfAba.push({ num: pgOcr.num, norm: normO, dig: digO });
            }
          }
          paginasPdfAba.sort((a, b) => a.num - b.num);
        }
        ingerir(res.texto, 'pdf', {
          url: item.url,
          pdfUrl: item.pdfUrl,
          cdDoc: item.cdDoc,
          rotulo: item.titulo + ' (OCR)'
        });
        if (!emLote) setStatus(`✅ OCR concluído em "${item.titulo}" (${res.pagsOcr || 0} pág. OCR, ${res.texto.length} chars).`);
        registrarLogOcr(`OK "${item.titulo}" (${res.pagsOcr || 0}p, ${res.texto.length} chars)`);
        ocrVer++;
        agendarUI();
        return true;
      }
      item.status = 'erro';
      item.erro = (res && res.error) ? String(res.error) : (res && res.ok ? `texto curto (${(res.texto || '').length}c)` : 'sem resposta');
      registrarLogOcr(`ERR "${item.titulo}": ${item.erro}`);
      if (!emLote) setStatus(`⚠️ OCR não encontrou texto em "${item.titulo}" (${item.erro}).`);
      ocrVer++;
      agendarUI();
      return false;
    } catch (e) {
      if (sid !== sessaoId) return false;
      item.status = 'erro';
      item.erro = (e && e.message) || 'erro';
      registrarLogOcr(`EXC "${item.titulo}": ${item.erro}`);
      if (!emLote) setStatus(`⚠️ Falha no OCR: ${item.erro}`);
      ocrVer++;
      agendarUI();
      return false;
    } finally {
      ocrReqsAtivos.delete(reqId);
      atualizarBtnParar();
    }
  }

  async function executarOcrTodos() {
    if (ocrLoteAtivo) return;
    const pendentesOcr = Array.from(pdfsEscaneados.values()).filter((it) => it.status !== 'ok' && it.status !== 'rodando');
    if (!pendentesOcr.length) return;
    const sid = sessaoId;
    ocrLoteAtivo = true;
    ocrLoteFeitos = 0;
    ocrLoteTotal = pendentesOcr.length;
    ocrVer++;
    agendarUI();
    atualizarBtnParar();
    setStatus(`🔍 Lendo OCR (0/${ocrLoteTotal})…`);
    let okCount = 0;
    let errCount = 0;
    try {
      // Processa 1 PDF por vez (o motor offscreen já paraleliza as páginas nos workers Tesseract sem sobrecarregar o canvas)
      for (const it of pendentesOcr) {
        if (sid !== sessaoId) break;
        const ok = await executarOcrItem(it, true);
        if (sid === sessaoId) {
          if (ok) okCount++; else errCount++;
          ocrLoteFeitos++;
          ocrVer++;
          setStatus(`🔍 OCR: ${ocrLoteFeitos}/${ocrLoteTotal} documento(s) processado(s)…`);
          agendarUI();
        }
      }
    } finally {
      if (sid === sessaoId) {
        ocrLoteAtivo = false;
        if (errCount === 0) setStatus(`✅ OCR concluído (${okCount}/${ocrLoteTotal} documento(s)).`);
        else if (okCount === 0) setStatus(`⚠️ OCR falhou em ${errCount}/${ocrLoteTotal} documento(s).`);
        else setStatus(`⚠️ OCR concluído: ${okCount} ok, ${errCount} falha(s) de ${ocrLoteTotal}.`);
        ocrVer++;
        agendarUI();
        atualizarBtnParar();
      }
    }
  }

  function b64ParaArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  async function baixarViaBackground(url, omitCreds, diagErro) {
    if (sessaoAbort.signal.aborted) return null;
    const sig = sessaoAbort.signal;
    let timer = null;
    let onAbort = null;
    try {
      const r = await Promise.race([
        chrome.runtime.sendMessage({ acao: 'BG_FETCH', url, credentials: omitCreds ? 'omit' : 'include' }),
        new Promise((resolve) => {
          onAbort = () => resolve(null);
          sig.addEventListener('abort', onAbort, { once: true });
          timer = setTimeout(() => resolve(null), 32000);
        })
      ]);
      if (sig.aborted) return null;
      if (r && r.ok && r.b64) {
        return { buf: b64ParaArrayBuffer(r.b64), ct: r.ct || '', url: r.url || url, redirected: !!r.redirected };
      }
      if (diagErro && r) {
        diagErro.status = r.status || 0;
        diagErro.motivo = r.status === 413 ? '>25MB' : (r.status ? `HTTP ${r.status}` : (r.error || 'bg_fetch'));
      } else if (diagErro && !diagErro.motivo) {
        diagErro.motivo = 'timeout/bg';
      }
      if (r && r.status === 413 && stats.urlsFalhas && stats.urlsFalhas.length < 10) {
        stats.urlsFalhas.push(`[>25MB] ${redigir(url)}`);
      }
    } catch (e) {
      if (diagErro && !diagErro.motivo) diagErro.motivo = 'bg_erro';
    } finally {
      if (timer) clearTimeout(timer);
      if (onAbort) try { sig.removeEventListener('abort', onAbort); } catch (e) {}
    }
    return null;
  }

  const ESTATICO = /\.(?:css|js|gif|png|jpe?g|svg|ico|woff2?|ttf|map)(?:[?#]|$)|\/webjars\/|\/imagens?(?:\/|$)|\/WebHelp|processando\.html|\/static\/pages\/|snowpiercer\.html/i;
  const IGNORAR_URL_INSTITUCIONAL = /\/\.within\.website\/|\/anubis\/|\/honeypot\/|\/esaj\/cadastro\.do|\/caixapostal(?:\/|\?|$)|\/acessibilidade(?:\.seam|[/?#]|$)|\/pjeinformacoes\/|\/AtendimentoPJe|\/videos-tutoriais\/|pje\.jus\.br\/wiki\/|\/pje\/wiki\/|\/projudi\/interno\.jsp|[?&]actionType=iniciar\b|\/comunicacao-social\/|\/trf3r\/index\.php|\/connect\/authorize|[?&]acao=(?:principal|pagina_visualizar)\b|\/juridico\/sf\/(?:index(?:_oab|_nome|_numero)?|emitir_certidao)\.jsp|\/sitemap(?:[/?#]|$)|\/midias-sociais\/|\/poder-judiciario\/|\/webmail|\/intranet(?:\/|$)|\/noticias\/|\/carta-servicos|\/atendimento-ao-publico|\/c\/portal\/login|\/gesen\/|\/portalpec|\/legislacao\/|\/diarios\/documentos\/|\/(?:normas|atos)\/[^/]*(?:portaria|provimento)|\/(?:resolucao(?:[/?#]|[-_]?(?:\d|cnj))|rescnj|cnj_?65|manual(?:[/?#]|[-_](?:pje|esaj|eproc|projudi|usuario|sistema|consulta|instalacao))|tutorial(?:[/?#]|[-_])|cartilha(?:[/?#]|[-_])|regimento(?:[/?#]|[-_]interno)|ajuda(?:[/?#.]|$)|webhelp|wikipje)|(?:termo[s]?[-_]de[-_]uso|termo_uso|politica[-_]de[-_]privacidade|politica_privacidade)|wp-content\/|wp-json\/|wp-includes\/|\/institucional\/|\/gestao-de-documentos|\/departamento-de-arquivos|\/modelos-de-documentos|\/verificacao-de-autenticidade|\/tabela-?de-?temporalidade|TabelaTemporalidade|\/comunicacao\/|\/servicos-administrativos\/|\/transparencia\/|\/ouvidoria\/|\/corregedoria\/|\/concursos?\/|\/licitacoes?\/|\/sistema-iframe\/|\/disponibilidade|\/(?:SessaoVirtualPublica|PendenciaPublica|ConsultaPublicacao|ConsultaJurisprudencia|ListaJuizados|RelatorioInterrupcoes|ConsultaPublicaGuia|CertidaoNegativaPositivaPublica|CertidaoSegundoGrau(?:NegativaPositivaPublica(?:PJ)?)?|CertidaoGuia|CertidaoPublica|ProcessoParte)(?:[?#]|$)|\/projudi\/Audiencia(?:[?#]|$)|[?&]TipoConsultaProcesso=|paginaInicialNavegacaoArquivos\.html|MovimentacaoTipoMovimentacaoTipoClasse|servicosonline|safesign|\/certisign|java\.com|acbr\.org|pjeoffice|\/shodo(?:[/?#]|$)|\/assinador(?:[/?#]|$)|guiadeinstalacao/i;

  async function baixar(url, diagErro) {
    if (sessaoAbort.signal.aborted) return null;
    const ehFalsoEndpointCloud = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)\/(?:pje\/|[^?#]*\.(?:seam|do|jsp|jsf)(?:[?#]|$))/i.test(url || '');
    if (!ehUrlPermitidaRede(url) || IGNORAR_URL_INSTITUCIONAL.test(url) || ehFalsoEndpointCloud || (/BuscaProcesso\?/i.test(url) && ((/[?&]PassoBusca=/i.test(url) && !/[?&]Id_MovimentacaoArquivo=/i.test(url)) || /[?&](?:acessibilidade|recibo|CodigoVerificacao)=/i.test(url)))) {
      if (diagErro) diagErro.motivo = 'bloqueada';
      return null;
    }
    const ehAssinadaExterna = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)/i.test(url)
      || /[?&](?:X-Goog-Signature|X-Amz-Signature)=/i.test(url);
    const ehHttpEmHttps = location.protocol === 'https:' && /^http:\/\//i.test(url);
    // Nunca chama window.fetch('http://...') dentro de uma página https:// (evita erro de Mixed Content no console do Chrome)
    if (ehHttpEmHttps) {
      return await baixarViaBackground(url, ehAssinadaExterna, diagErro);
    }
    if (ehAssinadaExterna) {
      const bg = await baixarViaBackground(url, true, diagErro);
      if (bg) return bg;
      // Em buckets GCS/S3, status HTTP definitivos (400/401/403/404/410/413) não melhoram com fetch na página — evita poluir console com erro CORS!
      if (diagErro && (diagErro.status === 400 || diagErro.status === 401 || diagErro.status === 403 || diagErro.status === 404 || diagErro.status === 410 || diagErro.status === 413)) {
        return null;
      }
    }
    const ctrl = new AbortController();
    const onSessAbort = () => ctrl.abort();
    sessaoAbort.signal.addEventListener('abort', onSessAbort, { once: true });
    const t = setTimeout(() => ctrl.abort(), 30000);
    try {
      const resp = await fetch(url, { credentials: ehAssinadaExterna ? 'omit' : 'include', signal: ctrl.signal });
      if (!resp.ok) {
        if (diagErro) {
          diagErro.status = resp.status;
          diagErro.motivo = `HTTP ${resp.status}`;
          diagErro.ct = resp.headers.get('content-type') || '';
          if (resp.redirected && resp.url) diagErro.redirecionado = resp.url;
          if (diagErro.lerCorpoErro) {
            try {
              const rawErr = (await resp.text()).slice(0, 4096);
              const limpoErr = rawErr
                .replace(/<(?:script|style|noscript)[\s\S]*?<\/(?:script|style|noscript)>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '***.***.***-**')
                .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, '**.***.***/****-**')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 140);
              if (limpoErr) diagErro.trecho = limpoErr;
            } catch (eTxt) {}
          }
        }
        return null;
      }
      if (Number(resp.headers.get('content-length') || 0) > MAX_BYTES) {
        if (diagErro) diagErro.motivo = '>25MB';
        return null;
      }
      const buf = await resp.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) {
        if (diagErro) diagErro.motivo = '>25MB';
        return null;
      }
      return { buf, ct: resp.headers.get('content-type') || '', url: resp.url || url, redirected: !!resp.redirected };
    } catch (e) {
      if (sessaoAbort.signal.aborted) return null;
      if (diagErro && !diagErro.motivo) diagErro.motivo = (e && e.name === 'AbortError') ? 'timeout' : 'network';
      if (ehAssinadaExterna) return null;
      return await baixarViaBackground(url, false, diagErro);
    } finally {
      clearTimeout(t);
      sessaoAbort.signal.removeEventListener('abort', onSessAbort);
    }
  }

  function descobrirDestinos(doc, html) {
    const urls = new Set();
    const meta = doc.querySelector('meta[http-equiv="refresh" i]');
    const mr = meta && /url\s*=\s*['"]?([^'";]+)/i.exec(meta.getAttribute('content') || '');
    if (mr) urls.add(mr[1].trim());
    const reLoc = /(?:location(?:\.href)?\s*=|location\.(?:replace|assign)\s*\(|window\.open\s*\()\s*['"]([^'"]+)['"]/gi;
    const reCam = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*)(?:obterDocumento|obterArquivo|getPDF|visualizarDocumento|acessar_documento_implementacao|download|\.pdf)[^'"\s]*)['"]/gi;
    let m;
    while ((m = reLoc.exec(html))) urls.add(m[1]);
    while ((m = reCam.exec(html))) urls.add(m[1]);
    return Array.from(urls).filter((u) => u && !/^(javascript:|#|data:|mailto:)/i.test(u) && !ESTATICO.test(u) && !IGNORAR_URL_INSTITUCIONAL.test(u) && !/\/pastadigital\/?$/i.test(u));
  }

  function redigir(u) {
    try {
      const x = new URL(u, location.href);
      const ps = [];
      x.searchParams.forEach((v, k) => ps.push(k + '=' + (/^(cdDocumento|idDocumento|acao|cdFormatoDoc|sigiloExterno|documentoTornadoSemEfeito|flProtocolado|tpOrigem|flOrigem|origemDocumento)$/i.test(k) ? v : '…')));
      return x.origin + x.pathname + (ps.length ? '?' + ps.join('&') : '');
    } catch (e) { return String(u).replace(/([?&][^=&]+)=[^&]*/g, '$1=…'); }
  }

  const SELETOR_ANINHADO = 'iframe[src], frame[src], embed[src], object[data], a[href*=".pdf"], a[href*="getRTF.do"], a[href*="obterDocumento"], a[href*="obterArquivo"], a[href*="visualizarDocumento"], a[href*="exibirDocumento"], a[href*="documentoSemLogin"]';

  async function carregar(url, prof, metaPai, sid) {
    const errDl = {};
    const ehCloud = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)/i.test(url || '');
    const pool = ehCloud ? limitarCloud : limitar;
    let r = await pool(() => baixar(url, errDl));
    if (sid !== sessaoId) return null;
    // Fallback e-SAJ Pasta Digital: se getPDF.do falhar (ex.: HTTP 500 ao converter RTF/DOC antigo de 2009-2012), tenta getRTF.do com os mesmos parâmetros
    if (!r && /\/pastadigital\/getPDF\.do\?/i.test(url)) {
      const urlRtf = url.replace(/\/pastadigital\/getPDF\.do\?/i, '/pastadigital/getRTF.do?');
      const rRtf = await limitar(() => baixar(urlRtf));
      if (sid !== sessaoId) return null;
      if (rRtf && (ehRTF(rRtf.buf) || ehPDF(rRtf.buf))) r = rRtf;
    }
    if (!r) {
      stats.falhas = (stats.falhas || 0) + 1;
      if (stats.urlsFalhas && stats.urlsFalhas.length < 10) {
        stats.urlsFalhas.push((errDl.motivo ? `[${errDl.motivo}] ` : '') + redigir(url));
      }
      return null;
    }
    const d = obterMetaDoc(url, metaPai && metaPai.cdDoc) || metaPai || { url, cdDoc: extrairCdDoc(url) };
    if (ehPDF(r.buf, r.ct)) {
      d.pdfUrl = r.url || url;
      const t = await pdfParaTexto(r.buf, d);
      if (sid !== sessaoId) return null;
      entregar(t, 'pdf', {
        url: d.url || url,
        pdfUrl: d.pdfUrl,
        cdDoc: d.cdDoc || extrairCdDoc(url),
        rotulo: montarRotuloFonte(d, 'pdf')
      });
      return t;
    }
    // Se o servidor declarou application/pdf mas "%PDF-" estava fora da janela inicial (ex.: envelope assinado), ainda tenta abrir no PDF.js antes de descartar como binário
    if (/application\/pdf/i.test(r.ct || '') && r.buf && r.buf.byteLength >= 32) {
      d.pdfUrl = r.url || url;
      const tFallbackPdf = await pdfParaTexto(r.buf, d);
      if (sid !== sessaoId) return null;
      if ((tFallbackPdf && tFallbackPdf.trim().length > 0) || d.escaneado) {
        entregar(tFallbackPdf, 'pdf', {
          url: d.url || url,
          pdfUrl: d.pdfUrl,
          cdDoc: d.cdDoc || extrairCdDoc(url),
          rotulo: montarRotuloFonte(d, 'pdf')
        });
        return tFallbackPdf;
      }
    }
    if (ehRTF(r.buf)) {
      d.pdfUrl = r.url || url;
      const t = rtfParaTexto(r.buf);
      if (sid !== sessaoId) return null;
      entregar(t, 'anexo', {
        url: d.url || url,
        pdfUrl: d.pdfUrl,
        cdDoc: d.cdDoc || extrairCdDoc(url),
        rotulo: montarRotuloFonte(d, 'pdf')
      });
      return t;
    }
    // Rejeita arquivos binários não suportados (DOCX/ZIP, DOC/XLS OLE2, PNG/JPG/GIF, GZIP, RAR, 7z, PKCS7/DER ou bytes binários) preservando HTML UTF-16 validado por BOM
    const ehBinarioNaoTexto = (buf, ct) => {
      if (!buf || buf.byteLength < 4) return false;
      const b = new Uint8Array(buf, 0, Math.min(buf.byteLength, 512));
      if ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff)) return false; // UTF-16LE / UTF-16BE BOM válido
      if ((b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05 || b[2] === 0x07)) // ZIP/DOCX/XLSX/ODT
        || (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) // OLE2 (.doc/.xls/.ppt)
        || (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) // PNG
        || (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) // JPEG
        || (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) // GIF
        || (b[0] === 0x1f && b[1] === 0x8b) // GZIP
        || (b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21) // RAR
        || (b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf) // 7z
        || (b[0] === 0x30 && b[1] === 0x82)) { // DER ASN.1 (.p7s / PKCS#7)
        return true;
      }
      if (/^(?:image|audio|video|font)\/|zip|gzip|x-rar|x-7z|pkcs7|msword|officedocument|opendocument|excel|powerpoint/i.test(ct || '')) return true;
      let ctrl = 0;
      let c1 = 0;
      for (let i = 0; i < b.length; i++) {
        const v = b[i];
        if (v === 0x00) return true;
        if ((v < 0x09) || (v >= 0x0e && v < 0x20) || v === 0x7f) ctrl++;
        else if (v >= 0x80 && v <= 0x9f) c1++;
      }
      return b.length >= 32 && ((ctrl / b.length) > 0.1 || ((ctrl + c1) / b.length) > 0.25);
    };
    if (ehBinarioNaoTexto(r.buf, r.ct)) return '';
    const base = r.url || url;
    const html = decodificar(r.buf, r.ct);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const aninhados = new Set();

    const resAdapter = await A.resolverHtmlPorAdapter({
      adapter: adapterAtivo,
      doc,
      html,
      urlOriginal: d.url || url,
      urlFinal: base,
      baixar,
      decodificar,
      registrarMetaDoc,
      obterMetaDoc
    });
    if (sid !== sessaoId) return '';

    if (resAdapter && resAdapter.urls) {
      resAdapter.urls.forEach((u) => {
        if (u && !ESTATICO.test(u) && !IGNORAR_URL_INSTITUCIONAL.test(u)) aninhados.add(u);
      });
    }

    doc.querySelectorAll(SELETOR_ANINHADO).forEach((el) => {
      const u = el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href');
      if (u && !ESTATICO.test(u) && !IGNORAR_URL_INSTITUCIONAL.test(u)) aninhados.add(u);
    });
    descobrirDestinos(doc, html).forEach((u) => aninhados.add(u));

    const texto = htmlParaTexto(doc);
    const ehFallbackRtfGetPdf = /\/pastadigital\/getPDF\.do\?/i.test(url);
    if (ehFallbackRtfGetPdf && !Array.from(aninhados).some((u) => /getRTF\.do/i.test(u))) {
      aninhados.add(url.replace(/\/pastadigital\/getPDF\.do\?/i, '/pastadigital/getRTF.do?'));
    }
    const ignorarHtml = !!(resAdapter && resAdapter.ignorarTextoHtml) || ehFallbackRtfGetPdf;
    // Se não há sub-links de PDF (ex.: certidão/despacho em HTML puro no PJe ou eproc), classifica como 'anexo' para marcar '📄✓ PDF/Doc lido'!
    if (!ignorarHtml) {
      // No TJRJ/PJe, muitas certidões e decisões são páginas HTML puras (ou HTML com sub-frame).
      // Se o texto já traz conteúdo substantivo (> 40 chars) ou não há sub-links, marca como 'anexo' (📄✓ Doc lido)
      const ehHtmlDocSubstantivo = aninhados.size === 0 || texto.length >= 80;
      const tipoEntrega = ehHtmlDocSubstantivo ? 'anexo' : 'tela';
      entregar(texto, tipoEntrega, {
        url: d.url || url,
        pdfUrl: d.pdfUrl || url,
        cdDoc: d.cdDoc || extrairCdDoc(url),
        rotulo: montarRotuloFonte(d, 'pdf')
      });
    }

    const filhos = [];
    for (const u of Array.from(aninhados).slice(0, 25)) {
      let abs;
      try { abs = new URL(u, base).href; } catch (e) { continue; }
      if (abs === url || abs === base || !ehUrlPermitidaRede(abs) || IGNORAR_URL_INSTITUCIONAL.test(abs) || (!opts.incluirIntimacoes && ehSensivel(abs))) continue;
      filhos.push(lerAnexo(abs, prof + 1, d));
    }
    const extras = await Promise.all(filhos);
    return (ignorarHtml ? extras : [texto].concat(extras)).join('\n');
  }

  function temAtividadeAtiva() {
    if (ocrReqsAtivos.size > 0 || ocrLoteAtivo) return true;
    if (anexosTotal > 0 && anexosLidos < anexosTotal) return true;
    return documentosAcessiveis().some((d) => !!(d.__izanagiOcupado || d.__izanagiPaginando));
  }

  function atualizarBtnParar() {
    if (!IS_TOP) return;
    const ativo = temAtividadeAtiva();
    if (ui.btnParar) ui.btnParar.hidden = !ativo;
    if (ui.painel) ui.painel.classList.toggle('busy', ativo);
  }

  function atualizarProgressoAnexos() {
    if (!IS_TOP) return;
    if (anexosTotal > 0 && anexosLidos < anexosTotal) {
      setStatus(`Lendo anexos: ${anexosLidos}/${anexosTotal}…`);
    } else if (anexosTotal > 0 && anexosLidos >= anexosTotal && ui.status && /^Lendo anexos:/i.test(ui.status.textContent || '')) {
      setStatus('Status: pronto.');
    }
    atualizarBtnParar();
  }

  function lerAnexo(url, prof, metaPai) {
    prof = prof || 0;
    if (!url || prof > 3) return Promise.resolve('');
    let abs;
    try { abs = new URL(url, location.href); } catch (e) { return Promise.resolve(''); }
    if (!/^https?:$/.test(abs.protocol)) return Promise.resolve('');
    const k = abs.href;
    if (!ehUrlPermitidaRede(k) || IGNORAR_URL_INSTITUCIONAL.test(k)) return Promise.resolve('');
    const cdKey = extrairCdDoc(k);
    const cacheKey = chaveCacheUrl(k);
    if (cache.has(cacheKey)) {
      const prom = cache.get(cacheKey);
      if (metaPai) prom.then(() => atualizarBadgeNaPagina(obterMetaDoc(k, metaPai.cdDoc || cdKey) || metaPai));
      return prom;
    }
    const sid = sessaoId;
    if (prof === 0) {
      anexosTotal++;
      atualizarProgressoAnexos();
    }
    // Cache negativo para leituras concluídas; se abortado (sid !== sessaoId) ou se URL cloud assinada falhar, remove do cache para permitir nova URL assinada
    const p = carregar(k, prof, metaPai, sid)
      .then((res) => {
        if (res === null) {
          if (sid !== sessaoId || cacheKey.startsWith('doc:cloud_')) cache.delete(cacheKey);
          return '';
        }
        if (prof === 0 && typeof res === 'string' && res.length > 0 && sid === sessaoId) {
          cacheChars += res.length;
          // Evicta as entradas mais antigas quando o teto de RAM for atingido, mantendo novos anexos pesquisáveis
          if (cacheChars > CACHE_TEXTO_MAX_CHARS) {
            for (const kAnt of cache.keys()) {
              if (kAnt === cacheKey) continue;
              cache.set(kAnt, Promise.resolve(''));
              cacheChars = Math.max(0, cacheChars - 50000);
              if (cacheChars <= CACHE_TEXTO_MAX_CHARS * 0.8) break;
            }
          }
        }
        return res;
      })
      .catch(() => {
        if (sid !== sessaoId || cacheKey.startsWith('doc:cloud_')) cache.delete(cacheKey);
        return '';
      })
      .finally(() => {
        if (prof === 0 && sid === sessaoId) {
          anexosLidos++;
          atualizarProgressoAnexos();
        }
      });
    cache.set(cacheKey, p);
    return p;
  }

  function ehSensivel(s) {
    return /validarAberturaIntimacaoNaoRecebida|intimacao|ciencia|aceiteIntimacao/i.test(P.normalizar(s || ''));
  }

  // ---------------------------------------------------------------- coleta na página via Adapters
  function extrairLink(el) {
    return A.extrairLinkUniversal(el, adapterAtivo, location, ehSensivel, registrarMetaDoc);
  }

  function textoMovSeguro(el) {
    if (!el) return '';
    const partes = [];
    const andar = (n) => {
      if (!n) return;
      if (n.nodeType === 3) {
        const s = (n.nodeValue || '').trim();
        if (s) partes.push(s);
        return;
      }
      if (n.nodeType === 1) {
        const tag = n.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'NOSCRIPT' || (n.classList && n.classList.contains('izanagi-doc-tag'))) return;
        for (const f of n.childNodes) andar(f);
      }
    };
    andar(el);
    return partes.join(' ');
  }

  function coletarMovimentacoes(forcar) {
    if (!adapterAtivo || adapterAtivo.id === 'generico') adapterAtivo = A.detectarAdapter(location, document);
    const docs = documentosAcessiveis();
    if (typeof A.prepararPaginas === 'function') A.prepararPaginas(adapterAtivo, docs, !!forcar);
    const selMov = A.obterSeletorMov(adapterAtivo);
    const selLink = adapterAtivo.seletoresLinkMov || 'a[href], button[onclick], a[onclick]';
    const vistos = new Map();

    const registrarMovItem = (el, txtBruto, dataHint) => {
      if (vistos.size >= 10000 || (el && (ehNosso(el) || (el.closest && el.closest(SELETOR_CHROME_SITE))))) return false;
      const txt = compactar(txtBruto).slice(0, 4000);
      if (txt.length <= 8) return false;
      const jaTem = vistos.get(txt);
      if (jaTem && jaTem.element && jaTem.element.isConnected) return false;
      const todosLinks = el ? Array.from(el.querySelectorAll(selLink)) : [];
      const elLink = todosLinks.find((a) => compactar(a.textContent || '').length > 1) || todosLinks[0] || null;
      const link = elLink ? extrairLink(elLink) : null;
      const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txt);
      const dtUso = (mData && mData[1]) || dataHint || '';
      const rotuloMov = link && link.meta && link.meta.titulo
        ? `${link.meta.titulo}${dtUso ? ' (' + dtUso + ')' : ''}`
        : `Movimentação${dtUso ? ' ' + dtUso : ''}`;
      const itemMov = {
        element: el || null,
        texto: txt,
        pdfUrl: link && link.url,
        cdDoc: link && link.meta && link.meta.cdDoc,
        rotulo: rotuloMov,
        sensivel: !!(link && link.sensivel)
      };
      vistos.set(txt, itemMov);
      const chaveMov = P.hashTexto(txt) + '|' + (itemMov.cdDoc || itemMov.pdfUrl || '');
      if (!movsEntregues.has(chaveMov)) {
        movsEntregues.add(chaveMov);
        entregar(txt, 'mov', { rotulo: rotuloMov, url: link && link.url, cdDoc: itemMov.cdDoc, elLinha: el || null });
      }
      return !!dtUso;
    };

    docs.forEach((docItem) => {
      let movsComDataDoc = 0;
      docItem.querySelectorAll(selMov).forEach((el) => {
        if (vistos.size >= 10000 || ehNosso(el)) return;
        if (registrarMovItem(el, textoMovSeguro(el))) movsComDataDoc++;
      });
      // Fallback DOM semântico para timelines agrupadas por data (ex.: Jusbrasil BGC) quando seletores genéricos acham < 2 itens datados
      if (movsComDataDoc < 2 && adapterAtivo && typeof adapterAtivo.coletarMovsDom === 'function') {
        try {
          const extras = adapterAtivo.coletarMovsDom(docItem) || [];
          for (const it of extras) {
            if (vistos.size >= 10000) break;
            if (it && it.texto) registrarMovItem(it.element, it.texto, it.data);
          }
        } catch (e) {}
      }
    });

    const movs = Array.from(vistos.values());
    // Em SPAs com sub-abas (ex.: Jusbrasil Movimentações -> Documentos), não zera movsLocais ao trocar para a aba de anexos
    if (movs.length > 0 || !movsLocais.length) movsLocais = movs;
    if (IS_TOP) stats.movs = movsLocais.length + movsRemotas.size;
    else if (movs.length) {
      const novaSigMov = movs.length + '|' + movs[0].texto.slice(0, 40) + '|' + movs[movs.length - 1].texto.slice(0, 40);
      if (novaSigMov !== movsEnviadasSig) {
        movsEnviadasSig = novaSigMov;
        try {
          const tgt = destinoTopSeguro();
          window.top.postMessage({
            __izanagi: true,
            tipo: 'MOVS',
            movs: movs.slice(0, 3000).map((m) => ({ texto: m.texto, pdfUrl: m.pdfUrl, cdDoc: m.cdDoc, rotulo: m.rotulo, sensivel: m.sensivel }))
          }, tgt);
        } catch (e) {}
      }
    }
    return movs;
  }

  function coletarAnexos() {
    if (!adapterAtivo || adapterAtivo.id === 'generico') adapterAtivo = A.detectarAdapter(location, document);
    const selAnexos = A.obterSeletorAnexos(adapterAtivo);
    const mapa = new Map();

    documentosAcessiveis().forEach((docItem) => {
      const locItem = (docItem.defaultView && docItem.defaultView.location) || location;
      docItem.querySelectorAll(selAnexos).forEach((el) => {
        if (ehNosso(el)) return;
        if (el.closest && el.closest(SELETOR_CHROME_SITE)) return;
        const l = A.extrairLinkUniversal(el, adapterAtivo, locItem, ehSensivel, registrarMetaDoc);
        if (!l) return;
        if (mapa.has(l.url)) {
          const ant = mapa.get(l.url);
          if (ant.meta && el.offsetParent !== null) {
            const novoTemTexto = compactar(el.textContent || '').length > 1;
            const antTemTexto = ant.meta.elLink && compactar(ant.meta.elLink.textContent || '').length > 1;
            if (novoTemTexto || !antTemTexto) {
              ant.meta.elLink = el;
              ant.meta.elLinha = el.closest('tr, .pje-timeline-item, .timeline-item, li') || el;
            }
            if (ant.meta.lido || ant.meta.escaneado) atualizarBadgeNaPagina(ant.meta);
          }
          return;
        }
        try { const x = new URL(l.url); if (x.origin + x.pathname === locItem.origin + locItem.pathname && !x.search) return; } catch (e) {}
        mapa.set(l.url, l);
      });

      // Captura URLs assinadas (GCS/S3) embutidas no JSON SSR do Next.js (__NEXT_DATA__) APENAS na rota inicial (Next.js não atualiza __NEXT_DATA__ em navegações SPA!)
      if (adapterAtivo && (adapterAtivo.id === 'jusbrasil' || adapterAtivo.id === 'juspro') && chaveRotaSpa(locItem.href) === rotaInicialSsr) {
        const nextData = docItem.getElementById('__NEXT_DATA__');
        if (nextData && nextData.textContent) {
          const sigNext = locItem.pathname + '|' + nextData.textContent.length;
          if (nextData.__izanagiSig !== sigNext) {
            nextData.__izanagiSig = sigNext;
            const cnjsSsr = contarCnjsValidosUnicos(nextData.textContent);
            const ssrDoOutroProc = !!(processo && cnjsSsr.size > 0 && !cnjsSsr.has(processo));
            nextData.__izanagiUrls = ssrDoOutroProc ? [] : extrairUrlsPdfDeJson(nextData.textContent);
          }
          for (const uSsr of nextData.__izanagiUrls || []) {
            if (!mapa.has(uSsr)) {
              const metaSsr = registrarMetaDoc({ url: uSsr, pdfUrl: uSsr, titulo: 'Anexo do Processo' });
              mapa.set(uSsr, { url: uSsr, sensivel: false, meta: metaSsr });
            }
          }
        }
      }

      docItem.querySelectorAll('iframe[src], embed[src], object[data]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data');
        if (!u || /^(about:|javascript:|blob:|data:)/i.test(u) || ESTATICO.test(u) || IGNORAR_URL_INSTITUCIONAL.test(u)) return;
        try {
          const absObj = new URL(u, locItem.href);
          // Ignora iframes apontando para a mesma página (ex.: TJRJ /consultaprocessual/ sem #hash) ou raiz sem query
          if ((absObj.pathname === '/' || absObj.pathname === '') && !absObj.search) return;
          if (absObj.origin + absObj.pathname === locItem.origin + locItem.pathname && !absObj.search) return;
          if (el.tagName === 'IFRAME' && /\.jus\.br$/i.test(absObj.hostname) && !/\.pdf(?:$|[?#])/i.test(absObj.pathname) && /consulta-?processual|consultapublica|projudi|esaj|pje|eproc|seeu/i.test(absObj.hostname + absObj.pathname)) return;
          const abs = absObj.href;
          if (!ehUrlPermitidaRede(abs) || IGNORAR_URL_INSTITUCIONAL.test(abs)) return;
          if (abs !== locItem.href && !mapa.has(abs)) mapa.set(abs, { url: abs, sensivel: ehSensivel(abs), meta: null });
        } catch (e) {}
      });
    });
    return Array.from(mapa.values());
  }

  function extrairUrlsPdfDeJson(rawJson) {
    const out = [];
    const vistos = new Set();
    const MAX_URLS_JSON = 250;
    const ehPdfOuCloud = (u) => /\.(?:pdf|html?|rtf)(?:[?#]|$)|storage\.googleapis\.com|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com/i.test(u);
    const ehCloudSemAssinatura = (u) => /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)\/.*(?:anexos-processos|attachments)\//i.test(u) && !u.includes('?');
    const add = (u) => {
      if (typeof u !== 'string') return;
      const limpo = u.trim();
      if (!limpo || !/^https?:\/\//i.test(limpo) || vistos.has(limpo) || ESTATICO.test(limpo)) return;
      if (!ehPdfOuCloud(limpo) || ehCloudSemAssinatura(limpo) || !ehUrlPermitidaRede(limpo)) return;
      vistos.add(limpo);
      out.push(limpo);
    };
    try {
      const parsed = JSON.parse(rawJson);
      const andar = (val, prof) => {
        if (val == null || prof > 12 || out.length >= MAX_URLS_JSON) return;
        if (typeof val === 'string') {
          if (val.startsWith('http://') || val.startsWith('https://')) add(val);
        } else if (Array.isArray(val)) {
          for (let i = 0; i < val.length && out.length < MAX_URLS_JSON; i++) andar(val[i], prof + 1);
        } else if (typeof val === 'object') {
          for (const v of Object.values(val)) {
            andar(v, prof + 1);
            if (out.length >= MAX_URLS_JSON) break;
          }
        }
      };
      andar(parsed, 0);
      if (out.length) return out;
    } catch (e) {}
    // Fallback regex caso o texto não seja JSON estrito (preserva query string inteira inclusive \u0026)
    const reFallback = /https?:\\?\/\\?\/(?:[^"'\s\\]|\\u0026|\\u003d|\\\/)+/gi;
    let m;
    while ((m = reFallback.exec(String(rawJson || ''))) && out.length < MAX_URLS_JSON) {
      add(m[0].replace(/\\\//g, '/').replace(/\\u0026/gi, '&').replace(/\\u003d/gi, '='));
    }
    return out;
  }

  function prioridadeAnexo(a) {
    const t = P.normalizar((a && a.meta && a.meta.titulo) || (a && a.url) || '');
    if (/denuncia|sentenca|acordao|pronuncia|condena|absolv/.test(t)) return 3;
    if (/certidao|mandado|qualifica|folha de antecedentes|boletim|inquerito|flagrante|decisao|despacho|alvara/.test(t)) return 2;
    if (/peticao|inicial|oficio|termo|citacao|intimacao/.test(t)) return 1;
    return 0;
  }

  function dispararInterativos(forcar) {
    if (!adapterAtivo || typeof adapterAtivo.lerAnexosInterativos !== 'function') return;
    const onTextoModal = (textoModal, infoModal) => {
      if (!textoModal || textoModal.trim().length < 20) return;
      const tit = (infoModal && infoModal.titulo) || 'Íntegra do Ato';
      const dt = (infoModal && infoModal.data) || null;
      const urlVirtual = `modal://${encodeURIComponent(tit)}|${dt || ''}|${P.hashTexto(textoModal)}`;
      const metaM = registrarMetaDoc({
        url: urlVirtual,
        titulo: tit,
        data: dt,
        elLink: infoModal && infoModal.elLink,
        elLinha: infoModal && infoModal.elLinha,
        lido: true
      });
      entregar(textoModal, 'pdf', {
        url: metaM && metaM.url,
        rotulo: montarRotuloFonte(metaM, 'pdf'),
        elLinha: infoModal && infoModal.elLinha
      });
      agendarUI();
    };
    documentosAcessiveis().forEach((dItem) => {
      try {
        dItem.__izanagiOnTextoModal = onTextoModal;
        adapterAtivo.lerAnexosInterativos(dItem, !!forcar);
      } catch (e) {}
    });
  }

  function lerAnexosDaPagina(limite, pularInterativos) {
    const todos = coletarAnexos();
    const elegiveis = todos
      .filter((a) => (opts.incluirIntimacoes || !a.sensivel) && !cache.has(chaveCacheUrl(a.url)))
      .sort((a, b) => prioridadeAnexo(b) - prioridadeAnexo(a));
    const lote = elegiveis.slice(0, limite);
    pendentes = Math.max(0, elegiveis.length - lote.length);
    const ignorados = todos.filter((a) => a.sensivel).length;
    ui.ignorados = opts.incluirIntimacoes ? 0 : ignorados;
    lote.forEach((a) => lerAnexo(a.url, 0, a.meta).then(agendarUI));
    if (!pularInterativos && limite > 0) {
      dispararInterativos(false);
    }
    agendarUI();
  }

  let pdfAbaLidoUrl = '';
  async function lerPdfDaAbaAtual(forcar) {
    if (!ehAbaPdfDireto()) return;
    const uAtual = (location.href || '').split('#')[0];
    if (!forcar && pdfAbaLidoUrl === uAtual) return;
    pdfAbaLidoUrl = uAtual;
    paginasPdfAba = [];
    const sid = sessaoId;
    const nomeArq = (() => {
      try {
        const seg = decodeURIComponent((location.pathname || '').split('/').pop() || '').trim();
        if (seg && seg.length <= 90 && !/^[a-f0-9-]{24,}$/i.test(seg.replace(/\.pdf$/i, ''))) return seg;
      } catch (e) {}
      return (document.title && document.title.trim().slice(0, 90)) || 'PDF Aberto na Aba';
    })();
    const metaAba = registrarMetaDoc({
      url: uAtual,
      pdfUrl: uAtual,
      titulo: nomeArq,
      tituloOficial: true
    });
    setStatus(`Lendo PDF da aba (${nomeArq})…`);
    const lerViaXhrBin = (urlBin) => new Promise((resolve) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', urlBin, true);
        xhr.responseType = 'arraybuffer';
        xhr.timeout = 25000;
        xhr.onload = () => {
          if ((xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300)) && xhr.response && xhr.response.byteLength > 0) {
            resolve(xhr.response);
          } else {
            resolve(null);
          }
        };
        xhr.onerror = () => resolve(null);
        xhr.ontimeout = () => resolve(null);
        xhr.send();
      } catch (e) {
        resolve(null);
      }
    });
    let buf = null;
    try {
      if (location.protocol === 'file:') {
        // No Chrome, window.fetch('file:///...') falha com "URL scheme file is not supported"; XHR + fallback BG_FETCH_FILE leem os bytes nativamente!
        buf = await lerViaXhrBin(uAtual);
        if (!buf) {
          try {
            const rf = await chrome.runtime.sendMessage({ acao: 'BG_FETCH_FILE', url: uAtual });
            if (rf && rf.ok && rf.b64) buf = b64ParaArrayBuffer(rf.b64);
          } catch (eBgF) {}
        }
      } else if (location.protocol === 'blob:') {
        try {
          const resp = await fetch(uAtual);
          if (resp && resp.ok) buf = await resp.arrayBuffer();
        } catch (eBlob) {}
        if (!buf) buf = await lerViaXhrBin(uAtual);
      } else {
        const r = await baixar(uAtual);
        if (r && r.buf) buf = r.buf;
        else {
          const respDir = await fetch(uAtual, { credentials: 'include' });
          if (respDir && respDir.ok) buf = await respDir.arrayBuffer();
        }
      }
    } catch (e) {}
    if (sid !== sessaoId) return;
    if (!buf || !ehPDF(buf, 'application/pdf')) {
      pdfAbaLidoUrl = '';
      setStatus('Não foi possível ler os bytes deste PDF (em arquivo local, ative "Permitir acesso aos URLs de arquivo" em chrome://extensions).');
      agendarUI();
      return;
    }
    const paginasColetadas = [];
    const detAba = {};
    const txt = await pdfParaTexto(buf, metaAba, { paginasTexto: paginasColetadas, detalhe: detAba });
    if (sid !== sessaoId) return;
    paginasPdfAba = paginasColetadas;
    if (metaAba && ((txt && txt.trim().length >= 10) || !metaAba.escaneado)) metaAba.lido = true;
    entregar(txt || '', 'pdf', {
      url: uAtual,
      pdfUrl: uAtual,
      rotulo: nomeArq
    });
    if (detAba.erro && (!txt || txt.trim().length < 20)) {
      setStatus(`Erro ao ler PDF da aba: ${detAba.erro}`);
    } else if (metaAba && metaAba.escaneado && (!txt || txt.trim().length < 20)) {
      setStatus('PDF em imagem detectado — clique em 🔍 OCR no painel para ler o texto.');
    } else {
      setStatus(`Status: pronto.`);
    }
    agendarUI();
  }

  function varrer(forcar) {
    if (!document.body && !ehAbaPdfDireto()) return;
    if (IS_TOP && ehAbaPdfDireto()) {
      adapterAtivo = A.detectarAdapter(location, document);
      if (forcar) {
        sessaoId++;
        try { sessaoAbort.abort(); } catch (e) {}
        sessaoAbort = new AbortController();
        pdfAbaLidoUrl = '';
      }
      lerPdfDaAbaAtual(!!forcar);
      agendarUI();
      return;
    }
    if (IS_TOP && !forcar) verificarProcesso();
    if (forcar) {
      // Aborta downloads pendentes da varredura anterior e permite retentar anexos, preservando PDFs já lidos via OCR
      sessaoId++;
      try { sessaoAbort.abort(); } catch (e) {}
      sessaoAbort = new AbortController();
      while (espera.length) {
        const it = espera.shift();
        if (it && typeof it.cancelar === 'function') it.cancelar();
      }
      while (esperaCloud.length) {
        const itC = esperaCloud.shift();
        if (itC && typeof itC.cancelar === 'function') itC.cancelar();
      }
      jbLoteFalhou = false;
      jbIdsResolvidos.clear();
      forcarLeituraLista = true;
      const ocrKeysOk = new Set();
      for (const it of pdfsEscaneados.values()) {
        if (it.status === 'ok') {
          if (it.url) ocrKeysOk.add(chaveCacheUrl(it.url));
          if (it.pdfUrl) ocrKeysOk.add(chaveCacheUrl(it.pdfUrl));
          if (it.metaDoc && it.metaDoc.url) ocrKeysOk.add(chaveCacheUrl(it.metaDoc.url));
        }
      }
      for (const kCache of Array.from(cache.keys())) {
        if (!ocrKeysOk.has(kCache)) cache.delete(kCache);
      }
      cacheChars = 0;
      anexosTotal = 0;
      anexosLidos = 0;
      documentosAcessiveis().forEach((dItem) => {
        dItem.__izanagiParar = false;
        dItem.__izanagiJbInitMais = false;
        dItem.__izanagiJbMaisConcluido = false;
        dItem.__izanagiJbCliquesMais = 0;
        dItem.querySelectorAll('[role="button"], button, a').forEach((e) => {
          if (e.__izanagiJbMaisIgnorar) e.__izanagiJbMaisIgnorar = false;
        });
      });
    }
    adapterAtivo = A.detectarAdapter(location, document);
    if (IS_TOP && ehWrapperIframeTribunal()) {
      // Página wrapper de portal (ex.: www.tjrs.jus.br/novo/busca/ envolvendo iframe consulta.tjrs.jus.br):
      // não raspa o menu/cabeçalho WordPress externo; delega a varredura ao iframe real da consulta
      if (forcar) repassarAosFrames('RESCAN');
      if (!processo && !stats.movs && !stats.pdfs) {
        setStatus('Portal com consulta em iframe — abra um processo para extrair confirmações.');
      }
      agendarUI();
      return;
    }
    if (IS_TOP && ehTjmtRetorno()) {
      // No TJMT (/consulta-retorno), a lista de resultados ("Ver processo completo") fica no DOM atrás do detalhe aberto;
      // nunca raspa document.body para evitar misturar outros processos da pesquisa — os dados vêm limpos da API ProcessosJudiciais/{cnj}/{id}
      // e os PDFs das decisões/sentenças vêm dos botões bi-filetype-pdf dentro do detalhe aberto
      if (!tjmtDetalheAtivo) {
        setStatus('Lista TJMT — clique em "Ver processo completo" para extrair o processo.');
      } else if (forcar || (opts.autoAnexos && !EH_TRABALHISTA)) {
        dispararInterativos(!!forcar);
      }
      agendarUI();
      return;
    }
    if (IS_TOP && ehPaginaDeLista() && !forcar && !forcarLeituraLista) {
      setStatus('Página de busca/lista — abra um processo para extrair confirmações.');
      agendarUI();
      return;
    }
    const t = textoCorpoSemChrome(document.body);
    // Captura também blocos colapsados/ocultos da capa (ex.: #maisDetalhes, #tabelaApensos e #tabelaIncidentes no e-SAJ)
    const blocosOcultos = [];
    document.querySelectorAll('#maisDetalhes, #tabelaApensos, #tabelaIncidentes, .collapse:not(.show)').forEach((elOc) => {
      if (!ehNosso(elOc) && elOc.textContent && elOc.textContent.trim().length > 10) {
        const txtOc = elOc.textContent.replace(/[ \t\u00a0]+/g, ' ').trim();
        const prefOc = elOc.id === 'tabelaApensos' ? 'Apensos, Entranhados e Unificados: '
          : (elOc.id === 'tabelaIncidentes' ? 'Incidentes e Ações Incidentais: ' : '');
        blocosOcultos.push(prefOc + txtOc);
      }
    });
    const textoTela = blocosOcultos.length ? t + '\n' + blocosOcultos.join('\n') : t;
    // Em SPAs (Jusbrasil/Juspro), se a URL já mudou para o Processo B mas o React ainda exibe o DOM antigo do Processo A, aguarda o React montar B!
    if (IS_TOP && !forcar && processoUrl && adapterAtivo && (adapterAtivo.id === 'jusbrasil' || adapterAtivo.id === 'juspro')) {
      const cnjNoDom = P.acharProcesso(textoTela.slice(0, 8000));
      if (cnjNoDom && cnjNoDom !== processoUrl && !textoTela.includes(processoUrl)) {
        agendarVarrerSpa(400);
        return;
      }
    }
    if (textoTela.length > 20) entregar(textoTela, 'tela', { rotulo: 'Capa / Tela do processo' });
    coletarMovimentacoes(!!forcar);
    lerAnexosDaPagina(forcar ? Infinity : (opts.autoAnexos && !EH_TRABALHISTA ? MAX_AUTO : 0), !!forcar);
    if (forcar) {
      // Reprocessa URLs assinadas (GCS/S3) ainda válidas extraídas de payloads JSON/GraphQL capturados na sessão
      for (const uLimpa of urlsPdfJsonSessao) {
        if (ehUrlCloudExpirada(uLimpa)) continue;
        if (!cache.has(chaveCacheUrl(uLimpa))) {
          const metaAssinada = registrarMetaDoc({ url: uLimpa, pdfUrl: uLimpa, titulo: 'Peça / Documento' });
          lerAnexo(uLimpa, 0, metaAssinada);
        }
      }
      dispararInterativos(true);
      repassarAosFrames('RESCAN');
    }
  }

  function repassarAosFrames(tipo, extra) {
    const payload = Object.assign({ __izanagi: true, tipo }, extra || {});
    const enviados = new Set();
    const ehControleSeguro = tipo === 'RESCAN' || tipo === 'PARAR' || tipo === 'RESET' || tipo === 'DIAG_FRAME_REQ';
    const enviarParaJanela = (w, srcAttr) => {
      if (!w || w === window || enviados.has(w)) return;
      let alvoOrig = null;
      try {
        const liveOrig = w.location && w.location.origin;
        if (liveOrig && liveOrig !== 'null' && ehOriginConfiavel(liveOrig)) alvoOrig = liveOrig;
      } catch (e) {}
      if (!alvoOrig && srcAttr) {
        if (/^(?:about:blank|javascript:)/i.test(srcAttr)) {
          alvoOrig = TARGET_ORIGIN_LOCAL;
        } else {
          try {
            const u = new URL(srcAttr, location.href);
            if (ehOriginConfiavel(u.origin)) alvoOrig = u.origin;
          } catch (e) {}
        }
      }
      if (!alvoOrig && ehControleSeguro) alvoOrig = '*';
      if (alvoOrig) {
        enviados.add(w);
        try { w.postMessage(payload, alvoOrig); } catch (e) {}
      }
    };
    try {
      document.querySelectorAll('iframe, frame').forEach((elF) => {
        enviarParaJanela(elF.contentWindow, (elF.getAttribute('src') || '').trim());
      });
    } catch (e) {}
    for (let i = 0; i < window.frames.length; i++) {
      enviarParaJanela(window.frames[i], '');
    }
  }

  // ---------------------------------------------------------------- mensagens entre quadros / rede
  const filhoDoTop = (src) => { try { return !!src && src !== window && (src.top === window || src.parent === window); } catch (e) { return false; } };

  // Indexa catálogo de anexos vindo de GraphQL/API (ex.: LoadMoreAttachmentsByLawsuit do Jusbrasil BGC)
  // Mapeia o hash único (cloud_<hash>) e o attachmentId ao título e data OFICIAIS, permitindo resolução em lote (Turbo GraphQL) e impedindo troca de etiqueta entre cartas!
  function indexarCatalogoAnexosJson(rawJson) {
    let qtd = 0;
    try {
      const parsed = JSON.parse(rawJson);
      const formatarDataApi = (v) => {
        if (!v) return null;
        const s = String(v);
        const mIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
        if (mIso) return `${mIso[3]}/${mIso[2]}/${mIso[1]}`;
        const mBr = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(s);
        return mBr ? mBr[1] : null;
      };
      const montarTituloObj = (val) => {
        const partesTit = [];
        const kind = typeof (val.kind || val.type || val.tipo || val.category || val.documentType) === 'string'
          ? (val.kind || val.type || val.tipo || val.category || val.documentType).trim()
          : '';
        const nome = typeof (val.title || val.name || val.fileName || val.filename || val.description || val.descricao || val.label) === 'string'
          ? (val.title || val.name || val.fileName || val.filename || val.description || val.descricao || val.label).trim()
          : '';
        const kindOk = kind && kind.length <= 60 ? kind : '';
        if (kindOk && nome) {
          const kNorm = P.normalizar(kindOk);
          const nNorm = P.normalizar(nome);
          if (nNorm.includes(kNorm)) partesTit.push(nome);
          else if (kNorm.includes(nNorm)) partesTit.push(kindOk);
          else partesTit.push(kindOk, nome);
        } else if (nome) {
          partesTit.push(nome);
        } else if (kindOk) {
          partesTit.push(kindOk);
        }
        return compactar(partesTit.join(' - ')).slice(0, 110);
      };
      const extrairAttId = (val) => {
        const cand = val.attachmentId || val.documentId || val.fileId || (typeof val.id === 'string' ? val.id : '');
        if (typeof cand !== 'string') return '';
        const limpo = cand.trim();
        if (limpo.length < 6 || limpo.length > 160 || /^https?:\/\//i.test(limpo) || /\s/.test(limpo)) return '';
        return limpo;
      };
      const andar = (val, prof, ctxPai) => {
        if (!val || prof > 12 || qtd > 400) return;
        if (Array.isArray(val)) {
          for (const it of val) andar(it, prof + 1, ctxPai);
          return;
        }
        if (typeof val === 'object') {
          const tituloProp = montarTituloObj(val);
          const dtProp = formatarDataApi(val.date || val.data || val.publishedAt || val.createdAt || val.filingDate || val.juntada);
          const attIdProp = extrairAttId(val);
          const ctxAtual = {
            titulo: tituloProp || (ctxPai && ctxPai.titulo) || '',
            data: dtProp || (ctxPai && ctxPai.data) || null,
            attId: attIdProp || (ctxPai && ctxPai.attId) || ''
          };
          const urlCand = val.url || val.signedUrl || val.downloadUrl || val.attachmentUrl || val.fileUrl || val.link || '';
          const temUrlHttp = typeof urlCand === 'string' && /^https?:\/\//i.test(urlCand);
          const pareceAnexo = temUrlHttp
            || /attachment|document|file|anexo/i.test(String(val.__typename || ''))
            || typeof val.fileType === 'string'
            || typeof val.extension === 'string'
            || typeof val.mimeType === 'string'
            || typeof val.contentType === 'string'
            || typeof val.attachmentId === 'string';

          if (temUrlHttp) {
            const cd = extrairCdDoc(urlCand);
            if (cd) {
              const tituloOf = ctxAtual.titulo;
              const dtOf = ctxAtual.data;
              let metaReg = null;
              if (tituloOf.length >= 3) {
                metaReg = registrarMetaDoc({
                  url: urlCand,
                  pdfUrl: urlCand.includes('?') ? urlCand : undefined,
                  cdDoc: cd,
                  titulo: tituloOf,
                  data: dtOf,
                  tituloOficial: true
                });
                qtd++;
              }
              if (ctxAtual.attId && catalogoJbIds.size < 400) {
                catalogoJbIds.set(ctxAtual.attId, metaReg || registrarMetaDoc({
                  url: urlCand,
                  pdfUrl: urlCand.includes('?') ? urlCand : undefined,
                  cdDoc: cd,
                  titulo: tituloOf || 'Anexo Jusbrasil',
                  data: dtOf,
                  tituloOficial: tituloOf.length >= 3
                }));
              }
            }
          } else if (pareceAnexo && attIdProp && (tituloProp.length >= 3 || dtProp) && catalogoJbIds.size < 400 && !catalogoJbIds.has(attIdProp)) {
            const metaId = registrarMetaDoc({
              url: 'jbatt://' + attIdProp,
              cdDoc: 'jbatt_' + attIdProp,
              titulo: tituloProp || 'Anexo Jusbrasil',
              data: dtProp,
              tituloOficial: tituloProp.length >= 3
            });
            catalogoJbIds.set(attIdProp, metaId);
            qtd++;
          }
          for (const v of Object.values(val)) {
            if (v && typeof v === 'object') andar(v, prof + 1, ctxAtual);
          }
        }
      };
      andar(parsed, 0, null);
    } catch (e) {}
    return qtd;
  }

  function listarJbIdsPendentes() {
    if (!jbMoldePronto || jbLoteFalhou || !catalogoJbIds.size) return [];
    const pends = [];
    for (const [id, meta] of catalogoJbIds.entries()) {
      if (jbIdsResolvidos.has(id)) continue;
      if (meta && meta.lido) { jbIdsResolvidos.add(id); continue; }
      if (meta && meta.url && !meta.url.startsWith('jbatt://') && cache.has(chaveCacheUrl(meta.url))) {
        jbIdsResolvidos.add(id);
        continue;
      }
      pends.push(id);
      if (pends.length >= 150) break;
    }
    return pends;
  }

  function resolverLoteSignedUrlsJb() {
    if (!jbMoldePronto || jbLoteEmAndamento || jbLoteFalhou) return Promise.resolve(0);
    const ids = listarJbIdsPendentes();
    if (!ids.length) return Promise.resolve(0);
    const sid = sessaoId;
    const reqId = 'jblote_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    jbLoteEmAndamento = true;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        jbLotePendentes.delete(reqId);
        if (sid === sessaoId) jbLoteEmAndamento = false;
        resolve(0);
      }, 28000);
      jbLotePendentes.set(reqId, { resolve, sid, timer });
      try {
        window.postMessage({ __izanagi: true, tipo: 'RESOLVER_SIGNED_URLS', reqId, ids, reqHref: location.href }, TARGET_ORIGIN_LOCAL);
      } catch (e) {
        clearTimeout(timer);
        jbLotePendentes.delete(reqId);
        jbLoteEmAndamento = false;
        resolve(0);
      }
    });
  }

  function vincularCardTurboJb(tCard, dataCard, elCard) {
    if (!jbIdsResolvidos.size || !catalogoJbIds.size || !tCard) return false;
    const txNorm = P.normalizar(String(tCard).replace(/\.pdf\b/gi, ''));
    for (const [id, meta] of catalogoJbIds.entries()) {
      if (!jbIdsResolvidos.has(id) || !meta || !meta.titulo) continue;
      if (meta.__jbCardVinculado && meta.__jbCardVinculado.isConnected) {
        if (meta.__jbCardVinculado === elCard) return true;
        continue;
      }
      const titNorm = P.normalizar(meta.titulo.replace(/\.pdf$/i, '').trim());
      const parteEsp = titNorm.includes(' - ') ? titNorm.split(' - ').slice(1).join(' - ').trim() : titNorm;
      const bateTit = (titNorm.length >= 4 && txNorm.includes(titNorm)) || (parteEsp.length >= 6 && txNorm.includes(parteEsp));
      if (!bateTit) continue;
      if (meta.data && dataCard && meta.data !== dataCard) continue;
      meta.__jbCardVinculado = elCard;
      meta.elLink = elCard;
      meta.elLinha = elCard;
      if (meta.elLinks) meta.elLinks.add(elCard);
      if (meta.lido || meta.escaneado) atualizarBadgeNaPagina(meta);
      return true;
    }
    return false;
  }

  document.__izanagiJbMoldePronto = () => jbMoldePronto;
  document.__izanagiJbTemPendentesLote = () => jbMoldePronto && !jbLoteEmAndamento && !jbLoteFalhou && listarJbIdsPendentes().length > 0;
  document.__izanagiJbResolverLote = resolverLoteSignedUrlsJb;
  document.__izanagiJbCardJaResolvido = vincularCardTurboJb;

  function contarCnjsValidosUnicos(str) {
    const s = String(str || '');
    const m = s.match(/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/g);
    if (!m) return new Set();
    const out = new Set();
    for (const c of m) {
      if (P.validarCNJ(c)) out.add(c);
      if (out.size >= 5) break;
    }
    return out;
  }

  window.addEventListener('message', async (ev) => {
    const d = ev.data;
    if (!d || d.__izanagi !== true) return;
    try {
      if (d.tipo === 'URL_MUDOU' && ev.source === window) {
        verificarProcesso();
        return;
      }
      if (d.tipo === 'ESAJ_PAGINACAO_FIM' && ev.source === window) {
        document.__izanagiPaginando = false;
        if (typeof document.__izanagiOnPaginacaoFim === 'function') document.__izanagiOnPaginacaoFim();
        return;
      }
      if (d.tipo === 'SIGNED_URL_TPL_READY' && ev.source === window) {
        jbMoldePronto = true;
        jbLoteFalhou = false;
        if (!document.__izanagiJbLendoPdfs && opts.autoAnexos && !EH_TRABALHISTA && (!IS_TOP || !ehPaginaDeLista()) && listarJbIdsPendentes().length > 0) {
          resolverLoteSignedUrlsJb().then(() => { reaplicarBadgesPendentes(); agendarUI(); });
        }
        return;
      }
      if ((d.tipo === 'SIGNED_URLS_CHUNK' || d.tipo === 'SIGNED_URLS_RESP') && ev.source === window) {
        if (d.reqHref) {
          try {
            const rLoteReq = chaveRotaSpa(d.reqHref);
            const rLoteAtual = chaveRotaSpa(location.href);
            if (rLoteReq && rLoteAtual && rLoteReq !== rLoteAtual) {
              if (d.tipo === 'SIGNED_URLS_RESP' && d.reqId && jbLotePendentes.has(d.reqId)) {
                const pendOld = jbLotePendentes.get(d.reqId);
                clearTimeout(pendOld.timer);
                jbLotePendentes.delete(d.reqId);
                jbLoteEmAndamento = false;
                pendOld.resolve(0);
              }
              return;
            }
          } catch (e) {}
        }
        const itensLote = Array.isArray(d.itens) ? d.itens : [];
        if (d.tipo === 'SIGNED_URLS_CHUNK' && (!IS_TOP || !ehPaginaDeLista())) {
          for (const it of itensLote) {
            if (!it || !it.url || !ehUrlPermitidaRede(it.url)) continue;
            if (it.id) jbIdsResolvidos.add(it.id);
            if (urlsPdfJsonSessao.size < 300) urlsPdfJsonSessao.add(it.url);
            const cdIt = extrairCdDoc(it.url);
            const catMeta = (it.id && catalogoJbIds.get(it.id)) || null;
            const infoLote = catMeta
              ? {
                  url: it.url,
                  pdfUrl: it.url,
                  cdDoc: cdIt || catMeta.cdDoc,
                  titulo: catMeta.titulo,
                  data: catMeta.data,
                  tituloOficial: !!catMeta.tituloOficial,
                  elLink: catMeta.elLink || null,
                  elLinha: catMeta.elLinha || null
                }
              : { url: it.url, pdfUrl: it.url, cdDoc: cdIt, titulo: 'Peça / Documento' };
            const metaLote = registrarMetaDoc(infoLote);
            if (it.id && metaLote) catalogoJbIds.set(it.id, metaLote);
            lerAnexo(it.url, 0, metaLote).then(agendarUI);
          }
        }
        if (d.tipo === 'SIGNED_URLS_RESP') {
          jbLoteEmAndamento = false;
          const totalResolv = itensLote.length;
          if (!d.ok || totalResolv === 0) jbLoteFalhou = true;
          if (d.reqId && jbLotePendentes.has(d.reqId)) {
            const pend = jbLotePendentes.get(d.reqId);
            clearTimeout(pend.timer);
            jbLotePendentes.delete(d.reqId);
            pend.resolve(totalResolv);
          }
          reaplicarBadgesPendentes();
          agendarUI();
        }
        return;
      }
      if (d.tipo === 'POPUP_URL' && ev.source === window && typeof d.url === 'string') {
        if (IS_TOP) verificarProcesso();
        if (d.reqHref) {
          try {
            const rPopReq = chaveRotaSpa(d.reqHref);
            const rPopAtual = chaveRotaSpa(location.href);
            if (rPopReq && rPopAtual && rPopReq !== rPopAtual) return;
          } catch (e) {}
        }
        if (IS_TOP && ehPaginaDeLista()) return;
        let uOk = false;
        try {
          const uPop = new URL(d.url, location.href);
          uOk = (uPop.protocol === 'https:' || uPop.protocol === 'http:') && (
            uPop.origin === location.origin ||
            /(?:^|\.)(?:jus\.br|jusbrasil\.com\.br|jusbrasilsolucoes\.com\.br|juspro\.com\.br|juspro\.net\.br|juspro\.app|juspro\.io|juspro\.com|escavador\.com|storage\.googleapis\.com|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com)$/i.test(uPop.hostname)
          );
        } catch (e) {}
        if (!uOk) return;
        // Se este documento já está em cache (ex.: preview pré-carregado ou resolvido pelo Turbo GraphQL), não interfere no card atual da fila!
        if (cache.has(chaveCacheUrl(d.url))) return;
        if (document.__izanagiJbDocAtual) document.__izanagiJbDocAtual.urlRecebida = true;
        if (document.__izanagiTjmaDocAtual) document.__izanagiTjmaDocAtual.pdfRecebido = true;
        if (document.__izanagiTjmtDocAtual) document.__izanagiTjmtDocAtual.pdfRecebido = true;
        const cdPop = extrairCdDoc(d.url);
        const existentePop = obterMetaDoc(d.url, cdPop);
        const ctxAtivo = document.__izanagiJbDocAtual || document.__izanagiPjeDocAtual || document.__izanagiTjpaDocAtual || document.__izanagiTjmaDocAtual || document.__izanagiTjmtDocAtual || document.__izanagiTjrjAtoAtual || null;
        // Se já temos título oficial do catálogo para este hash, preserva título/data mas ainda vincula elLink/elLinha do card clicado para colar o selo!
        const ctxPopFresco = !!(ctxAtivo && (!ctxAtivo.ts || (Date.now() - ctxAtivo.ts < 3000)));
        const infoPop = (existentePop && existentePop.tituloOficial)
          ? { url: d.url, pdfUrl: d.url, cdDoc: cdPop, elLink: ctxPopFresco ? ctxAtivo.elLink : null, elLinha: ctxPopFresco ? ctxAtivo.elLinha : null }
          : Object.assign({ url: d.url, pdfUrl: d.url, cdDoc: cdPop, titulo: /\/processo_publico\/pdf/i.test(d.url) ? 'Processo Público (PDF)' : 'Ato / Documento Aberto' }, ctxAtivo || {});
        const metaPop = registrarMetaDoc(infoPop);
        lerAnexo(d.url, 0, metaPop).then(agendarUI);
        return;
      }
      if (d.tipo === 'NET' && ev.source === window) {
        if (IS_TOP) verificarProcesso();
        // Descarta respostas de rede iniciadas em OUTRA rota SPA (mas aceita troca de sub-aba do mesmo processo!)
        if (d.reqHref) {
          try {
            const rReq = chaveRotaSpa(d.reqHref);
            const rAtual = chaveRotaSpa(location.href);
            if (rReq && rAtual && rReq !== rAtual) return;
          } catch (e) {}
        }
        // Bloqueia endpoints de catálogo, autenticação, captcha e listagem por parte/advogado (ex.: TJPE /api/comarcas, TJMA /v1/util/comarcas, TJMT portal-template/comarcas.json, keycloak.json, Projudi MovimentacaoTipoMovimentacaoTipoClasse)
        if (/\/v\d+\/util\/(?:gera_captcha|site_infos|comarcas|classes|assuntos|orgaos)|\/portal-template\/|\/assets\/data\/comarcas\.json|gera_captcha|\/recaptcha\/|keycloak\.json|MovimentacaoTipoMovimentacaoTipoClasse|\/api\/(?:comarcas|classes|assuntos|captcha|pingauth|municipios|orgaos|varas|tribunais|estados|ufs|dominios|tabelas|config(?:uracoes)?|versao|parametros|disponibilidade|auth|token|sessao|parte|advogado)(?:[/?#]|$)/i.test(d.url || '')) return;
        const mTjmt = /\/ProcessosJudiciais\/(\d{20})\/\d+/i.exec(d.url || '');
        const mTjmtDoc = /hellsgate\.tjmt\.jus\.br\/.*(?:documento|arquivo|anexo|peca|pdf|inteiroteor|download|binario)/i.test(d.url || '')
          || (tjmtDetalheAtivo && typeof d.texto === 'string' && d.texto.includes('JVBERi0'));
        const mTjma = /apijuris\.tjma\.jus\.br\/v\d+\/(?:pg|sg)\/processos\b/i.test(d.url || '');
        // No TJMT /consulta-retorno, ignora payloads de listagem/pesquisa (que trazem vários processos) e aceita só o detalhe ProcessosJudiciais/{cnj}/{id}, PDFs ou anexos do detalhe
        if (IS_TOP && ehTjmtRetorno() && !mTjmt && !mTjmtDoc && d.kind !== 'pdf') return;
        if (IS_TOP && ehPaginaDeLista() && !forcarLeituraLista && !mTjmt && !mTjma) return;
        const sidNet = sessaoId;
        let texto = '';
        const cdDoc = extrairCdDoc(d.url);
        const ehAjaxTela = URL_NAO_PDF.test(d.url || '');
        const ehGraphqlMeta = /graphql|apollo-batch|clarity\.ms/i.test(d.url || '');
        const docAtivoCtx = ehGraphqlMeta
          ? null
          : (document.__izanagiJbDocAtual || document.__izanagiPjeDocAtual || document.__izanagiTjpaDocAtual || document.__izanagiTjmaDocAtual || document.__izanagiTjmtDocAtual || document.__izanagiTjrjAtoAtual || null);
        const ctxFresco = !!(docAtivoCtx && (!docAtivoCtx.ts || (Date.now() - docAtivoCtx.ts < 4500)));
        const exNet = obterMetaDoc(d.url, cdDoc);
        const metaNet = (ehAjaxTela || ehGraphqlMeta)
          ? { rotulo: 'Capa / Tela do processo' }
          : ((exNet && exNet.tituloOficial)
              ? registrarMetaDoc({ url: d.url, pdfUrl: d.url, cdDoc })
              : (ctxFresco
                  ? registrarMetaDoc(Object.assign({ url: d.url, pdfUrl: d.url, cdDoc }, docAtivoCtx))
                  : (exNet || { url: d.url, pdfUrl: d.url, cdDoc })));
        if (d.kind === 'pdf') {
          if (document.__izanagiTjpaDocAtual) document.__izanagiTjpaDocAtual.pdfRecebido = true;
          if (document.__izanagiTjmaDocAtual) document.__izanagiTjmaDocAtual.pdfRecebido = true;
          if (document.__izanagiTjmtDocAtual) document.__izanagiTjmtDocAtual.pdfRecebido = true;
          texto = await pdfParaTexto(d.buffer, metaNet);
          if (sidNet !== sessaoId) return;
          if (metaNet && typeof metaNet === 'object') {
            if ((texto && texto.trim().length >= 10) || !metaNet.escaneado) metaNet.lido = true;
            atualizarBadgeNaPagina(metaNet);
          }
          entregar(texto, 'pdf', {
            url: metaNet.url || d.url,
            pdfUrl: metaNet.pdfUrl || d.url,
            cdDoc: metaNet.cdDoc || cdDoc,
            rotulo: montarRotuloFonte(metaNet, 'pdf')
          });
          return;
        }
        const extrairMovsJsonApi = (rawTexto, rotuloDefault) => {
          let adicionou = false;
          try {
            const objJson = JSON.parse(rawTexto || '{}');
            const lerCampo = (it, chaves) => {
              for (const k of chaves) {
                if (typeof it[k] === 'string' && it[k].trim()) return it[k].trim();
              }
              return '';
            };
            const DESC_KEYS = ['descricao', 'description', 'movimento', 'movimentacao', 'des_movimento', 'descMovimento', 'dsc_movimento', 'desc_movimento', 'des_movimentacao', 'ds_movimento', 'txt_movimento', 'descricaoMovimento', 'historico', 'texto', 'text', 'title', 'titulo', 'complemento', 'nome', 'detalhe'];
            const DATA_KEYS = ['data', 'date', 'dataHora', 'dataMovimentacao', 'dataMovimento', 'movementDate', 'createdAt', 'dat_movimento', 'dtMovimento', 'dt_movimento', 'dta_movimento', 'dt_movimentacao', 'dtMovimentacao', 'data_movimento', 'data_mov', 'dat_mov', 'dh_movimento', 'data_hora', 'dataPublicacao', 'dataCadastro'];
            const desenrolarNo = (it) => (it && typeof it === 'object' && it.node && typeof it.node === 'object') ? it.node : it;
            const pareceArrayMovs = (arr) => arr.some((rawIt) => {
              const it = desenrolarNo(rawIt);
              return it && typeof it === 'object' && !!lerCampo(it, DESC_KEYS) && !!lerCampo(it, DATA_KEYS);
            });
            const coletarMovsJson = (o, prof, emListaMov) => {
              if (!o || prof > 10) return;
              if (Array.isArray(o)) {
                if (!emListaMov && !pareceArrayMovs(o.slice(0, 5))) {
                  for (const it of o.slice(0, 50)) {
                    if (it && typeof it === 'object') coletarMovsJson(it, prof + 1, false);
                  }
                  return;
                }
                for (const rawIt of o.slice(0, 500)) {
                  const it = desenrolarNo(rawIt);
                  if (it && typeof it === 'object') {
                    const desc = lerCampo(it, DESC_KEYS);
                    const dtRaw = lerCampo(it, DATA_KEYS);
                    if (desc && desc.length >= 4) {
                      let dtFmt = '';
                      const mIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(dtRaw);
                      if (mIso) dtFmt = `${mIso[3]}/${mIso[2]}/${mIso[1]}`;
                      else if (/\d{2}\/\d{2}\/\d{4}/.test(dtRaw)) dtFmt = dtRaw.match(/\d{2}\/\d{2}\/\d{4}/)[0];
                      const obs = lerCampo(it, ['observacao', 'complemento']) || '';
                      const extraObs = (obs && obs !== desc) ? ' ' + obs : '';
                      const linha = compactar((dtFmt ? dtFmt + ' — ' : '') + desc + extraObs);
                      if (movsRemotas.size < MAX_MOVS_REMOTAS && !movsRemotas.has(linha)) {
                        movsRemotas.set(linha, { texto: linha, pdfUrl: null, cdDoc: null, rotulo: dtFmt ? `Movimentação ${dtFmt}` : rotuloDefault, sensivel: false });
                        adicionou = true;
                      }
                      if (dtFmt && fpSessao.datasMovs.size < 80 && !fpSessao.datasMovs.has(dtFmt)) {
                        fpSessao.datasMovs.add(dtFmt);
                        adicionou = true;
                      }
                    }
                  }
                }
              } else if (typeof o === 'object') {
                for (const [k, v] of Object.entries(o)) {
                  if (!v || typeof v !== 'object') continue;
                  const ehMovKey = /moviment|andament|evento|historico|timeline|edges|nodes|items|itensProcesso/i.test(k);
                  if (Array.isArray(v)) coletarMovsJson(v, prof + 1, ehMovKey);
                  else coletarMovsJson(v, prof + 1, false);
                }
              }
            };
            coletarMovsJson(objJson, 0, false);
            if (movsRemotas.size) stats.movs = movsLocais.length + movsRemotas.size;
            if (adicionou) {
              agendarCruzamentoVinculos();
              agendarUI();
            }
          } catch (e) {}
        };
        // TJMT API (hellsgate.tjmt.jus.br/consultaprocessual/ProcessosJudiciais/{cnj20}/{id}): identifica troca de processo e extrai movimentações do JSON
        if (mTjmt && IS_TOP) {
          const cnjTjmt = P.acharProcesso(mTjmt[1]);
          if (cnjTjmt && cnjTjmt !== processo) {
            resetar();
            processo = cnjTjmt;
            tjmtDetalheAtivo = true;
            agendarUI();
          } else if (cnjTjmt) {
            tjmtDetalheAtivo = true;
          }
          extrairMovsJsonApi(d.texto, 'Movimentação TJMT');
          if (opts.autoAnexos && !EH_TRABALHISTA) {
            const sidTjmt = sessaoId;
            setTimeout(() => {
              if (sidTjmt === sessaoId && tjmtDetalheAtivo) dispararInterativos(false);
            }, 750);
          }
        }
        // TJMA Jurisconsult API (apijuris.tjma.jus.br/v1/pg|sg/processos): identifica troca de processo na SPA e extrai movimentações/datas do JSON
        if (mTjma && IS_TOP) {
          let numParam = '';
          try { numParam = new URL(d.url, location.href).searchParams.get('numero') || ''; } catch (e) {}
          const cnjTjma = (numParam ? P.acharProcesso(numParam) : '') || P.acharProcesso((d.texto || '').slice(0, 6000));
          if (cnjTjma) {
            if (processo && cnjTjma !== processo) resetar();
            if (processo !== cnjTjma) {
              processo = cnjTjma;
              agendarUI();
            }
          }
          extrairMovsJsonApi(d.texto, 'Movimentação TJMA');
        }
        // PJe-JT / TRTs REST API (/pje-consulta-api/api/processos/{id}): extrai movimentações (itensProcesso) e polo passivo
        const mPjeJt = /\/pje-consulta-api\/api\/processos\/[^/?#]+/i.test(d.url || '');
        if (mPjeJt && IS_TOP && typeof d.texto === 'string' && /^\s*[\[{]/.test(d.texto)) {
          const cnjJt = P.acharProcesso(d.texto.slice(0, 8000));
          if (cnjJt && cnjJt !== processo) {
            if (processo) resetar();
            processo = cnjJt;
            agendarUI();
          }
          extrairMovsJsonApi(d.texto, 'Movimentação PJe-JT');
          try {
            const objJt = JSON.parse(d.texto);
            const passivoArr = Array.isArray(objJt && objJt.poloPassivo) ? objJt.poloPassivo : [];
            const nomesReclamados = [];
            for (const pIt of passivoArr) {
              const nm = pIt && (pIt.nome || pIt.nomeParte);
              if (typeof nm === 'string' && nm.trim().length >= 3) nomesReclamados.push('Reclamado: ' + nm.trim());
            }
            if (nomesReclamados.length) entregar(nomesReclamados.join('\n'), 'net', { url: d.url, rotulo: 'Capa PJe-JT (Partes)' });
          } catch (e) {}
        }
        if (/json/i.test(d.ct || '') || /^\s*[\[{]/.test(d.texto || '')) {
          // Verifica se o JSON traz PDF em base64 (ex.: TJRJ Angular / PJe / PJe-JT) ou HTML embutido
          const mB64Pdf = /"(?:arquivo|conteudo|conteudoBase64|arquivoBase64|pdf|bytes|binario|documento|base64)"\s*:\s*"(JVBERi0[A-Za-z0-9+/=]{100,})"/i.exec(d.texto || '');
          if (mB64Pdf) {
            try {
              if (document.__izanagiTjmtDocAtual) document.__izanagiTjmtDocAtual.pdfRecebido = true;
              if (document.__izanagiTjmaDocAtual) document.__izanagiTjmaDocAtual.pdfRecebido = true;
              const bufPdf = b64ParaArrayBuffer(mB64Pdf[1]);
              const metaTjrj = ctxFresco ? registrarMetaDoc(Object.assign({ url: d.url, pdfUrl: d.url }, docAtivoCtx)) : metaNet;
              const txtPdfB64 = await pdfParaTexto(bufPdf, metaTjrj);
              if (sidNet !== sessaoId) return;
              entregar(txtPdfB64, 'pdf', metaTjrj);
              return;
            } catch (e) {}
          }

          // Controle fino de GraphQL / APIs no Jusbrasil & Juspro para impedir contaminação entre processos e troca de cartas
          const gqlOps = Array.isArray(d.gqlOps) ? d.gqlOps : [];
          const ehJbOuJp = adapterAtivo && (adapterAtivo.id === 'jusbrasil' || adapterAtivo.id === 'juspro');
          const ehSoSignedUrl = gqlOps.length > 0 && gqlOps.every((op) => /signedurl/i.test(op));
          const ehCatalogoAnexos = gqlOps.some((op) => /attachments/i.test(op)) || /"cproLawsuitAttachment|"attachments"\s*:\s*\{/i.test(d.texto || '');
          const ehOpIgnorada = (gqlOps.length > 0 && gqlOps.every((op) => /^(?:SessionCheck|Search|Autocomplete|Notification|User|Account|Profile|GroupProfileViewer|ImpersonationBannerStatus|JusSolucoesSidebar|Candidate|Person|BackgroundCheck|LawsuitsBy|RelatedLawsuits|TopbarAccountSwitcher)/i.test(op)))
            || (gqlOps.includes('DocumentModalQuery') && /"documentByNumericID"|"artifact"\s*:\s*"JURISPRUDENCIA"/i.test(d.texto || ''));

          if (ehOpIgnorada) return;
          if (ehCatalogoAnexos) indexarCatalogoAnexosJson(d.texto);
          if (ehJbOuJp && gqlOps.some((op) => /timeline/i.test(op))) {
            extrairMovsJsonApi(d.texto, 'Movimentação');
          }

          // Anti-contaminação: em Jusbrasil/Juspro, ignora SignedUrl residual de clique anterior logo após troca de processo na SPA
          if (ehJbOuJp && ehSoSignedUrl && ultimoResetSpaTs && (Date.now() - ultimoResetSpaTs < 550)) {
            const jbCtxRecente = document.__izanagiJbDocAtual;
            if (!jbCtxRecente || !jbCtxRecente.ts || jbCtxRecente.ts < ultimoResetSpaTs) return;
          }
          // Anti-contaminação: em Jusbrasil/Juspro, ignora payloads de listagem (>=3 CNJs sem o processo atual) ou de outro processo
          if (ehJbOuJp && !ehSoSignedUrl && !ehCatalogoAnexos) {
            const cnjsJson = contarCnjsValidosUnicos(d.texto);
            if (cnjsJson.size >= 3 && (!processo || !cnjsJson.has(processo))) return;
            if (processo && cnjsJson.size > 0 && !cnjsJson.has(processo)) return;
          }

          // Se a API JSON (ex.: Jusbrasil BGC / Juspro) trouxer URLs de PDFs/peças assinadas, lê automaticamente e guarda só as URLs (nunca o JSON bruto)
          const jbDocCtx = document.__izanagiJbDocAtual || null;
          if (d.texto && d.texto.length > 50) {
            jsonPayloadsCount++;
            if (/\.pdf|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com|storage\.googleapis\.com|signedUrl|downloadUrl|attachmentUrl|document|peca/i.test(d.texto)) {
              const urlsPdfJson = extrairUrlsPdfDeJson(d.texto);
              for (const uS of urlsPdfJson) {
                if (urlsPdfJsonSessao.size < 300) urlsPdfJsonSessao.add(uS);
              }
              if ((opts.autoAnexos || jbDocCtx || docAtivoCtx || forcarLeituraLista) && (!EH_TRABALHISTA || forcarLeituraLista)) {
                if (urlsPdfJson.length && jbDocCtx && (ehSoSignedUrl || urlsPdfJson.length === 1)) jbDocCtx.urlRecebida = true;
                const gqlAttId = typeof d.gqlAttachmentId === 'string' ? d.gqlAttachmentId : '';
                const catPorId = (gqlAttId && urlsPdfJson.length === 1 && catalogoJbIds.get(gqlAttId)) || null;
                if (gqlAttId && urlsPdfJson.length === 1) jbIdsResolvidos.add(gqlAttId);
                for (const uLimpa of urlsPdfJson) {
                  const cdU = extrairCdDoc(uLimpa);
                  const exU = obterMetaDoc(uLimpa, cdU);
                  // Só vincula elLink do card clicado quando há exatamente 1 URL na resposta (evita colar 10 PDFs de catálogo no mesmo card!)
                  const jbCtxFresco = !!(jbDocCtx && urlsPdfJson.length === 1 && (Date.now() - (jbDocCtx.ts || 0) < 2500));
                  const podeVincularCard = jbCtxFresco && (ehSoSignedUrl || !exU);
                  let infoAssinada;
                  if (catPorId && catPorId.tituloOficial) {
                    infoAssinada = {
                      url: uLimpa,
                      pdfUrl: uLimpa,
                      cdDoc: cdU || catPorId.cdDoc,
                      titulo: catPorId.titulo,
                      data: catPorId.data,
                      tituloOficial: true,
                      elLink: podeVincularCard ? jbDocCtx.elLink : (catPorId.elLink || null),
                      elLinha: podeVincularCard ? jbDocCtx.elLinha : (catPorId.elLinha || null)
                    };
                  } else if (exU && exU.tituloOficial) {
                    infoAssinada = { url: uLimpa, pdfUrl: uLimpa, cdDoc: cdU, elLink: podeVincularCard ? jbDocCtx.elLink : null, elLinha: podeVincularCard ? jbDocCtx.elLinha : null };
                  } else if (podeVincularCard) {
                    infoAssinada = Object.assign({ url: uLimpa, pdfUrl: uLimpa, cdDoc: cdU }, jbDocCtx);
                  } else {
                    infoAssinada = { url: uLimpa, pdfUrl: uLimpa, cdDoc: cdU, titulo: 'Peça / Documento' };
                  }
                  const metaAssinada = registrarMetaDoc(infoAssinada);
                  if (gqlAttId && urlsPdfJson.length === 1 && metaAssinada) catalogoJbIds.set(gqlAttId, metaAssinada);
                  lerAnexo(uLimpa, 0, metaAssinada).then(agendarUI);
                }
              }
            }
          }

          // SignedUrl e lista pura de anexos são metadados de URL — não devem poluir textosLidos nem extrair dados cadastrais
          if (ehSoSignedUrl || (gqlOps.length > 0 && gqlOps.every((op) => /attachments|signedurl/i.test(op))) || /MovimentacaoArquivo\?[^#]*AJAX=ajax/i.test(d.url || '')) {
            return;
          }

          texto = P.jsonTexto(d.texto);
          // Decodifica tags HTML se o JSON trouxer o ato em HTML escapado (comum no TJRJ Angular)
          if (/<(?:p|div|span|br|table|html|body)\b/i.test(texto)) {
            texto = htmlParaTexto(new DOMParser().parseFromString(texto, 'text/html'));
          }
          // PJe 2.x (ex.: TJRN API REST): ao detectar page=0 de /movimentacoes ou /documentos, busca as páginas restantes via pool limitar()
          const mPjeApi = /^https?:\/\/[^/]*pje[^/]*\/v\d+\/processos\/([^/?#]+)\/(movimentacoes|documentos)\?page=0\b/i.exec(d.url || '');
          if (mPjeApi && !pjeApiPaginado.has(mPjeApi[0])) {
            pjeApiPaginado.add(mPjeApi[0]);
            if (mPjeApi[2] === 'movimentacoes') extrairMovsJsonApi(d.texto, 'Movimentação PJe');
            try {
              const parsedPje = JSON.parse(d.texto);
              const totPag = Math.min(15, Number(parsedPje.totalPages || parsedPje.totalPaginas || 0));
              if (totPag > 1) {
                document.__izanagiPjeApiAtiva = true;
                for (let pg = 1; pg < totPag; pg++) {
                  const uPg = d.url.replace(/([?&])page=0\b/i, '$1page=' + pg);
                  if (!pjeApiPaginado.has(uPg)) {
                    pjeApiPaginado.add(uPg);
                    const sidPje = sessaoId;
                    limitar(() => baixar(uPg)).then((rPg) => {
                      if (!rPg || sidPje !== sessaoId) return;
                      const rawPg = decodificar(rPg.buf, rPg.ct);
                      if (mPjeApi[2] === 'movimentacoes') extrairMovsJsonApi(rawPg, 'Movimentação PJe');
                      const txtPg = P.jsonTexto(rawPg);
                      if (txtPg && txtPg.length > 40) entregar(txtPg, 'net', { url: uPg, rotulo: `PJe API (${mPjeApi[2]} pág. ${pg + 1})` });
                    }).catch(() => {});
                  }
                }
              }
            } catch (e) {}
          }
        } else if (/html/i.test(d.ct || '') || (/(?:ajaxUtils\.do|MovimentacaoArquivo\?[^#]*AJAX=ajax)/i.test(d.url || '') && /<a\b/i.test(d.texto || ''))) {
          // Ignora HTML do shell/visualizador da Pasta Digital e-SAJ (evita poluir textosLidos/Velvet com "Capa / Tela: 2152 chars" ao clicar em movimentações)
          if (/\/pastadigital\/(?:abrirDocumentoEdt|abrirPastaDigital)\.do|\/abrirDocumentoVinculadoMovimentacao\.do/i.test(d.url || '')) return;
          const docNet = new DOMParser().parseFromString(d.texto, 'text/html');
          if (/(?:ajaxUtils\.do|MovimentacaoArquivo\?[^#]*AJAX=ajax)/i.test(d.url || '') && (opts.autoAnexos || forcarLeituraLista)) {
            const movCtx = document.__izanagiProjudiMovAtual || null;
            docNet.querySelectorAll('a[href], a[onclick]').forEach((elA) => {
              const rawH = (elA.getAttribute('href') || '').trim();
              const rawOc = (elA.getAttribute('onclick') || '').trim();
              const txA = compactar(textoDe(elA)).slice(0, 100);
              if (/^(?:fechar|voltar|imprimir|excluir|inv[aá]lido|copiar)$/i.test(txA)) return;
              let uArq = null;
              if (rawH && !/^(?:javascript:|#|mailto:)/i.test(rawH)) {
                try { uArq = new URL(rawH, location.href).href; } catch (e) {}
              }
              if (!uArq && rawOc && adapterAtivo && typeof adapterAtivo.extrairUrlDeOnclick === 'function') {
                uArq = adapterAtivo.extrairUrlDeOnclick(rawOc, location);
              }
              if (!uArq || ESTATICO.test(uArq) || /ajaxUtils\.do|include_common\.html/i.test(uArq)) return;
              if (!opts.incluirIntimacoes && ehSensivel(uArq + ' ' + txA)) return;
              if (/(?:arquivo|documento|download|visualizar|movimentacao|peca|pdf|_tj=)/i.test(uArq)) {
                const metaProj = registrarMetaDoc({
                  url: uArq,
                  pdfUrl: uArq,
                  titulo: txA || (movCtx && movCtx.titulo) || 'Anexo Projudi',
                  data: (movCtx && movCtx.data) || null,
                  elLinha: (movCtx && movCtx.elLinha) || null
                });
                lerAnexo(uArq, 0, metaProj).then(agendarUI);
              }
            });
          }
          texto = htmlParaTexto(docNet);
        }
        else texto = d.texto;
        const ehDocApiRest = /\/documentos\/[^/?#]+|\/documento\/[^/?#]+|\/pecas\/[^/?#]+/i.test(d.url || '');
        const ehAnexoReal = !ehGraphqlMeta && (cdDoc || ehDocApiRest || (docAtivoCtx && texto.length > 150));
        const metaTjrjNet = (ehAnexoReal && docAtivoCtx)
          ? registrarMetaDoc(Object.assign({ url: d.url, pdfUrl: d.url }, docAtivoCtx))
          : metaNet;
        entregar(texto, ehAnexoReal ? 'anexo' : 'net', metaTjrjNet);
      } else if (d.tipo === 'PING_HOST' && IS_TOP && EH_JANELA_TOPO && ev.source && ev.source !== window && ehOriginConfiavel(ev.origin)) {
        try { ev.source.postMessage({ __izanagi: true, tipo: 'PONG_HOST' }, ev.origin); } catch (e) {}
      } else if (d.tipo === 'PONG_HOST' && !EH_JANELA_TOPO && ev.source && ev.source !== window && ehOriginConfiavel(ev.origin)) {
        const veioDoTopo = ev.source === window.top;
        const irmaoMaior = !veioDoTopo && typeof d.area === 'number' && d.area > ((window.innerWidth || 0) * (window.innerHeight || 0));
        if (veioDoTopo || irmaoMaior) {
          if (veioDoTopo) { topTemHost = true; pingCrossOriginConcluido = true; }
          if (IS_TOP) {
            desativarModoHost();
            varrer(false);
          }
        }
      } else if (d.tipo === 'TEXTO' && IS_TOP && filhoDoTop(ev.source) && ehOriginConfiavel(ev.origin)) {
        const txtFilho = String(d.texto || '');
        // Em portais com iframe (ex.: TJSE, TJRS), a URL do topo não muda quando o usuário abre outro processo dentro do iframe
        if ((d.origem === 'tela' || d.origem === 'net') && !P.acharProcesso(safeDecode(location.href))) {
          const cnjFilho = P.acharProcesso(txtFilho.slice(0, 15000));
          if (cnjFilho && processo && cnjFilho !== processo) {
            resetar();
            processo = cnjFilho;
          }
        }
        ingerir(txtFilho, d.origem === 'pdf' ? 'pdf' : d.origem === 'anexo' ? 'anexo' : d.origem === 'tela' ? 'tela' : d.origem === 'mov' ? 'mov' : 'net', d.meta || null);
      } else if (d.tipo === 'OCR_ESCANEADO' && IS_TOP && filhoDoTop(ev.source) && ehOriginConfiavel(ev.origin) && d.info) {
        registrarPdfEscaneado(d.info, d.info.pags || 0, !!d.info.parcial, null, d.info.pagsEscaneadas);
        agendarUI();
      } else if (d.tipo === 'MOVS' && IS_TOP && filhoDoTop(ev.source) && ehOriginConfiavel(ev.origin) && Array.isArray(d.movs)) {
        d.movs.slice(0, 3000).forEach((m) => {
          if (movsRemotas.size < MAX_MOVS_REMOTAS && m && typeof m.texto === 'string') {
            const pdfSafe = m.pdfUrl && ehUrlSegura(m.pdfUrl) ? m.pdfUrl : null;
            movsRemotas.set(m.texto, { texto: m.texto, pdfUrl: pdfSafe, cdDoc: m.cdDoc || null, rotulo: m.rotulo || 'Movimentação', sensivel: !!m.sensivel });
          }
        });
        stats.movs = movsLocais.length + movsRemotas.size;
        agendarUI();
      } else if (d.tipo === 'RESCAN' && (ev.source === window.parent || ev.source === window.top) && ehOriginConfiavel(ev.origin)) {
        varrer(true);
      } else if (d.tipo === 'PARAR' && !IS_TOP && (ev.source === window.parent || ev.source === window.top) && ehOriginConfiavel(ev.origin)) {
        pararVarredura();
      } else if (d.tipo === 'RESET' && !IS_TOP && (ev.source === window.parent || ev.source === window.top) && ehOriginConfiavel(ev.origin)) {
        resetar();
      } else if (d.tipo === 'IR_PARA_CARTA' && !IS_TOP && (ev.source === window.parent || ev.source === window.top) && ehOriginConfiavel(ev.origin) && d.fonte) {
        irParaCarta(d.fonte, !!d.abrir);
      } else if (d.tipo === 'DIAG_FRAME_REQ' && !IS_TOP && (ev.source === window.parent || ev.source === window.top) && ehOriginConfiavel(ev.origin) && d.diagId) {
        (async () => {
          try {
            const adF = A.detectarAdapter(location, document);
            const docsF = documentosAcessiveis();
            const anexosF = coletarAnexos();
            const diagMainF = await obterLogRedeMain();
            const interF = docsF.reduce((acc, dItem) => acc + (dItem && dItem.querySelectorAll ? dItem.querySelectorAll(SEL_INTERATIVOS_DIAG).length : 0), 0);
            const domF = coletarResumoDomDiag(docsF);
            const payloadF = {
              url: `${location.origin}${location.pathname}`,
              adapter: `${adF.nome} (${adF.id}) | Suporta interativos: ${typeof adF.lerAnexosInterativos === 'function' ? 'sim' : 'não'}`,
              movsLocais: movsLocais.length,
              anexosTotal: anexosF.length,
              anexosAmostra: anexosF.slice(0, 6).map((a) => `${redigir(a.url)} (${(a.meta && a.meta.titulo) || 'sem título'})`),
              interativos: interF,
              logRede: (diagMainF.log || []).slice(-15),
              gql: (diagMainF.gql || []).slice(0, 5),
              tabelas: domF.tabelasInfo,
              shadowHostDesc: domF.shadowHostDesc,
              links: domF.linksLinhas
            };
            ev.source.postMessage({ __izanagi: true, tipo: 'DIAG_FRAME_RESP', diagId: d.diagId, payload: payloadF }, ev.origin);
          } catch (e) {}
        })();
      } else if (d.tipo === 'TOGGLE_TOP' && IS_TOP && filhoDoTop(ev.source) && ehOriginConfiavel(ev.origin)) {
        criarPainel();
        alternarPainel();
      }
    } catch (e) {}
  });
  // Sinaliza ao interceptor.js (MAIN) que content.js já registrou o listener e pode drenar a fila inicial
  try { window.postMessage({ __izanagi: true, tipo: 'CONTENT_READY' }, TARGET_ORIGIN_LOCAL); } catch (e) {}

  // ---------------------------------------------------------------- observador de mudanças (também lê anexos novos carregados por rolagem no PJe)
  const novosNos = new Set();
  let obsTimer = null;
  const observer = new MutationObserver((mutacoes) => {
    for (const m of mutacoes) {
      if (ehNosso(m.target)) continue;
      m.addedNodes.forEach((n) => { if (novosNos.size <= 220 && n.nodeType === 1 && !ehNosso(n)) novosNos.add(n); });
    }
    if (novosNos.size && !obsTimer) obsTimer = setTimeout(processarNovos, 700);
  });
  document.__izanagiOnPaginacaoFim = () => {
    novosNos.clear();
    if (obsTimer) { clearTimeout(obsTimer); obsTimer = null; }
    varrer(false);
  };
  document.__izanagiOnOcupadoChange = (ocupado) => {
    atualizarBtnParar();
    if (!IS_TOP || !ui.status) return;
    if (ocupado) {
      if (/^(?:Status:\s*pronto|Varredura interrompida)/i.test(ui.status.textContent || '')) {
        setStatus('Varrendo movimentações/anexos…');
      }
    } else if (!temAtividadeAtiva() && ui.status.textContent === 'Varrendo movimentações/anexos…') {
      setStatus('Status: pronto.');
      agendarUI();
    }
  };

  function processarNovos() {
    obsTimer = null;
    if (IS_TOP) verificarProcesso();
    if (IS_TOP && (ehPaginaDeLista() || ehWrapperIframeTribunal() || ehTjmtRetorno())) { novosNos.clear(); return; }
    // Enquanto a paginação automática do TJSP está clicando em "Mais", aguarda o lote final para não travar o DOM
    if (document.__izanagiPaginando || document.__izanagiOcupado) {
      obsTimer = setTimeout(processarNovos, 200);
      return;
    }
    const nos = Array.from(novosNos);
    novosNos.clear();
    if (nos.length > 200) { varrer(false); return; }
    nos.forEach((n) => {
      if (!n.isConnected || (n.closest && n.closest(SELETOR_CHROME_SITE))) return;
      const t = textoDe(n);
      if (t.length > 10) entregar(t, 'tela', { rotulo: 'Capa / Tela do processo' });
    });
    coletarMovimentacoes();
    if (opts.autoAnexos && !EH_TRABALHISTA) lerAnexosDaPagina(MAX_AUTO);
    reaplicarBadgesPendentes();
  }

  // ---------------------------------------------------------------- busca
  function regexToleranteAcento(alvoNorm) {
    const mapa = { a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]', u: '[uúùûü]', c: '[cç]', n: '[nñ]' };
    return String(alvoNorm || '').split('').map((ch) => {
      if (/\s/.test(ch)) return '\\s+';
      if (mapa[ch]) return mapa[ch];
      return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
  }

  function extrairTrechoBusca(fonte, alvoNorm, termoLen, raio, normPre) {
    raio = raio || 70;
    const raw = String(fonte || '');
    const norm = typeof normPre === 'string' ? normPre : P.normalizar(raw);
    const pos = norm.indexOf(alvoNorm);
    if (pos < 0) return '';
    // Mapeia o índice normalizado de volta para o texto original preservando acentos e quebras
    let idxReal = -1;
    try {
      const m = new RegExp(regexToleranteAcento(alvoNorm), 'i').exec(raw);
      if (m) idxReal = m.index;
    } catch (e) {}
    if (idxReal < 0) {
      const ratio = norm.length > 0 ? (pos / norm.length) : 0;
      idxReal = Math.floor(ratio * raw.length);
    }
    return compactar(raw.slice(Math.max(0, idxReal - raio), idxReal + termoLen + raio + 40));
  }

  function destacarTermoNodes(texto, alvoNorm) {
    const s = String(texto || '');
    if (!alvoNorm || alvoNorm.length < 2) return [s];
    try {
      const re = new RegExp(regexToleranteAcento(alvoNorm), 'gi');
      const out = [];
      let ult = 0, m, hits = 0;
      while ((m = re.exec(s)) && hits < 12) {
        if (m[0].length === 0) { re.lastIndex++; continue; }
        if (m.index > ult) out.push(s.slice(ult, m.index));
        out.push(h('mark', { class: 'izanagi-mark' }, m[0]));
        ult = m.index + m[0].length;
        hits++;
      }
      if (ult < s.length) out.push(s.slice(ult));
      return out.length ? out : [s];
    } catch (e) {
      return [s];
    }
  }

  async function buscar(termo) {
    if (!termo) return;
    const alvo = P.normalizar(termo);
    if (ui.resultsBox) ui.resultsBox.hidden = false;
    if (!alvo) {
      ui.results.textContent = 'Digite letras ou números para pesquisar.';
      setStatus('Termo de busca inválido.');
      return;
    }
    const id = ++buscaId;
    documentosAcessiveis().forEach((dIt) => dIt.querySelectorAll('.izanagi-highlight').forEach((e) => e.classList.remove('izanagi-highlight')));
    ui.results.textContent = '';
    setStatus('Iniciando varredura…');
    coletarMovimentacoes();
    let itens = movsLocais.concat(Array.from(movsRemotas.values()));
    // Inclui também o topo/capa da página para não perder nomes de partes, juiz ou dados fora das movimentações
    const textoCapa = compactar(textoDe(document.body)).slice(0, 12000);
    if (textoCapa.length > 20) {
      itens = [{ texto: textoCapa, pdfUrl: null, element: null, sensivel: false, rotulo: 'Capa / Dados do Processo' }].concat(itens);
    }

    let feitos = 0, ignorados = 0;
    const textos = await Promise.all(itens.map(async (m) => {
      let t = '';
      if (m.pdfUrl) {
        if (!opts.incluirIntimacoes && m.sensivel) ignorados++;
        else t = await lerAnexo(m.pdfUrl, 0, obterMetaDoc(m.pdfUrl, m.cdDoc));
      }
      if (id === buscaId) setStatus(`Analisando ${++feitos}/${itens.length}…`);
      return t;
    }));
    if (id !== buscaId) return;

    let achados = 0;
    itens.forEach((m, i) => {
      const normT = P.normalizar(m.texto);
      const nT = normT.indexOf(alvo);
      const normP = textos[i] ? P.normalizar(textos[i]) : '';
      const nP = normP ? normP.indexOf(alvo) : -1;
      if (nT < 0 && nP < 0) return;
      achados++;
      if (m.element) m.element.classList.add('izanagi-highlight');
      const noPdf = nP >= 0;
      const fonte = noPdf ? textos[i] : m.texto;
      const normFonte = noPdf ? normP : normT;
      const trecho = extrairTrechoBusca(fonte, alvo, termo.length, 65, normFonte);
      const trechoLongo = extrairTrechoBusca(fonte, alvo, termo.length, 220, normFonte);
      const d = obterMetaDoc(m.pdfUrl, m.cdDoc);
      const nomeCarta = (d && montarRotuloFonte(d, 'pdf')) || m.rotulo || 'Movimentação';
      const hrefPdfSafe = (!d || d.lido) ? obterUrlAberturaDoc(d, { url: m.pdfUrl, pdfUrl: d && d.pdfUrl, cdDoc: m.cdDoc }) : null;

      const card = h('div', {
        class: 'jr-card',
        onclick: () => irParaCarta({ url: m.pdfUrl, pdfUrl: d && d.pdfUrl, cdDoc: m.cdDoc, rotulo: nomeCarta, elLinha: m.element, valor: termo, ctx: trecho })
      },
        h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px' },
          h('span', { class: 'izanagi-badge ' + (noPdf ? 'badge-cpf' : 'badge-mae') }, noPdf ? '📄 MATCH NA CARTA/PDF' : '📌 MATCH NA MOVIMENTAÇÃO'),
          h('span', { class: 'jr-muted', style: 'font-weight:600;color:var(--accent-gold)' }, nomeCarta)),
        h('div', { style: 'margin:4px 0' }, '…', ...destacarTermoNodes(trecho, alvo), '…'),
        trechoLongo.length > trecho.length + 25 ? h('details', { class: 'izanagi-esc-det', onclick: (e) => e.stopPropagation() },
          h('summary', null, 'Ver contexto ampliado'),
          h('div', { style: 'margin-top:4px;line-height:1.4;color:#e2e8f0' }, '…', ...destacarTermoNodes(trechoLongo, alvo), '…')) : null,
        h('div', { style: 'display:flex;gap:8px;margin-top:4px' },
          h('a', {
            href: '#',
            onclick: (e) => { e.preventDefault(); e.stopPropagation(); irParaCarta({ url: m.pdfUrl, pdfUrl: d && d.pdfUrl, cdDoc: m.cdDoc, rotulo: nomeCarta, elLinha: m.element, valor: termo, ctx: trecho }); }
          }, ehAbaPdfDireto() ? '📄 Ir para a página no PDF' : '🎯 Ir para a linha na página'),
          hrefPdfSafe ? h('a', {
            href: hrefPdfSafe,
            target: '_blank',
            rel: 'noopener',
            onclick: (e) => e.stopPropagation()
          }, '↗ Abrir PDF direto') : null));
      ui.results.append(card);
    });
    // Busca instantânea complementar no índice em memória `textosLidos` (deduplicada por URL, cdDoc e hash de texto efetivamente lido)
    const urlsJaBuscadas = new Set();
    const cdDocsJaBuscados = new Set();
    itens.forEach((m, i) => {
      if (textos[i] && textos[i].length > 0) {
        if (m.pdfUrl) urlsJaBuscadas.add(m.pdfUrl);
        if (m.cdDoc) cdDocsJaBuscados.add(m.cdDoc);
      }
    });
    const hashesJaBuscados = new Set(textos.filter(Boolean).map((tx) => P.hashTexto(tx)));
    for (const docLido of textosLidos.values()) {
      if (docLido.url && urlsJaBuscadas.has(docLido.url)) continue;
      if (docLido.pdfUrl && urlsJaBuscadas.has(docLido.pdfUrl)) continue;
      if (docLido.cdDoc && cdDocsJaBuscados.has(docLido.cdDoc)) continue;
      if (docLido.hash && hashesJaBuscados.has(docLido.hash)) continue;
      const normDocLido = P.normalizar(docLido.texto);
      const posMem = normDocLido.indexOf(alvo);
      if (posMem < 0) continue;
      achados++;
      const trechoMem = extrairTrechoBusca(docLido.texto, alvo, termo.length, 65, normDocLido);
      const trechoMemLongo = extrairTrechoBusca(docLido.texto, alvo, termo.length, 220, normDocLido);
      const dMem = obterMetaDoc(docLido.url || docLido.pdfUrl, docLido.cdDoc);
      const pdfMemSafe = (!dMem || dMem.lido) ? obterUrlAberturaDoc(dMem, docLido) : null;
      const cardMem = h('div', {
        class: 'jr-card',
        onclick: () => irParaCarta({ url: docLido.url, pdfUrl: docLido.pdfUrl, cdDoc: docLido.cdDoc, rotulo: docLido.rotulo, elLinha: docLido.elLinha, valor: termo, ctx: trechoMem })
      },
        h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px' },
          h('span', { class: 'izanagi-badge badge-cpf' }, '⚡ MATCH NO PDF LIDO'),
          h('span', { class: 'jr-muted', style: 'font-weight:600;color:var(--accent-gold)' }, docLido.rotulo || 'Documento')),
        h('div', { style: 'margin:4px 0' }, '…', ...destacarTermoNodes(trechoMem, alvo), '…'),
        trechoMemLongo.length > trechoMem.length + 25 ? h('details', { class: 'izanagi-esc-det', onclick: (e) => e.stopPropagation() },
          h('summary', null, 'Ver contexto ampliado'),
          h('div', { style: 'margin-top:4px;line-height:1.4;color:#e2e8f0' }, '…', ...destacarTermoNodes(trechoMemLongo, alvo), '…')) : null,
        h('div', { style: 'display:flex;gap:8px;margin-top:4px' },
          h('a', {
            href: '#',
            onclick: (e) => { e.preventDefault(); e.stopPropagation(); irParaCarta({ url: docLido.url, pdfUrl: docLido.pdfUrl, cdDoc: docLido.cdDoc, rotulo: docLido.rotulo, elLinha: docLido.elLinha, valor: termo, ctx: trechoMem }); }
          }, ehAbaPdfDireto() ? '📄 Ir para a página no PDF' : '🎯 Destacar na página'),
          pdfMemSafe ? h('a', {
            href: pdfMemSafe,
            target: '_blank',
            rel: 'noopener',
            onclick: (e) => e.stopPropagation()
          }, '↗ Abrir PDF direto') : null));
      ui.results.append(cardMem);
    }

    if (!achados) ui.results.textContent = 'Nenhuma correspondência.';
    setStatus(`Concluído: ${achados} correspondência(s).` + (ignorados ? ` ${ignorados} anexo(s) de intimação não foram abertos (ative a opção para incluir).` : ''));
  }

  // ---------------------------------------------------------------- painel (Shadow DOM)
  const CAMPOS = [
    ['cpfs', '🆔', 'CPF'], ['cnpjs', '🏢', 'CNPJ'], ['maes', '👩', 'Nome da mãe'], ['pais', '👨', 'Nome do pai'],
    ['enderecos', '🏠', 'Endereço'], ['telefones', '📞', 'Telefone'], ['emails', '✉️', 'E-mail'],
    ['rgs', '🪪', 'RG'], ['nascimentos', '🎂', 'Nascimento']
  ];

  let toastTimer = null;
  function mostrarToast(msg) {
    if (!ui.toast) return;
    ui.toast.textContent = msg;
    ui.toast.classList.add('visivel');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (ui.toast) ui.toast.classList.remove('visivel');
    }, 1500);
  }

  let statusAutoTimer = null;
  function setStatus(msg) {
    if (!ui.status) return;
    clearTimeout(statusAutoTimer);
    statusAutoTimer = null;
    const txt = String(msg || '').trim();
    ui.status.textContent = txt;
    const ehPronto = !txt || /^Status:\s*pronto\.?$/i.test(txt);
    ui.status.hidden = ehPronto;
    // Mensagens transitórias (feedback de clique/busca/interrupção/limpeza) somem após 5s para não travar avisos reais
    if (!ehPronto && !/^Status:\s/i.test(txt) && /^(?:Dados limpos|Varredura interrompida|Concluído:|✅ OCR concluído|⚠️ OCR |Histórico de vínculos|Destacado na tela|📄 Página|📄 Trecho|Não foi possível|Termo de busca|Carta em segredo)/i.test(txt)) {
      statusAutoTimer = setTimeout(() => {
        statusAutoTimer = null;
        if (ui.status && ui.status.textContent === txt) {
          ui.status.textContent = 'Status: pronto.';
          ui.status.hidden = true;
          agendarUI();
        }
      }, 5000);
    }
  }

  async function copiar(texto, rotulo, btnEl) {
    let copiou = false;
    try {
      await navigator.clipboard.writeText(texto);
      copiou = true;
    } catch (e) {
      const docAlvo = (host && host.ownerDocument) || document;
      const ta = docAlvo.createElement('textarea');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      ta.value = texto;
      (docAlvo.body || document.body).append(ta);
      ta.select();
      try { copiou = !!docAlvo.execCommand('copy'); } catch (e2) {}
      ta.remove();
    }
    if (!copiou) {
      setStatus(`Não foi possível copiar ${rotulo} automaticamente.`);
      return;
    }
    if (btnEl && btnEl.classList) {
      if (!btnEl.dataset.origTxt) btnEl.dataset.origTxt = btnEl.textContent || '⧉';
      btnEl.textContent = btnEl.dataset.origTxt.length > 2 ? '✓ Copiado!' : '✓';
      btnEl.classList.add('copiado');
      clearTimeout(btnEl._copyTimer);
      btnEl._copyTimer = setTimeout(() => {
        if (btnEl.isConnected) {
          btnEl.textContent = btnEl.dataset.origTxt || '⧉';
          btnEl.classList.remove('copiado');
        }
      }, 1100);
    }
    mostrarToast(`✓ ${rotulo} copiado`);
  }

  function gerarResumoCompleto() {
    const base = [P.formatarResumo(repo, processo)];
    if (procPrincipal) {
      base.push(`Processo Principal (${procPrincipal.classeDerivada}): ${procPrincipal.numero}`);
    }
    if (vinculosSessao.length) {
      base.push('Vínculos na sessão: ' + vinculosSessao.map((v) => `${v.cnj}${v.classe ? ' (' + v.classe + ')' : ''} [${v.motivos.join('; ')}]`).join(' | '));
    }
    if (E && escDocs.size > 0) {
      const c = consolidarEscrivao();
      base.push('', '--- Velvet ---');
      base.push('Rascunho: ' + rascunhoEscrivao(c));
      if (c.motivos.size) base.push('Motivo(s): ' + [...c.motivos.keys()].join(' | '));
      if (c.decisoes.length) base.push('Decisões/Situação: ' + c.decisoes.map((x) => x.dc.texto).join(' | '));
      if (c.juizos.size) base.push('Juízo/Vara: ' + [...c.juizos.keys()].join(' | '));
      if (c.apensos.size) base.push('Processos Relacionados: ' + [...c.apensos.values()].map(({ ap }) => `${ap.numero} (${ap.tipo})`).join(' | '));
    }
    return base.join('\n');
  }

  function gerarCSVCompleto() {
    let csv = P.paraCSV(repo, processo);
    if (E && escDocs.size > 0) {
      const c = consolidarEscrivao();
      const escCampo = (s) => {
        let v = String(s == null ? '' : s);
        if (/^[=+\-@]/.test(v)) v = "'" + v;
        return '"' + v.replace(/"/g, '""') + '"';
      };
      const extras = [];
      for (const [m, f] of c.motivos) extras.push(['Motivo (Velvet)', m, f.map((x) => x.rotulo).join(' | '), '', processo || ''].map(escCampo).join(';'));
      for (const { dc, fonte } of c.decisoes) extras.push([`Decisão (${dc.tipo})`, dc.texto, fonte.rotulo || '', '', processo || ''].map(escCampo).join(';'));
      for (const [j, f] of c.juizos) extras.push(['Juízo/Vara', j, f.map((x) => x.rotulo).join(' | '), '', processo || ''].map(escCampo).join(';'));
      for (const { ap, fontes } of c.apensos.values()) extras.push([`Relacionado (${ap.tipo})`, ap.numero, fontes.map((x) => x.rotulo).join(' | '), '', processo || ''].map(escCampo).join(';'));
      if (extras.length) csv += '\r\n' + extras.join('\r\n');
    }
    return csv;
  }

  function baixarCSV() {
    const blob = new Blob([gerarCSVCompleto()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `izanagi-${(processo || 'dados').replace(/\D/g, '') || 'dados'}.csv`, 'data-izanagi-export': '1' });
    ((host && host.ownerDocument && host.ownerDocument.body) || document.body).append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function obterLogRedeMain() {
    return new Promise((resolve) => {
      let resolvido = false;
      const onMsg = (ev) => {
        if (ev.source !== window) return;
        const d = ev.data;
        if (d && d.__izanagi === true && d.tipo === 'DIAG_LOG_RESP') {
          window.removeEventListener('message', onMsg);
          resolvido = true;
          resolve({ log: Array.isArray(d.log) ? d.log : [], gql: Array.isArray(d.gql) ? d.gql : [] });
        }
      };
      window.addEventListener('message', onMsg);
      try { window.postMessage({ __izanagi: true, tipo: 'GET_DIAG_LOG' }, TARGET_ORIGIN_LOCAL); } catch (e) {}
      setTimeout(() => {
        if (!resolvido) {
          window.removeEventListener('message', onMsg);
          resolve({ log: [], gql: [] });
        }
      }, 250);
    });
  }

  const SEL_INTERATIVOS_DIAG = 'em.fa-file-pdf-o, i.fa-file-pdf-o, i.bi-filetype-pdf, [class*="filetype-pdf"], mat-icon, [role="button"], a[href="javascript:void(0)"], a[href="javascript://nop/"], #TabelaArquivos a[onclick], #TabelaArquivos img[onclick], #TabelaArquivos i[onclick], #TabelaArquivos span[onclick], #TabelaArquivos button, #TabelaArquivos input[type="image"], #TabelaArquivos i.fa';

  function coletarResumoDomDiag(docsAlvo) {
    const shadowRoots = [];
    const shadowHostDesc = [];
    const tabelasInfo = [];
    const REG_DATA_TR = /\b\d{2}\/\d{2}\/\d{4}\b/;
    const coletarEstrutura = (raiz) => {
      if (!raiz || !raiz.querySelectorAll) return;
      if (tabelasInfo.length < 8) {
        for (const tbl of raiz.querySelectorAll('table')) {
          if (tabelasInfo.length >= 8) break;
          if (ehNosso(tbl)) continue;
          if (tbl.closest && tbl.closest('header, nav, footer, #izanagi-panel')) continue;
          const idT = tbl.id ? '#' + tbl.id : '';
          const clsT = typeof tbl.className === 'string' && tbl.className.trim()
            ? '.' + tbl.className.trim().split(/\s+/).slice(0, 3).join('.')
            : '';
          const descT = ('table' + idT + clsT).slice(0, 40);
          const trs = tbl.querySelectorAll('tr');
          let comData = 0;
          for (let i = 0; i < trs.length; i++) {
            if (REG_DATA_TR.test(trs[i].textContent || '')) comData++;
          }
          tabelasInfo.push(`  • ${descT} (${trs.length} tr, ${comData} c/ data)`);
        }
      }
      const todosEls = raiz.querySelectorAll('*');
      const lim = Math.min(todosEls.length, 4000);
      for (let i = 0; i < lim; i++) {
        const el = todosEls[i];
        if (!ehNosso(el) && el.shadowRoot && !shadowRoots.includes(el.shadowRoot)) {
          shadowRoots.push(el.shadowRoot);
          const tagH = el.tagName ? el.tagName.toLowerCase() : 'host';
          const idH = el.id ? '#' + el.id : '';
          if (shadowHostDesc.length < 6) shadowHostDesc.push((tagH + idH).slice(0, 40));
          coletarEstrutura(el.shadowRoot);
        }
      }
    };
    for (const dItem of docsAlvo || []) coletarEstrutura(dItem);

    const linksLinhas = [];
    let contLinks = 0;
    const vistosDiag = new Set();
    const IGNORAR_NAV_DIAG = /^(?:in[ií]cio|pesquisar|limpar|voltar|fechar|imprimir|menu|acessibilidade|alto\s+contraste|ajuda|entrar|sair|fazer\s+nova\s+pesquisa|background\s+check\s+jur[ií]dico|como\s+fazer\s+sua\s+consulta|pular\s+para.*|ir\s+(?:direto\s+)?para.*|aumentar\s+fonte|diminuir\s+fonte|libras|intranet|ouvidoria)$/i;
    const EH_REDE_SOCIAL = /(?:facebook|instagram|twitter|youtube|linkedin|flickr|tiktok)\.com|^https?:\/\/x\.com\b/i;
    const raizesBusca = (docsAlvo || []).concat(shadowRoots);
    const registrarElDiag = (el, filtrarNav, prefixo) => {
      if (contLinks >= 25 || !el || ehNosso(el) || vistosDiag.has(el)) return;
      if (filtrarNav && el.closest && el.closest('header, nav, footer, [role="banner"], [role="navigation"], [role="contentinfo"], #menu, .menu, #sidebar, .sidebar, [id*="menuLateral" i], [class*="sidebar" i]')) return;
      const hr = (el.getAttribute('href') || '').trim();
      const oc = (el.getAttribute('onclick') || el.getAttribute('ng-click') || el.getAttribute('data-url') || '').trim();
      const aria = (el.getAttribute('aria-label') || el.getAttribute('title') || '').trim();
      const iconeEl = /^(?:I|EM|SVG|IMG|MAT-ICON)$/.test(el.tagName) ? el : el.querySelector('mat-icon, i, em, svg, img');
      const iconeInfo = iconeEl
        ? (iconeEl.tagName.toLowerCase() === 'mat-icon'
            ? `mat-icon:${compactar(iconeEl.textContent)}`
            : iconeEl.tagName.toLowerCase() === 'img'
              ? `img:${(iconeEl.getAttribute('src') || '').split('/').pop().slice(0, 28)}`
              : (iconeEl.getAttribute('class') || iconeEl.tagName.toLowerCase()).toString().slice(0, 35))
        : '';
      const tx = compactar(textoDe(el) || aria || el.getAttribute('value') || '').slice(0, 60);
      if (!hr && !oc && !tx && !iconeInfo) return;
      if (IGNORAR_NAV_DIAG.test(tx) || /legislacao|resolucao|rescnj/i.test(hr + ' ' + tx)) return;
      if (filtrarNav && hr && (EH_REDE_SOCIAL.test(hr) || IGNORAR_URL_INSTITUCIONAL.test(hr))) return;
      vistosDiag.add(el);
      contLinks++;
      const hrLimpo = (!hr || hr === '#') ? hr : (hr.startsWith('javascript:') ? hr.slice(0, 80) : redigir(hr));
      const ocLimpo = oc.replace(/(ticket|token|senha|cpf|cnpj|CodigoVerificacao)=[^&'"\s)]*/gi, '$1=…').slice(0, 160);
      const clsEl = (el.getAttribute('class') || '').toString().trim().slice(0, 35);
      linksLinhas.push(`  ${prefixo || ''}[${el.tagName.toLowerCase()}${iconeInfo ? ' (' + iconeInfo + ')' : (clsEl ? ' .' + clsEl : '')}] txt="${tx}"${aria && aria !== tx ? ' aria="' + aria.slice(0, 40) + '"' : ''} href="${hrLimpo}"${ocLimpo ? ' act="' + ocLimpo + '"' : ''}`);
    };
    for (const raiz of raizesBusca) {
      if (!raiz || !raiz.querySelectorAll || contLinks >= 15) continue;
      const elsTbl = raiz.querySelectorAll('#TabelaArquivos a, #TabelaArquivos button, #TabelaArquivos input[onclick], #TabelaArquivos input[type="image"], #TabelaArquivos img[onclick], #TabelaArquivos span[onclick], #TabelaArquivos i[onclick], #TabelaArquivos td[onclick], #TabelaArquivos tr[onclick], #TabelaArquivos i.fa, #mov1Grau a, #mov1Grau img[onclick], table.resultTable a, #tabelaTodasMovimentacoes a, #tabelaUltimasMovimentacoes a');
      for (const el of elsTbl) {
        if (contLinks >= 15) break;
        registrarElDiag(el, false, '[tbl] ');
      }
    }
    const coletarLinksAmostra = (filtrarNav) => {
      for (const raiz of raizesBusca) {
        if (!raiz || !raiz.querySelectorAll) continue;
        const els = raiz.querySelectorAll('a[href], a[onclick], a[ng-click], button, [role="button"], input[onclick], [data-url]');
        for (const el of els) {
          if (contLinks >= 25) break;
          registrarElDiag(el, filtrarNav, '');
        }
      }
    };
    coletarLinksAmostra(true);
    if (contLinks === 0) coletarLinksAmostra(false);
    return { tabelasInfo, shadowRoots, shadowHostDesc, linksLinhas };
  }

  async function coletarDiagFramesFilhos() {
    if (!IS_TOP || !document.querySelectorAll('iframe, frame').length) return [];
    return new Promise((resolve) => {
      const diagId = 'df_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      const resps = [];
      const vistosUrl = new Set();
      const onResp = (ev) => {
        const d = ev.data;
        if (!d || d.__izanagi !== true || d.tipo !== 'DIAG_FRAME_RESP' || d.diagId !== diagId) return;
        if (!ehOriginConfiavel(ev.origin) || !d.payload) return;
        const ch = (d.payload.url || '') + '|' + (d.payload.movsLocais || 0);
        if (vistosUrl.has(ch)) return;
        vistosUrl.add(ch);
        resps.push(d.payload);
      };
      window.addEventListener('message', onResp);
      repassarAosFrames('DIAG_FRAME_REQ', { diagId });
      setTimeout(() => {
        window.removeEventListener('message', onResp);
        resolve(resps);
      }, 600);
    });
  }

  async function diagnosticar() {
    if (diagEmAndamento) return;
    diagEmAndamento = true;
    try {
    adapterAtivo = A.detectarAdapter(location, document);
    setStatus('Gerando diagnóstico…');
    const docs = documentosAcessiveis();
    const ehWrapperDiag = IS_TOP && ehWrapperIframeTribunal();
    const anexosTodos = ehWrapperDiag ? [] : coletarAnexos();
    const todos = anexosTodos.slice(0, 4);
    const [diagMain, diagFrames] = await Promise.all([obterLogRedeMain(), coletarDiagFramesFilhos()]);
    const logRede = diagMain.log || [];
    const gqlLog = diagMain.gql || [];

    const interativos = docs.reduce((acc, dItem) => acc + (dItem && dItem.querySelectorAll ? dItem.querySelectorAll(SEL_INTERATIVOS_DIAG).length : 0), 0);
    const totalCampos = P.TIPOS.reduce((acc, t) => acc + P.listar(repo, t).length, 0);

    const linhas = [
      `Izanagi v${VERSAO} — diagnóstico completo`,
      `Sistema (Adapter): ${adapterAtivo.nome} (${adapterAtivo.id}) | Suporta interativos: ${typeof adapterAtivo.lerAnexosInterativos === 'function' ? 'sim' : 'não'}`,
      `Página: ${location.origin}${location.pathname}`,
      `Frames: ${docs.length} acessíveis / ${document.querySelectorAll('iframe, frame').length} no DOM`,
      `Coleta atual: ${stats.movs} movs | ${stats.pdfs} PDFs/docs lidos | ${stats.escaneados} escaneados | ${stats.falhas || 0} falhas | ${totalCampos} dados extraídos`,
      `Anexos por link direto: ${anexosTodos.length} | Gatilhos interativos/ícones na tela: ${interativos} | Intimações: ${opts.incluirIntimacoes ? 'ligada' : 'desligada'}`,
      `Cache de URLs: ${cache.size} | Payloads JSON/GraphQL: ${jsonPayloadsCount} (${urlsPdfJsonSessao.size} URLs PDF) | Docs Velvet: ${escDocs.size}`,
      `Processo detectado: ${processo || '(nenhum)'} | Página de lista: ${ehPaginaDeLista() ? 'sim' : 'não'}${ehWrapperDiag ? ' | Wrapper iframe: sim' : ''} | Classe: ${fpSessao.classe || '—'}`,
      `Digital da sessão: ${fpSessao.bos.size} BO(s), ${fpSessao.ips.size} IP(s), ${fpSessao.reus.size} réu(s), ${fpSessao.datasMovs.size} datas mov., ${fpSessao.cnjsCitados.size} CNJ(s) citado(s) | Vínculos ativos: ${vinculosSessao.length}`,
      ''
    ];
    try {
      const diagSess = await new Promise((res) => {
        chrome.runtime.sendMessage({ acao: 'VINCULOS_DIAG' }, (r) => res(chrome.runtime.lastError ? null : r));
      });
      if (diagSess && diagSess.ok) {
        linhas.push(`Memória de Sessão (chrome.storage.session): ${diagSess.total} processo(s) salvo(s)`);
        (diagSess.itens || []).slice(0, 8).forEach((it) => {
          linhas.push(`  • ${it.cnj} [${it.classe || 'sem classe'}] BO:${it.bos} IP:${it.ips} Réus:${it.reus} CPFs:${it.cpfs} Datas:${it.datas} Cit:${it.citados}`);
        });
        linhas.push('');
      }
    } catch (e) {}

    if (stats.urlsFalhas && stats.urlsFalhas.length) {
      linhas.push(`URLs com falha de download (${stats.urlsFalhas.length}):`);
      stats.urlsFalhas.forEach((u) => linhas.push(`  ! ${u}`));
      linhas.push('');
    }

    docs.forEach((dItem, idx) => {
      try {
        const uFrame = (dItem.defaultView && dItem.defaultView.location && dItem.defaultView.location.href) || '';
        linhas.push(`Frame [${idx}] (acessível): ${redigir(uFrame)} (título: "${compactar(dItem.title).slice(0, 50)}")`);
      } catch (e) {}
    });
    document.querySelectorAll('iframe[src], frame[src]').forEach((ifr, idx) => {
      const src = ifr.getAttribute('src') || '';
      if (src && !/^(?:about:|javascript:|data:)/i.test(src)) {
        linhas.push(`Iframe DOM [${idx}]: ${redigir(src)}`);
      }
    });
    linhas.push('');

    if (logRede.length) {
      linhas.push(`Telemetria de Rede / Popups / Blobs (últimos ${logRede.length} eventos):`);
      logRede.slice(-15).forEach((ev) => {
        linhas.push(`  [${ev.ts}] ${ev.tipo}: ${ev.detalhe}`);
      });
      linhas.push('');
    }

    if (gqlLog.length) {
      linhas.push(`Amostra GraphQL / Apollo Batch capturada (${gqlLog.length} operações):`);
      gqlLog.forEach((g) => {
        linhas.push(`  [${g.ts}] op="${g.op}" (${g.modo}${g.persisted ? ', persisted' : ''}${g.temUrlPdf ? ', TEM_URL_PDF!' : ''}) url=${g.url}`);
        if (g.vars) linhas.push(`    vars: ${JSON.stringify(g.vars).slice(0, 220)}`);
        if (g.query) linhas.push(`    query: ${g.query}`);
        if (g.respShape) linhas.push(`    resp: ${JSON.stringify(g.respShape).slice(0, 260)}`);
      });
      linhas.push('');
    }

    if (pdfsEscaneados.size) {
      linhas.push(`OCR / PDFs escaneados (${pdfsEscaneados.size}):`);
      Array.from(pdfsEscaneados.values()).slice(0, 15).forEach((it) => {
        const infoPags = (it.pagsEscaneadas && it.pagsEscaneadas.length) ? ` págs:[${it.pagsEscaneadas.slice(0, 8).join(',')}${it.pagsEscaneadas.length > 8 ? '…' : ''}]` : '';
        linhas.push(`  • ${it.titulo} (${it.pags}p${infoPags}) | status=${it.status}${it.chars ? ' | chars=' + it.chars : ''}${it.erro ? ' | erro="' + it.erro + '"' : ''} | mem=${it.bytes ? Math.round(it.bytes.byteLength / 1024) + 'KB' : 'url'}`);
      });
      if (ocrDiagLog.length) {
        linhas.push(`Log de etapas do OCR (${ocrDiagLog.length}):`);
        ocrDiagLog.forEach((l) => linhas.push('  ' + l));
      }
      linhas.push('');
    }

    if (textosLidos.size) {
      linhas.push(`Textos lidos em memória (${textosLidos.size}):`);
      Array.from(textosLidos.values()).slice(0, 15).forEach((tx) => {
        linhas.push(`  • ${tx.rotulo || 'Documento'}: ${(tx.texto || '').length} chars`);
      });
      linhas.push('');
    }

    for (const a of todos) {
      linhas.push(`URL Anexo: ${redigir(a.url)} (${(a.meta && a.meta.titulo) || 'sem título'})`);
      if (a.sensivel && !opts.incluirIntimacoes) { linhas.push('  -> ignorado (link com validação de intimação; ligue a opção para testar)', ''); continue; }
      try {
        const r = await baixar(a.url);
        if (!r) { linhas.push('  falha ao baixar URL', ''); continue; }
        const buf = r.buf;
        const ct = r.ct;
        const base = r.url || a.url;
        const bytesLen = buf.byteLength;
        const isPdf = ehPDF(buf, ct);
        const isRtf = !isPdf && ehRTF(buf);
        const detPdf = {};
        const txtDireto = isPdf
          ? await pdfParaTexto(buf, null, { silencioso: true, detalhe: detPdf })
          : (isRtf ? rtfParaTexto(buf) : null);
        const hdrHex = (!isPdf && !isRtf && bytesLen >= 4)
          ? ' hdr=' + Array.from(new Uint8Array(buf, 0, Math.min(8, bytesLen))).map((x) => x.toString(16).padStart(2, '0')).join('')
          : '';
        const offInfo = isPdf ? (() => { const o = acharOffsetPdf(buf, 16384); return o > 0 ? ` off=${o}` : ''; })() : '';
        linhas.push(`  status 200${r.redirected ? ' (redirecionado para ' + redigir(base) + ')' : ''}, ${ct}, ${bytesLen} bytes, ${isRtf ? `RTF: sim (texto=${txtDireto.length} chars)` : `PDF: ${isPdf ? 'sim' + offInfo + ' (pags=' + (detPdf.pags || '?') + ' [' + (detPdf.amostraPags || '') + '], texto=' + (txtDireto ? txtDireto.length : 0) + ' chars)' : 'não' + hdrHex}`}`);
        if (!isPdf && !isRtf) {
          const html = decodificar(buf, ct);
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const resAdapter = await A.resolverHtmlPorAdapter({
            adapter: adapterAtivo,
            doc,
            html,
            urlOriginal: a.url,
            urlFinal: base,
            baixar,
            decodificar,
            registrarMetaDoc,
            obterMetaDoc
          });
          if (resAdapter && resAdapter.urls && resAdapter.urls.length) {
            linhas.push(`  urls resolvidas pelo Adapter (${resAdapter.urls.length}):`);
            for (const uPd of resAdapter.urls.slice(0, 3)) {
              linhas.push(`    -> ${redigir(uPd)}`);
              try {
                const errPd = { lerCorpoErro: true };
                const rPd = await baixar(uPd, errPd);
                if (rPd) {
                  const bytesPd = rPd.buf.byteLength;
                  const ehPdfPd = ehPDF(rPd.buf);
                  const ehRtfPd = !ehPdfPd && ehRTF(rPd.buf);
                  const txtPdf = ehPdfPd
                    ? await pdfParaTexto(rPd.buf, null, { silencioso: true })
                    : (ehRtfPd ? rtfParaTexto(rPd.buf) : '');
                  linhas.push(`       status 200, ${rPd.ct}, ${bytesPd} bytes, ${ehRtfPd ? 'RTF: SIM!' : `PDF: ${ehPdfPd ? 'SIM!' : 'não'}`}, texto extraído: ${txtPdf.length} chars`);
                } else {
                  const detErr = [
                    errPd.motivo || 'erro',
                    errPd.ct || '',
                    errPd.redirecionado ? `redir=${redigir(errPd.redirecionado)}` : '',
                    errPd.trecho ? `corpo="${errPd.trecho}"` : ''
                  ].filter(Boolean).join(', ');
                  linhas.push(`       falha ao baixar endpoint do PDF (${detErr})`);
                  if (/\/pastadigital\/getPDF\.do\?/i.test(uPd)) {
                    const uRtfFallback = uPd.replace(/\/pastadigital\/getPDF\.do\?/i, '/pastadigital/getRTF.do?');
                    const errRtf = { lerCorpoErro: true };
                    const rRtfDiag = await baixar(uRtfFallback, errRtf);
                    if (rRtfDiag) {
                      const ehRtfFb = ehRTF(rRtfDiag.buf);
                      const ehPdfFb = !ehRtfFb && ehPDF(rRtfDiag.buf);
                      const txtFb = ehRtfFb ? rtfParaTexto(rRtfDiag.buf) : (ehPdfFb ? await pdfParaTexto(rRtfDiag.buf, null, { silencioso: true }) : '');
                      linhas.push(`       fallback getRTF.do -> status 200, ${rRtfDiag.ct}, ${rRtfDiag.buf.byteLength} bytes, ${ehRtfFb ? 'RTF: SIM!' : (ehPdfFb ? 'PDF: SIM!' : 'RTF: não')}, texto extraído: ${txtFb.length} chars`);
                    } else {
                      const detRtf = [errRtf.motivo || 'erro', errRtf.ct || '', errRtf.trecho ? `corpo="${errRtf.trecho}"` : ''].filter(Boolean).join(', ');
                      linhas.push(`       fallback getRTF.do -> falhou (${detRtf})`);
                    }
                  }
                }
              } catch (ePd) {
                linhas.push('       erro: ' + (ePd && ePd.message));
              }
            }
          }
        }
      } catch (e) {
        linhas.push('  erro: ' + (e && e.message));
      }
      linhas.push('');
    }

    if (!(ehWrapperDiag && diagFrames && diagFrames.length > 0)) {
      const domTop = coletarResumoDomDiag(docs);
      if (domTop.tabelasInfo.length) {
        linhas.push(`Tabelas no conteúdo (${domTop.tabelasInfo.length}):`);
        linhas.push(...domTop.tabelasInfo);
        linhas.push('');
      }
      if (domTop.shadowRoots.length) {
        linhas.push(`Shadow DOM detectado: ${domTop.shadowRoots.length} host(s) (${domTop.shadowHostDesc.join(', ')})`);
        linhas.push('');
      }
      linhas.push('Amostra de gatilhos/links relevantes no DOM (até 25):');
      linhas.push(...domTop.linksLinhas);
    }

    if (diagFrames && diagFrames.length > 0) {
      for (const fr of diagFrames) {
        linhas.push('');
        linhas.push(`=== Iframe Interno: ${fr.url || '(sem url)'} ===`);
        linhas.push(`Adapter: ${fr.adapter || '—'}`);
        linhas.push(`Anexos diretos: ${fr.anexosTotal || 0} | Gatilhos interativos: ${fr.interativos || 0} | Movs locais: ${fr.movsLocais || 0}`);
        if (fr.anexosAmostra && fr.anexosAmostra.length) {
          linhas.push(`Amostra de URLs de anexo no iframe (${fr.anexosAmostra.length}):`);
          fr.anexosAmostra.forEach((uA) => linhas.push(`  • ${uA}`));
        }
        if (fr.logRede && fr.logRede.length) {
          linhas.push(`Telemetria de Rede do iframe (últimos ${fr.logRede.length} eventos):`);
          fr.logRede.forEach((ev) => linhas.push(`  [${ev.ts}] ${ev.tipo}: ${ev.detalhe}`));
        }
        if (fr.tabelas && fr.tabelas.length) {
          linhas.push(`Tabelas no iframe (${fr.tabelas.length}):`);
          linhas.push(...fr.tabelas);
        }
        if (fr.shadowHostDesc && fr.shadowHostDesc.length) {
          linhas.push(`Shadow DOM no iframe: ${fr.shadowHostDesc.join(', ')}`);
        }
        if (fr.links && fr.links.length) {
          linhas.push(`Amostra de gatilhos/links no iframe (${fr.links.length}):`);
          linhas.push(...fr.links);
        }
      }
    }

    const relatorioLimpo = linhas.join('\n')
      .replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '***.***.***-**')
      .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, '**.***.***/****-**');
    ui.results.textContent = '';
    ui.results.append(h('pre', { style: 'white-space:pre-wrap;word-break:break-all;font-size:10px;margin:0' }, relatorioLimpo));
    if (ui.resultsBox) ui.resultsBox.hidden = false;
    await copiar(relatorioLimpo, 'Relatório de diagnóstico');
    } finally {
      diagEmAndamento = false;
    }
  }

  function salvarOpts() { try { chrome.storage.local.set({ izanagi_opts: { autoAnexos: opts.autoAnexos, incluirIntimacoes: opts.incluirIntimacoes, minimizado: opts.minimizado, lado: opts.lado === 'dir' ? 'dir' : 'esq', largo: !!opts.largo } }); } catch (e) {} }

  function obterAlvoMountPainel() {
    if (document.body && document.body.tagName === 'BODY') return document.body;
    // Se o topo for um <frameset> (ex.: Projudi TJPR), monta o painel no maior <frame> visível
    const docs = documentosAcessiveis();
    let melhorBody = null;
    let melhorArea = -1;
    for (const d of docs) {
      if (!d || !d.body || d.body.tagName !== 'BODY') continue;
      const win = d.defaultView;
      const area = win ? (win.innerWidth || 0) * (win.innerHeight || 0) : 0;
      const nomeFrame = (win && win.name) || '';
      const bonus = /main|conteudo|principal|centro|body/i.test(nomeFrame) ? 1000000 : 0;
      if (area + bonus > melhorArea) {
        melhorArea = area + bonus;
        melhorBody = d.body;
      }
    }
    return melhorBody || (document.body && document.body.tagName !== 'FRAMESET' ? document.body : null);
  }

  function criarPainel() {
    if (!IS_TOP) return;
    const alvoMount = obterAlvoMountPainel();
    if (!alvoMount) return;
    if (host) {
      if (!host.isConnected || host.parentElement !== alvoMount) {
        alvoMount.append(host);
      }
      return;
    }
    host = h('div', { id: 'izanagi-panel', class: 'izanagi-no-print' });
    host.style.cssText = 'all:initial;position:fixed;left:15px;bottom:15px;right:auto;top:auto;width:fit-content;z-index:2147483647;';
    shadow = host.attachShadow({ mode: 'closed' });

    const urlLogoIzanagi = safeGetURL('icon128.png');
    const urlLogoVelvetLimo = safeGetURL('velvet-limo-icon.png');
    const urlBannerVelvetLimo = safeGetURL('velvet-limo-banner.jpg');
    ui.urlBannerVelvetLimo = urlBannerVelvetLimo;
    ui.urlLogoVelvetLimo = urlLogoVelvetLimo;

    const criarLogosCabecalho = () => [
      urlLogoIzanagi ? h('img', { class: 'izanagi-logo-img izanagi-logo-iz', src: urlLogoIzanagi, alt: '', 'aria-hidden': 'true' }) : null,
      urlLogoVelvetLimo ? h('img', { class: 'izanagi-logo-img izanagi-logo-velvet', src: urlLogoVelvetLimo, alt: '', 'aria-hidden': 'true' }) : null
    ];

    const criarIconeSvg = (tipo) => {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'izanagi-ico-svg');
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('aria-hidden', 'true');
      const addPath = (d, extra) => {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        p.setAttribute('stroke', 'currentColor');
        p.setAttribute('stroke-width', '1.8');
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('stroke-linejoin', 'round');
        if (extra) for (const [k, v] of Object.entries(extra)) p.setAttribute(k, v);
        svg.append(p);
      };
      if (tipo === 'largura') {
        addPath('M2.5 8h11M5.5 5L2.5 8l3 3M10.5 5l3 3-3 3');
      } else if (tipo === 'lado-dir') {
        const r = document.createElementNS(ns, 'rect');
        r.setAttribute('x', '2'); r.setAttribute('y', '3'); r.setAttribute('width', '12'); r.setAttribute('height', '10'); r.setAttribute('rx', '1.8');
        r.setAttribute('stroke', 'currentColor'); r.setAttribute('stroke-width', '1.6');
        const rFill = document.createElementNS(ns, 'rect');
        rFill.setAttribute('x', '9'); rFill.setAttribute('y', '4'); rFill.setAttribute('width', '4'); rFill.setAttribute('height', '8'); rFill.setAttribute('rx', '0.8');
        rFill.setAttribute('fill', 'currentColor');
        svg.append(r, rFill);
      } else if (tipo === 'lado-esq') {
        const r = document.createElementNS(ns, 'rect');
        r.setAttribute('x', '2'); r.setAttribute('y', '3'); r.setAttribute('width', '12'); r.setAttribute('height', '10'); r.setAttribute('rx', '1.8');
        r.setAttribute('stroke', 'currentColor'); r.setAttribute('stroke-width', '1.6');
        const rFill = document.createElementNS(ns, 'rect');
        rFill.setAttribute('x', '3'); rFill.setAttribute('y', '4'); rFill.setAttribute('width', '4'); rFill.setAttribute('height', '8'); rFill.setAttribute('rx', '0.8');
        rFill.setAttribute('fill', 'currentColor');
        svg.append(r, rFill);
      } else if (tipo === 'expandir') {
        const r = document.createElementNS(ns, 'rect');
        r.setAttribute('x', '3'); r.setAttribute('y', '3'); r.setAttribute('width', '10'); r.setAttribute('height', '10'); r.setAttribute('rx', '1.8');
        r.setAttribute('stroke', 'currentColor'); r.setAttribute('stroke-width', '1.8');
        svg.append(r);
      } else if (tipo === 'minimizar') {
        addPath('M3 8.5h10');
      } else if (tipo === 'fechar') {
        addPath('M4 4l8 8M12 4l-8 8');
      }
      return svg;
    };
    ui.criarIconeSvg = criarIconeSvg;

    ui.status = h('div', { class: 'izanagi-status-line', hidden: true }, 'Status: pronto.');
    ui.toast = h('div', { class: 'izanagi-toast', role: 'status', 'aria-live': 'polite' }, '');
    ui.results = h('div', { class: 'jr-results' }, '');
    ui.resultsBox = h('div', { class: 'izanagi-results-box', hidden: true },
      h('div', { class: 'izanagi-section-head' },
        h('span', { class: 'izanagi-section-title', style: '--sec-accent:var(--blue)' }, '🎯 Resultados da busca'),
        h('button', {
          class: 'izanagi-btn-sec',
          style: 'padding:1px 6px;font-size:10px',
          title: 'Fechar resultados da busca',
          onclick: () => {
            ui.resultsBox.hidden = true;
            ui.results.textContent = '';
            documentosAcessiveis().forEach((dIt) => dIt.querySelectorAll('.izanagi-highlight').forEach((e) => e.classList.remove('izanagi-highlight')));
          }
        }, '✕')),
      ui.results);
    ui.processo = h('span', { class: 'izanagi-proc-val' }, '—');
    ui.btnCopyProc = h('button', {
      class: 'jr-copy izanagi-proc-copy',
      hidden: true,
      title: 'Copiar número do processo (Shift+clique: só dígitos)',
      onclick: (e) => {
        if (!processo) return;
        const val = e.shiftKey ? processo.replace(/\D/g, '') : processo;
        copiar(val, e.shiftKey ? 'CNJ (só dígitos)' : 'CNJ', e.currentTarget);
      }
    }, '⧉');
    ui.sistema = h('span', { class: 'izanagi-badge badge-end izanagi-sis-badge', style: 'margin-left:4px' }, adapterAtivo.nome);
    ui.miniCnt = h('span', { class: 'izanagi-mini-cnt', title: 'Dados e PDFs lidos neste processo' }, '0 PDFs');
    ui.miniAlert = h('span', { class: 'izanagi-mini-alert', hidden: true }, '');
    ui.cnt = {};
    const stat = (rotulo, cor, chave) => {
      ui.cnt[chave] = h('strong', null, '0');
      return h('div', { class: 'izanagi-kpi', style: '--stat-cor:' + cor, title: rotulo },
        h('span', { class: 'izanagi-kpi-dot' }),
        ui.cnt[chave],
        h('small', null, rotulo));
    };
    ui.vinculosBox = h('div', { class: 'izanagi-vinculos-box', hidden: true });
    ui.ocrBox = h('div', { class: 'izanagi-vinculos-box', hidden: true });
    const PATCH_NOTES = [
      ['4.8.2', [
        'Tribunais & TRTs / PJe-JT (Bloco 3): suporte completo à API REST do PJe-JT (/pje-consulta-api/api/processos/ com itensProcesso, poloPassivo, chaves conteudoBase64/arquivoBase64/binario e IDs REST /documentos/{id}), suporte sob demanda ("Revarrer + ler anexos") em todos os 24 TRTs e TST, distinção de 1º/2º grau na rota SPA (/detalhe-processo/{cnj}/1 vs /2) e preservação de bytes de PDFs blob: > 12 MB para OCR.',
        'Correções em adapters de tribunais (adapters.js & content.js): SELETOR_CHROME_SITE aplicado também em coletarMovimentacoes() e processarNovos(), fim da injeção de seletores genéricos (a[href*="detalhe"] / a[title*="Visualizar"]) em adapters dedicados, e-SAJ TJMS (/cpopg5/ e /cposg5/), PJe (consultapublicapje, .bi-filetype-pdf, sem fallback .seam em PJe 2.x/Angular, redirecionamento relativo documentoSemLoginHTML.seam), eproc (extrairUrlDeOnclick + &doc= + acessar_documento_publico), Projudi (PaginaAtual=6 restrito ao TJGO e remoção de window.open genérico), TJRJ/TJPA sem seletores bare li/.card + www4.tjrj, TJMT/TRT2 restritos a consulta e TJPE com suporte a hash #/processo/.',
        'Auditoria dos 75 portais: 15 telas de busca adicionadas em ehPaginaDeLista() (e-SAJ open.do, eproc consulta pública, SEEU actionType=iniciar, TRF1/TRF5/TST, TJMT/TJMA/TJRJ/TJPA/TJRS/TJSE, TJMG index/proc_resultado, TSE resultado, TJRN legado), novos bloqueios institucionais e 9 URLs diretas atualizadas em TRIBUNAIS_CNJ (TJAP, TJMG, TJPA, TJRS, TJSC, TRF1, TRF2, CNJ 2.00 e deep link /detalhe-processo/{cnj}/1 nos TRTs).'
      ]],
      ['4.8.1', [
        'Revisão profunda de filtros (Bloco 2 — parser.js): bloqueados falsos positivos em Nascimento (sobrenome "Maria do Nascimento - DD/MM/AAAA"), Telefone (PIS/NIT/CTPS/Contrato tipo "12-987654321" e telefones de TRF/TRT/MP/OAB), CPF (assinaturas digitais de juízes/promotores/advogados e parciais placeholder "123.***.***-**"), CNPJ institucional, RG ("Tema 123 - RG", datas AA e CEP pós-quebra), E-mail (.adv.br, nao-responda@, juridico@, rh@, contato@), Endereços ("r. entendimento/defesa/contestação", "al. I/II", narrativas e cabeçalhos de fórum/TRT/OAB) e BO/IP/Réus (CEPs, datas ISO, "TC" de Tribunal de Contas, empresas LTDA/S.A. e "Envolvido").',
        'Fim dos falsos negativos (parser.js): suporte ampliado a CPF/CNPJ ("sob nº", CPF/ME/RFB, C.N.P.J., CGC, espaços antes do hífen), RG ("Registro Geral", IIRGD/PCMG/SSPDS, prefixo MG 1 letra, 5 dígitos com órgão), Telefone (espaços nos parênteses, "+55", rótulos estendidos), E-mail com TLD maiúsculo, Nascimento por extenso ("15 de março de 1985"), ISO (YYYY-MM-DD), "D/N:" e naturalidade+data, Filiação (espaço simples após "Nome da Mãe/genitora", quebra em 2 linhas em CAIXA ALTA, sobrenomes compostos "de Souza e Silva", "(falecido)", iniciais "S."), Endereços (Servidão, Largo, Lote, Estr., Qd., Cond., Trav., Brasília SQS/SQN/SHIS/QNM) e BO/IP (RO, BOU, RAI, IP alfanumérico "E-1234/2024").',
        'Velvet 3.1 (escrivao.js — correções técnicas preservando regras): crimeDaSentenca agora lê o último dispositivo real e preserva múltiplos crimes e leis especiais (ex.: art. 155 CP + art. 33 Lei 11.343/06), extrairArtigos suporta "§ 2º A", "§§ 1º, 2º e 3º" e ignora "(V. FLS. 10)", analisarJuizo preserva cidades em CAIXA ALTA como "PARÁ DE MINAS", mesmoNumero evita colisão com sequencial curto, ehPedidoPeticao é avaliado localmente (acórdãos de 2º grau) e mBaixa percorre todas as ocorrências.',
        'Filtros de conteúdo (content.js / ocr.js / adapters.js): ehBinarioNaoTexto bloqueia .p7s/DER/gzip/rar/7z e aceita HTML UTF-16 BOM, textoSemCarimboDigital cobre tarjas multilinhas PJe-JT/eproc sem engolir "Código Penal", e IGNORAR_URL_INSTITUCIONAL/IGNORAR_LINK não bloqueiam mais anexos legítimos como "manual_do_empregado.pdf" ou "ajuda_de_custo.pdf".'
      ]],
      ['4.8.0', [
        'Jusbrasil BGC Turbo (Bloco 1 — resolução em lote de SignedUrl via GraphQL): após capturar o molde vivo da 1ª chamada SignedUrl, o Izanagi resolve os demais anexos do catálogo em lotes GraphQL (5 por lote) com pool paralelo de 6 downloads cloud — leitura de processos com 30–100+ cartinhas até 10× mais rápida e sem clicar uma por uma!',
        'Separação individual de lotes Apollo Batch no interceptor: cada operação do lote GraphQL (ex.: GroupProfileViewer vs TimelineQuery vs SignedUrl) é despachada e filtrada separadamente, eliminando definitivamente vazamento de dados da conta logada quando misturados no mesmo batch.',
        'Correções nas cartinhas do Jusbrasil & paridade com Juspro: corrigidos cards duplicados com mesmo título/data (chave indexada por ocorrência), duplo-clique no sub-botão Download, vazamento de abas/popups ao trocar de sub-aba SPA, condição de corrida em POPUP_URL/catálogo, selos em .pdf/<button>/<a>, anexos .html no GCS/S3 com ID cloud_<hash>, URLs assinadas expiradas na revarredura, Relay edges/node em TimelineQuery (profundidade 10) e ativação do fluxo interativo + timeline no Juspro.'
      ]],
      ['4.7.34', [
        'Leitura de PDFs locais (file:///*.pdf, ex.: Downloads): corrigido o erro onde window.fetch("file:///...") falhava no Chrome mesmo com "Permitir acesso aos URLs de arquivo" ativado ("0 PDFs lidos") — agora lê nativamente via XMLHttpRequest (arraybuffer) com fallback seguro BG_FETCH_FILE no Service Worker restrito exclusivamente ao PDF aberto na aba.'
      ]],
      ['4.7.33', [
        'Jusbrasil Soluções BGC (app.jusbrasilsolucoes.com.br): bloqueado o lote GraphQL da conta logada (GroupProfileViewer, ImpersonationBannerStatus, JusSolucoesSidebar, profile) para nunca vazar o e-mail/nome do analista nos Dados do processo.',
        'Movimentações no Jusbrasil BGC: TimelineQuery agora alimenta automaticamente o contador e a busca de movimentações, e trocar para a aba Documentos não zera mais as movimentações já coletadas ("0 movs").',
        'Certidões de Antecedentes Criminais (FAC): não contaminam mais os réus, BOs, IPs nem a classe da digital de sessão (evitando falsos vínculos quando há muitas certidões de antecedentes no processo).'
      ]],
      ['4.7.32', [
        'Auditoria ao vivo dos 75 portais judiciais da planilha (todos os 27 TJs, TRFs 1–6, SEEU, TSE e TRTs): corrigida a detecção do Projudi TJPR após redirecionamento para consulta.tjpr.jus.br/projudi_consulta/ (antes caía no adapter genérico por causa do underscore "_").',
        'Blindagem de rede e anti-bot: bloqueado honeypot do Anubis (/.within.website/x/cmd/anubis/api/honeypot/ detectado no PJe TRT-23), links "Meu perfil" e "Caixa Postal" em todos os 6 e-SAJs (/esaj/cadastro.do, /caixapostal), menus do Projudi TJGO (TipoConsultaProcesso=, CertidaoSegundoGrau...PJ), OAuth/acessibilidade/institucionais em PJe, eproc, TJMG e TRTs.',
        'Fim dos CNPJs, endereços e telefones de rodapé dos tribunais: varrer() agora usa textoCorpoSemChrome() (ignora <header>, <nav>, <footer> e #rodape), ehPaginaDeLista() reconhece todas as telas de busca/home dos TJs/TRFs/TRTs, e links diretos ↗ de TJDFT (pje-consultapublica), TJPR (consulta.tjpr) e TRF5 (pjeconsulta) foram atualizados.'
      ]],
      ['4.7.31', [
        'PDFs com bytes/BOM/cabeçalho antes de "%PDF-" (ex.: MPSC / eproc TJSC / envelopes assinados): ehPDF() em content.js e interceptor.js agora segue a especificação ISO 32000-1 / PDFium e varre até 2 KB (e até 16 KB quando Content-Type for application/pdf), com fallback automático de offset em pdfParaTexto() e ocr.js — corrige casos em que o PDF abria no navegador mas retornava "PDF: não" e ficava sem leitura nem selo.'
      ]],
      ['4.7.30', [
        'Detecção de PDFs escaneados no Projudi/TJPR, eproc, PJe e SEEU: textoSemCarimboDigital agora remove tarjas laterais de assinatura digital ("Documento assinado digitalmente, conforme MP nº 2.200-2/2001, Lei nº 11.419/2006, resolução do Projudi, do TJPR/OE · Validação deste em ... - Identificador: ... · PROJUDI - Processo: ... · JUNTADA DE ..."), somado ao detector universal de tarja repetida entre páginas com imagem (ex.: Termos de Comparecimento manuscritos agora acendem o alerta 🖼️ Páginas com imagem e liberam OCR).',
        'Telefones de cabeçalho institucional (Fórum / Juizado / Vara / Delegacia / Balcão Virtual) bloqueados no parser quando sem qualificação pessoal, e "Visualizar original" não sobrescreve mais o título real das cartas no Jusbrasil.'
      ]],
      ['4.7.29', [
        'Parser de Endereços & Nascimento (TJSP e-SAJ / DECISÃO-MANDADO-OFÍCIO): corrigido vazamento que engolia "Juiz(a) de Direito: Dr(a). ... Vistos" no final do endereço — agora corta no fim da UF ("Cidade - UF"), em quebras de parágrafo e em cabeçalhos/rótulos judiciais (sem afetar ruas como "Rua Juiz de Fora" ou "Av. Desembargador").',
        'Data de nascimento: agora captura também o formato "Nascido/Nascida DD/MM/AAAA" e "Nascido(a) DD/MM/AAAA" sem a preposição "em", padrão dos mandados/decisões do TJSP.'
      ]],
      ['4.7.28', [
        'Navegação direta dentro de abas PDF: clicar em qualquer confirmação, chip do Velvet ou resultado de busca não abre mais uma segunda aba duplicada do PDF — agora pula direto para a página exata (#page=N) no visualizador atual, exibe "· pág. N" no chip e abre automaticamente o trecho encontrado no painel (inclusive após OCR local).'
      ]],
      ['4.7.27', [
        'Otimização de PDFs embutidos (Jusbrasil / e-SAJ / PJe): storage.googleapis.com e S3 movidos para content_script com all_frames:false (zero carregamento dentro do iframe de preview de cartas do Jusbrasil), e qualquer iframe PDF embutido (!EH_JANELA_TOPO) encerra imediatamente — o Izanagi só abre em PDFs abertos em aba própria (TRTs, tribunais, GCS/S3 ou local).'
      ]],
      ['4.7.26', [
        'Manifest MV3: corrigido padrão de web_accessible_resources para "file:///*" (o Chrome exige path "/*" em web_accessible_resources).'
      ]],
      ['4.7.25', [
        'Manifest MV3: separado o content script de PDFs locais (file:///*.pdf) do bloco com match_origin_as_fallback (o Chrome exige path "/*" em todo bloco com match_origin_as_fallback).'
      ]],
      ['4.7.24', [
        'TJSE (interface-consultaprocessual.tjse.jus.br): corrigida detecção do AdapterTJSE em /consultaprocessual/paginas/detalhe/detalheProcesso.xhtml, leitura das movimentações da tabela PrimeFaces e extração/leitura automática dos links javascript:wiOpen("https://www.tjse.jus.br/tjnet/consultas/internet/exibeIntegra...") ("Despacho / Decisão / Sentença na Íntegra").'
      ]],
      ['4.7.23', [
        'Izanagi dentro de abas PDF (TRTs, PJe, tribunais, GCS/S3 e PDFs locais): agora o painel abre e lê automaticamente qualquer PDF aberto direto no navegador (inclusive PDFs de TRTs em https:// ou blob:https://*.jus.br/, links de storage.googleapis.com/S3 e file:///*.pdf), extraindo CPF/mãe/endereço, alimentando o Velvet 3.1, busca e OCR local.'
      ]],
      ['4.7.22', [
        'TRT-2 (Consulta Legada PHP / aplicacoes*.trt2.jus.br) & Portais sem <table>: adicionado AdapterTRT2 dedicado e fallback universal coletarMovsBlocosData no AdapterGenerico para extrair movimentações/datas de layouts Bootstrap em divs/rows/list-group (fim do "0 movs" em consultas legadas do TRT-2 e similares).'
      ]],
      ['4.7.21', [
        'Midnight Channel (W-A-S-D) — Novo Canal 04 🃏 Velvet 21 & Shuffle: dois modos jogáveis na mesa da Velvet Room com carteira de Yen e recordes salvos — "21 do Igor" (Blackjack de Arcanas com Pedir/Parar/Dobrar 2x/ALL-IN e Blackjack natural 2,5x) e "Olho no Shuffle" (acompanhe a carta dourada ★ WORLD embaralhando cada vez mais rápido, subindo para 4 cartas na sequência!).'
      ]],
      ['4.7.20', [
        'TJRJ (Navegação ao clicar nos dados & todos os "Ver Íntegra"): corrigida a leitura sequencial de todos os modais PrimeNG "Ver Íntegra Do(A) Decisão / Sentença / Audiência / Despacho (Original)" (aguarda a animação de fechamento e detecta modais reutilizados pelo Angular).',
        'Clique nos dados/chips (irParaCarta): prioriza a carta/modal real sobre "Capa / Tela", busca também pelo valor exato (ex.: número de RG/CPF) em todos os frames (inclusive elementos position:fixed) e, quando o dado vier da API da capa mas pertencer a um ato/modal lido (ex.: Audiência Preliminar no TJRJ), rola e abre automaticamente o ato correspondente.'
      ]],
      ['4.7.19', [
        'Diagnóstico em portais com iframe cross-origin (TJRS, TJSE, TJPR, etc.): o botão Diag agora consulta os iframes internos via DIAG_FRAME_REQ/DIAG_FRAME_RESP e inclui no relatório a telemetria de rede, tabelas, anexos e botões reais de dentro do iframe de consulta (ocultando o menu WordPress externo em wrappers).'
      ]],
      ['4.7.18', [
        'TJMT (Consulta Processual /consulta-retorno): adicionada leitura interativa automática dos PDFs de Decisão/Sentença/Despacho (botões bi-filetype-pdf) dentro do detalhe aberto, mantendo o isolamento total contra a lista de resultados no fundo, além de filtrar /portal-template/ e assets/data/comarcas.json.'
      ]],
      ['4.7.17', [
        'Jusbrasil / Juspro (anexos .html do PJe no GCS/S3): corrigido definitivamente o vazamento de HTTP 403 em storage.googleapis.com/pje/... — AdapterJusbrasil e AdapterJuspro não resolvem mais <iframe src="/pje/..."> relativos dentro de HTML arquivado em bucket cloud, e baixar() bloqueia endpoints .seam/.do/.jsp sobre GCS/S3.'
      ]],
      ['4.7.16', [
        'TJMA (Jurisconsult): adicionada leitura interativa automática dos botões "BAIXAR" na aba DOCUMENTOS (silenciando download/aba e lendo os PDFs direto em memória, além de abrir a aba DOCUMENTOS ao clicar em "Revarrer + ler anexos"), extração de movimentações no Ionic (ion-item/ion-card) + campos adicionais no JSON da API apijuris.tjma.jus.br, e bloqueio de /v1/util/comarcas.'
      ]],
      ['4.7.15', [
        'Selos dos PDFs simplificados para 3 estados diretos: "📄✓ N dado(s) (...)" (amarelo), "📄🖼️ Escaneado (usar OCR)" (ciano) e "📄✓ PDF lido · sem dados" (cinza discreto).'
      ]],
      ['4.7.14', [
        'Projudi TJGO (#TabelaArquivos): auto-expansão real dos botões go-bottom.png (buscarArquivosMovimentacaoJSON) via ponte MAIN-world (PROJUDI_EXP_MOV no interceptor.js), abrindo automaticamente as movimentações com arquivos sem depender de clique manual e sem avisos de CSP.',
        'Projudi TJGO: removidos os 3 links duplicados por arquivo (&acessibilidade=, &CodigoVerificacao=, &recibo=), baixando 1x cada documento real (online.html / ementa.html / relatorio_voto_acordao.html / PDF) e sem poluir textosLidos com o JSON de listagem MovimentacaoArquivo?AJAX=ajax.'
      ]],
      ['4.7.13', [
        'Selos embaixo dos PDFs (Jusbrasil BGC e portais): corrigido o bug onde cards vindos de LoadMoreAttachmentsByLawsuit (título oficial) ficavam sem o selo na tela por não vincular o elemento do card, adicionada re-aplicação automática quando o React recria a lista, e sinalização explícita de cada estado: "📄✓ N dado(s)", "📄✓ PDF lido · Velvet", "📄✓ PDF lido · sem dados" e "📄✓ Lido · 🖼️ pág. escaneada (OCR)".',
        'Jusbrasil BGC (anexos HTML do PJe): eliminadas falhas HTTP 403 em storage.googleapis.com/pje/... (não tenta mais resolver links relativos do PJe dentro de HTML arquivado em bucket GCS/S3) e filtrados modais de jurisprudência (DocumentModalQuery).'
      ]],
      ['4.7.12', [
        'TJRJ (Modais PrimeNG): corrigida a detecção de visibilidade de modais com position:fixed (.p-dialog / [role="dialog"] tinham offsetParent === null no Chrome) — agora lê de fato a íntegra de "Ver Íntegra Do(A) Sentença / Decisão / Audiência (Original)" tanto no iframe quanto na janela principal, e fecha o modal corretamente.',
        'TJRJ (iframe raiz): bloqueado o falso anexo do <iframe src="/consultaprocessual/"> no coletor de iframes quando a URL da página possui #hash.'
      ]],
      ['4.7.11', [
        'TJRJ (Consulta Processual): agora lê e extrai automaticamente o texto completo dos modais "Ver Íntegra Do(A) Sentença / Decisão / Audiência (Original)" antes de fechá-los (alimentando Parser, Velvet 3.1, Busca e selo 📄✓ na tela), sem fechar modais pré-existentes como "Todos Os Movimentos".',
        'TJRJ: removido falso anexo do próprio iframe (/consultaprocessual/) e corrigida a contagem de gatilhos interativos no Diagnóstico em portais com iframe.'
      ]],
      ['4.7.10', [
        'Projudi TJGO (#TabelaArquivos): bloqueado definitivamente "Navegação de Arquivo" (BuscaProcesso?PassoBusca= em onclick ou href), corrigido o filtro de colspan que pulava linhas de movimentação na auto-expansão, e ampliado o detector interativo para ícones FontAwesome (fa-plus/fa-folder/fa-paperclip/fa-file/fa-chevron-down) e chamadas AJAX de MovimentacaoArquivo.',
        'Diagnóstico aprimorado: prioriza gatilhos reais dentro das tabelas de movimentações (#TabelaArquivos/#mov1Grau) e filtra menus laterais/links institucionais na amostra.'
      ]],
      ['4.7.9', [
        'TJMT (/consulta-retorno): isolada a leitura do detalhe aberto contra a lista de resultados no fundo ("Ver processo completo") — varrer(), MutationObserver e respostas de pesquisa não misturam mais dados de outros processos da busca; o painel usa exclusivamente o JSON individual ProcessosJudiciais/{cnj}/{id}.'
      ]],
      ['4.7.8', [
        'Projudi TJGO: corrigido falso link 404 "/Id_MovimentacaoArquivo" no parser de onclick, bloqueados menus laterais e telas não-documentais (SessaoVirtualPublica, ProcessoParte, BuscaProcesso?PassoBusca=, paginaInicialNavegacaoArquivos.html, MovimentacaoTipoMovimentacaoTipoClasse) e habilitada a auto-expansão de movimentações/anexos na tabela #TabelaArquivos (incluindo leitura automática das respostas AJAX de MovimentacaoArquivo).'
      ]],
      ['4.7.7', [
        'TJPE (Consulta Unificada) & APIs de catálogo: bloqueados endpoints de tabelas/busca/auth (/api/comarcas, /api/classes, /api/assuntos, /api/captcha, /api/pingauth, /api/parte, keycloak.json) para nunca contaminar o Velvet ou os dados com a tabela CNJ de assuntos ou resultados de busca por parte; página inicial do TJPE reconhecida como tela de busca.',
        'TJPE auto-expansão: expande automaticamente "Exibir todas as partes", "Exibir todas as movimentações" e trechos colapsados "(Clique para expandir) ..." nas movimentações do processo.'
      ]],
      ['4.7.6', [
        'Filiação na capa (TJDFT e demais tribunais): quando a 1ª linha de "Filiação:" traz "PAI NAO DECLARADO" / "DESCONHECIDO" e a 2ª linha traz o nome da mãe, a mãe agora é extraída corretamente; e quando "Filiação:" vier em branco seguida de "Advogado Reu : UF000000 - NOME", o advogado nunca mais vaza para "Nome do Pai" nem cola "Outros Dados das Partes".'
      ]],
      ['4.7.5', [
        'Velvet 3.1 integrado: escopo exclusivo do processo atual nos anexos (filtra reincidência, maus antecedentes, FAC e outros processos citados para bloco próprio fora do rascunho), peso de confiança do motivo (sentença > denúncia > decisão > assunto da capa), leitura do assunto e vara/foro da capa, concordância "pelo/pela" e rascunho limpo sem "[data]".',
        'Correção da mistura de dados entre processos no Jusbrasil/Juspro SPA: __NEXT_DATA__ SSR só é lido na rota inicial (nunca reutiliza PDFs do processo anterior), POPUP_URL e fila de cartinhas validam a rota SPA de origem, verificarProcesso() roda sincronamente antes de NET/DOM e varredura aguarda o React montar o processo novo.'
      ]],
      ['4.7.4', [
        'Correção crítica no OCR local (MV3 Offscreen): corrigido travamento de 20s em "Renderizando pág. N…" ("Rendering cancelled") causado pelo window.requestAnimationFrame suspenso no Chrome Offscreen Document durante page.render() do PDF.js, além de desativar ImageDecoder no offscreen para decodificação estável de imagens escaneadas.'
      ]],
      ['4.7.3', [
        'Vínculos na sessão em modo cirúrgico (nível extremo): removidos todos os vínculos fracos e heurísticas ruidosas (datas em comum, mesma vara/comarca, mesmos artigos, corréus sem prova do fato e citação unilateral solta). Agora só exibe quando há prova objetiva: apenso/origem confirmado nos autos, mesmo BO/IP específico com ano, citação mútua real com mesma parte, ou citação em classes complementares na mesma comarca.',
        'Filtro rigoroso de partes e OAB: bloqueia entes públicos (Justiça Pública, Ministério Público, Defensoria, Estado, INSS) no cruzamento de réus e exige OAB real idêntica para alertas de identidade.'
      ]],
      ['4.7.2', [
        'Proteção contra arquivos binários e lixo em endereços/filiação: anexos binários não suportados (ZIP/DOCX/OLE2/imagens/octet-stream) são descartados antes do DOMParser (fim de endereços com caracteres corrompidos), "R. Art. 49..." e símbolos mojibake são bloqueados no validador de endereços e termos de tabelas arquivísticas ("Parto Suposto", "Maternidade Registros") são filtrados da filiação.',
        'TJRS & Portais Wrapper: ampliado o filtro de menus WordPress/offcanvas no coletor de anexos (garantindo recarga limpa da blindagem de /institucional/ e iframe consulta.tjrs.jus.br/consulta-processual/).'
      ]],
      ['4.7.1', [
        'Rede, Downloads & OCR (Bloco 1): corrigido download 3xx no Service Worker MV3 (redirect:"follow" com validação pós-redirect), curva de contraste contínua + histograma percentil 1%/99% no OCR (sem halos em dígitos de CPF/CNJ), cancelamento instantâneo de workers sem trava de 45s, proteção contra vazamento de jobsAtivos/RAM na fila, limite de bytes real na filaBoot e decodificação automática Latin-1/Windows-1252 em portais legados.',
        'Precisão Jurídica — Parser & Velvet (Bloco 2): corrigidos "art. 217 - A" (estupro de vulnerável), folhas "(fls. 121)" não viram mais crimes, listas compostas de artigos não misturam parágrafos, 2º "Diante do exposto" não apaga condenação, pena rejeitada não sobrescreve pena definitiva, leitura de pena sem a palavra literal "pena", bloqueio de falsos positivos (extinção cível, incidente procedente, baixa pós-trânsito), tabela de apensos na capa (ehCapa) sem cortar em "Classe", e-mails em CAIXA ALTA, sufixo "FILHO", CEPs com ponto, Lei 7.716 art. 2º-A (injúria racial) e Lei 13.869/19.',
        'Adapters, SPA & HUD (Blocos 3 e 4): corrigidos AdapterEproc (hífen), isolamento do SEEU em HTML intermediário, links PJe ?ca= e bloqueios explícitos no extrairLinkUniversal, coletarMovsDom O(N) e texto de movimentações sem colar células <td> ou <script>, ehPaginaDeLista no Escavador/TJMG/TJRS/TJMS, painel aberto no boot sem nascer zerado, status transitório com auto-fechamento, destaque <mark> na busca, Shift+clique para copiar só dígitos, chips +N docs/👁 preservados, modo Velvet sem vazamentos amarelos, popup 3×2 simétrico e 4 correções nos minigames.',
        'e-SAJ RTF & Proteção de Portais Wrapper (TJSP/TJRS): fallback automático getPDF.do → getRTF.do (com suporte a tabelas RTF \\cell/\\row) para despachos antigos em .rtf, diagnóstico HTTP detalhado com status/flags técnicas sem PII, filtro contra shell da Pasta Digital no canal NET, detecção de wrappers com iframe de consulta (TJRS /consulta-processual/) e bloqueio global de menus (<header>/<nav>/<footer>) e páginas institucionais.'
      ]],
      ['4.7.0', [
        'Cobertura nacional completa (todos os 27 TJs, TRFs 1–6, TRTs 1–24, TSE/TRE e Escavador): corrigida a detecção de 5 portais que caíam no adapter errado ou genérico (TJAM Projudi, TJSC eprocwebcon, TJTO eprocV2, TRF-4 e TRE/TSE PJe Unificado).',
        '11 novos adapters dedicados para sistemas próprios: TJMG legado (www4/juridico/sf), TJRS, TJPE (Consulta Unificada), TJES (Consulta Unificada / CFM), TJSE, TJAP (Tucujuris), TJPB legado, TJRO (APPG), TJBA Portal, TRFs (TRF1/BalcãoJus TRF2/TRF5/TRF6) e Escavador (escavador.com).',
        'Links ↗ de todos os tribunais atualizados (TJMS cpopg5, TJBA consultapublicapje, TJDFT, TJMG, TJPR, TJRN, TJRR PJe, TJSE nova-consulta, TJTO, TRF3/5/6 e suporte a processos eleitorais TSE/TRE).'
      ]],
      ['4.6.1', [
        'Nova identidade visual: logo oficial do Izanagi (Persona 4) nos ícones da extensão, no popup e no cabeçalho da HUD.',
        'Velvet Room com a Limousine do Igor (Persona 4): ao abrir a aba Velvet, o emblema do cabeçalho troca para o medalhão da Limousine e o topo da aba exibe o banner panorâmico da Limousine na névoa azul.'
      ]],
      ['4.6.0', [
        'Nova HUD v4.6.0 + Modo Velvet Room completo: ao entrar na aba ⚖️ Velvet, o painel inteiro se transforma em azul royal + dourado envelhecido (cabeçalho, barra, botões, bordas, rodapé e pílula minimizada), voltando ao amarelo Persona 4 Golden na aba Dados.',
        'Mais espaço útil: telemetria compacta em 1 linha, status inteligente oculto quando pronto, botão ⧉ para copiar o CNJ direto na barra do processo, ✕ interno na busca e toast flutuante ao copiar.',
        'Leitura mais limpa: Rascunho do Velvet promovido ao topo em card de destaque com botão "Copiar rascunho", campos vazios agrupados numa faixa discreta no final da aba Dados, grid de 2 colunas no modo largo (↔), chips de fonte recolhíveis (+N docs) e ícones SVG nítidos no cabeçalho.'
      ]],
      ['4.5.1', [
        'Performance, RAM e OCR (Bloco 2): fechamento automático do motor OCR após 75s ocioso, pré-processamento de imagem em 220 DPI (contraste + remoção de marca d’água), liberação imediata de buffers/canvas, fim do acúmulo de payloads JSON brutos na aba, interceptor sem clonar assets estáticos, UI preguiçosa quando minimizada e pausa de timers em abas em segundo plano.',
        'Portais, Jusbrasil BGC & SPA (Bloco 3): leitura das movimentações agrupadas por data no Jusbrasil BGC (fim do "0 MOVS"), fila de boot no interceptor para não perder respostas iniciais, troca de sub-aba/query não zera mais o processo, proteção contra loops zumbis nos adapters (e-SAJ/PJe/Jusbrasil/TJRJ/TJPA), PJe /login.seam não marca mais como PDF lido, OCR funcional em PDFs blob: e preservação do texto digital no OCR parcial.',
        'Segurança MV3 & Polimento (Bloco 4): validação de redirecionamentos HTTP no background com credentials:"omit" em GCS/S3, postMessage filtrado apenas para iframes confiáveis, keep-alive do Service Worker durante OCR longo, CSV livre de bloqueio silencioso e correções no minigame (Espaço no Shadow DOM, pausa ao minimizar/ocultar).'
      ]],
      ['4.5.0', ['Grande revisão de precisão jurídica (Bloco 1 da auditoria): corrigidos 5 erros na tabela de crimes do Velvet (121 §1º privilegiado, 180 §3º culposa, Lei 7.716 art. 20 racismo, art. 244 ECA, 148 sequestro), bloqueados falsos positivos de sursis/regime/arquivamento/pena abstrata, "cf." não descarta mais crimes, juízo lê CAIXA ALTA e "Vara de Execuções Penais", corrigido ReDoS em artigos e backtracking em réus, BO/IP não fatiam mais CNJ, bloqueados falsos telefones/endereços "al."/e-mail "Re:", e motor de vínculos não confunde mais "11ª Vara" com "1ª Vara".']],
      ['4.4.12', ['Removidos os avisos fixos de "Rota UF" em cada tribunal para deixar o painel mais limpo, mantendo os alertas realmente acionáveis (SEEU, cível isento, TJ MENOR, orientação de classe e regra TRT).']],
      ['4.4.11', ['Conversor multi-TJ de números antigos → CNJ: expandido para TJMG (Siscom), TJSP (SAJ Capital 583.00/583.01..20/583.50 e interior), TJRJ (DCP antigo), TJs SAJ (TJSC, TJMS, TJCE, TJAL, TJAM, TJAC) e CNJ curto (NNNNNNN-DD.AAAA validado por Mod-97 em todos os tribunais), sempre descartando automaticamente quando o número antigo corresponde ao próprio processo aberto.']],
      ['4.4.10', ['Conversor automático Siscom TJMG → CNJ: em processos do TJMG (.8.13.), números antigos de apenso/origem (ex.: "APENSADO AO PROCESSO 701200044611" ou "0701.20.004461-1") agora são convertidos automaticamente para o CNJ completo com dígito verificador calculado (ex.: 0044611-37.2020.8.13.0701), liberando os botões ↗ TJMG, ↗ JB e ↗ Esc.']],
      ['4.4.9', ['Velvet 3.0 agora captura apensos com numeração estadual/antiga sem padrão CNJ após gatilhos explícitos (ex.: TJMG "APENSADO AO PROCESSO 701200044611", "0701.20.004461-1", TJRJ antigo) e deduplica decisões sem "[data]" quando já existe a mesma decisão com data real.']],
      ['4.4.8', ['Regra cronológica para derivados (Carta Precatória, Execução Penal e Recurso): nos Vínculos na Sessão, no Processo Principal e nos Apensos do Velvet, derivados não podem ter ano anterior ao processo principal (e o processo principal nunca pode estar em ano acima), evitando falsos "Provável vínculo" com execuções/precatórias antigas de outros feitos.']],
      ['4.4.7', ['Auditoria completa via Node.js (212 verificações automatizadas de sintaxe, manifest, segurança CSP/XSS, parser, Velvet 3.0, adapters, interceptor, background e minigames): adicionado estilo dedicado ao card de Shuffle Time (.izanagi-game-shuffle) e removida classe CSS obsoleta na aba Velvet.']],
      ['4.4.6', ['Aviso de páginas com imagem: quando um PDF tiver páginas escaneadas/em imagem, o painel agora exibe alerta destacado recomendando conferir essas páginas uma por uma no portal/Jusbrasil (pois o OCR ainda pode falhar), mostra o selo 🖼️ na pílula minimizada e permite clicar no documento (ou em ↗) para ir direto a ele.']],
      ['4.4.5', ['Adicionado suporte completo ao novo domínio do Jusbrasil Soluções / BGC (https://app.jusbrasilsolucoes.com.br/bgc e *.jusbrasilsolucoes.com.br) em manifest, adapters, background, content script e link direto ↗ JB, mantendo compatibilidade com jusbrasil.com.br.']],
      ['4.4.4', ['Correção de travamento no OCR em lote ("Renderizando pág.…"): serializa a renderização de páginas no PDF.js offscreen (com timeout de 20s, escala segura para scans grandes e disableFontFace/isOffscreenCanvasSupported:false) mantendo o Tesseract em paralelo, além de processar 1 PDF por vez no lote.', 'PJe 1.x (TJMG etc.): ignora links de recibo/certidão que redirecionam para login.seam (reportCertidaoPDF.seam / reportReciboPDF.seam) evitando sobrescrever os títulos reais como "VISUALIZAR RECIBO", e elimina requisições redundantes para documentoSemLoginHTML.seam sem parâmetros.']],
      ['4.4.3', ['Midnight Channel (W-A-S-D) agora sintoniza um canal aleatório a cada abertura (sem repetir o anterior), com botão 🔀 Canal para alternar quando quiser!', 'Novos minigames integrados: 🎣 Canal 02 — Pesca em Samegawa (timing + barra dourada com 6 espécies e recorde em cm) e 🏃 Canal 03 — Corrida na Névoa (arcade em Canvas com pulo duplo 1 MORE!, cartas ★ +50 e obstáculos de Erro 503/PDF/Captcha), somados ao 📺 Canal 01 — TV World RPG.']],
      ['4.4.2', ['TV World Mini Persona 2.0 (W-A-S-D): novo sistema Wild Card com troca de Personas em batalha (Izanagi, Jack Frost, Pyro Jack, Jiraiya + Izanagi-no-Okami desbloqueável no Nv.8 ou Andar 10 com Myriad Truths), elemento Vento (Garu) e buffs/debuffs (Tarukaja, Rakunda, Charge, Sukukaja).', 'Adicionados Velvet Room após Bosses (evolução de skills Zio→Zionga→Ziodyne, Dia→Diarama→Diarahan e fusões de Arcana), Compendium salvo em storage lembrando fraquezas/resistências das Shadows e inimigo raro Wealth Hand (Mão Dourada 💰) com 3x XP.']],
      ['4.4.1', ['Unificação Velvet 3.0 + correções v4.3.2: mantém a nova aba ⚖️ Velvet (motor 3.0, regras de rascunho e tema grafite/azul elétrico/dourado) somada às correções críticas de leitura de PDFs nativos (lib.OPS), reset do status após o último anexo e bloqueio de endereços de cabeçalho de Fórum/Comarca.']],
      ['4.4.0', ['Análise atualizada para o Velvet 3.0: a aba agora se chama ⚖️ Velvet e usa a planilha de crimes atual do Velvet (ex.: art. 244-B do ECA sai por extenso), com o mesmo motor de leitura de decisões, artigos, juízo e apensos.', 'Rascunho nas regras do Velvet: arquivamento/baixa vale mais que absolvição e prevalece; condenação seguida de extinção sai "com posterior extinção da punibilidade em [data]"; suspensão só entra quando não há outra situação.', 'Visual da aba Velvet: grafite azulado, azul elétrico nos destaques e dourado envelhecido nos alertas, as cores do Velvet.']],
      ['4.3.2', ['Correção crítica na leitura de PDFs (PDF.js): corrigido erro de referência (pdfjs → lib.OPS) introduzido na v4.3.0 que impedia a extração de texto em PDFs nativos como Certidões de Antecedentes.', 'Corrigido status que ficava congelado em "Lendo anexos: N/M…" após concluir o último arquivo e adicionado filtro de cabeçalho institucional para evitar capturar o endereço do próprio Fórum/Comarca em termos de audiência.']],
      ['4.3.1', ['Visual redesenhado no estilo Persona 4 Golden (Midnight Channel & TV World HUD): barra de cores de TV sob o cabeçalho, logo vetorial dos óculos P4G, scrollbars dark customizadas, 4 mini-cards HUD de estatísticas e topo fixo com busca e abas sempre acessíveis.', 'Leitura mais limpa no dia a dia: seções vazias ficam compactas em 1 linha, cores semânticas por tipo (Ouro P4, Ciano TV World, Verde OK), resultados de busca aparecem sob demanda, rodapé organizado em 2 níveis com menu ⚙️ Opções, botão ↔ de largura expandida, pulso animado ao varrer e confirmação visual ✓ direta nos botões de copiar.']],
      ['4.3.0', ['Auditoria profunda de toda a extensão + Manual Fidelity v1.1: filtros mais rigorosos em Mãe/Pai (bloqueia cargos/placeholders), Endereço (ignora fóruns, delegacias, presídios e escritórios), RG (todos os órgãos estaduais e sem falsas datas), CPF parcial (rejeita zeros repetidos), E-mail (bloqueia extensões/sistemas/noreplies), BO/IP (rejeita IPs de rede/00/0000) e polos passivos (Recorrido, Apelado, Impetrado, Agravado, Embargado etc.).', 'OCR 2.0 cirúrgico por página: detecta imagens embutidas via PDF.js e executa Tesseract apenas nas páginas realmente escaneadas (inclusive após a página 15!), sem perder tempo em páginas de texto nativo e exibindo os números exatos no painel.', 'Escrivão & Regras Operacionais: captura "JULGO PARCIALMENTE PROCEDENTE" e Varas Federais, protege absolvição/extinção/arquivamento contra pedidos da defesa ou indeferimentos, adiciona roteamento por UF (Módulo 6.5), prisão civil por alimentos, nota APELANTE*, regra TRT e botão ↗ Esc (Escavador) ao lado de Tribunal/JB.', 'Segurança & Estabilidade: postMessage cross-origin agora trava na origem verificada do portal, interceptor evita clonar respostas de erro/204 e usa amostra central no hash de PDFs, PJe/Jusbrasil preservam metadados de PDFs atrasados e o indicador minimizado agora sinaliza alertas ⚠️.']],
      ['4.2.37', ['Revisão profunda de Processos Apensos, Origem e Vínculos: bloqueia FAC / Certidões de Antecedentes / Distribuição Criminal (nunca mais viram apensos nem geram falso "VÍNCULO FORTE" por citação mútua), restringe seções de apensos apenas à capa (com leitura rotulada de #tabelaApensos/#tabelaIncidentes) e filtra negações ("não há apensos", "indefiro apensamento") e jurisprudência.', 'Apensos no Escrivão agora exibem nível de evidência (✅ capa / ✅ direto / 🔍 menção) + trecho exato, só apensos confirmados sobem como vínculo forte na sessão, e BO/IP exige mesma comarca ou mesma parte para vínculo forte.']],
      ['4.2.36', ['TJSP: adicionado aviso no painel lembrando de verificar se todas as movimentações ("Mais") foram abertas quando 2 ou mais processos forem abertos ao mesmo tempo.']],
      ['4.2.35', ['Revisão geral e otimizações: corrigida condição de corrida ao clicar em PDFs no TJPA/TJRJ, botão ⏹ Parar e Limpar agora encerram/resetam todos os iframes, corrigido deadlock no pool de OCR e artigos com letra minúscula (ex.: art. 217-a) no Escrivão.', 'Performance e OCR: eliminados reenvios redundantes de movimentações em iframes, otimizada conversão Base64 e busca de blocos na tela, Patch Notes oculto ao minimizar, links da busca preservando Referer e maior nitidez/cache em memória para OCR (até 12 MB/PDF).']],
      ['4.2.34', ['TJRJ (Consulta Processual): clicar nas confirmações agora encontra também blocos da capa/tela (div, p, dd, td, span, section), rola até o iframe correto e abre nativamente atos assinados ou "Ver Íntegra".']],
      ['4.2.33', ['Easter egg TV World (Mini Persona): removido o botão 📺 do cabeçalho — agora ele abre discretamente ao digitar a sequência secreta W A S D fora de campos de texto.']],
      ['4.2.32', ['Corrigido falso positivo em Vínculos ("mesmos corréus"): bloqueia rótulos de cabeçalho/papel processual como "POLO ATIVO", "POLO PASSIVO" e "PARTE AUTORA" na extração de réus e no cruzamento de sessão.']],
      ['4.2.31', ['TJPA (Consulta Unificada): clicar num documento/chip no painel agora localiza a linha dentro do iframe da consulta e clica nativamente no ícone de PDF.', 'TJPA: aguarda a resposta do PDF e preserva o ID/título/data da movimentação mesmo quando o arquivo chega com atraso, evitando títulos genéricos "Anexo PDF".']],
      ['4.2.30', ['Corrigida abertura de PDFs pelo Izanagi (↗ e selos): mantém o Referer (sem redirecionar para tela aleatória), prioriza o link público do documento em vez de endpoints internos/API e abre nativamente no TJPA.', 'Otimização geral: elimina leitura duplicada de PDFs (fetch + blob no TJPA/SPAs), reduz consultas periódicas de DOM e acelera a atualização do painel.']],
      ['4.2.29', ['Corrigido bug em que vários PDFs na mesma linha (ex.: TRF-4 / eproc) apagavam o selo "📄✓ PDF lido" uns dos outros, deixando só o último visível.', 'TRF-4 (consulta.trf4.jus.br) reconhecido no Adapter eproc para coletar movimentações de table.tabela, e corrigida a contagem de bytes no diagnóstico após leitura de PDF.']],
      ['4.2.28', ['Easter egg "📺 TV World": mini RPG por turnos estilo Persona 4 no painel (botão 📺 no topo) com fraquezas WEAK!, 1 MORE!, ALL-OUT ATTACK! e Shuffle Time.']],
      ['4.2.27', ['e-SAJ Pasta Digital: corrigida URL quebrada "getPDF.do?getRTF.do?..." em falhaAoConverterDocumentoRTF.do e adicionado decodificador nativo de documentos RTF (getRTF.do) com acentuação completa em português.']],
      ['4.2.26', ['Corrigido erro visual "[object HTMLDivElement]" na lista de Processos apensos / relacionados do Escrivão.']],
      ['4.2.25', ['Novo suporte dedicado ao TJDFT legado (cache-internet.tjdft.jus.br/cgi-bin/tjcgi1): lê movimentações das tabelas da tela e baixa/extrai automaticamente Certidões, Decisões, Denúncia, Incidência Penal, Documentos Expedidos e Outras Partes.']],
      ['4.2.24', ['Adicionado aviso nos blocos de Vínculos na sessão e Processos apensos / relacionados lembrando que um processo listado pode não ser apenso e deve ser analisado individualmente.']],
      ['4.2.23', ['Suporte dedicado ao TJMA Jurisconsult (jurisconsult.tjma.jus.br): extrai movimentações e datas direto da API JSON, detecta troca de processo na SPA, nomeia o PDF público corretamente e filtra payloads de gera_captcha/site_infos da memória.']],
      ['4.2.21', ['Novo suporte dedicado ao TRT-5 (www.trt5.jus.br/consulta-processo): lê movimentações de #movimentos-processo e peças/despachos com URLs criptografadas em Base64 (clique em "Revarrer + ler anexos" para baixar as peças).']],
      ['4.2.20', ['Diagnóstico aprimorado: ignora menus/cabeçalhos/redes sociais na amostra de links e inclui estrutura de tabelas e Shadow DOM do conteúdo principal (facilita mapear portais como TRT-5).']],
      ['4.2.19', ['Botão ⏹ Parar agora fica visível durante toda a varredura interativa e expansão no Jusbrasil (e demais tribunais), liberando cliques manuais imediatamente ao parar.', 'Leitura de PDFs pelas movimentações e documentos do Jusbrasil muito mais rápida: avança logo que a SignedUrl chega (sem esperar 1,2s por card) e reduz a espera em movimentações sem anexo.']],
      ['4.2.18', ['Jusbrasil BGC: corrigido o clique automático em "Carregar mais" ao trocar para as abas Documentos/Movimentações (SPA) e entre lotes de anexos (LoadMoreAttachmentsByLawsuit).']],
      ['4.2.17', ['Corrigido layout do Patch Notes (não fica mais esmagado no painel) e largura máxima em telas/iframes estreitos.', 'Correções gerais da auditoria: deadlock/timer no OCR, OABs com ponto de milhar (ex.: 12.345), parágrafos § 2ºA no Escrivão, limpeza de totalSessao, preservação do OCR ao revarrer e proteção do watchdog em SPAs.']],
      ['4.2.16', ['Adicionado botão de Novidades / Patch Notes com a versão atual direto no painel.']],
      ['4.2.15', ['Novo cruzamento ⚖️ Mesmo Advogado / OAB (Identidade) separado de apensos, avisando quando o outro processo já tem CPF extraído na sessão.']],
      ['4.2.14', ['Bloqueados falsos nomes de réu vindos de menus do e-SAJ (ex.: "CONSULTA DE REQUISITORIOS").']],
      ['4.2.12', ['Corrigido falso positivo de classe "Recurso" em ações cíveis e validação cronológica do Processo Principal (não aponta ano mais novo como origem).']],
      ['4.2.11', ['Revisão de Apensos e Vínculos: filtro contra jurisprudência/FAC e 3 níveis claros (Forte, Provável e Fraco).']],
      ['4.2.10', ['Suporte completo ao TJMG legado (proc_peca_movimentacao.jsp + tabela de movimentações) e SEEU (expansão automática dos botões +).']],
      ['4.2.7', ['OCR local (Tesseract) em pool paralelo de até 3 workers, cache em memória para links expirados do Jusbrasil e telemetria passo a passo.']],
      ['4.2.4', ['Detecção inteligente de páginas escaneadas mesmo com tarja/carimbo digital lateral do e-SAJ/PJe.']],
      ['4.2.3', ['Painel fixo no canto inferior esquerdo com botão ◨/◧ para alternar entre esquerda e direita (sem sair andando pela tela).']],
      ['4.2.2', ['Eliminados avisos de CSP (javascript:) no e-SAJ/Projudi e erros de Mixed Content em links institucionais.']]
    ];
    ui.notesBox = h('div', { class: 'izanagi-notes-box', hidden: true },
      h('div', { class: 'izanagi-banner-head', style: 'margin-bottom:4px' },
        h('span', { class: 'izanagi-section-title', style: 'margin:0' }, `📋 Novidades do Izanagi (v${VERSAO})`),
        h('button', { class: 'izanagi-btn-sec', style: 'padding:1px 6px;font-size:10px', onclick: () => { ui.notesBox.hidden = true; } }, '✕')),
      PATCH_NOTES.map(([ver, itens]) =>
        h('div', { class: 'izanagi-note-ver' },
          h('strong', { style: 'color:var(--accent-gold)' }, `v${ver}`),
          h('ul', { class: 'izanagi-note-list' }, itens.map((tx) => h('li', null, tx))))));
    ui.gameBox = h('div', { class: 'izanagi-game-box', hidden: true });
    let gameCtrl = null;
    const fecharGame = () => {
      if (gameCtrl && typeof gameCtrl.pausar === 'function') gameCtrl.pausar();
      if (ui.gameBox) ui.gameBox.hidden = true;
    };
    const toggleGame = () => {
      if (host && host.style.display === 'none') alternarPainel(true);
      if (opts.minimizado) alternarMin();
      if (ui.notesBox) ui.notesBox.hidden = true;
      if (!ui.gameBox.hidden) {
        fecharGame();
        return;
      }
      ui.gameBox.hidden = false;
      if (!gameCtrl && self.IzanagiGame && typeof self.IzanagiGame.mount === 'function') {
        gameCtrl = self.IzanagiGame.mount(ui.gameBox, fecharGame);
      } else if (gameCtrl && typeof gameCtrl.sortearCanal === 'function') {
        gameCtrl.sortearCanal();
      }
      ui.gameBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    fecharGameRef = fecharGame;
    toggleGameRef = toggleGame;
    if (!window.__izanagiSecretKeyBound) {
      window.__izanagiSecretKeyBound = true;
      const SEGREDO = ['w', 'a', 's', 'd'];
      let seqIdx = 0;
      let seqTs = 0;
      const ehEditavel = (el) => !!(el && (
        el.isContentEditable ||
        el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.tagName === 'SELECT'
      ));
      window.addEventListener('keydown', (e) => {
        if (!self.IzanagiGame || e.ctrlKey || e.altKey || e.metaKey || !e.key) return;
        if (ehEditavel(e.target) || ehEditavel(document.activeElement) || ehEditavel(shadow && shadow.activeElement)) return;
        const agora = Date.now();
        if (agora - seqTs > 2500) seqIdx = 0;
        const k = e.key.toLowerCase();
        if (k === SEGREDO[seqIdx]) {
          seqIdx++;
          seqTs = agora;
          if (seqIdx === SEGREDO.length) {
            seqIdx = 0;
            if (toggleGameRef) toggleGameRef();
          }
        } else {
          seqIdx = (k === SEGREDO[0]) ? 1 : 0;
          seqTs = seqIdx ? agora : 0;
        }
      }, true);
    }
    ui.secoes = h('div', { class: 'izanagi-secoes-grid' });
    ui.escSecoes = h('div', { class: 'izanagi-velvet', style: 'display:flex;flex-direction:column;gap:10px', hidden: true });
    const trocarAba = (aba) => {
      ui.aba = aba;
      ui.secoes.hidden = aba !== 'dados';
      ui.escSecoes.hidden = aba !== 'escrivao';
      ui.abaDados.classList.toggle('ativa', aba === 'dados');
      ui.abaEsc.classList.toggle('ativa', aba === 'escrivao');
      if (ui.painel) ui.painel.classList.toggle('modo-velvet', aba === 'escrivao');
      atualizarUI();
    };
    ui.abaDados = h('button', { class: 'izanagi-aba ativa', onclick: () => trocarAba('dados') }, '🆔 Dados');
    ui.abaEscTxt = h('span', null, 'Velvet');
    ui.abaEsc = h('button', { class: 'izanagi-aba aba-velvet', onclick: () => trocarAba('escrivao') },
      urlLogoVelvetLimo ? h('img', { class: 'izanagi-tab-ico', src: urlLogoVelvetLimo, alt: '', 'aria-hidden': 'true' }) : '⚖️ ',
      ui.abaEscTxt);
    ui.abas = h('div', { class: 'izanagi-abas' }, ui.abaDados, E ? ui.abaEsc : null);
    ui.aba = 'dados';
    ui.btnLimparBusca = h('button', {
      class: 'izanagi-input-clear',
      hidden: true,
      title: 'Limpar busca',
      onclick: () => {
        ui.termo.value = '';
        ui.btnLimparBusca.hidden = true;
        if (ui.resultsBox) ui.resultsBox.hidden = true;
        if (ui.results) ui.results.textContent = '';
        documentosAcessiveis().forEach((dIt) => dIt.querySelectorAll('.izanagi-highlight').forEach((e) => e.classList.remove('izanagi-highlight')));
        ui.termo.focus();
      }
    }, '✕');
    ui.termo = h('input', {
      class: 'izanagi-input',
      placeholder: 'Buscar nas cartas/PDFs (penhora, alvará, cpf)…',
      oninput: () => { ui.btnLimparBusca.hidden = !ui.termo.value; },
      onkeydown: (e) => {
        if (e.key === 'Enter') buscar(ui.termo.value.trim());
        else if (e.key === 'Escape') {
          ui.termo.value = '';
          ui.btnLimparBusca.hidden = true;
          if (ui.resultsBox) ui.resultsBox.hidden = true;
          if (ui.results) ui.results.textContent = '';
          documentosAcessiveis().forEach((dIt) => dIt.querySelectorAll('.izanagi-highlight').forEach((elH) => elH.classList.remove('izanagi-highlight')));
        }
      }
    });

    const cbAuto = h('input', { type: 'checkbox', onchange: (e) => { opts.autoAnexos = e.target.checked; salvarOpts(); } });
    const cbInt = h('input', {
      type: 'checkbox',
      onchange: (e) => {
        opts.incluirIntimacoes = e.target.checked;
        salvarOpts();
        if (opts.incluirIntimacoes) {
          setStatus('Lendo cartas e anexos do processo…');
          varrer(true);
        }
      }
    });
    ui.cbAuto = cbAuto; ui.cbInt = cbInt;

    ui.optsBox = h('div', { class: 'izanagi-opts-box', hidden: true },
      h('div', { class: 'jr-opts' },
        h('label', null, cbAuto, 'Ler anexos automaticamente (até ' + MAX_AUTO + ' por varredura)'),
        h('label', null, cbInt, 'Incluir links de intimação/citação (lê todas as cartas)')));

    const alternarLargura = () => {
      opts.largo = !opts.largo;
      if (ui.painel) ui.painel.classList.toggle('largo', opts.largo);
      if (ui.btnLargura) {
        ui.btnLargura.classList.toggle('ativo', opts.largo);
        ui.btnLargura.title = opts.largo ? 'Voltar para largura padrão' : 'Expandir largura do painel';
      }
      salvarOpts();
    };

    const painel = h('div', { class: 'jr-panel min' },
      h('div', { class: 'izanagi-header', ondblclick: () => alternarMin() },
        h('div', { style: 'display:flex;align-items:center;gap:5px' },
          h('span', { class: 'izanagi-busy-dot', title: 'Varredura / OCR em andamento' }),
          h('span', { class: 'izanagi-title', title: 'Clique no botão de expandir ou dê duplo clique no topo' }, criarLogosCabecalho(), h('span', null, 'Izanagi')),
          ui.miniCnt,
          ui.miniAlert,
          ui.sistema),
        h('div', { class: 'jr-row' },
          (ui.btnLargura = h('button', { class: 'izanagi-btn-sec izanagi-icon-btn izanagi-btn-largura', title: 'Expandir largura do painel', onclick: (e) => { e.stopPropagation(); alternarLargura(); }, ondblclick: (e) => e.stopPropagation() }, criarIconeSvg('largura'))),
          (ui.btnLado = h('button', { class: 'izanagi-btn-sec izanagi-icon-btn', title: 'Mover para o canto inferior direito', onclick: (e) => { e.stopPropagation(); alternarLado(); }, ondblclick: (e) => e.stopPropagation() }, criarIconeSvg('lado-dir'))),
          (ui.btnMin = h('button', { class: 'izanagi-btn-sec izanagi-icon-btn', title: 'Expandir painel', onclick: (e) => { e.stopPropagation(); alternarMin(); }, ondblclick: (e) => e.stopPropagation() }, criarIconeSvg('expandir'))),
          h('button', { class: 'izanagi-btn-sec izanagi-icon-btn', title: 'Ocultar (Alt+J reexibe)', onclick: (e) => { e.stopPropagation(); alternarPainel(false); }, ondblclick: (e) => e.stopPropagation() }, criarIconeSvg('fechar')))),
      h('div', { class: 'izanagi-tv-bar' }),
      h('div', { class: 'izanagi-top-area' },
        h('div', { class: 'izanagi-input-group' }, h('div', { class: 'izanagi-input-wrap' }, ui.termo, ui.btnLimparBusca), h('button', { class: 'izanagi-btn', onclick: () => buscar(ui.termo.value.trim()) }, 'Buscar')),
        ui.status,
        h('div', { class: 'izanagi-stats-bar' }, stat('Movs', 'var(--blue)', 'movs'), stat('Telas', 'var(--success-green)', 'telas'), stat('PDFs', 'var(--accent-gold)', 'pdfs'), stat('Sessão', '#818cf8', 'sessao')),
        h('div', { class: 'izanagi-proc-bar' }, h('span', { class: 'jr-muted', style: 'flex-shrink:0' }, 'Processo:'), ui.processo, ui.btnCopyProc),
        ui.abas),
      h('div', { class: 'izanagi-body' },
        ui.resultsBox,
        ui.vinculosBox,
        ui.ocrBox,
        ui.secoes,
        ui.escSecoes),
      ui.toast,
      ui.optsBox,
      ui.gameBox,
      ui.notesBox,
      h('div', { class: 'jr-foot' },
        h('div', { class: 'jr-foot-primary' },
          h('button', { class: 'izanagi-btn', title: 'Varre a tela e lê todos os anexos', onclick: () => varrer(true) }, 'Revarrer + ler anexos'),
          (ui.btnParar = h('button', { class: 'izanagi-btn-sec izanagi-btn-parar', hidden: true, title: 'Interromper a varredura e downloads em andamento', onclick: pararVarredura }, '⏹ Parar')),
          h('button', { class: 'izanagi-btn-sec', title: 'Copia ficha completa (dados, vínculos e Velvet)', onclick: (e) => copiar(gerarResumoCompleto(), 'Ficha completa', e.currentTarget) }, 'Copiar ficha')),
        h('div', { class: 'jr-foot-tools' },
          h('button', { class: 'izanagi-btn-sec', title: 'Exportar dados coletados em CSV', onclick: baixarCSV }, 'CSV'),
          h('button', { class: 'izanagi-btn-sec', title: 'Copia um relatório técnico (sem o texto dos documentos)', onclick: diagnosticar }, 'Diag'),
          h('button', { class: 'izanagi-btn-sec', title: 'Opções de leitura automática e intimações', onclick: () => { ui.optsBox.hidden = !ui.optsBox.hidden; } }, '⚙️ Opções'),
          h('button', { class: 'izanagi-btn-sec', title: `Ver novidades e patch notes da v${VERSAO}`, onclick: () => { if (ui.gameBox && !ui.gameBox.hidden) fecharGame(); ui.notesBox.hidden = !ui.notesBox.hidden; if (!ui.notesBox.hidden) ui.notesBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, `v${VERSAO}`),
          h('button', { class: 'izanagi-btn-sec izanagi-btn-limpar', title: 'Limpar dados da aba atual', onclick: () => { resetar(); atualizarUI(); setStatus('Dados limpos. Clique em "Revarrer + ler anexos" para ler novamente.'); } }, 'Limpar'))));
    ui.painel = painel;

    const cssUrl = safeGetURL('styles.css');
    if (cssUrl) shadow.append(h('link', { rel: 'stylesheet', href: cssUrl }));
    shadow.append(painel);
    alvoMount.append(host);

    try {
      chrome.storage.local.get('izanagi_opts', (r) => {
        if (chrome.runtime.lastError) return;
        const salvo = (r && r.izanagi_opts) || {};
        if (typeof salvo.autoAnexos === 'boolean') opts.autoAnexos = salvo.autoAnexos;
        if (typeof salvo.incluirIntimacoes === 'boolean') opts.incluirIntimacoes = salvo.incluirIntimacoes;
        if (typeof salvo.largo === 'boolean') {
          opts.largo = salvo.largo;
          painel.classList.toggle('largo', opts.largo);
          if (ui.btnLargura) {
            ui.btnLargura.classList.toggle('ativo', opts.largo);
            ui.btnLargura.title = opts.largo ? 'Voltar para largura padrão' : 'Expandir largura do painel';
          }
        }
        cbAuto.checked = opts.autoAnexos;
        cbInt.checked = opts.incluirIntimacoes;
        if (!usuarioTocouMin && typeof salvo.minimizado === 'boolean') {
          opts.minimizado = salvo.minimizado;
          painel.classList.toggle('min', opts.minimizado);
          if (ui.btnMin) {
            ui.btnMin.textContent = '';
            ui.btnMin.append(ui.criarIconeSvg(opts.minimizado ? 'expandir' : 'minimizar'));
            ui.btnMin.title = opts.minimizado ? 'Expandir painel' : 'Minimizar painel';
          }
        }
        if (salvo.lado === 'esq' || salvo.lado === 'dir') {
          opts.lado = salvo.lado;
        }
        aplicarPosicaoPainel();
        if (!opts.minimizado) agendarUI();
      });
    } catch (e) {}
    aplicarPosicaoPainel();
    cbAuto.checked = opts.autoAnexos;
    cbInt.checked = opts.incluirIntimacoes;
  }

  function aplicarPosicaoPainel() {
    if (!host) return;
    const dir = opts.lado === 'dir';
    host.style.top = 'auto';
    host.style.bottom = '15px';
    host.style.left = dir ? 'auto' : '15px';
    host.style.right = dir ? '15px' : 'auto';
    if (ui.btnLado) {
      ui.btnLado.textContent = '';
      if (ui.criarIconeSvg) ui.btnLado.append(ui.criarIconeSvg(dir ? 'lado-esq' : 'lado-dir'));
      ui.btnLado.title = dir ? 'Mover para o canto inferior esquerdo' : 'Mover para o canto inferior direito';
    }
  }

  function alternarLado() {
    opts.lado = opts.lado === 'dir' ? 'esq' : 'dir';
    aplicarPosicaoPainel();
    salvarOpts();
  }

  function garantirDentroDaTela() {
    aplicarPosicaoPainel();
  }

  function alternarMin() {
    usuarioTocouMin = true;
    const min = ui.painel.classList.toggle('min');
    opts.minimizado = min;
    if (min && fecharGameRef) fecharGameRef();
    if (ui.btnMin) {
      ui.btnMin.textContent = '';
      if (ui.criarIconeSvg) ui.btnMin.append(ui.criarIconeSvg(min ? 'expandir' : 'minimizar'));
      ui.btnMin.title = min ? 'Expandir painel' : 'Minimizar painel';
    }
    salvarOpts();
    aplicarPosicaoPainel();
    if (!min) {
      atualizarUI();
      if (processo) agendarCruzamentoVinculos();
    }
  }

  function alternarPainel(mostrar) {
    if (!host) return;
    const visivel = host.style.display !== 'none';
    const novo = typeof mostrar === 'boolean' ? mostrar : !visivel;
    host.style.display = novo ? 'block' : 'none';
    if (!novo && fecharGameRef) fecharGameRef();
    if (novo) { aplicarPosicaoPainel(); sigVinc = sigOcr = sigRepo = sigEsc = ''; agendarUI(); }
  }

  // ---------------------------------------------------------------- Escrivão (motivos, decisões, juízo, apensos)
  const fontesExpandidas = new Set();
  const olhosAbertos = new Map();
  let docMetaVer = 0;

  function chipFonte(f, valorExtra) {
    const d = obterMetaDoc(f.url || f.pdfUrl, f.cdDoc);
    const pagPdf = ehAbaPdfDireto() ? acharPaginaNoPdfAba(valorExtra || (f && f.valor), f && f.ctx) : 0;
    const rot = ((d && montarRotuloFonte(d, f.tipo)) || f.rotulo || 'Documento') + (pagPdf > 0 ? ` · pág. ${pagPdf}` : '');
    const fAlvo = valorExtra ? Object.assign({}, f, { valor: valorExtra }) : f;
    return h('span', {
      class: 'jr-src-chip ' + (f.tipo === 'tela' ? 'tela' : 'pdf'),
      title: ehAbaPdfDireto()
        ? (pagPdf > 0 ? `Clique para ir à página ${pagPdf} do PDF` : 'Clique para localizar no PDF atual')
        : 'Clique para destacar este documento na página',
      onclick: () => irParaCarta(fAlvo)
    }, (f.tipo === 'tela' ? '🖥️ ' : '📄 ') + rot);
  }
  function montarFontesRecolhiveis(fontes, chaveExpand, limite, renderChipFn) {
    const wrap = h('div', { class: 'jr-sources' });
    const renderizar = () => {
      wrap.textContent = '';
      const aberto = fontesExpandidas.has(chaveExpand);
      const lista = (aberto || fontes.length <= limite) ? fontes : fontes.slice(0, limite);
      lista.forEach((f, idx) => wrap.append(renderChipFn(f, idx)));
      if (fontes.length > limite) {
        const ocultas = fontes.length - limite;
        wrap.append(h('button', {
          class: 'jr-src-more',
          title: aberto ? 'Recolher documentos extras' : `Mostrar mais ${ocultas} documento(s)`,
          onclick: (e) => {
            e.stopPropagation();
            if (aberto) fontesExpandidas.delete(chaveExpand);
            else fontesExpandidas.add(chaveExpand);
            renderizar();
          }
        }, aberto ? '− recolher' : `+${ocultas} doc${ocultas > 1 ? 's' : ''}`));
      }
    };
    renderizar();
    return wrap;
  }
  function linhaCopiavel(valor, rotulo, fontes, extra) {
    return h('div', { class: 'jr-item-wrap' },
      h('div', { class: 'jr-item' },
        h('span', { class: 'jr-item-val' }, valor, extra || null),
        h('button', { class: 'jr-copy', title: 'Copiar', onclick: (e) => copiar(valor, rotulo, e.currentTarget) }, '⧉')),
      fontes && fontes.length ? montarFontesRecolhiveis(fontes, 'esc|' + rotulo + '|' + valor.slice(0, 40), 3, (f) => chipFonte(f, valor)) : null);
  }
  // Junta o que foi lido em todos os anexos (o mais recente primeiro).
  function consolidarEscrivao() {
    const normDataOrd = (dt) => {
      const m = /^\s*(\d{2})[./-](\d{2})[./-](\d{2,4})\b/.exec(String(dt || ''));
      if (!m) return '00000000';
      const ano = m[3].length === 2 ? '20' + m[3] : m[3];
      return ano + m[2] + m[1];
    };
    const addFonteUnica = (lista, f) => {
      const fId = (f && f.url || '') + '|' + (f && f.rotulo || '');
      if (!lista.some((x) => ((x && x.url || '') + '|' + (x && x.rotulo || '')) === fId)) lista.push(f);
    };
    const docs = [...escDocs.values()].sort((a, b) => normDataOrd(b.data).localeCompare(normDataOrd(a.data)));
    const motivos = new Map(), decisoes = [], juizos = new Map(), apensos = new Map(), alertas = new Set(), artigos = new Map();
    const pesoMotivo = new Map(), outros = new Map();
    let juizoCapa = null;
    for (const { fonte, r } of docs) {
      if (r.motivo) {
        if (!motivos.has(r.motivo)) motivos.set(r.motivo, []);
        addFonteUnica(motivos.get(r.motivo), fonte);
        // sentença/acórdão > denúncia > decisão > assunto da capa > outros documentos
        const pm = pesoMotivo.get(r.motivo) || { max: 0, soma: 0, tipo: '' };
        const pz = r.peso || 1;
        if (pz > pm.max) { pm.max = pz; pm.tipo = r.tipoDoc || ''; }
        pm.soma += pz;
        pesoMotivo.set(r.motivo, pm);
      }
      for (const o of r.outrosProcessos || []) {
        const k = o.numero || '(sem número)';
        if (!outros.has(k)) outros.set(k, { numero: o.numero, crimes: [], fontes: [] });
        for (const cr of o.crimes) if (!outros.get(k).crimes.includes(cr)) outros.get(k).crimes.push(cr);
        addFonteUnica(outros.get(k).fontes, fonte);
      }
      for (const a of r.artigos || []) { if (!artigos.has(a.rotulo)) artigos.set(a.rotulo, { a, fontes: [] }); addFonteUnica(artigos.get(a.rotulo).fontes, fonte); }
      for (const dc of r.decisoes) decisoes.push({ dc, fonte });
      if (r.juizo) { if (!juizos.has(r.juizo)) juizos.set(r.juizo, []); addFonteUnica(juizos.get(r.juizo), fonte); if (r.juizoCapa) juizoCapa = r.juizo; }
      const pesoTipoAp = { apenso: 6, origem: 6, precatória: 5, execução: 5, incidente: 4, desmembrado: 4, 'inquérito/TC': 3, relacionado: 1 };
      for (const ap of r.apensos) {
        if (!apensos.has(ap.numero)) {
          apensos.set(ap.numero, { ap: Object.assign({}, ap), fontes: [] });
        } else {
          const cur = apensos.get(ap.numero).ap;
          const eraCapa = !!cur.origemCapa;
          cur.vezes = (cur.vezes || 1) + (ap.vezes || 1);
          if (ap.confirmado) cur.confirmado = true;
          if (ap.origemCapa) cur.origemCapa = true;
          if ((pesoTipoAp[ap.tipo] || 0) > (pesoTipoAp[cur.tipo] || 0)) cur.tipo = ap.tipo;
          if (ap.trecho && (!cur.trecho || (ap.origemCapa && !eraCapa))) cur.trecho = ap.trecho;
        }
        const fList = apensos.get(ap.numero).fontes;
        const fId = (fonte.url || '') + '|' + (fonte.rotulo || '');
        if (!fList.some((x) => ((x.url || '') + '|' + (x.rotulo || '')) === fId)) fList.push(fonte);
      }
      for (const al of r.alertas) alertas.add(al);
    }
    // Deduplica decisões idênticas e descarta duplicata com "[data]" quando já existe decisão datada do mesmo tipo
    const tiposComData = new Set(decisoes.filter((x) => !/\[data\]/.test(x.dc.texto)).map((x) => x.dc.tipo));
    const vistosDec = new Set();
    const decisoesLimpas = [];
    for (const item of decisoes) {
      if (/\[data\]/.test(item.dc.texto) && tiposComData.has(item.dc.tipo)) continue;
      const kDec = item.dc.tipo + '|' + item.dc.texto;
      if (vistosDec.has(kDec)) continue;
      vistosDec.add(kDec);
      decisoesLimpas.push(item);
    }
    if (!decisoesLimpas.some((x) => /\[data\]/.test(x.dc.texto))) {
      alertas.delete('Data da decisão não encontrada no documento: complete [data].');
    }
    // motivos em ordem de confiança (o primeiro vai pro rascunho)
    const motivosOrd = new Map([...motivos.entries()].sort((a, b) => {
      const pa = pesoMotivo.get(a[0]) || { max: 0, soma: 0 }, pb = pesoMotivo.get(b[0]) || { max: 0, soma: 0 };
      return (pb.max - pa.max) || (pb.soma - pa.soma) || (b[1].length - a[1].length);
    }));
    return { motivos: motivosOrd, pesoMotivo, outros, juizoCapa, decisoes: decisoesLimpas, juizos, apensos, alertas, artigos, leve: docs.some((x) => x.r.naturezaLeve) };
  }
  function rascunhoEscrivao(c) {
    const motivo = [...c.motivos.entries()][0];   // já vem ordenado por confiança (sentença > denúncia > assunto)
    // juízo: o da capa do processo vale mais; senão, o mais citado nos anexos
    const juizo = c.juizoCapa && c.juizos.has(c.juizoCapa) ? [c.juizoCapa, c.juizos.get(c.juizoCapa)] : [...c.juizos.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    const uf = (processo && E.ufDoCnj(processo)) || '[UF]';
    const num = processo ? E.cnjCurto(processo) : '[nº]';
    const ref = c.leve ? ' (ref. termo circunstanciado S/Nº - crime de natureza leve)' : '';
    // Regras do Velvet: decisão mais recente primeiro; arquivamento/baixa vale mais que absolvição e prevalece;
    // condenação seguida de extinção sai junto ("com posterior extinção da punibilidade em [data]").
    const ds = c.decisoes.filter((x) => x.dc.tipo !== 'trânsito' && !/^Trânsito/.test(x.dc.texto) && x.dc.tipo !== 'suspensão');
    const arq = ds.find((x) => x.dc.tipo === 'arquivamento' || x.dc.tipo === 'baixa');
    let sit = '';
    if (arq) sit = arq.dc.texto;
    else if (ds.length) {
      const prim = ds[0], cond = ds.find((x) => x.dc.tipo === 'condenação');
      if (prim.dc.tipo === 'extinção' && cond && /em \d/.test(prim.dc.texto)) {
        const dt = (prim.dc.texto.match(/em (\d{2}\.\d{2}\.\d{4}|\d{2}\/\d{2}\/\d{4})/) || [])[1];
        sit = dt ? cond.dc.texto.replace(/\.$/, '') + `, com posterior extinção da punibilidade em ${dt}.` : prim.dc.texto;
      } else sit = prim.dc.texto;
    } else { const sus = c.decisoes.find((x) => x.dc.tipo === 'suspensão'); if (sus) sit = sus.dc.texto; }
    // situação sem data é escrita mesmo assim, sem o "[data]" (regra do Velvet para TJ)
    if (sit) sit = sit.replace(/,? em \[data\](?=[.,])/g, '').replace(/\s+\./g, '.');
    const orgao = juizo ? juizo[0] : '[vara]';
    const artigo = juizo && typeof E.artigoPor === 'function' ? E.artigoPor(orgao) : 'pela';
    if (!motivo && !sit) return `Consta processo ${num}${ref} ${artigo} ${orgao}, ${uf}, não constando motivo e situação atual.`;
    return `Consta processo ${num}${ref} ${artigo} ${orgao}, ${uf}, por ${motivo ? motivo[0] : 'não constando motivo'}.` +
      (sit ? ' ' + sit : ' Não consta situação atual.');
  }
  function botoesPuloCNJ(cnj, urlSalva) {
    if (!cnj || typeof P.urlsParaCNJ !== 'function') return null;
    const u = P.urlsParaCNJ(cnj);
    const destinoRaw = urlSalva || u.urlTribunal;
    const destinoTrib = destinoRaw && ehUrlSegura(destinoRaw) ? destinoRaw : null;
    const jbSafe = u.urlJusbrasil && ehUrlSegura(u.urlJusbrasil) ? u.urlJusbrasil : null;
    const escSafe = u.urlEscavador && ehUrlSegura(u.urlEscavador) ? u.urlEscavador : null;
    return h('span', { class: 'izanagi-jump-group' },
      destinoTrib ? h('a', {
        class: 'izanagi-jump-btn',
        href: destinoTrib,
        target: '_blank',
        rel: 'noopener noreferrer',
        title: `Abrir ${cnj} no ${u.sigla}`,
        onclick: (e) => e.stopPropagation()
      }, `↗ ${u.sigla}`) : null,
      jbSafe ? h('a', {
        class: 'izanagi-jump-btn jb',
        href: jbSafe,
        target: '_blank',
        rel: 'noopener noreferrer',
        title: `Abrir ${cnj} no Jusbrasil BGC`,
        onclick: (e) => e.stopPropagation()
      }, '↗ JB') : null,
      escSafe ? h('a', {
        class: 'izanagi-jump-btn',
        href: escSafe,
        target: '_blank',
        rel: 'noopener noreferrer',
        title: `Pesquisar ${cnj} no Escavador`,
        onclick: (e) => e.stopPropagation()
      }, '↗ Esc') : null);
  }

  function renderVinculosBox() {
    if (!ui.vinculosBox) return;
    ui.vinculosBox.textContent = '';
    const temPrincipal = !!procPrincipal;
    const temVinculos = vinculosSessao.length > 0;
    const ehTjspProc = /(?:^|\.)tjsp\.jus\.br$/i.test(location.hostname || '') && !ehPaginaDeLista();
    const temAlertasOp = alertasOp.size > 0 || ehTjspProc;
    ui.vinculosBox.hidden = !temPrincipal && !temVinculos && !temAlertasOp;
    if (!temPrincipal && !temVinculos && !temAlertasOp) return;

    if (temPrincipal) {
      ui.vinculosBox.append(
        h('div', { class: 'izanagi-banner-principal' },
          h('div', { class: 'izanagi-banner-head' },
            h('span', { class: 'izanagi-badge badge-cpf' }, `🏛️ PROCESSO PRINCIPAL (origem de ${procPrincipal.classeDerivada})`),
            botoesPuloCNJ(procPrincipal.numero)),
          h('div', { class: 'izanagi-banner-row' },
            h('strong', { style: 'font-variant-numeric:tabular-nums' }, procPrincipal.numero),
            h('button', { class: 'jr-copy', title: 'Copiar CNJ principal (Shift+clique: só dígitos)', onclick: (e) => copiar(e.shiftKey ? procPrincipal.numero.replace(/\D/g, '') : procPrincipal.numero, e.shiftKey ? 'CNJ principal (só dígitos)' : 'Processo principal', e.currentTarget) }, '⧉')))
      );
    }

    if (temVinculos) {
      const listaEl = vinculosSessao.map((v) =>
        h('div', { class: 'izanagi-vinc-card ' + v.nivel },
          h('div', { class: 'izanagi-banner-head' },
            h('span', { class: 'izanagi-badge ' + (v.nivel === 'forte' ? 'badge-cpf' : (v.nivel === 'provavel' ? 'badge-mae' : 'badge-identidade')) },
              v.nivel === 'forte' ? '🔗 VÍNCULO CONFIRMADO' : (v.nivel === 'provavel' ? '🔗 PROVÁVEL VÍNCULO' : '⚖️ MESMA OAB (IDENTIDADE)')),
            botoesPuloCNJ(v.cnj, v.url)),
          h('div', { class: 'izanagi-banner-row' },
            h('strong', { style: 'font-variant-numeric:tabular-nums' }, v.cnj, v.classe ? h('span', { class: 'jr-muted', style: 'margin-left:5px;font-weight:400' }, `(${v.classe})`) : null),
            h('button', { class: 'jr-copy', title: 'Copiar CNJ vinculado (Shift+clique: só dígitos)', onclick: (e) => copiar(e.shiftKey ? v.cnj.replace(/\D/g, '') : v.cnj, e.shiftKey ? 'CNJ vinculado (só dígitos)' : 'CNJ vinculado', e.currentTarget) }, '⧉')),
          h('div', { class: 'izanagi-vinc-motivos' }, v.motivos.join(' · ')),
          v.nivel === 'identidade'
            ? h('div', { class: 'izanagi-op-tip', style: 'color:#c4b5fd' }, v.outroTemCpf ? '💡 O outro processo já tem CPF extraído na sessão — ajuda a confirmar que é a mesma pessoa (não é apenso).' : '💡 Mesmo advogado na sessão — indício de mesma pessoa (não necessariamente apenso).')
            : (() => {
                if (v.nivel === 'fraco') return null;
                const c1 = fpSessao.classe || '';
                const c2 = v.classe || '';
                const par = [c1, c2].sort().join('+');
                let dica = '';
                if (par === 'Ação Penal+Inquérito Policial' || par === 'Ação Penal+Termo Circunstanciado') dica = '📌 Salvamento: Ação Penal é autossuficiente.';
                else if (par === 'APF+Ação Penal' || par === 'APF+Inquérito Policial') dica = '📌 Salvamento: salvar AMBOS (APF + desdobramento).';
                else if (par === 'ANPP+Inquérito Policial') dica = '📌 Salvamento: salvar AMBOS (ANPP + IP).';
                else if (par === 'APF+Medida Cautelar') dica = '📌 Salvamento: priorizar APF (data da liberdade consta nele).';
                return dica ? h('div', { class: 'izanagi-op-tip' }, dica) : null;
              })())
      );
      ui.vinculosBox.append(
        h('div', { class: 'izanagi-vinc-wrap' },
          h('div', { class: 'izanagi-banner-head', style: 'margin-bottom:4px' },
            h('span', { class: 'izanagi-section-title', style: 'margin:0' }, `🔗 Vínculos na sessão (${vinculosSessao.length})`),
            h('button', {
              class: 'izanagi-btn-sec',
              style: 'padding:1px 6px;font-size:9px',
              title: 'Limpar memória de processos desta sessão',
              onclick: () => {
                try {
                  chrome.runtime.sendMessage({ acao: 'VINCULOS_LIMPAR' }, () => {
                    if (chrome.runtime.lastError) return;
                    vinculosSessao = []; totalSessao = 0; vinculosVer++; agendarUI(); setStatus('Histórico de vínculos da sessão limpo.');
                  });
                } catch (e) {}
              }
            }, 'Limpar sessão')),
          h('div', { class: 'izanagi-op-alerta info', style: 'margin-bottom:4px;font-size:10px' }, 'ℹ️ Modo cirúrgico: exibindo apenas vínculos com prova objetiva (BO/IP, apenso, citação mútua ou mesma OAB). Confira sempre nos autos.'),
          listaEl)
      );
    }

    if (temAlertasOp) {
      const listaAlertasOp = Array.from(alertasOp.values());
      if (ehTjspProc) {
        listaAlertasOp.unshift({
          nivel: 'warn',
          texto: 'TJSP: se abriu 2 ou mais processos ao mesmo tempo, verifique se todas as movimentações ("Mais") foram abertas.'
        });
      }
      ui.vinculosBox.append(
        h('div', { class: 'izanagi-op-wrap' },
          listaAlertasOp.map((al) =>
            h('div', { class: 'izanagi-op-alerta ' + al.nivel },
              h('span', null, (al.nivel === 'warn' ? '⚠️ ' : al.nivel === 'info' ? 'ℹ️ ' : '📌 ') + al.texto),
              al.linkUrl && ehUrlSegura(al.linkUrl) ? h('a', {
                class: 'izanagi-jump-btn',
                href: al.linkUrl,
                target: '_blank',
                rel: 'noopener noreferrer',
                onclick: (e) => e.stopPropagation()
              }, al.linkTxt || '↗ Abrir') : null)
          ))
      );
    }
  }

  function renderOcrBox() {
    if (!ui.ocrBox) return;
    ui.ocrBox.textContent = '';
    if (!pdfsEscaneados.size) {
      ui.ocrBox.hidden = true;
      return;
    }
    ui.ocrBox.hidden = false;
    const itens = Array.from(pdfsEscaneados.values());
    const pend = itens.filter((it) => it.status !== 'ok').length;
    const formatarPagsOcr = (it) => {
      if (it.pagsEscaneadas && it.pagsEscaneadas.length) {
        const prev = it.pagsEscaneadas.slice(0, 6).join(', ') + (it.pagsEscaneadas.length > 6 ? '…' : '');
        return ` (págs. ${prev}${it.pags ? '/' + it.pags : ''})`;
      }
      return it.pags ? ` (${it.pags}p · todas)` : '';
    };
    ui.ocrBox.append(
      h('div', { class: 'izanagi-vinc-wrap' },
        h('div', { class: 'izanagi-banner-head', style: 'margin-bottom:2px' },
          h('span', { class: 'izanagi-section-title', style: 'margin:0' }, `🖼️ Páginas com imagem (${itens.length})`),
          pend > 0 ? h('button', {
            class: 'izanagi-btn',
            style: 'padding:2px 8px;font-size:10px',
            disabled: ocrLoteAtivo || ocrReqsAtivos.size > 0,
            title: 'Tenta ler com OCR local (Tesseract) apenas nas páginas com imagem (até 15 págs/PDF)',
            onclick: () => executarOcrTodos()
          }, (ocrLoteAtivo || ocrReqsAtivos.size > 0) ? `Lendo OCR${ocrLoteTotal ? ' (' + ocrLoteFeitos + '/' + ocrLoteTotal + ')' : '…'}` : `Tentar OCR (${pend})`) : h('span', { class: 'izanagi-badge badge-ok' }, '✅ OCR lido')),
        h('div', { class: 'izanagi-op-alerta warn', style: 'font-size:10px' },
          '⚠️ Atenção: há documento(s) com páginas em imagem abaixo. Como o leitor de imagem (OCR) ainda não está 100%, analise essas páginas uma por uma no portal/Jusbrasil.'),
        itens.map((it) => {
          const sufixoPags = formatarPagsOcr(it);
          const fonteDoc = { url: it.url, pdfUrl: it.pdfUrl, cdDoc: it.cdDoc, rotulo: it.titulo, elLinha: it.metaDoc && it.metaDoc.elLinha };
          const linkDireto = obterUrlAberturaDoc(it.metaDoc, it);
          return h('div', { class: 'izanagi-banner-row', style: 'padding:4px 0;border-top:1px solid rgba(255,255,255,0.06)' },
            h('span', {
              class: 'jr-item-val',
              style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:600',
              title: `${it.titulo}${sufixoPags}\nClique para localizar este documento na página`,
              onclick: () => irParaCarta(fonteDoc)
            }, `${it.titulo}${sufixoPags}`),
            linkDireto ? h('a', {
              class: 'jr-src-open',
              href: linkDireto,
              target: '_blank',
              rel: 'noopener',
              title: 'Abrir PDF em nova aba para conferência manual',
              onclick: (e) => e.stopPropagation()
            }, '↗') : null,
            it.status === 'ok'
              ? h('span', { class: 'izanagi-badge badge-ok', style: 'font-size:9px;flex-shrink:0' }, `✅ OCR (${it.chars}c)`)
              : h('button', {
                  class: 'izanagi-btn-sec',
                  style: 'padding:2px 7px;font-size:10px;flex-shrink:0',
                  title: it.erro ? `Último erro: ${it.erro}` : 'Executar OCR cirúrgico nas páginas com imagem deste PDF',
                  disabled: ocrLoteAtivo || it.status === 'rodando',
                  onclick: () => executarOcrItem(it)
                }, it.status === 'rodando' ? '⏳ Lendo…' : (it.status === 'erro' ? '↻ Tentar OCR' : '🔍 OCR')));
        }))
    );
  }

  function renderEscrivao() {
    const c = consolidarEscrivao();
    const caixas = [];
    const vazio = !c.motivos.size && !c.decisoes.length && !c.juizos.size && !(c.outros && c.outros.size) && !c.alertas.size;
    if (ui.urlBannerVelvetLimo) {
      // Reaproveita o mesmo elemento <img> para não piscar o banner quando novos PDFs chegam em segundo plano
      if (!ui.velvetBannerEl) {
        ui.velvetBannerEl = h('div', { class: 'izanagi-velvet-banner', title: 'Velvet Room' },
          h('img', { class: 'izanagi-velvet-banner-img', src: ui.urlBannerVelvetLimo, alt: 'Velvet Room' }));
      }
      caixas.push(ui.velvetBannerEl);
    }
    if (!vazio) {
      const rasc = rascunhoEscrivao(c);
      caixas.push(h('div', { class: 'izanagi-velvet-hero' },
        h('div', { class: 'izanagi-banner-head' },
          h('span', { class: 'izanagi-section-title', style: 'margin:0;color:#D4AE57' }, '✨ Rascunho pronto (confira antes de usar)'),
          h('button', { class: 'jr-copy', style: 'padding:2px 8px;font-size:10px;font-weight:800', title: 'Copiar rascunho do Velvet', onclick: (e) => copiar(rasc, 'Rascunho do Velvet', e.currentTarget) }, '⧉ Copiar')),
        h('div', { class: 'izanagi-velvet-hero-txt' }, rasc)));
    }
    const corpo = [];
    if (vazio) corpo.push(h('div', { class: 'jr-muted' }, 'Nenhum motivo, decisão ou juízo lido nos anexos ainda.'));
    else {
      corpo.push(h('div', { class: 'izanagi-esc-sub' }, 'Motivo'));
      const rotTipo = { 'sentença': 'pela sentença', 'denúncia': 'pela denúncia', 'decisão': 'por decisão', assunto: 'pelo assunto da capa', documento: 'pelos artigos do anexo' };
      if (c.motivos.size) {
        let prim = true;
        for (const [m, f] of c.motivos) {
          const pm = c.pesoMotivo.get(m);
          corpo.push(linhaCopiavel(m, 'Motivo', f, h('span', { class: 'izanagi-badge ' + (prim ? 'badge-ok' : 'badge-fraco'), style: 'margin-left:6px;font-size:9px' }, (prim ? '✅ no rascunho · ' : '') + (rotTipo[pm && pm.tipo] || 'anexo'))));
          prim = false;
        }
      }
      else corpo.push(h('div', { class: 'jr-muted' }, 'não constando motivo'));
      if (c.artigos.size) corpo.push(h('details', { class: 'izanagi-esc-det' }, h('summary', null, `Artigos lidos (${c.artigos.size})`),
        [...c.artigos.values()].map(({ a, fontes }) => h('div', { class: 'jr-item-wrap' },
          h('div', { class: 'jr-item' }, h('span', null, h('b', null, a.rotulo), ' → ' + a.nome + (a.imput ? '' : ' (citado fora da imputação)'))),
          h('div', { class: 'jr-sources' }, fontes.map(chipFonte))))));
      if (c.decisoes.length) {
        corpo.push(h('div', { class: 'izanagi-esc-sub' }, 'Condenações e situação'));
        for (const { dc, fonte } of c.decisoes) corpo.push(linhaCopiavel(dc.texto, 'Situação', [fonte], h('span', { class: 'izanagi-badge badge-end', style: 'margin-left:6px;font-size:9px' }, dc.tipo)));
      }
      if (c.juizos.size) {
        corpo.push(h('div', { class: 'izanagi-esc-sub' }, 'Vara / Juizado'));
        for (const [j, f] of c.juizos) corpo.push(linhaCopiavel(j, 'Vara', f));
      }
      if (c.outros && c.outros.size) {
        corpo.push(h('details', { class: 'izanagi-esc-det' },
          h('summary', null, `Outros processos citados nos anexos (${c.outros.size}) — fora do rascunho`),
          [...c.outros.values()].map((o) => h('div', { class: 'jr-item-wrap' },
            h('div', { class: 'jr-item' }, h('span', null, o.numero ? h('b', { class: 'mono' }, o.numero) : h('b', null, 'sem número'), ' → ' + o.crimes.join('; '), o.numero ? botoesPuloCNJ(o.numero) : null)),
            h('div', { class: 'jr-sources' }, o.fontes.map(chipFonte))))));
      }
      if (c.alertas.size) corpo.push(h('div', { class: 'izanagi-esc-alertas' }, [...c.alertas].map((a) => h('div', null, '⚠️ ' + a))));
    }
    caixas.push(h('div', { class: 'izanagi-section-box' }, h('span', { class: 'izanagi-section-title' }, '⚖️ Velvet · motivo, situação e juízo'), corpo));

    const aps = [...c.apensos.values()].sort((a, b) =>
      (Number(!!b.ap.origemCapa) - Number(!!a.ap.origemCapa)) ||
      (Number(!!b.ap.confirmado) - Number(!!a.ap.confirmado)) ||
      ((b.ap.vezes || 0) - (a.ap.vezes || 0))
    );
    caixas.push(h('div', { class: 'izanagi-section-box' },
      h('span', { class: 'izanagi-section-title' }, `🔗 Processos apensos / relacionados${aps.length > 1 ? ' (' + aps.length + ')' : ''}`),
      aps.length ? [
        h('div', { class: 'izanagi-esc-alertas', style: 'margin:0 0 6px 0' }, h('div', null, '⚠️ Atenção: nem todo processo listado aqui é necessariamente apenso — analise um por um.')),
        ...aps.map(({ ap, fontes }) => h('div', { class: 'jr-item-wrap' },
          h('div', { class: 'jr-item' },
            h('span', { class: 'jr-item-val mono' }, ap.numero,
              h('span', { style: 'display:inline-flex;align-items:center;gap:4px;margin-left:6px;flex-wrap:wrap' },
                h('span', { class: 'izanagi-badge ' + (ap.origemCapa ? 'badge-ok' : (ap.confirmado ? 'badge-mae' : 'badge-fraco')), style: 'font-size:9px' },
                  ap.origemCapa ? '✅ capa' : (ap.confirmado ? '✅ direto' : '🔍 menção')),
                h('span', { class: 'izanagi-badge badge-end', style: 'font-size:9px' }, ap.tipo),
                botoesPuloCNJ(ap.numero))),
            h('button', { class: 'jr-copy', title: 'Copiar (Shift+clique: só dígitos)', onclick: (e) => copiar(e.shiftKey ? ap.numero.replace(/\D/g, '') : ap.numero, e.shiftKey ? 'Apenso (só dígitos)' : 'Processo apenso', e.currentTarget) }, '⧉')),
          ap.trecho ? h('div', { class: 'jr-muted', style: 'font-size:10px;line-height:1.3' }, ap.origemCapa ? ap.trecho : `…${ap.trecho}…`) : null,
          fontes && fontes.length ? montarFontesRecolhiveis(fontes, 'ap|' + ap.numero, 3, (f) => chipFonte(f, ap.numero)) : null))
      ] : h('div', { class: 'jr-muted' }, 'Nenhum localizado ainda')));
    return caixas;
  }

  let sigVinc = '';
  let sigOcr = '';
  let sigRepo = '';
  let sigEsc = '';
  function atualizarUI() {
    if (!IS_TOP) return;
    if (!host || !host.isConnected) criarPainel();
    if (!host || host.style.display === 'none') return;
    atualizarBtnParar();
    if (ui.miniCnt) {
      const totalDados = CAMPOS.reduce((acc, [t]) => acc + repo[t].size, 0);
      ui.miniCnt.textContent = `${stats.pdfs} PDF${stats.pdfs === 1 ? '' : 's'} · ${totalDados} dado${totalDados === 1 ? '' : 's'}`;
    }
    if (ui.miniAlert) {
      const partesAl = [];
      if (procPrincipal) partesAl.push('🏛️ Origem');
      const qtdVincRelev = vinculosSessao.filter((v) => v.nivel !== 'fraco').length;
      if (qtdVincRelev) partesAl.push(`🔗 ${qtdVincRelev}`);
      if (pdfsEscaneados.size) partesAl.push(`🖼️ ${pdfsEscaneados.size} img`);
      const temAvisoOp = Array.from(alertasOp.values()).some((a) => a && a.nivel === 'warn');
      if (temAvisoOp) partesAl.push('⚠️ Alerta');
      ui.miniAlert.hidden = !partesAl.length;
      ui.miniAlert.textContent = partesAl.join(' · ');
      ui.miniAlert.title = partesAl.length ? 'Processo principal, vínculo de sessão, páginas em imagem ou alerta operacional detectado (clique para expandir)' : '';
    }
    // Quando minimizado (pílula no canto), evita reconstruir DOM das abas/listas até o usuário expandir
    if (opts.minimizado) return;

    ui.cnt.movs.textContent = stats.movs;
    ui.cnt.telas.textContent = stats.telas;
    ui.cnt.pdfs.textContent = stats.pdfs;
    if (ui.cnt.sessao) ui.cnt.sessao.textContent = totalSessao;
    if (processo && fpSessao.classe) {
      const papel = (P.CLASSES_PRINCIPAIS && P.CLASSES_PRINCIPAIS.has(fpSessao.classe)) ? 'Principal'
        : ((P.CLASSES_ACESSORIAS && P.CLASSES_ACESSORIAS.has(fpSessao.classe)) ? 'Acessório' : '');
      ui.processo.textContent = `${processo} · ${fpSessao.classe}${papel ? ' (' + papel + ')' : ''}`;
    } else {
      ui.processo.textContent = processo || '—';
    }
    if (ui.btnCopyProc) ui.btnCopyProc.hidden = !processo;
    if (ui.sistema) ui.sistema.textContent = adapterAtivo.nome;

    const extra = [];
    if (pendentes) extra.push(`${pendentes} anexo(s) aguardando (use "Revarrer + ler anexos")`);
    if (ui.ignorados) extra.push(`${ui.ignorados} link(s) de intimação ignorado(s)`);
    const escPend = Array.from(pdfsEscaneados.values()).filter((it) => it.status !== 'ok').length;
    if (escPend) extra.push(`${escPend} doc(s) com página(s) em imagem — confira manualmente ou use OCR`);
    if (!ui.status.textContent || /^(Status: pronto|Status: )/.test(ui.status.textContent)) {
      setStatus(extra.length ? 'Status: ' + extra.join(' · ') : 'Status: pronto.');
    }

    const novaVinc = 'v' + vinculosVer + '§' + processo + '§' + (fpSessao.classe || '') + '§' + (ehPaginaDeLista() ? 1 : 0);
    if (novaVinc !== sigVinc) {
      sigVinc = novaVinc;
      renderVinculosBox();
    }
    const novaOcr = 'ocr' + ocrVer;
    if (novaOcr !== sigOcr) {
      sigOcr = novaOcr;
      renderOcrBox();
    }
    if (E && ui.abaEsc) {
      const nEsc = escDocs.size;
      if (ui.abaEscTxt) ui.abaEscTxt.textContent = 'Velvet' + (nEsc ? ` (${nEsc})` : '');
      else ui.abaEsc.textContent = '⚖️ Velvet' + (nEsc ? ` (${nEsc})` : '');
      const novaEsc = 'esc' + escVer + '§' + processo;
      if (ui.aba === 'escrivao' && novaEsc !== sigEsc) {
        sigEsc = novaEsc;
        const detAberto = !!ui.escSecoes.querySelector('.izanagi-esc-det[open]');
        ui.escSecoes.textContent = '';
        ui.escSecoes.append(...renderEscrivao());
        if (detAberto) {
          const novoDet = ui.escSecoes.querySelector('.izanagi-esc-det');
          if (novoDet) novoDet.open = true;
        }
      }
    }

    const novaRepo = 'r' + repoVer + '§m' + docMetaVer + '§p' + paginasPdfAba.length + '§' + processo;
    if (ui.aba !== 'dados' || novaRepo === sigRepo) return;
    sigRepo = novaRepo;
    ui.secoes.textContent = '';

    const TIPO_VISUAL = {
      cpfs: 'tipo-id', cnpjs: 'tipo-id', rgs: 'tipo-id',
      maes: 'tipo-pessoa', pais: 'tipo-pessoa', nascimentos: 'tipo-pessoa',
      enderecos: 'tipo-contato', telefones: 'tipo-contato', emails: 'tipo-contato'
    };
    const TIPO_MONO = new Set(['cpfs', 'cnpjs', 'rgs', 'telefones', 'nascimentos']);
    const TIPO_FULL = new Set(['enderecos', 'maes', 'pais', 'emails']);
    const camposVazios = [];

    for (const [tipo, icone, rotulo] of CAMPOS) {
      const lista = P.listar(repo, tipo);
      if (!lista.length) {
        camposVazios.push([icone, rotulo]);
        continue;
      }
      const corpo = lista.map((it) => {
        const fontes = it.fontes && it.fontes.length ? it.fontes : [{ tipo: 'tela', rotulo: 'Capa / Tela' }];
        const ehNaoCapa = (f) => !!(f && f.rotulo && !/^Capa\s*\//i.test(f.rotulo));
        const primeiraComDoc = fontes.find((f) => ehNaoCapa(f) && f.elLinha && f.elLinha.isConnected)
          || fontes.find((f) => ehNaoCapa(f) && (f.url || f.pdfUrl || f.cdDoc || f.elLinha))
          || fontes.find((f) => ehNaoCapa(f))
          || fontes.find((f) => f.elLinha && f.elLinha.isConnected)
          || fontes.find((f) => f.url || f.pdfUrl || f.cdDoc || f.elLinha)
          || fontes[0];
        const chaveItem = tipo + '|' + it.v;
        const ctxBox = h('div', { class: 'jr-ctx-box', hidden: true });
        const ehPdfAbaAtual = ehAbaPdfDireto();
        const abrirCtxItem = (chaveOlhoAlvo, rotAlvo, ctxAlvo) => {
          if (!ctxAlvo) return;
          ctxBox.dataset.src = chaveOlhoAlvo;
          ctxBox.textContent = `[${rotAlvo}] …${ctxAlvo}…`;
          ctxBox.hidden = false;
          olhosAbertos.set(chaveItem, chaveOlhoAlvo);
        };
        const criarChipFonteDado = (f, idxF) => {
          const d = obterMetaDoc(f.url || f.pdfUrl, f.cdDoc);
          const linkPdf = (!d || d.lido) ? obterUrlAberturaDoc(d, f) : null;
          const ctxFonte = f.ctx || it.ctx || '';
          const pagPdfAba = ehPdfAbaAtual ? acharPaginaNoPdfAba(it.v, ctxFonte) : 0;
          const rotuloChip = ((d && montarRotuloFonte(d, f.tipo)) || f.rotulo) + (pagPdfAba > 0 ? ` · pág. ${pagPdfAba}` : '');
          const ehDoc = !/^Capa\s*\//i.test(rotuloChip || '') && !!(f.url || f.pdfUrl || f.cdDoc || f.tipo === 'pdf');
          const chaveOlho = String(idxF);
          if (ctxFonte && olhosAbertos.get(chaveItem) === chaveOlho) {
            ctxBox.dataset.src = chaveOlho;
            ctxBox.textContent = `[${rotuloChip}] …${ctxFonte}…`;
            ctxBox.hidden = false;
          }
          return h('span', { style: 'display:inline-flex;align-items:center;gap:2px;max-width:100%' },
            h('span', {
              class: 'jr-src-chip ' + (ehDoc ? 'pdf' : 'tela'),
              title: (ehPdfAbaAtual
                ? (pagPdfAba > 0 ? `Clique para ir à página ${pagPdfAba} do PDF e ver o trecho` : 'Clique para ver o trecho no PDF atual')
                : `Clique para destacar "${rotuloChip}" na página`) + (ctxFonte ? `\nTrecho: …${ctxFonte}…` : ''),
              onclick: () => irParaCarta(Object.assign({}, f, {
                valor: it.v,
                ctx: ctxFonte,
                abrirCtx: () => abrirCtxItem(chaveOlho, rotuloChip, ctxFonte)
              }))
            }, (ehDoc ? '📄 ' : '🖥️ ') + rotuloChip),
            ctxFonte ? h('button', {
              class: 'jr-src-eye',
              title: 'Ver o trecho exato onde esta confirmação aparece neste documento',
              onclick: (e) => {
                e.stopPropagation();
                const jaMesmo = !ctxBox.hidden && ctxBox.dataset.src === chaveOlho;
                if (jaMesmo) {
                  ctxBox.hidden = true;
                  olhosAbertos.delete(chaveItem);
                  return;
                }
                abrirCtxItem(chaveOlho, rotuloChip, ctxFonte);
              }
            }, '👁') : null,
            linkPdf ? h('a', {
              class: 'jr-src-open',
              href: linkPdf,
              target: '_blank',
              rel: 'noopener',
              title: 'Abrir o PDF desta carta diretamente em nova aba',
              onclick: (e) => e.stopPropagation()
            }, '↗') : null);
        };
        const sourcesEl = montarFontesRecolhiveis(fontes, 'dado|' + chaveItem, 2, criarChipFonteDado);
        const aceitaSoDigitos = TIPO_MONO.has(tipo) && !it.v.includes('*');
        const idxPrimeira = Math.max(0, fontes.indexOf(primeiraComDoc));
        const ctxPrimeira = (primeiraComDoc && primeiraComDoc.ctx) || it.ctx || '';
        const dPrimeira = primeiraComDoc ? obterMetaDoc(primeiraComDoc.url || primeiraComDoc.pdfUrl, primeiraComDoc.cdDoc) : null;
        const pagPrimeira = ehPdfAbaAtual ? acharPaginaNoPdfAba(it.v, ctxPrimeira) : 0;
        const rotPrimeira = ((dPrimeira && montarRotuloFonte(dPrimeira, primeiraComDoc && primeiraComDoc.tipo)) || (primeiraComDoc && primeiraComDoc.rotulo) || 'PDF') + (pagPrimeira > 0 ? ` · pág. ${pagPrimeira}` : '');
        return h('div', { class: 'jr-item-wrap', title: it.ctx ? 'Trecho: …' + it.ctx + '…' : '' },
          h('div', { class: 'jr-item' },
            h('span', {
              class: 'jr-item-val' + (TIPO_MONO.has(tipo) ? ' mono' : ''),
              title: ehPdfAbaAtual
                ? (pagPrimeira > 0 ? `Clique para ir à página ${pagPrimeira} do PDF e ver o trecho` : 'Clique para ver o trecho no PDF atual')
                : 'Clique para ir até a carta/movimentação onde este dado aparece',
              onclick: () => irParaCarta(Object.assign({}, primeiraComDoc, {
                valor: it.v,
                ctx: ctxPrimeira,
                abrirCtx: () => abrirCtxItem(String(idxPrimeira), rotPrimeira, ctxPrimeira)
              }))
            }, it.v, (tipo === 'cpfs' && it.v.includes('*')) ? h('span', { class: 'izanagi-badge badge-mae', style: 'margin-left:6px;font-size:9px;vertical-align:middle' }, 'PARCIAL') : null),
            h('button', {
              class: 'jr-copy',
              title: aceitaSoDigitos ? 'Copiar valor (Shift+clique: só dígitos)' : 'Copiar valor',
              onclick: (e) => {
                const val = (aceitaSoDigitos && e.shiftKey) ? it.v.replace(/\D/g, '') : it.v;
                copiar(val, (aceitaSoDigitos && e.shiftKey) ? `${rotulo} (só dígitos)` : rotulo, e.currentTarget);
              }
            }, '⧉')),
          sourcesEl,
          ctxBox);
      });
      const clsFull = (TIPO_FULL.has(tipo) || lista.length >= 3) ? ' izanagi-sec-full' : '';
      ui.secoes.append(h('div', { class: 'izanagi-section-box ' + (TIPO_VISUAL[tipo] || 'tipo-id') + clsFull },
        h('div', { class: 'izanagi-section-head' },
          h('span', { class: 'izanagi-section-title' }, `${icone} ${rotulo}`),
          lista.length > 1 ? h('span', { class: 'izanagi-sec-count' }, String(lista.length)) : null),
        corpo));
    }
    if (camposVazios.length) {
      ui.secoes.append(h('div', { class: 'izanagi-empty-strip izanagi-sec-full' },
        h('span', { style: 'font-weight:700;opacity:0.8' }, 'Sem dados:'),
        camposVazios.map(([ic, rot]) => h('span', { class: 'izanagi-empty-chip' }, `${ic} ${rot}`))));
    }
  }

  let uiTimer = null;
  function agendarUI() {
    if (!IS_TOP) return;
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => { criarPainel(); atualizarUI(); }, 250);
  }

  // ---------------------------------------------------------------- popup, atalho e inicialização
  try {
    chrome.runtime.onMessage.addListener((msg, sender, responder) => {
      if (!IS_TOP) {
        if (EH_JANELA_TOPO && !msg.broadcast) responder({ semPainel: true });
        return;
      }
      if (msg.acao === 'GET_STATS') {
        const contagens = {};
        P.TIPOS.forEach((t) => { contagens[t] = repo[t].size; });
        const escPend = Array.from(pdfsEscaneados.values()).filter((it) => it.status !== 'ok').length;
        const statsPopup = Object.assign({}, stats, { escaneados: escPend });
        responder({ processo, sistema: adapterAtivo.nome, contagens, stats: statsPopup, vinculos: vinculosSessao.length, principal: procPrincipal ? procPrincipal.numero : '' });
      } else if (msg.acao === 'FORCE_REVARREDURA') {
        criarPainel();
        alternarPainel(true);
        varrer(true);
        responder({ ok: true });
      } else if (msg.acao === 'TOGGLE_PAINEL') {
        criarPainel();
        alternarPainel();
        responder({ ok: true });
      } else if (msg.acao === 'OCR_PROGRESS' && msg.reqId && ocrReqsAtivos.has(msg.reqId)) {
        const etapaTxt = msg.etapa || (msg.atual && msg.total ? `pág. ${msg.atual}/${msg.total}` : 'processando…');
        registrarLogOcr(etapaTxt);
        if (!ocrLoteAtivo) setStatus(`🔍 OCR: ${etapaTxt} (${ocrReqsAtivos.get(msg.reqId)})`);
      }
    });
  } catch (e) {}

  let hostIntervalId = null;
  let altJListenerAtivo = false;
  function registrarAtalhoAltJ() {
    if (altJListenerAtivo) return;
    altJListenerAtivo = true;
    document.addEventListener('keydown', (e) => {
      if (!(e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'j')) return;
      if (IS_TOP) {
        criarPainel();
        alternarPainel();
      } else if (ehFrameHostPainel()) {
        ativarModoHost();
        alternarPainel(true);
      } else {
        try { window.top.postMessage({ __izanagi: true, tipo: 'TOGGLE_TOP' }, destinoTopSeguro()); } catch (err) {}
      }
    });
  }

  let onLoadPromover = null;
  let onResizePromover = null;
  let resizePromoverTimer = null;

  function desativarModoHost() {
    IS_TOP = false;
    sigVinc = sigOcr = sigRepo = sigEsc = '';
    if (typeof fontesExpandidas !== 'undefined') fontesExpandidas.clear();
    if (typeof olhosAbertos !== 'undefined') olhosAbertos.clear();
    if (fecharGameRef) { try { fecharGameRef(); } catch (e) {} }
    fecharGameRef = null;
    toggleGameRef = null;
    clearTimeout(uiTimer); uiTimer = null;
    clearTimeout(vinculosTimer); vinculosTimer = null;
    clearTimeout(statusAutoTimer); statusAutoTimer = null;
    if (hostIntervalId) { clearInterval(hostIntervalId); hostIntervalId = null; }
    if (host) { try { host.remove(); } catch (e) {} host = null; shadow = null; }
    ui.painel = ui.secoes = ui.escSecoes = ui.status = ui.toast = ui.velvetBannerEl = null;
    if (!EH_JANELA_TOPO && !onResizePromover) {
      onResizePromover = () => { clearTimeout(resizePromoverTimer); resizePromoverTimer = setTimeout(tentarPromoverHost, 200); };
      window.addEventListener('resize', onResizePromover);
    }
  }

  function notificarIrmaosHost() {
    const area = (window.innerWidth || 0) * (window.innerHeight || 0);
    try {
      const raiz = window.top;
      for (let i = 0; i < raiz.frames.length; i++) {
        if (raiz.frames[i] !== window) {
          try { raiz.frames[i].postMessage({ __izanagi: true, tipo: 'PONG_HOST', area }, '*'); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  let hostListenersAtivos = false;
  function ativarModoHost() {
    IS_TOP = true;
    if (onLoadPromover) { window.removeEventListener('load', onLoadPromover); onLoadPromover = null; }
    if (onResizePromover) { window.removeEventListener('resize', onResizePromover); onResizePromover = null; }
    registrarAtalhoAltJ();
    if (!hostListenersAtivos) {
      hostListenersAtivos = true;
      window.addEventListener('resize', garantirDentroDaTela);
      document.addEventListener('visibilitychange', () => {
        if (IS_TOP && !document.hidden && processo) agendarCruzamentoVinculos();
      });
      window.addEventListener('focus', () => {
        if (IS_TOP && processo) agendarCruzamentoVinculos();
      });
    }
    if (!hostIntervalId) {
      hostIntervalId = setInterval(() => {
        if (!IS_TOP || document.hidden) return;
        if (!EH_JANELA_TOPO && !ehFrameHostPainel()) { desativarModoHost(); return; }
        if (!host || !host.isConnected) criarPainel();
        atualizarBtnParar();
        verificarProcesso();
      }, 1500);
    }
    criarPainel();
    verificarProcesso();
    if (EH_JANELA_TOPO) {
      repassarAosFrames('PONG_HOST');
      setTimeout(() => repassarAosFrames('PONG_HOST'), 600);
    } else {
      notificarIrmaosHost();
      setTimeout(notificarIrmaosHost, 500);
    }
  }

  function tentarPromoverHost() {
    if (IS_TOP) return;
    if (ehFrameHostPainel()) {
      ativarModoHost();
      varrer(false);
    }
  }

  function inicializar() {
    const ehBucketCloud = /(?:^|\.)(?:storage\.googleapis\.com|amazonaws\.com)$/i.test(HOST_EFETIVO);
    // Nunca injeta painel dentro de iframes de preview de PDF (ex.: visualizador lateral do Jusbrasil, Pasta Digital e-SAJ, PJe) — só em abas PDF de topo!
    if (ehAbaPdfDireto() && !EH_JANELA_TOPO) return;
    if ((ehBucketCloud || location.protocol === 'file:') && (!EH_JANELA_TOPO || !ehAbaPdfDireto())) return;
    adapterAtivo = A.detectarAdapter(location, document);
    IS_TOP = ehFrameHostPainel();
    registrarAtalhoAltJ();
    if (IS_TOP) {
      ativarModoHost();
    } else {
      if (ehTopCrossOrigin() && !pingCrossOriginEnviado) {
        pingCrossOriginEnviado = true;
        try { window.top.postMessage({ __izanagi: true, tipo: 'PING_HOST' }, '*'); } catch (e) {}
        setTimeout(() => {
          if (!topTemHost) {
            try { window.top.postMessage({ __izanagi: true, tipo: 'PING_HOST' }, '*'); } catch (e) {}
          }
        }, 180);
        setTimeout(() => {
          pingCrossOriginConcluido = true;
          if (!topTemHost) tentarPromoverHost();
        }, 550);
      }
      // Em <frameset> / iframes que terminam o layout após DOMContentLoaded (ex.: TJPR Projudi), reavalia após load/resize
      onLoadPromover = () => setTimeout(tentarPromoverHost, 150);
      onResizePromover = () => { clearTimeout(resizePromoverTimer); resizePromoverTimer = setTimeout(tentarPromoverHost, 200); };
      window.addEventListener('load', onLoadPromover);
      window.addEventListener('resize', onResizePromover);
      setTimeout(tentarPromoverHost, 650);
      setTimeout(tentarPromoverHost, 1800);
    }
    varrer(false);
    if (document.body && document.body.tagName === 'BODY') observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicializar);
  else inicializar();
})();
