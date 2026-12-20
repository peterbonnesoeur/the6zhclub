const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 405, height: 1100 }, deviceScaleFactor: 2.667, colorScheme: 'dark' });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-11T21:00:00+01:00') });
  await p.addInitScript(() => { const b = Date.now(); performance.now = () => Date.now() - b; });
  await p.clock.pauseAt(new Date('2026-12-11T21:00:02+01:00'));
  await p.goto('http://localhost:8765/index.html'); await p.clock.runFor(1500);
  await p.addStyleTag({ content: '.dock,.toast,.nav,.lampbar{display:none!important} html{scroll-behavior:auto!important} .game{margin:0!important}' });
  await p.evaluate(() => { const g = document.getElementById('game'); scrollTo(0, g.getBoundingClientRect().top + scrollY - 20); });
  await p.clock.runFor(500);
  const G = p.locator('#game');
  let f = 0, t = 0, phase = 'start', next = 300, holding = false, laceN = 0, seqN = 0, endAt = null;
  const snap = async () => { await G.screenshot({ path: `game/${String(f++).padStart(4, '0')}.png` }); };
  const key = k => p.keyboard.press(k);
  while (true) {
    if (t >= next) {
      const st = await p.evaluate(() => { const g = document.getElementById('game'); return { step: g.dataset.step, food: (document.querySelector('.food-name') || {}).textContent, pct: parseInt((document.getElementById('pct') || {}).textContent) || 0, seq: !!document.querySelector('[data-act=seq]') }; });
      if (phase === 'start') { await key(' '); phase = 'kill'; next = t + 380; }
      else if (phase === 'kill') { await key(' '); if (++laceN >= 3) { phase = 'pour'; laceN = 0; next = t + 450; } else next = t + 260; }
      else if (phase === 'pour') {
        if (!holding) { await p.keyboard.down(' '); holding = true; next = t; }
        else if (st.pct >= 74) { await p.keyboard.up(' '); holding = false; phase = 'carbs'; next = t + 800; }
        else next = t;
      }
      else if (phase === 'carbs') {
        if (st.step !== '2') { next = t + 66; }
        else { const good = /banana|toast|gel/i.test(st.food || ''); await key(good ? 'a' : 'd'); next = t + 420; if (++laceN >= 4) { phase = 'lace'; laceN = 0; next = t + 600; } }
      }
      else if (phase === 'lace') { await key(laceN % 2 ? 'd' : 'a'); next = t + 200; if (++laceN >= 6) { phase = 'seq'; next = t + 500; } }
      else if (phase === 'seq') { await key(' '); next = t + 260; if (++seqN >= 3) { phase = 'done'; endAt = t + 1800; next = 1e9; } }
    }
    if (endAt) { const k = Math.min(1, (t - (endAt - 1800)) / 900); await p.evaluate(k => { const e = document.querySelector('.result__split'); const v = parseFloat(document.getElementById('g-split').textContent); if (e) e.textContent = (v * (1 - Math.pow(1 - k, 3))).toFixed(2) + 's'; }, k); }
    await snap(); await p.clock.runFor(33); t += 33;
    if (endAt && t > endAt) break;
    if (t > 20000) break;
  }
  console.log('frames', f, 'game ms', t, await p.evaluate(() => (document.querySelector('.result__split, .result b') || {}).textContent));
  await b.close();
})();
