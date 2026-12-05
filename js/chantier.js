/* Le Chantier : le site du visiteur se construit en direct dans un téléphone.
   La grille apparaît, chaque bloc tombe comme une goutte et s'étale, le nom
   s'écrit lettre par lettre, et une note explique chaque choix. */
(function (global) {
  'use strict';
  var E = global.Ebru;

  // Numéro WhatsApp de Karim, format international sans « + » ni espaces (ex. 33612345678).
  var WHATSAPP = '';

  function lum(hex) {
    var n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* L'encre d'accent la plus lisible sur le fond (boutons) et la couleur du texte dessus. */
  function accent(met) {
    var best = met.encres[0][1], bc = 0;
    met.encres.forEach(function (e) { var c = contraste(e[1], met.eau); if (c > bc) { bc = c; best = e[1]; } });
    var on = contraste(best, met.eau) >= contraste(best, met.texte) ? met.eau : met.texte;
    if (contraste(best, on) < 4.5) on = lum(best) > 0.4 ? '#1E1B18' : '#FFFFFF';
    return [best, on];
  }

  function Chantier(opts) {
    var self = this;
    this.opts = opts;
    this.calm = opts.calm;
    this.root = document.getElementById('chantier');
    this.ecran = this.root.querySelector('.ecran');
    this.site = this.root.querySelector('.site');
    this.notes = document.getElementById('notes');
    this.vrai = document.getElementById('pour-de-vrai');
    this.lien = document.getElementById('copier-lien');
    this.lien.addEventListener('click', function () { self.copier(); });
    this.timers = [];
  }

  Chantier.prototype._plus = function (ms, f) { this.timers.push(setTimeout(f, ms)); };

  Chantier.prototype.construire = function (st) {
    var self = this, met = E.metier(st.b), mod = E.MODELES[met.id];
    this.timers.forEach(clearTimeout); this.timers = [];
    this.st = st;
    var nom = (st.n || '').trim() || mod.defaut;

    // identité : le papier du visiteur et les encres de son métier
    var pap = E.papierDepuis(st, 760).toDataURL('image/jpeg', 0.86);
    var ac = accent(met), s = this.site.style;
    s.setProperty('--fond', met.eau);
    s.setProperty('--txt', met.texte);
    s.setProperty('--acc', ac[0]);
    s.setProperty('--sur-acc', ac[1]);
    met.encres.forEach(function (e, i) { s.setProperty('--e' + i, e[1]); });
    s.setProperty('--papier', 'url(' + pap + ')');
    this.site.className = 'site m-' + met.id;
    this.site.innerHTML = mod.blocs.map(function (b, i) {
      return '<section class="bloc ' + b.cls + '" data-i="' + i + '">' + b.html + '</section>';
    }).join('');
    this.site.querySelectorAll('.btn').forEach(function (a) { a.setAttribute('role', 'presentation'); });
    this.notes.innerHTML = '';
    this.ecran.scrollTop = 0;
    this.root.querySelector('.metier-nom').textContent = met.nom.toLowerCase();

    var blocs = this.site.querySelectorAll('.bloc'), tapes = this.site.querySelectorAll('[data-nom]');
    this._actions(nom, met);

    if (this.calm || !this.site.animate) {
      this.root.classList.add('grille-vue');
      tapes.forEach(function (t) { t.textContent = nom; });
      mod.blocs.forEach(function (b) { self._note(b.note); });
      blocs.forEach(function (b) { b.classList.add('pose'); });
      return;
    }

    // la grille d'abord, comme un tracé au cordeau
    this.root.classList.remove('grille-vue');
    void this.root.offsetWidth;
    this.root.classList.add('grille-vue');
    blocs.forEach(function (b) { b.classList.remove('pose'); });

    var t = 620;
    blocs.forEach(function (b, i) {
      self._plus(t, function () { self._poser(b, i, mod.blocs[i].note, nom); });
      t += i === 0 ? 900 + nom.length * 45 : 760;
    });
  };

  /* Un bloc tombe : il s'étale depuis un point, comme une goutte sur l'eau. */
  Chantier.prototype._poser = function (b, i, note, nom) {
    var ecr = this.ecran, self = this;
    // on suit le chantier dans l'écran du téléphone
    var top = b.offsetTop - 24;
    if (top > ecr.scrollTop + ecr.clientHeight * 0.45 || top < ecr.scrollTop) ecr.scrollTo({ top: Math.max(0, top - ecr.clientHeight * 0.18), behavior: 'smooth' });
    var x = 18 + ((i * 37) % 64), y = 20 + ((i * 53) % 50);
    b.classList.add('pose');
    b.animate([
      { clipPath: 'circle(0% at ' + x + '% ' + y + '%)' },
      { clipPath: 'circle(150% at ' + x + '% ' + y + '%)' }
    ], { duration: 680, easing: 'cubic-bezier(.2,.75,.3,1)' });
    if (this.opts.son) this.opts.son('goutte');
    this._note(note);
    // le nom, lettre par lettre
    b.querySelectorAll('[data-nom]').forEach(function (t) {
      t.textContent = '';
      t.classList.add('ecrit');
      for (var k = 1; k <= nom.length; k++) (function (k) {
        self._plus(160 + k * 45, function () {
          t.textContent = nom.slice(0, k);
          if (k === nom.length) t.classList.remove('ecrit');
        });
      })(k);
    });
  };

  Chantier.prototype._note = function (txt) {
    var li = document.createElement('li');
    li.textContent = txt;
    this.notes.appendChild(li);
  };

  Chantier.prototype._lienPartage = function () {
    return location.origin + location.pathname + E.Marbre.hash(this.st);
  };

  Chantier.prototype._actions = function (nom, met) {
    var lien = this._lienPartage();
    var msg = 'Bonjour Karim, je veux ce site pour de vrai : ' + nom + ' (' + met.nom.toLowerCase() + '). Mon modèle : ' + lien;
    this.vrai.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);
  };

  Chantier.prototype.copier = function () {
    var lien = this._lienPartage(), b = this.lien, old = 'Copier le lien';
    var ok = function () { b.textContent = 'Lien copié'; setTimeout(function () { b.textContent = old; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lien).then(ok, function () { prompt('Le lien de ton site :', lien); });
    else prompt('Le lien de ton site :', lien);
  };

  E.Chantier = Chantier;
})(window);
