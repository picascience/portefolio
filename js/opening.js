/* Ouverture : une goutte de lapis tombe, s'ouvre en anneaux, puis de petites
   gouttes écrivent le nom du studio dans l'œil des anneaux.
   Tout est fait avec de vraies gouttes du moteur, rien n'est dessiné à part. */
(function (global) {
  'use strict';

  var P = {
    lapis: '#23408E', garance: '#A8322D', ocre: '#C9962B',
    galle: '#1E1B18', malachite: '#2F7D62', eau: '#D6DFDC'
  };

  /* Points d'un texte, sur une grille en quinconce, dans l'ordre d'écriture. */
  function sampleText(lines, F, g) {
    var c = document.createElement('canvas'), x = c.getContext('2d');
    var lh = F * 1.02, pad = Math.ceil(F * 0.3), widths = [], i;
    for (i = 0; i < lines.length; i++) {
      x.font = lines[i].font;
      widths.push(x.measureText(lines[i].text).width + lines[i].indent * F);
    }
    var W = Math.ceil(Math.max.apply(null, widths)) + pad * 2;
    var H = Math.ceil(lh * lines.length + F * 0.3) + pad * 2;
    c.width = W; c.height = H;
    x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
    for (i = 0; i < lines.length; i++) {
      x.font = lines[i].font;
      x.fillText(lines[i].text, pad + lines[i].indent * F, pad + F * 0.82 + i * lh);
    }
    var data = x.getImageData(0, 0, W, H).data, pts = [];
    var row = 0;
    for (var y = g / 2; y < H; y += g * 0.866, row++) {
      for (var xx = (row % 2 ? g / 2 : 0) + g / 4; xx < W; xx += g) {
        var ix = Math.round(xx), iy = Math.round(y);
        if (data[(iy * W + ix) * 4 + 3] > 140) {
          var line = Math.min(lines.length - 1, Math.floor((y - pad) / lh));
          pts.push({ x: xx - W / 2, y: y - H / 2, line: line });
        }
      }
    }
    // recentrage sur l'encre réellement posée (pas sur la boîte du texte)
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, k;
    for (k = 0; k < pts.length; k++) {
      x0 = Math.min(x0, pts[k].x); x1 = Math.max(x1, pts[k].x);
      y0 = Math.min(y0, pts[k].y); y1 = Math.max(y1, pts[k].y);
    }
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (k = 0; k < pts.length; k++) { pts[k].x -= mx; pts[k].y -= my; }
    // ordre d'écriture : ligne par ligne, de gauche à droite, avec un léger
    // balayage vertical pour que chaque lettre se remplisse comme à la plume
    pts.sort(function (a, b) {
      if (a.line !== b.line) return a.line - b.line;
      return (a.x + a.y * 0.35) - (b.x + b.y * 0.35);
    });
    return { pts: pts, w: x1 - x0, h: y1 - y0 };
  }

  function Opening(m, opts) {
    this.m = m;
    this.opts = opts || {};
    this.events = [];
    this.done = false;
    this.t0 = -1;
  }

  Opening.prototype.plan = function () {
    var m = this.m, w = m.w, h = m.h, wide = w >= 900;
    var av = this.opts.avoid || [];

    // place libre autour d'un centre : distance au plus proche texte à garder net
    function roomAt(x, y) {
      var best = Infinity;
      for (var q = 0; q < av.length; q++) {
        var z = av[q];
        var px = Math.max(z[0], Math.min(x, z[2])), py = Math.max(z[1], Math.min(y, z[3]));
        best = Math.min(best, Math.hypot(x - px, y - py) - 14 - margin);
      }
      return best;
    }

    var F = Math.max(40, Math.min(98, Math.min(w, h) * (wide ? 0.112 : 0.138)));
    var lines, txt, core, rings, full, cx, cy, i, margin;
    for (var tries = 0; tries < 12; tries++) {
      margin = F * 0.45; // les plis du peigne poussent les anneaux d'autant
      lines = [
        { text: 'Inspecteur', font: '600 ' + F + 'px Gambetta, Georgia, serif', indent: 0, color: P.lapis },
        { text: 'Karim', font: '600 ' + (F * 1.04) + 'px Gambetta, Georgia, serif', indent: 1.55, color: P.garance }
      ];
      var g = Math.max(2.9, F * 0.056); // pas de la grille des perles
      txt = sampleText(lines, F, g);
      core = Math.sqrt(txt.w * txt.w + txt.h * txt.h) / 2 + F * 0.4;
      // anneaux, du cœur vers l'extérieur : [couleur, épaisseur]
      rings = [
        [P.lapis, F * 0.09], [P.eau, F * 0.13], [P.garance, F * 0.26], [P.eau, F * 0.08],
        [P.ocre, F * 0.38], [P.eau, F * 0.11], [P.malachite, F * 0.05], [P.eau, F * 0.07], [P.lapis, F * 1.17]
      ];
      var inner = core;
      for (i = 0; i < rings.length - 1; i++) inner += rings[i][1];
      // on cherche le centre qui laisse le plus de place : sur PC on glisse
      // vers la droite, sur téléphone et tablette on glisse de haut en bas
      var bestRoom = -Infinity;
      for (var s = 0; s <= 24; s++) {
        var x = wide ? w * (0.5 + 0.3 * s / 24) : w * 0.5;
        var y = wide ? h * 0.47 : h * (0.22 + 0.3 * s / 24);
        var rm = roomAt(x, y);
        if (rm > bestRoom + 0.5) { bestRoom = rm; cx = x; cy = y; }
      }
      // l'anneau lapis extérieur prend la place qui reste (au moins un filet)
      var last = rings[rings.length - 1];
      last[1] = Math.max(F * 0.22, Math.min(last[1], bestRoom - inner));
      if (inner + last[1] <= bestRoom || F <= 40) break;
      F *= 0.92; // tout le motif est trop grand pour cet écran : on réduit
    }
    full = core;
    for (i = 0; i < rings.length; i++) full += rings[i][1];

    var bounds = [core], R = core;
    for (i = 0; i < rings.length; i++) { R += rings[i][1]; bounds.push(R); }
    this.tw = txt.w; this.th = txt.h; // place du nom écrit
    this.cx = cx; this.cy = cy; this.outer = R; this.core = core; this.bounds = bounds; this.F = F;

    // gouttes dans l'ordre du temps : la plus extérieure tombe d'abord.
    // rayon de la goutte k : √(B_k² − B_{k−1}²), pour que les anneaux finissent
    // exactement aux bornes voulues.
    // toutes au même centre (elles s'ouvrent en même temps sans s'étaler l'une
    // l'autre en fil), la plus extérieure d'abord
    var ev = [], t = 40;
    for (var k = rings.length; k >= 1; k--) {
      var r = Math.sqrt(bounds[k] * bounds[k] - bounds[k - 1] * bounds[k - 1]);
      ev.push({ at: t, kind: 'drop', r: r, color: rings[k - 1][0], ms: k === rings.length ? 560 : 390 });
      t += k === rings.length ? 300 : 96;
    }
    // deux passages de peigne très larges et lents : les anneaux perdent leur
    // air de cible et prennent l'irrégularité d'un geste à la main
    // passés après la goutte du cœur, sinon elle les arrondit à nouveau
    ev.push({ at: t + 40, kind: 'drop', r: core, color: P.eau, ms: 430 });
    // λ grand : le pli reste doux (pente au pli ≈ z / λ)
    var strokes = [[0.52, 1.0, 0.5], [2.31, -0.8, 0.38], [4.1, 1.6, 0.3]];
    for (var st = 0; st < strokes.length; st++) {
      var ang = strokes[st][0], mxs = Math.cos(ang), mys = Math.sin(ang);
      var bxs = cx - mys * F * strokes[st][1], bys = cy + mxs * F * strokes[st][1];
      for (var sp = 0; sp < 11; sp++) {
        ev.push({ at: t + 250 + st * 90 + sp * 16, kind: 'tine', bx: bxs, by: bys, mx: mxs, my: mys,
                  z: F * strokes[st][2] / 11, lambda: F * 2.4 });
      }
    }
    ev.sort(function (a, b) { return a.at - b.at; });
    this.S = R * R; // somme des r² : sert à placer le fond battal à l'avance
    // l'écriture a sa propre horloge : elle ne commence qu'une fois tous les
    // anneaux ouverts (sur un téléphone qui saccade, l'ordre reste juste)
    var tw = t + 600, tEnd = 2860, n = txt.pts.length, dr = g * 0.6;
    this.writeAt = tw;
    for (var j = 0; j < n; j++) {
      var p = txt.pts[j];
      ev.push({ at: (tEnd - tw) * j / n, kind: 'dot', x: cx + p.x, y: cy + p.y, r: dr, color: lines[p.line].color });
    }
    this.events = ev;
    this.cursor = 0;
    return this;
  };

  Opening.prototype._run = function (e, instant) {
    if (e.kind === 'drop') this.m.addDrop(this.cx, this.cy, e.r, e.color, instant ? 0 : e.ms);
    else if (e.kind === 'tine') this.m.tine(e.bx, e.by, e.mx, e.my, e.z, e.lambda, [0], Infinity);
    else this.m.addDrop(e.x, e.y, e.r, e.color, 0);
  };

  Opening.prototype.tick = function (now) {
    if (this.done) return;
    if (this.t0 < 0) this.t0 = now;
    var t = now - this.t0, ev = this.events;
    while (this.cursor < ev.length && ev[this.cursor].kind !== 'dot' && ev[this.cursor].at <= t) {
      this._run(ev[this.cursor++], false);
    }
    if (this.cursor < ev.length && ev[this.cursor].kind === 'dot') {
      if (this.w0 === undefined) {
        if (this.m.anims.length || t < this.writeAt) return;
        this.w0 = now;
      }
      var tw = now - this.w0;
      while (this.cursor < ev.length && ev[this.cursor].at <= tw) this._run(ev[this.cursor++], false);
    }
    if (this.cursor >= this.events.length && !this.m.anims.length) this._end();
  };

  /* Tapoter : tout ce qui reste tombe d'un coup, au bon endroit. */
  Opening.prototype.finish = function () {
    if (this.done) return;
    this.m.finishAnims();
    while (this.cursor < this.events.length) this._run(this.events[this.cursor++], true);
    this._end();
  };

  Opening.prototype._end = function () {
    if (this.done) return;
    this.done = true;
    if (this.opts.onDone) this.opts.onDone();
  };

  global.Ebru.Opening = Opening;
})(window);
