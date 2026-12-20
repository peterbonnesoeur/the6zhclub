/* Design Studio: live color picker + exports (theme.css, tokens.json, share link, posters). */
(function () {
  'use strict';
  var NS = window.SixZH = window.SixZH || {};
  var root = document.documentElement;

  var DEFAULTS = { accent: '#FC4C02', light: '#EFEBE3', dark: '#0D0D0B', font: 'Archivo', radius: 4 };
  var ACCENTS = [
    ['Strava', '#FC4C02'], ['Signal', '#E5281E'], ['Acid', '#D4FF3A'], ['Lake', '#3FA7C9'],
    ['Tram 11', '#0057A8'], ['Gipfeli', '#E2A23B'], ['Bone', '#ECE8DF'], ['Ink', '#11110F']
  ];
  var LIGHTS = [['Bone', '#EFEBE3'], ['Paper', '#FFFFFF'], ['Fog', '#E6E7E3'], ['Sand', '#E9E1D3']];
  var DARKS = [['Night', '#0D0D0B'], ['Ink', '#000000'], ['Lake night', '#0B1116'], ['Moss', '#0E110D']];

  /* ---------- color maths ---------- */
  function hexToRgb(h) {
    h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function rgbToHex(r) { return '#' + r.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join('').toUpperCase(); }
  function mix(a, b, t) { var x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function lum(h) {
    return hexToRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function contrast(a, b) { var l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function rgba(h, a) { var r = hexToRgb(h); return 'rgba(' + r.join(', ') + ', ' + a + ')'; }
  function validHex(v) { return /^#?[0-9a-f]{6}$/i.test(v); }
  function norm(v) { return ('#' + v.replace('#', '')).toUpperCase(); }

  /* ---------- derive full token set ---------- */
  function tokens(s) {
    var ink = contrast(s.accent, '#FFFFFF') >= contrast(s.accent, '#11110F') ? '#FFFFFF' : '#11110F';
    var hover = lum(s.accent) > 0.5 ? mix(s.accent, '#000000', 0.12) : mix(s.accent, '#000000', 0.11);
    var lInk = '#11110F', dInk = '#ECE8DF';
    return {
      accent: s.accent, accentHover: hover, accentInk: ink, accentSoft: rgba(s.accent, 0.12),
      tram: '#0057A8', radius: s.radius + 'px', fontDisplay: s.font,
      light: { bg: s.light, surface: mix(s.light, lInk, 0.04), elev: mix(s.light, lInk, 0.085), ink: lInk, muted: mix(lInk, s.light, 0.36), line: mix(s.light, lInk, 0.14), lineStrong: lInk },
      dark: { bg: s.dark, surface: mix(s.dark, dInk, 0.045), elev: mix(s.dark, dInk, 0.085), ink: dInk, muted: mix(dInk, s.dark, 0.37), line: mix(s.dark, dInk, 0.15), lineStrong: dInk }
    };
  }

  function css(t) {
    function block(m) {
      return '  --bg: ' + m.bg + ';\n  --surface: ' + m.surface + ';\n  --elev: ' + m.elev + ';\n  --ink: ' + m.ink +
        ';\n  --muted: ' + m.muted + ';\n  --line: ' + m.line + ';\n  --line-strong: ' + m.lineStrong + ';\n';
    }
    return '/* THE 6:ZH CLUB — brand tokens (exported from the Studio panel). */\n' +
      ':root {\n  --accent: ' + t.accent + ';\n  --accent-hover: ' + t.accentHover + ';\n  --accent-ink: ' + t.accentInk +
      ';\n  --accent-soft: ' + t.accentSoft + ';\n  --tram: ' + t.tram + ';\n  --radius: ' + t.radius +
      ';\n  --font-display: "' + t.fontDisplay + '";\n  --ink-bg: ' + t.dark.bg + ';\n}\n' +
      ':root[data-theme="light"] {\n' + block(t.light) + '}\n' +
      ':root[data-theme="dark"] {\n' + block(t.dark) + '}\n';
  }

  /* ---------- state ---------- */
  var state = load();
  function load() {
    var s = Object.assign({}, DEFAULTS);
    // saved tweaks only apply while iterating with ?studio; visitors always get the club defaults
    if (document.documentElement.classList.contains('dev-studio')) { try { Object.assign(s, JSON.parse(localStorage.getItem('6zh-theme') || '{}')); } catch (e) {} }
    var m = location.hash.match(/theme=([^&]+)/);
    if (m) { try { Object.assign(s, JSON.parse(atob(decodeURIComponent(m[1])))); } catch (e) {} }
    return s;
  }
  function save() { try { localStorage.setItem('6zh-theme', JSON.stringify(state)); } catch (e) {} }
  function isDefault() { return Object.keys(DEFAULTS).every(function (k) { return String(DEFAULTS[k]).toUpperCase() === String(state[k]).toUpperCase(); }); }

  var styleEl = document.createElement('style'); styleEl.id = 'studio-theme';
  document.head.appendChild(styleEl);

  function apply() {
    var t = tokens(state);
    styleEl.textContent = isDefault() ? '' : css(t);
    NS.themeState = state;
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = state.accent;
    sync(t);
    save();
    document.dispatchEvent(new CustomEvent('6zh:theme'));
  }

  /* ---------- UI ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var panel = $('#studio'), scrim = $('#studio-scrim');

  function swatches(el, list, prop) {
    el.innerHTML = '';
    list.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'swatch'; b.style.background = c[1];
      b.title = c[0] + ' ' + c[1]; b.setAttribute('aria-label', c[0] + ' ' + c[1]); b.dataset.v = c[1];
      b.addEventListener('click', function () { state[prop] = c[1]; apply(); });
      el.appendChild(b);
    });
  }
  swatches($('#sw-accent'), ACCENTS, 'accent');
  swatches($('#sw-light'), LIGHTS, 'light');
  swatches($('#sw-dark'), DARKS, 'dark');

  ['accent', 'light', 'dark'].forEach(function (k) {
    var color = $('#in-' + k), hex = $('#in-' + k + '-hex');
    color.addEventListener('input', function () { state[k] = norm(color.value); apply(); });
    hex.addEventListener('input', function () { if (validHex(hex.value)) { state[k] = norm(hex.value); apply(); } });
    hex.addEventListener('blur', function () { hex.value = state[k]; });
  });
  function seg(id, prop, cast) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      state[prop] = cast ? cast(b.dataset.v) : b.dataset.v; apply();
    });
  }
  seg('#seg-font', 'font'); seg('#seg-radius', 'radius', Number);
  $('#seg-mode').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b && NS.setMode) NS.setMode(b.dataset.v);
  });

  function sync(t) {
    ['accent', 'light', 'dark'].forEach(function (k) {
      var color = $('#in-' + k), hex = $('#in-' + k + '-hex');
      color.value = state[k].toLowerCase();
      if (document.activeElement !== hex) hex.value = state[k];
      document.querySelectorAll('#sw-' + k + ' .swatch').forEach(function (s) { s.classList.toggle('is-on', s.dataset.v.toUpperCase() === state[k].toUpperCase()); });
    });
    document.querySelectorAll('#seg-font button').forEach(function (b) { b.classList.toggle('is-on', b.dataset.v === state.font); });
    document.querySelectorAll('#seg-radius button').forEach(function (b) { b.classList.toggle('is-on', +b.dataset.v === +state.radius); });
    var cr = contrast(t.accent, t.accentInk), el = $('#ct-accent');
    el.textContent = cr.toFixed(1) + ':1 ' + (cr >= 4.5 ? 'AA' : cr >= 3 ? 'AA large' : 'low');
    el.classList.toggle('bad', cr < 3);
  }
  NS.syncModeSeg = function (mode) {
    document.querySelectorAll('#seg-mode button').forEach(function (b) { b.classList.toggle('is-on', b.dataset.v === mode); });
  };

  /* open / close */
  var lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    scrim.hidden = false; panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false');
    setTimeout(function () { $('#studio-close').focus(); }, 50);
  }
  function close() {
    scrim.hidden = true; panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true');
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('.studio-open').forEach(function (b) { b.addEventListener('click', open); });
  $('#studio-close').addEventListener('click', close);
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) close(); });

  /* ---------- exports ---------- */
  function toast(msg) { if (NS.toast) NS.toast(msg); }
  function copy(text, msg) {
    var done = function () { toast(msg); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed'); } ta.remove();
    }
  }
  NS.copy = copy;
  function shareLink() {
    var enc = encodeURIComponent(btoa(JSON.stringify(state)));
    return location.href.split('#')[0] + '#theme=' + enc;
  }

  document.querySelector('.export__grid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-export]'); if (!b) return;
    var t = tokens(state), kind = b.dataset.export;
    if (kind === 'css') { NS.poster.download(new Blob([css(t)], { type: 'text/css' }), 'theme.css'); toast('theme.css saved: drop it into /css'); }
    if (kind === 'json') {
      var json = JSON.stringify({ name: 'THE 6:ZH CLUB', source: state, tokens: t }, null, 2);
      NS.poster.download(new Blob([json], { type: 'application/json' }), '6zh-tokens.json'); toast('tokens.json saved');
    }
    if (kind === 'copy') copy(css(t), 'CSS variables copied');
    if (kind === 'link') copy(shareLink(), 'Share link copied');
    if (kind === 'poster' || kind === 'story') {
      b.disabled = true;
      NS.poster.render({ format: kind === 'story' ? 'story' : 'post', style: 'trails', route: 'all', content: 'next' }).then(function (cv) {
        return NS.poster.deliver(cv, kind === 'story' ? '6zh-next-run-story.png' : '6zh-next-run.png', NS.poster.caption(), false);
      }).then(function () { toast('Poster saved'); b.disabled = false; });
    }
  });
  $('#studio-reset').addEventListener('click', function () {
    state = Object.assign({}, DEFAULTS); apply();
    if (location.hash.indexOf('theme=') > -1) history.replaceState(null, '', location.pathname);
    toast('Back to club defaults');
  });

  NS.studio = { tokens: tokens, css: css, contrast: contrast, get state() { return state; } };
  apply();
})();
