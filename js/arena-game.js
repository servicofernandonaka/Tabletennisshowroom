/* Mini-game "Rally de Aquecimento": devolva a bola para o adversário. Mouse/toque arrastam a raquete; setas ← → também; Espaço saca/pausa; Esc fecha.
   Dá XP e troféus (Aquecimento: 5 devoluções seguidas; Rally de 20). Canvas 2D puro, sem bibliotecas. */
(function () {
  var A = window.MasterWangArena, G = window.MasterWangGame, doc = document, S = window.GRSound;
  if (!A || !G) return;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var play = function (n) { if (S && S.play) S.play(n); };
  var W = 320, H = 480, PW = 64, PH = 10, R = 7;
  var dlg = null, cv = null, ctx = null, raf = 0, last = 0, g = null, keys = { l: false, r: false }, autoplay = false, tscale = 1;

  function fresh() { return { px: W / 2, ox: W / 2, bx: W / 2, by: H - 90, vx: 0, vy: 0, speed: 300, phase: 'ready', lives: 3, returns: 0, streak: 0, best: 0, points: 0, msg: 'Toque, clique ou pressione ESPAÇO para sacar', over: false, hit: 0 }; }
  function serve() { var a = (Math.random() - 0.5) * 0.9; g.bx = g.px; g.by = H - 60; g.speed = 300; g.vx = Math.sin(a) * g.speed; g.vy = -Math.cos(a) * g.speed; g.phase = 'play'; g.msg = ''; play('serve'); }
  function hitPaddle(dir, px) {   // dir: -1 sobe (você), +1 desce (adversário)
    var off = Math.max(-1, Math.min(1, (g.bx - px) / (PW / 2))); g.speed = Math.min(640, g.speed * 1.055);
    var ang = off * 0.95; g.vx = Math.sin(ang) * g.speed; g.vy = dir * Math.cos(ang) * g.speed; g.hit = 8;
  }
  function loseLife() {
    g.lives--; g.streak = 0; play('flip');
    if (g.lives <= 0) return over(); g.phase = 'ready'; g.bx = g.px; g.by = H - 60; g.vx = g.vy = 0; g.msg = 'Ponto do adversário. Sacar de novo!';
  }
  function over() {
    g.phase = 'over'; g.over = true; g.msg = '';
    var st = A.state(); if (g.best > st.best.rally) { st.best.rally = g.best; A.save(); }
    A.gain(Math.min(20, Math.floor(g.returns / 3))); play('whistle'); render();
    var res = $('#agResult', dlg); if (res) { res.hidden = false; res.querySelector('p').textContent = 'Devoluções: ' + g.returns + ' · Melhor sequência: ' + g.best + ' · Pontos ganhos: ' + g.points; $('#agAgain', dlg).focus({ preventScroll: true }); }
    live('Fim de jogo. Devoluções: ' + g.returns + '. Melhor sequência: ' + g.best + '.');
  }
  function live(t) { var l = $('#agLive', dlg); if (l) l.textContent = t; }
  function step(dt) {
    if (g.phase !== 'play') { followPlayer(dt); return; }
    var k = Math.min(dt, 0.033) * tscale, py = g.by; followPlayer(dt);
    g.bx += g.vx * k; g.by += g.vy * k;
    if (g.bx < R) { g.bx = R; g.vx = Math.abs(g.vx); } if (g.bx > W - R) { g.bx = W - R; g.vx = -Math.abs(g.vx); }
    // adversário: segue a bola com atraso; erra mais quando a bola está rápida
    var maxMove = (g.speed * 0.5 + 40) * k, target = g.bx + Math.sin(g.returns * 1.7) * Math.min(60, g.speed / 8);
    g.ox += Math.max(-maxMove, Math.min(maxMove, target - g.ox));
    var lineY = H - 36 - R, topY = 36 + R;   // cruzamento da linha das raquetes (vale mesmo com passos grandes)
    if (g.vy > 0 && py < lineY && g.by >= lineY && Math.abs(g.bx - g.px) <= PW / 2 + R) {
      g.by = lineY; hitPaddle(-1, g.px); g.returns++; g.streak++; if (g.streak > g.best) g.best = g.streak; play('point'); live('Devolução ' + g.returns);
      if (g.best >= 5) A.unlock('warmup'); if (g.best >= 20) A.unlock('rally20');
    }
    if (g.vy < 0 && py > topY && g.by <= topY && Math.abs(g.bx - g.ox) <= PW / 2 + R) { g.by = topY; hitPaddle(1, g.ox); play('point'); }
    else if (g.vy < 0 && g.by < -12) { g.points++; g.phase = 'ready'; g.bx = g.px; g.by = H - 60; g.vx = g.vy = 0; g.msg = 'PONTO SEU! Saque de novo.'; play('cheer'); live('Ponto seu!'); }
    if (g.vy > 0 && g.by > H + 12) loseLife();
    if (g.hit > 0) g.hit--;
  }
  function followPlayer(dt) {
    if (autoplay && g.phase === 'ready') serve();   // piloto automático (só para testes): saca sozinho
    if (autoplay && g.phase === 'play') g.px = g.bx;
    var v = (keys.l ? -1 : 0) + (keys.r ? 1 : 0); if (v) g.px += v * 420 * Math.min(dt, 0.033);
    g.px = Math.max(PW / 2, Math.min(W - PW / 2, g.px)); if (g.phase === 'ready') g.bx = g.px;
  }
  function render() {
    if (!ctx) return; var dpr = cv.width / W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f2a78'); gr.addColorStop(1, '#0a1c55'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2, 6); ctx.lineTo(W / 2, H - 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(6, H / 2 - 3, W - 12, 6); ctx.fillStyle = '#fff'; ctx.fillRect(2, H / 2 - 2, W - 4, 2);
    var pad = function (x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - PW / 2, y, PW, PH, 5) : ctx.rect(x - PW / 2, y, PW, PH); ctx.fill(); };
    pad(g.ox, 26, '#e8b04a'); pad(g.px, H - 36, g.hit ? '#ff6b76' : '#FF2D3D');
    ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(255,255,255,.7)'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(g.bx, g.by, R, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('DEVOLUÇÕES ' + g.returns, 14, H / 2 - 12); ctx.fillText('SEQUÊNCIA ' + g.streak, 14, H / 2 + 22);
    ctx.textAlign = 'right'; ctx.fillText('PONTOS ' + g.points, W - 14, H / 2 - 12); ctx.fillText('VIDAS ' + '♥'.repeat(Math.max(0, g.lives)), W - 14, H / 2 + 22);
    if (g.msg) { ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(10, H - 150, W - 20, 36); ctx.fillStyle = '#F1DDA0'; ctx.font = '700 14px sans-serif'; ctx.fillText(g.msg, W / 2, H - 127, W - 30); }
  }
  function loop(t) { raf = requestAnimationFrame(loop); var dt = last ? (t - last) / 1000 : 0.016; last = t; if (g && !g.over) { step(dt); render(); } }
  function pointerX(e) { var r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; }
  function begin() { if (g.phase === 'ready') serve(); else if (g.phase === 'paused') { g.phase = g.prev; } }
  function close() { if (dlg && dlg.open) dlg.close(); }
  function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; keys.l = keys.r = false; document.documentElement.classList.remove('dlg-open'); }
  function again() { g = fresh(); var res = $('#agResult', dlg); if (res) res.hidden = true; live(''); cv.focus({ preventScroll: true }); }

  A.openGame = function () {
    if (!dlg) {
      dlg = doc.createElement('dialog'); dlg.id = 'arenaGame'; dlg.className = 'pt-dlg ab-game'; dlg.setAttribute('aria-labelledby', 'agTitle');
      dlg.innerHTML = '<div class="ab-game-in"><button type="button" class="pt-close" id="agClose" aria-label="Fechar rally">✕</button><p class="pt-kick">🎮 Rally de aquecimento</p><h2 id="agTitle">Devolva a bola!</h2>' +
        '<p class="note">Arraste (ou use ← →) para mover a raquete. Cada devolução acelera a bola. 5 seguidas dão um troféu; 20 seguidas, outro.</p>' +
        '<div class="ab-game-cv"><canvas id="agCanvas" tabindex="0" role="img" aria-label="Mini-game de rally: mova a raquete com o mouse, o dedo ou as setas esquerda e direita; Espaço saca"></canvas>' +
        '<div class="ab-game-res" id="agResult" hidden><b>Fim de jogo!</b><p></p><button type="button" class="btn-redo" id="agAgain">Jogar de novo</button></div></div>' +
        '<p class="note" id="agLive" role="status" aria-live="polite"></p></div>';
      doc.body.appendChild(dlg); cv = $('#agCanvas', dlg); var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; ctx = cv.getContext('2d');
      cv.addEventListener('pointermove', function (e) { if (g) g.px = pointerX(e); });
      cv.addEventListener('pointerdown', function (e) { if (g) { g.px = pointerX(e); begin(); } });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { keys.l = true; e.preventDefault(); } else if (e.key === 'ArrowRight') { keys.r = true; e.preventDefault(); }
        else if (e.key === ' ' && e.target === cv) { e.preventDefault(); begin(); }
      });
      dlg.addEventListener('keyup', function (e) { if (e.key === 'ArrowLeft') keys.l = false; else if (e.key === 'ArrowRight') keys.r = false; });
      $('#agClose', dlg).addEventListener('click', close); $('#agAgain', dlg).addEventListener('click', again);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
      dlg.addEventListener('close', stop);
    }
    g = fresh(); $('#agResult', dlg).hidden = true; document.documentElement.classList.add('dlg-open');
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    render(); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(loop); cv.focus({ preventScroll: true }); play('flip');
  };
  // gancho de teste: permite ler o estado e ativar o "piloto automático" (devolve todas as bolas)
  A.game = { get: function () { return g; }, auto: function (on) { autoplay = !!on; }, scale: function (n) { tscale = n || 1; }, close: close };
  A.states = A.states || {};
  // atalho: botão "Rally" no resultado também chama o jogo
  doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-open-game]'); if (b) A.openGame(); });
})();
