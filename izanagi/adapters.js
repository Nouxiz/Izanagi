// Izanagi v4.7.1 — Camada de Adapters Multi-Tribunal & Plataformas (e-SAJ, PJe, Eproc, Projudi, SEEU, Jusbrasil, Juspro, Escavador e portais estaduais/federais)
// Cada adapter sabe detectar o sistema, extrair links/metadados de movimentações e resolver a URL real do PDF.
(function (root) {
  'use strict';

  const compactar = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const safeDecode = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const textoDe = (el) => (el && (el.innerText || el.textContent)) || '';
  const originSeguro = (win) => (win && win.location && win.location.origin && win.location.origin !== 'null') ? win.location.origin : '*';
  const docVivo = (doc, gen) => !!(doc && !doc.__izanagiParar && (gen === undefined || (doc.__izanagiGen || 0) === gen) && doc.defaultView && doc.documentElement && doc.documentElement.isConnected);
  const ocuparDoc = (doc, delta) => {
    if (!doc) return;
    doc.__izanagiOcupadoCount = Math.max(0, (doc.__izanagiOcupadoCount || 0) + delta);
    doc.__izanagiOcupado = doc.__izanagiOcupadoCount > 0;
    if (typeof doc.__izanagiOnOcupadoChange === 'function') {
      try { doc.__izanagiOnOcupadoChange(doc.__izanagiOcupado); } catch (e) {}
    }
  };
  const clicarSeguro = (el, win) => {
    if (!el) return;
    const doc = el.ownerDocument || (win && win.document) || document;
    const w = win || (doc && doc.defaultView) || window;
    const anchorJs = el.closest ? el.closest('a[href]') : (el.tagName === 'A' ? el : null);
    const hrAnchor = anchorJs ? (anchorJs.getAttribute('href') || '').trim() : '';
    const temHrefJs = !!(anchorJs && /^\s*javascript:/i.test(hrAnchor) && (
      /^\s*javascript:\s*(?:void\s*\(\s*0?\s*\)|\/\/nop\/?|;|\s)*\s*;?\s*$/i.test(hrAnchor)
      || !!(anchorJs.getAttribute('onclick') || '').trim()
    ));
    let ev;
    try {
      ev = new MouseEvent('click', { bubbles: true, cancelable: true, view: w });
    } catch (e) {
      try { ev = new MouseEvent('click', { bubbles: true, cancelable: true }); } catch (e2) { return; }
    }
    if (temHrefJs) {
      // Impede que o navegador execute a navegação default href="javascript:..." no Isolated World (o que gerava erro de CSP no Chrome),
      // mantendo ev.defaultPrevented === false durante todos os handlers jQuery/Angular da página!
      const stopOrig = ev.stopPropagation;
      const stopImmOrig = ev.stopImmediatePropagation;
      ev.stopPropagation = function () {
        try { ev.preventDefault(); } catch (e) {}
        return stopOrig.apply(this, arguments);
      };
      ev.stopImmediatePropagation = function () {
        try { ev.preventDefault(); } catch (e) {}
        return stopImmOrig.apply(this, arguments);
      };
      const raiz = el.isConnected ? (w || doc || el) : (el.getRootNode ? el.getRootNode() : el);
      const cancelarNavJs = (e) => { if (e === ev) e.preventDefault(); };
      raiz.addEventListener('click', cancelarNavJs, false);
      try {
        el.dispatchEvent(ev);
      } catch (e) {} finally {
        raiz.removeEventListener('click', cancelarNavJs, false);
      }
      return;
    }
    try { el.dispatchEvent(ev); }
    catch (e) { try { el.click(); } catch (e2) {} }
  };
  const ehUrlHttp = (u) => /^https?:\/\//i.test(String(u || ''));
  const HOST_PERMITIDO_ADAPTER = /(?:^|\.)(?:jus\.br|jusbrasil\.com\.br|jusbrasilsolucoes\.com\.br|juspro\.com\.br|juspro\.net\.br|juspro\.app|juspro\.io|juspro\.com|escavador\.com|storage\.googleapis\.com|s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com)$/i;

  // Ignora PDFs e links institucionais de rodapé/menu/suporte (resoluções, manuais, tutoriais, regimentos, WordPress/CMS institucional, menus Projudi, honeypots anti-bot, Java, Certisign, SafeSign, recibos que exigem login, etc.)
  const IGNORAR_LINK = /\/\.within\.website\/|\/anubis\/|\/honeypot\/|\/esaj\/cadastro\.do|\/caixapostal(?:\/|\?|$)|\/acessibilidade(?:\.seam|[/?#]|$)|\/pjeinformacoes\/|\/AtendimentoPJe|\/videos-tutoriais\/|pje\.jus\.br\/wiki\/|\/pje\/wiki\/|\/projudi\/interno\.jsp|[?&]actionType=iniciar\b|\/comunicacao-social\/|\/trf3r\/index\.php|\/connect\/authorize|[?&]acao=(?:principal|pagina_visualizar)\b|\/juridico\/sf\/(?:index(?:_oab|_nome|_numero)?|emitir_certidao)\.jsp|\/sitemap(?:[/?#]|$)|\/midias-sociais\/|\/poder-judiciario\/|\/webmail|\/intranet(?:\/|$)|\/noticias\/|\/carta-servicos|\/atendimento-ao-publico|\/c\/portal\/login|\/gesen\/|\/portalpec|\/legislacao\/|\/diarios\/documentos\/|\/(?:normas|atos)\/[^/]*(?:portaria|provimento)|\/(?:resolucao(?:[/?#]|[-_]?(?:\d|cnj))|rescnj|cnj_?65|manual(?:[/?#]|[-_](?:pje|esaj|eproc|projudi|usuario|sistema|consulta|instalacao))|tutorial(?:[/?#]|[-_])|cartilha(?:[/?#]|[-_])|regimento(?:[/?#]|[-_]interno)|ajuda(?:[/?#.]|$)|webhelp|wikipje)|(?:termo[s]?[-_]de[-_]uso|termo_uso|politica[-_]de[-_]privacidade|politica_privacidade)|wp-content\/|wp-json\/|wp-includes\/|\/institucional\/|\/gestao-de-documentos|\/departamento-de-arquivos|\/modelos-de-documentos|\/verificacao-de-autenticidade|\/tabela-?de-?temporalidade|TabelaTemporalidade|\/comunicacao\/|\/servicos-administrativos\/|\/transparencia\/|\/ouvidoria\/|\/corregedoria\/|\/concursos?\/|\/licitacoes?\/|\/sistema-iframe\/|\/disponibilidade|\/(?:SessaoVirtualPublica|PendenciaPublica|ConsultaPublicacao|ConsultaJurisprudencia|ListaJuizados|RelatorioInterrupcoes|ConsultaPublicaGuia|CertidaoNegativaPositivaPublica|CertidaoSegundoGrau(?:NegativaPositivaPublica(?:PJ)?)?|CertidaoGuia|CertidaoPublica|ProcessoParte)(?:[?#]|$)|\/projudi\/Audiencia(?:[?#]|$)|[?&]TipoConsultaProcesso=|paginaInicialNavegacaoArquivos\.html|MovimentacaoTipoMovimentacaoTipoClasse|servicosonline|safesign|\/certisign|java\.com|acbr\.org|pjeoffice|\/shodo(?:[/?#]|$)|\/assinador(?:[/?#]|$)|guiadeinstalacao|\/dejt\/?(?:$|[?#])|reportCertidaoPDF\.seam|reportReciboPDF\.seam|\/login\.seam/i;

  function limparParametros(s) {
    return (s || '')
      .replace(/\\u0026/gi, '&')
      .replace(/\\u003d/gi, '=')
      .replace(/\\x26/gi, '&')
      .replace(/\\x3d/gi, '=')
      .replace(/\\\//g, '/')
      .replace(/\\"/g, '"')
      .replace(/&amp;/gi, '&')
      .replace(/\\+$/, '')
      .trim();
  }

  function extrairIdDocGenerico(u, onclick, texto) {
    const fonte = (u || '') + ' ' + (onclick || '');
    const m = /(?:cdDocumento|idDocumento|idDoc|documentoId|idProcessoDoc|idArquivo|Id_MovimentacaoArquivo|idMovimentacaoArquivo|codigos_documentos|id_documento|seq_documento|num_documento|idBinario|idPeca|pecaId|arquivoId)\s*[=:]\s*['"]?([\w-]+)['"]?/i.exec(fonte);
    if (m) return m[1];
    // eproc: ?acao=acessar_documento...&doc=<hash/id>
    const mEprocDoc = /[?&]doc=([\w-]{4,})/i.exec(u || '');
    if (mEprocDoc) return 'eproc_' + mEprocDoc[1];
    // PJe-JT / PJe 2.x REST API: /documentos/<id>
    const mRestDoc = /\/documentos\/(\d{4,}|[\w-]{6,})(?:[/?#]|$)/i.exec(u || '');
    if (mRestDoc) return 'rest_' + mRestDoc[1];
    // TJMG SISCOM/RUPE (proc_peca_movimentacao.jsp?id=...&hash=...)
    const mTjmg = /proc_(?:peca|despacho|sentenca|decisao|inteiro_teor)[^?]*\?[^#]*\bid=([\w-]+)/i.exec(u || '');
    if (mTjmg) return 'tjmg_' + mTjmg[1];
    // TJDFT legado (cgi-bin/tjcgi1?...&SEQAND=... ou SEQ=...)
    const mTjdft = /tjcgi1\?[^#]*\b(SEQAND|SEQ)=([\w-]+)/i.exec(u || '');
    if (mTjdft) return 'tjdft_' + mTjdft[1].toLowerCase() + '_' + mTjdft[2];
    // Hash único de anexos em GCS/S3 (Jusbrasil BGC / Juspro — PDF, HTML PJe ou RTF): independe de assinatura temporária (?X-Goog-Signature=...)
    const mCloud = /(?:storage\.googleapis\.com|amazonaws\.com)\/(?:[^?#]*\/)?([a-f0-9]{16,64}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\.(?:pdf|html?|rtf|txt|docx?)(?:[?#]|$)/i.exec(u || '');
    if (mCloud) return 'cloud_' + mCloud[1].toLowerCase();
    // No PJe 2.x, o ID do documento aparece no começo do texto do link na timeline (ex.: "12345678 - Certidão / Carta")
    if (texto) {
      const mTxt = /^\s*(\d{5,14})\s*[-–—]/.exec(texto);
      if (mTxt) return mTxt[1];
    }
    return null;
  }

  // =========================================================================
  // 1. ADAPTER e-SAJ (TJSP, TJSC, TJMS, TJCE, TJAL, TJAM, TJAC)
  // =========================================================================
  const AdapterESAJ = {
    id: 'esaj',
    nome: 'e-SAJ',
    detectar(loc, doc) {
      return /\/(?:cpopg5?|cposg5?|cposgcr|pastadigital)\//i.test(loc.pathname)
        || /\besaj\b/i.test(loc.hostname)
        || !!(doc && doc.querySelector('#tabelaUltimasMovimentacoes, #tabelaTodasMovimentacoes, a.linkMovVincProc'));
    },
    prepararPagina(doc) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        const dispararCliqueRapido = (el) => clicarSeguro(el, win);

        const contarMovsDom = () => {
          return doc.querySelectorAll(
            '#tabelaTodasMovimentacoes tr, #tabelaUltimasMovimentacoes tr, tr.containerMovimentacao, table.tabelaMovimentacao tr, .movimentacaoProcessual, a.linkMovVincProc'
          ).length;
        };

        // 1. Expansão automática e instantânea das movimentações paginadas no e-SAJ (TJSP)
        if (!doc.__izanagiLoopMovAtivo) {
          doc.__izanagiLoopMovAtivo = true;
          const gen = doc.__izanagiGen || 0;
          let lotesClicados = 0;
          let aguardandoLote = false;
          let esperasOculto = 0;
          let ultimoCount = contarMovsDom();
          let timerPasso = null;
          let timerDeb = null;
          let obsPag = null;

          let estagnadoMov = 0;

          const agendar = (ms) => {
            clearTimeout(timerPasso);
            timerPasso = setTimeout(proximoPasso, ms);
          };

          const finalizarPaginacao = () => {
            if ((doc.__izanagiGen || 0) === gen) {
              doc.__izanagiPaginando = false;
              doc.__izanagiLoopMovAtivo = false;
            }
            aguardandoLote = false;
            clearTimeout(timerPasso);
            clearTimeout(timerDeb);
            timerPasso = null;
            timerDeb = null;
            if (obsPag) { try { obsPag.disconnect(); } catch (e) {} obsPag = null; }
            if (docVivo(doc, gen) && lotesClicados > 0 && typeof doc.__izanagiOnPaginacaoFim === 'function') {
              try { doc.__izanagiOnPaginacaoFim(); } catch (e) {}
            }
          };

          const proximoPasso = () => {
            if (!docVivo(doc, gen) || lotesClicados >= 400) { finalizarPaginacao(); return; }

            // A. Botão inicial "Exibir movimentações" (#btnExibirMovimentacoes)
            const btnExibir = doc.querySelector('#btnExibirMovimentacoes, #containerExibirMovimentacoes a');
            if (btnExibir && btnExibir.offsetParent !== null && /exibir\s+movimenta/i.test(btnExibir.textContent || '')) {
              doc.__izanagiPaginando = true;
              lotesClicados++;
              aguardandoLote = true;
              esperasOculto = 0;
              estagnadoMov = 0;
              ultimoCount = contarMovsDom();
              dispararCliqueRapido(btnExibir);
              agendar(450);
              return;
            }

            // B. Botão paginado "Mais" (#linkMovimentacoesPaginado)
            const btnMaisMov = doc.querySelector(
              '#linkMovimentacoesPaginado, #linkmovimentacoes, #linkConsultaTodasMovimentacoes, a[data-modo="ajax"][id*="Movimentacoes"]'
            );
            const maisVisivel = !!(btnMaisMov && btnMaisMov.offsetParent !== null && /\bmais\b/i.test(btnMaisMov.textContent || ''));

            if (maisVisivel) {
              const countAgora = contarMovsDom();
              // Se ainda está aguardando o lote anterior chegar e o DOM não mudou, espera só 120ms (máx 4x = 480ms)
              if (aguardandoLote && countAgora <= ultimoCount && esperasOculto < 4) {
                esperasOculto++;
                agendar(120);
                return;
              }
              if (aguardandoLote && countAgora <= ultimoCount) {
                estagnadoMov++;
                if (estagnadoMov >= 3) { finalizarPaginacao(); return; }
              } else {
                estagnadoMov = 0;
              }
              doc.__izanagiPaginando = true;
              lotesClicados++;
              aguardandoLote = true;
              esperasOculto = 0;
              ultimoCount = countAgora;
              dispararCliqueRapido(btnMaisMov);
              agendar(450);
              return;
            }

            // Se o botão "Mais" ficou temporariamente oculto durante o spinner do lote atual, aguarda até 2,5s
            if (esperasOculto < 12 && (btnMaisMov || lotesClicados === 1)) {
              esperasOculto++;
              agendar(200);
              return;
            }

            finalizarPaginacao();
          };

          // Observa o container de movimentações (ou body) para disparar o próximo clique em 40ms assim que o lote chegar!
          const alvoObs = doc.getElementById('containerMovimentacoes')
            || doc.getElementById('tabelaTodasMovimentacoes')
            || doc.body;

          if (alvoObs && typeof MutationObserver !== 'undefined') {
            obsPag = new MutationObserver(() => {
              if (!doc.__izanagiPaginando || !docVivo(doc, gen)) return;
              const countAgora = contarMovsDom();
              if (countAgora > ultimoCount) {
                aguardandoLote = false;
                esperasOculto = 0;
                clearTimeout(timerDeb);
                timerDeb = setTimeout(() => { if (doc.__izanagiPaginando) agendar(40); }, 40);
              }
            });
            obsPag.observe(alvoObs, { childList: true, subtree: true });
          }

          agendar(100);
        }

        // Caso o tribunal já traga #tabelaTodasMovimentacoes oculta no HTML (ex.: TJMS / TJCE)
        const todasMov = doc.getElementById('tabelaTodasMovimentacoes');
        const ultimasMov = doc.getElementById('tabelaUltimasMovimentacoes');
        if (todasMov && todasMov.querySelectorAll('tr').length > 0) {
          const st = win.getComputedStyle(todasMov);
          if (st.display === 'none' || todasMov.style.display === 'none' || todasMov.hidden) {
            todasMov.style.display = todasMov.tagName === 'TBODY' ? 'table-row-group' : todasMov.tagName === 'TABLE' ? 'table' : 'block';
            todasMov.hidden = false;
            if (ultimasMov) ultimasMov.style.display = 'none';
          }
        }

        // 2. Expande automaticamente todas as partes do processo
        const todasPartes = doc.getElementById('tabelaTodasPartes');
        const principaisPartes = doc.getElementById('tabelaPrincipaisPartes');
        const qtdLinhasPartes = todasPartes ? todasPartes.querySelectorAll('tr').length : 0;

        const genEsaj = doc.__izanagiGen || 0;
        if (!doc.__izanagiExpandiuPartes && qtdLinhasPartes === 0) {
          const btnMaisPartes = doc.querySelector(
            '#linkpartes, #linkPartesPaginado, #linkConsultaTodasPartes, a[href*="carregarPartesAjax"], a[onclick*="todasPartes"]'
          );
          if (btnMaisPartes && btnMaisPartes.offsetParent !== null) {
            doc.__izanagiExpandiuPartes = true;
            setTimeout(() => { if (docVivo(doc, genEsaj) && btnMaisPartes.isConnected) dispararCliqueRapido(btnMaisPartes); }, 150);
          }
        }

        if (todasPartes && qtdLinhasPartes > 0) {
          const stP = win.getComputedStyle(todasPartes);
          if (stP.display === 'none' || todasPartes.style.display === 'none' || todasPartes.hidden) {
            todasPartes.style.display = todasPartes.tagName === 'TBODY' ? 'table-row-group' : todasPartes.tagName === 'TABLE' ? 'table' : 'block';
            todasPartes.hidden = false;
            if (principaisPartes) principaisPartes.style.display = 'none';
          }
        }

        // 3. Expande "Mais detalhes" (#maisDetalhes -> Outros Números: IP/BO, Processo Principal) e Apensos/Incidentes no e-SAJ
        if (!doc.__izanagiExpandiuExtras) {
          doc.__izanagiExpandiuExtras = true;
          const btnDetalhes = doc.querySelector('#botaoExpandirDadosSecundarios');
          const maisDet = doc.getElementById('maisDetalhes');
          if (btnDetalhes && maisDet && !maisDet.classList.contains('show') && btnDetalhes.offsetParent !== null) {
            setTimeout(() => { if (docVivo(doc, genEsaj) && btnDetalhes.isConnected) dispararCliqueRapido(btnDetalhes); }, 180);
          }
          const btnsExtra = doc.querySelectorAll('#linkApensos, #linkIncidentes, a[href*="carregarApensos"], a[onclick*="apensos" i]');
          btnsExtra.forEach((b, idxB) => {
            if (b && b.offsetParent !== null) setTimeout(() => { if (docVivo(doc, genEsaj) && b.isConnected) dispararCliqueRapido(b); }, 250 + idxB * 150);
          });
        }
      } catch (e) {}
    },
    seletoresMov: [
      '#tabelaUltimasMovimentacoes tr',
      '#tabelaTodasMovimentacoes tr',
      'tr.containerMovimentacao',
      'table.tabelaMovimentacao tr',
      '.movimentacaoProcessual',
      '.pastadigital-item',
      '.tree-node'
    ],
    seletoresLinkMov: 'a.linkMovVincProc, a[href*="abrirDocumento"], a[onclick*="validarAberturaIntimacaoNaoRecebida"], a[href], a[onclick]',
    seletoresAnexos: [
      '.linkMovVincProc',
      'a[href*="abrirDocumentoVinculadoMovimentacao"]',
      'a[href*="abrirDocumento"]',
      'a[href*="obterDocumento"]',
      'a[href*="getRTF.do"]',
      'a[onclick*="validarAberturaIntimacaoNaoRecebida"]',
      'a[onclick*="Documento"]'
    ],

    extrairParametrosPastaDigital(texto, cdDocAlvo) {
      if (!texto) return [];
      const achados = new Set();
      const re1 = /\\?["']?parametros\\?["']?\s*[:=]\s*\\?["']([^"']+?)\\?["']/gi;
      const re2 = /\\?["']((?:[^"'\\]|\\.)*?\b(?:nuProcesso|cdDocumento|numInicial)(?:=|\\u003d)(?:[^"'\\]|\\.)*?)\\?["']/gi;
      let m;
      while ((m = re1.exec(texto))) {
        const p = limparParametros(m[1]).replace(/^\?/, '');
        if (p.includes('=') && !/^(?:https?:|\/)/i.test(p) && !/\.do\?/i.test(p) && !/\s/.test(p)) achados.add(p);
      }
      while ((m = re2.exec(texto))) {
        const p = limparParametros(m[1]).replace(/^\?/, '');
        if (p.includes('=') && p.includes('&') && !/^(?:https?:|\/)/i.test(p) && !/\.do\?/i.test(p) && !/\s/.test(p)) achados.add(p);
      }
      const lista = Array.from(achados);
      if (cdDocAlvo && lista.length > 1) {
        const exato = lista.filter((p) => p.includes(cdDocAlvo));
        if (exato.length) return exato;
        const idx = texto.indexOf(cdDocAlvo);
        if (idx >= 0) {
          const vizinho = this.extrairParametrosPastaDigital(texto.slice(Math.max(0, idx - 600), idx + 800), null);
          if (vizinho.length) return vizinho;
        }
      }
      return lista;
    },

    async resolverHtmlIntermediario({ doc, html, urlOriginal, urlFinal, baixar, decodificar, registrarMetaDoc, obterMetaDoc }) {
      if (!(/pastadigital/i.test(urlFinal) || /pastadigital/i.test(html))) return null;
      const cdDocAlvo = extrairIdDocGenerico(urlOriginal) || extrairIdDocGenerico(urlFinal);

      // Trata páginas de fallback RTF (falhaAoConverterDocumentoRTF.do -> getRTF.do?...) sem montar getPDF.do?getRTF.do
      const urlsRtf = [];
      if (doc) {
        doc.querySelectorAll('a[href*="getRTF.do"]').forEach((el) => {
          const u = (el.getAttribute('href') || '').trim();
          if (u && !/^(?:about:|javascript:|#)/i.test(u)) {
            try { urlsRtf.push(new URL(u.replace(/&amp;/g, '&'), urlFinal).href); } catch (e) {}
          }
        });
      }
      const reRtf = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*|)getRTF\.do\?[^'"\s]+)['"]/gi;
      let mRtf;
      while ((mRtf = reRtf.exec(html))) {
        try { urlsRtf.push(new URL(mRtf[1].replace(/&amp;/g, '&'), urlFinal).href); } catch (e) {}
      }
      if (urlsRtf.length || /falhaAoConverterDocumentoRTF\.do/i.test(urlFinal)) {
        const unicosRtf = Array.from(new Set(urlsRtf));
        if (unicosRtf.length) return { urls: unicosRtf, ignorarTextoHtml: true };
      }

      let params = this.extrairParametrosPastaDigital(html, cdDocAlvo);

      if (!params.length && /pastadigital/i.test(urlFinal)) {
        try {
          const uFinal = new URL(urlFinal);
          const uObter = new URL('/pastadigital/obterDocumentos.do' + uFinal.search, uFinal.origin).href;
          const r = await baixar(uObter);
          if (r) {
            const txtObter = decodificar(r.buf, r.ct);
            params = this.extrairParametrosPastaDigital(txtObter, cdDocAlvo);
          }
        } catch (e) {}
      }

      const urls = [];
      for (const p of params.slice(0, 25)) {
        try {
          const uPdf = new URL('/pastadigital/getPDF.do?' + p, urlFinal).href;
          const sp = new URLSearchParams(p);
          const deTipo = sp.get('deTipoDocDigital');
          const numIni = sp.get('numInicial');
          const numFim = sp.get('numFinal');
          const pag = numIni ? (numFim && numFim !== numIni ? `${numIni}-${numFim}` : numIni) : null;
          const d = obterMetaDoc(urlOriginal, cdDocAlvo);
          registrarMetaDoc({
            url: urlOriginal,
            pdfUrl: uPdf,
            cdDoc: cdDocAlvo || sp.get('cdDocumento'),
            titulo: (d && d.titulo) || (deTipo ? safeDecode(deTipo) : null),
            pagina: pag || (d && d.pagina) || null
          });
          urls.push(uPdf);
        } catch (e) {}
      }
      return { urls, ignorarTextoHtml: true };
    }
  };

  // =========================================================================
  // 2. ADAPTER PJe (TRFs, TRTs, TJMG, TJRJ, TJBA, TJPE, TJDFT, TJMT, TJES, etc.)
  // =========================================================================
  const AdapterPJe = {
    id: 'pje',
    nome: 'PJe (1.x / 2.x)',
    coletarMovsDom: coletarMovsBlocosData,
    detectar(loc, doc) {
      if (/projudi/i.test(loc.hostname + loc.pathname)) return false;
      return /(?:^|[.-])pje(?:1g|2g|pg|consulta|tr|jf)?|consultapublicapje/i.test(loc.hostname)
        || /consultaunificadapje\.tse\.jus\.br$/i.test(loc.hostname)
        || /\bpje\b/i.test(loc.pathname)
        || /Processo\/ConsultaProcesso|listView\.seam|detalheProcessoVisualizacao|Detalhe\/listAutosDigitais/i.test(loc.pathname)
        || (/\.jus\.br$/i.test(loc.hostname) && /^\/processo\/[A-Za-z0-9_\-]{16,}(?:\/|$)/i.test(loc.pathname))
        || (/\.jus\.br$/i.test(loc.hostname) && !!(doc && doc.querySelector('.pje-timeline-item, .pjec-timeline-item, pje-timeline, [id*="divTimeLine"], pje-documento-anexo')));
    },
    ehPje1Seam(doc) {
      if (!doc) return false;
      const p = (doc.location && doc.location.pathname) || '';
      return /\.seam(?:$|[?#])/i.test(p)
        || !!doc.querySelector('form[action*=".seam"], script[src*="a4j"], script[src*="richfaces"], [id^="fPP:"], .rich-table, .rich-datascr');
    },
    ehTelaBuscaPje(doc) {
      if (!doc) return false;
      const p = (doc.location && doc.location.pathname) || '';
      if (/\/ConsultaPublica\/listView\.seam/i.test(p)) return true;
      if (!!doc.querySelector('form[id="fPP"], [id^="fPP:"], input[id*="numProcesso"], input[id*="numeroProcesso"]')
          && !/DetalheProcessoConsultaPublica|detalheProcessoVisualizacao|listAutosDigitais/i.test(p)) {
        return true;
      }
      return false;
    },
    prepararPagina(doc, forcar) {
      if (!doc) return;
      try {
        // No PJe 1.x (JSF/RichFaces/Seam — TJMG, TJBA, TJDFT, etc.), NÃO dispara cliques automáticos de paginação/expansão
        // pois A4J/RichFaces re-renderiza a tabela, abre popups tardios e recarrega o processo em loop!
        if (this.ehPje1Seam(doc) || this.ehTelaBuscaPje(doc)) return;
        const hostAtual = (doc.defaultView && doc.defaultView.location && doc.defaultView.location.hostname) || location.hostname || '';
        if (!forcar && /(?:^|\.)(?:trt\d{1,2}|trtsp|tst)\.jus\.br$/i.test(hostAtual)) return; // Justiça do Trabalho (TRT/TST): só sob demanda ("Revarrer + ler anexos")

        const win = doc.defaultView || window;
        const gen = doc.__izanagiGen || 0;
        // 1. No PJe 2.x (Angular Material - TJRN, etc.), expande painéis colapsados ("Movimentações", "Documentos", etc.)
        if (!doc.__izanagiPjeExpandiu) {
          const headersColapsados = Array.from(doc.querySelectorAll('mat-expansion-panel-header[aria-expanded="false"], [role="button"][aria-expanded="false"]')).filter((el) => {
            if (el.offsetParent === null || el.closest('#izanagi-panel')) return false;
            const t = compactar(textoDe(el));
            return /movimenta|document|autos|partes|processo/i.test(t);
          });
          if (headersColapsados.length > 0) {
            doc.__izanagiPjeExpandiu = true;
            headersColapsados.forEach((hdr, i) => {
              setTimeout(() => { if (docVivo(doc, gen) && hdr.isConnected) clicarSeguro(hdr, win); }, 150 * (i + 1));
            });
          }
        }

        // 2. Paginação da tabela de documentos/movimentações no PJe 2.x Consulta Pública
        if (!doc.__izanagiPjePaginando && !doc.__izanagiPjePagConcluida) {
          doc.__izanagiPjePaginando = true; ocuparDoc(doc, 1);
          let paginas = 0;
          let ultimoTextoTab = '';
          let estagnadoPag = 0;
          const encerrarPagPje = (marcarConcluida) => {
            if ((doc.__izanagiGen || 0) === gen) {
              doc.__izanagiPjePaginando = false;
              if (marcarConcluida) doc.__izanagiPjePagConcluida = true;
              ocuparDoc(doc, -1);
            }
          };
          const avancarPaginaPje = () => {
            try {
              if (!docVivo(doc, gen) || paginas >= 25 || doc.__izanagiPjeApiAtiva) {
                encerrarPagPje(docVivo(doc, gen));
                return;
              }
              const bodyTxt = doc.body ? (doc.body.textContent || '') : '';
              const sigTab = bodyTxt.length + '|' + bodyTxt.slice(0, 2000) + '|' + bodyTxt.slice(-4000);
              if (paginas > 0 && sigTab === ultimoTextoTab) {
                estagnadoPag++;
                if (estagnadoPag >= 2) { encerrarPagPje(true); return; }
              } else {
                ultimoTextoTab = sigTab;
                estagnadoPag = 0;
              }
              const btnProx = Array.from(doc.querySelectorAll('button, a[role="button"], li.pagination-next a, a.page-link')).find((b) => {
                if (!b || b.offsetParent === null || b.disabled || b.getAttribute('aria-disabled') === 'true') return false;
                if (b.classList.contains('mat-button-disabled') || b.classList.contains('p-disabled') || b.classList.contains('disabled')) return false;
                if (b.closest('#izanagi-panel') || (b.parentElement && b.parentElement.classList.contains('disabled'))) return false;
                const t = compactar(textoDe(b));
                const aria = compactar(b.getAttribute('aria-label') || b.getAttribute('title') || '');
                return t === '›' || /^pr[oó]xim[ao]$/i.test(t) || /^pr[oó]xim[ao]/i.test(aria);
              });
              if (btnProx) {
                paginas++;
                clicarSeguro(btnProx, win);
                setTimeout(avancarPaginaPje, 600);
              } else {
                encerrarPagPje(true);
              }
            } catch (e) {
              encerrarPagPje(false);
            }
          };
          setTimeout(avancarPaginaPje, 500);
        }
      } catch (e) {}
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        // CRÍTICO: No PJe 1.x (Seam/RichFaces — TJMG, TJBA, TJDFT, TJES, TJMA, etc.) e em telas de busca,
        // os documentos já são lidos silenciosamente por URL via coletarAnexos()/lerAnexo() (fetch).
        // Clicar em links JSF/A4J dispara openPopUp() tardios e re-renderiza a página em loop!
        if (this.ehPje1Seam(doc) || this.ehTelaBuscaPje(doc)) return;
        const hostAtual = (doc.defaultView && doc.defaultView.location && doc.defaultView.location.hostname) || location.hostname || '';
        if (!forcar && /(?:^|\.)(?:trt\d{1,2}|trtsp|tst)\.jus\.br$/i.test(hostAtual)) return; // Justiça do Trabalho (TRT/TST): só sob demanda ("Revarrer + ler anexos")

        const win = doc.defaultView || window;
        if (doc.__izanagiPjeLendoDocs) return;
        if (!doc.__izanagiPjeClicados) doc.__izanagiPjeClicados = new Set();
        if (forcar) {
          doc.__izanagiPjeClicados.clear();
          doc.querySelectorAll('button, a[role="button"], [role="button"], a, .anexos a, .anexos span').forEach((el) => {
            if (el.__izanagiPjeDocLido && !el.querySelector('.izanagi-doc-tag') && !(el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('izanagi-doc-tag'))) {
              el.__izanagiPjeDocLido = false;
            }
          });
        }

        const chaveBotao = (el, t) => {
          const id = el.getAttribute('id') || '';
          const tr = el.closest('tr, li, .timeline-item, .pje-timeline-item');
          const txtTr = tr ? compactar(textoDe(tr)).slice(0, 90) : t.slice(0, 90);
          return (el.tagName + '|' + id + '|' + txtTr).toLowerCase();
        };

        // No PJe 2.x Consulta Pública (Angular/Bootstrap — ex.: TJRN):
        // Cada linha de documento tem `[button (bi-file-earmark-text)]` (abre inline via API REST XHR).
        const acharBotoesDocs = () => {
          const candidatos = Array.from(doc.querySelectorAll('button, a[role="button"], [role="button"], a, .anexos a, .anexos span')).filter((el) => {
            if (el.offsetParent === null || el.__izanagiPjeDocLido) return false;
            if (el.closest('#izanagi-panel, header, nav, footer, .navbar, .sidebar, .menu, .rich-toolbar')) return false;
            // Nunca clicar em links/botões com target externo (_blank, popup, janela) ou handlers JSF/openPopUp
            const tgt = (el.getAttribute('target') || el.getAttribute('formtarget') || '').trim();
            if (tgt && !/^_(?:self|parent|top)$/i.test(tgt)) return false;
            const oc = (el.getAttribute('onclick') || '') + ' ' + (el.getAttribute('href') || '');
            if (/openPopUp|window\.open|A4J\.AJAX|jsf\.ajax|RichFaces/i.test(oc)) return false;

            const aria = (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '');
            if (/indispon[ií]vel|pendente\s+de|sigilos[oa]|nova\s+aba|nova\s+janela|imprimir|certid[aã]o|manual|ajuda|tutorial|acessibilidade|ver\s+detalhes\s+do\s+processo/i.test(aria)) return false;

            const hr = (el.getAttribute('href') || '').trim();
            let mesmoPath = false;
            try {
              if (hr && !/^(?:#|javascript:|mailto:|tel:)/i.test(hr)) {
                mesmoPath = new URL(hr, doc.location.href).pathname === doc.location.pathname;
              }
            } catch (e) {}
            const ehPropriaPagina = !hr || hr === '#' || /^(?:#|javascript:)/i.test(hr) || hr === doc.location.pathname || hr === doc.location.href || mesmoPath;
            if (!ehPropriaPagina) return false;

            const t = compactar(textoDe(el) + ' ' + aria);
            if (/^(?:pesquisar|limpar|voltar|fechar|imprimir|menu|acessibilidade|contrast|ajuda|entrar|sair|«|»|<|>)$/i.test(t)) return false;
            if (/imprimir|nova\s+aba|nova\s+janela|baixar\s+autos\s+completos|download\s+integral|certid[aã]o|pje\s+m[ií]dias|ver\s+detalhes/i.test(t)) return false;
            // NUNCA clicar em links cujo texto seja um número de processo CNJ (ex.: 5012345-67.2022.8.13.0024)!
            if (/^\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/.test(t)) return false;
            if (doc.__izanagiPjeClicados.has(chaveBotao(el, t))) return false;

            const dentroTimeline = !!el.closest('.pje-timeline-item, .pjec-timeline-item, .timeline-item, .tl-item, .anexos, table tbody tr, [class*="timeline" i], [class*="moviment" i], [id*="divTimeLine"]');
            const temBiDoc = !!el.querySelector('.bi-file-earmark-text, .bi-file-pdf, .bi-filetype-pdf, .fa-file-pdf-o, [class*="file-pdf" i], [class*="filetype-pdf" i]');
            const txtIcone = compactar(Array.from(el.querySelectorAll('mat-icon')).map((m) => m.textContent).join(' '));
            const ehIconePdfMat = /^(?:picture_as_pdf|description|article|visibility|file_download|download|attach_file|find_in_page)$/i.test(txtIcone);
            const padraoDataDocPje = /^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}(?::\d{2})?\s*-\s*.+/.test(t);
            const padraoIdDoc = /^\d{5,12}\s*-\s*[A-Za-zÀ-ÿ]/.test(t);
            return (dentroTimeline && (ehIconePdfMat || temBiDoc || padraoDataDocPje || padraoIdDoc))
              || ehIconePdfMat
              || temBiDoc
              || /visualizar\s+(?:documento|pe[cç]a|ato)|abrir\s+documento/i.test(t);
          });

          // Se na mesma linha `<tr>` existir tanto `[button (bi-file-earmark-text)]` quanto `[a (bi-box-arrow-up-right)]`,
          // preferimos o `<button>` inline (que carrega via XHR sem abrir aba) e marcamos o `<a>` irmão como já coberto!
          const filtrados = [];
          for (const el of candidatos) {
            if (candidatos.some((outro) => outro !== el && outro.contains(el))) continue;
            const tr = el.closest('tr, li, .timeline-item, .pje-timeline-item');
            if (tr && el.tagName === 'A') {
              const btnIrmao = tr.querySelector('button .bi-file-earmark-text, button .bi-file-pdf, button .bi-filetype-pdf');
              if (btnIrmao) {
                el.__izanagiPjeDocLido = true;
                continue;
              }
            }
            filtrados.push(el);
          }
          return filtrados;
        };

        const filaInicial = acharBotoesDocs();
        if (!filaInicial.length) return;

        doc.__izanagiPjeLendoDocs = true;
        ocuparDoc(doc, 1);
        const gen = doc.__izanagiGen || 0;
        let idx = 0;
        const tgtOrigin = originSeguro(win);
        try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: true }, tgtOrigin); } catch (e) {}

        const encerrarPjeDocs = () => {
          if ((doc.__izanagiGen || 0) === gen) {
            doc.__izanagiPjeLendoDocs = false;
            ocuparDoc(doc, -1);
            setTimeout(() => {
              if (docVivo(doc, gen) && !doc.__izanagiPjeLendoDocs) doc.__izanagiPjeDocAtual = null;
            }, 2500);
            setTimeout(() => {
              if ((doc.__izanagiGen || 0) === gen) {
                try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false }, tgtOrigin); } catch (e) {}
              }
            }, 2200);
          }
        };

        const abrirProximoDoc = () => {
          try {
            if (docVivo(doc, gen) && doc.__izanagiPjePaginando) {
              setTimeout(abrirProximoDoc, 450);
              return;
            }
            const fila = docVivo(doc, gen) ? acharBotoesDocs() : [];
            if (!fila.length || idx >= 120) {
              encerrarPjeDocs();
              return;
            }
            try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_PING' }, tgtOrigin); } catch (e) {}
            const alvo = fila[0];
            const tAlvo = compactar(textoDe(alvo) + ' ' + (alvo.getAttribute('aria-label') || '') + ' ' + (alvo.getAttribute('title') || ''));
            alvo.__izanagiPjeDocLido = true;
            doc.__izanagiPjeClicados.add(chaveBotao(alvo, tAlvo));
            idx++;

            const linhaMov = alvo.closest('tr, .mat-row, .cdk-row, .pje-timeline-item, .pjec-timeline-item, .timeline-item, mat-expansion-panel, .card, li') || alvo.parentElement;
            const txtLinha = linhaMov ? compactar(textoDe(linhaMov)).slice(0, 140) : '';
            const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
            const tituloLimpo = txtLinha.replace(/\b\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b/g, '').replace(/^[-–:\s]+/, '').slice(0, 90).trim();

            doc.__izanagiPjeDocAtual = {
              titulo: tituloLimpo || 'Documento PJe',
              data: mData ? mData[1] : null,
              elLink: alvo,
              elLinha: linhaMov
            };

            clicarSeguro(alvo, win);

            setTimeout(() => {
              try {
                if (!docVivo(doc, gen)) { abrirProximoDoc(); return; }
                const btnsFechar = Array.from(doc.querySelectorAll('.mat-dialog-container button, .modal.show button, .modal[style*="block"] button, [role="dialog"] button, .modal.show .btn-close, [role="dialog"] .btn-close')).filter((b) => {
                  if (b.offsetParent === null || b.closest('#izanagi-panel')) return false;
                  if (b.classList.contains('btn-close')) return true;
                  const t = compactar(textoDe(b) || b.getAttribute('aria-label') || '');
                  return /^(?:fechar|close|×|x)$/i.test(t);
                });
                const fBtn = btnsFechar[btnsFechar.length - 1];
                if (fBtn) clicarSeguro(fBtn, win);
                setTimeout(abrirProximoDoc, 280);
              } catch (e) {
                encerrarPjeDocs();
              }
            }, 550);
          } catch (e) {
            encerrarPjeDocs();
          }
        };

        setTimeout(abrirProximoDoc, 200);
      } catch (e) {}
    },
    seletoresMov: [
      '.pje-timeline-item',
      '.pjec-timeline-item',
      '.timeline-item',
      '[id*="divTimeLine"] .media',
      '[id*="divTimeLine"] .anexos a',
      'li.tl-item',
      'tr.rich-table-row',
      '.mat-row',
      '.cdk-row',
      'mat-expansion-panel',
      'table tr'
    ],
    seletoresLinkMov: 'a[href], button[onclick], a[onclick], button, [role="button"], [data-url], [data-href], .anexo-movimentacao, a[id*="anexo"], a[id*="Doc"], a[id*="btnVisualizar"], a[title*="Visualizar"], a[title*="Documento"]',
    seletoresAnexos: [
      'a[href*="documentoSemLogin"]',
      'a[href*="download.seam"]',
      'a[href*="Binario"]',
      'a[href*="gerarPDF"]',
      'a[href*="visualizarDocumento"]',
      'a[href*="exibirDocumento"]',
      'a[href*="abrirDocumento"]',
      'a[href*="verDocumento"]',
      'a[href*="consultaDocumento"]',
      'a[href*="ConsultaDocumento"]',
      'a[href*="idDocumento="]',
      'a[href*="idProcessoDoc="]',
      'a[onclick*="openPopUp"]',
      'a[onclick*="exibirDocumento"]',
      'a[onclick*="visualizarDocumento"]',
      'a[onclick*="abrirDocumento"]',
      'a[onclick*="verDocumento"]',
      'a[onclick*="idProcessoDoc"]',
      'a[onclick*="idDocumento"]',
      'button[onclick*="Documento"]',
      '[id*="divTimeLine"] a[onclick]',
      '[id*="divTimeLine"] .anexos a',
      'a[title*="Visualizar documento"]',
      'a[title*="Visualizar peça"]',
      'a[href*=".pdf"]'
    ],

    extrairUrlDeOnclick(onclick, loc) {
      if (!onclick) return null;
      if (/reportCertidaoPDF\.seam|reportReciboPDF\.seam|popUpComprovante/i.test(onclick)) return null;
      const mUrl = onclick.match(/['"]((?:https?:\/\/[^'"]+|\/[^'"]+|(?:documentoSemLogin(?:HTML)?|download)\.seam\?[^'"]+)[^'"]*(?:\.seam|\.do|\.jsp|\.jsf|documento|download|Binario|pdf|visualizar|exibir)[^'"]*)['"]/i);
      if (mUrl) {
        if (/reportCertidaoPDF\.seam|reportReciboPDF\.seam|\/login\.seam/i.test(mUrl[1])) return null;
        try { return new URL(mUrl[1].replace(/&amp;/g, '&'), loc.href).href; } catch (e) {}
      }
      // Fallback .seam apenas em PJe 1.x (nunca em PJe 2.x/Angular /consultaprocessual/ ou /detalhe-processo/)
      if (/\/(?:consultaprocessual|detalhe-processo|pje-consulta-api)\b/i.test((loc && loc.pathname) || '')) return null;
      const mFuncDoc = /(?:exibirDocumento|visualizarDocumento|abrirDocumento|verDocumento|downloadDocumento)\s*\(\s*['"]?(\d{4,15})['"]?/i.exec(onclick);
      const mDoc = mFuncDoc || /(?:idProcessoDoc|idDocumento|idDoc|documentoId)['"]?\s*[:=]\s*['"]?(\d{4,15})['"]?/i.exec(onclick);
      if (mDoc) {
        const mPrefixo = /^(\/[^/]+)\//.exec(loc.pathname);
        const ctxPath = (mPrefixo && !/^\/Processo$/i.test(mPrefixo[1])) ? mPrefixo[1] : '';
        return `${loc.origin}${ctxPath}/Processo/ConsultaDocumento/listView.seam?idDocumento=${mDoc[1]}`;
      }
      return null;
    },

    async resolverHtmlIntermediario({ doc, html, urlOriginal, urlFinal, registrarMetaDoc, obterMetaDoc }) {
      if (/\/login\.seam(?:$|[?#])/i.test(urlFinal || '')) {
        return { urls: [], ignorarTextoHtml: true };
      }
      // Nunca resolve links relativos de HTML arquivado em bucket cloud (GCS/S3) como se fosse um servidor PJe vivo (gera 403 em storage.googleapis.com/pje/...)
      if (/^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)\//i.test(urlFinal || urlOriginal || '')) {
        return null;
      }
      let pathFinal = '';
      try { pathFinal = new URL(urlFinal).pathname; } catch (e) {}
      const urls = [];
      const adicionarPje = (rawU) => {
        if (!rawU || /^(?:about:|javascript:|#)/i.test(rawU) || IGNORAR_LINK.test(rawU)) return;
        if (/\.(?:gif|png|jpe?g|svg|css|js|ico)(?:[?#]|$)/i.test(rawU)) return;
        if (/(?:assinaDocumento|lembretes|visualizarExpediente)\.seam/i.test(rawU)) return;
        try {
          const parsed = new URL(rawU.replace(/&amp;/g, '&'), urlFinal);
          if (/\/login\.seam/i.test(parsed.pathname)) return;
          if (/^(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)$/i.test(parsed.hostname) && /^\/pje\//i.test(parsed.pathname)) return;
          // Evita resolver action="" / "documentoSemLoginHTML.seam" sem parâmetros ?ca= (gera fetch 45KB vazio)
          if (pathFinal && parsed.pathname === pathFinal && !parsed.search) return;
          urls.push(parsed.href);
        } catch (e) {}
      };
      const seletoresBin = 'iframe[src*="Binario"], iframe[src*="download"], iframe[src*="documento"], iframe[src*="Documento"], iframe[src*="gerarPDF"], iframe[src*="visualizar"], iframe[src*="exibir"], iframe[src*=".seam"], iframe#frameHtml, iframe#frameBinario, iframe#conteudoDocumento, frame[src], embed[src], object[data]';
      doc.querySelectorAll(seletoresBin).forEach((el) => {
        adicionarPje(el.getAttribute('src') || el.getAttribute('data'));
      });
      const reBin = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*|)(?:Binario|download\.seam|documentoSemLoginHTML\.seam\?|documentoSemLogin\.seam\?|documentoSemLoginHTML|documentoSemLogin|gerarPDF|obterHtml|obterBinario|downloadDocumento|visualizarDocumento|exibirDocumento|consultaDocumento)[^'"\s]*)['"]/gi;
      let m;
      while ((m = reBin.exec(html))) {
        adicionarPje(m[1]);
      }
      const cdDoc = extrairIdDocGenerico(urlOriginal) || extrairIdDocGenerico(urlFinal);
      const d = obterMetaDoc(urlOriginal, cdDoc);
      if (urls[0]) {
        registrarMetaDoc({
          url: urlOriginal,
          pdfUrl: urls[0],
          cdDoc,
          titulo: (d && d.titulo) || 'Documento PJe'
        });
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

    // =========================================================================
  // 3. ADAPTER EPROC (TJRS, TJSC, TJTO, TRF2, TRF4, TRF6)
  // =========================================================================
  const AdapterEproc = {
    id: 'eproc',
    nome: 'eproc',
    detectar(loc, doc) {
      return /(?:^|[./-])eproc/i.test(loc.hostname + loc.pathname)
        || /^consulta\.trf4\.jus\.br$/i.test(loc.hostname)
        || /controlador\.php\?acao=(?:processo_|consulta_processual)/i.test(loc.href)
        || !!(doc && doc.querySelector('#tblEventos, tr.infraTrClara, tr.infraTrEscura, a.infraLinkDocumento'));
    },
    prepararPagina(doc) {
      if (!doc || doc.__izanagiEprocExpandiu) return;
      try {
        const win = doc.defaultView || window;
        const gen = doc.__izanagiGen || 0;
        const btnTodos = Array.from(doc.querySelectorAll('a, button')).find((el) => el.offsetParent !== null && /mostrar\s+todos\s+os\s+eventos|carregar\s+todos\s+os\s+eventos|exibir\s+todos\s+os\s+eventos/i.test(textoDe(el)));
        if (btnTodos) {
          doc.__izanagiEprocExpandiu = true;
          setTimeout(() => { if (docVivo(doc, gen) && btnTodos.isConnected) clicarSeguro(btnTodos, win); }, 250);
        }
      } catch (e) {}
    },
    seletoresMov: [
      '#tblEventos tbody tr',
      'table.infraTable tr.infraTrClara',
      'table.infraTable tr.infraTrEscura',
      'table.tabela tbody tr',
      'tr[id^="trEvento"]'
    ],
    seletoresLinkMov: 'a.infraLinkDocumento, a[href*="acessar_documento"], a[onclick*="abrirDocumento"], a[href]',
    seletoresAnexos: [
      'a.infraLinkDocumento',
      'a[href*="acao=acessar_documento"]',
      'a[href*="acao=acessar_documento_publico"]',
      'a[href*="acao=documento_"]',
      'a[href*="acao=minuta_imprimir"]',
      'a[data-url*="acessar_documento"]',
      'a[data-href*="acessar_documento"]',
      'a[onclick*="acessar_documento"]',
      'a[onclick*="abrirDocumento"]'
    ],

    extrairUrlDeElemento(el, loc) {
      const dataUrl = el.getAttribute('data-url') || el.getAttribute('data-href') || '';
      if (dataUrl) {
        try { return new URL(dataUrl, loc.href).href; } catch (e) {}
      }
      return null;
    },

    extrairUrlDeOnclick(onclick, loc) {
      if (!onclick) return null;
      const mUrl = onclick.match(/['"]((?:https?:\/\/[^'"]+|[^'"]*(?:externo_)?controlador\.php\?[^'"]*(?:acessar_documento|documento_|minuta_imprimir)[^'"]*))['"]/i);
      if (mUrl) {
        try { return new URL(mUrl[1].replace(/&amp;/g, '&'), loc.href).href; } catch (e) {}
      }
      return null;
    },

    async resolverHtmlIntermediario({ doc, html, urlOriginal, urlFinal, registrarMetaDoc, obterMetaDoc }) {
      const urls = [];
      doc.querySelectorAll('iframe#ifrVisualizacao, iframe[src*="acessar_documento"], embed[src], object[data]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data');
        if (u && !/^(?:about:|javascript:)/i.test(u)) {
          try { urls.push(new URL(u, urlFinal).href); } catch (e) {}
        }
      });
      const reImp = /['"]([^'"]*(?:externo_)?controlador\.php\?acao=acessar_documento_(?:implementacao|publico)[^'"]*)['"]/gi;
      let m;
      while ((m = reImp.exec(html))) {
        try { urls.push(new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href); } catch (e) {}
      }
      if (!urls.length) return null;
      const cdDoc = extrairIdDocGenerico(urlOriginal) || extrairIdDocGenerico(urlFinal);
      const d = obterMetaDoc(urlOriginal, cdDoc);
      if (urls[0]) {
        registrarMetaDoc({
          url: urlOriginal,
          pdfUrl: urls[0],
          cdDoc,
          titulo: (d && d.titulo) || 'Documento eproc'
        });
      }
      return { urls: Array.from(new Set(urls)), ignorarTextoHtml: false };
    }
  };

  // =========================================================================
  // 3.5. ADAPTER SEEU (Sistema Eletrônico de Execução Unificado — CNJ)
  // =========================================================================
  const AdapterSEEU = {
    id: 'seeu',
    nome: 'SEEU (Execução Penal)',
    detectar(loc, doc) {
      return /\bseeu(?:-consulta-pub)?\.pje\.jus\.br$/i.test(loc.hostname)
        || /\/seeu\//i.test(loc.pathname)
        || (!/projudi/i.test(loc.hostname + loc.pathname) && !!(doc && doc.querySelector('#tabelaMovimentacoesProcesso, a[href^="/seeu/processo"]')));
    },
    lerAnexosInterativos(doc, forcar) {
      // SEEU usa a mesma arquitetura do Projudi (#mov1Grau + <a href="javascript://nop/"><img src="...iPlus.gif"> + /seeu/ajaxUtils.do)
      return AdapterProjudi.lerAnexosInterativos(doc, forcar);
    },
    seletoresMov: [
      '#mov1Grau tbody tr',
      '#tabelaMovimentacoesProcesso tr',
      'table.resultTable tbody tr',
      '#tabelaMovimentacoes tr',
      'tr.odd, tr.even',
      'table tr'
    ],
    seletoresLinkMov: 'a[href*="visualizarArquivo"], a[href*="visualizarDocumento"], a[href*="downloadArquivo"], a[href*="MovimentacaoArquivo"], a[href*="_tj="], a[onclick], a[href]',
    seletoresAnexos: [
      'a[href*="visualizarArquivo"]',
      'a[href*="visualizarDocumento"]',
      'a[href*="downloadArquivo"]',
      'a[href*="Id_MovimentacaoArquivo"]',
      'a[href*="ArquivoProcesso"]',
      'a[href*="guiaExecucao"]',
      'a[href*=".pdf"]',
      '#mov1Grau table a[href*="_tj="]',
      'td[colspan] a[href*="_tj="]',
      'table.resultTable table a[href*="_tj="]',
      'a[onclick*="visualizarArquivo"]',
      'a[onclick*="abrirArquivo"]'
    ],
    extrairUrlDeOnclick(onclick, loc) {
      if (!onclick) return null;
      const mUrl = onclick.match(/['"]((?:https?:\/\/[^'"]+|\/[^'"]+|[^'"]*(?:visualizarArquivo|visualizarDocumento|downloadArquivo|MovimentacaoArquivo)[^'"]*))['"]/i);
      if (mUrl) {
        try { return new URL(mUrl[1].replace(/&amp;/g, '&'), loc.href).href; } catch (e) {}
      }
      return null;
    },
    async resolverHtmlIntermediario({ adapter, doc, html, urlOriginal, urlFinal }) {
      const ehSeeu = (adapter && adapter.id === 'seeu') || /\/seeu\/|seeu(?:-consulta-pub)?\.pje\.jus\.br/i.test(urlFinal || urlOriginal || '');
      const urls = [];
      doc.querySelectorAll('iframe[src], frame[src], embed[src], object[data]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data');
        if (!u || /^(?:about:|javascript:|#)/i.test(u) || IGNORAR_LINK.test(u)) return;
        if (!ehSeeu && !/(?:visualizarArquivo|visualizarDocumento|downloadArquivo|MovimentacaoArquivo|binario|\.pdf)/i.test(u)) return;
        try {
          const abs = new URL(u, urlFinal).href;
          if (ehUrlHttp(abs)) urls.push(abs);
        } catch (e) {}
      });
      const reArq = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*)(?:visualizarArquivo|visualizarDocumento|downloadArquivo|MovimentacaoArquivo|binario)[^'"\s]*)['"]/gi;
      let m;
      while ((m = reArq.exec(html))) {
        if (IGNORAR_LINK.test(m[1])) continue;
        try {
          const abs = new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href;
          if (ehUrlHttp(abs)) urls.push(abs);
        } catch (e) {}
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 4. ADAPTER PROJUDI (TJPR, TJGO, TJMA, TJRR, TJPA, etc.)
  // =========================================================================
  const AdapterProjudi = {
    id: 'projudi',
    nome: 'Projudi',
    detectar(loc, doc) {
      if (/(?:^|[^a-z])projudi(?:$|[^a-z])/i.test(loc.hostname + loc.pathname)) return true;
      if (/(?:^|[./-])(?:pje|eproc|seeu)/i.test(loc.hostname + loc.pathname)) return false;
      return !!(doc && doc.querySelector('table.resultTable, #TabelaArquivos, #mov1Grau, a[href*="Id_MovimentacaoArquivo"], a[href*="ArquivoProcesso"], a[href*="movimentacao.do"], a[href*="documento.do"]'));
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        // Só expande na tela de detalhe do processo (nunca na tela de busca "Consulta Pública de Processos")
        const ehDetalheProjudi = !!doc.querySelector('#mov1Grau, #TabelaArquivos, input[onclick*="displayRow"], input[onclick*="realcar"], [id*="moviment" i] tr.odd, [id*="moviment" i] tr.even')
          || (!!doc.querySelector('table.resultTable tbody tr') && !doc.querySelector('input[type="submit"][value="Pesquisar"], input[type="button"][value="Pesquisar"]'));
        if (!ehDetalheProjudi) return;

        if (!doc.__izanagiProjudiExpandidos) doc.__izanagiProjudiExpandidos = new Set();
        if (doc.__izanagiProjudiLendo) return;
        if (forcar) {
          doc.__izanagiProjudiExpandidos.clear();
          doc.querySelectorAll('a, button, span[onclick], img[onclick]').forEach((el) => {
            if (el.__izanagiProjudiExp) el.__izanagiProjudiExp = false;
          if (el.__izanagiTjpeExp) el.__izanagiTjpeExp = false;
          });
        }

        const chaveGatilho = (el, tr) => {
          const id = el.getAttribute('id') || (tr && tr.getAttribute('id')) || '';
          const txtTr = tr ? compactar(textoDe(tr)).slice(0, 90) : '';
          return (id + '|' + txtTr).toLowerCase();
        };

        const acharBotoesMais = () => {
          const linhas = Array.from(doc.querySelectorAll('#mov1Grau tbody tr, #mov1Grau tr, #TabelaArquivos tbody tr, #TabelaArquivos tr, table.resultTable tbody tr, table.resultTable tr, tr.odd, tr.even, tr[id*="mov" i]'));
          const alvos = [];
          const vistos = new Set();
          for (const tr of linhas) {
            if (!tr || tr.offsetParent === null || tr.closest('#izanagi-panel, thead, .navigator, .pagination')) continue;
            // Ignora apenas sub-linhas já expandidas de arquivos (1 célula ocupando >=3 colunas), sem descartar linhas de movimentação que tenham td[colspan="2"]
            const soCelulaSpan = !!(tr.cells && tr.cells.length === 1 && Number(tr.cells[0].getAttribute('colspan') || 1) >= 3);
            if (soCelulaSpan && !tr.querySelector('a[href="javascript://nop/"]')) continue;
            const links = Array.from(tr.querySelectorAll('a, button, span[onclick], img[onclick], i[onclick], em[onclick], div[onclick], td[onclick], input[type="image"], input[type="button"], i.fa, span.fa, em.fa'));
            for (const el of links) {
              if (!el || el.offsetParent === null || el.__izanagiProjudiExp) continue;
              if (el.closest('#izanagi-panel, thead, th, .navigator, .pagination')) continue;
              // Se for ícone <i>/<span> dentro de <a> ou <button> sem onclick próprio, deixa o <a>/<button> pai cuidar
              if (/^(?:I|EM|SPAN)$/.test(el.tagName) && !el.getAttribute('onclick') && el.closest('a, button')) continue;

              const hr = (el.getAttribute('href') || '').trim();
              const oc = (el.getAttribute('onclick') || '').trim();
              const jsCall = oc + (/^javascript:/i.test(hr) ? ' ' + hr : '');
              const cls = (el.getAttribute('class') || '').toString();
              const idEl = (el.getAttribute('id') || '').toString();
              const title = (el.getAttribute('title') || '') + ' ' + (el.getAttribute('aria-label') || '');
              const txt = compactar(textoDe(el));
              const img = el.tagName === 'IMG' ? el : el.querySelector('img');
              const imgSrc = img ? (img.getAttribute('src') || '') : '';
              const imgAlt = img ? ((img.getAttribute('alt') || '') + ' ' + (img.getAttribute('title') || '')) : '';
              const icEl = /^(?:I|EM|SPAN)$/.test(el.tagName) ? el : el.querySelector('i, em, span[class*="fa"], span[class*="glyphicon"]');
              const icCls = icEl ? (icEl.getAttribute('class') || '').toString() : '';
              const metaStr = (cls + ' ' + icCls + ' ' + idEl + ' ' + title + ' ' + imgSrc + ' ' + imgAlt + ' ' + txt).toLowerCase();

              // Nunca clicar em ícones já abertos (menos/recolher) nem em botões de info/ajuda/copiar/navegação/acessibilidade/verificação
              if (/(?:menos|minus|recolh|collaps|fechar|close|excluir|lixeira|invalido|copiar|clipboard|imprimir|print|voltar|ajuda|help|mais\s+informa|detalh|chevron-up|caret-up|angle-up|navega[çc][aã]o\s+de\s+arquivo|acessibilidade|fa-file-circle-check|fa-universal)/.test(metaStr)) continue;
              if (/copyToClipboard|onClickGo|realcar|displayRow|PassoBusca|ProcessoParte|SessaoVirtual|window\.open|acessibilidade=|CodigoVerificacao=|recibo=/i.test(jsCall + ' ' + hr)) continue;

              const ehJsNop = /^javascript:\/\/nop\/?$/i.test(hr);
              const ehJsVazio = /^(?:javascript:void\(0\);?|#)$/i.test(hr);
              const ehIconeMais = /(?:^|[/_\-\s])(?:mais|plus|expand|go-bottom|abrir_?arq|ver_?arq|i_?mais|icon_?plus|fa-plus(?:-[a-z]+)?|fa-folder(?:-[a-z]+)?|fa-paperclip|fa-file(?:-[a-z]+)?|fa-chevron-down|fa-caret-down|fa-angle(?:-double)?-down|fa-search-plus)(?:[/_\-\s.]|$)/i.test(imgSrc + ' ' + imgAlt + ' ' + cls + ' ' + icCls + ' ' + idEl + ' ' + title)
                || /^\[\+\]$|^\+$/.test(txt);
              const ehExpandirArq = /(?:expandir|exibir|mostrar|ver|visualizar|abrir|listar|carregar)\s+(?:os\s+)?(?:arquivos|documentos|anexos|pe[çc]as|movimenta)|\barquivos?\s+da\s+movimenta|\banexos?\s+da\s+movimenta/i.test(title + ' ' + imgAlt + ' ' + txt);
              const ehChamadaArqProjudi = /(?:buscarArquivosMovimentacaoJSON|MovimentacaoArquivo|Id_Movimentacao|listarArq|carregarArq|buscarArq|exibirArq|mostrarArq|abrirArq|verArq|expandirMov|mostraOculta|exibeOculta|ajax)/i.test(jsCall);

              // No TJPR (Projudi v25), o botão `+` é `<a href="javascript://nop/">`; no TJGO (#TabelaArquivos) usa `<a href="javascript:buscarArquivosMovimentacaoJSON(...)"><img src="...go-bottom.png">`
              if (!(ehJsNop || ehIconeMais || ehExpandirArq || ehChamadaArqProjudi || (ehJsVazio && (img || icEl || /expand|arquiv|mov/i.test(oc + ' ' + cls + ' ' + icCls + ' ' + idEl))))) {
                continue;
              }

              const ch = chaveGatilho(el, tr);
              if (doc.__izanagiProjudiExpandidos.has(ch) || vistos.has(el)) continue;
              vistos.add(el);
              alvos.push({ el, tr, ch });
              break; // apenas 1 botão `+` por linha de movimentação
            }
          }
          return alvos;
        };

        const filaInicial = acharBotoesMais();
        if (!filaInicial.length) return;

        doc.__izanagiProjudiLendo = true;
        ocuparDoc(doc, 1);
        const gen = doc.__izanagiGen || 0;
        const maxExp = forcar ? 150 : 80;
        let idx = 0;

        const expandirProximo = () => {
          try {
            const fila = docVivo(doc, gen) ? acharBotoesMais() : [];
            if (!fila.length || idx >= maxExp) {
              if ((doc.__izanagiGen || 0) === gen) {
                doc.__izanagiProjudiLendo = false;
                ocuparDoc(doc, -1);
                doc.__izanagiProjudiMovAtual = null;
              }
              setTimeout(() => {
                if (docVivo(doc, gen) && typeof doc.__izanagiOnPaginacaoFim === 'function') {
                  try { doc.__izanagiOnPaginacaoFim(); } catch (e) {}
                }
              }, 650);
              return;
            }
            const { el, tr, ch } = fila[0];
            el.__izanagiProjudiExp = true;
            doc.__izanagiProjudiExpandidos.add(ch);
            idx++;

            const txtLinha = tr ? compactar(textoDe(tr)).slice(0, 140) : '';
            const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
            doc.__izanagiProjudiMovAtual = {
              data: mData ? mData[1] : null,
              titulo: txtLinha.replace(/\b\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b/g, '').replace(/^[-–:\s\d]+/, '').slice(0, 90).trim() || 'Anexo Projudi',
              elLinha: tr
            };

            const hrEl = (el.getAttribute('href') || '').trim();
            const ocEl = (el.getAttribute('onclick') || '').trim();
            const mBuscarJson = /buscarArquivosMovimentacaoJSON\s*\(([^)]+)\)/i.exec(ocEl + ' ' + hrEl);
            let intervaloProx = 240;
            if (mBuscarJson) {
              const argsJson = [];
              const reArg = /['"]([^'"]*)['"]/g;
              let ma;
              while ((ma = reArg.exec(mBuscarJson[1])) && argsJson.length < 5) argsJson.push(ma[1]);
              if (argsJson.length > 0) {
                try { win.postMessage({ __izanagi: true, tipo: 'PROJUDI_EXP_MOV', args: argsJson }, originSeguro(win)); } catch (e) {}
                intervaloProx = 380;
              } else {
                clicarSeguro(el, win);
              }
            } else {
              clicarSeguro(el, win);
            }

            setTimeout(expandirProximo, intervaloProx);
          } catch (e) {
            if ((doc.__izanagiGen || 0) === gen) {
              doc.__izanagiProjudiLendo = false;
              ocuparDoc(doc, -1);
              doc.__izanagiProjudiMovAtual = null;
            }
          }
        };

        setTimeout(expandirProximo, 300);
      } catch (e) {}
    },
    seletoresMov: [
      '#mov1Grau tbody tr',
      '#TabelaArquivos tr',
      'table.tabelaLista tr',
      'table.resultTable tbody tr',
      '#tabelaMovimentacoes tr',
      'tr.linhaMovimentacao',
      'tr.tdPadrao',
      'tr.odd, tr.even',
      'div[id*="Movimentacao"] tr',
      'table tr'
    ],
    seletoresLinkMov: 'a[href*="MovimentacaoArquivo"], a[href*="Id_MovimentacaoArquivo"], a[href*="Arquivo" i], a[href*="movimentacao.do" i], a[href*="documento.do" i], a[href*="download" i], a[href*="BuscaProcesso"], a[onclick], button[onclick], a[href]',
    seletoresAnexos: [
      'a[href*="Id_MovimentacaoArquivo"]',
      'a[href*="MovimentacaoArquivo"]',
      'a[href*="ArquivoProcesso"]',
      'a[href*="visualizarArquivo" i]',
      'a[href*="downloadArquivo" i]',
      'a[href*="download.do" i]',
      'a[href*="movimentacao.do" i][href*="visualizar" i]',
      'a[href*="documento.do" i]',
      'a[href*="arquivo.do" i]',
      'a[href*="peca.do" i]',
      'a[href*="BuscaProcesso?"][href*="Id_Movimentacao"]',
      'a[href*="MovimentacaoArquivo?"][href*="PaginaAtual="]',
      'table.resultTable table a[href*="_tj="]',
      '#mov1Grau table a[href*="_tj="]',
      'td[colspan] a[href*="_tj="]',
      '[id*="arquivo" i] a[href*="_tj="]',
      'a[onclick*="Arquivo" i]',
      'a[onclick*="Movimentacao" i]',
      'a[onclick*="Documento" i]',
      'a[onclick*="openFile" i]',
      'a[onclick*="visualizar" i]',
      'a[onclick*="abrir" i]',
      'button[onclick*="Arquivo" i]',
      'input[onclick*="Arquivo" i]'
    ],

    extrairUrlDeElemento(el, loc) {
      const hr = (el.getAttribute('href') || '').trim();
      const oc = (el.getAttribute('onclick') || '').trim();
      const cls = (el.getAttribute('class') || '').toString();
      const fonte = hr + ' ' + oc;
      if (/linkAcessibilidade/i.test(cls)) return false;
      if (/BuscaProcesso\?/i.test(fonte) && /[?&](?:acessibilidade|recibo|CodigoVerificacao)=/i.test(fonte)) return false;
      if (/BuscaProcesso\?/i.test(fonte) && /PassoBusca=/i.test(fonte) && !/Id_MovimentacaoArquivo=/i.test(fonte)) {
        return false;
      }
      return null;
    },

    extrairUrlDeOnclick(onclick, loc) {
      if (!onclick) return null;
      const mUrl = onclick.match(/['"]((?:https?:\/\/[^'"]+|BuscaProcesso\?[^'"]+|(?:\/[^'"]*)?(?:movimentacao|documento|arquivo|download|peca)\.do\?[^'"]+|[^'"]*(?:MovimentacaoArquivo|ArquivoProcesso|visualizarArquivo|downloadArquivo)[^'"]*(?:\?[^'"]+|\.[a-z]{2,5}(?:[?#][^'"]*)?)))['"]/i);
      if (mUrl && !/\.(?:gif|png|jpe?g|svg|css|js|ico)(?:[?#]|$)/i.test(mUrl[1])) {
        if (/BuscaProcesso\?/i.test(mUrl[1]) && /[?&](?:acessibilidade|recibo|CodigoVerificacao)=/i.test(mUrl[1])) return false;
        if (/BuscaProcesso\?/i.test(mUrl[1]) && /PassoBusca=/i.test(mUrl[1]) && !/Id_MovimentacaoArquivo=/i.test(mUrl[1])) return false;
        try { return new URL(mUrl[1], loc.href).href; } catch (e) {}
      }
      const mId = /(?:abrirArquivo|visualizarArquivo|downloadArquivo|verArquivo|abrirDocumento)\s*\(\s*['"]?(\d{4,15})['"]?/i.exec(onclick);
      if (mId && (/tjgo\.jus\.br$/i.test((loc && loc.hostname) || '') || /BuscaProcesso/i.test((loc && loc.pathname) || ''))) {
        return `${loc.origin}${loc.pathname}?PaginaAtual=6&Id_MovimentacaoArquivo=${mId[1]}`;
      }
      return null;
    },

    async resolverHtmlIntermediario({ adapter, doc, html, urlOriginal, urlFinal }) {
      const ehProjudi = (adapter && adapter.id === 'projudi') || /projudi|Id_MovimentacaoArquivo|ArquivoProcesso|BuscaProcesso/i.test(urlFinal || urlOriginal || '');
      const urls = [];
      doc.querySelectorAll('iframe[src], frame[src], embed[src], object[data]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data');
        if (!u || /^(?:about:|javascript:|#)/i.test(u) || IGNORAR_LINK.test(u)) return;
        if (!ehProjudi && !/(?:Id_MovimentacaoArquivo|MovimentacaoArquivo|ArquivoProcesso|download|visualizar|documento|\.pdf)/i.test(u)) return;
        try {
          const abs = new URL(u, urlFinal).href;
          if (ehUrlHttp(abs)) urls.push(abs);
        } catch (e) {}
      });
      const reArq = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*|BuscaProcesso\?[^'"\s]*|(?:movimentacao|documento|arquivo|download|peca)\.do\?[^'"\s]*)(?:Id_MovimentacaoArquivo|MovimentacaoArquivo|ArquivoProcesso|download|visualizar|_tj=)[^'"\s]*)['"]/gi;
      let m;
      while ((m = reArq.exec(html))) {
        if (IGNORAR_LINK.test(m[1])) continue;
        try {
          const abs = new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href;
          if (ehUrlHttp(abs)) urls.push(abs);
        } catch (e) {}
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 5. ADAPTER JUSBRASIL (jusbrasil.com.br / app.jusbrasilsolucoes.com.br)
  // =========================================================================
  const AdapterJusbrasil = {
    id: 'jusbrasil',
    nome: 'Jusbrasil (BGC / Processos)',
    detectar(loc) {
      return /\bjusbrasil(?:solucoes)?\.com\.br$/i.test(loc.hostname);
    },
    _acharBotaoCarregarMais(doc, win, incluirDesabilitado) {
      if (!doc) return null;
      const w = win || doc.defaultView || window;
      const botoes = Array.from(doc.querySelectorAll('button, a[role="button"], [role="button"], a'));
      return botoes.find((b) => {
        if (!b || b.__izanagiJbMaisIgnorar) return false;
        if (b.closest('#izanagi-panel, header, nav, footer')) return false;
        try {
          const st = w && typeof w.getComputedStyle === 'function' ? w.getComputedStyle(b) : null;
          if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return false;
        } catch (e) {}
        try {
          const rect = b.getBoundingClientRect();
          if (rect.width <= 0 && rect.height <= 0) return false;
        } catch (e) {
          if (b.offsetParent === null) return false;
        }
        if (b.tagName === 'A') {
          const hr = (b.getAttribute('href') || '').trim();
          if (hr && !hr.startsWith('#') && !/^\s*javascript:/i.test(hr)) {
            try {
              const u = new URL(hr, w.location.href);
              if (u.origin !== w.location.origin || u.pathname !== w.location.pathname) return false;
            } catch (e) {
              return false;
            }
          }
        }
        const desab = !!(b.disabled || b.getAttribute('aria-disabled') === 'true' || b.getAttribute('aria-busy') === 'true');
        if (!incluirDesabilitado && desab) return false;
        const t = compactar(textoDe(b) || b.getAttribute('aria-label') || '');
        if (!t || t.length > 60) return false;
        return /^(?:carregar\s+mais|ver\s+mais|mostrar\s+mais|exibir\s+mais|ver\s+tod[oa]s(?:\s+[oa]s)?\s+(?:movimenta|documentos?|anexos?))/i.test(t);
      }) || null;
    },
    _ehUrlDetalheJb(win) {
      const pth = (win.location && win.location.pathname) || '';
      const href = (win.location && win.location.href) || '';
      if (/\/(?:processos?|lawsuits?)\/(?:nome|busca|pesquisa|oab|cnpj|cpf|pessoas?|[a-z]{2}\/?$)/i.test(pth)) return false;
      return /\/(?:processos?|lawsuits?)\/[^/?#]+/i.test(pth) || /\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/.test(href);
    },
    prepararPagina(doc) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        // Só expande movimentações na página de DETALHE de um processo (nunca em páginas de pesquisa/lista!)
        if (!AdapterJusbrasil._ehUrlDetalheJb(win)) return;
        const gen = doc.__izanagiGen || 0;
        const chaveAba = /\/documentos\b/i.test((win.location && win.location.pathname) || '') ? 'docs' : 'movs';
        if (!doc.__izanagiJbCliquesPorAba) doc.__izanagiJbCliquesPorAba = { movs: 0, docs: 0 };
        if (doc.__izanagiJbLoopMais || !docVivo(doc, gen) || (doc.__izanagiJbCliquesPorAba[chaveAba] || 0) >= 45) return;

        // Dispara imediatamente se já há botão visível (inclusive ao trocar de aba no SPA)
        const btnAgora = AdapterJusbrasil._acharBotaoCarregarMais(doc, win, false);
        if (!btnAgora && doc.__izanagiJbInitMais === chaveAba) return;

        doc.__izanagiJbLoopMais = true;
        ocuparDoc(doc, 1);
        let cliquesNesteCiclo = 0;
        let tentativasVazias = 0;
        let esperasCarregando = 0;
        let ultimoBtn = null;
        let ultimoDomSig = '';
        let estagnado = 0;

        const encerrarLoopMais = (marcarInit) => {
          if ((doc.__izanagiGen || 0) === gen) {
            doc.__izanagiJbLoopMais = false;
            ocuparDoc(doc, -1);
            if (marcarInit) doc.__izanagiJbInitMais = chaveAba;
          }
          if (cliquesNesteCiclo > 0 && docVivo(doc, gen) && !doc.__izanagiJbLendoPdfs && typeof doc.__izanagiOnPaginacaoFim === 'function') {
            setTimeout(() => {
              if (docVivo(doc, gen) && !doc.__izanagiJbLendoPdfs) {
                try { doc.__izanagiOnPaginacaoFim(); } catch (e) {}
              }
            }, 250);
          }
        };

        const expandirProximoLote = () => {
          try {
            if (!docVivo(doc, gen) || (doc.__izanagiJbCliquesPorAba[chaveAba] || 0) >= 45) {
              encerrarLoopMais(true);
              return;
            }
            const btn = AdapterJusbrasil._acharBotaoCarregarMais(doc, win, false);
            if (btn) {
              const domSig = doc.querySelectorAll('[role="button"], button, a, article, li').length + ':' + (doc.body ? (doc.body.textContent || '').length : 0);
              if (btn === ultimoBtn && domSig === ultimoDomSig) {
                estagnado++;
                if (estagnado >= 3) {
                  btn.__izanagiJbMaisIgnorar = true;
                  ultimoBtn = null;
                  estagnado = 0;
                  setTimeout(expandirProximoLote, 100);
                  return;
                }
              } else {
                ultimoBtn = btn;
                ultimoDomSig = domSig;
                estagnado = 0;
              }
              doc.__izanagiJbCliquesPorAba[chaveAba] = (doc.__izanagiJbCliquesPorAba[chaveAba] || 0) + 1;
              doc.__izanagiJbCliquesMais = (doc.__izanagiJbCliquesMais || 0) + 1;
              cliquesNesteCiclo++;
              tentativasVazias = 0;
              esperasCarregando = 0;
              if (!doc.__izanagiJbLendoPdfs) {
                try { btn.scrollIntoView({ block: 'nearest' }); } catch (e) {}
              }
              clicarSeguro(btn, win);
              setTimeout(expandirProximoLote, 380);
              return;
            }
            if (AdapterJusbrasil._acharBotaoCarregarMais(doc, win, true) && esperasCarregando < 12) {
              esperasCarregando++;
              setTimeout(expandirProximoLote, 250);
              return;
            }
            const limiteVazias = cliquesNesteCiclo > 0 ? 4 : 2;
            if (tentativasVazias < limiteVazias) {
              tentativasVazias++;
              setTimeout(expandirProximoLote, 250);
              return;
            }
            encerrarLoopMais(true);
          } catch (e) {
            encerrarLoopMais(false);
          }
        };

        setTimeout(expandirProximoLote, btnAgora ? 100 : 250);
      } catch (e) {}
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        // Nunca clicar em cards fora da página de detalhe de um processo
        if (!AdapterJusbrasil._ehUrlDetalheJb(win)) return;
        if (doc.__izanagiJbLendoPdfs) return;
        if (!doc.__izanagiJbClicados) doc.__izanagiJbClicados = new Set();
        if (forcar) {
          doc.__izanagiJbClicados.clear();
          doc.querySelectorAll('[role="button"], button, a').forEach((el) => {
            if (el.__izanagiJbMaisIgnorar) el.__izanagiJbMaisIgnorar = false;
            if (el.__izanagiJbLido && !el.querySelector('.izanagi-doc-tag') && !(el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('izanagi-doc-tag'))) {
              el.__izanagiJbLido = false;
            }
          });
        }
        const gen = doc.__izanagiGen || 0;
        const chaveCardJb = (t, occ) => t.toLowerCase().slice(0, 140) + '#' + (occ || 0);
        const temAncestralLido = (el) => {
          let p = el && el.parentElement;
          let lim = 0;
          while (p && p !== doc.body && lim++ < 8) {
            if (p.__izanagiJbLido) return true;
            p = p.parentElement;
          }
          return false;
        };

        const acharCardsDocs = () => {
          const naAbaDocs = /\/documentos\b/i.test((win.location && win.location.pathname) || '')
            || !!doc.querySelector('iframe[src*="storage.googleapis.com"], iframe[src*="amazonaws.com"], a[href*="storage.googleapis.com"], a[href*="amazonaws.com"]');
          const todos = Array.from(doc.querySelectorAll('[role="button"], button, a')).filter((el) => {
            if (el.offsetParent === null || el.__izanagiJbLido || temAncestralLido(el)) return false;
            if (el.closest('#izanagi-panel, header, nav, footer')) return false;
            if (el.tagName === 'A') {
              const hr = (el.getAttribute('href') || '').trim();
              if (hr && !/^(?:#|javascript:)/i.test(hr)) {
                try {
                  const u = new URL(hr, win.location.href);
                  if (u.origin !== win.location.origin && !HOST_PERMITIDO_ADAPTER.test(u.hostname)) return false;
                  if (u.origin === win.location.origin && u.pathname !== win.location.pathname && !/\.(?:pdf|html?|rtf)(?:[?#]|$)|\/(?:attachments|documentos|anexos)\//i.test(u.pathname)) return false;
                } catch (e) {}
              }
            }
            const t = compactar(textoDe(el));
            if (t.length < 6 || t.length > 260) return false;
            // Nunca clica no botão "Download" / "Visualizar original" solto fora do card pai (evita duplo clique!)
            if (/^(?:download|baixar|visualizar\s+original|abrir\s+original)$/i.test(t)) return false;
            if (/^(?:atualizar\s+processo|processo\s+atualizado|ver\s+resumo|vis[aã]o\s+geral|movimenta[cç][õo]es|documentos(?:\s*\(?\d+\)?)?|fazer\s+nova\s+pesquisa|in[ií]cio|imprimir|fechar|carregar\s+mais|ver\s+mais|acessar\s+processo|minha\s+conta|fechar\s+pesquisa|mover\s+barra|abrir\s+ajuda)$/i.test(t)) return false;
            if (/^mover\s+barra\s+de\s+rolagem|^atualizado\s+em\s+\d{2}\/\d{2}\/\d{4}/i.test(t)) return false;
            const temDownload = /\b(?:download|visualizar\s+original)\b/i.test(t);
            const temPaginaDoc = /-\s*p[aá]ginas?\s+[\d.]+/i.test(t) && /\b\d{2}\/\d{2}\/\d{4}\b/.test(t);
            const temDataEChevron = naAbaDocs && /\b\d{2}\/\d{2}\/\d{4}\b/.test(t) && !!el.querySelector('svg') && !/\b(?:andamento|movimenta[cç][aã]o|publica[cç][aã]o\s+em)\b/i.test(t);
            return temDownload || temPaginaDoc || temDataEChevron;
          });
          // Filtra apenas cards externos (sem outro candidato ancestral)
          const externos = todos.filter((el) => !todos.some((outro) => outro !== el && outro.contains(el)));
          // Permite múltiplos cards com mesmo título + data (ex.: dois "Termo de Comparecimento 09/04/2026") usando índice de ocorrência
          const contOcc = new Map();
          const saida = [];
          for (const el of externos) {
            const tBase = compactar(textoDe(el)).toLowerCase().slice(0, 140);
            const occ = contOcc.get(tBase) || 0;
            contOcc.set(tBase, occ + 1);
            const ck = chaveCardJb(tBase, occ);
            if (doc.__izanagiJbClicados && doc.__izanagiJbClicados.has(ck)) continue;
            el.__izanagiJbChave = ck;
            saida.push(el);
          }
          return saida;
        };

        const acharContainerScrollLista = (elRef) => {
          let p = elRef && elRef.parentElement;
          while (p && p !== doc.body) {
            const st = win.getComputedStyle(p);
            if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && p.scrollHeight > p.clientHeight + 20) {
              return p;
            }
            p = p.parentElement;
          }
          return null;
        };

        const acharSubBotaoDownload = (card) => {
          const internos = Array.from(card.querySelectorAll('a, button, [role="button"], span, div'));
          return internos.find((el) => {
            if (el === card) return false;
            const txt = compactar(textoDe(el));
            return /^(?:download|baixar|visualizar\s+original)$/i.test(txt);
          }) || null;
        };

        const iniciarFila = () => {
          if (!docVivo(doc, gen) || doc.__izanagiJbLendoPdfs) return;
          const filaInicial = acharCardsDocs();
          const temBtnMaisInicial = !!AdapterJusbrasil._acharBotaoCarregarMais(doc, win, true);
          if (!filaInicial.length && !temBtnMaisInicial) return;

          doc.__izanagiJbLendoPdfs = true;
          ocuparDoc(doc, 1);
          let idx = 0;
          let rolagens = 0;
          let cliquesMaisCards = 0;
          let esperasMais = 0;
          let aguardandoNovoLote = 0;
          let ultimoBtnCard = null;
          let ultimoTotalCards = 0;
          let estagnadoCard = 0;
          let loteTurboRodando = false;
          const pathsPreviewNotificados = new Set();
          let containerLista = filaInicial.length ? acharContainerScrollLista(filaInicial[0]) : null;
          const tgtOrigin = originSeguro(win);
          const rotaInicioJb = win.location.href;
          const basePathJb = (h) => {
            try {
              const p = new URL(h).pathname.toLowerCase();
              const m = /^((?:\/[^/?#]+){0,4}\/(?:processos?|lawsuits?)\/[^/?#]+)/i.exec(p);
              return m ? m[1] : p;
            } catch (e) { return ''; }
          };
          const rotaBaseJb = basePathJb(rotaInicioJb);
          const mesmaRotaJb = () => !rotaBaseJb || basePathJb(win.location.href) === rotaBaseJb;
          try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: true }, tgtOrigin); } catch (e) {}

          const encerrarJbPdfs = () => {
            if ((doc.__izanagiGen || 0) === gen) {
              doc.__izanagiJbLendoPdfs = false;
              ocuparDoc(doc, -1);
              if (typeof doc.__izanagiReaplicarBadges === 'function') {
                setTimeout(() => { if (docVivo(doc, gen)) try { doc.__izanagiReaplicarBadges(); } catch (e) {} }, 180);
              }
              setTimeout(() => {
                if (docVivo(doc, gen) && !doc.__izanagiJbLendoPdfs) doc.__izanagiJbDocAtual = null;
              }, 800);
              setTimeout(() => {
                if ((doc.__izanagiGen || 0) === gen) {
                  try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false }, tgtOrigin); } catch (e) {}
                }
              }, 450);
            }
          };

          const lerUrlPreviewAtual = () => {
            const candidatosPrev = Array.from(doc.querySelectorAll('a[href*="storage.googleapis.com"], a[href*="amazonaws.com"], iframe[src*="storage.googleapis.com"], iframe[src*="amazonaws.com"], embed[src*="storage.googleapis.com"], embed[src*="amazonaws.com"]'));
            const lv = candidatosPrev.find((el) => {
              if (el.closest('#izanagi-panel')) return false;
              const u = el.getAttribute('href') || el.getAttribute('src') || '';
              return /\.(?:pdf|html?|rtf)(?:[?#]|$)|\/(?:attachments|anexos-processos)\//i.test(u);
            });
            if (!lv) return { url: '', path: '' };
            const u = lv.getAttribute('href') || lv.getAttribute('src') || '';
            try { return { url: u, path: new URL(u).pathname }; } catch (e) { return { url: u, path: u.split('?')[0] }; }
          };

          // Se já existe um documento pré-carregado no painel de preview antes mesmo do 1º clique, despacha imediatamente sem queimar 1,43s!
          const prevInicial = lerUrlPreviewAtual();
          if (prevInicial.url && ehUrlHttp(prevInicial.url) && prevInicial.path) {
            pathsPreviewNotificados.add(prevInicial.path);
            try { win.postMessage({ __izanagi: true, tipo: 'POPUP_URL', url: prevInicial.url, reqHref: rotaInicioJb }, tgtOrigin); } catch (e) {}
          }

          const tentarTurboGraphql = (onDone) => {
            if (loteTurboRodando || typeof doc.__izanagiJbResolverLote !== 'function') { onDone(false); return; }
            loteTurboRodando = true;
            Promise.resolve(doc.__izanagiJbResolverLote()).then((qtdResolv) => {
              loteTurboRodando = false;
              onDone(Number(qtdResolv || 0) > 0);
            }).catch(() => {
              loteTurboRodando = false;
              onDone(false);
            });
          };

          const abrirProximoCard = () => {
            try {
              if (!mesmaRotaJb()) { encerrarJbPdfs(); return; }
              // Se o molde SignedUrl GraphQL já foi capturado e há IDs pendentes no catálogo, resolve tudo em lote (10x mais rápido)!
              if (typeof doc.__izanagiJbTemPendentesLote === 'function' && doc.__izanagiJbTemPendentesLote()) {
                tentarTurboGraphql((resolveu) => {
                  if (!docVivo(doc, gen) || !mesmaRotaJb()) { encerrarJbPdfs(); return; }
                  if (resolveu && typeof doc.__izanagiReaplicarBadges === 'function') {
                    try { doc.__izanagiReaplicarBadges(); } catch (e) {}
                  }
                  setTimeout(abrirProximoCard, 80);
                });
                return;
              }
              const fila = docVivo(doc, gen) ? acharCardsDocs() : [];
              if (fila.length && (!containerLista || !containerLista.isConnected)) {
                containerLista = acharContainerScrollLista(fila[0]);
              }
              if (!fila.length) {
                if (docVivo(doc, gen) && containerLista && containerLista.isConnected && rolagens < 30 && containerLista.scrollTop + containerLista.clientHeight < containerLista.scrollHeight - 10) {
                  rolagens++;
                  containerLista.scrollTop += Math.max(250, Math.floor(containerLista.clientHeight * 0.8));
                  setTimeout(abrirProximoCard, 250);
                  return;
                }
                if (docVivo(doc, gen)) {
                  if ((doc.__izanagiJbLoopMais || (!AdapterJusbrasil._acharBotaoCarregarMais(doc, win, false) && AdapterJusbrasil._acharBotaoCarregarMais(doc, win, true))) && esperasMais < 12) {
                    esperasMais++;
                    setTimeout(abrirProximoCard, 250);
                    return;
                  }
                  const btnMais = AdapterJusbrasil._acharBotaoCarregarMais(doc, win, false);
                  if (btnMais && cliquesMaisCards < 40 && (doc.__izanagiJbCliquesMais || 0) < 80) {
                    const totalCards = doc.querySelectorAll('[role="button"], button, a').length;
                    if (btnMais === ultimoBtnCard && totalCards === ultimoTotalCards) {
                      estagnadoCard++;
                      if (estagnadoCard >= 3) {
                        btnMais.__izanagiJbMaisIgnorar = true;
                        ultimoBtnCard = null;
                        estagnadoCard = 0;
                        setTimeout(abrirProximoCard, 100);
                        return;
                      }
                    } else {
                      ultimoBtnCard = btnMais;
                      ultimoTotalCards = totalCards;
                      estagnadoCard = 0;
                    }
                    cliquesMaisCards++;
                    doc.__izanagiJbCliquesMais = (doc.__izanagiJbCliquesMais || 0) + 1;
                    rolagens = 0;
                    aguardandoNovoLote = 5;
                    try { btnMais.scrollIntoView({ block: 'nearest' }); } catch (e) {}
                    clicarSeguro(btnMais, win);
                    setTimeout(abrirProximoCard, 420);
                    return;
                  }
                  if (aguardandoNovoLote > 0) {
                    aguardandoNovoLote--;
                    setTimeout(abrirProximoCard, 260);
                    return;
                  }
                }
                encerrarJbPdfs();
                return;
              }
              if (idx >= 250) {
                encerrarJbPdfs();
                return;
              }

              aguardandoNovoLote = 0;
              esperasMais = 0;
              const alvo = fila[0];
              const tCard = compactar(textoDe(alvo));
              const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(tCard);
              // Se o card já recebeu selo vivo ou já foi resolvido em lote pelo Turbo GraphQL, pula sem clicar!
              if ((alvo.__jrBadge && alvo.__jrBadge.isConnected)
                || (typeof doc.__izanagiJbCardJaResolvido === 'function' && doc.__izanagiJbCardJaResolvido(tCard, mData ? mData[1] : '', alvo))) {
                alvo.__izanagiJbLido = true;
                if (doc.__izanagiJbClicados && alvo.__izanagiJbChave) doc.__izanagiJbClicados.add(alvo.__izanagiJbChave);
                setTimeout(abrirProximoCard, 8);
                return;
              }
              alvo.__izanagiJbLido = true;
              if (doc.__izanagiJbClicados) doc.__izanagiJbClicados.add(alvo.__izanagiJbChave || chaveCardJb(tCard, idx));
              try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_PING' }, tgtOrigin); } catch (e) {}
              idx++;
              const tituloLimpo = tCard
                .replace(/\b(?:download|visualizar\s+original)\b/gi, '')
                .replace(/\b\d{2}\/\d{2}\/\d{4}\b/g, '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 100);

              const prevAntes = lerUrlPreviewAtual();
              const subBtn = acharSubBotaoDownload(alvo);
              if (subBtn) subBtn.__izanagiJbLido = true;
              const ehCardCerto = !!(subBtn || /\b(?:download|visualizar\s+original)\b/i.test(tCard) || /-\s*p[aá]ginas?\s+[\d.]+/i.test(tCard));

              // Se o 1º card já corresponde ao preview pré-carregado, só clica se ainda precisamos capturar o molde SignedUrl
              const precisaSondaMolde = !(typeof doc.__izanagiJbMoldePronto === 'function' && doc.__izanagiJbMoldePronto());
              if (idx === 1 && prevInicial.url && !subBtn && !precisaSondaMolde) {
                setTimeout(abrirProximoCard, 30);
                return;
              }

              doc.__izanagiJbDocAtual = {
                titulo: tituloLimpo || 'Anexo Jusbrasil',
                data: mData ? mData[1] : null,
                elLink: alvo,
                elLinha: alvo,
                origemCard: true,
                urlRecebida: false,
                seq: idx,
                ts: Date.now()
              };

              const clickTarget = subBtn || alvo;

              try {
                const r = alvo.getBoundingClientRect();
                if (r.bottom < 0 || r.top > win.innerHeight) alvo.scrollIntoView({ block: 'nearest' });
              } catch (e) {}
              clicarSeguro(clickTarget, win);

              // Aguarda a SignedUrl ou mudança no preview do documento (sai imediato quando recebe URL ou molde Turbo)
              let tentativasPrev = 0;
              const maxTentPrev = ehCardCerto ? 12 : 4;
              const aguardarPreview = () => {
                try {
                  if (!docVivo(doc, gen) || !mesmaRotaJb()) { encerrarJbPdfs(); return; }
                  if (doc.__izanagiJbDocAtual && doc.__izanagiJbDocAtual.urlRecebida) {
                    setTimeout(abrirProximoCard, 55);
                    return;
                  }
                  tentativasPrev++;
                  const prevAgora = lerUrlPreviewAtual();
                  if (prevAgora.url && ehUrlHttp(prevAgora.url) && prevAgora.path && prevAgora.path !== prevAntes.path) {
                    pathsPreviewNotificados.add(prevAgora.path);
                    try { win.postMessage({ __izanagi: true, tipo: 'POPUP_URL', url: prevAgora.url, reqHref: rotaInicioJb }, tgtOrigin); } catch (e) {}
                    setTimeout(abrirProximoCard, 60);
                    return;
                  }
                  if (tentativasPrev < maxTentPrev) {
                    setTimeout(aguardarPreview, 85);
                  } else {
                    setTimeout(abrirProximoCard, ehCardCerto ? 60 : 40);
                  }
                } catch (e) {
                  encerrarJbPdfs();
                }
              };
              setTimeout(aguardarPreview, 90);
            } catch (e) {
              encerrarJbPdfs();
            }
          };

          setTimeout(abrirProximoCard, 80);
        };

        if (forcar && !acharCardsDocs().length) {
          const abaDocs = Array.from(doc.querySelectorAll('a, button, [role="tab"], [role="button"]')).find((el) => {
            if (el.offsetParent === null || el.closest('#izanagi-panel')) return false;
            return /^documentos(?:\s*\(?\d+\)?)?$/i.test(compactar(textoDe(el)));
          });
          if (abaDocs) {
            clicarSeguro(abaDocs, win);
            let esperaAba = 0;
            const aguardarAbaDocs = () => {
              if (!docVivo(doc, gen)) return;
              if (acharCardsDocs().length > 0 || AdapterJusbrasil._acharBotaoCarregarMais(doc, win, true) || esperaAba >= 6) {
                iniciarFila();
                return;
              }
              esperaAba++;
              setTimeout(aguardarAbaDocs, 400);
            };
            setTimeout(aguardarAbaDocs, 400);
            return;
          }
        }

        iniciarFila();
      } catch (e) {}
    },
    seletoresMov: [
      '[data-testid*="mov" i]',
      '[data-testid*="timeline" i]',
      '[data-testid*="event" i]',
      '[class*="movement" i]',
      '[class*="moviment" i]',
      '[class*="timeline" i] li',
      '[class*="timeline" i] > div',
      '[class*="andamento" i]',
      '[role="listitem"]',
      'article',
      'table tr'
    ],
    // Fallback para a nova timeline agrupada por data no app.jusbrasilsolucoes.com.br/bgc (cabeçalho dd/mm/aaaa + itens abaixo)
    coletarMovsDom(doc) {
      if (!doc || !doc.body) return [];
      const pthAtual = (doc.defaultView && doc.defaultView.location && doc.defaultView.location.pathname) || '';
      if (/\/documentos\b/i.test(pthAtual)) return [];
      const raiz = (typeof doc.querySelector === 'function' && doc.querySelector('main, [role="main"]')) || doc.body;
      const saida = [];
      const vistos = new Set();
      // Evita el.innerText em massa (causava reflow síncrono de 100-400ms em cada mutação React)
      const textoComEspaco = (el) => {
        if (!el) return '';
        if (!el.childNodes || !el.childNodes.length) return compactar(el.textContent || '');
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
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'NOSCRIPT') return;
            for (const f of n.childNodes) andar(f);
          }
        };
        andar(el);
        return compactar(partes.join(' '));
      };
      const todos = Array.from(raiz.querySelectorAll('li, section, div')).filter((el) => el && !(el.closest && el.closest('#izanagi-panel, nav, aside, footer, header')));
      const blocos = [];
      const textosBloco = new Map();
      for (const el of todos) {
        if (el.children && el.children.length > 15) continue;
        const txt = textoComEspaco(el);
        if (txt.length < 18 || txt.length > 2500) continue;
        if (/^\d{2}\/\d{2}\/\d{4}\b/.test(txt)) {
          blocos.push(el);
          textosBloco.set(el, txt);
        }
      }
      // O(N * prof): descarta ancestrais que contêm outro bloco candidato (evita O(N²))
      const temDescendenteBloco = new Set();
      const setBlocos = new Set(blocos);
      for (const el of blocos) {
        let p = el.parentElement;
        while (p && p !== raiz) {
          if (setBlocos.has(p)) temDescendenteBloco.add(p);
          p = p.parentElement;
        }
      }
      // Padrão A: blocos que contêm data + descrição da movimentação (folhas ou grupos de 1 dia)
      for (const el of blocos) {
        if (temDescendenteBloco.has(el)) continue;
        const txt = textosBloco.get(el) || '';
        if (txt.length < 18 || txt.length > 2500 || vistos.has(txt)) continue;
        const mDt = /^(\d{2}\/\d{2}\/\d{4})\b/.exec(txt);
        vistos.add(txt);
        saida.push({ element: el, el, texto: txt, data: mDt ? mDt[1] : '' });
        if (saida.length >= 600) break;
      }
      // Padrão B: lista plana de irmãos onde o cabeçalho é só "dd/mm/aaaa" seguido de nós folha com os andamentos
      if (saida.length < 2) {
        let dataAtual = '';
        let containerData = null;
        for (const el of todos) {
          if (el.children && el.children.length > 3) continue;
          const txt = textoComEspaco(el);
          if (!txt || txt.length > 1500) continue;
          const mSoData = /^(\d{2}\/\d{2}\/\d{4})$/.exec(txt);
          if (mSoData) {
            dataAtual = mSoData[1];
            containerData = (el.parentElement && el.parentElement.parentElement) || el.parentElement || null;
            continue;
          }
          if (dataAtual && containerData && typeof containerData.contains === 'function' && !containerData.contains(el)) {
            dataAtual = '';
            containerData = null;
            continue;
          }
          if (dataAtual && txt.length >= 8) {
            const completo = `${dataAtual} — ${txt}`;
            if (!vistos.has(completo)) {
              vistos.add(completo);
              saida.push({ element: el, el, texto: completo, data: dataAtual });
              if (saida.length >= 600) break;
            }
          }
        }
      }
      return saida;
    },
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="peca"], a[href*="autos"], a[href*="diario"], a[href], button[onclick], a[onclick], [role="button"]',
    seletoresAnexos: [
      'a[href*=".pdf"]',
      'a[href*="s3.amazonaws.com"]',
      'a[href*="storage.googleapis.com"]',
      'a[href*="/pecas/"]',
      'a[href*="/autos/"]',
      'a[href*="/documentos/"]',
      'a[download]',
      'iframe[src*=".pdf"]',
      'embed[src*=".pdf"]'
    ],
    async resolverHtmlIntermediario({ doc, html, urlFinal }) {
      const ehCloud = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)\//i.test(urlFinal || '');
      const urls = [];
      doc.querySelectorAll('iframe[src], embed[src], object[data], a[href*=".pdf"]').forEach((el) => {
        const u = (el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href') || '').trim();
        if (!u || /^(?:about:|javascript:|#)/i.test(u)) return;
        // Em HTML arquivado em bucket GCS/S3, nunca resolve caminhos relativos (ex.: /pje/...visualizarExpediente.seam -> 403 no GCS)
        if (ehCloud && !/^https?:\/\//i.test(u)) return;
        if (ehCloud && !/\.pdf(?:[?#]|$)/i.test(u)) return;
        try { const abs = new URL(u, urlFinal).href; if (ehUrlHttp(abs)) urls.push(abs); } catch (e) {}
      });
      const rePdf = /['"](https?:\/\/[^'"\s]+\.pdf(?:\?[^'"\s]*)?)['"]/gi;
      let m;
      while ((m = rePdf.exec(html))) {
        try { const abs = new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href; if (ehUrlHttp(abs)) urls.push(abs); } catch (e) {}
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 6. ADAPTER JUSPRO (juspro.com.br / juspro.net.br / juspro.app / .io / .com)
  // =========================================================================
  const AdapterJuspro = {
    id: 'juspro',
    nome: 'Juspro',
    detectar(loc) {
      return /\bjuspro\./i.test(loc.hostname);
    },
    prepararPagina(doc) {
      return AdapterJusbrasil.prepararPagina(doc);
    },
    lerAnexosInterativos(doc, forcar) {
      return AdapterJusbrasil.lerAnexosInterativos(doc, forcar);
    },
    coletarMovsDom(doc) {
      return AdapterJusbrasil.coletarMovsDom(doc);
    },
    seletoresMov: [
      'table tbody tr',
      '.movimentacao',
      '.timeline-item',
      '.card-movimentacao',
      '[class*="moviment"]',
      '[class*="carta"]',
      '[class*="documento"]'
    ],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="arquivo"], a[href*="carta"], a[href*="download"], a[onclick], button[onclick], a[href]',
    seletoresAnexos: [
      'a[href*=".pdf"]',
      'a[href*="documento"]',
      'a[href*="arquivo"]',
      'a[href*="carta"]',
      'a[href*="download"]',
      'a[href*="s3.amazonaws.com"]',
      'a[href*="storage.googleapis.com"]',
      'a[download]',
      'button[onclick*="documento"]',
      'button[onclick*="arquivo"]',
      'button[onclick*="pdf"]',
      '[data-url*=".pdf"]',
      '[data-href*=".pdf"]'
    ],
    async resolverHtmlIntermediario({ doc, html, urlFinal }) {
      const ehCloud = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)\//i.test(urlFinal || '');
      const urls = [];
      doc.querySelectorAll('iframe[src], embed[src], object[data], a[href*=".pdf"]').forEach((el) => {
        const u = (el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href') || '').trim();
        if (!u || /^(?:about:|javascript:|#)/i.test(u)) return;
        // Em HTML arquivado em bucket GCS/S3, nunca resolve caminhos relativos (ex.: /pje/...visualizarExpediente.seam -> 403 no GCS)
        if (ehCloud && !/^https?:\/\//i.test(u)) return;
        if (ehCloud && !/\.pdf(?:[?#]|$)/i.test(u)) return;
        try { const abs = new URL(u, urlFinal).href; if (ehUrlHttp(abs)) urls.push(abs); } catch (e) {}
      });
      const rePdf = /['"](https?:\/\/[^'"\s]+\.pdf(?:\?[^'"\s]*)?)['"]/gi;
      let m;
      while ((m = rePdf.exec(html))) {
        try { const abs = new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href; if (ehUrlHttp(abs)) urls.push(abs); } catch (e) {}
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 4.5. ADAPTER TJRJ (Consulta Processual / DCP - www3.tjrj.jus.br)
  // =========================================================================
  const AdapterTJRJ = {
    id: 'tjrj',
    nome: 'TJRJ (Consulta Processual)',
    detectar(loc, doc) {
      return /\.tjrj\.jus\.br$/i.test(loc.hostname) && (
        /consultaprocessual|consultaProcessoWebV2/i.test(loc.pathname)
        || /^www4\.tjrj\.jus\.br$/i.test(loc.hostname)
        || !!(doc && Array.from(doc.querySelectorAll('a[role="button"], a[href="javascript:void(0)"]')).some((a) => /visualizar\s+ato\s+assinado/i.test(textoDe(a))))
      );
    },
    prepararPagina(doc) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        // 1. Expande "Listar todos os movimentos" se existir
        if (!doc.__izanagiTjrjExpandiu) {
          const gen = doc.__izanagiGen || 0;
          const botoes = Array.from(doc.querySelectorAll('a, button, input[type="button"], span, label'));
          const btnTodos = botoes.find((el) => el.offsetParent !== null && /listar\s+todos\s+os\s+movimentos|todos\s+os\s+movimentos|exibir\s+todos/i.test(textoDe(el) || el.value || ''));
          if (btnTodos) {
            doc.__izanagiTjrjExpandiu = true;
            setTimeout(() => {
              if (docVivo(doc, gen) && btnTodos.isConnected) clicarSeguro(btnTodos, win);
            }, 250);
          }
        }

      } catch (e) {}
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        if (doc.__izanagiTjrjLendoAtos) return;
        if (forcar) {
          doc.querySelectorAll('a[role="button"], a[href*="javascript"], button').forEach((el) => {
            if (el.__izanagiAtoLido && !el.querySelector('.izanagi-doc-tag') && !(el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('izanagi-doc-tag'))) {
              el.__izanagiAtoLido = false;
            }
          });
        }
        // Abre sequencialmente cada link Angular "Visualizar Ato Assinado Digitalmente" e "Ver Íntegra ... (Original)"
        const ehAlvoTjrj = (el) => {
          if (!el || el.offsetParent === null || el.__izanagiAtoLido || el.closest('#izanagi-panel')) return false;
          const tx = compactar(textoDe(el));
          if (/visualizar\s+ato\s+assinado/i.test(tx)) return true;
          if (/ver\s+[íi]ntegra\b/i.test(tx) && !/simplificad[oa]/i.test(tx)) return true;
          return false;
        };
        if (!doc.__izanagiTjrjLendoAtos) {
          const linksAtos = Array.from(doc.querySelectorAll('a[role="button"], a[href*="javascript"], button')).filter(ehAlvoTjrj);
          if (linksAtos.length > 0) {
            doc.__izanagiTjrjLendoAtos = true;
            ocuparDoc(doc, 1);
            const gen = doc.__izanagiGen || 0;
            const tgtOrigin = originSeguro(win);
            try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: true }, tgtOrigin); } catch (e) {}
            let idx = 0;

            const estaVisivel = (el) => {
              if (!el || !el.isConnected || el.closest('#izanagi-panel')) return false;
              try {
                const wEl = (el.ownerDocument && el.ownerDocument.defaultView) || win;
                const st = wEl && typeof wEl.getComputedStyle === 'function' ? wEl.getComputedStyle(el) : null;
                if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return false;
                if (typeof el.getBoundingClientRect === 'function') {
                  const r = el.getBoundingClientRect();
                  return r.width > 0 && r.height > 0;
                }
              } catch (e) {}
              return el.offsetParent !== null;
            };

            const docsModal = [doc];
            try {
              if (win && win.top && win.top.document && win.top.document !== doc) docsModal.push(win.top.document);
            } catch (e) {}

            const acharModaisVisiveis = () => {
              const out = [];
              for (const dM of docsModal) {
                try {
                  dM.querySelectorAll('.p-dialog, .modal.show, .modal[style*="block"], .mat-dialog-container, ngb-modal-window, [role="dialog"]').forEach((m) => {
                    if (estaVisivel(m) && !out.includes(m)) out.push(m);
                  });
                } catch (e) {}
              }
              return out;
            };

            const fecharModalEspecifico = (modalEl) => {
              if (!modalEl || !modalEl.isConnected) return;
              const wM = (modalEl.ownerDocument && modalEl.ownerDocument.defaultView) || win;
              const botoesFechar = Array.from(modalEl.querySelectorAll('.p-dialog-header-close, .p-dialog-header-icon, [aria-label*="Fechar" i], [aria-label*="Close" i], .close, .btn-close, button')).filter((b) => {
                if (!estaVisivel(b)) return false;
                if (b.classList.contains('p-dialog-header-close') || b.classList.contains('p-dialog-header-icon') || b.classList.contains('close') || b.classList.contains('btn-close')) return true;
                if (b.querySelector('.pi-times, .fa-times, .fa-xmark, .fa-close')) return true;
                const t = compactar(textoDe(b) || b.getAttribute('aria-label') || b.getAttribute('title') || '');
                return /^(?:fechar|close|×|x)$/i.test(t);
              });
              const btnFechar = botoesFechar[botoesFechar.length - 1];
              if (btnFechar) clicarSeguro(btnFechar, wM);
              else {
                try { modalEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })); } catch (e) {}
              }
            };

            const encerrarTjrjAtos = () => {
              if ((doc.__izanagiGen || 0) === gen) {
                doc.__izanagiTjrjLendoAtos = false;
                ocuparDoc(doc, -1);
                setTimeout(() => {
                  if (docVivo(doc, gen) && !doc.__izanagiTjrjLendoAtos) doc.__izanagiTjrjAtoAtual = null;
                }, 2500);
                setTimeout(() => {
                  if ((doc.__izanagiGen || 0) === gen) {
                    try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false }, tgtOrigin); } catch (e) {}
                  }
                }, 3500);
              }
            };

            const abrirProximoAto = () => {
              try {
                const fila = docVivo(doc, gen) ? Array.from(doc.querySelectorAll('a[role="button"], a[href*="javascript"], button')).filter(ehAlvoTjrj) : [];
                if (!fila.length || idx >= 60) {
                  encerrarTjrjAtos();
                  return;
                }
                try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_PING' }, tgtOrigin); } catch (e) {}
                const alvo = fila[0];
                alvo.__izanagiAtoLido = true;
                idx++;

                const linhaMov = alvo.closest('tr, .movimento, .movimentacao, .panel, .card, li, div') || alvo.parentElement;
                const txtLinha = linhaMov ? compactar(textoDe(linhaMov)).slice(0, 140) : '';
                const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
                const mIntegra = /ver\s+[íi]ntegra\s+(?:do\(a\)\s+)?(.+?)(?:\s*\((?:original|simplificad[oa])\))?$/i.exec(compactar(textoDe(alvo)));
                const ctxAto = {
                  titulo: mIntegra ? mIntegra[1].trim() : 'Ato Assinado Digitalmente',
                  data: mData ? mData[1] : null,
                  elLink: alvo,
                  elLinha: linhaMov,
                  ts: Date.now()
                };
                doc.__izanagiTjrjAtoAtual = ctxAto;

                const modaisListaAntes = acharModaisVisiveis();
                const modaisAntes = new Set(modaisListaAntes);
                const modalTopoAntes = modaisListaAntes[modaisListaAntes.length - 1] || null;
                const txtModalAntes = modalTopoAntes
                  ? compactar(textoDe(modalTopoAntes.querySelector('.p-dialog-content, .modal-body, .mat-dialog-content') || modalTopoAntes))
                  : '';
                clicarSeguro(alvo, win);

                const aguardarFecharEContinuar = (modalAlvo, tFim) => {
                  if (!docVivo(doc, gen)) { abrirProximoAto(); return; }
                  if (!modalAlvo || !estaVisivel(modalAlvo) || Date.now() >= tFim) {
                    setTimeout(abrirProximoAto, 140);
                    return;
                  }
                  setTimeout(() => aguardarFecharEContinuar(modalAlvo, tFim), 90);
                };

                const tInicio = Date.now();
                const maxEspera = mIntegra ? 2000 : 750;
                const aguardarEExtrairModal = () => {
                  try {
                    if (!docVivo(doc, gen)) { abrirProximoAto(); return; }
                    const visAgora = acharModaisVisiveis();
                    const novosModais = visAgora.filter((m) => !modaisAntes.has(m));
                    let modalAlvo = novosModais[novosModais.length - 1] || null;
                    let reutilizouModal = false;
                    if (!modalAlvo && mIntegra && visAgora.length > 0) {
                      const topoAgora = visAgora[visAgora.length - 1];
                      const txtTopoAgora = compactar(textoDe(topoAgora.querySelector('.p-dialog-content, .modal-body, .mat-dialog-content') || topoAgora));
                      if (txtTopoAgora && txtTopoAgora.length >= 25 && txtTopoAgora !== txtModalAntes) {
                        modalAlvo = topoAgora;
                        reutilizouModal = true;
                      }
                    }
                    if (modalAlvo) {
                      const corpoModal = modalAlvo.querySelector('.p-dialog-content, .modal-body, .mat-dialog-content') || modalAlvo;
                      const txtModal = compactar(textoDe(corpoModal));
                      const aindaCarregando = !txtModal || txtModal.length < 25 || /^(?:carregando|aguarde|loading)\b/i.test(txtModal);
                      if (aindaCarregando && (Date.now() - tInicio) < maxEspera) {
                        setTimeout(aguardarEExtrairModal, 150);
                        return;
                      }
                      if (txtModal && txtModal.length >= 25 && typeof doc.__izanagiOnTextoModal === 'function') {
                        try { doc.__izanagiOnTextoModal(txtModal, ctxAto); } catch (e) {}
                      }
                      if (!reutilizouModal || !/todos\s+os\s+movimentos/i.test(txtModal.slice(0, 120))) {
                        fecharModalEspecifico(modalAlvo);
                        setTimeout(() => aguardarFecharEContinuar(modalAlvo, Date.now() + 700), 140);
                        return;
                      }
                      setTimeout(abrirProximoAto, 220);
                      return;
                    }
                    if ((Date.now() - tInicio) < maxEspera) {
                      setTimeout(aguardarEExtrairModal, 150);
                      return;
                    }
                    setTimeout(abrirProximoAto, 220);
                  } catch (e) {
                    encerrarTjrjAtos();
                  }
                };
                setTimeout(aguardarEExtrairModal, 220);
              } catch (e) {
                encerrarTjrjAtos();
              }
            };

            setTimeout(abrirProximoAto, 600);
          }
        }
      } catch (e) {}
    },
    seletoresMov: [
      'table tr',
      '.movimento',
      '.movimentacao',
      '[ng-repeat*="mov"]',
      '[ng-repeat*="andamento"]',
      '.linha-movimento',
      '.panel-body tr',
      '.card-movimentacao',
      'li.list-group-item'
    ],
    seletoresLinkMov: 'a[role="button"], a[href], a[onclick], button[onclick], [title*="Visualizar"]',
    seletoresAnexos: [
      'a[title*="Visualizar Ato"]',
      'a[href*=".pdf"]',
      'a[href*="visualizar"]',
      'a[href*="documento"]',
      'a[href*="ato"]',
      'a[onclick*="visualizar"]',
      'a[onclick*="ato"]',
      'a[onclick*="documento"]',
      'iframe[src*=".pdf"]'
    ],
    extrairUrlDeElemento(el, loc) {
      if (el.tagName === 'IFRAME' && /\/consultaprocessual\/?(?:$|[?#])/i.test(el.getAttribute('src') || '')) return false;
      const attrs = ['data-url', 'data-href', 'onclick', 'href'];
      for (const attr of attrs) {
        const val = (el.getAttribute(attr) || '').trim();
        if (!val || /^(?:about:|javascript:|#)/i.test(val)) continue;
        if (attr !== 'onclick' && /^(?:https?:\/\/|\/)/i.test(val) && /(?:\.pdf|\.do|\.jsp|\.html|ato|documento|visualizar|decisao|sentenca|despacho)/i.test(val)) {
          try { const u = new URL(val.replace(/&amp;/g, '&'), loc.href).href; if (ehUrlHttp(u)) return u; } catch (e) {}
        }
        const mUrl = val.match(/['"]((?:https?:\/\/[^'"]+|\/[^'"]+)(?:\.pdf|\.do|\.jsp|\.html|ato|documento|visualizar|decisao|sentenca|despacho)[^'"]*)['"]/i);
        if (mUrl) {
          try { const u = new URL(mUrl[1].replace(/&amp;/g, '&'), loc.href).href; if (ehUrlHttp(u)) return u; } catch (e) {}
        }
      }
      return null;
    },
    async resolverHtmlIntermediario({ doc, html, urlFinal }) {
      const urls = [];
      doc.querySelectorAll('iframe[src], frame[src], embed[src], object[data], a[href*=".pdf"]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href');
        if (u && !/^(?:about:|javascript:|#)/i.test(u) && !IGNORAR_LINK.test(u)) {
          try { urls.push(new URL(u, urlFinal).href); } catch (e) {}
        }
      });
      const reDoc = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*)(?:\.pdf|visualizarAto|exibirAto|documento|visualizarDocumento|decisao|sentenca)[^'"\s]*)['"]/gi;
      let m;
      while ((m = reDoc.exec(html))) {
        try { urls.push(new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href); } catch (e) {}
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 4.6. ADAPTER TJPA (Consulta Processual Unificada - tjpa.jus.br)
  // =========================================================================
  const AdapterTJPA = {
    id: 'tjpa',
    nome: 'TJPA (Consulta Unificada)',
    detectar(loc, doc) {
      return /\.tjpa\.jus\.br$/i.test(loc.hostname) && !/(?:^|[./-])(?:pje|eproc|projudi|seeu)/i.test(loc.hostname + loc.pathname) && (
        /consultaunificada|consulta-processual-unificada/i.test(loc.hostname + loc.pathname)
        || !!(doc && doc.querySelector('em.fa-file-pdf-o, i.fa-file-pdf-o, [class*="fa-file-pdf"]'))
      );
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        if (doc.__izanagiTjpaLendoPdfs) return;
        if (forcar) {
          doc.querySelectorAll('a, button, [role="button"], em.fa-file-pdf-o, i.fa-file-pdf-o, [class*="fa-file-pdf"]').forEach((el) => {
            if (el.__izanagiPdfLido && !el.querySelector('.izanagi-doc-tag') && !(el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('izanagi-doc-tag'))) {
              el.__izanagiPdfLido = false;
            }
          });
        }
        // No TJPA (Angular), os botões de PDF são `<a style="cursor: pointer;"><em class="fa fa-xl fa-file-pdf-o color-red"></em></a>` sem href!
        // Clica sequencialmente neles para que o interceptador de rede (fetch/XHR/Blob/window.open) baixe e leia o PDF/HTML automaticamente.
        if (!doc.__izanagiTjpaLendoPdfs) {
          const acharBotoesPdf = () => {
            const icones = Array.from(doc.querySelectorAll('em.fa-file-pdf-o, i.fa-file-pdf-o, [class*="fa-file-pdf"]'));
            const alvos = [];
            for (const ic of icones) {
              const btn = ic.closest('a, button, [role="button"]') || ic;
              if (btn && btn.offsetParent !== null && !btn.__izanagiPdfLido && !btn.closest('#izanagi-panel')) {
                if (!alvos.includes(btn)) alvos.push(btn);
              }
            }
            return alvos;
          };

          const filaInicial = acharBotoesPdf();
          if (filaInicial.length > 0) {
            doc.__izanagiTjpaLendoPdfs = true;
            ocuparDoc(doc, 1);
            const gen = doc.__izanagiGen || 0;
            let idx = 0;
            const tgtOrigin = originSeguro(win);
            try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: true }, tgtOrigin); } catch (e) {}

            const encerrarTjpaPdfs = () => {
              if ((doc.__izanagiGen || 0) === gen) {
                doc.__izanagiTjpaLendoPdfs = false;
                ocuparDoc(doc, -1);
                setTimeout(() => {
                  if (docVivo(doc, gen) && !doc.__izanagiTjpaLendoPdfs) doc.__izanagiTjpaDocAtual = null;
                }, 2500);
                setTimeout(() => {
                  if ((doc.__izanagiGen || 0) === gen) {
                    try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false }, tgtOrigin); } catch (e) {}
                  }
                }, 3500);
              }
            };

            const abrirProximoPdf = () => {
              try {
                const fila = docVivo(doc, gen) ? acharBotoesPdf() : [];
                if (!fila.length || idx >= 100) {
                  encerrarTjpaPdfs();
                  return;
                }
                try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_PING' }, tgtOrigin); } catch (e) {}
                const alvo = fila[0];
                alvo.__izanagiPdfLido = true;
                idx++;

                const linhaMov = alvo.closest('tr, .movimentacao, .movimento, .mat-row, .cdk-row, .card, li, div') || alvo.parentElement;
                const txtLinha = linhaMov ? compactar(textoDe(linhaMov)).slice(0, 140) : '';
                const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
                const txtSemCnj = txtLinha.replace(/\b\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b/g, '');
                const mCd = /\b(\d{6,12})\b/.exec(txtSemCnj);
                const tituloLimpo = txtLinha.replace(/\b\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b/g, '').replace(/^[-–:\s]+/, '').slice(0, 90).trim();

                const ctxDoc = {
                  titulo: tituloLimpo || 'Documento TJPA',
                  data: mData ? mData[1] : null,
                  elLink: alvo,
                  elLinha: linhaMov,
                  ts: Date.now(),
                  pdfRecebido: false
                };
                if (mCd) ctxDoc.cdDoc = mCd[1];
                doc.__izanagiTjpaDocAtual = ctxDoc;

                clicarSeguro(alvo, win);

                // Aguarda a resposta do PDF (até 1800ms) antes de avançar, evitando que o próximo clique sobrescreva o título
                const tInicio = Date.now();
                const aguardarPdf = () => {
                  try {
                    if (!docVivo(doc, gen)) { abrirProximoPdf(); return; }
                    const recebeu = !!(doc.__izanagiTjpaDocAtual && doc.__izanagiTjpaDocAtual.pdfRecebido);
                    if (!recebeu && (Date.now() - tInicio) < 1800) {
                      setTimeout(aguardarPdf, 180);
                      return;
                    }
                    // Fecha eventuais modais de visualização que o Angular possa abrir na tela (restrito a diálogos/modais)
                    const btnsFechar = Array.from(doc.querySelectorAll('.modal.show button, .modal[style*="block"] button, .p-dialog button, .p-dialog-header-close, .mat-dialog-container button, .cdk-overlay-pane button, [role="dialog"] button')).filter((b) => {
                      if (b.offsetParent === null || b.closest('#izanagi-panel')) return false;
                      const t = compactar(textoDe(b) || b.getAttribute('aria-label') || '');
                      return /^(?:fechar|close|×|x)$/i.test(t);
                    });
                    const fBtn = btnsFechar[btnsFechar.length - 1];
                    if (fBtn) clicarSeguro(fBtn, win);
                    setTimeout(abrirProximoPdf, 200);
                  } catch (e) {
                    encerrarTjpaPdfs();
                  }
                };
                setTimeout(aguardarPdf, 350);
              } catch (e) {
                encerrarTjpaPdfs();
              }
            };

            setTimeout(abrirProximoPdf, 500);
          }
        }
      } catch (e) {}
    },
    seletoresMov: [
      'table tbody tr',
      'table tr',
      '.movimentacao',
      '.movimento',
      '.timeline-item',
      '.mat-row',
      '.cdk-row',
      '[class*="moviment"]',
      '[class*="andamento"]',
      '.card-movimentacao',
      'li.list-group-item'
    ],
    seletoresLinkMov: 'a[href], button[onclick], a[onclick], button, [role="button"], [data-url], a:has(.fa-file-pdf-o), a:has([class*="file-pdf"])',
    seletoresAnexos: [
      'a[href*=".pdf"]',
      'a[href*="documento"]',
      'a[href*="arquivo"]',
      'a[href*="peca"]',
      'a[href*="certidao"]',
      'a[href*="decisao"]',
      'a[href*="sentenca"]',
      'a[href*="download"]',
      'a[href*="visualizar"]',
      'button[onclick*="documento"]',
      'button[onclick*="pdf"]'
    ],
    async resolverHtmlIntermediario({ doc, html, urlFinal }) {
      const urls = [];
      doc.querySelectorAll('iframe[src], embed[src], object[data], a[href*=".pdf"]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href');
        if (u && !/^(?:about:|javascript:|#)/i.test(u) && !IGNORAR_LINK.test(u)) {
          try { urls.push(new URL(u, urlFinal).href); } catch (e) {}
        }
      });
      const reDoc = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*)(?:\.pdf|documento|arquivo|download|visualizar)[^'"\s]*)['"]/gi;
      let m;
      while ((m = reDoc.exec(html))) {
        if (!IGNORAR_LINK.test(m[1])) {
          try { urls.push(new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href); } catch (e) {}
        }
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 4.7. ADAPTER TJMT (Consulta Processual - consultaprocessual.tjmt.jus.br)
  // =========================================================================
  const AdapterTJMT = {
    id: 'tjmt',
    nome: 'TJMT (Consulta Processual)',
    detectar(loc) {
      return /(?:^|\.)consultaprocessual\.tjmt\.jus\.br$/i.test(loc.hostname)
        || (/\.tjmt\.jus\.br$/i.test(loc.hostname) && /\/consulta/i.test(loc.pathname) && !/(?:^|[./-])(?:pje|projudi|eproc|seeu)/i.test(loc.hostname + loc.pathname));
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        if (doc.__izanagiTjmtLendoDocs) return;
        const estaVisivel = (el) => {
          if (!el || !el.isConnected || el.closest('#izanagi-panel')) return false;
          try {
            const st = win && typeof win.getComputedStyle === 'function' ? win.getComputedStyle(el) : null;
            if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return false;
            if (typeof el.getBoundingClientRect === 'function') {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            }
          } catch (e) {}
          return el.offsetParent !== null;
        };
        if (forcar) {
          doc.querySelectorAll('button, a, [role="button"], i.bi-filetype-pdf, i.bi-file-earmark-pdf, [class*="filetype-pdf"], [class*="file-earmark-pdf"], i.fa-file-pdf-o, em.fa-file-pdf-o').forEach((el) => {
            if (el.__izanagiTjmtDocLido && !el.querySelector('.izanagi-doc-tag') && !(el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('izanagi-doc-tag'))) {
              el.__izanagiTjmtDocLido = false;
            }
          });
        }
        const acharBotoesPdf = () => {
          const icones = Array.from(doc.querySelectorAll('i.bi-filetype-pdf, i.bi-file-earmark-pdf, [class*="filetype-pdf"], [class*="file-earmark-pdf"], i.fa-file-pdf-o, em.fa-file-pdf-o, [class*="fa-file-pdf"]'));
          const alvos = [];
          for (const ic of icones) {
            const btn = ic.closest('button, a, [role="button"]') || ic;
            if (!btn || btn.__izanagiTjmtDocLido || !estaVisivel(btn)) continue;
            if (!alvos.includes(btn)) alvos.push(btn);
          }
          return alvos;
        };
        const filaInicial = acharBotoesPdf();
        if (!filaInicial.length) return;

        doc.__izanagiTjmtLendoDocs = true;
        ocuparDoc(doc, 1);
        const gen = doc.__izanagiGen || 0;
        let idx = 0;
        const tgtOrigin = originSeguro(win);
        try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: true }, tgtOrigin); } catch (e) {}

        const encerrarTjmtDocs = () => {
          if ((doc.__izanagiGen || 0) === gen) {
            doc.__izanagiTjmtLendoDocs = false;
            ocuparDoc(doc, -1);
            setTimeout(() => {
              if (docVivo(doc, gen) && !doc.__izanagiTjmtLendoDocs) doc.__izanagiTjmtDocAtual = null;
            }, 2500);
            setTimeout(() => {
              if ((doc.__izanagiGen || 0) === gen) {
                try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false }, tgtOrigin); } catch (e) {}
              }
            }, 3500);
          }
        };

        const abrirProximoPdf = () => {
          try {
            const fila = docVivo(doc, gen) ? acharBotoesPdf() : [];
            if (!fila.length || idx >= 60) {
              encerrarTjmtDocs();
              return;
            }
            try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_PING' }, tgtOrigin); } catch (e) {}
            const alvo = fila[0];
            alvo.__izanagiTjmtDocLido = true;
            idx++;

            const linhaMov = alvo.closest('tr, li, .timeline-item, .accordion-item, .list-group-item, .card, div') || alvo.parentElement;
            const txtLinha = linhaMov ? compactar(textoDe(linhaMov)).slice(0, 160) : '';
            const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
            const txtBtn = compactar(textoDe(alvo));

            doc.__izanagiTjmtDocAtual = {
              titulo: txtBtn || 'Documento TJMT',
              data: mData ? mData[1] : null,
              elLink: alvo,
              elLinha: linhaMov,
              ts: Date.now(),
              pdfRecebido: false
            };

            clicarSeguro(alvo, win);

            const tInicio = Date.now();
            const aguardarPdf = () => {
              try {
                if (!docVivo(doc, gen)) { abrirProximoPdf(); return; }
                const recebeu = !!(doc.__izanagiTjmtDocAtual && doc.__izanagiTjmtDocAtual.pdfRecebido);
                if (!recebeu && (Date.now() - tInicio) < 2200) {
                  setTimeout(aguardarPdf, 180);
                  return;
                }
                setTimeout(abrirProximoPdf, 260);
              } catch (e) {
                encerrarTjmtDocs();
              }
            };
            setTimeout(aguardarPdf, 380);
          } catch (e) {
            encerrarTjmtDocs();
          }
        };

        setTimeout(abrirProximoPdf, 350);
      } catch (e) {}
    },
    seletoresMov: [
      '[class*="moviment"] tr',
      '[class*="moviment"] li',
      '[class*="andamento"] tr',
      '[class*="andamento"] li',
      '.timeline-item',
      '.accordion-item',
      'table tbody tr',
      '.list-group-item'
    ],
    seletoresLinkMov: 'a[href], button[onclick], button',
    seletoresAnexos: [
      'a[href*=".pdf"]',
      'a[href*="documento"]',
      'a[href*="arquivo"]',
      'a[href*="download"]'
    ]
  };

  // =========================================================================
  // 4.8. ADAPTER TRT-5 (Consulta Processual - www.trt5.jus.br/consulta-processo)
  // =========================================================================
  const AdapterTRT5 = {
    id: 'trt5',
    nome: 'TRT-5 (Consulta Processual)',
    detectar(loc, doc) {
      return /(?:^|\.)trt5\.jus\.br$/i.test(loc.hostname)
        && !/(?:^|[./-])pje/i.test(loc.hostname + loc.pathname)
        && (/\/consulta-processo/i.test(loc.pathname) || !!(doc && doc.querySelector('#movimentos-processo')));
    },
    seletoresMov: [
      '#movimentos-processo tbody tr',
      'table[id*="moviment"] tbody tr'
    ],
    seletoresLinkMov: 'a[href]:not([href*="dejt"]):not([href="#"])',
    seletoresAnexos: [
      '#movimentos-processo a[href]:not([href*="dejt"]):not([href="#"])',
      'table[id*="moviment"] a[href]:not([href*="dejt"]):not([href="#"])',
      'a[href*=".pdf"]'
    ],
    async resolverHtmlIntermediario({ doc, html, urlFinal }) {
      const urls = [];
      doc.querySelectorAll('iframe[src], frame[src], embed[src], object[data], a[href*=".pdf"]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href');
        if (u && !/^(?:about:|javascript:|#)/i.test(u) && !IGNORAR_LINK.test(u) && !/addtoany|vlibras/i.test(u)) {
          try { urls.push(new URL(u, urlFinal).href); } catch (e) {}
        }
      });
      const reDoc = /['"]((?:https?:\/\/[^'"\s]+|\/[^'"\s]*)(?:\.pdf|visualizar|documento|download|arquivo)[^'"\s]*)['"]/gi;
      let m;
      while ((m = reDoc.exec(html))) {
        if (!IGNORAR_LINK.test(m[1]) && !/addtoany|vlibras/i.test(m[1])) {
          try { urls.push(new URL(m[1].replace(/&amp;/g, '&'), urlFinal).href); } catch (e) {}
        }
      }
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 4.8b. ADAPTER TRT-2 (Consulta Legada PHP / SAP-1 - aplicacoes*.trt2.jus.br)
  // =========================================================================
  function coletarMovsBlocosData(doc) {
    if (!doc || !doc.body) return [];
    const raiz = (typeof doc.querySelector === 'function' && doc.querySelector('main, [role="main"], #conteudo, .container')) || doc.body;
    const candidatos = Array.from(raiz.querySelectorAll('tr, li, dd, p, section, article, div')).filter((el) => el && !(el.closest && el.closest('#izanagi-panel, header, nav, aside, footer')));
    const blocos = [];
    const textos = new Map();
    const REG_DT = /\b(\d{2}\/\d{2}\/\d{4})\b/;
    for (const el of candidatos) {
      if (el.children && el.children.length > 10) continue;
      const txt = compactar(textoDe(el));
      if (txt.length < 16 || txt.length > 2200) continue;
      if (!REG_DT.test(txt)) continue;
      blocos.push(el);
      textos.set(el, txt);
    }
    const temFilho = new Set();
    const setBlocos = new Set(blocos);
    for (const el of blocos) {
      let p = el.parentElement;
      while (p && p !== raiz) {
        if (setBlocos.has(p)) temFilho.add(p);
        p = p.parentElement;
      }
    }
    const out = [];
    const vistos = new Set();
    for (const el of blocos) {
      if (temFilho.has(el)) continue;
      const txt = textos.get(el) || '';
      if (!txt || vistos.has(txt)) continue;
      const mDt = REG_DT.exec(txt);
      if (!mDt) continue;
      vistos.add(txt);
      out.push({ element: el, el, texto: txt, data: mDt[1] });
      if (out.length >= 600) break;
    }
    return out;
  }

  const AdapterTRT2 = {
    id: 'trt2',
    nome: 'TRT-2 (Consulta Legada)',
    detectar(loc) {
      if (!/(?:^|\.)(?:trt2|trtsp)\.jus\.br$/i.test(loc.hostname)) return false;
      if (/(?:^|[./-])pje/i.test(loc.hostname + loc.pathname)) return false;
      return /^aplicacoes\d*\.(?:trt2|trtsp)\.jus\.br$/i.test(loc.hostname)
        || /\/(?:consulta|sap|processo|sisdoc|acompanhamento)/i.test(loc.pathname);
    },
    coletarMovsDom: coletarMovsBlocosData,
    seletoresMov: [
      '.list-group-item',
      '.panel-body .row',
      '.card-body .row',
      '[class*="moviment"]',
      '[class*="andamento"]',
      'table tbody tr',
      'table tr'
    ],
    seletoresLinkMov: 'a[href]:not([href*="trtmail"]):not([href="#"]), button[onclick]',
    seletoresAnexos: [
      'a[href*=".pdf"]',
      'a[href*="documento"]',
      'a[href*="inteiro"]',
      'a[href*="despacho"]',
      'a[href*="sentenca"]'
    ]
  };

  // =========================================================================
  // 4.9. ADAPTER TJMA (Jurisconsult - jurisconsult.tjma.jus.br)
  // =========================================================================
  const AdapterTJMA = {
    id: 'tjma',
    nome: 'TJMA (Jurisconsult)',
    detectar(loc) {
      return /(?:^|\.)jurisconsult\.tjma\.jus\.br$/i.test(loc.hostname);
    },
    lerAnexosInterativos(doc, forcar) {
      if (!doc) return;
      try {
        const win = doc.defaultView || window;
        if (doc.__izanagiTjmaLendoDocs) return;
        if (forcar) {
          doc.querySelectorAll('button, ion-button, a').forEach((el) => {
            if (el.__izanagiTjmaDocLido && !el.querySelector('.izanagi-doc-tag') && !(el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('izanagi-doc-tag'))) {
              el.__izanagiTjmaDocLido = false;
            }
          });
        }
        const acharBotoesBaixar = () => Array.from(doc.querySelectorAll('button, ion-button, a')).filter((el) => {
          if (!el || el.offsetParent === null || el.__izanagiTjmaDocLido || el.closest('#izanagi-panel')) return false;
          const tx = compactar(textoDe(el));
          return /^baixar$/i.test(tx);
        });

        const iniciarFila = () => {
          if (doc.__izanagiTjmaLendoDocs) return;
          const filaInicial = acharBotoesBaixar();
          if (!filaInicial.length) return;
          doc.__izanagiTjmaLendoDocs = true;
          ocuparDoc(doc, 1);
          const gen = doc.__izanagiGen || 0;
          let idx = 0;
          const tgtOrigin = originSeguro(win);
          try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: true }, tgtOrigin); } catch (e) {}

          const encerrarTjmaDocs = () => {
            if ((doc.__izanagiGen || 0) === gen) {
              doc.__izanagiTjmaLendoDocs = false;
              ocuparDoc(doc, -1);
              setTimeout(() => {
                if (docVivo(doc, gen) && !doc.__izanagiTjmaLendoDocs) doc.__izanagiTjmaDocAtual = null;
              }, 2500);
              setTimeout(() => {
                if ((doc.__izanagiGen || 0) === gen) {
                  try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_ABERTURA', ativo: false }, tgtOrigin); } catch (e) {}
                }
              }, 3500);
            }
          };

          const abrirProximoDoc = () => {
            try {
              const fila = docVivo(doc, gen) ? acharBotoesBaixar() : [];
              if (!fila.length || idx >= 60) {
                encerrarTjmaDocs();
                return;
              }
              try { win.postMessage({ __izanagi: true, tipo: 'SILENCIAR_PING' }, tgtOrigin); } catch (e) {}
              const alvo = fila[0];
              alvo.__izanagiTjmaDocLido = true;
              idx++;

              const linhaDoc = alvo.closest('ion-item, ion-card, tr, li, .item') || alvo.parentElement;
              const txtLinha = linhaDoc ? compactar(textoDe(linhaDoc)).slice(0, 160) : '';
              const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
              const tituloLimpo = txtLinha
                .replace(/\bbaixar\b/gi, '')
                .replace(/\b\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?\b/g, '')
                .replace(/^[-–:\s]+|[-–:\s]+$/g, '')
                .slice(0, 95)
                .trim();

              doc.__izanagiTjmaDocAtual = {
                titulo: tituloLimpo || 'Documento TJMA',
                data: mData ? mData[1] : null,
                elLink: alvo,
                elLinha: linhaDoc,
                ts: Date.now(),
                pdfRecebido: false
              };

              clicarSeguro(alvo, win);

              const tInicio = Date.now();
              const aguardarDoc = () => {
                try {
                  if (!docVivo(doc, gen)) { abrirProximoDoc(); return; }
                  const recebeu = !!(doc.__izanagiTjmaDocAtual && doc.__izanagiTjmaDocAtual.pdfRecebido);
                  if (!recebeu && (Date.now() - tInicio) < 2200) {
                    setTimeout(aguardarDoc, 180);
                    return;
                  }
                  setTimeout(abrirProximoDoc, 260);
                } catch (e) {
                  encerrarTjmaDocs();
                }
              };
              setTimeout(aguardarDoc, 380);
            } catch (e) {
              encerrarTjmaDocs();
            }
          };

          setTimeout(abrirProximoDoc, 350);
        };

        if (forcar && !acharBotoesBaixar().length) {
          const abaDocs = Array.from(doc.querySelectorAll('ion-segment-button, button, [role="tab"]')).find((el) => {
            if (!el || el.offsetParent === null || el.closest('#izanagi-panel')) return false;
            return /^documentos$/i.test(compactar(textoDe(el)));
          });
          if (abaDocs && !abaDocs.classList.contains('segment-activated')) {
            const gen = doc.__izanagiGen || 0;
            clicarSeguro(abaDocs, win);
            let espera = 0;
            const aguardarAba = () => {
              if (!docVivo(doc, gen)) return;
              if (acharBotoesBaixar().length > 0 || espera >= 6) {
                iniciarFila();
                return;
              }
              espera++;
              setTimeout(aguardarAba, 400);
            };
            setTimeout(aguardarAba, 450);
            return;
          }
        }

        iniciarFila();
      } catch (e) {}
    },
    coletarMovsDom(doc) {
      if (!doc) return [];
      const out = [];
      const vistos = new Set();
      doc.querySelectorAll('ion-item, ion-card, table tbody tr').forEach((el) => {
        if (!el || el.closest('#izanagi-panel, header, nav, footer')) return;
        const txt = compactar(textoDe(el));
        if (txt.length < 15 || txt.length > 2000 || vistos.has(txt)) return;
        const mDt = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txt);
        if (!mDt) return;
        vistos.add(txt);
        out.push({ element: el, el, texto: txt, data: mDt[1] });
      });
      return out;
    },
    seletoresMov: [
      '[class*="moviment"] ion-item',
      '[class*="moviment"] ion-card',
      '[class*="moviment"] tr',
      'table tbody tr'
    ],
    seletoresLinkMov: 'a[href], ion-button, button',
    seletoresAnexos: [
      'a[href*=".pdf"]',
      'a[href*="processo_publico/pdf"]',
      'a[href*="documento"]',
      'a[href*="download"]'
    ]
  };

  // =========================================================================
  // 4.10. ADAPTER TJDFT (Consulta Legada CGI - cache-internet.tjdft.jus.br/cgi-bin/tjcgi1)
  // =========================================================================
  const AdapterTJDFT = {
    id: 'tjdft',
    nome: 'TJDFT (Consulta Legada)',
    detectar(loc) {
      return /(?:^|\.)tjdft\.jus\.br$/i.test(loc.hostname)
        && (/\/cgi-bin\/tjcgi1/i.test(loc.pathname) || /\/consultas\/processuais\//i.test(loc.pathname));
    },
    seletoresMov: [
      'table tbody tr',
      'table tr'
    ],
    seletoresLinkMov: 'a[href*="tjcgi1"][href*="SEQAND="], a[href*="tjcgi1"][href*="SEQ="], a[href*=".pdf"]',
    seletoresAnexos: [
      'a[href*="tjcgi1"][href*="SEQAND="]',
      'a[href*="tjcgi1"][href*="SEQ="]',
      'a[href*="tjcgi1"][href*="LinkTipoParte="]',
      'a[href*=".pdf"]'
    ],
    extrairUrlDeElemento(el, loc) {
      const hr = (el.getAttribute('href') || '').trim();
      if (!hr || /^(?:about:|javascript:|#)/i.test(hr)) return null;
      // Nunca trata links de pesquisa por parte (CHAVE=) ou listas da vara (isPrioridadeCPC=) como anexo
      if (/[?&](?:CHAVE|isPrioridadeCPC)=/i.test(hr)) return false;
      if (/tjcgi1/i.test(hr) && /[?&](?:SEQAND|SEQ|LinkTipoParte)=/i.test(hr)) {
        try { return new URL(hr.replace(/&amp;/g, '&'), loc.href).href; } catch (e) {}
      }
      return null;
    },
    async resolverHtmlIntermediario({ doc, urlFinal }) {
      const urls = [];
      doc.querySelectorAll('iframe[src], frame[src], embed[src], object[data], a[href*=".pdf"]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href');
        if (u && !/^(?:about:|javascript:|#)/i.test(u) && !IGNORAR_LINK.test(u)) {
          try { urls.push(new URL(u, urlFinal).href); } catch (e) {}
        }
      });
      return urls.length ? { urls: Array.from(new Set(urls)), ignorarTextoHtml: false } : null;
    }
  };

  // =========================================================================
  // 4.11. ADAPTERS DEDICADOS PARA PORTAIS ESTADUAIS, FEDERAIS E ESCAVADOR
  // =========================================================================
  const AdapterTJMG = {
    id: 'tjmg',
    nome: 'TJMG (Consulta Legada)',
    detectar(loc) {
      return /(?:^|\.)tjmg\.jus\.br$/i.test(loc.hostname) && /\/juridico\/sf\//i.test(loc.pathname);
    },
    seletoresMov: ['table.tabela_formulario tr', 'table.corpo tr', 'table tbody tr', 'table tr'],
    seletoresLinkMov: 'a[href*="proc_peca"], a[href*="proc_despacho"], a[href*="proc_sentenca"], a[href*="proc_decisao"], a[href*="proc_inteiro_teor"], a[href*=".pdf"], a[href]',
    seletoresAnexos: ['a[href*="proc_peca"]', 'a[href*="proc_despacho"]', 'a[href*="proc_sentenca"]', 'a[href*="proc_decisao"]', 'a[href*="proc_inteiro_teor"]', 'a[href*=".pdf"]']
  };

  const AdapterTJRS = {
    id: 'tjrs',
    nome: 'TJRS (Consulta Processual)',
    detectar(loc) {
      return /(?:^|\.)tjrs\.jus\.br$/i.test(loc.hostname) && /\/(?:consulta-?processual|novo\/busca)/i.test(loc.pathname);
    },
    seletoresMov: ['.movimentacao', '.card-movimentacao', '[class*="moviment" i]', '.mat-row', '.cdk-row', 'table tbody tr', 'li.list-group-item'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="obterDocumento"], a[href*="visualizarDocumento"], a[href*="peca"], a[href*="inteiro"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="consulta-processual"][href*="documento"]', 'a[href*="obterDocumento"]', 'a[href*="visualizarDocumento"]', 'a[href*="peca"]', 'a[href*="inteiro"]', '[data-url*="documento"]']
  };

  const AdapterTJPE = {
    id: 'tjpe',
    nome: 'TJPE (Consulta Unificada)',
    detectar(loc) {
      return /(?:^|\.)tjpe\.jus\.br$/i.test(loc.hostname) && /\/consultaprocessualunificada/i.test(loc.pathname);
    },
    prepararPagina(doc) {
      const rotaTjpe = ((doc && doc.location && doc.location.pathname) || '') + ((doc && doc.location && doc.location.hash) || '');
      if (!doc || !/\/processo\//i.test(rotaTjpe)) return;
      try {
        const win = doc.defaultView || window;
        // 1. Expande "Exibir todas as partes" e "Exibir todas as movimentações" no AngularJS do TJPE (nunca re-clica se já diz "Exibir apenas 5")
        doc.querySelectorAll('a[ng-click*="exibirTodasPartes"], a[ng-click*="exibirTodasMovimentacoes"]').forEach((a) => {
          if (!a || a.__izanagiTjpeExp || a.offsetParent === null) return;
          if (/exibir\s+todas/i.test(compactar(textoDe(a)))) {
            a.__izanagiTjpeExp = true;
            clicarSeguro(a, win);
          }
        });
        // 2. Expande textos colapsados "(Clique para expandir) ..." nas movimentações (até 40 por passagem)
        let expCount = 0;
        doc.querySelectorAll('a[ng-click*="toggleReadMore"]').forEach((a) => {
          if (expCount >= 40 || !a || a.__izanagiTjpeExp || a.offsetParent === null) return;
          if (/expandir/i.test(compactar(textoDe(a)))) {
            a.__izanagiTjpeExp = true;
            expCount++;
            clicarSeguro(a, win);
          }
        });
      } catch (e) {}
    },
    seletoresMov: ['.p-datatable tbody tr', '.ui-datatable tbody tr', '.mat-row', '[class*="moviment" i]', 'table tbody tr'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="arquivo"], a[href*="download"], a[onclick*="documento" i], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="arquivo"]', 'a[href*="download"]', 'a[onclick*="documento" i]']
  };

  const AdapterTJES = {
    id: 'tjes',
    nome: 'TJES (Consulta Unificada)',
    detectar(loc) {
      return /(?:^|\.)tjes\.jus\.br$/i.test(loc.hostname) && /\/(?:consultaunificada|sistemaspublicos\/consulta_12_instancias)/i.test(loc.pathname);
    },
    seletoresMov: ['.ui-datatable tbody tr', 'table.rich-table tr', 'table tbody tr', 'table tr'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="certidao"], a[href*="sentenca"], a[href*="decisao"], a[onclick*="window.open"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="certidao"]', 'a[href*="sentenca"]', 'a[href*="decisao"]', 'a[onclick*="window.open"]']
  };

  const AdapterTJSE = {
    id: 'tjse',
    nome: 'TJSE (Consulta Processual)',
    detectar(loc) {
      return /(?:^|\.)tjse\.jus\.br$/i.test(loc.hostname)
        && (/\/(?:consultas?|consultaprocessual|tjnet)\b/i.test(loc.pathname) || /consultaprocessual/i.test(loc.hostname));
    },
    seletoresMov: ['.ui-datatable tbody tr', 'table tbody tr', 'table tr', '[class*="moviment" i]', '.timeline-item', 'li.list-group-item'],
    seletoresLinkMov: 'a[href*="wiOpen" i], a[href*="exibeIntegra" i], a[href*=".pdf"], a[href*="documento"], a[href*="download"], a[onclick*="wiOpen" i], a[onclick*="documento" i], a[href]',
    seletoresAnexos: [
      'a[href*="wiOpen" i]',
      'a[href*="exibeIntegra" i]',
      'a[href*="exibeSentenca" i]',
      'a[href*="exibeDecisao" i]',
      'a[href*="exibeDespacho" i]',
      'a[onclick*="wiOpen" i]',
      'a[onclick*="exibeIntegra" i]',
      'a[href*=".pdf"]',
      'a[href*="documento"]',
      'a[href*="download"]',
      'a[onclick*="documento" i]'
    ],
    extrairUrlDeOnclick(onclick, loc) {
      if (!onclick) return null;
      const mWi = /wiOpen\s*\(\s*['"]([^'"]+)['"]/i.exec(onclick)
        || /['"]((?:https?:\/\/[^'"]*tjse\.jus\.br\/|\/)[^'"]*(?:exibeIntegra|exibeSentenca|exibeDecisao|exibeDespacho|exibeTermo|documento|peca|\.pdf)[^'"]*)['"]/i.exec(onclick);
      if (mWi && mWi[1]) {
        try { return new URL(mWi[1].replace(/&amp;/g, '&'), loc.href).href; } catch (e) {}
      }
      return null;
    }
  };

  const AdapterTJAP = {
    id: 'tjap',
    nome: 'TJAP (Tucujuris)',
    detectar(loc) {
      return /^tucujuris\.tjap\.jus\.br$/i.test(loc.hostname);
    },
    seletoresMov: ['[class*="moviment" i]', '.timeline-item', '.panel-body tr', 'table tbody tr', 'li.list-group-item'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="peca"], a[href*="download"], a[href*="arquivo"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="peca"]', 'a[href*="download"]', 'a[href*="arquivo"]']
  };

  const AdapterTJPB = {
    id: 'tjpb',
    nome: 'TJPB (Consulta Legada)',
    detectar(loc) {
      return /^app\.tjpb\.jus\.br$/i.test(loc.hostname) && /\/consultaprocessual/i.test(loc.pathname);
    },
    seletoresMov: ['.ui-datatable tbody tr', '.rich-table tr', 'table tbody tr'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="peca"], a[href*="download"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="peca"]', 'a[href*="download"]']
  };

  const AdapterTJRO = {
    id: 'tjro',
    nome: 'TJRO (APPG)',
    detectar(loc) {
      return /(?:^|\.)tjro\.jus\.br$/i.test(loc.hostname) && /\/appg\//i.test(loc.pathname);
    },
    seletoresMov: ['.ui-datatable tbody tr', '.rich-table tr', 'table tbody tr'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="download"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="download"]']
  };

  const AdapterTJBA = {
    id: 'tjba',
    nome: 'TJBA (Portal)',
    detectar(loc) {
      return /^www\.tjba\.jus\.br$/i.test(loc.hostname) && /\/portal\/busca-resultado/i.test(loc.pathname);
    },
    seletoresMov: ['table tbody tr', '.resultado-item', 'article', 'li.list-group-item'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="download"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="download"]']
  };

  const AdapterTRF = {
    id: 'trf',
    nome: 'TRF (Consulta Processual)',
    detectar(loc) {
      return /^processual\.trf1\.jus\.br$/i.test(loc.hostname)
        || /^balcaojus\.trf2\.jus\.br$/i.test(loc.hostname)
        || (/^portal\.trf5\.jus\.br$/i.test(loc.hostname) && /^\/cp(?:\/|$)/i.test(loc.pathname))
        || (/^sistemas\.trf6\.jus\.br$/i.test(loc.hostname) && /\/consultaProcessual/i.test(loc.pathname));
    },
    seletoresMov: ['.p-datatable tbody tr', '.mat-row', '.cdk-row', '[class*="moviment" i]', 'table.tabela tr', 'table tbody tr', 'li.list-group-item'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="peca"], a[href*="inteiro"], a[href*="download"], a[href*="arquivo"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="documento"]', 'a[href*="peca"]', 'a[href*="inteiro"]', 'a[href*="download"]', 'a[href*="arquivo"]']
  };

  const AdapterEscavador = {
    id: 'escavador',
    nome: 'Escavador',
    detectar(loc) {
      return /(?:^|\.)escavador\.com$/i.test(loc.hostname);
    },
    seletoresMov: ['[class*="movimentacao" i]', '[class*="movement" i]', '[class*="andamento" i]', '.timeline-item', 'article[class*="mov" i]', 'article[class*="event" i]', 'li[class*="mov" i]', 'li[class*="timeline" i]', 'table tbody tr'],
    seletoresLinkMov: 'a[href*=".pdf"], a[href*="documento"], a[href*="peca"], a[href*="storage.googleapis.com"], a[href*="amazonaws.com"], a[href]',
    seletoresAnexos: ['a[href*=".pdf"]', 'a[href*="storage.googleapis.com"]', 'a[href*="amazonaws.com"]', 'a[href*="documento"]', 'a[href*="peca"]']
  };

  // =========================================================================
  // 7. ADAPTER GENÉRICO (Fallback universal para qualquer *.jus.br)
  // =========================================================================
  const AdapterGenerico = {
    id: 'generico',
    nome: 'Tribunal (.jus.br)',
    detectar() { return true; },
    coletarMovsDom: coletarMovsBlocosData,
    seletoresMov: [
      '#tabelaUltimasMovimentacoes tr', '#tabelaTodasMovimentacoes tr', 'tr.containerMovimentacao',
      '.pje-timeline-item', '.timeline-item', 'table.tabelaMovimentacao tr', 'tr.gridRow',
      '.movimentacaoProcessual', '.pjec-timeline-item', 'li.list-group-item', '.movimentacaoProcesso', '.linhaDeMovimentacao',
      'tr.processoMovimentacao', '.elementosMovimentacao', '.tr-movimentacao', '.pastadigital-item', '.tree-node',
      '#tblEventos tbody tr', 'table.infraTable tr.infraTrClara', 'table.infraTable tr.infraTrEscura',
      '#TabelaArquivos tr', 'table.tabelaLista tr', 'table.tabela_formulario tr', 'table.corpo tr'
    ],
    seletoresLinkMov: 'a.linkMovVincProc, a.infraLinkDocumento, a[href], button[onclick], a[onclick], [data-url], [data-href], .linkMovimentacao, .anexo-movimentacao',
    seletoresAnexos: [
      '.linkMovVincProc', 'a.infraLinkDocumento', 'a[href*=".pdf"]', 'a[href*="ConsultaDocumento"]', 'a[href*="download"]',
      'a[href*="obterDocumento"]', 'a[href*="abrirDocumento"]', 'a[href*="abrirDocumentoVinculadoMovimentacao"]',
      'a[href*="acessar_documento"]', 'a[href*="ArquivoProcesso"]', 'a[href*="Id_MovimentacaoArquivo"]', 'a[href*="MovimentacaoArquivo"]',
      'a[href*="detalhe"]', 'a[href*="visualizarDocumento"]', 'a[href*="exibirDocumento"]', 'a[href*="verDocumento"]', 'a[href*="idDocumento="]', 'a[href*="idProcessoDoc="]', 'a[onclick*="validarAberturaIntimacaoNaoRecebida"]', 'a[onclick*="Documento"]', 'a[onclick*="openPopUp"]',
      'a[onclick*="documentoSemLogin"]', 'a[onclick*="seam"]', 'button[onclick*="Documento"]', 'button[onclick*="openPopUp"]',
      '[data-url*="pdf"]', '[data-href*="pdf"]', 'a[title*="Visualizar"]',
      'a[href*="proc_peca"]', 'a[href*="proc_despacho"]', 'a[href*="proc_sentenca"]', 'a[href*="proc_decisao"]', 'a[href*="proc_inteiro_teor"]'
    ],
    async resolverHtmlIntermediario() { return null; }
  };

  const ADAPTERS = [
    AdapterJusbrasil, AdapterJuspro, AdapterEscavador,
    AdapterTJRJ, AdapterTJPA, AdapterTJMT, AdapterTRT5, AdapterTRT2, AdapterTJMA, AdapterTJDFT,
    AdapterTJMG, AdapterTJRS, AdapterTJPE, AdapterTJES, AdapterTJSE, AdapterTJAP, AdapterTJPB, AdapterTJRO, AdapterTJBA, AdapterTRF,
    AdapterSEEU, AdapterESAJ, AdapterPJe, AdapterEproc, AdapterProjudi, AdapterGenerico
  ];

  // =========================================================================
  // ORQUESTRADOR DE ADAPTERS
  // =========================================================================
  function detectarAdapter(loc, doc) {
    loc = loc || window.location;
    doc = doc || window.document;
    for (const ad of ADAPTERS) {
      try { if (ad.detectar(loc, doc)) return ad; } catch (e) {}
    }
    return AdapterGenerico;
  }

  function obterSeletorMov(adapter) {
    const uniao = new Set([...(adapter && adapter.seletoresMov ? adapter.seletoresMov : []), ...AdapterGenerico.seletoresMov]);
    return Array.from(uniao).join(',');
  }

  function obterSeletorAnexos(adapter) {
    // Adapters dedicados já declaram seus próprios seletores precisos (evita vazar a[href*="detalhe"] e a[title*="Visualizar"] do AdapterGenerico!)
    if (adapter && adapter.id !== 'generico' && Array.isArray(adapter.seletoresAnexos) && adapter.seletoresAnexos.length) {
      return Array.from(new Set(adapter.seletoresAnexos)).join(',');
    }
    return Array.from(new Set(AdapterGenerico.seletoresAnexos)).join(',');
  }

  function extrairLinkUniversal(el, adapter, loc, ehSensivelFn, registrarMetaDocFn) {
    if (!el) return null;
    loc = loc || window.location;
    const attrHref = (el.getAttribute('href') || '').trim();
    const attrDataUrl = (el.getAttribute('src') || el.getAttribute('data-url') || el.getAttribute('data-href') || el.getAttribute('data-src') || '').trim();
    const rawOnclick = el.getAttribute('onclick') || '';
    // Se o href for "javascript:...", trata como script onclick e permite cair para data-url/data-href!
    const onclick = rawOnclick + (/^javascript:/i.test(attrHref) ? ' ' + attrHref.replace(/^javascript:/i, '') : '');
    const href = (attrHref && attrHref !== '#' && !/^javascript:/i.test(attrHref)) ? attrHref : attrDataUrl;

    const txtLink = compactar(textoDe(el)).slice(0, 100);
    const ariaLink = (el.getAttribute('aria-label') || el.getAttribute('title') || '').trim();
    if (IGNORAR_LINK.test(href) || IGNORAR_LINK.test(txtLink) || /reportCertidaoPDF\.seam|reportReciboPDF\.seam|popUpComprovante/i.test(onclick + ' ' + href)) return null;
    if (/clique\s+para\s+exibir\s+mais\s+informa|clique\s+para\s+copiar/i.test(ariaLink)) return null;

    const sensivel = ehSensivelFn(onclick + ' ' + href);
    let urlFinal = null;

    try {
      if (adapter && typeof adapter.extrairUrlDeElemento === 'function') {
        const resEl = adapter.extrairUrlDeElemento(el, loc);
        if (resEl === false) return null;
        urlFinal = resEl;
      }
      if (!urlFinal && onclick && adapter && typeof adapter.extrairUrlDeOnclick === 'function') {
        const resOc = adapter.extrairUrlDeOnclick(onclick, loc);
        if (resOc === false) return null;
        urlFinal = resOc;
      }
      if (!urlFinal && onclick) {
        const m = onclick.match(/['"](\/(?:cpopg5?|cposg5?|pje|eproc|projudi)\/[^'"]+)['"]/i)
          || onclick.match(/['"](https?:\/\/[^'"]+|\/[^'"]+\.(?:pdf|seam|do|action|php|jsp)[^'"]*)['"]/i)
          || onclick.match(/['"](BuscaProcesso\?[^'"]+)['"]/i);
        if (m) urlFinal = new URL(m[1], loc.href).href;
        else {
          const d = onclick.match(/(?:cdDocumento|idDocumento|idDoc|documentoId|idProcessoDoc|Id_MovimentacaoArquivo)\s*[:=]\s*['"]?(\d+)['"]?/i);
          if (d) {
            if (adapter && adapter.id === 'esaj') {
              const mEsajP = /\/(cpopg5?|cposg5?)\//i.exec(loc.pathname || '');
              const prefixo = mEsajP ? '/' + mEsajP[1] : '/cpopg';
              urlFinal = `${loc.origin}${prefixo}/obterDocumento.do?cdDocumento=${d[1]}`;
            } else if (adapter && adapter.id === 'pje' && !/\/(?:consultaprocessual|detalhe-processo|pje-consulta-api)\b/i.test(loc.pathname || '')) {
              const mPrefixo = /^(\/[^/]+)\//.exec(loc.pathname);
              const ctxPath = (mPrefixo && !/^\/Processo$/i.test(mPrefixo[1])) ? mPrefixo[1] : '';
              urlFinal = `${loc.origin}${ctxPath}/Processo/ConsultaDocumento/listView.seam?idDocumento=${d[1]}`;
            } else if (adapter && adapter.id === 'projudi' && (/tjgo\.jus\.br$/i.test(loc.hostname || '') || /BuscaProcesso/i.test(loc.pathname || ''))) {
              urlFinal = `${loc.origin}${loc.pathname}?PaginaAtual=6&Id_MovimentacaoArquivo=${d[1]}`;
            }
          }
        }
      }
      if (!urlFinal && href && href !== '#') {
        urlFinal = new URL(href, loc.href).href;
      }
    } catch (e) {}

    if (urlFinal && !ehUrlHttp(urlFinal)) return null;
    if (urlFinal && IGNORAR_LINK.test(urlFinal)) return null;
    if (urlFinal && /BuscaProcesso\?/i.test(urlFinal) && /[?&]PassoBusca=/i.test(urlFinal) && !/[?&]Id_MovimentacaoArquivo=/i.test(urlFinal)) return null;
    if (urlFinal && /\.(?:gif|png|jpe?g|svg|webp|css|js|ico|woff2?|ttf)(?:[?#]|$)/i.test(urlFinal)) return null;
    if (urlFinal) {
      try {
        const uObj = new URL(urlFinal);
        // Bloqueia domínios externos de terceiros (ex.: java.com, certisign.com.br, acbr.org.br)
        if (uObj.origin !== loc.origin && !HOST_PERMITIDO_ADAPTER.test(uObj.hostname)) {
          return null;
        }
        // Ignora links que apontam para a própria página do processo (show.do, open.do, busca, etc.) sem ser documento (permite PJe listView.seam?ca=...)
        if (/\/(?:show|open|busca|consulta|lista|index)\.do(?:$|[?#])|\/listView\.seam(?:$|[?#])|\/ConsultaProcesso\/?(?:$|[?#])/i.test(uObj.pathname) && !/[?&](?:cdDocumento|idDocumento|idProcessoDoc|Id_MovimentacaoArquivo|ca=|id=\d)/i.test(uObj.search)) {
          return null;
        }
        // Em portais .jus.br, ignora subdomínios externos institucionais (CNJ, servicosonline, legislação); no Jusbrasil/Juspro permite S3/GCS assinados
        if (uObj.origin !== loc.origin && /\.jus\.br$/i.test(loc.hostname) && /(?:^|\.)(?:cnj\.jus\.br|servicosonline|legislacao|institucional|acessopublico\.s3)/i.test(uObj.hostname + uObj.pathname)) {
          return null;
        }
      } catch (e) {}
    }

    const linha = el.closest('tr, .movimentacaoProcessual, .pje-timeline-item, .pjec-timeline-item, .timeline-item, .media, li');
    const txtLinha = linha ? compactar(textoDe(linha)) : '';
    const mData = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(txtLinha);
    const cdDoc = extrairIdDocGenerico(urlFinal, onclick, txtLink);

    // Se `el` for o link do ícone sem texto (ex.: 1ª coluna do e-SAJ ou Projudi), procura na mesma linha o link que contém o título em texto
    let elAlvo = el;
    let tituloFinal = txtLink;
    if (!tituloFinal && linha) {
      const candidatos = Array.from(linha.querySelectorAll('a[href], a[onclick]'));
      const comTexto = candidatos.find((c) => {
        const t = compactar(textoDe(c));
        if (t.length <= 1) return false;
        if (cdDoc) return (c.getAttribute('href') || '').includes(cdDoc) || (c.getAttribute('onclick') || '').includes(cdDoc);
        return true;
      });
      if (comTexto) {
        elAlvo = comTexto;
        tituloFinal = compactar(textoDe(comTexto)).slice(0, 100);
      }
    }

    if (!urlFinal && cdDoc) {
      registrarMetaDocFn({
        url: null,
        cdDoc,
        sistema: (adapter && adapter.nome) || 'Tribunal',
        titulo: tituloFinal || null,
        data: mData ? mData[1] : null,
        elLink: elAlvo,
        elLinha: linha || elAlvo
      });
      return null;
    }

    if (!urlFinal) return null;

    const meta = registrarMetaDocFn({
      url: urlFinal,
      cdDoc,
      sistema: (adapter && adapter.nome) || 'Tribunal',
      titulo: tituloFinal || null,
      data: mData ? mData[1] : null,
      elLink: elAlvo,
      elLinha: linha || elAlvo
    });

    return { url: urlFinal, sensivel, meta };
  }

  async function resolverHtmlPorAdapter(ctx) {
    // Em arquivos HTML hospedados em cloud storage (GCS/S3 do Jusbrasil/Juspro), não faz fallback para adapters de tribunais
    // (evita resolver links relativos "/pje/..." ou "/cpopg/..." contra storage.googleapis.com e gerar dezenas de HTTP 403)
    const ehCloudStorage = /^https?:\/\/(?:storage\.googleapis\.com|[^/]*s3[^/]*\.amazonaws\.com)\//i.test((ctx && (ctx.urlFinal || ctx.urlOriginal)) || '');
    const ordem = ehCloudStorage
      ? [ctx.adapter].filter(Boolean)
      : [ctx.adapter, AdapterESAJ, AdapterPJe, AdapterEproc, AdapterSEEU, AdapterProjudi].filter(Boolean);
    const vistos = new Set();
    for (const ad of ordem) {
      if (vistos.has(ad.id) || typeof ad.resolverHtmlIntermediario !== 'function') continue;
      vistos.add(ad.id);
      try {
        const res = await ad.resolverHtmlIntermediario(ctx);
        if (res && ((res.urls && res.urls.length) || res.ignorarTextoHtml)) return res;
      } catch (e) {}
    }
    // Fallback seguro universal para portais estaduais/federais/Escavador que embutem PDF direto em iframe/embed/link
    try {
      const urls = [];
      ctx.doc.querySelectorAll('iframe[src*=".pdf"], embed[src*=".pdf"], object[data*=".pdf"], a[href*=".pdf"]').forEach((el) => {
        const u = el.getAttribute('src') || el.getAttribute('data') || el.getAttribute('href');
        if (u && !/^(?:about:|javascript:|#)/i.test(u) && !IGNORAR_LINK.test(u)) {
          try { const abs = new URL(u, ctx.urlFinal).href; if (ehUrlHttp(abs)) urls.push(abs); } catch (e) {}
        }
      });
      if (urls.length) return { urls: Array.from(new Set(urls)), ignorarTextoHtml: false };
    } catch (e) {}
    return null;
  }

  function resetarEstadoDoc(doc) {
    if (!doc) return;
    try {
      doc.__izanagiGen = (doc.__izanagiGen || 0) + 1;
      doc.__izanagiParar = false;
      doc.__izanagiOcupadoCount = 0;
      doc.__izanagiOcupado = false;
      doc.__izanagiPaginando = false;
      doc.__izanagiLoopMovAtivo = false;
      doc.__izanagiExpandiuPartes = false;
      doc.__izanagiExpandiuExtras = false;
      doc.__izanagiEprocExpandiu = false;
      doc.__izanagiPjePaginando = false;
      doc.__izanagiPjePagConcluida = false;
      doc.__izanagiPjeLendoDocs = false;
      doc.__izanagiPjeExpandiu = false;
      doc.__izanagiPjeDocAtual = null;
      doc.__izanagiPjeApiAtiva = false;
      doc.__izanagiJbLoopMais = false;
      doc.__izanagiJbMaisConcluido = false;
      doc.__izanagiJbInitMais = false;
      doc.__izanagiJbCliquesMais = 0;
      doc.__izanagiJbLendoPdfs = false;
      doc.__izanagiJbDocAtual = null;
      doc.__izanagiTjrjExpandiu = false;
      doc.__izanagiTjrjLendoAtos = false;
      doc.__izanagiTjrjAtoAtual = null;
      doc.__izanagiTjpaLendoPdfs = false;
      doc.__izanagiTjpaDocAtual = null;
      doc.__izanagiTjmaLendoDocs = false;
      doc.__izanagiTjmaDocAtual = null;
      doc.__izanagiTjmtLendoDocs = false;
      doc.__izanagiTjmtDocAtual = null;
      doc.__izanagiProjudiLendo = false;
      doc.__izanagiProjudiMovAtual = null;
      if (doc.__izanagiPjeClicados && doc.__izanagiPjeClicados.clear) doc.__izanagiPjeClicados.clear();
      if (doc.__izanagiJbClicados && doc.__izanagiJbClicados.clear) doc.__izanagiJbClicados.clear();
      if (doc.__izanagiProjudiExpandidos && doc.__izanagiProjudiExpandidos.clear) doc.__izanagiProjudiExpandidos.clear();
      if (typeof doc.querySelectorAll === 'function') {
        doc.querySelectorAll('[role="button"], button, ion-button, a, span[onclick], img[onclick], .anexos span, em.fa-file-pdf-o, i.fa-file-pdf-o, [class*="fa-file-pdf"], i.bi-filetype-pdf, i.bi-file-earmark-pdf, [class*="filetype-pdf"]').forEach((el) => {
          if (el.__izanagiJbMaisIgnorar) el.__izanagiJbMaisIgnorar = false;
          if (el.__izanagiJbLido) el.__izanagiJbLido = false;
          if (el.__izanagiPjeDocLido) el.__izanagiPjeDocLido = false;
          if (el.__izanagiAtoLido) el.__izanagiAtoLido = false;
          if (el.__izanagiPdfLido) el.__izanagiPdfLido = false;
          if (el.__izanagiTjmaDocLido) el.__izanagiTjmaDocLido = false;
          if (el.__izanagiTjmtDocLido) el.__izanagiTjmtDocLido = false;
          if (el.__izanagiProjudiExp) el.__izanagiProjudiExp = false;
          if (el.__izanagiTjpeExp) el.__izanagiTjpeExp = false;
        });
      }
    } catch (e) {}
  }

  function prepararPaginas(adapter, docs, forcar) {
    for (const d of docs || []) {
      try {
        if (adapter && typeof adapter.prepararPagina === 'function') adapter.prepararPagina(d, !!forcar);
        else if (typeof AdapterESAJ.prepararPagina === 'function' && AdapterESAJ.detectar(d.defaultView ? d.defaultView.location : window.location, d)) {
          AdapterESAJ.prepararPagina(d, !!forcar);
        }
      } catch (e) {}
    }
  }

  root.JusAdapters = {
    ADAPTERS,
    detectarAdapter,
    prepararPaginas,
    resetarEstadoDoc,
    obterSeletorMov,
    obterSeletorAnexos,
    extrairIdDocGenerico,
    extrairLinkUniversal,
    resolverHtmlPorAdapter
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.JusAdapters;
})(typeof self !== 'undefined' ? self : globalThis);
