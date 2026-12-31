/*
  PsychoHub — Page Actualités : deux rubriques indépendantes.
    1. « À venir »     : carrousel infini des événements (données : data/evenements.js)
    2. « Publications » : 2 colonnes ou liste, filtrables (data/publications.js)

  À PERSONNALISER (constantes juste en dessous) :
    • PH_CARROUSEL_EVENEMENTS_MAX : nombre d'événements du carrousel « À venir » (9)
    • Publications par page : 4 lignes (8 sur mobile, 16 sur PC), voir phParPage() dans utils.js
    • PH_EVT_DEFILEMENT_AUTO_MS   : délai du défilement automatique (0 = désactivé)
*/
(function () {
  "use strict";

  // Aperçu d'une publication : photo 16:9, titre en gras, date, bouton « Lire ».
  function carteActu(a) {
    return `<article data-id="${phEscapeHtml(a.id)}" class="ph-carte ph-apercu">
      <div class="ph-apercu__photo">${phMediaElement(a, "newspaper", "linear-gradient(135deg, var(--ph-vert), var(--ph-vert-fonce))")}</div>
      <div class="ph-apercu__corps">
        <h3 class="ph-apercu__titre">${phEscapeHtml(a.titre)}</h3>
        <div class="ph-apercu__bas">
          <div class="ph-apercu__meta"><p class="ph-apercu__info">${phFormatDateFr(a.date)}</p></div>
          <a href="actualite.html?id=${encodeURIComponent(a.id)}" class="ph-bouton ph-bouton--contour ph-bouton--petit" aria-label="Lire : ${phEscapeHtml(a.titre)}">Lire</a>
        </div>
      </div>
    </article>`;
  }

  let vueActuelle = "grille";
  let categorieActuelle = "";
  let pageActuelle = 1;

  function rendrePagination(totalPages) {
    const nav = document.getElementById("ph-actus-pagination");
    if (!nav) return;
    if (totalPages <= 1) { nav.innerHTML = ""; return; }

    const boutons = [];
    boutons.push(`<button type="button" class="ph-pagination__fleche" data-page="${pageActuelle - 1}" ${pageActuelle === 1 ? "disabled" : ""} aria-label="Page précédente">‹</button>`);
    for (const p of phNumerosDePage(pageActuelle, totalPages)) {
      if (p === "…") { boutons.push(PH_PAGINATION_POINTS); continue; }
      boutons.push(`<button type="button" class="ph-pagination__page" data-page="${p}" aria-current="${p === pageActuelle ? "page" : "false"}" aria-label="Page ${p}">${p}</button>`);
    }
    boutons.push(`<button type="button" class="ph-pagination__fleche" data-page="${pageActuelle + 1}" ${pageActuelle === totalPages ? "disabled" : ""} aria-label="Page suivante">›</button>`);
    nav.innerHTML = boutons.join("");

    nav.querySelectorAll("button[data-page]").forEach(b => {
      b.addEventListener("click", () => {
        const cible = Number(b.dataset.page);
        if (!cible || cible < 1 || cible > totalPages || cible === pageActuelle) return;
        pageActuelle = cible;
        rendreListe();
        document.getElementById("ph-actus-container")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // Page, filtre et affichage notés dans l'adresse : une actualisation les retrouve.
  function memoriserAdresse() {
    phMemoriserDansAdresse({ page: pageActuelle > 1 ? pageActuelle : "", categorie: categorieActuelle, vue: vueActuelle === "liste" ? "liste" : "" });
  }
  function lireAdresse() {
    const select = document.getElementById("ph-filtre-categorie");
    const categorie = phGetQueryParam("categorie");
    if (select && categorie && [...select.options].some(o => o.value === categorie)) categorieActuelle = select.value = categorie;
    if (phGetQueryParam("vue") === "liste") vueActuelle = "liste";
    document.querySelectorAll(".ph-vue-toggle button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vue === vueActuelle)));
    pageActuelle = phPageDepuisAdresse("page") || 1;
  }

  function rendreListe() {
    const container = document.getElementById("ph-actus-container");
    const compte = document.getElementById("ph-actus-compte");
    if (!container || typeof PSYCHOHUB_ACTUALITES === "undefined") return;

    let items = [...PSYCHOHUB_ACTUALITES].sort((a, b) => b.date.localeCompare(a.date));
    if (categorieActuelle) items = items.filter(a => a.categorie === categorieActuelle);

    if (!items.length) {
      compte.textContent = "0 actualité affichée";
      container.className = "";
      container.innerHTML = `<div class="ph-etat-vide">Aucune actualité ne correspond à ce filtre.</div>`;
      rendrePagination(0);
      memoriserAdresse();
      return;
    }

    // Pagination : 4 lignes par page, pour éviter une page trop longue
    // à faire défiler (voir docs/A-PERSONNALISER.md).
    const totalPages = Math.max(1, Math.ceil(items.length / phParPage()));
    if (pageActuelle > totalPages) pageActuelle = totalPages;
    const debut = (pageActuelle - 1) * phParPage();
    const itemsPage = items.slice(debut, debut + phParPage());

    compte.textContent = totalPages > 1
      ? `${items.length} actualité${items.length > 1 ? "s" : ""} au total — page ${pageActuelle} sur ${totalPages}`
      : `${items.length} actualité${items.length > 1 ? "s" : ""} affichée${items.length > 1 ? "s" : ""}`;

    const cartes = itemsPage.map(carteActu);
    container.className = vueActuelle === "grille" ? "ph-colonnes" : "ph-liste-apercus";
    container.innerHTML = vueActuelle === "grille" ? phColonnes(cartes) : cartes.join("");
    rendrePagination(totalPages);
    memoriserAdresse();
  }

  function initFiltreCategorie() {
    const select = document.getElementById("ph-filtre-categorie");
    if (!select || typeof PSYCHOHUB_ACTUALITES === "undefined") return;
    const categories = [...new Set(PSYCHOHUB_ACTUALITES.map(a => a.categorie))].sort();
    categories.forEach(cat => {
      const opt = document.createElement("option");
      opt.value = cat; opt.textContent = cat;
      select.appendChild(opt);
    });
    select.addEventListener("change", () => { categorieActuelle = select.value; pageActuelle = 1; rendreListe(); });
  }

  function initToggleVue() {
    const boutons = document.querySelectorAll(".ph-vue-toggle button");
    boutons.forEach(b => b.addEventListener("click", () => {
      boutons.forEach(x => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", "true");
      vueActuelle = b.dataset.vue;
      rendreListe();
    }));
  }

  // ==============================================================
  // RUBRIQUE « À VENIR » : carrousel infini d'événements
  // ==============================================================
  const PH_CARROUSEL_EVENEMENTS_MAX = 9;
  const PH_EVT_DEFILEMENT_AUTO_MS = 5000;

  function initCarrouselEvenements() {
    const vue = document.getElementById("ph-evt-vue");
    const racine = document.getElementById("ph-evt-carrousel");
    const vide = document.getElementById("ph-evt-vide");
    const prec = document.getElementById("ph-evt-prec");
    const suiv = document.getElementById("ph-evt-suiv");
    if (!vue || !racine || typeof phEvenementsAVenir !== "function") return;

    const items = phEvenementsAVenir().slice(0, PH_CARROUSEL_EVENEMENTS_MAX);
    if (!items.length) { racine.hidden = true; if (vide) vide.hidden = false; return; }

    phRetourSuivre(vue, id => ({ liste: "avenir", id, etat: {} }));
    const set = items.map(phCarteEvenement).join("");
    // Défilement infini : 3 copies de la série ; on repositionne discrètement
    // sur la copie centrale quand on atteint une copie de bord. Les copies restent
    // cliquables mais sont masquées aux lecteurs d'écran et au clavier.
    const infini = items.length >= 4;
    const clone = `<div class="ph-evt-carrousel__clone" style="display:contents" aria-hidden="true">${set}</div>`;
    vue.innerHTML = infini ? clone + set + clone : set;
    vue.querySelectorAll(".ph-evt-carrousel__clone :is(a, button)").forEach(a => { a.tabIndex = -1; });

    if (!infini) { if (prec) prec.disabled = true; if (suiv) suiv.disabled = true; return; }

    function pas() {
      const cartes = vue.querySelectorAll(".ph-evt-carte");
      return cartes.length > 1 ? cartes[1].offsetLeft - cartes[0].offsetLeft : vue.clientWidth;
    }
    function largeurSerie() { return pas() * items.length; }
    const memo = phRetourPrendre(["avenir"]);
    let cible = memo ? Math.max(0, items.findIndex(e => e.id === memo.id)) : 0;
    function centrer() {
      const carte = vue.querySelectorAll(".ph-evt-carte")[items.length + cible];
      const c = carte.getBoundingClientRect(), v = vue.getBoundingClientRect();
      vue.style.scrollSnapType = "none";
      vue.scrollLeft += (c.left + c.width / 2) - (v.left + v.width / 2);
      requestAnimationFrame(() => { vue.style.scrollSnapType = ""; });
    }
    function recadrer() {
      const L = largeurSerie();
      if (!L) return;
      // Écart, en cartes, entre la carte au milieu et le début de la série centrale.
      const carte = vue.querySelectorAll(".ph-evt-carte")[items.length];
      const c = carte.getBoundingClientRect(), v = vue.getBoundingClientRect();
      const ecart = (v.left + v.width / 2) - (c.left + c.width / 2);
      if (ecart < -pas() / 2 || ecart > L - pas() / 2) {
        vue.style.scrollSnapType = "none";
        vue.scrollLeft += ecart < 0 ? L : -L;
        requestAnimationFrame(() => { vue.style.scrollSnapType = ""; });
      }
    }
    function deplacer(sens, cartes) {
      const n = cartes || Math.max(1, Math.floor(vue.clientWidth / pas()));
      vue.scrollBy({ left: sens * pas() * n, behavior: "smooth" });
    }

    let minuteurRecadrage = null;
    vue.addEventListener("scroll", () => { clearTimeout(minuteurRecadrage); minuteurRecadrage = setTimeout(recadrer, 140); }, { passive: true });
    prec?.addEventListener("click", () => { deplacer(-1); relancerAuto(); });
    suiv?.addEventListener("click", () => { deplacer(1); relancerAuto(); });
    vue.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { e.preventDefault(); deplacer(-1, 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); deplacer(1, 1); }
    });
    window.addEventListener("resize", () => { clearTimeout(minuteurRecadrage); minuteurRecadrage = setTimeout(() => { centrer(); }, 200); });

    // Défilement automatique doux (désactivé si « mouvement réduit », au survol, au focus et au toucher).
    let auto = null, pause = false;
    const reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function relancerAuto() {
      clearInterval(auto); auto = null;
      if (!PH_EVT_DEFILEMENT_AUTO_MS || reduit) return;
      auto = setInterval(() => { if (!pause && !document.hidden) deplacer(1, 1); }, PH_EVT_DEFILEMENT_AUTO_MS);
    }
    ["mouseenter", "focusin", "touchstart"].forEach(ev => racine.addEventListener(ev, () => { pause = true; }, { passive: true }));
    ["mouseleave", "focusout", "touchend"].forEach(ev => racine.addEventListener(ev, () => { pause = false; }, { passive: true }));

    // Centrage initial une fois les images/polices posées.
    centrer();
    window.addEventListener("load", () => {
      centrer();
      if (memo) phRetourDefiler(vue.querySelectorAll(".ph-evt-carte")[items.length + cible]);
      setTimeout(() => { cible = 0; }, 600);
    });
    if (memo) setTimeout(relancerAuto, 10000); else relancerAuto();
  }

  // Remet filtre, affichage et page pour retrouver la publication consultée.
  function restaurer(memo) {
    vueActuelle = memo.etat.vue || "grille";
    categorieActuelle = memo.etat.categorie || "";
    let items = [...PSYCHOHUB_ACTUALITES].sort((a, b) => b.date.localeCompare(a.date));
    if (!items.some(a => a.id === memo.id && (!categorieActuelle || a.categorie === categorieActuelle))) categorieActuelle = "";
    if (categorieActuelle) items = items.filter(a => a.categorie === categorieActuelle);
    pageActuelle = Math.floor(Math.max(0, items.findIndex(a => a.id === memo.id)) / phParPage()) + 1;
    document.getElementById("ph-filtre-categorie").value = categorieActuelle;
    document.querySelectorAll(".ph-vue-toggle button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vue === vueActuelle)));
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Les deux rubriques sont indépendantes : une erreur dans l'une n'empêche pas l'autre.
    try { initCarrouselEvenements(); } catch (e) { console.error("PsychoHub — carrousel « À venir » :", e); }
    initFiltreCategorie();
    initToggleVue();
    lireAdresse();

    const container = document.getElementById("ph-actus-container");
    phRetourSuivre(container, id => ({ liste: "publications", id, etat: { vue: vueActuelle, categorie: categorieActuelle } }));
    const memo = phRetourPrendre(["publications"]);
    if (memo) restaurer(memo);
    rendreListe();
    if (memo) phRetourDefiler(container.querySelector(`[data-id="${CSS.escape(memo.id)}"]`));
    phSuivreColonnes(() => pageActuelle, page => { pageActuelle = page; rendreListe(); });
  });
})();
