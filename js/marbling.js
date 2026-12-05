/* Moteur de marbrure — méthode Jaffer / Lu sur contours vectoriels.
   Aucune simulation de fluide : chaque opération est une application exacte
   du plan, appliquée à tous les points de tous les contours.

   Goutte (C, r)   : P -> C + (P - C) * sqrt(1 + r² / |P - C|²)
   Peigne (B, M, N): P -> P + z * λ / (d + λ) * M,  d = |(P - B)·N|
*/
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;

  function Marbler(canvas, opts) {
    opts = opts || {};
    this.cv = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.water = opts.water || '#D6DFDC';
    this.rim = opts.rim || 'rgba(30,27,24,0.16)';
    this.maxSeg = opts.maxSeg || 4.6;     // px CSS : au-delà on coupe l'arête
    this.minSeg = opts.minSeg || 0.85;    // px CSS : en deçà on fusionne
    this.budget = opts.budget || 70000;   // points au total, tous contours
    this.maxDpr = opts.maxDpr || 2;
    this.drops = [];
    this.anims = [];
    this.dirty = true;
    this.segScale = 1;
    this.onFrame = null;
    this.resize();
  }

  Marbler.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect();
    var dpr = Math.min(global.devicePixelRatio || 1, this.maxDpr);
    var oldW = this.w, oldH = this.h;
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.dpr = dpr;
    this.cv.width = Math.round(this.w * dpr);
    this.cv.height = Math.round(this.h * dpr);
    // garder le motif centré quand le bassin change de taille
    if (oldW && (oldW !== this.w || oldH !== this.h)) {
      var ox = (this.w - oldW) / 2, oy = (this.h - oldH) / 2;
      for (var k = 0; k < this.drops.length; k++) {
        var d = this.drops[k];
        for (var i = 0; i < d.n; i++) { d.x[i] += ox; d.y[i] += oy; }
      }
    }
    this.dirty = true;
  };

  /* ---------- opérations exactes ---------- */

  Marbler.prototype._drop = function (cx, cy, r2) {
    var drops = this.drops;
    for (var k = 0; k < drops.length; k++) {
      var d = drops[k], x = d.x, y = d.y, n = d.n;
      for (var i = 0; i < n; i++) {
        var dx = x[i] - cx, dy = y[i] - cy, q = dx * dx + dy * dy;
        if (q < 1e-12) continue;
        var f = Math.sqrt(1 + r2 / q);
        x[i] = cx + dx * f;
        y[i] = cy + dy * f;
      }
    }
    this.dirty = true;
  };

  /* Trait de peigne. (bx,by) point de passage, (mx,my) direction unitaire,
     z déplacement, lambda netteté. offsets : positions des dents le long de N.
     reach : atténuation le long de M (Infinity = peigne qui traverse le bassin). */
  Marbler.prototype.tine = function (bx, by, mx, my, z, lambda, offsets, reach) {
    var nx = -my, ny = mx;
    offsets = offsets || [0];
    var no = offsets.length;
    var inv = isFinite(reach) ? 1 / (reach * reach) : 0;
    var drops = this.drops;
    for (var k = 0; k < drops.length; k++) {
      var d = drops[k], x = d.x, y = d.y, n = d.n;
      for (var i = 0; i < n; i++) {
        var dx = x[i] - bx, dy = y[i] - by;
        var t = dx * mx + dy * my;
        var fall = inv ? Math.exp(-t * t * inv) : 1;
        if (fall < 0.002) continue;
        var s = dx * nx + dy * ny, sum = 0;
        for (var j = 0; j < no; j++) {
          var dd = s - offsets[j]; if (dd < 0) dd = -dd;
          sum += lambda / (dd + lambda);
        }
        var m = z * sum * fall;
        x[i] += m * mx;
        y[i] += m * my;
      }
    }
    this.dirty = true;
  };

  /* Une goutte qui tombe : naît minuscule et grandit en gouttes successives
     au même centre (r1 puis r2 = une goutte de rayon √(r1² + r2²)). */
  Marbler.prototype.addDrop = function (cx, cy, r, color, ms, meta) {
    var r0 = Math.min(1.2, r);
    // 200 à 400 points par goutte ; les perles d'écriture (r < 14 px) en ont moins
    var n = r < 14 ? Math.max(16, Math.round(TAU * r / 1.1))
                   : Math.max(200, Math.min(400, Math.round(TAU * r / 3.2)));
    var x = new Float64Array(n), y = new Float64Array(n);
    // la goutte initiale est elle-même soumise à la croissance, donc on la
    // crée d'abord à r0 et on pousse tout (y compris elle) jusqu'à r.
    this._drop(cx, cy, r0 * r0);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TAU;
      x[i] = cx + Math.cos(a) * r0;
      y[i] = cy + Math.sin(a) * r0;
    }
    var drop = { color: color, x: x, y: y, n: n, meta: meta || null, growing: false };
    this.drops.push(drop);
    var rest = r * r - r0 * r0;
    if (!ms) { this._drop(cx, cy, rest); }
    else {
      // tant qu'elle s'ouvre, la goutte garde ses points (sinon la fusion
      // des points trop proches l'effacerait à sa naissance)
      drop.growing = true;
      this.anims.push({ cx: cx, cy: cy, total: rest, done: 0, t0: -1, ms: ms, drop: drop });
    }
    this.dirty = true;
    return drop;
  };

  Marbler.prototype.clear = function () {
    this.drops.length = 0;
    this.anims.length = 0;
    this.dirty = true;
  };

  Marbler.prototype.pointCount = function () {
    var s = 0;
    for (var k = 0; k < this.drops.length; k++) s += this.drops[k].n;
    return s;
  };

  /* ---------- ré-échantillonnage ---------- */

  Marbler.prototype._resample = function () {
    var total = this.pointCount();
    // seuil adaptatif : si on dépasse le budget, on accepte des arêtes plus longues
    if (total > this.budget) this.segScale = Math.min(10, this.segScale * 1.15);
    else if (total < this.budget * 0.6 && this.segScale > 1) this.segScale = Math.max(1, this.segScale / 1.08);
    var maxIn = this.maxSeg * this.segScale, maxOut = maxIn * 6;
    // écart toléré à la droite : invisible à l'œil (0,12 px), plus large si on est serré
    var tol = 0.12 * this.segScale, tol2 = tol * tol;
    var min2 = this.minSeg * this.minSeg;
    var W = this.w, H = this.h, pad = 24;
    var keep = [];
    for (var k = 0; k < this.drops.length; k++) {
      var d = this.drops[k], x = d.x, y = d.y, n = d.n;
      if (d.growing) { keep.push(d); continue; }
      var cap = n * 2 + 64;
      var nx = new Float64Array(cap), ny = new Float64Array(cap), m = 0;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < n; i++) {
        var ax = x[i], ay = y[i];
        var j = i + 1 === n ? 0 : i + 1;
        var bx = x[j], by = y[j];
        if (m > 0) {
          var px = nx[m - 1], py = ny[m - 1];
          var fx = ax - px, fy = ay - py;
          // fusion : on saute un point trop proche du dernier gardé
          if (fx * fx + fy * fy < min2) continue;
          // simplification : point presque aligné entre le dernier gardé et le suivant
          var gx = bx - px, gy = by - py, g2 = gx * gx + gy * gy;
          var spanIn = (ax > -pad && ax < W + pad && ay > -pad && ay < H + pad);
          var lim0 = spanIn ? maxIn : maxOut;
          if (g2 < lim0 * lim0 && g2 > 1e-9) {
            var cr = fx * gy - fy * gx;
            if (cr * cr < tol2 * g2) continue;
          }
        }
        if (m + 2 >= cap) { cap *= 2; nx = grow(nx, cap); ny = grow(ny, cap); }
        nx[m] = ax; ny[m] = ay; m++;
        if (ax < minX) minX = ax; if (ax > maxX) maxX = ax;
        if (ay < minY) minY = ay; if (ay > maxY) maxY = ay;
        var ex = bx - ax, ey = by - ay, L = Math.sqrt(ex * ex + ey * ey);
        var inside = (ax > -pad && ax < W + pad && ay > -pad && ay < H + pad) ||
                     (bx > -pad && bx < W + pad && by > -pad && by < H + pad);
        var lim = inside ? maxIn : maxOut;
        if (L > lim) {
          var parts = Math.ceil(L / lim);
          if (m + parts + 2 >= cap) { cap = (m + parts) * 2; nx = grow(nx, cap); ny = grow(ny, cap); }
          for (var p = 1; p < parts; p++) {
            nx[m] = ax + ex * p / parts; ny[m] = ay + ey * p / parts; m++;
          }
        }
      }
      // contour devenu minuscule ou entièrement parti loin du bassin : on le retire
      var gone = maxX < -W || minX > 2 * W || maxY < -H || minY > 2 * H;
      if (m >= 3 && !gone) {
        d.x = nx; d.y = ny; d.n = m;
        keep.push(d);
      }
    }
    this.drops = keep;
  };

  function grow(a, cap) { var b = new Float64Array(cap); b.set(a); return b; }

  /* ---------- rendu ---------- */

  Marbler.prototype.render = function () { this.paint(this.ctx, this.dpr, 0, 0, this.w, this.h); };

  /* Dessine le bassin dans n'importe quel contexte : la zone (ox, oy, w, h)
     du bassin, à l'échelle k (pixels du contexte par pixel du bassin).
     Sert à l'écran et à l'empreinte de la feuille, toujours en vectoriel net. */
  Marbler.prototype.paint = function (c, k, ox, oy, w, h) {
    c.setTransform(k, 0, 0, k, -ox * k, -oy * k);
    c.fillStyle = this.water;
    c.fillRect(ox - 1, oy - 1, w + 2, h + 2);
    c.lineJoin = 'round';
    c.lineWidth = 0.9;
    c.strokeStyle = this.rim;
    for (var k = 0; k < this.drops.length; k++) {
      var d = this.drops[k], x = d.x, y = d.y, n = d.n;
      c.beginPath();
      c.moveTo(x[0], y[0]);
      for (var i = 1; i < n; i++) c.lineTo(x[i], y[i]);
      c.closePath();
      c.fillStyle = d.color;
      c.fill();
      c.stroke();
    }
  };

  /* La goutte la plus haute dont le contour contient (x, y) et qui vérifie test. */
  Marbler.prototype.hit = function (x, y, test) {
    for (var k = this.drops.length - 1; k >= 0; k--) {
      var d = this.drops[k];
      if (test && !test(d)) continue;
      var X = d.x, Y = d.y, n = d.n, inside = false;
      for (var i = 0, j = n - 1; i < n; j = i++) {
        if ((Y[i] > y) !== (Y[j] > y) && x < (X[j] - X[i]) * (y - Y[i]) / (Y[j] - Y[i]) + X[i]) inside = !inside;
      }
      if (inside) return d;
    }
    return null;
  };

  /* Boîte et centre d'une goutte, telle qu'elle est maintenant. */
  Marbler.prototype.box = function (d) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (var i = 0; i < d.n; i++) {
      if (d.x[i] < x0) x0 = d.x[i]; if (d.x[i] > x1) x1 = d.x[i];
      if (d.y[i] < y0) y0 = d.y[i]; if (d.y[i] > y1) y1 = d.y[i];
    }
    return { x0: x0, y0: y0, x1: x1, y1: y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };

  /* Termine d'un coup toutes les gouttes encore en train de s'ouvrir. */
  Marbler.prototype.finishAnims = function () {
    for (var a = 0; a < this.anims.length; a++) {
      var an = this.anims[a], inc = an.total - an.done;
      if (inc > 0) this._drop(an.cx, an.cy, inc);
      an.drop.growing = false;
    }
    this.anims.length = 0;
    this.dirty = true;
  };

  Marbler.prototype.step = function (now) {
    if (this.before) this.before(now);
    for (var a = this.anims.length - 1; a >= 0; a--) {
      var an = this.anims[a];
      if (an.t0 < 0) an.t0 = now;
      var t = Math.min(1, (now - an.t0) / an.ms);
      // décélération d'une goutte qui s'étale : rapide puis lente
      var e = 1 - Math.pow(1 - t, 3);
      var target = an.total * e, inc = target - an.done;
      if (inc > 0) { this._drop(an.cx, an.cy, inc); an.done = target; }
      if (t >= 1) { an.drop.growing = false; this.anims.splice(a, 1); }
    }
    if (this.dirty) {
      this._resample();
      this.render();
      this.dirty = false;
    }
    if (this.onFrame) this.onFrame(now);
  };

  Marbler.prototype.start = function () {
    var self = this;
    if (this._raf) return;
    function loop(now) { self.step(now); self._raf = requestAnimationFrame(loop); }
    this._raf = requestAnimationFrame(loop);
  };

  Marbler.prototype.stop = function () {
    cancelAnimationFrame(this._raf); this._raf = 0;
  };

  /* Image du papier : rendu à une résolution choisie, pour le PNG. */
  Marbler.prototype.toBlob = function (scale, cb) {
    var c = document.createElement('canvas');
    c.width = Math.round(this.w * scale); c.height = Math.round(this.h * scale);
    var saveCv = this.cv, saveCtx = this.ctx, saveDpr = this.dpr;
    this.cv = c; this.ctx = c.getContext('2d', { alpha: false }); this.dpr = scale;
    this.render();
    this.cv = saveCv; this.ctx = saveCtx; this.dpr = saveDpr;
    c.toBlob(cb, 'image/png');
  };

  /* ---------- geste : le doigt est le peigne ---------- */

  var COMBS = {
    fin:   { lambda: 9,  offsets: [0], reach: 46 },
    large: { lambda: 6,  offsets: [-52, -26, 0, 26, 52], reach: 74 }
  };

  function Comb(marbler, el, opts) {
    opts = opts || {};
    this.m = marbler;
    this.el = el;
    this.kind = 'fin';
    this.onTap = opts.onTap || null;
    this.onStroke = opts.onStroke || null;
    this.onLong = opts.onLong || null;
    this.onBegin = opts.onBegin || null;   // un trait commence (pas un tapotement)
    this.quant = opts.quant || null;       // arrondi des points, pour un geste rejouable
    this.scale = 1;
    this.active = null;
    var self = this;
    el.addEventListener('pointerdown', function (e) { self._down(e); });
    el.addEventListener('pointermove', function (e) { self._move(e); });
    el.addEventListener('pointerup', function (e) { self._up(e); });
    el.addEventListener('pointercancel', function (e) { self._up(e, true); });
    el.addEventListener('lostpointercapture', function (e) { self._up(e, true); });
  }

  Comb.prototype._pos = function (e) {
    var r = this.el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  Comb.prototype._down = function (e) {
    // un seul doigt peigne ; un geste resté ouvert (pointerup perdu) est remplacé
    if (this.active && this.active.id !== e.pointerId && e.pointerType === 'touch') return;
    if (e.button !== undefined && e.button > 0) return;
    try { this.el.setPointerCapture(e.pointerId); } catch (_) {}
    var p = this._pos(e);
    if (this.quant) p = this.quant(p[0], p[1]);
    var a = this.active = { id: e.pointerId, x: p[0], y: p[1], sx: p[0], sy: p[1], t: e.timeStamp, moved: 0 };
    // appui long : le doigt reste posé sans bouger
    var self = this;
    clearTimeout(this._lt);
    if (this.onLong) this._lt = setTimeout(function () {
      if (self.active !== a || a.moved >= 5) return;
      self.active = null;
      try { self.el.releasePointerCapture(a.id); } catch (_) {}
      self.onLong(a.sx, a.sy);
    }, 480);
  };

  Comb.prototype._move = function (e) {
    var a = this.active;
    if (!a || a.id !== e.pointerId) return;
    var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (!evs || !evs.length) evs = [e];
    for (var i = 0; i < evs.length; i++) {
      var p = this._pos(evs[i]);
      this._segment(a, p[0], p[1]);
    }
  };

  /* Un trait de peigne de (x0, y0) à (x1, y1). k : échelle des dents (1 = écran).
     Partagé par le geste en direct et par le rejeu d'un papier partagé. */
  function combSegment(m, kind, x0, y0, x1, y1, k) {
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy);
    if (L < 0.5) return;
    var c = COMBS[kind], s = k || 1, offs = c.offsets;
    if (s !== 1) offs = offs.map(function (o) { return o * s; });
    // sous-pas : un long saut du doigt devient plusieurs petits traits
    var steps = Math.max(1, Math.ceil(L / (7 * s)));
    var mx = dx / L, my = dy / L, z = L / steps;
    for (var i = 1; i <= steps; i++) {
      m.tine(x0 + dx * (i - 0.5) / steps, y0 + dy * (i - 0.5) / steps, mx, my, z, c.lambda * s, offs, c.reach * s);
    }
  }

  Comb.prototype._segment = function (a, x, y) {
    var dx = x - a.x, dy = y - a.y, L = Math.sqrt(dx * dx + dy * dy);
    if (L < 0.5) return;
    if (this.quant) {
      // geste enregistré : points arrondis, au moins 6 px d'écart
      var q = this.quant(x, y);
      x = q[0]; y = q[1];
      if (Math.hypot(x - a.x, y - a.y) < 6) return; // trop près : on attend (un tapotement reste un tapotement)
      if (a.moved < 6) { a.moved = 6; if (this.onBegin) this.onBegin(a); }
      combSegment(this.m, this.kind, a.x, a.y, x, y, this.scale);
      a.x = x; a.y = y;
      if (this.onStroke) this.onStroke(a);
      return;
    }
    a.moved += L;
    if (a.moved < 5 && Math.hypot(x - a.sx, y - a.sy) < 5) return; // encore un tapotement
    combSegment(this.m, this.kind, a.x, a.y, x, y, this.scale);
    a.x = x; a.y = y;
    if (this.onStroke) this.onStroke(a);
  };

  Comb.prototype._up = function (e, cancel) {
    var a = this.active;
    if (!a || a.id !== e.pointerId) return;
    this.active = null;
    clearTimeout(this._lt);
    if (!cancel && a.moved < 5 && e.timeStamp - a.t < 600 && this.onTap) this.onTap(a.sx, a.sy, e);
  };

  global.Ebru = { Marbler: Marbler, Comb: Comb, COMBS: COMBS, combSegment: combSegment };
})(window);
