/* Núcleo do jogo "Mundial de Tênis de Mesa" (UMD, sem DOM, determinístico): níveis, XP, troféus, rodadas, comentários e carta de atleta.
   Tudo aqui é lógica pura e testável. O progresso fica só no navegador (chave `mw-game`), nunca sai do aparelho.
   Os números da carta vêm do perfil EDITORIAL do setup (0–100), nunca de medições do jogador. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MasterWangGame = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var KEY = 'mw-game', VERSION = 1;

  var LEVELS = [
    { n: 1, name: 'Iniciante', xp: 0 }, { n: 2, name: 'Amador', xp: 60 }, { n: 3, name: 'Clube', xp: 140 }, { n: 4, name: 'Estadual', xp: 250 },
    { n: 5, name: 'Nacional', xp: 400 }, { n: 6, name: 'Seleção', xp: 600 }, { n: 7, name: 'Mundial', xp: 850 }, { n: 8, name: 'Lenda', xp: 1150 }];

  var ACH = {
    first_serve: { icon: '🏓', name: 'Primeiro Saque', desc: 'Entrou na quadra e iniciou o Test Drive.', xp: 20 },
    round_robin: { icon: '🔥', name: 'Aquecido', desc: 'Respondeu 3 perguntas seguidas.', xp: 15 },
    champion: { icon: '🏆', name: 'Setup de Campeão', desc: 'Concluiu o diagnóstico e recebeu o laudo.', xp: 100 },
    ace: { icon: '⚡', name: 'Ace!', desc: 'Concluiu o diagnóstico em menos de 90 segundos.', xp: 50 },
    player_card: { icon: '🃏', name: 'Carta de Atleta', desc: 'Batizou o atleta ou compartilhou a carta.', xp: 30 },
    scientist: { icon: '🧪', name: 'Cientista de Bancada', desc: 'Abriu o Pro Lab.', xp: 20 },
    mechanic: { icon: '🛠️', name: 'Mecânico de Bancada', desc: 'Marcou um passo da Oficina.', xp: 20 },
    duel: { icon: '⚔️', name: 'Duelo de Raquetes', desc: 'Comparou dois packs no Versus.', xp: 30 },
    wear: { icon: '⏱️', name: 'Hora da Troca', desc: 'Usou a calculadora de desgaste.', xp: 20 },
    warmup: { icon: '🎮', name: 'Aquecimento', desc: 'Fez 5 devoluções no rally de aquecimento.', xp: 40 },
    rally20: { icon: '🌪️', name: 'Rally de 20', desc: 'Fez 20 devoluções seguidas no rally.', xp: 80 },
    secret: { icon: '🔮', name: 'Código Secreto', desc: 'Descobriu o código dos campeões.', xp: 100 }
  };
  var ACH_ORDER = ['first_serve', 'round_robin', 'champion', 'ace', 'player_card', 'scientist', 'mechanic', 'duel', 'wear', 'warmup', 'rally20', 'secret'];

  // rodadas do torneio: o fim do quiz é sempre a Grande Final
  var ROUND_LIST = ['Qualificatória', 'Fase de Grupos', 'Oitavas de Final', 'Quartas de Final', 'Semifinal', 'Grande Final'];
  function roundName(index, total) {
    var t = Math.max(1, Math.min(ROUND_LIST.length, total | 0)), i = Math.max(0, Math.min(t - 1, index | 0));
    return ROUND_LIST[ROUND_LIST.length - t + i];
  }

  /* ---------- nível e XP ---------- */
  function levelFor(xp) {
    xp = Math.max(0, xp | 0); var cur = LEVELS[0], i;
    for (i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) cur = LEVELS[i];
    var next = LEVELS[cur.n] || null, span = next ? next.xp - cur.xp : 1, into = next ? xp - cur.xp : 1;
    return { n: cur.n, name: cur.name, xp: xp, next: next ? next.xp : null, nextName: next ? next.name : null, pct: next ? Math.round(into / span * 100) : 100, max: !next };
  }
  function tierFor(level) { return level >= 7 ? 'lenda' : level >= 5 ? 'ouro' : level >= 3 ? 'prata' : 'bronze'; }
  var TIER_LABEL = { bronze: 'BRONZE', prata: 'PRATA', ouro: 'OURO', lenda: 'LENDA' };

  /* ---------- estado e persistência ---------- */
  function createState() { return { v: VERSION, xp: 0, ach: {}, name: '', best: { rally: 0 }, runs: 0 }; }
  function sanitize(o) {
    var s = createState(); if (!o || typeof o !== 'object') return s;
    s.xp = Math.max(0, Math.min(99999, +o.xp | 0));
    if (o.ach && typeof o.ach === 'object') Object.keys(o.ach).forEach(function (k) { if (ACH[k] && typeof o.ach[k] === 'string') s.ach[k] = o.ach[k].slice(0, 30); });
    s.name = typeof o.name === 'string' ? o.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 24) : '';
    s.best.rally = Math.max(0, Math.min(9999, (o.best && +o.best.rally) | 0)); s.runs = Math.max(0, Math.min(9999, +o.runs | 0));
    return s;
  }
  function load(storage) { try { var raw = storage && storage.getItem(KEY); if (!raw) return createState(); var o = JSON.parse(raw); return o && o.v === VERSION ? sanitize(o) : createState(); } catch (e) { return createState(); } }
  function save(storage, st) { try { storage.setItem(KEY, JSON.stringify(sanitize(st))); return true; } catch (e) { return false; } }
  function clear(storage) { try { if (storage) storage.removeItem(KEY); } catch (e) { /* ignora */ } }

  /** Soma XP e devolve {gained, levelUp, level}. Muta o estado. */
  function addXp(st, n) {
    var before = levelFor(st.xp).n; st.xp = Math.min(99999, st.xp + Math.max(0, n | 0));
    var after = levelFor(st.xp); return { gained: Math.max(0, n | 0), levelUp: after.n > before, level: after };
  }
  /** Desbloqueia um troféu uma única vez. {unlocked, ach, xp:{...}}. */
  function award(st, id, now) {
    var a = ACH[id]; if (!a || st.ach[id]) return { unlocked: false };
    st.ach[id] = (now || new Date()).toISOString();
    var r = addXp(st, a.xp); return { unlocked: true, id: id, ach: a, xp: r };
  }
  function count(st) { return Object.keys(st.ach).length; }

  /* ---------- comentarista (Mestre Wang) ---------- */
  var SAY = {
    mode: { parts: 'Montagem sob medida: o caminho de quem leva o material a sério!', kit: 'Tira da caixa e joga: eficiência de campeão, sem perder tempo na bancada!' },
    grip: { shakehand: 'Clássica! A empunhadura mais comum nas mesas do mundo todo.', penhold_rpb: 'Caneta moderna: ataque dos dois lados usando o verso da raquete!', penhold_classic: 'Caneta tradicional: tradição e toque refinado no forehand!' },
    goal: { learn_control: 'Base sólida primeiro: quem controla a bola vence a maratona.', spin_attacker: 'Topspin na veia! Hora de colocar efeito em cada bola.', close_blocker: 'Colado na mesa, de olho no ritmo: o bloqueador que incomoda!', competitive_step: 'Primeiro torneio no radar! Vamos montar um equipamento à altura.' },
    touch: { soft: 'Toque macio: a bola "abraça" a borracha e você ganha tempo.', balanced: 'Equilíbrio: sensação nítida sem perder o controle.', crisp: 'Firme e direto: resposta seca para definir o ponto!' },
    body: { light_safe: 'Leve e protegido: punho, cotovelo e ombro agradecem.', standard_athletic: 'Peso padrão: mais estabilidade e peso de bola.' },
    freq: { casual: 'Jogo por prazer: um material tolerante faz toda a diferença.', regular: 'Treino regular: é assim que a evolução aparece.', intense: 'Rotina de atleta! O equipamento precisa acompanhar o ritmo.' }
  };
  function commentary(key, value) { return (SAY[key] && SAY[key][value]) || 'Boa escolha! Mais um ponto na partida.'; }

  /* ---------- carta de atleta ---------- */
  var ARCH = { learn_control: ['O Construtor', '🧱'], spin_attacker: ['O Looper', '🌪️'], close_blocker: ['A Muralha', '🛡️'], competitive_step: ['O Competidor', '🏁'] };
  var GRIPTXT = { shakehand: 'Clássica', penhold_rpb: 'Caneta RPB', penhold_classic: 'Caneta 1 lado' };
  function archetype(answers) { var a = ARCH[answers && answers.goal] || ['O Estreante', '🏓']; return { title: a[0], emoji: a[1], grip: GRIPTXT[answers && answers.grip] || 'Clássica' }; }
  var STAT_LABEL = [['speed', 'VEL'], ['spin', 'EFE'], ['control', 'CTR'], ['dwell', 'RET'], ['throwAngleBar', 'ARC']];
  /** Modelo da carta. `item`: {kind:'pack'|'kit', nome, blade, fh, bh, metrics?, tags?}. Kit não tem métricas: a carta mostra o equipamento, sem números. */
  function cardModel(o) {
    var name = (o.name || '').trim() || 'ATLETA', lvl = levelFor(o.xp || 0), it = o.item || {}, a = archetype(o.answers || {});
    var stats = null;
    if (it.metrics) stats = STAT_LABEL.map(function (p) { return { k: p[0], label: p[1], v: Math.max(0, Math.min(99, Math.round(+it.metrics[p[0]] || 0))) }; });
    var ovr = stats ? Math.round(stats.reduce(function (s, x) { return s + x.v; }, 0) / stats.length) : null;
    return { name: name.toUpperCase(), tier: tierFor(lvl.n), tierLabel: TIER_LABEL[tierFor(lvl.n)], level: lvl.n, levelName: lvl.name, archetype: a, ovr: ovr, stats: stats, kind: it.kind || 'pack',
      setup: it.nome || '', lines: [['LÂMINA', it.blade || ''], ['FOREHAND', it.fh || ''], ['BACKHAND', it.bh || '']].filter(function (l) { return l[1]; }), tags: it.tags || [] };
  }
  function shareText(c, url) {
    return '🏓 ' + c.name + ' · ' + c.archetype.title + ' (' + c.tierLabel + ')\nSetup de campeão: ' + c.setup + (c.ovr ? '\nPerfil do setup: ' + c.ovr + '/99' : '') + '\nMonte o seu no Guia da Raquete' + (url ? ': ' + url : '.');
  }
  /** Placar do quiz: você pontua a cada resposta; as "dúvidas" ficam em zero. */
  function scoreboard(answered, total) { return { you: Math.max(0, Math.min(total | 0, answered | 0)), doubts: 0, total: total | 0 }; }

  return { KEY: KEY, VERSION: VERSION, LEVELS: LEVELS, ACH: ACH, ACH_ORDER: ACH_ORDER, ROUND_LIST: ROUND_LIST, TIER_LABEL: TIER_LABEL,
    roundName: roundName, levelFor: levelFor, tierFor: tierFor, createState: createState, sanitize: sanitize, load: load, save: save, clear: clear,
    addXp: addXp, award: award, count: count, commentary: commentary, archetype: archetype, cardModel: cardModel, shareText: shareText, scoreboard: scoreboard };
});
