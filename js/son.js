/* Bruitages discrets, coupés par défaut : une goutte, une feuille de papier.
   Fabriqués à la volée (Web Audio), aucun fichier son. */
(function (global) {
  'use strict';
  var ac = null, actif = false, bruit = null;

  function ctx() {
    if (!ac) {
      var A = global.AudioContext || global.webkitAudioContext;
      if (!A) return null;
      ac = new A();
      // un souffle de bruit blanc réutilisé pour le papier
      bruit = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
      var d = bruit.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function goutte() {
    var a = ctx(); if (!a) return;
    var t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    var f = 640 + Math.random() * 260;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.34, t + 0.11);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + 0.18);
  }

  function papier() {
    var a = ctx(); if (!a) return;
    var t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = bruit;
    f.type = 'bandpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(2600, t);
    f.frequency.exponentialRampToValueAtTime(900, t + 0.42);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    s.connect(f).connect(g).connect(a.destination);
    s.start(t); s.stop(t + 0.5);
  }

  global.Ebru.son = function (quoi) {
    if (!actif) return;
    if (quoi === 'papier') papier(); else goutte();
  };
  global.Ebru.sonActif = function (v) { actif = !!v; if (actif) ctx(); };
})(window);
