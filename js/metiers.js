/* Les huit métiers : pigments du bassin, composition de départ, mots du modèle.
   Les pigments d'un métier ne servent qu'au papier du visiteur et à son site ;
   le portfolio lui-même reste dans ses six couleurs d'ebru. */
(function (global) {
  'use strict';
  var M = [
    { id: 'boulangerie', nom: 'Boulangerie', eau: '#EDE4D3',
      encres: [['croûte', '#9C5A25'], ['blé', '#D6AA4F'], ['farine', '#F7F2E8'], ['seigle', '#4E3220']],
      texte: '#3A2716', compo: 'pierres' },
    { id: 'garage', nom: 'Garage', eau: '#D3D8DA',
      encres: [['huile', '#1D1C1A'], ['acier', '#7B8992'], ['rouge frein', '#B0261F'], ['jaune atelier', '#E0AE2C']],
      texte: '#1D1C1A', compo: 'traits' },
    { id: 'restaurant', nom: 'Restaurant', eau: '#EFE5D3',
      encres: [['tomate', '#B3362A'], ['basilic', '#3D6A3A'], ['huile d’olive', '#B4983A'], ['crème', '#F6EEDD']],
      texte: '#2E2419', compo: 'cible' },
    { id: 'coiffeur', nom: 'Coiffeur', eau: '#F1EAE4',
      encres: [['encre', '#1C1B22'], ['cuivre', '#B0653D'], ['poudre', '#D7A79E'], ['platine', '#E9E3D9']],
      texte: '#1C1B22', compo: 'cible' },
    { id: 'btp', nom: 'BTP', eau: '#D9D5CC',
      encres: [['béton', '#8C8A83'], ['orange chantier', '#DD6E1D'], ['acier', '#36414B'], ['sable', '#CDB792']],
      texte: '#22292F', compo: 'traits' },
    { id: 'boutique', nom: 'Boutique', eau: '#EEE7DB',
      encres: [['indigo', '#2A3966'], ['terre cuite', '#B25C3A'], ['olive', '#6B6D42'], ['lin', '#E4D8C4']],
      texte: '#22283D', compo: 'pierres' },
    { id: 'snack', nom: 'Snack', eau: '#F4EBD9',
      encres: [['ketchup', '#C42F28'], ['moutarde', '#E0A41E'], ['frite', '#F0CE69'], ['cornichon', '#5B772D']],
      texte: '#2B1E14', compo: 'semis' },
    { id: 'cabinet', nom: 'Cabinet', eau: '#E8E5DE',
      encres: [['marine', '#1E2C49'], ['sauge', '#87A08D'], ['laiton', '#A4874B'], ['papier', '#F1EEE7']],
      texte: '#1E2C49', compo: 'pierres' }
  ];
  var by = {};
  M.forEach(function (m) { by[m.id] = m; });

  /* Hasard reproductible : même métier, même départ. */
  function rng(seed) {
    var s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function seedOf(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 2147483646 + 1; }

  /* Pose la composition de départ du métier dans un bassin de W × H. */
  function composer(m, met, W, H) {
    var r = rng(seedOf(met.id)), u = Math.min(W, H), ink = met.encres, i, k;
    function c(j) { return ink[j % ink.length][1]; }
    if (met.compo === 'cible') {
      // anneaux au même centre, un peu décalé, puis quelques gouttes autour
      var cx = W * (0.44 + r() * 0.12), cy = H * (0.42 + r() * 0.14);
      var rr = [0.43, 0.36, 0.3, 0.22, 0.17, 0.11, 0.06];
      for (i = 0; i < rr.length; i++) m.addDrop(cx, cy, u * rr[i] * 0.72, c(i), 0);
      for (k = 0; k < 9; k++) m.addDrop(W * r(), H * r(), u * (0.03 + r() * 0.05), c(k + 1), 0);
    } else if (met.compo === 'traits') {
      // lignes de gouttes, comme un rail d'atelier
      for (k = 0; k < 4; k++) {
        var y = H * (0.16 + k * 0.22 + r() * 0.04);
        for (i = 0; i < 6; i++) m.addDrop(W * (0.08 + i * 0.17 + r() * 0.03), y, u * (0.05 + r() * 0.035), c(k + i), 0);
      }
    } else if (met.compo === 'semis') {
      for (k = 0; k < 46; k++) m.addDrop(W * r(), H * r(), u * (0.025 + r() * r() * 0.09), c(k), 0);
    } else {
      // pierres : de grosses gouttes qui se poussent l'une l'autre
      for (k = 0; k < 17; k++) m.addDrop(W * (0.05 + r() * 0.9), H * (0.05 + r() * 0.9), u * (0.06 + r() * 0.12), c(k), 0);
    }
  }

  global.Ebru.METIERS = M;
  global.Ebru.metier = function (id) { return by[id] || M[0]; };
  global.Ebru.composer = composer;
})(window);
