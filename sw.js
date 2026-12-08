/* Tiempos: cache isolated by application scope and release. */
const PREFIX = 'tiempos-' + encodeURIComponent(self.registration.scope) + '-';
const V = PREFIX + 'v3.9.3-search-icons-organic-gradient';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'logo.svg', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png'];
const URLS = new Set(FILES.map(f => new URL(f, self.registration.scope).href));
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e=>{
 const r=e.request,u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
 if(r.mode==='navigate') {e.respondWith(fetch(r).catch(async()=>{const cache=await caches.open(V);return (await cache.match(new URL('index.html',self.registration.scope)))||Response.error();}));return;}
 u.search='';u.hash='';if(!URLS.has(u.href))return;
 e.respondWith(caches.open(V).then(async c=>(await c.match(u.href))||fetch(r)));
});
