/* Sound design em WebAudio (sem arquivos). Tudo começa DESLIGADO e só ativa após clique do usuário
   (política de autoplay). UMD: partes puras testáveis no Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(null);
  else root.GRSound = factory(root);
})(typeof self !== 'undefined' ? self : this, function (win) {
  var midiToFreq = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  // Progressão em Lá menor (Am–F–C–G), arpejo de colcheias: 16 passos por compasso.
  var CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  var ROOTS = [33, 29, 36, 31];
  function step(i) {            // i: índice global do passo de 1/8
    var bar = Math.floor(i / 8) % CHORDS.length, k = i % 8, c = CHORDS[bar];
    return { root: ROOTS[bar], lead: c[[0, 1, 2, 1, 0, 2, 1, 2][k]] + 12, kick: k % 4 === 0, hat: k % 2 === 1 };
  }
  var api = { midiToFreq: midiToFreq, step: step, CHORDS: CHORDS };
  if (!win) return api;

  var ctx = null, master = null, fxOn = false, musicOn = false, timer = null, next = 0, idx = 0, BPM = 112;
  function ensure() {
    if (!ctx) {
      var AC = win.AudioContext || win.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function tone(freq, t, dur, type, vol, slideTo, filter) {
    var o = ctx.createOscillator(), g = ctx.createGain(), out = g;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (filter) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f); f.connect(g); } else o.connect(g);
    out.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, vol, hp) {
    var n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  // ruído filtrado em banda com subida e descida suaves: a torcida (ataque lento) e o "swish" do saque (ataque rápido)
  function bandNoise(t, dur, peak, f, q, atk) {
    var n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = ctx.createBufferSource(), g = ctx.createGain(), f1 = ctx.createBiquadFilter();
    s.buffer = b; f1.type = 'bandpass'; f1.frequency.value = f; f1.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f1); f1.connect(g); g.connect(master); s.start(t);
  }
  function vibratoTone(freq, t, dur, vol) {   // apito: tom agudo com vibrato rápido
    var o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, t); lfo.frequency.value = 38; lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); lfo.start(t); o.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02);
  }
  var fx = {
    tick: function () { var t = ctx.currentTime; tone(1400, t, 0.05, 'square', 0.12, 900); },
    hit: function () { var t = ctx.currentTime; noise(t, 0.06, 0.35, 2500); tone(220, t, 0.12, 'triangle', 0.35, 90); },   // "toc" de bola na raquete
    ok: function () { var t = ctx.currentTime; tone(660, t, 0.12, 'sine', 0.2); tone(990, t + 0.09, 0.18, 'sine', 0.2); },
    warn: function () { var t = ctx.currentTime; tone(330, t, 0.16, 'sawtooth', 0.14, 260, 1200); },
    // ---- sons de arena ----
    cheer: function () { var t = ctx.currentTime; bandNoise(t, 1.9, 0.5, 900, 0.7, 0.55); bandNoise(t + 0.05, 1.7, 0.34, 2200, 0.9, 0.45); bandNoise(t, 1.7, 0.26, 450, 0.6, 0.35); },
    swell: function () { var t = ctx.currentTime; bandNoise(t, 2.6, 0.42, 700, 0.6, 1.4); bandNoise(t + 0.2, 2.3, 0.3, 1800, 0.8, 1.1); },
    whistle: function () { var t = ctx.currentTime; vibratoTone(2650, t, 0.38, 0.16); vibratoTone(2790, t, 0.38, 0.1); },
    flip: function () { var t = ctx.currentTime; tone(1100, t, 0.03, 'square', 0.07); tone(820, t + 0.05, 0.03, 'square', 0.07); tone(1300, t + 0.1, 0.03, 'square', 0.06); },
    point: function () { var t = ctx.currentTime; noise(t, 0.03, 0.22, 3200); tone(1250, t, 0.09, 'sine', 0.2, 1900); },
    serve: function () { var t = ctx.currentTime; bandNoise(t, 0.28, 0.3, 3000, 1.4, 0.06); noise(t + 0.22, 0.05, 0.3, 2500); tone(240, t + 0.22, 0.1, 'triangle', 0.28, 100); },
    levelup: function () { var t = ctx.currentTime; [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, t + i * 0.09, 0.22, 'triangle', 0.2); }); },
    trophy: function () { var t = ctx.currentTime; tone(880, t, 0.14, 'sine', 0.2); tone(1318.5, t + 0.1, 0.3, 'sine', 0.22); noise(t + 0.1, 0.05, 0.1, 6000); },
    crit: function () { var t = ctx.currentTime; tone(150, t, 0.28, 'sawtooth', 0.28, 70, 700); tone(155, t + 0.14, 0.28, 'sawtooth', 0.22, 70, 700); }
  };
  api.play = function (name) { if (fxOn && ensure() && fx[name]) fx[name](); };
  api.fxEnabled = function () { return fxOn; };
  api.musicEnabled = function () { return musicOn; };
  api.setFx = function (on) { fxOn = !!on; if (on && ensure()) fx.ok(); return fxOn; };

  function schedule() {
    var spb = 60 / BPM / 2;
    while (next < ctx.currentTime + 0.3) {
      var s = step(idx++), t = next;
      tone(win.GRSound.midiToFreq(s.lead), t, spb * 0.9, 'sawtooth', 0.17, null, 2200);
      tone(win.GRSound.midiToFreq(s.root), t, spb * 0.95, 'square', 0.15, null, 500);
      if (s.kick) tone(130, t, 0.16, 'sine', 0.6, 45);
      if (s.hat) noise(t, 0.04, 0.09, 7000);
      next += spb;
    }
  }
  api.setMusic = function (on) {
    on = !!on;   // áudio não é movimento: só toca após clique no botão, então não depende de prefers-reduced-motion
    if (on && !musicOn) { if (!ensure()) return false; next = ctx.currentTime + 0.05; idx = 0; timer = win.setInterval(schedule, 100); musicOn = true; fx.ok(); }
    else if (!on && musicOn) { win.clearInterval(timer); musicOn = false; }
    return musicOn;
  };
  return api;
});
