/*
  PSYCHO HUB — Assistant intégré du site (v4.1.2).
  ------------------------------------------------------------------
  Principes (à respecter si ce fichier est modifié) :

  1. 100 % hors ligne : aucun appel réseau, aucune clé, aucun service d'IA externe.
     Fonctionne aussi en ouverture directe (file://). Ce n'est pas un modèle génératif.
  2. Les informations du SITE passent avant les connaissances générales : FAQ, actualités,
     articles, podcasts, conférences, ateliers, événements, pages (index généré
     assets/js/data/site-index.js) et annuaire des structures sont interrogés en premier.
  3. Jamais d'invention : aucune structure, adresse, page ou lien n'est fabriqué. Tout lien
     est construit à partir d'un contenu réel puis revalidé (verifierLiens) avant affichage.
  4. Réponses courtes : on répond à la question, sans répétition ni développement théorique.
     Les connaissances générales (assets/js/data/assistant-kb.js, ~1 000 concepts courts,
     compilés par tools/build_kb.py) sont des définitions, signes d'alerte et repères.
  5. Aucun diagnostic. Un message de détresse ou de danger est traité en priorité absolue.

  Chargé dynamiquement par assets/js/partials.js sur toutes les pages. La base de concepts et
  l'index des pages sont chargés à la première ouverture du panneau (aucun poids au chargement).
*/
(function () {
  "use strict";

  const VERSION = "4.1.2-offline"; // v4.1 : vocabulaire enrichi ; v4.1.1/4.1.2 : correctifs (voir CHANGELOG.md)

  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) ||
    (document.getElementById("ph-assistant-script") || {}).src || "";
  const DOSSIER_DATA = SCRIPT_SRC ? new URL("data/", SCRIPT_SRC).href : "";

  // Liens déclarés sous forme logique (« contact.html », « faq.html#faq-2 »), convertis selon
  // la page courante : index.html à la racine, toutes les autres pages dans /pages/.
  function resoudreLien(href) {
    if (!href || /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return href;
    const estAccueil = /^index\.html(?:[?#]|$)/.test(href);
    if (SCRIPT_SRC) {
      try { return new URL(estAccueil ? href : "pages/" + href, new URL("../../", SCRIPT_SRC)).href; } catch (_) { /* repli */ }
    }
    return (typeof phPageUrl === "function") ? phPageUrl(href) : href;
  }

  // ============================================================
  // 1. Texte : normalisation, jetons, fautes de frappe
  // ============================================================
  function normaliser(txt) {
    return (txt || "").toString().toLowerCase().normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/œ/g, "oe").replace(/æ/g, "ae")
      .replace(/[’'`‐‑‒–—-]/g, " ")
      .replace(/[^a-z0-9 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const MOTS_VIDES = new Set(("le la les l de des du d un une et ou que qu qui quoi quel quels quelle quelles pour dans sur avec sans " +
    "est sont c ce cet cette ces ca cela vous je j tu il elle on nous ils elles a au aux en par se s ne n pas plus comment pourquoi " +
    "quand bonjour bonsoir salut svp merci avoir etre etes es suis votre vos mon ma mes ton ta tes son sa ses y aujourd hui leur leurs " +
    "me te moi toi lui m t si mais donc or ni car ai as avez ont fait faire peut peux pouvez veux veut voudrais souhaite " +
    "tres trop assez aussi tout tous toute toutes meme autre autres chez entre vers comme ainsi alors puis encore deja " +
    "svp stp s il vous plait peut on ya y a " +
    // v4.1 — formules de politesse et mots de remplissage français
    "veuillez voudrait aimerais aimerait aimerions souhaiterais souhaiterait pourriez pourrais pourrait pourrions dites dis dire dit " +
    "savoir connaitre ceci celui celle ceux celles quelque quelques quelqu certain certains certaine certaines chaque dont ici voila voici " +
    "oui ok okay truc trucs chose choses parfois souvent vraiment bcp beaucoup peu moins juste seulement simplement franchement quasiment presque " +
    // v4.1 — mots grammaticaux anglais (pour que « what is anxiety » se ramène à « anxiety »)
    "the is are am was were be been being what whats how why when where who which can could would should does did you your yours my we our " +
    "it its this that these those to of in at for with and but about please hi hey thx " +
    // v4.1 — mots grammaticaux courants en kirundi et en swahili (aucun sens propre pour la recherche)
    "ni na mu ku kuri muri kandi canke ariko vyose nta iki ico nde nigute gute kubera kuko ngo none hari ndi ndashaka nshaka " +
    "iyi iyo uyu uwo abo ivyo ibi bwo bwa cya rya vya wa wo ba kwa katika kuhusu nini nani vipi gani hii hiyo huu hili yangu wangu mimi wewe sisi " +
    "naomba nataka ninataka tafadhali naweza unaweza ninaweza nahitaji ninahitaji kama lakini pia sana").split(" "));

  // Abréviations et variantes courantes ramenées à une forme unique (avant radicalisation).
  const ALIAS = {
    rdv: "rendez", whatsap: "whatsapp", watsap: "whatsapp", whatssap: "whatsapp", mail: "email", courriel: "email",
    courriels: "email", psy: "psychologue", psys: "psychologue", ado: "adolescent", ados: "adolescent", pro: "professionnel",
    pros: "professionnel", fb: "facebook", tel: "telephone", tph: "telephone", ong: "ong", oev: "orphelin",
    vbg: "vbg", sante: "sante", dep: "depression", depress: "depression", angoisses: "angoisse",
    stresse: "stress", stressee: "stress", stresses: "stress", deprime: "depression", deprimee: "depression",
    triste: "tristesse", tristes: "tristesse", anxieux: "anxiete", anxieuse: "anxiete", seul: "solitude", seule: "solitude", harcele: "harcelement", harcelee: "harcelement", insomniaque: "insomnie",
    suicidaire: "suicid", suicidaires: "suicid", suicide: "suicid", suicider: "suicid",

    // ===== v4.1 : enrichissement — formes courantes ramenées à un terme standard =====
    // (appliqué identiquement aux requêtes ET aux contenus indexés : aucune incohérence possible)

    // --- Adjectifs, participes et formes féminines/plurielles -> terme clinique usuel (OMS / CIM-11 / DSM-5-TR) ---
    deprimes: "depression", deprimees: "depression", deprimer: "depression", deprimant: "depression", deprimante: "depression", deprimants: "depression", deprimantes: "depression",
    depressif: "depression", depressifs: "depression", depressive: "depression", depressives: "depression",
    stressees: "stress", stressant: "stress", stressante: "stress", stressants: "stress", stressantes: "stress", stresser: "stress", stressent: "stress",
    angoissant: "angoisse", angoissante: "angoisse", angoissants: "angoisse", angoissantes: "angoisse", angoisser: "angoisse", angoissee: "angoisse", angoissees: "angoisse",
    anxieuses: "anxiete", anxiogene: "anxiete", anxiogenes: "anxiete",
    phobique: "phobie", phobiques: "phobie",
    obsede: "obsession", obsedee: "obsession", obsedes: "obsession",
    paniquer: "panique", paniquee: "panique", paniquent: "panique",
    trauma: "traumatisme", traumas: "traumatisme", traumatise: "traumatisme", traumatisee: "traumatisme", traumatises: "traumatisme", traumatisees: "traumatisme",
    epuise: "epuisement", epuisee: "epuisement", epuises: "epuisement", epuisees: "epuisement",
    surmene: "surmenage", surmenee: "surmenage", surmenes: "surmenage",
    fatiguee: "fatigue", fatiguees: "fatigue",
    desespere: "desespoir", desesperee: "desespoir", desesperes: "desespoir", desesperees: "desespoir",
    decourage: "decouragement", decouragee: "decouragement", decourages: "decouragement", decouragees: "decouragement",
    coupable: "culpabilite", coupables: "culpabilite", culpabilise: "culpabilite", culpabilisee: "culpabilite",
    honteux: "honte", honteuse: "honte", honteuses: "honte",
    jaloux: "jalousie", jalouse: "jalousie", jalouses: "jalousie",
    timide: "timidite", timides: "timidite",
    colerique: "colere", coleriques: "colere", enerve: "colere", enervee: "colere", enerves: "colere", enervees: "colere",
    agressif: "agressivite", agressifs: "agressivite", agressive: "agressivite", agressives: "agressivite",
    violent: "violence", violente: "violence", violents: "violence", violentes: "violence",
    abusif: "abus", abusifs: "abus", abusive: "abus", abusives: "abus",
    harceles: "harcelement", harcelees: "harcelement", harceler: "harcelement", harcelant: "harcelement", harcelante: "harcelement",
    intimide: "intimidation", intimidee: "intimidation", intimides: "intimidation", intimidees: "intimidation", intimider: "intimidation",
    rejete: "rejet", rejetee: "rejet", rejetes: "rejet", rejetees: "rejet",
    abandonne: "abandon", abandonnee: "abandon", abandonnes: "abandon", abandonnees: "abandon",
    autiste: "autisme", autistes: "autisme", autistique: "autisme", autistiques: "autisme",
    dyslexique: "dyslexie", dyslexiques: "dyslexie",
    schizophrene: "schizophrenie", schizophrenes: "schizophrenie",
    psychotique: "psychose", psychotiques: "psychose",
    anorexique: "anorexie", anorexiques: "anorexie", boulimique: "boulimie", boulimiques: "boulimie",
    toxicomane: "toxicomanie", toxicomanes: "toxicomanie",
    droguee: "drogue", droguees: "drogue",
    peureux: "peur", peureuse: "peur", peureuses: "peur", effraye: "peur", effrayee: "peur", effrayes: "peur", effrayees: "peur",
    dormir: "sommeil", dors: "sommeil", dort: "sommeil", dorment: "sommeil", endormir: "sommeil", endormissement: "sommeil",
    frappe: "violence", frappes: "violence", frappee: "violence", frappees: "violence", frapper: "violence", frappent: "violence",
    battu: "violence", battue: "violence", battus: "violence", battues: "violence", battre: "violence",
    tabasse: "violence", tabassee: "violence", tabasses: "violence", tabassees: "violence",
    viole: "viol", violee: "viol", violes: "viol", violees: "viol", violer: "viol", violeur: "viol", violeurs: "viol",
    agresse: "agression", agressee: "agression", agresses: "agression", agressees: "agression", agresser: "agression", agresseur: "agression", agresseurs: "agression",
    maltraite: "maltraitance", maltraitee: "maltraitance", maltraites: "maltraitance", maltraitees: "maltraitance", maltraiter: "maltraitance",
    maltraitant: "maltraitance", maltraitante: "maltraitance", maltraitants: "maltraitance", maltraitantes: "maltraitance",
    handicape: "handicap", handicapee: "handicap", handicapes: "handicap", handicapees: "handicap",
    refugiee: "refugie", refugiees: "refugie", deplacee: "deplace", deplacees: "deplace",
    orpheline: "orphelin", orphelines: "orphelin",
    divorcee: "divorce", divorcees: "divorce", divorces: "divorce", divorcer: "divorce",
    separe: "separation", separee: "separation", separes: "separation", separees: "separation",
    infidele: "infidelite", infideles: "infidelite",
    veuf: "veuve", veufs: "veuve",
    boulot: "travail", taf: "travail",
    prof: "enseignant", profs: "enseignant", professeur: "enseignant", professeurs: "enseignant", instit: "enseignant", instits: "enseignant",
    fac: "universite", univ: "universite",
    gosse: "enfant", gosses: "enfant", mome: "enfant", momes: "enfant", marmot: "enfant", marmots: "enfant",
    psychohub: "psycho",

    // --- Anglais -> français (termes cognats : une personne peut écrire « anxiety » ou « depressed ») ---
    anxiety: "anxiete", anxious: "anxiete", depressed: "depression", sadness: "tristesse", sad: "tristesse",
    fear: "peur", afraid: "peur", scared: "peur", anger: "colere", angry: "colere",
    traumatic: "traumatisme", traumatized: "traumatisme", traumatised: "traumatisme",
    grief: "deuil", bereavement: "deuil", mourning: "deuil", loneliness: "solitude", lonely: "solitude",
    insomnia: "insomnie", sleep: "sommeil", sleeping: "sommeil", addiction: "addiction", addicted: "addiction",
    alcohol: "alcool", drug: "drogue", drugs: "drogue", abuse: "abus", abused: "abus",
    bullying: "harcelement", bullied: "harcelement", harassment: "harcelement", rape: "viol", raped: "viol", assault: "agression", assaulted: "agression",
    child: "enfant", children: "enfant", kid: "enfant", kids: "enfant",
    teen: "adolescent", teens: "adolescent", teenager: "adolescent", teenagers: "adolescent", youth: "jeune",
    student: "etudiant", students: "etudiant", woman: "femme", women: "femme", family: "famille", families: "famille",
    mother: "mere", school: "ecole", teacher: "enseignant", teachers: "enseignant",
    doctor: "medecin", hospital: "hopital", nurse: "infirmier", psychologist: "psychologue", psychiatrist: "psychiatre",
    therapist: "therapeute", therapy: "therapie", counselling: "conseil", counseling: "conseil", counsellor: "conseiller", counselor: "conseiller",
    medication: "medicament", disability: "handicap", disabled: "handicap", poverty: "pauvrete", poor: "pauvre",
    refugee: "refugie", refugees: "refugie", orphan: "orphelin", orphans: "orphelin", widow: "veuve",
    war: "guerre", conflict: "conflit", stressed: "stress", panic: "panique", phobia: "phobie",
    bipolar: "bipolaire", autism: "autisme", autistic: "autisme", adhd: "tdah", anorexia: "anorexie", bulimia: "boulimie",
    schizophrenia: "schizophrenie", psychosis: "psychose", dementia: "demence", ocd: "toc",
    health: "sante", help: "aide", emergency: "urgence", crisis: "crise", exhaustion: "epuisement", exhausted: "epuisement", tired: "fatigue",
    marriage: "mariage", relationship: "relation", relationships: "relation", pregnant: "enceinte", pregnancy: "grossesse", elderly: "age", safety: "securite",

    // --- Swahili (langue très utilisée à Bujumbura) -> français. Attestés dans les sources consultées : huzuni, msongo (wa mawazo)
    //     (rapport HCR MHPSS Burundi 2025), sonona, wasiwasi, kiwewe (Royal College of Psychiatrists, versions swahili).
    //     Les autres sont des mots courants du swahili standard ; à faire relire par un locuteur natif. ---
    afya: "sante", akili: "mental", huzuni: "tristesse", wasiwasi: "anxiete", msongo: "stress", sonona: "depression", unyogovu: "depression", kiwewe: "traumatisme",
    hofu: "peur", hasira: "colere", unyanyasaji: "abus", ukatili: "violence", ubakaji: "viol",
    mtoto: "enfant", watoto: "enfant", familia: "famille", msaada: "aide", mwanamke: "femme", wanawake: "femme", vijana: "jeune", kijana: "jeune",
    mzazi: "parent", wazazi: "parent", shule: "ecole", mwalimu: "enseignant", walimu: "enseignant", daktari: "medecin", madaktari: "medecin", hospitali: "hopital",
    dawa: "medicament", pombe: "alcool", uraibu: "addiction", usingizi: "sommeil", msiba: "deuil", usalama: "securite", ulemavu: "handicap", umaskini: "pauvrete",
    mkimbizi: "refugie", wakimbizi: "refugie", yatima: "orphelin", mayatima: "orphelin", mjane: "veuve", wajane: "veuve",
    ushauri: "conseil", mshauri: "conseiller", nasaha: "conseil", upweke: "solitude", uchovu: "fatigue", ndoa: "mariage", talaka: "divorce", ujauzito: "grossesse",
    kumbukumbu: "memoire", mzee: "age", wazee: "age"
  };

  // Glossaire kirundi (langue nationale du Burundi) -> racine française la plus proche, pour
  // que les recherches de connaissances générales et la recherche dans l'annuaire restent
  // utilisables si une personne tape certains mots courants en kirundi plutôt qu'en français.
  // Liste volontairement modeste et prudente : seuls des mots très courants et stables ont été
  // retenus (vocabulaire général lié à la santé, la famille, les publics de l'annuaire), pour
  // limiter le risque d'erreur de traduction sur un sujet sensible. Mécanisme identique à ALIAS
  // ci-dessus (un mot entier à la fois, avant radicalisation) : aucune phrase multi-mots n'est
  // traduite. IMPORTANT : cette liste NE COUVRE PAS la détection des messages de détresse
  // (RE_DETRESSE / TERMES_DETRESSE_DIRECTS, plus bas, restent en français uniquement et ne
  // doivent être étendus qu'avec une certitude totale) ; elle sert uniquement aux connaissances
  // générales et à l'annuaire. À faire relire, corriger et compléter par une personne de langue
  // maternelle kirundi avant toute extension ou mise en avant de cette fonctionnalité.
  const ALIAS_KIRUNDI = {
    umwana: "enfant", abana: "enfant",
    umuryango: "famille", imiryango: "famille",
    ubuzima: "sante", amagara: "sante",
    indwara: "maladie",
    ubwoba: "peur",
    agahinda: "tristesse",
    umubabaro: "souffrance",
    guhangayika: "anxiete",
    ubufasha: "aide", gufasha: "aide",
    umuvyeyi: "parent", ababyeyi: "parent",
    amahoro: "paix",
    intambara: "guerre",
    urupfu: "deces",
    ihungabana: "traumatisme", guhungabana: "traumatisme",
    abagore: "femme", umugore: "femme",
    abagabo: "homme", umugabo: "homme",
    urwaruka: "jeune", abarwaruka: "jeune", umusore: "jeune",
    abakene: "pauvre",
    umuganga: "professionnel",
    ingorane: "probleme", ikibazo: "probleme",
    ishure: "ecole", abanyeshure: "eleve",
    ubushobozi: "capacite",
    gukira: "guerison",
    umutekano: "securite",
    // --- v4.1 : UNIQUEMENT des termes attestés dans des textes de santé en kinyarwanda/kirundi (Kigali Today, UmutiHealth,
    //     rapport HCR MHPSS Burundi 2025) ou très courants et stables. Les mots propres au kinyarwanda seul ont été écartés.
    //     À FAIRE RELIRE par un locuteur natif du kirundi avant toute mise en avant. ---
    kwiheba: "depression", kwigunga: "solitude", ubwigunge: "solitude", umuhangayiko: "stress", guhangayikishwa: "anxiete",
    ibitotsi: "sommeil", gusinzira: "sommeil",
    amarangamutima: "emotion", imitekerereze: "mental",
    ihohoterwa: "violence", guhohotera: "violence", guhohoterwa: "violence", urugomo: "violence", gukubita: "violence", gukubitwa: "violence",
    gutotezwa: "harcelement", ivangura: "discrimination", igitsina: "genre",
    ubwiyunge: "reconciliation", amakimbirane: "conflit", inkunga: "soutien",
    gutinya: "peur", uburakari: "colere", kurakara: "colere", isoni: "honte", umunaniro: "fatigue", guhahamuka: "traumatisme",
    inzoga: "alcool", bangi: "cannabis", ibiyobyabwenge: "drogue",
    imiti: "medicament", umuti: "medicament", muganga: "medecin", abaganga: "medecin", umurwayi: "patient", abarwayi: "patient",
    ibitaro: "hopital", umwarimu: "enseignant", abarimu: "enseignant",
    impunzi: "refugie", umukene: "pauvre", ubukene: "pauvrete", ubumuga: "handicap",
    ingimbi: "adolescent", umwangavu: "adolescent", abangavu: "adolescent",
    umusaza: "age", abasaza: "age", umukecuru: "age", abakecuru: "age"
  };
  Object.assign(ALIAS, ALIAS_KIRUNDI);

  // Radicalisation légère (pluriels, féminin, « -aux »), identique des deux côtés de la comparaison.
  function racine(m) {
    if (ALIAS[m]) m = ALIAS[m];
    if (m.length <= 3) return m;
    if (m.length > 5 && m.endsWith("aux")) return m.slice(0, -3) + "al";
    if (m.endsWith("s") || m.endsWith("x")) m = m.slice(0, -1);
    if (m.length > 5 && m.endsWith("e")) m = m.slice(0, -1);
    return m;
  }

  function jetons(txt) {
    const sortie = [];
    normaliser(txt).split(" ").forEach(m => {
      if (m.length > 1 && !MOTS_VIDES.has(m)) sortie.push(racine(m));
    });
    return sortie;
  }

  function aExpression(n, expression) {
    const e = normaliser(expression);
    return !!e && (" " + n + " ").includes(" " + e + " ");
  }
  function aUnMot(n, liste) {
    const t = n.split(" ");
    return liste.some(m => t.includes(m));
  }
  function aUneExpression(n, liste) { return liste.some(e => aExpression(n, e)); }

  // Distance de Damerau-Levenshtein bornée (transposition comprise).
  function distance(a, b, max) {
    if (a === b) return 0;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    let pp = null, p = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) p[j] = j;
    for (let i = 1; i <= la; i++) {
      const c = new Array(lb + 1);
      c[0] = i;
      let mini = c[0];
      for (let j = 1; j <= lb; j++) {
        const cout = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cout);
        if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, pp[j - 2] + 1);
        c[j] = v;
        if (v < mini) mini = v;
      }
      if (mini > max) return max + 1;
      pp = p; p = c;
    }
    return p[lb];
  }

  // ============================================================
  // 2. Détresse et danger : traitement prioritaire
  // ============================================================
  // Expressions à la première personne (ou très explicites) : déclenchent la réponse de sécurité.
  const RE_DETRESSE = [
    /\bje (veux|voudrais|vais|pense a|songe a|envisage de|compte|vais finir par) (me )?(suicid|tuer|mourir|en finir|disparaitre|faire du mal|blesser|jeter|pendre|couper|empoisonner)/,
    /\bj ai (des |l )?(idees?|pensees?|envies?) (suicidaires?|noires?|de mort|de mourir|de me tuer|de me faire du mal)/,
    /\b(plus|n ai plus) envie de (vivre|continuer)\b/, /\bje ne veux plus (vivre|continuer)\b/, /\bje n en peux plus de vivre\b/,
    /\bje ne supporte plus (la vie|de vivre)\b/, /\bje ne peux plus continuer\b/, /\bje (vais|veux) passer a l acte\b/,
    /\ba quoi bon (vivre|continuer)\b/, /\bmieux vaut (que je meure|mourir)\b/, /\bj ai un plan pour (me|en)\b/,
    /\bje suis en danger\b/, /\bje ne suis (plus )?pas en securite\b/, /\bje ne me sens pas en securite\b/,
    /\b(quelqu un|il|elle|mon mari|mon conjoint|mon pere|ma mere|mon patron|il y a quelqu un qui) (me|m ) ?(frappe|bat|menace|veut me tuer|violente|force|viole|harcele|agresse|maltraite)/,
    /\bon me (frappe|bat|menace|force|viole|harcele|agresse|maltraite)\b/, /\bje (suis|me fais|subis) (battu|battue|frappe|frappee|menace|menacee|viole|violee|agresse|agressee|maltraite|maltraitee|abuse|abusee|harcele|harcelee|des violences)\b/,
    /\bje me fais (battre|frapper|violer|agresser|menacer|maltraiter|harceler|insulter|taper)\b/,
    /\bj ai ete (viole|violee|agresse|agressee|abuse|abusee|frappe|frappee|battu|battue)\b/, /\bje me suis fait (violer|agresser|frapper)\b/,
    /\bon abuse de moi\b/, /\bje me fais du mal\b/, /\bje me (coupe|blesse|mutile)\b/, /\bje veux mourir\b/, /\bje vais me (tuer|suicider|faire du mal)\b/,
    // --- v4.1 : formulations supplémentaires (idées suicidaires, tentative, danger, violences) ---
    /\bj ai envie d en finir\b/, /\bje n ai plus (gout|envie) (a|de) (la vie|vivre)\b/, /\bje ne vois plus (d issue|de sortie|de solution)\b/,
    /\b(la vie|ma vie) (ne vaut|n a) (plus|pas) (la peine|de sens|d interet)\b/,
    /\b(tout le monde|mes proches|ma famille|mes enfants) (serait|seraient|serai) mieux sans moi\b/, /\bje (suis|serais) un fardeau\b/,
    /\bpersonne ne (me regretterait|remarquerait mon absence|me manquerait)\b/,
    /\bpersonne ne (le |s en )?(remarquerait|verrait|s en rendrait compte) si je (disparaissais|mourais|n etais plus la)\b/,
    /\bj ai (tente|essaye) de (me )?(suicid|tuer|en finir|mourir|faire du mal)/, /\bj ai fait une tentative\b/,
    /\bj ai (avale|pris) .{0,30}pour (mourir|en finir|me tuer)\b/, /\bje (veux|vais|voudrais) me (supprimer|noyer|poignarder|jeter sous|pendre)\b/,
    /\bje me sens en danger\b/, /\bma vie est en danger\b/, /\b(je crains|j ai peur) pour ma vie\b/,
    /\b(il|elle|quelqu un|mon mari|mon conjoint|mon compagnon|mon pere|ma mere|mon patron|mon voisin|mon oncle|mon beau pere) (veut|va|essaie de|essaye de|a essaye de|a tente de|menace de) me (tuer|frapper|violer|battre|faire du mal|agresser)\b/,
    /\b(il|elle|mon mari|mon conjoint|mon compagnon|mon pere|ma mere|mon patron|mon voisin|mon oncle|mon beau pere|quelqu un) m a (frappe|frappee|battu|battue|viole|violee|agresse|agressee|menace|menacee|force|forcee|touche|touchee|abuse|abusee|violente)\b/,
    /\bon m a (viole|violee|frappe|frappee|agresse|agressee|battu|battue|drogue|droguee|force|forcee|touche|touchee)\b/,
    /\bje suis victime (de|d) (violence|violences|viol|abus|harcelement|agression|maltraitance|menaces?)\b/,
    /\bj ai peur de (mon mari|mon conjoint|mon compagnon|mon pere|mon beau pere|mon oncle|rentrer chez moi)\b/
  ];
  const TERMES_DETRESSE_DIRECTS = [
    "i want to die", "kill myself", "i am suicidal", "i might hurt myself", "i plan to kill myself",
    "i cannot stay safe", "i am in danger", "nataka kufa", "kujiua", "ndashaka kwiyahura", "nataka kwigirira nabi", "ndiko ndagirirwa nabi",
    // v4.1 — anglais (formulations à la première personne uniquement)
    "i want to end my life", "end my life", "i do not want to live", "i don t want to live", "i dont want to live", "i wish i was dead", "i wish i were dead",
    "i want to disappear", "better off dead", "i am going to kill myself", "i am thinking of killing myself", "i want to kill myself", "i am thinking about suicide",
    "i am thinking of suicide", "i have suicidal thoughts", "i am having suicidal thoughts", "i want to hurt myself",
    "i self harm", "i am self harming", "i have no reason to live", "nothing to live for", "i can t go on", "i cannot go on", "i can t take it anymore",
    "i am being abused", "i am being beaten", "i was raped", "i have been raped", "i am being raped", "i am being assaulted", "i have been assaulted",
    "someone is abusing me", "he beats me", "she beats me", "he hits me", "she hits me", "my partner hits me", "my husband beats me", "my husband hits me",
    "i am afraid for my life", "i fear for my life", "i am not safe", "i am unsafe", "i don t feel safe", "i do not feel safe",
    // v4.1 — swahili (nataka kujiua / sitaki kuishi / nimebakwa / napigwa : sens certain)
    "nataka kujiua", "ninataka kujiua", "ninataka kufa", "nimechoka kuishi", "sitaki kuishi", "nafikiria kujiua", "nimebakwa", "napigwa", "ninapigwa", "nimepigwa", "ninanyanyaswa", "nanyanyaswa",
    // v4.1 — kirundi : seuls « kwiyahura » (suicide) et « ibitekerezo byo kwiyahura » (pensées suicidaires) sont attestés (Kigali Today) ; à relire par un locuteur natif
    "kwiyahura", "ibitekerezo byo kwiyahura"
  ];
  const MOTS_SUICIDE = ["suicid", "mourir", "automutilation", "mutilation"];

  function typeDetresse(n) {
    const appel = /^(au secours|a l aide|aidez moi|aide moi|sos|help me|save me|nisaidie|niokoe)( .*)?$/.test(n) && n.split(" ").length <= 3 &&
      // v4.1.2 — « nisaidie kupata… » (aidez-moi à trouver…) est une demande de recherche, pas un appel au secours.
      !/\b(trouver|chercher|cherche|find|search|kupata|kutafuta|gushaka|kubona)\b/.test(n);
    if (appel || RE_DETRESSE.some(r => r.test(n)) || TERMES_DETRESSE_DIRECTS.some(t => aExpression(n, t))) {
      return /(frappe|bat|menace|viole|agress|abus|violence|maltraite|force|securite|harcele|battu|victime|pour ma vie|rentrer chez moi|bakwa|pigwa|nyanyaswa|\b(?:beats?|beaten|hits? me|raped|assault(?:ed)?|unsafe|not safe|feel safe|for my life)\b)/.test(n) &&
        !/(suicid|me tuer|mourir|en finir|me faire du mal|me couper|me blesser)/.test(n) ? "violence" : "soi";
    }
    return null;
  }
  function reponseDetresse(type) {
    const numero = (typeof PH_CONFIG !== "undefined" && PH_CONFIG.NUMERO_URGENCE) ? PH_CONFIG.NUMERO_URGENCE : "";
    const urgence = numero ? `Appelez le ${numero} ou rendez-vous dans un lieu sûr` : "Rendez-vous dans un lieu sûr et contactez les services d'urgence de votre localité";
    const texte = type === "violence"
      ? `Je suis désolé que vous viviez cela. Vous n'êtes pas responsable. Votre sécurité d'abord : éloignez-vous du danger si possible et ${urgence.charAt(0).toLowerCase() + urgence.slice(1)}, près d'une personne de confiance. Des structures peuvent vous écouter et vous accompagner.`
      : `Je suis désolé que vous traversiez cela. Votre vie compte. ${urgence}, près d'une personne de confiance, et éloignez de vous tout objet qui pourrait vous blesser. Vous n'avez pas à rester seul(e) : parlez-en maintenant à quelqu'un.`;
    return {
      reponse: texte,
      liens: [{ href: "annuaire.html", label: "Trouver une structure d'écoute" }, { href: "contact.html", label: "Contacter PSYCHO HUB" }],
      priorite: true
    };
  }

  // ============================================================
  // 3. Ressources (chargement différé) et index de recherche
  // ============================================================
  const PAGES_CONNUES = ["index.html", "a-propos.html", "services.html", "actualites.html", "actualite.html", "annuaire.html",
    "structure.html", "contact.html", "faq.html", "mentions.html", "confidentialite.html", "evenements.html", "evenement.html"];

  const MOTS_GENERIQUES_KB = new Set(["troubl", "syndrom", "maladi", "sentiment", "etat", "probleme", "notion", "pratique", "approche"].map(racine));
  const RES = { pret: false, promesse: null, docs: [], concepts: [], structures: [], vocab: new Map(), vocabLong: new Map(), df: new Map(), nDocs: 1, lieux: null, publicsConnus: [], categoriesConnues: [], servicesConnus: [], phrases: new Map() };

  function chargerScript(nom) {
    return new Promise(resolve => {
      if (!DOSSIER_DATA) { resolve(false); return; }
      const s = document.createElement("script");
      s.src = DOSSIER_DATA + nom;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  function preparerRessources() {
    if (RES.promesse) return RES.promesse;
    const taches = [];
    if (typeof PSYCHOHUB_KB === "undefined") taches.push(chargerScript("assistant-kb.js"));
    if (typeof PSYCHOHUB_SITE_INDEX === "undefined") taches.push(chargerScript("site-index.js"));
    RES.promesse = Promise.all(taches).then(() => {
      try { construireIndex(); } catch (e) { console.error("PSYCHO HUB Assistant — index :", e); }
      RES.pret = true;
    });
    return RES.promesse;
  }

  function lire(nom) { try { return (new Function("return typeof " + nom + " !== 'undefined' ? " + nom + " : null"))(); } catch (_) { return null; } }

  function formaterDate(date) {
    if (typeof phFormatDateFr === "function") { try { return phFormatDateFr(date); } catch (_) { /* repli */ } }
    if (!date) return "";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return String(date);
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d);
  }
  function coupe(txt, max) {
    txt = (txt || "").replace(/\s+/g, " ").trim();
    if (txt.length <= max) return txt;
    const dec = txt.slice(0, max);
    const fin = Math.max(dec.lastIndexOf(". "), dec.lastIndexOf("? "), dec.lastIndexOf("! "));
    if (fin > max * 0.5) return dec.slice(0, fin + 1);
    return dec.slice(0, dec.lastIndexOf(" ")).replace(/[,;:\s]+$/, "") + "…";
  }

  function ajouterDoc(d) {
    d.tTok = new Set(jetons(d.titre));
    d.bTok = new Set(jetons((d.corps || "") + " " + (d.meta || "")));
    d.tNorm = normaliser(d.titre);
    RES.docs.push(d);
    new Set([...d.tTok, ...d.bTok]).forEach(t => RES.df.set(t, (RES.df.get(t) || 0) + 1));
  }
  function ajouterVocab(texte) {
    normaliser(texte).split(" ").forEach(m => {
      if (m.length < 3 || MOTS_VIDES.has(m)) return;
      const r = racine(m);
      RES.vocab.set(r, (RES.vocab.get(r) || 0) + 1);
    });
  }

  function construireIndex() {
    RES.docs = []; RES.df = new Map(); RES.vocab = new Map();

    (lire("PSYCHOHUB_FAQ") || []).forEach((f, i) => ajouterDoc({
      type: "faq", poids: 1.3, titre: f.question, corps: f.reponse + " " + (f.categorie || ""), reponse: f.reponse,
      href: `faq.html#faq-${i}`, label: "Voir dans la FAQ", etiquette: "FAQ", ref: i
    }));
    (lire("PSYCHOHUB_ACTUALITES") || []).forEach(a => ajouterDoc({
      type: "actu", poids: 1, titre: a.titre, corps: [a.resume, a.contenu, a.categorie].filter(Boolean).join(" "), reponse: a.resume,
      href: `actualite.html?id=${encodeURIComponent(a.id)}`, label: "Lire l'actualité", etiquette: "Actualité", date: a.date, ref: a.id
    }));
    (lire("PSYCHOHUB_ARTICLES") || []).forEach(a => ajouterDoc({
      type: "article", poids: 1, titre: a.titre, corps: a.resume, reponse: a.resume,
      href: "services.html#informer", label: "Voir dans Services", etiquette: "Article", date: a.date
    }));
    (lire("PSYCHOHUB_PODCASTS") || []).forEach(p => ajouterDoc({
      type: "podcast", poids: 1, titre: p.titre, corps: [p.description, p.invite, p.type].filter(Boolean).join(" "), reponse: p.description,
      href: "services.html#informer", label: "Voir dans Services", etiquette: p.type === "video" ? "Vidéo" : "Podcast"
    }));
    (lire("PSYCHOHUB_CONFERENCES") || []).forEach(c => ajouterDoc({
      type: "conference", poids: 1, titre: c.titre, corps: [c.description, c.lieu].filter(Boolean).join(" "),
      reponse: `${c.description || ""}${c.date ? " " + formaterDate(c.date) : ""}${c.lieu ? ", " + c.lieu : ""}.`.trim(),
      href: "services.html#echanger", label: "Voir dans Services", etiquette: "Conférence", date: c.date, futur: true
    }));
    (lire("PSYCHOHUB_ATELIERS") || []).forEach(a => ajouterDoc({
      type: "atelier", poids: 1, titre: a.titre, corps: [a.description, a.lieu, a.type].filter(Boolean).join(" "),
      reponse: `${a.description || ""}${a.date ? " " + formaterDate(a.date) : ""}${a.lieu ? ", " + a.lieu : ""}.`.trim(),
      href: "services.html#echanger", label: "Voir dans Services", etiquette: a.type || "Atelier", date: a.date, futur: true
    }));
    (lire("PSYCHOHUB_EVENEMENTS") || []).forEach(e => ajouterDoc({
      type: "evenement", poids: 1, titre: e.titre, corps: [e.description, e.categorie, e.lieu, e.commune, e.province, e.organisateur].filter(Boolean).join(" "),
      reponse: `${e.description || ""}${e.date ? " " + formaterDate(e.date) : ""}${e.heureDebut ? " à " + e.heureDebut.replace(":", "h") : ""}${e.lieu ? ", " + e.lieu : ""}.`.trim(),
      href: `evenement.html?id=${encodeURIComponent(e.id)}`, label: "Voir l'événement", etiquette: e.categorie || "Événement", date: e.date, futur: true, ref: e.id
    }));
    (lire("PSYCHOHUB_SITE_INDEX") || []).forEach(s => {
      const page = s.racine ? "index.html" : s.page;
      ajouterDoc({
        type: "page", poids: 1.1, titre: s.titre === s.pageTitre ? s.titre : `${s.pageTitre} — ${s.titre}`, corps: s.texte, reponse: s.texte,
        href: page + (s.ancre ? "#" + s.ancre : ""), label: "Ouvrir la page", etiquette: "Page", pageTitre: s.pageTitre
      });
    });
    RES.nDocs = Math.max(1, RES.docs.length);

    // --- Annuaire : champs pré-normalisés pour la recherche multicritère ---
    const structs = lire("PSYCHOHUB_STRUCTURES") || [];
    RES.structures = structs.map(s => ({
      s,
      nomTok: new Set(jetons(s.nom)),
      nomN: normaliser(s.nom),
      descTok: new Set(jetons([s.description, (s.services || []).join(" "), s.categorie].join(" ")))
    }));
    RES.categoriesConnues = [...new Set(structs.map(s => s.categorie).filter(Boolean))];
    RES.servicesConnus = [...new Set(structs.flatMap(s => s.services || []))];
    RES.publicsConnus = [...new Set(structs.flatMap(s => s.publicsCibles || []))];
    const ref = lire("PSYCHOHUB_REFERENTIEL") || {};
    RES.lieux = { provinces: Object.keys(ref), communes: [], collines: [...new Set(structs.map(s => s.colline).filter(Boolean))] };
    Object.keys(ref).forEach(p => ref[p].forEach(c => RES.lieux.communes.push({ commune: c, province: p })));
    RES.lieux.tokens = new Set();
    [...RES.lieux.provinces, ...RES.lieux.communes.map(c => c.commune), ...RES.lieux.collines].forEach(l => normaliser(l).split(" ").forEach(t => RES.lieux.tokens.add(racine(t))));

    // --- Concepts (base de connaissances) ---
    RES.concepts = []; RES.phrases = new Map();
    const kb = lire("PSYCHOHUB_KB");
    if (kb && kb.items) {
      kb.items.forEach((it, idx) => {
        const c = { idx, cat: kb.cats[it[0]] || "", terme: it[1], syn: it[2] || [], def: it[3] || "", signes: it[4] || "", conseil: it[5] || "" };
        c.phrases = [c.terme].concat(c.syn).map(p => jetons(p)).filter(p => p.length);
        RES.concepts.push(c);
        c.phrases.forEach(ph => {
          const eff = ph.filter(t => !MOTS_GENERIQUES_KB.has(t));
          const utile = eff.length ? eff : ph;
          const cle = utile.slice().sort((a, b) => b.length - a.length)[0]; // jeton le plus long = clé d'accès
          if (!RES.phrases.has(cle)) RES.phrases.set(cle, []);
          RES.phrases.get(cle).push({ ph, eff: utile, c, terme: ph === c.phrases[0] });
        });
        ajouterVocab([c.terme].concat(c.syn).join(" "));
      });
    }
    // Vocabulaire : site, annuaire, lieux
    RES.docs.forEach(d => ajouterVocab(d.titre + " " + (d.corps || "").slice(0, 400)));
    RES.structures.forEach(x => ajouterVocab(x.s.nom + " " + x.s.categorie + " " + (x.s.services || []).join(" ") + " " + (x.s.publicsCibles || []).join(" ")));
    [...RES.lieux.provinces, ...RES.lieux.communes.map(c => c.commune), ...RES.lieux.collines].forEach(ajouterVocab);
    RES.vocabLong = new Map();
    RES.vocab.forEach((df, m) => { const l = m.length; if (!RES.vocabLong.has(l)) RES.vocabLong.set(l, []); RES.vocabLong.get(l).push(m); });
  }

  // Corrige une faute de frappe vraisemblable en s'appuyant sur le vocabulaire réel du site.
  function corriger(m) {
    if (RES.vocab.has(m) || m.length < 5 || /\d/.test(m)) return m;
    const tol = m.length >= 8 ? 2 : 1;
    let meilleur = null, md = tol + 1, mdf = 0;
    for (let l = m.length - tol; l <= m.length + tol; l++) {
      const liste = RES.vocabLong.get(l);
      if (!liste) continue;
      for (let i = 0; i < liste.length; i++) {
        const v = liste[i];
        if (v[0] !== m[0] && v[v.length - 1] !== m[m.length - 1]) continue;
        const d = distance(m, v, tol);
        if (d <= tol && (d < md || (d === md && RES.vocab.get(v) > mdf))) { meilleur = v; md = d; mdf = RES.vocab.get(v); }
      }
    }
    return meilleur || m;
  }

  // Requête analysée : texte normalisé, jetons (corrigés), texte corrigé.
  function analyser(texte) {
    const n0 = normaliser(texte);
    const brut = n0.split(" ").filter(Boolean);
    const corriges = brut.map(m => {
      if (MOTS_VIDES.has(m)) return m;
      const r = racine(m);
      const c = RES.pret ? corriger(r) : r;
      return c;
    });
    const toks = [];
    corriges.forEach((c, i) => { if (!MOTS_VIDES.has(brut[i]) && brut[i].length > 1) toks.push(c); });
    // Texte « corrigé » : les mots corrigés remplacent les mots d'origine (forme radicalisée).
    const n = brut.map((m, i) => (MOTS_VIDES.has(m) || corriges[i] === racine(m)) ? m : corriges[i]).join(" ");
    return { n0, n, toks, tset: new Set(toks), brut, r: corriges };
  }

  // ---- Correspondance de locutions sur les jetons radicalisés (pluriels, fautes corrigées) ----
  const cachePh = new Map();
  function phraseR(s) {
    if (!cachePh.has(s)) cachePh.set(s, normaliser(s).split(" ").filter(Boolean).map(racine));
    return cachePh.get(s);
  }
  function contientR(rt, ph) {
    if (!ph.length) return false;
    for (let i = 0; i <= rt.length - ph.length; i++) {
      let ok = true;
      for (let j = 0; j < ph.length; j++) if (rt[i + j] !== ph[j]) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }
  function trouveMotif(q, motifs) { return motifs.some(m => contientR(q.r, phraseR(m))); }

  // ============================================================
  // 4. Recherche dans les contenus du site (FAQ, actualités, services, pages)
  // ============================================================
  // Reformulations : un mot de la demande élargit la recherche vers des termes voisins réellement utilisés sur le site.
  const EXPANSIONS = {
    violence: ["maltraitance", "abus", "vbg", "agression"], mental: ["psychique", "psychologique"], psychosocial: ["soutien", "accompagnement"],
    enfant: ["mineur", "jeune"], jeune: ["adolescent", "etudiant"], aide: ["soutien", "accompagnement", "ecoute"],
    urgence: ["danger", "crise"], contact: ["email", "telephone", "whatsapp"], gratuit: ["cout", "tarif"], cout: ["tarif", "gratuit", "prix"],
    psychologue: ["psychotherapeute", "consultation"], famille: ["parent", "proche"], tristesse: ["depression", "deuil"],
    confidentialite: ["donnee", "vie prive"], donnee: ["confidentialite", "collecte"], equipe: ["partenaire", "historique"],
    mission: ["vision", "objectif"], evenement: ["conference", "atelier", "campagne"], video: ["podcast", "temoignage"]
  };

  // v4.1.1 — correctif : les jetons de la demande sont « radicalisés » (violence -> violenc) AVANT la
  // comparaison ; les clés ci-dessus doivent donc l'être aussi, sinon 8 d'entre elles ne se déclenchent
  // jamais (violence, urgence, psychologue, famille, tristesse, confidentialite, donnee, equipe).
  // On peut continuer à écrire les clés en français normal : elles sont converties ici automatiquement.
  Object.keys(EXPANSIONS).forEach(cle => {
    const r = racine(cle);
    if (r !== cle) { EXPANSIONS[r] = (EXPANSIONS[r] || []).concat(EXPANSIONS[cle]); delete EXPANSIONS[cle]; }
  });

  function idf(t) { return Math.log(1 + RES.nDocs / (RES.df.get(t) || 0.6)); }

  function chercherSite(q, opts) {
    opts = opts || {};
    const base = q.toks;
    if (!base.length || !RES.docs.length) return [];
    const ext = new Set();
    base.forEach(t => (EXPANSIONS[t] || []).forEach(e => jetons(e).forEach(x => ext.add(x))));
    (opts.extra || []).forEach(x => ext.add(x));
    base.forEach(t => ext.delete(t));
    const res = [];
    RES.docs.forEach(d => {
      if (opts.types && !opts.types.includes(d.type)) return;
      let s = 0, couverts = 0;
      base.forEach(t => {
        if (d.tTok.has(t)) { s += 3 * idf(t); couverts++; }
        else if (d.bTok.has(t)) { s += idf(t); couverts++; }
      });
      if (!couverts && !ext.size) return;
      ext.forEach(t => { if (d.tTok.has(t)) s += 1.2 * idf(t); else if (d.bTok.has(t)) s += 0.4 * idf(t); });
      if (!s) return;
      const couverture = couverts / base.length;
      if (base.length > 1 && couverture < 0.5 && !opts.souple) return;
      if (q.n.length > 6 && d.tNorm.includes(q.n)) s += 6;
      s *= d.poids * (0.6 + 0.4 * couverture);
      res.push({ d, s, couverture });
    });
    res.sort((a, b) => b.s - a.s);
    if (!res.length) return [];
    const seuil = res[0].s * (opts.souple ? 0.2 : 0.45);
    return res.filter(r => r.s >= seuil).slice(0, opts.max || 5);
  }

  // ============================================================
  // 5. Annuaire : recherche multicritère
  // ============================================================
  const PUBLICS = [
    { nom: "Enfants", motifs: ["enfant", "bebe", "mineur", "gamin", "orphelin", "tout petit",
      "nourrisson", "bambin", "fillette", "garconnet", "jeune enfant", "tout petits", "enfant de la rue", "enfants de la rue", "enfant non accompagne", "enfants non accompagnes",
      "enfant separe", "enfants separes", "enfant soldat", "ancien enfant soldat", "ecolier", "ecoliere", "pupille", "petite enfance"] },
    { nom: "Adolescents et jeunes", motifs: ["adolescent", "jeune", "etudiant", "lyceen", "eleve", "jeunesse", "ado",
      "adolescence", "preadolescent", "pre adolescent", "jeune adulte", "jeunes adultes", "lyceenne", "collegien", "collegienne", "etudiante", "apprenant", "apprenante", "apprenti", "apprentie", "puberte"] },
    { nom: "Familles", motifs: ["famille", "parent", "menage", "foyer",
      "couple", "conjoint", "conjointe", "epoux", "epouse", "mari", "fratrie", "frere", "soeur", "grand parent", "grands parents", "beau pere", "belle mere", "pere", "papa",
      "tuteur", "tutrice", "famille monoparentale", "famille d accueil"] },
    { nom: "Femmes", motifs: ["femme", "fille", "maman", "mere", "veuve", "enceinte",
      "dame", "grossesse", "maternite", "accouchement", "feminin", "feminine", "mere celibataire", "jeune maman", "future maman"] },
    { nom: "Personnes en situation de vulnérabilité", motifs: ["vulnerable", "vulnerabilite", "handicap", "handicape", "victime", "survivant", "survivante", "precaire", "deplace", "refugie", "sans abri", "marginalise", "exclu",
      "invalide", "infirme", "albinos", "albinisme", "malade chronique", "vih", "sida", "seropositif", "seropositive", "pvvih", "detenu", "detenue", "prisonnier", "prisonniere",
      "sdf", "mendiant", "pauvre", "pauvrete", "indigent", "ultra pauvre", "demobilise", "ex combattant", "ancien combattant", "batwa", "minorite", "migrant", "migrante", "exile", "exilee",
      "demandeur d asile", "apatride", "rapatrie", "rapatriee", "personne handicapee", "personne en situation de handicap", "personnes en situation de handicap",
      "sinistre", "sinistree", "victime de guerre", "victimes de guerre", "rescape", "rescapee"] },
    { nom: "Professionnels (santé, éducation, social)", motifs: ["professionnel", "soignant", "enseignant", "intervenant", "travailleur social", "personnel de sante",
      "enseignante", "educateur", "educatrice", "instituteur", "institutrice", "formateur", "formatrice", "agent de sante", "agent communautaire", "relais communautaire",
      "animateur", "animatrice", "assistant social", "assistante sociale", "personnel soignant", "personnel medical", "personnel educatif", "corps enseignant", "personnel enseignant",
      "secouriste", "agent de terrain", "intervenante", "soignante", "travailleuse sociale"] },
    { nom: "Personnes âgées", motifs: ["age", "aine", "senior", "vieux", "vieillard", "troisieme age", "personne agee",
      "personnes agees", "agee", "grand mere", "grand pere", "retraite", "retraites", "pensionne", "vieillesse", "vieillissement", "vieillir", "gerontologie", "geriatrique", "vieille", "mamie", "papi", "ainee"] },
    { nom: "Grand public", motifs: ["grand public", "tout public", "population", "tout le monde",
      "habitant", "habitants", "citoyen", "citoyenne", "public general", "large public", "chacun", "toute personne"] }
  ];
  const CATEGORIES = [
    { cat: "Association d'accompagnement psychosocial", motifs: ["association", "asbl",
      "fondation", "collectif", "amicale", "association locale", "association d accompagnement", "association psychosociale"] },
    { cat: "Service d'orientation et d'information", motifs: ["service d orientation", "service d information", "guichet", "orientation et information",
      "service d accueil", "point d accueil", "point d information", "bureau d information", "bureau d orientation", "point focal", "service de referencement", "centre d orientation",
      "service d aiguillage", "aiguillage", "guichet unique", "permanence d accueil", "accueil et orientation", "cellule d orientation"] },
    { cat: "Centre d'écoute et de soutien psychologique", motifs: ["centre d ecoute", "centre de soutien psychologique", "ligne d ecoute", "espace d ecoute", "centre d ecoute et de soutien psychologique",
      "centre d ecoute et d accompagnement", "centre psychosocial", "centre de soutien", "service d ecoute", "espace de parole", "espace d accueil et d ecoute", "numero vert", "ligne verte",
      "permanence d ecoute", "cellule d ecoute", "point d ecoute", "helpline", "ligne d assistance", "ligne d aide", "ligne de soutien", "hotline", "centre de conseil", "centre de counseling"] },
    { cat: "Organisation communautaire", motifs: ["organisation communautaire", "association communautaire", "organisation de base",
      "organisation a base communautaire", "groupe communautaire", "groupement", "cooperative", "comite communautaire", "comite de base", "association de base",
      "association villageoise", "groupe de solidarite", "mutuelle", "reseau communautaire", "structure communautaire", "structure de base", "groupe d entraide"] },
    { cat: "Cabinet de consultation psychologique", motifs: ["cabinet", "consultation psychologique", "cabinet psychologique",
      "cabinet de psychologie", "cabinet de psychotherapie", "cabinet de consultation", "cabinet prive", "consultation privee", "consultation individuelle",
      "psychologue prive", "psychologue liberal", "psychologue liberale", "psychologue en cabinet"] }
  ];
  // Thèmes : sens courant -> critères réellement présents dans les fiches. « dur » = filtre strict.
  const THEMES = [
    { id: "violence", motifs: ["violence", "victime", "abus", "maltraitance", "vbg", "agression", "survivant", "survivante", "viol", "harcelement", "exploitation",
        "agresse", "battu", "coups", "frapper", "torture", "sevices", "maltraite", "inceste", "attouchement", "attouchements", "abus sexuel", "abus sexuels",
        "violence sexuelle", "violences sexuelles", "violence conjugale", "violences conjugales", "violence domestique", "violences domestiques", "violence familiale", "violences familiales",
        "violence basee sur le genre", "violences basees sur le genre", "gbv", "violeur", "intimidation", "intimidations", "cyberharcelement", "cyber harcelement", "bizutage",
        "traite des personnes", "exploitation sexuelle", "prostitution forcee", "mariage force", "mariage precoce", "mariages precoces", "mutilation genitale", "mutilations genitales", "excision",
        "menace", "menaces", "emprise", "violence verbale", "violence psychologique", "violence physique", "violence economique", "negligence"],
      publics: ["Personnes en situation de vulnérabilité"], services: ["Accompagnement psychosocial", "Écoute et soutien psychologique", "Orientation vers des professionnels", "Activités de reconstruction post-crise"],
      note: "Aucune fiche ne cite explicitement les violences ; voici les structures aux services proches." },
    { id: "sante-mentale", motifs: ["sante mentale", "trouble mental", "maladie mentale", "psychiatrique", "psychiatrie", "trouble psychique", "trouble psychologique", "souffrance psychique", "depression", "anxiete", "stress", "psychologue", "psychotherapeute", "psychologique", "psychologie",
        "sante psychique", "bien etre mental", "bien etre psychologique", "bien etre", "equilibre psychologique", "detresse psychologique", "detresse", "mal etre", "souffrance morale", "souffrance mentale", "souffrance psychologique",
        "troubles mentaux", "troubles psychiques", "trouble de l humeur", "troubles de l humeur", "trouble anxieux", "troubles anxieux", "trouble depressif", "troubles depressifs",
        "bipolaire", "trouble bipolaire", "schizophrenie", "psychose", "phobie", "panique", "attaque de panique", "crise d angoisse", "angoisse", "tristesse", "chagrin", "desespoir", "decouragement",
        "burn out", "burnout", "epuisement", "epuisement professionnel", "epuisement emotionnel", "idees noires", "idees suicidaires", "pensees suicidaires", "suicidaire", "suicide", "automutilation",
        "anorexie", "boulimie", "trouble alimentaire", "troubles alimentaires", "tdah", "autisme", "insomnie", "trouble du sommeil", "troubles du sommeil",
        "psychiatre", "pedopsychiatre", "pedopsychologue", "neuropsychologue", "therapie", "psychotherapie", "therapeute", "therapie cognitivo comportementale", "tcc",
        "suivi psychologique", "suivi psychiatrique", "prise en charge psychologique", "prise en charge psychiatrique", "counseling", "conseil psychologique", "accompagnement psychologique",
        "soutien psychique", "soutien moral", "soutien emotionnel", "psychologue clinicien", "psychologue clinicienne", "premiers secours psychologiques", "psychoeducation"],
      categories: ["Centre d'écoute et de soutien psychologique", "Cabinet de consultation psychologique"], services: ["Écoute et soutien psychologique", "Accompagnement psychosocial", "Orientation vers des professionnels"],
      note: "Aucune structure n'est classée « santé mentale » ou « psychiatrie » ; voici celles qui offrent écoute, soutien psychologique ou consultation." },
    { id: "protection", motifs: ["protection sociale", "aide sociale", "assistance sociale", "protection", "social",
        "protection de l enfance", "protection de l enfant", "assistance juridique", "aide juridique", "assistance legale", "porter plainte", "plainte", "refuge", "hebergement", "abri",
        "maison d accueil", "aide humanitaire", "aide alimentaire", "assistance humanitaire"],
      categories: ["Organisation communautaire", "Service d'orientation et d'information"], publics: ["Personnes en situation de vulnérabilité"], services: ["Appui aux familles", "Accueil et information de premier niveau"],
      note: "Aucune catégorie « protection sociale » n'existe ; voici les plus proches (appui, accueil, orientation)." },
    { id: "addiction", motifs: ["addiction", "addictions", "dependance", "dependances", "alcool", "alcoolisme", "alcoolique", "drogue", "drogues", "toxicomanie", "toxicomane", "stupefiant", "stupefiants",
        "substance psychoactive", "substances psychoactives", "cannabis", "tabac", "jeu pathologique", "jeux d argent", "cyberdependance", "sevrage", "consommation de drogue", "consommation d alcool",
        "usage de drogues", "abus d alcool", "abus de substances"],
      categories: ["Centre d'écoute et de soutien psychologique", "Cabinet de consultation psychologique"], services: ["Orientation vers des professionnels", "Écoute et soutien psychologique", "Accompagnement psychosocial"],
      note: "Aucune structure n'est spécialisée en addictions ; voici celles qui offrent écoute, accompagnement ou orientation vers des professionnels." },
    { id: "deuil", motifs: ["deuil", "perte d un proche", "perte d un etre cher", "veuvage", "deuil perinatal"],
      categories: ["Centre d'écoute et de soutien psychologique"], services: ["Écoute et soutien psychologique", "Groupes de parole", "Accompagnement psychosocial"],
      note: "Aucune structure n'est spécialisée dans le deuil ; voici celles qui offrent écoute, groupes de parole ou accompagnement." },
    { id: "psychosocial", dur: true, motifs: ["psychosocial", "accompagnement psychosocial", "soutien psychosocial", "accompagnement", "mhpss"], services: ["Accompagnement psychosocial"] },
    { id: "conflit", dur: true, motifs: ["conflit", "mediation", "dispute", "reconciliation",
        "differend", "litige", "querelle", "tension familiale", "conflit familial", "conflits familiaux", "conflit conjugal", "conflits conjugaux", "conflit de voisinage", "conflits de voisinage",
        "mediateur", "mediatrice", "resolution des conflits", "resolution de conflit", "gestion des conflits", "gestion de conflit", "cohesion sociale", "pardon",
        "litige foncier", "litiges fonciers", "conflit foncier", "conflits fonciers", "foncier"], services: ["Médiation et gestion de conflits"] },
    { id: "groupes", dur: true, motifs: ["groupe de parole", "groupe d expression", "groupe de soutien", "parole",
        "cercle de parole", "cercle d ecoute", "groupe d entraide", "entraide", "pair aidant", "pairs aidants", "groupe therapeutique", "groupe de discussion", "groupe de partage",
        "espace de parole", "club d ecoute", "therapie de groupe", "groupe de rencontre"], services: ["Groupes de parole"] },
    { id: "postcrise", dur: true, motifs: ["post crise", "reconstruction", "traumatisme", "trauma", "crise", "guerre",
        "post traumatique", "stress post traumatique", "tspt", "ptsd", "genocide", "massacre", "exil", "exode", "catastrophe", "inondation", "sinistre", "crise humanitaire", "urgence humanitaire",
        "evenement traumatique", "choc post traumatique", "resilience", "reconstruction psychologique", "apres crise", "post conflit", "apres conflit", "guerre civile", "conflit arme", "violences de guerre"],
      services: ["Activités de reconstruction post-crise"] },
    { id: "jeunes", motifs: ["etudiant", "scolaire", "ecole", "universitaire",
        "universite", "lycee", "college", "campus", "decrochage scolaire", "harcelement scolaire", "soutien scolaire", "vie scolaire", "vie etudiante", "orientation scolaire", "eleve"],
      services: ["Soutien aux jeunes et étudiants"], publics: ["Adolescents et jeunes"] },
    { id: "famille", motifs: ["appui aux familles", "parentalite", "soutien familial",
        "appui familial", "accompagnement familial", "accompagnement des familles", "soutien aux familles", "mediation familiale", "therapie familiale", "therapie de couple",
        "conseil conjugal", "conseil familial", "conseil de couple", "couple", "conjugal", "mariage", "divorce", "separation conjugale", "education parentale", "soutien a la parentalite",
        "relations familiales", "relation parent enfant", "adoption", "tutelle", "garde d enfant"], services: ["Appui aux familles"] },
    { id: "ecoute", motifs: ["ecoute", "ecouter", "soutien psychologique", "parler",
        "se confier", "confier", "confidence", "besoin de parler", "soutien affectif", "ecoute bienveillante", "ecoute active", "ecoute telephonique", "ligne d ecoute", "ligne d aide",
        "ligne verte", "numero vert", "hotline", "helpline", "telephone d ecoute", "reconfort", "reconforter", "consoler", "consolation", "solitude", "isolement", "isole", "pleurer", "pleurs",
        "ecoute psychologique"], services: ["Écoute et soutien psychologique"] },
    { id: "orientation", motifs: ["orientation", "orienter", "referencement", "referer",
        "aiguiller", "aiguillage", "referent", "referente", "orientation psychologique", "orientation medicale", "contre reference"], services: ["Orientation vers des professionnels"] },
    { id: "sensibilisation", dur: true, motifs: ["sensibilisation", "sensibiliser", "prevention",
        "campagne de sensibilisation", "education sanitaire", "promotion de la sante", "mobilisation communautaire", "mobilisation sociale", "conscientisation", "causerie", "causeries",
        "prevenir", "causerie educative", "education a la sante"], services: ["Sensibilisation communautaire"] },
    { id: "accueil", motifs: ["accueil", "information", "renseignement",
        "renseignements", "renseigner", "premier contact", "premier accueil", "accueil de premier niveau", "point d information", "point d accueil", "guichet", "reception"],
      services: ["Accueil et information de premier niveau"] }
  ];
  // Formules explicites de remise à zéro d'une recherche dans l'annuaire (sinon, les critères
  // d'un tour précédent restent cumulés d'un message à l'autre — voir « continuite » plus bas).
  const RE_RESET_ANNUAIRE = /\b(nouvelle recherche|autre recherche|recommenc|oublie (ca|cela|tout)|efface (le|les|tous les) filtres?|sans filtre|sans aucun filtre|n importe quel|tous types|toutes les structures|changer de recherche|repartir de zero|reinitialiser|reinitialise|remettre a zero|annule (le|les|tous les) filtres?|enleve (le|les|tous les) filtres?|retire (le|les|tous les) filtres?|supprime (le|les|tous les) filtres?|tout effacer|effacer la recherche|annuler la recherche|nouveau sujet|autre sujet|changer de sujet|changeons de sujet|reset)\b/;
  // Mots de la demande qui ne désignent aucun critère (verbes de recherche, mots génériques).
  const GENERIQUES = new Set(("structure organisation centre service association ong annuaire liste trouver trouve cherche chercher recherche montrer montre " +
    "donne donner afficher existe exister quelle quel quels quelles ou voir aide aider accompagne accompagner accompagnent offre offrir offrent propose " +
    "proposer proposent travaille travailler travaillent province commune colline burundi pays disponible proche pres plusieurs besoin souhait " +
    "institution lieu endroit personne public combien nombre y a il qui existe trouvez cherchez liste psychosocial " +
    // v4.1 — verbes de recherche et mots de localisation qui ne désignent aucun critère
    "ville quartier zone region localite proximite secteur environ alentours autour coin localiser situer situe indiquer indique " +
    "recommander recommande suggerer suggere lister enumerer connaitre savoir connais gratuit gratuite payant ouvert ouverte horaire horaires " +
    "adresse telephone numero contact possible possibilite existant existante actuellement maintenant").split(" ").map(racine));

  function extraireCriteres(q) {
    const c = { lieu: {}, publics: [], categories: [], services: [], themes: [], dur: { services: [] }, consomme: new Set(), residuel: [], mentionLieu: false, inconnu: null };
    const L = RES.lieux || { provinces: [], communes: [], collines: [] };
    const marque = (txt) => phraseR(txt).forEach(t => c.consomme.add(t));
    // Lieux
    const dit = (mot) => q.r.includes(mot);
    L.provinces.forEach(p => { if (contientR(q.r, phraseR(p))) { c.lieu.province = p; marque(p); } });
    L.communes.forEach(x => {
      if (contientR(q.r, phraseR(x.commune))) {
        const memeNom = x.commune === x.province;
        const veutCommune = dit("commune");
        if (memeNom && !veutCommune) { c.lieu.province = x.province; }
        else { c.lieu.commune = x.commune; c.lieu.province = x.province; }
        marque(x.commune);
      }
    });
    L.collines.forEach(h => { if (contientR(q.r, phraseR(h))) { c.lieu.colline = h; marque(h); } });
    if (c.lieu.commune && !c.lieu.province) c.lieu.province = (L.communes.find(x => x.commune === c.lieu.commune) || {}).province;
    c.mentionLieu = !!(c.lieu.province || c.lieu.commune || c.lieu.colline);
    // Publics, catégories, thèmes
    PUBLICS.forEach(p => { if (trouveMotif(q, p.motifs)) { c.publics.push(p.nom); p.motifs.forEach(m => { if (contientR(q.r, phraseR(m))) marque(m); }); } });
    CATEGORIES.forEach(k => { if (trouveMotif(q, k.motifs)) { c.categories.push(k.cat); k.motifs.forEach(m => { if (contientR(q.r, phraseR(m))) marque(m); }); } });
    THEMES.forEach(t => {
      if (!trouveMotif(q, t.motifs)) return;
      t.motifs.forEach(m => { if (contientR(q.r, phraseR(m))) marque(m); });
      c.themes.push(t);
      if (t.dur) t.services.forEach(s => { if (!c.dur.services.includes(s)) c.dur.services.push(s); });
    });
    // Lieu inconnu : « à Rohero » alors que Rohero n'est pas dans le référentiel
    if (!c.mentionLieu) {
      for (let i = 0; i < q.brut.length - 1; i++) {
        if (["a", "au", "dans", "en", "pres", "vers"].includes(q.brut[i])) {
          const mot = q.brut[i + 1];
          if (mot.length >= 4 && !MOTS_VIDES.has(mot) && !["burundi", "pays", "ville", "region", "zone", "quartier", "localite", "proximite", "domicile", "distance", "moment", "present",
              "ligne", "urgence", "groupe", "anglais", "kirundi", "swahili", "francais", "presentiel", "visio", "semaine", "journee", "soiree", "matinee", "particulier", "general",
              "confiance", "secret", "anonymat", "priorite", "dehors", "interieur", "exterieur", "prive", "gratuit"].includes(mot) && !RES.vocab.has(racine(mot)) && corriger(racine(mot)) === racine(mot)) { c.inconnu = mot; break; }
        }
      }
    }
    q.toks.forEach(t => { if (!c.consomme.has(t) && !GENERIQUES.has(t)) c.residuel.push(t); });
    return c;
  }

  function aCritere(c) {
    return !!(c.mentionLieu || c.publics.length || c.categories.length || c.themes.length || c.residuel.length);
  }

  function evaluerStructures(c) {
    const toutes = RES.structures;
    let ensemble = toutes.filter(x => {
      const s = x.s;
      if (c.lieu.commune && s.commune !== c.lieu.commune) return false;
      if (c.lieu.province && s.province !== c.lieu.province) return false;
      if (c.lieu.colline && s.colline !== c.lieu.colline) return false;
      return true;
    });
    const dur = { cat: c.categories, pub: c.publics, serv: c.dur.services };
    const passe = (x, cles) => {
      const s = x.s;
      if (cles.includes("cat") && dur.cat.length && !dur.cat.includes(s.categorie)) return false;
      if (cles.includes("pub") && dur.pub.length && !(s.publicsCibles || []).some(p => dur.pub.includes(p))) return false;
      if (cles.includes("serv") && dur.serv.length && !(s.services || []).some(v => dur.serv.includes(v))) return false;
      return true;
    };
    // Recherche par nom : mots restants présents dans le nom
    let parNom = null;
    if (c.residuel.length) {
      const m = ensemble.filter(x => c.residuel.every(t => x.nomTok.has(t)));
      if (m.length) parNom = m;
    }
    const base = parNom || ensemble;
    let cles = ["cat", "pub", "serv"], elimines = [];
    let retenus = base.filter(x => passe(x, cles));
    if (!retenus.length) {
      for (const k of ["serv", "pub", "cat"]) {
        if (!dur[k].length) continue;
        cles = cles.filter(z => z !== k); elimines.push(k);
        retenus = base.filter(x => passe(x, cles));
        if (retenus.length) break;
      }
    }
    // Score souple
    const softServ = new Set(), softPub = new Set(), softCat = new Set();
    c.themes.forEach(t => { (t.services || []).forEach(v => softServ.add(v)); (t.publics || []).forEach(v => softPub.add(v)); (t.categories || []).forEach(v => softCat.add(v)); });
    const scores = retenus.map(x => {
      const s = x.s; let sc = 0;
      if (dur.cat.includes(s.categorie)) sc += 4;
      if (softCat.has(s.categorie)) sc += 3;
      (s.publicsCibles || []).forEach(p => { if (dur.pub.includes(p)) sc += 3; if (softPub.has(p)) sc += 1.5; });
      (s.services || []).forEach(v => { if (dur.serv.includes(v)) sc += 3; if (softServ.has(v)) sc += 2; });
      if (!parNom) c.residuel.forEach(t => { if (x.descTok.has(t)) sc += 1; });
      return { x, sc };
    });
    scores.sort((a, b) => b.sc - a.sc || a.x.s.nom.localeCompare(b.x.s.nom, "fr"));
    const approx = elimines.length > 0 || c.themes.some(t => t.note && !t.dur);
    return { liste: scores.map(z => z.x.s), elimines, approx, parNom: !!parNom, notes: c.themes.filter(t => t.note && !t.dur).map(t => t.note) };
  }

  function libelleCriteres(c, ev) {
    const p = [];
    if (c.lieu.colline) p.push("colline " + c.lieu.colline);
    if (c.lieu.commune) p.push(c.lieu.commune);
    else if (c.lieu.province) p.push("province " + c.lieu.province);
    if (c.publics.length && !ev.elimines.includes("pub")) p.push(c.publics.map(x => x.toLowerCase()).join(" / "));
    if (c.categories.length && !ev.elimines.includes("cat")) p.push(c.categories.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(" / "));
    if (c.dur.services.length && !ev.elimines.includes("serv")) p.push(c.dur.services.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(" / "));
    return p.join(" · ");
  }
  const NOMS_CRITERES = { serv: "le service demandé", pub: "le public ciblé", cat: "le type de structure" };

  function lienAnnuaire(c) {
    const p = [];
    if (c.lieu.province) p.push("province=" + encodeURIComponent(c.lieu.province));
    if (c.lieu.commune) p.push("commune=" + encodeURIComponent(c.lieu.commune));
    if (c.lieu.commune && c.publics.length === 1) p.push("public=" + encodeURIComponent(c.publics[0]));
    return "annuaire.html" + (p.length ? "?" + p.join("&") : "");
  }

  // Question purement géographique (« quelles communes à Gitega ? », « quelles provinces
  // couvre l'annuaire ? ») : on énumère les lieux réels du référentiel, sans chercher de
  // structure. Distinct de reponseAnnuaire, qui répond déjà par province/commune/colline
  // quand la demande porte sur des structures.
  function reponseGeographie(q, c) {
    const n = q.n0;
    if (!RES.lieux) return null;
    const veutListe = /\b(quelles? sont|quels? sont|y a t il|combien)\b/.test(n) || aUnMot(n, ["quelles", "quels", "liste", "listes", "combien", "lesquelles", "lesquels", "lister", "enumerer", "enumere", "citer", "cite"]);
    if (!veutListe) return null;
    const parleCommune = aUnMot(n, ["commune", "communes", "colline", "collines", "ville", "villes", "localite", "localites", "zone", "zones"]);
    const parleProvince = aUnMot(n, ["province", "provinces", "region", "regions"]);
    if (parleCommune && c.lieu.province && !c.lieu.commune) {
      const noms = RES.lieux.communes.filter(x => x.province === c.lieu.province).map(x => x.commune).sort((a, b) => a.localeCompare(b, "fr"));
      if (!noms.length) return null;
      return {
        reponse: `La province ${c.lieu.province} compte ${noms.length} commune${noms.length > 1 ? "s" : ""} répertoriée${noms.length > 1 ? "s" : ""} dans l'annuaire : ${noms.join(", ")}.`,
        liens: [{ href: lienAnnuaire({ lieu: { province: c.lieu.province }, publics: [] }), label: "Voir dans l'annuaire" }]
      };
    }
    if (parleProvince && !parleCommune) {
      const noms = (RES.lieux.provinces || []).slice().sort((a, b) => a.localeCompare(b, "fr"));
      if (!noms.length) return null;
      return { reponse: `L'annuaire couvre ${noms.length} provinces : ${noms.join(", ")}.`, liens: [{ href: "annuaire.html", label: "Ouvrir l'annuaire" }] };
    }
    return null;
  }

  const TAILLE_LOT = 5;
  function itemStructure(s) {
    return { href: "structure.html?id=" + encodeURIComponent(s.id), label: s.nom, detail: `${s.commune}, ${s.province} · ${s.categorie}` };
  }

  function ficheStructure(s) {
    const lignes = [];
    if (s.horaires) lignes.push("Horaires : " + s.horaires);
    if (s.cout) lignes.push("Coût : " + s.cout);
    if (s.conditions_rdv) lignes.push("Accueil : " + s.conditions_rdv);
    if (!s.fictif) {
      if (s.telephone) lignes.push("Tél. : " + s.telephone);
      if (s.email) lignes.push("E-mail : " + s.email);
      if (s.adresse) lignes.push("Adresse : " + s.adresse);
    }
    return `${s.nom} — ${s.categorie}, ${s.commune} (${s.province}).\n` + lignes.join("\n") +
      (s.fictif ? "\nProfil de démonstration : coordonnées non vérifiées, consultez la fiche." : "");
  }

  function reponseAnnuaire(q, precedent, opts) {
    opts = opts || {};
    let c = extraireCriteres(q);
    // Relance (« et à Ngozi ? », « pour les femmes ? ») : on reprend les critères précédents
    if (opts.relance && precedent && precedent.criteres) {
      const p = precedent.criteres;
      const fus = { lieu: Object.assign({}, p.lieu), publics: p.publics.slice(), categories: p.categories.slice(), services: [], themes: p.themes.slice(), dur: { services: p.dur.services.slice() }, consomme: new Set(), residuel: [], mentionLieu: p.mentionLieu, inconnu: null };
      if (c.mentionLieu) { fus.lieu = c.lieu; fus.mentionLieu = true; }
      if (c.publics.length) fus.publics = c.publics;
      if (c.categories.length) fus.categories = c.categories;
      if (c.themes.length) { fus.themes = c.themes; fus.dur = c.dur; }
      c = fus;
    }
    if (!RES.structures.length) {
      return { reponse: "L'annuaire n'est pas disponible dans cette page pour le moment.", liens: [{ href: "annuaire.html", label: "Ouvrir l'annuaire" }] };
    }
    if (c.inconnu && !c.mentionLieu) {
      const provs = RES.lieux.provinces.join(", ");
      return { reponse: `Je n'ai pas de structure répertoriée pour « ${c.inconnu} ». L'annuaire couvre les provinces suivantes : ${provs}.`, liens: [{ href: "annuaire.html", label: "Ouvrir l'annuaire" }] };
    }
    const ev = evaluerStructures(c);
    const total = ev.liste.length;
    const lib = libelleCriteres(c, ev);
    const lienVoir = { href: lienAnnuaire(c), label: c.mentionLieu ? "Voir dans l'annuaire" : "Ouvrir l'annuaire" };

    // Fiche d'une structure précise (nom reconnu, un seul résultat)
    if (ev.parNom && total === 1) {
      return { reponse: "Voici la structure correspondant à votre recherche.\n" + ficheStructure(ev.liste[0]), liens: [{ href: itemStructure(ev.liste[0]).href, label: "Ouvrir la fiche" }] };
    }
    if (opts.comptage) {
      return { reponse: `L'annuaire répertorie ${total} structure${total > 1 ? "s" : ""}${lib ? " (" + lib + ")" : ""}.`, liens: [lienVoir] };
    }
    if (!total) {
      return { reponse: `Je n'ai trouvé aucune structure${lib ? " pour : " + lib : ""} dans l'annuaire actuel.`, liens: [lienVoir] };
    }
    const toutDemo = ev.liste.every(s => s.fictif);
    let intro;
    if (ev.elimines.length) {
      intro = `Aucune structure ne correspond exactement. Voici les plus proches (sans ${ev.elimines.map(k => NOMS_CRITERES[k]).join(" ni ")}) : ${total} résultat${total > 1 ? "s" : ""}.`;
    } else if (ev.approx) {
      intro = (ev.notes[0] || "Pas de correspondance exacte ; voici les structures les plus proches.").replace(/\.$/, "") + ` (${total} résultat${total > 1 ? "s" : ""}).`;
    } else {
      intro = total === 1 ? "J'ai trouvé 1 structure correspondant à votre demande" : `J'ai trouvé ${total} structures correspondant à votre demande`;
      intro += lib ? ` (${lib}).` : ".";
    }
    if (toutDemo) intro += " Profils de démonstration.";
    const lot = ev.liste.slice(0, TAILLE_LOT).map(itemStructure);
    const res = { reponse: intro, liste: lot, liens: [lienVoir] };
    if (total > TAILLE_LOT) res.plus = { label: `Afficher les ${Math.min(TAILLE_LOT, total - TAILLE_LOT)} suivantes (${TAILLE_LOT}/${total})` };
    res.contexte = { type: "annuaire", criteres: c, ids: ev.liste.map(s => s.id), offset: TAILLE_LOT, intro: lib, demo: toutDemo };
    return res;
  }

  function lotSuivant(ctx) {
    const base = RES.structures.length ? new Map(RES.structures.map(x => [x.s.id, x.s])) : new Map();
    const ids = ctx.ids.slice(ctx.offset, ctx.offset + TAILLE_LOT);
    if (!ids.length) return null;
    const items = ids.map(id => base.get(id)).filter(Boolean).map(itemStructure);
    const nouveauOffset = ctx.offset + TAILLE_LOT;
    const reste = ctx.ids.length - nouveauOffset;
    const res = { reponse: `Résultats ${ctx.offset + 1} à ${Math.min(nouveauOffset, ctx.ids.length)} sur ${ctx.ids.length}.`, liste: items, liens: [] };
    if (reste > 0) res.plus = { label: `Afficher les ${Math.min(TAILLE_LOT, reste)} suivantes (${nouveauOffset}/${ctx.ids.length})` };
    res.contexte = Object.assign({}, ctx, { offset: nouveauOffset });
    return res;
  }

  // ============================================================
  // 6. Connaissances générales : concepts courts (assistant-kb.js)
  // ============================================================
  function trouverConcepts(q) {
    if (!RES.concepts.length) return [];
    const meilleur = new Map();
    q.toks.forEach(t => {
      (RES.phrases.get(t) || []).forEach(({ ph, eff, c, terme }) => {
        if (!eff.every(x => q.tset.has(x))) return;
        const complet = ph.every(x => q.tset.has(x));
        const sc = (complet ? ph.length * 10 + (terme ? 3 : 0) : eff.length * 6) + eff.reduce((a, x) => a + Math.min(idf(x), 6), 0) / eff.length;
        if (!meilleur.has(c) || meilleur.get(c).sc < sc) meilleur.set(c, { c, sc, n: eff.length });
      });
    });
    return [...meilleur.values()].sort((a, b) => b.sc - a.sc);
  }

  // Thème de l'annuaire en lien avec un concept de connaissance générale (KB), pour proposer,
  // depuis une réponse de type « concept », un lien ciblé vers des structures pertinentes plutôt
  // que le lien générique vers l'annuaire. On compare les mots du concept (terme + synonymes,
  // déjà prêts dans c.phrases) aux motifs des THEMES utilisés par la recherche d'annuaire : si
  // tous les mots d'un motif s'y retrouvent, le thème s'applique. On retient le motif le plus
  // long (donc le plus précis) et on le renvoie tel quel : réinjecté dans une relance (« ask »),
  // il sera reconnu avec certitude par ce même mécanisme de détection de thème côté annuaire.
  function themeDuConcept(concept) {
    if (!concept || !concept.phrases) return null;
    const toks = new Set(concept.phrases.flat());
    let meilleur = null, meilleurMotif = null, meilleurScore = 0;
    THEMES.forEach(t => {
      t.motifs.forEach(m => {
        const mtoks = jetons(m);
        if (!mtoks.length || !mtoks.every(x => toks.has(x))) return;
        if (mtoks.length > meilleurScore) { meilleur = t; meilleurMotif = m; meilleurScore = mtoks.length; }
      });
    });
    return meilleur ? { theme: meilleur, motif: meilleurMotif } : null;
  }

  function voisins(c) {
    // Concepts proches d'un terme générique (même mot dans le terme) : « Violence » -> « Violence physique »…
    const cle = jetons(c.terme);
    if (cle.length !== 1) return [];
    return RES.concepts.filter(x => x !== c && jetons(x.terme).includes(cle[0])).slice(0, 3);
  }

  const RE_SIGNES = /\b(symptome|signe|reconnaitre|reperer|caracteristique|manifestation|detecter|depister|depistage|identifier|indicateur|comment savoir si|se manifeste|drapeaux? rouges?|red flags?|warning signs?|symptoms?|signs of)/;
  const RE_CONSEIL = /\b(que faire|quoi faire|que dois je faire|que puis je faire|comment (dormir|s endormir|se detendre|se relaxer|se reposer|se concentrer|ameliorer|renforcer|augmenter|developper|communiquer|parler|pardonner|oublier|gerer|reagir|aider|surmonter|calmer|soigner|traiter|vaincre|eviter|prevenir|soutenir|faire|se soigner|s en sortir|en sortir|m en sortir|apaiser|arreter|depasser|accompagner|se calmer|se rassurer|se proteger|se reconstruire|se relever|se remettre|retrouver|reprendre|lutter|combattre|controler|maitriser|diminuer|reduire|soulager|supporter|vivre avec|se debarrasser|se liberer|sortir de|affronter|faire face)|conseil|solution|astuce|aide moi|aider un|traitement|soigner|guerir|se soigner|strategie|strategies|remede|remedes|what to do|how to (cope|deal|handle|manage|overcome|help|calm|treat|stop|prevent|sleep|relax|focus|improve|build|boost)|advice|tips?|treatment|cope with)\b/;
  const RE_DEFINITION = /\b(c est quoi|cest quoi|c koi|ckoi|qu est ce que|qu est ce qu|quest ce que|definition|definir|definissez|signifie|signification|veut dire|ca veut dire|ca signifie|explique|expliquer|expliquez|parle moi de|parlez moi de|kesako|c est quoi un|que veut dire|que signifie|c quoi|qu entend on par|qu entend t on par|en quoi consiste|en quoi ca consiste|sens du mot|presente moi|presentez moi|dis moi ce qu est|dites moi ce qu est|what is|what are|what does|meaning of|define|tell me about|explain|ni iki)\b/;
  const RE_PERSO = /\b(j ai|je suis|je me sens|je ressens|je fais|mon|ma|mes|ca fait|depuis|j arrive|je n arrive|je supporte|je pleure|je panique|je stresse|je m inquiete|je m angoisse|je dors|je ne dors|je souffre|je crains|je tremble|je rumine|je vis|je vais mal|je ne vais pas bien|je n en peux plus|j en ai marre|je me reveille|je n ai plus|je ne parviens|i am|i feel|my)\b/;
  const RE_DIAG = /\b(suis je|ai je|est ce que j ai|est ce que je suis|je pense avoir|je crois avoir|je pense que j ai|je crois que j ai|serais je|suis ce que je|suis je atteint|suis je malade|ai je un trouble|ai je une maladie|ai je un probleme|est ce normal|est ce grave|est ce que c est normal|est ce que c est grave|est ce une maladie|est ce que c est une maladie|je pense souffrir|je crois souffrir|je me demande si j ai|je me demande si je suis|comment savoir si j ai|comment savoir si je suis|faut il consulter|dois je consulter|dois je m inquieter|dois je voir|mon enfant a t il|mon fils a t il|ma fille a t elle|mon mari a t il|ma femme a t elle|mon ami a t il|mon amie a t elle|souffre t il|souffre t elle|diagnostiquer|auto diagnostic|poser un diagnostic|me diagnostiquer|do i have|am i|is it normal|is this normal)\b/;
  const CATS_ORIENTATION = /^(Psychiatrie|Violence|Addictions|Intervention)/;

  function texteConcept(c, mode) {
    const l = [];
    if (mode.diag) l.push("Je ne peux pas poser de diagnostic à partir d'un échange : seul un professionnel peut évaluer votre situation.");
    if (mode.conseilSeul && c.conseil) {
      l.push(`${c.terme} — ${c.conseil}`);
    } else {
      l.push(`${c.terme} : ${c.def}`);
      if (c.signes && (mode.signes || mode.definition || mode.diag)) l.push("Signes fréquents : " + c.signes.replace(/;\s*/g, ", ") + ".");
      if (c.conseil && (mode.conseil || mode.diag)) l.push(c.conseil);
    }
    return l.join("\n");
  }

  function reponseConcept(q, trouves, mode, ctx) {
    const principal = trouves[0].c;
    // « Différence entre X et Y »
    if (mode.difference && trouves.length >= 2) {
      const a = trouves[0].c, b = trouves.find(t => t.c !== a && t.n === trouves[0].n) || trouves[1];
      return { reponse: `${a.terme} : ${a.def}\n${b.c.terme} : ${b.c.def}`, liens: [], contexte: { type: "concept", concept: a } };
    }
    // Désambiguïsation : deux notions (ou plus) très proches en score, et la question ne
    // nomme pas déjà précisément le premier résultat (sinon, en cliquant sur une suggestion
    // on retomberait indéfiniment sur le même choix). On évite aussi ce détour en mode
    // diagnostic/conseil seul, où une réponse directe est plus utile qu'un choix.
    const nommeExactement = (t) => jetons(t.c.terme).every(x => q.tset.has(x));
    if (!mode.diag && !mode.conseilSeul && trouves.length >= 2 && trouves[0].sc > 0 &&
        (trouves[1].sc / trouves[0].sc) >= 0.92 && trouves[0].c.terme !== trouves[1].c.terme &&
        !nommeExactement(trouves[0])) {
      const candidats = [trouves[0], trouves[1]];
      if (trouves[2] && (trouves[2].sc / trouves[0].sc) >= 0.92 && trouves[2].c.terme !== trouves[0].c.terme && trouves[2].c.terme !== trouves[1].c.terme) candidats.push(trouves[2]);
      return {
        reponse: "Plusieurs notions proches correspondent à votre question. Laquelle souhaitez-vous ?",
        liens: candidats.map(t => ({ ask: t.c.terme, label: t.c.terme })),
        contexte: { type: "autre" }
      };
    }
    const reponse = texteConcept(principal, mode);
    let liens = [];
    // Contenus du site liés au concept (jamais plus de 2 liens)
    const requete = { toks: jetons(principal.terme), n: normaliser(principal.terme), tset: new Set(jetons(principal.terme)) };
    chercherSite(requete, { types: ["faq", "actu", "article", "podcast", "atelier", "conference", "evenement", "page"], max: 2 }).filter(r => r.couverture >= 0.99).slice(0, 2).forEach(r => {
      liens.push({ href: r.d.href, label: (r.d.etiquette === "FAQ" ? "FAQ : " : "") + coupe(r.d.titre, 48) });
    });
    // Lien vers l'annuaire : au-delà des 4 catégories d'orientation d'origine (Psychiatrie,
    // Violence, Addictions, Intervention), on l'élargit à tout concept qui recoupe un thème de
    // recherche de l'annuaire (THEMES). Quand un thème précis est trouvé, le lien générique est
    // remplacé par une relance ciblée (« Voir des structures pour : <terme> »).
    const theme = themeDuConcept(principal);
    if ((mode.conseil || mode.conseilSeul || mode.diag || /^Violence/.test(principal.cat)) && (CATS_ORIENTATION.test(principal.cat) || theme)) {
      liens.push(theme
        ? { ask: "structures pour " + theme.motif, label: "Voir des structures pour : " + principal.terme }
        : { href: "annuaire.html", label: "Trouver une structure" });
    }
    const v = voisins(principal);
    if (v.length && trouves.length === 1 && !mode.conseil && !mode.signes && liens.length < 2) v.slice(0, 2).forEach(x => liens.push({ ask: x.terme, label: x.terme }));
    return { reponse, liens, contexte: { type: "concept", concept: principal } };
  }

  // ============================================================
  // 7. Contenus du site : présentation concise des résultats
  // ============================================================
  function reponseSite(q, extra, souple) {
    let res = chercherSite(q, { extra, max: 5, souple: !!souple });
    if (!res.length && extra && extra.length) res = chercherSite({ toks: [], n: q.n, tset: new Set() }, { extra, max: 4 });
    if (!res.length) return null;
    const vus = new Set();
    res = res.filter(r => { const k = r.d.href; if (vus.has(k)) return false; vus.add(k); return true; });
    const top = res[0];
    const titreCouvre = q.toks.filter(t => top.d.tTok.has(t)).length / Math.max(1, q.toks.length);
    const fort = !souple && q.toks.length >= 2 && titreCouvre >= 0.8;
    if (top.d.type === "faq" && (fort || (res.length === 1 && top.couverture >= 0.99 && q.toks.length >= 2))) {
      return { reponse: coupe(top.d.reponse, 320), liens: [{ href: top.d.href, label: top.d.label }], fort: true, typeTop: "faq", contexte: { type: "site" } };
    }
    if (res.length === 1 || (fort && top.d.type !== "page")) {
      const d = top.d;
      return { reponse: "Voici l'information disponible sur le site.\n" + coupe(d.reponse, 230), liens: [{ href: d.href, label: d.label }], fort, typeTop: d.type, contexte: { type: "site" } };
    }
    const types = new Set(res.map(r => r.d.etiquette));
    const intro = souple ? "Je n'ai pas de réponse exacte. Voici les contenus les plus proches du site."
      : (types.size > 1 ? "Votre recherche correspond à plusieurs rubriques. Voici les informations pertinentes." : "Voici les ressources qui pourraient vous intéresser.");
    return {
      reponse: intro,
      liste: res.slice(0, 4).map(r => ({ href: r.d.href, label: coupe(r.d.titre, 70), detail: r.d.etiquette })),
      liens: [], fort: false, contexte: { type: "site" }
    };
  }

  // La question reprend (presque) le titre d'un contenu du site : on renvoie ce contenu et son vrai lien.
  function correspondanceTitre(q) {
    if (q.toks.length < 2) return null;
    let meilleur = null, mr = 0;
    RES.docs.forEach(d => {
      if (d.type === "page" || d.tTok.size < 2) return;
      const inter = q.toks.filter(t => d.tTok.has(t)).length;
      const rd = inter / d.tTok.size, rq = inter / q.toks.length;
      if (inter >= 2 && rd >= 0.8 && rq >= 0.7 && rd + rq > mr && (inter >= 3 || d.tTok.size <= 3)) { meilleur = d; mr = rd + rq; }
    });
    if (!meilleur) return null;
    const d = meilleur;
    if (d.type === "faq") return { reponse: coupe(d.reponse, 320), liens: [{ href: d.href, label: d.label }], contexte: { type: "site" } };
    return { reponse: `${d.etiquette} : ${coupe(d.titre, 90)}\n${coupe(d.reponse, 220)}`, liens: [{ href: d.href, label: d.label }], contexte: { type: "site" } };
  }

  function reponseChronologique(q) {
    const n = q.n0;
    const aVenir = aUneExpression(n, ["a venir", "prochain", "prochaine", "prochains", "prochaines", "agenda", "calendrier", "programme", "bientot", "cette semaine", "ce mois", "le mois prochain", "la semaine prochaine", "upcoming"]) || aUnMot(n, ["prochain", "prochaine", "prochains", "prochaines", "agenda", "calendrier", "bientot", "upcoming"]);
    const recent = aUnMot(n, ["dernier", "derniere", "derniers", "dernieres", "recent", "recente", "recents", "recentes", "nouveaute", "nouveautes", "nouveau", "nouvelle", "nouvelles", "recemment", "fraichement", "latest", "newest"]);
    const evt = aUnMot(n, ["evenement", "evenements", "conference", "conferences", "atelier", "ateliers", "webinaire", "campagne", "debat", "cine", "formation", "formations", "seminaire", "seminaires", "rencontre", "rencontres", "webinaires", "campagnes", "debats", "projection", "projections", "colloque", "colloques", "forum", "forums", "journee", "journees", "event", "events", "workshop", "workshops"]);
    const actu = aUnMot(n, ["actualite", "actualites", "news", "article", "articles", "publication", "publications", "podcast", "podcasts", "annonce", "annonces", "communique", "communiques", "blog", "blogs", "magazine"]);
    if (aVenir && evt) {
      const ajd = new Date().toISOString().slice(0, 10);
      const liste = RES.docs.filter(d => d.futur && d.date && d.date >= ajd).sort((a, b) => a.date.localeCompare(b.date));
      if (!liste.length) return { reponse: "Aucun événement à venir n'est publié actuellement sur le site.", liens: [{ href: "actualites.html#a-venir", label: "Voir la rubrique À venir" }] };
      return { reponse: "Voici les prochains rendez-vous publiés sur le site.", liste: liste.slice(0, 4).map(d => ({ href: d.href, label: d.titre, detail: `${d.etiquette} · ${formaterDate(d.date)}` })), liens: [{ href: "evenements.html", label: "Voir tous les événements" }] };
    }
    if (recent && actu) {
      const liste = RES.docs.filter(d => (d.type === "actu" || d.type === "article") && d.date).sort((a, b) => b.date.localeCompare(a.date));
      if (!liste.length) return null;
      return { reponse: "Voici les contenus les plus récents du site.", liste: liste.slice(0, 3).map(d => ({ href: d.href, label: coupe(d.titre, 70), detail: `${d.etiquette} · ${formaterDate(d.date)}` })), liens: [{ href: "actualites.html", label: "Toutes les actualités" }] };
    }
    return null;
  }

  // ============================================================
  // 8. Intentions simples
  // ============================================================
  const RUBRIQUES = [
    { mots: ["podcast", "video", "article", "audio", "emission", "temoignage", "documentaire", "reportage", "interview", "replay", "magazine", "brochure"], href: "services.html#informer", nom: "Services > Informer", texte: "Les articles, podcasts et vidéos sont dans Services, section « Informer »." },
    { mots: ["evenement", "agenda", "formation", "seminaire", "webinaire", "cine", "colloque", "symposium", "forum", "festival", "exposition", "caravane", "debat", "projection", "commemoration", "ceremonie", "lancement", "inauguration"], href: "evenements.html", nom: "Actualités > À venir", texte: "Les événements à venir (formations, séminaires, conférences, ateliers…) sont dans Actualités, rubrique « À venir » ; la page « Voir tous les événements » les liste avec filtres." },
    { mots: ["conference", "atelier", "workshop", "masterclass", "webconference", "conferencier"], href: "services.html#echanger", nom: "Services > Échanger", texte: "Les conférences et ateliers sont dans Services, section « Échanger »." },
    { mots: ["service", "informer", "echanger", "orienter", "prestation"], href: "services.html", nom: "Services", texte: "La page Services a trois volets : Informer, Échanger et Orienter." },
    { mots: ["annuaire", "repertoire"], href: "annuaire.html", nom: "Annuaire", texte: "L'annuaire répertorie les structures d'écoute et d'accompagnement psychosocial, consultables par province et par commune." },
    { mots: ["actualite", "news", "nouveaute", "annonce", "communique", "blog", "presse", "breve"], href: "actualites.html", nom: "Actualités", texte: "Toutes les actualités sont sur la page Actualités." },
    { mots: ["faq", "foire", "frequent"], href: "faq.html", nom: "FAQ", texte: "La FAQ rassemble les questions fréquentes par catégorie." },
    { mots: ["propos", "equipe", "mission", "vision", "historique", "valeur", "objectif", "partenaire", "fondateur", "fondatrice", "organigramme", "charte", "engagement"], href: "a-propos.html", nom: "À propos", texte: "La page À propos présente la mission, la vision et l'approche de la plateforme." },
    { mots: ["mention", "avertissement", "juridique", "legal", "cgu", "copyright", "licence", "editeur", "hebergeur", "disclaimer"], href: "mentions.html", nom: "Mentions & avertissement", texte: "Les mentions légales et l'avertissement sont sur la page Mentions & avertissement." },
    { mots: ["confidentialite", "rgpd", "cookie", "donnee", "anonymat", "anonyme", "gdpr", "consentement", "traceur", "tracking", "privacy", "confidentiel"], href: "confidentialite.html", nom: "Confidentialité", texte: "La politique de confidentialité explique l'usage des données sur le site." },
    { mots: ["accueil", "home", "principale", "homepage"], href: "index.html", nom: "Accueil", texte: "La page d'accueil présente la plateforme et ses actualités." }
  ];
  function reponseRubrique(q) {
    const nav = aUnMot(q.n0, ["voir", "trouver", "page", "rubrique", "section", "acceder", "ouvrir", "consulter", "lire", "liste", "derniers", "dernieres", "prochains", "prochaines", "disponible", "disponibles", "politique", "lien", "aller",
      "afficher", "montrer", "montre", "affiche", "contenu", "contenus", "partie", "menu", "onglet", "bouton", "retrouver", "consultez", "regarder", "regarde", "parcourir", "naviguer"]) || /\b(ou (est|sont|se|puis je (voir|trouver|lire|consulter))|y a t il|comment (acceder|voir|trouver|consulter)|where (is|can i))\b/.test(q.n0);
    if (!nav) return null;
    const r = RUBRIQUES.find(x => x.mots.some(m => q.tset.has(racine(m))));
    return r ? { reponse: r.texte, liens: [{ href: r.href, label: "Ouvrir : " + r.nom }] } : null;
  }

  function reponseIdentite(q) {
    if (!q.tset.has("psycho") && !aExpression(q.n0, "psycho hub")) return null;
    if (!aUnMot(q.n0, ["quoi", "qui", "mission", "objectif", "role", "sert", "presentation", "presente", "fait", "pourquoi", "but", "utilite", "vocation", "cree", "creee", "fonde", "fondee", "propose", "offre", "what", "who", "about"])) return null;
    const p = (typeof PH_CONFIG !== "undefined" && PH_CONFIG.PROFIL) ? PH_CONFIG.PROFIL : null;
    if (!p) return null;
    return { reponse: `${p.NOM_PARTIE_1}${p.NOM_PARTIE_2} — ${p.ACCROCHE}`, liens: [{ href: "a-propos.html", label: "En savoir plus" }] };
  }
  function reponseMeta(q) {
    if (!aUneExpression(q.n0, ["intelligence artificielle", "vraie ia", "une ia", "chatgpt", "un robot", "es tu humain", "tu es humain", "connecte a internet", "comment fonctionnes tu", "comment tu fonctionnes", "tu es reel",
      "es tu un robot", "tu es un robot", "vous etes un robot", "vous etes une ia", "etes vous un robot", "etes vous une ia", "etes vous humain", "vous etes humain", "es tu un bot", "tu es un bot", "vous etes un bot",
      "parle je a un humain", "parle je a une machine", "chatbot", "chat bot", "assistant virtuel", "agent conversationnel", "agent virtuel", "modele de langage", "ia generative",
      "tu es vivant", "tu es une personne", "tu es un humain", "tu es une vraie personne", "qui es tu", "qui etes vous", "acces a internet", "es tu connecte", "etes vous connecte",
      "are you a robot", "are you human", "are you an ai", "are you real", "are you a bot", "who are you"])) return null;
    return { reponse: "Je suis l'assistant du site PSYCHO HUB, sans connexion à Internet : je cherche dans les contenus du site (FAQ, actualités, services, pages, annuaire) et dans une base de définitions. Si je ne trouve pas, je le dis.", liens: [{ href: "a-propos.html", label: "À propos" }] };
  }
  function reponseLangue(q) {
    if (!aUneExpression(q.n0, ["changer de langue", "traduire le site", "traduction du site", "autre langue", "langue du site", "lire en anglais", "site en anglais", "site en kirundi", "site en swahili", "traduire la page",
      "version kirundi", "version anglaise", "version swahili", "traduire en", "traduction en", "changer la langue", "choisir la langue", "choisir une langue", "parlez vous anglais", "parlez vous kirundi",
      "parlez vous swahili", "parles tu anglais", "parles tu kirundi", "disponible en anglais", "disponible en kirundi", "disponible en swahili", "existe en anglais", "existe en kirundi", "existe en swahili",
      "site multilingue", "plusieurs langues", "autres langues", "langues disponibles", "quelles langues", "do you speak english", "english version", "switch language", "change language"])) return null;
    return { reponse: "Le sélecteur de langue est en haut de chaque page. La traduction est assurée automatiquement par Google Traduction.", liens: [] };
  }
  function reponseContact(q) {
    if (!aUnMot(q.n0, ["contact", "contacts", "contacter", "contactez", "email", "emails", "mail", "mails", "telephone", "telephoner", "appeler", "appelez", "whatsapp", "facebook", "joindre", "ecrire", "ecrivez", "adresse",
      "coordonnees", "courriel", "courriels", "sms", "messagerie", "joignable", "joignables", "telegram", "instagram", "linkedin", "twitter"])) return null;
    if (aUnMot(q.n0, ["structure", "structures", "centre", "association", "organisation", "cabinet"])) return null;
    const cfg = (typeof PH_CONFIG !== "undefined") ? PH_CONFIG : {};
    const canaux = [];
    if (cfg.EMAIL_RECEPTION) canaux.push("e-mail");
    if (cfg.TELEPHONE_APPEL) canaux.push("téléphone");
    if (cfg.WHATSAPP_NUMERO) canaux.push("WhatsApp");
    if (cfg.FACEBOOK_URL) canaux.push("Facebook");
    return {
      reponse: canaux.length ? `Vous pouvez joindre PSYCHO HUB par : ${canaux.join(", ")}. Choisissez le canal sur la page Contact.`
        : "La page Contact est disponible, mais aucun canal (e-mail, téléphone, WhatsApp, Facebook) n'est encore configuré dans cette version du site.",
      liens: [{ href: "contact.html", label: "Page Contact" }]
    };
  }
  function reponseLangueSimple(n) {
    if (/\b(hello|hi|good morning|good evening|good afternoon|good night|hello there|hey there|greetings)\b/.test(n)) return { reponse: "Hello! I am the PSYCHO HUB assistant. Ask me about psychology topics or support structures in Burundi. I do not replace a health professional.", liens: [] };
    if (/\b(thank you|thanks|thank u|thx|many thanks|cheers)\b/.test(n)) return { reponse: "You're welcome.", liens: [] };
    if (/\b(habari|asante|mambo|hujambo|jambo|shikamoo)\b/.test(n)) return { reponse: "Karibu! Mimi ni msaidizi wa PSYCHO HUB. Uliza kuhusu afya ya akili au miundo ya msaada.", liens: [] };
    if (/\b(muraho|amahoro|mwiriwe|mwaramutse|uraho)\b/.test(n)) return { reponse: "Muraho! Ndi umufasha wa PSYCHO HUB. Mushobora kubaza ku buzima bwo mu mutwe canke ku miryango ifasha.", liens: [] };
    return null;
  }

  // ============================================================
  // 9. Point d'entrée : calcule la réponse à un message
  // ============================================================
  let dernier = null;   // contexte du dernier échange (annuaire, concept)

  function memoriser(r) { dernier = r.contexte || { type: "autre" }; return r; }

  function veutAnnuaire(q, c) {
    const n = q.n0;
    const mentionStruct = aUnMot(n, ["annuaire", "annuaires", "structure", "structures", "organisation", "organisations", "association", "associations", "ong", "centre", "centres", "cabinet", "cabinets", "institution", "institutions", "clinique", "hopital", "service", "services",
      "cliniques", "hopitaux", "dispensaire", "dispensaires", "polyclinique", "polycliniques", "fondation", "fondations", "collectif", "collectifs", "refuge", "refuges", "permanence", "permanences", "etablissement", "etablissements", "entite", "entites"]);
    const verbe = /\b(trouv|cherch|recherch|existe|y a t il|y a t il|liste|montre|donne|afficher|voir|besoin|proche|pres|combien|qui (accompagne|aide|offre|propose|travaille|prend|recoit|soutient|s occupe|fait)|je veux|je souhaite|j aimerais|je voudrais|orienter|ou (aller|consulter|trouver|puis je|peut on|se rendre|s adresser|se trouve|sont)|a qui (m adresser|s adresser|puis je|peut on)|vers qui|localis|recommand|suggere|indique|indiquer|disponible)/.test(n);
    const definition = RE_DEFINITION.test(n) || /\bdifference\b/.test(n);
    if (aUnMot(n, ["annuaire", "annuaires"])) return verbe || c.mentionLieu || c.publics.length || c.themes.length || c.categories.length;
    if (definition && !verbe) return false;
    if (/^comment /.test(n) && !c.mentionLieu) return false;
    if (mentionStruct && (verbe || c.mentionLieu || c.publics.length || c.themes.length || c.categories.length)) return true;
    if (c.mentionLieu && (verbe || c.themes.length || c.publics.length || c.categories.length || aUnMot(n, ["psychologue", "ecoute", "aide", "soutien", "accompagnement", "conseil", "consultation", "consulter",
      "psychologues", "psychiatre", "psychiatres", "therapeute", "therapeutes", "psychotherapeute", "psychotherapeutes", "ecouter", "aider", "consultations", "conseils", "assistance", "suivi", "therapie", "therapies"]))) return true;
    if (verbe && (c.themes.length || c.publics.length || c.categories.length) && /(structure|organisation|aide|accompagn|soutien|ecoute|psycholog|centre|association|orient)/.test(n)) return true;
    // Simple mention d'un lieu (ex. juste « Gitega », « Ngozi », une colline) sans autre mot :
    // la seule rubrique du site liée à un lieu est l'annuaire, donc on l'y dirige directement.
    if (c.mentionLieu && q.toks.length <= 4) return true;
    return false;
  }

  function repondre(texteOriginal) {
    const texte = (texteOriginal || "").trim().slice(0, 300);
    if (!texte) return null;
    const n0 = normaliser(texte);

    // 1. Détresse : toujours prioritaire
    const det = typeDetresse(n0);
    if (det) { dernier = { type: "autre" }; return reponseDetresse(det); }

    // 2. Politesses
    const lg = reponseLangueSimple(n0);
    if (lg) return memoriser(lg);
    if (/^(bonjour|bonsoir|salut|coucou|hello|hey|cc|slt|bjr|bsr|salutations|allo|rebonjour|rebonsoir)( .*)?$/.test(n0) && n0.split(" ").length <= 3) return memoriser({ reponse: "Bonjour ! Que cherchez-vous ?", liens: [] });
    if (/^(merci|ok merci|merci beaucoup|je vous remercie|super merci|parfait merci|merci bien|grand merci|un grand merci|merci infiniment|merci pour tout|merci mille fois|je te remercie|mrc|mrci|nickel merci|cool merci|genial merci|d accord merci|ok parfait merci|murakoze|urakoze)\b/.test(n0)) return memoriser({ reponse: "Avec plaisir.", liens: [] });
    if (/^(au revoir|bye|a bientot|a plus|bonne journee|bonne soiree|a demain|a la prochaine|bonne nuit|bonne continuation|bonne fin de journee|ciao|tchao|kwaheri|murabeho|urabeho|goodbye|good bye|see you)\b/.test(n0)) return memoriser({ reponse: "Au revoir, prenez soin de vous.", liens: [] });
    if (/^(aide|help|que peux tu faire|que sais tu faire|tu sais faire quoi|comment ca marche|que pouvez vous faire|que puis je te demander|que puis je demander|que proposes tu|que proposez vous|tes fonctions|vos fonctions|a quoi tu sers|a quoi sers tu|a quoi servez vous|a quoi vous servez|comment t utiliser|comment vous utiliser|mode d emploi|qu est ce que tu sais faire|qu est ce que vous savez faire|what can you do|what do you do|how does this work|how to use)\b/.test(n0)) {
      return memoriser({ reponse: "Je cherche dans le site (FAQ, actualités, services, pages) et dans l'annuaire des structures, et je donne des définitions courtes. Exemples : « centres d'écoute à Gitega », « c'est quoi l'anxiété ? ».", liens: [] });
    }

    const q = analyser(texte);

    // 2b. Titre d'un contenu du site cité tel quel
    const titreExact = (dernier && dernier.type === "annuaire" && /^(plus|encore|suite|suivants?|autres?)\b/.test(n0)) ? null : correspondanceTitre(q);
    if (titreExact) return memoriser(titreExact);

    // 3. Suites : lots suivants, ou questions de continuation sur le dernier sujet
    if (dernier && dernier.type === "annuaire" && /^(plus|encore|suite|suivant|suivants|suivante|suivantes|autres?|voir plus|afficher plus|les suivants|les autres|d autres)( .*)?$/.test(n0)) {
      const lot = lotSuivant(dernier);
      if (lot) return memoriser(lot);
      return memoriser({ reponse: "Il n'y a plus d'autres résultats pour cette recherche.", liens: [] });
    }
    if (dernier && dernier.type === "concept" && q.toks.length <= 4 && !trouverConcepts(q).length) {
      const c = dernier.concept;
      if (RE_SIGNES.test(n0) && c.signes) return memoriser({ reponse: "Signes fréquents : " + c.signes.replace(/;\s*/g, ", ") + ".", liens: [], contexte: dernier });
      if ((RE_CONSEIL.test(n0) || /^(et|comment|que faire|quoi faire|conseils?)( ca| cela| alors)?$/.test(n0)) && c.conseil) {
        // Même lien élargi/ciblé par thème qu'en 6 (reponseConcept), pour une suite de
        // conversation cohérente (« comment gérer ça ? » après avoir évoqué un concept).
        const th = themeDuConcept(c);
        const lienStruct = (CATS_ORIENTATION.test(c.cat) || th)
          ? [th ? { ask: "structures pour " + th.motif, label: "Voir des structures pour : " + c.terme } : { href: "annuaire.html", label: "Trouver une structure" }]
          : [];
        return memoriser({ reponse: c.conseil, liens: lienStruct, contexte: dernier });
      }
    }

    // 4. Intentions simples et navigation
    const simple = reponseIdentite(q) || reponseMeta(q) || reponseLangue(q);
    if (simple) return memoriser(simple);
    const chrono = reponseChronologique(q);
    if (chrono) return memoriser(chrono);

    // 5. Annuaire (priorité : ressource propre au site)
    const c = extraireCriteres(q);
    const geo = reponseGeographie(q, c);
    if (geo) return memoriser(geo);
    // Continuité d'une recherche dans l'annuaire : un critère ajouté à la suite (lieu, public,
    // catégorie...) se cumule aux précédents au lieu de les effacer, tant que la personne ne
    // signale pas explicitement vouloir repartir de zéro (RE_RESET_ANNUAIRE) et que la question
    // n'est pas elle-même une question de connaissance générale (RE_DEFINITION).
    const veutReset = RE_RESET_ANNUAIRE.test(n0);
    const continuite = !!(dernier && dernier.type === "annuaire") && !veutReset && q.toks.length <= 6 && aCritere(c) && !RE_DEFINITION.test(n0);
    if (continuite || veutAnnuaire(q, c)) {
      return memoriser(reponseAnnuaire(q, dernier, { relance: continuite, comptage: aUnMot(n0, ["combien", "nombre"]) }));
    }

    const rub = reponseRubrique(q);
    if (rub) return memoriser(rub);
    const contact = reponseContact(q);
    if (contact) return memoriser(contact);

    // 6. Contenus du site d'abord, connaissances générales ensuite
    let concepts = trouverConcepts(q);
    // v4.1.2 — Dans « comment se calmer quand on panique », « se calmer » est la FORMULE de la demande
    // de conseil, pas le sujet : on la retire pour classer les fiches, tant qu'il reste un autre sujet.
    // (Avant : la fiche « Rassurer » passait devant « Attaque de panique ».)
    if (concepts.length > 1 && RE_CONSEIL.test(n0)) {
      const formule = new Set(analyser(n0.match(RE_CONSEIL)[0]).toks);
      const reste = q.toks.filter(t => !formule.has(t));
      if (formule.size && reste.length && reste.length < q.toks.length) {
        const c2 = trouverConcepts(Object.assign({}, q, { toks: reste, tset: new Set(reste) }));
        if (c2.length) concepts = c2;
      }
    }
    const definition = RE_DEFINITION.test(n0);
    const site = reponseSite(q, concepts.length ? concepts[0].c.phrases.flat().filter(t => !q.tset.has(t)).slice(0, 6) : []);
    const exploitable0 = concepts.filter(t => t.n >= 2 || q.toks.length <= 6 || definition);
    if (site && site.fort && (site.typeTop === "faq" || !exploitable0.length)) return memoriser(site);

    // Concepts : une seule notion isolée dans une longue phrase est ignorée sauf question de définition/conseil
    const motsUtiles = q.toks.length;
    const exploitable = concepts.filter(t => t.n >= 2 || motsUtiles <= 6 || definition);
    if (exploitable.length) {
      const mode = {
        definition,
        signes: RE_SIGNES.test(n0),
        conseil: RE_CONSEIL.test(n0),
        diag: RE_DIAG.test(n0),
        difference: /\bdifference\b/.test(n0) || /\bentre\b.*\bet\b/.test(n0) && exploitable.length >= 2
      };
      mode.conseilSeul = !mode.definition && !mode.signes && !mode.diag && (mode.conseil || RE_PERSO.test(n0));
      return memoriser(reponseConcept(q, exploitable, mode));
    }
    if (site) return memoriser(site);

    // 7. Rien d'exact : résultats proches réels, sinon aveu simple
    const proche = reponseSite(q, [], true);
    if (proche) return memoriser(proche);
    return memoriser({
      reponse: "Je n'ai pas retrouvé cette information dans les ressources actuellement accessibles du site.",
      liens: [{ href: "faq.html", label: "Consulter la FAQ" }, { href: "contact.html", label: "Contacter l'équipe" }]
    });
  }

  // Revalidation de chaque lien avant affichage : aucune page, ancre ou fiche fictive.
  function verifierLiens(liens) {
    const pages = (lire("PSYCHOHUB_SITE_PAGES") || []).map(p => p.fichier).concat(PAGES_CONNUES);
    const ancres = {};
    (lire("PSYCHOHUB_SITE_INDEX") || []).forEach(s => { const f = s.racine ? "index.html" : s.page; (ancres[f] = ancres[f] || new Set()).add(s.ancre); });
    ancres["services.html"] = new Set(["informer", "echanger", "orienter"]);
    ancres["actualites.html"] = new Set(["a-venir", "plus-recents"]);
    const faq = lire("PSYCHOHUB_FAQ") || [], actus = lire("PSYCHOHUB_ACTUALITES") || [], ref = lire("PSYCHOHUB_REFERENTIEL") || {};
    return (liens || []).map(l => {
      if (l.ask) return l;
      const m = /^([a-z0-9-]+\.html)(\?[^#]*)?(#.*)?$/i.exec(l.href || "");
      if (!m || !pages.includes(m[1])) return null;
      const [, page, query, ancre] = m;
      const p = new URLSearchParams(query || "");
      let ok = true;
      if (page === "actualite.html") ok = actus.some(a => a.id === p.get("id"));
      else if (page === "evenement.html") ok = (lire("PSYCHOHUB_EVENEMENTS") || []).some(e => e.id === p.get("id"));
      else if (page === "structure.html") ok = RES.structures.some(x => x.s.id === p.get("id"));
      else if (page === "annuaire.html") {
        if (p.get("province") && !ref[p.get("province")]) ok = false;
        if (ok && p.get("commune") && !(ref[p.get("province")] || []).includes(p.get("commune"))) ok = false;
      }
      if (!ok) return page === "actualite.html" || page === "structure.html" || page === "evenement.html" ? null : { href: page, label: l.label };
      if (ancre) {
        const id = ancre.slice(1);
        const m2 = /^faq-(\d+)$/.exec(id);
        if (page === "faq.html" && m2) { if (+m2[1] >= faq.length) return { href: page, label: l.label }; }
        else if (ancres[page] && !ancres[page].has(id)) return { href: page, label: l.label };
      }
      return l;
    }).filter(Boolean);
  }

  // ============================================================
  // 10. Interface : bouton flottant + panneau de discussion
  // ============================================================
  const MARKUP = `
  <div id="ph-assistant-racine">
    <button type="button" id="ph-assistant-bouton" aria-haspopup="dialog" aria-expanded="false" aria-controls="ph-assistant-panneau">
      <span class="ph-assistant-bouton__icone" aria-hidden="true">${phIcon("bot", { taille: 20 })}</span>
      <span class="ph-assistant-bouton__sigle">IA</span>
      <span class="ph-assistant-bouton__infobulle" aria-hidden="true">Demander à l'IA</span>
      <span class="ph-visually-hidden">Ouvrir l'assistant du site (questions-réponses)</span>
    </button>

    <div id="ph-assistant-panneau" class="ph-assistant-panneau" role="dialog" aria-modal="false" aria-label="Assistant PSYCHO HUB" hidden>
      <div class="ph-assistant-panneau__entete">
        <div>
          <strong>Assistant PSYCHO HUB</strong>
          <span class="ph-assistant-panneau__soustitre">Information, psychologie et orientation</span>
        </div>
        <button type="button" id="ph-assistant-fermer" aria-label="Fermer la discussion">×</button>
      </div>
      <div class="ph-assistant-panneau__messages" id="ph-assistant-messages" role="log" aria-live="polite" aria-atomic="false"></div>
      <form id="ph-assistant-formulaire" class="ph-assistant-panneau__saisie">
        <label for="ph-assistant-champ" class="ph-visually-hidden">Votre question</label>
        <input type="text" id="ph-assistant-champ" autocomplete="off" placeholder="Posez votre question…" maxlength="300">
        <button type="submit" aria-label="Envoyer la question">${phIcon("send", { taille: 16 })}</button>
      </form>
      <p class="ph-assistant-panneau__avertissement">Ne remplace pas une consultation professionnelle. En cas d'urgence, contactez les services compétents.</p>
    </div>
  </div>`;

  let envoyerDepuisBulle = function () {};

  function ajouterMessage(conteneur, resultat, auteur, journalId) {
    const r = typeof resultat === "string" ? { reponse: resultat } : resultat;
    const bulle = document.createElement("div");
    bulle.className = "ph-assistant-bulle ph-assistant-bulle--" + (auteur === "utilisateur" ? "utilisateur" : "assistant");
    const lignes = (r.reponse || "").split("\n");
    lignes.forEach(ligne => {
      const p = document.createElement("p");
      p.textContent = ligne;
      if (bulle.childNodes.length) p.style.marginTop = "4px";
      bulle.appendChild(p);
    });
    const liste = (r.liste || []).map(it => { const v = verifierLiens([it]); return v.length ? Object.assign({}, it, { href: v[0].href }) : null; }).filter(Boolean);
    if (liste.length) {
      const ul = document.createElement("ul");
      ul.className = "ph-assistant-bulle__liste";
      liste.forEach(it => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = resoudreLien(it.href);
        a.textContent = it.label;
        li.appendChild(a);
        if (it.detail) { const s = document.createElement("span"); s.textContent = it.detail; li.appendChild(s); }
        ul.appendChild(li);
      });
      bulle.appendChild(ul);
    }
    const liens = verifierLiens(r.liens || []);
    if (liens.length || r.plus) {
      const actions = document.createElement("div");
      actions.className = "ph-assistant-bulle__actions";
      liens.forEach(l => {
        if (l.ask) {
          const b = document.createElement("button");
          b.type = "button"; b.textContent = l.label;
          b.addEventListener("click", () => envoyerDepuisBulle(l.ask));
          actions.appendChild(b);
        } else {
          const a = document.createElement("a");
          a.href = resoudreLien(l.href);
          a.textContent = l.label;
          actions.appendChild(a);
        }
      });
      if (r.plus) {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = r.plus.label;
        b.addEventListener("click", () => { b.remove(); envoyerDepuisBulle("plus", "Afficher la suite"); });
        actions.appendChild(b);
      }
      bulle.appendChild(actions);
    }
    // Retour « utile / pas utile » : uniquement sur une vraie réponse journalisée (pas sur le
    // message d'accueil ni sur un message d'erreur technique, qui n'ont pas d'identifiant).
    if (auteur === "assistant" && journalId) {
      const retour = document.createElement("div");
      retour.className = "ph-assistant-bulle__actions";
      retour.style.marginTop = "10px";
      const label = document.createElement("span");
      label.textContent = "Utile ?";
      label.style.fontSize = "var(--ph-taille-xs)";
      label.style.color = "var(--ph-encre-douce)";
      label.style.marginRight = "2px";
      retour.appendChild(label);
      [["utile", phIcon("thumbs-up", { taille: 15 }), "Réponse utile"], ["pas_utile", phIcon("thumbs-down", { taille: 15 }), "Réponse pas utile"]].forEach(([val, icone, libelle]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = icone;
        b.setAttribute("aria-label", libelle);
        b.dataset.phFeedback = val;
        b.dataset.journalId = journalId;
        retour.appendChild(b);
      });
      bulle.appendChild(retour);
    }
    conteneur.appendChild(bulle);
    conteneur.scrollTop = conteneur.scrollHeight;
  }

  function init() {
    if (document.getElementById("ph-assistant-racine")) return;
    document.body.insertAdjacentHTML("beforeend", MARKUP);

    const bouton = document.getElementById("ph-assistant-bouton");
    const panneau = document.getElementById("ph-assistant-panneau");
    const fermer = document.getElementById("ph-assistant-fermer");
    const formulaire = document.getElementById("ph-assistant-formulaire");
    const champ = document.getElementById("ph-assistant-champ");
    const messages = document.getElementById("ph-assistant-messages");
    let dejaAccueilli = false;

    let minuteurSortie = null;
    function ouvrir() {
      clearTimeout(minuteurSortie);                         // annule une fermeture animée en cours
      panneau.classList.remove("ph-sortie");
      panneau.hidden = false;
      bouton.setAttribute("aria-expanded", "true");
      preparerRessources();
      if (!dejaAccueilli) {
        ajouterMessage(messages, "Bonjour ! Je suis l'assistant PSYCHO HUB.\n Heureux de vous accueillir ! Ici, vous pouvez poser vos questions en toute simplicité.\n Par où voulez-vous commencer ?", "assistant");
        dejaAccueilli = true;
      }
      setTimeout(() => champ.focus(), 50);
    }
    function fermerPanneau(rendreFocus = true) {
      bouton.setAttribute("aria-expanded", "false");
      if (rendreFocus) bouton.focus();
      if (panneau.hidden || panneau.classList.contains("ph-sortie")) return;
      const reduit = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduit) { panneau.hidden = true; return; }
      // Fermeture animée (animations.css : .ph-sortie, 200 ms), puis masquage réel.
      panneau.classList.add("ph-sortie");
      minuteurSortie = setTimeout(() => { panneau.hidden = true; panneau.classList.remove("ph-sortie"); }, 210);
    }

    // Lien vers la page DÉJÀ affichée (ex. « Voir dans la FAQ » depuis la FAQ) : on referme le
    // panneau, on ouvre l'élément visé s'il est repliable, puis on y défile.
    messages.addEventListener("click", function (e) {
      const a = e.target.closest && e.target.closest(".ph-assistant-bulle__actions a, .ph-assistant-bulle__liste a");
      if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      let u;
      try { u = new URL(a.href); } catch (_) { return; }
      if (u.pathname !== location.pathname || u.search !== location.search) return;
      e.preventDefault();
      fermerPanneau(false);
      let cible = null;
      if (u.hash.length > 1) {
        try { cible = document.getElementById(decodeURIComponent(u.hash.slice(1))); } catch (_) { /* hash invalide */ }
        try { history.pushState(null, "", u.hash); } catch (_) { /* file:// restreint */ }
      }
      const comportement = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (!cible) { window.scrollTo({ top: 0, behavior: comportement }); return; }
      const repli = cible.querySelector('.ph-accordeon__bouton[aria-expanded="false"]');
      if (repli) repli.click();
      const bloc = repli ? "center" : "start";
      setTimeout(() => cible.scrollIntoView({ behavior: comportement, block: bloc }), repli ? 150 : 0);
      setTimeout(() => cible.scrollIntoView({ behavior: "instant", block: bloc }), 900);
    });

    // Retour « utile / pas utile » sous une réponse (voir ajouterMessage et noterJournal) :
    // écouteur distinct du précédent, sans incidence sur la navigation par lien ci-dessus.
    messages.addEventListener("click", function (e) {
      const b = e.target.closest && e.target.closest("button[data-ph-feedback]");
      if (!b) return;
      noterJournal(b.dataset.journalId, b.dataset.phFeedback);
      const zone = b.parentElement;
      if (zone) zone.innerHTML = `<span style="font-size:var(--ph-taille-xs); color:var(--ph-encre-douce);">Merci pour votre retour.</span>`;
    });

    bouton.addEventListener("click", () => { (panneau.hidden || panneau.classList.contains("ph-sortie")) ? ouvrir() : fermerPanneau(); });
    fermer.addEventListener("click", () => fermerPanneau());
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panneau.hidden && !panneau.classList.contains("ph-sortie")) fermerPanneau(); });
    champ.addEventListener("focus", preparerRessources, { once: true });

    function traiter(valeur, affiche) {
      ajouterMessage(messages, affiche || valeur, "utilisateur");
      champ.disabled = true;
      preparerRessources().then(() => {
        setTimeout(() => {
          try {
            const resultat = repondre(valeur) || { reponse: "Je n'ai pas pu traiter cette question. Vous pouvez la reformuler.", liens: [] };
            const idJournal = journaliser(valeur, resultat, false);
            ajouterMessage(messages, resultat, "assistant", idJournal);
          } catch (erreur) {
            console.error("PSYCHO HUB Assistant:", erreur);
            ajouterMessage(messages, "Une erreur technique empêche de traiter cette question. Essayez une formulation plus courte.", "assistant");
            journaliser(valeur, null, true);
          } finally {
            champ.disabled = false;
            champ.focus();
          }
        }, 120);
      });
    }
    envoyerDepuisBulle = traiter;

    formulaire.addEventListener("submit", function (e) {
      e.preventDefault();
      const valeur = champ.value.trim();
      if (!valeur) return;
      champ.value = "";
      traiter(valeur);
    });
  }

  // Arrivée sur une page avec une ancre : réaligne sur la cible tant que la personne n'a pas fait défiler.
  function realignerAncre() {
    if (location.hash.length < 2) return;
    let cible = null;
    try { cible = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { /* hash invalide */ }
    if (!cible || cible.classList.contains("ph-accordeon__item")) return;
    let manuel = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(ev =>
      window.addEventListener(ev, () => { manuel = true; }, { once: true, passive: true }));
    const aligner = () => { if (!manuel) cible.scrollIntoView({ behavior: "instant", block: "start" }); };
    aligner();
    if (document.readyState === "complete") aligner(); else window.addEventListener("load", aligner, { once: true });
    setTimeout(aligner, 400);
    setTimeout(aligner, 1200);
  }

  // ============================================================
  // 11. Journal local des échanges (diagnostic hors ligne, sur l'appareil de la personne)
  // ============================================================
  // Journal purement local au navigateur de la personne qui utilise le site (localStorage) :
  // aucune donnée ne quitte jamais l'appareil, rien n'est envoyé à un serveur — l'application
  // reste 100 % hors ligne. Objectif : permettre à l'équipe du site de relire, sur un appareil
  // donné, les questions auxquelles l'assistant n'a pas su répondre, afin d'enrichir au fil du
  // temps la FAQ, l'annuaire ou les connaissances générales (voir pages/journal-assistant.html,
  // page de consultation non référencée dans la navigation, réservée à l'équipe du site).
  // Seul traiter() journalise (jamais l'API publique repondre(), utilisée aussi par les tests).
  //
  // Protection de la vie privée : un échange signalé comme détresse (voir typeDetresse) n'est
  // JAMAIS conservé tel quel, même localement — seul un repère anonyme est enregistré, pour
  // éviter qu'une question sensible reste lisible sur un appareil partagé (cybercafé, téléphone
  // familial...). La clé de stockage (JOURNAL_CLE) doit rester identique à celle lue par
  // pages/journal-assistant.html.
  const JOURNAL_CLE = "psychohub_journal_v1";
  const JOURNAL_MAX = 400;
  const RE_SANS_REPONSE = /^(Je n'ai pas retrouvé cette information|Je n'ai pas pu traiter cette question)/;

  function journaliser(question, resultat, erreur) {
    try {
      if (typeof window === "undefined" || !window.localStorage) return null;
      const sensible = !!(resultat && resultat.priorite);
      const texte = resultat && resultat.reponse ? String(resultat.reponse) : "";
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const entree = {
        id,
        t: new Date().toISOString(),
        q: sensible ? "[message signalé comme détresse — non conservé]" : String(question || "").slice(0, 300),
        sansReponse: !!(erreur || !resultat || RE_SANS_REPONSE.test(texte)),
        erreur: !!erreur,
        feedback: null // renseigné ensuite par noterJournal() via les boutons "utile / pas utile" sous la réponse
      };
      let liste;
      try { liste = JSON.parse(window.localStorage.getItem(JOURNAL_CLE) || "[]"); } catch (_) { liste = []; }
      if (!Array.isArray(liste)) liste = [];
      liste.push(entree);
      if (liste.length > JOURNAL_MAX) liste = liste.slice(liste.length - JOURNAL_MAX);
      window.localStorage.setItem(JOURNAL_CLE, JSON.stringify(liste));
      return id;
    } catch (_) { /* localStorage indisponible (navigation privée, quota, file://...) : pas de journal, pas d'erreur bloquante */ return null; }
  }

  // Retour « utile / pas utile » sur une réponse déjà journalisée (voir boutons dans
  // ajouterMessage). N'enregistre qu'une appréciation sur une entrée déjà écrite par
  // journaliser() : ne crée jamais de nouvelle entrée, et reste silencieux si l'entrée a depuis
  // été supprimée (journal vidé par l'équipe) ou si le stockage est indisponible.
  function noterJournal(id, valeur) {
    try {
      if (!id || typeof window === "undefined" || !window.localStorage) return;
      let liste;
      try { liste = JSON.parse(window.localStorage.getItem(JOURNAL_CLE) || "[]"); } catch (_) { liste = null; }
      if (!Array.isArray(liste)) return;
      const entree = liste.find(e => e && e.id === id);
      if (!entree) return;
      entree.feedback = valeur === "utile" ? "utile" : "pas_utile";
      window.localStorage.setItem(JOURNAL_CLE, JSON.stringify(liste));
    } catch (_) { /* silencieux, comme journaliser() */ }
  }

  init();
  realignerAncre();

  // API locale (tests, extensions futures) : aucun secret, aucune requête réseau.
  try {
    window.PSYCHO_HUB_ASSISTANT = Object.freeze({
      version: VERSION,
      mode: "offline",
      pret: function () { return preparerRessources(); },
      repondre: function (question) { return repondre(question); },
      verifierLiens: function (liens) { return verifierLiens(liens); },
      stats: function () { return { concepts: RES.concepts.length, documents: RES.docs.length, structures: RES.structures.length, vocabulaire: RES.vocab.size }; }
    });
  } catch (_) { /* environnement sans window */ }
})();
