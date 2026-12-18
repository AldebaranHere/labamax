// Render a video composition (video/<name>/index.html) to MP4 or to stills.
//
//   FFMPEG=/path/to/ffmpeg node video/render.mjs promo-1            -> video/out/promo-1.mp4
//   node video/render.mjs promo-1 --stills 0,3.5,12,40               -> video/out/promo-1-<t>.png
//
// Needs the Vite dev server running (npm run dev; default http://localhost:5173,
// override with BASE=http://localhost:5179) and Google Chrome. The page exposes
// window.seek(t), window.DURATION and window.FPS; every frame is drawn by seeking,
// so the output does not depend on machine speed.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [name = 'promo-1', ...rest] = process.argv.slice(2);
const stillsArg = rest.includes('--stills') ? rest[rest.indexOf('--stills') + 1] : null;
const BASE = process.env.BASE ?? 'http://localhost:5173';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
const outDir = join(here, 'out');
mkdirSync(outDir, { recursive: true });

const profile = join(outDir, '.chrome-profile');
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chromeExit = new Promise((r) => chrome.once('exit', r));
async function finish(code = 0) {
  try { ws?.close(); } catch {}
  chrome.kill();
  await Promise.race([chromeExit, sleep(3000)]);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  process.exit(code);
}

let targets;
for (let i = 0; i < 60; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch {}
  await sleep(250);
}
var ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? 'exception');
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.result?.value;

await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${BASE}/video/${name}/?render` });
for (let i = 0; i < 80 && !(await evaluate('typeof window.ready === "object"')); i++) await sleep(250);
await evaluate('window.ready');
const duration = await evaluate('window.DURATION');
const fps = await evaluate('window.FPS');
if (errors.length) { console.error(errors.join('\n')); await finish(1); }

const shot = async (t, format = 'png') => {
  await evaluate(`seek(${t})`);
  const r = await send('Page.captureScreenshot', { format, quality: format === 'jpeg' ? 95 : undefined, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
  return Buffer.from(r.result.data, 'base64');
};

if (stillsArg) {
  for (const t of stillsArg.split(',').map(Number)) writeFileSync(join(outDir, `${name}-${t.toFixed(2)}.png`), await shot(t));
  console.log(`stills -> ${outDir}`);
  await finish(0);
}

const out = join(outDir, `${name}.mp4`);
const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const frames = Math.round(duration * fps);
const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  const buf = await shot(f / fps, 'jpeg');
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % (fps * 5) === 0) process.stdout.write(`\r${(f / fps).toFixed(0)}s / ${duration.toFixed(0)}s`);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
console.log(`\n${frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${out}`);
if (errors.length) console.error('page errors:\n' + errors.join('\n'));
await finish(0);
