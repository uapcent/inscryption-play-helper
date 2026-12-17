// Dev-server endpoint behind the app's "Export images" button: writes print-ready card images into
// exports/<language>/ in the project. Only exists while `npm run dev` runs.
//   POST /api/export/start?lang=es           empties exports/es/ (or ?dir=pdf-es for the print PDF)
//   POST /api/export/file?path=es/fronts/x.png  body = file bytes
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, sep } from 'node:path';
import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';

const readBody = (req: IncomingMessage) =>
  new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

export function exportPlugin(root: string): Plugin {
  const base = join(root, 'exports');
  /** Resolves a relative path inside exports/, refusing anything that escapes it. */
  const inside = (rel: string) => {
    const p = normalize(join(base, rel));
    if (!p.startsWith(base + sep)) throw new Error(`Invalid path: ${rel}`);
    return p;
  };

  return {
    name: 'inscryption-export',
    configureServer(server) {
      server.middlewares.use('/api/export', async (req, res) => {
        try {
          const url = new URL(req.url ?? '', 'http://x');
          if (req.method !== 'POST') {
            res.statusCode = 405;
            return res.end();
          }
          if (url.pathname === '/start') {
            const dir = url.searchParams.get('dir') ?? url.searchParams.get('lang') ?? '';
            if (!/^(pdf-)?[a-z]{2}$/.test(dir)) throw new Error('Bad export folder');
            rmSync(inside(dir), { recursive: true, force: true });
            mkdirSync(inside(dir), { recursive: true });
            return res.end('{"ok":true}');
          }
          if (url.pathname === '/file') {
            const path = inside(url.searchParams.get('path') ?? '');
            mkdirSync(dirname(path), { recursive: true });
            writeFileSync(path, await readBody(req));
            return res.end('{"ok":true}');
          }
          res.statusCode = 404;
          res.end();
        } catch (e) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: (e as Error).message }));
        }
      });
    },
  };
}
