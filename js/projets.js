/* Les projets : une palette de gouttes. Une goutte tombe dans le bassin ;
   un appui long pose une feuille qui soulève le motif et devient la fiche. */
(function (global) {
  'use strict';

  var C = {
    lapis: '#23408E', garance: '#A8322D', ocre: '#C9962B',
    galle: '#1E1B18', malachite: '#2F7D62', eau: '#D6DFDC'
  };

  // taille : diamètre de la goutte de palette sur téléphone (px), jamais deux pareilles
  var PROJETS = [
    { id: 'garage', nom: "Garage de l'Yser", c: [C.garance, C.galle], taille: 50, k: .52, o: '46% 53%',
      phrase: "Un vrai garage, un vrai client. Son site est sur l'établi.",
      lien: null, capture: null, alt: '' },
    { id: 'vague', nom: 'Vague', c: [C.lapis, C.eau], taille: 44, k: .41, o: '53% 47%',
      phrase: "Les cinq prières font le tour de la Terre, en direct, sur un globe qu'on tourne du doigt.",
      lien: 'https://picascience.github.io/apps/vague-priere/', capture: 'captures/vague.jpg',
      alt: "Un globe de nuit traversé par cinq arcs de lumière, un par prière." },
    { id: 'racines', nom: 'Racines', c: [C.ocre, C.lapis], taille: 54, k: .47, o: '49% 55%',
      phrase: "Un ciel de 89 racines du Coran. Chaque verset y trace sa constellation.",
      lien: 'https://picascience.github.io/apps/racines/', capture: 'captures/racines.jpg',
      alt: "Des racines arabes posées comme des étoiles, reliées par des fils fins." },
    { id: 'cad', nom: 'CAD 3D', c: [C.galle, C.eau], taille: 38, k: .36, o: '55% 51%',
      phrase: "Des planches techniques en 3D : on ouvre la machine, les pièces bougent.",
      lien: 'https://picascience.github.io/apps/cao-3d/', capture: 'captures/cad.jpg',
      alt: "Huit planches au trait : friteuse à air, climatiseur, carte graphique, fusée." },
    { id: 'neuro', nom: 'Neuro-Éco', c: [C.malachite, C.ocre], taille: 47, k: .44, o: '47% 46%',
      phrase: "Une économie de petits cerveaux qui commercent, lancent des rumeurs et s'espionnent.",
      lien: 'https://picascience.github.io/apps/neuro-economie/', capture: 'captures/neuro.jpg',
      alt: "Un nuage de points verts, chacun un agent, et le tableau de bord du marché." },
    { id: 'bonplan', nom: 'Bon Plan PC', c: [C.eau, C.garance], taille: 41, k: .55, o: '51% 52%',
      phrase: "On colle une annonce de PC d'occasion : la cote de chaque pièce, un verdict, une offre de négo.",
      lien: 'https://picascience.github.io/apps/bon-plan-pc/', capture: 'captures/bonplan.jpg',
      alt: "Le verdict « bonne affaire » d'une annonce, avec le prix juste et l'offre conseillée." }
  ];

  function Projets(m, opts) {
    this.m = m;
    this.opts = opts;
    this.calm = !!opts.calm;
    this.list = PROJETS;
    this.byId = {};
    for (var i = 0; i < PROJETS.length; i++) this.byId[PROJETS[i].id] = PROJETS[i];
    this._palette();
    this._feuille();
  }

  /* ---------- la palette ---------- */

  Projets.prototype._palette = function () {
    var self = this, ul = document.getElementById('palette');
    this.legende = document.getElementById('legende');
    this.list.forEach(function (p) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'encre';
      b.style.setProperty('--d', p.taille + 'px');
      b.style.setProperty('--c0', p.c[0]);
      b.style.setProperty('--c1', p.c[1]);
      b.style.setProperty('--k', Math.round(p.k * 100) + '%');
      b.style.setProperty('--o', p.o);
      b.innerHTML = '<span class="pastille" aria-hidden="true"></span><span class="nom">' + p.nom + '</span>';
      p.btn = b;
      self._label(p);
      // un appui long sur la goutte de palette ouvre la fiche directement
      var lt = 0, longDone = false;
      b.addEventListener('pointerdown', function () {
        longDone = false;
        clearTimeout(lt);
        lt = setTimeout(function () { longDone = true; self.ouvrir(p); }, 480);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
        b.addEventListener(t, function () { clearTimeout(lt); });
      });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () {
        if (longDone) { longDone = false; return; }
        if (self.opts.avantGeste) self.opts.avantGeste();
        if (self.dansLeau(p)) self.ouvrir(p); else self.tomber(p);
      });
      b.addEventListener('focus', function () { self._dire(p); });
      b.addEventListener('mouseenter', function () { self._dire(p); });
      li.appendChild(b);
      ul.appendChild(li);
    });
  };

  Projets.prototype._label = function (p) {
    var dans = this.dansLeau(p);
    p.btn.classList.toggle('posee', dans);
    p.btn.setAttribute('aria-label', p.nom + (dans ? ' : ouvrir la fiche' : ' : faire tomber la goutte'));
  };

  Projets.prototype._dire = function (p) {
    if (!this.legende) return;
    var dans = this.dansLeau(p);
    this.legende.innerHTML = '<span><b>' + p.nom + '</b> ' +
      (dans ? (this.opts.tactile ? 'est dans l’eau. Appui long dessus : la fiche.'
                                 : 'est dans l’eau. Appui long dessus, ou cliquez sa goutte ici : la fiche.')
            : (this.opts.tactile ? ': touchez sa goutte, elle tombe.' : ': cliquez sa goutte, elle tombe.')) + '</span>';
  };

  Projets.prototype.dansLeau = function (p) {
    return !!p.drop && this.m.drops.indexOf(p.drop) >= 0;
  };

  /* Le bassin vient d'être vidé : toute l'encre revient dans la palette. */
  Projets.prototype.sync = function () {
    for (var i = 0; i < this.list.length; i++) this._label(this.list[i]);
  };

  /* Où tombe la goutte : la place la plus libre, loin des textes et des autres projets. */
  Projets.prototype._place = function (r) {
    var m = this.m, av = this.opts.zones(), best = -Infinity, bx = m.w / 2, by = m.h / 2;
    var autres = this.list.filter(function (q) { return q.drop && m.drops.indexOf(q.drop) >= 0; })
      .map(function (q) { return m.box(q.drop); });
    for (var gy = 0; gy < 11; gy++) {
      for (var gx = 0; gx < 11; gx++) {
        var x = m.w * (0.08 + 0.84 * (gx + ((gy * 7) % 5) * 0.09) / 10.4);
        var y = m.h * (0.1 + 0.8 * gy / 10);
        var room = Math.min(x, m.w - x, y, m.h - y) * 1.6;
        for (var q = 0; q < av.length; q++) {
          var z = av[q];
          var px = Math.max(z[0], Math.min(x, z[2])), py = Math.max(z[1], Math.min(y, z[3]));
          room = Math.min(room, Math.hypot(x - px, y - py));
        }
        for (var o = 0; o < autres.length; o++) {
          room = Math.min(room, Math.hypot(x - autres[o].cx, y - autres[o].cy) * 0.62);
        }
        if (room - r > best) { best = room - r; bx = x; by = y; }
      }
    }
    return [bx, by];
  };

  Projets.prototype.tomber = function (p, at) {
    var m = this.m, u = Math.min(m.w, m.h);
    var r = u * 0.088 * p.taille / 46;
    var xy = at || this._place(r), calm = this.calm;
    var meta = { projet: p.id };
    p.drop = m.addDrop(xy[0], xy[1], r, p.c[0], calm ? 0 : 880, meta);
    // le cœur tombe dans la goutte encore ouverte : la marque de chaque projet
    var core = function () { m.addDrop(xy[0], xy[1], r * p.k, p.c[1], calm ? 0 : 520, meta); };
    if (calm) core(); else setTimeout(core, 300);
    if (this.opts.son) this.opts.son('goutte');
    this._label(p);
    this._dire(p);
  };

  /* Appui long dans le bassin : la goutte de projet sous le doigt. */
  Projets.prototype.appuiLong = function (x, y) {
    var d = this.m.hit(x, y, function (d) { return d.meta && d.meta.projet; });
    if (d) { this.ouvrir(this.byId[d.meta.projet], [x, y]); return true; }
    return false;
  };

  /* ---------- la feuille ---------- */

  Projets.prototype._feuille = function () {
    var self = this;
    this.f = document.getElementById('feuille');
    this.papier = this.f.querySelector('.papier');
    this.emp = this.f.querySelector('.empreinte');
    this.f.addEventListener('click', function (e) { if (e.target === self.f) self.fermer(); });
    this.f.querySelector('.remettre').addEventListener('click', function () { self.fermer(); });
    this.f.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); self.fermer(); return; }
      if (e.key !== 'Tab') return;
      // le focus reste sur la feuille
      var it = Array.prototype.filter.call(self.f.querySelectorAll('a[href], button'), function (el) { return el.offsetParent; });
      if (!it.length) return;
      var first = it[0], last = it[it.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === self.titre)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    this.titre = this.f.querySelector('#fiche-nom');
  };

  Projets.prototype._remplir = function (p) {
    var f = this.f;
    this.titre.textContent = p.nom;
    f.querySelector('.fiche-phrase').textContent = p.phrase;
    var fig = f.querySelector('.fiche-capture'), img = fig.querySelector('img');
    if (p.capture) { fig.hidden = false; img.src = p.capture; img.alt = p.alt; }
    else { fig.hidden = true; img.removeAttribute('src'); img.alt = ''; }
    var a = f.querySelector('.ouvrir'), bientot = f.querySelector('.bientot');
    if (p.lien) { a.hidden = false; a.href = p.lien; bientot.hidden = true; }
    else { a.hidden = true; a.removeAttribute('href'); bientot.hidden = false; }
  };

  /* Ouvrir une fiche : la feuille descend, boit le motif, se relève. */
  Projets.prototype.ouvrir = function (p, at) {
    if (this.ouverte) return;
    var m = this.m, self = this;
    if (this.opts.avantGeste) this.opts.avantGeste();
    if (!this.dansLeau(p)) { var c = this.calm; this.calm = true; this.tomber(p); this.calm = c; }
    m.finishAnims();
    m._resample();
    this.ouverte = p;
    this.retour = document.activeElement;
    this._remplir(p);
    this.f.hidden = false;
    document.documentElement.classList.add('feuille-ouverte');

    // ce que la feuille va prendre : le bassin autour de la goutte du projet
    var b = m.box(p.drop), W = this.emp.clientWidth, H = this.emp.clientHeight;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var bw = Math.max(b.x1 - b.x0, (b.y1 - b.y0) * W / H) * 2.2;
    var sw = Math.min(m.w, Math.max(bw, m.w * 0.42)), sh = sw * H / W;
    if (sh > m.h) { sh = m.h; sw = sh * W / H; }
    var cx = at ? (at[0] + b.cx) / 2 : b.cx, cy = at ? (at[1] + b.cy) / 2 : b.cy;
    var sx = Math.max(0, Math.min(m.w - sw, cx - sw / 2)), sy = Math.max(0, Math.min(m.h - sh, cy - sh / 2));
    var k = W / sw;
    var src = document.createElement('canvas');
    src.width = Math.round(W * dpr); src.height = Math.round(H * dpr);
    m.paint(src.getContext('2d', { alpha: false }), k * dpr, sx, sy, sw, sh);
    var ctx = this.emp.getContext('2d');
    this.emp.width = src.width; this.emp.height = src.height;
    // point d'où l'encre monte dans le papier : la goutte, à l'échelle de la feuille
    var ox = (b.cx - sx) * k * dpr, oy = (b.cy - sy) * k * dpr;

    var vider = function () { m.clear(); self.sync(); if (self.opts.vide) self.opts.vide(); };

    if (this.calm || !this.papier.animate) {
      ctx.drawImage(src, 0, 0);
      vider();
      this.titre.focus();
      return;
    }
    ctx.fillStyle = C.eau; ctx.fillRect(0, 0, src.width, src.height);
    var ombre = 'rgba(30,27,24,.28)';
    var desc = this.papier.animate([
      { transform: 'translateY(-104%) rotate(-1.4deg)', boxShadow: '0 40px 60px -20px ' + ombre },
      { transform: 'translateY(0) rotate(0deg)', boxShadow: '0 1px 2px rgba(30,27,24,.2)' }
    ], { duration: 620, easing: 'cubic-bezier(.22,.68,.26,1)' });
    if (this.opts.son) setTimeout(function () { self.opts.son('papier'); }, 470);
    this.titre.focus({ preventScroll: true });
    desc.onfinish = function () {
      if (self.ouverte !== p) return;
      // l'encre monte dans le papier en tache irrégulière, depuis la goutte
      var Rmax = Math.hypot(Math.max(ox, src.width - ox), Math.max(oy, src.height - oy)) * 1.15;
      var t0 = performance.now(), ph = (b.cx * 7 + b.cy * 3) % 6.28;
      vider();
      (function boire(now) {
        if (self.ouverte !== p) return;
        var t = Math.max(0, Math.min(1, (now - t0) / 700)), e = 1 - Math.pow(1 - t, 2.2), R = Rmax * e;
        ctx.save();
        ctx.beginPath();
        for (var i = 0; i <= 90; i++) {
          var a = i / 90 * Math.PI * 2;
          var rr = R * (1 + 0.07 * Math.sin(3 * a + ph) + 0.045 * Math.sin(7 * a - ph * 2) + 0.025 * Math.sin(13 * a));
          if (i) ctx.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr); else ctx.moveTo(ox + rr, oy);
        }
        ctx.clip();
        ctx.drawImage(src, 0, 0);
        ctx.restore();
        if (t < 1) requestAnimationFrame(boire);
        else self.papier.animate([
          { transform: 'translateY(0)', boxShadow: '0 1px 2px rgba(30,27,24,.2)' },
          { transform: 'translateY(-5px)', boxShadow: '0 18px 40px -18px ' + ombre }
        ], { duration: 380, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' });
      })(t0);
    };
  };

  Projets.prototype.fermer = function () {
    var p = this.ouverte, self = this;
    if (!p) return;
    this.ouverte = null;
    var fin = function () {
      self.f.hidden = true;
      self.papier.getAnimations && self.papier.getAnimations().forEach(function (a) { a.cancel(); });
      document.documentElement.classList.remove('feuille-ouverte');
      if (self.legende) self.legende.innerHTML = '<span>Le motif est parti avec la feuille. L’eau est neuve.</span>';
      var r = self.retour;
      if (r && r.focus && document.contains(r) && r !== document.body) r.focus(); else p.btn.focus();
    };
    if (this.calm || !this.papier.animate) { fin(); return; }
    // la feuille repart avec son motif ; le bassin reste à l'eau neuve
    this.papier.animate([
      { transform: 'translateY(-5px)' },
      { transform: 'translateY(-106%) rotate(1.2deg)' }
    ], { duration: 480, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }).onfinish = fin;
  };

  global.Ebru.Projets = Projets;
})(window);
