import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
// Page 27, fix 5: a new release takes over at once, pages try the network first, and the previous release's files stay.
const root='build/client';
const META=/<meta name="lifebuckets-shell" content="[^"]*">/g;
const assets=(await readdir(root+'/assets')).filter(f=>/\.(js|css)$/.test(f)).map(f=>'/assets/'+f);
// The version ignores any earlier version tag, so rerunning on an unchanged build gives the same version.
const html=(await readFile(root+'/index.html','utf8')).replace(META,'');
if(!html.includes('</head>'))throw Error('index.html has no </head> for the version tag');
const version=createHash('sha256').update(html+assets.join(',')).digest('hex').slice(0,16);
await writeFile(root+'/index.html',html.replace('</head>',`<meta name="lifebuckets-shell" content="${version}"></head>`));
const paths=['/','/index.html',...assets];
await writeFile(root+'/sw.js',`
const VERSION='${version}';
const CACHE='lifebuckets-shell-'+VERSION;
const SHELL='lifebuckets-shell-';
const STATE='lifebuckets-state';
const PAGES=['/','/index.html'];
const PATHS=${JSON.stringify(paths)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(PATHS.map(path=>new Request(path,{cache:'no-cache'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Keep this release and the one before it, so a tab still on the previous release finds its files.
 const state=await caches.open(STATE);
 const saved=await state.match('/shells').then(r=>r?r.json():null).catch(()=>null);
 const shells=(await caches.keys()).filter(key=>key.startsWith(SHELL)&&key!==CACHE);
 const previous=saved&&saved.current?(saved.current!==CACHE?saved.current:saved.previous):shells[0];
 await state.put('/shells',new Response(JSON.stringify({current:CACHE,previous:previous||null}),{headers:{'Content-Type':'application/json'}}));
 for(const key of shells)if(key!==previous)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data&&event.data.type==='version'&&event.ports[0])event.ports[0].postMessage({type:'version',version:VERSION});
});
// The network first, so one reload shows a new release; this release's cached shell on an error or after 3 seconds.
async function page(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);
 let response;
 try{response=await fetch(url.href,{cache:'no-cache',credentials:'same-origin',signal:controller.signal})}catch{}
 finally{clearTimeout(timer)}
 if(response&&response.ok&&!response.redirected)return response;
 const hit=await caches.open(CACHE).then(cache=>cache.match(url.pathname));
 return hit||response||Response.error();
}
async function asset(request,url){
 const names=[CACHE,...(await caches.keys()).filter(key=>key.startsWith(SHELL)&&key!==CACHE)];
 for(const name of names){
  const hit=await caches.open(name).then(cache=>cache.match(url.pathname));
  if(hit)return hit;
 }
 return fetch(request);
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(PAGES.includes(url.pathname))event.respondWith(page(url));
 else if(url.pathname.startsWith('/assets/'))event.respondWith(asset(request,url));
});
`);
console.log('Public app shell generated: '+version);
