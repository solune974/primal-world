// Liaison directe entre joueurs (WebRTC). Le jeu lit les evenements avec PWNet.poll().
// Rien d'autre que le code du monde n'est envoye au service de mise en relation.
window.PWNet = (function () {
  var q = [], peer = null, links = {}, n = 0, gen = 0;
  function push(a, b, c) { q.push([a, b || '', c || '']); }
  function load(done) {
    if (window.Peer) return done();
    var s = document.createElement('script'); s.src = 'peerjs.min.js';
    s.onload = done; s.onerror = function () { push('err', 'reseau'); }; document.head.appendChild(s);
  }
  function wire(c, id, g) {
    c.on('open', function () { if (g === gen) { links[id] = c; push('in', id); } });
    c.on('data', function (d) { if (g === gen && typeof d === 'string' && d.length < 600000) push('msg', id, d); });
    var end = function () { if (g === gen && links[id] === c) { delete links[id]; push('out', id); } };
    c.on('close', end); c.on('error', end);
    c.on('iceStateChanged', function (s) { if (s === 'failed' || s === 'closed') end(); });
  }
  function start(id, ready) {
    close(); var g = gen;
    load(function () {
      if (g !== gen) return;
      peer = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 });
      peer.on('open', function () { if (g === gen) ready(g); });
      peer.on('connection', function (c) { if (g !== gen || Object.keys(links).length >= 12) { c.close(); return; } wire(c, 'c' + (++n), g); });
      peer.on('disconnected', function () { if (g === gen) setTimeout(function () { if (g === gen && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
      peer.on('error', function (e) { if (g === gen) push('err', e.type === 'peer-unavailable' ? 'absent' : (e.type === 'unavailable-id' ? 'pris' : (/webrtc|browser/.test(e.type) ? 'navigateur' : 'reseau'))); });
    });
  }
  function close() { gen++; links = {}; q = []; if (peer) { try { peer.destroy(); } catch (e) {} peer = null; } }
  return {
    host: function (code) { var first = true; start('primal-world-jeu-' + code, function () { if (first) push('ready'); first = false; }); },
    join: function (code) { start('', function (g) { wire(peer.connect('primal-world-jeu-' + code, { reliable: true }), 'hote', g); }); },
    send: function (id, t) { var c = links[id]; if (c && c.open) c.send(t); },
    drop: function (id) { var c = links[id]; if (c) { delete links[id]; setTimeout(function () { c.close(); }, 400); } },
    poll: function () { if (!q.length) return ''; var o = JSON.stringify(q); q = []; return o; },
    close: close
  };
})();
