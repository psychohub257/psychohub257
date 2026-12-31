/*
  PsychoHub — Partenaires : associations et institutions (page « À propos »)
  • Remplacez les textes et la photo par les vraies informations.
  • photo : image CARRÉE (JPG de préférence), affichée en cercle. "" = initiales.
  • demo: true  → mention « Profil d'exemple ». Passez à false UNIQUEMENT pour un
    profil réel, vérifié, dont la publication a été acceptée.
  • bio : courte biographie (2 à 4 phrases), affichée en premier dans la fiche.
  • Un champ laissé vide ("") n'est pas affiché.
  • email et site ne sont cliquables que si demo vaut false.
*/
const PSYCHOHUB_PARTENAIRES = [
  {
    demo: true,
    nom: "Association Exemple Espoir",
    bio: "Présentation d'exemple : Association Exemple Espoir intervient dans le domaine « accompagnement psychosocial » à Ngozi. À remplacer par la présentation réelle du partenaire.",
    type: "Association",
    domaine: "Accompagnement psychosocial",
    lieu: "Ngozi",
    apport: "Co-organise des ateliers de sensibilisation.",
    depuis: "2025",
    site: "https://partenaire1.exemple.test",
    email: "contact@partenaire1.exemple.test",
    photo: "assets/img/partenaires/partenaire-01.jpg"
  },
  {
    demo: true,
    nom: "Réseau Exemple Solidarité",
    bio: "Présentation d'exemple : Réseau Exemple Solidarité intervient dans le domaine « entraide communautaire » à Gitega. À remplacer par la présentation réelle du partenaire.",
    type: "Association",
    domaine: "Entraide communautaire",
    lieu: "Gitega",
    apport: "Anime des groupes de soutien.",
    depuis: "2025",
    site: "https://partenaire2.exemple.test",
    email: "contact@partenaire2.exemple.test",
    photo: "assets/img/partenaires/partenaire-02.jpg"
  },
  {
    demo: true,
    nom: "Association Exemple Jeunes Pousses",
    bio: "Présentation d'exemple : Association Exemple Jeunes Pousses intervient dans le domaine « bien-être des jeunes » à Bujumbura. À remplacer par la présentation réelle du partenaire.",
    type: "Association",
    domaine: "Bien-être des jeunes",
    lieu: "Bujumbura",
    apport: "Relaie les activités auprès des jeunes.",
    depuis: "2025",
    site: "https://partenaire3.exemple.test",
    email: "contact@partenaire3.exemple.test",
    photo: "assets/img/partenaires/partenaire-03.jpg"
  },
  {
    demo: true,
    nom: "Institution Exemple de Formation",
    bio: "Présentation d'exemple : Institution Exemple de Formation intervient dans le domaine « enseignement et recherche en psychologie » à Bujumbura. À remplacer par la présentation réelle du partenaire.",
    type: "Institution",
    domaine: "Enseignement et recherche en psychologie",
    lieu: "Bujumbura",
    apport: "Appuie la relecture des contenus.",
    depuis: "2025",
    site: "https://partenaire4.exemple.test",
    email: "contact@partenaire4.exemple.test",
    photo: "assets/img/partenaires/partenaire-04.jpg"
  },
  {
    demo: true,
    nom: "Centre Exemple de Recherche",
    bio: "Présentation d'exemple : Centre Exemple de Recherche intervient dans le domaine « recherche en santé mentale » à Gitega. À remplacer par la présentation réelle du partenaire.",
    type: "Institution",
    domaine: "Recherche en santé mentale",
    lieu: "Gitega",
    apport: "Partage des ressources documentaires.",
    depuis: "2025",
    site: "https://partenaire5.exemple.test",
    email: "contact@partenaire5.exemple.test",
    photo: "assets/img/partenaires/partenaire-05.jpg"
  },
  {
    demo: true,
    nom: "Fondation Exemple Cœur",
    bio: "Présentation d'exemple : Fondation Exemple Cœur intervient dans le domaine « protection de l'enfance » à Muyinga. À remplacer par la présentation réelle du partenaire.",
    type: "Fondation",
    domaine: "Protection de l'enfance",
    lieu: "Muyinga",
    apport: "Soutient les actions pour les enfants.",
    depuis: "2026",
    site: "https://partenaire6.exemple.test",
    email: "contact@partenaire6.exemple.test",
    photo: "assets/img/partenaires/partenaire-06.jpg"
  },
  {
    demo: true,
    nom: "Collectif Exemple Dialogue",
    bio: "Présentation d'exemple : Collectif Exemple Dialogue intervient dans le domaine « médiation et écoute » à Rumonge. À remplacer par la présentation réelle du partenaire.",
    type: "Association",
    domaine: "Médiation et écoute",
    lieu: "Rumonge",
    apport: "Co-anime des ciné-débats.",
    depuis: "2026",
    site: "https://partenaire7.exemple.test",
    email: "contact@partenaire7.exemple.test",
    photo: "assets/img/partenaires/partenaire-07.jpg"
  },
  {
    demo: true,
    nom: "Association Exemple Aurore",
    bio: "Présentation d'exemple : Association Exemple Aurore intervient dans le domaine « soutien aux femmes » à Kayanza. À remplacer par la présentation réelle du partenaire.",
    type: "Association",
    domaine: "Soutien aux femmes",
    lieu: "Kayanza",
    apport: "Oriente vers les services d'écoute.",
    depuis: "2026",
    site: "https://partenaire8.exemple.test",
    email: "contact@partenaire8.exemple.test",
    photo: "assets/img/partenaires/partenaire-08.jpg"
  },
  {
    demo: true,
    nom: "Organisation Exemple Liens",
    bio: "Présentation d'exemple : Organisation Exemple Liens intervient dans le domaine « cohésion sociale » à Makamba. À remplacer par la présentation réelle du partenaire.",
    type: "Organisation",
    domaine: "Cohésion sociale",
    lieu: "Makamba",
    apport: "Appuie les rencontres communautaires.",
    depuis: "2026",
    site: "https://partenaire9.exemple.test",
    email: "contact@partenaire9.exemple.test",
    photo: "assets/img/partenaires/partenaire-09.jpg"
  },
  {
    demo: true,
    nom: "Institut Exemple Boussole",
    bio: "Présentation d'exemple : Institut Exemple Boussole intervient dans le domaine « orientation scolaire et professionnelle » à Bujumbura. À remplacer par la présentation réelle du partenaire.",
    type: "Institution",
    domaine: "Orientation scolaire et professionnelle",
    lieu: "Bujumbura",
    apport: "Accueille les conférences.",
    depuis: "2026",
    site: "https://partenaire10.exemple.test",
    email: "contact@partenaire10.exemple.test",
    photo: "assets/img/partenaires/partenaire-10.jpg"
  }
];
