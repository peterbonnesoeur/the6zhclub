/* Page logic: mode, countdown, sunrise gap, map, links. */
(function () {
  'use strict';
  var NS = window.SixZH, T = NS.time;
  var CONFIG = {
    beholdUrl: '', // e.g. 'https://feeds.behold.so/XXXX' to show real Instagram posts
    start: { lat: 47.3663, lng: 8.5413, name: '06:15 · BÜRKLIPLATZ', url: 'https://www.google.com/maps/search/?api=1&query=B%C3%BCrkliplatz%2C%208001%20Z%C3%BCrich' },
    finish: { lat: 47.3702, lng: 8.5349, name: '@JUNG · GIPFELI', url: 'https://www.google.com/maps/search/?api=1&query=B%C3%A4ckerei%20JUNG%20Schanzengraben%2C%20Z%C3%BCrich' }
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
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = root.dataset.theme === 'light' ? '#EFEBE3' : '#0D0D0B';
    $('#mode-label').textContent = mode === 'auto' ? 'Auto' : mode === 'light' ? 'Sunrise' : 'Dark';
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
    lampbar(run, lt);
    root.dataset.headlamp = lt.headlamp ? 'on' : 'off';
    $('#ticket-note').textContent = note || ''; $('#ticket-note').hidden = !note;
    $('#hero-status').textContent = 'On the road right now · Bürkliplatz → @JUNG'; $('#hero-status').parentNode.hidden = !run.live;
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
    var ymd = function (k) { return k.replace(/-/g, ''); };
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    var skip = T.SCHEDULE.breaks.filter(function (b) { return b > run.key; });
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//the6zhclub//site//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VTIMEZONE', 'TZID:Europe/Zurich',
      'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
      'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
      'END:VTIMEZONE', 'BEGIN:VEVENT',
      'UID:tuesdays-' + run.key + '@the6zhclub.com', 'DTSTAMP:' + stamp,
      'DTSTART;TZID=Europe/Zurich:' + ymd(run.key) + 'T061500', 'DTEND;TZID=Europe/Zurich:' + ymd(run.key) + 'T073000',
      'RRULE:FREQ=WEEKLY;BYDAY=TU'].concat(skip.length ? ['EXDATE;TZID=Europe/Zurich:' + skip.map(function (k) { return ymd(k) + 'T061500'; }).join(',')] : [], [
      'SUMMARY:' + T.SCHEDULE.title + ' · THE 6:ZH CLUB', 'LOCATION:Bürkliplatz\\, 8001 Zürich', 'GEO:47.3663;8.5413',
      'DESCRIPTION:±6 km at 6:00–6:30 /km. Finish @JUNG Schanzengraben.',
      'URL:https://the6zhclub.com/', 'END:VEVENT', 'END:VCALENDAR']).join('\r\n');
    if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); return;
    }
    NS.poster.download(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), '6zh-tuesday.ics');
    NS.toast('Calendar file saved (repeats weekly)');
  });

  /* ---------- sunrise gap ---------- */
  function renderSun() {
    var lt = T.light(run.start), s = lt, gap = lt.gap;
    $('#sun-rise').textContent = T.hm(s.rise);
    $('#sun-civil').textContent = T.hm(s.civil);
    if (gap > 0) {
      $('#sun-gap').textContent = gap + ' min';
      $('#sun-gap-label').textContent = 'of darkness before sunrise on ' + fmtDate(run.start, { weekday: 'long', day: 'numeric', month: 'short' }) + '.';
      $('#sun-tip').textContent = lt.headlamp ? '' : 'Catch the sunrise over the lake.'; $('#sun-tip').hidden = lt.headlamp;
    } else {
      $('#sun-gap').textContent = '+' + (-gap) + ' min';
      $('#sun-gap-label').textContent = 'The sun beats us by ' + (-gap) + ' minutes on ' + fmtDate(run.start, { weekday: 'long', day: 'numeric', month: 'short' }) + '.';
      $('#sun-tip').textContent = 'Daylight run. Bring sunglasses and a reason to be smug at work.'; $('#sun-tip').hidden = false;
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
      if ((i === 0 || weeks[i - 1].mo !== w.mo) && x < W - 28) out += '<text x="' + x + '" y="' + (H - 8) + '">' + fmtDate(w.date, { month: 'short' }).toUpperCase() + '</text>';
    });
    out += '<line class="startline" x1="' + padL + '" x2="' + W + '" y1="' + startY + '" y2="' + startY + '"/>';
    out += '<rect x="' + (padL + 18) + '" y="' + (startY + 4) + '" width="86" height="16" rx="3" fill="var(--surface)"/>';
    out += '<text class="startlabel" x="' + (padL + 22) + '" y="' + (startY + 16) + '">06:15 START</text>';
    svg.innerHTML = out;
  }
  renderSun();

  /* ---------- promo ---------- */

  /* ---------- live-ish numbers + calendar from data/stats.json (updated weekly by a GitHub Action) ---------- */
  function compact(n) { return n >= 10000 ? Math.floor(n / 1000) + 'K' : n >= 1000 ? (Math.floor(n / 100) / 10).toFixed(1).replace('.0', '') + 'K' : String(n); }
  fetch('data/stats.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    var asOf = d.updated ? 'as of ' + new Date(d.updated + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    var ig = document.querySelector('[data-stat="instagram"]'), st = document.querySelector('[data-stat="strava"]');
    if (ig && d.instagram && d.instagram.followers) { ig.textContent = compact(d.instagram.followers); ig.title = d.instagram.followers.toLocaleString('en') + ' ' + asOf; }
    if (st && d.strava && d.strava.members) { st.textContent = d.strava.members.toLocaleString('en'); st.title = asOf; }
    var S = T.schedule;
    (d.events || []).forEach(function (e) { if (e.date && e.title) S.specials[e.date] = { title: e.title, note: e.note || '' }; });
    (d.breaks || []).forEach(function (b) { if (S.breaks.indexOf(b) === -1) S.breaks.push(b); });
  }).catch(function () {});

  /* ---------- seasonal banner: reflective / headlamp while Tuesdays start in the dark ---------- */
  var lampKey = '';
  function lampbar(run, lt) {
    var bar = $('#lampbar'); if (!bar) return;
    var dark = lt.state !== 'day', key = run.start.toISOString() + lt.state;
    bar.hidden = !dark; root.dataset.season = lt.headlamp ? 'headlamp' : dark ? 'reflective' : 'day';
    if (!dark || key === lampKey) return; lampKey = key;
    $('#lampbar-tag').textContent = lt.headlamp ? 'Headlamp season' : 'Reflective season';
    $('#lampbar-msg').textContent = lt.headlamp ? 'Bring a light. Wear something reflective.' : 'Dark at the start. Wear something reflective.';
    $('#lampbar-meta').textContent = (lt.headlamp ? 'Dark until we finish · first light ' + T.hm(lt.civil) : 'Sunrise ' + T.hm(lt.rise) + ', during the run') + ' · every Tuesday';
  }

  // banner → open the winter FAQ answer
  function openWinter() { var f = document.getElementById('faq-winter'); if (f) f.open = true; }
  var lb = document.querySelector('.lampbar__in'); if (lb) lb.addEventListener('click', openWinter);
  if (location.hash === '#faq-winter') openWinter();

  /* ---------- one logo at a time: the nav logo appears once the hero logo scrolls away ---------- */
  var heroLogo = document.querySelector('.logo--hero');
  if (heroLogo && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { root.classList.toggle('at-top', es[0].isIntersecting); }, { rootMargin: '-60px 0px 0px 0px' }).observe(heroLogo);
  }

  /* ---------- active nav link ---------- */
  var links = document.querySelectorAll('.nav__links a');
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['next', 'sunrise', 'map', 'crew', 'play'].forEach(function (id) { var el = document.getElementById(id); if (el) so.observe(el); });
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
