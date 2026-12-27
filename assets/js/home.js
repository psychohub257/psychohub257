/*
  PSYCHO HUB — Script spécifique à la page d'accueil.
  Remplit le carrousel d'actualités récentes et la grille des
  événements à venir affichés sous le hero.
*/
(function () {
  "use strict";

  // --- Diaporama "actualités récentes" --------------------------------
  // Affiche une actualité à la fois avec un déplacement horizontal fluide,
  // reste stable quelques secondes, puis passe à la suivante. Navigation
  // manuelle possible via les deux flèches ; survol/clavier met en pause
  // le défilement automatique, qui reprend ensuite.
  function remplirActualitesRecentes() {
    const section = document.getElementById("actualites-recentes");
    const diaporama = document.getElementById("ph-diaporama-actus");
    const scene = document.getElementById("ph-diaporama-actus-scene");
    if (!section || !diaporama || !scene || typeof PSYCHOHUB_ACTUALITES === "undefined" || !PSYCHOHUB_ACTUALITES.length) return;

    const recentes = [...PSYCHOHUB_ACTUALITES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

    const carteHtml = (a) => `
      <article class="ph-carte ph-actu-carte">
        ${phMediaHtml(a.image, "newspaper", "linear-gradient(135deg, var(--ph-vert), var(--ph-vert-fonce))")}
        <div class="ph-carte__corps">
          <span class="ph-carte__meta">${phEscapeHtml(a.categorie)} · ${phFormatDateFr(a.date)}</span>
          <h3 class="ph-carte__titre"><a href="pages/actualite.html?id=${encodeURIComponent(a.id)}">${phEscapeHtml(a.titre)}</a></h3>
          <p class="ph-carte__texte">${phEscapeHtml(a.resume)}</p>
        </div>
      </article>`;

    const carteFinale = `
      <div class="ph-cta-carte">
        <div>
          <p style="margin-bottom:var(--ph-espace-3);">Envie d'en savoir plus ?</p>
          <a href="pages/actualites.html" class="ph-bouton ph-bouton--secondaire ph-bouton--petit">Voir toutes les actualités</a>
        </div>
      </div>`;

    const diapositives = recentes.map(carteHtml).concat([carteFinale]);
    let index = 0;
    let minuteur = null;
    const DUREE_AFFICHAGE_MS = 4500;

    function afficher(i) {
      index = ((i % diapositives.length) + diapositives.length) % diapositives.length;
      // Réinitialiser l'animation à chaque changement pour garantir un
      // véritable déplacement de droite vers la gauche (et non un fondu).
      scene.classList.remove("ph-diaporama__scene--entree");
      scene.innerHTML = diapositives[index];
      void scene.offsetWidth; // force le recalcul avant de relancer l'animation
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        scene.classList.add("ph-diaporama__scene--entree");
      }
    }
    function relancerMinuteur() {
      if (minuteur) clearInterval(minuteur);
      minuteur = null;
      // On respecte la préférence "mouvement réduit" : pas de changement
      // automatique dans ce cas, seule la navigation manuelle reste active.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      minuteur = setInterval(() => afficher(index + 1), DUREE_AFFICHAGE_MS);
    }
    function suivant() { afficher(index + 1); relancerMinuteur(); }
    function precedent() { afficher(index - 1); relancerMinuteur(); }

    diaporama.querySelector(".ph-diaporama__fleche--suiv").addEventListener("click", suivant);
    diaporama.querySelector(".ph-diaporama__fleche--prec").addEventListener("click", precedent);
    diaporama.addEventListener("mouseenter", () => { if (minuteur) { clearInterval(minuteur); minuteur = null; } });
    diaporama.addEventListener("mouseleave", relancerMinuteur);
    diaporama.addEventListener("focusin", () => { if (minuteur) { clearInterval(minuteur); minuteur = null; } });
    diaporama.addEventListener("focusout", relancerMinuteur);

    afficher(0);
    relancerMinuteur();
    section.hidden = false;
  }

  // --- Grille "événements à venir" ------------------------------------
  // ===== AGENDA : « Événements à venir » (3 cases) =====
  // Données : assets/js/data/evenements.js. Un événement dont la date est passée n'apparaît JAMAIS.
  // Les 3 cases affichent d'abord les 3 prochains événements ; ensuite, UNE case à la fois
  // (jamais simultanément, avec un écart) change pour un autre événement à venir tiré au hasard
  // parmi les prochains (10 au maximum), avec un fondu.
  // À PERSONNALISER :
  const PH_ACCUEIL_EVT_POOL_MAX = 10;     // nombre maximal d'événements à venir dans la rotation
  const PH_ACCUEIL_EVT_ECART_MS = 4000;   // écart entre le changement de deux cases
  const PH_ACCUEIL_EVT_FONDU_MS = 600;    // durée du fondu (doit correspondre à .ph-carte--fondu dans components.css)

  function aujourdhuiIso() {
    const d = new Date(), p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function carteEvenementHtml(e) {
    return `<div class="ph-carte__corps">
        <span class="ph-carte__meta">${phFormatDateFr(e.date)}</span>
        <h3 class="ph-carte__titre"><a href="pages/evenement.html?id=${encodeURIComponent(e.id)}">${phEscapeHtml(e.titre)}</a></h3>
        <p class="ph-carte__texte">${phEscapeHtml(e.description)}</p>
      </div>`;
  }

  function remplirEvenements() {
    const section = document.getElementById("evenements");
    const grille = document.getElementById("ph-grille-evenements");
    if (!section || !grille || typeof PSYCHOHUB_EVENEMENTS === "undefined" || !PSYCHOHUB_EVENEMENTS.length) return;

    const aujourdhui = aujourdhuiIso();
    const pool = PSYCHOHUB_EVENEMENTS
      .filter(e => e.date && e.date >= aujourdhui)               // aucun événement passé
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, PH_ACCUEIL_EVT_POOL_MAX);
    if (!pool.length) return;                                    // rien à venir : la section reste masquée

    const affiches = pool.slice(0, 3);
    grille.innerHTML = affiches.map(e => `<article class="ph-carte ph-carte--fondu">${carteEvenementHtml(e)}</article>`).join("");
    section.hidden = false;

    // Rotation : seulement s'il existe d'autres événements à afficher que les 3 cases.
    if (pool.length <= affiches.length) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cases = Array.from(grille.querySelectorAll(".ph-carte--fondu"));
    let tour = 0, pause = false;
    ["mouseenter", "focusin", "touchstart"].forEach(ev => grille.addEventListener(ev, () => { pause = true; }, { passive: true }));
    ["mouseleave", "focusout", "touchend"].forEach(ev => grille.addEventListener(ev, () => { pause = false; }, { passive: true }));

    function changerUneCase() {
      if (pause || document.hidden) return;
      const i = tour++ % cases.length;                           // une case après l'autre : jamais les 3 ensemble
      const candidats = pool.filter(e => !affiches.includes(e));
      if (!candidats.length) return;
      const e = candidats[Math.floor(Math.random() * candidats.length)];
      const carte = cases[i];
      carte.classList.add("est-masque");                         // fondu sortant
      setTimeout(() => {
        affiches[i] = e;
        carte.innerHTML = carteEvenementHtml(e);
        carte.classList.remove("est-masque");                    // fondu entrant
      }, PH_ACCUEIL_EVT_FONDU_MS);
    }
    setInterval(changerUneCase, PH_ACCUEIL_EVT_ECART_MS);
  }

  document.addEventListener("DOMContentLoaded", function () {
    remplirActualitesRecentes();
    remplirEvenements();
  });
})();
