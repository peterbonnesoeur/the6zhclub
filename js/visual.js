/* "Post the run": live preview of the Instagram image + share / download / caption. */
(function () {
  'use strict';
  var NS = window.SixZH, D = NS.mapData;
  var cv = document.getElementById('v-canvas'); if (!cv || !NS.poster) return;
  var opts = { format: 'story', style: 'trails', route: 'all', content: 'next' };
  var sel = document.getElementById('v-route');
  (D ? D.routes : []).forEach(function (r) {
    var o = document.createElement('option'); o.value = r.date;
    o.textContent = new Date(r.date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + r.km.toFixed(1) + ' km';
    sel.appendChild(o);
  });

  var last = null, pending = 0;
  function draw() {
    var id = ++pending;
    return NS.poster.render(opts).then(function (out) {
      if (id !== pending) return out;
      cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0);
      last = out; return out;
    });
  }
  function setSeg(group, val) {
    document.querySelectorAll('[data-v="' + group + '"] button').forEach(function (b) { b.classList.toggle('is-on', b.dataset.val === val); });
  }
  document.querySelectorAll('[data-v]').forEach(function (g) {
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      opts[g.dataset.v] = b.dataset.val; setSeg(g.dataset.v, b.dataset.val);
      if (g.dataset.v === 'content' && b.dataset.val === 'route' && opts.route === 'all' && D) { opts.route = D.routes[0].date; sel.value = opts.route; }
      draw();
    });
  });
  sel.addEventListener('change', function () {
    opts.route = sel.value;
    if (sel.value === 'all' && opts.content === 'route') { opts.content = 'next'; setSeg('content', 'next'); }
    draw();
  });
  // picking a route card on the map preselects it here
  NS.onRouteSelect = function (date) { opts.route = date || 'all'; sel.value = opts.route; if (!date && opts.content === 'route') { opts.content = 'next'; setSeg('content', 'next'); } draw(); };

  function name() { return '6zh-' + opts.style + '-' + opts.format + '.png'; }
  function caption() {
    if (opts.content === 'route' && opts.route !== 'all') {
      var r = D.routes.filter(function (x) { return x.date === opts.route; })[0];
      return 'tuesday, ' + new Date(r.date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }).toLowerCase() +
        ' | ' + r.km.toFixed(1) + ' km from bürkliplatz to ☕️ @ jung\nsame time next week? 6:15am, every tuesday\n\n#SpeedUpYourSunrise @the6zhclub';
    }
    return NS.poster.caption();
  }
  function ready() { return last ? Promise.resolve(last) : draw(); }
  document.getElementById('v-share').addEventListener('click', function () {
    ready().then(function (c) { return NS.poster.shareToInstagram(c, name(), caption()); });
  });
  document.getElementById('v-save').addEventListener('click', function () {
    ready().then(function (c) { return NS.poster.deliver(c, name(), caption(), false); }).then(function () { NS.toast('Image saved'); });
  });
  document.getElementById('v-caption').addEventListener('click', function () { NS.copy(caption(), 'Caption copied'); });

  // redraw when the studio changes colors or the theme flips
  new MutationObserver(function () { draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] });
  var st = document.getElementById('studio-theme'); if (st) new MutationObserver(function () { draw(); }).observe(st, { childList: true, characterData: true, subtree: true });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { draw(); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(cv);
  } else draw();
})();
