// Izanagi v4.7.21 — Midnight Channel (4 canais aleatórios no W-A-S-D: TV World RPG, Pesca em Samegawa, Corrida na Névoa e Velvet 21 & Shuffle)
(function (root) {
  'use strict';

  const STORAGE_KEY = 'izanagi_game';
  const STORAGE_FISH = 'izanagi_game_fish';
  const STORAGE_RUNNER = 'izanagi_game_runner';
  const STORAGE_VELVET = 'izanagi_game_velvet';

  const CANAIS = [
    { id: 'rpg', num: 'CH 01', icone: '📺', nome: 'TV World RPG' },
    { id: 'fishing', num: 'CH 02', icone: '🎣', nome: 'Pesca em Samegawa' },
    { id: 'runner', num: 'CH 03', icone: '🏃', nome: 'Corrida na Névoa' },
    { id: 'velvet', num: 'CH 04', icone: '🃏', nome: 'Velvet 21 & Shuffle' }
  ];

  const ELEM_ROTULO = {
    phys: { icone: '⚔️', nome: 'Físico', cor: '#f87171' },
    elec: { icone: '⚡', nome: 'Zio', cor: '#facc15' },
    fire: { icone: '🔥', nome: 'Agi', cor: '#fb923c' },
    ice: { icone: '❄️', nome: 'Bufu', cor: '#38bdf8' },
    wind: { icone: '🌪️', nome: 'Garu', cor: '#4ade80' },
    almighty: { icone: '✨', nome: 'Almighty', cor: '#e879f9' }
  };

  const SKILL_TIERS = {
    cleave: [
      { nome: 'Cleave', sp: 0, base: 18, dica: 'Físico · 0 SP (crit → 1 MORE!)' },
      { nome: 'Kill Rush', sp: 0, base: 26, dica: 'Físico Avançado · 0 SP (+crit)' },
      { nome: 'Brave Blade', sp: 2, base: 38, dica: 'Físico Supremo · 2 SP (alto crit)' }
    ],
    zio: [
      { nome: 'Zio', sp: 4, base: 24, dica: 'Elétrico · 4 SP' },
      { nome: 'Zionga', sp: 6, base: 34, dica: 'Elétrico Médio · 6 SP' },
      { nome: 'Ziodyne', sp: 9, base: 48, dica: 'Elétrico Pesado · 9 SP' }
    ],
    agi: [
      { nome: 'Agi', sp: 4, base: 24, dica: 'Fogo · 4 SP' },
      { nome: 'Agilao', sp: 6, base: 34, dica: 'Fogo Médio · 6 SP' },
      { nome: 'Agidyne', sp: 9, base: 48, dica: 'Fogo Pesado · 9 SP' }
    ],
    bufu: [
      { nome: 'Bufu', sp: 4, base: 24, dica: 'Gelo · 4 SP' },
      { nome: 'Bufula', sp: 6, base: 34, dica: 'Gelo Médio · 6 SP' },
      { nome: 'Bufudyne', sp: 9, base: 48, dica: 'Gelo Pesado · 9 SP' }
    ],
    garu: [
      { nome: 'Garu', sp: 4, base: 24, dica: 'Vento · 4 SP' },
      { nome: 'Garula', sp: 6, base: 34, dica: 'Vento Médio · 6 SP' },
      { nome: 'Garudyne', sp: 9, base: 48, dica: 'Vento Pesado · 9 SP' }
    ],
    dia: [
      { nome: 'Dia', sp: 5, base: 0, pct: 0.42, dica: 'Cura ~42% HP · 5 SP' },
      { nome: 'Diarama', sp: 7, base: 0, pct: 0.68, dica: 'Cura ~68% HP · 7 SP' },
      { nome: 'Diarahan', sp: 10, base: 0, pct: 1.0, dica: 'Cura 100% HP · 10 SP' }
    ]
  };

  const PERSONAS = [
    { id: 'izanagi', nome: 'Izanagi', arcana: 'Fool', icone: '⚡', cor: '#ffe600', resist: 'elec', weak: 'wind', passivaTxt: '+12% Crit Físico', skills: ['cleave', 'zio', 'tarukaja', 'dia', 'guard'] },
    { id: 'jackfrost', nome: 'Jack Frost', arcana: 'Magician', icone: '❄️', cor: '#38bdf8', resist: 'ice', weak: 'fire', passivaTxt: '+25% Cura em Dia', skills: ['cleave', 'bufu', 'rakunda', 'dia', 'guard'] },
    { id: 'pyrojack', nome: 'Pyro Jack', arcana: 'Magician', icone: '🔥', cor: '#fb923c', resist: 'fire', weak: 'ice', passivaTxt: '+15% Dano Mágico', skills: ['cleave', 'agi', 'charge', 'dia', 'guard'] },
    { id: 'jiraiya', nome: 'Jiraiya', arcana: 'Magician', icone: '🌪️', cor: '#4ade80', resist: 'wind', weak: 'elec', passivaTxt: '+16% Esquiva', skills: ['cleave', 'garu', 'sukukaja', 'dia', 'guard'] },
    { id: 'okami', nome: 'Izanagi-no-Okami', arcana: 'World', icone: '🌟', cor: '#e879f9', resist: 'all', weak: null, unlockTxt: 'Nv.8 ou Andar 10', passivaTxt: '+20% Dano & +2 SP/turno', skills: ['cleave', 'myriad', 'zio', 'dia', 'guard'] }
  ];

  const EXTRA_SKILLS = {
    tarukaja: { id: 'tarukaja', nome: 'Tarukaja', elem: 'buff', sp: 5, dica: '+35% ATK por 3 turnos · 5 SP' },
    rakunda: { id: 'rakunda', nome: 'Rakunda', elem: 'debuff', sp: 5, dica: 'Inimigo recebe +30% dano (3t) · 5 SP' },
    charge: { id: 'charge', nome: 'Charge', elem: 'buff', sp: 6, dica: 'Próximo golpe causa 2x dano · 6 SP' },
    sukukaja: { id: 'sukukaja', nome: 'Sukukaja', elem: 'buff', sp: 5, dica: '+25% Esquiva e Crit (3t) · 5 SP' },
    myriad: { id: 'myriad', nome: 'Myriad Truths', elem: 'almighty', sp: 11, base: 52, dica: 'Almighty 3x hits · ignora resist · 11 SP' },
    guard: { id: 'guard', nome: 'Guard', elem: 'guard', sp: 0, base: 0, dica: 'Defende (-50% dano) e +6 SP' }
  };

  const INIMIGOS = [
    { id: 'pdf_scan', nome: 'Shadow do PDF Escaneado', icone: '📄', weak: 'fire', resist: 'phys', elemAtk: 'phys', fala: '"Tente ler minhas imagens sem OCR!"' },
    { id: 'captcha', nome: 'Shadow do Captcha Infinito', icone: '🧩', weak: 'elec', resist: 'ice', elemAtk: 'elec', fala: '"Selecione todos os semáforos..."' },
    { id: 'sigilo', nome: 'Shadow do Processo Sigiloso', icone: '🔒', weak: 'ice', resist: 'fire', elemAtk: 'ice', fala: '"Acesso negado ao público!"' },
    { id: 'homonimo', nome: 'Shadow do Homônimo', icone: '🪞', weak: 'phys', resist: 'elec', elemAtk: 'phys', fala: '"Sou outro réu com o mesmo nome!"' },
    { id: 'rtf', nome: 'Shadow do RTF Corrompido', icone: '📜', weak: 'wind', resist: 'ice', elemAtk: 'wind', fala: '"{\\rtf1 acentua\\\'e7\\\'e3o quebrada}"' },
    { id: 'iframe', nome: 'Shadow do Frame Cross-Origin', icone: '🕸️', weak: 'elec', resist: 'phys', elemAtk: 'elec', fala: '"Blocked a frame with origin..."' },
    { id: 'signed', nome: 'Shadow do Link Expirado', icone: '⏳', weak: 'ice', resist: 'wind', elemAtk: 'ice', fala: '"403 SignedUrl expired!"' },
    { id: 'fac', nome: 'Shadow da FAC de 40 Págs.', icone: '🗂️', weak: 'wind', resist: 'fire', elemAtk: 'fire', fala: '"Tente achar apenso no meio de 90 CNJs!"' }
  ];

  const BOSSES = [
    { id: 'boss_503', nome: 'Tribunal Fora do Ar (503)', icone: '🏛️', elemAtk: 'elec', fala: '"Sistema em manutenção até segunda!"' },
    { id: 'boss_8000', nome: 'Shadow do Processo de 8.000 Fls.', icone: '📚', elemAtk: 'fire', fala: '"Você nunca chegará à sentença!"' },
    { id: 'boss_a3', nome: 'Certificado A3 Expirado', icone: '🔑', elemAtk: 'ice', fala: '"Token não detectado no PJeOffice!"' }
  ];

  const GOLDEN_HAND_DEF = {
    id: 'golden_hand', nome: 'Wealth Hand (Mão Dourada)', icone: '💰',
    weak: 'phys', resist: 'magic', elemAtk: 'phys',
    fala: '"Hehe! Me pegue antes que eu fuja com o XP!"'
  };

  const PEIXES = [
    { id: 'trout', nome: 'Inaba Trout', icone: '🐟', raridade: 'Comum', cor: '#cbd5e1', minCm: 24, maxCm: 48, vel: 0.42, peso: 34 },
    { id: 'seema', nome: 'Amber Seema', icone: '🐠', raridade: 'Comum', cor: '#7dd3fc', minCm: 34, maxCm: 64, vel: 0.56, peso: 28 },
    { id: 'ayu', nome: 'Genji Ayu', icone: '🐡', raridade: 'Raro', cor: '#4ade80', minCm: 52, maxCm: 88, vel: 0.72, peso: 18 },
    { id: 'huge', nome: 'Huge Fish', icone: '🦈', raridade: 'Raro', cor: '#60a5fa', minCm: 78, maxCm: 122, vel: 0.88, peso: 11 },
    { id: 'guardian', nome: 'Samegawa Guardian', icone: '🐉', raridade: 'Lendário', cor: '#ffe600', minCm: 125, maxCm: 185, vel: 1.08, peso: 6 },
    { id: 'pje', nome: 'Guardião do PJe', icone: '⚖️', raridade: 'Mítico', cor: '#e879f9', minCm: 155, maxCm: 225, vel: 1.2, peso: 3 }
  ];

  function el(tag, props, ...filhos) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') node.className = v;
      else if (k === 'style') node.style.cssText = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    for (const f of filhos.flat(Infinity)) if (f != null) node.append(f);
    return node;
  }

  function ehEditavelAlvo(elAlvo) {
    if (!elAlvo) return false;
    if (elAlvo.isContentEditable || elAlvo.tagName === 'INPUT' || elAlvo.tagName === 'TEXTAREA' || elAlvo.tagName === 'SELECT') return true;
    return false;
  }

  function ehEventoEmInput(e) {
    if (e) {
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        if (path && path.length && ehEditavelAlvo(path[0])) return true;
      }
      if (ehEditavelAlvo(e.target)) return true;
    }
    let ativo = typeof document !== 'undefined' ? document.activeElement : null;
    let prof = 0;
    while (ativo && prof++ < 6) {
      if (ehEditavelAlvo(ativo)) return true;
      ativo = ativo.shadowRoot ? ativo.shadowRoot.activeElement : null;
    }
    return false;
  }

  function xpParaProximo(lvl) { return 25 + (lvl - 1) * 18; }
  function calcMaxHp(lvl) { return 88 + (lvl - 1) * 15; }
  function calcMaxSp(lvl) { return 26 + (lvl - 1) * 4; }

  // =========================================================================
  // CANAL 01 — TV WORLD RPG (Wild Card, Velvet Room, Compendium & Golden Hand)
  // =========================================================================
  function montarRpg(stageEl, headerExtra) {
    const meta = { level: 1, xp: 0, bestFloor: 1, wins: 0, compendium: {} };
    const st = {
      floor: 1,
      hp: calcMaxHp(1), maxHp: calcMaxHp(1),
      sp: calcMaxSp(1), maxSp: calcMaxSp(1),
      bonusMaxHp: 0, bonusMaxSp: 0,
      atkBonus: 0, critBonus: 0, evadeBonus: 0,
      skillTiers: { cleave: 0, zio: 0, agi: 0, bufu: 0, garu: 0, dia: 0 },
      personaId: 'izanagi', trocouPersonaTurno: false,
      buffAtkTurnos: 0, buffAgiTurnos: 0,
      charged: false, guarding: false, oneMore: false,
      enemy: null, phase: 'player', verCompendium: false,
      banner: '', shuffleCards: [], velvetOpts: [],
      logs: ['📺 Você entrou no TV World! Use o Wild Card para explorar fraquezas.']
    };

    let enemyTimer = null;
    let bannerTimer = null;
    let vivo = true;

    const personaAtual = () => PERSONAS.find((p) => p.id === st.personaId) || PERSONAS[0];
    const okamiDesbloqueado = () => meta.level >= 8 || meta.bestFloor >= 10;

    const salvarMeta = () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ [STORAGE_KEY]: { level: meta.level, xp: meta.xp, bestFloor: meta.bestFloor, wins: meta.wins, compendium: meta.compendium } });
        }
      } catch (e) {}
    };

    const getCompEntry = (id) => {
      if (!id) return null;
      if (!meta.compendium[id]) meta.compendium[id] = { weak: false, resist: false, wins: 0 };
      return meta.compendium[id];
    };

    const flashBanner = (txt) => {
      st.banner = txt;
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => { if (!vivo) return; st.banner = ''; render(); }, 1150);
    };

    const addLog = (txt) => { st.logs.push(txt); if (st.logs.length > 3) st.logs.shift(); };

    const resolverSkill = (skId) => {
      if (EXTRA_SKILLS[skId]) return EXTRA_SKILLS[skId];
      const tiers = SKILL_TIERS[skId];
      if (!tiers) return EXTRA_SKILLS.guard;
      const tIdx = Math.min(tiers.length - 1, st.skillTiers[skId] || 0);
      const elemMap = { cleave: 'phys', zio: 'elec', agi: 'fire', bufu: 'ice', garu: 'wind', dia: 'heal' };
      return Object.assign({ id: skId, elem: elemMap[skId] || 'phys', tier: tIdx }, tiers[tIdx]);
    };

    const criarInimigo = (floor) => {
      const ehBoss = floor % 5 === 0;
      const elems = ['phys', 'elec', 'fire', 'ice', 'wind'];
      if (ehBoss) {
        const b = BOSSES[Math.floor((floor / 5 - 1) % BOSSES.length)];
        const w = elems[(floor + Math.floor(Math.random() * 4)) % elems.length];
        const res = elems.find((x) => x !== w) || 'phys';
        const maxHp = Math.round(105 + floor * 20);
        return { id: b.id, nome: b.nome, icone: b.icone, fala: b.fala, weak: w, resist: res, elemAtk: b.elemAtk || 'phys', revealedWeak: false, revealedResist: false, down: false, boss: true, golden: false, debuffDefTurnos: 0, fleeTurns: 0, hp: maxHp, maxHp, atk: Math.round(13 + floor * 2.2), xp: 26 + floor * 5 };
      }
      if (floor >= 2 && Math.random() < 0.14) {
        const comp = meta.compendium[GOLDEN_HAND_DEF.id];
        const maxHp = Math.round(42 + floor * 9);
        return { id: GOLDEN_HAND_DEF.id, nome: GOLDEN_HAND_DEF.nome, icone: GOLDEN_HAND_DEF.icone, fala: GOLDEN_HAND_DEF.fala, weak: 'phys', resist: 'magic', elemAtk: 'phys', revealedWeak: !!(comp && comp.weak), revealedResist: !!(comp && comp.resist), down: false, boss: false, golden: true, debuffDefTurnos: 0, fleeTurns: 3, hp: maxHp, maxHp, atk: Math.round(6 + floor * 1.1), xp: (14 + floor * 3) * 3 };
      }
      const base = INIMIGOS[(floor - 1 + Math.floor(Math.random() * 3)) % INIMIGOS.length];
      const comp = meta.compendium[base.id];
      const maxHp = Math.round(48 + floor * 12);
      return { id: base.id, nome: base.nome, icone: base.icone, fala: base.fala, weak: base.weak, resist: base.resist, elemAtk: base.elemAtk || 'phys', revealedWeak: !!(comp && comp.weak), revealedResist: !!(comp && comp.resist), down: false, boss: false, golden: false, debuffDefTurnos: 0, fleeTurns: 0, hp: maxHp, maxHp, atk: Math.round(9 + floor * 1.7), xp: 12 + floor * 2 };
    };

    const gerarShuffle = () => {
      const pool = [
        { titulo: '☕ Café da Pausa', desc: '+35% HP e +6 SP', aplicar: () => { st.hp = Math.min(st.maxHp, st.hp + Math.ceil(st.maxHp * 0.35)); st.sp = Math.min(st.maxSp, st.sp + 6); addLog('☕ Você recuperou fôlego na pausa!'); } },
        { titulo: '⚔️ Carta Chariot', desc: '+3 ATK nesta subida', aplicar: () => { st.atkBonus += 3; addLog('⚔️ Ataque das Personas +3!'); } },
        { titulo: '🎴 Carta Fool', desc: '+18 XP bônus', aplicar: () => { ganharXp(18); addLog('🎴 Social Link fortalecido (+18 XP)!'); } },
        { titulo: '💎 Carta Magician', desc: '+14 SP instantâneo', aplicar: () => { st.sp = Math.min(st.maxSp, st.sp + 14); addLog('💎 SP restaurado (+14 SP)!'); } },
        { titulo: '🍀 Carta Fortune', desc: '+8% Crit e +6% Esquiva', aplicar: () => { st.critBonus += 0.08; st.evadeBonus += 0.06; addLog('🍀 Sorte elevada (+Crit / +Esquiva)!'); } }
      ];
      return pool.sort(() => Math.random() - 0.5).slice(0, 3);
    };

    const gerarVelvetOpcoes = () => {
      const opcoes = [];
      const upgradaveis = Object.keys(SKILL_TIERS).filter((k) => (st.skillTiers[k] || 0) < SKILL_TIERS[k].length - 1);
      if (upgradaveis.length) {
        for (const k of upgradaveis.sort(() => Math.random() - 0.5).slice(0, 2)) {
          const curTier = st.skillTiers[k] || 0;
          const de = SKILL_TIERS[k][curTier].nome;
          const para = SKILL_TIERS[k][curTier + 1].nome;
          opcoes.push({ titulo: `✨ Evoluir ${de} → ${para}`, desc: 'Fusão Velvet: habilidade permanente desta subida', aplicar: () => { st.skillTiers[k] = curTier + 1; addLog(`🚪 Velvet Room: ${de} evoluiu para ${para}!`); } });
        }
      }
      const fusoes = [
        { titulo: '🗡️ Fusão Chariot', desc: '+6 ATK permanente na subida', aplicar: () => { st.atkBonus += 6; addLog('🚪 Velvet Room: Poder de ataque +6!'); } },
        { titulo: '💙 Fusão Hermit', desc: '+10 SP máx e restaura SP total', aplicar: () => { st.bonusMaxSp += 10; st.maxSp = calcMaxSp(meta.level) + st.bonusMaxSp; st.sp = st.maxSp; addLog('🚪 Velvet Room: SP máximo +10 e restaurado!'); } },
        { titulo: '🛡️ Fusão Temperance', desc: '+25 HP máx e restaura HP total', aplicar: () => { st.bonusMaxHp += 25; st.maxHp = calcMaxHp(meta.level) + st.bonusMaxHp; st.hp = st.maxHp; addLog('🚪 Velvet Room: HP máximo +25 e restaurado!'); } }
      ].sort(() => Math.random() - 0.5);
      while (opcoes.length < 3 && fusoes.length) opcoes.push(fusoes.shift());
      return opcoes.slice(0, 3);
    };

    const ganharXp = (qtd) => {
      const tinhaOkami = okamiDesbloqueado();
      meta.xp += qtd;
      let upou = false;
      while (meta.xp >= xpParaProximo(meta.level)) { meta.xp -= xpParaProximo(meta.level); meta.level++; upou = true; }
      if (upou) {
        st.maxHp = calcMaxHp(meta.level) + st.bonusMaxHp;
        st.maxSp = calcMaxSp(meta.level) + st.bonusMaxSp;
        st.hp = Math.min(st.maxHp, st.hp + 25);
        st.sp = Math.min(st.maxSp, st.sp + 8);
        flashBanner(`LEVEL UP! Nv.${meta.level}`);
        addLog(`🌟 Wild Card subiu para o Nível ${meta.level}!`);
        if (!tinhaOkami && okamiDesbloqueado()) addLog('🌟 DESBLOQUEADO: Izanagi-no-Okami (Arcana World)!');
      }
      salvarMeta();
    };

    const avancarAndar = () => {
      const tinhaOkami = okamiDesbloqueado();
      st.floor++;
      if (st.floor > meta.bestFloor) { meta.bestFloor = st.floor; salvarMeta(); }
      if (!tinhaOkami && okamiDesbloqueado()) addLog('🌟 DESBLOQUEADO: Izanagi-no-Okami (Arcana World)!');
      st.guarding = false; st.oneMore = false; st.trocouPersonaTurno = false;
      st.enemy = criarInimigo(st.floor);
      st.phase = 'player';
      const pref = st.enemy.boss ? '⚠️ BOSS! ' : (st.enemy.golden ? '💰 RARO! ' : '');
      addLog(`${pref}Andar ${st.floor}: ${st.enemy.nome}`);
      render();
    };

    const vitoriaInimigo = () => {
      meta.wins++;
      const e = st.enemy;
      if (e && e.id && !e.boss) {
        const comp = getCompEntry(e.id);
        comp.wins = (comp.wins || 0) + 1;
        if (e.revealedWeak) comp.weak = true;
        if (e.revealedResist) comp.resist = true;
      }
      addLog(`${e.golden ? '💰 JACKPOT! ' : '✅ '}${e.nome} derrotado! (+${e.xp} XP)`);
      if (e.golden) {
        st.hp = Math.min(st.maxHp, st.hp + Math.round(st.maxHp * 0.25));
        st.sp = Math.min(st.maxSp, st.sp + 8);
      }
      ganharXp(e.xp);
      st.oneMore = false; st.guarding = false; st.trocouPersonaTurno = false;
      if (e.boss) {
        st.hp = Math.min(st.maxHp, st.hp + Math.round(st.maxHp * 0.3));
        st.sp = Math.min(st.maxSp, st.sp + Math.round(st.maxSp * 0.3));
        st.velvetOpts = gerarVelvetOpcoes();
        st.phase = 'velvet';
        flashBanner('🚪 VELVET ROOM');
      } else {
        st.shuffleCards = gerarShuffle();
        st.phase = 'shuffle';
      }
      render();
    };

    const finalizarTurnoJogador = (pularTick) => {
      if (pularTick !== 'atk' && st.buffAtkTurnos > 0) st.buffAtkTurnos--;
      if (pularTick !== 'agi' && st.buffAgiTurnos > 0) st.buffAgiTurnos--;
      if (pularTick !== 'def' && st.enemy && st.enemy.debuffDefTurnos > 0) st.enemy.debuffDefTurnos--;
      if (personaAtual().id === 'okami') st.sp = Math.min(st.maxSp, st.sp + 2);
      st.trocouPersonaTurno = false;
      turnoInimigo();
    };

    const turnoInimigo = () => {
      if (st.phase === 'gameover' || !st.enemy || st.enemy.hp <= 0) return;
      st.phase = 'busy';
      render();
      clearTimeout(enemyTimer);
      enemyTimer = setTimeout(() => {
        if (!vivo) return;
        const e = st.enemy;
        if (!e || e.hp <= 0) return;
        if (e.down) {
          e.down = false;
          addLog(`💨 ${e.nome} se levantou!`);
          st.guarding = false; st.phase = 'player'; render(); return;
        }
        if (e.golden) {
          e.fleeTurns--;
          if (e.fleeTurns <= 0) {
            flashBanner('💨 FUGIU!');
            addLog('💨 A Wealth Hand escapou na névoa! Avançando andar…');
            render();
            enemyTimer = setTimeout(() => { if (vivo) avancarAndar(); }, 650);
            return;
          }
        }
        const p = personaAtual();
        const chanceEsquiva = (p.id === 'jiraiya' ? 0.16 : 0.04) + (st.buffAgiTurnos > 0 ? 0.25 : 0) + st.evadeBonus;
        if (!st.guarding && Math.random() < Math.min(0.6, chanceEsquiva)) {
          flashBanner('MISS! ESQUIVA');
          addLog(`🌪️ ${p.nome} esquivou do golpe de ${e.nome}!`);
          st.phase = 'player'; render(); return;
        }
        const variacao = 0.85 + Math.random() * 0.3;
        let multDef = 1, tagDef = '';
        if (p.resist === 'all' || p.resist === e.elemAtk) { multDef = 0.55; tagDef = ' [RESIST]'; }
        else if (p.weak && p.weak === e.elemAtk && !st.guarding) { multDef = 1.4; tagDef = ' [WEAK!]'; }
        let dano = Math.max(2, Math.round(e.atk * variacao * multDef));
        if (st.guarding) { dano = Math.max(1, Math.round(dano * 0.5)); st.guarding = false; }
        st.hp = Math.max(0, st.hp - dano);
        addLog(`💢 ${e.nome} causou ${dano} de dano${tagDef}!`);
        if (st.hp <= 0) { st.phase = 'gameover'; flashBanner('GAME OVER'); addLog('😵 Você caiu na névoa do TV World... Tente novamente!'); }
        else st.phase = 'player';
        render();
      }, 420);
    };

    const trocarPersona = (pid) => {
      if (st.phase !== 'player' || st.trocouPersonaTurno || pid === st.personaId) return;
      if (pid === 'okami' && !okamiDesbloqueado()) return;
      st.personaId = pid; st.trocouPersonaTurno = true;
      const p = personaAtual();
      flashBanner(`${p.icone} ${p.nome.toUpperCase()}!`);
      addLog(`🃏 Persona trocada para ${p.icone} ${p.nome} (${p.passivaTxt}).`);
      render();
    };

    const usarSkill = (skId) => {
      if (st.phase !== 'player' || !st.enemy) return;
      const skill = resolverSkill(skId);
      const p = personaAtual();
      const e = st.enemy;
      if (skill.sp > st.sp) { addLog('💧 SP insuficiente para ' + skill.nome + '!'); render(); return; }
      st.sp -= skill.sp; st.guarding = false;

      if (skill.id === 'dia') {
        const cura = Math.max(18, Math.round(st.maxHp * (skill.pct || 0.42) * (p.id === 'jackfrost' ? 1.25 : 1)));
        st.hp = Math.min(st.maxHp, st.hp + cura);
        addLog(`💚 ${skill.nome} recuperou +${cura} HP!`);
        st.oneMore = false; finalizarTurnoJogador(); return;
      }
      if (skill.id === 'guard') {
        st.guarding = true; st.sp = Math.min(st.maxSp, st.sp + 6);
        addLog(`🛡️ ${p.nome} assumiu postura de defesa (+6 SP).`);
        st.oneMore = false; finalizarTurnoJogador(); return;
      }
      if (skill.id === 'tarukaja') { st.buffAtkTurnos = 3; flashBanner('⬆️ ATK UP!'); addLog('⬆️ Tarukaja: ataque +35% por 3 turnos!'); st.oneMore = false; finalizarTurnoJogador('atk'); return; }
      if (skill.id === 'rakunda') { e.debuffDefTurnos = 3; flashBanner('⬇️ DEF DOWN!'); addLog(`⬇️ Rakunda: defesa de ${e.nome} reduzida (3 turnos)!`); st.oneMore = false; finalizarTurnoJogador('def'); return; }
      if (skill.id === 'charge') { st.charged = true; flashBanner('🔥 CHARGE!'); addLog('🔥 Charge ativado: próximo ataque causará 2x de dano!'); st.oneMore = false; finalizarTurnoJogador(); return; }
      if (skill.id === 'sukukaja') { st.buffAgiTurnos = 3; flashBanner('🌪️ AGI UP!'); addLog('🌪️ Sukukaja: esquiva e crítico aumentados (3 turnos)!'); st.oneMore = false; finalizarTurnoJogador('agi'); return; }

      if (e.golden && skill.elem !== 'almighty' && !e.down && Math.random() < 0.22) {
        st.charged = false; flashBanner('MISS!'); addLog(`💨 ${e.nome} desviou de ${skill.nome}!`);
        st.oneMore = false; finalizarTurnoJogador(); return;
      }

      let raw = (skill.base || 20) + (meta.level - 1) * 3 + st.atkBonus;
      if (p.id === 'pyrojack' && skill.elem !== 'phys') raw *= 1.15;
      if (p.id === 'okami') raw *= 1.2;
      if (st.buffAtkTurnos > 0) raw *= 1.35;
      if (e.debuffDefTurnos > 0) raw *= 1.3;
      if (st.charged) { raw *= 2.0; st.charged = false; }

      const rand = 0.9 + Math.random() * 0.2;
      let mult = 1, hitTag = '', derrubouAgora = false;
      const ehMagia = ['elec', 'fire', 'ice', 'wind'].includes(skill.elem);

      if (skill.elem === 'almighty') {
        mult = 1.2; hitTag = 'MYRIAD TRUTHS!';
        if (!e.down && Math.random() < 0.45) { derrubouAgora = true; e.down = true; }
      } else if (skill.elem === e.weak) {
        mult = 1.65; e.revealedWeak = true;
        if (!e.boss && e.id) { getCompEntry(e.id).weak = true; salvarMeta(); }
        hitTag = 'WEAK!';
        if (!e.down) derrubouAgora = true;
        e.down = true;
      } else if (e.resist === skill.elem || (e.resist === 'magic' && ehMagia)) {
        mult = e.golden ? 0.3 : 0.55; e.revealedResist = true;
        if (!e.boss && e.id) { getCompEntry(e.id).resist = true; salvarMeta(); }
        hitTag = 'RESIST';
      } else if (skill.elem === 'phys') {
        const chanceCrit = 0.20 + (skill.tier || 0) * 0.06 + (p.id === 'izanagi' ? 0.12 : 0) + (st.buffAgiTurnos > 0 ? 0.18 : 0) + st.critBonus;
        if (Math.random() < Math.min(0.75, chanceCrit)) { mult = 1.55; hitTag = 'CRITICAL!'; if (!e.down) derrubouAgora = true; e.down = true; }
      }

      const dano = Math.max(3, Math.round(raw * rand * mult));
      e.hp = Math.max(0, e.hp - dano);
      const icElem = (ELEM_ROTULO[skill.elem] && ELEM_ROTULO[skill.elem].icone) || '✨';
      addLog(`${icElem} ${skill.nome}: ${dano} dmg${hitTag ? ' [' + hitTag + ']' : ''}!`);

      if (e.hp <= 0) { vitoriaInimigo(); return; }
      if (derrubouAgora && !st.oneMore) {
        st.oneMore = true; st.trocouPersonaTurno = false;
        flashBanner(`${hitTag} 1 MORE!`); render(); return;
      }
      st.oneMore = false; finalizarTurnoJogador();
    };

    const allOutAttack = () => {
      if (st.phase !== 'player' || !st.enemy || !st.enemy.down) return;
      const multBuff = (st.buffAtkTurnos > 0 ? 1.25 : 1) * (st.enemy.debuffDefTurnos > 0 ? 1.2 : 1);
      const dano = Math.round((48 + (meta.level - 1) * 5 + st.atkBonus * 2) * multBuff * (0.95 + Math.random() * 0.15));
      st.enemy.hp = Math.max(0, st.enemy.hp - dano);
      st.enemy.down = false; st.oneMore = false;
      flashBanner('💥 ALL-OUT ATTACK!');
      addLog(`💥 ALL-OUT ATTACK! ${dano} de dano massivo!`);
      if (st.enemy.hp <= 0) { vitoriaInimigo(); return; }
      finalizarTurnoJogador();
    };

    const reiniciarRun = () => {
      clearTimeout(enemyTimer);
      clearTimeout(bannerTimer);
      st.bonusMaxHp = 0; st.bonusMaxSp = 0;
      st.maxHp = calcMaxHp(meta.level); st.maxSp = calcMaxSp(meta.level);
      st.hp = st.maxHp; st.sp = st.maxSp;
      st.floor = 1; st.atkBonus = 0; st.critBonus = 0; st.evadeBonus = 0;
      st.skillTiers = { cleave: 0, zio: 0, agi: 0, bufu: 0, garu: 0, dia: 0 };
      st.personaId = 'izanagi'; st.trocouPersonaTurno = false;
      st.buffAtkTurnos = 0; st.buffAgiTurnos = 0;
      st.charged = false; st.guarding = false; st.oneMore = false;
      st.verCompendium = false; st.banner = '';
      st.enemy = criarInimigo(1); st.phase = 'player';
      st.logs = ['📺 Nova incursão no TV World iniciada!'];
      render();
    };

    const renderBarra = (atual, max, classeCor) => {
      const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((atual / max) * 100))) : 0;
      return el('div', { class: 'izanagi-game-bar-wrap' }, el('div', { class: 'izanagi-game-bar-fill ' + classeCor, style: `width:${pct}%` }));
    };

    const renderCompendium = () => {
      const lista = INIMIGOS.concat([GOLDEN_HAND_DEF]);
      const descobertos = lista.filter((it) => meta.compendium[it.id] && (meta.compendium[it.id].weak || meta.compendium[it.id].resist || meta.compendium[it.id].wins > 0)).length;
      return el('div', { class: 'izanagi-game-comp' },
        el('div', { class: 'izanagi-banner-head', style: 'margin-bottom:4px' },
          el('strong', { style: 'color:#8FA9FF;font-size:11px' }, `📖 Compendium (${descobertos}/${lista.length})`),
          el('button', { class: 'izanagi-btn-sec', style: 'padding:1px 6px;font-size:10px', onclick: () => { st.verCompendium = false; render(); } }, 'Voltar')),
        el('div', { class: 'izanagi-game-comp-list' },
          lista.map((it) => {
            const c = meta.compendium[it.id];
            const visto = !!(c && (c.weak || c.resist || c.wins > 0));
            const wk = ELEM_ROTULO[it.weak];
            const rs = it.resist === 'magic' ? { icone: '✨', nome: 'Magias' } : ELEM_ROTULO[it.resist];
            return el('div', { class: 'izanagi-game-comp-row' + (visto ? '' : ' locked') },
              el('span', { style: 'font-size:14px;flex-shrink:0' }, visto ? it.icone : '❓'),
              el('div', { style: 'flex:1;min-width:0' },
                el('div', { style: 'font-weight:700;color:' + (visto ? '#f1f5f9' : '#64748b') }, visto ? it.nome : 'Shadow desconhecida'),
                el('div', { style: 'font-size:9.5px;color:#94a3b8' },
                  visto ? `Fraq: ${c.weak && wk ? wk.icone + ' ' + wk.nome : '???'} · Resist: ${c.resist && rs ? rs.icone + ' ' + rs.nome : '???'} · ${c.wins || 0}V` : 'Encontre no TV World para registrar')));
          })));
    };

    const render = () => {
      if (!vivo) return;
      stageEl.textContent = '';
      const e = st.enemy;
      const p = personaAtual();
      const weakInfo = e && e.revealedWeak ? ELEM_ROTULO[e.weak] : null;
      const totalComp = INIMIGOS.length + 1;
      const descComp = INIMIGOS.concat([GOLDEN_HAND_DEF]).filter((it) => meta.compendium[it.id] && (meta.compendium[it.id].weak || meta.compendium[it.id].resist || meta.compendium[it.id].wins > 0)).length;

      if (headerExtra) {
        headerExtra.textContent = '';
        headerExtra.append(
          el('span', { class: 'izanagi-game-pill' }, `Andar ${st.floor}`),
          el('span', { class: 'izanagi-game-pill dim', title: 'Recorde de andares / Vitórias' }, `🏆 ${meta.bestFloor} · ${meta.wins}V`),
          el('button', { class: 'izanagi-btn-sec', style: 'padding:1px 6px;font-size:10px', title: 'Compendium de Shadows', onclick: () => { st.verCompendium = !st.verCompendium; render(); } }, `📖 ${descComp}/${totalComp}`)
        );
      }

      if (st.verCompendium) { stageEl.append(renderCompendium()); return; }

      const stageCls = 'izanagi-game-stage' + (e && e.boss ? ' boss' : (e && e.golden ? ' golden' : ''));
      const palco = el('div', { class: stageCls },
        st.banner ? el('div', { class: 'izanagi-game-flash' }, st.banner) : null,
        e ? el('div', { class: 'izanagi-game-enemy-row' },
          el('div', { class: 'izanagi-game-avatar' + (e.down ? ' down' : '') }, e.icone),
          el('div', { style: 'flex:1;min-width:0' },
            el('div', { style: 'display:flex;align-items:center;gap:5px;flex-wrap:wrap' },
              el('strong', { style: 'font-size:11.5px;color:#fff' }, e.nome),
              e.down ? el('span', { class: 'izanagi-game-down' }, 'DOWN!') : null,
              e.debuffDefTurnos > 0 ? el('span', { class: 'izanagi-game-pill dim', style: 'font-size:9px;color:#fca5a5' }, `⬇️ DEF (${e.debuffDefTurnos}t)`) : null,
              e.golden ? el('span', { class: 'izanagi-game-pill', style: 'font-size:9px' }, `⏳ Foge em ${e.fleeTurns}t`) : null),
            el('div', { class: 'jr-muted', style: 'font-size:10px;margin:2px 0' },
              `HP ${e.hp}/${e.maxHp} · Fraqueza: `,
              weakInfo ? el('strong', { style: `color:${weakInfo.cor}` }, `${weakInfo.icone} ${weakInfo.nome}`) : el('strong', { style: 'color:var(--accent-gold)' }, '???')),
            renderBarra(e.hp, e.maxHp, e.golden ? 'golden' : 'enemy'),
            el('div', { style: 'font-size:9.5px;color:#94a3b8;font-style:italic;margin-top:3px' }, e.fala))) : null);

      const buffsTxt = [];
      if (st.buffAtkTurnos > 0) buffsTxt.push(`⬆️ATK(${st.buffAtkTurnos}t)`);
      if (st.buffAgiTurnos > 0) buffsTxt.push(`🌪️AGI(${st.buffAgiTurnos}t)`);
      if (st.charged) buffsTxt.push('🔥2x CHARGE');

      const statusHeroi = el('div', { class: 'izanagi-game-hero' },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;font-size:10.5px;margin-bottom:3px;gap:4px;flex-wrap:wrap' },
          el('strong', { style: `color:${p.cor}` }, `${p.icone} ${p.nome} · Nv.${meta.level}${st.atkBonus ? ' (+' + st.atkBonus + ' ATK)' : ''}`),
          el('span', { class: 'jr-muted', style: 'font-size:9.5px' }, `${p.passivaTxt} · XP ${meta.xp}/${xpParaProximo(meta.level)}`)),
        buffsTxt.length ? el('div', { style: 'font-size:9.5px;color:#fde047;font-weight:700;margin-bottom:3px' }, buffsTxt.join(' · ')) : null,
        el('div', { class: 'izanagi-game-bars-grid' },
          el('div', null, el('div', { style: 'font-size:10px;color:#86efac;margin-bottom:2px' }, `HP ${st.hp}/${st.maxHp}`), renderBarra(st.hp, st.maxHp, 'hp')),
          el('div', null, el('div', { style: 'font-size:10px;color:#7dd3fc;margin-bottom:2px' }, `SP ${st.sp}/${st.maxSp}`), renderBarra(st.sp, st.maxSp, 'sp'))));

      const barraPersonas = el('div', { class: 'izanagi-game-personas' },
        PERSONAS.map((per) => {
          const bloqueada = per.id === 'okami' && !okamiDesbloqueado();
          const ativa = per.id === st.personaId;
          const desab = bloqueada || ativa || st.phase !== 'player' || st.trocouPersonaTurno;
          return el('button', {
            class: 'izanagi-game-persona-btn' + (ativa ? ' ativa' : '') + (bloqueada ? ' locked' : ''),
            disabled: desab,
            title: bloqueada ? `${per.nome} (Bloqueada — alcance ${per.unlockTxt})` : `${per.nome} (${per.arcana}) · ${per.passivaTxt}`,
            onclick: () => trocarPersona(per.id)
          }, `${bloqueada ? '🔒' : per.icone} ${per.id === 'okami' ? 'Okami' : per.nome.split(' ')[0]}`);
        }));

      let acoes = null;
      if (st.phase === 'velvet') {
        acoes = el('div', { class: 'izanagi-game-velvet' },
          el('div', { style: 'font-size:10.5px;font-weight:800;color:#8FA9FF;margin-bottom:5px' }, '🚪 VELVET ROOM · Bem-vindo! Escolha uma fusão/evolução:'),
          el('div', { class: 'izanagi-game-cards' },
            st.velvetOpts.map((op) => el('button', { class: 'izanagi-game-card velvet', onclick: () => { op.aplicar(); avancarAndar(); } }, el('strong', null, op.titulo), el('span', null, op.desc)))));
      } else if (st.phase === 'shuffle') {
        acoes = el('div', { class: 'izanagi-game-shuffle' },
          el('div', { style: 'font-size:10.5px;font-weight:800;color:var(--accent-gold);margin-bottom:4px' }, '🃏 SHUFFLE TIME! Escolha uma carta:'),
          el('div', { class: 'izanagi-game-cards' },
            st.shuffleCards.map((c) => el('button', { class: 'izanagi-game-card', onclick: () => { c.aplicar(); avancarAndar(); } }, el('strong', null, c.titulo), el('span', null, c.desc)))));
      } else if (st.phase === 'gameover') {
        acoes = el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0' },
          el('span', { style: 'font-size:11px;color:#fca5a5' }, `Você chegou ao Andar ${st.floor} (Recorde: ${meta.bestFloor}).`),
          el('button', { class: 'izanagi-btn', onclick: reiniciarRun }, '📺 Tentar de novo'));
      } else {
        const travado = st.phase !== 'player';
        acoes = el('div', { style: 'display:flex;flex-direction:column;gap:5px' },
          barraPersonas,
          (e && e.down) ? el('button', { class: 'izanagi-game-allout', disabled: travado, onclick: allOutAttack }, '💥 ALL-OUT ATTACK! (Finalizar)') : null,
          el('div', { class: 'izanagi-game-skills' },
            p.skills.map((skId) => {
              const sk = resolverSkill(skId);
              const faltaSp = sk.sp > st.sp;
              const ic = sk.elem === 'heal' ? '💚' : (sk.elem === 'guard' ? '🛡️' : (sk.elem === 'buff' ? '⬆️' : (sk.elem === 'debuff' ? '⬇️' : (ELEM_ROTULO[sk.elem] && ELEM_ROTULO[sk.elem].icone) || '✨')));
              const ehFraq = e && e.revealedWeak && sk.elem === e.weak;
              const ehRes = e && e.revealedResist && (sk.elem === e.resist || (e.resist === 'magic' && ['elec', 'fire', 'ice', 'wind'].includes(sk.elem)));
              return el('button', {
                class: 'izanagi-game-skill' + (ehFraq ? ' weak-hint' : '') + (ehRes ? ' res-hint' : ''),
                disabled: travado || faltaSp,
                title: sk.dica + (ehRes ? ' (Inimigo resiste!)' : ''),
                onclick: () => usarSkill(skId)
              }, el('span', null, `${ic} ${sk.nome}`), sk.sp > 0 ? el('small', null, `${sk.sp} SP`) : null);
            })));
      }

      const logEl = el('div', { class: 'izanagi-game-log' }, st.logs.map((l) => el('div', null, l)));
      stageEl.append(palco, statusHeroi, acoes, logEl);
    };

    st.enemy = criarInimigo(1);
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(STORAGE_KEY, (r) => {
          if (!vivo || (chrome.runtime && chrome.runtime.lastError)) return;
          const d = r && r[STORAGE_KEY];
          if (d && typeof d === 'object') {
            if (Number.isFinite(d.level) && d.level >= 1) meta.level = d.level;
            if (Number.isFinite(d.xp) && d.xp >= 0) meta.xp = d.xp;
            if (Number.isFinite(d.bestFloor) && d.bestFloor >= 1) meta.bestFloor = d.bestFloor;
            if (Number.isFinite(d.wins) && d.wins >= 0) meta.wins = d.wins;
            if (d.compendium && typeof d.compendium === 'object') meta.compendium = d.compendium;
            const eraInicio = st.floor === 1 && st.hp === st.maxHp && st.sp === st.maxSp;
            st.maxHp = calcMaxHp(meta.level); st.maxSp = calcMaxSp(meta.level);
            if (eraInicio) { st.hp = st.maxHp; st.sp = st.maxSp; }
            else { st.hp = Math.min(st.hp, st.maxHp); st.sp = Math.min(st.sp, st.maxSp); }
            if (st.enemy && !st.enemy.boss && meta.compendium[st.enemy.id]) {
              st.enemy.revealedWeak = !!meta.compendium[st.enemy.id].weak;
              st.enemy.revealedResist = !!meta.compendium[st.enemy.id].resist;
            }
          }
          render();
        });
      }
    } catch (e) {}
    render();

    return () => {
      vivo = false;
      clearTimeout(enemyTimer);
      clearTimeout(bannerTimer);
    };
  }

  // =========================================================================
  // CANAL 02 — PESCA EM SAMEGAWA (Timing + Equilíbrio na Barra Dourada P4G)
  // =========================================================================
  function montarPesca(stageEl, headerExtra) {
    const meta = { bestCm: 0, total: 0, especies: {} };
    const st = {
      fase: 'idle', // 'idle' | 'waiting' | 'bite' | 'reeling' | 'caught' | 'lost'
      peixe: null,
      cm: 0,
      segurando: false,
      barPos: 40,       // 0..100 (centro da zona dourada)
      barVel: 0,
      barWidth: 26,
      fishPos: 50,      // 0..100
      fishTarget: 55,
      progresso: 30,    // 0..100 (100 = fisgou!)
      tempoAlvo: 0,
      msg: '🎣 Rio Samegawa ao entardecer. Jogue a isca com o botão ou [Espaço]!'
    };

    let vivo = true;
    let rafId = null;
    let waitTimer = null;
    let lastTs = 0;

    // Nós dinâmicos para atualizar a 60fps sem recriar DOM
    let elFishMark = null, elZone = null, elProgFill = null;

    const salvarFish = () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ [STORAGE_FISH]: meta });
        }
      } catch (e) {}
    };

    const sortearPeixe = () => {
      const soma = PEIXES.reduce((acc, p) => acc + p.peso, 0);
      let r = Math.random() * soma;
      for (const p of PEIXES) { r -= p.peso; if (r <= 0) return p; }
      return PEIXES[0];
    };

    const atualizarHeader = () => {
      if (!headerExtra) return;
      headerExtra.textContent = '';
      const qtdEsp = Object.keys(meta.especies || {}).length;
      headerExtra.append(
        el('span', { class: 'izanagi-game-pill' }, `🏆 ${meta.bestCm}cm`),
        el('span', { class: 'izanagi-game-pill dim', title: 'Espécies pescadas / Total' }, `🐟 ${qtdEsp}/${PEIXES.length} · ${meta.total}`)
      );
    };

    const pararLoop = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      clearTimeout(waitTimer); waitTimer = null;
    };

    const jogarIsca = () => {
      pararLoop();
      st.fase = 'waiting';
      st.segurando = false;
      st.peixe = sortearPeixe();
      st.cm = Math.round(st.peixe.minCm + Math.random() * (st.peixe.maxCm - st.peixe.minCm));
      st.msg = '🌊 Boia na água… aguarde o sinal (!)';
      render();
      const delay = 1000 + Math.random() * 1500;
      waitTimer = setTimeout(() => {
        if (!vivo || st.fase !== 'waiting') return;
        st.fase = 'bite';
        st.msg = '❗ FISGOU! APERTE [ESPAÇO] OU CLIQUE AGORA!';
        render();
        waitTimer = setTimeout(() => {
          if (!vivo || st.fase !== 'bite') return;
          st.fase = 'lost';
          st.msg = '💨 Demorou demais! O peixe soltou a isca.';
          render();
        }, 1350);
      }, delay);
    };

    const iniciarPuxada = (porTeclado) => {
      pararLoop();
      st.fase = 'reeling';
      st.barPos = 45;
      st.barVel = 0;
      st.barWidth = st.peixe.vel > 1.0 ? 22 : 26;
      st.fishPos = 50;
      st.fishTarget = 25 + Math.random() * 50;
      st.progresso = 28;
      st.tempoAlvo = 0;
      st.segurando = porTeclado === true;
      st.msg = `🎣 Segure [Espaço] ou o botão para manter a zona dourada em cima do peixe!`;
      render();
      lastTs = performance.now();
      const tick = (now) => {
        if (!vivo || st.fase !== 'reeling') return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        // Movimento do marcador do jogador (segurar vai pra direita, soltar volta pra esquerda)
        const acel = st.segurando ? 155 : -145;
        st.barVel = Math.max(-78, Math.min(78, st.barVel + acel * dt));
        st.barPos += st.barVel * dt;
        const half = st.barWidth / 2;
        if (st.barPos < half) { st.barPos = half; st.barVel = Math.max(0, st.barVel * -0.25); }
        if (st.barPos > 100 - half) { st.barPos = 100 - half; st.barVel = Math.min(0, st.barVel * -0.25); }

        // Movimento orgânico do peixe
        st.tempoAlvo -= dt;
        if (st.tempoAlvo <= 0 || Math.abs(st.fishTarget - st.fishPos) < 4) {
          st.fishTarget = 10 + Math.random() * 80;
          st.tempoAlvo = Math.max(0.45, 1.35 - st.peixe.vel * 0.55) + Math.random() * 0.6;
        }
        const dir = Math.sign(st.fishTarget - st.fishPos);
        st.fishPos += dir * (34 * st.peixe.vel) * dt;
        st.fishPos = Math.max(6, Math.min(94, st.fishPos));

        const dentro = Math.abs(st.fishPos - st.barPos) <= half + 2;
        st.progresso += (dentro ? 25 : -15) * dt;
        st.progresso = Math.max(0, Math.min(100, st.progresso));

        if (elZone) {
          elZone.style.left = `${st.barPos - half}%`;
          elZone.style.width = `${st.barWidth}%`;
          elZone.classList.toggle('hit', dentro);
        }
        if (elFishMark) elFishMark.style.left = `${st.fishPos}%`;
        if (elProgFill) elProgFill.style.width = `${Math.round(st.progresso)}%`;

        if (st.progresso >= 100) {
          st.fase = 'caught';
          st.segurando = false;
          meta.total++;
          if (st.cm > meta.bestCm) meta.bestCm = st.cm;
          meta.especies[st.peixe.id] = Math.max(meta.especies[st.peixe.id] || 0, st.cm);
          salvarFish();
          st.msg = `🎉 FISGOU! ${st.peixe.icone} ${st.peixe.nome} (${st.peixe.raridade}) — ${st.cm} cm!`;
          render();
          return;
        }
        if (st.progresso <= 0) {
          st.fase = 'lost';
          st.segurando = false;
          st.msg = `💨 A linha afrouxou e o ${st.peixe.nome} escapou!`;
          render();
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const onKeyDown = (e) => {
      if (!vivo || !stageEl.offsetParent || e.code !== 'Space' || e.repeat || ehEventoEmInput(e)) return;
      e.preventDefault();
      if (st.fase === 'idle' || st.fase === 'caught' || st.fase === 'lost') jogarIsca();
      else if (st.fase === 'bite') iniciarPuxada(true);
      else if (st.fase === 'reeling') st.segurando = true;
    };
    const onKeyUp = (e) => {
      if (!vivo || e.code !== 'Space') return;
      st.segurando = false;
    };
    const onBlur = () => { st.segurando = false; };
    const onVisChange = () => {
      if (document.hidden) {
        st.segurando = false;
        if (st.fase === 'waiting' || st.fase === 'bite') {
          pararLoop();
          st.fase = 'idle';
          st.msg = '🎣 Pesca pausada ao trocar de aba. Jogue a isca novamente!';
          render();
        }
      } else {
        lastTs = performance.now();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisChange);

    const render = () => {
      if (!vivo) return;
      stageEl.textContent = '';
      atualizarHeader();

      elZone = el('div', { class: 'izanagi-fish-zone', style: `left:${st.barPos - st.barWidth / 2}%;width:${st.barWidth}%` });
      elFishMark = el('div', { class: 'izanagi-fish-marker', style: `left:${st.fishPos}%` }, st.peixe ? st.peixe.icone : '🐟');
      elProgFill = el('div', { class: 'izanagi-game-bar-fill hp', style: `width:${Math.round(st.progresso)}%` });

      const rio = el('div', { class: 'izanagi-fish-river' + (st.fase === 'bite' ? ' bite' : '') },
        st.fase === 'reeling'
          ? [
              el('div', { class: 'izanagi-fish-track' }, elZone, elFishMark),
              el('div', { style: 'margin-top:6px' },
                el('div', { style: 'display:flex;justify-content:space-between;font-size:9.5px;color:#86efac;margin-bottom:2px' },
                  el('span', null, 'Progresso da fisgada'),
                  el('span', { style: `color:${st.peixe.cor};font-weight:800` }, `${st.peixe.raridade}`)),
                el('div', { class: 'izanagi-game-bar-wrap' }, elProgFill))
            ]
          : el('div', { class: 'izanagi-fish-scene' },
              el('div', { class: 'izanagi-fish-bobber' + (st.fase === 'waiting' ? ' bobbing' : '') + (st.fase === 'bite' ? ' alert' : '') },
                st.fase === 'caught' && st.peixe ? st.peixe.icone : (st.fase === 'bite' ? '❗' : '🎣')),
              st.fase === 'caught' && st.peixe
                ? el('div', { style: 'text-align:center' },
                    el('div', { style: `font-weight:900;font-size:12.5px;color:${st.peixe.cor}` }, `${st.peixe.nome} · ${st.cm} cm`),
                    el('div', { class: 'jr-muted', style: 'font-size:10px' }, `Raridade: ${st.peixe.raridade}`))
                : el('div', { style: 'font-size:11px;color:#e2e8f0;font-weight:700;text-align:center' },
                    st.fase === 'waiting' ? 'Aguardando fisgada no Rio Samegawa…' : (st.fase === 'bite' ? 'FISGOU! PUXE AGORA!' : 'Rio Samegawa · Inaba'))));

      let btnAcao;
      if (st.fase === 'reeling') {
        btnAcao = el('button', {
          class: 'izanagi-game-allout',
          onpointerdown: (e) => { e.preventDefault(); st.segurando = true; },
          onpointerup: () => { st.segurando = false; },
          onpointercancel: () => { st.segurando = false; },
          onpointerleave: () => { st.segurando = false; }
        }, '🎣 SEGURE PARA PUXAR (ou Espaço)');
      } else if (st.fase === 'bite') {
        btnAcao = el('button', { class: 'izanagi-game-allout', onclick: () => iniciarPuxada(false) }, '❗ FISGAR AGORA! (Espaço)');
      } else if (st.fase === 'waiting') {
        btnAcao = el('button', { class: 'izanagi-btn-sec', style: 'width:100%', disabled: true }, '🌊 Aguardando peixe morder…');
      } else {
        btnAcao = el('button', { class: 'izanagi-btn', style: 'width:100%', onclick: jogarIsca }, '🎣 Jogar Isca no Rio (Espaço)');
      }

      const colecao = el('div', { class: 'izanagi-fish-dex' },
        PEIXES.map((p) => {
          const rec = meta.especies[p.id];
          return el('span', {
            class: 'izanagi-fish-chip' + (rec ? ' ok' : ''),
            title: rec ? `${p.nome} (${p.raridade}) — Recorde: ${rec} cm` : `${p.raridade} ainda não pescado`
          }, rec ? `${p.icone} ${rec}cm` : '❓');
        }));

      stageEl.append(rio, btnAcao, colecao, el('div', { class: 'izanagi-game-log' }, st.msg));
    };

    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(STORAGE_FISH, (r) => {
          if (!vivo || (chrome.runtime && chrome.runtime.lastError)) return;
          const d = r && r[STORAGE_FISH];
          if (d && typeof d === 'object') {
            if (Number.isFinite(d.bestCm)) meta.bestCm = d.bestCm;
            if (Number.isFinite(d.total)) meta.total = d.total;
            if (d.especies && typeof d.especies === 'object') meta.especies = d.especies;
          }
          render();
        });
      }
    } catch (e) {}
    render();

    return () => {
      vivo = false;
      pararLoop();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }

  // =========================================================================
  // CANAL 03 — CORRIDA NA NÉVOA (Canvas Arcade P4G estilo Dino + Pulo Duplo)
  // =========================================================================
  function montarRunner(stageEl, headerExtra) {
    const W = 380, H = 152, CHAO_Y = 122;
    const meta = { best: 0 };
    let vivo = true;
    let rafId = null;
    let lastTs = 0;

    const st = {
      rodando: false,
      gameover: false,
      score: 0,
      vel: 215,
      dist: 0,
      y: CHAO_Y,
      vy: 0,
      pulos: 0,
      obs: [],
      cartas: [],
      flashes: [],
      spawnTimer: 0.9,
      cartaTimer: 2.2,
      tvOffset: 0,
      gameoverTs: 0
    };

    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const canvas = el('canvas', { class: 'izanagi-runner-canvas', width: String(Math.round(W * dpr)), height: String(Math.round(H * dpr)) });
    const ctx = canvas.getContext('2d');
    if (ctx && dpr !== 1) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bgGrad = ctx ? (() => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0c0d14');
      g.addColorStop(0.75, '#191710');
      g.addColorStop(1, '#26210c');
      return g;
    })() : null;
    let elMsg = null;
    let elScorePill = null;
    let elBestPill = null;
    let ultimoScore10 = -1;

    const salvarRunner = () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ [STORAGE_RUNNER]: { best: meta.best } });
        }
      } catch (e) {}
    };

    const atualizarHeader = () => {
      if (!headerExtra) return;
      if (!elScorePill || !elBestPill || !elScorePill.isConnected) {
        headerExtra.textContent = '';
        elScorePill = el('span', { class: 'izanagi-game-pill' }, `⚡ ${Math.floor(st.score)}`);
        elBestPill = el('span', { class: 'izanagi-game-pill dim', title: 'Recorde na Corrida na Névoa' }, `🏆 ${meta.best}`);
        headerExtra.append(elScorePill, elBestPill);
      } else {
        elScorePill.textContent = `⚡ ${Math.floor(st.score)}`;
        elBestPill.textContent = `🏆 ${meta.best}`;
      }
    };

    const resetarCorrida = () => {
      st.rodando = true;
      st.gameover = false;
      st.score = 0;
      st.vel = 220;
      st.dist = 0;
      st.y = CHAO_Y;
      st.vy = 0;
      st.pulos = 0;
      st.obs = [];
      st.cartas = [];
      st.flashes = [];
      st.spawnTimer = 0.85;
      st.cartaTimer = 1.9;
      if (elMsg) elMsg.textContent = '🏃 Correndo na névoa! [Espaço / Clique] pula (tem pulo duplo 1 MORE!).';
      lastTs = performance.now();
      if (!rafId) rafId = requestAnimationFrame(loop);
    };

    const pular = () => {
      if (st.gameover && (performance.now() - st.gameoverTs) < 400) return;
      if (!st.rodando || st.gameover) { resetarCorrida(); return; }
      if (st.pulos < 2) {
        st.vy = st.pulos === 0 ? -395 : -345;
        st.pulos++;
        if (st.pulos === 2) st.flashes.push({ x: 54, y: st.y - 26, txt: '1 MORE!', cor: '#00e5ff', vida: 0.65 });
      }
    };

    const desenhar = () => {
      if (!ctx) return;
      // Fundo Midnight Channel
      ctx.fillStyle = bgGrad || '#0c0d14';
      ctx.fillRect(0, 0, W, H);

      // Silhueta de TVs flutuantes em paralaxe
      ctx.strokeStyle = 'rgba(255, 230, 0, 0.14)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const tx = ((i * 96 - (st.tvOffset * 0.35) % 480) + 480) % 480 - 40;
        const ty = 22 + (i % 3) * 18;
        ctx.strokeRect(tx, ty, 30, 20);
        ctx.fillStyle = 'rgba(0, 229, 255, 0.05)';
        ctx.fillRect(tx + 3, ty + 3, 24, 14);
      }

      // Chão dourado P4G com marcas de velocidade
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(0, CHAO_Y, W, 3);
      ctx.fillStyle = 'rgba(255, 230, 0, 0.25)';
      for (let x = -(st.tvOffset % 28); x < W; x += 28) {
        ctx.fillRect(x, CHAO_Y + 8, 12, 3);
      }

      // Cartas coletáveis (+50)
      for (const c of st.cartas) {
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(c.x - 7, c.y - 10, 14, 20);
        ctx.strokeStyle = '#0c0d12';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c.x - 7, c.y - 10, 14, 20);
        ctx.fillStyle = '#0c0d12';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', c.x, c.y + 4);
      }

      // Obstáculos (Erro 503, Captcha, PDF, Sigilo voador)
      for (const o of st.obs) {
        ctx.fillStyle = o.cor;
        ctx.fillRect(o.x, o.y - o.h, o.w, o.h);
        ctx.strokeStyle = '#0c0d12';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(o.x, o.y - o.h, o.w, o.h);
        ctx.fillStyle = '#0c0d12';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(o.label, o.x + o.w / 2, o.y - o.h / 2 + 3);
      }

      // Jogador (Protagonista P4G com capa + óculos ciano/amarelo)
      const px = 44, py = st.y;
      // Capa
      ctx.fillStyle = '#1e2235';
      ctx.fillRect(px - 10, py - 24, 16, 24);
      ctx.strokeStyle = '#ffe600';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 10, py - 24, 16, 24);
      // Cabeça + óculos TV World
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px - 7, py - 34, 12, 10);
      ctx.fillStyle = '#0c0d12';
      ctx.fillRect(px - 5, py - 31, 10, 4);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(px - 4, py - 30, 3, 2);
      ctx.fillRect(px + 1, py - 30, 3, 2);

      // Textos flutuantes (+50! / 1 MORE!)
      for (const f of st.flashes) {
        ctx.fillStyle = f.cor;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.txt, f.x, f.y);
      }

      // HUD dentro do canvas
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe600';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`SCORE ${String(Math.floor(st.score)).padStart(4, '0')}  HI ${String(meta.best).padStart(4, '0')}`, W - 10, 16);

      if (!st.rodando || st.gameover) {
        ctx.fillStyle = 'rgba(12, 13, 18, 0.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.fillStyle = st.gameover ? '#ff3b5c' : '#ffe600';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(st.gameover ? 'GAME OVER — CAIU NA NÉVOA!' : '📺 CORRIDA NA NÉVOA', W / 2, H / 2 - 8);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '11px sans-serif';
        ctx.fillText(st.gameover ? `Score: ${Math.floor(st.score)} · Clique ou [Espaço] para jogar de novo` : 'Clique aqui ou aperte [Espaço] para correr!', W / 2, H / 2 + 14);
      }
    };

    const loop = (now) => {
      if (!vivo) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (st.rodando && !st.gameover) {
        st.vel = Math.min(430, st.vel + 6.5 * dt);
        st.dist += st.vel * dt;
        st.score += dt * 16;
        st.tvOffset += st.vel * dt;

        // Física do jogador
        st.vy += 1180 * dt;
        st.y += st.vy * dt;
        if (st.y >= CHAO_Y) { st.y = CHAO_Y; st.vy = 0; st.pulos = 0; }

        // Spawn de obstáculos
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          const tipos = [
            { label: '503', w: 22, h: 24, y: CHAO_Y, cor: '#ff3b5c' },
            { label: 'PDF', w: 20, h: 32, y: CHAO_Y, cor: '#fb923c' },
            { label: 'CAP', w: 26, h: 20, y: CHAO_Y, cor: '#facc15' },
            { label: '🔒', w: 22, h: 18, y: CHAO_Y - 26, cor: '#38bdf8' }
          ];
          const t = tipos[Math.floor(Math.random() * tipos.length)];
          st.obs.push({ x: W + 20, y: t.y, w: t.w, h: t.h, label: t.label, cor: t.cor });
          st.spawnTimer = Math.max(0.62, 1.38 - (st.vel - 220) * 0.0028) + Math.random() * 0.45;
        }

        // Spawn de cartas coletáveis
        st.cartaTimer -= dt;
        if (st.cartaTimer <= 0) {
          st.cartas.push({ x: W + 25, y: CHAO_Y - (Math.random() < 0.5 ? 24 : 58) });
          st.cartaTimer = 2.0 + Math.random() * 2.2;
        }

        // Mover & colisão
        const pBox = { l: 36, r: 50, t: st.y - 32, b: st.y - 2 };
        for (let i = st.obs.length - 1; i >= 0; i--) {
          const o = st.obs[i];
          o.x -= st.vel * dt;
          if (o.x + o.w < -10) { st.obs.splice(i, 1); continue; }
          if (pBox.r > o.x + 2 && pBox.l < o.x + o.w - 2 && pBox.b > o.y - o.h + 2 && pBox.t < o.y - 2) {
            st.gameover = true;
            st.gameoverTs = performance.now();
            st.rodando = false;
            const fin = Math.floor(st.score);
            if (fin > meta.best) { meta.best = fin; salvarRunner(); }
            atualizarHeader();
            if (elMsg) elMsg.textContent = `💥 Bateu em "${o.label}"! Score: ${fin} (Recorde: ${meta.best}).`;
            break;
          }
        }

        if (!st.gameover) {
          for (let i = st.cartas.length - 1; i >= 0; i--) {
            const c = st.cartas[i];
            c.x -= st.vel * dt;
            if (c.x < -15) { st.cartas.splice(i, 1); continue; }
            if (pBox.r > c.x - 8 && pBox.l < c.x + 8 && pBox.b > c.y - 10 && pBox.t < c.y + 10) {
              st.score += 50;
              st.flashes.push({ x: c.x, y: c.y - 10, txt: '+50 ★', cor: '#ffe600', vida: 0.7 });
              st.cartas.splice(i, 1);
            }
          }
        }

        for (let i = st.flashes.length - 1; i >= 0; i--) {
          st.flashes[i].y -= 28 * dt;
          st.flashes[i].vida -= dt;
          if (st.flashes[i].vida <= 0) st.flashes.splice(i, 1);
        }

        const sc10 = Math.floor(st.score / 10);
        if (sc10 !== ultimoScore10) {
          ultimoScore10 = sc10;
          atualizarHeader();
        }
      }

      desenhar();
      if (st.rodando && !st.gameover && !document.hidden) rafId = requestAnimationFrame(loop);
      else rafId = null;
    };

    const onKeyDown = (e) => {
      if (!vivo || !stageEl.offsetParent || e.repeat || ehEventoEmInput(e)) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        pular();
      }
    };
    const onVisChange = () => {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      } else if (vivo && st.rodando && !st.gameover && !rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisChange);
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pular(); });

    stageEl.textContent = '';
    elMsg = el('div', { class: 'izanagi-game-log' }, '🏃 Desvie de 503, PDFs e Captchas! [Espaço / ↑ / Clique] pula (até 2x no ar!).');
    stageEl.append(
      canvas,
      el('button', { class: 'izanagi-btn', style: 'width:100%', onclick: pular }, '⬆️ Pular / Começar (Espaço)'),
      elMsg
    );
    atualizarHeader();
    desenhar();

    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(STORAGE_RUNNER, (r) => {
          if (!vivo || (chrome.runtime && chrome.runtime.lastError)) return;
          const d = r && r[STORAGE_RUNNER];
          if (d && Number.isFinite(d.best)) meta.best = d.best;
          atualizarHeader();
          desenhar();
        });
      }
    } catch (e) {}

    return () => {
      vivo = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisChange);
      canvas.width = 0;
      canvas.height = 0;
    };
  }

  // =========================================================================
  // CANAL 04 — VELVET ROOM: 21 DO IGOR & OLHO NO SHUFFLE
  // =========================================================================
  function montarVelvetCasino(stageEl, headerExtra) {
    let vivo = true;
    const timers = new Set();
    const agendar = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        if (vivo) fn();
      }, ms);
      timers.add(id);
      return id;
    };
    const limparTimers = () => {
      for (const id of timers) clearTimeout(id);
      timers.clear();
    };

    const meta = { yen: 500, bestYen: 500, wins21: 0, bestShuffle: 0 };
    const salvarVelvet = () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ [STORAGE_VELVET]: { yen: meta.yen, bestYen: meta.bestYen, wins21: meta.wins21, bestShuffle: meta.bestShuffle } });
        }
      } catch (e) {}
    };
    const somarYen = (delta) => {
      meta.yen = Math.max(0, Math.round(meta.yen + delta));
      if (meta.yen > meta.bestYen) meta.bestYen = meta.yen;
      salvarVelvet();
    };

    let modo = '21'; // '21' | 'shuffle'

    // --- Estado do 21 do Igor ---
    const NAIPES = [
      { sym: '⚡', cor: '#ffe600' },
      { sym: '🔥', cor: '#fb923c' },
      { sym: '⚖️', cor: '#7dd3fc' },
      { sym: '🌟', cor: '#e879f9' }
    ];
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const criarBaralho = () => {
      const d = [];
      for (const n of NAIPES) for (const r of RANKS) d.push({ r, sym: n.sym, cor: n.cor });
      for (let i = d.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = d[i]; d[i] = d[j]; d[j] = tmp;
      }
      return d;
    };
    const pontosMao = (mao) => {
      let tot = 0;
      let ases = 0;
      for (const c of mao) {
        if (c.r === 'A') { tot += 11; ases++; }
        else if (c.r === 'K' || c.r === 'Q' || c.r === 'J') tot += 10;
        else tot += Number(c.r);
      }
      while (tot > 21 && ases > 0) { tot -= 10; ases--; }
      return tot;
    };

    const bj = {
      fase: 'aposta', // 'aposta' | 'jogando' | 'fim'
      aposta: 100,
      baralho: criarBaralho(),
      jogador: [],
      igor: [],
      log: '🎩 Igor: "Bem-vindo à Velvet Room. Escolha sua aposta nas Arcanas."'
    };
    const sacarCarta = () => {
      if (bj.baralho.length < 12) bj.baralho = criarBaralho();
      return bj.baralho.pop();
    };

    // --- Estado do Olho no Shuffle ---
    const shuf = {
      fase: 'pronto', // 'pronto' | 'mostrar' | 'embaralhando' | 'escolher' | 'fim'
      streak: 0,
      cartas: [], // [{ id, gold, slot }]
      escolhidaId: -1,
      velMs: 360,
      log: '✨ Acompanhe a carta dourada ★ WORLD enquanto a Velvet Room embaralha!'
    };

    const garantirSaldo = () => {
      if (meta.yen < 50 && bj.fase !== 'jogando') {
        meta.yen = 200;
        salvarVelvet();
        return '🎩 Igor renovou seu contrato com ¥ 200!';
      }
      return '';
    };

    const atualizarHeader = () => {
      headerExtra.textContent = '';
      headerExtra.append(
        el('span', { class: 'izanagi-game-pill' }, `¥ ${meta.yen}`),
        el('span', { class: 'izanagi-game-pill dim' }, modo === '21' ? `🏆 ${meta.wins21}v · Rec ¥${meta.bestYen}` : `★ Seq ${shuf.streak} · Rec ${meta.bestShuffle}`)
      );
    };

    const finalizar21 = () => {
      bj.fase = 'fim';
      const pj = pontosMao(bj.jogador);
      while (pj <= 21 && pontosMao(bj.igor) < 17) bj.igor.push(sacarCarta());
      const pi = pontosMao(bj.igor);
      const natural = pj === 21 && bj.jogador.length === 2;
      if (pj > 21) {
        bj.log = `💥 Estourou (${pj})! Igor venceu esta mão (-¥ ${bj.aposta}).`;
      } else if (pi > 21 || pj > pi) {
        const ganho = natural ? Math.round(bj.aposta * 2.5) : bj.aposta * 2;
        somarYen(ganho);
        meta.wins21++;
        salvarVelvet();
        bj.log = natural
          ? `🌟 BLACKJACK! 1 MORE! Você ganhou +¥ ${ganho - bj.aposta} (total ¥ ${meta.yen})!`
          : `✨ Vitória (${pj} vs ${pi})! +¥ ${bj.aposta} na Velvet Room!`;
      } else if (pj === pi) {
        somarYen(bj.aposta);
        bj.log = `⚖️ Empate (${pj} vs ${pi}). Aposta de ¥ ${bj.aposta} devolvida.`;
      } else {
        bj.log = `🎩 Igor venceu (${pi} vs ${pj}). -¥ ${bj.aposta}.`;
      }
      const bonus = garantirSaldo();
      if (bonus) bj.log += ' ' + bonus;
      render();
    };

    const iniciarMao21 = (valorAposta) => {
      const bonus = garantirSaldo();
      const ap = Math.min(meta.yen, Math.max(50, valorAposta));
      if (ap <= 0 || meta.yen < 50) return;
      bj.aposta = ap;
      somarYen(-ap);
      bj.jogador = [sacarCarta(), sacarCarta()];
      bj.igor = [sacarCarta(), sacarCarta()];
      bj.fase = 'jogando';
      bj.log = (bonus ? bonus + ' ' : '') + `🃏 Aposta: ¥ ${ap}. [Pedir], [Parar] ou [Dobrar 2x].`;
      if (pontosMao(bj.jogador) === 21) {
        finalizar21();
        return;
      }
      render();
    };

    const pedir21 = () => {
      if (bj.fase !== 'jogando') return;
      bj.jogador.push(sacarCarta());
      const pj = pontosMao(bj.jogador);
      if (pj >= 21) finalizar21();
      else {
        bj.log = `🃏 Você tem ${pj}. Pedir outra ou parar?`;
        render();
      }
    };

    const dobrar21 = () => {
      if (bj.fase !== 'jogando' || bj.jogador.length !== 2 || meta.yen < bj.aposta) return;
      somarYen(-bj.aposta);
      bj.aposta *= 2;
      bj.jogador.push(sacarCarta());
      finalizar21();
    };

    const iniciarShuffle = () => {
      limparTimers();
      const qtd = shuf.streak >= 3 ? 4 : 3;
      const goldIdx = Math.floor(Math.random() * qtd);
      shuf.cartas = Array.from({ length: qtd }, (_, i) => ({ id: i, gold: i === goldIdx, slot: i }));
      shuf.escolhidaId = -1;
      shuf.velMs = Math.max(150, 360 - shuf.streak * 32);
      shuf.fase = 'mostrar';
      shuf.log = `👀 Memorize a carta ★ WORLD! (Rodada ${shuf.streak + 1} · ${qtd} cartas)`;
      render();

      agendar(() => {
        shuf.fase = 'embaralhando';
        shuf.log = '🌀 Embaralhando as Arcanas… mantenha os olhos nela!';
        render();

        const totalTrocas = Math.min(12, 4 + shuf.streak * 2);
        let feitas = 0;
        let ultimoPar = '';
        const passo = () => {
          if (feitas >= totalTrocas) {
            shuf.fase = 'escolher';
            shuf.log = '🎯 Onde parou a carta ★ WORLD? Clique na carta (ou tecla 1–' + qtd + ')!';
            render();
            return;
          }
          let a = Math.floor(Math.random() * qtd);
          let b = (a + 1 + Math.floor(Math.random() * (qtd - 1))) % qtd;
          const par = a < b ? `${a}-${b}` : `${b}-${a}`;
          if (par === ultimoPar && qtd >= 3) b = (b + 1) % qtd === a ? (b + 2) % qtd : (b + 1) % qtd;
          ultimoPar = a < b ? `${a}-${b}` : `${b}-${a}`;
          const cA = shuf.cartas.find((c) => c.slot === a);
          const cB = shuf.cartas.find((c) => c.slot === b);
          if (cA && cB) { cA.slot = b; cB.slot = a; }
          feitas++;
          // Atualiza apenas a posição `left` dos cards existentes para animação CSS fluida!
          const btns = stageEl.querySelectorAll('.izanagi-shuf-slot');
          if (btns.length === shuf.cartas.length) {
            shuf.cartas.forEach((c, idxC) => {
              if (btns[idxC]) btns[idxC].style.left = `${((c.slot + 0.5) / qtd) * 100}%`;
            });
          } else {
            render();
          }
          agendar(passo, shuf.velMs);
        };
        agendar(passo, 280);
      }, 950);
    };

    const escolherShuffle = (cartaId) => {
      if (shuf.fase !== 'escolher') return;
      shuf.fase = 'fim';
      shuf.escolhidaId = cartaId;
      const carta = shuf.cartas.find((c) => c.id === cartaId);
      if (carta && carta.gold) {
        shuf.streak++;
        if (shuf.streak > meta.bestShuffle) meta.bestShuffle = shuf.streak;
        const premio = 50 * shuf.streak;
        somarYen(premio);
        shuf.log = `🌟 1 MORE! Acertou ★ WORLD! +¥ ${premio} (Sequência: ${shuf.streak}x)!`;
      } else {
        const seqAnt = shuf.streak;
        shuf.streak = 0;
        shuf.log = `💨 Era uma Shadow! A carta ★ WORLD estava em outra posição.${seqAnt ? ` Sequência encerrada em ${seqAnt}x.` : ''}`;
      }
      render();
    };

    const renderCarta21 = (c, oculta, estourou) => {
      if (oculta) return el('div', { class: 'izanagi-vlt-card back' }, '✦');
      const ehAsOuFig = c.r === 'A' || c.r === 'K' || c.r === 'Q' || c.r === 'J';
      return el('div', { class: 'izanagi-vlt-card' + (estourou ? ' bust' : (ehAsOuFig ? ' gold' : '')) },
        el('span', { style: `align-self:flex-start;color:${c.cor};font-size:10px` }, c.r),
        el('span', { style: 'font-size:15px;line-height:1' }, c.sym),
        el('span', { style: `align-self:flex-end;color:${c.cor};font-size:9px` }, c.r));
    };

    const render = () => {
      if (!vivo) return;
      atualizarHeader();
      stageEl.textContent = '';

      const tabs = el('div', { class: 'izanagi-vlt-tabs' },
        el('button', {
          class: 'izanagi-vlt-tab' + (modo === '21' ? ' ativa' : ''),
          onclick: () => { if (modo !== '21') { limparTimers(); modo = '21'; render(); } }
        }, '🂡 21 do Igor'),
        el('button', {
          class: 'izanagi-vlt-tab' + (modo === 'shuffle' ? ' ativa' : ''),
          onclick: () => { if (modo !== 'shuffle') { limparTimers(); modo = 'shuffle'; render(); } }
        }, '✨ Olho no Shuffle'));

      if (modo === '21') {
        const pj = pontosMao(bj.jogador);
        const escondeIgor = bj.fase === 'jogando';
        const piVis = escondeIgor && bj.igor.length ? pontosMao([bj.igor[0]]) + ' + ?' : (bj.igor.length ? pontosMao(bj.igor) : '—');
        const mesa = el('div', { class: 'izanagi-vlt-table' },
          el('div', { class: 'izanagi-vlt-row-lbl' }, el('span', null, '🎩 Mão do Igor'), el('span', { style: 'color:#D4AE57' }, String(piVis))),
          el('div', { class: 'izanagi-vlt-hand' },
            bj.igor.length
              ? bj.igor.map((c, i) => renderCarta21(c, escondeIgor && i === 1, !escondeIgor && pontosMao(bj.igor) > 21))
              : el('span', { class: 'jr-muted', style: 'font-size:10px' }, 'Escolha uma aposta abaixo para receber as cartas…')),
          el('div', { class: 'izanagi-vlt-row-lbl', style: 'border-top:1px solid rgba(74,114,255,0.25);padding-top:5px' },
            el('span', null, '⚡ Sua Mão'),
            el('span', { style: `color:${pj > 21 ? '#ff3b5c' : (pj === 21 ? '#ffe600' : '#4ade80')}` }, bj.jogador.length ? String(pj) : '—')),
          el('div', { class: 'izanagi-vlt-hand' },
            bj.jogador.length
              ? bj.jogador.map((c) => renderCarta21(c, false, pj > 21))
              : el('span', { class: 'jr-muted', style: 'font-size:10px' }, 'Blackjack natural paga 2,5x!')));

        const controles = bj.fase === 'jogando'
          ? el('div', { class: 'izanagi-vlt-actions' },
              el('button', { class: 'izanagi-btn', onclick: pedir21 }, '🃏 Pedir'),
              el('button', { class: 'izanagi-btn-sec', style: 'font-weight:800', onclick: finalizar21 }, '✋ Parar'),
              el('button', {
                class: 'izanagi-btn-sec',
                style: 'font-weight:800;color:#ffe600',
                disabled: bj.jogador.length !== 2 || meta.yen < bj.aposta,
                onclick: dobrar21
              }, '⚡ 2x'))
          : el('div', { class: 'izanagi-vlt-bets' },
              ...[50, 100, 250].map((v) => el('button', {
                class: 'izanagi-btn-sec',
                style: 'font-weight:800;padding:5px 4px',
                disabled: meta.yen < v,
                onclick: () => iniciarMao21(v)
              }, `¥ ${v}`)),
              el('button', {
                class: 'izanagi-btn',
                style: 'padding:5px 4px;font-size:10px',
                disabled: meta.yen < 50,
                onclick: () => iniciarMao21(meta.yen)
              }, '🔥 ALL-IN'));

        stageEl.append(tabs, mesa, controles, el('div', { class: 'izanagi-game-log' }, bj.log));
      } else {
        const qtd = shuf.cartas.length || (shuf.streak >= 3 ? 4 : 3);
        const reveladas = shuf.fase === 'mostrar' || shuf.fase === 'fim';
        const arena = el('div', { class: 'izanagi-shuf-arena' },
          shuf.cartas.length
            ? shuf.cartas.map((c) => {
                const ehMiss = shuf.fase === 'fim' && shuf.escolhidaId === c.id && !c.gold;
                const cls = 'izanagi-shuf-slot' + (reveladas ? (c.gold ? ' gold' : (ehMiss ? ' miss' : ' shadow')) : '');
                const posPct = ((c.slot + 0.5) / qtd) * 100;
                const transMs = Math.max(120, Math.round(shuf.velMs * 0.82));
                return el('button', {
                  class: cls,
                  style: `left:${posPct}%;transition:left ${transMs}ms ease-in-out,transform 0.14s ease`,
                  disabled: shuf.fase !== 'escolher',
                  onclick: () => escolherShuffle(c.id)
                },
                  reveladas
                    ? (c.gold ? [el('span', { style: 'font-size:18px' }, '★'), el('span', { style: 'font-size:8.5px' }, 'WORLD')] : [el('span', { style: 'font-size:16px' }, ehMiss ? '💥' : '👤'), el('span', { style: 'font-size:8px' }, 'SHADOW')])
                    : [el('span', { style: 'font-size:16px' }, '✦'), el('span', { style: 'font-size:8.5px' }, shuf.fase === 'escolher' ? `#${c.slot + 1}` : 'VELVET')]);
              })
            : el('div', { class: 'jr-muted', style: 'text-align:center;padding-top:24px;font-size:10.5px' }, 'Clique abaixo para embaralhar as cartas da Velvet Room!'));

        const mesaShuf = el('div', { class: 'izanagi-vlt-table' },
          el('div', { class: 'izanagi-vlt-row-lbl' },
            el('span', null, '✨ Shuffle Time'),
            el('span', { style: 'color:#ffe600' }, `Prêmio: +¥ ${50 * (shuf.streak + 1)}`)),
          arena);

        const btnAcao = el('button', {
          class: 'izanagi-btn',
          style: 'width:100%',
          disabled: shuf.fase === 'mostrar' || shuf.fase === 'embaralhando' || shuf.fase === 'escolher',
          onclick: iniciarShuffle
        }, shuf.fase === 'pronto' ? '🃏 Começar Shuffle Time' : (shuf.fase === 'fim' ? (shuf.streak > 0 ? `⚡ Próxima Rodada (${shuf.streak + 1}x)` : '↻ Jogar Novamente') : '👀 Acompanhe a carta dourada…'));

        stageEl.append(tabs, mesaShuf, btnAcao, el('div', { class: 'izanagi-game-log' }, shuf.log));
      }
    };

    const onKeyDown = (e) => {
      if (!vivo || !stageEl.offsetParent || e.repeat || ehEventoEmInput(e)) return;
      if (modo === '21') {
        if (bj.fase === 'jogando') {
          if (e.code === 'Space' || e.key === 'h' || e.key === 'H') { e.preventDefault(); pedir21(); }
          else if (e.key === 's' || e.key === 'S') { e.preventDefault(); finalizar21(); }
          else if (e.key === 'd' || e.key === 'D') { e.preventDefault(); dobrar21(); }
        } else if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          iniciarMao21(Math.min(bj.aposta || 100, meta.yen));
        }
      } else if (modo === 'shuffle') {
        if (shuf.fase === 'escolher' && /^[1-4]$/.test(e.key)) {
          const slotAlvo = Number(e.key) - 1;
          const cAlvo = shuf.cartas.find((c) => c.slot === slotAlvo);
          if (cAlvo) { e.preventDefault(); escolherShuffle(cAlvo.id); }
        } else if ((shuf.fase === 'pronto' || shuf.fase === 'fim') && (e.code === 'Space' || e.key === 'Enter')) {
          e.preventDefault();
          iniciarShuffle();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(STORAGE_VELVET, (r) => {
          if (!vivo || (chrome.runtime && chrome.runtime.lastError)) return;
          const d = r && r[STORAGE_VELVET];
          if (d) {
            if (Number.isFinite(d.yen) && d.yen >= 50) meta.yen = d.yen;
            if (Number.isFinite(d.bestYen)) meta.bestYen = Math.max(meta.yen, d.bestYen);
            if (Number.isFinite(d.wins21)) meta.wins21 = d.wins21;
            if (Number.isFinite(d.bestShuffle)) meta.bestShuffle = d.bestShuffle;
          }
          render();
        });
      }
    } catch (e) {}

    render();

    return () => {
      vivo = false;
      limparTimers();
      window.removeEventListener('keydown', onKeyDown);
    };
  }

  // =========================================================================
  // ORQUESTRADOR MIDNIGHT CHANNEL (Sorteia canal aleatório no W-A-S-D)
  // =========================================================================
  function mount(container, onClose) {
    if (!container) return null;
    if (typeof container.__izanagiGameStop === 'function') {
      try { container.__izanagiGameStop(); } catch (e) {}
    }

    let canalAtual = null;
    let destruirCanal = null;
    const headerExtra = el('div', { style: 'display:flex;align-items:center;gap:4px;flex-wrap:wrap' });
    const tituloSpan = el('span', { class: 'izanagi-section-title', style: 'margin:0' }, '📺 Midnight Channel');
    const stageEl = el('div', { style: 'display:flex;flex-direction:column;gap:7px' });

    const pararAtual = () => {
      if (typeof destruirCanal === 'function') {
        try { destruirCanal(); } catch (e) {}
        destruirCanal = null;
      }
    };
    container.__izanagiGameStop = pararAtual;

    const abrirCanal = (id) => {
      pararAtual();
      const ch = CANAIS.find((c) => c.id === id) || CANAIS[0];
      canalAtual = ch.id;
      tituloSpan.textContent = `${ch.icone} ${ch.num} · ${ch.nome}`;
      headerExtra.textContent = '';
      stageEl.textContent = '';
      if (ch.id === 'fishing') destruirCanal = montarPesca(stageEl, headerExtra);
      else if (ch.id === 'runner') destruirCanal = montarRunner(stageEl, headerExtra);
      else if (ch.id === 'velvet') destruirCanal = montarVelvetCasino(stageEl, headerExtra);
      else destruirCanal = montarRpg(stageEl, headerExtra);
    };

    const sortearCanal = () => {
      const outros = CANAIS.filter((c) => c.id !== canalAtual);
      const escolhido = outros[Math.floor(Math.random() * outros.length)] || CANAIS[0];
      abrirCanal(escolhido.id);
    };

    const proximoCanal = () => {
      const idx = CANAIS.findIndex((c) => c.id === canalAtual);
      abrirCanal(CANAIS[(idx + 1) % CANAIS.length].id);
    };

    const topo = el('div', { class: 'izanagi-banner-head' },
      tituloSpan,
      el('div', { style: 'display:flex;align-items:center;gap:4px;flex-wrap:wrap' },
        headerExtra,
        el('button', {
          class: 'izanagi-btn-sec',
          style: 'padding:1px 6px;font-size:10px',
          title: 'Trocar canal do Midnight Channel (RPG · Pesca · Corrida · Velvet)',
          onclick: proximoCanal
        }, '🔀 Canal'),
        el('button', {
          class: 'izanagi-btn-sec',
          style: 'padding:1px 6px;font-size:10px',
          title: 'Fechar minigame',
          onclick: () => {
            pararAtual();
            if (typeof onClose === 'function') onClose();
          }
        }, '✕')));

    container.textContent = '';
    container.append(topo, stageEl);
    sortearCanal();

    return {
      sortearCanal,
      abrirCanal,
      pausar: pararAtual
    };
  }

  root.IzanagiGame = { mount };
})(typeof self !== 'undefined' ? self : globalThis);
