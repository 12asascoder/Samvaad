// Local preview at http://localhost:4173/Samvaad/ (same sub-path shape as GitHub Pages).
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path';
const docs = path.resolve(import.meta.dirname, '../docs');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x').pathname;
  if (!u.startsWith('/Samvaad/')) return r.writeHead(302, { location: '/Samvaad/' }).end();
  const f = path.join(docs, u.slice(9).replace(/(^|\/)$/, '$1index.html'));
  try { if (!f.startsWith(docs)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'text/plain', 'cache-control': 'no-cache' }).end(b); } catch { r.writeHead(404).end('Not found'); }
}).listen(4173, '127.0.0.1', () => console.log('http://localhost:4173/Samvaad/'));
