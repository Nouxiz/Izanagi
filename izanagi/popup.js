const $ = (id) => document.getElementById(id);
const SEM_PAINEL = 'Abra uma página de tribunal (.jus.br), Jusbrasil, Juspro ou Escavador e recarregue a aba para usar o Izanagi.';
try {
  const ver = chrome.runtime.getManifest && chrome.runtime.getManifest().version;
  if (ver && $('popup-title-txt')) $('popup-title-txt').textContent = `Izanagi v${ver}`;
} catch (e) {}

async function enviar(acao) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || tab.id == null) throw new Error('sem aba');
  // Tenta primeiro frameId 0; em portais com <frameset> ou iframe cross-origin (ex.: TJPR Projudi), consulta o frame ativo
  try {
    const r0 = await chrome.tabs.sendMessage(tab.id, { acao }, { frameId: 0 });
    if (r0 && !r0.semPainel) return r0;
  } catch (e) {}
  return chrome.tabs.sendMessage(tab.id, { acao, broadcast: true });
}

function mostrarResumo(r) {
  const el = $('resumo');
  el.textContent = '';
  if (!r || !r.contagens || !r.stats) {
    const av = document.createElement('div');
    av.className = 'popup-proc';
    av.style.fontWeight = '500';
    av.style.color = 'var(--text-muted)';
    av.textContent = SEM_PAINEL;
    el.append(av);
    return;
  }
  const procDiv = document.createElement('div');
  procDiv.className = 'popup-proc';
  procDiv.textContent = `Processo: ${r.processo || '—'}${r.sistema ? ' · ' + r.sistema : ''}`;
  el.append(procDiv);

  const itens = [
    ['CPF', r.contagens.cpfs, 'var(--accent-gold)'],
    ['Mãe', r.contagens.maes, 'var(--blue)'],
    ['Pai', r.contagens.pais, 'var(--blue)'],
    ['Endereços', r.contagens.enderecos, '#818cf8'],
    ['PDFs', r.stats.pdfs, 'var(--success-green)'],
    ['Movs', r.stats.movs, 'var(--blue)']
  ];
  if (r.stats.escaneados) itens.push(['Escaneados', r.stats.escaneados, '#fb923c']);
  if (r.vinculos) itens.push(['Vínculos', r.vinculos, '#38bdf8']);
  if (r.principal) {
    const pDiv = document.createElement('div');
    pDiv.className = 'popup-proc';
    pDiv.style.borderLeftColor = 'var(--accent-gold)';
    pDiv.textContent = `Principal: ${r.principal}`;
    el.append(pDiv);
  }
  for (const [k, v, cor] of itens) {
    const card = document.createElement('div');
    card.className = 'izanagi-stat-card';
    card.style.setProperty('--stat-cor', cor);
    const b = document.createElement('strong');
    b.style.color = cor;
    b.textContent = String(v ?? 0);
    const sm = document.createElement('small');
    sm.textContent = k;
    card.append(b, sm);
    el.append(card);
  }
}

let timerAtualizar = null;
async function atualizar() {
  try { mostrarResumo(await enviar('GET_STATS')); } catch (e) { mostrarResumo(null); }
}

async function acao(nome, ok) {
  try {
    await enviar(nome);
    $('msg').textContent = ok;
    clearTimeout(timerAtualizar);
    timerAtualizar = setTimeout(atualizar, 800);
  } catch (e) {
    $('msg').textContent = SEM_PAINEL;
  }
}

$('btn-recarregar').addEventListener('click', () => acao('FORCE_REVARREDURA', 'Varredura iniciada (inclui todos os anexos).'));
$('btn-toggle-painel').addEventListener('click', () => acao('TOGGLE_PAINEL', 'Painel alternado.'));
atualizar();
