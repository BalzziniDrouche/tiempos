import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'www');
const assets = [
  'index.html',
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

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const asset of assets) {
  await copyFile(path.join(root, asset), path.join(output, asset));
}

process.stdout.write('Copied ' + assets.length + ' Tiempos web assets to www/\n');
