// Izanagi v4.7.1 — interceptador de rede (roda no mundo MAIN, em document_start).
// Só repassa respostas úteis (PDF, HTML, JSON, XML, texto) e com limite de tamanho.
(function () {
  'use strict';
  if (window.__izanagiNet) return;
  window.__izanagiNet = true;

  const IGNORAR_TRACKER = /(?:clarity\.ms|google-analytics\.com|analytics\.google\.com|googletagmanager\.com|doubleclick\.net|rdstation\.com\.br|hotjar\.com|sentry\.io|facebook\.net|connect\.facebook\.net|newrelic\.com|datadoghq\.com|intercom\.io|amplitude\.com|segment\.io|segment\.com|mixpanel\.com|fullstory\.com|logrocket\.io|cloudflareinsights\.com|recaptcha\.net|hcaptcha\.com|fonts\.gstatic\.com|fonts\.googleapis\.com)/i;
  const IGNORAR_CT_ESTATICO = /^(?:image|font|audio|video)\/|text\/(?:css|event-stream)|(?:application|text)\/(?:x-)?javascript|wasm/i;
  const IGNORAR_EXT_ESTATICA = /\.(?:png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot|css|js|mjs|map|mp3|mp4|webm|wasm)(?:[?#]|$)/i;
  const TARGET_ORIGIN = (window.location && window.location.origin && window.location.origin !== 'null') ? window.location.origin : '*';

  // Captura de molde GraphQL / Apollo Batch para o Diagnóstico (sem dados sensíveis)
  const gqlLog = [];
  const diagLog = [];
  window.__izanagiGqlLog = gqlLog;
  window.__izanagiDiagLog = diagLog;
  function sanitizarGqlValor(v, prof) {
    if (prof > 3) return '…';
    if (v == null) return v;
    if (typeof v === 'boolean' || typeof v === 'number') return v;
    if (typeof v === 'string') {
      if (/^https?:\/\//i.test(v)) {
        const ehPdfUrl = /storage\.googleapis\.com|amazonaws\.com|\.pdf(?:[?#]|$)/i.test(v);
        return ehPdfUrl ? `<URL_PDF:${v.slice(0, 48)}…>` : `<URL:${v.slice(0, 32)}…>`;
      }
      if (/\d{3}\.\d{3}\.\d{3}-\d{2}/.test(v)) return '<CPF>';
      if (/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/.test(v)) return '<CNJ>';
      if (v.length > 40) return `<str:${v.length}>`;
      return v;
    }
    if (Array.isArray(v)) {
      return v.length ? [sanitizarGqlValor(v[0], prof + 1), `…(${v.length})`] : [];
    }
    if (typeof v === 'object') {
      const out = {};
      const ks = Object.keys(v).slice(0, 12);
      for (const k of ks) out[k] = sanitizarGqlValor(v[k], prof + 1);
      return out;
    }
    return typeof v;
  }

  function resumirFormatoResposta(obj, prof, flagRef) {
    if (prof > 3 || obj == null) return typeof obj;
    if (typeof obj === 'string') {
      if (/storage\.googleapis\.com|amazonaws\.com|\.pdf(?:[?#"]|$)/i.test(obj)) {
        if (flagRef) flagRef.temUrlPdf = true;
        return '<URL_PDF>';
      }
      return 'str';
    }
    if (typeof obj !== 'object') return typeof obj;
    if (Array.isArray(obj)) {
      return obj.length ? [resumirFormatoResposta(obj[0], prof + 1, flagRef), `len=${obj.length}`] : '[]';
    }
    const out = {};
    for (const k of Object.keys(obj).slice(0, 12)) {
      out[k] = resumirFormatoResposta(obj[k], prof + 1, flagRef);
    }
    return out;
  }

  function registrarGqlBatch(url, reqBodyStr, respText) {
    try {
      if (!reqBodyStr || typeof reqBodyStr !== 'string') return;
      const reqParsed = JSON.parse(reqBodyStr);
      const reqList = Array.isArray(reqParsed) ? reqParsed : [reqParsed];
      let respList = [];
      if (respText) {
        try {
          const rp = JSON.parse(respText);
          respList = Array.isArray(rp) ? rp : [rp];
        } catch (e) {}
      }
      const hdrNote = Array.isArray(reqParsed) ? `batch[${reqList.length}]` : 'single';
      const respTemPdfGlobal = typeof respText === 'string' && /storage\.googleapis\.com|amazonaws\.com|\.pdf(?:[?#"]|$)/i.test(respText);
      reqList.forEach((op, idx) => {
        if (!op || typeof op !== 'object') return;
        const opName = op.operationName || (typeof op.query === 'string' ? (op.query.match(/(?:query|mutation)\s+([A-Za-z0-9_]+)/) || [])[1] : '') || 'anon';
        const varsSan = op.variables ? sanitizarGqlValor(op.variables, 0) : null;
        const persisted = !!(op.extensions && op.extensions.persistedQuery);
        const queryPrev = typeof op.query === 'string' ? op.query.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
        const respItem = respList[idx];
        const flagRef = { temUrlPdf: false };
        const respShape = respItem && respItem.data ? resumirFormatoResposta(respItem.data, 0, flagRef) : null;
        const temUrlPdf = flagRef.temUrlPdf || (reqList.length === 1 && respTemPdfGlobal);
        const chave = opName + '|' + Object.keys(op.variables || {}).sort().join(',');
        const item = {
          ts: new Date().toISOString().slice(11, 19),
          url: String(url || '').slice(0, 90),
          modo: hdrNote,
          op: opName,
          vars: varsSan,
          persisted,
          query: queryPrev,
          temUrlPdf,
          respShape
        };
        const pos = gqlLog.findIndex((x) => (x.op + '|' + Object.keys(x.vars || {}).sort().join(',')) === chave);
        if (pos >= 0) {
          if (temUrlPdf || !gqlLog[pos].temUrlPdf) gqlLog[pos] = item;
        } else {
          gqlLog.push(item);
          if (gqlLog.length > 15) gqlLog.shift();
        }
      });
    } catch (e) {}
  }

  // Ring buffer de telemetria para o Diagnóstico (últimas 25 chamadas de rede/popup/blob)
  function registrarDiag(tipo, detalhe) {
    try {
      const str = String(detalhe || '');
      if (IGNORAR_TRACKER.test(str)) return;
      const limpo = str
        .replace(/(ticket|token|senha|cpf|cnpj|X-Goog-Signature|X-Amz-Signature|X-Amz-Security-Token|X-Goog-Credential|Authorization|access_token|session|jsessionid|parametro|CodigoVerificacao)=[^&'"\s);]*/gi, '$1=…')
        .replace(/;jsessionid=[^?&#'"\s)]*/gi, ';jsessionid=…')
        .slice(0, 180);
      diagLog.push({ ts: new Date().toISOString().slice(11, 19), tipo, detalhe: limpo });
      if (diagLog.length > 25) diagLog.shift();
    } catch (e) {}
  }

  const MAX_BIN = 25 * 1024 * 1024;
  const MAX_TXT = 3 * 1024 * 1024;
  const MAX_BOOT_ITENS = 25;
  const MAX_BOOT_BYTES = 12 * 1024 * 1024;

  let contentPronto = false;
  let bootBytes = 0;
  const filaBoot = [];
  let bootTimer = setTimeout(() => {
    // Fallback caso content.js não carregue (ex.: frame descartado): descarta fila para liberar RAM
    if (!contentPronto) { filaBoot.length = 0; bootBytes = 0; contentPronto = true; }
  }, 8000);

  function postarOuEnfileirar(payload, transfer) {
    if (contentPronto) {
      try {
        if (transfer && transfer.length) window.postMessage(payload, TARGET_ORIGIN, transfer);
        else window.postMessage(payload, TARGET_ORIGIN);
        return true;
      } catch (e) {
        return false;
      }
    }
    const tam = (payload && ((payload.buffer && payload.buffer.byteLength) || (payload.buf && payload.buf.byteLength))) || (payload && payload.texto && payload.texto.length) || 256;
    if (filaBoot.length < MAX_BOOT_ITENS && (bootBytes + tam) <= MAX_BOOT_BYTES) {
      filaBoot.push({ payload, transfer });
      bootBytes += tam;
      return true;
    }
    return false;
  }

  function decodificarBuf(buf, ct) {
    const mCs = /charset\s*=\s*['"]?([a-z0-9._-]+)/i.exec(ct || '');
    const cs = mCs ? mCs[1].toLowerCase() : '';
    if (cs && /^(?:iso-?8859-?1|latin-?1|windows-?1252|cp1252)$/i.test(cs)) {
      try { return new TextDecoder('windows-1252').decode(buf); } catch (e) {}
    }
    let txt = '';
    try {
      txt = new TextDecoder(cs || 'utf-8').decode(buf);
    } catch (e) {
      txt = new TextDecoder('utf-8').decode(buf);
    }
    if (!cs && txt.indexOf('\uFFFD') >= 0) {
      try { return new TextDecoder('windows-1252').decode(buf); } catch (e) {}
    }
    return txt;
  }

  let silenciarAbertura = false;
  let silenciarCount = 0;
  let silenciarWatchdog = null;
  function renovarWatchdogSilencioso() {
    if (!silenciarAbertura) return;
    clearTimeout(silenciarWatchdog);
    silenciarWatchdog = setTimeout(() => {
      silenciarCount = 0;
      silenciarAbertura = false;
    }, 25000);
  }

  function enviar(obj, transfer) {
    return postarOuEnfileirar(Object.assign({ __izanagi: true, tipo: 'NET' }, obj), transfer);
  }
  function ehPDF(buf) {
    if (!buf || buf.byteLength < 5) return false;
    const lim = Math.min(buf.byteLength - 5, 2048);
    const b = new Uint8Array(buf, 0, lim + 5);
    for (let i = 0; i <= lim; i++) {
      if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46 && b[i + 4] === 0x2d) {
        return true;
      }
    }
    return false;
  }
  const pdfsRecentes = new Map();
  function assinaturaPdfBin(buf) {
    if (!buf || buf.byteLength < 8) return '';
    const n = buf.byteLength;
    const u = new Uint8Array(buf);
    let sig = String(n) + ':';
    const h = Math.min(16, n);
    for (let i = 0; i < h; i++) sig += u[i].toString(16).padStart(2, '0');
    sig += ':';
    const mid = Math.max(0, Math.floor(n / 2) - 8);
    const midEnd = Math.min(n, mid + 16);
    for (let i = mid; i < midEnd; i++) sig += u[i].toString(16).padStart(2, '0');
    sig += ':';
    const s = Math.max(0, n - 16);
    for (let i = s; i < n; i++) sig += u[i].toString(16).padStart(2, '0');
    return sig;
  }
  function enviarBuffer(buf, url, reqHref) {
    if (!buf || buf.byteLength > MAX_BIN || !ehPDF(buf)) return;
    const sig = assinaturaPdfBin(buf);
    const agora = Date.now();
    for (const [k, ts] of pdfsRecentes) {
      if (agora - ts > 5000) pdfsRecentes.delete(k);
    }
    if (sig && pdfsRecentes.has(sig)) return;
    const ok = enviar({ kind: 'pdf', url: url, reqHref: reqHref || '', buffer: buf }, [buf]);
    if (ok && sig) {
      if (pdfsRecentes.size >= 30) {
        const firstKey = pdfsRecentes.keys().next().value;
        if (firstKey !== undefined) pdfsRecentes.delete(firstKey);
      }
      pdfsRecentes.set(sig, agora);
    }
  }
  function enviarTexto(t, ct, url, extra) {
    if (typeof t === 'string' && t.length > 10 && t.length <= MAX_TXT) {
      enviar(Object.assign({ kind: 'texto', ct: ct, url: url, texto: t }, extra || {}));
    }
  }
  function extrairGqlOps(reqBodyStr) {
    try {
      if (!reqBodyStr || typeof reqBodyStr !== 'string') return null;
      const parsed = JSON.parse(reqBodyStr);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const ops = [];
      for (const op of list) {
        if (!op || typeof op !== 'object') continue;
        const name = op.operationName || (typeof op.query === 'string' ? (op.query.match(/(?:query|mutation)\s+([A-Za-z0-9_]+)/) || [])[1] : '');
        if (name) ops.push(name);
      }
      return ops.length ? ops : null;
    } catch (e) { return null; }
  }

  async function lerBufComLimite(resp, maxBytes) {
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
              return null;
            }
            chunks.push(value);
          }
        }
      } catch (e) {
        try { await reader.cancel(); } catch (e2) {}
        return null;
      }
      const out = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) { out.set(c, off); off += c.byteLength; }
      return out.buffer;
    }
    const buf = await resp.arrayBuffer();
    return buf.byteLength <= maxBytes ? buf : null;
  }

  function classificarFetchUtil(resp, u0) {
    const u = resp.url || u0 || '';
    if (!u || IGNORAR_TRACKER.test(u)) return null;
    const ct = (resp.headers && resp.headers.get('content-type')) || '';
    if (IGNORAR_CT_ESTATICO.test(ct)) return null;
    const len = Number((resp.headers && resp.headers.get('content-length')) || 0);
    const ehApiProc = /ProcessosJudiciais|consultaprocessual|pje-consulta-api|movimentac|graphql|apollo-batch/i.test(u);
    if (ehApiProc) {
      registrarDiag('FETCH_RESP', `${resp.status} ct="${ct || 'vazio'}" len=${len || '?'} ${u}`);
    }
    if (!ehApiProc && IGNORAR_EXT_ESTATICA.test(u) && !/\.pdf(?:[?#]|$)/i.test(u)) return null;
    const ehBin = /pdf|octet-stream|binary/i.test(ct) || (/\.pdf(?:[?#]|$)/i.test(u) && !/html|json/i.test(ct));
    if (ehBin) {
      if (len > MAX_BIN) return null;
      return { modo: 'bin', u, ct, ehApiProc };
    }
    if (/html|json|xml|rtf|text\/plain/i.test(ct) || /\.rtf(?:[?#]|$)/i.test(u) || ehApiProc) {
      if (len > MAX_TXT) return null;
      return { modo: 'txt', u, ct, ehApiProc };
    }
    return null;
  }

  // Molde vivo de SignedUrl (Jusbrasil BGC / Juspro) para resolução em lote sem clicar 30-250 cards 1 por 1
  let signedUrlTpl = null;
  let signedUrlTplAvisado = false;
  function extrairHeadersSeguros(rawHeaders) {
    const out = { 'content-type': 'application/json' };
    if (!rawHeaders) return out;
    try {
      const add = (k, v) => {
        const kl = String(k || '').toLowerCase();
        if (!kl || !v || /^(?:content-length|host|origin|referer|cookie|user-agent|sec-.*)$/i.test(kl)) return;
        out[kl] = String(v);
      };
      if (typeof rawHeaders.forEach === 'function') rawHeaders.forEach((v, k) => add(k, v));
      else if (Array.isArray(rawHeaders)) rawHeaders.forEach((p) => { if (p && p.length >= 2) add(p[0], p[1]); });
      else if (typeof rawHeaders === 'object') Object.entries(rawHeaders).forEach(([k, v]) => add(k, v));
    } catch (e) {}
    return out;
  }
  function capturarMoldeSignedUrl(u, reqBodyStr, reqHeaders) {
    if (!reqBodyStr || typeof reqBodyStr !== 'string') return;
    if (!/(?:^|\.)(?:jusbrasil(?:solucoes)?\.com\.br|juspro\.[a-z.]+)$/i.test((window.location && window.location.hostname) || '')) return;
    try {
      const parsed = JSON.parse(reqBodyStr);
      const isBatch = Array.isArray(parsed);
      const list = isBatch ? parsed : [parsed];
      const opSu = list.find((op) => {
        if (!op || typeof op !== 'object') return false;
        const nm = op.operationName || (typeof op.query === 'string' ? (op.query.match(/(?:query|mutation)\s+([A-Za-z0-9_]+)/) || [])[1] : '');
        return /^SignedUrl$/i.test(nm);
      });
      if (!opSu || !opSu.variables || typeof opSu.variables !== 'object') return;
      const varKeys = Object.keys(opSu.variables);
      const varKey = varKeys.find((k) => /attachment|doc|file|id/i.test(k)) || varKeys[0];
      if (!varKey) return;
      signedUrlTpl = {
        url: u,
        isBatch,
        headers: extrairHeadersSeguros(reqHeaders),
        operationName: opSu.operationName || 'SignedUrl',
        query: typeof opSu.query === 'string' ? opSu.query : undefined,
        extensions: opSu.extensions || undefined,
        varKey
      };
      if (!signedUrlTplAvisado) {
        signedUrlTplAvisado = true;
        postarOuEnfileirar({ __izanagi: true, tipo: 'SIGNED_URL_TPL_READY', varKey });
      }
    } catch (e) {}
  }

  function enviarTextoOuLoteGql(t, ctFinal, u, rb, reqHref) {
    if (rb && typeof rb === 'string' && /^\s*\[/.test(rb) && /^\s*\[/.test(t || '')) {
      try {
        const reqList = JSON.parse(rb);
        const respList = JSON.parse(t);
        if (Array.isArray(reqList) && Array.isArray(respList) && reqList.length > 1 && reqList.length === respList.length) {
          for (let i = 0; i < reqList.length; i++) {
            const op = reqList[i];
            const rItem = respList[i];
            if (!rItem || typeof rItem !== 'object') continue;
            const opName = (op && (op.operationName || (typeof op.query === 'string' ? (op.query.match(/(?:query|mutation)\s+([A-Za-z0-9_]+)/) || [])[1] : ''))) || '';
            const extra = { gqlOps: opName ? [opName] : null, reqHref };
            if (/^SignedUrl$/i.test(opName) && op && op.variables && typeof op.variables === 'object') {
              const idKey = Object.keys(op.variables).find((k) => /attachment|doc|file|id/i.test(k)) || Object.keys(op.variables)[0];
              if (idKey && typeof op.variables[idKey] === 'string') extra.gqlAttachmentId = op.variables[idKey];
            }
            enviarTexto(JSON.stringify(rItem), ctFinal, u, extra);
          }
          return;
        }
      } catch (e) {}
    }
    const extraUnico = { gqlOps: extrairGqlOps(rb), reqHref };
    if (rb && typeof rb === 'string' && /SignedUrl/i.test(rb)) {
      try {
        const p = JSON.parse(rb);
        const op0 = Array.isArray(p) ? p[0] : p;
        if (op0 && op0.variables && typeof op0.variables === 'object') {
          const idKey = Object.keys(op0.variables).find((k) => /attachment|doc|file|id/i.test(k)) || Object.keys(op0.variables)[0];
          if (idKey && typeof op0.variables[idKey] === 'string') extraUnico.gqlAttachmentId = op0.variables[idKey];
        }
      } catch (e) {}
    }
    enviarTexto(t, ctFinal, u, extraUnico);
  }

  function observarResposta(respClone, meta, reqBodyP, reqHref, reqHeaders) {
    const { modo, u, ct, ehApiProc } = meta;
    if (modo === 'bin') {
      lerBufComLimite(respClone, MAX_BIN).then((buf) => {
        if (!buf) return;
        if (ehPDF(buf)) {
          enviarBuffer(buf, u, reqHref);
        } else if (ehApiProc && buf.byteLength > 10 && buf.byteLength <= MAX_TXT) {
          try {
            const t = decodificarBuf(buf, ct);
            const ctTxt = /^\s*[\[{]/.test(t) ? 'application/json' : (/^\s*</.test(t) ? 'text/html' : 'text/plain');
            if (reqBodyP) {
              reqBodyP.then((rb) => {
                if (rb) { registrarGqlBatch(u, rb, t); capturarMoldeSignedUrl(u, rb, reqHeaders); }
                if (/^\s*[\[{<]/.test(t)) enviarTextoOuLoteGql(t, ctTxt, u, rb, reqHref);
              }).catch(() => { if (/^\s*[\[{<]/.test(t)) enviarTexto(t, ctTxt, u, { reqHref }); });
            } else if (/^\s*[\[{<]/.test(t)) {
              enviarTexto(t, ctTxt, u, { reqHref });
            }
          } catch (e) {}
        }
      }).catch(() => {});
    } else if (modo === 'txt') {
      lerBufComLimite(respClone, MAX_TXT).then((buf) => {
        if (!buf) return;
        const t = decodificarBuf(buf, ct);
        const ctFinal = ct || (/^\s*[\[{]/.test(t || '') ? 'application/json' : 'text/plain');
        if (reqBodyP) {
          reqBodyP.then((rb) => {
            if (rb) { registrarGqlBatch(u, rb, t); capturarMoldeSignedUrl(u, rb, reqHeaders); }
            enviarTextoOuLoteGql(t, ctFinal, u, rb, reqHref);
          }).catch(() => enviarTexto(t, ctFinal, u, { reqHref }));
        } else {
          enviarTexto(t, ctFinal, u, { reqHref });
        }
      }).catch(() => {});
    }
  }

  // fetch: devolve a MESMA promise ao site e SÓ clona se a resposta for realmente útil (evita vazar ReadableStream!)
  const fetchOriginal = window.fetch;
  if (typeof fetchOriginal === 'function') {
    window.fetch = function () {
      let u0 = '';
      let reqBodyP = null;
      let reqHeaders = null;
      const reqHref = window.location.href;
      try {
        const arg0 = arguments[0];
        u0 = typeof arg0 === 'string' ? arg0 : (arg0 && (arg0.url || arg0.href)) || '';
        const ehGql = /graphql|apollo-batch/i.test(u0);
        const init = arguments[1];
        if (ehGql) {
          reqHeaders = (init && init.headers) || (arg0 && arg0.headers) || null;
          if (init && typeof init.body === 'string') {
            reqBodyP = Promise.resolve(init.body.slice(0, 120000));
          } else if (arg0 && typeof arg0 === 'object' && typeof arg0.clone === 'function') {
            reqBodyP = arg0.clone().text().then((t) => String(t || '').slice(0, 120000)).catch(() => '');
          }
        }
      } catch (e) {}
      if (u0 && !IGNORAR_TRACKER.test(u0)) registrarDiag('FETCH', u0);
      const p = fetchOriginal.apply(this, arguments);
      if (!u0 || !IGNORAR_TRACKER.test(u0)) {
        p.then((resp) => {
          try {
            if (!resp || resp.type === 'opaque' || resp.status === 204 || resp.status === 304 || resp.status >= 400 || resp.bodyUsed) return;
            const meta = classificarFetchUtil(resp, u0);
            if (!meta) return;
            observarResposta(resp.clone(), meta, reqBodyP, reqHref, reqHeaders);
          } catch (e) { if (/ProcessosJudiciais|graphql|apollo-batch/i.test(u0)) registrarDiag('FETCH_ERR', (e && e.message) || 'clone err'); }
        }, () => {});
      }
      return p;
    };
  }

  // XMLHttpRequest (listener único por instância; filtra status e Content-Type estático)
  const abrirOriginal = XMLHttpRequest.prototype.open;
  function onXhrLoad() {
    try {
      const rawUrl = this.responseURL || this.__jusUrl || '';
      if (!rawUrl || IGNORAR_TRACKER.test(rawUrl)) return;
      if (this.status === 0 || this.status === 204 || this.status === 304 || this.status >= 400) return;
      const ct = (typeof this.getResponseHeader === 'function' && this.getResponseHeader('content-type')) || '';
      if (IGNORAR_CT_ESTATICO.test(ct)) return;
      const tipo = this.responseType;
      const reqHref = this.__jusReqHref || '';
      let sUrl = rawUrl;
      try { sUrl = new URL(rawUrl, reqHref || window.location.href).href; } catch (e) {}
      if (tipo === '' || tipo === 'text') {
        if (/pdf|octet-stream|binary/i.test(ct)) return;
        if (IGNORAR_EXT_ESTATICA.test(sUrl) && !/html|json|xml|rtf|text\/plain/i.test(ct)) return;
        enviarTexto(this.responseText, ct, sUrl, { reqHref });
      } else if (tipo === 'json' && this.response != null) {
        const sJson = JSON.stringify(this.response);
        if (sJson && sJson.length <= MAX_TXT) enviarTexto(sJson, 'application/json', sUrl, { reqHref });
      } else if (tipo === 'arraybuffer') {
        if (this.response && this.response.byteLength <= MAX_BIN && ehPDF(this.response)) {
          enviarBuffer(this.response.slice(0), sUrl, reqHref);
        }
      } else if (tipo === 'blob' && this.response && (this.response.size || 0) <= MAX_BIN && (!this.response.type || /pdf|octet-stream|binary/i.test(this.response.type))) {
        this.response.arrayBuffer().then((buf) => enviarBuffer(buf, sUrl, reqHref)).catch(() => {});
      }
    } catch (e) {}
  }
  XMLHttpRequest.prototype.open = function (metodo, url) {
    try {
      const sUrl = String(url || '');
      this.__jusUrl = sUrl;
      this.__jusReqHref = window.location.href;
      if (!IGNORAR_TRACKER.test(sUrl)) {
        registrarDiag('XHR', metodo + ' ' + sUrl);
        if (!this.__izanagiXhrBound) {
          this.__izanagiXhrBound = true;
          this.addEventListener('load', onXhrLoad);
        }
      }
    } catch (e) {}
    return abrirOriginal.apply(this, arguments);
  };

  // Intercepta URL.createObjectURL(blob) para capturar PDFs gerados em memória pelo Angular (TJPA/TJRJ)
  if (window.URL && typeof window.URL.createObjectURL === 'function') {
    const createObjUrlOrig = window.URL.createObjectURL;
    window.URL.createObjectURL = function (obj) {
      const resUrl = createObjUrlOrig.apply(this, arguments);
      const reqHref = window.location.href;
      registrarDiag('BLOB_URL', (obj && obj.type ? obj.type + ' ' : '') + (obj && obj.size ? obj.size + 'B' : ''));
      try {
        if (obj && typeof obj.arrayBuffer === 'function' && (obj.size || 0) <= MAX_BIN && (!obj.type || /pdf|octet-stream|binary/i.test(obj.type))) {
          obj.arrayBuffer().then((buf) => {
            if (ehPDF(buf)) {
              renovarWatchdogSilencioso();
              enviarBuffer(buf, resUrl, reqHref);
            }
          }).catch(() => {});
        }
      } catch (e) {}
      return resUrl;
    };
  }

  window.addEventListener('message', (ev) => {
    const mesmaOrigem = ev.source === window || (ev.origin && ev.origin !== 'null' && ev.origin === window.location.origin);
    if (!mesmaOrigem) return;
    const d = ev.data;
    if (!d || d.__izanagi !== true) return;
    if (d.tipo === 'CONTENT_READY') {
      if (!contentPronto) {
        contentPronto = true;
        clearTimeout(bootTimer);
        while (filaBoot.length > 0) {
          const item = filaBoot.shift();
          if (!item || !item.payload) continue;
          try {
            if (item.transfer && item.transfer.length) window.postMessage(item.payload, TARGET_ORIGIN, item.transfer);
            else window.postMessage(item.payload, TARGET_ORIGIN);
          } catch (e) {}
        }
        bootBytes = 0;
      }
    } else if (d.tipo === 'SILENCIAR_PING') {
      renovarWatchdogSilencioso();
    } else if (d.tipo === 'SILENCIAR_ABERTURA') {
      if (d.ativo) {
        silenciarCount++;
        silenciarAbertura = true;
        renovarWatchdogSilencioso();
      } else {
        silenciarCount = d.reset ? 0 : Math.max(0, silenciarCount - 1);
        if (silenciarCount === 0) {
          silenciarAbertura = false;
          clearTimeout(silenciarWatchdog);
        }
      }
    } else if (d.tipo === 'GET_DIAG_LOG') {
      window.postMessage({ __izanagi: true, tipo: 'DIAG_LOG_RESP', log: diagLog, gql: gqlLog }, TARGET_ORIGIN);
    } else if (d.tipo === 'PROJUDI_EXP_MOV' && ev.source === window && Array.isArray(d.args) && d.args.length >= 1 && d.args.length <= 5) {
      try {
        if (/projudi/i.test((window.location && (window.location.hostname + window.location.pathname)) || '') && typeof window.buscarArquivosMovimentacaoJSON === 'function') {
          const cleanArgs = d.args.slice(0, 5).map((a) => (typeof a === 'string' ? a.slice(0, 500) : ''));
          window.buscarArquivosMovimentacaoJSON.apply(window, cleanArgs);
        }
      } catch (e) {}
    } else if (d.tipo === 'RESOLVER_SIGNED_URLS' && ev.source === window && Array.isArray(d.ids) && d.ids.length > 0) {
      const reqId = String(d.reqId || '');
      const reqHrefOrig = window.location.href;
      if (!signedUrlTpl || typeof fetchOriginal !== 'function' || !/(?:^|\.)(?:jusbrasil(?:solucoes)?\.com\.br|juspro\.[a-z.]+)$/i.test((window.location && window.location.hostname) || '')) {
        postarOuEnfileirar({ __izanagi: true, tipo: 'SIGNED_URLS_RESP', reqId, itens: [], semMolde: !signedUrlTpl, reqHref: reqHrefOrig });
        return;
      }
      (async () => {
        const idsLimpos = d.ids.filter((x) => typeof x === 'string' && x.length >= 4 && x.length <= 160).slice(0, 150);
        const tpl = signedUrlTpl;
        const rotaInicio = rotaBaseSpaDeHref(reqHrefOrig);
        const acharUrlAssinada = (obj, prof) => {
          if (!obj || prof > 6) return '';
          if (typeof obj === 'string') return /^https?:\/\/.*(?:storage\.googleapis\.com|amazonaws\.com|\.pdf|\.html?)/i.test(obj) ? obj : '';
          if (typeof obj !== 'object') return '';
          if (typeof obj.signedUrl === 'string' && /^https?:\/\//i.test(obj.signedUrl)) return obj.signedUrl;
          if (typeof obj.downloadUrl === 'string' && /^https?:\/\//i.test(obj.downloadUrl)) return obj.downloadUrl;
          for (const v of Object.values(obj)) {
            const ach = acharUrlAssinada(v, prof + 1);
            if (ach) return ach;
          }
          return '';
        };
        const montarOp = (attId) => {
          const op = { operationName: tpl.operationName, variables: { [tpl.varKey]: attId } };
          if (tpl.query) op.query = tpl.query;
          if (tpl.extensions) op.extensions = tpl.extensions;
          return op;
        };
        const tamanhoLote = tpl.isBatch ? 5 : 1;
        const todosRes = [];
        for (let i = 0; i < idsLimpos.length; i += tamanhoLote) {
          if (rotaBaseSpaDeHref(window.location.href) !== rotaInicio) break;
          const lote = idsLimpos.slice(i, i + tamanhoLote);
          try {
            const bodyObj = tpl.isBatch ? lote.map(montarOp) : montarOp(lote[0]);
            const resp = await fetchOriginal(tpl.url, {
              method: 'POST',
              credentials: 'include',
              headers: tpl.headers,
              body: JSON.stringify(bodyObj)
            });
            if (resp && resp.ok) {
              const json = await resp.json();
              const arr = Array.isArray(json) ? json : [json];
              const itensLote = [];
              for (let j = 0; j < lote.length; j++) {
                const uRes = acharUrlAssinada(arr[j], 0);
                if (uRes) {
                  itensLote.push({ id: lote[j], url: uRes });
                  todosRes.push({ id: lote[j], url: uRes });
                }
              }
              if (itensLote.length) {
                postarOuEnfileirar({ __izanagi: true, tipo: 'SIGNED_URLS_CHUNK', reqId, itens: itensLote, reqHref: reqHrefOrig });
              }
            } else if (resp && (resp.status === 401 || resp.status === 403 || resp.status === 429)) {
              break;
            }
          } catch (eLote) {}
          if (i + tamanhoLote < idsLimpos.length) {
            await new Promise((r) => setTimeout(r, 85));
          }
        }
        postarOuEnfileirar({ __izanagi: true, tipo: 'SIGNED_URLS_RESP', reqId, itens: todosRes, reqHref: reqHrefOrig });
      })();
    }
  });

  function notificarUrlSilenciosa(rawUrl) {
    renovarWatchdogSilencioso();
    registrarDiag(silenciarAbertura ? 'POPUP_SILENCIADO' : 'POPUP_ABERTO', rawUrl);
    if (!rawUrl || typeof rawUrl !== 'string' || /^(?:about:|javascript:|#)/i.test(rawUrl)) return;
    try {
      const abs = rawUrl.startsWith('blob:') ? rawUrl : new URL(rawUrl, window.location.href).href;
      postarOuEnfileirar({ __izanagi: true, tipo: 'POPUP_URL', url: abs, reqHref: window.location.href, silencioso: silenciarAbertura });
    } catch (e) {}
  }

  function ehTargetExterno(tgt) {
    const s = String(tgt || '').trim();
    return !!s && !/^_(?:self|parent|top)$/i.test(s);
  }

  // Intercepta <form target="_blank|popup|..."> (usado no PJe 1.x / TJMG via JSF/RichFaces) durante modo silencioso
  if (typeof HTMLFormElement !== 'undefined' && HTMLFormElement.prototype && typeof HTMLFormElement.prototype.submit === 'function') {
    const formSubmitOrig = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function () {
      try {
        if (silenciarAbertura && ehTargetExterno(this.target)) {
          const act = this.getAttribute('action') || this.action || '';
          registrarDiag('FORM_SILENCIADO', act || ('form target=' + this.target));
          if (act && !/^(?:about:|javascript:|#)/i.test(act)) notificarUrlSilenciosa(act);
          return;
        }
      } catch (e) {}
      return formSubmitOrig.apply(this, arguments);
    };
  }
  document.addEventListener('submit', function (ev) {
    if (!silenciarAbertura || ev.isTrusted || !ev.target) return;
    const f = ev.target;
    if (ehTargetExterno(f.target)) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const act = f.getAttribute('action') || f.action || '';
      registrarDiag('FORM_EVT_SILENCIADO', act || ('form target=' + f.target));
      if (act && !/^(?:about:|javascript:|#)/i.test(act)) notificarUrlSilenciosa(act);
    }
  }, true);

  // Intercepta <a target="_blank|popup"> / <a download> criados dinamicamente para abrir/baixar PDF (inclusive FileSaver/Angular fora do DOM)
  function bloquearAnchorSilencioso(el) {
    if (!silenciarAbertura || !(el instanceof HTMLAnchorElement)) return false;
    // Jamais bloquear downloads do próprio Izanagi (ex.: Exportar CSV)
    if (el.getAttribute && el.getAttribute('data-izanagi-export') === '1') return false;
    const attrHr = (el.getAttribute('href') || '').trim();
    const hrReal = !!attrHr && !/^(?:about:|javascript:|#)/i.test(attrHr);
    const hrAbs = hrReal ? (el.href || attrHr) : attrHr;
    const ehBlobOuData = /^blob:|^data:/i.test(attrHr);
    const ehDownloadOuExterno = ehBlobOuData
      || (hrReal && (el.hasAttribute('download') || ehTargetExterno(el.target) || /storage\.googleapis\.com|amazonaws\.com|\.pdf(?:[?#]|$)/i.test(hrAbs)));
    if (ehDownloadOuExterno) {
      if (hrReal && !ehBlobOuData) {
        notificarUrlSilenciosa(hrAbs);
      } else if (/^data:application\/pdf;base64,/i.test(attrHr)) {
        try {
          const b64 = attrHr.slice(attrHr.indexOf(',') + 1);
          if (b64.length * 0.75 <= MAX_BIN && typeof atob === 'function') {
            const bin = atob(b64);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            enviarBuffer(arr.buffer, 'data:application/pdf', window.location.href);
          }
        } catch (e) {}
      } else if (attrHr) {
        registrarDiag('DOWNLOAD_SILENCIADO', attrHr.slice(0, 80));
      }
      return true;
    }
    return false;
  }

  const anchorClickOrig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    try {
      if (bloquearAnchorSilencioso(this)) return;
    } catch (e) {}
    return anchorClickOrig.apply(this, arguments);
  };

  if (typeof HTMLElement !== 'undefined' && HTMLElement.prototype && typeof HTMLElement.prototype.click === 'function') {
    const htmlClickOrig = HTMLElement.prototype.click;
    HTMLElement.prototype.click = function () {
      try {
        if (bloquearAnchorSilencioso(this)) return;
      } catch (e) {}
      return htmlClickOrig.apply(this, arguments);
    };
  }

  // Intercepta a.dispatchEvent(new MouseEvent('click')) com fast-path quando não está silenciando
  if (typeof EventTarget !== 'undefined' && EventTarget.prototype && typeof EventTarget.prototype.dispatchEvent === 'function') {
    const dispatchOrig = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (ev) {
      if (!silenciarAbertura) return dispatchOrig.call(this, ev);
      try {
        if (ev && ev.type === 'click' && this instanceof HTMLAnchorElement) {
          if (bloquearAnchorSilencioso(this)) return false;
        }
      } catch (e) {}
      return dispatchOrig.apply(this, arguments);
    };
  }

  // Intercepta apenas cliques sintéticos (ev.isTrusted === false) durante o modo silencioso, preservando cliques manuais do usuário!
  document.addEventListener('click', function (ev) {
    if (!silenciarAbertura || ev.isTrusted || !ev.target) return;
    const a = ev.target.closest ? ev.target.closest('a[href], a[download]') : null;
    if (!a) return;
    if (bloquearAnchorSilencioso(a)) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    }
  }, true);

  // Intercepta window.open (inclusive padrão Angular: const w = window.open('', '_blank'); w.location.href = blobUrl)
  const winOpenOriginal = window.open;
  if (typeof winOpenOriginal === 'function') {
    window.open = function (url) {
      const urlStr = typeof url === 'string' ? url : (url && typeof url.href === 'string' ? url.href : '');
      if (urlStr) notificarUrlSilenciosa(urlStr);
      if (silenciarAbertura) {
        const fakeLoc = {
          _href: urlStr || '',
          get href() { return this._href; },
          set href(v) { this._href = v; notificarUrlSilenciosa(v); },
          assign(v) { this._href = v; notificarUrlSilenciosa(v); },
          replace(v) { this._href = v; notificarUrlSilenciosa(v); }
        };
        return {
          closed: false,
          opener: window,
          focus() {},
          blur() {},
          close() { this.closed = true; },
          print() {},
          postMessage() {},
          addEventListener() {},
          removeEventListener() {},
          document: { open() {}, write() {}, writeln() {}, close() {}, createElement() { return { style: {}, setAttribute() {}, appendChild() {} }; }, body: { appendChild() {}, innerHTML: '' } },
          get location() { return fakeLoc; },
          set location(v) { fakeLoc.href = v; }
        };
      }
      return winOpenOriginal.apply(this, arguments);
    };
  }

  // Detecta navegação SPA instantânea (Jusbrasil, Juspro, TJMT, TJRJ, TJPA, PJe 2.x) para evitar mistura entre processos
  const rotaBaseSpaDeHref = (h) => {
    try {
      const p = new URL(h).pathname.toLowerCase();
      const m = /^((?:\/[^/?#]+){0,4}\/(?:processos?|lawsuits?)\/[^/?#]+)/i.exec(p);
      return m ? m[1] : p;
    } catch (e) {
      return (window.location && window.location.pathname) || '';
    }
  };
  let ultimoHrefSpa = window.location.href;
  let ultimoPathSpa = rotaBaseSpaDeHref(ultimoHrefSpa);
  function notificarUrlMudou() {
    const agora = window.location.href;
    if (agora === ultimoHrefSpa) return;
    ultimoHrefSpa = agora;
    const novoPath = rotaBaseSpaDeHref(agora);
    // Só libera o modo silencioso quando há troca real de processo/rota base (evita desligar ao alternar sub-abas /documentos ou selecionar cards)
    if (novoPath !== ultimoPathSpa) {
      ultimoPathSpa = novoPath;
      silenciarCount = 0;
      silenciarAbertura = false;
      clearTimeout(silenciarWatchdog);
    }
    postarOuEnfileirar({ __izanagi: true, tipo: 'URL_MUDOU', href: agora });
  }
  try {
    const pushOrig = history.pushState;
    if (typeof pushOrig === 'function') {
      history.pushState = function () {
        const ret = pushOrig.apply(this, arguments);
        notificarUrlMudou();
        return ret;
      };
    }
    const replaceOrig = history.replaceState;
    if (typeof replaceOrig === 'function') {
      history.replaceState = function () {
        const ret = replaceOrig.apply(this, arguments);
        notificarUrlMudou();
        return ret;
      };
    }
    window.addEventListener('popstate', notificarUrlMudou);
    window.addEventListener('hashchange', notificarUrlMudou);
  } catch (e) {}
})();
