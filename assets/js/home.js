/*
  PsychoHub — Script spécifique à la page d'accueil.
  Remplit le carrousel d'actualités récentes et la grille des
  événements à venir affichés sous le hero.
*/
(function () {
  "use strict";

  // --- Actualités récentes ---------------------------------------------
  // Les 5 dernières actualités, puis une 6e case « Voir toutes les actualités ».
  // Une case visible sur mobile, 3 sur ordinateur (voir .ph-diaporama__diapo).
  // Flèches ou glissement du doigt ; défilement automatique en pause au survol,
  // au toucher, au clavier et si la personne préfère moins de mouvement.
  const PH_ACCUEIL_ACTUS = 5;
  const PH_ACCUEIL_ACTUS_PAUSE_MS = 4500;

  function remplirActualitesRecentes() {
    const section = document.getElementById("actualites-recentes");
    const diaporama = document.getElementById("ph-diaporama-actus");
    const piste = document.getElementById("ph-diaporama-actus-scene");
    if (!section || !diaporama || !piste || typeof PSYCHOHUB_ACTUALITES === "undefined" || !PSYCHOHUB_ACTUALITES.length) return;

    const recentes = [...PSYCHOHUB_ACTUALITES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, PH_ACCUEIL_ACTUS);

    const carteHtml = (a) => `
      <article class="ph-carte ph-actu-carte">
        ${phMediaElement(a, "newspaper", "linear-gradient(135deg, var(--ph-vert), var(--ph-vert-fonce))")}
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

    piste.innerHTML = recentes.map(carteHtml).concat([carteFinale])
      .map(h => `<div class="ph-diaporama__diapo">${h}</div>`).join("");
    section.hidden = false;

    const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
    let minuteur = null, survol = false, toucher = false;

    // Un « pas » = le nombre de cases visibles (1 sur mobile, 3 sur ordinateur).
    function avancer(sens) {
      const fin = piste.scrollWidth - piste.clientWidth;
      const pas = piste.clientWidth + parseFloat(getComputedStyle(piste).columnGap || 0);
      let x = piste.scrollLeft + sens * pas;
      if (sens > 0 && piste.scrollLeft >= fin - 2) x = 0;
      if (sens < 0 && piste.scrollLeft <= 2) x = fin;
      piste.scrollTo({ left: x, behavior: calme.matches ? "auto" : "smooth" });
    }
    function programmer() {
      clearInterval(minuteur);
      if (calme.matches) return;
      minuteur = setInterval(() => {
        if (survol || toucher || document.hidden || diaporama.querySelector(":focus-visible")) return;
        avancer(1);
      }, PH_ACCUEIL_ACTUS_PAUSE_MS);
    }
    diaporama.querySelector(".ph-diaporama__fleche--suiv").addEventListener("click", () => { avancer(1); programmer(); });
    diaporama.querySelector(".ph-diaporama__fleche--prec").addEventListener("click", () => { avancer(-1); programmer(); });
    diaporama.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") survol = true; });
    diaporama.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { survol = false; programmer(); } });
    piste.addEventListener("touchstart", () => { toucher = true; }, { passive: true });
    ["touchend", "touchcancel"].forEach(n => piste.addEventListener(n, () => { toucher = false; programmer(); }, { passive: true }));
    programmer();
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
    // Petite photo 16:9 sur la même ligne que la date (rien si l'événement n'a ni image ni vidéo).
    const video = phLireVideo(e.video);
    const source = (video && video.miniature) || e.image;
    let vignette = source
      ? `<img class="ph-evt-accueil__photo" src="${phEscapeHtml(source)}" alt="" width="80" height="45" loading="lazy"${video ? ' data-ph-zoom="non"' : ""} onerror="this.remove()">`
      : "";
    if (video) vignette = `<button type="button" class="ph-evt-accueil__video" ${phAttributsVideo(e)}>${vignette}${PH_SVG_LECTURE}</button>`;
    return `<div class="ph-carte__corps ph-evt-accueil">
        <div class="ph-evt-accueil__entete">
          <span class="ph-carte__meta">${phFormatDateFr(e.date)}</span>
          ${vignette}
        </div>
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
