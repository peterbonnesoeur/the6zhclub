/* 05:45 → OUT THE DOOR!  A 4-station morning panic sprint. */
(function () {
  'use strict';
  var NS = window.SixZH;
  var $ = function (s) { return document.querySelector(s); };
  var stage = $('#g-stage'), game = $('#game'), calloutEl = $('#g-callout');
  var PB_KEY = '6zh-door-pb';

  /* ---------- audio (procedural, no files) ---------- */
  var ac = null, muted = false;
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return ac; }
  function beep(f, d, type, vol, when) {
    var a = ctx(); if (!a || muted) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  var hum = null;
  function humOn() {
    var a = ctx(); if (!a || muted || hum) return;
    var o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 70; g.gain.value = 0.035;
    o.connect(g).connect(a.destination); o.start(); hum = { o: o, g: g };
  }
  function humOff() { if (hum) { hum.o.stop(); hum = null; } }
  var sfx = {
    good: function () { beep(660, .08); beep(990, .12, 'square', .07, .07); },
    combo: function (n) { beep(520 + n * 110, .09, 'triangle', .1); },
    bad: function () { beep(110, .25, 'sawtooth', .12); },
    snap: function () { beep(1400, .03, 'square', .06); },
    bell: function () { beep(1318, .5, 'sine', .14); beep(1318, .6, 'sine', .14, .28); },
    alarm: function () { beep(1760, .06, 'square', .05); beep(1760, .06, 'square', .05, .1); }
  };
  function buzz(p) { if (navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  $('#g-restart').addEventListener('click', function () { cancelAnimationFrame(raf); humOff(); start(); });
  $('#g-mute').addEventListener('click', function () { muted = !muted; this.textContent = muted ? '🔇' : '🔊'; humOff(); });

  /* ---------- state ---------- */
  var S, timer = null, raf = null, handlers = {};
  function fresh() {
    return { step: -1, t0: 0, penalty: 0, done: false, snoozes: 0, smash: 0, caf: 0, carb: 20, stom: 100, shot: 0,
      cGrade: 'C', eatRight: 0, knots: 0, laces: 0, lastSide: null, seq: 0, foods: [], fi: 0 };
  }
  function elapsed() { return S.t0 ? (performance.now() - S.t0) / 1000 + S.penalty : 0; }
  function best() { var v = parseFloat(localStorage.getItem(PB_KEY)); return isNaN(v) ? null : v; }

  function hud() {
    var e = elapsed();
    var mins = 5 * 60 + 45 + Math.min(e, 40) / 30 * 17;
    var h = Math.floor(mins / 60), m = Math.floor(mins % 60);
    var clk = $('#g-clock'); clk.textContent = '0' + h + ':' + NS.time.pad(m);
    clk.style.color = mins >= 6 * 60 + 2 ? '#ff4d4d' : '';
    $('#g-split').textContent = NS.time.pad(Math.floor(e)) + '.' + NS.time.pad(Math.floor((e % 1) * 100)) + 's';
    $('#gg-caf').style.width = S.caf + '%'; $('#gg-carb').style.width = S.carb + '%'; $('#gg-stom').style.width = S.stom + '%';
    document.querySelectorAll('.steps span').forEach(function (sp, i) {
      sp.classList.toggle('is-on', i === S.step); sp.classList.toggle('is-done', i < S.step || S.done);
    });
    // drives the station numeral, the lap line and the sunrise glow (css)
    var st = S.done ? 'done' : S.t0 ? String(S.step) : 'intro';
    if (game.dataset.step !== st) game.dataset.step = st;
    game.style.setProperty('--lap', S.done ? 1 : S.t0 ? Math.min(1, (S.step + 0.5) / 4) : 0);
    var tram = document.querySelector('.tram');
    if (tram) tram.style.left = (105 - Math.min(1, Math.max(0, (e - 8) / 18)) * 150) + '%';
  }
  function loop() { hud(); var on = !!(S.t0 && !S.done); document.documentElement.classList.toggle('is-playing', on); if (on) raf = requestAnimationFrame(loop); }
  function showBest() { var b = best(); $('#g-best').textContent = b ? b.toFixed(2) + 's' : '—'; }

  function callout(txt) {
    calloutEl.textContent = txt; calloutEl.classList.remove('is-on'); void calloutEl.offsetWidth; calloutEl.classList.add('is-on');
  }
  function shake() { game.classList.remove('shake'); void game.offsetWidth; game.classList.add('shake'); }
  function penalty(s, msg) { S.penalty += s; sfx.bad(); buzz([60, 40, 60]); shake(); if (msg) NS.toast(msg); }
  function render(html) { stage.innerHTML = html; }

  /* ---------- input (pointer + keyboard) ---------- */
  var inView = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { inView = e[0].intersectionRatio > 0.35; }, { threshold: [0, .35, .7] }).observe(game);
  document.addEventListener('keydown', function (e) {
    if (!inView || e.target.closest('input, textarea, .studio')) return;
    var k = e.key, map = { ' ': 'space', Enter: 'space', a: 'left', A: 'left', ArrowLeft: 'left', d: 'right', D: 'right', ArrowRight: 'right' };
    var act = map[k]; if (!act) return;
    if (handlers[act] || handlers[act + 'Down']) e.preventDefault();
    if (e.repeat) return;
    if (handlers[act + 'Down']) handlers[act + 'Down'](); else if (handlers[act]) handlers[act]();
  });
  document.addEventListener('keyup', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && handlers.spaceUp) { e.preventDefault(); handlers.spaceUp(); }
  });
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    if (handlers[b.dataset.act]) handlers[b.dataset.act](b);
  });

  /* ---------- challenge link: ...#beat=14.20 ---------- */
  var bm = location.hash.match(/beat=(\d+(?:\.\d+)?)/), beat = bm ? parseFloat(bm[1]) : null;
  function goPlay() { setTimeout(function () { var g = document.getElementById('play'); if (g) g.scrollIntoView(); }, 300); }
  if (beat) goPlay();
  window.addEventListener('hashchange', function () {
    var m = location.hash.match(/beat=(\d+(?:\.\d+)?)/); if (!m) return;
    beat = parseFloat(m[1]); if (document.querySelector('[data-act=start]')) intro(); goPlay();
  });

  /* ---------- intro ---------- */
  function intro() {
    S = fresh(); handlers = {}; cancelAnimationFrame(raf); hud(); showBest();
    render('<div class="st">' +
      '<svg class="intro__art" viewBox="0 0 320 170" aria-hidden="true"><rect x="10" y="20" width="110" height="140" rx="6" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="100" cy="95" r="6" fill="currentColor"/>' +
      '<circle cx="230" cy="120" r="46" fill="var(--accent)"/><rect x="140" y="120" width="180" height="50" fill="var(--surface)"/><line x1="140" y1="120" x2="320" y2="120" stroke="currentColor" stroke-width="4"/>' +
      '<g stroke="var(--accent)" stroke-width="5" stroke-linecap="round"><line x1="230" y1="52" x2="230" y2="36"/><line x1="182" y1="72" x2="170" y2="60"/><line x1="278" y1="72" x2="290" y2="60"/></g></svg>' +
      (beat ? '<p class="challenge">Challenge: someone got out the door in <b>' + beat.toFixed(2) + 's</b>. Beat it.</p>' : '') +
      '<h3 class="st__title">It\'s 05:45. Tram 11 leaves at 06:02.</h3>' +
      '<p class="st__hint">Kill the alarm, pull the perfect shot, eat smart, lace up, get out. Fastest door split wins.</p>' +
      '<div class="st__row"><button class="gbtn gbtn--go" data-act="start" type="button">Start<span class="kbd-hint"> · Space</span></button></div></div>');
    handlers.start = handlers.space = start;
  }
  function start() {
    ctx(); S = fresh(); S.t0 = performance.now(); loop(); station0();
    if (matchMedia('(max-width: 640px)').matches) $('#game').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  /* ---------- 1. alarm ---------- */
  function station0() {
    S.step = 0; handlers = {}; callout('KILL ALARM!');
    var run = S, alarmT = setInterval(function () { if (S === run && S.step === 0) sfx.alarm(); else clearInterval(alarmT); }, 450);
    function draw() {
      var flip = S.smash % 2 === 1;
      var kill = '<button class="gbtn gbtn--go" data-act="kill" type="button">KILL ×' + (3 - S.smash) + '</button>';
      var snooze = '<button class="gbtn gbtn--bait" data-act="snooze" type="button">Snooze +9m</button>';
      render('<div class="st"><svg class="st__art" viewBox="0 0 200 200" aria-hidden="true">' +
        '<path class="wave" d="M30 60 Q18 90 30 120"/><path class="wave" d="M170 60 Q182 90 170 120"/><path class="wave" d="M14 50 Q-2 90 14 130" style="animation-delay:.2s"/><path class="wave" d="M186 50 Q202 90 186 130" style="animation-delay:.2s"/>' +
        '<g class="alarm-ring"><circle cx="100" cy="110" r="58" fill="var(--bg)" stroke="currentColor" stroke-width="6"/><circle cx="62" cy="52" r="16" fill="var(--accent)"/><circle cx="138" cy="52" r="16" fill="var(--accent)"/>' +
        '<line x1="100" y1="110" x2="100" y2="76" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><line x1="100" y1="110" x2="124" y2="122" stroke="var(--accent)" stroke-width="6" stroke-linecap="round"/>' +
        '<text x="100" y="150" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="16" fill="currentColor">05:45</text></g></svg>' +
        '<h3 class="st__title">Smash it. Three times.</h3><p class="st__hint">Snooze costs you +3.0s. Tap<span class="kbd-hint"> or <kbd>Space</kbd></span>.</p>' +
        '<div class="st__row">' + (flip ? snooze + kill : kill + snooze) + '</div></div>');
    }
    handlers.kill = handlers.space = function () {
      S.smash++; sfx.combo(S.smash); buzz(20);
      if (S.smash >= 3) { clearInterval(alarmT); sfx.good(); station1(); } else draw();
    };
    handlers.snooze = function () { S.snoozes++; penalty(3, 'Snoozed: +3.0s'); draw(); };
    draw();
  }

  /* ---------- 2. espresso ---------- */
  function station1() {
    S.step = 1; handlers = {}; callout('PULL SHOT!');
    render('<div class="st"><div class="cup-wrap"><div class="cup-meter"><div class="cup-meter__sweet"></div><div class="cup-meter__fill" id="fill"></div></div><b class="cup-pct mono" id="pct">0%</b></div>' +
      '<h3 class="st__title">Hold to pour. Release in the crema zone.</h3><p class="st__hint">Sweet spot 62–84%. Hold the button<span class="kbd-hint"> or <kbd>Space</kbd></span>.</p>' +
      '<div class="st__row"><button class="gbtn gbtn--go" id="pour" type="button">HOLD TO POUR ☕</button></div></div>');
    var fill = 0, holding = false, last = 0, fr = null, finished = false;
    var fillEl = $('#fill'), pct = $('#pct'), btn = $('#pour');
    function step(t) {
      if (!holding) return;
      var dt = last ? (t - last) / 1000 : 0; last = t;
      fill = Math.min(100, fill + dt * (38 + fill * 0.35));
      fillEl.style.height = fill + '%'; pct.textContent = Math.round(fill) + '%';
      if (fill >= 100) return up();
      fr = requestAnimationFrame(step);
    }
    function down() { if (finished || holding) return; holding = true; last = 0; btn.classList.add('is-press'); humOn(); fr = requestAnimationFrame(step); }
    function up() {
      if (!holding || finished) return; holding = false; finished = true; humOff(); cancelAnimationFrame(fr); btn.classList.remove('is-press');
      S.shot = fill;
      if (fill < 62) { S.caf = 45; S.cGrade = 'C'; NS.toast('Under-extracted: weak shot'); sfx.bad(); }
      else if (fill <= 84) { S.caf = 95; S.cGrade = 'A'; NS.toast('Perfect crema ✨'); sfx.good(); }
      else { S.caf = 100; S.stom -= 22; S.cGrade = 'B'; NS.toast('Over-extracted: jittery stomach'); shake(); sfx.bad(); }
      var run = S; setTimeout(function () { if (S === run) station2(); }, 550);
    }
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); down(); });
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    handlers.spaceDown = down; handlers.spaceUp = up;
  }

  /* ---------- 3. carb load ---------- */
  var GOOD = [['🍌', 'Ripe banana'], ['🍯', 'Honey toast'], ['🧃', 'Running gel']];
  var TRAP = [['🫕', 'Leftover fondue'], ['🥛', 'Tall cold milk'], ['🥐', '3 butter croissants']];
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function station2() {
    S.step = 2; handlers = {}; callout('CARB LOAD!');
    S.foods = shuffle(shuffle(GOOD).slice(0, 2).map(function (f) { return f.concat(true); }).concat(shuffle(TRAP).slice(0, 2).map(function (f) { return f.concat(false); })));
    S.fi = 0;
    function draw() {
      var f = S.foods[S.fi];
      render('<div class="st"><span class="counter mono">ITEM ' + (S.fi + 1) + ' / 4</span><div class="food" aria-hidden="true">' + f[0] + '</div><p class="food-name">' + f[1] + '</p>' +
        '<p class="st__hint">Smart carbs in, stomach traps out.</p>' +
        '<div class="st__row"><button class="gbtn gbtn--go" data-act="left" type="button">← EAT</button><button class="gbtn" data-act="right" type="button">SKIP →</button></div></div>');
    }
    function choose(eat) {
      var f = S.foods[S.fi], good = f[2];
      if (eat && good) { S.carb = Math.min(100, S.carb + 40); S.eatRight++; sfx.combo(S.eatRight); buzz(15); }
      else if (eat && !good) { S.stom = Math.max(0, S.stom - 28); S.carb = Math.min(100, S.carb + 8); penalty(0.5, f[1] === '3 butter croissants' ? 'Save the Gipfeli for @JUNG!' : 'GI trap! Stomach −28'); }
      else if (!eat && !good) { S.eatRight++; sfx.combo(S.eatRight); }
      else { sfx.snap(); }
      S.fi++;
      if (S.fi >= 4) { var run = S; setTimeout(function () { if (S === run) station3(); }, 250); } else draw();
    }
    handlers.left = function () { choose(true); }; handlers.right = function () { choose(false); };
    draw();
  }

  /* ---------- 4. lace + door ---------- */
  function station3() {
    S.step = 3; handlers = {}; callout('LACE HOKAS!');
    var laces = '';
    for (var i = 0; i < 6; i++) laces += '<line class="lace" id="lace' + i + '" x1="' + (128 + i * 18) + '" y1="' + (62 + i * 6) + '" x2="' + (160 + i * 18) + '" y2="' + (50 + i * 6) + '"/>';
    render('<div class="st"><div class="window" aria-hidden="true"><div class="tram">11 · 06:02 BÜRKLI</div></div>' +
      '<svg class="shoe" viewBox="0 0 300 150" aria-hidden="true"><path d="M30 92 Q40 40 110 40 L150 40 Q170 42 190 60 Q240 74 268 90 Q284 100 276 112 L40 112 Q26 108 30 92 Z" fill="var(--bg)" stroke="currentColor" stroke-width="5"/>' +
      '<path d="M28 112 L278 112 Q284 132 258 136 L56 136 Q24 134 28 112 Z" fill="var(--accent)" stroke="currentColor" stroke-width="4"/>' + laces + '</svg>' +
      '<h3 class="st__title" id="lace-title">Alternate: pull left, pull right.</h3><p class="st__hint" id="lace-hint"><span class="kbd-hint"><kbd>A</kbd>/<kbd>←</kbd> and <kbd>D</kbd>/<kbd>→</kbd>. </span>Same side twice = knot.</p>' +
      '<div class="st__row" id="lace-row"><button class="gbtn" data-act="left" type="button">← PULL L</button><button class="gbtn" data-act="right" type="button">PULL R →</button></div></div>');
    function pull(side) {
      if (S.lastSide === side) { S.knots++; penalty(0.5, 'Knot! +0.5s'); return; }
      S.lastSide = side; var el = $('#lace' + S.laces); if (el) el.classList.add('is-on');
      S.laces++; sfx.snap(); buzz(10);
      if (S.laces >= 6) sequence();
    }
    handlers.left = function () { pull('L'); }; handlers.right = function () { pull('R'); };
  }
  var SEQ = [['peaq', '💧 PEAQ'], ['keys', '🔑 KEYS'], ['door', '🚪 DOOR']];
  function sequence() {
    handlers = {}; callout('GRAB & GO!');
    $('#lace-title').textContent = 'Grab, grab, go.';
    $('#lace-hint').innerHTML = 'In order: PEAQ → KEYS → DOOR<span class="kbd-hint">. Tap or <kbd>Space</kbd></span>.';
    var order = shuffle(SEQ);
    $('#lace-row').innerHTML = order.map(function (s) { return '<button class="gbtn" data-act="seq" data-k="' + s[0] + '" type="button">' + s[1] + '</button>'; }).join('');
    function hit(k) {
      var want = SEQ[S.seq][0];
      if (k !== want) { penalty(0.5, 'Wrong order! ' + SEQ[S.seq][1] + ' first'); return; }
      var b = document.querySelector('[data-k="' + k + '"]'); b.classList.add('is-done'); b.disabled = true;
      S.seq++; sfx.combo(S.seq + 2);
      if (S.seq >= 3) finish();
    }
    handlers.seq = function (b) { hit(b.dataset.k); };
    handlers.space = function () { hit(SEQ[S.seq][0]); };
  }

  /* ---------- result ---------- */
  function grade(n, a, b, c) { return n <= a ? 'A' : n <= b ? 'B' : n <= c ? 'C' : 'D'; }
  function finish() {
    var split = elapsed(); S.done = true; document.documentElement.classList.remove('is-playing'); handlers = {}; cancelAnimationFrame(raf); hud();
    sfx.bell(); buzz([30, 60, 30]); callout('DING DING!');
    var pb = best(), isPB = !pb || split < pb;
    if (isPB) try { localStorage.setItem(PB_KEY, split.toFixed(2)); } catch (e) {}
    showBest();
    var verdict;
    if (split > 26 || S.snoozes >= 2) verdict = 'Straight to @JUNG for Gipfeli';
    else if (S.stom < 50) verdict = 'Espresso shakes at Bellevue';
    else if (split <= 16 && S.caf >= 60 && S.carb >= 50 && S.stom >= 60) verdict = 'Caught Tram 11 standing';
    else verdict = 'Made Bürkliplatz @ 06:13';
    var r = {
      split: split, pb: isPB, verdict: verdict.toUpperCase(), caf: S.caf, carb: S.carb, stom: S.stom,
      grades: [
        { icon: '⏰', grade: S.snoozes === 0 ? 'A' : S.snoozes === 1 ? 'C' : 'D' },
        { icon: '☕', grade: S.cGrade },
        { icon: '🍌', grade: grade(4 - S.eatRight, 0, 1, 2) },
        { icon: '👟', grade: grade(S.knots, 0, 1, 2) }
      ]
    };
        var vs = beat ? (split < beat ? '<span class="result__pb">YOU BEAT ' + beat.toFixed(2) + 's</span>' : '<span class="mono muted small">TO BEAT: ' + beat.toFixed(2) + 's</span>') : '';
    render('<div class="result"><div>' +
      '<span class="mono muted small">DOOR SPLIT</span><div class="result__split">' + split.toFixed(2) + 's</div>' +
      (isPB ? '<span class="result__pb">NEW PERSONAL BEST</span>' : '<span class="mono muted small">PB ' + pb.toFixed(2) + 's</span>') + vs +
      '<p class="result__verdict">' + verdict + '</p>' +
      '<div class="grades">' + r.grades.map(function (g) { return '<div>' + g.grade + '</div>'; }).join('') + '</div>' +
      '<div class="st__row"><button class="gbtn gbtn--go" data-act="share" type="button">Share my result ↗</button><button class="gbtn" data-act="again" type="button">Try again ↺</button></div>' +
      '<p class="result__follow"><a href="https://www.instagram.com/the6zhclub" target="_blank" rel="noopener">Tag @the6zhclub ↗</a></p>' +
      '</div><div id="story-slot"></div></div>');
    var resEl = stage.querySelector('.result'); if (resEl) resEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
    var sEl = stage.querySelector('.result__split');
    if (sEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var t0 = performance.now();
      (function roll(now) { var k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); sEl.textContent = (split * e).toFixed(2) + 's'; if (k < 1) requestAnimationFrame(roll); })(t0);
    }
    /* the file is ready before the tap: iOS only opens the share sheet straight from a tap */
    var file = null, cvP = NS.poster.gameStory(r).then(function (cv) { var slot = $('#story-slot'); if (slot) slot.appendChild(cv); return NS.poster.toFile(cv, '6zh-door-split.png'); }).then(function (f) { file = f; return f; });
    handlers.share = function () {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      cvP.then(function (f) { NS.poster.download(f, f.name); NS.toast('Image saved: post it to your story'); });
    };
    handlers.again = handlers.space = start;
  }

  intro();
})();
