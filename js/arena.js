/* Arena: a camada de jogo do site ("entrando em uma partida de Mundial de tênis de mesa").
   Cena da tela inicial, entrada em quadra, placar e comentarista no quiz, confete e celebração no resultado, XP, nível, troféus, sala de troféus.
   A lógica pura vive em js/gamecore.js; carta de atleta em js/arena-card.js; mini-game em js/arena-game.js. Só JS/CSS puros, sem bibliotecas. */
(function () {
  var G = window.MasterWangGame, doc = document, de = doc.documentElement;
  if (!G || !doc.body) return;
  var LS = null; try { LS = window.localStorage; } catch (e) { LS = null; }
  var st = G.load(LS), S = window.GRSound;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var motionOn = function () { var sys = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; return !sys || de.getAttribute('data-motion') === 'on'; };
  var play = function (n) { if (S && S.play) S.play(n); };
  var buzz = function (ms) { try { if (motionOn() && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignora */ } };
  var api = { state: function () { return st; }, G: G, save: function () { G.save(LS, st); refreshHud(); } };
  function persist() { G.save(LS, st); }
  function stage() { return de.getAttribute('data-stage'); }

  /* ---------- PRNG determinístico (a torcida não muda a cada visita) ---------- */
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

  /* ---------- cena da arena ---------- */
  function crowdSvg() {
    var r = rng(7), out = '', rows = [{ y: 70, s: 1, c: ['#1b1330', '#241a3d', '#150f26'] }, { y: 120, s: 1.25, c: ['#2a1d46', '#33234f', '#1e1536'] }], row, x, i;
    for (row = 0; row < rows.length; row++) {
      for (x = -10, i = 0; x < 1220; x += 34 * rows[row].s * (0.8 + r() * 0.5), i++) {
        var rr = (9 + r() * 3) * rows[row].s, cy = rows[row].y + (r() - 0.5) * 6, col = rows[row].c[Math.floor(r() * 3)];
        out += '<g fill="' + col + '"><circle cx="' + x.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '"/><path d="M' + (x - rr * 1.9).toFixed(1) + ' ' + (cy + 70).toFixed(1) + 'q' + (rr * 1.9).toFixed(1) + ' -' + (rr * 3.4).toFixed(1) + ' ' + (rr * 3.8).toFixed(1) + ' 0z"/></g>';
      }
    }
    return '<svg class="ab-crowd" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  function flashes() {
    var r = rng(21), out = '', i;
    for (i = 0; i < 16; i++) out += '<i style="left:' + (r() * 96 + 2).toFixed(1) + '%;top:' + (r() * 70 + 6).toFixed(1) + '%;animation-delay:' + (r() * 7).toFixed(2) + 's;animation-duration:' + (5 + r() * 4).toFixed(2) + 's"></i>';
    return '<div class="ab-flashes" aria-hidden="true">' + out + '</div>';
  }
  var BALL_PATH = 'M470 160 Q484 172 500 193 Q528 250 560 300 Q590 318 610 330 Q570 250 520 190 Q470 175 450 208 Q452 180 470 160';
  function courtSvg() {
    // visão do jogador: sua ponta da mesa na frente, o adversário ao fundo, a bola cruzando a rede
    return '<svg class="ab-court" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>' +
      '<linearGradient id="abTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d46b3"/><stop offset="1" stop-color="#0c2563"/></linearGradient>' +
      '<radialGradient id="abGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5b8cff" stop-opacity=".55"/><stop offset="1" stop-color="#5b8cff" stop-opacity="0"/></radialGradient>' +
      '<pattern id="abMesh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H8M0 0V8" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/></pattern>' +
      '<radialGradient id="abBall" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e8e1d2"/></radialGradient></defs>' +
      '<ellipse cx="500" cy="372" rx="520" ry="46" fill="url(#abGlow)"/>' +
      '<g stroke="#0a1230" stroke-width="7" stroke-linecap="round"><path d="M150 352 L130 412M850 352 L870 412M330 172 L335 196M670 172 L665 196"/></g>' +
      '<polygon points="300,170 700,170 950,350 50,350" fill="url(#abTop)" stroke="#eef1f7" stroke-width="3"/>' +
      '<path d="M500 170 V350" stroke="#eef1f7" stroke-opacity=".85" stroke-width="2"/>' +
      '<path d="M300 170 L700 170" stroke="#fff" stroke-opacity=".25" stroke-width="10"/>' +
      '<polygon points="224,198 776,198 776,227 224,227" fill="url(#abMesh)" stroke="#fff" stroke-width="2" fill-opacity=".9"/>' +
      '<rect x="220" y="192" width="560" height="5" rx="2" fill="#fff"/><rect x="218" y="192" width="5" height="40" fill="#cfd4e0"/><rect x="777" y="192" width="5" height="40" fill="#cfd4e0"/>' +
      '<g class="ab-opp"><circle cx="438" cy="118" r="13" fill="#0e0b1c"/><path d="M404 176 q34 -52 68 0z" fill="#0e0b1c"/></g>' +
      '<g class="ab-pad ab-padO"><circle cx="452" cy="153" r="11" fill="#d11a2a"/><circle cx="449" cy="150" r="4" fill="#fff" fill-opacity=".35"/><rect x="450" y="162" width="4" height="12" rx="2" fill="#c9a26a"/></g>' +
      '<g class="ab-pad ab-padM"><circle cx="640" cy="378" r="36" fill="#d11a2a"/><circle cx="628" cy="366" r="12" fill="#fff" fill-opacity=".28"/><rect x="633" y="408" width="14" height="34" rx="6" fill="#c9a26a"/></g>' +
      '<ellipse class="ab-bsh" cx="500" cy="330" rx="8" ry="3" fill="#000" fill-opacity=".35"/>' +
      '<circle r="9" fill="url(#abBall)" stroke="#d8d0be" stroke-width=".6"><animateMotion dur="4s" repeatCount="indefinite" path="' + BALL_PATH + '"/>' +
      '<animate attributeName="r" dur="4s" repeatCount="indefinite" values="5;7;9;10.5;7;6;5" keyTimes="0;.09;.34;.46;.75;.90;1"/></circle></svg>';
  }
  function led() { var t = 'GUIA DA RAQUETE ◆ MUNDIAL DE TÊNIS DE MESA ◆ MESTRE WANG ◆ SINERGIA ◆ BIOMECÂNICA ◆ '; return '<div class="ab-led" aria-hidden="true"><div class="ab-led-in"><span>' + t + t + '</span><span>' + t + t + '</span></div></div>'; }
  function buildScene() {
    var el = doc.createElement('div'); el.id = 'arenaBg'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="ab-beam ab-b1"></div><div class="ab-beam ab-b2"></div>' + crowdSvg() + flashes() + led() + courtSvg() + '<div class="ab-vignette"></div>';
    doc.body.insertBefore(el, doc.body.firstChild);
    if (!motionOn()) { var sv = $('.ab-court', el); if (sv && sv.pauseAnimations) sv.pauseAnimations(); }
    return el;
  }

  /* ---------- texto digitado e comentarista ---------- */
  var typeTimer = null;
  function typeInto(el, text) {
    clearInterval(typeTimer); el.textContent = '';
    if (!motionOn()) { el.textContent = text; return; }
    var i = 0; typeTimer = setInterval(function () { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typeTimer); }, 22);
  }
  function say(text) { var t = $('#abSayTxt'); if (t) typeInto(t, text); }

  /* ---------- placar do quiz ---------- */
  var board = null, you = 0, boardInit = false;
  function digits(n) { return ('0' + n).slice(-2); }
  function setDigit(id, n) {
    var el = $(id); if (!el) return; var v = digits(n); if (el.textContent === v) return;
    el.textContent = v; if (motionOn()) { el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
  }
  function buildBoard() {
    var w = $('#wizard .wizard'); if (!w || $('#arenaBoard')) return;
    board = doc.createElement('div'); board.id = 'arenaBoard'; board.className = 'ab-board';
    board.innerHTML = '<div class="ab-round"><small>SET 1 · AO VIVO</small><b id="abRound">Oitavas de Final</b></div>' +
      '<div class="ab-score" role="img" aria-label="Placar" id="abScoreLbl"><div class="ab-side"><small>VOCÊ</small><div class="ab-digits" id="abYou">00</div></div><span class="ab-x">×</span><div class="ab-side"><small>DÚVIDAS</small><div class="ab-digits" id="abOpp">00</div></div></div>' +
      '<div class="ab-xp" id="abXp"></div>' +
      '<svg class="ab-mini" viewBox="0 0 300 40" aria-hidden="true"><rect x="6" y="14" width="288" height="14" rx="3" fill="#10328a" stroke="#eef1f7" stroke-width="1.5"/><path d="M150 12V30" stroke="#fff" stroke-width="2"/><circle id="abMiniBall" cx="16" cy="12" r="5" fill="#fff"/></svg>';
    w.insertBefore(board, w.firstChild);
    var p = doc.createElement('p'); p.className = 'ab-say'; p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite');
    p.innerHTML = '<span class="ab-mw">MESTRE WANG</span> <span id="abSayTxt"></span>'; w.insertBefore(p, board.nextSibling);
    refreshXp(); boardInit = true;
  }
  function refreshXp() {
    var l = G.levelFor(st.xp), el = $('#abXp'); if (!el) return;
    el.innerHTML = '<span>NV ' + l.n + ' · ' + esc(l.name) + '</span><span class="ab-bar"><i style="width:' + l.pct + '%"></i></span><span>' + st.xp + ' XP</span>';
  }
  function rally() {
    var b = $('#abMiniBall'); if (!b || !motionOn()) return;
    b.classList.remove('go'); void b.getBoundingClientRect(); b.classList.add('go');
  }
  function onStep(e) {
    buildBoard(); if (!board) return; var d = e.detail || {};
    var name = G.roundName(d.index, d.total), sb = G.scoreboard(d.index, d.total);
    $('#abRound').textContent = name; you = sb.you; setDigit('#abYou', sb.you); setDigit('#abOpp', 0);
    var lbl = $('#abScoreLbl'); if (lbl) lbl.setAttribute('aria-label', 'Placar: você ' + sb.you + ', dúvidas 0. Rodada: ' + name);
    var set = $('.ab-round small', board); if (set) set.textContent = 'SET 1 · RODADA ' + (d.index + 1) + ' DE ' + d.total;
  }
  var answered = 0;
  function onAnswer(e) {
    var d = e.detail || {}; buildBoard();
    setDigit('#abYou', Math.min(d.total || 99, (d.index || 0) + 1)); rally(); play('point'); buzz(12);
    say(G.commentary(d.key, d.value)); answered++;
    if (answered >= 3) unlock('round_robin');
  }

  /* ---------- toasts e troféus (em fila: um por vez, sem empilhar) ---------- */
  var toastBox = null, queue = [], showing = false, lvlTimer = null;
  function pump() {
    if (showing || !queue.length) return; showing = true; var q = queue.shift();
    if (!toastBox) { toastBox = doc.createElement('div'); toastBox.className = 'ab-toasts'; toastBox.setAttribute('role', 'status'); toastBox.setAttribute('aria-live', 'polite'); doc.body.appendChild(toastBox); }
    var t = doc.createElement('div'); t.className = 'ab-toast ' + (q.cls || ''); t.innerHTML = q.html; toastBox.appendChild(t); if (q.sfx) play(q.sfx); if (q.buzz) buzz(q.buzz);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); showing = false; pump(); }, 350); }, q.ms || 2600);
  }
  function toast(html, cls, ms, sfx, bz) { queue.push({ html: html, cls: cls, ms: ms, sfx: sfx, buzz: bz }); if (queue.length > 6) queue.splice(1, 1); pump(); }
  function levelUp(l) {   // vários níveis de uma vez viram um único aviso (o último)
    clearTimeout(lvlTimer); lvlTimer = setTimeout(function () {
      toast('<span class="ab-ti">⬆️</span><span><b>Subiu de nível!</b><br>NV ' + l.n + ' · ' + esc(l.name) + '</span>', 'lvl', 3200, 'levelup', [20, 40, 20]); if (motionOn()) confetti(60);
    }, 300);
  }
  function unlock(id) {
    var r = G.award(st, id); if (!r.unlocked) return false; persist();
    toast('<span class="ab-ti">' + r.ach.icon + '</span><span><b>Troféu desbloqueado</b><br>' + esc(r.ach.name) + ' <em>+' + r.ach.xp + ' XP</em></span>', 'ach', 2600, 'trophy', 25);
    if (r.xp.levelUp) levelUp(r.xp.level);
    refreshHud(); refreshXp(); return true;
  }
  function gain(n) { var r = G.addXp(st, n); persist(); if (r.levelUp) levelUp(r.level); refreshHud(); refreshXp(); }
  api.unlock = unlock; api.gain = gain;

  /* ---------- HUD (botão na barra) e sala de troféus ---------- */
  var hud = null, hall = null;
  function refreshHud() {
    if (!hud) return; var l = G.levelFor(st.xp);
    hud.style.setProperty('--p', l.pct + '%'); hud.querySelector('.ab-hud-n').textContent = l.n; hud.querySelector('.ab-hud-t').textContent = '🏆 ' + G.count(st) + '/' + G.ACH_ORDER.length;
    hud.setAttribute('aria-label', 'Sala de troféus. Nível ' + l.n + ', ' + l.name + ', ' + st.xp + ' XP, ' + G.count(st) + ' de ' + G.ACH_ORDER.length + ' troféus');
  }
  function buildHud() {
    var host = $('.sound'); if (!host || hud) return;
    hud = doc.createElement('button'); hud.type = 'button'; hud.id = 'hudBtn'; hud.className = 'ab-hud';
    hud.innerHTML = '<span class="ab-ring"><b class="ab-hud-n">1</b></span><span class="ab-hud-t"></span>';
    hud.addEventListener('click', openHall); host.insertBefore(hud, host.firstChild); refreshHud();
  }
  function hallHtml() {
    var l = G.levelFor(st.xp);
    var grid = G.ACH_ORDER.map(function (id) {
      var a = G.ACH[id], got = st.ach[id];
      return '<li class="ab-ach' + (got ? ' got' : '') + '"><span class="ab-ai" aria-hidden="true">' + (got ? a.icon : '🔒') + '</span><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span><em>' + (got ? 'Conquistado' : '+' + a.xp + ' XP') + '</em></li>';
    }).join('');
    return '<div class="ab-hall-in"><button type="button" class="pt-close" id="abHallClose" aria-label="Fechar sala de troféus">✕</button>' +
      '<p class="pt-kick">🏆 Sala de troféus</p><h2 id="abHallTitle">' + esc(st.name || 'Atleta') + ' · NV ' + l.n + ' ' + esc(l.name) + '</h2>' +
      '<div class="ab-hall-xp"><span class="ab-bar big"><i style="width:' + l.pct + '%"></i></span><small>' + st.xp + ' XP' + (l.next ? ' · faltam ' + (l.next - st.xp) + ' para ' + esc(l.nextName) : ' · nível máximo!') + '</small></div>' +
      '<ul class="ab-ach-grid">' + grid + '</ul>' +
      '<div class="ab-hall-act"><button type="button" class="btn-redo" id="abPlay">🎮 Rally de aquecimento</button><button type="button" class="btn-ghost" id="abReset">Zerar progresso do jogo</button></div>' +
      '<p class="note" id="abResetMsg" role="status"></p></div>';
  }
  function openHall() {
    if (!hall) { hall = doc.createElement('dialog'); hall.id = 'arenaHall'; hall.className = 'pt-dlg ab-hall'; hall.setAttribute('aria-labelledby', 'abHallTitle'); doc.body.appendChild(hall);
      hall.addEventListener('click', function (e) { if (e.target === hall) hall.close(); });
      hall.addEventListener('close', function () { de.classList.remove('dlg-open'); if (hud) hud.focus({ preventScroll: true }); }); }
    hall.innerHTML = hallHtml();
    $('#abHallClose', hall).addEventListener('click', function () { hall.close(); });
    $('#abPlay', hall).addEventListener('click', function () { hall.close(); if (api.openGame) api.openGame(); });
    var armed = false; $('#abReset', hall).addEventListener('click', function (e) {
      if (!armed) { armed = true; e.target.textContent = 'Confirmar: apagar XP e troféus'; $('#abResetMsg', hall).textContent = 'Isso não apaga o seu laudo salvo.'; return; }
      G.clear(LS); st = G.createState(); refreshHud(); refreshXp(); openHall();
    });
    de.classList.add('dlg-open'); if (typeof hall.showModal === 'function') { if (!hall.open) hall.showModal(); } else hall.setAttribute('open', '');
    var c = $('#abHallClose', hall); if (c) c.focus({ preventScroll: true }); play('flip');
  }
  api.openHall = openHall;

  /* ---------- confete (canvas, sem biblioteca) ---------- */
  function confetti(n, colors) {
    if (!motionOn()) return;
    var cv = doc.createElement('canvas'); cv.className = 'ab-confetti'; cv.setAttribute('aria-hidden', 'true');
    var w = cv.width = window.innerWidth, h = cv.height = window.innerHeight, ctx = cv.getContext('2d'); if (!ctx) return;
    doc.body.appendChild(cv); var cols = colors || ['#FF2D3D', '#D9B45B', '#F1DDA0', '#FFFFFF', '#7CC8F5'], ps = [], i, r = rng(Date.now() % 100000);
    for (i = 0; i < (n || 140); i++) ps.push({ x: w / 2 + (r() - 0.5) * w * 0.3, y: h * 0.38, vx: (r() - 0.5) * 16, vy: -(r() * 14 + 6), g: 0.32 + r() * 0.1, s: 5 + r() * 6, a: r() * 6.28, va: (r() - 0.5) * 0.4, c: cols[Math.floor(r() * cols.length)] });
    var t0 = performance.now();
    (function frame(t) {
      var dt = t - t0; ctx.clearRect(0, 0, w, h);
      ps.forEach(function (p) { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.995; p.a += p.va; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - dt / 2600); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (dt < 2700 && cv.isConnected) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  api.confetti = confetti;
  function flashScreen() { if (!motionOn()) return; var f = doc.createElement('div'); f.className = 'ab-flash'; doc.body.appendChild(f); setTimeout(function () { f.remove(); }, 900); }
  function banner(big, small) {
    var b = doc.createElement('div'); b.className = 'ab-banner'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<b>' + esc(big) + '</b><span>' + esc(small) + '</span>';
    doc.body.appendChild(b); setTimeout(function () { b.classList.add('out'); setTimeout(function () { b.remove(); }, 500); }, 1900);
  }

  /* ---------- entrada em quadra ("walk-out") ---------- */
  var t0 = 0;
  api.walkout = function () {
    t0 = Date.now(); unlock('first_serve'); answered = 0;
    if (!motionOn()) { return 0; }
    de.classList.add('ab-walkout'); play('swell'); setTimeout(function () { play('whistle'); }, 700); flashScreen(); buzz(30);
    banner('ATLETA EM QUADRA!', 'Mundial de Tênis de Mesa');
    setTimeout(function () { de.classList.remove('ab-walkout'); }, 1500);
    return 950;
  };

  /* ---------- resultado: título de campeão ---------- */
  function onResult(e) {
    var d = e.detail || {};
    if (!d.restored) {
      var secs = t0 ? (Date.now() - t0) / 1000 : 9999;
      confetti(150); flashScreen(); play('cheer'); setTimeout(function () { play('whistle'); }, 300); buzz([30, 50, 30, 50, 60]);
      if (motionOn()) banner('SEU SETUP DE CAMPEÃO!', 'Diagnóstico concluído');
      var first = unlock('champion'); if (!first) gain(25);
      if (secs < 90) unlock('ace');
      st.runs++; persist();
    }
    if (api.insertCard) setTimeout(function () { api.insertCard(d); }, 0);
  }

  /* ---------- gatilhos de outros módulos ---------- */
  function wireOthers() {
    doc.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-set-mode="pro"]'); if (t) unlock('scientist');
    });
    doc.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#oficinaBox') && t.type === 'checkbox' && t.checked) unlock('mechanic');
    });
    var dg = $('#desgasteBox'); if (dg) dg.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#lfRepl')) unlock('wear'); });
    doc.addEventListener('mw:versus', function () { unlock('duel'); });
    var vs = $('#versus'); if (vs) vs.addEventListener('toggle', function () { /* reservado */ });
  }

  /* ---------- Konami ---------- */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0;
  doc.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) { kpos = 0; secret(); }
  });
  function secret() {
    de.classList.add('ab-legend'); setTimeout(function () { de.classList.remove('ab-legend'); }, 9000);
    confetti(200, ['#F1DDA0', '#D9B45B', '#FFFFFF']); play('cheer'); banner('MODO LENDA!', 'Código dos campeões ativado'); unlock('secret');
  }
  api.secret = secret;

  /* ---------- pílula de som e anúncio da tela inicial ---------- */
  function buildHero() {
    var hero = $('#topo'); if (!hero || $('.ab-live', hero)) return;
    var live = doc.createElement('p'); live.className = 'ab-live'; live.innerHTML = '<i aria-hidden="true"></i> AO VIVO · MUNDIAL DE TÊNIS DE MESA';
    var ann = doc.createElement('p'); ann.className = 'ab-announce'; ann.innerHTML = '<span id="abAnn"></span>';
    hero.insertBefore(live, hero.firstChild); var h1 = $('h1', hero); if (h1) h1.insertAdjacentElement('afterend', ann);
    var pill = doc.createElement('button'); pill.type = 'button'; pill.id = 'abSound'; pill.className = 'ab-soundpill'; pill.setAttribute('aria-pressed', 'false'); pill.textContent = '🔊 Ligar o som da arena';
    var micro = $('.hero-micro', hero); if (micro) micro.insertAdjacentElement('afterend', pill); else hero.appendChild(pill);
    pill.addEventListener('click', function () {
      var fx = $('#fxBtn'); var on = S && S.fxEnabled && S.fxEnabled();
      if (!on && fx) fx.click();   // reaproveita o botão "Efeitos" (e o seu estado)
      pill.setAttribute('aria-pressed', 'true'); pill.textContent = '🔊 Som da arena ligado'; play('swell');
    });
    typeInto($('#abAnn'), 'Senhoras e senhores, o próximo atleta a entrar na quadra… é você.');
  }

  /* ---------- início ---------- */
  de.classList.add('ab-on');
  buildScene(); buildHero(); buildHud(); wireOthers();
  doc.addEventListener('mw:step', onStep); doc.addEventListener('mw:answer', onAnswer); doc.addEventListener('mw:result', onResult);
  if (window.MW_LAST_STEP) onStep({ detail: window.MW_LAST_STEP });   // o wizard já tinha renderizado antes da arena carregar
  window.MasterWangArena = api;
})();
