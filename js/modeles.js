/* Huit modèles faits à la main. Chacun rend une liste de blocs ; chaque bloc
   porte une note en français simple qui explique le choix.
   « {NOM} » est remplacé par le nom tapé, écrit lettre par lettre. */
(function (global) {
  'use strict';
  var N = '<span class="tape" data-nom></span>';
  function prix(lignes, cls) {
    return '<ul class="prix ' + (cls || '') + '">' + lignes.map(function (l) {
      return '<li><span>' + l[0] + '</span><i></i><b>' + l[1] + '</b></li>';
    }).join('') + '</ul>';
  }
  function boutons(a, b) {
    return '<p class="btns"><a class="btn">' + a + '</a>' + (b ? '<a class="btn creux">' + b + '</a>' : '') + '</p>';
  }
  function horaires(lignes) {
    return '<dl class="horaires">' + lignes.map(function (l) { return '<dt>' + l[0] + '</dt><dd>' + l[1] + '</dd>'; }).join('') + '</dl>';
  }

  var MODELES = {
    boulangerie: { defaut: 'Ta boulangerie', blocs: [
      { cls: 'b-tete', html: '<h1>' + N + '</h1><p>Boulangerie · pâtisserie</p>',
        note: 'Le nom en grand et en italique, comme peint sur la vitrine. On le lit depuis le trottoir.' },
      { cls: 'b-vitrine', html: '<div class="arche pap"></div>',
        note: 'Ton papier marbré devient la vitrine. Personne d’autre n’aura le même motif.' },
      { cls: 'b-four', html: '<h2>Sorties du four</h2><p class="heures"><span>6 h 45</span><span>11 h 30</span><span>17 h 15</span></p>',
        note: 'Les heures de fournée. Les gens viennent pour le pain encore chaud : on leur dit quand.' },
      { cls: 'b-carte', html: '<h2>Ce qui part en premier</h2>' + prix([['Tradition', '1,30 €'], ['Pain de seigle', '3,40 €'], ['Croissant au beurre', '1,15 €'], ['Flan, la part', '2,85 €']]),
        note: 'Quatre produits avec leur prix, pas tout le comptoir. On donne envie, on ne fait pas l’inventaire.' },
      { cls: 'b-commande', html: '<h2>Un gâteau pour samedi ?</h2><p>Commandez la veille, on le prépare pour vous.</p>' + boutons('Commander un gâteau'),
        note: 'Les commandes de gâteaux arrivent ici, plutôt qu’au téléphone pendant le rush du matin.' },
      { cls: 'b-infos', html: horaires([['Mar. – sam.', '6 h 30 – 20 h'], ['Dimanche', '7 h – 13 h 30'], ['Lundi', 'fermé']]) + boutons('Appeler', 'Itinéraire'),
        note: 'Horaires, puis deux boutons : appeler ou venir. C’est tout ce qu’on cherche sur un téléphone.' }
    ] },

    garage: { defaut: 'Ton garage', blocs: [
      { cls: 'g-tete', html: '<h1>' + N + '</h1><p>Mécanique · entretien · pneus</p>',
        note: 'Le nom sur une bande sombre, comme l’enseigne au-dessus de la porte du garage.' },
      { cls: 'g-rdv', html: boutons('Prendre rendez-vous') + '<p class="petit">Réponse dans la journée.</p>',
        note: 'Le rendez-vous tout en haut : c’est la seule chose qu’un client pressé veut faire.' },
      { cls: 'g-ruban', html: '<div class="ruban pap"><span>Toutes marques</span></div>',
        note: 'Ton papier en ruban d’atelier, en biais : le garage se reconnaît au premier coup d’œil.' },
      { cls: 'g-tarifs', html: '<h2>À partir de</h2>' + prix([['Vidange et filtre', '69 €'], ['Plaquettes avant', '89 €'], ['Diagnostic', '45 €'], ['Pneu posé, équilibré', '17 €']]),
        note: 'Des prix « à partir de » affichés. Ça rassure, et ça évite dix appels par jour.' },
      { cls: 'g-promesse', html: '<p>On vous appelle <em>avant</em> toute réparation non prévue.</p>',
        note: 'Une promesse simple, écrite noir sur blanc : pas de surprise sur la facture.' },
      { cls: 'g-infos', html: horaires([['Lun. – ven.', '8 h – 18 h 30'], ['Samedi', '8 h – 12 h 30']]) + boutons('Appeler', 'Itinéraire'),
        note: 'Horaires et accès en bas, là où le pouce arrive naturellement.' }
    ] },

    restaurant: { defaut: 'Ton restaurant', blocs: [
      { cls: 'r-tete', html: '<h1>' + N + '</h1><p><em>Cuisine maison, produits du marché</em></p>',
        note: 'Le nom et une phrase vraie sur la cuisine. Pas de slogan : on dit ce qu’on sert.' },
      { cls: 'r-hero', html: '<div class="nappe pap"><div class="carton"><p>Ce soir, il reste des tables.</p>' + boutons('Réserver une table') + '</div></div>',
        note: 'Le papier marbré encadre l’entrée, comme une carte posée sur la nappe. Réserver est au centre.' },
      { cls: 'r-jour', html: '<h2>Le menu du jour</h2>' + prix([['Entrée + plat', '14,90 €'], ['Plat + dessert', '14,90 €'], ['Entrée + plat + dessert', '18,50 €']]),
        note: 'Le menu du jour, que tu changes chaque matin en deux minutes depuis ton téléphone.' },
      { cls: 'r-assiettes', html: '<div class="assiettes"><span class="pap"></span><span class="pap"></span><span class="pap"></span></div><p class="petit">Ici, tes vraies photos d’assiettes.</p>',
        note: 'Des emplacements ronds pour tes photos d’assiettes. En attendant, ton papier tient la place.' },
      { cls: 'r-infos', html: horaires([['Midi', '11 h 45 – 14 h 30'], ['Soir', '19 h – 22 h 30'], ['Fermé', 'dimanche soir et lundi']]) + boutons('Réserver', 'Itinéraire'),
        note: 'Les deux services bien séparés : midi et soir, on ne vient pas pour la même chose.' }
    ] },

    coiffeur: { defaut: 'Ton salon', blocs: [
      { cls: 'c-miroir', html: '<div class="miroir pap"></div><h1>' + N + '</h1>',
        note: 'Le papier dans un miroir rond, le nom dessous. Un salon, c’est d’abord une ambiance.' },
      { cls: 'c-rdv', html: boutons('Réserver un créneau') + '<p class="petit">Sans rendez-vous le mardi et le mercredi.</p>',
        note: 'Réserver en un geste, et l’info « sans rendez-vous » juste dessous pour ceux qui passent.' },
      { cls: 'c-tarifs', html: '<h2>Tarifs</h2>' + prix([['Coupe homme', '17 €'], ['Coupe et barbe', '26 €'], ['Coupe femme', '34 €'], ['Couleur', 'dès 47 €']]),
        note: 'Des tarifs clairs, sans astérisque. On sait combien on paie avant de s’asseoir.' },
      { cls: 'c-bande', html: '<div class="bande pap"></div><p>Produits utilisés au salon, en vente à la caisse.</p>',
        note: 'Une bande de papier pour respirer entre deux blocs d’infos, et une ligne utile.' },
      { cls: 'c-infos', html: horaires([['Mar. – ven.', '9 h 30 – 19 h'], ['Samedi', '9 h – 18 h']]) + boutons('Appeler', 'Itinéraire'),
        note: 'Horaires et accès, toujours au même endroit sur tous tes écrans.' }
    ] },

    btp: { defaut: 'Ton entreprise', blocs: [
      { cls: 't-tete', html: '<h1>' + N + '</h1><p>Maçonnerie · rénovation · extension</p>',
        note: 'Le nom et les trois métiers, rien d’autre. Le client sait tout de suite si tu fais son chantier.' },
      { cls: 't-devis', html: boutons('Demander un devis') + '<p class="petit">Gratuit, réponse sous 48 h.</p>',
        note: 'Le devis gratuit en premier : c’est ce que cherche quelqu’un qui a un projet.' },
      { cls: 't-chantiers', html: '<h2>Chantiers terminés</h2><div class="grille"><figure><span class="pap"></span><figcaption>Extension</figcaption></figure><figure><span class="pap"></span><figcaption>Salle de bain</figcaption></figure><figure><span class="pap"></span><figcaption>Ravalement</figcaption></figure><figure><span class="pap"></span><figcaption>Dalle</figcaption></figure></div>',
        note: 'Une grille pour tes photos avant / après. Elles vendent mieux que n’importe quel texte.' },
      { cls: 't-garanties', html: '<ul class="coches"><li>Assurance décennale</li><li>Devis détaillé, ligne par ligne</li><li>Chantier rendu propre</li></ul>',
        note: 'Les garanties qui rassurent un particulier, dites sans jargon.' },
      { cls: 't-infos', html: '<p><strong>On intervient</strong> en Seine-Saint-Denis et dans le Val-d’Oise.</p>' + boutons('Appeler', 'Écrire'),
        note: 'La zone d’intervention écrite clairement : pas d’appel pour rien, ni pour toi ni pour lui.' }
    ] },

    boutique: { defaut: 'Ta boutique', blocs: [
      { cls: 'o-tete', html: '<h1>' + N + '</h1><p class="nav"><span>Nouveautés</span><span>La boutique</span><span>Venir</span></p>',
        note: 'Le nom au centre et trois liens, pas plus. On entre dans une boutique, pas dans un labyrinthe.' },
      { cls: 'o-hero', html: '<div class="vitrine pap"><p>Arrivage de la semaine</p></div>',
        note: 'Ton papier en grande vitrine : c’est lui qui donne le ton de la boutique.' },
      { cls: 'o-pieces', html: '<div class="pieces"><figure><span class="pap"></span><figcaption>Sac en toile <b>24,90 €</b></figcaption></figure><figure><span class="pap"></span><figcaption>Carnet cousu <b>12,50 €</b></figcaption></figure></div>',
        note: 'Deux pièces avec leur prix. Le visiteur voit le style et l’échelle des prix d’un coup.' },
      { cls: 'o-retrait', html: '<p>Réservez en ligne, <em>récupérez en boutique</em> le jour même.</p>' + boutons('Réserver un article'),
        note: 'Le retrait en boutique : on vend en ligne sans gérer d’envois.' },
      { cls: 'o-infos', html: horaires([['Mar. – sam.', '10 h – 19 h'], ['Dimanche', '10 h – 13 h']]) + boutons('Itinéraire', 'Instagram'),
        note: 'Horaires, accès et le compte Instagram, là où la boutique vit déjà.' }
    ] },

    snack: { defaut: 'Ton snack', blocs: [
      { cls: 's-tete', html: '<h1>' + N + '</h1><p>Ouvert tard. Tout est fait minute.</p>',
        note: 'Un nom énorme sur une couleur franche : au snack, on doit le voir de loin, même la nuit.' },
      { cls: 's-menu', html: prix([['Tacos L', '8,50 €'], ['Burger maison', '7,90 €'], ['Frites', '2,80 €'], ['Menu étudiant', '6,40 €']], 'gros'),
        note: 'Les prix en très gros. On choisit en trois secondes, debout, avec une main.' },
      { cls: 's-vague', html: '<div class="vague pap"></div>',
        note: 'Une vague de papier marbré entre le menu et la commande : la page respire.' },
      { cls: 's-commande', html: boutons('Commander à emporter', 'Appeler') + '<p class="petit">Prêt en 12 minutes environ.</p>',
        note: 'Commander ou appeler, et le temps d’attente réel. Le client sait quand passer.' },
      { cls: 's-infos', html: horaires([['Lun. – jeu.', '11 h 30 – 23 h 30'], ['Ven. – sam.', '11 h 30 – 1 h'], ['Dimanche', '17 h – 23 h']]),
        note: 'Les horaires de nuit bien visibles : c’est souvent la question qu’on se pose à 23 h.' }
    ] },

    cabinet: { defaut: 'Ton cabinet', blocs: [
      { cls: 'k-tete', html: '<div class="lisere pap"></div><div><h1>' + N + '</h1><p>Conseil et accompagnement</p></div>',
        note: 'Un liseré de papier marbré et un nom sobre : sérieux, mais pas froid.' },
      { cls: 'k-rdv', html: boutons('Prendre rendez-vous') + '<p class="petit">Un premier échange de 25 minutes, offert.</p>',
        note: 'Le premier rendez-vous rendu facile : c’est la marche la plus haute pour un nouveau client.' },
      { cls: 'k-domaines', html: '<h2>Ce que nous faisons</h2><dl class="domaines"><dt>Création</dt><dd>Statuts, choix de la forme, premiers mois.</dd><dt>Gestion</dt><dd>Comptes, déclarations, échéances tenues.</dd><dt>Conseil</dt><dd>Une question, une réponse écrite.</dd></dl>',
        note: 'Trois domaines, une phrase chacun. Le visiteur se reconnaît sans lire une plaquette.' },
      { cls: 'k-methode', html: '<p><span>D’abord</span> on écoute.</p><p><span>Ensuite</span> on chiffre.</p><p><span>Enfin</span> on s’y tient.</p>',
        note: 'La méthode en trois mots simples. On sait à quoi s’attendre avant d’appeler.' },
      { cls: 'k-infos', html: horaires([['Lun. – ven.', '9 h – 18 h'], ['Accès', 'rez-de-chaussée, sans marche']]) + boutons('Appeler', 'Itinéraire'),
        note: 'L’accès sans marche est écrit : c’est une vraie question pour beaucoup de gens.' }
    ] }
  };

  global.Ebru.MODELES = MODELES;
})(window);
