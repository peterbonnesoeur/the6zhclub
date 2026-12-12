const { chromium } = require('playwright'); const { spawn } = require('child_process');
const FPS = 30, DUR = +(process.argv[2] || 27.6), ONLY = process.argv[3];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
  await p.goto('http://localhost:8766/video.html'); await p.waitForFunction(() => window.ready); await p.waitForTimeout(800);
  if (ONLY) { for (const t of ONLY.split(',').map(Number)) { await p.evaluate(([t, f]) => window.render(t, f), [t, Math.round(t * FPS)]); await p.waitForTimeout(150); await p.screenshot({ path: `still_${t}.png` }); } await b.close(); return; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', 'track.m4a', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', process.env.OUT || '6zh_reel_9x16.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(DUR * FPS);
  for (let f = 0; f < N; f++) { await p.evaluate(([t, f]) => window.render(t, f), [f / FPS, f]); const buf = await p.screenshot({ type: 'jpeg', quality: 93 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (f % 150 === 0) console.log('frame', f, '/', N); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
