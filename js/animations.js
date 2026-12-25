/*
  PSYCHO HUB — Moteur d'animations (v41)
  ======================================================================
  1. ENTRÉE AU DÉFILEMENT : les blocs de contenu apparaissent (en glissant) quand ils
     entrent dans l'écran, avec un décalage entre frères. Le contenu ajouté après coup
     (cartes, résultats, pagination…) est pris en charge automatiquement.
  2. BOUTONS « MAGNÉTIQUES » : à la souris, tout bouton est légèrement attiré par le
     curseur quand il s'en approche, puis revient en douceur. (Ignoré au tactile et
     avec « mouvement réduit ».) Utilise la propriété CSS `translate`, indépendante de
     `transform` : les effets de survol existants ne sont pas touchés.
  3. API : PH_ANIM.fermer(el, {classe, duree, apres}) pour une sortie animée.

  Sécurité : sans JavaScript ou avec « mouvement réduit », rien n'est masqué ni animé.
  Pour exclure un élément : data-ph-anim="non".  Pour choisir le sens : data-ph-anim=
  "haut" | "gauche" | "droite" | "zoom".  Pour exclure un bouton de l'effet magnétique :
  data-ph-magnet="non".

  Réglages : définir window.PH_ANIM_CONFIG AVANT ce script (utilisé par l'admin).
*/
(function () {
  "use strict";
  if (window.PH_ANIM) return;

  const reduit = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const cfg = window.PH_ANIM_CONFIG || {};

  // ---------- Réglages par défaut (site public) ----------
  // Blocs animés d'un seul tenant :
  const BLOCS = cfg.blocs || "main .ph-conteneur > *, main .ph-conteneur--etroit > *, .ph-pied__col, .ph-pied__copyright, .ph-urgence";
  // Enfants animés un par un (avec décalage) :
  const ENFANTS = cfg.enfants || ".ph-grille > *, .ph-evt-liste > *, .ph-fiche__grille > *, .ph-canaux > *, .ph-hero-grille > *, .ph-pied__colonnes > *, .ph-contact-grille-champs > *, .ph-accordeon > *, .ph-filtres > *, .ph-evt-filtres > *";
  // Éléments jamais animés (ils ont leur propre animation, ou sont fixes / cachés) :
  const EXCLUS = cfg.exclus || ".ph-carrousel, .ph-evt-carrousel, .ph-diaporama, .ph-orbites, .ph-nav-mobile, .ph-entete, #ph-assistant-racine, .ph-squelette, .ph-titre-boucle, .ph-visually-hidden, .ph-honeypot, .ph-skip-link, [data-ph-anim='non']";
  // Conteneurs dont on anime les ENFANTS (et non le conteneur lui-même) :
  const GROUPES = cfg.groupes || ".ph-grille, .ph-evt-liste, .ph-fiche__grille, .ph-canaux, .ph-hero-grille, .ph-pied__colonnes, .ph-contact-grille-champs, .ph-accordeon, .ph-filtres, .ph-evt-filtres";
  const MAGNETIQUES = cfg.boutons || "button, .ph-bouton, [role='button'], .pha-btn, .pha-icon-btn, .ph-pied__reseau, .ph-evt-carrousel__btn, .ph-diaporama__fleche";
  const MAGNET_EXCLUS = cfg.boutonsExclus || ".ph-accordeon__bouton, .ph-nav-mobile__lien, .ph-langue__option, [data-ph-magnet='non'], :disabled, .ph-bouton--desactive, input, textarea, select, .pha-table button, .pha-chip, .pha-tabs__btn";

  const SELECTEUR_ANIM = BLOCS + ", " + ENFANTS;

  // ======================================================================
  // 1. Entrée au défilement
  // ======================================================================
  let io = null;
  let file = [];          // éléments devenus visibles pendant la même « rafale »
  let minuteur = null;

  function estExclu(el) {
    if (el.closest(EXCLUS)) return true;
    // Un enfant d'un bloc déjà animé n'est pas animé deux fois (sauf enfants de groupes).
    if (el.matches(GROUPES)) return true;           // un groupe n'est pas animé : ses enfants le sont
    const parent = el.parentElement;
    const base = parent && parent.matches(GROUPES) ? parent.parentElement : parent;
    return !!(base && base.closest(".ph-anim-pret, .ph-anim-in"));
  }

  function sens(el) {
    const forcee = el.getAttribute("data-ph-anim");
    if (forcee && forcee !== "non") return forcee;
    const p = el.parentElement;
    if (p && p.matches(".ph-hero-grille")) return el === p.firstElementChild ? "gauche" : "droite";
    if (el.matches(".ph-contact-aside")) return "gauche";
    if (el.matches(".ph-contact-panneau, .ph-evt-fiche__lateral")) return "droite";
    if (el.matches(".ph-carte-integree, .ph-fiche__avatar, .ph-evt-fiche__image")) return "zoom";
    return "haut";
  }

  function preparer(el) {
    if (el.__phA || el.nodeType !== 1) return;
    el.__phA = true;
    if (estExclu(el)) return;
    // Un élément qui contient le focus ou qu'on est en train de lire ne doit pas être masqué.
    el.setAttribute("data-ph-anim", sens(el));
    el.classList.add("ph-anim-pret");
    io.observe(el);
  }

  function reveler() {
    minuteur = null;
    const lot = file; file = [];
    lot.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    lot.forEach((el, i) => {
      el.style.setProperty("--ph-d", Math.min(i, 8) * 70 + "ms");
      el.classList.remove("ph-anim-pret");
      el.classList.add("ph-anim-in");
      const fin = () => { el.classList.remove("ph-anim-in"); el.style.removeProperty("--ph-d"); el.removeEventListener("animationend", onFin); clearTimeout(filet); };
      const onFin = (e) => { if (e.target === el) fin(); };
      el.addEventListener("animationend", onFin);
      const filet = setTimeout(fin, 2500);   // filet de sécurité si animationend n'arrive jamais
    });
  }

  function surIntersection(entrees) {
    entrees.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      file.push(e.target);
    });
    if (file.length && !minuteur) minuteur = setTimeout(reveler, 40);
  }

  function balayer(racine) {
    if (!racine || racine.nodeType !== 1) return;
    if (racine.matches(SELECTEUR_ANIM)) preparer(racine);
    racine.querySelectorAll(SELECTEUR_ANIM).forEach(preparer);
  }

  function demarrerEntrees() {
    if (reduit || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver(surIntersection, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    balayer(document.body);
    new MutationObserver(muts => {
      for (const m of muts) m.addedNodes.forEach(n => { if (n.nodeType === 1) balayer(n); });
    }).observe(document.body, { childList: true, subtree: true });
    // Retour arrière du navigateur (cache) : rien ne doit rester masqué.
    window.addEventListener("pageshow", e => {
      if (e.persisted) document.querySelectorAll(".ph-anim-pret").forEach(el => { el.classList.remove("ph-anim-pret"); });
    });
    window.addEventListener("beforeprint", () => {
      document.querySelectorAll(".ph-anim-pret").forEach(el => el.classList.remove("ph-anim-pret"));
    });
  }

  // ======================================================================
  // 2. Boutons magnétiques
  // ======================================================================
  const RAYON = 48;        // zone d'attraction autour du bouton (px)
  const FORCE = 0.32;      // part du déplacement du curseur suivie par le bouton
  const MAX = 14;          // déplacement maximal (px)
  const actifs = new Map(); // bouton -> {x, y, cx, cy}
  let boucle = null;
  let derniere = null;

  function cibleMagnetique(el) {
    const b = el && el.closest && el.closest(MAGNETIQUES);
    if (!b || b.closest(MAGNET_EXCLUS)) return null;
    return b;
  }
  function taillePermise(b) {
    const r = b.getBoundingClientRect();
    return r.width > 0 && r.width <= 380 && r.height <= 140;
  }
  function cible(b) { // retourne la position visée selon la souris
    const e = derniere; if (!e) return { x: 0, y: 0 };
    const r = b.getBoundingClientRect();
    // on retire le décalage déjà appliqué pour mesurer la position « de repos »
    const s = actifs.get(b) || { cx: 0, cy: 0 };
    const cx = r.left + r.width / 2 - s.cx, cy = r.top + r.height / 2 - s.cy;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const demiL = r.width / 2 + RAYON, demiH = r.height / 2 + RAYON;
    if (Math.abs(dx) > demiL || Math.abs(dy) > demiH) return { x: 0, y: 0 };
    const cl = v => Math.max(-MAX, Math.min(MAX, v));
    return { x: cl(dx * FORCE), y: cl(dy * FORCE) };
  }
  function tick() {
    let encore = false;
    actifs.forEach((s, b) => {
      if (!b.isConnected) { actifs.delete(b); return; }
      const c = s.sortie ? { x: 0, y: 0 } : cible(b);
      s.cx += (c.x - s.cx) * 0.18; s.cy += (c.y - s.cy) * 0.18;
      if (Math.abs(c.x - s.cx) < 0.08 && Math.abs(c.y - s.cy) < 0.08 && c.x === 0 && c.y === 0) {
        b.style.removeProperty("translate"); actifs.delete(b); return;
      }
      b.style.translate = s.cx.toFixed(2) + "px " + s.cy.toFixed(2) + "px";
      encore = true;
    });
    boucle = encore || actifs.size ? requestAnimationFrame(tick) : null;
  }
  function lancer() { if (!boucle) boucle = requestAnimationFrame(tick); }

  function demarrerMagnet() {
    if (reduit || !window.matchMedia || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.addEventListener("pointermove", e => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      derniere = e;
      // boutons actuellement suivis : mettre à jour ; nouveaux : détecter sous/près du curseur
      const b = cibleMagnetique(document.elementFromPoint(e.clientX, e.clientY));
      if (b && !actifs.has(b) && taillePermise(b)) actifs.set(b, { cx: 0, cy: 0, sortie: false });
      else if (b && actifs.has(b)) actifs.get(b).sortie = false;
      // zone d'attraction élargie : les boutons voisins déjà actifs continuent ; en sortir les relâche (cible → 0)
      lancer();
    }, { passive: true });
    document.addEventListener("pointerleave", () => { derniere = null; actifs.forEach(s => { s.sortie = true; }); lancer(); }, true);
    window.addEventListener("blur", () => { derniere = null; actifs.forEach(s => { s.sortie = true; }); lancer(); });
    document.addEventListener("scroll", () => { if (actifs.size) lancer(); }, { passive: true });
  }

  // ======================================================================
  // 3. API : fermeture animée
  // ======================================================================
  function fermer(el, opts) {
    opts = opts || {};
    const classe = opts.classe || "ph-sortie";
    const duree = opts.duree == null ? 220 : opts.duree;
    if (!el) return;
    if (reduit) { opts.apres && opts.apres(); return; }
    el.classList.add(classe);
    clearTimeout(el.__phSortie);
    el.__phSortie = setTimeout(() => { el.classList.remove(classe); opts.apres && opts.apres(); }, duree);
  }
  function annulerFermeture(el, classe) {
    if (!el) return;
    clearTimeout(el.__phSortie);
    el.classList.remove(classe || "ph-sortie");
  }

  window.PH_ANIM = { fermer, annulerFermeture, reduit };

  function init() { demarrerEntrees(); demarrerMagnet(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
