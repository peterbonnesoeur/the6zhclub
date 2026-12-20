/* Vector map of central Zürich (embedded Overture/OSM data, no tiles, no API key)
   with the club's real Tuesday routes. Static display: every route layered, no pan or zoom. */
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
  var glow = el('g', { 'class': 'm-glow' }, svg);
  D.routes.forEach(function (r) { el('path', { d: r.d }, glow); });
  var rg = el('g', { 'class': 'm-routes' }, svg);
  var routeEls = D.routes.map(function (r) { var p = el('path', { d: r.d }, rg); p.dataset.date = r.date; return p; });
  function pin(p, label, fill, dx, anchor) {
    var g = el('g', { 'class': 'm-pin' }, svg);
    el('circle', { cx: p[0], cy: p[1], r: 26, fill: fill }, g);
    var t = el('text', { x: p[0] + dx * 1.5, y: p[1] + 20, 'text-anchor': anchor }, g); t.textContent = label;
  }
  pin(D.start, '06:15 Bürkliplatz', 'var(--accent)', 30, 'start');
  pin(D.finish, '☕ JUNG', 'var(--ink)', -30, 'end');

  /* ---------- fixed view: all routes, framed to the box ---------- */
  // frame the dense part of the heat map (central Zürich), not the longest outliers
  var allBox = [650, 450, 3650, 3950];
  function frame() {
    var r = wrap.getBoundingClientRect(), a = r.width && r.height ? r.width / r.height : 4 / 3, pad = 60;
    var w = allBox[2] - allBox[0] + pad * 2, h = allBox[3] - allBox[1] + pad * 2;
    if (w / h > a) h = w / a; else w = h * a;
    if (w > D.w) { w = D.w; h = w / a; } if (h > D.h) { h = D.h; w = h * a; }
    var x = Math.min(Math.max((allBox[0] + allBox[2]) / 2 - w / 2, 0), D.w - w), y = Math.min(Math.max((allBox[1] + allBox[3]) / 2 - h / 2, 0), D.h - h);
    svg.setAttribute('viewBox', [x, y, w, h].map(function (n) { return n.toFixed(1); }).join(' '));
  }
  frame();
  window.addEventListener('resize', frame);
})();
