// Shared static & preview server for all pipeline episodes and samples.
// Usage: node engine/server.mjs <projectDir> [port]
// Or import { startServer } from './server.mjs' -> await startServer(projectDir, port)
import http from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PIPELINE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function isContained(baseDir, targetPath) {
  const rel = path.relative(baseDir, targetPath);
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

function safeJoin(baseDir, relUrl) {
  const cleaned = relUrl.replace(/^\/+/, '');
  const resolved = path.resolve(baseDir, cleaned);
  if (!isContained(baseDir, resolved)) return null;
  return resolved;
}

function readEpisodeVoiceFallback(projectRoot) {
  const epPath = path.join(projectRoot, 'episode.json');
  if (!existsSync(epPath)) return null;
  try {
    const ep = JSON.parse(readFileSync(epPath, 'utf8'));
    if (ep.channel && ep.episode) {
      return path.join(PIPELINE_ROOT, 'out', ep.channel, ep.episode, 'audio-v2', 'voice.mp3');
    }
  } catch {
    // ignore malformed episode.json
  }
  return null;
}

export function startServer(projectDir, port = 5181) {
  const projectRoot = path.resolve(projectDir || '.');
  const voiceFallback = readEpisodeVoiceFallback(projectRoot);

  const server = http.createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      let filePath = null;

      if (urlPath.startsWith('/engine/')) {
        filePath = safeJoin(PIPELINE_ROOT, urlPath);
      } else if (urlPath.startsWith('/assets/')) {
        filePath = safeJoin(PIPELINE_ROOT, urlPath);
      } else if (urlPath.startsWith('/channels/')) {
        filePath = safeJoin(PIPELINE_ROOT, urlPath);
      } else if (urlPath.startsWith('/node_modules/')) {
        const rootCandidate = safeJoin(PIPELINE_ROOT, urlPath);
        const projCandidate = safeJoin(projectRoot, urlPath);
        filePath = rootCandidate && existsSync(rootCandidate) ? rootCandidate : projCandidate;
      } else {
        const rel = urlPath === '/' ? 'index.html' : urlPath;
        filePath = safeJoin(projectRoot, rel);
        if (filePath && urlPath === '/voice.mp3' && !existsSync(filePath) && voiceFallback && existsSync(voiceFallback)) {
          filePath = voiceFallback;
        }
      }

      if (!filePath) {
        res.writeHead(403);
        return res.end('Forbidden');
      }

      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        res.writeHead(404);
        return res.end('not found');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME[ext] || 'application/octet-stream';
      const data = await readFile(filePath);
      const total = data.length;

      const rangeHeader = req.headers.range;
      if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader)) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/i, '').split('-');
        let start = startStr ? Number(startStr) : 0;
        let end = endStr ? Number(endStr) : total - 1;
        if (!startStr && endStr) {
          start = Math.max(0, total - Number(endStr));
          end = total - 1;
        }
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` });
          return res.end();
        }
        end = Math.min(end, total - 1);
        const chunk = data.subarray(start, end + 1);
        res.writeHead(206, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunk.length,
          'Cache-Control': 'no-store',
        });
        return res.end(chunk);
      }

      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': total,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
      });
      return res.end(data);
    } catch {
      res.writeHead(500);
      return res.end('server error');
    }
  });

  return new Promise(resolve => server.listen(port, process.env.HOST || '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const projectDir = process.argv[2] || '.';
  const port = Number(process.argv[3] || process.env.PORT || 5181);
  const s = await startServer(projectDir, port);
  console.log(`Serving ${path.resolve(projectDir)} on http://127.0.0.1:${s.address().port}/`);
}
