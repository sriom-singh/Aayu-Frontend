/* AAYUVARAM speed helper: keeps photos and page files on the shopper's phone so repeat visits open instantly.
   Pages and scripts always try the internet first, so your updates show straight away. */
var V="ayv-20261129085011";
self.addEventListener("install",function(e){self.skipWaiting();e.waitUntil(caches.open(V).then(function(c){return c.addAll(["index.html","shop.html","img/p/hero-main.webp","img/p/skin.webp","img/p/copper.webp","img/p/tea.webp","img/p/millets.webp"]).catch(function(){});}));});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener("fetch",function(e){var r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;
  if(/\/(admin|vendor|track)\.html$|\/(admin|dash-common|config)\.js$/.test(u.pathname))return; /* dashboards and live settings: never cached */
  if(/\.(webp|jpg|jpeg|png|svg|woff2?)$/.test(u.pathname)){ /* photos: from the phone first */
    e.respondWith(caches.open(V).then(function(c){return c.match(r).then(function(hit){return hit||fetch(r).then(function(res){if(res.ok)c.put(r,res.clone());return res;});});}));return;}
  e.respondWith(fetch(r).then(function(res){if(res.ok){var cp=res.clone();caches.open(V).then(function(c){c.put(r,cp);});}return res;}).catch(function(){return caches.match(r).then(function(h){return h||caches.match("index.html");});}));
});
