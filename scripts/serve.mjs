// Minimal static server for local preview of dist/ with clean URLs (mirrors Vercel's cleanUrls).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
const DIST = new URL('../dist/', import.meta.url).pathname;
const PORT = process.env.PORT || 4173;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
async function resolve(p) {
  const tries = [p, p + '.html', join(p, 'index.html')];
  for (const t of tries) { try { if ((await stat(t)).isFile()) return t; } catch {} }
  return null;
}
createServer(async (req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = await resolve(join(DIST, url));
  const status = file ? 200 : 404;
  const f = file || join(DIST, '404.html');
  const headers = { 'Content-Type': types[extname(f)] || 'application/octet-stream' };
  if (url.startsWith('/assets/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  res.writeHead(status, headers);
  res.end(await readFile(f));
}).listen(PORT, () => console.log(`Preview: http://localhost:${PORT}`));
