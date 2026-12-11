/* Vector map of central Zürich (embedded Overture/OSM data, no tiles, no API key)
   with the club's real Tuesday routes. Pan by drag, zoom by buttons/pinch/ctrl+wheel. */
(function () {
  'use strict';
  var NS = window.SixZH, D = NS.mapData;
  var svg = document.getElementById('map-svg'), wrap = document.getElementById('map-svg-wrap');
  if (!svg || !D) return;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function boxOf(d) {
    var n = d.match(/-?\d+(\.\d+)?/g).map(Number), b = [1e9, 1e9, -1e9, -1e9];
    for (var i = 0; i < n.length; i += 2) { b[0] = Math.min(b[0], n[i]); b[2] = Math.max(b[2], n[i]); b[1] = Math.min(b[1], n[i + 1]); b[3] = Math.max(b[3], n[i + 1]); }
    return b;
  }
  function union(bs) { return bs.reduce(function (a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }); }

  /* ---------- draw ---------- */
  el('rect', { x: 0, y: 0, width: D.w, height: D.h, fill: 'var(--map-land)' }, svg);
  var L = D.layers;
  [['green', 'm-green'], ['water', 'm-water'], ['waterline', 'm-wline'], ['path', 'm-path'], ['rail', 'm-rail'], ['tram', 'm-tram'], ['minor', 'm-minor'], ['major', 'm-major']]
    .forEach(function (l) { if (L[l[0]]) el('path', { d: L[l[0]], 'class': l[1] }, svg); });
  D.labels.forEach(function (lb) { var t = el('text', { x: lb[1], y: lb[2], 'class': 'm-label', 'text-anchor': 'middle' }, svg); t.textContent = lb[0]; });
  var rg = el('g', { 'class': 'm-routes' }, svg);
  var routeEls = D.routes.map(function (r) { var p = el('path', { d: r.d }, rg); p.dataset.date = r.date; return p; });
  function pin(p, label, fill, dx, anchor) {
    var g = el('g', { 'class': 'm-pin' }, svg);
    el('circle', { cx: p[0], cy: p[1], r: 26, fill: fill }, g);
    var t = el('text', { x: p[0] + dx * 1.5, y: p[1] + 20, 'text-anchor': anchor }, g); t.textContent = label;
  }
  pin(D.start, '06:15 Bürkliplatz', 'var(--accent)', 30, 'start');
  pin(D.finish, '☕ JUNG', 'var(--ink)', -30, 'end');

  /* ---------- viewBox camera ---------- */
  var allBox = union(D.routes.map(function (r) { return boxOf(r.d); }));
  var vb = null, anim = null;
  function aspect() { var r = wrap.getBoundingClientRect(); return r.width && r.height ? r.width / r.height : 4 / 3; }
  function fitTo(b, pad) {
    pad = pad == null ? 120 : pad;
    var w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2, a = aspect();
    if (w / h > a) h = w / a; else w = h * a;
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    return [cx - w / 2, cy - h / 2, w, h];
  }
  function clamp(v) {
    var w = Math.min(Math.max(v[2], 400), D.w), h = w * v[3] / v[2];
    if (h > D.h) { h = D.h; w = h * v[2] / v[3]; }
    return [Math.min(Math.max(v[0], 0), D.w - w), Math.min(Math.max(v[1], 0), D.h - h), w, h];
  }
  function set(v) { vb = clamp(v); svg.setAttribute('viewBox', vb.map(function (n) { return n.toFixed(1); }).join(' ')); }
  function go(target, ms) {
    target = clamp(target);
    if (!vb || ms === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return set(target);
    var from = vb.slice(), t0 = performance.now(); ms = ms || 700;
    cancelAnimationFrame(anim);
    (function step(now) {
      var t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 4);
      set(from.map(function (f, i) { return f + (target[i] - f) * e; }));
      if (t < 1) anim = requestAnimationFrame(step);
    })(t0);
  }
  function around(p, half) { return fitTo([p[0] - half, p[1] - half, p[0] + half, p[1] + half], 0); }
  var views = {
    routes: function () { return fitTo(allBox); },
    start: function () { return around(D.start, 320); },
    finish: function () { return around(D.finish, 320); },
    lake: function () { return fitTo([D.start[0] - 500, D.start[1] - 200, D.start[0] + 900, D.start[1] + 1300], 0); }
  };
  set(views.routes());
  window.addEventListener('resize', function () { set(fitTo([vb[0], vb[1], vb[0] + vb[2], vb[1] + vb[3]], 0)); });

  document.querySelector('.map-ctrl').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('.map-ctrl button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
    select(null);
    go(views[b.dataset.focus]());
  });
  function zoom(f, cx, cy) {
    cx = cx == null ? vb[0] + vb[2] / 2 : cx; cy = cy == null ? vb[1] + vb[3] / 2 : cy;
    return [cx - (cx - vb[0]) * f, cy - (cy - vb[1]) * f, vb[2] * f, vb[3] * f];
  }
  document.querySelector('.map-zoom').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) go(zoom(b.dataset.zoom === 'in' ? 0.6 : 1.6), 350);
  });
  // ctrl/cmd + wheel (and trackpad pinch) zooms; plain wheel keeps scrolling the page
  wrap.addEventListener('wheel', function (e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    var r = svg.getBoundingClientRect();
    set(zoom(Math.exp(e.deltaY * 0.01), vb[0] + (e.clientX - r.left) / r.width * vb[2], vb[1] + (e.clientY - r.top) / r.height * vb[3]));
  }, { passive: false });

  // drag to pan, two fingers to pinch
  var pts = {}, last = null;
  svg.addEventListener('pointerdown', function (e) {
    pts[e.pointerId] = [e.clientX, e.clientY];
    if (Object.keys(pts).length === 1 && e.pointerType === 'touch') return; // one finger scrolls the page
    svg.setPointerCapture(e.pointerId); last = null; cancelAnimationFrame(anim); wrap.classList.add('is-drag');
  });
  svg.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return;
    var ids = Object.keys(pts), r = svg.getBoundingClientRect(), k = vb[2] / r.width;
    if (e.pointerType !== 'touch' && ids.length === 1 && e.buttons) {
      var p = pts[e.pointerId];
      set([vb[0] - (e.clientX - p[0]) * k, vb[1] - (e.clientY - p[1]) * k, vb[2], vb[3]]);
    }
    pts[e.pointerId] = [e.clientX, e.clientY];
    if (ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (last) {
        var f = last.d / d, cx = vb[0] + (mx - r.left) * k, cy = vb[1] + (my - r.top) * k;
        var z = zoom(f, cx, cy); z[0] -= (mx - last.mx) * k; z[1] -= (my - last.my) * k; set(z);
      }
      last = { d: d, mx: mx, my: my };
    }
  });
  function up(e) { delete pts[e.pointerId]; last = null; if (!Object.keys(pts).length) wrap.classList.remove('is-drag'); }
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.style.touchAction = 'pan-y';

  /* ---------- route cards ---------- */
  var list = document.getElementById('routes'), cards = [];
  function fmt(date) { return new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
  D.routes.forEach(function (r, i) {
    var b = boxOf(r.d), pad = 40, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2, s = Math.max(w, h);
    var vx = (b[0] + b[2]) / 2 - s / 2, vy = (b[1] + b[3]) / 2 - s / 2;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'route'; btn.dataset.date = r.date;
    btn.innerHTML = '<svg viewBox="' + [vx, vy, s, s].map(Math.round).join(' ') + '" aria-hidden="true"><path d="' + r.d + '"/>' +
      '<circle cx="' + D.start[0] + '" cy="' + D.start[1] + '" r="' + (s / 40).toFixed(0) + '"/></svg>' +
      '<b>' + r.km.toFixed(1) + ' km</b><span>' + fmt(r.date) + '</span>';
    btn.addEventListener('click', function () { select(btn.classList.contains('is-sel') ? null : r.date, true); });
    list.appendChild(btn); cards.push(btn);
    r.box = b;
  });
  function select(date, focus) {
    rg.classList.toggle('has-sel', !!date);
    routeEls.forEach(function (p) { p.classList.toggle('is-sel', p.dataset.date === date); if (p.dataset.date === date) rg.appendChild(p); });
    cards.forEach(function (c) { c.classList.toggle('is-sel', c.dataset.date === date); });
    if (date && focus) {
      var r = D.routes.filter(function (x) { return x.date === date; })[0];
      go(fitTo(r.box, 90));
      document.querySelectorAll('.map-ctrl button').forEach(function (x) { x.classList.remove('is-on'); });
      if (wrap.getBoundingClientRect().top < 0) wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (NS.onRouteSelect) NS.onRouteSelect(date);
  }
  NS.map = { select: select };
})();
