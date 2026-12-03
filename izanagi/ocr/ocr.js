// Izanagi v4.7.4 — Motor OCR 100% local (Offscreen Document + PDF.js + Pré-processamento de imagem + Pool Tesseract WASM com auto-encerramento por ociosidade)
import * as pdfjsLib from '../pdf.min.mjs';

// Em Chrome MV3 Offscreen Documents (sem superfície visível na tela), window.requestAnimationFrame pode ficar suspenso indefinidamente,
// fazendo page.render() do PDF.js congelar por 20s até dar "Rendering cancelled". Redireciona rAF para setTimeout(0) apenas neste offscreen.
if (typeof window !== 'undefined') {
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(typeof performance !== 'undefined' ? performance.now() : Date.now()), 0);
  window.cancelAnimationFrame = (id) => clearTimeout(id);
}

pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdf.worker.min.mjs');

const MAX_WORKERS = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
const IDLE_CLOSE_MS = 75000;
const poolLivres = [];
const filaEspera = [];
const workersPorReq = new Map();
const abortsPorReq = new Map();
const filaMsgsPorReq = new Map();
let poolTotal = 0;
let jobsAtivos = 0;
let idleTimer = null;
const cancelados = new Set();
let renderQueue = Promise.resolve();
let pdfQueue = Promise.resolve();

function enfileirarRender(fn) {
  const p = renderQueue.then(fn, fn);
  renderQueue = p.catch(() => {});
  return p;
}

function enfileirarPdf(fn) {
  const p = pdfQueue.then(fn, fn);
  pdfQueue = p.catch(() => {});
  return p;
}

function cancelarIdleClose() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

function agendarIdleClose() {
  cancelarIdleClose();
  if (jobsAtivos > 0) return;
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (jobsAtivos > 0 || filaEspera.length > 0) return;
    while (poolLivres.length > 0) {
      const w = poolLivres.pop();
      try { w && w.terminate(); } catch (e) {}
    }
    poolTotal = 0;
    try { chrome.runtime.sendMessage({ acao: 'OCR_IDLE_CLOSE' }).catch(() => {}); } catch (e) {}
  }, IDLE_CLOSE_MS);
}

function criarNovoWorker(onLog) {
  return new Promise((resolve, reject) => {
    let finalizado = false;
    let ultimoSt = '';
    const timer = setTimeout(() => {
      if (!finalizado) {
        finalizado = true;
        reject(new Error('Timeout ao inicializar worker Tesseract (25s' + (ultimoSt ? ', travou em: ' + ultimoSt : '') + ')'));
      }
    }, 25000);
    self.Tesseract.createWorker('por', 1, {
      workerPath: chrome.runtime.getURL('ocr/worker.min.js'),
      corePath: chrome.runtime.getURL('ocr/tesseract-core-lstm.wasm.js'),
      langPath: chrome.runtime.getURL('ocr'),
      workerBlobURL: false,
      cacheMethod: 'none',
      logger: (m) => {
        if (m && m.status && m.status !== ultimoSt) {
          ultimoSt = m.status;
          if (typeof onLog === 'function') { try { onLog('Tesseract: ' + m.status); } catch (e) {} }
        }
      },
      errorHandler: (err) => {
        if (!finalizado) {
          finalizado = true;
          clearTimeout(timer);
          reject(new Error(typeof err === 'string' ? err : ((err && err.message) || 'Erro interno no worker Tesseract')));
        }
      }
    }).then(async (w) => {
      if (finalizado) {
        try { w.terminate(); } catch (e) {}
        return;
      }
      try {
        if (w && typeof w.setParameters === 'function') {
          await w.setParameters({ user_defined_dpi: '220', preserve_interword_spaces: '1' });
        }
      } catch (e) {}
      if (!finalizado) {
        finalizado = true;
        clearTimeout(timer);
        resolve(w);
      } else {
        try { w.terminate(); } catch (e) {}
      }
    }, (e) => {
      if (!finalizado) {
        finalizado = true;
        clearTimeout(timer);
        reject(e);
      }
    });
  });
}

function adquirirWorker(onLog) {
  if (poolLivres.length > 0) {
    return Promise.resolve(poolLivres.pop());
  }
  if (poolTotal < MAX_WORKERS) {
    poolTotal++;
    return criarNovoWorker(onLog).catch((e) => {
      poolTotal = Math.max(0, poolTotal - 1);
      if (poolTotal === 0 && filaEspera.length > 0) {
        while (filaEspera.length > 0) {
          const prox = filaEspera.shift();
          prox.reject(e);
        }
      }
      throw e;
    });
  }
  return new Promise((resolve, reject) => {
    filaEspera.push({ resolve, reject, onLog });
  });
}

function devolverWorker(worker, quebrou) {
  if (quebrou) {
    try { worker && worker.terminate(); } catch (e) {}
    poolTotal = Math.max(0, poolTotal - 1);
    if (filaEspera.length > 0) {
      const prox = filaEspera.shift();
      poolTotal++;
      criarNovoWorker(prox.onLog).then(prox.resolve, (e) => {
        poolTotal = Math.max(0, poolTotal - 1);
        prox.reject(e);
        if (poolTotal === 0 && filaEspera.length > 0) {
          while (filaEspera.length > 0) {
            const pRest = filaEspera.shift();
            pRest.reject(e);
          }
        }
      });
    }
    return;
  }
  if (filaEspera.length > 0) {
    const prox = filaEspera.shift();
    prox.resolve(worker);
  } else {
    poolLivres.push(worker);
  }
}

function registrarWorkerReq(reqId, worker) {
  if (!workersPorReq.has(reqId)) workersPorReq.set(reqId, new Set());
  workersPorReq.get(reqId).add(worker);
}

function removerWorkerReq(reqId, worker) {
  const s = workersPorReq.get(reqId);
  if (!s) return;
  s.delete(worker);
  if (s.size === 0) workersPorReq.delete(reqId);
}

function registrarAbortReq(reqId, fn) {
  if (!abortsPorReq.has(reqId)) abortsPorReq.set(reqId, new Set());
  abortsPorReq.get(reqId).add(fn);
}

function removerAbortReq(reqId, fn) {
  const s = abortsPorReq.get(reqId);
  if (!s) return;
  s.delete(fn);
  if (s.size === 0) abortsPorReq.delete(reqId);
}

function b64ParaUint8(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// Pré-processamento rápido no canvas: histograma percentil 1%/99% + curva contínua sem degrau + clareamento de marcas d'água cinza
function preprocessarCanvas(ctx, w, h) {
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const len = d.length;
    const hist = new Uint32Array(256);
    let amostras = 0;
    for (let i = 0; i < len; i += 16) {
      const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      hist[lum]++;
      amostras++;
    }
    const alvoBaixo = Math.max(1, Math.floor(amostras * 0.01));
    const alvoAlto = Math.max(1, Math.floor(amostras * 0.99));
    let acc = 0;
    let minL = 0;
    let maxL = 255;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= alvoBaixo) { minL = v; break; }
    }
    acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= alvoAlto) { maxL = v; break; }
    }
    const diff = maxL - minL;
    const aplicarStretch = diff >= 45;
    const invSpan = aplicarStretch ? (255 / diff) : 1;
    const corteFundo = 205; // clareia marcas d'água cinza claro e sombras de scanner para branco puro
    const pivoEscuro = 85;
    const saidaPivo = pivoEscuro * 0.65; // 55.25 — curva contínua sem inversão em lum = 85
    const escalaMeio = (255 - saidaPivo) / (corteFundo - pivoEscuro);
    for (let i = 0; i < len; i += 4) {
      let lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      if (aplicarStretch) lum = (lum - minL) * invSpan;
      if (lum >= corteFundo) lum = 255;
      else if (lum < pivoEscuro) lum = lum * 0.65;
      else lum = saidaPivo + (lum - pivoEscuro) * escalaMeio;
      const v = lum < 0 ? 0 : (lum > 255 ? 255 : (lum | 0));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } catch (e) {}
}

function canvasParaBlobPng(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(canvas);
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Falha ao serializar imagem da página'));
    }, 'image/png');
  });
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

async function executarOcrPdf(msg) {
  const { reqId, maxPags, paginas, tabId } = msg;
  filaMsgsPorReq.delete(reqId);
  if (cancelados.has(reqId) || !msg.b64) {
    msg.b64 = '';
    cancelados.delete(reqId);
    return { ok: false, cancelado: true, texto: '', pagsOcr: 0, totalPags: 0 };
  }
  const limite = Math.min(40, Math.max(1, Number(maxPags) || 15));
  const avisar = (etapa, atual, total) => {
    try {
      chrome.runtime.sendMessage({ acao: 'OCR_PROGRESS', reqId, tabId, atual, total, etapa }).catch(() => {});
    } catch (e) {}
  };
  cancelarIdleClose();
  jobsAtivos++;
  let loadingTask = null;
  let pdfDoc = null;

  try {
    const kb = Math.round((msg.b64 ? msg.b64.length * 0.75 : 0) / 1024);
    avisar('Decodificando PDF (' + kb + 'KB)…');
    let bytes = b64ParaUint8(msg.b64);
    msg.b64 = ''; // libera string Base64 da RAM imediatamente!
    if (cancelados.has(reqId)) {
      bytes = null;
      return { ok: false, cancelado: true, texto: '', pagsOcr: 0, totalPags: 0 };
    }
    avisar('Abrindo PDF no PDF.js…');
    if (bytes && bytes.byteLength > 1029) {
      const limScan = Math.min(bytes.byteLength - 5, 16384);
      let offPdf = -1;
      for (let k = 0; k <= limScan; k++) {
        if (bytes[k] === 0x25 && bytes[k + 1] === 0x50 && bytes[k + 2] === 0x44 && bytes[k + 3] === 0x46 && bytes[k + 4] === 0x2d) {
          offPdf = k;
          break;
        }
      }
      if (offPdf > 1024) bytes = bytes.subarray(offPdf);
    }
    loadingTask = pdfjsLib.getDocument({
      data: bytes,
      isEvalSupported: false,
      isOffscreenCanvasSupported: false,
      isImageDecoderSupported: false,
      disableFontFace: true,
      useSystemFonts: false,
      useWasm: false,
      verbosity: 0
    });
    bytes = null;
    pdfDoc = await loadingTask.promise;
    const totalPags = pdfDoc.numPages;
    const modoCirurgico = Array.isArray(paginas) && paginas.length > 0;
    const listaPags = modoCirurgico
      ? Array.from(new Set(paginas.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= totalPags))).sort((a, b) => a - b).slice(0, limite)
      : Array.from({ length: Math.min(totalPags, limite) }, (_, i) => i + 1);
    const alvoPags = listaPags.length;
    if (alvoPags === 0) {
      return { ok: false, error: 'nenhuma pagina valida', pagsOcr: 0, totalPags };
    }
    const partes = new Array(alvoPags).fill('');
    let pagsOcr = 0;
    let pagsConcluidas = 0;
    let ultimoErro = '';
    let proxIdx = 0;

    const processarPagina = async (slotIdx) => {
      const p = listaPags[slotIdx];
      if (cancelados.has(reqId)) return;
      const pagina = await pdfDoc.getPage(p);
      let canvas = null;
      let imgBlob = null;
      try {
        // Quando NÃO for OCR cirúrgico selecionado pelo content.js, aproveita página com texto nativo suficiente sem gastar OCR
        if (!modoCirurgico) {
          const tc = await pagina.getTextContent();
          const txtNativo = tc.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join('');
          const txtUtil = textoSemCarimboDigital(txtNativo);
          if (txtUtil.replace(/\s/g, '').length >= 60) {
            partes[slotIdx] = txtNativo;
            return;
          }
        }

        // Resolução ~220 DPI respeitando orientação (retrato 2100×2970 / paisagem 2970×2100) sem explodir memória em páginas gigantes
        const vpBase = pagina.getViewport({ scale: 1 });
        const paisagem = vpBase.width > vpBase.height;
        const maxW = paisagem ? 2970 : 2100;
        const maxH = paisagem ? 2100 : 2970;
        const escalaAlvo = Math.min(maxW / Math.max(vpBase.width, 1), maxH / Math.max(vpBase.height, 1));
        const escala = Math.min(3.0, Math.max(0.15, escalaAlvo));
        const vp = pagina.getViewport({ scale: escala });

        // Renderiza 1 página por vez, pré-processa contraste/marca d'água, serializa PNG Blob e já libera o canvas antes do Tesseract!
        imgBlob = await enfileirarRender(async () => {
          if (cancelados.has(reqId)) return null;
          avisar(`Renderizando pág. ${p} (${slotIdx + 1}/${alvoPags})…`, pagsConcluidas, alvoPags);
          canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          canvas.width = Math.max(1, Math.ceil(vp.width));
          canvas.height = Math.max(1, Math.ceil(vp.height));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const renderTask = pagina.render({ canvasContext: ctx, viewport: vp });
          renderTask.promise.catch(() => {});
          let tRend;
          try {
            await Promise.race([
              renderTask.promise,
              new Promise((_, rej) => {
                tRend = setTimeout(() => {
                  rej(new Error(`Timeout ao renderizar pág. ${p} (20s)`));
                  try { renderTask.cancel(); } catch (e) {}
                }, 20000);
              })
            ]);
          } finally {
            clearTimeout(tRend);
          }
          if (cancelados.has(reqId)) return null;
          preprocessarCanvas(ctx, canvas.width, canvas.height);
          const blob = await canvasParaBlobPng(canvas);
          canvas.width = 0;
          canvas.height = 0;
          canvas = null;
          return blob;
        });
        if (!imgBlob || cancelados.has(reqId)) return;

        avisar(`Carregando Tesseract (pág. ${p})…`, pagsConcluidas, alvoPags);
        const worker = await adquirirWorker((st) => avisar(st, pagsConcluidas, alvoPags));
        let quebrou = false;
        let abortarRec = null;
        registrarWorkerReq(reqId, worker);
        try {
          if (cancelados.has(reqId)) return;
          avisar(`Reconhecendo pág. ${p} (${slotIdx + 1}/${alvoPags})…`, pagsConcluidas, alvoPags);
          let tRec;
          // Desativa blocks/hocr/tsv que não usamos: bem mais rápido e menos GC/RAM!
          const pRec = worker.recognize(imgBlob, {}, { text: true, blocks: false, hocr: false, tsv: false });
          pRec.catch(() => {});
          const pCancel = new Promise((_, rej) => {
            abortarRec = () => rej(new Error('OCR cancelado'));
            registrarAbortReq(reqId, abortarRec);
          });
          const res = await Promise.race([
            pRec,
            pCancel,
            new Promise((_, rej) => { tRec = setTimeout(() => rej(new Error('Timeout no recognize (45s)')), 45000); })
          ]).finally(() => {
            clearTimeout(tRec);
            if (abortarRec) removerAbortReq(reqId, abortarRec);
          });
          const txtOcr = (res && res.data && res.data.text) || '';
          if (txtOcr.trim()) partes[slotIdx] = txtOcr.trim();
          pagsOcr++;
        } catch (eRec) {
          quebrou = true;
          throw eRec;
        } finally {
          if (abortarRec) removerAbortReq(reqId, abortarRec);
          removerWorkerReq(reqId, worker);
          devolverWorker(worker, quebrou || cancelados.has(reqId));
        }
      } catch (ePag) {
        if (!cancelados.has(reqId)) {
          ultimoErro = (ePag && ePag.message) || 'erro ao processar página';
          avisar(`Erro pág. ${p}: ${ultimoErro}`, pagsConcluidas, alvoPags);
        }
      } finally {
        imgBlob = null;
        if (canvas) { canvas.width = 0; canvas.height = 0; canvas = null; }
        try { await Promise.resolve(pagina.cleanup()).catch(() => {}); } catch (e) {}
        pagsConcluidas++;
        avisar(`Concluída pág. ${p} (${pagsConcluidas}/${alvoPags})`, pagsConcluidas, alvoPags);
      }
    };

    const concorrencia = Math.min(MAX_WORKERS, Math.max(1, alvoPags));
    const tarefas = [];
    for (let k = 0; k < concorrencia; k++) {
      tarefas.push((async () => {
        while (proxIdx < alvoPags && !cancelados.has(reqId)) {
          const sAtual = proxIdx++;
          await processarPagina(sAtual);
        }
      })());
    }
    await Promise.all(tarefas);

    const paginasTexto = listaPags
      .map((num, idx) => ({ num, texto: partes[idx] || '' }))
      .filter((x) => x.texto);
    const textoFinal = partes.filter(Boolean).join('\n\n');
    if (cancelados.has(reqId)) {
      return { ok: false, cancelado: true, texto: textoFinal, paginasTexto, pagsOcr, totalPags };
    }
    if (!textoFinal.trim() && ultimoErro) {
      return { ok: false, error: ultimoErro, pagsOcr, totalPags };
    }
    return { ok: true, texto: textoFinal, paginasTexto, pagsOcr, totalPags };
  } catch (e) {
    return { ok: false, error: (e && e.message) || 'erro OCR' };
  } finally {
    msg.b64 = '';
    cancelados.delete(reqId);
    workersPorReq.delete(reqId);
    abortsPorReq.delete(reqId);
    try { if (pdfDoc) await Promise.resolve(pdfDoc.destroy()).catch(() => {}); } catch (e) {}
    try { if (!pdfDoc && loadingTask) await Promise.resolve(loadingTask.destroy()).catch(() => {}); } catch (e) {}
    jobsAtivos = Math.max(0, jobsAtivos - 1);
    agendarIdleClose();
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.acao) return;
  if (msg.acao === 'OFFSCREEN_PING') {
    cancelarIdleClose();
    sendResponse({ ok: true });
    return;
  }
  if (msg.acao === 'OFFSCREEN_OCR_CANCELAR' && msg.reqId) {
    cancelados.add(msg.reqId);
    setTimeout(() => cancelados.delete(msg.reqId), 300000);
    // Libera Base64 ainda aguardando na fila antes mesmo de iniciar
    const msgFila = filaMsgsPorReq.get(msg.reqId);
    if (msgFila) {
      msgFila.b64 = '';
      filaMsgsPorReq.delete(msg.reqId);
    }
    // Rejeita imediatamente os Promise.race pendentes para destravar o pool sem aguardar 45s
    const aborts = abortsPorReq.get(msg.reqId);
    if (aborts) {
      for (const fn of Array.from(aborts)) {
        try { fn(); } catch (e) {}
      }
      aborts.clear();
      abortsPorReq.delete(msg.reqId);
    }
    // Encerra imediatamente os workers ocupados por este reqId
    const ativos = workersPorReq.get(msg.reqId);
    if (ativos) {
      for (const w of ativos) {
        try { w && w.terminate(); } catch (e) {}
      }
      ativos.clear();
      workersPorReq.delete(msg.reqId);
    }
    sendResponse({ ok: true });
    return;
  }
  if (msg.acao === 'OFFSCREEN_OCR_PDF' && msg.b64) {
    if (msg.reqId) filaMsgsPorReq.set(msg.reqId, msg);
    enfileirarPdf(() => executarOcrPdf(msg))
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: (e && e.message) || 'erro OCR' }));
    return true;
  }
});
