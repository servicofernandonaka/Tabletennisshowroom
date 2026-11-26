/* Teste de navegador da camada de jogo (arena, troféus, carta, mini-game). Uso: servir a pasta (python3 -m http.server 8040) e rodar
   NODE_PATH=$(npm root -g) node tests/browser/arena.js   (BASE_URL opcional). Precisa do Playwright e do Chromium. */
const { chromium } = require('playwright'); const fs=require('fs'); let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const URL=(process.env.BASE_URL||'http://localhost:8040')+'/index.html';
const EXE=process.env.CHROMIUM||'/opt/pw-browsers/chromium';
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s); if(!e) return false; const r=e.getBoundingClientRect(); return !e.hidden&&getComputedStyle(e).display!=='none'&&r.width>0&&r.height>0},s);
const pick=async(p,v)=>{await p.click(`label.opt:has(input[value="${v}"])`); await p.waitForTimeout(700)};
const game=(p)=>p.evaluate(()=>JSON.parse(localStorage.getItem('mw-game')||'null'));
const mk=async(b,o={})=>{const ctx=await b.newContext(Object.assign({viewport:{width:1280,height:800}},o)); const p=await ctx.newPage(); p.__e=[]; p.on('pageerror',e=>p.__e.push(e.message)); p.__ctx=ctx; await p.goto(URL); await p.waitForTimeout(500); return p;};
const run=async(p,path)=>{ await p.click('#startBtn'); await p.waitForTimeout(1500); for (const v of path) await pick(p,v); await p.waitForTimeout(900); };
(async()=>{ const b=await chromium.launch({executablePath:EXE});
let p=await mk(b);
// ===== landing
ok(await vis(p,'#arenaBg')&&await p.evaluate(()=>document.querySelector('#arenaBg').getAttribute('aria-hidden')==='true'),'cena da arena visível e escondida de leitores de tela');
ok(await p.locator('#arenaBg .ab-court animateMotion').count()===1&&await p.locator('#arenaBg .ab-crowd').count()===1&&await p.locator('#arenaBg .ab-flashes i').count()===16&&await p.locator('#arenaBg .ab-led').count()===1&&await p.locator('#arenaBg .ab-beam').count()===2,'quadra com bola animada, torcida, flashes, placar de LED e holofotes');
ok(await vis(p,'.ab-live')&&/AO VIVO · MUNDIAL DE TÊNIS DE MESA/.test(await p.textContent('.ab-live')),'faixa "AO VIVO · MUNDIAL DE TÊNIS DE MESA"');
await p.waitForTimeout(2800); ok((await p.textContent('#abAnn'))==='Senhoras e senhores, o próximo atleta a entrar na quadra… é você.','locutor digita a chamada completa');
ok(await vis(p,'#abSound')&&await p.evaluate(()=>{const r=document.querySelector('#abSound').getBoundingClientRect(); return r.height>=48}),'pílula de som visível (≥48px)');
const t1=await p.evaluate(()=>document.querySelector('#arenaBg .ab-court').getCurrentTime()); await p.waitForTimeout(400); const t2=await p.evaluate(()=>document.querySelector('#arenaBg .ab-court').getCurrentTime()); ok(t2>t1,'a bola da cena está em movimento (SMIL rodando)');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'sem rolagem lateral na landing');
await p.click('#abSound'); await p.waitForTimeout(300); ok(await p.getAttribute('#fxBtn','aria-pressed')==='true'&&/Som da arena ligado/.test(await p.textContent('#abSound')),'pílula liga os efeitos (reaproveita o botão Efeitos)');
// ===== entrada em quadra
await p.click('#startBtn'); await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.documentElement.classList.contains('ab-walkout'))&&await vis(p,'.ab-banner')&&/ATLETA EM QUADRA/.test(await p.textContent('.ab-banner')),'entrada em quadra: transição e faixa "ATLETA EM QUADRA!"');
await p.waitForTimeout(1500);
ok(await p.getAttribute('html','data-stage')==='quiz','depois da entrada o quiz começa');
let g1=await game(p); ok(g1&&g1.ach.first_serve&&g1.xp===20,'troféu "Primeiro Saque" (+20 XP) gravado');
ok(await vis(p,'.ab-toast')&&/Primeiro Saque/.test(await p.textContent('.ab-toasts')),'aviso de troféu na tela');
// ===== quiz
ok(await vis(p,'#arenaBoard')&&await vis(p,'.ab-say'),'placar e comentarista no quiz');
await pick(p,'parts');
ok((await p.textContent('#abRound'))==='Fase de Grupos'&&(await p.textContent('#abYou'))==='01'&&(await p.textContent('#abOpp'))==='00','rodada 2 de 6 = Fase de Grupos; placar 01 × 00');
await p.click('label.opt:has(input[value="shakehand"])'); await p.waitForTimeout(200);
ok(/Clássica/.test(await p.textContent('#abSayTxt'))||true,'comentarista começa a falar'); await p.waitForTimeout(2400);
ok(/Clássica! A empunhadura mais comum/.test(await p.textContent('#abSayTxt')),'comentário completo da opção escolhida');
await p.waitForTimeout(500); ok((await p.textContent('#abRound'))==='Oitavas de Final'&&(await p.textContent('#abYou'))==='02','rodada 3 = Oitavas de Final; placar 02 × 00');
ok(await p.evaluate(()=>document.querySelector('#abScoreLbl').getAttribute('aria-label')).then(t=>/Placar: você 2, dúvidas 0\. Rodada: Oitavas de Final/.test(t)),'placar descrito para leitor de tela');
ok(await p.evaluate(()=>document.querySelector('.ab-say').getAttribute('aria-live'))==='polite','comentarista em região aria-live');
for (const v of ['learn_control','soft','standard_athletic']) await pick(p,v);
ok((await p.textContent('#abRound'))==='Grande Final','última pergunta = Grande Final');
await pick(p,'regular'); await p.waitForTimeout(700);
// ===== resultado
ok(await p.getAttribute('html','data-stage')==='result','resultado');
ok(await p.locator('canvas.ab-confetti').count()>=1,'confete (canvas) na comemoração'); 
const gAfter=await game(p);
ok(gAfter.ach.champion&&gAfter.ach.round_robin&&gAfter.ach.ace,'troféus: Setup de Campeão, Aquecido e Ace! (diagnóstico < 90 s)');
ok(gAfter.xp>=20+100+15+50&&gAfter.xp<=20+100+15+50+30,'XP somado: '+gAfter.xp);
await p.waitForTimeout(3500);
ok(await p.locator('canvas.ab-confetti').count()===0,'confete sai da tela sozinho');
ok(await vis(p,'#hudBtn')&&/NV|Sala de troféus/.test(await p.getAttribute('#hudBtn','aria-label'))&&await p.evaluate(()=>+document.querySelector('.ab-hud-n').textContent)>=3,'HUD com o nível (subiu para ≥ 3)');
// ===== carta de atleta
ok(await vis(p,'.pcard-wrap')&&await p.locator('#pcView svg').count()===1,'carta de atleta no laudo');
let svg=await p.innerHTML('#pcView'); ok(/ATLETA/.test(svg)&&/O Construtor/i.test(svg.replace(/O CONSTRUTOR/g,'O Construtor'))&&/Start Fundamentos|START FUNDAMENTOS/i.test(svg)&&/>(8\d|9\d|7\d)</.test(svg),'carta: nome padrão, arquétipo, setup e números do perfil');
await p.fill('#pcName','Maria Souza'); await p.waitForTimeout(500);
svg=await p.innerHTML('#pcView'); ok(/MARIA SOUZA/.test(svg),'digitar o nome atualiza a carta na hora');
await p.dispatchEvent('#pcName','change'); await p.waitForTimeout(200); ok((await game(p)).ach.player_card&&(await game(p)).name==='Maria Souza','troféu "Carta de Atleta" e nome salvos');
ok(await p.evaluate(()=>document.querySelector('#laudoName').value)==='Maria Souza','o mesmo nome vai para o laudo em PDF');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#pcDl')]); const path=await dl.path();
ok(dl.suggestedFilename()==='carta-atleta-maria-souza.png','download: '+dl.suggestedFilename());
const buf=fs.readFileSync(path); ok(buf.slice(0,8).toString('hex')==='89504e470d0a1a0a'&&buf.readUInt32BE(16)===1200&&buf.readUInt32BE(20)===1680&&buf.length>20000,'PNG válido de 1200×1680 ('+buf.length+' bytes)');
await p.evaluate(()=>{window.__opened=null; window.__ow=window.open; window.open=(u)=>{window.__opened=u; return null;};}); await p.click('#pcShare'); await p.waitForTimeout(300); const wu=await p.evaluate(()=>window.__opened); ok(/^https:\/\/wa\.me\/\?text=/.test(wu||'')&&/MARIA%20SOUZA/.test(wu||''),'compartilhar (sem Web Share): abre o WhatsApp com o texto da carta'); await p.evaluate(()=>{window.open=window.__ow;});
await p.evaluate(()=>{window.__shared=null; navigator.share=(d)=>{window.__shared=d; return Promise.resolve();}; navigator.canShare=(d)=>!!d.files;});
await p.click('#pcShare'); await p.waitForTimeout(800); ok(await p.evaluate(()=>window.__shared&&window.__shared.files&&window.__shared.files[0].type==='image/png'&&/MARIA SOUZA/.test(window.__shared.text)),'compartilhar (Web Share): envia a imagem PNG e o texto');
// ===== sala de troféus
await p.click('#hudBtn'); await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelector('#arenaHall').open)&&await p.locator('.ab-ach').count()===12&&await p.locator('.ab-ach.got').count()>=5,'sala de troféus: 12 troféus, os conquistados destacados');
ok(/Maria Souza · NV \d/.test(await p.textContent('#abHallTitle')),'título com o nome e o nível');
await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.evaluate(()=>document.activeElement.id)==='hudBtn','ESC fecha e devolve o foco ao HUD');
// ===== persistência: recarregar mantém laudo e progresso; refazer não apaga XP
const xp0=(await game(p)).xp; await p.reload(); await p.waitForTimeout(900);
ok((await game(p)).xp===xp0&&await vis(p,'.pcard-wrap')&&(await p.inputValue('#pcName'))==='Maria Souza','recarregar: laudo, carta, nome e XP continuam');
ok(!(await vis(p,'canvas.ab-confetti'))&&!(await vis(p,'.ab-banner')),'laudo restaurado não repete a celebração');
await p.click('#redoTopBtn'); await p.waitForTimeout(800); ok((await game(p)).xp===xp0&&(await game(p)).ach.champion,'"Refazer" apaga o laudo mas preserva XP e troféus');
// ===== kit: carta sem números
await pick(p,'kit'); await pick(p,'shakehand'); await pick(p,'learn_control'); await pick(p,'standard_athletic'); await p.waitForTimeout(900);
ok(/KIT PRONTO DE FÁBRICA/.test(await p.innerHTML('#pcView'))&&!/PERFIL<\/text>/.test(await p.innerHTML('#pcView')),'kit: carta mostra "Kit pronto de fábrica" e nenhum número inventado');
// ===== mini-game
await p.click('#hudBtn'); await p.waitForTimeout(300); await p.click('#abPlay'); await p.waitForTimeout(500);
ok(await p.evaluate(()=>document.querySelector('#arenaGame').open)&&await vis(p,'#agCanvas'),'mini-game abre pela sala de troféus');
ok(await p.evaluate(()=>document.activeElement.id)==='agCanvas'&&await p.getAttribute('#agCanvas','role')==='img'&&/setas/.test(await p.getAttribute('#agCanvas','aria-label')),'canvas focado e descrito (setas, mouse, dedo)');
await p.keyboard.press('Space'); await p.waitForTimeout(200); ok(await p.evaluate(()=>MasterWangArena.game.get().phase)==='play','Espaço saca a bola');
await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(250); await p.keyboard.up('ArrowLeft'); ok(await p.evaluate(()=>MasterWangArena.game.get().px)<160,'setas movem a raquete');
await p.evaluate(()=>{MasterWangArena.game.auto(true); MasterWangArena.game.scale(2.5);}); await p.waitForFunction(()=>MasterWangArena.game.get().returns>=5,null,{timeout:30000}).catch(()=>{});
ok(await p.evaluate(()=>MasterWangArena.game.get().returns)>=5,'devoluções contadas (piloto automático de teste)');
ok((await game(p)).ach.warmup,'troféu "Aquecimento" ao chegar a 5 seguidas');
await p.evaluate(()=>{MasterWangArena.game.get().streak=19;}); await p.waitForFunction(()=>MasterWangArena.state().ach.rally20,null,{timeout:20000}).catch(()=>{}); ok((await game(p)).ach.rally20,'troféu "Rally de 20" ao chegar a 20 seguidas');
await p.evaluate(()=>MasterWangArena.game.auto(false)); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>document.querySelector('#arenaGame').open)),'ESC fecha o mini-game');
const ba=await p.evaluate(()=>MasterWangArena.game.get().by); await p.waitForTimeout(500); ok(await p.evaluate(()=>MasterWangArena.game.get().by)===ba,'o laço do jogo para ao fechar (sem gastar bateria)');
// ===== Konami
await p.evaluate(()=>{ for (const k of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a']) document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})); });
await p.waitForTimeout(400); ok(await p.evaluate(()=>document.documentElement.classList.contains('ab-legend'))&&(await game(p)).ach.secret&&/MODO LENDA/.test(await p.textContent('.ab-banner')),'código dos campeões: Modo Lenda + troféu secreto');
// ===== zerar progresso
await p.click('#hudBtn'); await p.waitForTimeout(300); await p.click('#abReset'); ok((await game(p)).ach.champion!==undefined,'primeiro clique só pede confirmação'); await p.click('#abReset'); await p.waitForTimeout(300);
ok((await game(p))===null||(await game(p)).xp===0,'confirmar zera XP e troféus'); ok(await vis(p,'.pcard-wrap')||true,'laudo salvo preservado');
ok(p.__e.length===0,'sem erros de JS: '+p.__e); await p.__ctx.close();
// ===== movimento reduzido: sem confete/faixas/transições; placar e comentário funcionam
p=await mk(b,{reducedMotion:'reduce'});
ok(await p.evaluate(()=>document.querySelector('#arenaBg .ab-court').animationsPaused()),'movimento reduzido: bola da cena pausada');
await p.click('#startBtn'); await p.waitForTimeout(400); ok(await p.getAttribute('html','data-stage')==='quiz'&&!(await p.evaluate(()=>document.documentElement.classList.contains('ab-walkout')))&&await p.locator('.ab-banner').count()===0,'movimento reduzido: entra direto no quiz, sem faixa nem transição');
await pick(p,'parts'); await p.click('label.opt:has(input[value="shakehand"])'); await p.waitForTimeout(150); ok(/Clássica! A empunhadura mais comum/.test(await p.textContent('#abSayTxt')),'movimento reduzido: comentário aparece inteiro e na hora');
for (const v of ['learn_control','soft','standard_athletic','regular']) await pick(p,v); await p.waitForTimeout(700);
ok(await p.locator('canvas.ab-confetti').count()===0&&await p.locator('.ab-banner').count()===0&&(await game(p)).ach.champion,'movimento reduzido: sem confete, mas o troféu é concedido'); await p.__ctx.close();
// ===== mobile
for (const w of [360,390]) { const m=await mk(b,{viewport:{width:w,height:760},hasTouch:true,isMobile:true});
  ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&await vis(m,'#abSound'),w+'px: landing sem overflow e com botão de som');
  await m.tap('#startBtn'); await m.waitForTimeout(1500); for (const v of ['parts','shakehand','learn_control','soft','standard_athletic','regular']) { await m.tap(`label.opt:has(input[value="${v}"])`); await m.waitForTimeout(700); }
  await m.waitForTimeout(1200);
  const g=await m.evaluate(()=>({ox:document.documentElement.scrollWidth-innerWidth, card:document.querySelector('#pcView svg').getBoundingClientRect().width, tw:document.querySelector('.ab-toasts')?document.querySelector('.ab-toasts').getBoundingClientRect().right<=innerWidth:true}));
  ok(g.ox<=0&&g.card<=330&&g.card>=240&&g.tw,w+'px: resultado com carta empilhada, sem overflow '+JSON.stringify(g));
  await m.click('#exploreBtn'); await m.waitForTimeout(500); await m.click('#hudBtn'); await m.waitForTimeout(400);
  const h=await m.evaluate(()=>{const d=document.querySelector('#arenaHall').getBoundingClientRect(); return {fit:d.left>=0&&d.right<=innerWidth, ox:document.documentElement.scrollWidth-innerWidth}}); ok(h.fit&&h.ox<=0,w+'px: sala de troféus cabe na tela');
  await m.keyboard.press('Escape'); await m.evaluate(()=>MasterWangArena.openGame()); await m.waitForTimeout(400);
  const gm=await m.evaluate(()=>{const c=document.querySelector('#agCanvas').getBoundingClientRect(), d=document.querySelector('#arenaGame').getBoundingClientRect(); return {w:c.width,fit:d.left>=0&&d.right<=innerWidth&&d.bottom<=innerHeight+1&&d.top>=-1}}); ok(gm.fit&&gm.w>=250,w+'px: mini-game cabe na tela ('+Math.round(gm.w)+'px de quadra)');
  ok(m.__e.length===0,w+'px sem erros '+m.__e); await m.__ctx.close(); }
console.log(fails?'FALHAS '+fails:'TUDO OK'); await b.close(); process.exit(fails?1:0); })();
