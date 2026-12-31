/*
  PsychoHub — DONNÉES DES ACTUALITÉS  (fichier dédié : n'affecte PAS les événements)
  ===========================================================================
  Alimente la rubrique « Publications » de la page Actualités, la fiche
  d'une actualité (pages/actualite.html?id=...), la recherche, l'assistant
  et le diaporama de la page d'accueil.
  Les événements, eux, sont dans assets/js/data/evenements.js.

  ─────────────────────────  À PERSONNALISER  ─────────────────────────
  • AJOUTER une actualité : copiez un bloc { ... } complet, collez-le à la
    suite (virgule entre deux blocs), changez "id" (UNIQUE, ex. "actu-11")
    et les textes. Le site trie automatiquement par date décroissante.
  • SUPPRIMER une actualité : supprimez son bloc { ... } entier.
  • TITRE / RÉSUMÉ / TEXTE : champs "titre", "resume" (carte) et "contenu"
    (page de détail).
  • CATÉGORIES : champ "categorie" (texte libre, ex. "Communauté"). Le filtre
    de la page Actualités se construit tout seul à partir des catégories
    utilisées ici.
  • DATE : champ "date" au format AAAA-MM-JJ.
  • IMAGE : champ "image" (chemin d'un fichier de assets/img/actualites/Publications/, ou
    "" pour le pictogramme par défaut). N'utilisez que des images dont vous
    détenez les droits ; aucune photo de personne réelle sans consentement.
  • VIDÉO : champ facultatif "video" : collez simplement le lien (YouTube, Facebook,
    Vimeo, TikTok, Instagram, Dailymotion ou fichier .mp4). La miniature et le bouton
    de lecture s'ajoutent tout seuls. Facebook, TikTok, Instagram et Vimeo : la
    miniature est la photo du champ "image".
  • Actualités par page : 4 lignes (8 sur mobile,
    16 sur PC) : phParPage() dans assets/js/utils.js.
  NE relancez PAS tools/generate_data.py pour ce fichier : il écraserait vos modifications.
  ===========================================================================
*/
const PSYCHOHUB_ACTUALITES = [
  
  {
    "id": "actu-01",
    "categorie": "Sensibilisation",
    "date": "2026-11-10",
    "titre": "Pourquoi parler de santé mentale reste encore difficile",
    "resume": "Un tour d'horizon des freins culturels et sociaux qui empêchent encore d'aborder sereinement la santé mentale au quotidien.",
    "contenu": "De nombreuses personnes hésitent encore à évoquer leurs difficultés psychologiques, par crainte du jugement ou par méconnaissance des ressources disponibles. Cet article propose des pistes simples pour amorcer le dialogue, en famille comme entre collègues, et rappelle que demander de l'aide est une démarche de force, non de faiblesse. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-01.jpg"
  },
  {
    "id": "actu-02",
    "categorie": "Événement",
    "date": "2026-11-05",
    "titre": "Une conférence sur le stress étudiant annoncée à Gitega",
    "resume": "Un rendez-vous ouvert aux étudiants et à leurs encadrants pour mieux comprendre et gérer le stress académique.",
    "contenu": "Cette rencontre réunira des intervenants autour de la gestion du stress en période d'examens, avec des échanges pratiques et des outils simples à mobiliser au quotidien. Les modalités précises d'inscription seront communiquées ultérieurement. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-02.jpg"
  },
  {
    "id": "actu-03",
    "categorie": "Recherche",
    "date": "2026-10-28",
    "titre": "Ce que montrent les études récentes sur le soutien communautaire",
    "resume": "Les dispositifs d'entraide de proximité jouent un rôle démontré dans le mieux-être psychologique des populations.",
    "contenu": "Plusieurs travaux récents soulignent l'importance des réseaux de soutien de proximité pour prévenir l'isolement et favoriser le rétablissement après une période difficile. Ces résultats confirment l'intérêt d'initiatives communautaires accessibles et non stigmatisantes. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-03.jpg"
  },
  {
    "id": "actu-04",
    "categorie": "Communauté",
    "date": "2026-10-20",
    "titre": "Un atelier ciné-débat pour ouvrir la discussion autrement",
    "resume": "Le cinéma comme porte d'entrée vers des échanges libres sur des sujets parfois difficiles à verbaliser.",
    "contenu": "L'atelier combine la projection d'un court-métrage et un temps d'échange encadré, permettant à chacun de réagir à son rythme. Cette approche indirecte facilite souvent la prise de parole sur des sujets sensibles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-04.jpg"
  },
  {
    "id": "actu-05",
    "categorie": "Santé mentale",
    "date": "2026-10-12",
    "titre": "Reconnaître les signes d'épuisement avant qu'ils ne s'installent",
    "resume": "Quelques repères simples pour identifier la fatigue psychologique chez soi ou chez un proche.",
    "contenu": "La fatigue mentale s'installe souvent progressivement : troubles du sommeil, irritabilité, perte de motivation. Savoir repérer ces signaux tôt permet d'agir avant l'épuisement complet, notamment en sollicitant un premier échange auprès d'une structure d'écoute. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-05.jpg"
  },
  {
    "id": "actu-06",
    "categorie": "Événement",
    "date": "2026-10-03",
    "titre": "Journée de sensibilisation prévue dans plusieurs communes",
    "resume": "Des activités de proximité organisées pour rapprocher l'information psychologique du grand public.",
    "contenu": "Stands d'information, échanges informels et supports pédagogiques seront proposés pour permettre à chacun de mieux connaître les ressources existantes près de chez lui. Le programme détaillé sera publié prochainement. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-06.jpg"
  },
  {
    "id": "actu-07",
    "categorie": "Communauté",
    "date": "2026-09-22",
    "titre": "Le rôle des pairs-aidants dans l'accompagnement psychosocial",
    "resume": "Des personnes ayant vécu une expérience similaire peuvent jouer un rôle précieux de soutien.",
    "contenu": "Le pair-aidance repose sur le partage d'expérience vécue plutôt que sur une expertise clinique seule. Ce modèle complémentaire gagne du terrain dans plusieurs initiatives communautaires, en renforçant le sentiment de ne pas être seul face à une difficulté. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-07.jpg"
  },
  {
    "id": "actu-08",
    "categorie": "Sensibilisation",
    "date": "2026-09-14",
    "titre": "Accompagner un proche sans se substituer à un professionnel",
    "resume": "Des conseils pour soutenir un proche en difficulté tout en reconnaissant les limites de son propre rôle.",
    "contenu": "Être présent, écouter sans juger et encourager la personne à consulter un professionnel compétent sont des gestes simples mais précieux. Cet article rappelle aussi l'importance de prendre soin de soi lorsqu'on accompagne un proche. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-08.jpg"
  },
  {
    "id": "actu-09",
    "categorie": "Recherche",
    "date": "2026-09-02",
    "titre": "Santé mentale et vie scolaire : des liens à mieux comprendre",
    "resume": "Un éclairage sur les interactions entre bien-être psychologique et réussite scolaire.",
    "contenu": "Le climat scolaire, les relations entre pairs et la charge de travail influencent directement le bien-être des élèves. Plusieurs pistes existent pour mieux outiller les établissements face à ces enjeux. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-09.jpg"
  },
  {
    "id": "actu-10",
    "categorie": "Événement",
    "date": "2026-08-25",
    "titre": "Retour sur les ateliers organisés au premier semestre",
    "resume": "Un bilan des activités d'échange organisées ces derniers mois et des enseignements à en tirer.",
    "contenu": "Ces ateliers ont permis à de nombreux participants d'échanger librement sur leurs expériences. Les retours recueillis orientent déjà la programmation des prochains mois. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-06.jpg"
  },
  {
    "id": "actu-11",
    "categorie": "Santé mentale",
    "date": "2026-12-28",
    "titre": "Gérer l'anxiété au quotidien",
    "resume": "Publication modèle : gérer l'anxiété au quotidien.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-02.jpg",
    "video": "https://youtu.be/_JrtStzg-2w?si=yVa9hHWKxBYHigco"
  },
  {
    "id": "actu-12",
    "categorie": "Communauté",
    "date": "2026-12-20",
    "titre": "Pourquoi l'écoute entre voisins compte autant",
    "resume": "Publication modèle : pourquoi l'écoute entre voisins compte autant.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-04.jpg",
    "video": "https://youtu.be/DXRlly3oAeY?si=t13GUMj-V9Q6CcOm"
  },
  {
    "id": "actu-13",
    "categorie": "Sensibilisation",
    "date": "2026-12-14",
    "titre": "Enfants et émotions : apprendre à mettre des mots sur ce que l'on ressent",
    "resume": "Publication modèle : enfants et émotions : apprendre à mettre des mots sur ce que l'on ressent.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-02.jpg",
    "video": "https://youtu.be/ltCoGCVrZn8?si=_q9XIdWHIo14B4x8"
  },
  {
    "id": "actu-14",
    "categorie": "Recherche",
    "date": "2026-12-06",
    "titre": "Sommeil et santé mentale",
    "resume": "Publication modèle : sommeil et santé mentale.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-06.jpg"
  },
  {
    "id": "actu-15",
    "categorie": "Santé mentale",
    "date": "2026-11-28",
    "titre": "Après une perte : traverser le deuil à son propre rythme",
    "resume": "Publication modèle : après une perte : traverser le deuil à son propre rythme.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-03.jpg"
  },
  {
    "id": "actu-16",
    "categorie": "Communauté",
    "date": "2026-11-21",
    "titre": "Les groupes de parole, comment ça se passe ?",
    "resume": "Publication modèle : les groupes de parole, comment ça se passe ?.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-09.jpg"
  },
  {
    "id": "actu-17",
    "categorie": "Sensibilisation",
    "date": "2026-08-12",
    "titre": "Écrans et adolescents : ouvrir le dialogue",
    "resume": "Publication modèle : écrans et adolescents : ouvrir le dialogue.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-05.jpg"
  },
  {
    "id": "actu-18",
    "categorie": "Santé mentale",
    "date": "2026-07-30",
    "titre": "Écrire pour aller mieux : une piste simple à essayer",
    "resume": "Publication modèle : écrire pour aller mieux : une piste simple à essayer.",
    "contenu": "Ce texte est un modèle qui montre la présentation d'une publication complète. Remplacez-le par votre propre article : le contexte, les conseils pratiques et les ressources utiles. (Contenu d'exemple à remplacer.)",
    "image": "assets/img/actualites/Publications/actu-02.jpg"
  }
];
