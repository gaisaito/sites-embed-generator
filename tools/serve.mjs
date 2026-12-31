// 点検用の小さなWebサーバー。直接実行すると http://localhost:8765/ で画面を確認できる
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
export async function serve(port = 0) {
  const server = createServer(async (q, s) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html';
    if (p === 'blank') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end('<!DOCTYPE html><link rel="icon" href="data:,">'); }
    try { const b = await readFile(join(process.cwd(), p)); s.writeHead(200, { 'content-type': (TYPES[extname(p)] ?? 'text/plain') + ';charset=utf-8' }); s.end(b); } catch { s.writeHead(404); s.end(); }
  }).listen(port, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  return { server, base: `http://localhost:${server.address().port}/`.replace('localhost', '127.0.0.1') };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await serve(8765)).base);
