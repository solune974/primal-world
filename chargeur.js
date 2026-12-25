// Telecharge les monstres pendant que l'accueil s'affiche, puis garde tout pour la prochaine visite.
(function () {
  var V = window.PWV || {}, f0 = window.fetch.bind(window), pack = window.PWPack = { state: V['monstres.pck'] ? 'wait' : 'none', part: 0 },
      pack2 = window.PWPack2 = { state: V['monstres2.pck'] ? 'wait' : 'none', part: 0 };   // le deuxieme suit le premier
  window.fetch = function (u, o) { if (typeof u === 'string' && V[u]) u += '?v=' + V[u]; return f0(u, o); };
  function got(n) { return performance.getEntriesByType('resource').some(function (e) { return e.name.indexOf(n) > 0 && e.responseEnd > 0; }); }
  function load(file, pack, then) {
    fetch(file).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      var total = +r.headers.get('content-length') || 1, seen = 0, rd = r.body.getReader(), parts = [];
      return (function next() { return rd.read().then(function (x) {
        if (x.done) return parts; parts.push(x.value); seen += x.value.length; pack.part = Math.min(1, seen / total); return next();
      }); })();
    }).then(function (p) { return new Blob(p).arrayBuffer(); }).then(function (b) { pack.part = 1; pack.data = b; pack.state = 'here'; if (then) then(); })
      .catch(function () { pack.part = 0; setTimeout(function () { load(file, pack, then); }, 2500); });
  }
  function put(file, pack) { pack.put = function () { engine.copyToFS('/' + file, pack.data); pack.data = null; pack.state = 'ok'; }; }
  put('monstres.pck', pack); put('monstres2.pck', pack2);
  if (pack.state === 'wait') var t = setInterval(function () { if ((got('index.wasm') && got('index.pck')) || !document.getElementById('attente') && document.readyState === 'complete') { clearInterval(t); load('monstres.pck', pack, function () { if (pack2.state === 'wait') load('monstres2.pck', pack2); }); } }, 200);
  if ('serviceWorker' in navigator && V['index.js']) addEventListener('load', function () {
    navigator.serviceWorker.register('cache.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
      var z = setInterval(function () {
        if (pack.state === 'wait' || pack2.state === 'wait') return; clearInterval(z);
        r.active.postMessage(['index.js', 'index.wasm', 'index.pck', 'monstres.pck', 'monstres2.pck', 'voix.js', 'reseau.js', 'chargeur.js'].map(function (n) { return new URL(n + '?v=' + V[n], location.href).href; }));
      }, 1000);
    }).catch(function () {});
  });
})();
