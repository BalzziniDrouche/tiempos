import { readFile } from 'node:fs/promises';
const [html,pkg,config]=await Promise.all([readFile('index.html','utf8'),readFile('package.json','utf8').then(JSON.parse),readFile('capacitor.config.ts','utf8')]);
const a=html.indexOf('function practiceSettingsHTML()'),b=html.indexOf('function weakHTML()',a),practice=a>=0&&b>a?html.slice(a,b):'';
const conjugatorSelectors=(html.match(/<select class="input" id="ccat">/g)||[]).length;
const conjugatorChangeHandlers=(html.match(/function conjChange\\(t\\)/g)||[]).length;
const checks=[
 [html.includes('function animateSearchCompactFlip(before)')&&html.includes("duration:720,easing:'linear'")&&html.includes('overshootTransform'),'Search compact/expanded FLIP animation is missing.'],
 [html.includes('#tabs.tabs::before')&&html.includes('function updateTenseTabIndicator()'),'Tense tab indicator animation is missing.'],
 [html.includes("app.addListener('backButton',handleNativeBackButton)")&&html.includes('app.exitApp()')&&html.includes('function nativeAppPlugin()'),'Native back-button handling is missing.'],
 [conjugatorSelectors>=16&&conjugatorChangeHandlers===conjugatorSelectors&&!html.includes('class="input verb-type-trigger"')&&html.includes('function conjUpdate()')&&html.includes('id="conjOut"')&&html.includes('if (A.P.conjChange) A.P.conjChange(t);'),'Conjugation controls, change handlers and generated forms are missing.'],
 [practice.includes('data-act="practice-settings"')&&practice.includes('data-act="start"')&&!practice.includes('<details class="more"')&&practice.includes('Чередование корня'),'Practice settings must open in a popup and quick formats must use consistent labels.'],
 [html.includes('backdrop-filter:none!important;-webkit-backdrop-filter:none!important;')&&html.includes('.bottom-tab[aria-current="page"]{border-color:color-mix')&&html.includes('opacity:1!important')&&html.includes('transition:transform .56s cubic-bezier(.16,1,.3,1),visibility 0s linear .56s!important'),'Bottom navigation buttons must use stable, non-fading glass surfaces.'],
 [html.includes('body.hubmode:not(.nav-open):not(.input-focused):not(.search-compact) .bottom-nav')&&html.includes('calc(100% + 72px')&&html.includes('opacity .12s ease .44s')&&html.includes('visibility 0s linear .56s'),'Main navigation must stay visible during exit and fade only after it moves off-screen.'],
 [html.includes("if(!S.conj||typeof S.conj!=='object')S.conj={verb:'hablar',cat:'',ind:'',dir:''};")&&html.includes('conjugatorMarkup||'),'Conjugator rendering must recover if its saved UI state is missing.'],
 [html.includes('#tabs.tabs{')&&html.includes('position:fixed;left:50%;right:auto;')&&html.includes('width:min(calc(100% - 24px),560px)'),'Tense tabs must remain compact and centered on mobile.'],
 [html.includes('body.hubmode.search-home .search-page,')&&html.includes('body.hubmode.search-home .search-hero-brand{transition:none!important}'),'Search container transitions must not compete with the FLIP animation.'],
 [pkg.dependencies?.['@capacitor/app']?.startsWith('^9.')&&config.includes('disableBackButtonHandler: false'),'Capacitor App plugin must be installed with its native back handler enabled.'],
 [html.includes("duration:320,easing:'cubic-bezier(.16,1,.3,1)'")&&html.includes('const TENSE_SWIPE_THRESHOLD=42')&&html.includes('function tenseSwipeBlocked(target)')&&html.includes('swipeClickBlock')&&html.includes('Math.abs(dx)>=TENSE_SWIPE_THRESHOLD')&&html.includes('setTab(order[nextIndex])'),'Responsive tense-tab swipes and click suppression are missing.'],
];
const failed=checks.filter(([ok])=>!ok);if(failed.length)throw new Error(failed.map(([,message])=>message).join('\n'));
console.log('Tiempos UI interaction checks passed ('+checks.length+').');
