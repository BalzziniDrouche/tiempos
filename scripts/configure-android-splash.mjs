import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const stylesPath = 'android/app/src/main/res/values/styles.xml';
const styles = await readFile(stylesPath, 'utf8');
const launchStyle = /(<style name="AppTheme\.NoActionBarLaunch" parent="Theme\.SplashScreen">)([\s\S]*?)(<\/style>)/;
const match = styles.match(launchStyle);

if (!match) {
  throw new Error('Could not find AppTheme.NoActionBarLaunch in the generated Android theme.');
}

let body = match[2];
const items = [
  '<item name="windowSplashScreenBackground">#13203b</item>',
  '<item name="windowSplashScreenAnimatedIcon">@drawable/tiempos_splash_transparent</item>',
  '<item name="windowSplashScreenIconBackgroundColor">@android:color/transparent</item>'
];

for (const item of items) {
  const name = item.match(/name="([^"]+)"/)?.[1];
  if (!name) throw new Error('Invalid Android splash theme item.');
  const itemPattern = new RegExp('<item\\s+name="' + name + '"[^>]*>[^<]*</item>');
  if (itemPattern.test(body)) {
    body = body.replace(itemPattern, item);
  } else {
    body += '\n        ' + item;
  }
}

const updatedStyles = styles.replace(launchStyle, match[1] + body + match[3]);
const drawablePath = 'android/app/src/main/res/drawable/tiempos_splash_transparent.xml';
const transparentDrawable = [
  '<?xml version="1.0" encoding="utf-8"?>',
  '<vector xmlns:android="http://schemas.android.com/apk/res/android"',
  '    android:width="1dp"',
  '    android:height="1dp"',
  '    android:viewportWidth="1"',
  '    android:viewportHeight="1">',
  '    <path android:fillColor="#00000000" android:pathData="M0,0h1v1h-1z" />',
  '</vector>',
  ''
].join('\n');

await mkdir(dirname(drawablePath), { recursive: true });
await writeFile(stylesPath, updatedStyles);
await writeFile(drawablePath, transparentDrawable);

console.log('Configured Android native splash to show the matching base color without a static logo.');
