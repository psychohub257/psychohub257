/*
  PSYCHO HUB — Page « Voir tous les événements » (pages/evenements.html)
  Grille par défaut, bascule en liste, filtres (catégorie, période, recherche),
  nombre total d'événements, pagination automatique par groupe de 6 avec
  boutons fléchés.
  Données : assets/js/data/evenements.js — fonctions communes : evenements-commun.js

  À PERSONNALISER :
    • PH_EVENEMENTS_PAR_PAGE : nombre d'événements par page (6)
*/
(function () {
  "use strict";

  const PH_EVENEMENTS_PAR_PAGE = 6;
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
    const nbPages = Math.max(1, Math.ceil(items.length / PH_EVENEMENTS_PAR_PAGE));
    etat.page = Math.min(etat.page, nbPages);

    const s = n => (n > 1 ? "s" : "");
    compte.textContent = `${total} événement${s(total)} au total — ${items.length} correspond${items.length > 1 ? "ent" : ""} à votre sélection` + (nbPages > 1 ? ` (page ${etat.page} sur ${nbPages})` : "");

    if (!items.length) {
      container.className = "";
      container.innerHTML = `<div class="ph-etat-vide">Aucun événement ne correspond à ces critères.</div>`;
      nav.innerHTML = "";
      return;
    }
    const debut = (etat.page - 1) * PH_EVENEMENTS_PAR_PAGE;
    const pageItems = items.slice(debut, debut + PH_EVENEMENTS_PAR_PAGE);
    container.className = etat.vue === "grille" ? "ph-grille ph-grille--3" : "ph-liste-structures";
    container.innerHTML = pageItems.map(etat.vue === "grille" ? phCarteEvenement : phCarteEvenementListe).join("");
    phRendrePagination(nav, etat.page, nbPages, p => {
      etat.page = p; rendre();
      container.scrollIntoView({ behavior: "smooth", block: "start" });
    });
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
    rendre();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
