/*
  PsychoHub — Page « Voir tous les événements » (pages/evenements.html)
  Grille par défaut, bascule en liste, filtres (catégorie, période, recherche),
  nombre total d'événements, pagination automatique (4 lignes par page) avec
  boutons fléchés.
  Données : assets/js/data/evenements.js — fonctions communes : evenements-commun.js

  À PERSONNALISER :
    • Événements par page : 4 lignes (8 sur mobile, 16 sur PC), voir phParPage() dans utils.js
*/
(function () {
  "use strict";

  const etat = { vue: "grille", categorie: "", periode: "avenir", q: "", page: 1 };

  function normaliser(t) { return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  function filtrer() {
    const q = normaliser(etat.q).trim();
    return phListeEvenements()
      .filter(e => !etat.categorie || e.categorie === etat.categorie)
      .filter(e => etat.periode === "tous" || (etat.periode === "avenir" ? !phEvenementEstPasse(e) : phEvenementEstPasse(e)))
      .filter(e => !q || normaliser([e.titre, e.description, e.categorie, e.lieu, e.commune, e.province, e.organisateur].join(" ")).includes(q))
      // « À venir » : le plus proche d'abord. « Tous » et « Terminés » : de la date la plus lointaine à la plus ancienne.
      .sort((a, b) => {
        const x = a.date + (a.heureDebut || ""), y = b.date + (b.heureDebut || "");
        return etat.periode === "avenir" ? x.localeCompare(y) : y.localeCompare(x);
      });
  }

  function rendre() {
    const container = document.getElementById("ph-evt-container");
    const compte = document.getElementById("ph-evt-compte");
    const nav = document.getElementById("ph-evt-pagination");
    const total = phListeEvenements().length;
    const items = filtrer();
    const nbPages = Math.max(1, Math.ceil(items.length / phParPage()));
    etat.page = Math.min(etat.page, nbPages);
    // Page et filtres notés dans l'adresse : une actualisation les retrouve.
    phMemoriserDansAdresse({
      page: etat.page > 1 ? etat.page : "", categorie: etat.categorie, periode: etat.periode !== "avenir" ? etat.periode : "",
      q: etat.q.trim(), vue: etat.vue === "liste" ? "liste" : "",
    });

    const s = n => (n > 1 ? "s" : "");
    compte.textContent = `${total} événement${s(total)} au total — ${items.length} correspond${items.length > 1 ? "ent" : ""} à votre sélection` + (nbPages > 1 ? ` (page ${etat.page} sur ${nbPages})` : "");

    if (!items.length) {
      container.className = "";
      container.innerHTML = `<div class="ph-etat-vide">Aucun événement ne correspond à ces critères.</div>`;
      nav.innerHTML = "";
      return;
    }
    const debut = (etat.page - 1) * phParPage();
    const pageItems = items.slice(debut, debut + phParPage());
    container.className = etat.vue === "grille" ? "ph-colonnes" : "ph-liste-apercus";
    const cartes = pageItems.map(phCarteEvenementApercu);
    container.innerHTML = etat.vue === "grille" ? phColonnes(cartes) : cartes.join("");
    phRendrePagination(nav, etat.page, nbPages, p => {
      etat.page = p; rendre();
      container.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Reprend la période, la recherche, l'affichage et la page notés dans l'adresse.
  function lireAdresse(boutons) {
    const periode = document.getElementById("ph-evt-periode");
    const p = phGetQueryParam("periode");
    if (p && [...periode.options].some(o => o.value === p)) etat.periode = p;
    periode.value = etat.periode;
    etat.q = phGetQueryParam("q") || "";
    document.getElementById("ph-evt-recherche").value = etat.q;
    if (phGetQueryParam("vue") === "liste") etat.vue = "liste";
    boutons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vue === etat.vue)));
    etat.page = phPageDepuisAdresse("page") || 1;
  }

  function init() {
    const sel = document.getElementById("ph-evt-categorie");
    phCategoriesEvenements().forEach(c => { const o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o); });
    // Présélection via l'URL : evenements.html?categorie=Atelier
    const cat = phGetQueryParam("categorie");
    if (cat && [...sel.options].some(o => o.value === cat)) { sel.value = cat; etat.categorie = cat; }
    sel.addEventListener("change", () => { etat.categorie = sel.value; etat.page = 1; rendre(); });
    document.getElementById("ph-evt-periode").addEventListener("change", e => { etat.periode = e.target.value; etat.page = 1; rendre(); });
    let t = null;
    document.getElementById("ph-evt-recherche").addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { etat.q = e.target.value; etat.page = 1; rendre(); }, 150); });
    const boutons = document.querySelectorAll(".ph-vue-toggle button");
    boutons.forEach(b => b.addEventListener("click", () => {
      boutons.forEach(x => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", "true");
      etat.vue = b.dataset.vue; rendre();
    }));
    lireAdresse(boutons);
    const container = document.getElementById("ph-evt-container");
    phRetourSuivre(container, id => ({ liste: "evenements", id, etat: { ...etat } }));
    const memo = phRetourPrendre(["evenements"]);
    if (memo) restaurer(memo, sel, boutons);
    rendre();
    if (memo) phRetourDefiler(container.querySelector(`[data-id="${CSS.escape(memo.id)}"]`));
    phSuivreColonnes(() => etat.page, page => { etat.page = page; rendre(); });
  }

  // Remet filtres, affichage et page pour retrouver l'événement consulté.
  function restaurer(memo, sel, boutons) {
    ["vue", "categorie", "periode", "q"].forEach(k => { if (typeof memo.etat[k] === "string") etat[k] = memo.etat[k]; });
    if (!filtrer().some(e => e.id === memo.id)) { etat.categorie = ""; etat.q = ""; etat.periode = "tous"; }
    etat.page = Math.floor(Math.max(0, filtrer().findIndex(e => e.id === memo.id)) / phParPage()) + 1;
    sel.value = etat.categorie;
    document.getElementById("ph-evt-periode").value = etat.periode;
    document.getElementById("ph-evt-recherche").value = etat.q;
    boutons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vue === etat.vue)));
  }
  document.addEventListener("DOMContentLoaded", init);
})();
