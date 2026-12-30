// Contenus d'exemple pour la page Services (rubriques Informer / Échanger).
// À PERSONNALISER : articles, podcasts, conférences, ateliers ci-dessous.
// Pour PERSONNALISER : remplacez le texte de chaque objet, ou ajoutez-en
// de nouveaux en respectant la même structure. Tout le texte affiché au
// visiteur provient uniquement de ces objets (aucune donnée en dur dans le HTML).
//
// Champ "image" (sur chaque élément ci-dessous) :
//   - Chaque élément pointe par défaut vers une illustration MODÈLE générée
//     automatiquement (assets/img/services/<id>.svg — voir
//     tools/generate_illustrations.py). Ce sont des compositions
//     géométriques aux couleurs du site, pas des photographies : à
//     remplacer par vos propres visuels.
//   - Pour remplacer : indiquez un chemin vers votre propre image, par ex.
//     "assets/img/services/mon-article.jpg" (déposez le fichier dans
//     assets/img/services/), ou laissez "" (chaîne vide) pour revenir au
//     pictogramme de secours (sans visuel personnalisé).
//   - N'utilisez que des images dont vous détenez les droits ; aucune photo de
//     personne réelle ne doit être ajoutée sans son consentement explicite.
//   - Voir docs/A-PERSONNALISER.md pour plus de détails.

const PSYCHOHUB_ARTICLES = [
  {
    id: "art-01",
    titre: "Qu'est-ce que la santé mentale, concrètement ?",
    resume: "Une définition simple, loin des clichés, pour comprendre ce que recouvre vraiment ce terme.",
    date: "2026-10-15",
    image: "assets/img/actualites/Publications/actu-04.jpg",
  },
  {
    id: "art-02",
    titre: "Stress, anxiété, angoisse : quelles différences ?",
    resume: "Trois mots souvent confondus, expliqués simplement avec des exemples du quotidien.",
    date: "2026-09-28",
    image: "assets/img/actualites/Publications/actu-02.jpg",
  },
  {
    id: "art-03",
    titre: "Comment reconnaître l'épuisement émotionnel chez un proche",
    resume: "Des signes concrets à observer, sans poser de diagnostic, pour savoir quand orienter vers un professionnel.",
    date: "2026-09-10",
    image: "assets/img/actualites/Publications/actu-03.jpg",
  },
  {
    id: "art-04",
    titre: "Le deuil : un processus, pas une étape",
    resume: "Pourquoi il n'existe pas de calendrier universel pour traverser une perte.",
    date: "2026-08-22",
    image: "assets/img/services/art-04.jpg",
  },
  {
    id: "art-05",
    titre: "Parler à ses enfants d'un sujet difficile",
    resume: "Des repères simples pour adapter son discours à l'âge de l'enfant, sans minimiser ni dramatiser.",
    date: "2026-08-05",
    image: "assets/img/actualites/Publications/actu-05.jpg",
  },
];

const PSYCHOHUB_PODCASTS = [
  { id: "aud-01", type: "podcast", titre: "Entretien : le rôle du psychologue communautaire", invite: "Avec un professionnel du secteur (exemple)", description: "Un échange sur les réalités du terrain et l'importance de la proximité.", image: "assets/img/services/aud-01.jpg" },
  { id: "aud-02", type: "video", titre: "Témoignage : sortir du silence", invite: "Témoignage anonymisé (exemple)", description: "Un parcours personnel racontant les premiers pas vers une structure d'accompagnement.", image: "assets/img/services/aud-02.jpg" },
  { id: "aud-03", type: "podcast", titre: "Comprendre l'accompagnement psychosocial", invite: "Avec une association partenaire (exemple)", description: "Ce que recouvre concrètement l'accompagnement psychosocial, au-delà de la consultation individuelle.", image: "assets/img/services/aud-03.jpg" },
];

const PSYCHOHUB_CONFERENCES = [
  { id: "conf-01", titre: "Santé mentale en milieu étudiant", date: "2026-12-05", lieu: "Gitega (exemple)", description: "Conférence ouverte aux étudiants et encadrants sur la gestion du stress académique.", image: "assets/img/actualites/Evenements/actu-08.jpg" },
  { id: "conf-02", titre: "Rompre l'isolement : le rôle des communautés", date: "2027-01-18", lieu: "Bujumbura (exemple)", description: "Table ronde sur les dispositifs de soutien de proximité.", image: "assets/img/actualites/Evenements/actu-09.jpg" },
  { id: "conf-03", titre: "Psychologie et vie professionnelle", date: "2027-02-09", lieu: "Ngozi (exemple)", description: "Un regard sur le bien-être psychologique en contexte de travail.", image: "assets/img/actualites/Evenements/actu-06.jpg" },
];

const PSYCHOHUB_ATELIERS = [
  { id: "atelier-01", type: "Atelier", titre: "Gérer son stress au quotidien", date: "2026-12-12", lieu: "Gitega (exemple)", description: "Un atelier participatif autour de techniques simples de gestion du stress.", modalites: "Inscription par e-mail (exemple)", image: "assets/img/services/aud-02.jpg" },
  { id: "atelier-02", type: "Ciné-débat", titre: "Projection suivie d'un échange libre", date: "2027-01-09", lieu: "Bujumbura (exemple)", description: "Un film comme point de départ pour une discussion encadrée sur la santé mentale.", modalites: "Entrée libre, places limitées (exemple)", image: "assets/img/actualites/Evenements/actu-06.jpg" },
  { id: "atelier-03", type: "Atelier", titre: "Soutenir un proche sans s'épuiser", date: "2027-01-24", lieu: "Ngozi (exemple)", description: "Un temps d'échange destiné aux aidants familiaux.", modalites: "Inscription par téléphone (exemple)", image: "assets/img/actualites/Evenements/actu-07.jpg" },
];

// NB : les « Événements autour de la psychologie » ont été déplacés vers
// assets/js/data/evenements.js (variable PSYCHOHUB_EVENEMENTS), affichés sur la page Actualités.
