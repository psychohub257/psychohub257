/*
  PsychoHub — Équipe du projet : fondateur et coordination (page « À propos »)
  • Remplacez les textes et la photo par les vraies informations.
  • photo : image CARRÉE (JPG de préférence), affichée en cercle. "" = initiales.
  • demo: true  → mention « Profil d'exemple ». Passez à false UNIQUEMENT pour un
    profil réel, vérifié, dont la publication a été acceptée.
  • autresCompetences : laissez "" pour masquer la rubrique.
  • bio : courte biographie (2 à 4 phrases), affichée en premier dans la fiche.
  • Un champ laissé vide ("") n'est pas affiché.
  • email et site ne sont cliquables que si demo vaut false.
*/
const PSYCHOHUB_EQUIPE = [
  {
    demo: true,
    nom: "Aline Exemple",
    bio: "Biographie d'exemple : Aline Exemple a une formation en psychologie clinique et suit au sein de PsychoHub le volet « santé mentale communautaire ». À remplacer par un court parcours réel.",
    role: "Fondatrice",
    formation: "Licence en psychologie clinique",
    domaine: "Santé mentale communautaire",
    autresCompetences: "Animation de groupes de parole",
    lieu: "Bujumbura",
    mission: "Porte la vision du projet et veille à la qualité des contenus.",
    depuis: "2021",
    email: "equipe1@exemple.test",
    photo: "assets/img/equipe/equipe-01.jpg"
  },
  {
    demo: true,
    nom: "Eric Modèle",
    bio: "Biographie d'exemple : Eric Modèle a une formation en sciences sociales et suit au sein de PsychoHub le volet « coordination des activités ». À remplacer par un court parcours réel.",
    role: "Coordinateur général",
    formation: "Licence en sciences sociales",
    domaine: "Coordination des activités",
    autresCompetences: "Gestion de projet",
    lieu: "Gitega",
    mission: "Organise le travail de l'équipe et suit les priorités.",
    depuis: "2024",
    email: "equipe2@exemple.test",
    photo: "assets/img/equipe/equipe-02.jpg"
  },
  {
    demo: true,
    nom: "Diane Exemple",
    bio: "Biographie d'exemple : Diane Exemple a une formation en psychologie et suit au sein de PsychoHub le volet « rédaction et relecture ». À remplacer par un court parcours réel.",
    role: "Coordinatrice des contenus",
    formation: "Master en psychologie",
    domaine: "Rédaction et relecture",
    autresCompetences: "Traduction français et kirundi",
    lieu: "Ngozi",
    mission: "Planifie les articles et vérifie leur clarté.",
    depuis: "2024",
    email: "equipe3@exemple.test",
    photo: "assets/img/equipe/equipe-03.jpg"
  },
  {
    demo: true,
    nom: "Patrick Modèle",
    bio: "Biographie d'exemple : Patrick Modèle a une formation en communication et suit au sein de PsychoHub le volet « conférences et ateliers ». À remplacer par un court parcours réel.",
    role: "Coordinateur des événements",
    formation: "Licence en communication",
    domaine: "Conférences et ateliers",
    autresCompetences: "",
    lieu: "Bujumbura",
    mission: "Prépare les rencontres et accueille les participants.",
    depuis: "2025",
    email: "equipe4@exemple.test",
    photo: "assets/img/equipe/equipe-04.jpg"
  },
  {
    demo: true,
    nom: "Nadia Exemple",
    bio: "Biographie d'exemple : Nadia Exemple a une formation en psychologie et suit au sein de PsychoHub le volet « annuaire et orientation ». À remplacer par un court parcours réel.",
    role: "Coordinatrice de l'orientation",
    formation: "Licence en psychologie",
    domaine: "Annuaire et orientation",
    autresCompetences: "Écoute active",
    lieu: "Rumonge",
    mission: "Met à jour l'annuaire des structures.",
    depuis: "2025",
    email: "equipe5@exemple.test",
    photo: "assets/img/equipe/equipe-05.jpg"
  },
  {
    demo: true,
    nom: "Claude Modèle",
    bio: "Biographie d'exemple : Claude Modèle a une formation en informatique et suit au sein de PsychoHub le volet « site web et outils ». À remplacer par un court parcours réel.",
    role: "Coordinateur numérique",
    formation: "Licence en informatique",
    domaine: "Site web et outils",
    autresCompetences: "Conception graphique",
    lieu: "Bujumbura",
    mission: "Assure le bon fonctionnement du site.",
    depuis: "2025",
    email: "equipe6@exemple.test",
    photo: "assets/img/equipe/equipe-06.jpg"
  },
  {
    demo: true,
    nom: "Grâce Exemple",
    bio: "Biographie d'exemple : Grâce Exemple a une formation en journalisme et suit au sein de PsychoHub le volet « réseaux sociaux ». À remplacer par un court parcours réel.",
    role: "Chargée de communication",
    formation: "Licence en journalisme",
    domaine: "Réseaux sociaux",
    autresCompetences: "Photographie",
    lieu: "Gitega",
    mission: "Fait connaître les activités du projet.",
    depuis: "2025",
    email: "equipe7@exemple.test",
    photo: "assets/img/equipe/equipe-07.jpg"
  },
  {
    demo: true,
    nom: "Yves Modèle",
    bio: "Biographie d'exemple : Yves Modèle a une formation en travail social et suit au sein de PsychoHub le volet « actions de proximité ». À remplacer par un court parcours réel.",
    role: "Coordinateur communautaire",
    formation: "Diplôme en travail social",
    domaine: "Actions de proximité",
    autresCompetences: "",
    lieu: "Muyinga",
    mission: "Fait le lien avec les communautés locales.",
    depuis: "2026",
    email: "equipe8@exemple.test",
    photo: "assets/img/equipe/equipe-08.jpg"
  },
  {
    demo: true,
    nom: "Carine Exemple",
    bio: "Biographie d'exemple : Carine Exemple a une formation en gestion et suit au sein de PsychoHub le volet « relations institutionnelles ». À remplacer par un court parcours réel.",
    role: "Coordinatrice des partenariats",
    formation: "Licence en gestion",
    domaine: "Relations institutionnelles",
    autresCompetences: "Recherche de financements",
    lieu: "Bujumbura",
    mission: "Accompagne les associations et institutions partenaires.",
    depuis: "2026",
    email: "equipe9@exemple.test",
    photo: "assets/img/equipe/equipe-09.jpg"
  },
  {
    demo: true,
    nom: "Olivier Modèle",
    bio: "Biographie d'exemple : Olivier Modèle a une formation en sciences de l'éducation et suit au sein de PsychoHub le volet « sensibilisation en milieu scolaire ». À remplacer par un court parcours réel.",
    role: "Coordinateur provincial",
    formation: "Licence en sciences de l'éducation",
    domaine: "Sensibilisation en milieu scolaire",
    autresCompetences: "",
    lieu: "Makamba",
    mission: "Coordonne les actions dans les écoles.",
    depuis: "2026",
    email: "equipe10@exemple.test",
    photo: "assets/img/equipe/equipe-10.jpg"
  }
];
