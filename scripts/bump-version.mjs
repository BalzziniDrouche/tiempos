import { readFile, writeFile } from 'node:fs/promises';

const nextVersion = process.argv[2];
if (!nextVersion || !/^\d+\.\d+\.\d+$/.test(nextVersion)) {
  throw new Error('Usage: node scripts/bump-version.mjs X.Y.Z');
}

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const manifest = JSON.parse(await readFile('version.json', 'utf8'));
let html = await readFile('index.html', 'utf8');
let sw = await readFile('sw.js', 'utf8');
let readme = await readFile('README.md', 'utf8');

const oldVersion = pkg.version;
const versionPattern = /^\d+\.\d+\.\d+$/;
if (!versionPattern.test(oldVersion)) throw new Error('Current package.json version is invalid.');
const parts = value => value.split('.').map(Number);
const currentParts = parts(oldVersion), nextParts = parts(nextVersion);
const comparison = nextParts[0] - currentParts[0] ||
  nextParts[1] - currentParts[1] ||
  nextParts[2] - currentParts[2];
if (comparison <= 0) throw new Error('The new version must be greater than the current version ' + oldVersion + '.');

const metaPattern = /(<meta\s+name=["']app-version["']\s+content=["'])[^"']+(["'])/i;
if (!metaPattern.test(html)) throw new Error('Could not find the app-version meta tag.');
html = html.replace(metaPattern, '$1' + nextVersion + '$2');

const fallbackPattern = /(const TIEMPOS_APP_VERSION=\(document\.querySelector\('meta\[name="app-version"\]'\)\|\|\{\}\)\.content\|\|')[^']+(';)/;
if (!fallbackPattern.test(html)) throw new Error('Could not find the TIEMPOS_APP_VERSION fallback.');
html = html.replace(fallbackPattern, '$1' + nextVersion + '$2');

const cachePattern = /(const V = PREFIX \+ ['"])v(\d+\.\d+\.\d+)-([^'"]+)(['"];)/;
const cacheMatch = sw.match(cachePattern);
if (!cacheMatch) throw new Error('Could not find a versioned Service Worker cache key.');
sw = sw.replace(cachePattern, '$1v' + nextVersion + '-' + cacheMatch[3] + '$4');

const readmePattern = /(Текущая версия:\s*\*\*)\d+\.\d+\.\d+(\*\*)/;
if (!readmePattern.test(readme)) throw new Error('Could not find the current version line in README.md.');
readme = readme.replace(readmePattern, '$1' + nextVersion + '$2');

pkg.version = nextVersion;
manifest.version = nextVersion;
manifest.androidApkUrl = 'https://github.com/BalzziniDrouche/tiempos/releases/download/v' + nextVersion + '/Tiempos-Android.apk';

await Promise.all([
  writeFile('package.json', JSON.stringify(pkg, null, 2) + '\n'),
  writeFile('version.json', JSON.stringify(manifest, null, 2) + '\n'),
  writeFile('index.html', html),
  writeFile('sw.js', sw),
  writeFile('README.md', readme)
]);

console.log('Updated Tiempos version from ' + oldVersion + ' to ' + nextVersion + '.');
console.log('Next: add release notes, commit all changed files, configure signing secrets once, and run the Mobile release workflow.');
