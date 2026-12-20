/* Zürich time, run schedule and sunrise maths. No dependencies. */
(function () {
  'use strict';

  /* ---- Edit the club calendar here ---------------------------------
     breaks:   Tuesdays with no run (YYYY-MM-DD, Zürich date)
     specials: Tuesdays with a special title / note
     Source for the entries below: the club's Strava events, Dec 2026. */
  var SCHEDULE = {
    weekday: 2, hour: 6, minute: 15, durationMin: 75,
    runMin: 40, // time on the road (±6 km at 6:00–6:30 /km). Headlamp if it's still dark when we finish.
    title: '6:ZH Tuesdays',
    breaks: ['2026-12-22', '2026-12-29'],
    specials: {
      '2026-12-15': { title: 'Last Run of 2026', note: 'Final Tuesday of the year. Back on 5 January.' },
      '2027-01-05': { title: 'Three Kings Day Run 👑', note: 'First run of 2027 · little New Year give-away · Dreikönigskuchen by @JUNG' }
    }
  };

  var TZ = 'Europe/Zurich';
  var LAT = 47.3663, LNG = 8.5413;
  var fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short'
  });
  var WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function parts(d) {
    var o = {};
    fmt.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second, wd: WD[o.weekday] };
  }
  function offsetAt(ms) {
    var p = parts(new Date(ms));
    return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
  }
  /* Zürich wall-clock -> Date */
  function zurich(y, mo, d, h, mi) {
    var guess = Date.UTC(y, mo - 1, d, h || 0, mi || 0);
    var t = guess - offsetAt(guess);
    return new Date(guess - offsetAt(t));
  }
  function key(y, mo, d) {
    var dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.toISOString().slice(0, 10);
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function hm(d) { var p = parts(d); return pad(p.h) + ':' + pad(p.mi); }

  /* Next (or currently running) club run */
  function nextRun(now) {
    now = now || new Date();
    var p = parts(now);
    for (var i = 0; i < 70; i++) {
      var day = new Date(Date.UTC(p.y, p.mo - 1, p.d + i));
      if (day.getUTCDay() !== SCHEDULE.weekday) continue;
      var k = day.toISOString().slice(0, 10);
      if (SCHEDULE.breaks.indexOf(k) !== -1) continue;
      var start = zurich(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), SCHEDULE.hour, SCHEDULE.minute);
      var end = start.getTime() + SCHEDULE.durationMin * 60000;
      if (end <= now.getTime()) continue;
      var sp = SCHEDULE.specials[k] || {};
      var skipped = SCHEDULE.breaks.filter(function (b) { return b < k && b >= key(p.y, p.mo, p.d); });
      return { start: start, key: k, title: sp.title || SCHEDULE.title, note: sp.note || '', special: !!sp.title, live: now >= start, skipped: skipped };
    }
    return null;
  }

  /* NOAA sunrise equation. Returns Date objects (UTC instants). */
  function sun(y, mo, d) {
    var rad = Math.PI / 180;
    var N = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 0)) / 864e5);
    var g = 2 * Math.PI / 365 * (N - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    function ha(zenith) {
      return Math.acos(Math.cos(zenith * rad) / (Math.cos(LAT * rad) * Math.cos(decl)) - Math.tan(LAT * rad) * Math.tan(decl)) / rad;
    }
    var base = Date.UTC(y, mo - 1, d);
    function at(min) { return new Date(base + min * 60000); }
    var h0 = ha(90.833), h6 = ha(96);
    return {
      rise: at(720 - 4 * (LNG + h0) - eq),
      set: at(720 - 4 * (LNG - h0) - eq),
      civil: at(720 - 4 * (LNG + h6) - eq)
    };
  }
  function sunFor(date) { var p = parts(date); return sun(p.y, p.mo, p.d); }

  /* Light conditions for a run starting at `start` (a Date at 06:15 Zürich).
     dark  = the whole run ends before first light (civil dawn) -> headlamp marker
     dawn  = start before sunrise, but first light arrives during the run
     day   = sun is up at the start */
  function light(start) {
    var s = sunFor(start), end = new Date(start.getTime() + SCHEDULE.runMin * 60000);
    var state = s.civil >= end ? 'dark' : s.rise > start ? 'dawn' : 'day';
    return { rise: s.rise, civil: s.civil, end: end, state: state, headlamp: state === 'dark',
      gap: Math.round((s.rise - start) / 60000) };
  }
  function runAt(y, mo, d) { return zurich(y, mo, d, SCHEDULE.hour, SCHEDULE.minute); }

  function isDarkNow(now) {
    now = now || new Date();
    var s = sunFor(now);
    return now < s.rise || now > s.set;
  }

  window.SixZH = window.SixZH || {};
  window.SixZH.time = {
    schedule: SCHEDULE,
    SCHEDULE: SCHEDULE, TZ: TZ, parts: parts, zurich: zurich, nextRun: nextRun,
    sun: sun, sunFor: sunFor, light: light, runAt: runAt, isDarkNow: isDarkNow, hm: hm, pad: pad
  };
})();
