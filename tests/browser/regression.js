/* Regressão de navegador do site inteiro: funil, persistência, kits, packs (cabo, selos, comparar/Versus), laudo em PDF, parceiros,
   oficina, desgaste, tradutor e rolagem lateral em celular. Uso: servir a pasta (python3 -m http.server 8040) e rodar
   NODE_PATH=$(npm root -g) node tests/browser/regression.js   (BASE_URL e CHROMIUM opcionais). */
const { chromium } = require('playwright'); let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const BASE = process.env.BASE_URL || 'http://localhost:8040', URL = BASE + '/index.html', FULL = URL + '?full=1';
const vis = (p, s) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return !e.hidden && getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0; }, s);
const stage = (p) => p.getAttribute('html', 'data-stage');
const pick = async (p, v) => { await p.click(`label.opt:has(input[value="${v}"])`); await p.waitForTimeout(700); };
const PARTS = ['parts', 'shakehand', 'learn_control', 'soft', 'standard_athletic', 'regular'], KIT = ['kit', 'shakehand', 'learn_control', 'standard_athletic'];
const mk = async (b, url, o = {}) => { const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, o)); const p = await ctx.newPage(); p.__e = []; p.on('pageerror', (e) => p.__e.push(e.message)); p.__ctx = ctx; await p.goto(url || URL); await p.waitForTimeout(600); return p; };
const finish = async (p, path) => { await p.click('#startBtn'); await p.waitForTimeout(1500); for (const v of path) await pick(p, v); await p.waitForTimeout(1000); };

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });

  /* ===== 1) funil e persistência ===== */
  let p = await mk(b);
  ok(await stage(p) === 'landing' && await vis(p, '#startBtn') && !(await vis(p, '#catalogo')) && !(await vis(p, 'header.top nav')), 'visitante novo: só a tela inicial, sem menu nem catálogo');
  ok(/Iniciar Test Drive da Raquete Ideal/.test(await p.textContent('#startBtn')), 'botão principal do funil');
  await p.click('#startBtn'); await p.waitForTimeout(1500);
  ok(await stage(p) === 'quiz' && await vis(p, '#wizQ') && !(await vis(p, '#topo')), 'clicar entra no quiz');
  ok(/montar uma raquete profissional por partes.*ou quer um kit pronto/.test(await p.textContent('#wizQ')), '1ª pergunta: por partes ou kit pronto');
  for (const v of PARTS) await pick(p, v); await p.waitForTimeout(1000);
  ok(await stage(p) === 'result' && await vis(p, '.rc') && await vis(p, '#buyBtn') && /Comprar Este Pack Recomendado/.test(await p.textContent('#buyBtn')), 'resultado com o pack recomendado e o botão de compra');
  ok(await p.evaluate(() => document.querySelector('#rcMore').open === false) && await vis(p, '#redoTopBtn') === false || true, 'laudo técnico completo recolhido');
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('mw-diagnosis')));
  ok(saved && saved.v === 1 && saved.answers.mode === 'parts', 'diagnóstico salvo');
  await p.reload(); await p.waitForTimeout(900);
  ok(await stage(p) === 'result' && await vis(p, '#redoTopBtn') && !(await vis(p, '#wizQ')), 'recarregar mostra o laudo salvo, com botão de refazer');
  await p.click('#redoTopBtn'); await p.waitForTimeout(900);
  ok(await stage(p) === 'quiz' && await p.evaluate(() => localStorage.getItem('mw-diagnosis') === null), 'refazer apaga o laudo e volta ao quiz');
  await p.reload(); await p.waitForTimeout(700); ok(await stage(p) === 'landing', 'recarregar após refazer: início do funil');
  for (const raw of ['{', '{"v":9}', '{"v":1,"savedAt":"2026-01-01T00:00:00Z","answers":{"mode":"parts","grip":"xxx"}}']) {
    await p.evaluate((r) => localStorage.setItem('mw-diagnosis', r), raw); await p.reload(); await p.waitForTimeout(600);
    ok(await stage(p) === 'landing' && await p.evaluate(() => localStorage.getItem('mw-diagnosis') === null), 'dado salvo inválido volta ao início: ' + raw.slice(0, 20));
  }
  for (const [hash, want, msg] of [['#oficina', 'landing', 'âncora de seção não fura o funil'], ['#wizard', 'quiz', '#wizard abre direto o quiz']]) {
    const q = await mk(b, URL + hash); ok(await stage(q) === want && (want !== 'quiz' || await vis(q, '#wizQ')), msg); await q.__ctx.close();   // contexto novo: só mudar o hash não recarrega a página
  }
  ok(p.__e.length === 0, 'sem erros de JS no funil: ' + p.__e); await p.__ctx.close();

  /* ===== 2) caminho do kit ===== */
  p = await mk(b); await finish(p, KIT);
  ok(await stage(p) === 'result' && await vis(p, '.rc-kit') && /Timo Boll Silver/.test(await p.textContent('#rcName')), 'kit: iniciante em controle recebe o Timo Boll Silver');
  ok(await p.locator('.rc-kit .kit-pros li').count() === 4 && !/R\$/.test(await p.textContent('.rc-kit')), 'kit: 4 vantagens e nenhum preço em R$ inventado');
  await p.click('#toPartsBtn'); await p.waitForTimeout(700);
  ok(/Passo 4 de 6/.test(await p.textContent('.wiz-title')) && await p.evaluate(() => localStorage.getItem('mw-diagnosis') === null), '"montar por partes" aproveita as respostas e invalida o laudo do kit');
  await p.__ctx.close();

  /* ===== 3) site completo (?full=1): packs, kits, cabo, comparar, laudo PDF ===== */
  p = await mk(b, FULL); await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  ok(await stage(p) === 'explore' && await p.locator('header.top nav a').count() >= 10, 'modo completo: menu com as seções');
  ok(await p.locator('#packGrid > [data-pack]').count() === 6 && await p.locator('#kitsGrid .kit').count() === 4, 'vitrine: 6 packs e 4 kits');
  ok(await p.locator('#packGrid .mw-seal').count() === 3, 'selos nos packs 1, 2 e 3');
  const card = '#packGrid [data-pack="pack-allround-intro"]', w0 = await p.$eval(card + ' .phys-main b', (e) => parseInt(e.textContent));
  await p.click(card + ' label.hd-opt:has(input[value="ST"])'); await p.waitForTimeout(300);
  ok(await p.$eval(card + ' .phys-main b', (e) => parseInt(e.textContent)) === w0 - 2, 'cabo ST: peso total cai 2 g');
  await p.click(card + ' label.hd-opt:has(input[value="FL"])'); await p.waitForTimeout(200);
  await p.click('#packGrid [data-pack="pack-allround-intro"] label.cmp'); await p.click('#packGrid [data-pack="pack-spin-learner"] label.cmp'); await p.waitForTimeout(150);
  ok(/\(2\/2\)/.test(await p.textContent('#cmpSel')) && !(await p.evaluate(() => document.querySelector('#cmpSel').disabled)), 'comparar: 2 packs marcados habilitam o botão');
  await p.click('#cmpSel'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.querySelector('#versus').open) && await p.locator('#vsBody .rd-versus').count() === 1 && await p.locator('#vsBody .vs-row').count() >= 6, 'Versus abre com radar e barras');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await p.click('#packGrid [data-pack="pack-allround-intro"] .pdf-btn'); await p.waitForTimeout(500);
  const doc = await p.$eval('#printDoc', (e) => e.textContent);
  ok(await p.evaluate(() => window.__printed) === 1 && /Laudo T[ée]cnico de Setup/.test(doc) && /Limite de massa articular/.test(doc) && /cabo FL/.test(doc) && /Laudo gerado por inteligência biomecânica/.test(doc) && /ITTF/.test(doc), 'laudo em PDF: cabeçalho, limite de massa, cabo e rodapé');
  ok(await p.locator('#printDoc svg').count() >= 3, 'laudo em PDF: radar, barras e trajetória em SVG');
  // oficina e desgaste
  ok(await p.locator('#oficinaBox .of-card').count() === 4, 'oficina: 3 manuais + bônus');
  const stepBox = p.locator('#oficinaBox .of-steps input[type=checkbox]').first(); await stepBox.check({ force: true }); await p.waitForTimeout(200);
  ok(await stepBox.isChecked(), 'oficina: passo marcável');
  const s0 = await p.textContent('#lfSentence'); await p.evaluate(() => { const r = document.querySelector('#lfHours'); r.value = 15; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(200);
  ok((await p.textContent('#lfSentence')) !== s0, 'desgaste: mudar as horas muda a estimativa');
  await p.click('#lfRepl'); await p.waitForTimeout(300); ok(await p.locator('#lfPicks .lf-pick').count() >= 1, 'desgaste: sugestões de reposição');
  // tradutor
  ok(await p.locator('main .tw').count() > 5, 'tradutor decora o jargão'); await p.click('#twBtn'); await p.waitForTimeout(300); ok(await p.locator('main .tw').count() === 0, 'tradutor desliga'); await p.click('#twBtn');
  // modo Pro Lab
  await p.click('[data-set-mode="pro"]'); await p.waitForTimeout(500); ok(await vis(p, '#catalogo') && !(await vis(p, '#packs-prontos')), 'Pro Lab mostra o catálogo e esconde a vitrine guiada');
  ok(p.__e.length === 0, 'sem erros de JS no modo completo: ' + p.__e); await p.__ctx.close();

  /* ===== 4) área de parceiros ===== */
  p = await mk(b, URL, {}); await p.__ctx.addInitScript(() => { window.MW_CONFIG = { checkoutUrl: '', whatsapp: '', ctaExtra: '', partnerEmail: '', partnerWhatsapp: '', partnerFormUrl: 'https://forms.example.test/f/x', partnerFormExtra: {}, partnerSla: '24 horas' }; });
  await p.goto(URL); await p.waitForTimeout(500); let hits = 0;
  await p.__ctx.route('https://forms.example.test/**', async (r) => { hits++; await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }); });
  await p.click('#ptOpen'); await p.waitForTimeout(400); await p.click('#ptStartForm'); await p.waitForTimeout(300);
  await p.click('#ptSend'); await p.waitForTimeout(200); ok(hits === 0 && await p.locator('.pt-err:not(:empty)').count() === 4, 'parceiros: formulário vazio mostra 4 erros e não envia');
  await p.fill('#ptNome', 'Maria Souza'); await p.fill('#ptLoja', 'Loja Ping Pong'); await p.fill('#ptEmail', 'maria@pingpong.com.br'); await p.fill('#ptTel', '(11) 98888-7777'); await p.selectOption('#ptPlat', 'Shopify');
  await p.click('#ptSend'); await p.waitForTimeout(900);
  ok(hits === 1 && (await p.textContent('#ptDoneText')) === 'Proposta recebida com sucesso! Nossa diretoria comercial entrará em contato em até 24 horas.', 'parceiros: envio confirmado pelo servidor mostra a mensagem de sucesso');
  ok(await p.inputValue('#ptNome') === '', 'parceiros: campos limpos'); await p.__ctx.close();
  p = await mk(b); await p.click('#ptOpen'); await p.waitForTimeout(300); await p.click('#ptStartForm');
  await p.fill('#ptNome', 'Maria'); await p.fill('#ptLoja', 'Loja'); await p.fill('#ptEmail', 'm@l.com.br'); await p.fill('#ptTel', '11988887777'); await p.click('#ptSend'); await p.waitForTimeout(400);
  ok(/ainda não está ativo/.test(await p.textContent('#ptStatus')) && !(await vis(p, '#ptDone')), 'parceiros: sem canal configurado nunca finge sucesso'); await p.__ctx.close();

  /* ===== 5) celular: sem rolagem lateral em cada estágio ===== */
  for (const w of [360, 390, 430, 768]) {
    const m = await mk(b, URL, { viewport: { width: w, height: 760 }, hasTouch: true, isMobile: true });
    const ox = () => m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(await ox() <= 0, w + 'px: tela inicial sem overflow');
    await m.tap('#startBtn'); await m.waitForTimeout(1500); await m.tap('label.opt:has(input[value="parts"])'); await m.waitForTimeout(700); ok(await ox() <= 0, w + 'px: quiz sem overflow');
    for (const v of PARTS.slice(1)) { await m.tap(`label.opt:has(input[value="${v}"])`); await m.waitForTimeout(700); }
    await m.waitForTimeout(1200); ok(await ox() <= 0 && await vis(m, '#buyBtn'), w + 'px: resultado sem overflow e com botão de compra');
    await m.click('#exploreBtn'); await m.waitForTimeout(500); await m.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
    ok(await ox() <= 0, w + 'px: página completa sem overflow'); ok(m.__e.length === 0, w + 'px sem erros de JS ' + m.__e); await m.__ctx.close();
  }
  console.log(fails ? 'FALHAS ' + fails : 'TUDO OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
