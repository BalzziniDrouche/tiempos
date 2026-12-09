import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'www');
const assets = [
  'index.html',
  'vocabulary-extra.js',
  'verbs-extra.js',
  'manifest.webmanifest',
  'sw.js',
  'version.json',
  'logo.svg',
  'icon.svg',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png'
];

const buildChannel = process.env.TIEMPOS_BUILD_CHANNEL || 'web';
if (!['web', 'preview', 'release', 'simulator'].includes(buildChannel)) {
  throw new Error('Unsupported TIEMPOS_BUILD_CHANNEL: ' + buildChannel);
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const asset of assets) {
  const destination = path.join(output, asset);
  if (asset === 'index.html') {
    const source = await readFile(path.join(root, asset), 'utf8');
    const marker = /(<meta\s+name=["']app-build-channel["']\s+content=["'])[^"']+(["'])/i;
    if (!marker.test(source)) throw new Error('Missing app-build-channel meta tag in index.html.');
    await writeFile(destination, source.replace(marker, '$1' + buildChannel + '$2'));
  } else {
    await copyFile(path.join(root, asset), destination);
  }
}

process.stdout.write('Copied ' + assets.length + ' Tiempos web assets to www/ (' + buildChannel + ' build).\n');
