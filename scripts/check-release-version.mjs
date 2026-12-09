import { readFile } from 'node:fs/promises';

const expected = process.env.RELEASE_VERSION;
if (!expected || !/^\d+\.\d+\.\d+$/.test(expected)) {
  throw new Error('RELEASE_VERSION must use the format X.Y.Z');
}

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const manifest = JSON.parse(await readFile('version.json', 'utf8'));
const html = await readFile('index.html', 'utf8');
const sw = await readFile('sw.js', 'utf8');
const match = html.match(/<meta\s+name=["']app-version["']\s+content=["']([^"']+)["']/i);
const appVersion = match?.[1];
const fallbackMatch = html.match(/const TIEMPOS_APP_VERSION=\(document\.querySelector\('meta\[name="app-version"\]'\)\|\|\{\}\)\.content\|\|'([^']+)'/);
const fallbackVersion = fallbackMatch?.[1];
const cacheMatch = sw.match(/const V = PREFIX \+ ['"]([^'"]+)['"]/);
const swCacheVersion = cacheMatch?.[1];
const expectedApkUrl = `https://github.com/BalzziniDrouche/tiempos/releases/download/v${expected}/Tiempos-Android.apk`;

const versions = {
  input: expected,
  package: pkg.version,
  manifest: manifest.version,
  html: appVersion,
  fallback: fallbackVersion
};
const mismatches = Object.entries(versions).filter(([key, value]) => value !== expected);
if (mismatches.length) {
  throw new Error('Release version mismatch: ' + JSON.stringify(versions) +
    '. Update package.json, version.json, its version-specific androidApkUrl and the app-version meta tag on main first.');
}
if (manifest.androidApkUrl !== expectedApkUrl) {
  throw new Error('androidApkUrl must point to the exact v' + expected + ' APK: ' + expectedApkUrl);
}
if (!swCacheVersion || !swCacheVersion.startsWith('v' + expected + '-')) {
  throw new Error('Service Worker cache version must start with v' + expected + '- to prevent stale app assets.');
}
if (!sw.includes("'verbs-extra.js'")) {
  throw new Error('Service Worker must precache verbs-extra.js for offline verb lookup.');
}
if (manifest.updatePolicy !== 'user-confirmed') {
  throw new Error('updatePolicy must remain user-confirmed.');
}
console.log('Release version validated:', expected);
