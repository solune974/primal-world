// Lit les phrases enregistrees. Chaque fichier est charge au premier besoin, puis garde.
// Le son ne peut demarrer qu'apres un premier geste : on reveille le lecteur a chaque appui.
window.PWVoix = (function () {
  var ctx = null, turn = 0, now = [], kept = {}, order = [], seen = { played: 0, failed: 0 };
  function wake() {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ctx = ctx || new A(); if (ctx.state !== 'running') ctx.resume(); return ctx;
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (e) { addEventListener(e, wake, true); });
  function get(k) {
    if (kept[k]) return kept[k];
    order.push(k); if (order.length > 80) delete kept[order.shift()];
    return kept[k] = fetch('voix/' + k + '.mp3?v=' + ((window.PWV || {}).voix || '0')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, no) { wake().decodeAudioData(b, ok, no); }); })
      .catch(function (e) { delete kept[k]; throw e; });
  }
  function stop() {
    turn++; now.forEach(function (s) { try { s.stop(); } catch (e) {} }); now = [];
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  }
  function device(t) {   // dernier recours : la voix de l'appareil
    try {
      var s = window.speechSynthesis; if (!s) return; var u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 0.9;
      var v = s.getVoices().filter(function (x) { return x.lang.toLowerCase().indexOf('fr') === 0; }); if (v.length) u.voice = v[0]; s.speak(u);
    } catch (e) {}
  }
  function play(list, text) {
    stop(); var mine = turn; if (!list.length) return device(text);
    Promise.all(list.map(get)).then(function (all) {
      if (mine !== turn) return; var c = wake(), t = c.currentTime + 0.05;
      all.forEach(function (b) { var s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(t); now.push(s); t += b.duration + 0.16; });
      seen.played += all.length;
    }).catch(function () { seen.failed++; if (mine === turn) device(text); });
  }
  return { play: play, stop: stop, seen: seen, state: function () { return ctx ? ctx.state : 'aucun'; } };
})();
