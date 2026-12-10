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
const config = await readFile('capacitor.config.ts', 'utf8');
const logo = await readFile('assets/logo.svg', 'utf8');
const splash = await readFile('assets/splash.svg', 'utf8');
const splashDark = await readFile('assets/splash-dark.svg', 'utf8');
const androidSplashScript = await readFile('scripts/configure-android-splash.mjs', 'utf8');
const splashPlugin = pkg.dependencies?.['@capacitor/splash-screen'] || '';
const appPlugin = pkg.dependencies?.['@capacitor/app'] || '';
const assetsPlugin = pkg.devDependencies?.['@capacitor/assets'] || '';
if (!(splashPlugin.startsWith('^9.') || splashPlugin.startsWith('9.'))) throw new Error('Install @capacitor/splash-screen for Capacitor 9.');
if (!(appPlugin.startsWith('^9.') || appPlugin.startsWith('9.'))) throw new Error('Install @capacitor/app for Capacitor 9 back-button handling.');
if (!(assetsPlugin.startsWith('^4.') || assetsPlugin.startsWith('4.'))) throw new Error('Install @capacitor/assets 4+.');
if (!config.includes('disableBackButtonHandler: false')) throw new Error('Native App back-button handling must remain enabled.');
for (const token of ['launchShowDuration: 10000','launchAutoHide: true','launchFadeOutDuration: 360',"backgroundColor: '#13203b'","androidSplashResourceName: 'splash'","androidScaleType: 'CENTER_INSIDE'",'showSpinner: false']) {
  if (!config.includes(token)) throw new Error('Missing native splash config: ' + token);
}
if (!html.includes("app.addListener('backButton',handleNativeBackButton)") || !html.includes('app.exitApp()') || !html.includes('openMenu();return;')) throw new Error('Native back button must return to the menu and exit only from the root screen.');
if (!html.includes('splash.hide({fadeOutDuration:360})') || !html.includes("cap.registerPlugin('SplashScreen')") || !html.includes('cap.isNativePlatform()') || !html.includes('setTimeout(startSplash,6500)') || !html.includes('setTimeout(release,2000)') || !html.includes('startupGradientReveal 2000ms') || !html.includes('startupMarkReveal 2000ms') || !html.includes("body.classList.add('startup-animate')") || html.includes('<div class="startup-name">') || !html.includes('prefers-reduced-motion:reduce')) {
  throw new Error('The two-second gradient/logo startup sequence or native-to-web handoff is incomplete.');
}
if (!splash.includes('#13203b') || !splashDark.includes('#13203b')) throw new Error('Native splash background assets must use the matching dark base color.');
if (!androidSplashScript.includes('windowSplashScreenAnimatedIcon') || !androidSplashScript.includes('tiempos_splash_transparent')) {
  throw new Error('Android 12 must defer the logo reveal to the animated web splash.');
}
if (!/render\(\);\s*(?:initNativeBackButton\(\);\s*)?if\s*\(loaded\.error\)[\s\S]{0,220}?finishTiemposStartup/.test(html)) {
  throw new Error('The startup splash must remain visible until the first application render completes.');
}
if (!logo.includes('width="1024"') || !logo.includes('fill="#fff"')) throw new Error('The native splash logo source is invalid.');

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
