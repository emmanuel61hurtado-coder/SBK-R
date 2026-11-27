// Convierte la compilación web (dist/) en una app instalable que abre sin conexión.
// BASE_PATH permite publicarla en una subcarpeta, por ejemplo /SBK-R/.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const base = `/${(process.env.BASE_PATH ?? '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');

writeFileSync(
  join(dist, 'manifest.webmanifest'),
  JSON.stringify(
    {
      name: 'Trazada',
      short_name: 'Trazada',
      description: 'Registro de recorridos, telemetría estimada, garaje y circuitos.',
      lang: 'es-CO',
      start_url: base,
      scope: base,
      display: 'standalone',
      background_color: '#0B0E13',
      theme_color: '#0B0E13',
      icons: [
        { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
        { src: `${base}icons/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ),
);

const head = [
  `<link rel="manifest" href="${base}manifest.webmanifest">`,
  `<link rel="apple-touch-icon" href="${base}icons/apple-touch-icon.png">`,
  '<meta name="theme-color" content="#0B0E13">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<style>body{background:#0B0E13}</style>',
  `<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('${base}sw.js'))</script>`,
].join('');

const indexPath = join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('manifest.webmanifest')) html = html.replace('</head>', `${head}</head>`);
html = html.replace('<html lang="en">', '<html lang="es">');
writeFileSync(indexPath, html);
// GitHub Pages sirve 404.html en las rutas internas: así se pueden abrir directamente.
writeFileSync(join(dist, '404.html'), html);

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const files = walk(dist)
  .filter((f) => !/(^|[\\/])(sw\.js|404\.html|metadata\.json)$/.test(f))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(readFileSync(f));
const assets = files.map((f) => base + relative(dist, f).split(sep).map(encodeURIComponent).join('/'));

writeFileSync(
  join(dist, 'sw.js'),
  `const CACHE = 'trazada-${hash.digest('hex').slice(0, 12)}';
const PAGE = '${base}index.html';
const ASSETS = ${JSON.stringify(assets)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('trazada-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Los mapas y cualquier otro origen van siempre a la red.
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // Red primero para recibir versiones nuevas; sin conexión, la copia guardada.
    event.respondWith(fetch(request).then((r) => (r.ok ? r : caches.match(PAGE))).catch(() => caches.match(PAGE)));
    return;
  }
  event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
});
`,
);
console.log(`PWA lista: ${assets.length} archivos para uso sin conexión (base ${base})`);
