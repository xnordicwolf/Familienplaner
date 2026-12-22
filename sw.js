/* Familienplaner – Offline-Start. Liegt neben der index.html.
   Seite: immer zuerst aus dem Netz (neueste Version), ohne Netz oder nach 4 s aus dem Speicher.
   Daten von Microsoft und GitHub laufen nicht hierüber. */
var CACHE = 'familienplaner-offline-1';
var FILES = ['family.jpg', 'logo.jpg', 'icon-180.png'];
self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(['./'].concat(FILES).map(function(f){ return c.add(new Request(f, {cache:'reload'})).catch(function(){}); }));
  }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ return k.indexOf('familienplaner-offline-') === 0 && k !== CACHE ? caches.delete(k) : null; }));
  }).then(function(){ return self.clients.claim(); }));
});
function page(req){
  return caches.open(CACHE).then(function(c){
    return c.match('./').then(function(old){
      var net = fetch(new Request(req.url, {cache:'no-cache', credentials:'same-origin'})).then(function(r){
        if (r.ok) c.put('./', r.clone());
        return r.ok || !old ? r : old;
      });
      if (!old) return net;
      return Promise.race([net.catch(function(){ return old; }), new Promise(function(res){ setTimeout(function(){ res(old); }, 4000); })]);
    });
  });
}
function asset(req){
  return caches.open(CACHE).then(function(c){
    return c.match(req).then(function(old){
      var net = fetch(req).then(function(r){ if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; });
      if (old) { net.catch(function(){}); return old; }
      return net;
    });
  });
}
self.addEventListener('fetch', function(e){
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(asset(r)); return; }
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(page(r)); return; }
  if (FILES.some(function(f){ return u.pathname.slice(-f.length - 1) === '/' + f; })) e.respondWith(asset(r));
});
