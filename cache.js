// Garde les fichiers du jeu sur l'appareil : la deuxieme visite ne retelecharge rien, et marche meme sans reseau.
// Chaque fichier porte son empreinte (?v=...). La page, elle, est toujours redemandee d'abord : les mises a jour arrivent tout de suite.
var C = 'primal-world';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
function keep(req, res) {   // range la reponse et retire les anciennes versions du meme fichier
  return caches.open(C).then(function (c) {
    return c.put(req, res).then(function () { return c.keys(); }).then(function (all) {
      var u = new URL(typeof req === 'string' ? req : req.url, self.location);
      return Promise.all(all.map(function (k) { var o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) return c.delete(k); }));
    });
  });
}
self.addEventListener('message', function (e) {
  e.waitUntil(Promise.all((e.data || []).map(function (u) {
    return caches.match(u).then(function (h) { return h || fetch(u).then(function (r) { if (r.ok) return keep(u, r); }); }).catch(function () {});
  })));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  if (u.searchParams.has('v')) {
    e.respondWith(caches.match(r).then(function (h) {
      return h || fetch(r).then(function (res) { if (res.status === 200) { var k = res.clone(); e.waitUntil(keep(r, k).catch(function () {})); } return res; });
    }));
  } else if (r.mode === 'navigate') {
    var page = u.origin + u.pathname;
    var net = fetch(r).then(function (res) { if (res.ok) { var k = res.clone(); e.waitUntil(caches.open(C).then(function (c) { return c.put(page, k); })); } return res; });
    var slow = new Promise(function (ok) { setTimeout(ok, 4000); }).then(function () { return caches.match(page); }).then(function (h) { return h || net; });
    e.respondWith(Promise.race([net, slow]).catch(function () { return caches.match(page).then(function (h) { return h || Response.error(); }); }));
  } else e.respondWith(fetch(r).then(function (res) { if (res.ok) { var k = res.clone(); e.waitUntil(caches.open(C).then(function (c) { return c.put(r, k); })); } return res; }).catch(function () { return caches.match(r).then(function (h) { return h || Response.error(); }); }));
});
