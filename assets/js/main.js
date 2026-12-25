/*
  PSYCHO HUB — Comportements transverses : menu mobile, sélecteur de
  langue (traduction : voir traduction.js), mise en avant de section au scroll.
  Chargé après partials.js sur chaque page.
*/

(function () {
  "use strict";

  const LANG_NOMS = { fr: "Français", en: "English", rn: "Ikirundi", rw: "Ikinyarwanda", sw: "Kiswahili" };
  const LANG_CODES = { fr: "FR", en: "EN", rn: "RN", rw: "RW", sw: "SW" };

  // ---------------------------------------------------------------
  // Recherche mobile : la zone de saisie est masquée par défaut et ne
  // s'affiche qu'au clic sur l'icône loupe (pour minimiser l'espace
  // pris dans l'en-tête sur petit écran — voir docs/A-PERSONNALISER.md).
  // Sur PC, cette icône est masquée en CSS et le champ reste visible en
  // permanence : ce script n'a alors aucun effet.
  // ---------------------------------------------------------------
  function initRechercheMobile() {
    const icone = document.getElementById("ph-recherche-icone");
    const zone = document.getElementById("ph-recherche-zone");
    const champ = document.getElementById("ph-recherche-champ");
    if (!icone || !zone) return;
    const ouvrir = () => {
      clearTimeout(zone.__phSortie);                         // annule une fermeture animée en cours
      zone.classList.remove("ph-sortie");
      zone.classList.add("ph-ouvert-mobile");
      icone.setAttribute("aria-expanded", "true");
      champ?.focus();
    };
    const fermer = () => {
      icone.setAttribute("aria-expanded", "false");
      if (!zone.classList.contains("ph-ouvert-mobile") || zone.classList.contains("ph-sortie")) return;
      // Fermeture animée (animations.css : .ph-sortie), puis retrait de la classe d'ouverture.
      zone.classList.add("ph-sortie");
      clearTimeout(zone.__phSortie);
      zone.__phSortie = setTimeout(() => zone.classList.remove("ph-ouvert-mobile", "ph-sortie"), 200);
    };
    icone.addEventListener("click", () => {
      const estOuvert = zone.classList.contains("ph-ouvert-mobile") && !zone.classList.contains("ph-sortie");
      estOuvert ? fermer() : ouvrir();
    });
    document.addEventListener("click", (e) => {
      if (!zone.contains(e.target) && !icone.contains(e.target)) fermer();
    });
    zone.addEventListener("keydown", (e) => { if (e.key === "Escape") fermer(); });
  }

  // ---------------------------------------------------------------
  // Menu mobile
  // ---------------------------------------------------------------
  function initMenuMobile() {
    const burger = document.getElementById("ph-burger");
    const nav = document.getElementById("ph-nav-mobile");
    const fermer = document.getElementById("ph-nav-mobile-fermer");
    if (!burger || !nav) return;
    // La classe sur <html> bloque le défilement de la page derrière le menu.
    const basculer = (ouvert) => {
      nav.classList.toggle("ph-ouvert", ouvert);
      document.documentElement.classList.toggle("ph-menu-ouvert", ouvert);
      burger.setAttribute("aria-expanded", ouvert ? "true" : "false");
    };
    const ouvrir = () => { basculer(true); nav.querySelector("a")?.focus({ preventScroll: true }); };
    const fermerMenu = () => { basculer(false); burger.focus({ preventScroll: true }); };
    burger.addEventListener("click", ouvrir);
    fermer?.addEventListener("click", fermerMenu);
    // Toucher l'espace libre (à droite ou en dessous de la zone) ferme le menu.
    nav.addEventListener("click", (e) => { if (e.target === nav) fermerMenu(); });
    nav.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerMenu(); });
    // Passage en grand écran (rotation) ou retour arrière du navigateur : menu refermé.
    window.matchMedia("(min-width: 768px)").addEventListener?.("change", (e) => { if (e.matches) basculer(false); });
    window.addEventListener("pageshow", (e) => { if (e.persisted) basculer(false); });
  }

  // ---------------------------------------------------------------
  // Sélecteur de langue : le travail de traduction est fait par assets/js/traduction.js
  // (API Google Cloud Translation via un relais, voir tools/traduction-proxy/README.md).
  // ---------------------------------------------------------------
  function initLangueSelecteur() {
    const bouton = document.getElementById("ph-langue-bouton");
    const menu = document.getElementById("ph-langue-menu");
    const actuelle = document.getElementById("ph-langue-actuelle");
    const code = document.getElementById("ph-langue-code");
    if (!bouton || !menu) return;

    function afficherLangue(lang) {
      if (actuelle) actuelle.textContent = LANG_NOMS[lang] || "Français";
      if (code) code.textContent = LANG_CODES[lang] || "FR";
      menu.querySelectorAll(".ph-langue__option").forEach(opt => {
        opt.setAttribute("aria-current", opt.dataset.lang === lang ? "true" : "false");
      });
    }
    afficherLangue(window.PH_TRAD ? PH_TRAD.lang() : "fr");
    window.PH_TRAD && PH_TRAD.surChangement(afficherLangue);

    bouton.addEventListener("click", () => {
      const ouvert = menu.classList.toggle("ph-ouvert");
      bouton.setAttribute("aria-expanded", ouvert ? "true" : "false");
    });
    document.addEventListener("click", (e) => {
      // bouton.contains(e.target) : un clic sur le texte ou la flèche ▾ à l'intérieur du bouton
      // ne doit pas refermer le menu aussitôt après son ouverture.
      if (!menu.contains(e.target) && !bouton.contains(e.target)) {
        menu.classList.remove("ph-ouvert");
        bouton.setAttribute("aria-expanded", "false");
      }
    });
    menu.querySelectorAll(".ph-langue__option").forEach(opt => {
      opt.addEventListener("click", () => {
        menu.classList.remove("ph-ouvert");
        bouton.setAttribute("aria-expanded", "false");
        window.PH_TRAD && PH_TRAD.definir(opt.dataset.lang);
      });
    });
  }

  // ---------------------------------------------------------------
  // Mise en avant (clignotement) du lien de menu correspondant à la
  // section visible au scroll — utilitaire générique réutilisable.
  // navSelector : sélecteur des liens porteurs de [data-section-id]
  // ---------------------------------------------------------------
  function initScrollSpy(navSelector) {
    const liens = Array.from(document.querySelectorAll(navSelector));
    if (!liens.length) return;
    const sections = liens
      .map(lien => ({ lien, section: document.getElementById(lien.dataset.sectionId) }))
      .filter(x => x.section);
    if (!sections.length) return;

    let dernierActif = null;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const match = sections.find(s => s.section === entry.target);
          if (match && match.lien !== dernierActif) {
            liens.forEach(l => l.removeAttribute("aria-current"));
            match.lien.setAttribute("aria-current", "page");
            match.lien.classList.remove("ph-nav__lien--pulse");
            // relancer l'animation
            void match.lien.offsetWidth;
            match.lien.classList.add("ph-nav__lien--pulse");
            dernierActif = match.lien;
          }
        }
      });
    }, { rootMargin: "-40% 0px -50% 0px", threshold: 0 });

    sections.forEach(s => observer.observe(s.section));
  }

  document.addEventListener("DOMContentLoaded", function () {
    initMenuMobile();
    initLangueSelecteur();
    initRechercheMobile();
  });

  // Exposé pour les autres scripts de page (recherche, annuaire...)
  window.PH = window.PH || {};
  window.PH.initScrollSpy = initScrollSpy;
})();
