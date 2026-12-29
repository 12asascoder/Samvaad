// Runs tests/browser.html in headless Chrome against the site served from a sub-path, as on GitHub Pages.
// Usage: node tests/browser-run.mjs            (set CHROME=/path/to/chrome if it is not found)
import http from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { wav as encodeWav } from '../docs/app/js/voice.js';

const root = path.resolve(import.meta.dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
let finish; const done = new Promise(r => finish = r);
let offline = false;
export const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x').pathname;
  if (u === '/result') { let b = ''; for await (const c of req) b += c; res.end(); return finish(JSON.parse(b)); }
  if (u === '/offline') { offline = true; return res.end(); } // simulate the host going away
  if (offline && u.startsWith('/Samvaad/')) return req.socket.destroy();
  const file = u.startsWith('/Samvaad/') ? path.join(root, 'docs', u.slice(9).replace(/(^|\/)$/, '$1index.html')) : path.join(root, u);
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'text/plain', 'cache-control': 'no-store' }).end(body); }
  catch { res.writeHead(404).end(); }
});
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!chrome) { console.error('Chrome not found. Set CHROME=/path/to/chrome'); process.exit(2); }
await new Promise(r => server.listen(0, '127.0.0.1', r));
const dir = await mkdtemp(path.join(tmpdir(), 'samvaad-'));
const mic = [];
if (process.platform === 'darwin') { // spoken audio for the fake microphone
  const wav = path.join(dir, 'mic.wav');
  if (spawnSync('say', ['-o', wav, '--data-format=LEI16@16000', 'deadlock [[slnc 1700]]']).status === 0) {
    const b = await readFile(wav), o = b.indexOf('data') + 8; // rewrite with a plain header, which Chrome needs
    await writeFile(wav, Buffer.from(encodeWav(Float32Array.from({ length: (b.length - o) >> 1 }, (_, i) => b.readInt16LE(o + i * 2) / 32768))));
    mic.push(`--use-file-for-fake-audio-capture=${wav}`);
  }
}
const p = spawn(chrome, ['--headless=new', `--user-data-dir=${dir}/profile`, '--no-first-run', '--window-size=1200,900', '--autoplay-policy=no-user-gesture-required',
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...mic, '--disable-features=AudioServiceSandbox', `http://127.0.0.1:${server.address().port}/tests/browser.html`], { stdio: 'ignore' });
const timer = setTimeout(() => finish([{ name: 'timed out after 120 s', error: 'no result' }]), 120000);
const results = await done;
clearTimeout(timer); server.close(); server.closeAllConnections();
await new Promise(r => { p.on('exit', r); p.kill(); });
await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
for (const r of results) console.log(r.error ? `✖ ${r.name}\n    ${r.error}` : `✔ ${r.name}${r.note ? `\n    ${r.note}` : ""}`);
const bad = results.filter(r => r.error).length;
console.log(`${results.length - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
