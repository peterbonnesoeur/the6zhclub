/* Canvas posters: weekly run poster (4:5), run story (9:16), game story (9:16).
   Uses the live Studio colors so every export matches the current theme. */
(function () {
  'use strict';
  var NS = window.SixZH = window.SixZH || {};

  function colors() {
    var cs = getComputedStyle(document.documentElement);
    var t = NS.themeState || {};
    return {
      accent: (cs.getPropertyValue('--accent') || '#FC4C02').trim(),
      accentInk: (cs.getPropertyValue('--accent-ink') || '#FFFFFF').trim(),
      bg: t.dark || '#0C0D0E',
      ink: '#FFFFFF',
      muted: '#A0A3A8',
      line: 'rgba(255,255,255,0.12)',
      display: (t.font || 'Space Grotesk')
    };
  }

  function ready(c) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('800 80px "' + c.display + '"'),
      document.fonts.load('700 80px "Space Grotesk"'),
      document.fonts.load('700 40px "JetBrains Mono"'),
      document.fonts.load('500 40px "JetBrains Mono"'),
      document.fonts.load('600 40px Inter')
    ]).catch(function () {}).then(loadLogo);
  }

  function canvas(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    return cv;
  }

  /* Standard 400 m track (84.39 m straights, 36.5 m inner radius, 8 lanes x 1.22 m).
     s = px per metre; vertical = rotate 90deg for portrait posters. */
  function track(ctx, cx, cy, s, c, vertical) {
    var L = 84.39 / 2, R0 = 36.5, LW = 1.22, N = 8, RO = R0 + N * LW;
    function stad(r) {
      ctx.moveTo((-L) * s, -r * s); ctx.lineTo(L * s, -r * s);
      ctx.arc(L * s, 0, r * s, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-L * s, r * s);
      ctx.arc(-L * s, 0, r * s, Math.PI / 2, Math.PI * 1.5);
      ctx.closePath();
    }
    ctx.save(); ctx.translate(cx, cy); if (vertical) ctx.rotate(Math.PI / 2);
    ctx.beginPath(); stad(RO); stad(R0);
    ctx.globalAlpha = 0.16; ctx.fillStyle = c.accent; ctx.fill('evenodd');
    ctx.globalAlpha = 1; ctx.strokeStyle = c.line; ctx.lineWidth = 2;
    for (var i = 0; i <= N; i++) { ctx.beginPath(); stad(R0 + i * LW); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 6; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(L * s, R0 * s); ctx.lineTo(L * s, RO * s); ctx.stroke();
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* Official logo for canvas. Only a same-origin or CORS-enabled image keeps the canvas exportable. */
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
  function logo(ctx, x, y, size, c) {
    if (logoImg) {
      var h = size * 1.25, w = h * logoImg.width / logoImg.height;
      ctx.drawImage(logoImg, x - size * 0.05, y - size * 0.95, w, h);
      return w;
    }
    return drawnLogo(ctx, x, y, size, c);
  }
  /* Typographic 6:ZH lockup (fallback) */
  function drawnLogo(ctx, x, y, size, c) {
    ctx.save(); ctx.fillStyle = c.ink; ctx.textBaseline = 'alphabetic';
    ctx.font = '700 ' + size + 'px "Space Grotesk"';
    ctx.fillText('6', x, y);
    var w6 = ctx.measureText('6').width;
    var dot = size * 0.1, cx = x + w6 + size * 0.14;
    ctx.beginPath(); ctx.arc(cx, y - size * 0.52, dot, 0, 7); ctx.fill();
    ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(cx, y - size * 0.16, dot, 0, 7); ctx.fill();
    ctx.fillStyle = c.ink; ctx.fillText('ZH', cx + size * 0.14, y);
    var full = cx + size * 0.14 + ctx.measureText('ZH').width - x;
    ctx.font = '600 ' + Math.round(size * 0.2) + 'px Inter';
    ctx.letterSpacing = Math.round(size * 0.12) + 'px';
    ctx.fillText('we run', x + 2, y + size * 0.36);
    ctx.restore();
    return full;
  }

  function fitText(ctx, text, maxW, size, weight, family) {
    do { ctx.font = weight + ' ' + size + 'px "' + family + '"'; size -= 4; } while (ctx.measureText(text).width > maxW && size > 20);
  }

  /* ---------------- weekly run poster ---------------- */
  function runPoster(story) {
    var c = colors();
    var T = NS.time, run = T.nextRun();
    var W = 1080, H = story ? 1920 : 1350;
    var cv = canvas(W, H), ctx = cv.getContext('2d');
    return ready(c).then(function () {
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
      track(ctx, W + (story ? 170 : 150), H * (story ? .55 : .56), story ? 9.5 : 7.5, c, true);
      ctx.fillStyle = c.accent; ctx.fillRect(0, 0, W, 16);
      logo(ctx, 80, 170, 110, c);
      ctx.fillStyle = c.muted; ctx.font = '500 30px "JetBrains Mono"'; ctx.textAlign = 'right';
      ctx.fillText('#SpeedUpYourSunrise', W - 80, 120); ctx.textAlign = 'left';

      var p = T.parts(run.start);
      var date = run.start.toLocaleDateString('en-GB', { timeZone: T.TZ, weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
      var top = story ? 520 : 330;
      ctx.fillStyle = c.accent; ctx.font = '700 36px "JetBrains Mono"';
      ctx.fillText(run.special ? 'SPECIAL EDITION' : 'NEXT RUN', 80, top);
      ctx.fillStyle = c.ink; fitText(ctx, date, W - 160, 150, 800, c.display);
      ctx.letterSpacing = '-6px'; ctx.fillText(date, 74, top + 150); ctx.letterSpacing = '0px';
      ctx.fillStyle = c.accent; ctx.font = '800 260px "' + c.display + '"'; ctx.letterSpacing = '-12px';
      ctx.fillText(T.pad(p.h) + ':' + T.pad(p.mi), 64, top + 400); ctx.letterSpacing = '0px';
      ctx.fillStyle = c.ink; fitText(ctx, run.title, W - 160, 58, 700, 'Space Grotesk');
      ctx.fillText(run.title, 80, top + 490);

      var lt = T.light(run.start), s = lt, gap = lt.gap;
      var rows = [
        ['MEET', 'Bürkliplatz, Zürich'],
        ['FINISH', '@JUNG Schanzengraben'],
        ['RUN', '±6 km · 6:00–6:30 /km'],
        lt.headlamp ? ['LIGHT', '🔦 Headlamp run · first light ' + T.hm(s.civil)] : ['SUNRISE', T.hm(s.rise) + (gap > 0 ? '  ·  ' + gap + ' min after start' : '  ·  sun is up')]
      ];
      var y = top + (story ? 590 : 570);
      rows.forEach(function (r) {
        ctx.fillStyle = c.line; ctx.fillRect(80, y - 52, W - 160, 2);
        ctx.fillStyle = c.muted; ctx.font = '500 28px "JetBrains Mono"'; ctx.fillText(r[0], 80, y);
        ctx.fillStyle = c.ink; ctx.font = '600 36px Inter'; ctx.fillText(r[1], 300, y);
        y += story ? 110 : 80;
      });
      footer(ctx, W, H, c, 'FREE · NO SIGN-UP · ALL PACES');
      return cv;
    });
  }

  function footer(ctx, W, H, c, left) {
    ctx.fillStyle = c.accent; ctx.fillRect(0, H - 120, W, 120);
    ctx.fillStyle = c.accentInk; ctx.font = '700 28px "JetBrains Mono"';
    ctx.fillText(left, 80, H - 50);
    ctx.textAlign = 'right'; ctx.fillText('@the6zhclub', W - 80, H - 50); ctx.textAlign = 'left';
  }

  /* ---------------- game story ---------------- */
  function gameStory(r) {
    var c = colors(), W = 1080, H = 1920;
    var cv = canvas(W, H), ctx = cv.getContext('2d');
    return ready(c).then(function () {
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
      track(ctx, W + 170, 1000, 9.5, c, true);
      ctx.fillStyle = c.accent; ctx.fillRect(0, 0, W, 16);
      logo(ctx, 80, 190, 120, c);
      ctx.fillStyle = c.muted; ctx.font = '500 32px "JetBrains Mono"';
      ctx.fillText('05:45 → OUT THE DOOR!', 80, 380);
      ctx.fillText('DOOR SPLIT', 80, 520);
      ctx.fillStyle = c.accent; ctx.font = '700 250px "JetBrains Mono"'; ctx.letterSpacing = '-10px';
      ctx.fillText(r.split.toFixed(2) + 's', 64, 760); ctx.letterSpacing = '0px';
      if (r.pb) {
        ctx.fillStyle = c.accent; roundRect(ctx, 80, 810, 420, 70, 12); ctx.fill();
        ctx.fillStyle = c.accentInk; ctx.font = '700 32px "JetBrains Mono"'; ctx.fillText('NEW PERSONAL BEST', 104, 857);
      }
      ctx.fillStyle = c.ink; ctx.letterSpacing = '-4px';
      wrap(ctx, r.verdict, 80, 1010, W - 160, 110, 104, c.display);
      ctx.letterSpacing = '0px';
      var gx = 80, gw = (W - 160 - 3 * 20) / 4;
      r.grades.forEach(function (g, i) {
        var x = gx + i * (gw + 20);
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(ctx, x, 1260, gw, 170, 18); ctx.fill();
        ctx.textAlign = 'center'; ctx.font = '64px sans-serif'; ctx.fillText(g.icon, x + gw / 2, 1338);
        ctx.fillStyle = g.grade === 'A' ? c.accent : c.ink; ctx.font = '700 52px "JetBrains Mono"'; ctx.fillText(g.grade, x + gw / 2, 1405);
        ctx.fillStyle = c.ink; ctx.textAlign = 'left';
      });
      [['CAFFEINE', r.caf], ['CARBS', r.carb], ['STOMACH', r.stom]].forEach(function (b, i) {
        var y = 1510 + i * 72;
        ctx.fillStyle = c.muted; ctx.font = '500 28px "JetBrains Mono"'; ctx.fillText(b[0], 80, y);
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; roundRect(ctx, 330, y - 26, 670, 28, 14); ctx.fill();
        ctx.fillStyle = c.accent; roundRect(ctx, 330, y - 26, Math.max(28, 670 * b[1] / 100), 28, 14); ctx.fill();
      });
      footer(ctx, W, H, c, '#SpeedUpYourSunrise · HOKA × PEAQ');
      return cv;
    });
  }

  function wrap(ctx, text, x, y, maxW, lh, size, fam) {
    ctx.font = '800 ' + size + 'px "' + fam + '"';
    var words = text.split(' '), line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; }
      else line = test;
    });
    ctx.fillText(line, x, y);
  }

  /* ---------------- share / download ---------------- */
  function deliver(cv, name, text, preferShare) {
    return new Promise(function (res) { cv.toBlob(res, 'image/png'); }).then(function (blob) {
      var file = new File([blob], name, { type: 'image/png' });
      if (preferShare && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], text: text }).then(function () { return 'shared'; }).catch(function () { return 'cancelled'; });
      }
      download(blob, name);
      return 'downloaded';
    });
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  NS.poster = { runPoster: runPoster, gameStory: gameStory, deliver: deliver, download: download };
})();
