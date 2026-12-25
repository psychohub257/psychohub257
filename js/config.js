/*
  PSYCHO HUB — Configuration du site
  --------------------------------------------------------------
  TOUTES les coordonnées réelles, clés et identifiants de service
  à renseigner avant la mise en ligne sont centralisés ICI.
  Rien n'est inventé : tant qu'un champ reste vide (""), la
  fonctionnalité correspondante s'affiche comme non configurée
  plutôt que de simuler un fonctionnement réel.

  Voir le README.md et docs/A-PERSONNALISER.md pour le détail de
  chaque champ.
*/
const PH_CONFIG = {

  // --- Identité / "profil" de la plateforme ---
  // Pour renommer la plateforme ou changer son logo, modifiez UNIQUEMENT
  // les champs ci-dessous : le nom et l'accroche sont repris automatiquement
  // dans l'en-tête et le pied de page de TOUTES les pages (via assets/js/partials.js).
  // Seuls les textes éditoriaux rédigés en toutes lettres dans les pages
  // (ex. le titre de la page d'accueil, les paragraphes de a-propos.html)
  // devront être adaptés séparément si le nom change — voir
  // docs/A-PERSONNALISER.md, section 1.
  PROFIL: {
    NOM_PARTIE_1: "PSYCHO",   // première partie du nom, affichée en couleur neutre
    NOM_PARTIE_2: "HUB",      // seconde partie, affichée dans la couleur d'accent
    ACCROCHE: "La plateforme dédiée à la promotion de la psychologie au Burundi.",
    // Chemin vers un logo personnalisé (image), ex. "assets/img/favicon.svg".
    // Laissez vide pour conserver le pictogramme original fourni par défaut.
    LOGO_IMG: "assets/img/favicon.svg",
  },

  // --- Coordonnées officielles de contact (section 4.5 / 5) ---
  // Laissez vide tant que l'information n'est pas confirmée par le responsable du projet.
  EMAIL_RECEPTION: "dephaokagoma@gmail.com",        // ex : "contact@psychohub.bi"
  TELEPHONE_APPEL: "+25769998549",        // ex : "+25722000000" (format international, sans espaces)
  WHATSAPP_NUMERO: "25769998549",        // ex : "25779000000" (sans le signe +, sans espaces)
  FACEBOOK_URL: "https://www.facebook.com/profile.php?id=100079368717163",           // ex : "https://facebook.com/psychohub"
  SITE_ADRESSE_POSTALE: "",   // laissé vide : aucune adresse physique n'a été fournie

  // --- Service d'envoi réel du formulaire de contact (canal e-mail) ---
  // Ce site est statique (aucun serveur). La solution recommandée et
  // compatible avec un hébergement 100% statique est EmailJS
  // (https://www.emailjs.com/) : créez un compte gratuit, un "service"
  // (ex. Gmail) et un "template", puis renseignez les 3 identifiants
  // ci-dessous. Tant qu'ils sont vides, le formulaire affiche clairement
  // un message "service non configuré" et n'envoie RIEN — il ne simule
  // jamais un envoi réussi.
  EMAILJS_SERVICE_ID: "service_xxxxxxxx",
  EMAILJS_TEMPLATE_ID: "template_xxxxxxx",
  EMAILJS_PUBLIC_KEY: "Votre_cle_publique",

  // --- Sécurité / urgence (section 5) ---
  // Numéro(s) d'urgence locaux réels, à faire valider par un responsable
  // avant toute mise en ligne. Laissé vide : aucun numéro n'est inventé.
  NUMERO_URGENCE: "+257 69 998 549",

  // --- Politique de confidentialité : responsable du traitement ---
  RESPONSABLE_TRAITEMENT_NOM: "Coordination PSYCHO HUB",   // ex : "Coordination PSYCHO HUB"
  RESPONSABLE_TRAITEMENT_EMAIL: "dephaokagoma@gmail.com", // ex : "donnees@psychohub.bi"

  // --- TRADUCTION (sélecteur de langue EN / Ikirundi / Ikinyarwanda / Kiswahili) ----------
  // À PERSONNALISER. Voir tools/traduction-proxy/README.md (déploiement en 10 min).
  // TRADUCTION_URL : adresse du relais sécurisé (Cloudflare Worker) qui appelle l'API
  //   officielle Google Cloud Translation. Laissé vide (et sans clé) : le site utilise le service gratuit NON OFFICIEL
  //   de Google Traduction, sans garantie de disponibilité. Configurez A ou B en production.
  // Deux façons de brancher la traduction (choisir UNE seule, la plus simple est la B) :
  //  B) TRADUCTION_CLE_GOOGLE : votre clé API Google Cloud Translation, restreinte à l'adresse
  //     de votre site (« Restrictions relatives aux sites Web ») ET à l'API Cloud Translation.
  //     Aucun serveur à installer. Ajoutez un budget/quota d'alerte dans Google Cloud.
  TRADUCTION_CLE_GOOGLE: "",   // ex : "AIzaSy..."
  //  A) TRADUCTION_URL : relais Cloudflare (tools/traduction-proxy) : la clé reste secrète
  //     et les traductions sont mises en cache pour tous les visiteurs (moins coûteux).
  TRADUCTION_URL: "",   // ex : "https://psychohub-traduction.votrecompte.workers.dev"
  // Termes à ne JAMAIS traduire (noms propres, marque, sigles).
  TRADUCTION_TERMES_PROTEGES: ["PSYCHO HUB", "Psycho Hub", "WhatsApp", "Facebook", "Instagram", "TikTok", "YouTube", "LinkedIn", "Gmail", "Google Maps"],
  // Corrections manuelles prioritaires sur la traduction automatique :
  // texte français EXACT → traduction voulue (à faire relire par un locuteur natif, surtout le kirundi).
  TRADUCTIONS_FORCEES: {
    en: { /* "Texte français": "English text" */ },
    rn: { /* "Texte français": "Inyandiko mu kirundi" */ },
    rw: { /* "Texte français": "Inyandiko mu Kinyarwanda" */ },
    sw: { /* "Texte français": "Maandishi ya Kiswahili" */ },
  },

  // --- Réseaux sociaux et moyens de communication (pied de page) ---------
  // À PERSONNALISER : collez ici l'adresse COMPLÈTE de chaque page officielle
  // (ex. "https://www.tiktok.com/@psychohub"). Les icônes WhatsApp, Gmail et
  // Appel utilisent automatiquement WHATSAPP_NUMERO, EMAIL_RECEPTION et
  // TELEPHONE_APPEL renseignés plus haut ; Facebook reprend FACEBOOK_URL si
  // RESEAUX.facebook est vide.
  // Tant qu'une adresse reste vide (""), l'icône renvoie vers la page Contact
  // du site (aucun lien cassé) ; dès qu'elle est renseignée, elle ouvre le bon canal.
  RESEAUX: {
    facebook: "https://www.facebook.com/profile.php?id=100079368717163",   // ex : "https://facebook.com/psychohub"
    linkedin: "",   // ex : "https://www.linkedin.com/company/psychohub"
    tiktok: "",     // ex : "https://www.tiktok.com/@psychohub"
    youtube: "https://www.youtube.com/@dephaokagoma",    // ex : "https://www.youtube.com/@psychohub"
    instagram: "",  // ex : "https://www.instagram.com/psychohub"
  },
};
