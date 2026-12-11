/* Page logic: mode, countdown, sunrise gap, map, links. */
(function () {
  'use strict';
  var NS = window.SixZH, T = NS.time;
  var CONFIG = {
    beholdUrl: '', // e.g. 'https://feeds.behold.so/XXXX' to show real Instagram posts
    start: { lat: 47.3663, lng: 8.5413, name: '06:15 · BÜRKLIPLATZ', url: 'https://maps.google.com/?q=B%C3%BCrkliplatz,+8001+Z%C3%BCrich' },
    finish: { lat: 47.3702, lng: 8.5349, name: '@JUNG · GIPFELI', url: 'https://maps.google.com/?q=B%C3%A4ckerei+JUNG+Schanzengraben,+Z%C3%BCrich' }
  };
  var $ = function (s) { return document.querySelector(s); };
  var root = document.documentElement;

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastT;
  NS.toast = function (msg) {
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  };

  /* ---------- mode: auto follows the real Zürich sun ---------- */
  var mode = root.dataset.mode || 'auto';
  function resolve() {
    root.dataset.theme = mode === 'auto' ? (T.isDarkNow() ? 'dark' : 'light') : mode;
    $('#mode-label').textContent = mode === 'auto' ? 'AUTO' : mode === 'light' ? 'SUNRISE' : '06:15';
    if (NS.syncModeSeg) NS.syncModeSeg(mode);
  }
  NS.setMode = function (m) {
    mode = m; root.dataset.mode = m;
    try { localStorage.setItem('6zh-mode', m); } catch (e) {}
    resolve();
  };
  $('#mode-btn').addEventListener('click', function () {
    var order = ['auto', 'light', 'dark'];
    NS.setMode(order[(order.indexOf(mode) + 1) % 3]);
    NS.toast(mode === 'auto' ? 'Auto: dark until the Zürich sun is up' : mode === 'light' ? 'SUNRISE mode' : '06:15 mode');
  });
  resolve();
  setInterval(resolve, 60000);

  /* ---------- countdown + ticket ---------- */
  var run = T.nextRun();
  function fmtDate(d, opts) { return d.toLocaleDateString('en-GB', Object.assign({ timeZone: T.TZ }, opts)); }
  function renderTicket() {
    run = T.nextRun();
    if (!run) return;
    $('#ticket-date').textContent = fmtDate(run.start, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase() + ' · 06:15';
    $('#ticket-title').textContent = run.title;
    var note = run.note;
    if (!note && run.skipped.length) note = 'Holiday break before this one. Enjoy the rest.';
    var lt = T.light(run.start);
    var sunTxt = lt.state === 'dark' ? 'First light ' + T.hm(lt.civil) + ': <b>bring a headlamp</b>.'
      : lt.state === 'dawn' ? 'Sunrise ' + T.hm(lt.rise) + ': we run into the dawn.'
      : 'Sun up at ' + T.hm(lt.rise) + '. Sunglasses optional.';
    $('#lamp-badge').hidden = !lt.headlamp;
    root.dataset.headlamp = lt.headlamp ? 'on' : 'off';
    $('#ticket-note').innerHTML = (note ? note + ' ' : '') + sunTxt;
    $('#hero-status').textContent = run.live ? 'On the road right now · Bürkliplatz → @JUNG' : 'Zürich · Tuesdays · free';
  }
  function tick() {
    if (!run) return;
    var ms = run.start - Date.now();
    if (ms <= 0 && !run.live) renderTicket();
    ms = Math.max(0, run.start - Date.now());
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    $('#cd-d').textContent = d; $('#cd-h').textContent = T.pad(h); $('#cd-m').textContent = T.pad(m); $('#cd-s').textContent = T.pad(s);
    if (run.live && Date.now() > run.start.getTime() + T.SCHEDULE.durationMin * 6e4) renderTicket();
  }
  renderTicket(); tick(); setInterval(tick, 1000);

  /* .ics for the next run */
  $('#ics-btn').addEventListener('click', function () {
    var st = run.start, en = new Date(st.getTime() + 75 * 6e4);
    var z = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//the6zhclub//site//EN', 'BEGIN:VEVENT',
      'UID:' + run.key + '@the6zhclub.com', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(st), 'DTEND:' + z(en),
      'SUMMARY:' + run.title + ' · THE 6:ZH CLUB', 'LOCATION:Bürkliplatz\\, 8001 Zürich',
      'DESCRIPTION:±6 km at 6:00–6:30 /km. Finish @JUNG Schanzengraben. #SpeedUpYourSunrise',
      'RRULE:FREQ=WEEKLY;BYDAY=TU', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    NS.poster.download(new Blob([ics], { type: 'text/calendar' }), '6zh-tuesday.ics');
    NS.toast('Calendar file saved (repeats weekly)');
  });
  $('#share-run-btn').addEventListener('click', function () {
    var text = run.title + ' · ' + fmtDate(run.start, { weekday: 'long', day: 'numeric', month: 'long' }) + ' 06:15 at Bürkliplatz. Free, ±6 km, coffee @JUNG after. #SpeedUpYourSunrise';
    var url = location.href.split('#')[0];
    if (navigator.share) navigator.share({ title: 'THE 6:ZH CLUB', text: text, url: url }).catch(function () {});
    else NS.copy(text + ' ' + url, 'Invite copied: paste it in WhatsApp');
  });

  /* ---------- sunrise gap ---------- */
  function renderSun() {
    var lt = T.light(run.start), s = lt, gap = lt.gap;
    $('#sun-rise').textContent = T.hm(s.rise);
    $('#sun-civil').textContent = T.hm(s.civil);
    if (gap > 0) {
      $('#sun-gap').textContent = gap + ' min';
      $('#sun-gap-label').textContent = 'of darkness before sunrise on ' + fmtDate(run.start, { weekday: 'long', day: 'numeric', month: 'short' }) + '.';
      $('#sun-tip').textContent = lt.headlamp ? '🔦 Headlamp run: still dark when we finish (first light ' + T.hm(s.civil) + '). Wear something reflective.' : '🌅 Dark at the start, first light during the run. Catch the sunrise over the lake.';
    } else {
      $('#sun-gap').textContent = '+' + (-gap) + ' min';
      $('#sun-gap-label').textContent = 'The sun beats us by ' + (-gap) + ' minutes on ' + fmtDate(run.start, { weekday: 'long', day: 'numeric', month: 'short' }) + '.';
      $('#sun-tip').textContent = '☀️ Daylight run. Bring sunglasses and a reason to be smug at work.';
    }
    chart();
  }
  function chart() {
    var svg = $('#sun-svg'), W = 800, H = 260, padL = 44, padB = 28, padT = 26;
    var minM = 4 * 60 + 30, maxM = 8 * 60 + 30;
    var y = function (m) { return padT + (maxM - m) / (maxM - minM) * (H - padT - padB); };
    var weeks = [], start = new Date(run.start);
    for (var i = 0; i < 52; i++) {
      var d = new Date(start.getTime() + i * 7 * 864e5);
      var p = T.parts(d), key = new Date(Date.UTC(p.y, p.mo - 1, p.d)).toISOString().slice(0, 10);
      var lt = T.light(T.runAt(p.y, p.mo, p.d)), rp = T.parts(lt.rise);
      weeks.push({ m: rp.h * 60 + rp.mi, mo: p.mo, day: p.d, off: T.SCHEDULE.breaks.indexOf(key) > -1, label: T.pad(rp.h) + ':' + T.pad(rp.mi), date: d, lamp: lt.headlamp });
    }
    var bw = (W - padL) / weeks.length, out = '';
    [5, 6, 7, 8].forEach(function (h) {
      out += '<line x1="' + padL + '" x2="' + W + '" y1="' + y(h * 60) + '" y2="' + y(h * 60) + '" stroke="currentColor" opacity=".08"/>';
      out += '<text x="0" y="' + (y(h * 60) + 4) + '">0' + h + ':00</text>';
    });
    var startY = y(6 * 60 + 15), labelled = false;
    weeks.forEach(function (w, i) {
      if (!w.lamp) return;
      var x = padL + i * bw;
      out += '<rect class="lampband" x="' + x.toFixed(1) + '" y="4" width="' + bw.toFixed(1) + '" height="6"/>';
      if (!labelled && (i === 0 || !weeks[i - 1].lamp)) { out += '<text class="lamplabel" x="' + (x + 2).toFixed(1) + '" y="22">🔦 HEADLAMP</text>'; labelled = true; }
    });
    weeks.forEach(function (w, i) {
      var x = padL + i * bw + 1.5, top = y(w.m), base = y(minM);
      var cls = 'bar' + (w.m > 375 ? ' dark' : '') + (i === 0 ? ' next' : '') + (w.off ? ' off' : '');
      out += '<rect class="' + cls + '" x="' + x.toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + (bw - 3).toFixed(1) + '" height="' + (base - top).toFixed(1) + '" rx="2"><title>' +
        fmtDate(w.date, { day: 'numeric', month: 'short' }) + ': sunrise ' + w.label + (w.lamp ? ' · headlamp run' : '') + (w.off ? ' (no run)' : '') + '</title></rect>';
      if (w.lamp) out += '<circle class="lampdot" cx="' + (x + (bw - 3) / 2).toFixed(1) + '" cy="' + (top - 5).toFixed(1) + '" r="3"/>';
      if (i === 0 || weeks[i - 1].mo !== w.mo) out += '<text x="' + x + '" y="' + (H - 8) + '">' + fmtDate(w.date, { month: 'short' }).toUpperCase() + '</text>';
    });
    out += '<line class="startline" x1="' + padL + '" x2="' + W + '" y1="' + startY + '" y2="' + startY + '"/>';
    out += '<rect x="' + (padL + 18) + '" y="' + (startY + 4) + '" width="86" height="16" rx="3" fill="var(--surface)"/>';
    out += '<text class="startlabel" x="' + (padL + 22) + '" y="' + (startY + 16) + '">06:15 START</text>';
    svg.innerHTML = out;
  }
  renderSun();

  /* ---------- map ---------- */
  function initMap() {
    if (!window.L) return;
    var map = L.map('leaflet', { scrollWheelZoom: false, zoomControl: true, attributionControl: true, tap: true }).setView([47.3684, 8.538], 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    function pin(p, cls) {
      return L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: '<span class="pin ' + cls + '"><i></i><b>' + p.name + '</b></span>', iconSize: [0, 0], iconAnchor: [9, 9] }) })
        .addTo(map).bindPopup('<b>' + p.name + '</b><br><a href="' + p.url + '" target="_blank" rel="noopener">Open in Google Maps ↗</a>');
    }
    pin(CONFIG.start, ''); pin(CONFIG.finish, 'pin--finish');
    var views = {
      overview: function () { map.flyToBounds([[CONFIG.start.lat, CONFIG.start.lng], [CONFIG.finish.lat, CONFIG.finish.lng]], { padding: [70, 70], duration: .8 }); },
      start: function () { map.flyTo([CONFIG.start.lat, CONFIG.start.lng], 17, { duration: .8 }); },
      finish: function () { map.flyTo([CONFIG.finish.lat, CONFIG.finish.lng], 17, { duration: .8 }); },
      lake: function () { map.flyTo([47.3605, 8.5445], 14, { duration: .8 }); }
    };
    document.querySelector('.map-ctrl').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      document.querySelectorAll('.map-ctrl button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      views[b.dataset.focus]();
    });
    setTimeout(function () { map.invalidateSize(); views.overview(); }, 300);
  }
  if ('IntersectionObserver' in window) {
    var mo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { initMap(); mo.disconnect(); } }, { rootMargin: '400px' });
    mo.observe($('#leaflet'));
  } else initMap();

  /* ---------- promo ---------- */
  $('#copy-promo').addEventListener('click', function () { NS.copy('AGICHRISTINE', 'AGICHRISTINE copied: 20% off Strava'); });

  /* ---------- active nav link ---------- */
  var links = document.querySelectorAll('.nav__links a');
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['info', 'sunrise', 'map', 'crew', 'play'].forEach(function (id) { var el = document.getElementById(id); if (el) so.observe(el); });
  }

  /* ---------- optional real Instagram feed (Behold.so) ---------- */
  if (CONFIG.beholdUrl) {
    fetch(CONFIG.beholdUrl).then(function (r) { return r.json(); }).then(function (d) {
      var posts = (d.posts || d).slice(0, 6), grid = $('#ig-grid');
      posts.forEach(function (p) {
        var img = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) || p.mediaUrl;
        if (!/^https:\/\//.test(p.permalink || '') || !img) return;
        var a = document.createElement('a'); a.href = p.permalink; a.target = '_blank'; a.rel = 'noopener';
        var im = document.createElement('img'); im.loading = 'lazy'; im.src = img; im.alt = '';
        a.appendChild(im); grid.appendChild(a);
      });
      grid.hidden = false;
    }).catch(function () {});
  }
})();
