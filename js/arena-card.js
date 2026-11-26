/* Carta de atleta (SVG puro) com nome editável, download em PNG e compartilhamento. Os números vêm do perfil EDITORIAL do setup (0–99). */
(function () {
  var A = window.MasterWangArena, G = window.MasterWangGame, doc = document;
  if (!A || !G) return;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fit = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  var TIER = {
    bronze: ['#7a4a1d', '#E0A56B', '#B87333'], prata: ['#5d6472', '#EEF1F6', '#AEB6C4'], ouro: ['#8a6a14', '#F6E3A3', '#D9B45B'], lenda: ['#FF2D3D', '#F1DDA0', '#7CC8F5']
  };
  var last = null;   // dados do último resultado (para redesenhar ao digitar o nome)

  function cardSvg(c) {
    var t = TIER[c.tier] || TIER.bronze, holo = c.tier === 'lenda';
    var stops = holo ? '<stop offset="0" stop-color="#FF2D3D"/><stop offset=".33" stop-color="#F1DDA0"/><stop offset=".66" stop-color="#7CC8F5"/><stop offset="1" stop-color="#B388FF"/>' :
      '<stop offset="0" stop-color="' + t[0] + '"/><stop offset=".45" stop-color="' + t[1] + '"/><stop offset="1" stop-color="' + t[2] + '"/>';
    var stats = '';
    if (c.stats) {
      stats = c.stats.map(function (s, i) {
        var y = 520 + i * 36;
        return '<text x="64" y="' + (y + 12) + '" font-size="22" font-weight="700" fill="#C9CEDA" letter-spacing="2">' + s.label + '</text>' +
          '<rect x="140" y="' + y + '" width="330" height="14" rx="7" fill="#ffffff" fill-opacity=".12"/><rect x="140" y="' + y + '" width="' + Math.round(330 * s.v / 99) + '" height="14" rx="7" fill="url(#cardG)"/>' +
          '<text x="536" y="' + (y + 13) + '" font-size="24" font-weight="800" fill="#fff" text-anchor="end">' + s.v + '</text>';
      }).join('');
    } else {
      stats = '<text x="300" y="560" font-size="26" font-weight="700" fill="#F1DDA0" text-anchor="middle" letter-spacing="3">KIT PRONTO DE FÁBRICA</text><text x="300" y="598" font-size="20" fill="#C9CEDA" text-anchor="middle">Tira da caixa e joga</text>';
    }
    var lines = c.lines.map(function (l, i) {
      var y = 722 + i * 30;
      return '<text x="64" y="' + y + '" font-size="15" font-weight="700" fill="#D9B45B" letter-spacing="2">' + l[0] + '</text><text x="176" y="' + y + '" font-size="19" fill="#EDEFF4">' + esc(fit(l[1], 34)) + '</text>';
    }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 840" width="600" height="840" role="img" aria-label="Carta de atleta de ' + esc(c.name) + ', ' + esc(c.archetype.title) + ', nível ' + c.level + '" font-family="Rajdhani, \'Arial Narrow\', \'Segoe UI\', Arial, sans-serif">' +
      '<defs><linearGradient id="cardG" x1="0" y1="0" x2="1" y2="1">' + stops + '</linearGradient>' +
      '<linearGradient id="cardBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2030"/><stop offset="1" stop-color="#090a10"/></linearGradient>' +
      '<radialGradient id="cardGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="' + t[1] + '" stop-opacity=".5"/><stop offset="1" stop-color="' + t[1] + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="12" y="12" width="576" height="816" rx="34" fill="url(#cardBg)" stroke="url(#cardG)" stroke-width="7"/>' +
      '<rect x="30" y="30" width="540" height="780" rx="24" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>' +
      '<circle cx="300" cy="232" r="170" fill="url(#cardGlow)"/>' +
      '<g transform="translate(300 40)" fill="url(#cardG)" fill-opacity=".14"><path d="M-2 0h4l70 180h-144z"/><path d="M-130 20l16 0 96 160h-60z"/><path d="M130 20l-16 0 -96 160h60z"/></g>' +
      '<circle cx="104" cy="104" r="42" fill="#0b0d14" stroke="url(#cardG)" stroke-width="5"/><text x="104" y="96" font-size="15" font-weight="700" fill="#C9CEDA" text-anchor="middle" letter-spacing="2">NV</text><text x="104" y="128" font-size="38" font-weight="800" fill="#fff" text-anchor="middle">' + c.level + '</text>' +
      (c.ovr != null ? '<text x="496" y="108" font-size="78" font-weight="800" fill="url(#cardG)" text-anchor="middle">' + c.ovr + '</text><text x="496" y="136" font-size="17" font-weight="700" fill="#C9CEDA" text-anchor="middle" letter-spacing="3">PERFIL</text>' : '<text x="496" y="108" font-size="22" font-weight="800" fill="#F1DDA0" text-anchor="middle" letter-spacing="3">' + esc(c.tierLabel) + '</text>') +
      '<text x="300" y="262" font-size="150" text-anchor="middle" font-family="\'Segoe UI Emoji\',\'Apple Color Emoji\',\'Noto Color Emoji\',sans-serif">' + c.archetype.emoji + '</text>' +
      '<text x="300" y="352" font-size="58" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="3">' + esc(fit(c.name, 16)) + '</text>' +
      '<text x="300" y="392" font-size="30" font-weight="700" fill="url(#cardG)" text-anchor="middle" letter-spacing="4">' + esc(c.archetype.title.toUpperCase()) + '</text>' +
      '<text x="300" y="424" font-size="19" fill="#9AA1AE" text-anchor="middle" letter-spacing="2">' + esc(c.archetype.grip.toUpperCase()) + ' · ' + esc(c.tierLabel) + '</text>' +
      '<path d="M64 452H536" stroke="url(#cardG)" stroke-width="2" stroke-opacity=".7"/>' +
      '<text x="64" y="488" font-size="18" font-weight="700" fill="#D9B45B" letter-spacing="3">' + esc(fit(c.setup.toUpperCase(), 36)) + '</text>' + stats +
      '<path d="M64 690H536" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>' + lines +
      '<text x="300" y="812" font-size="14" fill="#8a91a0" text-anchor="middle" letter-spacing="3">GUIA DA RAQUETE · MUNDIAL DE TÊNIS DE MESA</text></svg>';
  }
  function model(d) {
    var cd = d.card || last && last.card || {}, st = A.state();
    return G.cardModel({ name: st.name, xp: st.xp, answers: d.answers || (last && last.answers) || {}, item: cd });
  }
  function render() { var v = $('#pcView'); if (!v || !last) return; v.innerHTML = cardSvg(model(last)); }

  function toPng(svg, w, h) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () { var cv = doc.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d'); x.drawImage(img, 0, 0, w, h); cv.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png'); };
      img.onerror = function () { rej(new Error('img')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function fileName(c) { return 'carta-atleta-' + c.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png'; }
  function download() {
    var c = model(last); A.unlock('player_card');
    return toPng(cardSvg(c), 1200, 1680).then(function (blob) {
      var a = doc.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName(c); doc.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      A.lastDownload = a.download; return a.download;
    });
  }
  function share() {
    var c = model(last), text = G.shareText(c, location.href.split('#')[0].split('?')[0]); A.unlock('player_card');
    var fallback = function () { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); };
    if (!navigator.share) { fallback(); return Promise.resolve('whatsapp'); }
    return toPng(cardSvg(c), 1200, 1680).then(function (blob) {
      var f = new File([blob], fileName(c), { type: 'image/png' });
      var data = navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f], text: text, title: 'Minha carta de atleta' } : { text: text, title: 'Minha carta de atleta' };
      return navigator.share(data).then(function () { return 'share'; });
    }).catch(function (e) { if (e && e.name === 'AbortError') return 'cancel'; fallback(); return 'whatsapp'; });
  }

  A.insertCard = function (d) {
    last = d; var laudo = $('.laudo'), more = $('#rcMore'); if (!laudo || !more) return;
    var old0 = $('.pcard-wrap'); if (old0) old0.remove();
    if (d.card && d.card.nome === 'Sem kit verificado') return;   // sem recomendação não há carta
    var old = $('.pcard-wrap'); if (old) old.remove();
    var s = doc.createElement('section'); s.className = 'pcard-wrap'; s.setAttribute('aria-labelledby', 'pcTitle');
    s.innerHTML = '<h4 id="pcTitle">🃏 Sua carta de atleta</h4><div class="pcard-grid"><div class="pcard-view" id="pcView"></div><div class="pcard-side">' +
      '<label for="pcName">Nome do atleta</label><input id="pcName" type="text" maxlength="24" autocomplete="nickname" placeholder="Digite o seu nome de atleta" value="' + esc(A.state().name) + '">' +
      '<p class="note">A carta mostra o perfil <b>editorial</b> do seu setup (0–99), não uma medição do seu jogo. O nível sobe com o seu XP.</p>' +
      '<div class="pcard-act"><button type="button" class="btn-redo" id="pcDl">📥 Baixar carta (PNG)</button><button type="button" class="btn-cyan" id="pcShare">📲 Compartilhar</button><button type="button" class="btn-ghost" id="pcHall">🏆 Sala de troféus</button></div>' +
      '<p class="note" id="pcMsg" role="status"></p></div></div>';
    more.parentNode.insertBefore(s, more); render();
    var timer = null, inp = $('#pcName', s), msg = $('#pcMsg', s);
    inp.addEventListener('input', function () {
      var st = A.state(); st.name = G.sanitize({ v: 1, name: inp.value }).name; clearTimeout(timer); timer = setTimeout(function () { A.save(); render(); }, 120);
      var ln = $('#laudoName'); if (ln) { ln.value = st.name; ln.dispatchEvent(new Event('input', { bubbles: true })); }   // o PDF usa o mesmo nome
    });
    inp.addEventListener('change', function () { if (A.state().name) A.unlock('player_card'); });
    $('#pcDl', s).addEventListener('click', function () { msg.textContent = 'Gerando a imagem…'; download().then(function (n) { msg.textContent = 'Carta baixada: ' + n; }, function () { msg.textContent = 'Não foi possível gerar a imagem neste navegador.'; }); });
    $('#pcShare', s).addEventListener('click', function () { share().then(function (r) { if (r === 'whatsapp') msg.textContent = 'Abrimos o WhatsApp com o texto da carta.'; else if (r === 'share') msg.textContent = 'Carta compartilhada!'; }); });
    $('#pcHall', s).addEventListener('click', function () { A.openHall(); });
    // inclinação 3D leve com o mouse
    var v = $('#pcView', s);
    v.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var r = v.getBoundingClientRect(); v.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 14).toFixed(1) + 'deg'); v.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 12).toFixed(1) + 'deg'); v.style.setProperty('--sx', ((e.clientX - r.left) / r.width * 100).toFixed(0) + '%'); });
    v.addEventListener('pointerleave', function () { v.style.setProperty('--rx', '0deg'); v.style.setProperty('--ry', '0deg'); });
  };
  A.cardSvg = cardSvg; A.cardDownload = download;
  if (window.MW_LAST_RESULT && $('#rcMore')) A.insertCard(window.MW_LAST_RESULT);   // laudo restaurado antes de a arena carregar
})();
