(function () {
  'use strict';
  var PIG = {
    lapis: '#23408E', garance: '#A8322D', ocre: '#C9962B',
    galle: '#1E1B18', malachite: '#2F7D62', eau: '#D6DFDC'
  };
  var CYCLE = [PIG.lapis, PIG.ocre, PIG.garance, PIG.eau, PIG.malachite, PIG.galle, PIG.eau];
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]calme/.test(location.search);

  var cv = document.getElementById('eau');
  var touch = matchMedia('(pointer: coarse)').matches;
  var m = new Ebru.Marbler(cv, { water: PIG.eau, budget: touch ? 42000 : 70000 });
  var turn = 0;

  function unit() { return Math.min(m.w, m.h); }

  function tap(x, y) {
    var u = unit();
    // tailles inégales, jamais rondes : dérivées de la position
    var r = u * (0.055 + ((x * 7 + y * 13) % 37) / 37 * 0.07);
    m.addDrop(x, y, r, CYCLE[turn++ % CYCLE.length], calm ? 0 : 740);
    Ebru.son('goutte');
  }

  var comb = new Ebru.Comb(m, cv, { onTap: tap });

  var btn = document.getElementById('peigne');
  btn.addEventListener('click', function () {
    comb.kind = comb.kind === 'fin' ? 'large' : 'fin';
    btn.textContent = comb.kind === 'fin' ? 'Peigne fin' : 'Peigne large';
    btn.setAttribute('aria-pressed', comb.kind === 'large' ? 'true' : 'false');
  });
  /* textes à garder nets, en coordonnées du bassin */
  function zones(pad) {
    var base = cv.getBoundingClientRect(), out = [];
    pad = pad || 0;
    document.querySelectorAll('.marque, .phrase, .outils, .projets, .suite').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width) return;
      out.push([r.left - base.left - pad, r.top - base.top - pad, r.right - base.left + pad, r.bottom - base.top + pad]);
    });
    return out;
  }

  var projets = new Ebru.Projets(m, {
    calm: calm, tactile: touch, son: Ebru.son,
    // une goutte de projet ne tombe ni sur les textes ni sur le nom écrit en perles
    zones: function () {
      var z = zones(10), o = opening;
      if (o && o.tw) z.push([o.cx - o.tw / 2 - 12, o.cy - o.th / 2 - 12, o.cx + o.tw / 2 + 12, o.cy + o.th / 2 + 12]);
      return z;
    },
    avantGeste: function () { skip(); }
  });
  comb.onLong = function (x, y) { if (!swallowTap) projets.appuiLong(x, y); };

  document.getElementById('neuve').addEventListener('click', function () { m.clear(); projets.sync(); });

  /* fond battal : un semis de petites gouttes jetées au pinceau, posé tout de suite */
  /* geo : {cx, cy, S} des anneaux à venir. Les anneaux sont des gouttes au même
     centre : un point qui doit finir à la distance D partait de √(D² − S). On pose
     donc chaque éclat là où il faut pour qu'il finisse à sa place, hors du texte. */
  function battal(geo) {
    var s = 1931, area = m.w * m.h, count = Math.round(Math.min(173, area / 5300));
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var dust = [PIG.ocre, PIG.lapis, PIG.ocre, PIG.malachite, PIG.galle];
    // le texte reste lisible : pas d'éclat sous la marque, la phrase et les boutons
    var quiet = zones(18);
    function calmZone(x, y) {
      for (var q = 0; q < quiet.length; q++) {
        var z = quiet[q];
        if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) return true;
      }
      return false;
    }
    for (var b = 0; b < count; b++) {
      var px = rnd() * m.w, py = rnd() * m.h, pr = 2.6 + rnd() * rnd() * 11;
      if (calmZone(px, py)) continue;
      if (geo) {
        var dx = px - geo.cx, dy = py - geo.cy, D2 = dx * dx + dy * dy;
        if (D2 <= geo.S * 1.04) continue; // finirait sous les anneaux
        var f = Math.sqrt((D2 - geo.S) / D2);
        px = geo.cx + dx * f; py = geo.cy + dy * f;
      }
      m.addDrop(px, py, pr, dust[b % dust.length], 0);
    }
  }

  /* ouverture : une seule animation, sautée par un tapotement ou une touche */
  var opening = null, swallowTap = false;
  function startOpening() {
    var avoid = zones(0);
    opening = new Ebru.Opening(m, { avoid: avoid, onDone: function () {
      m.before = null;
      document.documentElement.classList.add('ouvert');
    } }).plan();
    battal({ cx: opening.cx, cy: opening.cy, S: opening.S });
    window.__op = opening;
    if (calm) { opening.finish(); return; }
    m.before = function (now) { opening.tick(now); };
  }
  function skip() { if (opening && !opening.done) { opening.finish(); return true; } return false; }

  cv.addEventListener('pointerdown', function () { swallowTap = skip(); }, true);
  addEventListener('keydown', function (e) { if (!e.metaKey && !e.ctrlKey && !e.altKey) skip(); });
  var tapDrop = comb.onTap;
  comb.onTap = function (x, y, e) { if (swallowTap) { swallowTap = false; return; } tapDrop(x, y, e); };

  m.resize();
  m.start();
  // le nom est écrit dans la police Gambetta : on attend qu'elle soit là (pas plus de 0,9 s)
  var fontsReady = document.fonts ? Promise.race([
    Promise.all([document.fonts.load('600 60px Gambetta'), document.fonts.load('italic 400 60px Gambetta')]),
    new Promise(function (r) { setTimeout(r, 900); })
  ]) : Promise.resolve();
  fontsReady.then(startOpening);

  /* « Marbre ta marque » puis « Le Chantier » */
  var chantier = new Ebru.Chantier({ calm: calm, son: Ebru.son });
  var bati = false;
  function construire(st, aller) {
    bati = true;
    chantier.construire(st);
    document.querySelectorAll('#autres-metiers button').forEach(function (b) {
      b.setAttribute('aria-current', b.dataset.m === st.b ? 'true' : 'false');
    });
    if (aller) chantier.root.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
  var marbre = new Ebru.Marbre({ calm: calm, tactile: touch, son: Ebru.son, construire: construire });
  // le chantier se lance tout seul la première fois qu'on le voit
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, io) {
      if (es[0].isIntersecting) { io.disconnect(); if (!bati) construire(marbre.etat(), false); }
    }, { threshold: 0.35 }).observe(chantier.root);
  } else construire(marbre.etat(), false);
  // un lien partagé arrive directement sur son chantier
  if (marbre.depuisLien) {
    fontsReady.then(function () {
      skip();
      construire(marbre.etat(), false);
      chantier.root.scrollIntoView({ block: 'start' });
    });
  }

  // voir les autres modèles sans remonter : même nom, même geste, autres encres
  var autres = document.getElementById('autres-metiers');
  Ebru.METIERS.forEach(function (met) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'vide'; b.textContent = met.nom; b.dataset.m = met.id;
    b.addEventListener('click', function () {
      var r = document.querySelector('input[name="metier"][value="' + met.id + '"]');
      var g = marbre.st.g, w = marbre.st.w;
      r.checked = true; r.dispatchEvent(new Event('change'));
      marbre.st.g = g; marbre.st.w = w; marbre.rejouer();
      construire(marbre.etat(), false);
    });
    autres.appendChild(b);
  });

  var son = document.getElementById('son');
  son.addEventListener('click', function () {
    var on = son.getAttribute('aria-pressed') !== 'true';
    son.setAttribute('aria-pressed', on ? 'true' : 'false');
    son.textContent = on ? 'Son allumé' : 'Son coupé';
    Ebru.sonActif(on);
    if (on) Ebru.son('goutte');
  });

  var rt;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { m.resize(); }, 120); });

  /* mesure : ?debug affiche images/s et nombre de points */
  if (/debug/.test(location.search)) {
    var box = document.createElement('div'); box.className = 'debug';
    document.getElementById('bassin').appendChild(box);
    var frames = 0, last = performance.now();
    m.onFrame = function (now) {
      frames++;
      if (now - last > 500) {
        box.textContent = Math.round(frames * 1000 / (now - last)) + ' i/s · ' + m.pointCount() + ' pts · ' + m.drops.length + ' gouttes';
        frames = 0; last = now;
      }
    };
  }
  window.__ebru = m; window.__comb = comb; window.__projets = projets; window.__marbre = marbre; window.__chantier = chantier;
})();
