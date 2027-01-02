// node render.cjs still 0,5.6,8.4   -> out/still_*.jpg
// node render.cjs video [width=1080] [mix.wav, already levelled to -14 LUFS]  -> out/reel.mp4 (30 fps, 9:16)
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch { console.error('Playwright is missing. Run: node setup.cjs'); process.exit(1); }
const FPS = 30, WORKERS = 3;
const root = __dirname, types = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
});
(async () => {
  const [mode, a, audio] = process.argv.slice(2), out = path.join(root, 'out'); fs.mkdirSync(out, { recursive: true });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async w => { const p = await b.newPage(); p.on('pageerror', e => { console.error('PAGE', e.message); process.exit(1); }); p.on('console', m => m.type() === 'error' && console.error('PAGE', m.text()));
    await p.goto(`http://127.0.0.1:${srv.address().port}/?w=${w}`); await p.waitForFunction('window.READY', null, { timeout: 120000 }); return p; };
  const shot = async (p, t) => Buffer.from((await p.evaluate(t => window.renderAt(t), t)).split(',')[1], 'base64');
  if (mode === 'still') { const p = await open(+(audio || 540)); for (const t of a.split(',')) fs.writeFileSync(path.join(out, `still_${t}.jpg`), await shot(p, +t)); }
  else {
    const w = +(a || 1080), pages = await Promise.all(Array.from({ length: WORKERS }, () => open(w))), n = Math.round(await pages[0].evaluate('DURATION') * FPS);
    const t0 = Date.now(), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', ...(audio ? ['-i', audio, '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', String(n / FPS)] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', path.join(out, 'reel.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i += WORKERS) for (const f of await Promise.all(pages.map((p, k) => i + k < n ? shot(p, (i + k) / FPS) : null))) if (f && !ff.stdin.write(f)) await new Promise(r => ff.stdin.once('drain', r));
    console.log(`${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`); ff.stdin.end(); const code = await new Promise(r => ff.on('close', r)); if (code) throw new Error('ffmpeg ' + code);
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
