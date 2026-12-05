/* « Marbre ta marque » : le visiteur tape son nom, choisit son métier, peigne,
   pose la feuille et emporte son papier. Tout le geste est enregistré en points
   arrondis : le lien partagé rejoue exactement le même papier. */
(function (global) {
  'use strict';
  var E = global.Ebru;
  var B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  function enc(v) { v = Math.max(0, Math.min(1295, Math.round(v))); return B36[(v / 36) | 0] + B36[v % 36]; }
  function dec(s, i) { return B36.indexOf(s[i]) * 36 + B36.indexOf(s[i + 1]); }

  /* Rayon d'une goutte posée au doigt : inégal, jamais rond, tiré de sa place. */
  function rayon(qx, qy, W) { return W * (0.045 + ((qx * 7 + qy * 13) % 37) / 37 * 0.06); }

  /* Rejoue un geste enregistré dans un bassin m de côté W (unités logiques). */
  function rejouer(m, met, W, g) {
    var u = W / 1000, kind = 'fin', i = 0, ink = met.encres;
    m.drops.length = 0; m.anims.length = 0;
    E.composer(m, met, W, W);
    m._resample(); // comme le bassin vivant, qui ré-échantillonne à chaque image
    var nSeg = 0;
    while (i < g.length) {
      var t = g[i];
      if (t === '~') { kind = kind === 'fin' ? 'large' : 'fin'; i++; }
      else if (t === '_') {
        var qx = dec(g, i + 1), qy = dec(g, i + 3), ci = B36.indexOf(g[i + 5]);
        m.addDrop(qx * u, qy * u, rayon(qx, qy, W), ink[ci % ink.length][1], 0);
        m._resample();
        i += 6;
      } else if (t === '-') {
        var x = dec(g, i + 1) * u, y = dec(g, i + 3) * u;
        i += 5;
        while (i + 3 < g.length && B36.indexOf(g[i]) >= 0) {
          var nx = dec(g, i) * u, ny = dec(g, i + 2) * u;
          E.combSegment(m, kind, x, y, nx, ny, 1);
          x = nx; y = ny; i += 4;
          if (++nSeg % 2 === 0) m._resample();
        }
        m._resample();
      } else i++;
    }
    m.dirty = true;
  }

  /* Un bassin hors écran, de côté W, pour peindre le papier à toute taille. */
  function bassinFantome(met, W, g) {
    var m = new E.Marbler(document.createElement('canvas'), { water: met.eau, budget: 90000 });
    m.w = m.h = W;
    rejouer(m, met, W, g);
    m._resample();
    return m;
  }

  /* Le papier en image : carré de côté px, avec le nom en cartouche si demandé. */
  function papier(m, met, px, nom, cartouche) {
    var c = document.createElement('canvas');
    c.width = c.height = px;
    var x = c.getContext('2d', { alpha: false });
    m.paint(x, px / m.w, 0, 0, m.w, m.h);
    if (cartouche && nom) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      var f = Math.round(px * 0.05);
      x.font = '600 ' + f + 'px Gambetta, Georgia, serif';
      var tw = x.measureText(nom).width, pad = f * 0.55;
      x.fillStyle = met.eau;
      x.fillRect(px * 0.05, px - px * 0.05 - f - pad * 2, tw + pad * 2, f + pad * 2);
      x.fillStyle = met.texte;
      x.textBaseline = 'alphabetic';
      x.fillText(nom, px * 0.05 + pad, px - px * 0.05 - pad - f * 0.2);
    }
    return c;
  }

  function Marbre(opts) {
    var self = this;
    this.opts = opts;
    this.calm = opts.calm;
    this.root = document.getElementById('marbre');
    this.cv = document.getElementById('marbre-eau');
    this.champNom = document.getElementById('nom-commerce');
    this.tirage = document.getElementById('tirage');
    this.st = { b: 'boulangerie', n: '', w: 0, g: '' };
    this.ci = 0;

    var h = Marbre.lireHash();
    if (h) { this.st = h; this.depuisLien = true; }
    this.met = E.metier(this.st.b);

    this.m = new E.Marbler(this.cv, { water: this.met.eau, budget: opts.tactile ? 42000 : 70000 });
    this._ajuster(true);
    var m = this.m;

    // le peigne écrit chaque point, arrondi au millième du bassin
    this.comb = new E.Comb(m, this.cv, {
      quant: function (x, y) {
        var u = self.st.w / 1000, s = self.st.w / self.cw;
        return [Math.round(x * s / u) * u, Math.round(y * s / u) * u];
      },
      onBegin: function (a) {
        m.finishAnims(); m._resample();
        self.nSeg = 0;
        self.st.g += '-' + enc(a.sx / (self.st.w / 1000)) + enc(a.sy / (self.st.w / 1000));
      },
      onStroke: function (a) {
        var u = self.st.w / 1000;
        self.st.g += enc(a.x / u) + enc(a.y / u);
        if (++self.nSeg % 2 === 0) m._resample(); // même rythme que le rejeu
        self._plusTard();
      },
      onTap: function (x, y) {
        var u = self.st.w / 1000, qx = Math.round(x / u), qy = Math.round(y / u);
        var ci = self.ci++ % self.met.encres.length;
        m.finishAnims(); // une goutte à la fois : le rejeu tombe juste
        m.addDrop(qx * u, qy * u, rayon(qx, qy, self.st.w), self.met.encres[ci][1], self.calm ? 0 : 700);
        self.st.g += '_' + enc(qx) + enc(qy) + B36[ci];
        if (opts.son) opts.son('goutte');
        self._plusTard();
      }
    });

    // nom
    this.champNom.value = this.st.n;
    this.champNom.addEventListener('input', function () {
      self.st.n = self.champNom.value.replace(/\s+/g, ' ').slice(0, 32);
      self._plusTard();
    });

    // métier
    var radios = this.root.querySelectorAll('input[name="metier"]');
    radios.forEach(function (r) {
      r.checked = r.value === self.st.b;
      r.addEventListener('change', function () {
        if (!r.checked) return;
        self.st.b = r.value;
        self.met = E.metier(r.value);
        self.eauNeuve();
      });
    });

    // outils
    var bp = document.getElementById('marbre-peigne');
    bp.addEventListener('click', function () {
      self.comb.kind = self.comb.kind === 'fin' ? 'large' : 'fin';
      self.st.g += '~';
      bp.textContent = self.comb.kind === 'fin' ? 'Peigne fin' : 'Peigne large';
      bp.setAttribute('aria-pressed', self.comb.kind === 'large' ? 'true' : 'false');
    });
    document.getElementById('marbre-neuve').addEventListener('click', function () { self.eauNeuve(); });
    document.getElementById('poser').addEventListener('click', function () { self.poser(); });
    document.getElementById('repeigner').addEventListener('click', function () { self.repeigner(); });
    document.getElementById('telecharger').addEventListener('click', function () { self.telecharger(); });
    document.getElementById('construire').addEventListener('click', function () {
      self._ecrireHash();
      if (opts.construire) opts.construire(self.etat(), true);
    });

    this._encres();
    rejouer(m, this.met, this.st.w, this.st.g);
    this._kindDepuisGeste();
    m.start();
    var rt;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { self._ajuster(false); }, 120); });
  }

  /* Le bassin garde son côté logique W ; seul l'affichage change d'échelle. */
  Marbre.prototype._ajuster = function (init) {
    var r = this.cv.getBoundingClientRect(), m = this.m;
    this.cw = Math.max(1, r.width);
    if (init && !this.st.w) this.st.w = Math.round(this.cw);
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    m.w = m.h = this.st.w;
    m.dpr = dpr * this.cw / this.st.w;
    this.cv.width = Math.round(this.cw * dpr);
    this.cv.height = Math.round(this.cw * dpr);
    m.dirty = true;
  };

  Marbre.prototype._kindDepuisGeste = function () {
    var n = (this.st.g.match(/~/g) || []).length, k = n % 2 ? 'large' : 'fin';
    this.comb.kind = k;
    var bp = document.getElementById('marbre-peigne');
    bp.textContent = k === 'fin' ? 'Peigne fin' : 'Peigne large';
    bp.setAttribute('aria-pressed', k === 'large' ? 'true' : 'false');
    this.ci = (this.st.g.match(/_/g) || []).length;
  };

  /* Les encres du métier, nommées sous le bassin. */
  Marbre.prototype._encres = function () {
    var ul = document.getElementById('encres-metier');
    ul.innerHTML = '';
    this.met.encres.forEach(function (e) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="tache" style="--c:' + e[1] + '"></span>' + e[0];
      ul.appendChild(li);
    });
    this.root.style.setProperty('--eau-metier', this.met.eau);
  };

  Marbre.prototype.eauNeuve = function () {
    var r = this.cv.getBoundingClientRect();
    this.st.g = '';
    this.st.w = Math.round(r.width) || this.st.w;
    this.m.water = this.met.eau;
    this._ajuster(false);
    this._encres();
    rejouer(this.m, this.met, this.st.w, '');
    this._kindDepuisGeste();
    this.repeigner();
    this._plusTard();
  };

  /* Rejoue le geste courant avec les encres du métier courant. */
  Marbre.prototype.rejouer = function () {
    this.m.water = this.met.eau;
    this._ajuster(false);
    rejouer(this.m, this.met, this.st.w, this.st.g);
    this._kindDepuisGeste();
    this._plusTard();
  };

  Marbre.prototype.etat = function () {
    return { b: this.st.b, n: this.st.n, w: this.st.w, g: this.st.g };
  };

  Marbre.prototype._plusTard = function () {
    var self = this;
    clearTimeout(this._ht);
    this._ht = setTimeout(function () { self._ecrireHash(); }, 400);
  };

  Marbre.prototype._ecrireHash = function () {
    var h = Marbre.hash(this.st);
    if (location.hash !== h) history.replaceState(null, '', h);
  };

  Marbre.hash = function (st) {
    return '#b=' + st.b + '&n=' + encodeURIComponent(st.n || '') + '&w=' + st.w + '&g=' + st.g;
  };

  Marbre.lireHash = function () {
    var h = location.hash.slice(1);
    if (!/(^|&)b=/.test(h)) return null;
    var o = {};
    h.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) { try { o[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (_) {} }
    });
    var w = parseInt(o.w, 10);
    if (!E.metier(o.b) || E.metier(o.b).id !== o.b) return null;
    return { b: o.b, n: (o.n || '').slice(0, 32), w: w > 80 && w < 3000 ? w : 0, g: (o.g || '').replace(/[^0-9a-z_~-]/g, '').slice(0, 24000) };
  };

  /* Poser la feuille : elle descend sur le bassin, boit le motif, se relève. */
  Marbre.prototype.poser = function () {
    var self = this, m = this.m, t = this.tirage;
    m.finishAnims(); m._resample();
    var c = t.querySelector('canvas');
    var px = Math.round(this.cw * Math.min(2, global.devicePixelRatio || 1));
    var src = papier(m, this.met, px, '', false);
    c.width = c.height = px;
    var x = c.getContext('2d');
    t.hidden = false;
    this.root.classList.add('tire');
    if (this.opts.son) setTimeout(function () { self.opts.son('papier'); }, this.calm ? 0 : 420);
    if (this.calm || !t.animate) { x.drawImage(src, 0, 0); this._apres(); return; }
    x.fillStyle = this.met.eau; x.fillRect(0, 0, px, px);
    t.animate([
      { transform: 'translateY(-108%) rotate(-1.2deg)', boxShadow: '0 40px 50px -24px rgba(30,27,24,.32)' },
      { transform: 'translateY(0) rotate(0)', boxShadow: '0 1px 2px rgba(30,27,24,.2)' }
    ], { duration: 560, easing: 'cubic-bezier(.22,.68,.26,1)' }).onfinish = function () {
      var t0 = performance.now(), R = px * 0.78, ph = self.st.g.length % 6;
      (function boire(now) {
        var k = Math.max(0, Math.min(1, (now - t0) / 640)), e = 1 - Math.pow(1 - k, 2.2), rr0 = R * e;
        x.save(); x.beginPath();
        for (var i = 0; i <= 80; i++) {
          var a = i / 80 * Math.PI * 2, rr = rr0 * (1 + 0.08 * Math.sin(3 * a + ph) + 0.04 * Math.sin(8 * a - ph));
          if (i) x.lineTo(px / 2 + Math.cos(a) * rr, px / 2 + Math.sin(a) * rr); else x.moveTo(px / 2 + rr, px / 2);
        }
        x.clip(); x.drawImage(src, 0, 0); x.restore();
        if (k < 1) requestAnimationFrame(boire); else self._apres();
      })(t0);
    };
  };

  Marbre.prototype._apres = function () {
    this._ecrireHash();
    var a = document.getElementById('apres');
    a.hidden = false;
    document.getElementById('avant').hidden = true;
    document.getElementById('telecharger').focus({ preventScroll: true });
  };

  Marbre.prototype.repeigner = function () {
    this.tirage.hidden = true;
    this.root.classList.remove('tire');
    document.getElementById('apres').hidden = true;
    document.getElementById('avant').hidden = false;
  };

  Marbre.prototype.telecharger = function () {
    var st = this.st, met = this.met;
    var m = bassinFantome(met, st.w, st.g);
    var c = papier(m, met, 1800, st.n, true);
    var nom = (st.n || met.nom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'papier';
    c.toBlob(function (b) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'papier-marbre-' + nom + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/png');
  };

  E.Marbre = Marbre;
  E.papierDepuis = function (st, px) {
    var met = E.metier(st.b);
    return papier(bassinFantome(met, st.w || 360, st.g || ''), met, px, '', false);
  };
})(window);
