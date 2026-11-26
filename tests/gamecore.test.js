const test = require('node:test'), assert = require('node:assert/strict');
const G = require('../js/gamecore.js');
const fake = (init) => { const m = { ...(init || {}) }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };

test('rodadas do torneio: a última pergunta é sempre a Grande Final', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => G.roundName(i, 6)), ['Qualificatória', 'Fase de Grupos', 'Oitavas de Final', 'Quartas de Final', 'Semifinal', 'Grande Final']);
  assert.deepEqual([0, 1, 2, 3].map((i) => G.roundName(i, 4)), ['Oitavas de Final', 'Quartas de Final', 'Semifinal', 'Grande Final']);
  assert.equal(G.roundName(9, 4), 'Grande Final'); assert.equal(G.roundName(0, 99), 'Qualificatória'); assert.equal(G.roundName(0, 1), 'Grande Final');
});
test('níveis e progresso até o próximo', () => {
  assert.equal(G.levelFor(0).n, 1); assert.equal(G.levelFor(59).n, 1); assert.equal(G.levelFor(60).n, 2);
  const l = G.levelFor(100); assert.deepEqual([l.n, l.name, l.next, l.pct], [2, 'Amador', 140, 50]);
  assert.equal(G.levelFor(1150).n, 8); assert.equal(G.levelFor(1150).max, true); assert.equal(G.levelFor(99999).pct, 100);
  assert.equal(G.levelFor(-5).n, 1);
  for (let i = 1; i < G.LEVELS.length; i++) assert.ok(G.LEVELS[i].xp > G.LEVELS[i - 1].xp, 'limiares crescentes');
});
test('XP: soma, avisa subida de nível e ignora valores negativos', () => {
  const st = G.createState(); let r = G.addXp(st, 50); assert.equal(r.levelUp, false); r = G.addXp(st, 20); assert.equal(r.levelUp, true); assert.equal(r.level.n, 2);
  assert.equal(G.addXp(st, -999).gained, 0); assert.equal(st.xp, 70);
});
test('troféus: desbloqueia uma única vez, dá XP, tem tudo o que a lista promete', () => {
  const st = G.createState(), now = new Date('2026-11-26T10:00:00Z');
  const a = G.award(st, 'champion', now); assert.equal(a.unlocked, true); assert.equal(st.xp, 100); assert.equal(st.ach.champion, '2026-11-26T10:00:00.000Z');
  assert.equal(G.award(st, 'champion').unlocked, false); assert.equal(st.xp, 100); assert.equal(G.award(st, 'inventado').unlocked, false);
  assert.equal(G.count(st), 1);
  assert.deepEqual(G.ACH_ORDER.slice().sort(), Object.keys(G.ACH).sort());
  for (const k of G.ACH_ORDER) { const t = G.ACH[k]; assert.ok(t.icon && t.name && t.desc && t.xp > 0, k); }
});
test('persistência: ida e volta, e tolerante a lixo, versão errada e armazenamento quebrado', () => {
  const s = fake(), st = G.createState(); st.xp = 130; st.name = 'Maria'; G.award(st, 'first_serve');
  assert.equal(G.save(s, st), true); const back = G.load(s); assert.equal(back.xp, st.xp); assert.equal(back.name, 'Maria'); assert.ok(back.ach.first_serve);
  for (const raw of ['{', 'null', '{"v":9,"xp":5}', '[]']) assert.deepEqual(G.load(fake({ 'mw-game': raw })), G.createState(), raw);
  const evil = G.sanitize({ v: 1, xp: -50, name: '<img onerror=x>  Ana\n', ach: { champion: '2026-01-01', inventado: 'x', first_serve: 5 }, best: { rally: 'a' } });
  assert.equal(evil.xp, 0); assert.ok(!/[<>\n]/.test(evil.name)); assert.match(evil.name, /Ana$/);
  assert.deepEqual(Object.keys(evil.ach), ['champion']); assert.equal(evil.best.rally, 0);
  const boom = { getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } }; assert.deepEqual(G.load(boom), G.createState()); assert.equal(G.save(boom, st), false); G.clear(boom);
  const c = fake({ 'mw-game': '{}' }); G.clear(c); assert.deepEqual(c.m, {});
});
test('comentarista tem fala para toda opção do quiz e um reserva', () => {
  const opts = { mode: ['parts', 'kit'], grip: ['shakehand', 'penhold_rpb', 'penhold_classic'], goal: ['learn_control', 'spin_attacker', 'close_blocker', 'competitive_step'],
    touch: ['soft', 'balanced', 'crisp'], body: ['light_safe', 'standard_athletic'], freq: ['casual', 'regular', 'intense'] };
  for (const [k, vs] of Object.entries(opts)) for (const v of vs) assert.ok(G.commentary(k, v).length > 20 && !/^Boa escolha/.test(G.commentary(k, v)), k + ':' + v);
  assert.match(G.commentary('x', 'y'), /Boa escolha/);
});
test('carta de atleta: tier pelo nível, arquétipo pelo objetivo, números só do perfil editorial', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(G.tierFor), ['bronze', 'bronze', 'prata', 'prata', 'ouro', 'ouro', 'lenda', 'lenda']);
  const pack = { kind: 'pack', nome: 'Pack 1', blade: 'Stiga Allround Classic', fh: 'Xiom Vega Intro', bh: 'Xiom Vega Intro', metrics: { speed: 68, spin: 82, control: 98, dwell: 94, throwAngleBar: 70 } };
  const c = G.cardModel({ name: ' maria ', xp: 160, answers: { goal: 'spin_attacker', grip: 'shakehand' }, item: pack });
  assert.equal(c.name, 'MARIA'); assert.equal(c.tier, 'prata'); assert.equal(c.archetype.title, 'O Looper'); assert.equal(c.ovr, 82);
  assert.deepEqual(c.stats.map((s) => s.label), ['VEL', 'EFE', 'CTR', 'RET', 'ARC']); assert.equal(c.lines.length, 3);
  const kit = G.cardModel({ xp: 0, answers: {}, item: { kind: 'kit', nome: 'Kit X', blade: '5 camadas', fh: 'Borracha', tags: ['ready'] } });
  assert.equal(kit.stats, null); assert.equal(kit.ovr, null); assert.equal(kit.name, 'ATLETA'); assert.equal(kit.archetype.title, 'O Estreante');
  assert.equal(G.cardModel({ xp: 0, item: { metrics: { speed: 500, spin: -5 } } }).stats[0].v, 99);
  assert.match(G.shareText(c, 'https://x.com'), /MARIA · O Looper \(PRATA\)[\s\S]*Pack 1[\s\S]*82\/99[\s\S]*https:\/\/x\.com/);
});
test('placar do quiz: você pontua a cada resposta e as dúvidas ficam em zero', () => {
  assert.deepEqual(G.scoreboard(3, 6), { you: 3, doubts: 0, total: 6 }); assert.deepEqual(G.scoreboard(9, 4), { you: 4, doubts: 0, total: 4 }); assert.equal(G.scoreboard(-1, 4).you, 0);
});
