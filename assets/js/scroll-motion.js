/*
  PSYCHO HUB — Scroll motion (v42) : animations liées au défilement
  ======================================================================
  Contrairement aux animations d'entrée (animations.js, déclenchées une fois), ces effets
  suivent la position de défilement en continu :
   1. BARRE DE PROGRESSION de lecture, fine, en haut de l'écran (dégradé vert → orange).
   2. PARALLAXE douce : certains blocs défilent un peu plus vite / moins vite que la page
      (accueil : colonne de texte et orbites en sens opposés ; en-têtes de section).
   3. VARIABLES CSS --ph-p (0→1 pendant la traversée de l'écran) et --ph-c (1 au centre de
      l'écran, 0 aux bords), utilisables en CSS sur tout élément portant data-ph-scrub.
   4. EN-TÊTE : classe « ph-scrolle » sur <html> dès qu'on a défilé (ombre légère, voir animations.css).

  Sans effet avec « mouvement réduit ». Utilise la propriété CSS `translate` / `scale`
  (indépendantes de `transform`) : aucun conflit avec les animations et survols existants.
  Un seul écouteur de défilement passif + requestAnimationFrame ; seuls les éléments visibles sont calculés.

  Marquage manuel : data-ph-parallax="18" (amplitude en px, négatif = sens inverse),
  data-ph-scrub (met à jour --ph-p / --ph-c). Exclure : data-ph-scroll="non".
  Réglages : window.PH_SCROLL_CONFIG (parallaxe: [{sel, amp}], scrub: "sélecteurs", progression: true/false).
*/
(function () {
  "use strict";
  if (window.PH_SCROLL) return;
  const reduit = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (reduit || !("IntersectionObserver" in window)) return;
  const cfg = window.PH_SCROLL_CONFIG || {};

  const PARALLAXE = cfg.parallaxe || [
    { sel: ".ph-hero-grille > :first-child", amp: -10 },
    { sel: ".ph-hero-rejoindre", amp: 22 },
    { sel: ".ph-section__entete", amp: 14 },
    { sel: ".ph-evt-fiche__image", amp: 12 }
  ];
  const SCRUB = cfg.scrub || "#cta-annuaire .ph-conteneur";
  const PROGRESSION = cfg.progression !== false;

  const suivis = new Map();   // élément -> {amp, scrub}
  const visibles = new Set();
  let io, barre, attente = false;

  function ajouter(el, amp, scrub) {
    if (el.__phS || el.closest("[data-ph-scroll='non'], .ph-carrousel, .ph-evt-carrousel, .ph-diaporama")) return;
    el.__phS = true;
    suivis.set(el, { amp: amp || 0, scrub: !!scrub });
    io.observe(el);
  }
  function balayer(racine) {
    if (!racine || racine.nodeType !== 1) return;
    const tous = (s) => { const l = Array.from(racine.querySelectorAll(s)); if (racine.matches(s)) l.unshift(racine); return l; };
    PARALLAXE.forEach(p => tous(p.sel).forEach(el => ajouter(el, p.amp, false)));
    tous(SCRUB).forEach(el => ajouter(el, 0, true));
    tous("[data-ph-parallax]").forEach(el => ajouter(el, parseFloat(el.getAttribute("data-ph-parallax")) || 0, false));
    tous("[data-ph-scrub]").forEach(el => ajouter(el, 0, true));
  }

  function image() {
    attente = false;
    const vh = window.innerHeight || 1;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    if (barre) barre.style.transform = "scaleX(" + Math.min(1, Math.max(0, y / max)).toFixed(4) + ")";
    document.documentElement.classList.toggle("ph-scrolle", y > 8);
    visibles.forEach(el => {
      const s = suivis.get(el); if (!s || !el.isConnected) { visibles.delete(el); return; }
      const r = el.getBoundingClientRect();
      // d : -1 (sorti par le haut) … 0 (centré) … +1 (entre par le bas)
      const d = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2)));
      if (s.amp) el.style.translate = "0 " + (d * s.amp).toFixed(2) + "px";
      if (s.scrub) { el.style.setProperty("--ph-p", (0.5 - d / 2).toFixed(3)); el.style.setProperty("--ph-c", (1 - Math.abs(d)).toFixed(3)); }
    });
  }
  function demander() { if (!attente) { attente = true; requestAnimationFrame(image); } }

  function init() {
    io = new IntersectionObserver(entrees => {
      entrees.forEach(e => {
        if (e.isIntersecting) visibles.add(e.target);
        else { visibles.delete(e.target); }
      });
      demander();
    }, { rootMargin: "20% 0px 20% 0px" });
    if (PROGRESSION) {
      barre = document.createElement("div");
      barre.id = "ph-scroll-progress"; barre.setAttribute("aria-hidden", "true");
      document.body.appendChild(barre);
    }
    balayer(document.body);
    let t = null;
    new MutationObserver(muts => {
      clearTimeout(t);
      t = setTimeout(() => { muts.forEach(m => m.addedNodes.forEach(balayer)); demander(); }, 60);
    }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", demander, { passive: true });
    window.addEventListener("load", demander);
    demander();
  }
  window.PH_SCROLL = true;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
