const base = self.registration.scope;
const prefix = 'pdf-sign:' + base + ':';
const cache = prefix + 'v1';
const shell = './';
const files = [shell,'styles.css','app.js','install.js','manifest.webmanifest','icon.svg','ridge.svg','icon-192.png','icon-512.png','APPLICATION-LICENSE.txt','THIRD_PARTY.md',
  'vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/pdf-lib.min.js'];
const urls = new Set(files.map(x=>new URL(x,base).href));
self.addEventListener('install', event => event.waitUntil((async () => {
  const c=await caches.open(cache);
  await c.addAll(files.map(x=>new Request(new URL(x,base),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const names=await caches.keys();
  await Promise.all(names.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||!r.url.startsWith(base))return;
  u.search='';u.hash='';
  const appNav=r.mode==='navigate' && (u.href===base || u.href===new URL('index.html',base).href);
  if(!appNav && !urls.has(u.href))return;
  event.respondWith((async()=>{
    const c=await caches.open(cache);
    const key=appNav ? new URL(shell,base).href : u.href;
    try{
      const latest=await fetch(r);
      if(latest.ok)await c.put(key,latest.clone());
      return latest;
    } catch {return (await c.match(key)) || Response.error();}
  })());
});
