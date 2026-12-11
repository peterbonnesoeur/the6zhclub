/* Visual maker: Instagram-ready images (story 9:16, post 4:5, square) drawn on canvas
   from the club's real routes, the live theme colors and the next run.
   Also: the game's story card, and share/download helpers. */
(function () {
  'use strict';
  var NS = window.SixZH = window.SixZH || {};
  var SIZES = { story: [1080, 1920], post: [1080, 1350], square: [1080, 1080] };

  function colors() {
    var cs = getComputedStyle(document.documentElement);
    var t = NS.themeState || {};
    return {
      accent: (cs.getPropertyValue('--accent') || '#FC4C02').trim(),
      accentInk: (cs.getPropertyValue('--accent-ink') || '#FFFFFF').trim(),
      dark: t.dark || '#0D0D0B', light: t.light || '#EFEBE3',
      bone: '#ECE8DF', ink: '#11110F', muted: '#8C877C',
      display: t.font || 'Archivo'
    };
  }

  function ready(c) {
    if (!document.fonts || !document.fonts.load) return loadLogo();
    return Promise.all([
      document.fonts.load('800 120px "' + c.display + '"'),
      document.fonts.load('800 120px Archivo'),
      document.fonts.load('600 30px Inter'),
      document.fonts.load('500 30px Inter')
    ]).catch(function () {}).then(loadLogo);
  }
  function canvas(w, h) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }

  /* ---------- official logo (same-origin or CORS only, so the canvas stays exportable) ---------- */
  var logoImg = null;
  function loadLogo() {
    if (logoImg !== null) return Promise.resolve(logoImg);
    var el = document.querySelector('.logo__img');
    var srcs = ['assets/logo.png'].concat(el && el.dataset.remote ? [el.dataset.remote] : []);
    function attempt(i) {
      if (i >= srcs.length) { logoImg = false; return Promise.resolve(false); }
      return new Promise(function (res) {
        var im = new Image(); im.crossOrigin = 'anonymous';
        im.onload = function () {
          try { var t = canvas(1, 1).getContext('2d'); t.drawImage(im, 0, 0); t.getImageData(0, 0, 1, 1); logoImg = im; res(im); }
          catch (e) { res(attempt(i + 1)); }
        };
        im.onerror = function () { res(attempt(i + 1)); };
        im.src = srcs[i];
      });
    }
    return attempt(0);
  }
  /* draws the logo with its top-left at (x, y), height h, in color `col` (logo PNG is white) */
  function logo(ctx, x, y, h, col) {
    if (logoImg) {
      var w = h * logoImg.width / logoImg.height;
      if (col.toLowerCase() === '#ffffff' || col === '#ECE8DF') { ctx.drawImage(logoImg, x, y, w, h); return w; }
      var t = canvas(Math.ceil(w), Math.ceil(h)), tc = t.getContext('2d');
      tc.drawImage(logoImg, 0, 0, w, h); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, w, h);
      ctx.drawImage(t, x, y); return w;
    }
    var size = h * 0.72;
    ctx.save(); ctx.fillStyle = col; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 ' + size + 'px Archivo';
    var by = y + size * 0.9;
    ctx.fillText('6', x, by);
    var w6 = ctx.measureText('6').width, dot = size * 0.1, cx = x + w6 + size * 0.14;
    ctx.beginPath(); ctx.arc(cx, by - size * 0.52, dot, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, by - size * 0.16, dot, 0, 7); ctx.fill();
    ctx.fillText('ZH', cx + size * 0.14, by);
    ctx.font = '600 ' + Math.round(size * 0.2) + 'px Inter'; ctx.letterSpacing = Math.round(size * 0.12) + 'px';
    ctx.fillText('we run', x + 2, by + size * 0.36);
    ctx.restore();
    return size * 2.6;
  }

  /* ---------- type helpers ---------- */
  function cond(ctx, px, fam) { ctx.font = '800 ' + px + 'px "' + fam + '", Archivo, sans-serif'; try { ctx.fontStretch = 'extra-condensed'; } catch (e) {} }
  function plain(ctx) { try { ctx.fontStretch = 'normal'; } catch (e) {} ctx.letterSpacing = '0px'; }
  function caps(ctx, text, x, y, px, col, align) {
    plain(ctx); ctx.font = '600 ' + px + 'px Inter'; ctx.letterSpacing = Math.round(px * 0.16) + 'px';
    ctx.fillStyle = col; ctx.textAlign = align || 'left'; ctx.fillText(text.toUpperCase(), x, y); ctx.textAlign = 'left'; ctx.letterSpacing = '0px';
  }
  function fit(ctx, text, maxW, px, fam) { do { cond(ctx, px, fam); px -= 4; } while (ctx.measureText(text).width > maxW && px > 30); return px + 4; }

  /* ---------- grain ---------- */
  var grainTile = null;
  function grain(ctx, W, H, a) {
    if (!grainTile) {
      grainTile = canvas(256, 256);
      var g = grainTile.getContext('2d'), id = g.createImageData(256, 256);
      for (var i = 0; i < id.data.length; i += 4) { var v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
    }
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(grainTile, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  function vignette(ctx, W, H, strength) {
    var g = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.2, W / 2, H * 0.5, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + strength + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- routes / map geometry (from js/map-data.js) ---------- */
  function routeBox(list) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    list.forEach(function (r) {
      var n = r.d.match(/-?\d+(\.\d+)?/g).map(Number);
      for (var i = 0; i < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
    });
    return [x0, y0, x1, y1];
  }
  function fitBox(b, rx, ry, rw, rh) {
    var bw = b[2] - b[0], bh = b[3] - b[1], k = Math.min(rw / bw, rh / bh);
    return { k: k, ox: rx + (rw - bw * k) / 2 - b[0] * k, oy: ry + (rh - bh * k) / 2 - b[1] * k };
  }
  function pickRoutes(sel) {
    var D = NS.mapData; if (!D) return [];
    return sel === 'all' || sel == null ? D.routes : D.routes.filter(function (r) { return r.date === sel; });
  }

  function drawTrails(ctx, list, tf, c, light) {
    ctx.save(); ctx.translate(tf.ox, tf.oy); ctx.scale(tf.k, tf.k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var paths = list.map(function (r) { return new Path2D(r.d); });
    var single = list.length === 1;
    if (!light) ctx.globalCompositeOperation = 'lighter';
    // glow
    ctx.strokeStyle = c.accent; ctx.shadowColor = c.accent; ctx.shadowBlur = 28;
    ctx.globalAlpha = single ? 0.7 : 0.24; ctx.lineWidth = (single ? 20 : 14) / tf.k;
    paths.forEach(function (p) { ctx.stroke(p); });
    // core
    ctx.shadowBlur = 0; ctx.globalAlpha = single ? 1 : 0.5;
    ctx.strokeStyle = light ? c.accent : '#FFE2CC'; ctx.lineWidth = (single ? 5 : 2.6) / tf.k;
    paths.forEach(function (p) { ctx.stroke(p); });
    ctx.restore();
    // start + finish
    var D = NS.mapData;
    function dot(p, fill, ring) {
      var x = tf.ox + p[0] * tf.k, y = tf.oy + p[1] * tf.k;
      ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = ring; ctx.stroke();
    }
    dot(D.start, c.accent, light ? c.light : '#0D0D0B');
    dot(D.finish, light ? c.ink : c.bone, light ? c.light : '#0D0D0B');
  }

  function drawMap(ctx, tf, W, H, c) {
    var L = NS.mapData.layers;
    ctx.save(); ctx.translate(tf.ox, tf.oy); ctx.scale(tf.k, tf.k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function fillL(d, col) { if (d) { ctx.fillStyle = col; ctx.fill(new Path2D(d)); } }
    function strokeL(d, col, w, dash) { if (d) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(new Path2D(d)); } }
    fillL(L.green, '#DAD9CB'); fillL(L.water, '#C6C9C8'); strokeL(L.waterline, '#C6C9C8', 6);
    strokeL(L.path, '#BDB8AC', 1.6, [5, 5]); strokeL(L.rail, '#A9A498', 2.2);
    strokeL(L.minor, '#FAF8F3', 6); strokeL(L.major, '#FFFFFF', 11);
    ctx.restore();
  }

  function track(ctx, cx, cy, s, col, vertical) {
    var L = 84.39 / 2, R0 = 36.5, LW = 1.22, N = 8;
    function stad(r) {
      ctx.moveTo(-L * s, -r * s); ctx.lineTo(L * s, -r * s);
      ctx.arc(L * s, 0, r * s, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-L * s, r * s); ctx.arc(-L * s, 0, r * s, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
    }
    ctx.save(); ctx.translate(cx, cy); if (vertical) ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = col;
    for (var i = 0; i <= N; i++) { ctx.globalAlpha = i === 0 ? 0.6 : 0.2; ctx.lineWidth = i === 0 ? 2.5 : 1.5; ctx.beginPath(); stad(R0 + i * LW); ctx.stroke(); }
    ctx.restore();
  }

  /* ---------- the main renderer ---------- */
  /* opts: { format: story|post|square, style: trails|map|track, route: 'all'|date, content: next|route } */
  function render(opts) {
    opts = opts || {};
    var c = colors(), T = NS.time, sz = SIZES[opts.format] || SIZES.story, W = sz[0], H = sz[1];
    var cv = canvas(W, H), ctx = cv.getContext('2d');
    var light = opts.style === 'map';
    var bg = light ? c.light : c.dark, fg = light ? c.ink : c.bone, mut = light ? '#6E695F' : c.muted;
    return ready(c).then(function () {
      var M = 72, list = pickRoutes(opts.route), story = opts.format === 'story', square = opts.format === 'square';
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // header
      logo(ctx, M, M, square ? 84 : 104, fg);
      caps(ctx, '#SpeedUpYourSunrise', W - M, M + 34, 22, mut, 'right');
      caps(ctx, 'Zürich · every Tuesday', W - M, M + 70, 22, mut, 'right');

      // text block sizes (laid out from the bottom up so nothing overlaps)
      var bigPx0 = square ? 150 : story ? 190 : 170, accPx = square ? 120 : story ? 160 : 140;
      var yFoot = H - M, yRule = yFoot - 38, yExtra = yRule - 34, ySub = yExtra - 44;
      var yAcc = ySub - 46, yBig = yAcc - accPx * 0.98, yKick = yBig - bigPx0 * 0.92 - 18;
      var top = M + (square ? 130 : 170), artH = yKick - 60 - top;

      // art area
      if (opts.style === 'track') {
        track(ctx, W / 2, top + artH / 2, Math.min(artH / 92.5, (W - 2 * M) / 177) * (story ? 1.25 : 0.95), fg, story);
        var sTF = fitBox(routeBox(list), M + 40, top + 40, W - 2 * M - 80, artH - 80);
        drawTrails(ctx, list, sTF, c, false);
      } else if (list.length) {
        var tf = fitBox(routeBox(list), M, top, W - 2 * M, artH);
        if (light) {
          var cx0 = M, cy0 = top - 20, cw = W - 2 * M, ch = artH + 40;
          ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx0, cy0, cw, ch, 6); else ctx.rect(cx0, cy0, cw, ch); ctx.clip();
          ctx.fillStyle = '#E4E0D6'; ctx.fillRect(cx0, cy0, cw, ch);
          // keep the whole card covered by map data: zoom in until it is, then clamp the offsets
          var MD = NS.mapData, k2 = Math.max(tf.k * 0.86, cw / MD.w, ch / MD.h);
          var rb = routeBox(list), rcx = (rb[0] + rb[2]) / 2, rcy = (rb[1] + rb[3]) / 2;
          var ox = cx0 + cw / 2 - rcx * k2, oy = cy0 + ch / 2 - rcy * k2;
          ox = Math.min(cx0, Math.max(cx0 + cw - MD.w * k2, ox)); oy = Math.min(cy0, Math.max(cy0 + ch - MD.h * k2, oy));
          var tf2 = { k: k2, ox: ox, oy: oy };
          drawMap(ctx, tf2, W, H, c); drawTrails(ctx, list, tf2, c, true); ctx.restore();
          ctx.strokeStyle = 'rgba(17,17,15,.25)'; ctx.lineWidth = 1.5; ctx.strokeRect(cx0, cy0, cw, ch);
          caps(ctx, 'Zürich · 47.366 N 8.541 E', cx0 + cw - 18, cy0 + ch - 20, 18, '#6E695F', 'right');
        } else drawTrails(ctx, list, tf, c, light);
      }

      // text block
      var run = T.nextRun(), single = list.length === 1 && opts.content === 'route';
      var kicker, big, accentLine, sub, extra = '';
      if (single) {
        var r = list[0], d = new Date(r.date + 'T12:00:00');
        kicker = 'A Tuesday route';
        big = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        accentLine = r.km.toFixed(1) + ' KM';
        sub = 'Bürkliplatz → JUNG Schanzengraben';
      } else {
        var lt = T.light(run.start);
        kicker = run.special ? run.title : 'Next run';
        big = run.start.toLocaleDateString('en-GB', { timeZone: T.TZ, weekday: 'short', day: 'numeric', month: 'short' });
        accentLine = '06:15';
        sub = 'Bürkliplatz → coffee @ JUNG · ±6 km';
        if (lt.headlamp) extra = '🔦 Headlamp run · first light ' + T.hm(lt.civil);
        else if (lt.state === 'dawn') extra = 'Sunrise ' + T.hm(lt.rise) + ' · we run into it';
        if (opts.route !== 'all' && list.length === 1) extra = (extra ? extra + ' · ' : '') + 'route of ' + new Date(list[0].date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      }
      caps(ctx, kicker, M, yKick, 24, c.accent);
      var px = fit(ctx, big.toUpperCase(), W - 2 * M, bigPx0, c.display);
      cond(ctx, px, c.display); ctx.fillStyle = fg; ctx.fillText(big.toUpperCase(), M - 4, yBig);
      cond(ctx, accPx, c.display); ctx.fillStyle = c.accent; ctx.fillText(accentLine, M - 4, yAcc);
      plain(ctx); ctx.font = '500 30px Inter'; ctx.fillStyle = fg; ctx.fillText(sub, M, ySub);
      if (extra) { ctx.font = '500 26px Inter'; ctx.fillStyle = mut; ctx.fillText(extra, M, yExtra); }

      // footer
      ctx.fillStyle = light ? 'rgba(17,17,15,.18)' : 'rgba(236,232,223,.16)'; ctx.fillRect(M, yRule, W - 2 * M, 1.5);
      caps(ctx, '@the6zhclub', M, H - M, 22, fg);
      caps(ctx, 'free · no sign-up · all paces', W - M, H - M, 22, mut, 'right');

      if (!light) vignette(ctx, W, H, 0.45);
      grain(ctx, W, H, light ? 0.16 : 0.22);
      return cv;
    });
  }

  function caption(opts) {
    var T = NS.time, run = T.nextRun();
    var date = run.start.toLocaleDateString('en-GB', { timeZone: T.TZ, weekday: 'long', day: 'numeric', month: 'long' });
    var lt = T.light(run.start);
    return run.title.toLowerCase() + ' | ' + date.toLowerCase() + ' | 6:15am\n' +
      'meet @ bürkliplatz, zurich | 6km social run | followed by ☕️ @ jung' + (lt.headlamp ? '\n🔦 bring a headlamp' : '') +
      '\n\n#SpeedUpYourSunrise @the6zhclub';
  }

  /* ---------- game story (05:45 → out the door) ---------- */
  function sticker(ctx, text, x, y, px, bg, fg, rot) {
    plain(ctx); cond(ctx, px, 'Archivo'); try { ctx.fontStretch = 'condensed'; } catch (e) {}
    var w = ctx.measureText(text).width, padX = px * 0.42, h = px * 1.2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(8, 8, w + padX * 2, h);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w + padX * 2, h);
    ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.fillText(text, padX, h / 2 + px * 0.05);
    ctx.restore(); ctx.textBaseline = 'alphabetic';
    return w + padX * 2;
  }
  function gameStory(r) {
    var c = colors(), W = 1080, H = 1920, M = 72;
    var cv = canvas(W, H), ctx = cv.getContext('2d');
    return ready(c).then(function () {
      ctx.fillStyle = c.dark; ctx.fillRect(0, 0, W, H);
      // sunrise glow + track lanes at the bottom
      var g = ctx.createRadialGradient(W / 2, H + 260, 60, W / 2, H + 260, 1100);
      g.addColorStop(0, c.accent); g.addColorStop(0.35, /^#[0-9a-f]{6}$/i.test(c.accent) ? c.accent + '88' : 'rgba(252,76,2,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.85; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      for (var i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(236,232,223,' + (0.03 + i * 0.012) + ')'; ctx.fillRect(0, 1180 + i * 70, W, 2); }
      // giant outline 05:45 behind everything
      cond(ctx, 520, 'Archivo'); ctx.strokeStyle = 'rgba(236,232,223,.08)'; ctx.lineWidth = 3; ctx.strokeText('05:45', M - 20, 1060);

      logo(ctx, M, M, 104, c.bone);
      caps(ctx, '05:45 → out the door', W - M, M + 34, 22, c.muted, 'right');
      caps(ctx, 'a game by @the6zhclub', W - M, M + 70, 22, c.muted, 'right');

      caps(ctx, 'Door split', M, 420, 26, c.accent);
      ctx.save(); ctx.shadowColor = c.accent; ctx.shadowBlur = 60;
      cond(ctx, 380, c.display); ctx.fillStyle = c.accent; ctx.fillText(r.split.toFixed(2) + 's', M - 10, 760); ctx.restore();
      var sx = M;
      if (r.pb) sx += sticker(ctx, 'NEW PB', sx, 800, 54, c.bone, c.ink, -0.05) + 24;
      sticker(ctx, 'BEAT MY TIME', sx, 812, 54, c.accent, c.accentInk, 0.035);

      var px = Math.min(fit(ctx, r.verdict, W - 2 * M, 150, c.display), 150);
      cond(ctx, px, c.display); ctx.fillStyle = c.bone;
      wrap(ctx, r.verdict, M - 4, 1130, W - 2 * M, px * 0.92, px, c.display);

      // results sheet: 01 ALARM ........ A
      var names = ['Alarm', 'Espresso', 'Carbs', 'Door'];
      r.grades.forEach(function (gr, i) {
        var y = 1270 + i * 96;
        ctx.fillStyle = 'rgba(236,232,223,.14)'; ctx.fillRect(M, y + 30, W - 2 * M, 1.5);
        cond(ctx, 44, 'Archivo'); ctx.fillStyle = i < 4 ? c.accent : c.bone; ctx.fillText('0' + (i + 1), M, y);
        plain(ctx); ctx.font = '600 30px Inter'; ctx.letterSpacing = '5px'; ctx.fillStyle = c.bone; ctx.fillText(names[i].toUpperCase(), M + 110, y - 4); ctx.letterSpacing = '0px';
        cond(ctx, 76, 'Archivo'); ctx.textAlign = 'right'; ctx.fillStyle = gr.grade === 'A' ? c.accent : c.bone; ctx.fillText(gr.grade, W - M, y + 8); ctx.textAlign = 'left';
      });
      [['Caffeine', r.caf], ['Carbs', r.carb], ['Stomach', r.stom]].forEach(function (b, i) {
        var x = M + i * ((W - 2 * M + 30) / 3), w = (W - 2 * M - 60) / 3, y = 1690;
        caps(ctx, b[0], x, y, 18, c.muted);
        ctx.fillStyle = 'rgba(236,232,223,.14)'; ctx.fillRect(x, y + 16, w, 8);
        ctx.fillStyle = c.bone; ctx.fillRect(x, y + 16, w * Math.max(0, b[1]) / 100, 8);
      });
      caps(ctx, 'Play at the6zhclub.com', M, H - M, 24, c.bone);
      caps(ctx, '#SpeedUpYourSunrise', W - M, H - M, 22, c.bone, 'right');
      vignette(ctx, W, H, 0.35); grain(ctx, W, H, 0.22);
      return cv;
    });
  }
  function wrap(ctx, text, x, y, maxW, lh, px, fam) {
    cond(ctx, px, fam);
    var words = text.split(' '), line = '', lines = [];
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y - (lines.length - 1 - i) * lh); });
  }

  /* ---------- share / download ---------- */
  function toFile(cv, name) { return new Promise(function (res) { cv.toBlob(function (b) { res(new File([b], name, { type: 'image/png' })); }, 'image/png'); }); }
  function deliver(cv, name, text, preferShare) {
    return toFile(cv, name).then(function (file) {
      if (preferShare && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], text: text }).then(function () { return 'shared'; }).catch(function () { return 'cancelled'; });
      }
      download(file, name);
      return 'downloaded';
    });
  }
  /* "Share to Instagram": native share sheet on phones (pick Instagram → Story / Post / DM).
     Elsewhere: save the PNG, copy the caption, open Instagram. */
  function shareToInstagram(cv, name, text) {
    return deliver(cv, name, text, true).then(function (res) {
      if (res === 'downloaded') {
        if (NS.copy) NS.copy(text, 'Image saved, caption copied: post it on Instagram');
        try { window.open('https://www.instagram.com/', '_blank', 'noopener'); } catch (e) {}
      }
      return res;
    });
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  NS.poster = { render: render, caption: caption, gameStory: gameStory, deliver: deliver, shareToInstagram: shareToInstagram, download: download };
})();
