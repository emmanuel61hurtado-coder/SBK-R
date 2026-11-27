// Sirve la versión web compilada (dist/) en local o en la red. Uso: npm run serve:web
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT ?? 8085);
// Solo localhost por defecto. HOST=0.0.0.0 la expone a la red local (el GPS exigirá HTTPS).
const host = process.env.HOST ?? '127.0.0.1';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json',
};

if (!existsSync(join(root, 'index.html'))) {
  console.error('Falta la compilación. Ejecuta antes: npm run build:web');
  process.exit(1);
}

createServer((request, response) => {
  let path;
  try {
    path = normalize(join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname)));
  } catch {
    response.writeHead(400).end();
    return;
  }
  const inside = path === root || path.startsWith(root.endsWith(sep) ? root : root + sep);
  // Cualquier ruta de la app devuelve index.html.
  const file = inside && existsSync(path) && statSync(path).isFile() ? path : join(root, 'index.html');
  response.writeHead(200, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  createReadStream(file).pipe(response);
}).listen(port, host, () => console.log(`Trazada web en http://localhost:${port}`));
