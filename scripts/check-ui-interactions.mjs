import { readFile } from 'node:fs/promises';
const [html,pkg,config]=await Promise.all([readFile('index.html','utf8'),readFile('package.json','utf8').then(JSON.parse),readFile('capacitor.config.ts','utf8')]);
const a=html.indexOf('function practiceSettingsHTML()'),b=html.indexOf('function weakHTML()',a),practice=a>=0&&b>a?html.slice(a,b):'';
const checks=[
 [html.includes('function animateSearchCompactFlip(before)')&&html.includes("duration:720,easing:'linear'")&&html.includes('overshootTransform'),'Search compact/expanded FLIP animation is missing.'],
 [html.includes('#tabs.tabs::before')&&html.includes('function updateTenseTabIndicator()'),'Tense tab indicator animation is missing.'],
 [html.includes('pendingScreenDirection=dx<0?1:-1;setTab(order[nextIndex])'),'Horizontal swipe navigation inside a tense is missing.'],
 [html.includes("app.addListener('backButton',handleNativeBackButton)")&&html.includes('app.exitApp()')&&html.includes('function nativeAppPlugin()'),'Native back-button handling is missing.'],
 [html.includes('data-act="verb-type-open"')&&html.includes('function openVerbTypeSheet()')&&html.includes('data-act="verb-type-select"'),'In-app verb-type picker is missing.'],
 [practice.includes('data-act="practice-settings"')&&practice.includes('data-act="start"')&&!practice.includes('<details class="more"')&&practice.includes('Чередование корня'),'Practice settings must open in a popup and quick formats must use consistent labels.'],
 [html.includes('backdrop-filter:none!important;-webkit-backdrop-filter:none!important;')&&html.includes('.bottom-tab[aria-current="page"]{border-color:color-mix')&&html.includes('opacity:1!important')&&html.includes('transition:transform .56s cubic-bezier(.16,1,.3,1),visibility 0s linear .56s!important'),'Bottom navigation buttons must use stable, non-fading glass surfaces.'],
 [html.includes('@media(max-width:720px){#tabs.tabs{position:fixed;left:0;right:0;bottom:0;z-index:15}}'),'Tense tabs must remain fixed to the bottom on mobile.'],
 [html.includes('body.hubmode.search-home .search-page,')&&html.includes('body.hubmode.search-home .search-hero-brand{transition:none!important}'),'Search container transitions must not compete with the FLIP animation.'],
 [pkg.dependencies?.['@capacitor/app']?.startsWith('^9.')&&config.includes('disableBackButtonHandler: false'),'Capacitor App plugin must be installed with its native back handler enabled.'],
 [html.includes("duration:320,easing:'cubic-bezier(.16,1,.3,1)'")&&html.includes('pendingScreenDirection=dx<0?1:-1;setTab(order[nextIndex])'),'Directional tense-tab transitions and swipe support are missing.'],
];
const failed=checks.filter(([ok])=>!ok);if(failed.length)throw new Error(failed.map(([,message])=>message).join('\n'));
console.log('Tiempos UI interaction checks passed ('+checks.length+').');
