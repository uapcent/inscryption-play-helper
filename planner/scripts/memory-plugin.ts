// Dev-server endpoint behind the app's "Save to memory" / "Load from memory" buttons.
// Stores the same data as the Export file, but inside the project:
//   data/memory/state.json      settings and card changes (+ image list)
//   data/memory/images/<id>.*   uploaded and generated images
// Only exists while `npm run dev` runs; the app is not meant to be deployed.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';

interface ImageEntry { id: string; name: string; dataUrl?: string; file?: string; spec?: unknown }
interface MemoryFile { images?: ImageEntry[]; [k: string]: unknown }

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const MIME = Object.fromEntries(Object.entries(EXT).map(([m, e]) => [e, m]));

const readBody = (req: IncomingMessage) =>
  new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

export function memoryPlugin(root: string): Plugin {
  const dir = join(root, 'data', 'memory');
  const imgDir = join(dir, 'images');
  const stateFile = join(dir, 'state.json');

  return {
    name: 'inscryption-memory',
    configureServer(server) {
      server.middlewares.use('/api/memory', async (req, res) => {
        try {
          if (req.method === 'GET') {
            if (!existsSync(stateFile)) {
              res.statusCode = 404;
              return res.end('{}');
            }
            const data = JSON.parse(readFileSync(stateFile, 'utf8')) as MemoryFile;
            data.images = (data.images ?? []).flatMap(({ file, ...img }) => {
              const path = file && join(imgDir, file);
              if (!path || !existsSync(path)) return [];
              const mime = MIME[file!.split('.').pop()!] ?? 'application/octet-stream';
              return [{ ...img, dataUrl: `data:${mime};base64,${readFileSync(path).toString('base64')}` }];
            });
            res.setHeader('Content-Type', 'application/json');
            return res.end(JSON.stringify(data));
          }
          if (req.method === 'POST') {
            const data = JSON.parse(await readBody(req)) as MemoryFile;
            mkdirSync(imgDir, { recursive: true });
            const keep = new Set<string>();
            data.images = (data.images ?? []).map(({ dataUrl, ...img }) => {
              const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl ?? '');
              if (!m) return img;
              const file = `${img.id}.${EXT[m[1]] ?? 'bin'}`;
              writeFileSync(join(imgDir, file), Buffer.from(m[2], 'base64'));
              keep.add(file);
              return { ...img, file };
            });
            // Remove images that are no longer used.
            for (const f of readdirSync(imgDir)) if (!keep.has(f)) rmSync(join(imgDir, f));
            writeFileSync(stateFile, JSON.stringify(data, null, 2) + '\n');
            res.setHeader('Content-Type', 'application/json');
            return res.end(JSON.stringify({ ok: true, images: keep.size }));
          }
          res.statusCode = 405;
          res.end();
        } catch (e) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: (e as Error).message }));
        }
      });
    },
  };
}
